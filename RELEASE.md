# How to release Wedstra (step by step)

Everything you do on your Mac, in the Terminal app. You only do Part A and Part B once.

Repo: https://github.com/fellowsync/wedstra  ·  Owner code email: admin@wedstra.app

---

## Part A - one-time setup on your Mac

1. Install Node.js (LTS) from https://nodejs.org . Check it worked:
   `node -v`   (should print a version number)
2. Put the Wedstra source folder on your Mac. In Terminal, go into it:
   `cd ~/Downloads/wedstra`   (change the path to wherever it is)
3. Install the pieces:
   `npm install`
4. Create your signing keys (makes activation codes work):
   `npm run keys:init`
   - This creates `keys/private.pem` (SECRET) and writes the public key into the app.
   - Back up `keys/private.pem` somewhere safe. Never share it, never put it on GitHub.
     If you lose it, codes you already sold stop working.

## Part B - connect the backend (owner dashboard, 2-device limit, reset-proof trial)

5. Open your Google Sheet "Wedstra Backend" > Extensions > Apps Script.
6. Delete any sample code, paste the contents of `backend/Code.gs`.
7. Near the top, set `SHARED_SECRET` and `OWNER_KEY` to your own long random text.
   (DEVICE_LIMIT is already 2 - that's how many devices one code may run on.)
8. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
   Copy the Web app URL (ends with /exec).
9. Open `src/server-config.js` and paste:
   - `backendUrl`  = that /exec URL
   - `sharedSecret` = the SAME text you used for SHARED_SECRET
10. Keep `OWNER_KEY` only in Apps Script. You type it once into Wedstra's Owner Studio. Never ship it.

(If you change Code.gs later: Deploy > Manage deployments > Edit > Version: New.)

## Part C - push the code to GitHub (repo is already created)

11. In Terminal, in the project folder:
    ```
    git init
    git add .
    git commit -m "Wedstra v1.0.0"
    git branch -M main
    git remote add origin https://github.com/fellowsync/wedstra.git
    git push -u origin main
    ```
    Sign in to GitHub when asked.

## Part D - build the installers

12. Make the release:
    ```
    git tag v1.0.0
    git push --tags
    ```
    (Or on GitHub: Actions tab > "Build & Release" > Run workflow.)
13. Watch GitHub > Actions. ~5-10 minutes. A green check means it's done.
14. Your installers appear under GitHub > Releases:
    - Windows: `Wedstra Setup 1.0.0.exe`
    - Mac: `Wedstra 1.0.0.dmg`
15. Point your website Download buttons at the Releases page.

## Making installers downloadable by customers

Your repo is Private, so release files are private too. Pick ONE:
- Easiest: make the repo Public (Settings > General > Change visibility).
  Your real secrets are NOT in the repo (private.pem is ignored, OWNER_KEY lives only in Apps Script),
  so this is normal for an app like this. Auto-updates then "just work".
- Keep code private: upload the .exe and .dmg yourself (e.g. to wedstra.app), and share those links.
  (Auto-update from a private repo needs extra setup - ask if you want this.)

## Later: shipping an update

1. In `package.json`, raise `"version"` (e.g. 1.0.1).
2. `git add . && git commit -m "v1.0.1" && git push`
3. `git tag v1.0.1 && git push --tags`
Installed apps check Releases and update themselves. Data is never touched.

## Making activation codes to sell

- Standard: `npm run keygen -- --email buyer@mail.com`
- PRO:      `npm run keygen -- --email buyer@mail.com --premium`
- Your own owner code (never sell): `npm run keygen -- --email admin@wedstra.app --owner`

## Optional, later: remove the "unknown developer" warnings

Code signing (Windows cert, and Apple Developer account ~$99/yr for Mac) removes the
first-run security prompts and enables Mac auto-update. Not required to build or sell.
See the commented lines in `.github/workflows/release.yml`.
