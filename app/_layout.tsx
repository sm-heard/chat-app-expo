import { Stack } from 'expo-router'
import React from 'react'
import * as Notifications from 'expo-notifications'
import { AuthProvider, useAuth } from '../src/providers/AuthProvider'
import { usePresence } from '../src/hooks/usePresence'
import { useRegisterPushToken } from '../src/hooks/useRegisterPushToken'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

function SessionEffects() {
  const { user } = useAuth()
  usePresence(user)
  useRegisterPushToken(user)
  return null
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <SessionEffects />
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  )
}
