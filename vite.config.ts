import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the build works on GitHub Pages (sub-path) or any static host.
export default defineConfig({
  base: './',
  plugins: [react()],
})
