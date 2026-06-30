'use client'

import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import { BoardColumn } from '@/components/board/board-column'
import { TaskCard } from '@/components/board/task-card'
import { TaskFormDialog } from '@/components/task/task-form-dialog'

const COLUMNS = [
  { id: 'TODO', label: 'To Do' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'DONE', label: 'Done' },
]

interface Task {
  id: string
  title: string
  status: string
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
  projectId: string
  initialTasks: Task[]
  members: Member[]
}

export function BoardClient({ projectId, initialTasks, members }: Props) {
  const [tasks, setTasks] = useState(initialTasks)
  const [activeTask, setActiveTask] = useState<Task | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  function getTasksByStatus(status: string) {
    return tasks.filter((t) => t.status === status)
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveTask(null)
    if (!over) return

    const taskId = active.id as string
    const newStatus = over.id as string

    if (!COLUMNS.find((c) => c.id === newStatus)) return

    const task = tasks.find((t) => t.id === taskId)
    if (!task || task.status === newStatus) return

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
    )

    await fetch(`/api/tasks/${taskId}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
  }

  function onTaskCreated() {
    window.location.reload()
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-cyan-400">Board</h2>
        <TaskFormDialog
          projectId={projectId}
          members={members}
          onCreated={onTaskCreated}
        />
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={(e) =>
          setActiveTask(tasks.find((t) => t.id === e.active.id) ?? null)
        }
        onDragEnd={onDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <BoardColumn
              key={col.id}
              columnId={col.id}
              label={col.label}
              tasks={getTasksByStatus(col.id)}
              projectId={projectId}
              members={members}
              onTaskCreated={onTaskCreated}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask && <TaskCard task={activeTask} overlay />}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
