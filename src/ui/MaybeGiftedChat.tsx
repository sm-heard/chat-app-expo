import React, { useCallback, useState } from 'react'
import { View, TextInput, Text, Button, StyleSheet } from 'react-native'

// Optional GiftedChat integration with graceful fallback
// If react-native-gifted-chat is installed, we will use it; otherwise render a minimal chat

let GiftedChatImpl: React.ComponentType<any> | null = null
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('react-native-gifted-chat')
  GiftedChatImpl = mod?.GiftedChat || mod?.default || null
} catch (e) {
  GiftedChatImpl = null
}

export type SimpleMessage = {
  _id: string
  text: string
  createdAt: Date
  user: { _id: string; name?: string }
  status?: 'sending' | 'sent' | 'read'
}

type Props = {
  messages: SimpleMessage[]
  onSend: (msgs: SimpleMessage[]) => void
  userId: string
}

export function MaybeGiftedChat({ messages, onSend, userId }: Props) {
  if (GiftedChatImpl) {
    const Comp: any = GiftedChatImpl
    return (
      <Comp
        messages={messages}
        onSend={(msgs: any[]) => onSend(msgs as any)}
        user={{ _id: userId }}
        renderTicks={(currentMessage: SimpleMessage) => {
          if (currentMessage.user._id !== userId || !currentMessage.status) return null
          const text =
            currentMessage.status === 'read'
              ? '✓✓'
              : currentMessage.status === 'sent'
              ? '✓'
              : '…'
          return <Text style={{ marginRight: 6, fontSize: 12, color: '#555' }}>{text}</Text>
        }}
      />
    )
  }

  // Fallback minimal chat UI
  const [text, setText] = useState('')
  const handleSend = useCallback(() => {
    if (!text.trim()) return
    const m: SimpleMessage = {
      _id: Math.random().toString(36).slice(2),
      text,
      createdAt: new Date(),
      user: { _id: userId },
    }
    onSend([m])
    setText('')
  }, [text, onSend, userId])

  return (
    <View style={styles.container}>
      <View style={styles.messages}>
        {messages.map((m) => (
          <View key={m._id} style={[styles.bubble, m.user._id === userId ? styles.mine : styles.theirs]}>
            <Text style={styles.text}>{m.text}</Text>
            {m.user._id === userId && m.status ? (
              <Text style={styles.status}>{m.status === 'read' ? 'Read' : m.status === 'sent' ? 'Sent' : 'Sending…'}</Text>
            ) : null}
          </View>
        ))}
      </View>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Type a message"
        />
        <Button title="Send" onPress={handleSend} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  messages: { flex: 1, padding: 12 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
  },
  input: { flex: 1, backgroundColor: '#fff', padding: 8, marginRight: 8, borderRadius: 8 },
  bubble: { padding: 10, marginVertical: 4, maxWidth: '80%', borderRadius: 12 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#DCF8C6' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#eee' },
  text: { fontSize: 16 },
  status: { fontSize: 11, color: '#555', marginTop: 4 },
})
