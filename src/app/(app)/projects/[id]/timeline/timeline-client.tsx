'use client'

import { useRouter } from 'next/navigation'
import {
  addDays,
  differenceInDays,
  format,
  eachWeekOfInterval,
  startOfDay,
} from 'date-fns'

interface Task {
  id: string
  title: string
  priority: string
  status: string
  startDate: Date | null
  dueDate: Date | null
  assignee: { name: string | null } | null
}

interface Props {
  projectId: string
  tasks: Task[]
}

const priorityBarColor: Record<string, string> = {
  HIGH: 'bg-fuchsia-500',
  MEDIUM: 'bg-sky-500',
  LOW: 'bg-lime-500',
}

const LABEL_WIDTH = 200

export function TimelineClient({ tasks }: Props) {
  const router = useRouter()

  const datedTasks = tasks.filter((t) => t.startDate && t.dueDate)
  const undatedTasks = tasks.filter((t) => !t.startDate || !t.dueDate)

  const today = startOfDay(new Date())

  const allStarts = datedTasks.map((t) => startOfDay(new Date(t.startDate!)))
  const allEnds = datedTasks.map((t) => startOfDay(new Date(t.dueDate!)))

  const rangeStart =
    allStarts.length > 0
      ? new Date(Math.min(...allStarts.map((d) => d.getTime())))
      : addDays(today, -7)
  const rangeEnd =
    allEnds.length > 0
      ? new Date(Math.max(...allEnds.map((d) => d.getTime())))
      : addDays(today, 30)

  // pad 3 days on each side
  const viewStart = addDays(rangeStart, -3)
  const viewEnd = addDays(rangeEnd, 3)
  const totalDays = Math.max(differenceInDays(viewEnd, viewStart), 1)

  const weeks = eachWeekOfInterval({ start: viewStart, end: viewEnd })

  function toPercent(date: Date): number {
    return (differenceInDays(startOfDay(date), viewStart) / totalDays) * 100
  }

  function widthPercent(start: Date, end: Date): number {
    const days = Math.max(
      differenceInDays(startOfDay(end), startOfDay(start)),
      1,
    )
    return (days / totalDays) * 100
  }

  const todayPct = toPercent(today)

  return (
    <div className="flex h-full flex-col overflow-hidden p-6">
      <h2 className="mb-4 shrink-0 text-lg font-semibold text-cyan-400">
        Timeline
      </h2>

      <div className="flex-1 overflow-x-auto">
        <div style={{ minWidth: 800 }}>
          {/* Header row */}
          <div
            className="mb-1 flex border-b"
            style={{ paddingLeft: LABEL_WIDTH }}
          >
            {weeks.map((week) => {
              const pct = toPercent(week)
              return (
                <div
                  key={week.toISOString()}
                  className="text-muted-foreground absolute text-xs"
                  style={{
                    left: `calc(${LABEL_WIDTH}px + ${pct}%)`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  {format(week, 'MMM d')}
                </div>
              )
            })}
            {/* spacer so the header row has height */}
            <div className="relative h-6 w-full" />
          </div>

          {/* Task rows */}
          <div className="relative">
            {/* Today line */}
            {todayPct >= 0 && todayPct <= 100 && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-cyan-400/60"
                style={{ left: `calc(${LABEL_WIDTH}px + ${todayPct}%)` }}
              />
            )}

            {datedTasks.map((task) => {
              const start = startOfDay(new Date(task.startDate!))
              const end = startOfDay(new Date(task.dueDate!))
              const left = toPercent(start)
              const width = widthPercent(start, end)
              const isDone = task.status === 'DONE'

              return (
                <div
                  key={task.id}
                  className="border-border/30 hover:bg-muted/10 group flex h-10 items-center border-b"
                >
                  {/* Label */}
                  <div
                    className="flex shrink-0 items-center gap-1 truncate pr-3 text-sm"
                    style={{ width: LABEL_WIDTH }}
                    title={task.title}
                  >
                    <span
                      className={
                        isDone ? 'text-muted-foreground line-through' : ''
                      }
                    >
                      {task.title}
                    </span>
                  </div>

                  {/* Bar area */}
                  <div className="relative h-full flex-1">
                    <button
                      onClick={() => router.push(`/tasks/${task.id}`)}
                      className="absolute top-1/2 flex h-6 -translate-y-1/2 cursor-pointer items-center overflow-hidden rounded px-2 transition-opacity hover:opacity-80"
                      style={{
                        left: `${left}%`,
                        width: `${width}%`,
                        minWidth: 4,
                      }}
                      title={`${task.title} · ${format(start, 'MMM d')} → ${format(end, 'MMM d')}`}
                    >
                      <div
                        className={`absolute inset-0 rounded ${priorityBarColor[task.priority] ?? 'bg-slate-500'} ${isDone ? 'opacity-40' : 'opacity-80'}`}
                      />
                      <span className="relative z-10 truncate text-xs font-medium text-white">
                        {task.title}
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Undated tasks */}
          {undatedTasks.length > 0 && (
            <div className="mt-6">
              <p className="text-muted-foreground mb-2 text-xs tracking-wider uppercase">
                No dates ({undatedTasks.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {undatedTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => router.push(`/tasks/${task.id}`)}
                    className="border-border rounded border px-3 py-1 text-sm transition-colors hover:border-cyan-700/50 hover:text-cyan-400"
                  >
                    {task.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {datedTasks.length === 0 && undatedTasks.length === 0 && (
            <p className="text-muted-foreground mt-4 text-sm">
              No tasks in this project.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
