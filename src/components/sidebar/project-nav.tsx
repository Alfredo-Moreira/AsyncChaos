'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FolderKanban, Plus, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Project } from '@prisma/client'
import type { LucideIcon } from 'lucide-react'

interface ProjectNavProps {
  projects: Project[]
}

const labelClass =
  'ml-4 text-sm font-medium duration-200 lg:opacity-0 lg:sidebar-expanded:opacity-100 2xl:opacity-100'

function NavItem({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string
  icon: LucideIcon
  label: string
  active: boolean
}) {
  return (
    <li
      className={cn(
        'mb-0.5 rounded-lg bg-gradient-to-r last:mb-0',
        active &&
          'from-violet-500/[0.12] to-violet-500/[0.04] dark:from-violet-500/[0.24]',
      )}
    >
      <Link
        href={href}
        className={cn(
          'text-foreground block truncate px-3 py-2 transition duration-150',
          !active && 'hover:text-foreground/80',
        )}
      >
        <div className="flex items-center">
          <Icon
            className={cn(
              'h-4 w-4 shrink-0',
              active ? 'text-violet-500' : 'text-muted-foreground',
            )}
          />
          <span className={labelClass}>{label}</span>
        </div>
      </Link>
    </li>
  )
}

export function ProjectNav({ projects }: ProjectNavProps) {
  const pathname = usePathname()

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-muted-foreground pl-3 text-xs font-semibold uppercase">
          <span
            className="lg:sidebar-expanded:hidden hidden w-6 text-center lg:block 2xl:hidden"
            aria-hidden="true"
          >
            •••
          </span>
          <span className="lg:sidebar-expanded:block lg:hidden 2xl:block">
            Pages
          </span>
        </h3>
        <ul className="mt-3">
          <NavItem
            href="/dashboard"
            icon={LayoutDashboard}
            label="Dashboard"
            active={pathname === '/dashboard'}
          />
          <NavItem
            href="/projects/new"
            icon={Plus}
            label="New Project"
            active={pathname === '/projects/new'}
          />
          <NavItem
            href="/account"
            icon={Settings}
            label="Account"
            active={pathname.startsWith('/account')}
          />
        </ul>
      </div>

      <div>
        <h3 className="text-muted-foreground pl-3 text-xs font-semibold uppercase">
          <span
            className="lg:sidebar-expanded:hidden hidden w-6 text-center lg:block 2xl:hidden"
            aria-hidden="true"
          >
            •••
          </span>
          <span className="lg:sidebar-expanded:block lg:hidden 2xl:block">
            Projects
          </span>
        </h3>
        <ul className="mt-3">
          {projects.map((project) => (
            <NavItem
              key={project.id}
              href={`/projects/${project.id}/board`}
              icon={FolderKanban}
              label={project.name}
              active={pathname.includes(project.id)}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
