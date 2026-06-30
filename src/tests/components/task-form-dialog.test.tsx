// @vitest-environment jsdom
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { TaskFormDialog } from '@/components/task/task-form-dialog'
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetch = vi.fn()
global.fetch = mockFetch

// Loose props shape covering every field the mocked components destructure.
type MockProps = {
  children?: React.ReactNode
  open?: boolean
  value?: string
  placeholder?: string
  render?: { props?: { onClick?: () => void } }
}

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: MockProps) =>
    open ? <div role="dialog">{children}</div> : <div>{children}</div>,
  DialogTrigger: ({ children, render: renderProp }: MockProps) => (
    <button
      onClick={() => renderProp?.props?.onClick?.()}
      data-testid="dialog-trigger"
    >
      {children}
    </button>
  ),
  DialogContent: ({ children }: MockProps) => <div>{children}</div>,
  DialogHeader: ({ children }: MockProps) => <div>{children}</div>,
  DialogTitle: ({ children }: MockProps) => <h2>{children}</h2>,
}))

vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value }: MockProps) => (
    <div data-value={value}>{children}</div>
  ),
  SelectTrigger: ({ children }: MockProps) => <div>{children}</div>,
  SelectValue: ({ placeholder }: MockProps) => <span>{placeholder}</span>,
  SelectContent: ({ children }: MockProps) => <div>{children}</div>,
  SelectItem: ({ children, value }: MockProps) => (
    <option value={value}>{children}</option>
  ),
}))

const mockMembers = [
  { userId: 'u1', user: { id: 'u1', name: 'Alice', email: 'alice@test.com' } },
]

describe('TaskFormDialog', () => {
  beforeEach(() => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'new-task', title: 'Test Task' }),
    })
  })

  it('renders trigger button', () => {
    render(
      <TaskFormDialog
        projectId="p1"
        members={mockMembers as never}
        onCreated={vi.fn()}
      />,
    )
    expect(screen.getByTestId('dialog-trigger')).toBeInTheDocument()
  })

  it('shows New Task label on trigger button', () => {
    render(
      <TaskFormDialog
        projectId="p1"
        members={mockMembers as never}
        onCreated={vi.fn()}
      />,
    )
    expect(screen.getByTestId('dialog-trigger')).toHaveTextContent('New Task')
  })

  it('shows custom label on trigger button', () => {
    render(
      <TaskFormDialog
        projectId="p1"
        members={mockMembers as never}
        onCreated={vi.fn()}
        label="+ Add task"
      />,
    )
    expect(screen.getByTestId('dialog-trigger')).toHaveTextContent('+ Add task')
  })
})
