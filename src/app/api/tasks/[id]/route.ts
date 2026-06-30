import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, noContent } from '@/lib/api/response'
import { getTask, updateTask, deleteTask } from '@/lib/services/tasks'
import { UpdateTaskSchema } from '@/lib/schemas/task'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const task = await getTask(id, session.user.id)
    return ok(task)
  } catch (e) {
    return handleError(e)
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = UpdateTaskSchema.parse(await req.json())
    const task = await updateTask(id, session.user.id, body)
    return ok(task)
  } catch (e) {
    return handleError(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    await deleteTask(id, session.user.id)
    return noContent()
  } catch (e) {
    return handleError(e)
  }
}
