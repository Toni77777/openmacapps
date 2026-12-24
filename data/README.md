# App data

Each app is one file: `data/apps/<id>.yaml`. The file name is the app id, in lowercase words joined by hyphens.

- People write `name`, `description`, `category`, `repository`, `install` and, optionally, `replaces`.
- Scripts write `github` and `bundle`. Leave them out of a new file. A missing section means "not checked yet".
- `bundle: null` means the project publishes no ready-made build.

Put versions and dates in quotes (`"13.0"`), otherwise YAML reads them as numbers and dates.

Every field is described in [`schema/app.schema.json`](../schema/app.schema.json). [`test/fixtures/complete.yaml`](../test/fixtures/complete.yaml) is a made-up app with every field filled in.

Check your changes with `npm ci` and `npm run validate`.

## GitHub data and project status

The [Update GitHub metadata](../.github/workflows/github-metadata.yml) workflow refreshes `github` in every file once a day. To run it on your machine, use `GITHUB_TOKEN=... npm run sync:github`.

`status` depends on the last commit to the default branch or the last stable release, whichever is newer:

| Status | Last activity |
|---|---|
| `active` | up to 180 days ago |
| `slow` | up to 730 days ago |
| `abandoned` | more than 730 days ago, or the repository is archived |
