// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import sitio from './config/sitio.json' with { type: 'json' };

export default defineConfig({
  // La URL pública sale de /config/sitio.json (se usa en el sitemap y en Open Graph)
  site: sitio.url,
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
