# App data

Each app is one file: `data/apps/<id>.yaml`. The file name is the app id, in lowercase words joined by hyphens.

- People write `name`, `description`, `category`, `repository`, `install` and, optionally, `replaces`.
- Scripts write `github` and `bundle`. Leave them out of a new file. A missing section means "not checked yet".
- `bundle: null` means the project publishes no ready-made build.

Put versions and dates in quotes (`"13.0"`), otherwise YAML reads them as numbers and dates.

Every field is described in [`schema/app.schema.json`](../schema/app.schema.json). [`test/fixtures/complete.yaml`](../test/fixtures/complete.yaml) is a made-up app with every field filled in.

Check your changes with `npm ci` and `npm run validate`.
