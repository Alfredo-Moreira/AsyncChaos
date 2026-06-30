# AsyncChaos

A self-hosted project management tool built for local networks — think Asana, but yours.

## Stack

- **Framework:** Next.js 16 (App Router)
- **Database:** PostgreSQL 16 (Docker)
- **ORM:** Prisma 7
- **Auth:** NextAuth.js v5 (Email/Password + Google OAuth)
- **UI:** Tailwind CSS 4 + shadcn/ui
- **MCP:** Agent integration via Model Context Protocol

## Quick Start

### 1. Clone and install

```bash
git clone <repo-url>
cd AsyncChaos
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in:

- `NEXTAUTH_SECRET` — run `openssl rand -base64 32`
- `NEXTAUTH_URL` — `http://localhost:3000` (or your LAN IP for network access)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional, enables Google sign-in ([Google Cloud Console](https://console.cloud.google.com/apis/credentials))
  - Add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI

### 3. Start the database

```bash
docker compose up -d db
```

### 4. Run migrations

```bash
pnpm db:migrate
```

### 5. Start the app

```bash
pnpm dev
```

Visit `http://localhost:3000` and sign in with Google.

## LAN Access

Other devices on your network can access the app at `http://<host-ip>:3000`. Update `NEXTAUTH_URL` in `.env.local` to match.

## Docker (full stack)

```bash
docker compose up -d
```

## NAS Deployment

Pulls pre-built images from your private registry and connects to an external
PostgreSQL (`postgres` on the `nas-bridge` network).

### First-time setup

1. **Create the role + database** (once). Prisma migrations only create _tables_
   in an existing database — they can't create their own login role or database.
   Run the bootstrap as the Postgres **superuser** (edit the password inside the
   file first to match the one you'll use in `DATABASE_URL`):

   ```bash
   psql "postgresql://postgres:<admin-pw>@<nas-ip>:5432/postgres" -f scripts/bootstrap-db.sql
   ```

2. **Create the secrets file.** Copy the template, fill it in, lock it down. This
   replaces `.env.local` for production and is gitignored — never commit it:

   ```bash
   cp .env.nas.example .env.nas
   chmod 600 .env.nas
   # edit DATABASE_URL (same password as step 1), NEXTAUTH_URL, NEXTAUTH_SECRET
   ```

### Deploy

```bash
docker compose -f docker-compose.nas.yml pull
docker compose -f docker-compose.nas.yml up -d
```

The `migrate` service runs `prisma migrate deploy` (creating/updating tables),
then `app` starts. Both read secrets from `.env.nas` via `env_file`.

To build and push new images to the registry, run `./scripts/build-and-push.sh`
from your dev machine. See [Deployment docs](docs/deployment.md) for the full
environment variable reference and build details.

## Tests

```bash
pnpm test
```

Runs 29 tests (22 backend service tests + 7 frontend component tests). Requires `DATABASE_URL_TEST` to point to a separate test database.

## MCP Integration

AsyncChaos exposes 14 MCP tools so Claude can manage projects and tasks on your behalf. See [MCP Setup](docs/mcp-setup.md) for Claude Desktop configuration.

## Documentation

- [Architecture](docs/architecture.md)
- [API Reference](docs/api-reference.md)
- [MCP Setup](docs/mcp-setup.md)
- [Deployment](docs/deployment.md)
