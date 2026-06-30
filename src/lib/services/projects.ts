import { prisma } from '@/lib/prisma'
import { ProjectRole } from '@prisma/client'
import {
  requireProjectOwner,
  requireProjectMember,
} from '@/lib/auth/authorization'
import { NotFoundError, ValidationError } from '@/lib/errors'
import type { z } from 'zod'
import type {
  CreateProjectSchema,
  UpdateProjectSchema,
  AddMemberSchema,
} from '@/lib/schemas/project'

export async function listProjects(userId: string) {
  return prisma.project.findMany({
    where: {
      members: { some: { userId } },
    },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
        },
      },
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getProject(projectId: string, userId: string) {
  await requireProjectMember(projectId, userId)
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
        },
      },
      _count: { select: { tasks: true } },
    },
  })
}

export async function createProject(
  userId: string,
  data: z.infer<typeof CreateProjectSchema>,
) {
  return prisma.project.create({
    data: {
      ...data,
      ownerId: userId,
      members: {
        create: { userId, role: ProjectRole.OWNER },
      },
    },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
        },
      },
    },
  })
}

export async function updateProject(
  projectId: string,
  userId: string,
  data: z.infer<typeof UpdateProjectSchema>,
) {
  await requireProjectOwner(projectId, userId)
  return prisma.project.update({
    where: { id: projectId },
    data,
  })
}

export async function deleteProject(projectId: string, userId: string) {
  await requireProjectOwner(projectId, userId)
  await prisma.project.delete({ where: { id: projectId } })
}

export async function listMembers(projectId: string, userId: string) {
  await requireProjectMember(projectId, userId)
  return prisma.projectMember.findMany({
    where: { projectId },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
    },
  })
}

export async function addMember(
  projectId: string,
  requesterId: string,
  data: z.infer<typeof AddMemberSchema>,
) {
  await requireProjectOwner(projectId, requesterId)

  const user = await prisma.user.findUnique({ where: { email: data.email } })
  if (!user) throw new NotFoundError(`No user found with email ${data.email}`)

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
  })
  if (existing)
    throw new ValidationError('User is already a member of this project')

  return prisma.projectMember.create({
    data: { projectId, userId: user.id, role: ProjectRole.MEMBER },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
    },
  })
}

export async function updateMemberRole(
  projectId: string,
  requesterId: string,
  targetUserId: string,
  role: ProjectRole,
) {
  await requireProjectOwner(projectId, requesterId)

  if (targetUserId === requesterId && role !== ProjectRole.OWNER) {
    throw new ValidationError('Cannot demote yourself from OWNER')
  }

  return prisma.projectMember.update({
    where: { projectId_userId: { projectId, userId: targetUserId } },
    data: { role },
  })
}

export async function removeMember(
  projectId: string,
  requesterId: string,
  targetUserId: string,
) {
  await requireProjectOwner(projectId, requesterId)

  if (targetUserId === requesterId) {
    throw new ValidationError(
      'Cannot remove yourself from the project. Delete the project instead.',
    )
  }

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId, userId: targetUserId } },
  })
}
