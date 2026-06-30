import { prisma } from '@/lib/prisma'
import { requireProjectMember, isProjectOwner } from '@/lib/auth/authorization'
import { AuthorizationError, NotFoundError } from '@/lib/errors'
import { ActivityType } from '@prisma/client'
import type { z } from 'zod'
import type {
  CreateCommentSchema,
  UpdateCommentSchema,
} from '@/lib/schemas/comment'

const commentInclude = {
  author: { select: { id: true, name: true, email: true, image: true } },
}

async function resolveCommentContext(commentId: string) {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: { task: { select: { projectId: true } } },
  })
  if (!comment) throw new NotFoundError('Comment not found')
  return comment
}

export async function listComments(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true },
  })
  if (!task) throw new NotFoundError('Task not found')
  await requireProjectMember(task.projectId, userId)

  return prisma.comment.findMany({
    where: { taskId },
    include: commentInclude,
    orderBy: { createdAt: 'asc' },
  })
}

export async function createComment(
  taskId: string,
  userId: string,
  data: z.infer<typeof CreateCommentSchema>,
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true },
  })
  if (!task) throw new NotFoundError('Task not found')
  await requireProjectMember(task.projectId, userId)

  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: { ...data, taskId, authorId: userId },
      include: commentInclude,
    })
    await tx.activityLog.create({
      data: { taskId, userId, type: ActivityType.COMMENT_ADDED },
    })
    return comment
  })
}

export async function updateComment(
  commentId: string,
  userId: string,
  data: z.infer<typeof UpdateCommentSchema>,
) {
  const comment = await resolveCommentContext(commentId)

  if (comment.authorId !== userId) {
    throw new AuthorizationError('You can only edit your own comments')
  }

  return prisma.comment.update({
    where: { id: commentId },
    data,
    include: commentInclude,
  })
}

export async function deleteComment(commentId: string, userId: string) {
  const comment = await resolveCommentContext(commentId)

  const isAuthor = comment.authorId === userId
  const isOwner = await isProjectOwner(comment.task.projectId, userId)

  if (!isAuthor && !isOwner) {
    throw new AuthorizationError('You can only delete your own comments')
  }

  await prisma.comment.delete({ where: { id: commentId } })
}
