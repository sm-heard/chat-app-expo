import type { FirebaseAuthTypes } from '@react-native-firebase/auth'
import { firestore } from '../../lib/firebase'
import type { ConversationType } from '../../types/firestore'

export type ParticipantProfile = {
  id: string
  displayName?: string | null
  photoURL?: string | null
}

type Options = {
  currentUser: FirebaseAuthTypes.User
  participants: ParticipantProfile[]
  type: ConversationType
  title?: string
}

export async function ensureConversation({ currentUser, participants, type, title }: Options) {
  const memberIds = Array.from(new Set([currentUser.uid, ...participants.map((p) => p.id)])).sort()
  if (memberIds.length < 2) {
    throw new Error('A conversation requires at least two members')
  }

  const membersHash = memberIds.join('__')
  const serverTimestamp = firestore.FieldValue.serverTimestamp()

  if (type === 'direct' && memberIds.length === 2) {
    const existing = await firestore()
      .collection('conversations')
      .where('membersHash', '==', membersHash)
      .where('type', '==', 'direct')
      .limit(1)
      .get()

    if (!existing.empty) {
      return existing.docs[0].id
    }
  }

  const profiles: Record<string, { displayName?: string | null; photoURL?: string | null }> = {
    [currentUser.uid]: {
      displayName: currentUser.displayName ?? currentUser.email ?? 'You',
      photoURL: currentUser.photoURL ?? null,
    },
  }

  participants.forEach((participant) => {
    profiles[participant.id] = {
      displayName: participant.displayName ?? null,
      photoURL: participant.photoURL ?? null,
    }
  })

  const resolvedTitle =
    title ??
    (type === 'group'
      ? participants.map((p) => p.displayName ?? 'Member').join(', ')
      : participants[0]?.displayName ?? 'Direct chat')

  const conversationRef = firestore().collection('conversations').doc()

  await conversationRef.set(
    {
      type,
      members: memberIds,
      membersHash,
      createdAt: serverTimestamp,
      updatedAt: serverTimestamp,
      title: resolvedTitle,
      memberProfiles: profiles,
    },
    { merge: false }
  )

  await conversationRef
    .collection('reads')
    .doc(currentUser.uid)
    .set({ userId: currentUser.uid, lastReadAt: serverTimestamp }, { merge: true })

  return conversationRef.id
}

