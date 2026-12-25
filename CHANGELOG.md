# Changelog

All notable changes to SomaWay. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-25

SomaWay now runs in a web browser for iPhone testers, finds real friends by username, keeps your classes as plans with their own colours, and lets you choose what you track. This release brings in pull requests #46 to #70 and #72 to #78.

### Added

- **Choose what you track (#48):** a new setup step and a "What you track" section in Settings. Sleep and energy are always on because the forecast uses them. Mood words start on, and exercise and water start off. When they're on, the check-in asks "Did you move?" (Walk, Workout, Sport, Dance or Other, and for how long) and how many glasses of water you've had. Body and the counsellor summary show them too.
- **Your classes (#72, #76, #77):** Class is a new type in the editor, with a Course field, chips for your courses and a colour picker. Settings > Your classes lists each course with its days and times, and Breaks between classes sets how long a gap counts as a break for the Step outside tip. Set up adds classes one course at a time and shows a weekly total. Classes add to your busy hours and leave the weather as it is.
- **Course colours (#64, #74):** 11 colours named after Google Calendar's event colours. Each course keeps its own colour, and a new course gets one no other course uses yet. Classes show their colour on Week grid and 3 days, and Month shows a dot for each course.
- **Classes from Google Calendar (#78):** a Google Calendar calendar can hold Classes. Calendars named for classes, lectures, tutorials, seminars or labs start as Classes, and they come in with the event's colour or the colour nearest the calendar's. A colour you pick in the app stays when Google changes the event. Plans from Google get a note in the editor.
- **Up next shows your next class (#73):** for example "Statistics at 8:00 AM." or "Statistics now.", with the class times under it.
- **Plan right on the Week grid (#70, #75):** tap an empty slot on Week grid or 3 days to add a plan at that time. Hold a block to move it to another time or day, or hold its bottom edge to change when it ends. A repeating plan asks "Move which?", and a toast offers Undo.
- **Real friends (#50, #51, #55):** Find friends on SomaWay signs in with Google and finds people by username on SomaWay's friends server. Add, Accept and Decline go through the server, and search shows whether each person is a friend, already asked, waiting for you or new. The server keeps your username, the name friends see and your friend list. Your check-ins and plans stay on your phone. The setup guide is in `docs/supabase-setup.md`.
- **Friends privacy (#55):** Delete all my data also deletes your account on the server. Only you, your friends and people you've sent a request to can see your profile. Search needs at least 3 letters and shows up to 10 people, and friend requests have limits (20 waiting, 30 a day).
- **Username check (#65):** Profile says if a username is free while you type it.
- **SomaWay in a web browser (#52, #54):** iPhone testers can open SomaWay in Safari and add it to the Home Screen. `docs/iphone-setup.md` has the steps, and `docs/web-deploy.md` shows how to put the web app online with Expo Hosting (`npm run web:export`). In a browser, reminders don't ring, sharing copies the text when there's no share sheet, yes or no questions use the browser's own box, and photos are made smaller to fit the browser's storage.
- **Week views and filters (#56, #67):** a view menu switches Week between List, Week grid, 3 days and Month, and remembers your choice. A filter button shows only School, Shifts, Activities or Other, or several of them, in every view. A count on the button and a pill under the header show what's filtered, and the pill's x clears it.
- **Cloud buddy notes (#47):** the cloud buddy picks a note for each tab from where you are in your week, and each tap shows the next one.

### Changed

- The class times you saved before move into one weekly class called Classes, on the same days and times, and Your classes says so once. Profile no longer has a class times card, set up no longer saves class times, and any class times left over move into classes too (#76, #77, #78).
- Day lines and the day timeline name your classes, for example "Statistics until 9:30 AM" (#72).
- The Step outside tip comes after your last class, or in a long break between classes (#72).
- Step 3 of the tour mentions your next class (#78).
- The demo week shows only in development builds. Sign up and log in offer Continue with Google where the build has it, and Continue without an account in place of the Apple and email buttons. The sign up line now reads "Your week stays on this phone." (#61)
- Log out moves to the bottom of Settings, just above Delete all my data (#61).
- Log out now lives only in Settings, at the bottom. The side menu no longer has its own Log out row.
- Examples use Campus Shop as the workplace (#61).
- The check-in page has a "Check-in time" row you can tap, and Today's energy tile says "Same as your 8:10 AM check-in" (#62).
- The Week and Body headers show just the title, and Week drops the profile picture and Menu button. Today keeps its date (#59, #67).
- "Make a summary for a counsellor" moves to the bottom of Body (#53).
- On phones narrower than 390pt, big text draws a little smaller. Short labels that almost fit shrink a little (to 70% at most) to stay on one line, and the Today greeting does the same (#60, #68).
- Buttons and switches give their label to screen readers, so VoiceOver and TalkBack read it once (#60).
- The type and Repeats rows on the add screen scroll sideways when their labels don't fit (#66, #69).
- Packages match Expo SDK 58 (#49, #57).
- The iPhone guide matches what the web app can do after the friends changes (#63).
- The app version is now 1.2.0, and the menu shows SomaWay 1.2.
- The README covers the web app for iPhone, the new sign up, classes and real friends.

### Fixed

- On Android, the tab bar sits fully above the phone's navigation bar, with buttons or gestures (#58).
- A server refresh that finishes during Log out no longer saves the session again (#55).
- Times like "6:00 PM" stay on one line with their AM or PM (#67).
- New tests make sure big serif headings can't cut off the tails of letters like y and p again (#46).

### Known gaps

- The web app for iPhone can't ring reminders, sign in with Google, use Google Calendar, read contacts or add friends.
- Moments and chats stay on your phone and don't reach your friends yet.
- The Terms of Service link is a placeholder.
- Widgets and app icons show as previews. Real ones need a native build.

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
