# openmacapps: roadmap

An open catalogue of open source apps for macOS with measured data: whether an app is native, how much memory it uses, how active the project is and whether it works on the current macOS.

Positioning: open alternatives to paid Mac apps. Paid apps are not listed in the catalogue, but they are mentioned as what we replace.

## Principles

- Only apps with open source code and a public GitHub repository.
- The project itself is open source too: both the code and the data are open.
- A static site without a backend or a database.
- No accounts, passwords or payments.
- Changes come through pull requests and issues.
- Every number has a source and the date it was checked.
- Analytics without cookies.

## What we don't do

- Closed source and proprietary apps.
- Affiliate links and paid ratings.
- User reviews and comments on the site.

## App data

| Field | Where it comes from | In the MVP |
|---|---|---|
| Name, category, link to the repository | by hand, through a pull request | required |
| License, stars, language, last commit, last release | GitHub API, automatically | required |
| Project status: active, old release, quiet, inactive | calculated from the dates of commits and releases | required |
| Native or Electron, framework | from the bundle of the latest release | required if there is a ready-made build |
| Size, Apple Silicon, minimum macOS | from the bundle of the latest release | required if there is a ready-made build |
| Install method: Homebrew, download, build from source only | by hand or automatically | required |
| Which paid apps it replaces | by hand | optional |
| Idle memory | measured automatically in CI | optional |
| Works on the current macOS | launched in CI | optional |

If memory has not been measured, the app page says "not measured yet".

## MVP: the catalogue works

Goal: a live site with honest data on a small set of apps.

- Repository: one data file per app, a schema and a schema check in CI.
- 50–100 apps in 3–4 categories (notes, tasks, screenshots, menu bar utilities).
- A scheduled GitHub Action reads data from the GitHub API and updates the project status.
- A script reads the bundle of the latest release and fills in the fields about native code and compatibility.
- A static site: a home page with search and filters (category, native or not, license, activity) and an app page.
- README, CONTRIBUTING, METHODOLOGY and issue templates.
- Licenses: one for the code and one for the data.
- Automatic deployment to free hosting on merge.

Done when: the site is live, anyone can add an app through a pull request, and the GitHub data is updated without human involvement.

## v1: traffic and measurements

Goal: people have a reason to come from search, and app pages show memory use.

- "Open source alternatives to X" pages, generated from the data.
- Automatic memory measurement in CI on GitHub's macOS runners: install, launch, measure when idle. The result is marked as measured automatically.
- Categories and collections by profession.
- "My set": stored in the browser, with a link to share it and a script that installs it through Homebrew.
- A mark on abandoned projects, and an RSS feed of changes.
- Analytics without cookies.

## v2: community and growth

Goal: the catalogue grows without the manual work of one person.

- Badges for authors' READMEs ("Native · 84 MB · checked") that link to the app page.
- A bot that looks for new apps by GitHub topics and releases and suggests them through issues.
- A CLI for contributors: one command measures an app on a real Mac and takes the median of several runs.
- A compatibility tracker for new macOS versions: launches every app on the new runner image.
- A sponsor slot, always labelled as such.

## v3: platform

Goal: the data is used outside the site.

- An open data dump and a static JSON API.
- Privacy labels: network, permissions, trackers.
- A history of measurements by app version.
- Localisation.

## To decide before the start

1. **Data schema.** File format, required and optional fields. Changing the schema after 100 apps is expensive.
2. **What counts as open source.** Only OSI-approved licenses, or any open code. A separate question: projects whose code is open but whose ready-made build is paid.
3. **Apps without a ready-made build.** Whether to accept projects that have to be built from source, and how to fill in the bundle fields for them.
4. **Measurement method.** Which memory metric to use, under what conditions, and how to label the source.
5. **Project licenses.** One for the code, another for the data. The data license decides whether others can reuse the data.
6. **Threshold for inclusion.** A minimum of stars or activity, so that the catalogue does not fill up with abandoned experiments.
7. **Name and domain.** Whether the name is free and whether similar projects exist.
8. **Site language.** Only English at the start, or several languages at once.
9. **Stack and hosting.** The static site generator and the place to deploy to.
10. **Time for maintenance.** How many hours a week there are for reviewing pull requests.
