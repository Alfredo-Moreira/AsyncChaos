import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { listTasks } from '@/lib/services/tasks'
import { TimelineClient } from './timeline-client'

export default async function TimelinePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params
  const tasks = await listTasks(id, session.user.id, {
    sort: 'startDate',
    order: 'asc',
  })

  return <TimelineClient projectId={id} tasks={tasks} />
}
