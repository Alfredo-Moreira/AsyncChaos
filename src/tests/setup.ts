import { beforeEach, afterAll } from 'vitest'
import { prisma } from './prisma'

export function setupTestDb() {
  afterAll(async () => {
    await prisma.$disconnect()
  })

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE "Comment", "Task", "ProjectMember", "Project", "Session", "Account", "VerificationToken", "User" RESTART IDENTITY CASCADE`
  })
}
