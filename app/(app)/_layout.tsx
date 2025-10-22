import { Stack, Redirect } from 'expo-router'
import React from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../../src/providers/AuthProvider'

export default function AppLayout() {
  const { user, initializing } = useAuth()

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    )
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <Stack>
      <Stack.Screen name="conversations" options={{ title: 'Chats' }} />
      <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
      <Stack.Screen name="new-chat" options={{ presentation: 'modal', title: 'New chat' }} />
    </Stack>
  )
}
