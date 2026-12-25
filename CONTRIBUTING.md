# Contributing

Thank you for helping. The most useful contributions are new apps and corrections to existing ones.

## Which apps qualify

An app belongs in the catalogue if:

- it runs on macOS;
- its source code is in a public GitHub repository, under a license [approved by the OSI](https://opensource.org/licenses);
- its ready-made builds have no closed source parts, such as paid features or a private component that is missing from the repository;
- it fits one of the [categories](#categories).

The license has to be clear. If it is not certain which license applies, or whether a build has closed source parts, the app stays out until the project or another reliable source confirms it.

An app without a ready-made build also qualifies. Use `source` as its install method.

A closed source server that the app connects to does not rule it out, and neither do the frameworks that come with macOS. Closed source apps, and apps whose license restricts who can use them or for what, are not listed. Closed source products are only named in `alternative_to`.

## Suggest an app without writing a file

Open an [Add an app](https://github.com/Toni77777/openmacapps/issues/new?template=add-app.yml) issue.

## Add an app yourself

1. Fork the repository and create a branch from `main`.
2. Create `data/apps/<id>.yaml`. The id is the app name in lowercase, with words joined by hyphens, for example `my-notes`.
3. Fill in the fields that people write:

   ```yaml
   name: My Notes
   description: Keeps Markdown notes in a folder of plain text files.
   category: notes
   subcategory: markdown-editors
   repository: https://github.com/example/my-notes
   install:
     - method: homebrew
       cask: my-notes
     - method: download
       url: https://github.com/example/my-notes/releases/latest
   alternative_to:
     - Example Notes Pro
   ```

4. Check the file:

   ```sh
   npm ci
   npm run validate
   ```

5. Open a pull request. The same check runs there.

### Fields

| Field | Required | What to write |
|---|---|---|
| `name` | yes | The name as the app's authors write it |
| `description` | yes | One neutral sentence that says what the app does, 10 to 160 characters |
| `category` | yes | The one category that fits best |
| `subcategory` | yes | The one subcategory of that category that fits best |
| `repository` | yes | The GitHub address, without a trailing slash or `.git` |
| `license`, `license_url` | no | The license, only if GitHub can't identify it. See [below](#license) |
| `install` | yes | Every supported way to install the app, best one first |
| `menu_bar` | no | `true` if people mainly use the app from its menu bar icon. Leave it out otherwise |
| `alternative_to` | no | Closed source products that do a similar job. See [the rules](#naming-other-products) |

### License

GitHub usually identifies the license, and then a script fills it in. If the About box of the repository shows "View license" or no license at all, read the license file and the README and add both fields:

```yaml
license: GPL-3.0
license_url: https://github.com/example/my-notes/blob/<commit>/LICENSE
```

- `license` is the license of the source code of the whole app, as an SPDX id. Write it as GitHub does, without `-only` or `-or-later`: `GPL-3.0`, not `GPL-3.0-or-later`.
- Join two licenses with `OR` if people can choose, and with `AND` if parts of the app have different ones.
- `license_url` is the file where the project says so, at the commit that you read. Press <kbd>y</kbd> on the page of the file to get that address.

### Naming other products

`alternative_to` names products of other companies, so keep it factual:

- Name a product only if its main purpose is also the main purpose of the app. A shared feature is not enough.
- Write the name as its owner writes it. Don't add logos, icons or slogans.
- Don't say what the product costs, and don't say that an app is better than it, replaces it or copies it.

### Categories

Pick the category that describes what people mainly use the app for, not where the app appears. A calendar in the menu bar belongs in `tasks` and has `menu_bar: true`.

Each category has subcategories. [`data/categories.yaml`](data/categories.yaml) lists their ids.

| `category` | Apps |
|---|---|
| `notes` | Notes, knowledge bases, Markdown and handwriting |
| `tasks` | To-do lists, planning, timers, time tracking and calendars |
| `documents` | PDF, scanning, office documents, references and long texts |
| `books` | E-books and comics |
| `photo` | Photo editing, viewing and conversion |
| `design` | Drawing, animation, diagrams and fonts |
| `3d` | 3D modelling, technical drawings and 3D printing |
| `video` | Video playback, editing, conversion and subtitles |
| `audio` | Music, sound recording, sound control and transcription |
| `screenshots` | Screenshots and screen recording |
| `files` | File transfer, synchronisation, downloads, archives and backup |
| `internet` | Browsers, news feeds and remote access |
| `chat` | Email, messengers, team chat and calls |
| `security` | Passwords, encryption, VPN and protection from malware |
| `system` | System monitors, battery, displays, settings and app updates |
| `windows-input` | Window management, keyboard, mouse, trackpad and tools that change the menu bar |
| `utilities` | Clipboard, text, launchers, automation, virtual machines and Quick Look |
| `developer` | Editors, terminals, databases, Git, APIs and containers |

### Install methods

`install` accepts three methods:

- `homebrew`, with the `cask` token from `brew install --cask <token>`
- `download`, with the `url` of the page that has the latest build
- `source`, for apps that people build themselves

Leave out `github` and `bundle`. Scripts write them, as described in [METHODOLOGY.md](METHODOLOGY.md).

## Add an icon

An icon is a logo, so a license for the code is not always enough. An app keeps the icon that the site draws unless all of this is true:

- The icon is stored in the app's own repository, and it is the icon that the app has on a Mac or the same drawing.
- The repository's license covers it. Read the license file, the README and any license, brand or trademark file. If one of them excludes the logo or sets other terms for it, follow those.
- The project has no logo or trademark rules, or its rules allow others to show the logo to refer to the app. Look on the project's website too. If the rules ask for permission, or it stays unclear, skip the icon.
- It doesn't contain somebody else's logo, such as Apple's, or an image from an icon site whose terms are not clear.

Then run the script:

```sh
npm run add:icon -- --license MIT --credit "Example Authors" my-notes build/icon.icns
```

It takes `.icns`, `.png` and `.svg` files. The options are the same as for [screenshots](#add-screenshots), and two more: `--terms` is the address of the project's rules for its logo, and `--license-url` is the address of the license text when the repository has no copy of it.

The script only changes the size and the empty margin of the icon. Don't recolour, crop or redraw it. If a project asks to have its icon removed, delete the `icon` section and the folder `site/public/icons/<id>`.

## Add screenshots

Screenshots come only from the app's own repository. Check all of this first:

- The repository's license covers the image. Read the license file, the README and any license, brand or trademark file near the image. If any of them sets other terms for images, follow those, and skip the image if they forbid changes or commercial use, or ask for permission. If it stays unclear, skip it.
- The image is stored in the repository. An image that the README loads from another site is not covered.
- It shows the app on a Mac. Skip logos, banners and instructions.
- It doesn't show somebody else's work or personal data as its main content, such as film posters, album covers, book pages, photos of people or real conversations.

Then run the script with one to four paths, the best image first:

```sh
npm run add:screenshots -- --license MIT --credit "Example Authors" my-notes docs/main.png docs/dark.png
```

`--license` is the SPDX id of the license that covers the images. `--credit` is the copyright holder as the license names them; leave it out if it names nobody. The script takes the license text from the root of the repository. Use `--license-file` if it is somewhere else. It needs [Git](https://git-scm.com).

The script replaces the screenshots that the app already has. To remove them, delete the `screenshots` section and the folder `site/public/screenshots/<id>`.

## Correct an app

- **A field from the table above:** edit the file and open a pull request.
- **Anything under `github` or `bundle`:** open a [Wrong data](https://github.com/Toni77777/openmacapps/issues/new?template=wrong-data.yml) issue. The scripts would overwrite a manual edit, so the cause has to be fixed instead.

## Change the code

Run `npm test` and `npm run validate` before you open a pull request. Write code, comments and documentation in English. If you change how a fact is collected or calculated, update [METHODOLOGY.md](METHODOLOGY.md) in the same pull request.

## License of your contribution

By contributing, you agree that your changes in [`data`](data) are released under [CC0 1.0](data/LICENSE) and all other changes under the [MIT License](LICENSE). Icons and screenshots keep the license of the app they come from.
