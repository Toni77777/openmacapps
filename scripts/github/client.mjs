const API = "https://api.github.com";
const RETRY_DELAYS_MS = [1000, 4000];

/** Thrown when the API quota is spent: no later request in this run can succeed. */
export class RateLimitError extends Error {}

/** Extract owner and name from a https://github.com/owner/name URL. */
export function parseRepoUrl(url) {
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
  if (!match) throw new Error(`Not a GitHub repository URL: ${url}`);
  return { owner: match[1], name: match[2] };
}

/**
 * Create a client for the GitHub API. It retries when the network or the server fails.
 *
 * @param {object} options
 * @param {string} [options.token] GitHub token; without it the limit is 60 requests an hour
 * @param {typeof fetch} [options.fetch]
 * @param {(ms: number) => Promise<void>} [options.sleep]
 */
export function createClient({
  token,
  fetch = globalThis.fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) {
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "openmacapps",
    "x-github-api-version": "2022-11-28",
    ...(token && { authorization: `Bearer ${token}` }),
  };

  /** One try. Returns the answer, or the problem and whether another try can help. */
  async function attempt(path) {
    try {
      const response = await fetch(API + path, { headers, signal: AbortSignal.timeout(30_000) });
      // The connection can also break while the body arrives, so read it here.
      if (response.ok) return { data: await response.json() };
      if (isRateLimited(response)) {
        return { error: new RateLimitError(`GitHub API rate limit reached on ${path}`) };
      }
      const { status } = response;
      const error = Object.assign(new Error(`GET ${path}: HTTP ${status}`), { status });
      return { error, canRetry: status >= 500 };
    } catch (cause) {
      return { error: new Error(`GET ${path}`, { cause }), canRetry: true };
    }
  }

  /** Returns the answer to a GET request. */
  async function request(path) {
    for (const delay of [...RETRY_DELAYS_MS, null]) {
      const { data, error, canRetry } = await attempt(path);
      if (!error) return data;
      if (!canRetry || delay === null) throw error;
      await sleep(delay);
    }
  }

  /** Like request, but a 404 means "there is none" instead of an error. */
  async function requestOrNull(path) {
    try {
      return await request(path);
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  }

  return { request, requestOrNull };
}

function isRateLimited(response) {
  if (response.status === 429) return true;
  return (
    response.status === 403 &&
    (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after"))
  );
}
