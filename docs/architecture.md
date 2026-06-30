# Architecture

## Overview

AsyncChaos is a self-hosted project management application (Asana-like) designed to run on a local network. It is a full-stack Next.js application backed by PostgreSQL, with no external cloud dependencies required.

---

## Tech Stack

| Layer         | Choice                    | Notes                                 |
| ------------- | ------------------------- | ------------------------------------- |
| Framework     | Next.js 16 (App Router)   | Server Components + Route Handlers    |
| Language      | TypeScript                | Strict mode                           |
| Database      | PostgreSQL 16             | Self-hosted via Docker                |
| ORM           | Prisma 7                  | Schema-first, type-safe queries       |
| Auth          | NextAuth.js v5            | Google OAuth 2.0, database sessions   |
| Styling       | Tailwind CSS 4            | CSS-based config (no tailwind.config) |
| UI Components | shadcn/ui + base-ui       | Accessible, unstyled base             |
| Drag & Drop   | dnd-kit                   | Kanban board interactions             |
| MCP           | @modelcontextprotocol/sdk | Agent interface via stdio             |

---

## System Architecture

```mermaid
graph TD
    Browser["Browser (LAN only)"]
    ClaudeDesktop["Claude Desktop\n(MCP Client)"]

    subgraph NextJS["Next.js App (port 3000)"]
        AppRouter["App Router\n(Server Components)"]
        APIRoutes["Route Handlers\n(/api/**)"]
        Auth["NextAuth.js\nMiddleware"]
    end

    subgraph Services["Service Layer (src/lib/services/)"]
        ProjectSvc["projects.ts"]
        TaskSvc["tasks.ts"]
        CommentSvc["comments.ts"]
        UserSvc["users.ts"]
    end

    subgraph MCPServer["MCP Server (stdio)"]
        MCPTools["14 Tools\n(list/create/update/delete)"]
    end

    subgraph DataLayer["Data Layer"]
        Prisma["Prisma ORM"]
        PG["PostgreSQL (port 5432)"]
    end

    Browser -->|HTTP| Auth
    Auth --> AppRouter
    AppRouter --> Services
    APIRoutes --> Services
    Services --> Prisma
    MCPTools --> Prisma
    Prisma --> PG
    ClaudeDesktop -->|stdio| MCPServer
```

---

## Data Model

```mermaid
erDiagram
    User {
        string id PK
        string name
        string email
        string image
        datetime createdAt
    }

    Project {
        string id PK
        string name
        string description
        string ownerId FK
        datetime createdAt
    }

    Task {
        string id PK
        string title
        string description
        TaskStatus status
        Priority priority
        datetime dueDate
        int sortOrder
        string projectId FK
        string assigneeId FK
        string parentTaskId FK
        datetime createdAt
    }

    Comment {
        string id PK
        string body
        string taskId FK
        string authorId FK
        datetime createdAt
    }

    Account {
        string id PK
        string userId FK
        string provider
        string providerAccountId
    }

    ProjectMember {
        string projectId FK
        string userId FK
        ProjectRole role
    }

    User ||--o{ Account : "OAuth via"
    User ||--o{ Project : owns
    User ||--o{ ProjectMember : "is member via"
    Project ||--o{ ProjectMember : "has members via"
    Project ||--o{ Task : contains
    User ||--o{ Task : "assigned to"
    Task ||--o{ Task : "parent of"
    Task ||--o{ Comment : has
    User ||--o{ Comment : authors
```

---

## Application Structure

```text
src/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx        # Login page
│   ├── (app)/
│   │   ├── layout.tsx            # Auth guard + sidebar shell
│   │   ├── dashboard/            # My Tasks (assigned, grouped by due date)
│   │   ├── projects/
│   │   │   ├── new/page.tsx      # Create project form
│   │   │   └── [id]/
│   │   │       ├── layout.tsx    # Project header + tab nav
│   │   │       ├── list/         # List view (filterable, sortable)
│   │   │       ├── board/        # Kanban board (dnd-kit)
│   │   │       └── settings/     # Project settings + member management
│   │   └── tasks/
│   │       └── [id]/page.tsx     # Task detail + comments
│   └── api/
│       ├── auth/[...nextauth]/   # NextAuth handlers
│       ├── projects/             # CRUD + member management
│       ├── tasks/                # CRUD + move + subtasks + comments
│       ├── comments/             # Delete comment
│       └── users/                # Me + search by email
├── components/
│   ├── board/                    # BoardColumn, TaskCard
│   ├── header/                   # ProjectHeader (tab nav)
│   ├── sidebar/                  # Sidebar, ProjectNav, UserMenu
│   ├── task/                     # TaskFormDialog
│   └── ui/                       # shadcn/ui primitives
├── lib/
│   ├── auth/
│   │   └── authorization.ts      # requireProjectMember/Owner, isProjectOwner
│   ├── schemas/                  # Zod validation schemas
│   ├── services/                 # Business logic (no HTTP concerns)
│   │   ├── projects.ts
│   │   ├── tasks.ts
│   │   ├── comments.ts
│   │   └── users.ts
│   ├── auth.ts                   # NextAuth config
│   ├── errors.ts                 # NotFoundError, AuthorizationError
│   └── prisma.ts                 # Prisma client singleton
├── tests/
│   ├── services/                 # Backend unit tests (Vitest + real test DB)
│   ├── components/               # Frontend unit tests (Vitest + jsdom)
│   ├── helpers.ts                # Test data factories
│   ├── prisma.ts                 # Test DB Prisma client
│   └── setup.ts                  # beforeEach TRUNCATE + afterAll disconnect
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── mcp/
    └── server.ts                 # MCP server (14 tools)
```

---

## Authorization Rules

| Action               | Required Role   |
| -------------------- | --------------- |
| View project / tasks | MEMBER          |
| Create / move tasks  | MEMBER          |
| Post comments        | MEMBER          |
| Delete own comment   | MEMBER (author) |
| Rename project       | OWNER           |
| Add / remove members | OWNER           |
| Delete project       | OWNER           |
| Delete any comment   | OWNER           |

---

## Key Flows

### Authentication

1. User clicks "Continue with Google" on `/login`.
2. NextAuth redirects to Google OAuth consent screen.
3. Google returns auth code; NextAuth exchanges it for profile data and creates/upserts the user.
4. Database session is created; `(app)/layout.tsx` checks session on every request.

### Task Creation (Web)

1. User opens "New Task" dialog from list or board view.
2. Client POSTs to `/api/projects/:id/tasks` with title, status, priority, etc.
3. Route handler validates via Zod, calls `createTask` service.
4. Service assigns `sortOrder` (max + 1), persists to DB.
5. `router.refresh()` re-fetches server data.

### Kanban Drag & Drop

1. `dnd-kit` PointerSensor fires `onDragEnd` with `active.id` (taskId) and `over.id` (columnId).
2. Optimistic state update moves the card immediately.
3. `PATCH /api/tasks/:id/move` persists the new status.

### MCP Agent Flow

1. Claude Desktop spawns MCP server via `pnpm mcp:dev` (stdio transport).
2. Agent calls a tool (e.g., `create_task`).
3. MCP server authenticates via `MCP_API_KEY` env var, resolves the bot user from `MCP_BOT_EMAIL`.
4. Tool implementation calls the same service layer as the web app.

---

## Local Network Deployment

```text
[Host machine]
  └── Docker Compose
        ├── next-app   (port 3000)
        └── postgres   (port 5432, internal only)
```

Other devices on the same network access the app via `http://<host-ip>:3000`.

For NAS deployment (external PostgreSQL), use `docker-compose.nas.yml`.
