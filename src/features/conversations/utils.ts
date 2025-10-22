import type { ConversationDoc } from '../../types/firestore'

export function getConversationTitle(
  doc: ConversationDoc | null | undefined,
  currentUserId?: string | null
): string {
  if (!doc) return 'Conversation'
  if (doc.title) return doc.title
  const members = doc.members ?? []
  const others = currentUserId ? members.filter((id) => id !== currentUserId) : members
  if (doc.memberProfiles) {
    const displayNames = others
      .map((id) => doc.memberProfiles?.[id]?.displayName || null)
      .filter(Boolean) as string[]
    if (displayNames.length) {
      return displayNames.join(', ')
    }
  }
  if (others.length) {
    return others.join(', ')
  }
  return members[0] ?? 'Conversation'
}

