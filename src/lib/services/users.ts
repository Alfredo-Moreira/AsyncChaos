import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { ValidationError } from '@/lib/errors'

export async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      memberships: {
        include: {
          project: { select: { id: true, name: true } },
        },
      },
    },
  })
}

export async function searchUsersByEmail(email: string, requesterId: string) {
  return prisma.user.findMany({
    where: {
      email: { contains: email, mode: 'insensitive' },
      id: { not: requesterId },
    },
    select: { id: true, name: true, email: true, image: true },
    take: 10,
  })
}

export async function registerUser({
  email,
  name,
  password,
}: {
  email: string
  name: string
  password: string
}) {
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing)
    throw new ValidationError('An account with this email already exists')

  const hashed = await bcrypt.hash(password, 12)
  return prisma.user.create({
    data: { email, name, password: hashed },
    select: { id: true, email: true, name: true },
  })
}

export async function verifyCredentials(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user?.password) return null
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return null
  return { id: user.id, email: user.email, name: user.name, image: user.image }
}

export async function changePassword(
  userId: string,
  {
    currentPassword,
    newPassword,
  }: { currentPassword: string; newPassword: string },
) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ValidationError('User not found')

  if (user.password) {
    const valid = await bcrypt.compare(currentPassword, user.password)
    if (!valid) throw new ValidationError('Current password is incorrect')
  }

  const hashed = await bcrypt.hash(newPassword, 12)
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  })
}

export async function getUserWithPasswordFlag(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, image: true, password: true },
  })
  if (!user) return null
  return { ...user, hasPassword: !!user.password, password: undefined }
}
