# openmacapps

https://toni77777.github.io/openmacapps/

An open catalogue of open source apps for macOS, with facts that are checked instead of claimed: whether an app is native or Electron, how large it is, whether it runs natively on Apple Silicon, and whether the project is still maintained.

The catalogue is in early development. The data is in this repository, one file per app in [`data/apps`](data/apps), and the [website](site) is built from it.

## What makes it different

- Only apps with an OSI-approved open source license, a public GitHub repository and no closed source parts in their builds.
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
| [`scripts`](scripts) | Validation, GitHub metadata (`github`), bundle analysis (`bundle`), copying icons and screenshots, and the code they share (`shared`) |
| [`site/public/icons`](site/public/icons) | Icons of the apps, each with its license |
| [`site/public/screenshots`](site/public/screenshots) | Screenshots of the apps, each with its license |
| [`site`](site) | The website, with [its own instructions](site/README.md) |
| [`test`](test) | Tests |
| [`roadmap.md`](roadmap.md) | Plans for the project |

## Trademarks

Product names and trademarks belong to their owners and are used here only to identify the products. This is an independent project. It is not affiliated with, sponsored by or endorsed by Apple Inc. or any other company whose products it names. Mac and macOS are trademarks of Apple Inc., registered in the U.S. and other countries and regions.

If you own a product named here and something about it is wrong, [open an issue](https://github.com/Toni77777/openmacapps/issues/new/choose).

## License

The code is under the [MIT License](LICENSE). Everything in [`data`](data) is dedicated to the public domain under [CC0 1.0](data/LICENSE), so you can reuse it without asking or giving credit. The apps themselves keep their own licenses.

The icons in [`site/public/icons`](site/public/icons) and the screenshots in [`site/public/screenshots`](site/public/screenshots) are not covered by either. They come from the repositories of the apps and stay under the license of each app, which is stored next to them or named in its data file. The icons are logos and can also be trademarks of their owners; they are shown only to identify the apps. If you own one and want it changed or removed, [open an issue](https://github.com/Toni77777/openmacapps/issues/new/choose).
