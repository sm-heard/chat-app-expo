import React, { useMemo, useState, useLayoutEffect } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useRouter, useNavigation } from 'expo-router'
import { useAuth } from '../../src/providers/AuthProvider'
import { useUsersList } from '../../src/hooks/useUsersList'
import { ensureConversation } from '../../src/features/conversations/ensureConversation'

export default function NewChatScreen() {
  const { user } = useAuth()
  const navigation = useNavigation()
  const router = useRouter()
  const { users, loading } = useUsersList(user?.uid)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [groupName, setGroupName] = useState('')
  const [creating, setCreating] = useState(false)

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'New chat' })
  }, [navigation])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const selectedUsers = useMemo(
    () => users.filter((u) => selected.has(u.id)),
    [users, selected]
  )

  const isGroup = selectedUsers.length >= 2

  const canStart = user && (selectedUsers.length === 1 || selectedUsers.length >= 2)

  const startConversation = async () => {
    if (!user) return
    if (!canStart) {
      Alert.alert('Select users', 'Choose one or more users to start a chat.')
      return
    }

    if (!isGroup && selectedUsers.length !== 1) {
      Alert.alert('Select one user', 'A direct chat requires exactly one other user.')
      return
    }

    if (isGroup && selectedUsers.length < 2) {
      Alert.alert('Select more users', 'A group chat needs at least two other participants.')
      return
    }

    try {
      setCreating(true)
      const participants = selectedUsers.map((u) => ({
        id: u.id,
        displayName: u.displayName ?? u.email ?? null,
        photoURL: u.photoURL ?? null,
      }))

      const conversationId = await ensureConversation({
        currentUser: user,
        participants,
        type: isGroup ? 'group' : 'direct',
        title: isGroup ? groupName || undefined : participants[0]?.displayName ?? undefined,
      })

      router.replace(`/(app)/chat/${conversationId}`)
    } catch (err) {
      console.warn('Failed to start conversation', err)
      Alert.alert('Error', (err as Error)?.message ?? 'Could not start conversation')
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    )
  }

  if (!loading && users.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>No other users yet</Text>
        <Text style={styles.emptyCopy}>Invite teammates to start chatting.</Text>
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 8 }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const isSelected = selected.has(item.id)
          return (
            <TouchableOpacity style={styles.row} onPress={() => toggleSelect(item.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.displayName ?? item.email ?? 'Unnamed user'}</Text>
                {item.email ? <Text style={styles.email}>{item.email}</Text> : null}
              </View>
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected ? <Text style={styles.checkboxText}>✓</Text> : null}
              </View>
            </TouchableOpacity>
          )
        }}
      />
      {isGroup ? (
        <View style={styles.groupNameContainer}>
          <Text style={styles.label}>Group name</Text>
          <TextInput
            style={styles.input}
            placeholder="Weekend plans"
            value={groupName}
            onChangeText={setGroupName}
          />
        </View>
      ) : null}
      <TouchableOpacity
        style={[styles.startButton, !canStart || creating ? styles.startButtonDisabled : null]}
        onPress={startConversation}
        disabled={!canStart || creating}
      >
        {creating ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.startText}>{isGroup ? 'Start group chat' : 'Start chat'}</Text>
        )}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyCopy: { marginTop: 8, color: '#666' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#eee', marginLeft: 16 },
  name: { fontSize: 16, fontWeight: '500' },
  email: { color: '#666', marginTop: 4 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#999',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: { backgroundColor: '#2e7d32', borderColor: '#2e7d32' },
  checkboxText: { color: '#fff', fontWeight: 'bold' },
  groupNameContainer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#eee' },
  label: { fontSize: 14, marginBottom: 6, color: '#555' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  startButton: {
    margin: 16,
    backgroundColor: '#1d4ed8',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  startButtonDisabled: { opacity: 0.6 },
  startText: { color: '#fff', fontWeight: '600', fontSize: 16 },
})
