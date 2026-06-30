'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/sidebar/sidebar'
import { AppHeader } from '@/components/header/app-header'
import type { Project } from '@prisma/client'

interface AppShellProps {
  projects: Project[]
  user: {
    name?: string | null
    email?: string | null
  }
  children: React.ReactNode
}

export function AppShell({ projects, user, children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      <Sidebar
        projects={projects}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />
      <div className="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
        <AppHeader
          user={user}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        <main className="grow">{children}</main>
      </div>
    </div>
  )
}
