import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

// Static build into /docs for GitHub Pages. Assets go to /assets (no underscore folder).
export default defineConfig({
  site: 'https://vaibhav-kumar-dev.github.io',
  base: '/brightside-dental-booking',
  outDir: './docs',
  build: { assets: 'assets', format: 'directory' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] }
})
