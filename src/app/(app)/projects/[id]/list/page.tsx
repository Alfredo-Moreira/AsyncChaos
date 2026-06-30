import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { listTasks } from '@/lib/services/tasks'
import { listMembers } from '@/lib/services/projects'
import { TaskStatus, Priority } from '@prisma/client'
import { ListViewClient } from './list-client'

interface SearchParams {
  status?: string
  priority?: string
  assigneeId?: string
  sort?: string
  order?: string
}

export default async function ListViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<SearchParams>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params
  const sp = await searchParams

  const filters = {
    status: sp.status as TaskStatus | undefined,
    priority: sp.priority as Priority | undefined,
    assigneeId: sp.assigneeId,
    sort:
      (sp.sort as 'dueDate' | 'priority' | 'sortOrder' | 'createdAt') ??
      'sortOrder',
    order: (sp.order as 'asc' | 'desc') ?? 'asc',
  }

  const [tasks, members] = await Promise.all([
    listTasks(id, session.user.id, filters),
    listMembers(id, session.user.id),
  ])

  return (
    <ListViewClient
      projectId={id}
      tasks={tasks}
      members={members}
      currentUserId={session.user.id}
      filters={filters}
    />
  )
}
