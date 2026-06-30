import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, created } from '@/lib/api/response'
import { listMembers, addMember } from '@/lib/services/projects'
import { AddMemberSchema } from '@/lib/schemas/project'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const members = await listMembers(id, session.user.id)
    return ok(members)
  } catch (e) {
    return handleError(e)
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = AddMemberSchema.parse(await req.json())
    const member = await addMember(id, session.user.id, body)
    return created(member)
  } catch (e) {
    return handleError(e)
  }
}
