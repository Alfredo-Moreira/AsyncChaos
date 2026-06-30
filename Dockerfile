# ── Stage 1: Install dependencies ────────────────────────────────────────────
FROM node:24-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json pnpm-lock.yaml .npmrc ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

# ── Stage 2: Build ────────────────────────────────────────────────────────────
FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client and normalize its location
# pnpm may place .prisma/client inside its virtual store rather than node_modules/.prisma/client
RUN npx prisma generate && \
    PRISMA_SRC=$(find /app/node_modules -path "*/.prisma/client" -type d 2>/dev/null | head -1) && \
    if [ -z "$PRISMA_SRC" ]; then echo "ERROR: .prisma/client not found" && exit 1; fi && \
    if [ "$PRISMA_SRC" != "/app/node_modules/.prisma/client" ]; then \
      mkdir -p /app/node_modules/.prisma && cp -r "$PRISMA_SRC" /app/node_modules/.prisma/client; \
    fi

# Build Next.js
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable pnpm && pnpm build

# ── Stage 3: Production runner ────────────────────────────────────────────────
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Prisma generated client needed at runtime
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY docker-entrypoint.sh ./
CMD ["sh", "docker-entrypoint.sh"]

# ── Stage 4: Migration runner ─────────────────────────────────────────────────
# Uses the full deps node_modules so the Prisma CLI and @prisma/engines are
# properly installed with all their pnpm-managed symlinks intact.
FROM node:24-alpine AS migrate
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

CMD ["node", "node_modules/prisma/build/index.js", "migrate", "deploy"]

# ── Stage 5: MCP server ───────────────────────────────────────────────────────
# Stdio MCP server. NOT a long-running network service — there is no port. Run it
# on demand with `docker run -i` so the MCP client (Claude) attaches to the
# container's stdin/stdout. See docs/mcp-setup.md.
#
# Build:  docker build --target mcp -t asyncchaos-mcp:latest .
FROM node:24-alpine AS mcp
WORKDIR /app

ENV NODE_ENV=production

# Full deps (includes tsx) + the Prisma client generated in the builder stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Source needed to run the server with tsx (mirrors `pnpm mcp:dev`)
COPY mcp ./mcp
COPY src ./src
COPY prisma ./prisma
COPY tsconfig.json package.json ./

# DATABASE_URL / MCP_API_KEY / MCP_BOT_EMAIL are supplied at `docker run` time.
ENTRYPOINT ["node_modules/.bin/tsx", "mcp/server.ts"]
