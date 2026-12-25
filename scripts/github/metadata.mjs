import { parseRepoUrl } from "./client.mjs";

/** Read the metadata of one repository, using a client from createClient. */
export async function fetchMetadata({ request, requestOrNull }, repoUrl) {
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
}

/** GitHub reports NOASSERTION when there is a license file that it cannot identify. */
function spdxId(license) {
  const id = license?.spdx_id;
  return id && id !== "NOASSERTION" ? id : null;
}
