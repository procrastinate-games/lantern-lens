import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
const version = process.env.VITE_GAME_VERSION || JSON.parse(readFileSync('package.json')).version
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  server: { port: 3000 },
  build: { target: 'es2022', assetsInlineLimit: 100000, chunkSizeWarningLimit: 650, modulePreload: false },
})
