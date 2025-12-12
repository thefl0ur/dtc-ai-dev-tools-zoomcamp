import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      external: ['pyodide'], // Mark pyodide as external to avoid bundling
      output: {
        globals: {
          pyodide: 'pyodide' // If needed for global access
        }
      }
    }
  }
})
