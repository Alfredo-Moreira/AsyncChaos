import { describe, it, expect } from 'vitest'
import { setupTestDb } from '../setup'
import {
  createTestUser,
  createTestProject,
  addMemberToProject,
  createTestTask,
} from '../helpers'

setupTestDb()
import { createComment, deleteComment } from '@/lib/services/comments'
import { AuthorizationError } from '@/lib/errors'

describe('Comment service', () => {
  describe('createComment', () => {
    it('creates a comment on a task', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const task = await createTestTask(project.id)
      const comment = await createComment(task.id, owner.id, { body: 'Hello' })
      expect(comment.body).toBe('Hello')
      expect(comment.authorId).toBe(owner.id)
    })
  })

  describe('deleteComment', () => {
    it('allows author to delete own comment', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const task = await createTestTask(project.id)
      const comment = await createComment(task.id, owner.id, { body: 'Hi' })
      await expect(deleteComment(comment.id, owner.id)).resolves.not.toThrow()
    })

    it('allows project OWNER to delete any comment', async () => {
      const ts = Date.now()
      const owner = await createTestUser({ email: `owner-${ts}@test.com` })
      const member = await createTestUser({ email: `member-${ts}@test.com` })
      const project = await createTestProject(owner.id)
      await addMemberToProject(project.id, member.id)
      const task = await createTestTask(project.id)
      const comment = await createComment(task.id, member.id, {
        body: 'From member',
      })
      await expect(deleteComment(comment.id, owner.id)).resolves.not.toThrow()
    })

    it('throws AuthorizationError for non-author MEMBER', async () => {
      const ts = Date.now()
      const owner = await createTestUser({ email: `owner-${ts}@test.com` })
      const m1 = await createTestUser({ email: `m1-${ts}@test.com` })
      const m2 = await createTestUser({ email: `m2-${ts}@test.com` })
      const project = await createTestProject(owner.id)
      await addMemberToProject(project.id, m1.id)
      await addMemberToProject(project.id, m2.id)
      const task = await createTestTask(project.id)
      const comment = await createComment(task.id, m1.id, { body: 'Mine' })
      await expect(deleteComment(comment.id, m2.id)).rejects.toThrow(
        AuthorizationError,
      )
    })
  })
})
