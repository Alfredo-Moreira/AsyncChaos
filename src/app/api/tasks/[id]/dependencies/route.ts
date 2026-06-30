import { NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth/get-session'
import { handleError } from '@/lib/api/handle-error'
import { created } from '@/lib/api/response'
import { addDependency } from '@/lib/services/tasks'
import { z } from 'zod'

const AddDependencySchema = z.object({ blockingTaskId: z.string() })

type Params = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth()
    const { id } = await params
    const { blockingTaskId } = AddDependencySchema.parse(await req.json())
    const dep = await addDependency(id, blockingTaskId, session.user.id)
    return created(dep)
  } catch (e) {
    return handleError(e)
  }
}
