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
| `lib` | Reading app files, search, filters and formatting |

Set `BASE_PATH` when the site is not served from the root of a domain, for example `BASE_PATH=/openmacapps`.

## Deployment

The [Site](../.github/workflows/site.yml) workflow builds every pull request. It publishes to GitHub Pages after a push to `main` and after the workflows that refresh the data.

Publishing is skipped until GitHub Pages is turned on: repository **Settings → Pages → Source: GitHub Actions**.
