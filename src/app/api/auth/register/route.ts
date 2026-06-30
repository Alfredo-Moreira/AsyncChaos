import { NextRequest } from 'next/server'
import { handleError } from '@/lib/api/handle-error'
import { created } from '@/lib/api/response'
import { registerUser } from '@/lib/services/users'
import { RegisterSchema } from '@/lib/schemas/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = RegisterSchema.parse(body)
    const user = await registerUser({
      email: data.email,
      name: data.name,
      password: data.password,
    })
    return created(user)
  } catch (e) {
    return handleError(e)
  }
}
