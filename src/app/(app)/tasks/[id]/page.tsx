import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { getTask } from '@/lib/services/tasks'
import { listMembers } from '@/lib/services/projects'
import { TaskDetailClient } from './task-detail-client'

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params
  const task = await getTask(id, session.user.id).catch(() => null)
  if (!task) notFound()

  const members = await listMembers(task.projectId, session.user.id)

  return (
    <TaskDetailClient
      task={task}
      currentUserId={session.user.id}
      members={members}
    />
  )
}
