import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { storeConfig } from './src/data/storeConfig.js'

// GitHub Pages serves this site from https://<user>.github.io/pipebloom-handmade/
// If you rename the repository, change `base` to match. With a custom domain use '/'.
export default defineConfig({
  base: '/pipebloom-handmade/',
  plugins: [
    react(),
    {
      name: 'store-meta',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%STORE_NAME%', storeConfig.brandName)
          .replaceAll('%STORE_TAGLINE%', storeConfig.tagline)
          .replaceAll('%STORE_COLOR%', storeConfig.colors.primary),
    },
  ],
})
