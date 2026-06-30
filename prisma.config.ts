import { defineConfig } from 'prisma/config'

// Load .env.local for local development.
// Wrapped in try/catch so this file works in the Docker runner where dotenv
// is not installed — DATABASE_URL is already in the environment there.
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { config } = require('dotenv')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { expand } = require('dotenv-expand')
  expand(config({ path: '.env.local' }))
} catch {
  // dotenv unavailable — rely on environment variables
}

export default defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
})
