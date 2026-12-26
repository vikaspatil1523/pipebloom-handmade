import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { storeConfig, fullName } from './src/data/storeConfig.js'

// GitHub Pages serves this site from https://<user>.github.io/pipebloom-handmade/
// If you rename the repository, change `base` to match. With a custom domain use '/'.
export default defineConfig({
  base: '/pipebloomcreations/',
  plugins: [
    react(),
    {
      name: 'store-meta',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%STORE_NAME%', fullName)
          .replaceAll('%STORE_CATEGORY%', storeConfig.category.replaceAll('&', '&amp;'))
          .replaceAll('%STORE_COLOR%', storeConfig.colors.primary),
    },
  ],
})
