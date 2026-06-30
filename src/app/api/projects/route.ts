import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { ok, created } from '@/lib/api/response'
import { listProjects, createProject } from '@/lib/services/projects'
import { CreateProjectSchema } from '@/lib/schemas/project'

export async function GET() {
  try {
    const session = await requireAuth()
    const projects = await listProjects(session.user.id)
    return ok(projects)
  } catch (e) {
    return handleError(e)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth()
    const body = CreateProjectSchema.parse(await req.json())
    const project = await createProject(session.user.id, body)
    return created(project)
  } catch (e) {
    return handleError(e)
  }
}
