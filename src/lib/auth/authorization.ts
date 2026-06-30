import { prisma } from '@/lib/prisma'
import { ProjectRole } from '@prisma/client'
import { AuthorizationError, NotFoundError } from '@/lib/errors'

export async function getProjectMembership(projectId: string, userId: string) {
  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    include: { project: true },
  })

  if (!membership) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })
    if (!project) throw new NotFoundError('Project not found')
    throw new AuthorizationError('You are not a member of this project')
  }

  return membership
}

export async function requireProjectOwner(projectId: string, userId: string) {
  const membership = await getProjectMembership(projectId, userId)
  if (membership.role !== ProjectRole.OWNER) {
    throw new AuthorizationError('Only project owners can perform this action')
  }
  return membership
}

export async function requireProjectMember(projectId: string, userId: string) {
  return getProjectMembership(projectId, userId)
}

export async function isProjectOwner(
  projectId: string,
  userId: string,
): Promise<boolean> {
  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  })
  return membership?.role === ProjectRole.OWNER
}
