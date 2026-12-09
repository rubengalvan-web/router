/* Router — business mileage log for the 9am–2pm block.
   Start odometer → stops in order → end odometer. Days stay on the phone until the Google Sheet confirms them. */
(function () {
  "use strict";
  var C = window.ROUTER_CONFIG;
  var connected = !!C.sheetApiUrl;
  var app = document.getElementById("app");
  var toastEl = document.getElementById("toast");

  /* ---------- storage ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("router." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("router." + k, JSON.stringify(v)); } catch (e) { toast("This phone's storage is full or blocked.", "error"); } },
    del: function (k) { try { localStorage.removeItem("router." + k); } catch (e) { /* ignore */ } }
  };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function isoMinute(d) { return isoDate(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function fmtTime(d) { return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function fmtDate(iso, long) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString([], long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }); }
  function fmtOdo(n) { return Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 }); }
  function num(v) { var s = String(v || "").replace(/,/g, "").trim(); if (!/^\d+(\.\d)?$/.test(s)) return null; return Number(s); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function newId(prefix) {
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    return prefix + "-" + isoDate(new Date()).slice(2).replace(/-/g, "") + "-" + s;
  }
  function greeting() { var h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }

  /* Lucide icons (lucide.dev, ISC license), 1.75 stroke. */
  var ICONS = {
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    "arrow-up": '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    "arrow-down": '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    "circle-check": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "circle-alert": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    "cloud-upload": '<path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/>'
  };
  function icon(name) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
  }
  function toast(msg, kind) {
    kind = kind || "success";
    toastEl.className = "toast " + kind;
    toastEl.innerHTML = icon(kind === "error" ? "circle-alert" : kind === "info" ? "info" : "circle-check") + "<span>" + esc(msg) + "</span>";
    void toastEl.offsetWidth; toastEl.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }
  function alertBox(kind, text, title) {
    var ic = kind === "error" ? "circle-alert" : kind === "warning" ? "triangle-alert" : kind === "success" ? "circle-check" : "info";
    return '<div class="alert ' + kind + '" role="' + (kind === "error" ? "alert" : "status") + '">' + icon(ic) + "<div>" + (title ? "<strong>" + esc(title) + "</strong>" : "") + esc(text) + "</div></div>";
  }

  /* ---------- places ---------- */
  var DEFAULT_PURPOSE = { Home: "Return home", Tech: "Pick up tech", Client: "Client visit", Other: "Other business" };
  function places() { return store.get("places", []); }
  function savePlaces(list) { store.set("places", list); }
  function findPlace(name) { var n = String(name).toLowerCase(); return places().filter(function (p) { return p.name.toLowerCase() === n; })[0]; }
  function homePlace() { return places().filter(function (p) { return p.type === "Home"; })[0]; }
  function isHome(stop) { var p = findPlace(stop.name); return !!p && p.type === "Home"; }

  /* Purpose that fits this place at this point of the day. */
  function guessPurpose(place, stops) {
    if (place.type === "Home") return stops.length === 0 ? "Start from home" : "Return home";
    if (place.type === "Tech") {
      var picked = stops.some(function (s) { return s.purpose === "Pick up tech"; });
      var dropped = stops.some(function (s) { return s.purpose === "Drop off tech"; });
      return picked && !dropped ? "Drop off tech" : "Pick up tech";
    }
    return place.purpose || DEFAULT_PURPOSE[place.type] || "Client visit";
  }

  /* Most-used places first, so the usual ones are always one tap away. */
  function rankedPlaces() {
    var use = store.get("placeUse", {});
    var order = { Home: 0, Tech: 1, Client: 2, Other: 3 };
    return places().slice().sort(function (a, b) {
      return (order[a.type] - order[b.type]) || ((use[b.name] || 0) - (use[a.name] || 0)) || a.name.localeCompare(b.name);
    });
  }

  /* ---------- sync queue ---------- */
  var running = null;
  function queue() { return store.get("queue", []); }
  function saveQueue(q) { store.set("queue", q); }

  function post(payload) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    return fetch(C.sheetApiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },   // simple request: no CORS preflight
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(timer); });
  }

  function enqueue(item) {
    if (!connected) return;
    var q = queue();
    if (!q.some(function (x) { return x.id === item.id; })) { item.error = ""; q.push(item); saveQueue(q); }
    flush();
  }

  function flush() {
    if (!connected || running) return running || Promise.resolve();
    var pin = store.get("pin", "");
    var ids = queue().map(function (x) { return x.id; });
    function set(id, fn) { var q = queue(); q.forEach(function (x) { if (x.id === id) fn(x); }); saveQueue(q); }
    function next(i) {
      if (i >= ids.length) return Promise.resolve();
      var it = queue().filter(function (x) { return x.id === ids[i]; })[0];
      if (!it) return next(i + 1);
      var payload = Object.assign({ pin: pin, id: it.id, action: it.action }, it.data);
      return post(payload).then(function (res) {
        if (res && res.ok) {
          saveQueue(queue().filter(function (x) { return x.id !== it.id; }));
          markSent(it.id);
          return next(i + 1);
        }
        var msg = (res && res.error) || "The sheet did not answer.";
        if (res && res.code === "pin") msg = "The PIN no longer matches the sheet. Update it in Settings.";
        set(it.id, function (x) { x.error = msg; });
        if (res && (res.code === "pin" || res.code === "locked" || res.code === "sheet")) return;  // same answer for every item
        return next(i + 1);
      }, function () {
        ids.slice(i).forEach(function (id) { set(id, function (x) { x.error = "No connection. It will send when you're back online."; }); });
      });
    }
    running = next(0).then(done, done);
    function done() { running = null; paintSync(); paintHistory(); }
    paintSync();
    return running;
  }

  function markSent(id) {
    var h = store.get("history", []);
    h.forEach(function (d) { if (d.id === id) d.sent = true; });
    store.set("history", h);
  }

  function refreshFromSheet() {
    if (!connected || !store.get("pin", "")) return Promise.resolve();
    return post({ action: "init", pin: store.get("pin", "") }).then(function (res) {
      if (!res || !res.ok) return res;
      var waiting = queue().filter(function (x) { return x.action === "addPlace"; }).map(function (x) { return x.data.place; });
      var list = res.places.slice();
      waiting.forEach(function (p) { if (!list.some(function (x) { return x.name.toLowerCase() === p.name.toLowerCase(); })) list.push(p); });
      savePlaces(list);
      if (res.lastOdometer != null && (store.get("lastOdo", null) == null || res.lastOdometer > store.get("lastOdo", 0))) store.set("lastOdo", res.lastOdometer);
      return res;
    }).catch(function () { return null; });
  }

  /* ---------- screens ---------- */
  var ui = { screen: "home", sheet: null, newType: "Client" };

  function render() {
    var day = store.get("openDay", null);
    if (connected && !store.get("pin", "")) return renderPin();
    if (ui.screen === "settings") return renderSettings();
    if (ui.screen === "done") return renderDone();
    if (!day) return renderStart();
    if (ui.screen === "end") return renderEnd(day);
    renderDay(day);
  }

  /* header: logo + optional back, settings */
  function shell(opts, body, foot) {
    var left = opts.back
      ? '<button class="icon-btn" data-act="' + opts.back + '" aria-label="Back">' + icon("chevron-left") + '</button><span class="top-title">' + esc(opts.title || "") + "</span>"
      : '<img class="logo" src="assets/brand/router-logo-96.png" alt="Router">';
    var right = opts.noSettings ? "" : '<button class="icon-btn" data-act="settings" aria-label="Settings">' + icon("settings") + "</button>";
    app.innerHTML =
      '<header class="top"><div class="top-left">' + left + "</div>" + right + "</header>" +
      '<main class="main">' + (connected ? "" : alertBox("info", "Days are kept on this phone only. Add the sheet link in config.js to connect.", "Demo mode")) +
      body + '<div id="sync-area"></div></main>' +
      (foot ? '<footer class="foot">' + foot + "</footer>" : "") +
      (ui.sheet ? '<div class="scrim" data-act="close-sheet"></div><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="grabber"></div>' + ui.sheet + "</section>" : "");
    paintSync();
  }

  function numericField(id, placeholder, invalid) {
    return '<div class="numeric' + (invalid ? " invalid" : "") + '"><input id="' + id + '" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="' + esc(placeholder) + '" aria-describedby="' + id + '-hint"><span class="unit">mi</span></div>';
  }

  function renderPin() {
    shell({ noSettings: true },
      '<div class="greeting"><h1>Connect your sheet</h1><p class="lead">Enter your PIN once on this phone. It links Router to your Google Sheet.</p></div>' +
      '<div class="card"><label class="lbl first" for="pin">PIN</label>' +
      '<div class="numeric"><input id="pin" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="••••" aria-label="PIN"></div>' +
      '<div id="pin-err"></div></div>',
      '<button class="btn primary" data-act="pin">Connect</button>');
  }

  function renderStart() {
    var last = store.get("lastOdo", null);
    var body =
      '<div class="greeting"><h1>' + esc(greeting()) + '</h1><p class="lead">' + esc(fmtDate(isoDate(new Date()), true)) + "</p></div>" +
      '<div class="card"><label class="lbl first" for="odo">Odometer reading</label>' +
      numericField("odo", last != null ? fmtOdo(last) : "48,215") +
      '<p class="hint" id="odo-hint">' + (last != null ? "Last reading " + esc(fmtOdo(last)) + " mi" : "Read it off the dashboard before you drive.") + "</p>" +
      '<div id="odo-err"></div></div>' +
      '<div id="history"></div>';
    shell({}, body, '<button class="btn primary" data-act="start">Start my day</button>');
    paintHistory();
  }

  function paintHistory() {
    var el = document.getElementById("history"); if (!el) return;
    var hist = store.get("history", []).slice(0, 5);
    if (!hist.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<h2 class="sec">Recent days</h2><ul class="list">' + hist.map(function (d) {
      var tag = !connected ? "" : d.sent
        ? '<span class="tag success">' + icon("check") + "In sheet</span>"
        : '<span class="tag warning">' + icon("cloud-upload") + "Sending</span>";
      return "<li><div><strong>" + esc(fmtDate(d.date)) + " · " + esc(fmtOdo(d.miles)) + " mi</strong><small>" + esc(d.route) + "</small></div>" + tag + "</li>";
    }).join("") + "</ul>";
  }

  function renderDay(day) {
    var started = new Date(day.startAt);
    var stale = day.date !== isoDate(new Date());
    var n = 0;
    var stops = day.stops.map(function (s, i) {
      var home = isHome(s); if (!home) n++;
      return '<li class="tl-item' + (home ? " home" : "") + '"><span class="tl-dot" aria-hidden="true">' + (home ? icon("house") : n) + "</span>" +
        '<div class="tl-body"><div class="tl-text"><strong>' + esc(s.name) + "</strong>" +
        '<select class="purpose" data-i="' + i + '" aria-label="Purpose for ' + esc(s.name) + '">' +
        C.purposes.map(function (p) { return "<option" + (p === s.purpose ? " selected" : "") + ">" + esc(p) + "</option>"; }).join("") +
        "</select></div>" +
        '<div class="tl-acts">' +
        '<button class="icon-btn" data-act="up" data-i="' + i + '" aria-label="Move ' + esc(s.name) + ' up"' + (i === 0 ? " disabled" : "") + ">" + icon("arrow-up") + "</button>" +
        '<button class="icon-btn" data-act="down" data-i="' + i + '" aria-label="Move ' + esc(s.name) + ' down"' + (i === day.stops.length - 1 ? " disabled" : "") + ">" + icon("arrow-down") + "</button>" +
        '<button class="icon-btn" data-act="remove" data-i="' + i + '" aria-label="Remove ' + esc(s.name) + '">' + icon("x") + "</button></div></div></li>";
    }).join("");

    var chips = rankedPlaces().map(function (p) {
      return '<button class="place" data-act="pick" data-name="' + esc(p.name) + '">' + icon(p.type === "Home" ? "house" : "map-pin") + esc(p.name) + "</button>";
    }).join("") + '<button class="place add" data-act="new-place-sheet">' + icon("plus") + "New place</button>";

    var body =
      (stale ? alertBox("warning", "Enter the end reading from that day, or your best reading now, and add a note.", "This day started " + fmtDate(day.date) + " and was never ended") : "") +
      '<div class="card day-meta" style="margin-top:' + (stale ? "12px" : "0") + '"><div><small>Started</small><strong>' + esc(fmtTime(started)) + '</strong></div><div><small>Odometer</small><strong>' + esc(fmtOdo(day.odoStart)) + " mi</strong></div></div>" +
      '<h2 class="sec">Route</h2>' +
      (day.stops.length ? '<ol class="timeline">' + stops + "</ol>"
        : '<div class="card empty"><p>No stops yet. Tap a place below each time you arrive.</p></div>') +
      '<h2 class="sec">Add a stop</h2><div class="places">' + chips + "</div>" +
      '<p class="center" style="margin-top:32px"><button class="btn danger" data-act="cancel-day">Cancel this day</button></p>';
    shell({}, body, '<button class="btn primary" data-act="to-end">End day</button>');
  }

  function newPlaceSheet() {
    return '<div class="sheet-head"><h2 id="sheet-title">New place</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">' + icon("x") + "</button></div>" +
      '<label class="lbl first" for="np-name">Name</label><input id="np-name" class="input" placeholder="Smith family (Bella)" autocomplete="off" enterkeyhint="next">' +
      '<label class="lbl" for="np-addr">Address</label><input id="np-addr" class="input" placeholder="Street, city" autocomplete="off" enterkeyhint="done">' +
      '<span class="lbl" id="np-type-lbl">Type</span><div class="seg" role="group" aria-labelledby="np-type-lbl">' +
      C.placeTypes.map(function (t) { return '<button type="button" data-act="np-type" data-type="' + t + '" aria-pressed="' + (t === ui.newType) + '">' + (t === "Tech" ? "Tech pickup" : t) + "</button>"; }).join("") + "</div>" +
      '<div id="np-err"></div>' +
      '<button class="btn primary wide" data-act="new-place">Save and add stop</button>';
  }

  function renderEnd(day) {
    var home = homePlace();
    var last = day.stops[day.stops.length - 1];
    var endsHome = last && home && last.name === home.name;
    var stale = day.date !== isoDate(new Date());
    var body =
      '<div class="card summary" aria-live="polite"><div class="label">Business miles</div><div class="big" id="miles">—<span>mi</span></div>' +
      '<div class="range" id="range">' + esc(fmtOdo(day.odoStart)) + " → —</div></div>" +
      '<div class="card"><label class="lbl first" for="odo-end">Ending odometer</label>' +
      numericField("odo-end", fmtOdo(day.odoStart)) +
      '<p class="hint" id="odo-end-hint">Started at ' + esc(fmtOdo(day.odoStart)) + " mi</p>" +
      '<div id="end-warn"></div>' +
      (home && !endsHome ? '<label class="check"><input type="checkbox" id="add-home" checked> Ended at ' + esc(home.name) + "</label>" : "") +
      '<label class="lbl" for="note">Notes ' + (stale ? "(required)" : "(optional)") + "</label>" +
      '<textarea id="note" class="input" rows="2" placeholder="Detour, road closure, anything unusual">' + esc(day.note || "") + "</textarea>" +
      '<div id="end-err"></div></div>' +
      '<h2 class="sec">Route</h2><div class="card"><p class="route-line">' + esc(routeText(day.stops) || "No stops yet") + "</p></div>";
    shell({ back: "back", title: "End day" }, body, '<button class="btn primary" data-act="save">Save day</button>');
    document.getElementById("odo-end").addEventListener("input", function () { paintEndCheck(day); });
  }

  function routeText(stops) { return stops.map(function (s) { return s.name; }).join(" → "); }

  function endCheck(day) {
    var v = num((document.getElementById("odo-end") || {}).value);
    var out = { value: v, miles: null, warns: [], error: "" };
    if (v == null) return out;
    out.miles = round1(v - day.odoStart);
    if (out.miles < 0) out.error = "The ending reading is lower than the start (" + fmtOdo(day.odoStart) + " mi). Check the number.";
    else if (out.miles === 0) out.warns.push("0 miles today. Is that right?");
    else if (out.miles > C.maxDayMiles) out.warns.push(fmtOdo(out.miles) + " miles is more than usual. Check the reading.");
    var now = new Date(), be = C.businessEnd.split(":");
    if (day.date === isoDate(now) && (now.getHours() * 60 + now.getMinutes()) > (+be[0] * 60 + +be[1])) {
      out.warns.push("It's past business hours. If you made a personal stop, add a note or use the reading from when business driving ended.");
    }
    return out;
  }

  function paintEndCheck(day) {
    var r = endCheck(day);
    var big = document.getElementById("miles");
    big.innerHTML = (r.miles == null ? "—" : esc(fmtOdo(r.miles))) + "<span>mi</span>";
    big.className = "big" + (r.error ? " bad" : "");
    document.getElementById("range").textContent = fmtOdo(day.odoStart) + " → " + (r.value == null ? "—" : fmtOdo(r.value));
    document.querySelector(".numeric").classList.toggle("invalid", !!r.error);
    document.getElementById("end-warn").innerHTML = r.error ? alertBox("error", r.error) : r.warns.map(function (w) { return alertBox("warning", w); }).join("");
  }

  function renderDone() {
    var d = store.get("history", [])[0];
    var body = '<div class="card done"><div class="done-icon">' + icon("check") + '</div><h1>Day saved</h1>' +
      (d ? '<p class="muted" style="margin:0">' + esc(fmtDate(d.date, true)) + '</p><div class="big">' + esc(fmtOdo(d.miles)) + "<span>business mi</span></div>" +
        '<p class="hint" style="margin-top:4px">' + esc(fmtOdo(d.odoStart)) + " → " + esc(fmtOdo(d.odoEnd)) + " mi</p>" +
        '<p class="route-line">' + esc(d.route) + "</p>" : "") + "</div>";
    shell({}, body, '<button class="btn primary" data-act="home">Done</button>');
  }

  function renderSettings() {
    var pending = connected ? queue().length : 0;
    var body =
      '<h2 class="sec" style="margin-top:8px">Google Sheet</h2><ul class="list">' +
      "<li><div><strong>Status</strong></div>" + (connected
        ? '<span class="status ok">' + icon("circle-check") + "Connected</span>"
        : '<span class="status demo">' + icon("info") + "Demo mode</span>") + "</li>" +
      (pending ? "<li><div><strong>Waiting to send</strong><small>" + pending + (pending === 1 ? " item" : " items") + '</small></div><button class="btn secondary sm" data-act="retry">' + icon("refresh-cw") + "Retry</button></li>" : "") +
      (C.sheetUrl ? '<li><div><strong>Open the sheet</strong><small>Daily log, stops and yearly summary</small></div><a class="icon-btn" href="' + esc(C.sheetUrl) + '" target="_blank" rel="noopener" aria-label="Open the Google Sheet">' + icon("external-link") + "</a></li>" : "") +
      (connected ? '<li><div><strong>PIN</strong><small>Stored on this phone</small></div><button class="btn tertiary sm" data-act="forget-pin">Change</button></li>' : "") +
      "</ul>" +
      '<h2 class="sec">Saved places</h2><ul class="list">' +
      "<li><div><strong>" + places().length + " places</strong><small>Edit names and addresses in the Places tab of the sheet</small></div>" +
      (connected ? '<button class="btn secondary sm" data-act="refresh">' + icon("refresh-cw") + "Refresh</button>" : "") + "</li></ul>" +
      '<h2 class="sec">Business hours</h2><ul class="list">' +
      '<li><div><strong>Reminder after</strong><small>Ending later asks about personal stops</small></div><span class="val">' + esc(fmtClock(C.businessEnd)) + "</span></li></ul>" +
      '<h2 class="sec">About</h2><ul class="list"><li><div><strong>Router</strong><small>Business mileage log</small></div><span class="val">v' + esc(C.version) + "</span></li></ul>";
    shell({ back: "settings-back", title: "Settings", noSettings: true }, body, "");
  }
  function fmtClock(hhmm) { var p = hhmm.split(":"), d = new Date(); d.setHours(+p[0], +p[1], 0, 0); return fmtTime(d); }

  function paintSync() {
    var el = document.getElementById("sync-area");
    if (!el || !connected) return;
    var q = queue();
    if (!q.length) { el.innerHTML = ""; return; }
    var days = q.filter(function (x) { return x.action === "saveDay"; }).length;
    var err = q.filter(function (x) { return x.error; })[0];
    var title = (days ? days + (days === 1 ? " day" : " days") : q.length + (q.length === 1 ? " item" : " items")) + " not in the sheet yet";
    var kind = running ? "info" : err ? "warning" : "info";
    el.innerHTML = '<div class="alert ' + kind + '" role="status">' + (running ? '<span class="spinner" aria-hidden="true"></span>' : icon(err ? "triangle-alert" : "cloud-upload")) +
      "<div><strong>" + esc(title) + "</strong>" + esc(running ? "Sending…" : (err ? err.error : "Waiting to send.")) +
      (running ? "" : '<br><button class="linkish" data-act="retry">Retry now</button>') + "</div></div>";
  }

  /* ---------- actions ---------- */
  function startDay() {
    var inp = document.getElementById("odo"), err = document.getElementById("odo-err");
    var v = num(inp.value);
    if (v == null) { err.innerHTML = alertBox("error", "Type the odometer reading, numbers only."); inp.focus(); return; }
    var last = store.get("lastOdo", null);
    if (last != null && v < last && !startDay.confirmed) {
      err.innerHTML = alertBox("warning", "That's lower than the last reading (" + fmtOdo(last) + " mi). Tap Start my day again if it's right.");
      startDay.confirmed = true; return;
    }
    startDay.confirmed = false;
    var now = new Date(), home = homePlace();
    var day = { id: newId("D"), date: isoDate(now), startAt: now.toISOString(), odoStart: v, stops: [] };
    if (home) day.stops.push({ name: home.name, address: home.address, purpose: "Start from home" });
    store.set("openDay", day);
    ui.screen = "day"; render();
    toast("Day started at " + fmtTime(now));
  }

  function addStop(place) {
    var day = store.get("openDay", null); if (!day) return;
    day.stops.push({ name: place.name, address: place.address || "", purpose: guessPurpose(place, day.stops) });
    store.set("openDay", day);
    var use = store.get("placeUse", {}); use[place.name] = (use[place.name] || 0) + 1; store.set("placeUse", use);
    ui.sheet = null; render();
    toast("Added " + place.name);
  }

  function newPlace() {
    var name = document.getElementById("np-name").value.trim();
    var addr = document.getElementById("np-addr").value.trim();
    var err = document.getElementById("np-err");
    if (!name) { err.innerHTML = alertBox("error", "Give the place a name."); return; }
    if (!addr) { err.innerHTML = alertBox("error", "Add the address. Your mileage log needs where you went."); return; }
    var existing = findPlace(name);
    if (existing) { addStop(existing); return; }
    var p = { name: name, type: ui.newType, address: addr, purpose: DEFAULT_PURPOSE[ui.newType] };
    var list = places(); list.push(p); savePlaces(list);
    enqueue({ id: newId("P"), action: "addPlace", data: { place: p } });
    addStop(p);
  }

  function saveDay() {
    var day = store.get("openDay", null); if (!day) return;
    var r = endCheck(day), err = document.getElementById("end-err");
    var note = document.getElementById("note").value.trim();
    function fail(m, kind) { err.innerHTML = alertBox(kind || "error", m); err.scrollIntoView({ block: "center", behavior: "smooth" }); }
    if (r.miles == null) return fail("Type the ending odometer reading.");
    if (r.error) return fail(r.error);
    var stale = day.date !== isoDate(new Date());
    if (stale && !note) return fail("Add a note: this day is being ended late.");
    var stops = day.stops.slice();
    var addHome = document.getElementById("add-home");
    if (addHome && addHome.checked) { var h = homePlace(); stops.push({ name: h.name, address: h.address, purpose: "Return home" }); }
    if (!stops.some(function (s) { return !isHome(s); })) return fail("Add at least one place you drove to for business.");
    if (r.warns.length && !saveDay.confirmed) { saveDay.confirmed = true; return fail("Check the note above, then tap Save day again.", "warning"); }
    saveDay.confirmed = false;

    var now = new Date();
    var odoEnd = r.value;
    var rec = {
      id: day.id, date: day.date,
      start: isoMinute(new Date(day.startAt)), end: stale ? "" : isoMinute(now),   // late end: real end time unknown
      odoStart: day.odoStart, odoEnd: odoEnd, miles: r.miles,
      route: routeText(stops), note: (stale ? "Ended late (" + isoMinute(now) + "). " : "") + note
    };
    var hist = store.get("history", []);
    hist.unshift({ id: rec.id, date: rec.date, miles: rec.miles, odoStart: rec.odoStart, odoEnd: rec.odoEnd, route: rec.route, sent: !connected });
    store.set("history", hist.slice(0, 60));
    store.set("lastOdo", odoEnd);
    store.del("openDay");
    enqueue({ id: rec.id, action: "saveDay", data: { day: rec, stops: stops.map(function (s) { return { name: s.name, address: s.address, purpose: s.purpose }; }) } });
    ui.screen = "done"; render();
  }

  /* ---------- events ---------- */
  app.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.dataset.act, day = store.get("openDay", null), i = +b.dataset.i;
    switch (act) {
      case "pin": {
        var pin = document.getElementById("pin").value.trim();
        if (!pin) return;
        b.disabled = true; b.innerHTML = '<span class="spinner" aria-hidden="true"></span>Connecting…';
        store.set("pin", pin);
        refreshFromSheet().then(function (res) {
          if (res && res.ok) { render(); toast("Connected to your sheet"); return; }
          store.del("pin"); render();
          document.getElementById("pin-err").innerHTML = alertBox("error", (res && res.error) || "Couldn't reach the sheet. Check your connection and try again.");
        });
        return;
      }
      case "forget-pin": store.del("pin"); ui.screen = "home"; render(); return;
      case "settings": ui.prev = ui.screen; ui.screen = "settings"; ui.sheet = null; render(); return;
      case "settings-back": ui.screen = ui.prev && ui.prev !== "settings" ? ui.prev : "home"; render(); return;
      case "refresh":
        b.disabled = true; b.innerHTML = '<span class="spinner" aria-hidden="true"></span>Refreshing';
        refreshFromSheet().then(function (res) { render(); toast(res && res.ok ? "Places updated" : "Couldn't reach the sheet", res && res.ok ? "success" : "error"); });
        return;
      case "start": return startDay();
      case "new-place-sheet": ui.newType = "Client"; ui.sheet = newPlaceSheet(); render(); document.getElementById("np-name").focus(); return;
      case "np-type":
        ui.newType = b.dataset.type;
        app.querySelectorAll("[data-act=np-type]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        return;
      case "close-sheet": ui.sheet = null; render(); return;
      case "pick": { var p = findPlace(b.dataset.name); if (p) addStop(p); return; }
      case "new-place": return newPlace();
      case "up": case "down": {
        var j = act === "up" ? i - 1 : i + 1;
        var t = day.stops[i]; day.stops[i] = day.stops[j]; day.stops[j] = t;
        store.set("openDay", day); render(); return;
      }
      case "remove": { var gone = day.stops.splice(i, 1)[0]; store.set("openDay", day); render(); toast("Removed " + gone.name, "info"); return; }
      case "cancel-day":
        if (confirmTwice(b, "Tap again to cancel the day")) { store.del("openDay"); ui.screen = "home"; render(); toast("Day canceled", "info"); }
        return;
      case "to-end": ui.screen = "end"; saveDay.confirmed = false; render(); return;
      case "back": ui.screen = "day"; render(); return;
      case "save": return saveDay();
      case "home": ui.screen = "home"; render(); return;
      case "retry": flush(); return;
    }
  });

  app.addEventListener("change", function (e) {
    if (e.target.classList.contains("purpose")) {
      var day = store.get("openDay", null); if (!day) return;
      day.stops[+e.target.dataset.i].purpose = e.target.value; store.set("openDay", day);
    }
  });

  app.addEventListener("input", function (e) {
    if (e.target.id === "odo") { startDay.confirmed = false; document.getElementById("odo-err").innerHTML = ""; }
    if (e.target.id === "odo-end" || e.target.id === "note") saveDay.confirmed = false;
  });

  /* A destructive tap needs a second tap within 3 s (no browser dialogs). */
  function confirmTwice(btn, label) {
    if (btn.dataset.armed) return true;
    var old = btn.textContent; btn.dataset.armed = "1"; btn.textContent = label; btn.classList.add("armed");
    setTimeout(function () { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove("armed"); } }, 3000);
    return false;
  }

  /* ---------- start ---------- */
  if (store.get("openDay", null)) ui.screen = "day";
  render();
  if (connected) {
    refreshFromSheet().then(function () {
      var a = document.activeElement;
      if (!ui.sheet && ui.screen !== "end" && ui.screen !== "settings" && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
    });
    flush();
    window.addEventListener("online", flush);
    setInterval(function () { if (queue().length) flush(); }, 60000);
  }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
})();
