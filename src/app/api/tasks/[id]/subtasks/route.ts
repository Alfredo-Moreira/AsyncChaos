import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { created } from '@/lib/api/response'
import { createSubtask } from '@/lib/services/tasks'
import { CreateTaskSchema } from '@/lib/schemas/task'

type Params = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = CreateTaskSchema.parse(await req.json())
    const subtask = await createSubtask(id, session.user.id, body)
    return created(subtask)
  } catch (e) {
    return handleError(e)
  }
}
