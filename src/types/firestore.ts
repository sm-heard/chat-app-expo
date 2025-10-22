import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore'

export type ConversationType = 'direct' | 'group'

export type ConversationDoc = {
  type: ConversationType
  members: string[]
  membersHash?: string
  createdAt: FirebaseFirestoreTypes.Timestamp
  updatedAt?: FirebaseFirestoreTypes.Timestamp | null
  title?: string | null
  memberProfiles?: Record<
    string,
    {
      displayName?: string | null
      photoURL?: string | null
    }
  >
  lastMessage?: {
    text?: string | null
    senderId: string
    createdAt: FirebaseFirestoreTypes.Timestamp
  }
}

export type MessageDoc = {
  senderId: string
  text: string
  createdAt: FirebaseFirestoreTypes.Timestamp
  clientCreatedAt?: FirebaseFirestoreTypes.Timestamp
  status?: 'sending' | 'sent' | 'read'
  readBy?: Record<string, FirebaseFirestoreTypes.Timestamp>
}

export type ReadStateDoc = {
  userId: string
  lastReadAt?: FirebaseFirestoreTypes.Timestamp | null
}
