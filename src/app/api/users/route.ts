import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok } from '@/lib/api/response'
import { searchUsersByEmail } from '@/lib/services/users'
import { ValidationError } from '@/lib/errors'

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth()
    const email = req.nextUrl.searchParams.get('email')
    if (!email || email.length < 2) {
      throw new ValidationError(
        'email query param must be at least 2 characters',
      )
    }
    const users = await searchUsersByEmail(email, session.user.id)
    return ok(users)
  } catch (e) {
    return handleError(e)
  }
}
