<p align="center">
  <img src="docs/readme/banner.svg" width="100%" alt="SomaWay, body weather for working students. A worried storm cloud, a happy sun, a calendar, a walking cloud buddy and a sleepy moon on a night sky.">
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/readme/badges/version.svg" height="28" alt="version 1.1.0"></a>
  <a href="https://docs.expo.dev/"><img src="docs/readme/badges/expo.svg" height="28" alt="Expo SDK 58"></a>
  <a href="https://reactnative.dev/"><img src="docs/readme/badges/react-native.svg" height="28" alt="React Native 0.88"></a>
  <a href="tsconfig.json"><img src="docs/readme/badges/typescript.svg" height="28" alt="TypeScript strict"></a>
  <br>
  <img src="docs/readme/badges/course.svg" height="28" alt="CS314 HCI">
  <img src="docs/readme/badges/team.svg" height="28" alt="made by SomaLab at Ashesi">
  <a href="https://github.com/marzafiee/somaway/actions/workflows/ci.yml"><img src="https://github.com/marzafiee/somaway/actions/workflows/ci.yml/badge.svg" height="28" alt="CI"></a>
</p>

**Body weather for working students.** SomaWay turns a week of classes, shifts and deadlines into a weather forecast. A student spots a stormy day early, checks in on how their body feels, and asks their supervisor for help in time. Everything stays on the phone.

SomaLab (Group 3) built SomaWay for CS314 Human-Computer Interaction at Ashesi University. Version 1.1 matches the v7 prototype and runs on Android and iPhone.

## <img src="docs/readme/buddies/sunny.svg" width="30" height="30" alt=""> Screens

Efua's demo week, Monday 23 November 2026, in the Midnight theme.

<table>
  <tr>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/welcome.svg" width="170" alt="Welcome screen with the cloud buddies, Get started and Try the demo week"><br><sub><b>Welcome</b><br>Start fresh or try the demo week</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/today.svg" width="170" alt="Today tab: a battery check-in, an Up next card about a stormy Wednesday and the week strip"><br><sub><b>Today</b><br>One tap on a battery checks you in</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/week.svg" width="170" alt="Week tab: a Stormy midweek forecast card and one row per day"><br><sub><b>Week</b><br>Every day gets a forecast</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/stormy-day.svg" width="170" alt="Wednesday in detail: 9 busy hours, a timeline and the reasons it looks Stormy"><br><sub><b>A stormy day</b><br>See why Wednesday looks Stormy</sub></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/ask.svg" width="170" alt="A request to swap a shift, with tips that help the supervisor say yes"><br><sub><b>Ask for help</b><br>SomaWay drafts a polite message</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/body.svg" width="170" alt="Body tab: last week ran low midweek, average sleep, low days and words from check-ins"><br><sub><b>Body</b><br>Sleep, energy and busy hours together</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/friends.svg" width="170" alt="Friends tab: add friends, a friend request, friends, a nudge to check in and groups"><br><sub><b>Friends</b><br>Moments, not data</sub></td>
    <td align="center" valign="top" width="25%"><img src="docs/readme/screens/dark.svg" width="170" alt="Today tab in dark mode"><br><sub><b>Dark mode</b><br>Every theme works in light and dark</sub></td>
  </tr>
</table>

## <img src="docs/readme/buddies/cloud.svg" width="30" height="30" alt=""> Meet the buddies

The cloud buddies live all over SomaWay: on the welcome screen, above the tab bar, in the app icon picker and in your profile picture. They take on the colours of your theme. Here they are in Midnight, the default theme.

<table>
  <tr>
    <td align="center" width="16%"><img src="docs/readme/buddies/sunny.svg" width="72" height="72" alt="Sunny cloud"><br><sub>Sunny cloud</sub></td>
    <td align="center" width="16%"><img src="docs/readme/buddies/cloud.svg" width="72" height="72" alt="Cloud buddy"><br><sub>Cloud buddy</sub></td>
    <td align="center" width="16%"><img src="docs/readme/buddies/storm.svg" width="72" height="72" alt="Storm and sun"><br><sub>Storm and sun</sub></td>
    <td align="center" width="16%"><img src="docs/readme/buddies/moon.svg" width="72" height="72" alt="Sleepy moon"><br><sub>Sleepy moon</sub></td>
    <td align="center" width="16%"><img src="docs/readme/buddies/sun.svg" width="72" height="72" alt="Happy sun"><br><sub>Happy sun</sub></td>
    <td align="center" width="16%"><img src="docs/readme/buddies/cool.svg" width="72" height="72" alt="Cool sun"><br><sub>Cool sun</sub></td>
  </tr>
</table>

## <img src="docs/readme/buddies/sun.svg" width="30" height="30" alt=""> Features

### First run

- **Welcome:** Get started, Try the demo week, or I already have an account.
- **Intro slides:** 4 slides, each with a small preview of a real screen. Back, Skip and a "1 of 4" counter on top.
- **Sign up:** Apple, Google and email buttons. They are placeholders for now and carry on to the next screen.
- **Privacy and hello:** a short "Your week stays yours" page, then a hello screen with Skip setup.
- **Setup in 4 steps:**
  1. **About you:** your first name, plus one card per workplace with the place, your supervisor and their role.
  2. **Shifts:** days and times for each workplace, picked on a clock dial time picker. "I don't have regular shifts" skips this step.
  3. **Classes:** class days and times. "Skip for now" skips this step.
  4. **Reminders:** Sunday planning, a daily check-in and a nudge before deadlines. SomaWay asks the phone for permission first.

### Cloud buddy, tour and tips

- **Cloud buddy:** naps above the active tab. Tap it for a one-line tip about that tab. Settings can hide it.
- **Guided tour:** 11 steps. The tour dims the screen around each feature and switches tabs for you. New students get one invite on Today, and the menu replays it.
- **Tips for your week:** tip cards from simple rules (first week, a missed day, a stormy day, reminders, sharing), mixed with short reads. Each tip opens a "Try it" page with steps and one button that does the thing.
- **Lights-out tip:** before a heavy day, SomaWay suggests a lights-out time and can set one reminder for it.

### Today

- The day's forecast and what comes next.
- **Battery check-in:** one tap on a battery checks you in. Check in again later the same day, or switch the card to yesterday with the day pill.
- **Full check-in:** energy, feelings, sleep, naps and "Did you wake up rested?".

### Week

- Every day is Clear, Clearing, Cloudy or Stormy, with the reasons. Switch between week and month views.
- Tap a day for its forecast, busy bar and timeline of shifts, classes, deadlines and activities.
- Add shifts, deadlines and activities from the + button, each with its own reminder.
- **Deadlines** and **Your requests** lists open from the menu.
- **Sunday planning:** compare last week's forecast with how it felt, then plan the week ahead. SomaWay suggests forecast changes and waits for your yes.

### Ask your supervisor

- On a heavy day, tap **Plan for** that day, pick a heads-up or a request, and SomaWay drafts a short, polite message.
- Two optional lines: say what's due, or offer to make up hours. The message never mentions sleep, energy or feelings.
- Edit the text, then send it through WhatsApp or any app, or save it for later.
- Log the reply. Your week changes only when you say so. A yes can move or shorten the shift. A no offers a rest block.

### Body

- Your sleep, energy and busy hours side by side, with "What we noticed". Tap "Sounds like me" or "Not really".
- Sections unlock as check-ins add up: averages at 3 days, tags at 5 and patterns at 7. Any day counts, even an earlier one.
- **Counsellor summary:** pick the last 2 or 4 weeks and what goes in, preview it, then share it or show it on your phone.

### Friends

- **Add friends** by username, or invite people from your phone.
- **Friend requests:** accept or decline.
- **People you may know** from your phone contacts, only after you allow it. Your contacts stay on the phone.
- Share a moment (a photo and a caption, energy optional), react, reply, and chat one to one or in a group.

### Menu

- A side drawer with your profile, your plans (requests, deadlines, shifts, extracurriculars), your supervisors and a light and dark toggle.
- **Theme:** colour themes in light and dark, plus an app icon picker.
- **Widget:** a preview gallery of 5 home screen widgets, with set up steps.
- **Profile:** a photo, a cloud buddy or your initial as your picture, your name and username, and your workplaces.
- **Settings:** appearance, reminders, sleep goal, privacy, the demo week and Delete all my data.
- **Reminders page:** what's coming up, the reminder switches, and "Preview a reminder in 5 seconds".
- Take the tour, How SomaWay works and Send feedback.

### Demo week

Tap **Try the demo week** on the welcome screen to explore Efua's week, 22 to 24 November 2026. **Settings > Demo** jumps to Sun 22, Mon 23 or Tue 24, and **See the first run again** replays welcome and setup. Your own data comes back when you leave the demo.

## <img src="docs/readme/buddies/cool.svg" width="30" height="30" alt=""> Run it

**You need:** [Node.js](https://nodejs.org/) 22.13 or newer (`.nvmrc` pins 24), [Git](https://git-scm.com/), and **Expo Go** for SDK 58 on your phone from the Play Store or App Store.

```bash
git clone https://github.com/marzafiee/somaway.git
cd somaway
npm install
npx expo start
```

- **Android:** open Expo Go and scan the QR code.
- **iPhone:** scan the QR code with the Camera app.
- **Phone can't connect** (common on campus Wi-Fi): run `npx expo start --tunnel`.
- **Something looks stale:** `npx expo start -c` clears the cache.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the dev server |
| `npm run android` / `npm run ios` / `npm run web` | Start and open on one platform |
| `npm run typecheck` | TypeScript check, no output files |
| `npm test` | Jest unit tests |
| `npm run lint` | ESLint with the Expo config |
| `npm run check` | Typecheck, tests and lint. Run it before a pull request. |

### Build an Android APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

The build runs in the cloud and returns a link to install the APK. Reminders work best in this build. iPhone installs outside Expo Go need an Apple Developer account.

## <img src="docs/readme/buddies/storm.svg" width="30" height="30" alt=""> CI

GitHub Actions runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every pull request and on every push to `main`. One job, **Typecheck, test and lint**, runs on Ubuntu with the Node version from `.nvmrc`:

1. **Install:** `npm ci` when a lockfile exists, otherwise `npm install`.
2. **Expo check:** `npx expo install --check` confirms every package matches Expo SDK 58.
3. **Typecheck:** `npm run typecheck`.
4. **Unit tests:** `npm test -- --ci` runs the Jest tests in `src/logic/__tests__` and `src/theme/__tests__`.
5. **Lint:** `npm run lint`. Lint is advisory for now, so the job still passes when lint finds problems.

A new push cancels the older run on the same branch. The workflow token can read the code and cannot change the repo.

## <img src="docs/readme/buddies/moon.svg" width="30" height="30" alt=""> Project structure

```text
app/                  Screens. The file path is the route (Expo Router).
  _layout.tsx         Fonts, splash screen, store and reminders
  welcome.tsx         Welcome, intro slides, sign up, privacy and hello
  setup.tsx           The 4 setup steps
  home.tsx            The four tabs, the Add sheet and the menu
  checkin.tsx         The full check-in
  day/[iso].tsx       One day in detail
  plan.tsx            Sunday planning
  ask.tsx             Plan a heavy day and draft the supervisor message
  reply.tsx           Log your supervisor's reply
  list.tsx            Requests, deadlines, shifts and extracurriculars
  summary.tsx         The counsellor summary
  learn/[id].tsx      Short reads and Try it pages
  ...                 Profile, settings, themes, widgets, reminders, chat and moments
src/
  screens/            Today, Week, Body and Friends tabs
  ui/                 Shared components: kit, buddy, tour, tips, menu, time picker, onboarding
  logic/              Pure TypeScript rules, unit tested in logic/__tests__
  theme/              Palettes and the theme builder, with tests
  store.ts            App state and actions, saved with AsyncStorage
  notify.ts           Local reminders
  contacts.ts         People you may know, read on the phone
assets/               App icon and splash screen
docs/                 Architecture notes, plus the README art in docs/readme
```

More in [docs/architecture.md](docs/architecture.md).

## <img src="docs/readme/buddies/sunny.svg" width="30" height="30" alt=""> Tech stack

| | |
| --- | --- |
| App | [Expo SDK 58](https://docs.expo.dev/), React Native 0.88, React 19 |
| Language | TypeScript (strict) |
| Navigation | Expo Router (file-based routes in `app/`) |
| Storage | AsyncStorage, on the phone only |
| Reminders | expo-notifications (local only) |
| Tests | Jest with `jest-expo` |
| CI | GitHub Actions |
| Builds | EAS Build |

## <img src="docs/readme/buddies/storm.svg" width="30" height="30" alt=""> Known limits

- **Friends and chat are a demo.** Messages stay on the phone and friend replies are scripted. Username search only finds the demo friends.
- **No accounts yet.** Sign in and the Terms and Privacy links are placeholders.
- **Widgets and app icons** show as previews. Real ones need a native build, because Expo Go cannot load them.
- **Needs a smartphone.** SomaWay runs on Android and iPhone only.

The 1.1 known gaps are in [CHANGELOG.md](CHANGELOG.md). See the [issues](https://github.com/marzafiee/somaway/issues) for what comes next.

## <img src="docs/readme/buddies/sun.svg" width="30" height="30" alt=""> Team

SomaLab, Group 3, CS314 Human-Computer Interaction, Ashesi University:

- Omuwa George Divine
- Eyram Divine Kwawukume
- Afia Adjabeng Asare-Botwe
- Afia Otieku-Boadu
- Mariana Sankye Eib
- Eyra Inez Agbenu

## <img src="docs/readme/buddies/cloud.svg" width="30" height="30" alt=""> Contributing

Branches, commit style and pull requests: [CONTRIBUTING.md](CONTRIBUTING.md). Changes by version: [CHANGELOG.md](CHANGELOG.md).

## <img src="docs/readme/buddies/moon.svg" width="30" height="30" alt=""> License

Coursework by SomaLab, Ashesi University. All rights reserved.
