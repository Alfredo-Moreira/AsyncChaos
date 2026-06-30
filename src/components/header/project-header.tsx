'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

interface Project {
  id: string
  name: string
}

const tabs = [
  { label: 'List', href: (id: string) => `/projects/${id}/list` },
  { label: 'Board', href: (id: string) => `/projects/${id}/board` },
  { label: 'Timeline', href: (id: string) => `/projects/${id}/timeline` },
  { label: 'Settings', href: (id: string) => `/projects/${id}/settings` },
]

export function ProjectHeader({ project }: { project: Project }) {
  const pathname = usePathname()

  return (
    <header className="border-border bg-background flex flex-col border-b">
      <div className="flex h-14 items-center px-4 sm:px-6 lg:px-8">
        <h1 className="font-heading truncate text-lg font-semibold">
          {project.name}
        </h1>
      </div>
      <nav className="flex gap-1 px-4 sm:px-6 lg:px-8">
        {tabs.map((tab) => {
          const href = tab.href(project.id)
          const isActive = pathname.startsWith(href)
          return (
            <Link
              key={tab.label}
              href={href}
              className={cn(
                '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'border-violet-500 text-violet-600 dark:text-violet-400'
                  : 'text-muted-foreground hover:text-foreground border-transparent',
              )}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
