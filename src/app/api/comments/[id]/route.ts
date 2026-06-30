import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, noContent } from '@/lib/api/response'
import { updateComment, deleteComment } from '@/lib/services/comments'
import { UpdateCommentSchema } from '@/lib/schemas/comment'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = UpdateCommentSchema.parse(await req.json())
    const comment = await updateComment(id, session.user.id, body)
    return ok(comment)
  } catch (e) {
    return handleError(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    await deleteComment(id, session.user.id)
    return noContent()
  } catch (e) {
    return handleError(e)
  }
}
