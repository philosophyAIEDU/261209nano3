/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined
          if (/react-dom|react-router|[\\/]react[\\/]|scheduler/.test(id)) return 'react'
          if (/framer-motion|motion-dom|motion-utils/.test(id)) return 'motion'
          if (/jszip|dompurify|idb|@dnd-kit/.test(id)) return 'libs'
          return 'vendor'
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
})
