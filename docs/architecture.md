# Architecture

SomaWay is an Expo app. Things about a student (sleep, energy, check-ins and plans) stay on their phone.
Friends features go through an online server (Supabase) when the build has one. See [supabase-setup.md](supabase-setup.md).

## Layers

```mermaid
flowchart TD
  R["app/ (routes, Expo Router)"] --> S["src/screens (the four tabs)"]
  R --> U["src/ui (kit, parts, icons, quick check-in, friends)"]
  S --> U
  R --> ST["src/store.ts (state, actions, persistence)"]
  S --> ST
  U --> ST
  ST --> L["src/logic (pure TypeScript rules)"]
  R --> L
  N["src/notify.ts (local reminders)"] --> L
  ST --> AS[("AsyncStorage on the phone")]
```

| Folder | What lives there | Depends on |
| --- | --- | --- |
| `app/` | One file per screen. Expo Router turns the file path into the route. | everything below |
| `src/screens/` | The four tabs: Today, Week, Body, Friends. `app/home.tsx` hosts them. | ui, store, logic |
| `src/ui/` | `kit` (Screen, Btn, Sheet, Row, Txt, toast), `parts` (weather tiles, avatars), `icons` (SVG), `quick` (quick check-in), `friends` (moments and chat pieces) | theme, logic |
| `src/store.ts` | One store for the whole app, read with `useStore()`. All changes go through its actions. | logic, AsyncStorage |
| `src/theme.ts` | Light, dark and colour palettes, fonts | store |
| `src/notify.ts` | Keeps the phone's reminders in step with your state, and handles taps. See [notifications.md](notifications.md). | logic, store, expo-notifications |
| `src/server/` | Friends on the online server: sign in, username search, friend requests and the username check in Profile, with Supabase's REST API. Off unless the build has Supabase settings. | logic, store, AsyncStorage |
| `src/contacts.ts` | Reads phone contacts for People you may know, after the student allows it. Nothing is saved. | expo-contacts |
| `src/logic/` | The rules: dates, forecast, body patterns, supervisor messages, learn content, demo week. No React Native, so Jest tests it directly. | nothing outside `src/logic` |

## Routes

| Route | Screen |
| --- | --- |
| `/` | Sends you to `/welcome` the first time, then `/home` |
| `/welcome`, `/setup` | First run: name, workplaces and supervisors, shift and class times, reminder times. |
| `/home` | The tabs, the Add sheet, the menu, and the "update this day's forecast?" prompt |
| `/checkin` | Check in for today or a missed day |
| `/day/[iso]` | One day: forecast, reasons, timeline |
| `/plan` | Sunday planning: how last week felt against its forecast, then the week ahead |
| `/edit`, `/list` | Add or change a shift, deadline, activity or other item; see them by kind |
| `/ask`, `/reply` | Write a request or heads-up to a supervisor; log their reply |
| `/profile`, `/settings` | Your details and supervisors; theme, reminders |
| `/learn/[id]` | Short articles, such as how SomaWay works |
| `/share`, `/moment`, `/chat` | Friends: share a moment, open one, chat one-to-one or in a group (demo only) |

## State and data flow

1. A screen calls a store action, for example `sendMsg()` or `fcYes()`.
2. The action builds the next state and calls `emit()`.
3. Every `useStore()` reader re-renders (`useSyncExternalStore`).
4. `onChange` listeners run. `app/_layout.tsx` uses one to call `reschedule()` in `src/notify.ts`. It also calls it on launch and each time the app comes back.
5. The state is saved to AsyncStorage under `somaway:v1`, debounced.

**Demo mode** is for development builds only (`DEMO_ON` in `src/demo.ts` is `__DEV__`). It swaps in Efua's week (`demoState()` in `src/logic/state.ts`).
The student's own data is parked under `somaway:own` and comes back when they leave the demo, or when a build without the demo starts (`hydrate()` in `src/store.ts`). The demo schedules no reminders.

## Forecast rules

All in `src/logic/forecast.ts`, tested in `src/logic/__tests__/forecast.test.ts`.

**Load.** Each item on a day adds weight: shift 2, deadline 1.5, activity 1, other 0.5, rest block -0.5. Repeating items count on the same weekday. A finished deadline stops counting on future days.

| Load that day | Forecast |
| --- | --- |
| 3 or more | Stormy |
| 1.5 to under 3 | Cloudy |
| under 1.5, and the day before was 3 or more | Clearing |
| anything else | Clear |

**The student decides.** When last week felt heavier or lighter than its forecast and the student says why, SomaWay suggests the same change for that weekday this week (`makeSug()` in `body.ts`). It applies only after a yes, and can be undone from the day.

**Today.** After a check-in with under 6 hours of sleep, or energy at Low or Empty, today shows one step heavier.

## Privacy

- No analytics. Sleep, energy, check-ins, plans, words and tags stay in AsyncStorage on the phone.
- The friends server (`src/server/`, `supabase/migrations/`) only gets a username, the name friends see, a friend code and friend requests. Signing in there uses Google, so Supabase also keeps the email. Row Level Security lets people see only their own profile, their friends' profiles, the profiles of people who asked them, and their own friendships. Search, friend requests (with limits) and deleting your account go through database functions (`0002_privacy_limits.sql`). The username check in Profile (`0003_username_check.sql`) works signed out: it answers free or taken for one exact username, and only keeps when each check happened. Every check removes the ones over an hour old.
- Supervisor messages (`buildMsg()` in `ask.ts`) name the day, the shift and, only if the student chooses, what is due. A test checks that no message mentions sleep, energy or feelings.
- Chats and moments still stay on the phone. In the demo, friend replies are scripted on the phone.

## Testing

- `npm test` runs Jest (`jest-expo` preset) on `src/logic/__tests__`.
- `npm run typecheck` runs `tsc --noEmit` on the whole app.
- CI runs both on every push to `main` and every pull request, plus `npx expo install --check` and lint.
