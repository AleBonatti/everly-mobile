# Everly — Hosting Migration Plan

Analysis of the request "move everything off Supabase/Vercel free tiers onto Render, to stop the inactivity pauses". Written 2026-12-02 from the `everly` repo's code, CI config and `docs/PLANNING.md`. Prices and free-tier rules below are from general knowledge and may have changed: **check the current pricing pages before acting.**

---

## 1. What runs where today

| Part | Host | Tier | What it does | Sleeps? |
|---|---|---|---|---|
| API (`apps/api`, Fastify) | **Render** web service | Free, unless already upgraded (check) | All app logic, auth, image resizing (`sharp`) | **Yes**: free web services sleep after ~15 min idle; the next request waits 30–60 s+ |
| Postgres | **Supabase** | Free | All data (users, items, categories) | **Yes**: free projects pause after ~1 week without activity; restoring is manual from the dashboard |
| Image storage | **Supabase Storage** | Free (same project) | Item pictures, bucket `item-images` (public URLs) | Same project, so it pauses with it |
| Web app (`apps/web`, Vite SPA) | **Vercel** | Hobby (free) | Static files only | **No**: static hosting is served from a CDN and doesn't sleep |
| Email | SMTP: Hostinger mailbox on `everlylist.com` in production (Render env `SMTP_*`, `EMAIL_FROM`); Mailtrap sandbox for local dev only | — | Verification and reset emails | No |

**What this means:** the stops users actually notice are mostly **Render's** free API sleeping, which also affects the web app because the web app calls the API. Supabase pausing is rarer (one week idle) but worse when it happens: everything is down until someone restores the project by hand. **Vercel isn't causing any stops.**

## 2. CI/CD today

`everly/.github/workflows/ci.yml`:

- **On every PR and every push to `main`**, job `ci`: Postgres 16 service container → `npm ci` → lint → typecheck → `drizzle-kit migrate` against the test DB → tests → build.
- **On push to `main`**, job `migrate-production` (after `ci` passes):
  1. `drizzle-kit migrate` against `secrets.PRODUCTION_DATABASE_URL` (Supabase);
  2. `curl` to `secrets.RENDER_DEPLOY_HOOK_URL`, which deploys the API.

  Render auto-deploy should be off, so only CI-passing commits deploy.
- **Web:** Vercel's own GitHub integration (not in `ci.yml`). It deploys `main` to production and builds a preview URL for each PR.

Secrets and environment variables involved:
- **GitHub:** `PRODUCTION_DATABASE_URL`, `RENDER_DEPLOY_HOOK_URL`.
- **Render:** `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `SMTP_*`, `EMAIL_FROM`, `APP_URL`.
- **Vercel:** `VITE_API_URL`.

## 3. Can everything move to Render?

| Part | Render equivalent | Fits? |
|---|---|---|
| API | Already on Render | Upgrade the tier only |
| Web app | **Render Static Site** (free, doesn't sleep) | Yes, but it fixes nothing: Vercel doesn't sleep either. You'd lose Vercel's PR preview workflow, unless Render's PR previews cover it (check). |
| Postgres | **Render Postgres** | Yes, but **free Render databases expire after ~30 days**, so in practice it means a paid instance (~$6+/mo for the smallest) |
| Image storage | **None**: Render has no object storage | Only a **persistent disk** attached to the API service: paid, ties files to a single instance, no CDN, and needs code to serve the files. Or an external S3-compatible store such as Cloudflare R2 (generous free tier, no egress fees, doesn't pause). |

**Important:** moving only the database off Supabase would make things **worse** for images. With no database traffic, the Supabase project would pause more easily, taking Storage, and every picture, down with it. Moving the DB and moving storage have to happen together.

## 4. Recommended plan

> **Update 2026-12-03: Phase 3a + 3b done.** Production DB on the shared Render Postgres instance (database `everly`), pictures on AWS S3, started from scratch. See `everly/docs/CUTOVER.md` and backlog P12.
>
> **Update 2026-12-02:** the Everly API is already on a paid Render plan, so Phase 1 is done. You also already pay for a Render Postgres instance used by another project. If that instance can host a second database (see §6), Phase 3a costs nothing extra, which makes consolidation much more attractive.

### Phase 1: Upgrade the Render API to a paid instance — ✅ already done
Fixes the main source of sleeps for both the mobile and web apps. Already decided in `everly-mobile/docs/PLANNING.md` §5 ("upgrade to Render's paid Starter tier before public store submission").

1. Render dashboard → the API service → check the current instance type.
2. If it's Free, change it to **Starter** (Settings → Instance type). No code, environment or CI changes are needed.
3. ~~Optional clean-up of the SMTP port~~: production now sends through Hostinger SMTP (2026-12), not Mailtrap. If emails stop arriving, check Render's logs for `sendMail` errors; a wrong `SMTP_PASS` fails silently for users (seen 2026-12-08).

### Phase 2: Keep Supabase from pausing (do now) — free
With real testers using the app, daily traffic should keep the project awake on its own. Add a safety net for quiet weeks:

1. New GitHub Actions workflow in `everly`, e.g. `.github/workflows/keepalive.yml`, with a `schedule` trigger (e.g. once a day) that runs `curl -fsS https://api.everlylist.com/health`.
2. `/health` already runs `select 1` against the database (`apps/api/src/app.ts`), so each ping is real database activity.
3. Check: confirm in Supabase's docs what counts as "activity" for pausing; a database query through the API should count. Also note that GitHub disables scheduled workflows in repos with no commits for 60 days, so keep an eye on it.

**After Phases 1–2, both kinds of stop are gone for about $7/mo, with no migration risk.** This is the recommended stopping point for now.

### Phase 3 (optional): Consolidate onto Render
Only worth doing if you specifically want fewer providers, or the learning experience. Do it as its own project, not during the Play closed test.

**3a. Postgres → Render Postgres (paid)**
1. Create a Render Postgres instance **in the same region as the API**, Postgres 16 to match CI.
2. Schedule a short maintenance window. Optionally stop writes by suspending the API.
3. `pg_dump` from Supabase, using its direct or session-pooler connection string, not the transaction pooler; then `pg_restore` into Render.
4. Check that the **Drizzle migrations table** came across (Drizzle keeps its migration history in a `drizzle` schema). Otherwise the next CI run would try to re-apply every migration.
5. Update Render's `DATABASE_URL` to the database's **internal** URL.
6. Update the GitHub secret `PRODUCTION_DATABASE_URL` to the **external** URL: the `migrate-production` job runs on GitHub's machines. Allow external connections in the Render DB's access control.
7. Smoke-test from web and mobile: login, list, create, image upload.
8. Keep the Supabase database for a week as a fallback, then delete it.

**3b. Image storage** (has to go with 3a)
**Decision (2026-12-03): AWS S3**, region `eu-north-1`, buckets `everlylist-images` (prod) and `everlylist-images-dev` (local), public read via bucket policy, API writes with the least-privilege IAM user `everly-api`. Cost at current scale: a few cents a month (set an AWS Budgets alert).

Rejected:
- **Cloudflare R2:** its production public URL needs a custom domain whose DNS is on Cloudflare. `everlylist.com` DNS and email stay on Hostinger, and the `r2.dev` URL is rate-limited and dev-only.
- **Render persistent disk:** ~$0.25/GB/month, single instance, files served by the API, downtime on deploys.

Either way:
- **Code changes:**
  - ✅ `apps/api/src/lib/supabase.ts` replaced by `apps/api/src/lib/storage.ts` (S3 client);
  - update the upload and delete logic in `apps/api/src/routes/items.ts` (upload, replace and delete paths);
  - update the image cleanup on account deletion in `apps/api/src/routes/auth.ts`.
- **Existing images:** copy every file from the Supabase bucket to the new store, then **rewrite `items.image_url`**. The column stores full Supabase public URLs, so an SQL `replace()` of the URL prefix works.
- **Environment:** swap the `SUPABASE_*` variables for the new store's credentials, on Render and in local `.env` files.
- **Clients:** no change. Mobile and web use `imageUrl` exactly as the API returns it.

**3c. Web → Render Static Site (optional, no downtime benefit)**
1. New Static Site from the `everly` repo:
   - build command: install at the repo root, then build the web workspace;
   - publish directory: `apps/web/dist`;
   - rewrite rule `/*` → `/index.html`, the equivalent of `apps/web/vercel.json`.
2. Environment variable `VITE_API_URL`.
3. Move the custom domain's DNS from Vercel to Render.
4. Update the API's `CORS_ORIGIN` and `APP_URL` if the URL changes. Email links depend on `APP_URL`.
5. Disconnect the Vercel project. `ci.yml` needs no change, since Vercel was never in it.

**CI changes for Phase 3:** only the `PRODUCTION_DATABASE_URL` secret value (3a). The workflow structure (test → migrate production → deploy hook) stays the same.

## 5. Rough monthly cost

| Setup | Cost |
|---|---|
| Today (all free) | $0, with sleeps and pauses |
| After Phases 1–2 (recommended) | ~$7 |
| Full consolidation (Phase 3, DB on Render, images on S3) | ~$13+ (S3: cents) |
| Full consolidation with a Render disk for images | ~$13+ plus disk |

## 6. Sharing an existing Render Postgres instance

A Render Postgres **instance** is a whole PostgreSQL server with fixed CPU, RAM, storage and a connection limit. PostgreSQL itself supports many separate **databases** on one server, and Render's paid instances let you create more than one. Confirm this in Render's current docs and the instance's dashboard; it can also be done by connecting with `psql` and running `CREATE DATABASE`.

If you put Everly on the instance you already pay for, keep in mind:

- **Separate database and separate user:** create an `everly` database owned by a dedicated role that has no access to the other project's database. Each app's `DATABASE_URL` then only reaches its own data.
- **Shared resources:** CPU, RAM, disk and the connection limit are shared, so a busy app can slow the other down. Check the instance's current usage and disk headroom first. Everly's data is small, but its image metadata grows with users.
- **Backups and restores are per instance:** point-in-time recovery restores the whole server, so rolling one app back also rolls back the other. A single-database restore needs `pg_dump` / `pg_restore`.
- **Region:** the fast, free **internal** connection only works between services in the same Render region. If the Everly API is in a different region from that database, it has to use the external URL, which is slower. Check both regions.
- **Postgres version:** check the instance's major version. CI tests against Postgres 16 (`ci.yml`), and the two should match.
- **Images still need a home:** Render has no object storage, so moving the database means also moving storage (§4, 3b).
