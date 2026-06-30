import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, noContent } from '@/lib/api/response'
import {
  getProject,
  updateProject,
  deleteProject,
} from '@/lib/services/projects'
import { UpdateProjectSchema } from '@/lib/schemas/project'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const project = await getProject(id, session.user.id)
    return ok(project)
  } catch (e) {
    return handleError(e)
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const body = UpdateProjectSchema.parse(await req.json())
    const project = await updateProject(id, session.user.id, body)
    return ok(project)
  } catch (e) {
    return handleError(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    await deleteProject(id, session.user.id)
    return noContent()
  } catch (e) {
    return handleError(e)
  }
}
