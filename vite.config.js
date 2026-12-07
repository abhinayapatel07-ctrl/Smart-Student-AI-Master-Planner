import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative asset paths keep the build working on GitHub Pages project sites
  // (https://<user>.github.io/<repo>/) as well as on custom domains.
  base: './',
})
