import { describe, it, expect } from 'vitest'
import { setupTestDb } from '../setup'
import {
  createTestUser,
  createTestProject,
  addMemberToProject,
} from '../helpers'

setupTestDb()
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
} from '@/lib/services/projects'
import { AuthorizationError, NotFoundError } from '@/lib/errors'

describe('Project service', () => {
  describe('createProject', () => {
    it('creates a project with the creator as OWNER', async () => {
      const user = await createTestUser()
      const project = await createProject(user.id, { name: 'My Project' })
      expect(project.name).toBe('My Project')
      expect(project.ownerId).toBe(user.id)
      expect(project.members[0].role).toBe('OWNER')
    })
  })

  describe('listProjects', () => {
    it('returns only projects the user is a member of', async () => {
      const owner = await createTestUser({
        email: `owner-${Date.now()}@test.com`,
      })
      const other = await createTestUser({
        email: `other-${Date.now()}@test.com`,
      })
      await createTestProject(owner.id, 'Owner Project')
      await createTestProject(other.id, 'Other Project')

      const projects = await listProjects(owner.id)
      expect(projects).toHaveLength(1)
      expect(projects[0].name).toBe('Owner Project')
    })
  })

  describe('getProject', () => {
    it('returns project for a member', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const result = await getProject(project.id, owner.id)
      expect(result?.id).toBe(project.id)
    })

    it('throws AuthorizationError for non-member', async () => {
      const owner = await createTestUser({
        email: `owner-${Date.now()}@test.com`,
      })
      const other = await createTestUser({
        email: `other-${Date.now()}@test.com`,
      })
      const project = await createTestProject(owner.id)
      await expect(getProject(project.id, other.id)).rejects.toThrow(
        AuthorizationError,
      )
    })
  })

  describe('updateProject', () => {
    it('allows OWNER to rename project', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      const updated = await updateProject(project.id, owner.id, {
        name: 'Renamed',
      })
      expect(updated.name).toBe('Renamed')
    })

    it('throws AuthorizationError for MEMBER', async () => {
      const owner = await createTestUser({
        email: `owner-${Date.now()}@test.com`,
      })
      const member = await createTestUser({
        email: `member-${Date.now()}@test.com`,
      })
      const project = await createTestProject(owner.id)
      await addMemberToProject(project.id, member.id)
      await expect(
        updateProject(project.id, member.id, { name: 'Hack' }),
      ).rejects.toThrow(AuthorizationError)
    })
  })

  describe('addMember', () => {
    it('adds a member by email', async () => {
      const ts = Date.now()
      const owner = await createTestUser({ email: `owner-${ts}@test.com` })
      const target = await createTestUser({ email: `target-${ts}@test.com` })
      const project = await createTestProject(owner.id)
      const membership = await addMember(project.id, owner.id, {
        email: `target-${ts}@test.com`,
      })
      expect(membership.userId).toBe(target.id)
      expect(membership.role).toBe('MEMBER')
    })

    it('throws NotFoundError for unknown email', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      await expect(
        addMember(project.id, owner.id, { email: 'nobody@test.com' }),
      ).rejects.toThrow(NotFoundError)
    })
  })

  describe('deleteProject', () => {
    it('deletes project and cascades', async () => {
      const owner = await createTestUser()
      const project = await createTestProject(owner.id)
      await deleteProject(project.id, owner.id)
      await expect(getProject(project.id, owner.id)).rejects.toThrow(
        NotFoundError,
      )
    })
  })

  describe('removeMember', () => {
    it('removes a member from the project', async () => {
      const ts = Date.now()
      const owner = await createTestUser({ email: `owner-${ts}@test.com` })
      const member = await createTestUser({ email: `member-${ts}@test.com` })
      const project = await createTestProject(owner.id)
      await addMemberToProject(project.id, member.id)
      await expect(
        removeMember(project.id, owner.id, member.id),
      ).resolves.not.toThrow()
    })
  })
})
