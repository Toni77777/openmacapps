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
 * Create a function that reads the metadata of one repository.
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
    "user-agent": "openmacapps-metadata-sync",
    "x-github-api-version": "2022-11-28",
    ...(token && { authorization: `Bearer ${token}` }),
  };

  async function request(path) {
    for (let attempt = 0; ; attempt++) {
      let response;
      let failure;
      try {
        response = await fetch(API + path, { headers, signal: AbortSignal.timeout(30_000) });
      } catch (error) {
        failure = error;
      }
      if (response?.ok) return response.json();

      if (response && isRateLimited(response)) {
        throw new RateLimitError(`GitHub API rate limit reached on ${path}`);
      }
      const retryable = !response || response.status >= 500;
      if (!retryable || attempt >= RETRY_DELAYS_MS.length) {
        const reason = response ? `HTTP ${response.status}` : failure.message;
        throw Object.assign(new Error(`GET ${path}: ${reason}`), { status: response?.status });
      }
      await sleep(RETRY_DELAYS_MS[attempt]);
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

  return async function fetchMetadata(repoUrl) {
    const { owner, name } = parseRepoUrl(repoUrl);
    const repo = await request(`/repos/${owner}/${name}`);
    // Use the name from the response, because a renamed repository answers under its old one.
    const base = `/repos/${repo.full_name}`;
    const branch = encodeURIComponent(repo.default_branch);
    const [commit] = await request(`${base}/commits?sha=${branch}&per_page=1`);
    const release = await requestOrNull(`${base}/releases/latest`);

    return {
      fullName: repo.full_name,
      renamed: repo.full_name.toLowerCase() !== `${owner}/${name}`.toLowerCase(),
      archived: repo.archived,
      stars: repo.stargazers_count,
      license: spdxId(repo.license),
      language: repo.language ?? null,
      lastCommitAt: commit.commit.committer.date,
      lastRelease: release && { tag: release.tag_name, publishedAt: release.published_at },
    };
  };
}

function isRateLimited(response) {
  if (response.status === 429) return true;
  return (
    response.status === 403 &&
    (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after"))
  );
}

/** GitHub reports NOASSERTION when there is a license file that it cannot identify. */
function spdxId(license) {
  const id = license?.spdx_id;
  return id && id !== "NOASSERTION" ? id : null;
}
