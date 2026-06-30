// @vitest-environment jsdom
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { DashboardClient } from '@/app/(app)/dashboard/dashboard-client'
import { describe, it, expect, vi } from 'vitest'

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode
    href: string
  }) => <a href={href}>{children}</a>,
}))

const today = new Date()
today.setHours(0, 0, 0, 0)

const yesterday = new Date(today)
yesterday.setDate(yesterday.getDate() - 1)

const tomorrow = new Date(today)
tomorrow.setDate(tomorrow.getDate() + 1)

const mockTasks = [
  {
    id: '1',
    title: 'Overdue Task',
    status: 'TODO',
    priority: 'HIGH',
    dueDate: yesterday,
    project: { id: 'p1', name: 'Project A' },
  },
  {
    id: '2',
    title: 'Today Task',
    status: 'TODO',
    priority: 'MEDIUM',
    dueDate: today,
    project: { id: 'p1', name: 'Project A' },
  },
  {
    id: '3',
    title: 'Future Task',
    status: 'TODO',
    priority: 'LOW',
    dueDate: tomorrow,
    project: { id: 'p1', name: 'Project A' },
  },
  {
    id: '4',
    title: 'No Date Task',
    status: 'TODO',
    priority: 'LOW',
    dueDate: null,
    project: { id: 'p1', name: 'Project A' },
  },
]

describe('DashboardClient', () => {
  it('groups tasks into correct sections', () => {
    render(
      <DashboardClient
        tasks={mockTasks as never}
        today={today.toISOString()}
      />,
    )
    expect(
      screen.getByRole('heading', { level: 2, name: /Overdue/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /Today/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /Upcoming/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /No Due Date/i }),
    ).toBeInTheDocument()
  })

  it('shows empty state when no tasks', () => {
    render(<DashboardClient tasks={[]} today={today.toISOString()} />)
    expect(screen.getByText(/No tasks assigned/i)).toBeInTheDocument()
  })

  it('renders task titles', () => {
    render(
      <DashboardClient
        tasks={mockTasks as never}
        today={today.toISOString()}
      />,
    )
    expect(screen.getByText('Overdue Task')).toBeInTheDocument()
    expect(screen.getByText('Today Task')).toBeInTheDocument()
  })
})
