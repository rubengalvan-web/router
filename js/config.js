/* Router settings. After any change, bump `version` here and CACHE in sw.js. */
window.ROUTER_CONFIG = {
  version: "0.3.1",

  // First name shown in the greeting ("Good morning, Brittany"). Leave "" for no name.
  userName: "Brittany",

  // Paste the Apps Script web app URL here (ends in /exec).
  // Leave "" to try the app with everything kept on this phone only (demo mode).
  sheetApiUrl: "https://script.google.com/macros/s/AKfycbyzSXFXYKxqevvagy6JJO-nsnDcl6glc9CQvKIv23HDo0xcFG1pOvnEMUx5okr1fp-mtA/exec",

  // Optional: link to the Google Sheet, shown as "Open the sheet" in Settings.
  sheetUrl: "https://docs.google.com/spreadsheets/d/1f98HWeXn5qavwl3mIurOw3tlWfM-wFcXK9ECaSc1MVs/edit?gid=169647896#gid=169647896",

  // Warn (never block) when one day's miles are above this.
  maxDayMiles: 200
};
