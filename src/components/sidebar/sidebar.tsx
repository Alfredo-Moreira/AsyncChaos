'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProjectNav } from './project-nav'
import type { Project } from '@prisma/client'

interface SidebarProps {
  projects: Project[]
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

export function Sidebar({
  projects,
  sidebarOpen,
  setSidebarOpen,
}: SidebarProps) {
  const sidebar = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  // Desktop icon-rail vs. expanded. Persisted, mirrored onto <body> so the
  // `sidebar-expanded` Tailwind variant can drive label visibility / width.
  // Initialise from localStorage in a lazy initialiser (SSR-guarded) rather
  // than a mount effect, so we never call setState synchronously in an effect.
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('sidebar-expanded') === 'true'
  })

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', String(sidebarExpanded))
    document.body.classList.toggle('sidebar-expanded', sidebarExpanded)
  }, [sidebarExpanded])

  // Close on click outside (mobile)
  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => {
      if (!sidebar.current || !trigger.current) return
      if (
        !sidebarOpen ||
        sidebar.current.contains(target as Node) ||
        trigger.current.contains(target as Node)
      )
        return
      setSidebarOpen(false)
    }
    document.addEventListener('click', clickHandler)
    return () => document.removeEventListener('click', clickHandler)
  })

  // Close on Escape (mobile)
  useEffect(() => {
    const keyHandler = ({ key }: KeyboardEvent) => {
      if (!sidebarOpen || key !== 'Escape') return
      setSidebarOpen(false)
    }
    document.addEventListener('keydown', keyHandler)
    return () => document.removeEventListener('keydown', keyHandler)
  })

  return (
    <div className="min-w-fit">
      {/* Backdrop (mobile) */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-gray-900/30 transition-opacity duration-200 lg:z-auto lg:hidden',
          sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        aria-hidden="true"
      />

      <div
        id="sidebar"
        ref={sidebar}
        className={cn(
          'no-scrollbar border-sidebar-border bg-sidebar lg:sidebar-expanded:!w-64 absolute top-0 left-0 z-40 flex h-[100dvh] w-64 shrink-0 flex-col overflow-y-scroll border-r p-4 transition-all duration-200 ease-in-out lg:static lg:top-auto lg:left-auto lg:!flex lg:w-20 lg:translate-x-0 lg:overflow-y-auto 2xl:!w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-64',
        )}
      >
        {/* Header: logo + mobile close */}
        <div className="mb-10 flex justify-between pr-3 sm:px-2">
          <button
            ref={trigger}
            className="text-muted-foreground hover:text-foreground lg:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-controls="sidebar"
            aria-expanded={sidebarOpen}
          >
            <span className="sr-only">Close sidebar</span>
            <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
              <path d="M10.7 18.7l1.4-1.4L7.8 13H20v-2H7.8l4.3-4.3-1.4-1.4L4 12z" />
            </svg>
          </button>
          <Link
            href="/dashboard"
            className="font-heading flex items-center gap-2 font-bold"
          >
            <span className="bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm">
              AC
            </span>
            <span className="text-foreground lg:sidebar-expanded:inline lg:hidden 2xl:inline">
              AsyncChaos
            </span>
          </Link>
        </div>

        <ProjectNav projects={projects} />

        {/* Expand / collapse (desktop) */}
        <div className="mt-auto hidden justify-end pt-3 lg:inline-flex 2xl:hidden">
          <button
            onClick={() => setSidebarExpanded(!sidebarExpanded)}
            className="text-muted-foreground hover:text-foreground transition"
            aria-label="Toggle sidebar width"
          >
            <span className="sr-only">Expand / collapse sidebar</span>
            <ChevronLeft
              className={cn(
                'h-5 w-5 transition-transform',
                sidebarExpanded && 'rotate-180',
              )}
            />
          </button>
        </div>
      </div>
    </div>
  )
}
