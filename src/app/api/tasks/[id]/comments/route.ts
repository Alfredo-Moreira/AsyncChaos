import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, created } from '@/lib/api/response'
import { listComments, createComment } from '@/lib/services/comments'
import { CreateCommentSchema } from '@/lib/schemas/comment'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const comments = await listComments(id, session.user.id)
    return ok(comments)
  } catch (e) {
    return handleError(e)
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = CreateCommentSchema.parse(await req.json())
    const comment = await createComment(id, session.user.id, body)
    return created(comment)
  } catch (e) {
    return handleError(e)
  }
}
