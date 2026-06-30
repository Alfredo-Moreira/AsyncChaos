# Deployment

## Local Development

```bash
# 1. Start the test/dev database
docker compose up -d db

# 2. Run migrations
pnpm db:migrate

# 3. Start Next.js dev server
pnpm dev
```

App is available at `http://localhost:3000`.

## Full Docker Compose (Local)

Runs both the Next.js app and PostgreSQL as containers:

```bash
docker compose up -d
```

Services:

- `app` — Next.js (port 3000)
- `db` — PostgreSQL 16 (port 5432, bound to localhost only)

Environment variables are read from `.env.local`. The compose file mounts it into the container.

## NAS Deployment

For a NAS (Synology, TrueNAS, Ugreen, etc.) where PostgreSQL is external or
already running (`postgres` on the `nas-bridge` network).

### First-time setup

1. **Create the role + database** (once). Prisma migrations only create *tables*
   in an existing database — they can't create their own login role or database.
   Run the bootstrap as the Postgres **superuser**, after editing the password to
   match the one you'll put in `DATABASE_URL`:

   ```bash
   psql "postgresql://postgres:<admin-pw>@<nas-ip>:5432/postgres" \
     -f scripts/bootstrap-db.sql
   ```

2. **Create the secrets file.** Copy the template, fill in real values, lock it
   down. This replaces the dev `.env.local` — it is gitignored and never committed:

   ```bash
   cp .env.nas.example .env.nas
   chmod 600 .env.nas
   # edit .env.nas: DATABASE_URL (same password as step 1), NEXTAUTH_URL, NEXTAUTH_SECRET
   ```

### Deploy

```bash
docker compose -f docker-compose.nas.yml pull
docker compose -f docker-compose.nas.yml up -d
```

The `migrate` service runs `prisma migrate deploy` (creating/updating tables),
then the `app` service starts. Both read secrets from `.env.nas` via `env_file`;
`DATABASE_URL` is no longer hardcoded in the compose file.

## Build and Push (for NAS)

Use the provided script to build a multi-arch image and push to your local registry:

```bash
./scripts/build-and-push.sh
```

The script reads `REGISTRY` and `IMAGE_NAME` from your shell environment
(defaults: `192.168.4.99:5000` and `asyncchaos`). It runs lint, format check,
and the test suite (spinning up an ephemeral test DB) before building and pushing
the `app` and `migrate` images.

## Environment Variables

| Variable               | Required | Description                                           |
| ---------------------- | -------- | ----------------------------------------------------- |
| `DATABASE_URL`         | Yes      | PostgreSQL connection string                          |
| `NEXTAUTH_URL`         | Yes      | Full URL of the app (e.g., `http://192.168.1.x:3000`) |
| `NEXTAUTH_SECRET`      | Yes      | Random secret — `openssl rand -base64 32`             |
| `GOOGLE_CLIENT_ID`     | Optional | Google OAuth client ID (omit to disable Google login) |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth client secret                            |
| `MCP_API_KEY`          | MCP only | Shared key for MCP server authentication              |
| `MCP_BOT_EMAIL`        | MCP only | Email of the bot user in the DB                       |
| `DATABASE_URL_TEST`    | Dev only | Separate DB for running tests                         |

## Authentication

AsyncChaos supports two sign-in methods:

- **Email/Password** — works out of the box, no external setup required. Users register at `/register`.
- **Google OAuth** — optional. Leave `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` unset to disable the Google button.

### Google OAuth Setup (optional)

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an OAuth 2.0 client ID (Web application).
3. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (local dev)
   - `http://<host-ip>:3000/api/auth/callback/google` (LAN access)
4. Copy Client ID and Client Secret into `.env.local`.

## Database Migrations

```bash
# Apply pending migrations (runs automatically on `docker compose up`)
pnpm db:migrate

# Open Prisma Studio (visual DB browser)
pnpm db:studio

# Seed demo data
pnpm db:seed
```
