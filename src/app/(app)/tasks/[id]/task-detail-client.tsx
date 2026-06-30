'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'

interface Assignee {
  id: string
  name: string | null
  email: string | null
  image: string | null
}

interface Subtask {
  id: string
  title: string
  status: string
}

interface Comment {
  id: string
  body: string
  createdAt: Date
  author: { id: string; name: string | null; image: string | null }
}

interface ActivityLog {
  id: string
  type: string
  oldValue: string | null
  newValue: string | null
  createdAt: Date
  user: { id: string; name: string | null; image: string | null }
}

interface DependencyTask {
  id: string
  title: string
  status: string
}

interface Dependency {
  id: string
  blockingTask: DependencyTask
}

interface BlockingDep {
  id: string
  blockedTask: DependencyTask
}

interface Task {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  startDate: Date | null
  dueDate: Date | null
  projectId: string
  assignee: Assignee | null
  subtasks: Subtask[]
  comments: Comment[]
  blockedByDeps: Dependency[]
  blockingDeps: BlockingDep[]
}

interface Member {
  user: {
    id: string
    name: string | null
    email: string | null
    image: string | null
  }
}

interface Props {
  task: Task
  currentUserId: string
  members: Member[]
}

const activityLabel: Record<string, (log: ActivityLog) => string> = {
  CREATED: () => 'created this task',
  TITLE_CHANGED: (l) => `renamed to "${l.newValue}"`,
  DESCRIPTION_CHANGED: () => 'updated the description',
  STATUS_CHANGED: (l) => `changed status from ${l.oldValue} to ${l.newValue}`,
  PRIORITY_CHANGED: (l) =>
    `changed priority from ${l.oldValue} to ${l.newValue}`,
  ASSIGNEE_CHANGED: () => 'changed the assignee',
  DUE_DATE_CHANGED: (l) =>
    l.newValue
      ? `set due date to ${new Date(l.newValue).toLocaleDateString()}`
      : 'removed the due date',
  COMMENT_ADDED: () => 'added a comment',
}

function ActivityItem({ log }: { log: ActivityLog }) {
  const label =
    activityLabel[log.type]?.(log) ?? log.type.toLowerCase().replace(/_/g, ' ')
  return (
    <div className="flex gap-2">
      <Avatar className="mt-0.5 h-6 w-6 shrink-0">
        <AvatarImage src={log.user.image ?? undefined} />
        <AvatarFallback className="text-xs">
          {log.user.name?.[0] ?? 'U'}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <span className="text-sm font-medium">
          {log.user.name ?? 'Someone'}
        </span>{' '}
        <span className="text-muted-foreground text-sm">{label}</span>
        <p className="text-muted-foreground mt-0.5 text-xs">
          {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
        </p>
      </div>
    </div>
  )
}

export function TaskDetailClient({
  task: initialTask,
  currentUserId,
  members,
}: Props) {
  const router = useRouter()
  const [task, setTask] = useState(initialTask)
  const [commentBody, setCommentBody] = useState('')
  const [commentLoading, setCommentLoading] = useState(false)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [activity, setActivity] = useState<ActivityLog[]>([])
  const [depPickerId, setDepPickerId] = useState('')
  const [projectTasks, setProjectTasks] = useState<
    { id: string; title: string }[]
  >([])

  useEffect(() => {
    fetch(`/api/tasks/${task.id}/activity`)
      .then((r) => r.json())
      .then(setActivity)
      .catch(() => {})
    fetch(`/api/projects/${task.projectId}/tasks`)
      .then((r) => r.json())
      .then((tasks: { id: string; title: string }[]) =>
        setProjectTasks(tasks.filter((t) => t.id !== task.id)),
      )
      .catch(() => {})
  }, [task.id, task.projectId])

  async function patchTask(data: Record<string, unknown>) {
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      const updated = await res.json()
      setTask((t) => ({ ...t, ...updated }))
      // refresh activity log after mutation
      fetch(`/api/tasks/${task.id}/activity`)
        .then((r) => r.json())
        .then(setActivity)
        .catch(() => {})
    }
  }

  async function addSubtask() {
    if (!newSubtaskTitle.trim()) return
    const res = await fetch(`/api/tasks/${task.id}/subtasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newSubtaskTitle }),
    })
    if (res.ok) {
      const sub = await res.json()
      setTask((t) => ({ ...t, subtasks: [...t.subtasks, sub] }))
      setNewSubtaskTitle('')
    }
  }

  async function toggleSubtask(subId: string, currentStatus: string) {
    const newStatus = currentStatus === 'DONE' ? 'TODO' : 'DONE'
    await fetch(`/api/tasks/${subId}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    setTask((t) => ({
      ...t,
      subtasks: t.subtasks.map((s) =>
        s.id === subId ? { ...s, status: newStatus } : s,
      ),
    }))
  }

  async function submitComment() {
    if (!commentBody.trim()) return
    setCommentLoading(true)
    const res = await fetch(`/api/tasks/${task.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: commentBody }),
    })
    setCommentLoading(false)
    if (res.ok) {
      const comment = await res.json()
      setTask((t) => ({ ...t, comments: [...t.comments, comment] }))
      setCommentBody('')
      // refresh activity after comment
      fetch(`/api/tasks/${task.id}/activity`)
        .then((r) => r.json())
        .then(setActivity)
        .catch(() => {})
    }
  }

  async function deleteComment(commentId: string) {
    await fetch(`/api/comments/${commentId}`, { method: 'DELETE' })
    setTask((t) => ({
      ...t,
      comments: t.comments.filter((c) => c.id !== commentId),
    }))
  }

  async function addDep() {
    if (!depPickerId) return
    const res = await fetch(`/api/tasks/${task.id}/dependencies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockingTaskId: depPickerId }),
    })
    if (res.ok) {
      const dep = await res.json()
      const blocking = projectTasks.find((t) => t.id === depPickerId)
      if (blocking) {
        setTask((t) => ({
          ...t,
          blockedByDeps: [
            ...t.blockedByDeps,
            {
              id: dep.id,
              blockingTask: {
                id: blocking.id,
                title: blocking.title,
                status: 'TODO',
              },
            },
          ],
        }))
      }
      setDepPickerId('')
    }
  }

  async function removeDep(depId: string) {
    await fetch(`/api/tasks/${task.id}/dependencies/${depId}`, {
      method: 'DELETE',
    })
    setTask((t) => ({
      ...t,
      blockedByDeps: t.blockedByDeps.filter((d) => d.id !== depId),
    }))
  }

  async function handleDeleteTask() {
    if (!confirm('Delete this task and all its subtasks?')) return
    await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
    router.back()
  }

  return (
    <div className="grid h-full grid-cols-1 lg:grid-cols-3">
      {/* Main panel */}
      <div className="overflow-y-auto border-r p-6 lg:col-span-2">
        <div className="text-muted-foreground mb-4 text-sm">
          <Link
            href={`/projects/${task.projectId}/list`}
            className="text-cyan-400 hover:underline"
          >
            Project
          </Link>
          {' / Task'}
        </div>

        <h1
          contentEditable
          suppressContentEditableWarning
          className="focus:ring-ring -mx-1 mb-6 rounded px-1 text-2xl font-semibold outline-none focus:ring-2"
          onBlur={(e) => {
            const newTitle = e.currentTarget.textContent?.trim()
            if (newTitle && newTitle !== task.title)
              patchTask({ title: newTitle })
          }}
        >
          {task.title}
        </h1>

        {/* Metadata */}
        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
              Status
            </p>
            <Select
              value={task.status}
              onValueChange={(v) => v && patchTask({ status: v })}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODO">To Do</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
              Priority
            </p>
            <Select
              value={task.priority}
              onValueChange={(v) => v && patchTask({ priority: v })}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
              Start Date
            </p>
            <input
              type="date"
              className="border-input bg-background flex h-8 w-full rounded-md border px-3 py-1 text-sm"
              defaultValue={
                task.startDate
                  ? new Date(task.startDate).toISOString().split('T')[0]
                  : ''
              }
              onBlur={(e) =>
                patchTask({
                  startDate: e.target.value
                    ? new Date(e.target.value).toISOString()
                    : null,
                })
              }
            />
          </div>

          <div>
            <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
              Due Date
            </p>
            <input
              type="date"
              className="border-input bg-background flex h-8 w-full rounded-md border px-3 py-1 text-sm"
              defaultValue={
                task.dueDate
                  ? new Date(task.dueDate).toISOString().split('T')[0]
                  : ''
              }
              onBlur={(e) =>
                patchTask({
                  dueDate: e.target.value
                    ? new Date(e.target.value).toISOString()
                    : null,
                })
              }
            />
          </div>

          <div>
            <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
              Assignee
            </p>
            <Select
              value={task.assignee?.id ?? 'unassigned'}
              onValueChange={(v) =>
                patchTask({ assigneeId: v === 'unassigned' ? null : v })
              }
            >
              <SelectTrigger className="h-8">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.user.id} value={m.user.id}>
                    {m.user.name ?? m.user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <p className="text-muted-foreground mb-1 text-xs tracking-wider uppercase">
            Description
          </p>
          <Textarea
            defaultValue={task.description ?? ''}
            placeholder="Add a description…"
            rows={4}
            onBlur={(e) => {
              if (e.target.value !== task.description)
                patchTask({ description: e.target.value || null })
            }}
          />
        </div>

        {/* Dependencies */}
        <div className="mb-6">
          <p className="text-muted-foreground mb-2 text-xs tracking-wider uppercase">
            Blocked By ({task.blockedByDeps.length})
          </p>
          <div className="mb-2 space-y-1">
            {task.blockedByDeps.map((dep) => (
              <div key={dep.id} className="flex items-center gap-2 text-sm">
                <span
                  className={
                    dep.blockingTask.status === 'DONE'
                      ? 'text-muted-foreground line-through'
                      : ''
                  }
                >
                  <Link
                    href={`/tasks/${dep.blockingTask.id}`}
                    className="text-cyan-400 hover:underline"
                  >
                    {dep.blockingTask.title}
                  </Link>
                </span>
                <button
                  onClick={() => removeDep(dep.id)}
                  className="text-muted-foreground hover:text-destructive ml-auto text-xs"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Select
              value={depPickerId}
              onValueChange={(v) => setDepPickerId(v ?? '')}
            >
              <SelectTrigger className="h-8 flex-1">
                <SelectValue placeholder="Add dependency…" />
              </SelectTrigger>
              <SelectContent>
                {projectTasks
                  .filter(
                    (t) =>
                      !task.blockedByDeps.some(
                        (d) => d.blockingTask.id === t.id,
                      ),
                  )
                  .map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.title}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={addDep}
              disabled={!depPickerId}
            >
              Add
            </Button>
          </div>
        </div>

        {/* Subtasks */}
        <div className="mb-6">
          <p className="text-muted-foreground mb-2 text-xs tracking-wider uppercase">
            Subtasks ({task.subtasks.length})
          </p>
          <div className="space-y-2">
            {task.subtasks.map((sub) => (
              <label
                key={sub.id}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={sub.status === 'DONE'}
                  onChange={() => toggleSubtask(sub.id, sub.status)}
                  className="border-muted h-4 w-4 rounded"
                />
                <span
                  className={
                    sub.status === 'DONE'
                      ? 'text-muted-foreground line-through'
                      : ''
                  }
                >
                  {sub.title}
                </span>
              </label>
            ))}

            <div className="mt-2 flex gap-2">
              <input
                className="border-input bg-background flex-1 rounded border px-3 py-1 text-sm"
                placeholder="Add subtask…"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
              />
              <Button size="sm" variant="outline" onClick={addSubtask}>
                Add
              </Button>
            </div>
          </div>
        </div>

        <Button variant="destructive" size="sm" onClick={handleDeleteTask}>
          Delete Task
        </Button>
      </div>

      {/* Right panel: Comments + Activity tabs */}
      <Tabs
        defaultValue="comments"
        className="flex min-h-0 flex-col overflow-hidden p-4"
      >
        <TabsList className="mb-3 w-full shrink-0">
          <TabsTrigger value="comments" className="flex-1">
            Comments ({task.comments.length})
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex-1">
            Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="comments"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="mb-4 min-h-0 flex-1 space-y-4 overflow-y-auto">
            {task.comments.length === 0 && (
              <p className="text-muted-foreground text-sm">No comments yet.</p>
            )}
            {task.comments.map((c) => (
              <div key={c.id} className="flex gap-2">
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarImage src={c.author.image ?? undefined} />
                  <AvatarFallback className="text-xs">
                    {c.author.name?.[0] ?? 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium">{c.author.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {formatDistanceToNow(new Date(c.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm whitespace-pre-wrap">{c.body}</p>
                  {c.author.id === currentUserId && (
                    <button
                      onClick={() => deleteComment(c.id)}
                      className="text-muted-foreground hover:text-destructive mt-1 text-xs"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0 space-y-2">
            <Textarea
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add a comment…"
              rows={3}
            />
            <Button
              size="sm"
              onClick={submitComment}
              disabled={commentLoading || !commentBody.trim()}
              className="w-full"
            >
              {commentLoading ? 'Posting…' : 'Post Comment'}
            </Button>
          </div>
        </TabsContent>

        <TabsContent
          value="activity"
          className="mt-0 flex-1 space-y-3 overflow-y-auto"
        >
          {activity.length === 0 && (
            <p className="text-muted-foreground text-sm">No activity yet.</p>
          )}
          {activity.map((log) => (
            <ActivityItem key={log.id} log={log} />
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
