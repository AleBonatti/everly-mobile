# Everly Mobile — Backlog

Running list of upcoming work. Move items between sections as they get scheduled, and mark them done (with the date and release) rather than deleting them, so the history stays readable.

- **Fix**: something broken or clearly wrong in the current app.
- **Planned**: agreed improvements, scheduled for an upcoming release.
- **Ideas**: wanted, but not scheduled yet.

Related docs: `docs/POST_MVP.md` (earlier feature groups A–H, all done), `docs/DEVICE_TESTING_BUGS.md` (real-device bug log), `docs/INFRA_MIGRATION.md` (hosting plan).

Status legend: 🔴 open · 🟡 in progress · ✅ done

---

## Fix

### F1. Map covered by the Android navigation bar — item form ✅
**Release:** 1.4.0
**Where:** `app/item/[id].tsx` — the `ScrollView`'s `contentContainerClassName="gap-4 pb-10"`.
**Problem:** the map is the last element on the page, and the fixed `pb-10` bottom padding doesn't account for the system navigation bar. Android draws the app edge-to-edge (mandatory since SDK 54), so on the S25 the back/home/recents bar partly covers the map.
**Approach:** add the bottom safe-area inset to the scroll content's bottom padding — the same `useSafeAreaInsets()` pattern the items list already uses (`app/index.tsx`, `paddingBottom: 80 + insets.bottom`).

### F2. Location field is confusing — item form ✅
**Release:** 1.4.0
**Where:** `app/item/[id].tsx` — the `address` field and the `MapView` under it; `src/lib/api/geocoding.ts`.
**Problems:**
- Tapping the field opens the keyboard, which covers the map, so you can't see what the field does.
- Typing does nothing: the geocode only runs on the keyboard's submit key (`onSubmitEditing`). Dismissing the keyboard any other way silently skips it (already noted as an open re-check in `DEVICE_TESTING_BUGS.md` #3).
- No feedback while searching, and nothing happens when there's no match.

**How other apps do it:** most apps (Google Maps, Airbnb, booking apps) show **suggestions while you type**, then move the pin when you pick one.

**Constraint:** geocoding uses OpenStreetMap's public Nominatim server, whose usage policy **doesn't allow autocomplete** (search-as-you-type) and limits clients to about 1 request per second. Check the current policy at https://operations.osmfoundation.org/policies/nominatim/ before changing anything. So true type-ahead needs a different provider (see idea I3).

**Proposed solution for 1.4.0 (works within Nominatim's rules):**
1. Add a **search button** (magnifier icon) inside the field, so it's obvious a search is involved, and keep the keyboard's submit key as a second way to trigger it.
2. Also run the search **when the field loses focus**, if the text changed.
3. On search: dismiss the keyboard, show a small spinner in the field, then **scroll the map into view** with the pin placed.
4. Show up to ~5 matches in a small list under the field when the query is ambiguous (e.g. "Springfield"), using Nominatim's `limit` parameter. Tapping one sets the pin.
5. "No place found" message when there are no results.
6. Helper text under the field: "Search an address, or tap the map to drop a pin".

**Also consider:** putting the map **above** the field, so the keyboard never hides it.

### F3. Search fires a request on every keystroke — items list ✅
**Release:** 1.4.0
**Where:** `app/index.tsx` — `search` state used directly in the `itemsQuery` key.
**Problem:** every typed character creates a new query key, which sends an API request. It also flips `isLoading` back to true, so the whole list is replaced by "Loading..." on every keystroke.
**Approach:** see P6. The fix and the polish belong together.

### F4. App hangs when the API can't be reached ✅
**Release:** 1.4.0
**Where:** `src/lib/api/client.ts`, `app/_layout.tsx`, `src/lib/auth/AuthContext.tsx`.
**Problem:**
- `apiFetch` has no timeout, so if the server never answers, a request waits forever.
- At startup `app/_layout.tsx` renders nothing (`return null`) while restoring the session, so a slow or unreachable server looks like a frozen splash screen.
- A network failure during the startup session check silently sends the user to the login screen, even though their session may still be valid.

**Approach:**
1. 15-second timeout on every API call (`AbortController`), failing with the existing `NetworkError`.
2. Visible loading screen during the startup check (logo + small spinner) instead of `return null`.
3. "Can't reach Everly" screen with a **Try again** button when the startup check fails because of the network (not a 401).

Dev-only note: a dev build stuck on the splash screen means Metro is unreachable (port 8081 not forwarded), which can't be handled in app code. See `docs/BUILD_COMMANDS.md` → "Phone over USB: port forwarding".

### F5. Web: can't add a picture to a new item until it's saved ✅
**Done (2026-12-08):** the picked picture is kept with a preview and uploaded right after the item is created; if the upload fails the modal switches to the saved item with a retry message. Deployed (web only, no API change).
**Repo:** `everly` (web), `apps/web/src/components/ItemModal.tsx`.
**Problem:** when creating an item, the picture area only says "Save the item first to add a photo": the upload needs the item's ID (`POST /items/:id/image`), which doesn't exist yet. The mobile app already lets you pick a picture on the first save.
**Approach:** same as mobile: let the user pick a picture in the create form and keep it in the form's state (with a local preview); on Save, create the item, then upload the picture to the new item's ID. If the upload fails, the item is still saved: show an error and leave the modal on the saved item so the user can retry. No API change.


### F6. An item's location can't be removed ✅
**Release:** 1.4.1 (2026-12-07; API deployed first)
**Done:** shared schema `.nullish()` on `description`, `latitude`, `longitude`, `locationLabel` (null = clear, missing = unchanged; API test added). Mobile: ⓧ clear button in the Location field, empty location/description saved as null (also fixes old coordinates kept with new unmatched text; the description couldn't be cleared either). Web: "Remove pin" link under the map; also fixed the Category/Importance label spacing (`<legend>` ignores flex gap).
**Repos:** `everly` (shared schema) + `everly-mobile` + web.
**Problem:** clearing the Location field when editing doesn't remove the saved location. The update only changes fields that are sent, and the schema doesn't accept `null` for `latitude`, `longitude` and `locationLabel` (`updateItemInputSchema` is `createItemInputSchema.partial()`), so there's no way to say "remove it".
**Approach:**
1. `packages/shared/src/items.ts`: in `updateItemInputSchema`, allow `.nullable()` on `latitude`, `longitude` and `locationLabel` (the DB columns are already nullable). Deploy the API first.
2. Mobile `app/item/[id].tsx`: when the field is empty, send `null` for all three and clear the pin. Optionally a small "x" in the field to clear the location.
3. Web: the same in `ItemModal.tsx`.
---

## Planned

### P1. Description as a short textarea with a length limit — item form ✅
**Release:** 1.4.0
**Where:** `app/item/[id].tsx`, `src/components/FormInput.tsx`; API and web in the `everly` repo.
**Findings:** the database column is `text` (`apps/api/src/db/schema.ts`), which has **no size limit**. The shared validation (`packages/shared/src/items.ts`) is `z.string().optional()`, with no maximum either. So there's no existing limit to match: you need to choose one.
**Approach:**
- Pick a limit, e.g. **280 characters**: enough for "why is this worth doing", and it fits 2–3 lines on the list card.
- Enforce it everywhere:
  - `packages/shared` (`.max(280)`), so the API and web reject longer text;
  - the mobile form schema, which is hand-copied, not imported (see `PLANNING.md` §2);
  - `maxLength` on the input.

  The database column can stay `text`.
- Render it as a multiline input with a **fixed height of about 3 lines** (`multiline`, `textAlignVertical="top"`, a set height) plus a small `123/280` counter.
- Watch out: if any existing description is already longer than the limit, editing that item would fail validation. Check production data before deploying the API change.
- This touches two repos: deploy the API/web change first, then the mobile release.

### P2. Importance as 5 tappable stars — item form ✅
**Release:** 1.4.0
**Where:** `app/item/[id].tsx` — the `importance` `Controller` (currently `●` text characters at `text-2xl`).
**Approach:**
- Replace the dots with `Ionicons` `star` / `star-outline` icons (already used in the app via `@expo/vector-icons`), around 28–32 px, with a 44×44 px tap area per star (`hitSlop` or padding). Filled stars use `colors.accent`.
- Optional: a label for the current value ("Nice to have" … "Must do").
- Done 2026-12-02 (1.4.0): form stars, plus small read-only stars in the list and grid cards (`ImportanceStars` in `app/index.tsx`).

### P3. Save as a small yellow button — item form ✅
**Release:** 1.4.0
**Where:** `app/item/[id].tsx` — the header's `Save` `TouchableOpacity`.
**Approach:** a compact pill: `bg-accent`, black text (`text-screen`, as on the "+" button), `rounded-full`, small horizontal padding. While saving, keep the button's size fixed and show the spinner inside it, so the header doesn't jump. Use a dimmed style when disabled.

### P4. Placeholder icon for items without a picture — items list ✅
**Release:** 1.4.0
**Where:** `app/index.tsx` — `ItemListCard` and `ItemGridCard`, no-image branch.
**Approach:** keep the category-tinted background and label, and add a centred generic icon (e.g. Ionicons `image-outline`) in the category's colour at reduced opacity. Category-specific icons are idea I1.

### P5. Show the category on items with a picture — items list ✅
**Release:** 1.4.0
**Where:** `app/index.tsx` — `ItemListCard` and `ItemGridCard`, image branch.
**Approach:** overlay the same category label used on pictureless cards (`bg-black/70` chip, category-coloured text) on the picture, in the same position. Both card types would then look the same, and the dark chip stays readable on any photo. Worth extracting into one small `CategoryLabel` component, since it would then be used in four places.

### P6. Search: debounce, clear button, spinner — items list ✅
**Release:** 1.4.0 (fixes F3)
**Where:** `app/index.tsx` — search `TextInput` and `itemsQuery`.
**Approach:**
- **Debounce:** keep `search` for the input, and use a separate debounced value (~300 ms, via a small `useDebouncedValue` hook in `src/lib/`) in the query key.
- **Keep the list visible while refetching:** TanStack Query's `placeholderData: keepPreviousData`, so a new search doesn't blank the list to "Loading...".
- **Spinner:** a small `ActivityIndicator` at the right of the field while waiting for the debounce (`search !== debouncedSearch`) or while the query is fetching (`isFetching`).
- **Clear button:** an `Ionicons` `close-circle` at the right when `search` isn't empty. It sets `search` to `""`. The spinner replaces it while loading.

### P7. Hosting: remove free-tier sleeps ✅
**Done:** nothing sleeps any more: Render API on a paid plan (2026-12-02), Supabase removed with the cutover (P12, 2026-12-03), Vercel doesn't sleep.
**Release:** before the Play production launch.
See `docs/INFRA_MIGRATION.md` for the analysis and the step-by-step plan. In short:
- the Render API is already on a paid plan (confirmed 2026-12-02), so it doesn't sleep;
- the remaining risk is Supabase pausing after a week without activity;
- Vercel doesn't sleep.

### P8. Remove Android permissions Everly doesn't need ✅
**Release:** next build after 1.4.1.
**Done (2026-12-08):** `android.blockedPermissions` in `app.config.js` now blocks `SYSTEM_ALERT_WINDOW` and `VIBRATE` (Expo template), `USE_BIOMETRIC`/`USE_FINGERPRINT` (`expo-secure-store`, biometrics not used), `RECEIVE_BOOT_COMPLETED`/`FOREGROUND_SERVICE` (WorkManager via `react-native-maps`, only for cached custom tiles). Kept: `CAMERA` (Take photo), `WAKE_LOCK`, `ACCESS_NETWORK_STATE`. Verified on the S25 dev build (login persists, camera + library, map + pin). Dev builds still show `SYSTEM_ALERT_WINDOW` from the debug-only manifest; Play builds don't. Confirmed on the 1.4.2 Play build's permission list (2026-12-09).
Build 4/5 also request `SYSTEM_ALERT_WINDOW`, `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE`, `USE_BIOMETRIC` / `USE_FINGERPRINT`, probably added by libraries. Block the ones you've confirmed aren't needed via `android.blockedPermissions` in `app.config.js` (same mechanism as `ACCESS_FINE_LOCATION` in 1.3.0), then test login, photos and maps from a Play install.

### P9. Welcome screen before login/registration ✅
**Release:** 1.4.0
**Why:** a new user (or tester) lands straight on the login form with no idea what the app is. The web app has an intro page; mobile has nothing.
**Approach:**
- New screen in the auth group, e.g. `app/(auth)/welcome.tsx`, as the landing screen for logged-out users. In `app/_layout.tsx`, the redirect for `!user` points to it instead of `/login`. Login and register get a back arrow to it.
- Content:
  - logo;
  - the web intro copy (`everly/apps/web/src/pages/IntroPage.tsx`: "…the movie you wanted to watch, the new restaurant downtown you meant to try, a place you'd love to visit… Everly helps you hold onto all those little 'I should do that' moments, so they don't get lost.");
  - optionally 3 small icon + text rows (Save it · Sort it · Map it);
  - a yellow **Create account** button and a **Log in** link.
- Shown every time someone is logged out, not only on first launch: no "seen intro" flag to store.

### P10. Empty list with a clear first action — items list ✅
**Release:** 1.4.0
**Where:** `app/index.tsx` — `ListEmptyComponent`.
**Approach:** keep the current text, and add an **Add your first item** button that opens `/item/new`. Only show it for a truly empty list, not when filters or search return no results. For those, show something like "No items match your filters" with a way to clear them.

### P11. Show "category name already exists" on the category screen ✅
**Release:** 1.4.0, after `everly`'s `feature/render-db` is deployed.
**Where:** `app/category/[id].tsx`.
**Why:** the API will reject a duplicate category name (case-insensitive) with **409 "A category with this name already exists"**, enforced by a unique index in the new DB schema. The mobile screen should show that message instead of a generic error.
**Done (2026-12-04):** on 409 the API's message is shown under the Name field (`setError`); other errors keep the "Could not save" alert. The web already showed the API message.

### P12. Database move to Render + images to AWS S3 ✅
**Done (2026-12-03):** production runs on the Render Postgres instance (database `everly`, shared instance, main user) and stores pictures in AWS S3 (`eu-north-1`, `everlylist-images`; `everlylist-images-dev` for local). Started from scratch: no data or pictures copied from Supabase (test rows only). New schema (`varchar` lengths, CHECKs, case-insensitive unique email and category name, FK indexes) in a single `0000_init.sql`; 409 for duplicate category names. Smoke-tested on web and mobile; Play demo account recreated (Play Console → App content → **Sign-in details**). Checklist: `everly/docs/CUTOVER.md`.
**Gotcha:** Render's external DB URL needs `?sslmode=require` (local `drizzle-kit migrate` and the GitHub secret `PRODUCTION_DATABASE_URL`); without it drizzle-kit fails silently. The internal URL (Render's `DATABASE_URL`) doesn't.
**Cleanup ✅ (2026-12-03):** `SUPABASE_*` env vars removed from Render, Supabase project deleted.

See `docs/INFRA_MIGRATION.md`.

### P13. Password fields with a show/hide (eye) button ✅
**Release:** 1.4.0 or later
**Where:** new `src/components/PasswordInput.tsx`; used in `app/(auth)/login.tsx`, `register.tsx`, `forgot-password.tsx` (if it has password fields) and `app/settings.tsx` (change password, delete account).
**Approach:** a thin wrapper around `FormInput` with `secureTextEntry` toggled by an Ionicons `eye-outline` / `eye-off-outline` button inside the field (with an accessibility label). Same props as `FormInput`, so screens just swap the component. Consider the same on the web (`everly`, `TextField`).

### P14. Enable R8 (code shrinking and obfuscation) in release builds 🔴
**Release:** after production access, as its own release. Not during the closed test.
**Why:** Play Console flags the 1.4.2 bundle with "DEX code optimization: Low" and "Obfuscation: 1%". R8 is off (`android/app/build.gradle`: `enableMinifyInReleaseBuilds` defaults to `false`). Not blocking: these are warnings, and the app logic is in the Hermes JS bundle, which R8 doesn't touch.
**Approach:** add the `expo-build-properties` plugin in `app.config.js` with `android.enableMinifyInReleaseBuilds: true` (optionally `enableShrinkResourcesInReleaseBuilds: true`), check the option names in the SDK 57 docs, then build.
**Risks / extra steps:**
- R8 can strip classes that native modules load by reflection (maps, secure-store…), which crashes only release builds. Do a full test pass on an Internal build, and add keep rules to `proguard-rules.pro` if needed.
- Upload each build's `mapping.txt` to Play Console (App bundle explorer → the version → Downloads), or crash stack traces stay obfuscated.

---

## Ideas

### I7. Item reminders (mobile only) — needs analysis
**What:** on each item, the user can set a reminder: **one-off** (e.g. "remind me on 24-12-2026") or **repeating** (e.g. "every two weeks"). The notification appears on the phone; tapping it opens the item.
**Main decision: local vs server push.**
- **Local scheduled notifications** (`expo-notifications`, scheduled by the app on the device): no server, no push service, free, works offline. Fits user-chosen dates/intervals well. Downside: reminders live on that phone only (lost on reinstall/new phone unless also saved in the API and re-scheduled at login).
- **Server push** (push tokens + a scheduler on the API + Expo Push Service/FCM): survives reinstalls and could notify on other events, but needs a job runner on Render, token storage, and more moving parts.
- Likely start: local notifications, with the reminder settings saved on the item in the API so they can be re-scheduled.
**Open questions:**
- Android 13+ asks for the notification permission at runtime: when to ask (first time a reminder is set).
- `expo-notifications` adds permissions, likely including `RECEIVE_BOOT_COMPLETED` (re-schedule after a reboot), which P8 just blocked: it has to be unblocked for this.
- Exact-time alarms are restricted on Android 14 / Play policy; date reminders probably don't need minute precision.
- Repeat options to offer (daily / weekly / every N weeks / monthly) and what `expo-notifications` triggers support.
- Data model: fields on `items` or a separate `reminders` table (shared schema, migration, web shows them read-only or not at all?).
- Store listing / Data safety: local notifications don't change Data safety; server push would add a device identifier.

### I8. Error notifications in a Slack channel — needs analysis
**What:** errors are posted to a dedicated Slack channel, so problems are noticed without reading Render logs (e.g. the SMTP password issue of 2026-12-08).
**Options:**
- **API only, Slack incoming webhook:** Fastify's error handler (and failures like `sendEmail`) posts a short message to a webhook URL. Free (Slack free workspace + incoming webhook), small change, webhook URL as a Render env var (secret).
- **Mobile and web errors too:** either send them to a small API endpoint that forwards to Slack, or use an error tracker (e.g. Sentry: free tier, Slack integration; check which plan includes Slack before choosing).
**Open questions / prerequisites:**
- Slack workspace + channel + incoming webhook (free).
- Throttling: an error loop could flood the channel and hit Slack's rate limit (~1 message/second per webhook); group or limit repeats.
- Privacy: never post passwords, tokens or item content; user ID and route are enough.
- Which errors: 5xx and failed emails/uploads yes; 4xx (validation, wrong password) no.

### I6. Onboarding carousel
2–4 swipeable intro cards on first launch (one benefit each, Skip button), stored as "seen" on the device. Only worth it if testers still find the app unclear after P9 and P10.


### I1. Category-specific icons ✅
**Done (2026-12-09, 1.4.2):** nullable `categories.icon` (14 keys + default price tag; existing categories stay null), icon picker on web and mobile, icons in category lists, chips and pictureless item cards; mobile cards show an icon badge instead of the category name. Starter categories: Food → food, Travel → travel, Free time → landscape. Same release: "Show archived" now shows active + archived (API), mobile category filter as multi-select chips, filters panel clears the bottom bar, capitals on name/title fields.
Each category gets its own icon (e.g. fork & knife for restaurants, plane for travel), shown in place of P4's generic icon. Needs:
- an `icon` column on `categories` (DB migration);
- API and shared-schema changes;
- an icon picker in the category screens (web and mobile).

Alternative without schema changes: map well-known default category names to icons on the client, falling back to the generic icon.

### I2. Over-the-air updates (EAS Update)
Ship JavaScript-only fixes without a store release. Not used during the closed test, where visible Play updates are better.

### I3. Real location autocomplete
Type-ahead suggestions (see F2) need a geocoding provider that allows autocomplete:
- **Photon**: OpenStreetMap-based, built for autocomplete, has a public instance with fair-use limits;
- Google Places Autocomplete (billed per request);
- Mapbox.

### I4. iOS release
Blocked on Apple Developer Program enrollment. TestFlight first, then the App Store.

### I5. Move the API to AWS
Discussed and deferred in `PLANNING.md` §5 as a separate learning project (App Runner / ECS Fargate / EC2).
