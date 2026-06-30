import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { noContent } from '@/lib/api/response'
import { removeDependency } from '@/lib/services/tasks'

type Params = { params: Promise<{ depId: string }> }

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { depId } = await params
    await removeDependency(depId, session.user.id)
    return noContent()
  } catch (e) {
    return handleError(e)
  }
}
