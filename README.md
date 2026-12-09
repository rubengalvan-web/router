# Router (MVP)

Router is a phone app for logging business mileage during the 9am–2pm business block of a mobile veterinary practice. She types the odometer at the start, taps each stop in order, and types the odometer at the end. Each finished day goes straight into a Google Sheet she owns.

- **Start my day:** odometer reading. Home is added as the first stop.
- **Active day:** a route timeline. Saved places (Home, Tech pickup, past clients) are one tap, most-used first. A new client is typed once and saved to the sheet's Places tab. The purpose is filled in automatically: the second Tech pickup stop becomes "Drop off tech".
- **End day:** ending odometer, with a large live mileage summary. Warns about a reading lower than the start, 0 miles, more than 200 miles, or ending after 2:30pm. "Ended at Home" adds the last stop.
- **Completed day:** confirmation with business miles and the route.
- **Settings:** sheet status, PIN, saved places refresh, version.
- **Forgot to end a day:** Router reopens that day and asks for a note. The end time is left blank rather than guessed.
- **No signal:** a finished day waits on the phone and sends itself when there's internet.

No photos, maps or Google API keys. Requirements: the "Router MVP Requirements" doc. Design: the ROUTER frontend design system brief (tokens in `css/styles.css`).

## Folder layout

```
Router/
  router/                          ← this repo (GitHub Pages)
    assets/brand/router-logo.png   ← ROUTER logo (full size); router-logo-96.png is used in the header
    assets/brand/router-app-tile.png ← app tile; assets/icons/* are made from it
  apps-script/Router_AppsScript.gs ← holds the PIN: keep it OUT of the repo
  Router_Sheet.xlsx                ← import into Google Sheets
```

## Setup (about 15 minutes, once)

### 1. Google Sheet
1. In Google Drive: **New → File upload → `Router_Sheet.xlsx`**, open it and choose **File → Save as Google Sheets**. Work in the Google Sheets copy from here on (name it "Router").
2. **File → Settings:** Locale United States, Time zone (GMT-07:00) Phoenix.
3. Delete the grey **SAMPLE** rows in **Daily Log** (rows 2–3) and **Stops** (rows 2–12).
4. In **Places**, type the real Home and Tech pickup addresses.
5. In **Settings**, type the Jan 1 odometer reading in E2 if you have it.

### 2. Apps Script (the connection)
1. In the Google Sheet: **Extensions → Apps Script**. Delete what's in `Code.gs` and paste all of `apps-script/Router_AppsScript.gs`.
2. Change `var PIN = "0000";` to her PIN. Save.
3. **Deploy → New deployment → Web app.** Execute as: **Me**. Who has access: **Anyone**. Authorize (Advanced → Go to … → Allow).
4. Copy the URL that ends in `/exec`. Open it in a browser once: it should say the connection works.

### 3. App on GitHub Pages
1. Paste the `/exec` URL into `js/config.js` → `sheetApiUrl`. Optionally paste the Sheet's link into `sheetUrl`.
2. **GitHub Desktop → File → Add Local Repository →** choose this `router` folder → "create a repository" → **Publish repository**. (GitHub Pages on a free plan needs the repo public; nothing private is in it.)
3. On github.com: **Settings → Pages → Deploy from a branch → main → / (root)**. After a minute Router is at `https://<your-user>.github.io/router/`.
4. On her iPhone: open the link in **Safari → Share → Add to Home Screen**, open Router, and type the PIN once.

## Releasing a change
Edit, then bump `version` in `js/config.js` **and** `CACHE` in `sw.js` (same number). Commit and push in GitHub Desktop. The phone picks it up next time Router opens online.

After changing the Apps Script: **Deploy → Manage deployments → Edit → Version: New version** so the URL stays the same.

## Try it without the sheet
Leave `sheetApiUrl` empty: Router runs in demo mode and keeps everything on the phone. Locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Privacy
The repo is public on GitHub Pages, so it holds no client names, addresses or PIN. Those live only in her Google Sheet and on her phone. The PIN is checked by the Apps Script; anyone without it gets "Wrong PIN".

## Google Sheet tabs
- **Daily Log** (one row per day): Day ID, Date, Start time, End time, Odometer start, Odometer end, Business miles (formula), Route, Stops, Note, Saved at (Google's server time), Rate ($/mile) (formula), Deduction ($) (formula).
- **Stops** (one row per stop): Day ID, Date, Stop #, Place, Address, Purpose.
- **Places**: Name, Type (Home, Tech, Client, Other), Address, Default purpose.
- **Settings**: IRS rates by effective date (70¢ 2025, 72.5¢ from 1/1/2026, 76¢ from 7/1/2026) and odometer on Jan 1 / Dec 31 per year. Add the 2027 rate when the IRS announces it.
- **Summary**: pick a year; days, business miles and deduction per month, total miles driven and business share.

Router checks the header row of Daily Log, Stops and Places before writing. Rename or move a column and saving stops with a message naming the column.

## Credits
Icons: [Lucide](https://lucide.dev) (ISC license). Font: [Manrope](https://fonts.google.com/specimen/Manrope) (Google Fonts).
