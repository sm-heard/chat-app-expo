import React, { useCallback, useMemo, useState, useLayoutEffect } from 'react'
import { useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router'
import { View, ActivityIndicator, Alert, Text, StyleSheet } from 'react-native'
import { MaybeGiftedChat, SimpleMessage } from '../../../src/ui/MaybeGiftedChat'
import { useAuth } from '../../../src/providers/AuthProvider'
import { firestore } from '../../../src/lib/firebase'
import type { ConversationDoc, MessageDoc, ReadStateDoc } from '../../../src/types/firestore'
import { getConversationTitle } from '../../../src/features/conversations/utils'
import { useUserPresenceStatus } from '../../../src/hooks/useUserPresenceStatus'

type RawMessage = {
  id: string
  data: MessageDoc
  createdAt: Date
  pending: boolean
}

export default function ChatScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const conversationId = Array.isArray(params.id) ? params.id[0] : params.id
  const { user } = useAuth()
  const navigation = useNavigation()
  const [conversation, setConversation] = useState<ConversationDoc | null>(null)
  const [rawMessages, setRawMessages] = useState<RawMessage[]>([])
  const [readStates, setReadStates] = useState<Record<string, Date | null>>({})
  const [loading, setLoading] = useState(true)

  const conversationRef = useMemo(() => {
    if (!conversationId) return null
    return firestore().collection('conversations').doc(conversationId)
  }, [conversationId])

  const members = conversation?.members ?? []
  const otherMemberIds = useMemo(() => members.filter((m) => m !== user?.uid), [members, user?.uid])
  const primaryPresence = useUserPresenceStatus(conversation?.type === 'direct' ? otherMemberIds[0] : null)

  React.useEffect(() => {
    if (!conversationRef) return
    const unsubscribe = conversationRef.onSnapshot(
      (snapshot) => {
        if (!snapshot.exists) {
          Alert.alert('Conversation missing', 'This chat could not be found.')
          setConversation(null)
          setLoading(false)
          return
        }
        setConversation(snapshot.data() as ConversationDoc)
        setLoading(false)
      },
      (err) => {
        console.warn('Failed to load conversation', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [conversationRef])

  const title = getConversationTitle(conversation, user?.uid)

  useLayoutEffect(() => {
    const subtitle = conversation?.type === 'direct'
      ? primaryPresence
        ? primaryPresence.state === 'online'
          ? 'Online'
          : primaryPresence.lastChanged
            ? `Last seen ${formatRelative(primaryPresence.lastChanged)}`
            : 'Offline'
        : undefined
      : members.length
      ? `${members.length} members`
      : undefined

    navigation.setOptions({
      headerTitle: () => (
        <View>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
        </View>
      ),
    })
  }, [navigation, title, conversation?.type, primaryPresence, members.length])

  React.useEffect(() => {
    if (!conversationRef) return
    const unsubscribe = conversationRef
      .collection('reads')
      .onSnapshot((snapshot) => {
        const next: Record<string, Date | null> = {}
        snapshot.docs.forEach((doc) => {
          const data = doc.data() as ReadStateDoc
          next[doc.id] = data.lastReadAt?.toDate() ?? null
        })
        setReadStates(next)
      })
    return unsubscribe
  }, [conversationRef])

  React.useEffect(() => {
    if (!conversationRef) return

    const unsubscribe = conversationRef
      .collection('messages')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .onSnapshot(
        (snapshot) => {
          const items: RawMessage[] = snapshot.docs.map((doc) => {
            const data = doc.data() as MessageDoc
            const createdAt =
              data.createdAt?.toDate() ?? data.clientCreatedAt?.toDate() ?? new Date()
            return {
              id: doc.id,
              data,
              createdAt,
              pending: doc.metadata.hasPendingWrites,
            }
          })
          setRawMessages(items)
        },
        (err) => {
          console.warn('Failed to load messages', err)
        }
      )

    return unsubscribe
  }, [conversationRef])

  const markAsRead = useCallback(() => {
    if (!conversationRef || !user) return
    conversationRef
      .collection('reads')
      .doc(user.uid)
      .set(
        {
          userId: user.uid,
          lastReadAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
      .catch((err) => console.warn('Failed to update read state', err))
  }, [conversationRef, user])

  useFocusEffect(
    useCallback(() => {
      markAsRead()
      const interval = setInterval(markAsRead, 20000)
      return () => clearInterval(interval)
    }, [markAsRead])
  )

  React.useEffect(() => {
    if (!rawMessages.length) return
    markAsRead()
  }, [rawMessages, markAsRead])

  const handleSend = useCallback(
    async (msgs: SimpleMessage[]) => {
      if (!msgs.length || !conversationRef || !user) return
      const text = msgs[0].text?.trim()
      if (!text) return

      const nowTimestamp = firestore.FieldValue.serverTimestamp()
      const clientTimestamp = firestore.Timestamp.fromDate(new Date())

      const messageRef = conversationRef.collection('messages').doc()

      try {
        await firestore().runTransaction(async (transaction) => {
          const conversationSnap = await transaction.get(conversationRef)
          if (!conversationSnap.exists) {
            throw new Error('Conversation not found')
          }

          const conversationData = conversationSnap.data() as ConversationDoc
          const memberIds = Array.from(
            new Set([...(conversationData.members ?? []), user.uid])
          ).sort()
          const membersHash = memberIds.join('__')

          transaction.set(
            messageRef,
            {
              senderId: user.uid,
              text,
              createdAt: nowTimestamp,
              clientCreatedAt: clientTimestamp,
              status: 'sent',
            },
            { merge: false }
          )

          transaction.set(
            conversationRef,
            {
              members: memberIds,
              updatedAt: nowTimestamp,
              lastMessage: {
                text,
                senderId: user.uid,
                createdAt: nowTimestamp,
              },
              membersHash,
              memberProfiles: {
                [user.uid]: {
                  displayName: user.displayName ?? '',
                  photoURL: user.photoURL ?? null,
                },
              },
            },
            { merge: true }
          )

          transaction.set(
            conversationRef.collection('reads').doc(user.uid),
            {
              userId: user.uid,
              lastReadAt: nowTimestamp,
            },
            { merge: true }
          )
        })
      } catch (err) {
        console.warn('Failed to send message', err)
        Alert.alert('Send failed', (err as Error)?.message ?? 'Unable to send message.')
      }
    },
    [conversationRef, user]
  )

  const messages = useMemo(() => {
    return rawMessages.map<SimpleMessage>((item) => {
      const createdAt = item.createdAt ?? new Date()
      let status: SimpleMessage['status']

      if (item.data.senderId === user?.uid) {
        if (item.pending) {
          status = 'sending'
        } else if (!otherMemberIds.length) {
          status = 'sent'
        } else {
          const allRead = otherMemberIds.every((id) => {
            const readAt = readStates[id]
            return Boolean(readAt && createdAt <= readAt)
          })
          status = allRead ? 'read' : 'sent'
        }
      }

      return {
        _id: item.id,
        text: item.data.text,
        createdAt,
        user: { _id: item.data.senderId },
        status,
      }
    })
  }, [rawMessages, readStates, user?.uid, otherMemberIds])

  if (!conversationId || !user) {
    return <View style={{ flex: 1 }} />
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <MaybeGiftedChat messages={messages} onSend={handleSend} userId={user.uid} />
    </View>
  )
}

function formatRelative(date: Date) {
  const diff = Date.now() - date.getTime()
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) {
    const mins = Math.floor(diff / 60_000)
    return `${mins} min${mins === 1 ? '' : 's'} ago`
  }
  if (diff < 86_400_000) {
    const hrs = Math.floor(diff / 3_600_000)
    return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
  }
  return date.toLocaleDateString()
}

const styles = StyleSheet.create({
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSubtitle: { fontSize: 12, color: '#666' },
})
