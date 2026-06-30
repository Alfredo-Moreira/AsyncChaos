import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, created } from '@/lib/api/response'
import { listTasks, createTask } from '@/lib/services/tasks'
import { CreateTaskSchema, TaskFiltersSchema } from '@/lib/schemas/task'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const searchParams = Object.fromEntries(req.nextUrl.searchParams)
    const filters = TaskFiltersSchema.parse(searchParams)
    const tasks = await listTasks(id, session.user.id, filters)
    return ok(tasks)
  } catch (e) {
    return handleError(e)
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = CreateTaskSchema.parse(await req.json())
    const task = await createTask(id, session.user.id, body)
    return created(task)
  } catch (e) {
    return handleError(e)
  }
}
