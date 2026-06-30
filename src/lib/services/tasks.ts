import { prisma } from '@/lib/prisma'
import { requireProjectMember } from '@/lib/auth/authorization'
import { NotFoundError } from '@/lib/errors'
import { ActivityType, Prisma, TaskDependency } from '@prisma/client'
import { z } from 'zod'
import {
  CreateTaskSchema,
  UpdateTaskSchema,
  MoveTaskSchema,
  TaskFiltersSchema,
} from '@/lib/schemas/task'

type Tx = Prisma.TransactionClient

async function logActivity(
  tx: Tx,
  taskId: string,
  userId: string,
  type: ActivityType,
  oldValue?: string | null,
  newValue?: string | null,
) {
  await tx.activityLog.create({
    data: { taskId, userId, type, oldValue, newValue },
  })
}

const taskInclude = {
  assignee: { select: { id: true, name: true, email: true, image: true } },
  subtasks: {
    include: {
      assignee: { select: { id: true, name: true, email: true, image: true } },
    },
    orderBy: { sortOrder: 'asc' as const },
  },
  comments: {
    include: {
      author: { select: { id: true, name: true, email: true, image: true } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
  blockedByDeps: {
    include: {
      blockingTask: { select: { id: true, title: true, status: true } },
    },
  },
  blockingDeps: {
    include: {
      blockedTask: { select: { id: true, title: true, status: true } },
    },
  },
}

async function resolveTaskProject(taskId: string): Promise<string> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true },
  })
  if (!task) throw new NotFoundError('Task not found')
  return task.projectId
}

export async function listTasks(
  projectId: string,
  userId: string,
  filters: z.infer<typeof TaskFiltersSchema>,
) {
  await requireProjectMember(projectId, userId)

  const { status, priority, assigneeId, parentTaskId, sort, order } = filters

  return prisma.task.findMany({
    where: {
      projectId,
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(assigneeId ? { assigneeId } : {}),
      parentTaskId: parentTaskId !== undefined ? parentTaskId : null,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true, image: true } },
      _count: { select: { subtasks: true, comments: true } },
    },
    orderBy: { [sort]: order },
  })
}

export async function getTask(taskId: string, userId: string) {
  const projectId = await resolveTaskProject(taskId)
  await requireProjectMember(projectId, userId)

  return prisma.task.findUnique({
    where: { id: taskId },
    include: taskInclude,
  })
}

export async function createTask(
  projectId: string,
  userId: string,
  data: z.input<typeof CreateTaskSchema>,
) {
  await requireProjectMember(projectId, userId)

  const parsed = CreateTaskSchema.parse(data)

  const maxOrder = await prisma.task.aggregate({
    where: {
      projectId,
      status: parsed.status,
      parentTaskId: null,
    },
    _max: { sortOrder: true },
  })
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1

  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        ...parsed,
        startDate: parsed.startDate ? new Date(parsed.startDate) : null,
        dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
        projectId,
        sortOrder,
      },
      include: taskInclude,
    })
    await logActivity(tx, task.id, userId, ActivityType.CREATED)
    return task
  })
}

export async function createSubtask(
  parentTaskId: string,
  userId: string,
  data: z.input<typeof CreateTaskSchema>,
) {
  const parentTask = await prisma.task.findUnique({
    where: { id: parentTaskId },
    select: { projectId: true },
  })
  if (!parentTask) throw new NotFoundError('Parent task not found')

  await requireProjectMember(parentTask.projectId, userId)

  const parsed = CreateTaskSchema.parse(data)

  const maxOrder = await prisma.task.aggregate({
    where: { parentTaskId },
    _max: { sortOrder: true },
  })
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1

  return prisma.task.create({
    data: {
      ...parsed,
      dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
      projectId: parentTask.projectId,
      parentTaskId,
      sortOrder,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true, image: true } },
    },
  })
}

export async function updateTask(
  taskId: string,
  userId: string,
  data: z.infer<typeof UpdateTaskSchema>,
) {
  const projectId = await resolveTaskProject(taskId)
  await requireProjectMember(projectId, userId)

  return prisma.$transaction(async (tx) => {
    const before = await tx.task.findUniqueOrThrow({ where: { id: taskId } })

    const updated = await tx.task.update({
      where: { id: taskId },
      data: {
        ...data,
        startDate:
          data.startDate !== undefined
            ? data.startDate
              ? new Date(data.startDate)
              : null
            : undefined,
        dueDate:
          data.dueDate !== undefined
            ? data.dueDate
              ? new Date(data.dueDate)
              : null
            : undefined,
      },
      include: taskInclude,
    })

    if (data.title !== undefined && data.title !== before.title)
      await logActivity(
        tx,
        taskId,
        userId,
        ActivityType.TITLE_CHANGED,
        before.title,
        data.title,
      )
    if (
      data.description !== undefined &&
      data.description !== before.description
    )
      await logActivity(tx, taskId, userId, ActivityType.DESCRIPTION_CHANGED)
    if (data.status !== undefined && data.status !== before.status)
      await logActivity(
        tx,
        taskId,
        userId,
        ActivityType.STATUS_CHANGED,
        before.status,
        data.status,
      )
    if (data.priority !== undefined && data.priority !== before.priority)
      await logActivity(
        tx,
        taskId,
        userId,
        ActivityType.PRIORITY_CHANGED,
        before.priority,
        data.priority,
      )
    if (data.assigneeId !== undefined && data.assigneeId !== before.assigneeId)
      await logActivity(tx, taskId, userId, ActivityType.ASSIGNEE_CHANGED)
    if (data.dueDate !== undefined) {
      const oldVal = before.dueDate?.toISOString() ?? null
      const newVal = data.dueDate ?? null
      if (oldVal !== newVal)
        await logActivity(
          tx,
          taskId,
          userId,
          ActivityType.DUE_DATE_CHANGED,
          oldVal,
          newVal,
        )
    }

    return updated
  })
}

export async function moveTask(
  taskId: string,
  userId: string,
  data: z.infer<typeof MoveTaskSchema>,
) {
  const projectId = await resolveTaskProject(taskId)
  await requireProjectMember(projectId, userId)

  const { status, sortOrder } = data

  if (sortOrder !== undefined) {
    await prisma.task.updateMany({
      where: {
        projectId,
        status,
        sortOrder: { gte: sortOrder },
        id: { not: taskId },
      },
      data: { sortOrder: { increment: 1 } },
    })
  }

  return prisma.$transaction(async (tx) => {
    const before = await tx.task.findUniqueOrThrow({
      where: { id: taskId },
      select: { status: true },
    })

    const updated = await tx.task.update({
      where: { id: taskId },
      data: {
        status,
        ...(sortOrder !== undefined ? { sortOrder } : {}),
      },
    })

    if (status !== before.status)
      await logActivity(
        tx,
        taskId,
        userId,
        ActivityType.STATUS_CHANGED,
        before.status,
        status,
      )

    return updated
  })
}

export async function deleteTask(taskId: string, userId: string) {
  const projectId = await resolveTaskProject(taskId)
  await requireProjectMember(projectId, userId)
  await prisma.task.delete({ where: { id: taskId } })
}

export async function addDependency(
  blockedTaskId: string,
  blockingTaskId: string,
  userId: string,
): Promise<TaskDependency> {
  if (blockedTaskId === blockingTaskId)
    throw new Error('A task cannot depend on itself')

  const projectId = await resolveTaskProject(blockedTaskId)
  await requireProjectMember(projectId, userId)

  // prevent circular: check if blockingTask is already blocked by blockedTask
  const circular = await prisma.taskDependency.findFirst({
    where: { blockingTaskId: blockedTaskId, blockedTaskId: blockingTaskId },
  })
  if (circular) throw new Error('This dependency would create a cycle')

  return prisma.taskDependency.create({
    data: { blockingTaskId, blockedTaskId },
  })
}

export async function removeDependency(
  dependencyId: string,
  userId: string,
): Promise<void> {
  const dep = await prisma.taskDependency.findUnique({
    where: { id: dependencyId },
  })
  if (!dep) return
  const projectId = await resolveTaskProject(dep.blockedTaskId)
  await requireProjectMember(projectId, userId)
  await prisma.taskDependency.delete({ where: { id: dependencyId } })
}

export async function listActivity(taskId: string, userId: string) {
  const projectId = await resolveTaskProject(taskId)
  await requireProjectMember(projectId, userId)

  return prisma.activityLog.findMany({
    where: { taskId },
    include: { user: { select: { id: true, name: true, image: true } } },
    orderBy: { createdAt: 'desc' },
  })
}
