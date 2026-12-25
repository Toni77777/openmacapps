# Site

The catalogue website: a static export built with Next.js, React and TypeScript from the files in [`data/apps`](../data/apps).

```sh
cd site
npm ci
npm run dev        # http://localhost:3000
npm run build      # writes the site to out/
npm run lint
npm run typecheck
npm test
```

| Path | Contents |
|---|---|
| `app` | Pages and global styles |
| `components` | Interface parts |
| `lib` | Everything that is not interface: reading app files, the facts that lists show (`entry.ts`), filters, addresses and formatting |
| `test`, `testing` | Tests, and the made-up apps that they use |
| `public/icons` | Icons of the apps, each with its license. [How to add them](../CONTRIBUTING.md#add-an-icon) |
| `public/screenshots` | Screenshots of the apps, each with its license. [How to add them](../CONTRIBUTING.md#add-screenshots) |

An app whose data file has an `icon` section is shown with its own icon. The others get one drawn from a [Lucide](https://lucide.dev) glyph: `lib/glyphs.ts` picks it, and an app without an entry gets the glyph of its category. The cover of an app page takes its colours from the same glyph entry. Categories, with their labels and glyphs, are listed in `lib/categories.ts`, and the panels on the home page in `lib/picks.ts`.

The build draws a preview picture for shared links of the home page and of every app in `app/previews`, and lists the pages for search engines in `sitemap.xml`. Both need the full address of the site, which is `SITE_URL` in `lib/site.ts`.

Set `BASE_PATH` when the site is not served from the root of a domain, for example `BASE_PATH=/openmacapps`.

## Deployment

The [Site](../.github/workflows/site.yml) workflow builds every pull request. It publishes to GitHub Pages after a push to `main` and after the workflows that refresh the data.

Publishing is skipped until GitHub Pages is turned on: repository **Settings → Pages → Source: GitHub Actions**.
