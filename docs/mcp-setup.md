# AsyncChaos MCP Server Setup

The MCP server lets Claude (or any MCP-compatible agent) read and write AsyncChaos
data directly — list/create projects, manage tasks and subtasks, comment, etc.

## How it works (and why it isn't in the Dockerfiles)

The server (`mcp/server.ts`) speaks the **stdio** MCP transport. That means:

- It is **not a network service** — there's no port, no HTTP endpoint.
- The MCP **client launches it as a child process** and talks to it over
  stdin/stdout. When Claude exits, the process exits.
- It connects **straight to PostgreSQL via Prisma** (`DATABASE_URL`), completely
  bypassing the Next.js app and NextAuth.

```text
Claude (CLI on Home Assistant) ──spawns──► mcp/server.ts ──Prisma──► PostgreSQL (NAS)
                                stdio
```

Because it's an on-demand subprocess rather than a long-running daemon, it is
**intentionally absent from `docker-compose*.yml`** (those define the web `app`
and the `migrate` job). You run the MCP server wherever Claude runs. An optional
`mcp` image stage exists in the `Dockerfile` for the Docker setup below.

## Generating `MCP_API_KEY`

Honest truth about this variable: with the stdio transport there is no network to
authenticate, so the code only checks that `MCP_API_KEY` **is set** (`mcp/server.ts`
refuses to start without it) — it is **not validated against anything**. The agent's
real identity comes from **`MCP_BOT_EMAIL`** (the user it acts as), falling back to
the oldest user in the DB.

So you just need any random secret. Generate one with:

```bash
openssl rand -hex 32
```

Treat it like a password (don't commit it), but understand it's a start-up guard,
not a verified token. Security here rests on (a) the server only being launchable
by someone with shell access where Claude runs, and (b) it holding real
`DATABASE_URL` credentials.

## Prerequisites

1. **A user to act as.** The bot acts as the user whose email matches
   `MCP_BOT_EMAIL`. Use your own login email, or create a dedicated bot user.
   (If unset, it uses the first/oldest user in the DB.)
2. **A reachable database.** `DATABASE_URL` must point at your Postgres from the
   host where the MCP server runs. From the Home Assistant host that's the NAS's
   LAN address, e.g. `postgresql://asyncchaos:password@<nas-ip>:5432/asyncchaos`
   (not `postgres`, which only resolves on the NAS's `nas-bridge` network).

---

## Setup on Home Assistant (Claude CLI in a terminal)

Pick **one** of the two options below depending on whether you want Node.js on the
HA host or prefer Docker.

### Option A — From a repo checkout (needs Node 24 + pnpm on HA)

1. Clone the repo somewhere on the HA host (e.g. `/config/AsyncChaos`) and install:

   ```bash
   cd /config/AsyncChaos
   corepack enable pnpm
   pnpm install
   npx prisma generate
   ```

2. Register the server with Claude Code. Either run:

   ```bash
   claude mcp add asyncchaos -s user \
     -e DATABASE_URL='postgresql://asyncchaos:password@<nas-ip>:5432/asyncchaos' \
     -e MCP_API_KEY='<paste openssl rand -hex 32 output>' \
     -e MCP_BOT_EMAIL='you@example.com' \
     -- pnpm --dir /config/AsyncChaos mcp:dev
   ```

   …or, equivalently, drop a `.mcp.json` (see the JSON block below) — that file is
   the reliable fallback if the `claude mcp add` flags differ in your version.

3. Verify: `claude mcp list` should show `asyncchaos`, and inside `claude` the
   `list_projects` tool should return your seeded projects.

### Option B — Via Docker (no Node.js on HA, just Docker)

1. Build the MCP image (on a machine that can build the repo — your dev box or the
   NAS) and, if using the registry, push it:

   ```bash
   docker build --target mcp -t asyncchaos-mcp:latest .

   # optional: push to the local registry used by the NAS deploy
   docker tag asyncchaos-mcp:latest 192.168.4.99:5000/asyncchaos-mcp:latest
   docker push 192.168.4.99:5000/asyncchaos-mcp:latest
   ```

2. Register it with Claude Code on HA. The MCP "command" is `docker run -i` — the
   `-i` keeps stdin open so the stdio transport works:

   ```bash
   claude mcp add asyncchaos -s user -- \
     docker run -i --rm \
       -e DATABASE_URL='postgresql://asyncchaos:password@<nas-ip>:5432/asyncchaos' \
       -e MCP_API_KEY='<paste openssl rand -hex 32 output>' \
       -e MCP_BOT_EMAIL='you@example.com' \
       192.168.4.99:5000/asyncchaos-mcp:latest
   ```

   Notes:
   - Whoever runs `claude` must be able to run `docker` (member of the `docker`
     group, or root).
   - `--rm` cleans up each invocation. Do **not** add `-d` (detached) — the client
     needs the attached pipes.
   - If you run this container **on the NAS** instead, you can attach the
     `nas-bridge` network (`--network nas-bridge`) and use the
     `postgres:5432` hostname in `DATABASE_URL`.

### Equivalent `.mcp.json` (works for both Claude Code and Desktop)

Claude Code also reads MCP servers from a `.mcp.json` at the project root, or from
your user config via `claude mcp add`. The schema matches Claude Desktop:

```json
{
  "mcpServers": {
    "asyncchaos": {
      "command": "pnpm",
      "args": ["--dir", "/config/AsyncChaos", "mcp:dev"],
      "env": {
        "DATABASE_URL": "postgresql://asyncchaos:password@<nas-ip>:5432/asyncchaos",
        "MCP_API_KEY": "<random secret>",
        "MCP_BOT_EMAIL": "you@example.com"
      }
    }
  }
}
```

For the Docker option, set `"command": "docker"` and put the `run -i --rm -e ... image`
arguments in `"args"`.

---

## Claude Desktop configuration (macOS dev machine)

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "asyncchaos": {
      "command": "pnpm",
      "args": ["mcp:dev"],
      "cwd": "/Users/alfredo_moreira/Desktop/Repos/AsyncChaos",
      "env": {
        "DATABASE_URL": "postgresql://asyncchaos:password@localhost:5432/asyncchaos",
        "MCP_API_KEY": "dev-mcp-api-key",
        "MCP_BOT_EMAIL": "you@example.com"
      }
    }
  }
}
```

## Available tools

| Tool             | Required args           | Description                        |
| ---------------- | ----------------------- | ---------------------------------- |
| `list_projects`  | —                       | List all projects for the bot user |
| `get_project`    | `projectId`             | Get a project by ID                |
| `create_project` | `name`                  | Create a new project               |
| `list_tasks`     | `projectId`             | List tasks (with optional filters) |
| `get_task`       | `taskId`                | Get task with subtasks & comments  |
| `create_task`    | `projectId`, `title`    | Create a task                      |
| `update_task`    | `taskId`                | Update task fields                 |
| `move_task`      | `taskId`, `status`      | Move task to a new Kanban column   |
| `delete_task`    | `taskId`                | Delete task (cascades subtasks)    |
| `create_subtask` | `parentTaskId`, `title` | Create a subtask                   |
| `list_comments`  | `taskId`                | List comments on a task            |
| `create_comment` | `taskId`, `body`        | Add a comment                      |
| `list_members`   | `projectId`             | List project members               |

## Run modes (reference)

| Command          | What it does                                            |
| ---------------- | ------------------------------------------------------- |
| `pnpm mcp:dev`   | Runs `mcp/server.ts` directly via `tsx` (no build step) |
| `pnpm mcp:build` | Compiles to `dist/mcp/` with `tsc`                      |
| `pnpm mcp:start` | Runs the compiled server: `node dist/mcp/mcp/server.js` |

The `mcp` Docker stage uses the `tsx` path, mirroring `pnpm mcp:dev`.

## Troubleshooting

- **"MCP_API_KEY environment variable is required"** — the `env` block (or `-e`
  flags) didn't reach the process. Confirm it's set in the MCP server entry.
- **"No users in database. Sign in via the web app first."** — register a user (or
  run the seed), then set `MCP_BOT_EMAIL` to that user's email.
- **Prisma can't connect / timeout** — `DATABASE_URL` host is wrong for where the
  server runs. From HA use the NAS LAN IP, not `postgres`.
- **Docker option hangs or no tools appear** — make sure you used `docker run -i`
  (not `-d`), and that the user running `claude` can run `docker`.

## Security note

The MCP server is a **trusted, DB-direct process** — it bypasses NextAuth and holds
real database credentials. Only run it on a host you control (your dev machine or
your private LAN), and keep `DATABASE_URL` and `MCP_API_KEY` out of version control
(they live in your shell/`.env.local`/MCP config, never in the repo). `MCP_API_KEY`
is a start-up guard, not a network credential; the effective permissions come from
the database user in `DATABASE_URL` and the identity in `MCP_BOT_EMAIL`.
