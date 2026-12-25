# Google sign-in setup

SomaWay signs in with [`@react-native-google-signin/google-signin`](https://react-native-google-signin.github.io/docs/original).
Its native code isn't part of Expo Go, so Google only shows up in a build made with EAS (the APK or a development build).
In Expo Go, on the web, or in a build without client IDs, the app hides Continue with Google and the "or" line, so sign up
and log in show only Continue without an account.

## 1. Google Cloud project

1. Open [Google Cloud console](https://console.cloud.google.com/) and create a project (for example "SomaWay").
2. Go to **Google Auth platform > Branding** and fill in the app name, support email and developer email.
3. Under **Audience**, pick **External**. While the app is in **Testing**, only the test users you add here can sign in. Add your own Google account.
4. Under **Data access**, keep the default scopes (`openid`, `email`, `profile`).

## 2. Client IDs

Create these under **Google Auth platform > Clients > Create client**:

| Type | Settings | Used for |
| --- | --- | --- |
| Web application | No settings needed | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Android and iOS both need it. |
| Android | Package name `com.somalab.somaway` and the SHA-1 of the signing key | Nothing to copy. Google checks the package and SHA-1. |
| iOS | Bundle ID `com.somalab.somaway` | `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` |

Get the SHA-1 for EAS builds with `eas credentials` (Android > your build profile > Keystore). Builds from Google Play
are signed again by Google, so also add the SHA-1 from the **App signing** page in Play Console as a second Android client.

## 3. Give the IDs to the build

`app.config.js` reads two environment variables and passes them to the app:

```sh
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234-abc.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=1234-def.apps.googleusercontent.com
```

- Local builds: copy `.env.example` to `.env.local` (git ignores it) and fill it in.
- EAS builds: add both on expo.dev under **Project > Environment variables** for the environments you build (preview, production).

The iOS URL scheme is made from the iOS client ID, so iOS needs a new build whenever that ID changes.

## 4. Build and test

```sh
npm install
eas build -p android --profile preview
```

Install the APK, open SomaWay and tap **Continue with Google**. A development build also works, after `npx expo install expo-dev-client`.

## 5. Google Calendar

1. In **APIs & Services > Library**, enable the **Google Calendar API** in the same project.
2. Under **Google Auth platform > Data access**, add the two read-only scopes SomaWay asks for when you tap Connect:
   - `https://www.googleapis.com/auth/calendar.calendarlist.readonly`
   - `https://www.googleapis.com/auth/calendar.events.readonly`
3. Both are sensitive scopes. Test users can use them straight away (Google shows an "unverified app" screen first).
   Before publishing the app to everyone, Google needs to verify it: a privacy policy link, a short video of the
   Connect flow, and why each scope is needed. Plan a few days to a few weeks for this.

SomaWay asks for calendar access only when you tap Connect Google Calendar, never at sign-in.

## Troubleshooting

- **"Google sign-in isn't set up for this version of the app yet"** is Android's `DEVELOPER_ERROR`. The package name or SHA-1 doesn't match an Android client in the same project as the web client.
- **No Google button**: the build has no web client ID, or you're in Expo Go.
- **"Access blocked" or the account isn't allowed**: add it as a test user, or publish the app under **Audience**.
- **"Google needs you to connect your calendar again"**: the calendar access was taken back at Google (for example in
  your Google Account's third-party connections). Tap Connect again on the Google Calendar screen.
