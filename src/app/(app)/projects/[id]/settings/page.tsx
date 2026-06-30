import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { getProject } from '@/lib/services/projects'
import { isProjectOwner } from '@/lib/auth/authorization'
import { ProjectSettingsClient } from './settings-client'

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect('/login')

  const { id } = await params
  const project = await getProject(id, session.user.id)
  if (!project) redirect('/dashboard')

  const owner = await isProjectOwner(id, session.user.id)

  return (
    <div className="max-w-2xl p-6">
      <h1 className="mb-6 text-2xl font-semibold">Project Settings</h1>
      <ProjectSettingsClient
        project={project}
        currentUserId={session.user.id}
        isOwner={owner}
      />
    </div>
  )
}
