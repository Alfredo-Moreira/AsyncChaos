import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'

import {
  listProjects,
  getProject,
  createProject,
  listMembers,
} from '../src/lib/services/projects.js'
import {
  listTasks,
  getTask,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
  createSubtask,
} from '../src/lib/services/tasks.js'
import { listComments, createComment } from '../src/lib/services/comments.js'
import { prisma } from '../src/lib/prisma.js'

// ─── Auth ─────────────────────────────────────────────────────────────────────

const API_KEY = process.env.MCP_API_KEY
if (!API_KEY) throw new Error('MCP_API_KEY environment variable is required')

async function getMcpUserId(): Promise<string> {
  const botEmail = process.env.MCP_BOT_EMAIL
  if (botEmail) {
    const user = await prisma.user.findUnique({ where: { email: botEmail } })
    if (user) return user.id
  }
  const first = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!first)
    throw new Error('No users in database. Sign in via the web app first.')
  return first.id
}

// ─── Server ───────────────────────────────────────────────────────────────────

const server = new Server(
  { name: 'asyncchaos', version: '1.0.0' },
  { capabilities: { tools: {} } },
)

// ─── Tool definitions ─────────────────────────────────────────────────────────

const tools = [
  {
    name: 'list_projects',
    description: 'List all projects the bot user is a member of',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_project',
    description: 'Get a project by ID',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string' } },
      required: ['projectId'],
    },
  },
  {
    name: 'create_project',
    description: 'Create a new project',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'list_tasks',
    description:
      'List tasks in a project. Filters: status (TODO|IN_PROGRESS|DONE), priority (LOW|MEDIUM|HIGH), assigneeId',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
        assigneeId: { type: 'string' },
        sort: {
          type: 'string',
          enum: ['dueDate', 'priority', 'sortOrder', 'createdAt'],
        },
        order: { type: 'string', enum: ['asc', 'desc'] },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'get_task',
    description: 'Get a task by ID, including subtasks and comments',
    inputSchema: {
      type: 'object',
      properties: { taskId: { type: 'string' } },
      required: ['taskId'],
    },
  },
  {
    name: 'create_task',
    description: 'Create a task in a project',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
        dueDate: { type: 'string', description: 'ISO 8601 datetime' },
        assigneeId: { type: 'string' },
      },
      required: ['projectId', 'title'],
    },
  },
  {
    name: 'update_task',
    description: 'Update task fields',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
        dueDate: { type: 'string' },
        assigneeId: { type: 'string' },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'move_task',
    description: 'Move a task to a new status column (Kanban)',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
        sortOrder: { type: 'number' },
      },
      required: ['taskId', 'status'],
    },
  },
  {
    name: 'delete_task',
    description: 'Delete a task and all its subtasks and comments',
    inputSchema: {
      type: 'object',
      properties: { taskId: { type: 'string' } },
      required: ['taskId'],
    },
  },
  {
    name: 'create_subtask',
    description: 'Create a subtask under a parent task',
    inputSchema: {
      type: 'object',
      properties: {
        parentTaskId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['TODO', 'IN_PROGRESS', 'DONE'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
      },
      required: ['parentTaskId', 'title'],
    },
  },
  {
    name: 'list_comments',
    description: 'List comments on a task',
    inputSchema: {
      type: 'object',
      properties: { taskId: { type: 'string' } },
      required: ['taskId'],
    },
  },
  {
    name: 'create_comment',
    description: 'Add a comment to a task',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['taskId', 'body'],
    },
  },
  {
    name: 'list_members',
    description: 'List members of a project',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string' } },
      required: ['projectId'],
    },
  },
]

// ─── Handler ──────────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }))

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const userId = await getMcpUserId()
  const { name, arguments: args = {} } = request.params

  try {
    let result: unknown

    switch (name) {
      case 'list_projects':
        result = await listProjects(userId)
        break
      case 'get_project':
        result = await getProject(args.projectId as string, userId)
        break
      case 'create_project':
        result = await createProject(userId, {
          name: args.name as string,
          description: args.description as string | undefined,
        })
        break
      case 'list_tasks':
        result = await listTasks(args.projectId as string, userId, {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: args.status as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          priority: args.priority as any,
          assigneeId: args.assigneeId as string | undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          sort: (args.sort as any) ?? 'sortOrder',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          order: (args.order as any) ?? 'asc',
        })
        break
      case 'get_task':
        result = await getTask(args.taskId as string, userId)
        break
      case 'create_task':
        result = await createTask(args.projectId as string, userId, {
          title: args.title as string,
          description: args.description as string | undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: args.status as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          priority: args.priority as any,
          dueDate: args.dueDate as string | undefined,
          assigneeId: args.assigneeId as string | undefined,
        })
        break
      case 'update_task':
        result = await updateTask(args.taskId as string, userId, {
          title: args.title as string | undefined,
          description: args.description as string | undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: args.status as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          priority: args.priority as any,
          dueDate: args.dueDate as string | undefined,
          assigneeId: args.assigneeId as string | undefined,
        })
        break
      case 'move_task':
        result = await moveTask(args.taskId as string, userId, {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: args.status as any,
          sortOrder: args.sortOrder as number | undefined,
        })
        break
      case 'delete_task':
        await deleteTask(args.taskId as string, userId)
        result = { success: true }
        break
      case 'create_subtask':
        result = await createSubtask(args.parentTaskId as string, userId, {
          title: args.title as string,
          description: args.description as string | undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: args.status as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          priority: args.priority as any,
        })
        break
      case 'list_comments':
        result = await listComments(args.taskId as string, userId)
        break
      case 'create_comment':
        result = await createComment(args.taskId as string, userId, {
          body: args.body as string,
        })
        break
      case 'list_members':
        result = await listMembers(args.projectId as string, userId)
        break
      default:
        throw new Error(`Unknown tool: ${name}`)
    }

    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    }
  }
})

// ─── Start ────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error('AsyncChaos MCP server running on stdio')
}

main().catch(console.error)
