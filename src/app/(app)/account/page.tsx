import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getUserWithPasswordFlag } from '@/lib/services/users'
import { AccountClient } from './account-client'

export default async function AccountPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const user = await getUserWithPasswordFlag(session.user.id)
  if (!user) redirect('/login')

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Account settings</h1>
      <AccountClient
        name={user.name ?? ''}
        email={user.email ?? ''}
        hasPassword={user.hasPassword}
      />
    </div>
  )
}
