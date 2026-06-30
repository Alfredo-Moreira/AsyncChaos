import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok } from '@/lib/api/response'
import { changePassword } from '@/lib/services/users'
import { ChangePasswordSchema } from '@/lib/schemas/auth'

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth()
    const body = await req.json()
    const data = ChangePasswordSchema.parse(body)
    await changePassword(session.user.id, {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })
    return ok({ success: true })
  } catch (e) {
    return handleError(e)
  }
}
