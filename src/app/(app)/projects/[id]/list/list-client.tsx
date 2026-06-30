'use client'

import Link from 'next/link'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TaskFormDialog } from '@/components/task/task-form-dialog'
import { cn } from '@/lib/utils'
import { format, isPast } from 'date-fns'

interface Assignee {
  id: string
  name: string | null
  email: string | null
  image: string | null
}

interface Task {
  id: string
  title: string
  status: string
  priority: string
  dueDate: Date | null
  assignee: Assignee | null
}

interface Member {
  userId: string
  role: string
  user: {
    id: string
    name: string | null
    email: string | null
    image: string | null
  }
}

interface Filters {
  status?: string
  priority?: string
  assigneeId?: string
  sort: string
  order: string
}

interface Props {
  projectId: string
  tasks: Task[]
  members: Member[]
  currentUserId: string
  filters: Filters
}

const priorityColors: Record<string, string> = {
  HIGH: 'bg-fuchsia-900/40 text-fuchsia-300 border-fuchsia-700/50',
  MEDIUM: 'bg-sky-900/40 text-sky-300 border-sky-700/50',
  LOW: 'bg-lime-900/40 text-lime-300 border-lime-700/50',
}

const statusLabel: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
}

export function ListViewClient({ projectId, tasks, members, filters }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'ALL' || value === '') {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  async function toggleDone(taskId: string, currentStatus: string) {
    const newStatus = currentStatus === 'DONE' ? 'TODO' : 'DONE'
    await fetch(`/api/tasks/${taskId}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    router.refresh()
  }

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-3 border-b px-6 py-3">
        <Select
          value={filters.status ?? 'ALL'}
          onValueChange={(v) => setFilter('status', v ?? 'ALL')}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="TODO">To Do</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="DONE">Done</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.priority ?? 'ALL'}
          onValueChange={(v) => setFilter('priority', v ?? 'ALL')}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Priorities</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.assigneeId ?? 'ALL'}
          onValueChange={(v) => setFilter('assigneeId', v ?? 'ALL')}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Assignee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Assignees</SelectItem>
            {members.map((m) => (
              <SelectItem key={m.userId} value={m.userId}>
                {m.user.name ?? m.user.email ?? m.userId}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="ml-auto">
          <TaskFormDialog
            projectId={projectId}
            members={members}
            onCreated={() => router.refresh()}
          />
        </div>
      </div>

      {/* Task list */}
      {tasks.length === 0 ? (
        <div className="text-muted-foreground flex flex-1 items-center justify-center">
          No tasks match the current filters.
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-muted-foreground border-b text-xs tracking-wider uppercase">
              <tr>
                <th className="w-8 px-4 py-2" />
                <th className="px-4 py-2 text-left">Title</th>
                <th className="px-4 py-2 text-left">Assignee</th>
                <th className="px-4 py-2 text-left">Priority</th>
                <th className="px-4 py-2 text-left">Due Date</th>
                <th className="px-4 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const isDone = task.status === 'DONE'
                const overdue =
                  task.dueDate && !isDone && isPast(new Date(task.dueDate))
                return (
                  <tr
                    key={task.id}
                    className="hover:bg-muted/20 border-b transition-colors"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleDone(task.id, task.status)}
                        className="border-muted h-4 w-4 cursor-pointer rounded"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/tasks/${task.id}`}
                        className={cn(
                          'hover:text-cyan-400 hover:underline',
                          isDone && 'text-muted-foreground line-through',
                        )}
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage
                              src={task.assignee.image ?? undefined}
                            />
                            <AvatarFallback className="text-xs">
                              {task.assignee.name?.[0] ?? 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{task.assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-xs',
                          priorityColors[task.priority] ?? priorityColors.LOW,
                        )}
                      >
                        {task.priority}
                      </span>
                    </td>
                    <td
                      className={cn(
                        'px-4 py-3 text-sm',
                        overdue && 'text-destructive',
                      )}
                    >
                      {task.dueDate
                        ? format(new Date(task.dueDate), 'MMM d, yyyy')
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">
                        {statusLabel[task.status] ?? task.status}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
