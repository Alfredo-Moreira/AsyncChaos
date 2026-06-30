import { z } from 'zod'
import { TaskStatus, Priority } from '@prisma/client'

export const CreateTaskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(10000).optional(),
  status: z.nativeEnum(TaskStatus).default('TODO'),
  priority: z.nativeEnum(Priority).default('MEDIUM'),
  startDate: z.string().datetime().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
})

export const UpdateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(10000).nullable().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  startDate: z.string().datetime().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
})

export const MoveTaskSchema = z.object({
  status: z.nativeEnum(TaskStatus),
  sortOrder: z.number().int().min(0).optional(),
})

export const TaskFiltersSchema = z.object({
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  assigneeId: z.string().optional(),
  parentTaskId: z.string().nullable().optional(),
  sort: z
    .enum(['startDate', 'dueDate', 'priority', 'sortOrder', 'createdAt'])
    .default('sortOrder'),
  order: z.enum(['asc', 'desc']).default('asc'),
})
