import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { config } from 'dotenv'
import { expand } from 'dotenv-expand'

expand(config({ path: '.env.local' }))

const adapter = new PrismaPg(process.env.DATABASE_URL_TEST!)
export const prisma = new PrismaClient({ adapter })
