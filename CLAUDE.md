# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Node.js Version

This project requires Node.js 24+. Always use:

```bash
export PATH="$HOME/.nvm/versions/node/v24.11.0/bin:$PATH"
```

before running `pnpm`, `prisma`, or any Node-based commands.

## Commands

All commands run from the repo root unless noted.

```bash
# Install dependencies
pnpm install

# Start development (requires .env.local and docker compose up db)
pnpm dev

# Database
pnpm db:migrate        # run pending migrations
pnpm db:studio         # open Prisma Studio
pnpm db:seed           # seed demo data

# Docker (local dev — app + postgres)
docker compose up -d

# Docker (NAS — app only, external postgres)
docker compose -f docker-compose.nas.yml up -d

# Tests
pnpm test              # run all tests
pnpm test:watch        # watch mode

# Lint & format
pnpm lint
pnpm format
```

## Ports

- Next.js app: `http://localhost:3000`
- PostgreSQL: `localhost:5432` (local dev via Docker)

## Architecture

See `docs/architecture.md`.

## Folder Conventions

- `src/lib/services/` — business logic (no HTTP concerns); these are unit-tested directly
- `src/app/api/` — thin Route Handler wrappers that call services
- `src/components/` — React UI components
- `mcp/` — MCP server for agent access
- `scripts/` — build, deploy, utility scripts

## Authorization Rules

- All `/api/**` endpoints except `/api/auth/**` require a valid NextAuth session.
- Within a project, `OWNER` role has full access; `MEMBER` role cannot modify project settings or manage members.
- MCP server authenticates via `MCP_API_KEY` env var (bypasses NextAuth, runs trusted).

## Testing

- Backend: Vitest + a test database (set `DATABASE_URL` to a separate test DB in test setup).
- Frontend: Vitest + React Testing Library.

## Key Versions

- Next.js 16, React 19, Tailwind CSS 4 (CSS-based config, no tailwind.config.ts)
- ESLint 9 flat config (`eslint.config.mjs`, not `.eslintrc.json`)
- shadcn/ui uses `sonner` (not deprecated `toast`)
