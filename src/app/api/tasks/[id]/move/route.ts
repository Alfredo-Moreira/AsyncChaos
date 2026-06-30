import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok } from '@/lib/api/response'
import { moveTask } from '@/lib/services/tasks'
import { MoveTaskSchema } from '@/lib/schemas/task'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = MoveTaskSchema.parse(await req.json())
    const task = await moveTask(id, session.user.id, body)
    return ok(task)
  } catch (e) {
    return handleError(e)
  }
}
