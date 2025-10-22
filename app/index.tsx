import { Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../src/providers/AuthProvider'

export default function Index() {
  const { user, initializing } = useAuth()

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    )
  }

  return <Redirect href={user ? '/(app)/conversations' : '/(auth)/login'} />
}
