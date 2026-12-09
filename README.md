# SomaWay

[![CI](https://github.com/marzafiee/somaway/actions/workflows/ci.yml/badge.svg)](https://github.com/marzafiee/somaway/actions/workflows/ci.yml)

**Body weather for working students.** SomaWay turns a week of classes, shifts and deadlines into a weather forecast, so a student can spot a stormy day early and ask their supervisor for help in time.

Built by SomaLab for CS314 Human-Computer Interaction at Ashesi University. Runs on Android and iPhone. Everything stays on the phone.

## Features

- **Today:** the day's forecast and what is next, with a quick check-in for energy, sleep and how you feel.
- **Week:** week and month views. Every day is Clear, Clearing, Cloudy or Stormy, with the reasons.
- **Sunday planning:** see how last week felt against its forecast, say what got in the way, and plan the week ahead. SomaWay suggests forecast changes and never makes them without a yes.
- **Ask your supervisor:** a short, polite message to swap, shorten or lighten a shift on a heavy day. Send it through WhatsApp or any app, then log the reply. It never mentions sleep, energy or feelings.
- **Body:** patterns from your check-ins, unlocked as the days add up, plus short articles.
- **Reminders:** local notifications for Sunday planning, the morning check-in, your items and forecast changes.
- **Friends (demo):** share a moment, react, and chat one-to-one or in a group.
- **Demo week:** Efua's week, 22 to 24 November 2026, for presentations.

## Tech stack

| | |
| --- | --- |
| App | [Expo SDK 58](https://docs.expo.dev/), React Native 0.88, React 19 |
| Language | TypeScript (strict) |
| Navigation | Expo Router (file-based routes in `app/`) |
| Storage | AsyncStorage, on the phone only |
| Reminders | expo-notifications (local only) |
| Tests | Jest with `jest-expo` |
| CI | GitHub Actions: typecheck, tests, lint |
| Builds | EAS Build |

## Getting started

**You need:** [Node.js](https://nodejs.org/) 22.13 or newer (24 LTS recommended), [Git](https://git-scm.com/), and **Expo Go** on your phone from the Play Store or App Store. Expo Go must be on SDK 58.

```bash
git clone https://github.com/marzafiee/somaway.git
cd somaway
npm install
npx expo start
```

- **Android:** open Expo Go and scan the QR code.
- **iPhone:** scan the QR code with the Camera app.
- **Phone can't connect** (common on campus Wi-Fi): `npx expo start --tunnel`.
- **Something looks stale:** `npx expo start -c` clears the cache.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the dev server |
| `npm run android` / `npm run ios` / `npm run web` | Start and open on one platform |
| `npm run typecheck` | TypeScript check, no output files |
| `npm test` | Unit tests for the rules in `src/logic` |
| `npm run lint` | ESLint with the Expo config |
| `npm run check` | All three checks, run this before a pull request |

## Project structure

```text
app/                 Screens. The file path is the route (Expo Router).
  _layout.tsx        Fonts, splash screen, store, reminders
  home.tsx           The four tabs, the Add sheet and the menu
  day/[iso].tsx      One day in detail
  ...
src/
  screens/           Today, Week, Body and Friends tabs
  ui/                Shared components: kit, parts, icons, quick check-in, friends
  logic/             Pure TypeScript rules, unit tested in logic/__tests__
  store.ts           App state and actions, saved with AsyncStorage
  notify.ts          Local reminders
  theme.ts           Colours, palettes and fonts
assets/              App icon, splash screen, demo friend photos
docs/                Architecture notes
```

More in [docs/architecture.md](docs/architecture.md).

## Demo walkthrough

On the welcome screen tap **Try the demo week**. You get Efua's week on Sunday 22 November. Your own data is kept and comes back when you leave the demo.

- **Change day:** avatar (top right) > **Settings** > **Demo** > **Sun 22**, **Mon 23** or **Tue 24**. Each jump resets the demo to that day.
- **Show a reminder:** **Settings** > **Preview a reminder in 5 seconds**, then lock the phone. The demo schedules no reminders of its own.

Three-minute path:

1. **Sun 22:** Today > **Plan your week**. Tuesday felt heavier than forecast. Tap **What was in the way?**, pick a reason, **Save**, then **Plan this week** > **See my week**.
2. Back on **Today**, SomaWay asks to update Tuesday's forecast. Say yes.
3. **Week** > **Wed** > **Plan for Wednesday** > **Request** > **Continue**. The message to Mrs. Boateng is ready. **Send** > WhatsApp > **Yes, I sent it**.
4. **Mon 23:** the morning check-in. Pick an energy level, set sleep, **Done**.
5. **Tue 24:** Today asks if Mrs. Boateng replied. **Answer** > **Yes, she agreed** > pick a day > **Update my week**. Wednesday turns Cloudy.
6. **Friends:** react to Ama's moment or reply to it, then open **Close friends** for the group chat. End on **Body**.

## Build an Android APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

The build runs in the cloud and returns a link to install the APK. Reminders are most reliable in this build. iPhone installs outside Expo Go need an Apple Developer account.

## Known limits

- **Friends and chat are a demo.** Messages stay on the phone and friend replies are scripted. Username search only finds the demo friends. A real version needs accounts and a chat server.
- **People you may know** comes from your phone contacts, only after you allow it. SomaWay reads them on the phone to show the list and never saves or sends them. **Invite** opens a text to that person.
- **Home screen widgets** exist in the prototype only. Real widgets need [`expo-widgets`](https://docs.expo.dev/versions/latest/sdk/widgets/) and a development build, because Expo Go cannot load them.
- **Needs a smartphone.** SomaWay runs on Android and iPhone only.
- **No counsellor summary yet.** The v7 prototype has one. It comes to the app in a later update.

See the [issues](https://github.com/marzafiee/somaway/issues) for what is next.

## Contributing

Branches, commit style and pull requests: [CONTRIBUTING.md](CONTRIBUTING.md). Changes by version: [CHANGELOG.md](CHANGELOG.md).

## License

Coursework by SomaLab, Ashesi University. All rights reserved.
