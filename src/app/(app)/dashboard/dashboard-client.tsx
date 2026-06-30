'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'

interface Task {
  id: string
  title: string
  status: string
  priority: string
  dueDate: Date | null
  project: { id: string; name: string }
}

interface Props {
  tasks: Task[]
  today: string
}

function groupTasks(tasks: Task[], today: Date) {
  const todayMs = today.getTime()
  const tomorrowMs = todayMs + 86400000

  const groups: Record<string, Task[]> = {
    Overdue: [],
    Today: [],
    Upcoming: [],
    'No Due Date': [],
  }

  for (const task of tasks) {
    if (!task.dueDate) {
      groups['No Due Date'].push(task)
    } else {
      const due = new Date(task.dueDate).getTime()
      if (due < todayMs) groups['Overdue'].push(task)
      else if (due < tomorrowMs) groups['Today'].push(task)
      else groups['Upcoming'].push(task)
    }
  }

  return groups
}

const priorityColors: Record<string, string> = {
  HIGH: 'bg-fuchsia-900/40 text-fuchsia-300 border-fuchsia-700/50',
  MEDIUM: 'bg-sky-900/40 text-sky-300 border-sky-700/50',
  LOW: 'bg-lime-900/40 text-lime-300 border-lime-700/50',
}

export function DashboardClient({ tasks, today }: Props) {
  const groups = groupTasks(tasks, new Date(today))

  if (tasks.length === 0) {
    return (
      <div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center">
        No tasks assigned to you.
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {Object.entries(groups).map(([label, groupTasks]) => {
        if (groupTasks.length === 0) return null
        return (
          <section key={label}>
            <h2 className="text-muted-foreground mb-3 text-sm font-semibold tracking-wider uppercase">
              {label} ({groupTasks.length})
            </h2>
            <div className="space-y-2">
              {groupTasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="bg-card flex items-center gap-4 rounded-lg border px-4 py-3 transition-colors hover:border-cyan-700/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{task.title}</p>
                    <p className="text-muted-foreground text-sm">
                      {task.project.name}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded border px-1.5 py-0.5 text-xs',
                      priorityColors[task.priority] ?? priorityColors.LOW,
                    )}
                  >
                    {task.priority}
                  </span>
                  {task.dueDate && (
                    <span className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDistanceToNow(new Date(task.dueDate), {
                        addSuffix: true,
                      })}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
