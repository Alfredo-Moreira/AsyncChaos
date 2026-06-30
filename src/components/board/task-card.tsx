'use client'

import Link from 'next/link'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

const priorityColors: Record<string, string> = {
  HIGH: 'bg-fuchsia-900/40 text-fuchsia-300 border-fuchsia-700/50',
  MEDIUM: 'bg-sky-900/40 text-sky-300 border-sky-700/50',
  LOW: 'bg-lime-900/40 text-lime-300 border-lime-700/50',
}

interface Task {
  id: string
  title: string
  priority: string
  dueDate: Date | null
  assignee: { name: string | null; image: string | null } | null
}

interface TaskCardProps {
  task: Task
  overlay?: boolean
}

export function TaskCard({ task, overlay }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'bg-card cursor-grab rounded-md border p-3 shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-40',
        overlay && 'rotate-2 shadow-lg',
      )}
    >
      <Link
        href={`/tasks/${task.id}`}
        onClick={(e) => e.stopPropagation()}
        className="mb-2 block text-sm font-medium hover:text-cyan-400 hover:underline"
      >
        {task.title}
      </Link>

      <div className="flex items-center justify-between">
        <span
          className={cn(
            'rounded border px-1.5 py-0.5 text-xs',
            priorityColors[task.priority],
          )}
        >
          {task.priority}
        </span>
        {task.assignee && (
          <Avatar className="h-5 w-5">
            <AvatarImage src={task.assignee.image ?? undefined} />
            <AvatarFallback className="text-xs">
              {task.assignee.name?.[0] ?? 'U'}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    </div>
  )
}
