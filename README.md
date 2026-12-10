# Router (v0.3.1)

Router is a phone app for logging business mileage for a mobile vet who works as a 1099 contractor. It records the odometer at the start and end of the business day and what the day included. Where she went (client addresses) is in her employer's trip records; Router is the complementary record that proves the miles. Each finished day goes into a Google Sheet she owns.

- **Start my day:** a greeting with her name (`userName` in `js/config.js`), then the odometer reading, one tap. A wrong number can be fixed with the pencil on the next screen.
- **End day:** end odometer (read when she gets home from the last client), the time it was read, and checkboxes: Picked up tech, Dropped off tech, Client visits (with a count), Supplies or pharmacy run, Other business (with an optional description). One tap saves.
- **Forgot to start?** "Log a whole day" takes a date and both readings.
- **A day left open:** next time Router opens it offers to finish that day or discard it. Nothing is blocked.
- **Only two things stop a save:** an end reading lower than the start, and no activity ticked. Over 200 miles shows a warning but still saves.
- **No signal:** a finished day waits on the phone and sends itself when there's internet.

Requirements: the "Router MVP Requirements" doc. Design: the ROUTER frontend design system brief (tokens in `css/styles.css`).

## Folder layout

```
Router/
  router/                            ← this repo (GitHub Pages)
    assets/brand/router-logo.png     ← ROUTER logo; router-logo-96.png is used in the header
    assets/brand/router-app-tile.png ← app tile; assets/icons/* are made from it
  apps-script/Router_AppsScript.gs   ← holds the PIN: keep it OUT of the repo
  Router_Sheet.xlsx                  ← sample Sheet for a fresh setup
```

## Upgrading from v0.2 (Sheet already set up)

1. **Apps Script:** in the Google Sheet, Extensions → Apps Script. Replace everything in `Code.gs` with `apps-script/Router_AppsScript.gs`. Check the `PIN` line still has her PIN. Save.
2. **Upgrade the Sheet:** in the function menu at the top of the editor pick **upgradeToV3**, click **Run**, and allow access if asked. Daily Log gets the new columns; rows already logged are kept.
3. **Redeploy:** Deploy → Manage deployments → pencil (Edit) → Version: **New version** → Deploy. The /exec link stays the same.
4. **Push the app:** in GitHub Desktop commit ("Router v0.3.0") and Push origin. Her phone updates the next time Router opens online.
5. The **Stops** and **Places** tabs are no longer used. Delete them when you like.

## Fresh setup

1. Upload `Router_Sheet.xlsx` to Google Drive, open it, File → Save as Google Sheets. File → Settings: Locale United States, Time zone (GMT-07:00) Phoenix. Delete the grey SAMPLE rows.
2. Extensions → Apps Script: paste `Router_AppsScript.gs`, set the PIN, save. Deploy → New deployment → Web app, Execute as **Me**, access **Anyone**. Copy the /exec link.
3. Paste the link into `js/config.js` → `sheetApiUrl` (and the Sheet's link into `sheetUrl`).
4. GitHub Desktop → Add Local Repository → this folder → Publish (public). On github.com: Settings → Pages → main / root. The app is at `https://<user>.github.io/router/`.
5. On her iPhone: open the link in Safari → Share → Add to Home Screen. Open Router and type the PIN once.

## Releasing a change
Bump `version` in `js/config.js` and `CACHE` in `sw.js` to the same number, commit and push in GitHub Desktop. After changing the Apps Script: Deploy → Manage deployments → Edit → New version.

## Google Sheet tabs
- **Daily Log** (one row per day): Day ID, Date, Start time, End time, Odometer start, Odometer end, Business miles (formula), Activities, Tech pickup, Tech drop-off, Client visits, Supplies run, Other, Note, Saved at (Google's server time), Rate ($/mile) (formula), Deduction ($) (formula). Start and End time are blank for a day entered later or finished late; the Note says so.
- **Settings**: IRS rates by effective date (70¢ 2025, 72.5¢ from 1/1/2026, 76¢ from 7/1/2026) and the odometer on Jan 1 / Dec 31 per year. Add the 2027 rate when the IRS announces it.
- **Summary**: pick a year; days, business miles, client visits and deduction per month, total miles driven and business share.

## Records to keep
Router's log plus the employer's trip records (with addresses) for the same dates make the full mileage record. Keep both with the tax files. Read the end odometer when she gets home from the last client, so personal driving afterwards isn't counted.

## Privacy
The repo is public on GitHub Pages and holds no client data or PIN. The PIN is checked by the Apps Script; anyone without it gets "Wrong PIN".

## Credits
Icons: [Lucide](https://lucide.dev) (ISC license). Font: [Manrope](https://fonts.google.com/specimen/Manrope) (Google Fonts).
