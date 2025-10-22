import { useEffect, useState } from 'react'
import { firestore } from '../lib/firebase'

export type UserListItem = {
  id: string
  displayName?: string | null
  photoURL?: string | null
  email?: string | null
}

export function useUsersList(excludeUserId?: string | null) {
  const [users, setUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('users')
      .onSnapshot(
        (snapshot) => {
          const data = snapshot.docs
            .map((doc) => ({ id: doc.id, ...(doc.data() as any) }))
            .filter((user) => user.id !== excludeUserId)
          setUsers(data)
          setLoading(false)
        },
        (err) => {
          setError(err)
          setLoading(false)
        }
      )

    return unsubscribe
  }, [excludeUserId])

  return { users, loading, error }
}

