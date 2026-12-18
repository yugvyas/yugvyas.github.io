# Yug Vyas, portfolio

Source for [yugvyas.github.io](https://yugvyas.github.io), a static site built with Astro.

## Development

Requires Node 22 (see `.nvmrc`).

```sh
npm ci
npm run dev        # local dev server
npm run build      # static build into dist/
npm run preview    # serve the build
```

## Tests

```sh
npm run check      # astro check (types)
npm test           # unit tests (Vitest)
npx playwright install chromium
npm run test:e2e   # builds, previews and runs Playwright
```

## Design pages

`/dev/fonts` compares the candidate font pairings on the site's own content. It exists only
under `npm run dev` and is never part of a build. Fonts are self-hosted from Fontsource
packages through Astro's Fonts API (`astro.config.mjs`); the page uses them through the
`--font-sans`, `--font-mono` and `--font-display` tokens in `src/styles/tokens.css`.
