# API Reference

Base URL: `http://localhost:3000/api`

All endpoints except `/auth/**` and `/health` require a valid NextAuth session cookie (set after Google sign-in). Unauthenticated requests return `401 Unauthorized`. Requests by non-members of a project return `403 Forbidden`.

---

## Health

### GET /health

Returns `{ status: "ok" }`. No authentication required.

---

## Projects

### GET /projects

List all projects the current user is a member of.

**Response:** `Project[]` ordered by `createdAt` desc.

```json
[
  {
    "id": "cuid",
    "name": "My Project",
    "ownerId": "user-cuid",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "members": [
      {
        "userId": "...",
        "role": "OWNER",
        "user": { "id": "...", "name": "Alice", "email": "..." }
      }
    ],
    "_count": { "tasks": 5 }
  }
]
```

---

### POST /projects

Create a new project. The caller becomes the OWNER.

**Body:**

```json
{ "name": "string (required, 1-255)", "description": "string (optional)" }
```

**Response:** `201 Created` with the created `Project`.

---

### GET /projects/:id

Get a single project. Requires membership.

**Response:** `Project` with members and task count. `404` if not found, `403` if not a member.

---

### PATCH /projects/:id

Rename a project. Requires OWNER role.

**Body:** `{ "name": "string" }`

**Response:** Updated `Project`.

---

### DELETE /projects/:id

Delete a project and all its tasks and comments. Requires OWNER role.

**Response:** `204 No Content`.

---

### GET /projects/:id/members

List all members of a project. Requires membership.

**Response:** `ProjectMember[]` each with `user` included.

---

### POST /projects/:id/members

Add a member by email. Requires OWNER role.

**Body:** `{ "email": "string" }`

**Response:** `201 Created` with the new `ProjectMember`. `404` if user not found.

---

### PATCH /projects/:id/members/:userId

Update a member's role. Requires OWNER role.

**Body:** `{ "role": "MEMBER" | "OWNER" }`

**Response:** Updated `ProjectMember`.

---

### DELETE /projects/:id/members/:userId

Remove a member. Requires OWNER role.

**Response:** `204 No Content`.

---

## Tasks

### GET /projects/:id/tasks

List tasks in a project. Requires membership.

**Query parameters:**

| Param        | Type                                                  | Default     |
| ------------ | ----------------------------------------------------- | ----------- |
| `status`     | `TODO` \| `IN_PROGRESS` \| `DONE`                     | (all)       |
| `priority`   | `LOW` \| `MEDIUM` \| `HIGH`                           | (all)       |
| `assigneeId` | string (user ID)                                      | (all)       |
| `sort`       | `sortOrder` \| `dueDate` \| `priority` \| `createdAt` | `sortOrder` |
| `order`      | `asc` \| `desc`                                       | `asc`       |

Only returns top-level tasks (no subtasks) by default.

**Response:** `Task[]` each with `assignee` and `_count`.

---

### POST /projects/:id/tasks

Create a task in a project. Requires membership.

**Body:**

```json
{
  "title": "string (required, 1-255)",
  "description": "string (optional)",
  "status": "TODO | IN_PROGRESS | DONE (default: TODO)",
  "priority": "LOW | MEDIUM | HIGH (default: MEDIUM)",
  "dueDate": "ISO 8601 datetime (optional)",
  "assigneeId": "string (optional)"
}
```

**Response:** `201 Created` with the created `Task`.

---

### GET /tasks/:id

Get a single task with subtasks and comments. Requires membership in the task's project.

**Response:** `Task` with `assignee`, `subtasks` (with assignees), and `comments` (with authors).

---

### PATCH /tasks/:id

Update task fields. Requires membership.

**Body:** Any subset of the create body fields (all optional).

**Response:** Updated `Task`.

---

### DELETE /tasks/:id

Delete a task (cascades subtasks and comments). Requires membership.

**Response:** `204 No Content`.

---

### POST /tasks/:id/subtasks

Create a subtask linked to a parent task. Requires membership.

**Body:** Same as `POST /projects/:id/tasks`.

**Response:** `201 Created` with the subtask.

---

### PATCH /tasks/:id/move

Move a task to a new status (and optionally a new sort order).

**Body:**

```json
{ "status": "TODO | IN_PROGRESS | DONE", "sortOrder": "number (optional)" }
```

**Response:** Updated `Task`.

---

## Comments

### GET /tasks/:id/comments

List comments on a task, ordered by `createdAt` asc. Requires membership.

**Response:** `Comment[]` each with `author`.

---

### POST /tasks/:id/comments

Post a comment. Requires membership.

**Body:** `{ "body": "string (required, 1-10000)" }`

**Response:** `201 Created` with the comment.

---

### PATCH /comments/:id

Edit a comment body. Requires authorship.

**Body:** `{ "body": "string" }`

**Response:** Updated `Comment`.

---

### DELETE /comments/:id

Delete a comment. Requires authorship or OWNER role in the task's project.

**Response:** `204 No Content`.

---

## Users

### GET /users/me

Returns the current authenticated user.

**Response:** `{ id, name, email, image, createdAt }`.

---

### POST /users/me/password

Change the current user's password. Requires an active session. Only available for accounts that signed up with email/password.

**Body:**

```json
{
  "currentPassword": "string",
  "newPassword": "string (min 8)",
  "confirmPassword": "string"
}
```

**Response:** `{ success: true }`. `400` if current password is wrong or passwords don't match.

---

### GET /users?email=

Look up a user by exact email address.

**Response:** `{ id, name, email, image }` or `404` if not found.

---

## Authentication

### POST /api/auth/register

Create a new account with email and password. No session required.

**Body:**

```json
{
  "name": "string",
  "email": "string",
  "password": "string (min 8)",
  "confirmPassword": "string"
}
```

**Response:** `201 Created` with `{ id, email, name }`. `400` if email already exists or validation fails.
