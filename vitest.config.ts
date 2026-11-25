import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve('src/renderer/src')
    }
  },
  test: {
    // Test files location: any __tests__ folder or *.test.ts
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // Simulate browser-like environment for React component tests
    environment: 'jsdom',
  }
})