**MessageAI MVP PRD (Expo + Firebase, International Communicator)**

- Objective: Ship a reliable, offline‑first, real‑time chat MVP with Google login, 1:1 and fixed groups, read receipts, presence, timestamps, and foreground push on iPhone 16 using an Expo Dev Client and Firebase backend.

- In Scope:
  - Auth: Google Sign‑In (Firebase Auth)
  - Threads: 1:1 and fixed group(s) (no member management UI)
  - Messaging: Real‑time delivery, optimistic UI, persistence across restarts
  - Read receipts: “read” only
  - Presence: Online/last seen (60s window)
  - Push: Foreground notifications via Expo Push service
  - Deployment: Expo Dev Client (EAS) + Firebase (Firestore, RTDB, Functions)

- Out of Scope:
  - Media messages, background push reliability, E2E encryption, search, edit/delete, typing indicators, group management UI

- Success Criteria:
  - Pass all 7 scenarios in MessageAI.md
  - No message loss/duplication during offline/throttle/rapid‑fire tests
  - Optimistic render < 50ms; remote render < ~300ms on Wi‑Fi

- Architecture:
  - Client: Expo Router app, FlashList/FlatList for lists, optional GiftedChat for thread UI (fallback available)
  - Backend: Firebase Auth, Firestore (data), Realtime Database (presence), Cloud Functions (push via Expo Push API)

- Tech Stack:
  - Expo + EAS Dev Client
  - Libraries: @react-native-firebase/app, auth, firestore, database; expo-notifications; expo-router; @shopify/flash-list; react-native-gifted-chat (optional)

- Data Model:
  - users: { id, displayName, photoURL, lastSeenAt, expoPushToken }
  - conversations: { id, type: 'direct'|'group', members: [userId], membersHash, createdAt, updatedAt, title, memberProfiles, lastMessage }
  - conversations/{id}/messages/{msgId}: { id, senderId, text, createdAt (server), clientCreatedAt, status: 'sending'|'sent'|'read' }
  - conversations/{id}/reads/{userId}: { userId, lastReadAt }
  - presence (RTDB): /status/{userId} = { state: 'online'|'offline', last_changed }

- Key Flows:
  - Google Login: expo-auth-session → Firebase credential → user doc upsert
  - Send: optimistic add → Firestore write → snapshot without pending writes → status='sent'
  - Read: entering thread sets reads/{uid}.lastReadAt; messages with createdAt <= lastReadAt are read
  - Presence: RTDB heartbeat with onDisconnect; mirror lastSeen to users
  - Push (Foreground): client stores expoPushToken; CF trigger on new message posts to Expo Push API

- Rules (outline):
  - Firestore: users readable to auth; self‑updates only; conversations/messages readable to members; messages create by sender only; reads only self updates
  - RTDB: /status/{uid} writeable only by uid

- Screens:
  - Login (Google)
- Conversations list (FlashList/FlatList)
  - Chat thread (GiftedChat if available; fallback provided)
  - Settings (optional: sign out, push check)

- Timeline (24h):
  - 0–3h: EAS Dev Client, Firebase project, Google Auth; login wiring
  - 3–7h: Data model, conversations list
  - 7–12h: Thread messaging + optimistic
  - 12–15h: Offline verification
  - 15–18h: Read receipts
  - 18–20h: Presence (RTDB + last seen)
  - 20–22h: Foreground push
  - 22–24h: Rules tighten, test pass, README
