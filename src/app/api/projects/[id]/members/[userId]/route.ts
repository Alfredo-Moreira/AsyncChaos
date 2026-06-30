import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, noContent } from '@/lib/api/response'
import { updateMemberRole, removeMember } from '@/lib/services/projects'
import { UpdateMemberRoleSchema } from '@/lib/schemas/project'
import { ProjectRole } from '@prisma/client'

type Params = { params: Promise<{ id: string; userId: string }> }

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id, userId } = await params
    const { role } = UpdateMemberRoleSchema.parse(await req.json())
    const member = await updateMemberRole(
      id,
      session.user.id,
      userId,
      role as ProjectRole,
    )
    return ok(member)
  } catch (e) {
    return handleError(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id, userId } = await params
    await removeMember(id, session.user.id, userId)
    return noContent()
  } catch (e) {
    return handleError(e)
  }
}
