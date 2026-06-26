import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

/**
 * Prisma client for Neon serverless PostgreSQL.
 *
 * Neon auto-suspends idle computes and kills all active connections on wake-up
 * (SQLSTATE 57P01 — admin_shutdown). The pool is kept small (3 connections) to
 * avoid exhausting Neon's free-tier limit, and connect_timeout is generous (30s)
 * to survive the ~2–5 s cold-start wake-up period.
 */
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  datasources: {
    db: {
      url: buildDatabaseUrl(),
    },
  },
})

/**
 * Ensure the connection string always includes Neon-safe pool params.
 * Appends `connection_limit`, `pool_timeout`, and `connect_timeout` only if
 * they are not already present in the DATABASE_URL.
 */
function buildDatabaseUrl(): string {
  const base = process.env.DATABASE_URL ?? ''
  if (!base) throw new Error('DATABASE_URL is not set')

  const url = new URL(base)

  if (!url.searchParams.has('connection_limit'))
    url.searchParams.set('connection_limit', '3')

  if (!url.searchParams.has('pool_timeout'))
    url.searchParams.set('pool_timeout', '15')

  if (!url.searchParams.has('connect_timeout'))
    url.searchParams.set('connect_timeout', '30')

  return url.toString()
}

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma