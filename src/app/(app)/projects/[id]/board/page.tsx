import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { listTasks } from '@/lib/services/tasks'
import { listMembers } from '@/lib/services/projects'
import { BoardClient } from './board-client'

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params

  const [tasks, members] = await Promise.all([
    listTasks(id, session.user.id, { sort: 'sortOrder', order: 'asc' }),
    listMembers(id, session.user.id),
  ])

  return <BoardClient projectId={id} initialTasks={tasks} members={members} />
}
