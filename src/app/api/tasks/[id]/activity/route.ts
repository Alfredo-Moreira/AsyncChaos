import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok } from '@/lib/api/response'
import { listActivity } from '@/lib/services/tasks'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const logs = await listActivity(id, session.user.id)
    return ok(logs)
  } catch (e) {
    return handleError(e)
  }
}
