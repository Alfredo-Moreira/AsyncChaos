import { defineConfig } from 'vitest/config'
import { resolve } from 'path'
import react from '@vitejs/plugin-react'
import { config } from 'dotenv'
import { expand } from 'dotenv-expand'

expand(config({ path: '.env.local' }))

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    pool: 'forks',
    fileParallelism: false,
    environment: 'node',
  },
  resolve: {
    alias: [
      {
        find: '@/lib/prisma',
        replacement: resolve(__dirname, './src/tests/prisma.ts'),
      },
      { find: '@', replacement: resolve(__dirname, './src') },
    ],
  },
})
