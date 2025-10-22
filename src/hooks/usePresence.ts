import { useEffect } from 'react'
import { database, firestore } from '../lib/firebase'
import type { FirebaseAuthTypes } from '@react-native-firebase/auth'

export function usePresence(user: FirebaseAuthTypes.User | null) {
  useEffect(() => {
    if (!user) return
    const uid = user.uid
    const infoRef = database().ref('.info/connected')
    const statusRef = database().ref(`status/${uid}`)
    const offlineStatus = {
      state: 'offline',
      last_changed: database.ServerValue.TIMESTAMP,
    }
    const onlineStatus = {
      state: 'online',
      last_changed: database.ServerValue.TIMESTAMP,
    }

    const updateLastSeen = () => {
      firestore()
        .collection('users')
        .doc(uid)
        .set({ lastSeenAt: firestore.FieldValue.serverTimestamp() }, { merge: true })
        .catch((err) => console.warn('Failed to update lastSeenAt', err))
    }

    const listener = infoRef.on('value', (snapshot) => {
      if (snapshot.val() === false) {
        return
      }

      statusRef
        .onDisconnect()
        .set(offlineStatus)
        .then(() => {
          statusRef.set(onlineStatus)
          updateLastSeen()
        })
    })

    return () => {
      infoRef.off('value', listener)
      statusRef.set(offlineStatus).catch(() => {
        /* ignore */
      })
      updateLastSeen()
    }
  }, [user])
}
