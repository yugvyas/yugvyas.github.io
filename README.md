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
