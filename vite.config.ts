import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// BASE_PATH lets the same build serve from a sub-path (GitHub Pages) or the root (Cloudflare Pages, Vercel)
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  // Fetch all low-resolution poses and skies in parallel with the app.
  // They stay cacheable across changes to the planner.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'sky-previews', test: /\/sky\/previews\// }],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
    dedupe: ['react', 'react-dom'],
  },
})
