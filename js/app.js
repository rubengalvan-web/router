/* Router — business mileage log for a mobile vet (1099 contractor).
   Morning: start odometer. End of day: end odometer + tick what the day included.
   Where she went is in her employer's trip records; Router proves the miles.
   Days stay on the phone until the Google Sheet confirms them. */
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
  function hhmm(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function fmtTime(d) { return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function fmtDate(iso, long) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString([], long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }); }
  function fmtOdo(n) { return Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 }); }
  /* Forgiving: "48,215", "48 215", "48215 mi", "48215.25" all work. */
  function num(v) {
    var s = String(v || "").toLowerCase().replace(/miles?|mi/g, "").replace(/[,\s]/g, "");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    return Math.round(Number(s) * 10) / 10;
  }
  function round1(n) { return Math.round(n * 10) / 10; }
  function today() { return isoDate(new Date()); }
  function newId(prefix) {
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    return prefix + "-" + today().slice(2).replace(/-/g, "") + "-" + s;
  }
  function greeting() { var h = new Date().getHours(), g = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; return C.userName ? g + ", " + C.userName : g; }

  /* Lucide icons (lucide.dev, ISC license), 1.75 stroke. */
  var ICONS = {
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    "circle-check": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "circle-alert": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    "cloud-upload": '<path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/>',
    "calendar-plus": '<path d="M16 19h6"/><path d="M16 2v4"/><path d="M19 16v6"/><path d="M21 12.598V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.5"/><path d="M3 10h18"/><path d="M8 2v4"/>'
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

  /* ---------- activities ---------- */
  var ACTS = [
    { key: "techPickup", label: "Picked up tech" },
    { key: "techDropoff", label: "Dropped off tech" },
    { key: "clients", label: "Client visits", count: true },
    { key: "supplies", label: "Supplies or pharmacy run" },
    { key: "other", label: "Other business", text: true }
  ];
  function activitiesText(a) {
    var out = [];
    if (a.techPickup) out.push("Picked up tech");
    if (a.clients) out.push(a.clients + (a.clients === 1 ? " client visit" : " client visits"));
    if (a.techDropoff) out.push("Dropped off tech");
    if (a.supplies) out.push("Supplies run");
    if (a.other) out.push("Other" + (a.otherText ? ": " + a.otherText : ""));
    return out.join(" · ");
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
      if (res && res.ok && res.lastOdometer != null) store.set("lastOdo", res.lastOdometer);
      return res;
    }).catch(function () { return null; });
  }

  /* ---------- screens ---------- */
  // screen: home | end | full | done | settings
  var ui = { screen: "home", sheet: null, form: null };

  function render() {
    var day = store.get("openDay", null);
    if (connected && !store.get("pin", "")) return renderPin();
    if (ui.screen === "settings") return renderSettings();
    if (ui.screen === "done") return renderDone();
    if (ui.screen === "full") return renderLog(null);
    if (ui.screen === "end" && day) return renderLog(day);
    if (day) return renderDay(day);
    renderStart();
  }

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

  function numericField(id, placeholder, value) {
    return '<div class="numeric" data-for="' + id + '"><input id="' + id + '" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="' + esc(placeholder) + '" value="' + esc(value == null ? "" : value) + '"><span class="unit">mi</span></div>';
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
      '<div class="greeting"><h1>' + esc(greeting()) + '</h1><p class="lead">' + esc(fmtDate(today(), true)) + "</p></div>" +
      '<div class="card"><label class="lbl first" for="odo">Odometer now</label>' +
      numericField("odo", last != null ? fmtOdo(last) : "48,215") +
      '<p class="hint">' + (last != null ? "Last reading " + esc(fmtOdo(last)) + " mi" : "Read it off the dashboard before your first drive.") + "</p>" +
      '<div id="odo-err"></div></div>' +
      '<p class="center" style="margin-top:12px"><button class="btn tertiary sm" data-act="full">' + icon("calendar-plus") + "Forgot this morning? Log a whole day</button></p>" +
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
      return "<li><div><strong>" + esc(fmtDate(d.date)) + " · " + esc(fmtOdo(d.miles)) + " mi</strong><small>" + esc(d.activities || d.route || "") + "</small></div>" + tag + "</li>";
    }).join("") + "</ul>";
  }

  function renderDay(day) {
    var stale = day.date !== today();
    var started = new Date(day.startAt);
    var meta =
      '<div class="card day-meta"><div><small>Started</small><strong>' + esc(fmtTime(started)) + "</strong></div>" +
      '<div><small>Odometer</small><strong>' + esc(fmtOdo(day.odoStart)) + ' mi</strong></div>' +
      '<button class="icon-btn" data-act="edit-start" aria-label="Fix the start reading">' + icon("pencil") + "</button></div>";
    if (stale) {
      shell({},
        '<div class="greeting"><h1>Finish ' + esc(fmtDate(day.date)) + '</h1><p class="lead">That day was started but never ended. Add the end reading from that day to save it, or discard it.</p></div>' +
        meta + '<p class="center" style="margin-top:24px"><button class="btn danger" data-act="discard-day">Discard this day</button></p>',
        '<button class="btn primary" data-act="to-end">Finish ' + esc(fmtDate(day.date)) + "</button>");
      return;
    }
    shell({},
      '<div class="greeting"><h1>Day in progress</h1><p class="lead">' + esc(fmtDate(day.date, true)) + "</p></div>" + meta +
      '<div class="card empty" style="margin-top:12px"><p>When you get home from your last client, read the odometer and tap End day.</p></div>' +
      '<p class="center" style="margin-top:24px"><button class="btn danger" data-act="discard-day">Cancel this day</button></p>',
      '<button class="btn primary" data-act="to-end">End day</button>');
  }

  function editStartSheet(day) {
    return '<div class="sheet-head"><h2 id="sheet-title">Fix start reading</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">' + icon("x") + "</button></div>" +
      '<label class="lbl first" for="odo-fix">Odometer at the start of the day</label>' + numericField("odo-fix", "", fmtOdo(day.odoStart)) +
      '<div id="fix-err"></div><button class="btn primary wide" data-act="save-start">Save</button>';
  }

  /* End of day (day given) or a whole day entered at once (day null). */
  function renderLog(day) {
    var f = ui.form || (ui.form = { acts: {}, clients: 0 });
    var full = !day;
    var stale = day && day.date !== today();
    var date = day ? day.date : (f.date || today());
    var last = store.get("lastOdo", null);
    var head = full
      ? '<div class="card"><label class="lbl first" for="f-date">Date</label><input id="f-date" class="input" type="date" max="' + today() + '" value="' + esc(date) + '">' +
        '<label class="lbl" for="odo-start">Start odometer</label>' + numericField("odo-start", last != null ? fmtOdo(last) : "", f.start) +
        (last != null ? '<p class="hint">Last reading ' + esc(fmtOdo(last)) + " mi</p>" : "") + "</div>"
      : "";
    var acts = ACTS.map(function (a) {
      var on = a.count ? f.clients > 0 : !!f.acts[a.key];
      var extra = "";
      if (a.count && on) extra = '<div class="stepper"><button class="icon-btn" data-act="cl-minus" aria-label="One fewer client visit">' + icon("minus") + '</button><span class="count" aria-live="polite">' + f.clients + '</span><button class="icon-btn" data-act="cl-plus" aria-label="One more client visit">' + icon("plus") + "</button></div>";
      if (a.text && on) extra = '<input id="other-text" class="input other-text" placeholder="What was it? (optional)" value="' + esc(f.otherText || "") + '">';
      return '<div class="act' + (on ? " on" : "") + '"><button class="act-main" data-act="toggle" data-key="' + a.key + '" role="checkbox" aria-checked="' + on + '">' +
        '<span class="box">' + icon("check") + "</span><span>" + esc(a.label) + "</span></button>" + extra + "</div>";
    }).join("");
    var body =
      (full ? '<p class="lead" style="margin-top:4px">Enter a day you forgot to start. Use the readings from that day.</p>' + head : "") +
      '<div class="card summary" aria-live="polite"><div class="label">Business miles</div><div class="big" id="miles">—<span>mi</span></div>' +
      '<div class="range" id="range">' + (day ? esc(fmtOdo(day.odoStart)) : "—") + " → —</div></div>" +
      '<div class="card"><label class="lbl first" for="odo-end">End odometer</label>' + numericField("odo-end", day ? fmtOdo(day.odoStart) : "", f.end) +
      '<p class="hint">Use the reading from when you got home from your last client.</p>' +
      (day && !stale ? '<label class="lbl" for="end-time">Read at</label><input id="end-time" class="input" type="time" value="' + esc(f.endTime || hhmm(new Date())) + '">' : "") +
      '<div id="end-warn"></div></div>' +
      '<h2 class="sec">What did ' + (full || stale ? "the day" : "today") + ' include?</h2><div class="acts">' + acts + "</div>" +
      '<label class="lbl" for="note">Notes (optional)</label><textarea id="note" class="input" rows="2" placeholder="Anything unusual">' + esc(f.note || "") + "</textarea>" +
      '<div id="end-err"></div>';
    var title = full ? "Log a day" : stale ? "Finish " + fmtDate(day.date) : "End day";
    shell({ back: "log-back", title: title }, body, '<button class="btn primary" data-act="save">Save day</button>');
    paintMiles();
  }

  function readForm() {
    var f = ui.form;
    var g = function (id) { var el = document.getElementById(id); return el ? el.value : undefined; };
    if (g("f-date") !== undefined) f.date = g("f-date");
    if (g("odo-start") !== undefined) f.start = g("odo-start");
    if (g("odo-end") !== undefined) f.end = g("odo-end");
    if (g("end-time") !== undefined) f.endTime = g("end-time");
    if (g("other-text") !== undefined) f.otherText = g("other-text");
    if (g("note") !== undefined) f.note = g("note");
    return f;
  }

  function startValue() {
    var day = store.get("openDay", null);
    return ui.screen === "full" ? num(ui.form.start) : day ? day.odoStart : null;
  }

  function paintMiles() {
    var f = readForm(), s = startValue(), e = num(f.end);
    var big = document.getElementById("miles"); if (!big) return;
    var miles = s != null && e != null ? round1(e - s) : null;
    big.innerHTML = (miles == null ? "—" : esc(fmtOdo(miles))) + "<span>mi</span>";
    big.className = "big" + (miles != null && miles < 0 ? " bad" : "");
    document.getElementById("range").textContent = (s == null ? "—" : fmtOdo(s)) + " → " + (e == null ? "—" : fmtOdo(e));
    var warn = "";
    if (miles != null && miles < 0) warn = alertBox("error", "The end reading is lower than the start (" + fmtOdo(s) + " mi). Check both numbers.");
    else if (miles != null && miles > C.maxDayMiles) warn = alertBox("warning", fmtOdo(miles) + " miles is more than usual. Double-check the readings. You can still save.");
    document.getElementById("end-warn").innerHTML = warn;
    var box = document.querySelector('.numeric[data-for="odo-end"]'); if (box) box.classList.toggle("invalid", miles != null && miles < 0);
  }

  function renderDone() {
    var d = store.get("history", [])[0];
    var body = '<div class="card done"><div class="done-icon">' + icon("check") + '</div><h1>Day saved</h1>' +
      (d ? '<p class="muted" style="margin:0">' + esc(fmtDate(d.date, true)) + '</p><div class="big">' + esc(fmtOdo(d.miles)) + "<span>business mi</span></div>" +
        '<p class="hint" style="margin-top:4px">' + esc(fmtOdo(d.odoStart)) + " → " + esc(fmtOdo(d.odoEnd)) + " mi</p>" +
        '<p class="route-line">' + esc(d.activities) + "</p>" : "") + "</div>";
    shell({}, body, '<button class="btn primary" data-act="home">Done</button>');
  }

  function renderSettings() {
    var pending = connected ? queue().length : 0;
    var body =
      '<h2 class="sec" style="margin-top:8px">Google Sheet</h2><ul class="list">' +
      "<li><div><strong>Status</strong></div>" + (connected
        ? '<span class="status ok">' + icon("circle-check") + "Connected</span>"
        : '<span class="status demo">' + icon("info") + "Demo mode</span>") + "</li>" +
      (pending ? "<li><div><strong>Waiting to send</strong><small>" + pending + (pending === 1 ? " day" : " days") + '</small></div><button class="btn secondary sm" data-act="retry">' + icon("refresh-cw") + "Retry</button></li>" : "") +
      (C.sheetUrl ? '<li><div><strong>Open the sheet</strong><small>Daily log and yearly summary</small></div><a class="icon-btn" href="' + esc(C.sheetUrl) + '" target="_blank" rel="noopener" aria-label="Open the Google Sheet">' + icon("external-link") + "</a></li>" : "") +
      (connected ? '<li><div><strong>PIN</strong><small>Stored on this phone</small></div><button class="btn tertiary sm" data-act="forget-pin">Change</button></li>' : "") +
      "</ul>" +
      '<h2 class="sec">Records</h2><ul class="list"><li><div><strong>Where you went</strong><small>Keep your employer\'s trip records with your tax files</small></div></li></ul>' +
      '<h2 class="sec">About</h2><ul class="list"><li><div><strong>Router</strong><small>Business mileage log</small></div><span class="val">v' + esc(C.version) + "</span></li></ul>";
    shell({ back: "settings-back", title: "Settings", noSettings: true }, body, "");
  }

  function paintSync() {
    var el = document.getElementById("sync-area");
    if (!el || !connected) return;
    var q = queue().filter(function (x) { return x.action === "saveDay"; });
    if (!q.length) { el.innerHTML = ""; return; }
    var err = q.filter(function (x) { return x.error; })[0];
    var title = q.length + (q.length === 1 ? " day" : " days") + " not in the sheet yet";
    el.innerHTML = '<div class="alert ' + (err && !running ? "warning" : "info") + '" role="status">' + (running ? '<span class="spinner" aria-hidden="true"></span>' : icon(err ? "triangle-alert" : "cloud-upload")) +
      "<div><strong>" + esc(title) + "</strong>" + esc(running ? "Sending…" : (err ? err.error : "Waiting to send.")) +
      (running ? "" : '<br><button class="linkish" data-act="retry">Retry now</button>') + "</div></div>";
  }

  /* ---------- actions ---------- */
  function startDay() {
    var inp = document.getElementById("odo"), err = document.getElementById("odo-err");
    var v = num(inp.value);
    if (v == null) { err.innerHTML = alertBox("error", "Type the odometer reading."); inp.focus(); return; }
    var now = new Date();
    store.set("openDay", { id: newId("D"), date: isoDate(now), startAt: now.toISOString(), odoStart: v });
    ui.screen = "home"; render();
    toast("Day started at " + fmtTime(now));
  }

  function saveDay() {
    var day = store.get("openDay", null), full = ui.screen === "full";
    var f = readForm(), err = document.getElementById("end-err");
    function fail(m) { err.innerHTML = alertBox("error", m); err.scrollIntoView({ block: "center", behavior: "smooth" }); }
    var date = full ? f.date : day.date;
    if (full && (!date || date > today())) return fail("Pick the date of that day.");
    var s = full ? num(f.start) : day.odoStart, e = num(f.end);
    if (s == null) return fail("Type the start odometer reading.");
    if (e == null) return fail("Type the end odometer reading.");
    if (e < s) return fail("The end reading is lower than the start (" + fmtOdo(s) + " mi). Check both numbers.");
    var a = { techPickup: !!f.acts.techPickup, techDropoff: !!f.acts.techDropoff, clients: f.clients || 0, supplies: !!f.acts.supplies, other: !!f.acts.other, otherText: (f.otherText || "").trim() };
    if (!a.techPickup && !a.techDropoff && !a.clients && !a.supplies && !a.other) return fail("Tick at least one thing the day included.");

    var now = new Date();
    var stale = day && day.date !== today();
    var rec = {
      id: full ? newId("D") : day.id, date: date,
      start: full ? "" : date + " " + hhmm(new Date(day.startAt)),
      end: full || stale ? "" : date + " " + (f.endTime || hhmm(now)),
      odoStart: s, odoEnd: e, miles: round1(e - s),
      techPickup: a.techPickup, techDropoff: a.techDropoff, clientVisits: a.clients, supplies: a.supplies,
      other: a.other ? (a.otherText || "Yes") : "",
      activities: activitiesText(a),
      note: ((full ? "Entered later. " : stale ? "Finished late. " : "") + (f.note || "").trim()).trim()
    };
    var hist = store.get("history", []);
    hist.unshift({ id: rec.id, date: rec.date, miles: rec.miles, odoStart: s, odoEnd: e, activities: rec.activities, sent: !connected });
    store.set("history", hist.slice(0, 60));
    if (store.get("lastOdo", null) == null || e > store.get("lastOdo", 0)) store.set("lastOdo", e);
    if (!full) store.del("openDay");
    ui.form = null;
    enqueue({ id: rec.id, action: "saveDay", data: { day: rec } });
    ui.screen = "done"; render();
  }

  /* ---------- events ---------- */
  app.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.dataset.act, day = store.get("openDay", null);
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
      case "start": return startDay();
      case "full": ui.form = null; ui.screen = "full"; render(); return;
      case "to-end": ui.form = null; ui.screen = "end"; render(); return;
      case "log-back": ui.form = null; ui.screen = "home"; render(); return;
      case "edit-start": ui.sheet = editStartSheet(day); render(); return;
      case "close-sheet": ui.sheet = null; render(); return;
      case "save-start": {
        var v = num(document.getElementById("odo-fix").value);
        if (v == null) { document.getElementById("fix-err").innerHTML = alertBox("error", "Type the odometer reading."); return; }
        day.odoStart = v; store.set("openDay", day); ui.sheet = null; render(); toast("Start reading updated");
        return;
      }
      case "toggle": {
        readForm();
        var k = b.dataset.key;
        if (k === "clients") ui.form.clients = ui.form.clients > 0 ? 0 : 1;
        else ui.form.acts[k] = !ui.form.acts[k];
        render();
        if (k === "other" && ui.form.acts.other) { var ot = document.getElementById("other-text"); if (ot) ot.focus(); }
        return;
      }
      case "cl-plus": readForm(); ui.form.clients = Math.min(ui.form.clients + 1, 30); render(); return;
      case "cl-minus": readForm(); ui.form.clients = Math.max(ui.form.clients - 1, 0); render(); return;
      case "discard-day":
        if (confirmTwice(b, "Tap again to discard")) { store.del("openDay"); ui.screen = "home"; render(); toast("Day discarded", "info"); }
        return;
      case "save": return saveDay();
      case "home": ui.screen = "home"; render(); return;
      case "retry": flush(); return;
    }
  });

  app.addEventListener("input", function (e) {
    var id = e.target.id;
    if (id === "odo") document.getElementById("odo-err").innerHTML = "";
    if (id === "odo-end" || id === "odo-start") paintMiles();
    if (ui.form) readForm();
  });

  /* A destructive tap needs a second tap within 3 s (no browser dialogs). */
  function confirmTwice(btn, label) {
    if (btn.dataset.armed) return true;
    var old = btn.textContent; btn.dataset.armed = "1"; btn.textContent = label; btn.classList.add("armed");
    setTimeout(function () { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove("armed"); } }, 3000);
    return false;
  }

  /* ---------- start ---------- */
  /* Clean out what v0.2 kept on the phone and v0.3 no longer uses. */
  saveQueue(queue().filter(function (x) { return x.action !== "addPlace"; }));
  store.del("places"); store.del("placeUse");

  render();
  if (connected) {
    refreshFromSheet().then(function () {
      var a = document.activeElement;
      if (!ui.sheet && ui.screen === "home" && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
    });
    flush();
    window.addEventListener("online", flush);
    setInterval(function () { if (queue().length) flush(); }, 60000);
  }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
})();
