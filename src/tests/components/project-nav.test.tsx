// @vitest-environment jsdom
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { ProjectNav } from '@/components/sidebar/project-nav'
import { describe, it, expect, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  usePathname: () => '/projects/p1/board',
}))

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode
    href: string
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}))

const projects = [
  { id: 'p1', name: 'Alpha' },
  { id: 'p2', name: 'Beta' },
] as never

describe('ProjectNav', () => {
  it('renders all projects and the dashboard link', () => {
    render(<ProjectNav projects={projects} />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
  })

  it('highlights the active project', () => {
    render(<ProjectNav projects={projects} />)
    const alphaItem = screen.getByText('Alpha').closest('li')
    expect(alphaItem?.className).toContain('from-violet-500')
  })
})
