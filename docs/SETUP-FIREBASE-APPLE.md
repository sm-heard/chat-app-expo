# Setup: Firebase + Apple + EAS

## 1) Firebase Project
- Create a Firebase project
- Add an iOS app with your bundle id (e.g., com.yourorg.messageai)
- Download GoogleService-Info.plist for iOS (will be used by RNFirebase)

## 2) Enable Products
- Auth → Sign-in method → Enable Google
- Firestore → Create database
- Realtime Database → Create database
- Cloud Functions → Set Node 20

## 3) Google Sign-In (iOS)
- In Firebase console iOS app settings, copy the Reversed Client ID
- You will add this as a URL scheme in iOS config after installing RNFirebase & Google

## 4) EAS & Apple
- Ensure Apple Developer account access
- In this project, run:
  - `npx expo install expo-router`
  - `npx expo install expo-notifications expo-auth-session`
  - `npm install @react-native-firebase/app @react-native-firebase/auth @react-native-firebase/firestore @react-native-firebase/database @shopify/flash-list react-native-gifted-chat`
- Configure EAS:
  - `npx expo prebuild -p ios` (to create native iOS project for Dev Client)
  - `eas build:configure`
  - `eas build --profile development --platform ios`

## 5) Config Files & Plugins
- Place `GoogleService-Info.plist` in the `ios/` directory and `google-services.json` in `android/`
- Update `app.json`:
  - Add plugins: `@react-native-firebase/app`, `@react-native-firebase/auth`, `@react-native-firebase/firestore`, `@react-native-firebase/database`, `expo-notifications`
  - For `@react-native-firebase/app`, set `googleServicesFile` paths for iOS/Android
  - Set the `scheme` to your reversed client ID for Google Sign-In (e.g., `com.googleusercontent.apps.xxx`)
- Provide the Expo EAS project ID for push tokens: ensure `Constants.easConfig.projectId` is defined (EAS does this automatically after `eas init`)

## 6) Expo Notifications (Foreground)
- Request permissions on app start
- Save Expo push token in Firestore users document

## 7) Cloud Functions (Push Relay)
- Write a Firestore onCreate(trigger) for messages
- Lookup recipients’ expoPushToken
- POST to `https://exp.host/--/api/v2/push/send`

## 8) Security Rules (Initial)
- Lock reads/writes to authenticated users only
- Restrict conversations/messages to members
- Allow reads updates only by the user

## 9) Env Vars
- Add the following to `.env` / `app.config.js` and the EAS dashboard:
  - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
  - `EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID` (for Expo Go if needed)
  - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
  - Any other Firebase web keys if you plan to run on web

## 10) Firestore Index
- Create a composite index for `conversations` on `(members array-contains, updatedAt desc)` in the Firebase console (firestore query inspector will provide a direct link after first query failure)

## 11) Test Plan
- Follow the 7 scenarios in MessageAI.md and confirm foreground push delivery
