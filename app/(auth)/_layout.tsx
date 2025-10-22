import React from 'react'
import { Stack, Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../../src/providers/AuthProvider'

export default function AuthLayout() {
  const { user, initializing } = useAuth()

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    )
  }

  if (user) {
    return <Redirect href="/(app)/conversations" />
  }

  return <Stack screenOptions={{ headerShown: false }} />
}

