import { z } from 'zod'

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
})

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).nullable().optional(),
})

export const AddMemberSchema = z.object({
  email: z.string().email(),
})

export const UpdateMemberRoleSchema = z.object({
  role: z.enum(['OWNER', 'MEMBER']),
})
