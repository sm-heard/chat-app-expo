import { useEffect, useState } from 'react'
import { database } from '../lib/firebase'

type Presence = {
  state: 'online' | 'offline'
  lastChanged?: Date | null
}

export function useUserPresenceStatus(userId: string | null | undefined) {
  const [presence, setPresence] = useState<Presence | null>(null)

  useEffect(() => {
    if (!userId) {
      setPresence(null)
      return
    }

    const ref = database().ref(`status/${userId}`)

    const listener = ref.on('value', (snapshot) => {
      const val = snapshot.val()
      if (!val) {
        setPresence({ state: 'offline', lastChanged: null })
        return
      }
      const lastChanged =
        typeof val.last_changed === 'number' ? new Date(val.last_changed) : null
      setPresence({ state: val.state ?? 'offline', lastChanged })
    })

    return () => {
      ref.off('value', listener)
    }
  }, [userId])

  return presence
}

