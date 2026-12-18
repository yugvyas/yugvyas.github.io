import { defineConfig, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import { SITE_URL } from './src/config.ts';

/**
 * A self-hosted variable font from a Fontsource package (latin subset only).
 * Astro's Fonts API serves the file from our own origin, writes the @font-face
 * rule (font-display: swap) and a metric-matched fallback to keep layout shift low.
 */
function fontsource({ name, cssVariable, file, fallbacks, stretch }) {
  return {
    provider: fontProviders.local(),
    name,
    cssVariable,
    fallbacks,
    options: {
      variants: [{ src: [file], weight: '100 900', style: 'normal', ...(stretch && { stretch }) }],
    },
  };
}

/** Design-only pages (e.g. /dev/fonts) exist under `astro dev` and never in a build. */
const devPages = {
  name: 'dev-pages',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({ pattern: '/dev/fonts', entrypoint: './src/dev-pages/fonts.astro' });
    },
  },
};

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  integrations: [mdx(), devPages],
  // Provisional pairing: Geist + Geist Mono, Archivo (expanded) for the navy band.
  // The alternatives are compared on /dev/fonts. Swapping is a change here plus the
  // three --font-* tokens in src/styles/tokens.css.
  fonts: [
    fontsource({
      name: 'Geist',
      cssVariable: '--font-geist',
      file: '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
    }),
    fontsource({
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      file: '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
      fallbacks: ['ui-monospace', 'monospace'],
    }),
    fontsource({
      name: 'Archivo',
      cssVariable: '--font-archivo',
      file: '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      stretch: '62% 125%',
    }),
  ],
});
