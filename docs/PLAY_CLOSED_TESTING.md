# Google Play — Closed Testing & Production Access

How the closed-testing requirement works for this app, and how to find the testers it needs. Written 2026-12-02, while preparing the first closed test of Everly 1.3.0 (version code 5).

Google Play Console's UI moves around from time to time — menu names below are what it showed in December 2026.

**Status (2026-12-25):** **production access granted** (email, 2026-12-25; applied 2026-12-23 after 14 days with 12+ testers). Production release **1.4.2** (the bundle tested on the closed track) sent for review as a **full rollout** (100%, no staged rollout: no existing users to protect). Next: wait for review in Publishing overview, then check Android vitals. Closed testing is now optional; new releases go Internal → Production.

Earlier: closed test live since 2026-12-04 (1.4.0, version code 6), testers via the Google Group `everly-testers@googlegroups.com`. 12 testers opted in on 2026-12-08. The count briefly dropped to 11 on 2026-12-10 (another tester left) and then went back to 12 or more. 1.4.1 (version code 7) was never put on the closed track; **1.4.2** (2026-12-09: category icons, multi-select filters, "Show archived" fix, F6, name capitals, P8 permissions) verified on the S25 from Internal (P8 permissions confirmed in Play Console) and **sent for review on the closed track on 2026-12-09** as the mid-test update. Keep feedback notes for the production questionnaire.

How to tell a release is approved: Publishing overview lists nothing "In review" (just "Last published on …"), and the track's Releases tab shows "Available to selected testers". Don't wait for an email.

---

## 1. Why this is needed

Everly is published from a **personal** Google Play developer account. Personal accounts created after November 2023 can't publish to Production straight away. Google first requires:

1. A **closed test** published and reviewed by Google.
2. **At least 12 testers opted in** to that closed test.
3. Those testers **opted in continuously for at least 14 days**.
4. Then an **application for production access** (a questionnaire), reviewed by Google.

Organization accounts are exempt, but they need a registered business (D-U-N-S number), so this doesn't apply here.

The Play Console Dashboard tracks progress against these steps under "Closed testing" and "Production".

## 2. The testing tracks

| Track | Audience | Reviewed by Google? | Counts toward production access? |
|---|---|---|---|
| Internal testing | Up to 100 testers you list | No — available in minutes | **No** |
| Closed testing | Testers you invite (email list or Google Group) | Yes | **Yes** — this is the one that matters |
| Open testing | Anyone who finds the opt-in page | Yes | No |
| Production | Everyone on the Play Store | Yes | — |

Internal testing stays useful for checking each new build on your own device before promoting it.

**If your phone doesn't get a new Internal build** (seen 2026-12-09: the S25 stayed on 1.4.0 / version code 6 while 1.4.1 and 1.4.2 were on Internal): being on the internal tester list isn't enough, the account must also **accept the internal invite**. Internal testing → Testers → "How testers join your test" → Copy link (`play.google.com/apps/internaltest/…`), open it on the phone with the Play Store's account, accept. What finally worked: uninstall Everly, accept the invite, clear the Play Store cache (Settings → Apps → Google Play Store → Storage), install again. **Uninstalling doesn't opt you out:** the day after this uninstall/reinstall the Dashboard count went from 12 to 11, but the closed "Join on the web" link (opened in a desktop browser, same Google account) still said "You are a tester", so another tester had left. On the phone that link just opens the Play app page, which shows only your highest track ("You're an internal tester"); use the desktop browser to check closed-track status. Keep a buffer of extra testers during the 14 days. When you're in several tracks, Play gives you the highest version code among them. Check the installed version in Settings → Apps → Everly (or `adb shell dumpsys package com.alebonatti.everly | grep version`).

## 3. Setting up the closed test

Play Console → **Test and release → Testing → Closed testing** → "Closed testing - Alpha" → **Manage track**.

1. **Countries / regions** tab: add the countries your testers are in.
2. **Testers** tab: choose how testers are listed:
   - **Email lists** (simplest for people you know): create a list and paste in the Gmail addresses testers use on their Android phone.
   - **Google Groups** (better for strangers): a free mailing list at groups.google.com. You add the group's address (`…@googlegroups.com`) as the tester list, and anyone who joins the group can opt in. You never have to collect email addresses yourself. In the "Email addresses" field enter **only the group's address**, not the members'. Group settings: "Who can join" = anyone on the web; posting and member list = owners/managers only.
   - Also fill in the **feedback URL or email**.
3. **Releases** tab → **Create new release** → **Add from library** → pick the bundle (reuse one already uploaded to Internal testing; never re-upload the same version code) → release notes → **Next** → check **Preview and confirm** for errors → **Save**.
   - If the track already has a **draft** release, use **Edit release** instead: remove the old bundle, add the new one.
   - **Release name** is internal only (e.g. `1.4.0 (6)`). **Release notes** keep the language tags: `<en-US>…</en-US>`, max 500 characters per language.
   - A newer release replaces the older one on the track; no need to remove it.
4. **Publishing overview** → **Send changes for review**. Leave **Managed publishing** off, otherwise approved changes wait for a manual publish. Anything saved afterwards (e.g. tester settings) collects there again as "Submit N changes for review": submit those too.

Review typically takes a few hours to a few days.

## 4. What each tester has to do

The **Testers** tab shows the join links from the start, but they're only useful after Google approves the release: before that, nothing can be installed. Share them only once the release shows as available to testers.

Two links are shown: **Join on the web** (works in any browser, phone or computer: share this one) and **Join on Android** (opens the Play Store app, works only when tapped on an Android phone). Send testers the Google Group link plus the "Join on the web" link, with these steps:

1. (Google Group only) Join the group.
2. Open the opt-in link **signed in with the same Google account** used on their Android phone, and tap "Become a tester".
3. Install Everly from the Play Store (the link on the opt-in page leads there).
4. **Stay opted in and keep the app installed for at least 14 days**, ideally opening it a few times.

Requirements for testers: an **Android** phone (iPhone users don't count) and a Google account. No technical knowledge needed.

### Invite message templates

Italian (friends and family):

> Ciao! Ho creato un'app, **Everly**: una lista personale di posti da visitare, ristoranti da provare, film da vedere... tutte quelle cose che diciamo "prima o poi" e poi dimentichiamo.
>
> Per pubblicarla su Google Play mi servono persone che la provino per **14 giorni**. Ti chiedo 5 minuti:
>
> 1. Entra nel gruppo dei tester: [link gruppo Google]
> 2. Apri questo link e tocca "Diventa un tester": [link "Join on the web"]
> 3. Installa Everly dal Play Store (c'è il link nella stessa pagina)
> 4. **Tienila installata per almeno 14 giorni.** Se la apri ogni tanto è ancora meglio!
>
> Usa lo stesso account Google che hai sul telefono. Serve un telefono **Android** (con iPhone purtroppo non si può ancora).
>
> Quando hai fatto mandami un "fatto" 👍 Qualsiasi commento o problema è benvenuto. Grazie mille!

English (test-exchange communities):

> **[Test exchange] Everly: a personal list for places and things to do**
>
> Everly is a simple list app for the stuff you mean to do "someday": restaurants to try, places to visit, movies to watch. It has categories, priorities, map pins and photos.
>
> This is my **first mobile app**, built as a solo side project, so please be kind 🙂 Honest feedback is very welcome, even small things: what's confusing, what's missing, what breaks.
>
> I need closed testers for Google Play's 14-day requirement. **I'll test your app back**: drop your link in the comments or DM me.
>
> 1. Join the group: [Google Group link]
> 2. Opt in: [Join on the web link]
> 3. Install from the link on the opt-in page (the app won't show up in Play Store search yet)
> 4. Keep it installed for 14 days. Feedback is very welcome!

Keep the swaps you promise: install their apps and keep them for 14 days too.

## 5. Finding testers

Aim for **15–20 testers**, not exactly 12 (see §6).

In rough order of preference:

1. **People you know.** Family, friends, partner, colleagues and former colleagues, sports or hobby groups, WhatsApp groups, a LinkedIn post. Ask for "10 minutes to install, then keep it on your phone for two weeks". Many people agree even if they'll never really use the app.
2. **Developer test-exchange communities.** Other solo developers face the same rule and test each other's apps: subreddits such as r/AndroidClosedTesting and r/TestersCommunity, plus Discord and Telegram groups dedicated to Play closed testing. You test their app, they test yours. Legitimate as long as everyone really installs and uses the apps, and the feedback is often good because it comes from people who build apps.
3. **Paid "12 testers" services — avoid.** Google checks tester engagement and asks about it in the production application. Fake or low-quality testing can get the application rejected, and repeated problems can affect the developer account.

A realistic mix: 5–8 people you know plus a handful of community swaps.

## 6. Why recruit more than 12

Google's wording is "at least 12 testers who have been opted in for the last 14 days continuously". Each tester has their own 14-day count, starting when they opt in. If someone opts out, uninstalls, or leaves the Google Group partway through, they no longer count — and a replacement starts their own 14 days from zero.

Example with exactly 12 testers: on day 10 one person leaves. You now have 11. Even if you find a replacement that same day, you can't reach "12 testers with 14 continuous days" until the replacement has their 14 days — around day 24 instead of day 14.

With 15–20 testers, a few dropping out still leaves 12 or more who've been in since the start, and the deadline doesn't move.

## 7. Tracking who's opted in

**What Play Console shows:**

- **Dashboard → Production section**:
  - "Have at least 12 testers opted-in to your closed test": shows the current number of opted-in testers **only while it's below 12** (seen: "1 tester…", later "11"). At 12 or more the line is just **struck out**, with no number, so you can't see how big your buffer is.
  - "Run your closed test with at least 12 testers, for at least 14 days": **how many of the 14 days** have passed with at least 12 opted in.

  These are the numbers Google uses to decide whether you can apply, so they're the ones to watch.
- **Track → Testers tab**: the email list or Google Group, which is everyone **invited**. Being on the list doesn't mean someone has opted in.

**What it doesn't show** (as of December 2026, as far as known): **which** testers opted in, or **when** each one did. Check the Testers tab and the Dashboard items in case Google adds this, but don't rely on it.

**Tracking it yourself:** keep a small list:

| Name | Email | Invited | Opted in | Installed | Day 14 | Notes |
|---|---|---|---|---|---|---|
| | | | | | (opted in + 14) | |

- Ask each tester to send a quick "done" after tapping "Become a tester" and installing.
- **Invited but not opted in** → nudge them.
- **Day 14** column → shows when each person has done their 14 days.
- Compare the list with the Dashboard count every few days. If the count drops, you can work out who left and replace them early (see §6). If you can't tell who it was, a short message to everyone ("please check Everly is still installed and you're still a tester") usually finds them.

## 8. During the 14 days

- **Ship at least one update** (a new version code to the closed track): even a small fix. It shows Google the app is being actively improved, and gives a concrete answer for the questionnaire.
- **Collect feedback**: keep notes on what testers report and what you changed. Play Console also shows private feedback testers leave on the store page.
- **Check the Dashboard**: the "12 testers opted in" and "14 days" items tick over automatically.

## 9. Applying for production access

When the Dashboard shows both closed-test requirements met, an **Apply for production** option appears. The questionnaire asks about:

- How you recruited testers.
- How engaged they were and what features they used.
- What feedback you received and what changes you made.
- Whether the app is ready for production, and who it's for.

The questions Everly actually got (2026-12-23), each answer **limited to 300 characters**:
- How you recruited testers; how engaged they were.
- "What feedback did you get and what did you change?"
- Who the app is for; "Describe how your app provides value to users".
- "What changes did you make to your app based on what you learned during your closed test?"
- "How did you decide that your app is ready for production?"

Several questions overlap, so split them: the feedback question covers what testers reported, and the changes question covers what you shipped (the mid-test update). Before claiming "no crashes", check Android vitals → Crashes and ANRs.

Answer honestly and specifically: only say a change came from tester feedback if it did. Google's review of the application usually takes a few days. After approval, create a Production release (reusing the latest tested bundle), ideally with a staged rollout.

**If the application is refused:** developer reports (not Google's docs) say the rejection email usually asks for another 14 days of closed testing. There's no appeal. The track, the Group and the testers carry over, so nothing needs setting up again. The usual reason is low engagement, so ask testers to actually use the app during the extra days.

Before going to Production, check:
- **Demo account:** Play Console → Policy and programs → App content → **Sign-in details** (formerly "App access"). The demo account listed there must exist in the production database and log in. Recreated on 2026-12-03 after the move to Render; don't change its password without updating the form.
- **API host:** already on Render's paid tier (done 2026-12-02).
