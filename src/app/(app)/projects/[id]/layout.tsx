import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { getProject } from '@/lib/services/projects'
import { ProjectHeader } from '@/components/header/project-header'

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params
  const project = await getProject(id, session.user.id)
  if (!project) redirect('/dashboard')

  return (
    <div className="flex h-full flex-col">
      <ProjectHeader project={project} />
      <div className="flex-1 overflow-y-auto">{children}</div>
    </div>
  )
}
