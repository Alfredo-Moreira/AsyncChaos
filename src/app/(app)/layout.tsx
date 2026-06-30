import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/get-session'
import { AppShell } from '@/components/layout/app-shell'
import { listProjects } from '@/lib/services/projects'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session?.user) {
    redirect('/login')
  }

  const projects = await listProjects(session.user.id)

  return (
    <AppShell projects={projects} user={session.user}>
      {children}
    </AppShell>
  )
}
