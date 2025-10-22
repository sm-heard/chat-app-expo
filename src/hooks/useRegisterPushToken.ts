import { useEffect } from 'react'
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import type { FirebaseAuthTypes } from '@react-native-firebase/auth'
import { firestore } from '../lib/firebase'

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Default',
    importance: Notifications.AndroidImportance.MAX,
  })
}

export function useRegisterPushToken(user: FirebaseAuthTypes.User | null) {
  useEffect(() => {
    if (!user) return

    let mounted = true

    const syncToken = async () => {
      try {
        await ensureAndroidChannel()

        const settings = await Notifications.getPermissionsAsync()
        let granted =
          settings.granted ||
          settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL

        if (!granted) {
          const result = await Notifications.requestPermissionsAsync()
          granted =
            result.granted ||
            result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
        }

        if (!granted) {
          console.warn('Push permissions not granted')
          return
        }

        const projectId =
          Constants?.easConfig?.projectId ??
          (Constants?.expoConfig as any)?.extra?.eas?.projectId

        if (!projectId) {
          console.warn('Expo projectId not found; cannot register push token')
          return
        }

        const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data
        if (!mounted) return

        await firestore()
          .collection('users')
          .doc(user.uid)
          .set({ expoPushToken: token }, { merge: true })
      } catch (err) {
        console.warn('Failed to register push token', err)
      }
    }

    syncToken()

    return () => {
      mounted = false
    }
  }, [user])
}

