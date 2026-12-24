# Contributing

Thank you for helping. The most useful contributions are new apps and corrections to existing ones.

## Which apps qualify

An app belongs in the catalogue if:

- it runs on macOS;
- its source code is in a public GitHub repository, under a license [approved by the OSI](https://opensource.org/licenses);
- it fits one of the [categories](#categories).

An app without a ready-made build also qualifies. Use `source` as its install method.

Closed source apps, and apps whose license restricts who can use them or for what, are not listed. Closed source products are only named in `alternative_to`.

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
| `install` | yes | Every supported way to install the app, best one first |
| `menu_bar` | no | `true` if people mainly use the app from its menu bar icon. Leave it out otherwise |
| `alternative_to` | no | Closed source products that do a similar job. See [the rules](#naming-other-products) |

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

## Correct an app

- **A field from the table above:** edit the file and open a pull request.
- **Anything under `github` or `bundle`:** open a [Wrong data](https://github.com/Toni77777/openmacapps/issues/new?template=wrong-data.yml) issue. The scripts would overwrite a manual edit, so the cause has to be fixed instead.

## Change the code

Run `npm test` and `npm run validate` before you open a pull request. Write code, comments and documentation in English. If you change how a fact is collected or calculated, update [METHODOLOGY.md](METHODOLOGY.md) in the same pull request.

## License of your contribution

By contributing, you agree that your changes in [`data`](data) are released under [CC0 1.0](data/LICENSE) and all other changes under the [MIT License](LICENSE).
