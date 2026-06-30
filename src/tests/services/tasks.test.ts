import { describe, it, expect } from 'vitest'
import { setupTestDb } from '../setup'
import { createTestUser, createTestProject, createTestTask } from '../helpers'

setupTestDb()
import {
  createTask,
  listTasks,
  getTask,
  moveTask,
  deleteTask,
  createSubtask,
} from '@/lib/services/tasks'
import { AuthorizationError, NotFoundError } from '@/lib/errors'
import { TaskStatus } from '@prisma/client'

describe('Task service', () => {
  describe('createTask', () => {
    it('creates a task with auto-incremented sortOrder', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const t1 = await createTask(project.id, owner.id, { title: 'Task 1' })
      const t2 = await createTask(project.id, owner.id, { title: 'Task 2' })
      expect(t1.sortOrder).toBe(0)
      expect(t2.sortOrder).toBe(1)
    })

    it('throws AuthorizationError for non-member', async () => {
      const owner = await createTestUser({
        email: `owner-${Date.now()}@test.com`,
      })
      const other = await createTestUser({
        email: `other-${Date.now()}@test.com`,
      })
      const project = await createTestProject(owner.id)
      await expect(
        createTask(project.id, other.id, { title: 'Hack' }),
      ).rejects.toThrow(AuthorizationError)
    })
  })

  describe('listTasks', () => {
    it('returns only top-level tasks by default', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const parent = await createTestTask(project.id, { title: 'Parent' })
      await createTestTask(project.id, {
        title: 'Subtask',
        parentTaskId: parent.id,
      })

      const tasks = await listTasks(project.id, owner.id, {
        sort: 'sortOrder',
        order: 'asc',
      })
      expect(tasks).toHaveLength(1)
      expect(tasks[0].title).toBe('Parent')
    })

    it('filters by status', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      await createTestTask(project.id, { title: 'Todo', status: 'TODO' })
      await createTestTask(project.id, { title: 'Done', status: 'DONE' })

      const tasks = await listTasks(project.id, owner.id, {
        status: TaskStatus.DONE,
        sort: 'sortOrder',
        order: 'asc',
      })
      expect(tasks).toHaveLength(1)
      expect(tasks[0].title).toBe('Done')
    })
  })

  describe('moveTask', () => {
    it('updates task status', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const task = await createTestTask(project.id, { status: 'TODO' })
      const moved = await moveTask(task.id, owner.id, {
        status: TaskStatus.IN_PROGRESS,
      })
      expect(moved.status).toBe('IN_PROGRESS')
    })
  })

  describe('createSubtask', () => {
    it('links subtask to parent', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const parent = await createTestTask(project.id, { title: 'Parent' })
      const sub = await createSubtask(parent.id, owner.id, { title: 'Sub' })
      expect(sub.parentTaskId).toBe(parent.id)
    })
  })

  describe('deleteTask', () => {
    it('deletes task', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const task = await createTestTask(project.id)
      await deleteTask(task.id, owner.id)
      await expect(getTask(task.id, owner.id)).rejects.toThrow(NotFoundError)
    })
  })
})
