import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok } from '@/lib/api/response'
import { getCurrentUser } from '@/lib/services/users'

export async function GET() {
  try {
    const session = await requireAuth()
    const user = await getCurrentUser(session.user.id)
    return ok(user)
  } catch (e) {
    return handleError(e)
  }
}
