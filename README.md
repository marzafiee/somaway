<p align="center">
  <img src="docs/readme/banner.svg" width="100%" alt="SomaWay, body weather for working students. A worried storm cloud, a happy sun, a calendar, a walking cloud buddy and a sleepy moon on a night sky.">
</p>

<h3 align="center">Your busy week, as a weather forecast.</h3>

<p align="center">
  Spot a stormy day before it hits, check in with one tap,<br>
  and ask for help while there's still time.
</p>

<p align="center">
  <a href="https://github.com/marzafiee/somaway/releases/latest/download/somaway.apk"><img src="docs/readme/badges/download-android.svg" height="56" alt="Download for Android, free, latest release"></a>
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/readme/badges/version.svg" height="28" alt="version 1.1.0"></a>
  <a href="https://docs.expo.dev/"><img src="docs/readme/badges/expo.svg" height="28" alt="Expo SDK 58"></a>
  <a href="https://reactnative.dev/"><img src="docs/readme/badges/react-native.svg" height="28" alt="React Native 0.88"></a>
  <a href="tsconfig.json"><img src="docs/readme/badges/typescript.svg" height="28" alt="TypeScript strict"></a>
  <a href="https://github.com/marzafiee/somaway/actions/workflows/ci.yml"><img src="https://github.com/marzafiee/somaway/actions/workflows/ci.yml/badge.svg" height="28" alt="CI"></a>
</p>

<p align="center">
  <a href="#-screens">Screens</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-get-the-app">Get the app</a> ·
  <a href="#-run-it-yourself">Run it yourself</a> ·
  <a href="CHANGELOG.md">What's new</a>
</p>

<br>

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/readme/buddies/storm.svg" width="64" height="64" alt=""><br>
      <b>See the storm coming</b><br>
      <sub>Classes, shifts and deadlines turn into a forecast. Clear, Cloudy or Stormy, with the reasons why.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/readme/buddies/sunny.svg" width="64" height="64" alt=""><br>
      <b>Check in with one tap</b><br>
      <sub>Tap a battery to say how much energy you have. Sleep and feelings go in too, if you want.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/readme/buddies/cloud.svg" width="64" height="64" alt=""><br>
      <b>Ask for help in time</b><br>
      <sub>SomaWay drafts a polite message to your supervisor. You read it, edit it and send it yourself.</sub>
    </td>
  </tr>
</table>

<p align="center"><sub>🔒 Your sleep, energy and feelings stay on your phone. No account, no server.</sub></p>

## <img src="docs/readme/buddies/sunny.svg" width="30" height="30" alt=""> Screens

A peek at Efua's demo week in the Midnight theme.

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

## <img src="docs/readme/buddies/sun.svg" width="30" height="30" alt=""> Features

- 🌦️ **A forecast for every day.** Clear, Clearing, Cloudy or Stormy, from what's on your plate and what collides.
- 🔋 **One-tap check-ins.** Any day counts, even yesterday. No streaks to break.
- 💬 **Help from your supervisor.** A short, polite message that never mentions your sleep or feelings.
- 📊 **Body.** Sleep, energy and busy hours side by side, plus a summary you can show a counsellor.
- 🫶 **Friends.** Share a moment, react and chat with your people.
- 🎨 **Make it yours.** Themes in light and dark, app icons, widgets and a cloud buddy who naps above your tabs.

<details>
<summary><b>First run</b></summary>
<br>

- **Welcome:** Get started, Try the demo week, or I already have an account.
- **Intro slides:** 4 slides, each with a small preview of a real screen. Back, Skip and a "1 of 4" counter on top.
- **Sign up:** Apple, Google and email buttons. They are placeholders for now and carry on to the next screen.
- **Privacy and hello:** a short "Your week stays yours" page, then a hello screen with Skip setup.
- **Setup in 4 steps:**
  1. **About you:** your first name, plus one card per workplace with the place, your supervisor and their role.
  2. **Shifts:** days and times for each workplace, picked on a clock dial time picker. "I don't have regular shifts" skips this step.
  3. **Classes:** class days and times. "Skip for now" skips this step.
  4. **Reminders:** Sunday planning, a daily check-in and a nudge before deadlines. SomaWay asks the phone for permission first.

</details>

<details>
<summary><b>Cloud buddy, tour and tips</b></summary>
<br>

- **Cloud buddy:** naps above the active tab. Tap it for a one-line tip about that tab. Settings can hide it.
- **Guided tour:** 11 steps. The tour dims the screen around each feature and switches tabs for you. New users get one invite on Today, and the menu replays it.
- **Tips for your week:** tip cards from simple rules (first week, a missed day, a stormy day, reminders, sharing), mixed with short reads. Each tip opens a "Try it" page with steps and one button that does the thing.
- **Lights-out tip:** before a heavy day, SomaWay suggests a lights-out time and can set one reminder for it.

</details>

<details>
<summary><b>Today</b></summary>
<br>

- The day's forecast and what comes next.
- **Battery check-in:** one tap on a battery checks you in. Check in again later the same day, or switch the card to yesterday with the day pill.
- **Full check-in:** energy, feelings, sleep, naps and "Did you wake up rested?".

</details>

<details>
<summary><b>Week</b></summary>
<br>

- Every day is Clear, Clearing, Cloudy or Stormy, with the reasons. Switch between week and month views.
- Tap a day for its forecast, busy bar and timeline of shifts, classes, deadlines and activities.
- Add shifts, deadlines and activities from the + button, each with its own reminder.
- **Deadlines** and **Your requests** lists open from the menu.
- **Sunday planning:** compare last week's forecast with how it felt, then plan the week ahead. SomaWay suggests forecast changes and waits for your yes.

</details>

<details>
<summary><b>Ask your supervisor</b></summary>
<br>

- On a heavy day, tap **Plan for** that day, pick a heads-up or a request, and SomaWay drafts a short, polite message.
- Two optional lines: say what's due, or offer to make up hours. The message never mentions sleep, energy or feelings.
- Edit the text, then send it through WhatsApp or any app, or save it for later.
- Log the reply. Your week changes only when you say so. A yes can move or shorten the shift. A no offers a rest block.

</details>

<details>
<summary><b>Body</b></summary>
<br>

- Your sleep, energy and busy hours side by side, with "What we noticed". Tap "Sounds like me" or "Not really".
- Sections unlock as check-ins add up: averages at 3 days, tags at 5 and patterns at 7. Any day counts, even an earlier one.
- **Counsellor summary:** pick the last 2 or 4 weeks and what goes in, preview it, then share it or show it on your phone.

</details>

<details>
<summary><b>Friends</b></summary>
<br>

- **Add friends** by username, or invite people from your phone.
- **Friend requests:** accept or decline.
- **People you may know** from your phone contacts, only after you allow it. Your contacts stay on the phone.
- Share a moment (a photo and a caption, energy optional), react, reply, and chat one to one or in a group.

</details>

<details>
<summary><b>Menu, themes and settings</b></summary>
<br>

- A side drawer with your profile, your plans (requests, deadlines, shifts, extracurriculars), your supervisors and a light and dark toggle.
- **Theme:** colour themes in light and dark, plus an app icon picker.
- **Widget:** a preview gallery of 5 home screen widgets, with set up steps.
- **Profile:** a photo, a cloud buddy or your initial as your picture, your name and username, and your workplaces.
- **Settings:** appearance, reminders, sleep goal, privacy, the demo week and Delete all my data.
- **Reminders page:** what's coming up, the reminder switches, and "Preview a reminder in 5 seconds".
- Take the tour, How SomaWay works and Send feedback.

</details>

<details>
<summary><b>Demo week</b></summary>
<br>

Tap **Try the demo week** on the welcome screen to explore Efua's week, 22 to 24 November 2026. **Settings > Demo** jumps to Sun 22, Mon 23 or Tue 24, and **See the first run again** replays welcome and setup. Your own data comes back when you leave the demo.

</details>

## <img src="docs/readme/buddies/cloud.svg" width="30" height="30" alt=""> Get the app

**Android**

1. On your phone, tap **[Download for Android](https://github.com/marzafiee/somaway/releases/latest/download/somaway.apk)**.
2. Open `somaway.apk`. If Android asks, allow your browser to install unknown apps.
3. Open SomaWay and tap **Try the demo week** to look around first.

**iPhone:** there's no App Store build yet. You can [run it in Expo Go](#-run-it-yourself) instead.

Every release and its notes live on the [releases page](https://github.com/marzafiee/somaway/releases).

## <img src="docs/readme/buddies/cool.svg" width="30" height="30" alt=""> Run it yourself

**You need:** [Node.js](https://nodejs.org/) 22.13 or newer (`.nvmrc` pins 24), [Git](https://git-scm.com/), and **Expo Go** for SDK 58 on your phone from the Play Store or App Store.

```bash
git clone https://github.com/marzafiee/somaway.git
cd somaway
npm install
npx expo start
```

- **Android:** open Expo Go and scan the QR code.
- **iPhone:** scan the QR code with the Camera app.
- **Phone can't connect** (common on shared Wi-Fi): run `npx expo start --tunnel`.
- **Something looks stale:** `npx expo start -c` clears the cache.

<details>
<summary><b>Scripts</b></summary>
<br>

| Command | What it does |
| --- | --- |
| `npm start` | Start the dev server |
| `npm run android` / `npm run ios` / `npm run web` | Start and open on one platform |
| `npm run typecheck` | TypeScript check, no output files |
| `npm test` | Jest unit tests |
| `npm run lint` | ESLint with the Expo config |
| `npm run check` | Typecheck, tests and lint. Run it before a pull request. |

</details>

<details>
<summary><b>Build an Android APK</b></summary>
<br>

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

The build runs in the cloud and returns a link to install the APK. Reminders work best in this build. iPhone installs outside Expo Go need an Apple Developer account.

</details>

<details>
<summary><b>CI</b></summary>
<br>

GitHub Actions runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every pull request and on every push to `main`. One job, **Typecheck, test and lint**, runs on Ubuntu with the Node version from `.nvmrc`:

1. **Install:** `npm ci` when a lockfile exists, otherwise `npm install`.
2. **Expo check:** `npx expo install --check` confirms every package matches Expo SDK 58.
3. **Typecheck:** `npm run typecheck`.
4. **Unit tests:** `npm test -- --ci` runs the Jest tests in `src/logic/__tests__` and `src/theme/__tests__`.
5. **Lint:** `npm run lint`. Lint is advisory for now, so the job still passes when lint finds problems.

A new push cancels the older run on the same branch. The workflow token can read the code and cannot change the repo.

</details>

<details>
<summary><b>Project structure</b></summary>
<br>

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

</details>

### Tech stack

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

## <img src="docs/readme/buddies/moon.svg" width="30" height="30" alt=""> Made by

- **[Eyra Inez Agbenu](https://github.com/marzafiee)**, who built the app
- Omuwa George Divine
- Eyram Divine Kwawukume
- Afia Adjabeng Asare-Botwe
- Afia Otieku-Boadu
- Mariana Sankye Eib

Want to help? Branches, commit style and pull requests are in [CONTRIBUTING.md](CONTRIBUTING.md). Changes by version are in [CHANGELOG.md](CHANGELOG.md).

## <img src="docs/readme/buddies/sun.svg" width="30" height="30" alt=""> About this project

<p>
  <img src="docs/readme/badges/course.svg" height="28" alt="CS314 HCI">
  <img src="docs/readme/badges/team.svg" height="28" alt="made by SomaLab at Ashesi">
</p>

SomaWay started as a project by SomaLab (Group 3) for CS314 Human-Computer Interaction at Ashesi University. Version 1.1 matches the team's v7 prototype.

© 2026 Eyra Inez Agbenu and SomaLab. All rights reserved.

<br>

<p align="center">
  <img src="docs/readme/buddies/cloud.svg" width="48" height="48" alt=""><br>
  <sub>Made with care for everyone juggling too much this week.</sub>
</p>
