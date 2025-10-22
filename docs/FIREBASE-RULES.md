# Firebase Security Rules

## Firestore Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function isConversationMember(conversationId) {
      return request.auth.uid in get(/databases/$(database)/documents/conversations/$(conversationId)).data.members;
    }

    match /users/{userId} {
      allow read: if isSignedIn();
      allow create, update: if request.auth.uid == userId;
      allow delete: if false;
    }

    match /conversations/{conversationId} {
      allow create: if isSignedIn() && request.auth.uid in request.resource.data.members;
      allow read: if isSignedIn() && isConversationMember(conversationId);
      allow update: if isSignedIn() && isConversationMember(conversationId);
      allow delete: if false;

      match /messages/{messageId} {
        allow read: if isSignedIn() && isConversationMember(conversationId);
        allow create: if isSignedIn()
          && isConversationMember(conversationId)
          && request.resource.data.senderId == request.auth.uid;
        allow update, delete: if false;
      }

      match /reads/{memberId} {
        allow read: if isSignedIn() && isConversationMember(conversationId);
        allow create, update: if isSignedIn()
          && request.auth.uid == memberId
          && isConversationMember(conversationId);
        allow delete: if false;
      }
    }
  }
}
```

## Realtime Database Rules

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null",
    "status": {
      "$uid": {
        ".read": "auth != null",
        ".write": "auth != null && auth.uid == $uid"
      }
    }
  }
}
```

> Guardrails:
> - Deploy rules using the Firebase CLI after creating the project.
> - Run `firebase deploy --only firestore:rules` and `firebase deploy --only database` once you have these files in your Firebase project directory.

