import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { TaskStatus } from '@prisma/client'
import { DashboardClient } from './dashboard-client'
import { GradientText } from '@/components/ui/gradient-text'

export default async function DashboardPage() {
  const session = await auth()
  if (!session) redirect('/login')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const tasks = await prisma.task.findMany({
    where: {
      assigneeId: session.user.id,
      status: { not: TaskStatus.DONE },
    },
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true, email: true, image: true } },
    },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
  })

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">
        My <GradientText>Tasks</GradientText>
      </h1>
      <DashboardClient tasks={tasks} today={today.toISOString()} />
    </div>
  )
}
