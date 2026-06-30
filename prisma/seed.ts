import { PrismaClient, ProjectRole, TaskStatus, Priority } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const existing = await prisma.user.count()
  if (existing > 0) {
    console.log('Database already seeded, skipping.')
    return
  }

  const user = await prisma.user.create({
    data: {
      name: 'Demo User',
      email: 'demo@example.com',
    },
  })

  const project = await prisma.project.create({
    data: {
      name: 'Demo Project',
      description: 'A sample project to get started',
      ownerId: user.id,
      members: {
        create: { userId: user.id, role: ProjectRole.OWNER },
      },
    },
  })

  await prisma.task.createMany({
    data: [
      {
        title: 'Set up the project',
        status: TaskStatus.DONE,
        priority: Priority.HIGH,
        projectId: project.id,
        sortOrder: 0,
      },
      {
        title: 'Build the backend',
        status: TaskStatus.IN_PROGRESS,
        priority: Priority.HIGH,
        projectId: project.id,
        sortOrder: 1,
      },
      {
        title: 'Build the frontend',
        status: TaskStatus.TODO,
        priority: Priority.MEDIUM,
        projectId: project.id,
        sortOrder: 2,
      },
    ],
  })

  console.log('Seeded demo data.')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
