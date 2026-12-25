import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimitError, createClient, parseRepoUrl } from "../scripts/github/client.mjs";
import { fetchMetadata } from "../scripts/github/metadata.mjs";
import { describeError } from "../scripts/shared/cli.mjs";

const REPO = {
  full_name: "acme/notes",
  default_branch: "main",
  archived: false,
  stargazers_count: 42,
  license: { spdx_id: "MIT" },
  language: "Swift",
};
const COMMITS = [{ commit: { committer: { date: "2026-12-01T10:00:00Z" } } }];
const RELEASE = { tag_name: "v1.2", published_at: "2026-11-01T10:00:00Z" };

/** Answer each path from a list of [status, body, headers]; the last answer repeats. */
function setup(routes) {
  const calls = [];
  const fetch = async (url) => {
    const path = url.replace("https://api.github.com", "");
    calls.push(path);
    const answers = routes[path];
    if (!answers) return Response.json({}, { status: 404 });
    const [status, body, headers] = answers.length > 1 ? answers.shift() : answers[0];
    return Response.json(body ?? {}, { status, headers });
  };
  const client = createClient({ fetch, sleep: async () => {} });
  return { calls, fetchMetadata: (url) => fetchMetadata(client, url) };
}

const routes = (overrides = {}) => ({
  "/repos/acme/notes": [[200, REPO]],
  "/repos/acme/notes/commits?sha=main&per_page=1": [[200, COMMITS]],
  "/repos/acme/notes/releases/latest": [[200, RELEASE]],
  ...overrides,
});

test("parseRepoUrl accepts repository URLs only", () => {
  assert.deepEqual(parseRepoUrl("https://github.com/acme/notes.app"), { owner: "acme", name: "notes.app" });
  assert.deepEqual(parseRepoUrl("https://github.com/acme/notes.git"), { owner: "acme", name: "notes" });
  assert.throws(() => parseRepoUrl("https://github.com/acme"), /Not a GitHub/);
  assert.throws(() => parseRepoUrl("https://gitlab.com/acme/notes"), /Not a GitHub/);
});

test("collects all fields", async () => {
  const { fetchMetadata } = setup(routes());
  assert.deepEqual(await fetchMetadata("https://github.com/acme/notes"), {
    fullName: "acme/notes",
    renamed: false,
    archived: false,
    stars: 42,
    license: "MIT",
    language: "Swift",
    lastCommitAt: "2026-12-01T10:00:00Z",
    lastRelease: { tag: "v1.2", publishedAt: "2026-11-01T10:00:00Z" },
  });
});

test("a missing release, license or language becomes null", async () => {
  const { fetchMetadata } = setup(
    routes({
      "/repos/acme/notes": [[200, { ...REPO, license: { spdx_id: "NOASSERTION" }, language: null }]],
      "/repos/acme/notes/releases/latest": [[404]],
    }),
  );
  const data = await fetchMetadata("https://github.com/acme/notes");
  assert.equal(data.license, null);
  assert.equal(data.language, null);
  assert.equal(data.lastRelease, null);
});

test("a renamed repository is followed and reported", async () => {
  const { calls, fetchMetadata } = setup(routes({ "/repos/old/notes": [[200, REPO]] }));
  const data = await fetchMetadata("https://github.com/old/notes");
  assert.equal(data.renamed, true);
  assert.equal(calls[1], "/repos/acme/notes/commits?sha=main&per_page=1");
});

test("server errors are retried, a missing repository is not", async () => {
  const flaky = setup(routes({ "/repos/acme/notes": [[502], [200, REPO]] }));
  assert.equal((await flaky.fetchMetadata("https://github.com/acme/notes")).stars, 42);

  const missing = setup({});
  await assert.rejects(missing.fetchMetadata("https://github.com/acme/gone"), /HTTP 404/);
  assert.equal(missing.calls.length, 1);
});

test("a spent quota is a RateLimitError, a plain 403 is not", async () => {
  const limited = setup({ "/repos/acme/notes": [[403, {}, { "x-ratelimit-remaining": "0" }]] });
  await assert.rejects(limited.fetchMetadata("https://github.com/acme/notes"), RateLimitError);

  const forbidden = setup({ "/repos/acme/notes": [[403]] });
  await assert.rejects(
    forbidden.fetchMetadata("https://github.com/acme/notes"),
    (error) => !(error instanceof RateLimitError) && /HTTP 403/.test(error.message),
  );
});

test("an answer that breaks off is retried", async () => {
  const brokenBody = new ReadableStream({ start: (stream) => stream.error(new Error("terminated")) });
  const answers = [new Response(brokenBody), Response.json({ ok: true })];
  const client = createClient({ fetch: async () => answers.shift(), sleep: async () => {} });
  assert.deepEqual(await client.request("/rate_limit"), { ok: true });
});

test("a network error is retried twice and names its reason", async () => {
  const waits = [];
  const fetch = async () => {
    throw new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED") });
  };
  const client = createClient({ fetch, sleep: async (ms) => waits.push(ms) });
  await assert.rejects(client.request("/rate_limit"), (error) => {
    assert.equal(describeError(error), "GET /rate_limit: fetch failed: connect ECONNREFUSED");
    return true;
  });
  assert.deepEqual(waits, [1000, 4000]);
});
