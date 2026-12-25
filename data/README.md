# App data

Each app is one file: `data/apps/<id>.yaml`. The file name is the app id, in lowercase words joined by hyphens.

- People write `name`, `description`, `category`, `subcategory`, `repository`, `install` and, optionally, `license` with `license_url`, `menu_bar` and `alternative_to`.
- Scripts write `github` and `bundle`. Leave them out of a new file. A missing section means "not checked yet".
- Scripts that a person runs write `icon` and `screenshots`. See [Icons](#icons) and [Screenshots](#screenshots).
- `bundle: null` means the project publishes no ready-made build.

Put versions and dates in quotes (`"13.0"`), otherwise YAML reads them as numbers and dates.

[`categories.yaml`](categories.yaml) lists the categories and their subcategories, with the names that people see.

Every field is described in [`schema/app.schema.json`](../schema/app.schema.json). [`test/fixtures/complete.yaml`](../test/fixtures/complete.yaml) is a made-up app with every field filled in.

Check your changes with `npm ci` and `npm run validate`.

## Icons

`icon` names the image copied from the app's repository: its commit and path, the license that covers it and, if known, the copyright holder. `terms_url` is the page where the project allows others to show its logo, if it has such rules. The copies are in [`site/public/icons`](../site/public/icons). They are not part of the public domain data in this folder, and the logos in them can be trademarks of their owners.

An app without this section gets an icon that the site draws. [CONTRIBUTING.md](../CONTRIBUTING.md#add-an-icon) explains which icons qualify and how to add them.

## Screenshots

`screenshots` lists images copied from the app's repository: the commit they come from, the license that covers them and, if the license names one, the copyright holder. The images themselves are in [`site/public/screenshots`](../site/public/screenshots) with the text of the license. They are not part of the public domain data in this folder.

[CONTRIBUTING.md](../CONTRIBUTING.md#add-screenshots) explains which images qualify and how to add them.

## GitHub data and project status

The [Update GitHub metadata](../.github/workflows/github-metadata.yml) workflow refreshes `github` in every file once a day. To run it on your machine, use `GITHUB_TOKEN=... npm run sync:github`.

`status` depends on the last commit to the default branch and the last stable release:

| Status | Meaning |
|---|---|
| `active` | a commit or a release in the last 180 days |
| `old-release` | the same, but the last release is more than 730 days old |
| `quiet` | no commit or release for more than 180 days |
| `inactive` | no commit or release for more than 730 days, or the repository is archived |

[METHODOLOGY.md](../METHODOLOGY.md#project-status) explains what it does and doesn't tell.

## Bundle data

The [Update bundle data](../.github/workflows/bundle-data.yml) workflow checks for new releases once a day. It downloads the Mac build of each app's latest GitHub release, or the one that Homebrew installs if the release has none, reads it without running it, and writes `bundle`.

To run it on your machine, use `npm run sync:bundles`. It needs [7-Zip](https://www.7-zip.org) (`7zz` or `7z`) on the path. Set `GITHUB_TOKEN` to raise the API rate limit.

- Name apps to limit the run: `npm run sync:bundles -- joplin stats`.
- An app whose latest release was already analysed is skipped. Add `--force` to analyse it again: `npm run sync:bundles -- --force joplin`.
- An app that can't be analysed makes the run fail, and its data stays as it was. The builds listed in [`known-failures.mjs`](../scripts/bundle/known-failures.mjs) only give a warning, as long as the error is the expected one.
- If no app is found, the file is left as it was and the output says which files there were.
