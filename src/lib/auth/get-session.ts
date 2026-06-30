import { auth } from '@/lib/auth'

export async function getSession() {
  const session = await auth()
  return session
}

export async function requireAuth() {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  return session
}
