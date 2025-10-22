import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { FirebaseAuthTypes } from '@react-native-firebase/auth'
import { auth, firestore } from '../lib/firebase'

type AuthContextValue = {
  user: FirebaseAuthTypes.User | null
  initializing: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

type Props = {
  children: ReactNode
}

export function AuthProvider({ children }: Props) {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null)
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser)
      setInitializing(false)

      if (firebaseUser) {
        try {
          await firestore()
            .collection('users')
            .doc(firebaseUser.uid)
            .set(
              {
                displayName: firebaseUser.displayName ?? '',
                photoURL: firebaseUser.photoURL ?? null,
                email: firebaseUser.email ?? null,
                lastSeenAt: firestore.FieldValue.serverTimestamp(),
              },
              { merge: true }
            )
        } catch (error) {
          console.warn('Failed to upsert user profile', error)
        }
      }
    })

    return unsubscribe
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      signOut: () => auth().signOut(),
    }),
    [user, initializing]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

