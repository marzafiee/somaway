# Changelog

All notable changes to SomaWay. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-10

SomaWay now matches the v7 prototype. This release brings in pull requests #1 to #11.

### Added

- **Friends and the v7 look (#1):** the Friends tab with moments, reactions and chat, plus People you may know from phone contacts after you allow it. New v7 themes and fonts, and a tab bar with a raised + in the middle.
- **One-tap check-in (#2):** tap a battery to check in, and check in again later the same day. A day pill switches the card to yesterday or another day. Past days in Week ask "How did Friday feel?". The full check-in adds naps and "Did you wake up rested?".
- **Body tab and counsellor summary (#3):** a first-week hero shows when sections unlock (averages at 3 days, tags at 5, patterns at 7). Sections that wait show a faded sample. "What we noticed" asks "Sounds like me" or "Not really". The new counsellor summary lets you pick what goes in, preview it and share it yourself.
- **First run and setup (#4, #5):** a welcome screen, 4 intro slides, and sign up, privacy and hello screens, each with its own route so the back button works. Setup has 4 steps (about you, shifts, classes, reminders) and supports several workplaces, each with its own supervisor and shifts. A clock dial time picker adds quick times and a keyboard mode.
- **Week and supervisor messages (#6):** a new Week tab with week arrows, a forecast card and one list of day rows. The day screen adds a busy bar, a timeline and one next-step button. Plan a heavy day with a heads-up or a request, add what's due or a make-up offer, then send the message through WhatsApp or another app. Log the reply, and SomaWay moves or shortens the shift only after your yes.
- **Menu, profile, widgets and reminders (#7):** a side drawer menu, a profile picture from the camera, the library, a cloud buddy or your initial, an app icon picker, a new Settings layout, a Reminders page with a Coming up list, a widget preview gallery and a privacy page.
- **Cloud buddy, tour and tips (#8):** the cloud buddy naps above the active tab and shares a tip when tapped. An 11-step guided tour with a one-time invite and a replay from the menu. Tips picked for your week, each with a Try it page, and a lights-out tip on heavy days. Settings > Demo adds "See the first run again".

### Changed

- Rebuilding the automatic reminders now keeps the reminders you set from Learn and from tips (#7, #8).
- Days without a check-in show a dash in Body and in Sunday planning (#3, #6).
- Profile lists your workplaces and supervisors under "Who to message" (#8).
- The photo and camera permission text now mentions profile pictures (#8).
- The app version is now 1.1.0, and the menu shows SomaWay 1.1 (#11).
- The README shows screenshots, the cloud buddies and new buddy badges (#11).

### Fixed

- Body averages, the sleep chart and What we noticed now count naps, matching the check-in sleep goal (#9).

### Known gaps

- The counsellor summary is a preview only. It shares as plain text and has no PDF yet.
- The app does not copy picked photos into its own storage, so the phone may clear them. The picture then falls back to your initial.
- Sign in and the Terms and Privacy links are placeholders.

## [1.0.0] - 2026-12-08

First full build, for the CS314 final presentation.

### Added

- Weekly forecast: every day is Clear, Clearing, Cloudy or Stormy, from classes, shifts, deadlines and rest, with the reasons shown.
- Today tab with a quick check-in (energy, sleep, words, tags) and a morning check-in that can make today one step heavier.
- Week and month views, day detail, and a Sunday "plan your week" flow that compares last week with how it felt and suggests changes. Nothing changes without a yes.
- Supervisor requests: a short message to swap, shorten or lighten a shift on a heavy day, sent through WhatsApp or any app, with replies logged.
- Body tab with patterns that unlock as check-ins build up, plus short learn articles.
- Local reminders for the Sunday plan, the Monday check-in, items and forecast changes.
- Friends tab (demo): moments, reactions, one-to-one and group chat.
- Settings with light, dark and colour themes, and demo controls for Efua's week (22 to 24 November 2026).
- Unit tests for the date, forecast, body and message rules, and a CI workflow.
