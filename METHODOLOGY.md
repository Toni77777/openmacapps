# Methodology

This page explains where each fact in the catalogue comes from and what it does and doesn't tell you.

## Where the data comes from

| Section of an app file | Written by | Contents |
|---|---|---|
| Top-level fields | People, through pull requests | Name, description, category, subcategory, whether it is a menu bar app, repository, license if GitHub can't identify it, install methods, products it is an alternative to |
| `screenshots` | A script that a person runs after checking the license | Images copied from the app's repository, with their license |
| `github` | A script that reads the GitHub API | License, stars, language, last commit, last release, project status |
| `bundle` | A script that reads the app's latest release | Native or Electron, framework, size, Apple Silicon support, minimum macOS |

`github` and `bundle` have a `checked_at` time in UTC. A missing section means that there is no data yet. An empty value (`null`) means that the app was checked but the fact doesn't exist or couldn't be determined, for example the last release of a project that has none.

## License and closed source parts

An app is listed only if its license is clear and its ready-made builds have no closed source parts. A person checks this from what the project and package maintainers say. An app stays out while either point is in doubt, for example when a project doesn't say which of its paid features are in the build. The license is the one that the project names for its source code. Logos, icons and other artwork in an app can have other terms. If GitHub can't identify the license, a person reads it in the repository, and the app page links to the file at the commit that was read. This is not repeated for every release, so a later change of the license can be missed.

No script compares a build with its source code, so a closed part that nobody has written about can be missed. If you know of one, open a [Wrong data](https://github.com/Toni77777/openmacapps/issues/new?template=wrong-data.yml) issue.

## Alternatives

`alternative_to` names closed source products that do a similar job. A person decides this from what both projects say about themselves. It does not mean that the features are the same, that the app works with the product's files, or that the owner of the product has anything to do with the app or with this catalogue.

## Screenshots

`screenshots` lists images from the app's own repository. A person picks them and checks that the license covers them, and a script copies them, cuts off window shadows and makes them smaller. `commit` shows which version of the repository they come from, so they can be older than the latest release. An app has no screenshots if its repository has none that qualify under [the rules](CONTRIBUTING.md#add-screenshots).

## GitHub data

A [scheduled workflow](.github/workflows/github-metadata.yml) refreshes this section for every app once a day.

| Field | Meaning |
|---|---|
| `license` | The SPDX id that GitHub detects. `null` if there is no license file or GitHub can't identify it, so `null` does not prove that a project has no license. The site then shows the license that [a person has read](#license-and-closed-source-parts). Whether the license is OSI-approved is checked by a person when the app is added |
| `stars` | Number of stars |
| `language` | The main language GitHub reports for the repository. It is not always the language of the Mac app, especially in cross-platform projects |
| `last_commit_at` | Date of the latest commit on the default branch. Work on other branches does not count |
| `last_release` | The release GitHub marks as latest. Drafts, pre-releases and tags without a release do not count. `null` if there is none |
| `archived` | Whether the owner archived the repository |

If GitHub can't be read for an app, its file keeps the previous data and the previous `checked_at`, and the workflow run is marked as failed. A renamed repository is still read under its old address, and the run shows a warning so that the address can be corrected.

### Project status

The status answers whether a project is still alive. It is calculated from `last_commit_at`, `last_release` and `archived`. The limits are set in [`status.mjs`](scripts/github/status.mjs):

| Status | On the site | Meaning |
|---|---|---|
| `active` | Active | A commit or a release in the last 180 days, and the last release is at most 730 days old |
| `old-release` | Old release | A commit in the last 180 days, but the last release is more than 730 days old |
| `quiet` | Quiet | The newer of the last commit and the last release is more than 180 and up to 730 days old |
| `inactive` | Inactive | Both are more than 730 days old, or the owner archived the repository |

A project without releases on GitHub is judged by its commits alone. Many large projects, such as Firefox and Blender, publish their releases elsewhere.

What the status does not tell:

- **Whether the app works.** A small, finished app can be `quiet` or `inactive` and still work well. That is why the site doesn't call a project abandoned.
- **What changed.** A commit that only touches documentation counts as activity.
- **Whether there are test builds.** Pre-releases don't count, so a project that has only published those for more than two years is `old-release`.

## Bundle data

A [scheduled workflow](.github/workflows/bundle-data.yml) looks for new releases once a day. It downloads the Mac build of the app's latest GitHub release, unpacks it and reads the files inside. It never runs the app. A release that was already checked is not downloaded again, so `checked_at` can be older than a day. `release_tag` shows which version was checked, and `source_url` shows which file.

### Which file is checked

The script reads `.dmg`, `.zip`, `.pkg` and tar files. Among them, it prefers files marked for macOS, then universal builds, then builds for Apple Silicon.

Some projects do not attach a Mac build to their latest GitHub release. If such an app can be installed with Homebrew, the script reads the file that Homebrew downloads, which usually comes from the project's own site. `release_tag` is then the version in Homebrew. If that fails too, it takes the newest of the last 30 GitHub releases with a file for macOS, which can be a pre-release or older than the latest release.

Installer apps are ignored unless the app itself is inside. If no source has a file with an app in it, the data stays as it was. `bundle: null` is written only for apps whose sole install method is `source`.

### Native, Electron or other

| `runtime` | Meaning |
|---|---|
| `electron` | The app contains the Electron framework |
| `other` | The app uses another cross-platform toolkit, such as Qt, Flutter, Tauri or Java, or it draws its own interface and the toolkit was not recognised |
| `native` | None of the above was found and there is evidence of Apple's own frameworks: Swift code, interface files made with Xcode, or Objective-C code in an app that is not written in C++, Rust or Go |

`framework` names the toolkit. For native apps it is one of these:

| `framework` | Meaning |
|---|---|
| `SwiftUI` | The app starts as a SwiftUI app, or uses SwiftUI without linking AppKit directly |
| `AppKit + SwiftUI` | The app starts through AppKit and also links SwiftUI |
| `AppKit` | The app links AppKit and not SwiftUI |
| `Mac Catalyst` | An iPad app built for the Mac |

`null` means that the framework could not be determined.

The script recognises toolkits by the files and code they leave in the app. A toolkit it doesn't know can be reported as `native`, and `native` says nothing about how much of the interface is a web page. If you see a mistake, open a [Wrong data](https://github.com/Toni77777/openmacapps/issues/new?template=wrong-data.yml) issue. The full list of toolkits is in [`analyse.mjs`](scripts/bundle/analyse.mjs).

### Size and compatibility

| Field | Meaning |
|---|---|
| `size_bytes` | Total size of the files in the unpacked app, not of the download. A universal build is larger because it contains code for both processors |
| `architectures` | `arm64` means that the app runs natively on Apple Silicon, `x86_64` that it runs on Intel Macs. If a release has a separate file for each processor, both are counted |
| `min_macos` | The minimum macOS version the app declares. If it declares none, the version its main executable was built for |

The filter "Native and light" on the site shows apps with the `runtime` `native` and a `size_bytes` below 50 MB (50,000,000 bytes). Apps whose build has not been read are left out, because their size is not known.

When a release has separate files, every field except `architectures` describes the file in `source_url`. The minimum macOS version is what the developer states. The catalogue does not test whether the app works on that version or on the current one.
