import { z } from 'zod'

export const CreateCommentSchema = z.object({
  body: z.string().min(1).max(10000),
})

export const UpdateCommentSchema = z.object({
  body: z.string().min(1).max(10000),
})
