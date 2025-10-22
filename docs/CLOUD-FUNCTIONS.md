# Cloud Function: Relay Messages to Expo Push

```ts
import * as functions from 'firebase-functions'
import admin from 'firebase-admin'
import fetch from 'node-fetch'

admin.initializeApp()

export const onMessageSend = functions.firestore
  .document('conversations/{conversationId}/messages/{messageId}')
  .onCreate(async (snapshot, context) => {
    const message = snapshot.data()
    if (!message) return

    const conversationId = context.params.conversationId
    const conversationRef = admin.firestore().collection('conversations').doc(conversationId)
    const conversationSnap = await conversationRef.get()
    if (!conversationSnap.exists) return

    const conversation = conversationSnap.data() as any
    const members: string[] = conversation.members || []

    const recipientIds = members.filter((id) => id !== message.senderId)
    if (!recipientIds.length) return

    const userDocs = await admin
      .firestore()
      .collection('users')
      .where(admin.firestore.FieldPath.documentId(), 'in', recipientIds)
      .get()

    const tokens = userDocs.docs
      .map((doc) => doc.data().expoPushToken as string | undefined)
      .filter(Boolean) as string[]

    if (!tokens.length) return

    const notifications = tokens.map((token) => ({
      to: token,
      title: conversation.title || 'New message',
      body: message.text?.slice(0, 120) ?? 'New message',
      data: {
        conversationId,
        messageId: context.params.messageId,
      },
    }))

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notifications),
    })
  })
```

> Deploy with: `firebase deploy --only functions:onMessageSend`

