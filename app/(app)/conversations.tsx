import React, { useMemo, useLayoutEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator } from 'react-native'
import { useRouter, useNavigation } from 'expo-router'
import { useAuth } from '../../src/providers/AuthProvider'
import { useConversations } from '../../src/features/conversations/useConversations'

type Conversation = {
  id: string
  name: string
  lastMessage?: string
  unread?: boolean
  lastMessageAt?: Date
}

export default function ConversationsScreen() {
  const router = useRouter()
  const navigation = useNavigation()
  const { user, signOut } = useAuth()
  const { conversations, loading } = useConversations(user?.uid ?? null)

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => router.push('/(app)/new-chat')}>
            <Text style={styles.newText}>New</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      ),
    })
  }, [navigation, router, signOut])

  const data = useMemo<Conversation[]>(() => {
    return conversations.map((item) => ({
      id: item.id,
      name: item.title,
      lastMessage: item.lastMessageText ?? undefined,
      lastMessageAt: item.lastMessageAt,
      unread: item.unread,
    }))
  }, [conversations])

  return (
    <View style={{ flex: 1 }}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator />
        </View>
      ) : data.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptyCopy}>Start a chat to see it show up here.</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => router.push(`/(app)/chat/${item.id}`)}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.rowHeader}>
                  <Text style={styles.name}>{item.name}</Text>
                  {item.lastMessageAt ? (
                    <Text style={styles.time}>{formatConversationTime(item.lastMessageAt)}</Text>
                  ) : null}
                </View>
                <Text style={styles.preview}>{item.lastMessage ?? 'No messages yet'}</Text>
              </View>
              {item.unread && <View style={styles.dot} />}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: '#eee' },
  name: { fontSize: 16, fontWeight: '600' },
  rowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  preview: { color: '#666', marginTop: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2e7d32' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyCopy: { color: '#666', textAlign: 'center' },
  signOutBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  signOutText: { color: '#d32f2f', fontWeight: '600' },
  newText: { color: '#1d4ed8', fontWeight: '600', paddingHorizontal: 12, paddingVertical: 6 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  time: { fontSize: 12, color: '#999' },
})

function formatConversationTime(date: Date) {
  const now = Date.now()
  const diff = now - date.getTime()
  if (diff < 60_000) return 'Now'
  if (diff < 3_600_000) {
    const mins = Math.floor(diff / 60_000)
    return `${mins}m`
  }
  if (diff < 86_400_000) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString()
}
