/* Router settings. After any change, bump `version` here and CACHE in sw.js. */
window.ROUTER_CONFIG = {
  version: "0.2.0",

  // Paste the Apps Script web app URL here (ends in /exec).
  // Leave "" to try the app with everything kept on this phone only (demo mode).
  sheetApiUrl: "https://script.google.com/macros/s/AKfycbyzSXFXYKxqevvagy6JJO-nsnDcl6glc9CQvKIv23HDo0xcFG1pOvnEMUx5okr1fp-mtA/exec",

  // Optional: link to the Google Sheet, shown as "Open sheet" on the home screen.
  sheetUrl: "https://docs.google.com/spreadsheets/d/1f98HWeXn5qavwl3mIurOw3tlWfM-wFcXK9ECaSc1MVs/edit?gid=169647896#gid=169647896",

  // Business block. Ending the day after this time shows a reminder about personal stops.
  businessEnd: "14:30",

  // Warn (not block) when one day's miles are above this.
  maxDayMiles: 200,

  // Purposes she can pick for a stop. The app picks one automatically from the place.
  purposes: ["Start from home", "Pick up tech", "Client visit", "Drop off tech", "Supplies pickup", "Return home", "Other business"],

  placeTypes: ["Home", "Tech", "Client", "Other"]
};
