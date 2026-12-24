# Methodology

This page explains where each fact in the catalogue comes from and what it does and doesn't tell you.

## Three sources

| Section of an app file | Written by | Contents |
|---|---|---|
| Top-level fields | People, through pull requests | Name, description, category, repository, install methods, paid apps it replaces |
| `github` | A script that reads the GitHub API | License, stars, language, last commit, last release, project status |
| `bundle` | A script that reads the app's latest release | Native or Electron, framework, size, Apple Silicon support, minimum macOS |

Both scripted sections have a `checked_at` time in UTC. A missing section means that the app has not been checked yet. An empty value (`null`) means that it was checked and there was nothing to report, for example a project without releases.

## GitHub data

A [scheduled workflow](.github/workflows/github-metadata.yml) refreshes this section for every app once a day.

| Field | Meaning |
|---|---|
| `license` | The SPDX id that GitHub detects. `null` if there is no license file or GitHub can't identify it, so `null` does not prove that a project has no license. Whether the license is OSI-approved is checked by a person when the app is added |
| `stars` | Number of stars |
| `language` | The main language GitHub reports for the repository. It is not always the language of the Mac app, especially in cross-platform projects |
| `last_commit_at` | Date of the latest commit on the default branch. Work on other branches does not count |
| `last_release` | The release GitHub marks as latest. Drafts, pre-releases and tags without a release do not count. `null` if there is none |
| `archived` | Whether the owner archived the repository |

If GitHub can't be read for an app, its file keeps the previous data and the previous `checked_at`, and the workflow run is marked as failed. A renamed repository is still read under its old address, and the run shows a warning so that the address can be corrected.

### Project status

The status depends on the last commit or the last release, whichever is newer. The limits are set in [`status.mjs`](scripts/github/status.mjs):

| Status | Last activity |
|---|---|
| `active` | Up to 180 days ago |
| `slow` | More than 180 and up to 730 days ago |
| `abandoned` | More than 730 days ago, or the repository is archived |

The status only measures activity. A small, finished app can be `slow` and still work well, and a commit that only touches documentation counts as activity.
