import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Dua mode build:
//   npm run build        -> dist/index.html satu file (bisa dibuka langsung, tinggal upload)
//   npm run build:split  -> dist/ terpisah (assets terpisah, untuk hosting statis biasa)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
}))