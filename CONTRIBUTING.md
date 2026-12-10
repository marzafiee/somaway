# Contributing to SomaWay

## Setup

Follow [Getting started](README.md#getting-started) in the README. Use Node from `.nvmrc` (24).

## Branches

`main` always runs. Work happens on short branches, merged by pull request.

| Branch | For |
| --- | --- |
| `feat/<name>` | A new feature, e.g. `feat/home-widgets` |
| `fix/<name>` | A bug fix, e.g. `fix/sunday-reminder` |
| `docs/<name>` | Docs only |
| `chore/<name>` | Tooling, dependencies, CI |

## Commits

We use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): what changed`. Keep the whole message in lowercase and in plain words, the way you'd say it to a teammate.

- **Types:** `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, `ci`
- **Scopes:** `logic`, `store`, `ui`, `today`, `week`, `body`, `requests`, `friends`, `reminders`, `settings`, `onboarding`

```text
feat(week): show last week's grid on sunday
fix(reminders): skip the monday check-in during the demo
```

## Pull requests

1. Keep one change per PR, small enough to review in ten minutes.
2. Run `npm run check` (typecheck, tests, lint) before you push.
3. Fill in the PR template. Add screenshots for any screen change.
4. CI must pass. Squash and merge, with the PR title (lowercase too) as the commit message.

## Releases

1. Bump the version in `app.json` and `package.json`.
2. Add a `## [x.y.z] - YYYY-MM-DD` section to `CHANGELOG.md`. Name the pull requests it brings in, like `(#12)` or `#12 to #15`.
3. Merge to `main`. The Release workflow drafts a release with those notes and puts the pull requests in a `vx.y.z` milestone. It never publishes anything itself.
4. Build the APK with `eas build -p android --profile preview`, attach it to the draft as `somaway.apk` and publish. Publishing creates the tag.

## House rules

- **Add packages with `npx expo install <package>`**, not `npm install`, so versions match Expo SDK 58.
- **Keep `src/logic` free of React Native.** Rules there are plain TypeScript, so Jest can test them. Change a rule, add or update a test.
- **Privacy first.** Check-ins stay on the phone. A message to a supervisor names the day, the shift and, only if the student chooses, what is due. Never sleep, energy or feelings. Friends see energy only when the student adds it to a moment.
- **SomaWay suggests, the student decides.** Never change a forecast or send anything without a yes.
