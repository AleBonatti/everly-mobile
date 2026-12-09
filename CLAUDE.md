@AGENTS.md

# Everly mobile

React Native app for Everly (a personal list of places and things to do). The backend (Fastify API), the web app and the shared Zod schemas live in the sibling repo `../everly` (see its `CLAUDE.md`).

## Stack and layout
- Expo SDK 57, expo-router (file-based routes in `app/`), NativeWind (Tailwind classes), TanStack Query v5, react-hook-form + zod, react-native-maps, expo-location, expo-secure-store (JWT).
- `app/`: screens (`(auth)/` login/register/forgot-password, `index.tsx` list, `item/[id].tsx`, `category/`, `settings.tsx`).
- `src/components/`: shared UI. `src/lib/api/`: `client.ts` (`apiFetch`, `ApiError`, `NetworkError`), one file per resource, `schemas.ts` (Zod, mirrors `../everly/packages/shared`). `src/lib/auth/`: `AuthContext`, token storage.
- Android only for now (iOS blocked on Apple Developer enrollment).

## Local development
- Node 24.18.0 via fnm (`.nvmrc`). Not Herd's Node.
- Dev app variant: `APP_VARIANT=development` builds "Everly (Dev)" (`com.alebonatti.everly.dev`), installed next to the Play build. First install: `npm run android:dev`.
- Every session: `npm run dev:phone` (`adb reverse` for ports 8081 Metro + 3000 API, then `expo start`). Stuck on the splash screen = 8081 not forwarded; stuck loader / no login = 3000. Check with `adb reverse --list`.
- `.env`: `EXPO_PUBLIC_API_URL=http://localhost:3000` for the local API (`../everly`, Docker Postgres on port 5433), production line commented out. `GOOGLE_MAPS_API_KEY` for maps.
- Checks: `npm run typecheck`, `npm run lint`.

## Builds and release
- EAS Build / Submit; production env vars live in EAS. Commands, fingerprints, signing and Maps SHA-1 setup: `docs/BUILD_COMMANDS.md`.
- Don't run `expo prebuild --clean` for the dev variant: it regenerates the debug keystore, whose SHA-1 is registered for Maps.
- Play: personal developer account, closed test (12 testers / 14 days) before production: `docs/PLAY_CLOSED_TESTING.md`. Demo login is under Play Console → App content → **Sign-in details**.

## Conventions
- Input limits: hardcoded inline (`.max(100)`, `maxLength={100}`), no shared constants. Same numbers as the DB `varchar` lengths in `../everly`.
- Text inputs: `spellCheck={false} autoCorrect={false} autoCapitalize="none"` (defaults in `FormInput`; set them by hand on a plain `TextInput`). Exceptions: person name `autoCapitalize="words"`; category name and item title `"sentences"`.
- Keep changes small and simple; no extra abstractions for small features.
- No Prettier config in this repo (formatting comes from the editor: 4 spaces, long lines): don't run `npx prettier --write` here, it reformats whole files with the defaults.

## Working together
- Explain every code change (what, where, why) before writing it.
- The user runs installs, builds, git commits/pushes and merges; give the commands. Read-only inspection is fine.
- Git Flow: `feature/*` → `develop` → `release/*` → `main`. The user works in **GitKraken**, not the git CLI: describe git steps so they map to GitKraken actions. After a release, check for unpushed tags and leftover remote `release/*` branches (checklist in `docs/BUILD_COMMANDS.md`).
- Commit messages: subject line **72 characters max**.
- When recommending an external service, list every production prerequisite (domain/DNS, cost, limits) up front.

## Docs
- `docs/BACKLOG.md`: fixes, planned work and ideas, with status. Update it when items are done.
- `docs/PLANNING.md`: product and architecture decisions. `docs/INFRA_MIGRATION.md`: hosting (Render API + Postgres, AWS S3 images, Vercel web).
