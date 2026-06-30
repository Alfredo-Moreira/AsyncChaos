'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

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

interface Project {
  id: string
  name: string
  members: Member[]
}

interface Props {
  project: Project
  currentUserId: string
  isOwner: boolean
}

export function ProjectSettingsClient({
  project,
  currentUserId,
  isOwner,
}: Props) {
  const router = useRouter()
  const [name, setName] = useState(project.name)
  const [renaming, setRenaming] = useState(false)
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [addingMember, setAddingMember] = useState(false)
  const [memberError, setMemberError] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleRename(e: React.FormEvent) {
    e.preventDefault()
    setRenaming(true)
    await fetch(`/api/projects/${project.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    setRenaming(false)
    router.refresh()
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault()
    setAddingMember(true)
    setMemberError('')
    const res = await fetch(`/api/projects/${project.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newMemberEmail }),
    })
    if (res.ok) {
      setNewMemberEmail('')
      router.refresh()
    } else {
      const data = await res.json()
      setMemberError(data.error ?? 'Failed to add member')
    }
    setAddingMember(false)
  }

  async function handleRemoveMember(userId: string) {
    await fetch(`/api/projects/${project.id}/members/${userId}`, {
      method: 'DELETE',
    })
    router.refresh()
  }

  async function handleDelete() {
    setDeleting(true)
    await fetch(`/api/projects/${project.id}`, { method: 'DELETE' })
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="space-y-8">
      {/* Rename */}
      <section>
        <h2 className="mb-4 text-lg font-medium">General</h2>
        <form onSubmit={handleRename} className="flex max-w-sm gap-2">
          <div className="flex-1 space-y-1">
            <Label htmlFor="proj-name">Project name</Label>
            <Input
              id="proj-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isOwner}
              required
            />
          </div>
          {isOwner && (
            <Button
              type="submit"
              disabled={renaming || name === project.name}
              className="self-end"
            >
              {renaming ? 'Saving…' : 'Save'}
            </Button>
          )}
        </form>
      </section>

      <Separator />

      {/* Members */}
      <section>
        <h2 className="mb-4 text-lg font-medium">Members</h2>
        <div className="mb-4 space-y-3">
          {project.members.map((m) => (
            <div key={m.userId} className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={m.user.image ?? undefined} />
                <AvatarFallback>{m.user.name?.[0] ?? 'U'}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.user.name}</p>
                <p className="text-muted-foreground truncate text-xs">
                  {m.user.email}
                </p>
              </div>
              <Badge variant="outline">{m.role}</Badge>
              {isOwner && m.userId !== currentUserId && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleRemoveMember(m.userId)}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>

        {isOwner && (
          <form onSubmit={handleAddMember} className="flex max-w-sm gap-2">
            <Input
              type="email"
              value={newMemberEmail}
              onChange={(e) => setNewMemberEmail(e.target.value)}
              placeholder="email@example.com"
              required
            />
            <Button type="submit" disabled={addingMember}>
              {addingMember ? 'Adding…' : 'Add'}
            </Button>
          </form>
        )}
        {memberError && (
          <p className="text-destructive mt-2 text-sm">{memberError}</p>
        )}
      </section>

      {/* Danger zone */}
      {isOwner && (
        <>
          <Separator />
          <section>
            <h2 className="text-destructive mb-4 text-lg font-medium">
              Danger Zone
            </h2>
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <DialogTrigger render={<Button variant="destructive" />}>
                Delete Project
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    Delete &ldquo;{project.name}&rdquo;?
                  </DialogTitle>
                  <DialogDescription>
                    This will permanently delete the project, all tasks, and all
                    comments. This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </>
      )}
    </div>
  )
}
