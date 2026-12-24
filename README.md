# openmacapps

An open catalogue of open source apps for macOS, with facts that are checked instead of claimed: whether an app is native or Electron, how large it is, whether it runs natively on Apple Silicon, and whether the project is still maintained.

The catalogue is in early development. The data is in this repository, one file per app in [`data/apps`](data/apps), and the [website](site) is built from it.

## What makes it different

- Only apps with an OSI-approved open source license and a public GitHub repository.
- Technical facts come from the app's latest release and from the GitHub API. Each set of facts has the date it was checked. [METHODOLOGY.md](METHODOLOGY.md) explains how they are obtained.
- No paid ratings, affiliate links or user reviews.
- Anyone can suggest or correct an app through an issue or a pull request.

## Add or correct an app

You don't need to write code. [Open an issue](https://github.com/Toni77777/openmacapps/issues/new/choose), or follow [CONTRIBUTING.md](CONTRIBUTING.md) to add the file yourself.

## Work on the project

You need [Node.js](https://nodejs.org) 22 or later.

```sh
npm ci
npm run validate   # check the app files against the schema
npm test           # run the tests
```

| Path | Contents |
|---|---|
| [`data/apps`](data/apps) | The catalogue, one YAML file per app |
| [`schema/app.schema.json`](schema/app.schema.json) | Every field of an app file |
| [`scripts`](scripts) | Validation and data collection |
| [`site`](site) | The website, with [its own instructions](site/README.md) |
| [`test`](test) | Tests |
| [`roadmap.md`](roadmap.md) | Plans for the project, in Russian |

## License

The code is under the [MIT License](LICENSE). Everything in [`data`](data) is dedicated to the public domain under [CC0 1.0](data/LICENSE), so you can reuse it without asking or giving credit. The apps themselves keep their own licenses.
