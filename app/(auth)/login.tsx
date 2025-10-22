import React from 'react'
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import * as Google from 'expo-auth-session/providers/google'
import { useRouter } from 'expo-router'
import { auth } from '../../src/lib/firebase'

WebBrowser.maybeCompleteAuthSession()

export default function LoginScreen() {
  const router = useRouter()
  const [error, setError] = React.useState<string | null>(null)
  const [signingIn, setSigningIn] = React.useState(false)

  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    scopes: ['profile', 'email'],
    responseType: 'id_token',
  })

  React.useEffect(() => {
    const handleResponse = async () => {
      if (!response) return

      if (response.type === 'success') {
        try {
          const idToken = response.authentication?.idToken ?? response.params?.id_token
          if (!idToken) {
            throw new Error('Missing Google ID token')
          }
          const credential = auth.GoogleAuthProvider.credential(idToken)
          await auth().signInWithCredential(credential)
          router.replace('/(app)/conversations')
        } catch (err: any) {
          console.warn('Google sign-in failed', err)
          setError(err?.message ?? 'Sign-in failed')
        } finally {
          setSigningIn(false)
        }
      } else if (response.type === 'error') {
        setError(response.error?.message ?? 'Google sign-in error')
        setSigningIn(false)
      } else {
        // dismissed or cancelled
        setSigningIn(false)
      }
    }

    handleResponse()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response])

  const onGooglePress = React.useCallback(async () => {
    if (!request) {
      setError('Google auth is not ready yet. Try again in a moment.')
      return
    }
    setError(null)
    setSigningIn(true)
    try {
      await promptAsync({ useProxy: false })
    } catch (err: any) {
      console.warn('Prompt failed', err)
      setError(err?.message ?? 'Google sign-in failed to start')
      setSigningIn(false)
    }
  }, [promptAsync, request])

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MessageAI</Text>
      <Text style={styles.subtitle}>Sign in with Google to continue</Text>
      <Pressable
        style={[styles.button, request ? null : styles.buttonDisabled]}
        onPress={onGooglePress}
        disabled={!request || signingIn}
      >
        {signingIn ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Continue with Google</Text>}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.note}>
        After configuring Firebase and Google credentials, this screen will launch the native Google OAuth flow.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 16, color: '#555' },
  button: {
    backgroundColor: '#4285F4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    minWidth: 220,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  error: { color: '#d32f2f', fontSize: 14, textAlign: 'center' },
  note: { marginTop: 8, fontSize: 12, color: '#777', textAlign: 'center' },
})
