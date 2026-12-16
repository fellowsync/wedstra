# Wedstra — the stress-free wedding planning hub

Brand: Pretty Papaya `#F2805A` · Sand `#F1D9BD` · Peacock Blue `#135F6E`. Fonts: **Ultra** (headings and logo) + **Slabo 27px** (body). Both fonts are bundled offline under the SIL Open Font License (see `src/renderer/fonts/`). Logo files are in `src/renderer/assets/`.

Desktop app for Windows and Mac, by FellowSync Automations. Couples plan the whole wedding in one place, without hiring an events coordinator.

## What's inside

| Area | What it does |
|---|---|
| **Setup wizard + guided tour** | 5-step first-run setup (names, date, budget, theme, logo), then a highlighted tour. Help "?" bubbles and friendly empty states on every page. |
| **Home** | Countdown, progress ring, budget health, RSVP and supplier stats, a daily calm tip, and a "next calm step" card. |
| **To-do list** | Expert checklist of 46 tasks timed to the wedding date. Each to-do has an owner, a due date, a category, a priority and a status. Filter by person (one click), status, overdue, due window and category, with search and sort. |
| **Team & helpers** | The people you can assign to-dos, checklist items and timeline moments to. |
| **Budget** | Recommended category split, a budget per category, estimate vs. actual, deposits and balances. Over-budget warnings show in red, and a savings tracker works out how much to save per day and per month. |
| **Suppliers** | Added manually or imported from Excel/CSV (column matching): price, inclusions, payment schedule (booking / 2nd / final), payment method, crew count and meals, arrival time, requirements and contract. Prices flow into the budget automatically. Also a supplier questions log. |
| **Outreach & emails (CRM)** | Contacts for suppliers, venues, sponsors and guests, with status pipeline, follow-up reminders and a full history of emails, calls and notes. There are 7 ready email templates with auto-filled details. Emails can be sent four ways: **Gmail / Outlook / Yahoo in the browser** or **the computer's mail app** (pre-filled draft, copy logged), or **a connected email** (sent from inside Wedstra, replies synced every 15 minutes). |
| **Email campaigns** | One email to a group (save the date, invitation & RSVP, RSVP reminder, your seat & details, supplier final details, thank-you, sponsorship pitch). Add people from guests (filter by RSVP), suppliers, entourage, Outreach contacts or by hand. Each email is personalised with {first}, {code}, {table}… and every person has a status: Not sent / Sent / Replied / Bounced / Opted out. **No email connection needed**: send one by one with pre-filled drafts, or one BCC group email, and tick "Replied" by hand. With the optional connected email, campaigns send automatically and replies are detected. |
| **Share seats with guests** | A view-only seat finder page. Guests search their name and the map glides to their seat. Couples can preview it, save it as one HTML file, or request a hosted link. |
| **Owner Studio (hidden)** | Only for your `--owner` license. Open a client's `.wedstra` file (your own plan is untouched) and export their seat finder, a starter one-page wedding website and a 5×7 invitation, each as a single HTML file for Hostinger. |
| **Moodboards** | One board per area (attire, decor, flowers…). Drag in photos, paste screenshots, add notes, links and colors. "Pull colors from photos" builds a palette, and "Use as my app colors" turns that palette into the app theme. Boards can be printed or saved as PDF, or emailed to a supplier with the photos attached. |
| **Domain for public pages** | Public pages (seat finder, website, invitation) can be hosted on a domain. The owner sets the domain in Owner Studio; couples get a domain link only on PRO, otherwise the app/hosted link. |
| **Find places** | Google Maps search by area and type (venue, church, HMUA…), plus a shortlist. A clear disclaimer says these are geolocation results only, not quality recommendations. |
| **Guest list** | Households/groups, side, category, RSVP, auto RSVP codes, dietary needs, who invited each guest, and filters. Copy a personalised invite message per guest. Import from Excel/CSV with column matching. |
| **Seat planner** | Round, rectangle, square, banquet and couple tables, plus areas (stage, entrance…). Drag guests onto seats, drag tables around, rotate and resize, zoom and pan. Find a guest's seat, and auto-seat whole households together. |
| **Entourage & roles** | One row per person, with a role (Best Man, Maid of Honor, Bridesmaid…), side, job on the day (usher, keeps the rings…), contact, stand-in, meals (B/L/D) and room. Roles, jobs and head counts are all customizable, with "+ Add a new role" and quick add / add several. Row order is the processional. |
| **Wedding day details** | Venues with complete addresses, contact persons and times, theme / motif / hashtag, the couple's preferences (pictorial, gift giving, vows…), room assignments, special instructions (by section, tagged for Coordinator / MOH / Best Man), family photo list, flowers per group and the HMUA schedule. |
| **Day-of timeline** | Suggested run sheet built from the ceremony time, grouped by lane, with a person in charge for each moment. |
| **Packing lists & kits** | Emergency kit, things to bring, bride's and groom's bags, supplier survival kit, and your own lists. Each item can be assigned. |
| **Music & program** | Songs per moment, with one-click copy for the band or DJ. |
| **OTD packets** | One click each: **OTD for Coordinator** (14 pages: details, run sheet, supplier contact list with crew meals, payment release sheet with received-by/signature, entourage, instructions, photo list, flowers, HMUA, meals & rooms, kits, check-in, seating, dietary), **OTD for Maid of Honor** and **OTD for Best Man** (only their timeline moments, their team and jobs, their checklists, instructions and payments, plus key contacts and photo list). |
| **Print checklists** | 9 A4 printables: run sheet, supplier arrivals & payments, entourage roll call, guest check-in A–Z, seating by table, floor plan, kits, dietary list and open to-dos by person. You can print them or save them as PDF. |
| **Themes & logo** | 6 themes (including dark), a custom accent colour, and the couple's logo, photo or monogram. |
| **Website & Invites (PRO)** | Premium upsell page. It unlocks with a premium activation code. |
| **Backups** | Auto-save, 14 days of daily backups, and an encrypted `.wedstra` export that only opens in Wedstra (double-click to open). |
| **Licensing** | 3-day free trial, then the app HARD-LOCKS (full-screen, no access to features) until an activation code is entered. Code is offline and tied to the buyer's email. Set the length with `TRIAL_DAYS` in `src/main.js`. |
| **Updates** | Checks GitHub Releases, downloads in the app, and installs on restart. No uninstall needed, and data is never touched. |

---

## 1. One-time setup (on your computer)

You need **Node.js 20+** and **Git**.

```bash
npm install
npm run keys:init        # creates keys/private.pem (SECRET) + src/license-public.js
npm start                # runs the app locally
```

**Back up `keys/private.pem` somewhere safe (password manager or USB).** It is the only thing that can create activation codes. It is already in `.gitignore`. Never commit it or share it.

Before your first public release, also:
1. In `src/main.js`, change `EXPORT_SECRET` to your own long random text. Never change it again after that, or older `.wedstra` files won't open.
2. In `src/renderer/config.js`, set your purchase, upgrade and support links.
3. In `package.json` → `build.publish`, set `owner` to your GitHub username and `repo` to the repository name.
4. Optional: in `src/main.js`, change `TRIAL_DAYS`.

## 2. Selling: making activation codes

When someone buys, run:

```bash
npm run keygen -- --email buyer@email.com              # Standard
npm run keygen -- --email buyer@email.com --premium    # Premium (unlocks Website & Invites)
npm run keygen -- --email admin@wedstra.app --owner  # YOUR owner license: unlocks the hidden Owner Studio (never sell)
```

Email them the `WS1-…` code. They enter **their email + the code** in the app. The code only works with that email, so it can't be passed around freely. Activation is fully offline, with no server to maintain.

> Want automatic delivery? Gumroad, Lemon Squeezy and Payhip can send a "license key" from a pre-generated list. Run `npm run keygen -- --email … --count 50` per buyer email, or have a VA generate codes from a Zapier/Make webhook that runs the keygen.

## 3. Releasing installers through GitHub (and auto-updates)

1. Create a GitHub repo (it can be **private** for the code, but releases must be downloadable, see the note below) and push this folder.
2. Bump `"version"` in `package.json`, e.g. `1.0.1`.
3. Tag and push:
   ```bash
   git commit -am "v1.0.1" && git tag v1.0.1 && git push && git push --tags
   ```
4. GitHub Actions (`.github/workflows/release.yml`) builds:
   - **Windows:** `Wedstra-Setup-1.0.1.exe`
   - **Mac:** `Wedstra-1.0.1-universal.dmg` and a `.zip` (the zip is used for auto-update)

   It then attaches them to a GitHub Release, together with the `latest.yml` / `latest-mac.yml` files that the updater reads.
5. Installed apps check for updates a few seconds after launch (and from **Settings → Check for updates** or **Help → Check for updates**). They show a "Download update" banner, then "Restart & update". Data lives in the user's app-data folder, so updates never wipe it.

**Important notes**
- **Private repo + auto-update:** the updater needs to read releases without a login. Easiest: keep the code repo private and publish releases from a second **public** repo (e.g. `wedstra-releases`). Set `build.publish.repo` to that repo and give the workflow a `GH_TOKEN` secret with access to it.
- **Windows SmartScreen:** unsigned installers show "Windows protected your PC → More info → Run anyway". A code-signing certificate removes this. Add `CSC_LINK` / `CSC_KEY_PASSWORD` as repo secrets and uncomment them in the workflow.
- **Mac:** unsigned apps must be opened with right-click → Open the first time. **Auto-update on Mac only works when the app is signed and notarized** (Apple Developer account, $99/yr). Add the Apple secrets in the workflow. Until then, Mac users download new versions from your Releases page; their data is kept.

## 4. Where data lives

- Windows: `%APPDATA%\Wedstra\` · Mac: `~/Library/Application Support/Wedstra/`
- `wedstra-data.json` (the plan), `license.json`, `backups/` (last 14 days). **File → Open backups folder** opens it.

## 5. Project layout

```
src/main.js            Electron main: storage, backups, encrypted export, license, updater, printing
src/preload.js         Safe bridge between the app window and main
src/license.js         Activation code signing/verification (Ed25519)
src/renderer/          The app UI (plain HTML/CSS/JS, no build step)
  config.js            Your links & brand
  templates.js         Expert checklist, budget split, day-of timeline, kits
  views.js             Pages
  seating.js           Seat planner
  print.js             Printables
  onboarding.js        Wizard, tour, license screens, settings
scripts/keygen.js      Activation code generator (run only on your computer)
.github/workflows/     Build & release pipeline
build/icon.png         App icon (1024×1024)
```

## 6. Connected email (optional, free) — how it works and what it reads

Nothing in Wedstra requires linking an email account. The connected option is free: it uses an app password, with no Google API and no payments.

- Couples connect **Gmail, Yahoo or iCloud** (or any IMAP/SMTP account) with an **app password**. Gmail: turn on 2-Step Verification, then create one at myaccount.google.com/apppasswords. Wedstra recommends a **dedicated wedding Gmail** (e.g. `anaandmark.wedding@gmail.com`).
- The app password is encrypted with the computer's keychain (Electron `safeStorage`) in `email-account.json` and is never exposed to the app window.
- **Privacy rule (in `src/email.js`):** Wedstra searches the Sent folder only for messages sent **to contacts saved in Outreach**. It keeps only threads whose **first message came from the couple**, and then fetches replies inside those threads. Everything else in the mailbox is never downloaded. Threads someone else started are skipped.
- Outlook.com/Hotmail no longer accepts app passwords for third-party apps, so Outlook users use "Outlook in the browser" (a pre-filled draft) and log replies with one click.
- Why not "Sign in with Google"? Reading Gmail through Google's API needs a *restricted* scope. Selling an app that uses it requires Google's verification and a paid yearly security assessment. The app-password route avoids that. It can be added later if you want a one-click sign-in.
