'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { TaskCard } from './task-card'
import { TaskFormDialog } from '@/components/task/task-form-dialog'
import { Badge } from '@/components/ui/badge'

interface Task {
  id: string
  title: string
  priority: string
  dueDate: Date | null
  assignee: { name: string | null; image: string | null } | null
}

interface Member {
  userId: string
  user: {
    id: string
    name: string | null
    email: string | null
    image: string | null
  }
}

interface Props {
  columnId: string
  label: string
  tasks: Task[]
  projectId: string
  members: Member[]
  onTaskCreated: () => void
}

export function BoardColumn({
  columnId,
  label,
  tasks,
  projectId,
  members,
  onTaskCreated,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId })

  return (
    <div
      ref={setNodeRef}
      className={`bg-muted/30 flex w-72 shrink-0 flex-col rounded-lg border transition-colors ${isOver ? 'bg-muted/60' : ''}`}
    >
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-sm font-medium">{label}</span>
        <Badge variant="secondary">{tasks.length}</Badge>
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-[100px] flex-col gap-2 p-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      </SortableContext>

      <div className="border-t p-2">
        <TaskFormDialog
          projectId={projectId}
          members={members}
          defaultStatus={columnId}
          label="+ Add task"
          triggerVariant="ghost"
          triggerClassName="w-full justify-start text-muted-foreground"
          onCreated={onTaskCreated}
        />
      </div>
    </div>
  )
}
