'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

interface Props {
  name: string
  email: string
  hasPassword: boolean
}

export function AccountClient({ name, email, hasPassword }: Props) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    setSaving(true)
    const res = await fetch('/api/users/me/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    })

    if (res.ok) {
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } else {
      const data = await res.json()
      setError(data.error ?? 'Failed to update password')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-4 text-lg font-medium">Profile</h2>
        <div className="max-w-sm space-y-3">
          <div className="space-y-1">
            <Label>Name</Label>
            <p className="text-muted-foreground rounded-md border px-3 py-2 text-sm">
              {name || '—'}
            </p>
          </div>
          <div className="space-y-1">
            <Label>Email</Label>
            <p className="text-muted-foreground rounded-md border px-3 py-2 text-sm">
              {email}
            </p>
          </div>
        </div>
      </section>

      <Separator />

      <section>
        <h2 className="mb-1 text-lg font-medium">Password</h2>
        {hasPassword ? (
          <form
            onSubmit={handleChangePassword}
            className="mt-4 max-w-sm space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 characters"
                required
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="new-password"
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Change password'}
            </Button>
          </form>
        ) : (
          <p className="text-muted-foreground mt-2 text-sm">
            You signed in with Google. Password login is not available for your
            account.
          </p>
        )}
      </section>
    </div>
  )
}
