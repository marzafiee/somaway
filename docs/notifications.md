# Notifications

SomaWay's reminders are local notifications. They are set on the phone with `expo-notifications` and go off even when the app is closed. Nothing goes to a server.

## How it works

1. **Your state says what to remind you about.** `schedule(state)` in `src/logic/schedule.ts` lists every notification SomaWay wants on the phone right now. It is pure, so Jest tests it.
   - Plan reminders from `planReminders()` in `src/logic/reminders.ts`: Sunday planning, the morning and afternoon check-ins, the night before a Stormy day, forecast changes, and shifts, deadlines and activities for the next 14 days. These need `state.notifOK`.
   - Tip reminders from Today (`state.tipRem`) and Learn reminders (`state.learnRem`), while their time is still ahead.
   - Nothing before setup, and nothing in the demo.
   - The demo leaves her real reminders on the phone on purpose, since her real shift still matters during a class demo.
2. **`reschedule()` in `src/notify.ts` makes the phone match.** `changes()` in `src/logic/schedule.ts` works out what to do: cancel ours that are no longer in your state, and put what is new or changed. Anything still in your state stays until it goes off, however soon, so undoing a reminder a few seconds before its time still cancels it. A new or changed one-time reminder is only put if it is at least `LEAD_MS` (5 seconds, in `src/logic/reminders.ts`) away. Each notification carries a signature (`sig()`), so unchanged ones are left alone. Once per launch it sets everything again, which brings reminders back after a force stop or a revoked permission.
3. **It runs often, one run at a time.** After every state change (`onChange` in the store), on launch, and each time the app comes back to the front (`app/_layout.tsx`). The 14-day window moves forward each time. `serial()` in `src/logic/serial.ts` makes sure two runs never overlap.
4. **A tap opens a screen.** Each notification has `data.url`. `setupNotifications()` reports taps, including the one that opened the app, and `app/_layout.tsx` opens the screen once the app has loaded.

## Ids

Every notification SomaWay sets has an id that starts with `sw:`. Using the same id again replaces it.

| Id | What | Opens |
| --- | --- | --- |
| `sw:auto:<key>` | A plan reminder, like `sw:auto:mon` or `sw:auto:item:12:2026-11-25` | its `url`, like `/checkin` or `/day/<iso>` |
| `sw:tip:<key>` | A tip reminder from Today | `/home?tab=today` |
| `sw:learn:<article>` | A reminder from a Learn article | `/learn/<article>` |
| `sw:test` | The test notification, or the demo preview | `/reminders` (the preview opens the day it shows) |

Notifications from SomaWay 1.1 have no `sw:` id. On the first run of 1.2, `reschedule()` replaces the old plan and tip reminders and moves old Learn reminders into `state.learnRem`.

## Adding a reminder

- **A new kind of plan reminder:** add it to `planReminders()` with a stable `key` and a `url`. It shows on the Reminders page and gets scheduled with no other changes.
- **A one-time reminder you set yourself:** keep it in your state like `tipRem` or `learnRem`, and add it to `schedule()`. State is the source of truth, so the reminder comes back after a log out or a force stop.
- **Learn reminders from code:** `setLearnRem(id, time)` adds one or replaces it, `setLearnRemTime(id, time)` changes its time and keeps its day while that time is still ahead, and `clearLearnRem(id)` removes it. `learnRems(state, now)` lists the ones still ahead as `LearnRemRow`s.

Don't schedule notifications straight from a screen. Put them in state and in `schedule()`, so `reschedule()` keeps them in step.

If the phone blocks notifications, tip and Learn reminders still save and `reschedule()` still sets them. The toast and the banner tell her how to turn notifications on.

## Other helpers in `src/notify.ts`

| Function | What it does |
| --- | --- |
| `askPermission()` | Asks the phone once. true when allowed. |
| `permStatus()` | `'granted'`, `'denied'`, `'ask'` or `'off'` (this phone or preview can't show notifications) |
| `exactStatus()` / `askExact()` | Android 12 and up: can reminders go off right on time, and the switch that allows it |
| `openNotifSettings()` | SomaWay's notification settings on the phone |
| `sendTest()` | A test notification in 5 seconds |
| `cancelAllReminders()` | For log out and Delete all my data. Waits for a running `reschedule()`, drops the one queued after it, then cancels everything SomaWay set. |

`src/ui/notif.tsx` has the shared `NotifBanner` (shows only when something stops reminders) and `TestNotifButton`. Settings and the Reminders page use both.

## Android

- **Channel.** Every reminder uses the `reminders` channel with high importance, so it pops up. Lock screen visibility is private: on a locked phone, Android hides the reminder text if the person chose to hide sensitive content. The 1.1 `default` channel is deleted. People can change the channel in the phone's settings.
- **Exact timing.** `app.json` declares `SCHEDULE_EXACT_ALARM`. Android 14 and up turn it off for new installs, and without it reminders can arrive late. The banner then offers "Allow on-time reminders", which opens the phone's switch. We don't use `USE_EXACT_ALARM`: Google Play allows it only for alarm clock and calendar apps.
- **Restarts.** `expo-notifications` sets reminders again after the phone restarts or the app updates. After a force stop, Android drops them until SomaWay opens again.
- **Changes to `app.json` permissions need a new build.** Test exact timing in an APK.

## iOS

iOS keeps up to 64 scheduled notifications per app. SomaWay plans up to 45 item reminders plus a few others, so it stays under that.
