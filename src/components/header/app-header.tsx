'use client'

import { Search } from 'lucide-react'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { UserMenu } from '@/components/sidebar/user-menu'

interface AppHeaderProps {
  user: {
    name?: string | null
    email?: string | null
  }
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

export function AppHeader({
  user,
  sidebarOpen,
  setSidebarOpen,
}: AppHeaderProps) {
  return (
    <header className="border-border bg-background/90 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Left: mobile hamburger */}
          <div className="flex">
            <button
              className="text-muted-foreground hover:text-foreground lg:hidden"
              aria-controls="sidebar"
              aria-expanded={sidebarOpen}
              onClick={(e) => {
                e.stopPropagation()
                setSidebarOpen(!sidebarOpen)
              }}
            >
              <span className="sr-only">Open sidebar</span>
              <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
                <rect x="4" y="5" width="16" height="2" />
                <rect x="4" y="11" width="16" height="2" />
                <rect x="4" y="17" width="16" height="2" />
              </svg>
            </button>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="text-muted-foreground hover:bg-accent hover:text-accent-foreground flex h-8 w-8 items-center justify-center rounded-full transition"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <ThemeToggle />
            <hr className="bg-border h-6 w-px border-none" />
            <UserMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  )
}
