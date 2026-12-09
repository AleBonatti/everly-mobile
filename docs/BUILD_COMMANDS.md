# Build & Run Commands

Quick reference for running this app during development. See `docs/PLANNING.md` for the full architecture/decisions; this doc is just the commands.

## Prerequisites (one-time)

- Xcode installed, signed in with an Apple ID (Xcode → Settings → Accounts → "Personal Team" is enough for local builds, no paid Developer Program needed). For Android prerequisites (Android Studio, SDK paths, JDK), see the [Android](#android) section below.
- `.env` also sets `GOOGLE_MAPS_API_KEY`, consumed by `app.config.js` for `react-native-maps`. Required on Android (the map is blank without it); iOS uses Apple Maps and doesn't need it.
- API server running locally (`everly/apps/api`), or `EXPO_PUBLIC_API_URL` in `.env` pointed at a reachable one — the app talks to a real backend, nothing runs standalone.
- `.env` at the repo root sets `EXPO_PUBLIC_API_URL`. This value depends on what you're testing against, and must be swapped by hand when switching targets:

  | Target | `.env` value |
  |---|---|
  | iOS Simulator | `http://localhost:3000` |
  | Android emulator | `http://10.0.2.2:3000` — the emulator's alias for the host machine's `localhost`; plain `localhost` resolves to the emulator itself and will fail. |
  | Physical device (iOS or Android) | `http://<your Mac's LAN IP>:3000` — find it with `ipconfig getifaddr en0` (or `en1`). This changes when your Mac reconnects to WiFi, so re-check it if the app suddenly can't reach the server. |
  | Production API | `https://api.everlylist.com` |

  After editing `.env`, restart the Metro bundler (`npx expo start`) — env vars are read at bundle time, not live.

## Day-to-day development (no native changes)

```bash
npx expo start
```
Starts Metro. Press `i` to (re)open on iOS, `a` for Android. Fast Refresh applies JS/TS/styling edits instantly — no rebuild needed. Use this for the vast majority of work.

## Full native rebuild

Only needed when:
- Installing a package with native code (anything that isn't pure JS — most `expo-*` packages, `react-native-*` packages).
- Editing `app.config.js`, `babel.config.js`, or `metro.config.js`.

**iOS Simulator** (default day-to-day target — faster, no cable, but can't fully test camera/GPS):
```bash
npx expo run:ios
```

**Physical iPhone** (needed for a real pass on camera, GPS, and before considering any feature "done" — per `docs/PLANNING.md` §3/§9):
```bash
npx expo run:ios --device
```
Requires the phone plugged in via USB (first time), Developer Mode enabled on-device (Settings → Privacy & Security → Developer Mode), and the dev certificate trusted (Settings → General → VPN & Device Management).

**Android** (emulator or connected device):
```bash
npx expo run:android
```
See the [Android](#android) section for device setup, emulator setup, and the Google Maps key requirement.

## When a native rebuild doesn't pick up an app.config.js change

`npx expo run:ios`/`run:android` call `expo prebuild` internally to (re)generate the native `ios/`/`android/` project folders from `app.config.js` + installed packages' config plugins — normally this is automatic and invisible. Try a plain rebuild first for any `app.config.js` change (icon, splash, package/bundle identifier, plugin config, permission strings):

```bash
npx expo run:ios      # or: npx expo run:android
```

**If the change doesn't show up** (confirmed to happen with NativeWind's babel/metro setup, `expo-image-picker`'s permission strings, and the app icon/bundle identifier — this is a recurring, not hypothetical, gotcha on this project): `expo prebuild`'s normal *incremental* merge into an already-existing `ios/`/`android/` doesn't always pick up every kind of change. Force a full clean regeneration instead:

```bash
rm -rf ios android
npx expo prebuild --clean
npx expo run:ios      # or: npx expo run:android
```

`ios/`/`android/` are gitignored build artifacts (nothing hand-edited lives there) — deleting and regenerating them is always safe, just slower (a full native rebuild, a few minutes) than the incremental path.

## Choosing a specific iOS simulator device

```bash
xcrun simctl list devices available
```
Lists every installed simulator (device model + iOS version) with its name.

```bash
npx expo run:ios --simulator "iPhone SE (3rd generation)"
```
Boots and installs on that specific simulator (name must match exactly). Useful for checking layout/safe-area behavior on an older or smaller screen, not just whatever's currently booted.

To install more simulator device types or iOS versions: Xcode → Settings → Platforms (or Components) → download additional runtimes.

## Android

Android is set up and actively tested — a real Samsung Galaxy S25 is the primary Android target (see `docs/DEVICE_TESTING_BUGS.md` for bugs that only surfaced on real hardware).

### Prerequisites (one-time)

- Android Studio installed, with the Android SDK and platform-tools.
- `~/.zshrc` exports the SDK paths (already set up on this machine):
  ```bash
  export ANDROID_HOME="$HOME/Library/Android/sdk"
  export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"
  ```
- JDK 17 (Temurin 17 is what's installed here). Note: JDK 25's `keytool` has a locale-crash bug on non-English systems — prefix with `LANG=en_US.UTF-8` if you hit it.
- `GOOGLE_MAPS_API_KEY` in `.env` — required for `react-native-maps` on Android (wired through `app.config.js` in both the `react-native-maps` plugin and `android.config.googleMaps`). Without it the map renders blank.

### Physical device (primary Android target)

Enable Developer options (Settings → About phone → tap "Build number" 7×) and USB debugging, then plug in via USB.

```bash
adb devices
```
Confirm the device is listed as `device`. If it says `unauthorized`, accept the "Allow USB debugging?" prompt on the phone (tick "Always allow from this computer"); re-plug the cable if the prompt doesn't appear.

```bash
npx expo run:android
```
Builds and installs the debug APK on the connected device. With multiple targets connected (device + emulator, say), `-d` / `--device` prompts for one, or takes a device name directly:

```bash
npx expo run:android --device                 # prompts with a list
npx expo run:android --device <device-name>   # name from `adb devices -l`
```

For a release-flavored local build (catches Proguard/minification issues the debug build hides):
```bash
npx expo run:android --variant release
```

### Dev and Play builds side by side (app variants)

`app.config.js` reads `APP_VARIANT`. With `APP_VARIANT=development` the app is built as a separate app, so it installs **next to** the Play Store build instead of replacing it:

| | Dev variant (local) | Production (EAS / Play) |
|---|---|---|
| App name | Everly (Dev) | Everly |
| Package / bundle ID | `com.alebonatti.everly.dev` | `com.alebonatti.everly` |
| URL scheme | `everlymobile-dev` | `everlymobile` |

EAS builds never set `APP_VARIANT`, so Play builds are unaffected. Don't put it in `.env`: keep it explicit on the command line, so it can't leak into an `eas build`.

One-time setup (and again whenever `android/` is deleted or regenerated):
```bash
APP_VARIANT=development npx expo prebuild --platform android   # no --clean: keeps the debug keystore and its registered SHA-1
```
**After changing `app.config.js` (permissions, plugins, version)**, re-run that same prebuild command before `npm run android:dev`: `expo run:android` reuses an existing `android/` folder and doesn't pick up the change (seen 2026-12-08: the build kept the old permissions and version 1.3.0). Check the installed version in Settings → Apps → Everly (Dev). Close any running emulator first, or the build may install there instead of the phone.

Then day to day:
```bash
npm run android:dev    # = APP_VARIANT=development expo run:android --device; forwards 8081 only: run `adb reverse tcp:3000 tcp:3000` for the API
npm run dev:phone      # later sessions, while the dev app is still installed (see below)
```

### Phone over USB: port forwarding (`adb reverse`)

The dev app on the phone reaches two programs on the Mac through `localhost`, which on the phone means the phone itself. `adb reverse` forwards a phone port to the same Mac port over the USB cable:

| Port | Program on the Mac | Symptom when the forward is missing |
|---|---|---|
| 8081 | Metro (`expo start`) | app stuck on the **splash screen**: its code never loads |
| 3000 | local API (`everly/apps/api`, `npm run dev`) | app loads but hangs on the loader / can't log in |

Forwards are **not permanent**: they're cleared when the cable is unplugged, the phone or Mac restarts, or adb restarts. So start every session with:
```bash
npm run dev:phone      # = adb reverse tcp:8081 tcp:8081 && adb reverse tcp:3000 tcp:3000 && expo start
```
Quick check when something's stuck: `adb reverse --list` must show both `tcp:8081` and `tcp:3000`. (`npm run android:dev` sets up 8081 by itself, but not 3000.)

**Maps:** the Google Maps key's Android restrictions need an entry for `com.alebonatti.everly.dev` with the **debug** SHA-1 (`5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`), otherwise the dev app's map is black.

### Emulator

No AVD is currently defined on this machine (`emulator -list-avds` returns nothing) — create one in Android Studio → Device Manager before using the emulator path.

```bash
emulator -list-avds                 # names of installed AVDs
emulator -avd <name> &              # boot one
npx expo run:android                # then build/install onto it
```

Emulator caveats: it does **not** enforce the Google Maps API key's SHA-1 app restriction the way a real device does, and it can't meaningfully test camera or GPS — so a real-device pass is required before considering any feature done (per `docs/PLANNING.md` §3/§9).

### Maps API key and signing fingerprints

The Google Maps key is restricted in Google Cloud Console (APIs & Services → Credentials → the key → Application restrictions → Android apps) to the `com.alebonatti.everly` package plus a SHA-1 fingerprint. Every build type that should show a map needs its signing fingerprint registered there, or the map renders **black with only the Google logo visible**.

Three keys are involved — only two matter for Maps:

| Key | Held by | Signs | Needed in Cloud Console? |
|---|---|---|---|
| Debug | `android/app/debug.keystore` (project-local, generated by `expo prebuild` — not `~/.android/debug.keystore`) | `npx expo run:android` builds | **Yes** |
| Upload | EAS (Expo account credentials) | the `.aab` EAS builds — Play strips this signature | No |
| App signing | Google Play | the APK Play actually installs on phones | **Yes** |

1. **Debug** fingerprint:
   ```bash
   LANG=en_US.UTF-8 keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
   ```
   If `android/` is ever regenerated (`expo prebuild --clean`), this keystore is recreated with a **new** fingerprint — re-register it.

2. **Play (release)** fingerprint — **read it from a Play-installed APK, not from Play Console.** On 2026-12-01 the fingerprint Play actually signed the app with (`D5:4D:F4:22:…:D7:AA`) appeared nowhere on Play Console's App signing page (Test and release → App integrity → Play app signing → Settings), neither under Classical, Post-quantum nor Upload key. Cause unknown. Reliable method, with a device connected and the app installed from a Play testing link:
   ```bash
   adb shell pm path com.alebonatti.everly                # prints .../base.apk path
   adb pull <that base.apk path> /tmp/everly-base.apk
   $ANDROID_HOME/build-tools/<version>/apksigner verify --print-certs /tmp/everly-base.apk | grep "SHA-1"
   ```
   Alternative: the Maps SDK prints the exact key + fingerprint it was refused with. Force-stop the app first (the check only runs once per process), then:
   ```bash
   adb shell am force-stop com.alebonatti.everly && adb logcat -c
   # open the map screen in the app, then:
   adb logcat -d | grep -A6 "Authorization failure"
   ```

Registered as of 2026-12-01: debug (`5E:8F:16:…`), the Classical app signing key from Play Console (added 2026-08-26, not actually the one Play delivers with), and the real Play delivery key (`D5:4D:…`).

Changes in Cloud Console take up to ~5 minutes; the map then works with no rebuild. Address lookup is unaffected by any of this — geocoding uses OpenStreetMap Nominatim (`src/lib/api/geocoding.ts`), not Google.

### Cloud builds (EAS)

Profiles live in `eas.json`. The `production` profile builds an **app bundle** (`.aab`) for Play Store submission and auto-increments the version code (`appVersionSource: "remote"`, so the version code is tracked by EAS, not the repo).

```bash
eas build --platform android --profile development   # dev client, internal distribution
eas build --platform android --profile preview       # installable APK-style internal build
eas build --platform android --profile production    # AAB for the Play Store
```

```bash
eas submit --platform android --profile production   # upload the AAB to Play Console
```

Build both platforms at once with `--platform all`.

### Release checklist (Git Flow, done in GitKraken)

1. Finish the feature into `develop`, then start `release/x.y.z` from `develop`.
2. On the release branch, bump the version in **all three** files, then commit:
   - `app.config.js` → `version: "x.y.z"`: **this is the version users see** (Play, Settings → Apps). `npm version` does not touch it.
   - `package.json` + `package-lock.json`: `npm version x.y.z --no-git-tag-version`.
   - Check before finishing: `grep version: app.config.js`.
3. Finish the release: merges into `main` and `develop`, creates the tag `x.y.z`.
4. Push `main` and `develop`.
5. **Push the tag**: GitKraken doesn't push tags with branches. Left panel → Tags → right-click `x.y.z` → Push to origin. (CLI: `git push origin --tags`.)
6. **Delete `release/x.y.z` on GitHub** if it was pushed: finishing deletes only the local branch. Right-click it under origin → Delete.
7. If the release needs a new API, merge and deploy `everly` first.
8. `eas build --platform android --profile production`, then `eas submit --platform android --profile production`.
9. Play Console: release on Internal testing, check on the S25, then add the same build to the closed track (Add from library).

**Version name vs version code:** the version name (`x.y.z`) comes from `app.config.js` and is what people see. The version code (an integer) is set by EAS (`autoIncrement`, tracked remotely) and goes up by one on every production build, even cancelled ones; Play only requires it to increase.

**Fixing a release finished with a mistake** (e.g. 1.4.2: `app.config.js` still said 1.4.1, caught while the build was running):
1. Cancel the build (`eas build:cancel` or the EAS dashboard).
2. Commit the fix on `main`, push; merge `main` into `develop`, push.
3. Move the tag: delete `x.y.z` locally **and** on origin, create it again on the fixed `main` commit, push it.
4. Build again (the version code skips a number: harmless).

## Linting and type-checking (no build needed)

```bash
npm run lint
```
Runs `expo lint` (ESLint, `eslint-config-expo`'s flat config).

```bash
npm run typecheck
```
Runs `tsc --noEmit`. Fast, catches TS errors without a native rebuild.

Both run automatically in CI (`.github/workflows/ci.yml`) on every PR and push to `main` — run them locally first to catch issues before pushing.

## Known noise, safe to ignore

- **iOS Simulator only**: `CHHapticPattern` / `hapticpatternlibrary.plist` errors in the terminal on keyboard/form-field focus — the Simulator has no vibration hardware; iOS's virtual keyboard's haptic calls fail harmlessly. Doesn't appear on a physical device.
- `(node:...) [DEP0151] DeprecationWarning` for `react-native-worklets`'s `main` field — comes from inside `react-native-reanimated`'s own packaging, not this project's code.
- **Android**: the first `npx expo run:android` after a clean prebuild downloads Gradle dependencies and takes several minutes — subsequent builds are incremental and much faster.
