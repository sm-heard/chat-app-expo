import { useEffect, useMemo, useRef, useState } from 'react'
import { firestore } from '../../lib/firebase'
import type { ConversationDoc, ReadStateDoc } from '../../types/firestore'
import { getConversationTitle } from './utils'

export type ConversationListItem = {
  id: string
  title: string
  members: string[]
  type: ConversationDoc['type']
  lastMessageText?: string
  lastMessageAt?: Date
  unread: boolean
}

type ConversationRecord = ConversationDoc & { id: string }

function toListItem(
  conversation: ConversationRecord,
  currentUserId: string,
  lastReadAt: Date | null | undefined
): ConversationListItem {
  const lastMsg = conversation.lastMessage
  const lastMessageAt = lastMsg?.createdAt?.toDate() ?? conversation.updatedAt?.toDate()
  const unread = Boolean(lastMessageAt && (!lastReadAt || lastMessageAt > lastReadAt))

  return {
    id: conversation.id,
    title: getConversationTitle(conversation, currentUserId),
    members: conversation.members,
    type: conversation.type,
    lastMessageText: lastMsg?.text ?? undefined,
    lastMessageAt,
    unread,
  }
}

export function useConversations(userId: string | null) {
  const [items, setItems] = useState<ConversationListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const conversationsRef = useRef<Record<string, ConversationRecord>>({})
  const readTimestamps = useRef<Record<string, Date | null>>({})
  const readUnsubscribers = useRef<Map<string, () => void>>(new Map())

  useEffect(() => {
    conversationsRef.current = {}
    readTimestamps.current = {}
    readUnsubscribers.current.forEach((fn) => fn())
    readUnsubscribers.current.clear()
    setItems([])

    if (!userId) {
      setLoading(false)
      return
    }

    setLoading(true)

    const recalc = () => {
      const values = Object.values(conversationsRef.current)
      values.sort((a, b) => {
        const aTime =
          a.updatedAt?.toDate()?.getTime() ??
          a.lastMessage?.createdAt?.toDate()?.getTime() ??
          a.createdAt?.toDate()?.getTime() ??
          0
        const bTime =
          b.updatedAt?.toDate()?.getTime() ??
          b.lastMessage?.createdAt?.toDate()?.getTime() ??
          b.createdAt?.toDate()?.getTime() ??
          0
        return bTime - aTime
      })
      const mapped = values.map((conversation) =>
        toListItem(conversation, userId, readTimestamps.current[conversation.id])
      )
      setItems(mapped)
    }

    const query = firestore()
      .collection('conversations')
      .where('members', 'array-contains', userId)
      .orderBy('updatedAt', 'desc')

    const unsubscribe = query.onSnapshot(
      (snapshot) => {
        const next: Record<string, ConversationRecord> = {}

        snapshot.docs.forEach((doc) => {
          const data = doc.data() as ConversationDoc
          next[doc.id] = { id: doc.id, ...data }
        })

        const removed = Object.keys(conversationsRef.current).filter((id) => !next[id])
        removed.forEach((id) => {
          const unsubscribeRead = readUnsubscribers.current.get(id)
          unsubscribeRead?.()
          readUnsubscribers.current.delete(id)
          delete readTimestamps.current[id]
        })

        conversationsRef.current = next

        Object.values(next).forEach((conversation) => {
          if (readUnsubscribers.current.has(conversation.id)) return
          const readsRef = firestore()
            .collection('conversations')
            .doc(conversation.id)
            .collection('reads')
            .doc(userId)

          const readUnsub = readsRef.onSnapshot((readSnapshot) => {
            const data = readSnapshot.data() as ReadStateDoc | undefined
            readTimestamps.current[conversation.id] = data?.lastReadAt?.toDate() ?? null
            recalc()
          })

          readUnsubscribers.current.set(conversation.id, readUnsub)
        })

        recalc()
        setLoading(false)
      },
      (err) => {
        console.warn('Failed to load conversations', err)
        setError(err)
        setLoading(false)
      }
    )

    return () => {
      unsubscribe()
      readUnsubscribers.current.forEach((fn) => fn())
      readUnsubscribers.current.clear()
    }
  }, [userId])

  const value = useMemo(
    () => ({
      conversations: items,
      loading,
      error,
    }),
    [items, loading, error]
  )

  return value
}
