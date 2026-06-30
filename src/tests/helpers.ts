import { prisma } from './prisma'
import { ProjectRole } from '@prisma/client'

export async function createTestUser(
  overrides?: Partial<{ name: string; email: string }>,
) {
  return prisma.user.create({
    data: {
      name: overrides?.name ?? 'Test User',
      email:
        overrides?.email ?? `test-${Date.now()}-${Math.random()}@example.com`,
    },
  })
}

export async function createTestProject(
  ownerId: string,
  name = 'Test Project',
) {
  return prisma.project.create({
    data: {
      name,
      ownerId,
      members: { create: { userId: ownerId, role: ProjectRole.OWNER } },
    },
  })
}

export async function addMemberToProject(
  projectId: string,
  userId: string,
  role: ProjectRole = ProjectRole.MEMBER,
) {
  return prisma.projectMember.create({
    data: { projectId, userId, role },
  })
}

export async function createTestTask(
  projectId: string,
  overrides?: Record<string, unknown>,
) {
  return prisma.task.create({
    data: {
      title: 'Test Task',
      projectId,
      ...overrides,
    },
  })
}
