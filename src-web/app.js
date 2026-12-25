// TankPilot iOS: Oberfläche und Ablauf (Vanilla JS).
import { CATEGORIES, DRIVETRAINS, ICONS, PURPOSES, STYLES, TIRES } from "./data.js";
import { DEFAULTS, LISTS, active, addMonths, clock, commute, compare, costs, count, date, dayLong, dayOf, dayShort, decrypt, done, dues, encrypt, eur, euro, fills, finish, fix, fixedMonth, fromIso, fuelCsv, garage, gradesFor, hashPin, iso, kg, km, mainFuel, make, monthShort, monthYear, noon, oddFill, onlyPlan, pace, payload, per100, plain, price, r2, r3, readPayload, readReceipt, report, saving, segments, tank, toBase64, today, tripCost, tripCsv, tripYear, trips, unitFor, unitOf, usage, verifyPin, versus, workCsv, yearOf } from "./car.js";
import { addLists, clearState, emptyState, exampleState, loadState, savedRaw, saveState } from "./store.js";
import { icon, notify, num, theme } from "./kit.js";

const VERSION = "2.0.0";
const WEB = "https://andiisharp.github.io/TankPilot-iOS/";
const Cap = window.Capacitor?.Plugins || {};
const Native = Cap.TankNative;

let state = loadState();
let tab = 0, page = "", more = 20;
const sub = { chart: 0, calc: 0 };
let locked = Boolean(state.settings.pinHash);
let biometry = "", setup = false, photo = null, kind = "PETROL";

// ---------- Helfer ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (n) => (ICONS[n] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + "</svg>" : icon(n));
const val = (id) => (document.getElementById(id)?.value ?? "").trim();
const T = () => today();
const toast = (msg, undo) => notify(msg, undo);
function haptic(style = "LIGHT") { try { Cap.Haptics?.impact({ style }); } catch {} }
/** Speichert, meldet und zeichnet neu. Mit undoable lässt sich der Schritt auf den zuletzt gespeicherten Stand zurücknehmen. */
function changed(msg, undoable = false) {
  const before = undoable ? savedRaw() : null;
  saveState(state); if (undoable) haptic();
  if (msg) toast(msg, before ? () => { state = JSON.parse(before); changed("Rückgängig gemacht."); } : undefined);
  render(); remind();
}
/** Name, Akzent hell, Akzent dunkel, Grund hell, Grund dunkel, Karte dunkel. */
const THEMES = { tacho: ["Tacho", "#343a40", "#ffc52e", "#eef0f1", "#0e1012", "#1b1e21"], signal: ["Signalrot", "#b3261e", "#ff8d80", "#f5f0ef", "#130e0e", "#211918"], blau: ["Blau", "#1f5fa8", "#86b7ff", "#edf1f6", "#0c1016", "#171d26"], wald: ["Waldgrün", "#2b6b3c", "#8fd19e", "#eef2ee", "#0c110d", "#182019"], kupfer: ["Kupfer", "#8a4b1c", "#f0a868", "#f5f1ec", "#130f0b", "#211b16"] };
function applyTheme() { const s = state.settings, w = THEMES[s.theme] || THEMES.tacho, dark = Boolean(s.darkMode); theme({ accent: w[dark ? 2 : 1], accent2: "#c08a00", lightBg: w[3], darkBg: w[4], darkCard: w[5], dark, highContrast: s.highContrast, reducedMotion: s.reducedMotion }); }

const btn = (act, label, cls = "", extra = "") => '<button class="btn ' + cls + '" data-act="' + act + '" ' + extra + ">" + label + "</button>";
const add = (act, label) => btn(act, icon("plus") + label, "btn-primary btn-block add");
const badge = (label, kind = "info") => '<span class="badge badge-' + kind + '">' + esc(label) + "</span>";
const card = (title, body, cls = "") => '<section class="card ' + cls + '">' + (title ? "<h3>" + esc(title) + "</h3>" : "") + body + "</section>";
const empty = (text) => '<p class="empty">' + esc(text) + "</p>";
const lib = (title, note, body, open = false) => '<details class="lib"' + (open ? " open" : "") + "><summary><b>" + esc(title) + "</b>" + (note ? '<br><span class="small">' + esc(note) + "</span>" : "") + "</summary>" + body + "</details>";
const res = (label, v, cls = "") => '<div class="row res"><span>' + esc(label) + '</span><b class="num ' + cls + '">' + esc(v) + "</b></div>";
const bar = (pct, cls = "", color = "") => '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + Math.max(0, Math.min(100, pct)) + "%" + (color ? ";background:" + color : "") + '"></div></div>';
const subTabs = (key, names) => '<div class="seg wide" role="tablist">' + names.map((l, i) => '<button class="' + (sub[key] === i ? "on" : "") + '" role="tab" aria-selected="' + (sub[key] === i) + '" data-sub="' + key + ":" + i + '">' + l + "</button>").join("") + "</div>";
function field(id, label, value = "", type = "text", extra = "") {
  if (type === "textarea") return '<label class="fld">' + esc(label) + '<textarea id="' + id + '" rows="3" ' + extra + ">" + esc(value) + "</textarea></label>";
  if (type === "number") { type = "text"; extra = 'inputmode="decimal" ' + extra; }
  return '<label class="fld">' + esc(label) + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + extra + " /></label>";
}
const options = (list, current) => list.map(([v, l]) => '<option value="' + esc(v) + '"' + (String(v) === String(current) ? " selected" : "") + ">" + esc(l) + "</option>").join("");
const select = (id, label, map, current, extra = "") => '<label class="fld">' + esc(label) + '<select id="' + id + '" ' + extra + ">" + options(Array.isArray(map) ? map : Object.entries(map), current) + "</select></label>";
const sw = (id, label, on, note = "", set = true) => '<label class="switch-row"><span>' + esc(label) + (note ? '<br><span class="small">' + esc(note) + "</span>" : "") + '</span><input type="checkbox" ' + (set ? 'data-set="' : 'id="') + id + '"' + (on ? " checked" : "") + " /></label>";
const grid = (x) => '<div class="field-grid">' + x + "</div>";
const line = (act, title, note, right = "", left = "", cls = "") => '<button class="list-item ' + cls + '" data-act="' + act + '">' + left + '<div class="mid"><b>' + esc(title) + "</b>" + (note ? '<div class="small">' + note + "</div>" : "") + "</div>" + right + "</button>";
const fileBtn = (id, label, accept, cls = "") => '<label class="btn ' + cls + '">' + label + '<input id="' + id + '" type="file" accept="' + accept + '" hidden /></label>';

function openModal(html) { document.getElementById("toast-root").innerHTML = ""; const r = document.getElementById("modal-root"); r.innerHTML = '<div class="modal-backdrop"><div class="modal-sheet" role="dialog" aria-modal="true">' + html + "</div></div>"; r.firstChild.onclick = (e) => { if (e.target === r.firstChild) closeModal(); }; }
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }
function form(title, html, save, extra = "", label = "Speichern") {
  openModal("<h3>" + esc(title) + "</h3>" + html + '<div class="row foot">' + btn("close", "Abbrechen") + extra + '<button class="btn btn-primary" id="fsave">' + label + "</button></div>");
  document.getElementById("fsave").onclick = () => { if (save() !== false) closeModal(); };
}
const need = (msg) => { toast(msg); return false; };
const drop = (k, id, what) => btn("del:" + k + ":" + id, icon("trash"), "btn-danger", 'aria-label="' + what + ' löschen"');

async function shareFile(filename, content, title) {
  const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
  if (Cap.Filesystem && Cap.Share) {
    try { const r = await Cap.Filesystem.writeFile({ path: filename, data: toBase64(bytes), directory: "CACHE" }); await Cap.Share.share({ title, url: r.uri }); }
    catch (e) { if (!/cancel/i.test(String(e?.message))) toast("Teilen hat nicht geklappt. Bitte versuche es noch einmal."); }
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bytes])); a.download = filename; a.click(); toast(filename + " gespeichert");
}

// ---------- Fotos (liegen als Dateien im App-Ordner, nicht in der Sicherung) ----------
const memory = {};
async function storePhoto(b64) { const path = "fotos/" + Date.now() + ".jpg"; if (Cap.Filesystem) await Cap.Filesystem.writeFile({ path, data: b64, directory: "DATA", recursive: true }); else memory[path] = b64; return path; }
async function photoUrl(path) { try { const d = Cap.Filesystem ? (await Cap.Filesystem.readFile({ path, directory: "DATA" })).data : memory[path]; return d ? "data:image/jpeg;base64," + d : ""; } catch { return ""; } }
function shrink(file) { return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.8).split(",")[1]); }; i.onerror = no; i.src = u; }); }
const photoField = (path) => { photo = path || null; return '<div class="photo-field"><div id="pshow" data-path="' + esc(photo || "") + '"></div>' + fileBtn("pfile", icon("camera") + (photo ? "Foto ersetzen" : "Foto hinzufügen"), "image/*") + "</div>"; };
async function showPhotos() { for (const e of document.querySelectorAll("[data-path]")) { const p = e.dataset.path; if (!p) continue; const u = await photoUrl(p); if (u && e.isConnected) e.innerHTML = '<img class="ocrimg" src="' + u + '" alt="Beleg" />'; } }

// ---------- Daten ----------
const byId = (k, id) => state[k].find((x) => x.id === Number(id));
const car = () => active(state);
const names = (map) => Object.entries(map).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]);
const mark = (n, cls = "") => '<span class="mark ' + cls + '">' + ico(n) + "</span>";
const whole = (id) => { const s = val(id).replace(/[^\d]/g, ""); return s ? Number(s) : null; };
const ev = (v) => v.drivetrain === "EV";
const words = (v) => (ev(v) ? { did: "Geladen", one: "Ladung", many: "Ladungen", tab: "Laden", tank: "Akku", empty: "voll geladen" } : { did: "Getankt", one: "Tankfüllung", many: "Tankfüllungen", tab: "Tanken", tank: "Tank", empty: "vollgetankt" });
const cent = (x) => fix(Math.abs(x) * 100, 0) + " Cent";
const raise = (v, odo) => { if (odo > v.currentOdometerKm) v.currentOdometerKm = odo; };

// ---------- Erinnerungen ----------
async function remind(ask = false) {
  const LN = Cap.LocalNotifications;
  if (!LN) return !ask;
  try {
    const old = ((await LN.getPending()).notifications || []).map((n) => ({ id: n.id })), s = state.settings;
    if (old.length) await LN.cancel({ notifications: old });
    if (!s.onboardingDone || !s.remind) return true;
    const perm = ask ? await LN.requestPermissions() : await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    const list = [], now = T();
    for (const v of garage(state)) for (const x of dues(state, v, now)) for (const back of new Set([s.remindDays, 0])) {
      if (x.days == null || x.days - back < 0 || x.days - back > 400) continue;
      const at = new Date(); at.setDate(at.getDate() + x.days - back); at.setHours(0, s.remindMinute, 0, 0); if (at.getTime() < Date.now() + 20000) continue;
      list.push({ id: 9100 + list.length, title: x.title + (back ? " steht an" : " ist heute fällig"), body: v.name + (back ? ", fällig am " + date(x.day) : ""), schedule: { at, allowWhileIdle: true } });
    }
    if (list.length) await LN.schedule({ notifications: list.sort((a, b) => a.schedule.at - b.schedule.at).slice(0, 40) });
    return true;
  } catch { return false; }
}

// ---------- Instrumente ----------
/** Tankuhr: part von 0 bis 1, null lässt die Nadel liegen. */
function dial(part) {
  const at = (p, r) => { const a = ((190 + 160 * p) * Math.PI) / 180; return [(150 + r * Math.cos(a)).toFixed(1), (148 + r * Math.sin(a)).toFixed(1)]; }, arc = (a, b, r) => "M" + at(a, r).join(" ") + "A" + r + " " + r + " 0 0 1 " + at(b, r).join(" "); let t = "";
  for (let i = 0; i <= 16; i++) { const p = i / 16, big = i % 4 === 0; t += '<path d="M' + at(p, 126).join(" ") + "L" + at(p, big ? 106 : 116).join(" ") + '" class="' + (big ? "big" : "") + '"/>'; }
  const lab = [["0", 0], ["½", 0.5], ["1", 1]].map(([s, p]) => { const [x, y] = at(p, 90); return '<text x="' + x + '" y="' + (Number(y) + 6) + '">' + s + "</text>"; }).join(""), deg = 160 * Math.max(0, Math.min(1, part ?? 0)) - 80;
  return '<svg class="dial" viewBox="0 0 300 166" aria-hidden="true"><path class="low" d="' + arc(0, 0.125, 126) + '"/><path class="rim" d="' + arc(0.125, 1, 126) + '"/><g class="ticks">' + t + "</g>" + lab + '<g class="needle' + (part == null ? " off" : "") + '" style="transform:rotate(' + deg.toFixed(1) + 'deg)"><path d="M146 148L149 44h2L154 148z"/></g><circle class="hub" cx="150" cy="148" r="13"/></svg>';
}
const odometer = (n) => '<span class="odo" aria-label="' + km(n) + '">' + String(Math.round(n)).padStart(6, "0").split("").map((c, i, a) => "<i" + (a.slice(0, i + 1).every((x) => x === "0") ? ' class="z"' : "") + ">" + c + "</i>").join("") + "<em>km</em></span>";
/** Verlauf als Linie, auf Wunsch mit Ziel. Achse beginnt nicht bei null, darum stehen die Werte dran. */
function curve(values, days, fmt, goal = 0) {
  if (values.length < 2) return empty("Ab drei vollen Füllungen siehst du hier den Verlauf."); const all = goal ? [...values, goal] : values, lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.15 || 0.1, X = (i) => (8 + (i * 304) / (values.length - 1)).toFixed(1), Y = (x) => (112 - ((x - lo + pad) / (hi - lo + 2 * pad)) * 100).toFixed(1);
  return '<svg class="curve" viewBox="0 0 320 134" role="img" aria-label="Verlauf von ' + fmt(values[0]) + " bis " + fmt(values.at(-1)) + '">' + (goal ? '<path class="goal" d="M8 ' + Y(goal) + 'H312"/><text x="312" y="' + (Y(goal) - 5) + '" text-anchor="end">Ziel ' + fmt(goal) + "</text>" : "") + '<path class="path" d="M' + values.map((x, i) => X(i) + " " + Y(x)).join("L") + '"/>' + values.map((x, i) => '<circle cx="' + X(i) + '" cy="' + Y(x) + '" r="' + (i === values.length - 1 ? 5.5 : 3) + '"/>').join("") + '<text x="8" y="131">' + dayShort(days[0]) + '</text><text x="312" y="131" text-anchor="end">' + dayShort(days.at(-1)) + "</text></svg>";
}

// ---------- Heute ----------
const dueLine = (x) => '<div class="list-item">' + mark(CATEGORIES[x.category][1], "is-" + x.status) + '<button class="hit" data-act="dueEdit:' + x.id + '"><b>' + esc(x.title) + '</b><div class="when is-' + x.status + '">' + esc(x.text) + "</div></button>" + btn(x.id < 0 ? "swap" : "finish:" + x.id, x.id < 0 ? "Gewechselt" : "Erledigt", "btn-sm") + "</div>";
function renderToday() {
  const v = car(), now = T(), t = tank(state, v, now), u = usage(state, v), w = words(v), l = dues(state, v, now).filter((x) => x.status !== "far"), p = price(state, v), c = costs(state, v, now), last = u.last;
  const head = t ? (t.part <= 0.02 ? "<b>Fast leer</b>" : "<b>Noch etwa " + fix(Math.round(t.range / 10) * 10, 0) + " km</b>") : "<b>" + (u.list.length ? "Noch keine volle " + w.one : "Bereit zur ersten Fahrt") + "</b>", note = t ? (t.next == null ? "geschätzt aus deinem Verbrauch" : t.next <= now ? (ev(v) ? "Heute laden" : "Heute tanken") : (ev(v) ? "Laden" : "Tanken") + " etwa " + (t.next - now === 1 ? "morgen" : t.next - now < 7 ? "am " + dayLong(t.next).split(",")[0] : "am " + dayShort(t.next)) + ", geschätzt") : "Trage ein, sobald du " + w.empty + " hast. Dann schätzt die Anzeige, wie weit du kommst.";
  return '<section class="dash wide">' + dial(t ? t.part : null) + '<p class="range">' + head + "<span>" + note + '</span></p><button class="odobtn" data-act="odo" aria-label="Kilometerstand ändern, ' + km(v.currentOdometerKm) + '">' + odometer(v.currentOdometerKm) + "</button></section>"
    + '<div class="quick wide">' + btn("fuel", icon(ev(v) ? "bolt" : "fuel") + w.did, "btn-primary big") + btn("scan", icon("camera") + "Beleg", "big") + "</div>"
    + (l.length ? card("Steht an", l.slice(0, 5).map(dueLine).join("")) : "")
    + (last ? card("Zuletzt", '<div class="duo"><div><span class="result num">' + fix(last.use, 1) + '</span><small>' + unitOf(v) + " auf 100 km</small></div>" + (p ? '<div><span class="result num">' + fix(p.now, 3).replace(/(\d)$/, "<sup>$1</sup>") + "</span><small>€ je " + unitFor(v, p.entry) + "</small></div>" : "") + '</div><p class="small">' + [Math.abs(last.use - u.avg) < 0.05 ? "Genau dein Schnitt" : fix(Math.abs(last.use - u.avg), 1) + " " + unitOf(v) + (last.use < u.avg ? " unter" : " über") + " deinem Schnitt", p?.diff != null && Math.abs(p.diff) >= 0.005 ? "Preis " + cent(p.diff) + (p.diff < 0 ? " günstiger" : " teurer") + " als sonst" : ""].filter(Boolean).join(". ") + ".</p>") : "")
    + (u.streak > 1 ? card("Unter deinem Ziel", '<div class="result num">' + u.streak + " Mal</div><p class=\"muted\">in Folge höchstens " + per100(v.targetConsumption, v) + " auf 100 km." + (u.streak >= 5 ? " Stark." : "") + "</p>") : "")
    + (c.count ? card("Dieser Monat", res(ev(v) ? "Laden" : "Tanken", eur(c.months.at(-1).fuel)) + res("Werkstatt und Pflege", eur(c.months.at(-1).work)) + (c.months.at(-1).fixed ? res("Feste Kosten", eur(c.months.at(-1).fixed)) : "")) : "");
}

// ---------- Tanken ----------
function renderFuel() {
  const v = car(), w = words(v), u = usage(state, v), seg = segments(v, u.list), show = u.seg.slice(-14), paid = u.list.filter((e) => e.pricePerUnitEur > 0 && mainFuel(v, e)).slice(-14), rows = [...u.list].reverse(); let month = "";
  if (!rows.length) return card("", empty("Trage " + (ev(v) ? "Ladungen" : "Tankfüllungen") + " mit Kilometerstand ein. Ab der zweiten vollen " + w.one + " kennst du deinen Verbrauch."), "wide") + '<div class="quick wide">' + btn("fuel", icon("plus") + w.did, "btn-primary big") + btn("scan", icon("camera") + "Beleg", "big") + "</div>";
  const cmp = compare(u.seg, "drivingStyle"), kinds = compare(u.seg, "fuelOrChargeType").sort((a, b) => a.cost100 - b.cost100);
  return '<div class="quick wide">' + btn("fuel", icon("plus") + w.did, "btn-primary big") + btn("scan", icon("camera") + "Beleg", "big") + "</div>"
    + (u.avg ? '<div class="trio wide"><div><small>Schnitt</small><b class="num">' + per100(u.avg, v) + '</b></div><div><small>Bester</small><b class="num plus">' + per100(u.best.use, v) + '</b></div><div><small>Auf 100 km</small><b class="num">' + eur(u.cost100) + "</b></div></div>" : "")
    + '<section class="card wide">' + subTabs("chart", ["Verbrauch", "Preis"]) + (sub.chart ? curve(paid.map((e) => e.pricePerUnitEur), paid.map((e) => dayOf(e.timestampMillis)), (x) => fix(x, 3) + " €") : curve(show.map((s) => s.use), show.map((s) => dayOf(s.entry.timestampMillis)), (x) => fix(x, 1), v.targetConsumption)) + "</section>"
    + (cmp.length ? card("Nach Fahrweise", cmp.map((x) => res(STYLES[x.key], per100(x.use, v))).join("")) : "") + (kinds.length ? card("Nach Sorte", kinds.map((x) => res(x.key, eur(x.cost100) + " auf 100 km")).join("") + '<p class="small">Entscheidend ist der Preis je Strecke, nicht der an der Säule.</p>') : "")
    + rows.slice(0, more).map((e) => { const d = dayOf(e.timestampMillis), m = monthYear(d), s = seg.get(e.id), h = m === month ? "" : '<h3 class="wide month">' + m + "</h3>"; month = m; return h + '<button class="card fill" data-act="fuel:' + e.id + '"><span class="fday"><b>' + dayShort(d) + "</b><small>" + fix(e.odometerKm, 0) + ' km</small></span><span class="mid"><b>' + esc(e.stationName || e.fuelOrChargeType) + "</b><small>" + plain(e.quantity, 2) + " " + unitFor(v, e) + (e.pricePerUnitEur ? " zu " + fix(e.pricePerUnitEur, 3) + " €" : "") + (e.isFullTank ? "" : ", nicht voll") + '</small></span><span class="fsum"><b class="num">' + eur(e.totalCostEur) + "</b><small>" + (s ? per100(s.use, v) : "") + "</small></span></button>"; }).join("") + (rows.length > more ? btn("more", "Ältere zeigen", "btn-block wide add") : "");
}
/** Zwei der drei Zahlen genügen, die dritte rechnet das Formular aus. */
let order = [], sure = "";
function balanceForm(id) {
  const g = { fq: num(val("fq"), NaN), fp: num(val("fp"), NaN), ft: num(val("ft"), NaN) }; order = [...order.filter((x) => x !== id), id]; const known = order.filter((x) => g[x] > 0).slice(-2); if (known.length < 2) return; const miss = ["fq", "fp", "ft"].find((x) => !known.includes(x)), r = { fq: r2(g.ft / g.fp), fp: r3(g.ft / g.fq), ft: r2(g.fq * g.fp) }[miss];
  if (Number.isFinite(r)) document.getElementById(miss).value = miss === "ft" ? fix(r, 2).replace(/\./g, "") : plain(r);
}
function fuelForm(e, pre = {}) {
  const v = e ? byId("vehicles", e.vehicleId) : car(), w = words(v), all = fills(state, v), last = all.at(-1), x = e || { ...DEFAULTS.fuelEntries, timestampMillis: noon(T()), odometerKm: null, fuelOrChargeType: last?.fuelOrChargeType || v.fuelTypeLabel, stationName: "", ...pre }, stations = [...new Set([...all].reverse().map((y) => y.stationName).filter(Boolean))].slice(0, 6), types = [...new Set([...gradesFor(v), x.fuelOrChargeType])].filter(Boolean); order = pre.quantity ? ["fq", "ft"] : []; sure = "";
  form(e ? w.one + " ändern" : w.did, grid(field("fd", "Tag", iso(dayOf(x.timestampMillis)), "date") + field("fo", "Kilometerstand", x.odometerKm ?? "", "text", 'inputmode="numeric" placeholder="' + (v.currentOdometerKm || "") + '"')) + '<div class="field-grid three">' + field("fq", ev(v) ? "kWh" : v.drivetrain === "HYBRID" ? "Menge" : "Liter", x.quantity ? plain(x.quantity) : "", "number") + field("fp", "€ je " + (ev(v) ? "kWh" : v.drivetrain === "HYBRID" ? "Einheit" : "Liter"), x.pricePerUnitEur ? plain(x.pricePerUnitEur) : "", "number") + field("ft", "Betrag €", x.totalCostEur ? fix(x.totalCostEur, 2).replace(/\./g, "") : "", "number") + '</div><p class="small" id="hint">' + esc(pre.hint || "Zwei Zahlen genügen, die dritte wird ausgerechnet.") + "</p>" + sw("ff", ev(v) ? "Voll geladen" : "Vollgetankt", x.isFullTank, "Nur so lässt sich der Verbrauch berechnen", false) + select("fk", "Sorte", types.map((n) => [n, n]), x.fuelOrChargeType) + field("fs", "Wo?", x.stationName, "text", 'autocomplete="off"') + (stations.length ? '<div class="chip-row temps">' + stations.map((n) => '<button class="chip" data-act="station:' + encodeURIComponent(n) + '">' + esc(n) + "</button>").join("") + "</div>" : "") + lib("Mehr angeben", "Fahrweise, vergessene " + w.one + ", Notiz, Foto", select("fy", "Meist gefahren", names(STYLES), x.drivingStyle) + sw("fm", "Davor eine " + w.one + " vergessen", x.isMissedPrevious, "Der Verbrauch wird ab hier neu berechnet", false) + field("fn", "Notiz", x.notes) + photoField(x.receiptPhotoPath), Boolean(e && (e.notes || e.isMissedPrevious || e.receiptPhotoPath))), () => {
    const d = fromIso(val("fd")), odo = whole("fo"), q = num(val("fq"), NaN), p = num(val("fp"), 0), t = num(val("ft"), 0); if (d == null || d > T()) return need("Wähle einen Tag bis heute."); if (!odo) return need("Trage den Kilometerstand ein."); if (!(q > 0)) return need(ev(v) ? "Trage die geladene Menge ein." : "Trage die Menge ein."); if (p < 0 || t < 0) return need("Prüfe Preis und Betrag.");
    const y = { timestampMillis: e && dayOf(e.timestampMillis) === d ? e.timestampMillis : d === T() ? Date.now() : noon(d), odometerKm: odo, quantity: r3(q), pricePerUnitEur: r3(p || t / q), totalCostEur: r2(t || p * q), isFullTank: document.getElementById("ff").checked, isMissedPrevious: document.getElementById("fm").checked, fuelOrChargeType: val("fk"), stationName: val("fs"), drivingStyle: val("fy"), notes: val("fn"), receiptPhotoPath: photo }, odd = oddFill(state, v, { ...y, id: e?.id || 0 });
    if (odd && sure !== odd) { sure = odd; document.getElementById("hint").className = "small warn"; document.getElementById("hint").textContent = odd + " Stimmt es trotzdem, tippe noch einmal auf „Speichern“."; document.getElementById("hint").scrollIntoView({ block: "center" }); return need(odd); }
    const was = e?.odometerKm; if (e) { Object.assign(e, y); if (was === v.currentOdometerKm) v.currentOdometerKm = Math.max(v.initialOdometerKm, ...fills(state, v).map((z) => z.odometerKm)); } else { const n = make(state, "fuelEntries", { vehicleId: v.id, ...y }), s = segments(v, fills(state, v)).get(n.id); raise(v, odo); if (s) return void changed(per100(s.use, v) + " auf 100 km" + (v.targetConsumption && s.use <= v.targetConsumption ? ", unter deinem Ziel." : "."), true); }
    raise(v, odo); changed(e ? "Gespeichert." : w.one + " eingetragen.", true);
  }, e ? drop("fuelEntries", e.id, w.one) : ""); showPhotos();
}

// ---------- Termine ----------
function renderDue() {
  const v = car(), l = dues(state, v, T()), d = done(state, v);
  return add("plan", "Termin planen") + card("Nächste Termine", l.map(dueLine).join("") || empty("Plane Ölwechsel, Inspektion oder Reifenwechsel nach Datum oder Kilometern."), "wide") + (v.huDueEpochDay == null ? card("", '<p class="muted">Wann ist die nächste Hauptuntersuchung? Der Monat steht im Fahrzeugschein und auf der Plakette.</p>' + btn("carEdit:" + v.id, "Datum eintragen", "btn-block"), "wide") : "") + '<h3 class="wide month">Erledigt</h3>' + btn("work", icon("plus") + "Erledigtes eintragen", "btn-block wide add")
    + (d.slice(0, more).map((m) => '<button class="card fill" data-act="workEdit:' + m.id + '">' + mark(CATEGORIES[m.category][1]) + '<span class="mid"><b>' + esc(m.title) + "</b><small>" + esc([date(m.dateEpochDay), m.odometerKm ? km(m.odometerKm) : "", m.workshopName].filter(Boolean).join(", ")) + '</small></span><b class="num">' + (m.costEur ? eur(m.costEur) : "") + "</b></button>").join("") || card("", empty("Hier entsteht das Serviceheft deines Fahrzeugs."), "wide")) + (d.length > more ? btn("more", "Ältere zeigen", "btn-block wide add") : "");
}
const category = (now) => select("wc", "Art", names(CATEGORIES), now);
const nextFields = (day, odo, note) => '<p class="small sep">' + note + "</p>" + grid(field("wnd", "Nächstes Mal am", day == null ? "" : iso(day), "date") + field("wnk", "oder bei km", odo ?? "", "text", 'inputmode="numeric"'));
function planForm(m) {
  const v = car(), x = m || { ...DEFAULTS.maintenanceEntries, category: "OIL_CHANGE", intervalKm: 15000 };
  form(m ? "Termin ändern" : "Termin planen", category(x.category) + field("wt", "Was?", x.title, "text", 'placeholder="' + CATEGORIES[x.category][0] + '"') + grid(field("wnd", "Fällig am", x.nextDueEpochDay == null ? "" : iso(x.nextDueEpochDay), "date") + field("wnk", "oder bei km", x.nextDueOdometerKm ?? "", "text", 'inputmode="numeric"')) + grid(field("wim", "Danach alle (Monate)", x.intervalMonths || "", "text", 'inputmode="numeric" placeholder="einmalig"') + field("wik", "oder alle (km)", x.intervalKm || "", "text", 'inputmode="numeric" placeholder="egal"')) + field("wn", "Notiz", x.notes), () => {
    const day = fromIso(val("wnd")), k = whole("wnk"); if (day == null && !k) return need("Trage ein Datum oder einen Kilometerstand ein."); const y = { title: val("wt") || CATEGORIES[val("wc")][0], category: val("wc"), nextDueEpochDay: day, nextDueOdometerKm: k, intervalMonths: whole("wim") || 0, intervalKm: whole("wik") || 0, notes: val("wn") }; y.isRecurring = Boolean(y.intervalMonths || y.intervalKm); if (m) Object.assign(m, y); else make(state, "maintenanceEntries", { vehicleId: v.id, dateEpochDay: T(), ...y }); changed(y.title + " ist geplant.", true);
  }, m ? drop("maintenanceEntries", m.id, "Termin") : "");
}
/** Erledigtes: aus einem Termin (id), neu oder zum Ändern. */
function workForm({ m = null, id = null }) {
  const v = car(), plan = id ? byId("maintenanceEntries", id) : null, hu = id === 0, x = m || { ...DEFAULTS.maintenanceEntries, category: hu ? "HU_TUV" : plan?.category || "OIL_CHANGE", title: hu ? "Hauptuntersuchung" : plan?.title || "", dateEpochDay: T(), odometerKm: v.currentOdometerKm || null, workshopName: plan?.workshopName || "" }, fromDue = id != null, rep = hu ? [24, 0] : plan ? (plan.isRecurring ? [plan.intervalMonths, plan.intervalKm] : [0, 0]) : [0, 0];
  form(fromDue ? x.title + " erledigt" : m ? "Eintrag ändern" : "Erledigtes eintragen", (fromDue ? "" : category(x.category) + field("wt", "Was?", x.title, "text", 'placeholder="' + CATEGORIES[x.category][0] + '"')) + grid(field("wd", "Tag", iso(x.dateEpochDay), "date") + field("wo", "Kilometerstand", x.odometerKm ?? "", "text", 'inputmode="numeric"')) + grid(field("we", "Kosten (€)", x.costEur ? plain(x.costEur, 2) : "", "number") + field("ww", "Werkstatt", x.workshopName)) + nextFields(m ? m.nextDueEpochDay : rep[0] ? addMonths(T(), rep[0]) : null, m ? m.nextDueOdometerKm : rep[1] && v.currentOdometerKm ? v.currentOdometerKm + rep[1] : null, m?.isCompleted ? "Dieser Folgetermin ist schon erledigt." : "Nächster Termin, freiwillig") + (fromDue ? "" : field("wn", "Notiz", x.notes)) + photoField(x.receiptPhotoPath), () => {
    const day = fromIso(val("wd")), cost = num(val("we"), 0), odo = whole("wo"), nd = fromIso(val("wnd")), nk = whole("wnk"); if (day == null || day > T()) return need("Wähle einen Tag bis heute."); if (!(cost >= 0)) return need("Prüfe die Kosten."); if (nd != null && nd <= day) return need("Der nächste Termin muss später liegen.");
    if (fromDue) { finish(state, v, id, { day, cost: r2(cost), odo, shop: val("ww"), nextDay: nd, nextKm: nk, photo }); return void changed(x.title + " erledigt" + (nd != null ? ", nächstes Mal am " + date(nd) + "." : nk ? ", nächstes Mal bei " + km(nk) + "." : "."), true); }
    const c = val("wc"), y = { title: val("wt") || CATEGORIES[c][0], category: c, dateEpochDay: day, odometerKm: odo, costEur: r2(cost), workshopName: val("ww"), nextDueEpochDay: nd, nextDueOdometerKm: nk, notes: val("wn"), receiptPhotoPath: photo }; if (m) Object.assign(m, y); else make(state, "maintenanceEntries", { vehicleId: v.id, intervalMonths: CATEGORIES[c][2], intervalKm: CATEGORIES[c][3], isRecurring: nd != null || nk != null, ...y }); if (!m && c === "HU_TUV" && v.huDueEpochDay != null && nd != null) { v.huDueEpochDay = nd; Object.assign(state.maintenanceEntries.at(-1), { nextDueEpochDay: null, isRecurring: false }); } raise(v, odo || 0); changed("Eingetragen.", true);
  }, m ? drop("maintenanceEntries", m.id, "Eintrag") : ""); showPhotos();
}

// ---------- Kosten ----------
function renderCosts() {
  const v = car(), c = costs(state, v, T()), max = Math.max(1, ...c.months.map((m) => m.fuel + m.work + m.fixed)), fuel = ev(v) ? "Laden" : "Tanken"; if (!c.count) return card("", empty("Sobald du tankst oder Werkstattkosten einträgst, siehst du hier, was dein Fahrzeug wirklich kostet."), "wide");
  const part = (n, cls) => '<i class="' + cls + '" style="height:' + ((100 * n) / max).toFixed(1) + '%"></i>';
  return '<section class="card wide"><p class="muted">In zwölf Monaten</p><div class="result num">' + euro(c.all) + "</div>" + (c.perKm ? '<p>' + fix(c.perKm * 100, 0) + " Cent je Kilometer bei " + km(c.way) + "</p>" : "") + '<div class="stack" role="img" aria-label="Kosten je Monat">' + c.months.map((m) => "<div><span>" + part(m.work, "s2") + part(m.fixed, "s3") + part(m.fuel, "s1") + "</span><small>" + monthShort(m.n).slice(0, 1) + "</small></div>").join("") + '</div><div class="legend"><span><i class="s1"></i>' + fuel + '</span><span><i class="s2"></i>Werkstatt</span>' + (c.fixed ? '<span><i class="s3"></i>Fest</span>' : "") + "</div></section>"
    + card("Wohin das Geld geht", res(fuel, eur(c.fuel)) + res("Werkstatt und Pflege", eur(c.work)) + res("Versicherung, Steuer, Rate", c.fixed ? eur(c.fixed) : "nicht eingetragen") + (c.fixed ? "" : btn("carEdit:" + v.id, "Feste Kosten eintragen", "btn-block"))) + (c.byCat.length ? card("Werkstatt und Pflege", c.byCat.map(([k, n]) => res(CATEGORIES[k][0], eur(n))).join("")) : "") + (c.co2 >= 1 ? card("Ausstoß", res("CO₂ in zwölf Monaten", kg(c.co2)) + '<p class="small">Berechnet aus dem, was du ' + (ev(v) ? "geladen hast, mit dem deutschen Strommix." : "getankt hast.") + "</p>") : "");
}

// ---------- Mehr ----------
const PAGES = [["cars", "car", "Fahrzeuge", "Daten, Ziel, feste Kosten"], ["trips", "route", "Fahrtenbuch", "Dienstlich, privat, Arbeitsweg"], ["lists", "check2", "Checklisten", "Hauptuntersuchung, Winter, Urlaub"], ["calc", "calc", "Rechner", "Reise, Arbeitsweg, E-Auto, Sparen"], ["data", "share", "Daten sichern", "Sicherung, Tabellen, Fahrzeugbericht"], ["trash", "trash", "Papierkorb", ""], ["settings", "gear", "Einstellungen", "Farben, Erinnerung, Sperre, Datenschutz"]];
const renderMore = () => (page ? MORE[page]() : '<div class="menu wide">' + PAGES.map(([id, ic, t, n]) => '<button data-act="page:' + id + '">' + ico(ic) + "<span><b>" + t + "</b>" + (n ? "<small>" + n + "</small>" : "") + "</span></button>").join("") + "</div>");
const MORE = {
  cars: () => card("", garage(state).map((v) => line("carEdit:" + v.id, v.name, esc([v.brandModel, v.licensePlate, km(v.currentOdometerKm)].filter(Boolean).join(", ")), v.id === car().id ? badge("Aktiv") : btn2("carUse:" + v.id, "Wählen"), mark(DRIVETRAINS[v.drivetrain][3]))).join(""), "wide") + add("carEdit", "Fahrzeug anlegen"),
  trips: () => {
    const v = car(), y = yearOf(T()), t = tripYear(state, v, y), l = trips(state, v);
    return add("trip", "Fahrt eintragen") + (l.length ? card("Dieses Jahr", Object.entries(PURPOSES).filter(([k]) => t.by[k]).map(([k, n]) => res(n, km(t.by[k]))).join("") + (t.allowance ? res("Dienstlich zu 0,30 € je km", eur(t.allowance), "plus") : "") + '<p class="small">Eine Übersicht für dich und deine Reisekosten. Für die Ein-Prozent-Regel verlangt das Finanzamt ein lückenloses Fahrtenbuch in fester Form.</p>', "wide") : card("", empty("Notiere Fahrten in zehn Sekunden. Häufige Strecken schlägt die App dir vor."), "wide")) + l.slice(0, more).map((x) => '<button class="card fill" data-act="trip:' + x.id + '"><span class="fday"><b>' + dayShort(x.dateEpochDay) + "</b><small>" + yearOf(x.dateEpochDay) + '</small></span><span class="mid"><b>' + esc([x.startLocation, x.destination].filter(Boolean).join(" → ") || PURPOSES[x.purpose]) + "</b><small>" + esc([PURPOSES[x.purpose], x.notes].filter(Boolean).join(", ")) + '</small></span><b class="num">' + km(x.distanceKm) + "</b></button>").join("") + (l.length > more ? btn("more", "Ältere zeigen", "btn-block wide add") : "");
  },
  lists: () => {
    const v = car(), l = state.checklistItems.filter((c) => c.vehicleId === v.id), groups = [...new Set(l.map((c) => c.groupName))]; if (!l.length) return card("", '<p class="muted">Vier fertige Listen für Hauptuntersuchung, Reifenwechsel, Winter und Urlaub. Du kannst sie ergänzen.</p>' + btn("lists", "Listen anlegen", "btn-primary btn-block"), "wide");
    return groups.map((g, i) => { const x = l.filter((c) => c.groupName === g).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id), n = x.filter((c) => c.isDone).length; return '<section class="card"><div class="row"><h3>' + esc(g) + '</h3><span class="small">' + n + " von " + x.length + "</span></div>" + bar((100 * n) / x.length, n === x.length ? "full" : "") + x.map((c) => '<div class="shopline"><label class="check grow"><input type="checkbox" data-check="' + c.id + '"' + (c.isDone ? " checked" : "") + ' /><span class="mid">' + esc(c.title) + '</span></label><button class="kill" data-act="unlist:' + c.id + '" aria-label="' + esc(c.title) + ' entfernen">' + icon("trash") + "</button></div>").join("") + '<div class="row-wrap gap2">' + btn("listAdd:" + i, icon("plus") + "Punkt", "btn-sm") + (n ? btn("listClear:" + i, "Von vorn", "btn-sm") : "") + "</div></section>"; }).join("");
  },
  calc: () => { const v = car(), u = usage(state, v), use = plain(u.avg || v.targetConsumption, 1), p = price(state, v), pr = plain(p && mainFuel(v, p.entry) ? p.now : ev(v) ? 0.35 : 1.75), way = plain(Math.round((pace(state, v) * 365) / 500) * 500, 0), unit = unitOf(v), a = field("cu", "Verbrauch (" + unit + ")", use, "number") + field("cp", "Preis je " + unit + " (€)", pr, "number");
    return subTabs("calc", ["Reise", "Arbeitsweg", "E-Auto", "Sparen"]) + '<section class="card wide" id="calc">' + [() => grid(field("c1", "Strecke (km)", "450", "number") + field("c2", "Personen", "2", "number")) + grid(a) + field("c3", "Maut und Parken (€)", "", "number"), () => grid(field("c1", "Einfache Strecke (km)", "25", "number") + field("c2", "Arbeitstage im Jahr", "210", "number")) + grid(a), () => field("c1", "Kilometer im Jahr", way, "number") + grid(ev(v) ? field("cu", "Benziner (l)", "6,8", "number") + field("cp", "Preis je l (€)", "1,75", "number") : a) + grid(field("c2", "E-Auto (kWh)", ev(v) ? use : "17", "number") + field("c3", "Preis je kWh (€)", ev(v) ? pr : "0,35", "number")), () => grid(field("c1", "Kilometer im Jahr", way, "number") + field("c2", "Weniger Verbrauch (%)", "10", "number")) + grid(a)][sub.calc]() + '</section><section class="card wide" id="calcout" aria-live="polite">' + calcOut({}) + "</section>"; },
  data: () => card("Verschlüsselte Sicherung", '<p class="muted">Ohne Passwort lässt sich die Datei nicht öffnen. Fotos sind nicht enthalten.</p>' + field("bkpw", "Passwort (mindestens 6 Zeichen)", "", "password", 'autocomplete="off"') + '<div class="row-wrap">' + btn("backup", "Sichern", "btn-primary") + fileBtn("bkimp", "Wiederherstellen", ".json,.tpvault,application/json,application/octet-stream") + "</div>") + card("Offene Sicherung (JSON)", '<p class="muted">Alle Einträge in lesbarer Form. Passt auch zur Android-App.</p><div class="row-wrap">' + btn("json", "Exportieren") + fileBtn("jsonimp", "Einlesen", ".json,application/json") + "</div>") + card("Tabellen (CSV)", '<p class="muted">Für Excel oder Numbers, jeweils für „' + esc(car().name) + '“.</p><div class="row-wrap">' + btn("csvFuel", ev(car()) ? "Ladungen" : "Tankfüllungen") + btn("csvWork", "Wartung") + btn("csvTrip", "Fahrten") + "</div>") + card("Fahrzeugbericht", '<p class="muted">Verbrauch, Wartung und Termine als Text, zum Beispiel für den Verkauf.</p>' + btn("report", icon("share") + "Bericht verschicken")),
  trash: () => { const l = TRASH.flatMap(([k, text]) => state[k].filter((x) => x.deletedAtMillis != null).map((x) => ({ k, x, text: text(x) }))).sort((a, b) => b.x.deletedAtMillis - a.x.deletedAtMillis); return card("", l.map(({ k, x, text }) => '<div class="list-item"><div class="mid"><b>' + esc(text) + '</b><div class="small">gelöscht am ' + dayShort(dayOf(x.deletedAtMillis)) + '</div></div><div class="row-wrap">' + btn("restore:" + k + ":" + x.id, "Zurückholen", "btn-sm") + btn("purge:" + k + ":" + x.id, icon("trash"), "btn-sm btn-danger", 'aria-label="Endgültig löschen"') + "</div></div>").join("") || empty("Der Papierkorb ist leer."), "wide"); },
  settings: () => { const s = state.settings; return card("Aussehen", '<div class="swatches">' + Object.entries(THEMES).map(([k, w]) => '<button class="swatch' + (s.theme === k ? " on" : "") + '" data-act="theme:' + k + '" style="background:' + w[s.darkMode ? 2 : 1] + '" aria-label="' + w[0] + '" aria-pressed="' + (s.theme === k) + '"></button>').join("") + "</div>" + sw("darkMode", "Dunkel", s.darkMode) + sw("highContrast", "Hoher Kontrast", s.highContrast) + sw("reducedMotion", "Weniger Bewegung", s.reducedMotion))
    + card("Erinnerung", sw("remind", "Vor einem Termin", s.remind, "Auch am Tag selbst") + (s.remind ? grid(select("rdays", "Wie früh?", [[3, "3 Tage vorher"], [7, "1 Woche vorher"], [14, "2 Wochen vorher"], [30, "1 Monat vorher"], [60, "2 Monate vorher"]], s.remindDays) + field("rat", "Uhrzeit", clock(s.remindMinute), "time")) + '<p class="small">Termine nach Kilometern siehst du auf der Startseite.</p>' : ""))
    + card("App-Sperre", s.pinHash ? (biometry ? sw("biometricsEnabled", biometry + " verwenden", s.biometricsEnabled) : "") + btn("lockOff", "Sperre ausschalten", "btn-block") : field("newpin", "PIN mit 4 bis 8 Ziffern", "", "password", 'inputmode="numeric" maxlength="8" autocomplete="off"') + btn("lockOn", "Sperre einschalten", "btn-block"))
    + card("Datenschutz und Hilfe", '<p class="muted">TankPilot erhebt keine Daten. Alles bleibt auf diesem Gerät.</p><div class="row-wrap"><a class="btn" href="' + WEB + 'privacy.html" target="_blank">Datenschutzerklärung</a><a class="btn" href="' + WEB + 'support.html" target="_blank">Hilfe und Kontakt</a></div><p class="small">TankPilot ' + VERSION + ". Füllstand, Reichweite und Rechner sind Schätzungen. Verlass dich beim Fahren auf die Anzeigen im Fahrzeug.</p>")
    + card("Alles löschen", '<p class="muted">Setzt die App auf den Anfang zurück.</p>' + btn("reset", "Alle Daten zurücksetzen", "btn-danger btn-block")); },
};
const btn2 = (act, label) => '<span class="btn btn-sm" role="button" data-act="' + act + '">' + label + "</span>";
const TRASH = [["vehicles", (x) => x.name], ["fuelEntries", (x) => plain(x.quantity, 1) + " " + (x.stationName || x.fuelOrChargeType) + ", " + eur(x.totalCostEur)], ["maintenanceEntries", (x) => x.title], ["tripEntries", (x) => [x.startLocation, x.destination].filter(Boolean).join(" → ") || km(x.distanceKm)]];
function calcOut() {
  const g = (id, def = 0) => Math.max(0, num(val(id), def)), v = car(), unit = unitOf(v), ready = document.getElementById("c1"), out = (big, label, rest, note = "") => '<p class="muted">' + label + '</p><div class="result num">' + big + "</div>" + rest.map(([a, b]) => res(a, b)).join("") + (note ? '<p class="small">' + note + "</p>" : ""); if (!ready) return "";
  const q = { km: g("c1"), use: g("cu"), price: g("cp") };
  if (sub.calc === 0) { const r = tripCost({ ...q, people: Math.max(1, g("c2", 1)), extra: g("c3") }), stops = Math.max(0, Math.ceil(r.need / (v.tankOrBatteryCapacity * 0.85)) - 1); return out(eur(r.all), "Diese Reise kostet", [["Je Person", eur(r.each)], [ev(v) ? "Strom" : "Kraftstoff", fix(r.need, 1) + " " + unit], [ev(v) ? "Ladestopps unterwegs" : "Tankstopps unterwegs", String(stops)]], "Bei Start mit vollem " + words(v).tank + "."); }
  if (sub.calc === 1) { const r = commute({ oneWay: g("c1"), days: g("c2"), use: q.use, price: q.price }); return out(eur(r.fuel), "Dein Arbeitsweg kostet im Jahr", [["Gefahren", km(r.way)], ["Entfernungspauschale", eur(r.allowance)]], "Die Pauschale beträgt seit 2026 0,38 € je vollem Kilometer der einfachen Strecke. Sie mindert dein zu versteuerndes Einkommen, ausgezahlt wird sie nicht. Keine Steuerberatung."); }
  if (sub.calc === 2) { const r = versus({ ...q, evUse: g("c2"), evPrice: g("c3") }); return out(eur(Math.abs(r.save)), r.save >= 0 ? "Mit Strom sparst du im Jahr" : "Mit Strom zahlst du im Jahr mehr", [["Kraftstoff", eur(r.fuel)], ["Strom", eur(r.power)], ["In fünf Jahren", eur(Math.abs(r.five))]], "Verglichen wird nur die Energie, ohne Kaufpreis, Steuer und Versicherung."); }
  const r = saving({ ...q, percent: Math.min(60, g("c2")) }); return out(eur(r.eur), "So viel sparst du im Jahr", [["Neuer Verbrauch", per100(r.use, v)], ["Weniger " + (ev(v) ? "geladen" : "getankt"), fix(r.quantity, 0) + " " + unit]], "Vorausschauend fahren, früh hochschalten, Reifendruck prüfen und unnötige Last ausladen bringt oft schon fünf bis zehn Prozent.");
}

// ---------- Fahrzeug, Fahrt, Kilometerstand ----------
const carDefaults = (d) => { const x = DRIVETRAINS[d]; return { drivetrain: d, tankOrBatteryCapacity: x[4], targetConsumption: x[5], fuelTypeLabel: x[6] }; };
function carForm(v) {
  const x = v || { ...DEFAULTS.vehicles, yearlyKmEstimate: 12000 }, u = DRIVETRAINS[x.drivetrain][1], n = (k, d = 2) => (x[k] ? plain(x[k], d) : "");
  form(v ? v.name : "Neues Fahrzeug", field("vn", "Name", x.name, "text", 'placeholder="z. B. Familienauto"') + grid(select("vd", "Antrieb", names(DRIVETRAINS), x.drivetrain) + field("vo", "Kilometerstand", x.currentOdometerKm || "", "text", 'inputmode="numeric"')) + grid(field("vc", "Tank oder Akku (" + u + ")", n("tankOrBatteryCapacity"), "number") + field("vt", "Ziel auf 100 km (" + u + ")", n("targetConsumption"), "number")) + grid(field("vh", "Hauptuntersuchung", x.huDueEpochDay == null ? "" : iso(x.huDueEpochDay), "date") + select("vr", "Reifen", TIRES, x.tireSet)) + lib("Feste Kosten", "Versicherung, Steuer, Leasing oder Kredit", grid(field("vi", "Versicherung im Jahr (€)", n("annualInsuranceEur"), "number") + field("vs", "Steuer im Jahr (€)", n("annualTaxEur"), "number")) + field("vl", "Rate im Monat (€)", n("monthlyLeasingEur"), "number") + '<p class="small">Trage Versicherung und Steuer entweder hier ein oder einzeln unter „Erledigt“, sonst zählen sie doppelt.</p>', Boolean(v && fixedMonth(v))) + lib("Mehr angeben", "Modell, Kennzeichen, Kilometer im Jahr", grid(field("vm", "Modell", x.brandModel) + field("vp", "Kennzeichen", x.licensePlate, "text", 'autocapitalize="characters"')) + grid(field("vy", "Kilometer im Jahr", x.yearlyKmEstimate || "", "text", 'inputmode="numeric"') + field("vv", "Fahrgestellnummer", x.vin))), () => {
    const d = val("vd"), cap = num(val("vc"), 0), goal = num(val("vt"), 0), odo = whole("vo") || 0, m = ["vi", "vs", "vl"].map((id) => num(val(id), 0)); if (!val("vn")) return need("Gib dem Fahrzeug einen Namen."); if (!(cap > 0)) return need("Trage ein, wie viel in den Tank oder Akku passt."); if (goal < 0 || m.some((z) => z < 0)) return need("Prüfe die Zahlen.");
    const y = { name: val("vn"), drivetrain: d, currentOdometerKm: odo, tankOrBatteryCapacity: cap, targetConsumption: goal, huDueEpochDay: fromIso(val("vh")), tireSet: val("vr"), annualInsuranceEur: m[0], annualTaxEur: m[1], monthlyLeasingEur: m[2], brandModel: val("vm"), licensePlate: val("vp"), yearlyKmEstimate: whole("vy") || 0, vin: val("vv") }; if (!v || v.drivetrain !== d) y.fuelTypeLabel = DRIVETRAINS[d][6];
    if (v) Object.assign(v, y); else { const z = make(state, "vehicles", { ...y, initialOdometerKm: odo, createdAtMillis: Date.now() }); addLists(state, z); state.settings.vehicleId = z.id; } changed(y.name + " gespeichert.", true);
  }, v && garage(state).length > 1 ? drop("vehicles", v.id, "Fahrzeug") : "");
}
function tripForm(t, pre) {
  const v = car(), x = t || { ...DEFAULTS.tripEntries, dateEpochDay: T(), purpose: "BUSINESS", ...pre }, seen = new Map(); for (const y of trips(state, v)) if (y.startLocation && y.destination) { const k = y.startLocation + " → " + y.destination; if (!seen.has(k)) seen.set(k, y.id); }
  form(t ? "Fahrt ändern" : "Fahrt eintragen", (!t && seen.size ? '<div class="chip-row temps">' + [...seen].slice(0, 6).map(([k, id]) => '<button class="chip" data-act="route:' + id + '">' + esc(k) + "</button>").join("") + "</div>" : "") + grid(field("td", "Tag", iso(x.dateEpochDay), "date") + select("tp", "Zweck", PURPOSES, x.purpose)) + grid(field("ts", "Von", x.startLocation) + field("te", "Nach", x.destination)) + field("tk", "Kilometer", x.distanceKm || "", "number") + (t ? "" : sw("tb", "Hin und zurück", false, "Verdoppelt die Kilometer", false)) + field("tn", "Anlass oder Notiz", x.notes) + lib("Kilometerstand angeben", "Beginn und Ende der Fahrt", grid(field("t1", "Beginn", x.startOdometerKm || "", "text", 'inputmode="numeric"') + field("t2", "Ende", x.endOdometerKm || "", "text", 'inputmode="numeric"')), Boolean(x.endOdometerKm)), () => {
    const d = fromIso(val("td")), a = whole("t1") || 0, b = whole("t2") || 0; let k = Math.round(num(val("tk"), 0) * 10) / 10; if (d == null || d > T()) return need("Wähle einen Tag bis heute."); if (b && b <= a) return need("Der Stand am Ende muss höher sein als am Beginn."); if (!(k > 0) && b && a) k = b - a; if (!(k > 0)) return need("Trage die Kilometer ein."); if (!t && document.getElementById("tb").checked && !(a && b)) k *= 2; k = Math.max(1, Math.round(k));
    const y = { dateEpochDay: d, purpose: val("tp"), startLocation: val("ts"), destination: val("te"), distanceKm: k, notes: val("tn"), startOdometerKm: a, endOdometerKm: b }; if (t) Object.assign(t, y); else make(state, "tripEntries", { vehicleId: v.id, ...y }); raise(v, b); changed(km(k) + (t ? " gespeichert." : " eingetragen."), true);
  }, t ? drop("tripEntries", t.id, "Fahrt") : "");
}
function odoForm() {
  const v = car(); form("Kilometerstand", field("on", "Aktueller Stand", v.currentOdometerKm || "", "text", 'inputmode="numeric" class="bigin num"') + '<p class="small">Damit werden Tankuhr und Termine nach Kilometern genauer.</p>', () => { const n = whole("on"), min = Math.max(0, ...fills(state, v).map((e) => e.odometerKm)); if (n == null) return need("Trage den Stand ein."); if (n < min) return need("Beim letzten Eintrag waren es schon " + km(min) + "."); v.currentOdometerKm = n; changed("Stand ist jetzt " + km(n) + ".", true); });
}
const garageSheet = () => openModal("<h3>Welches Fahrzeug?</h3>" + garage(state).map((v) => line("carUse:" + v.id, v.name, esc(km(v.currentOdometerKm)), v.id === car().id ? badge("Aktiv") : "", mark(DRIVETRAINS[v.drivetrain][3]))).join("") + '<p>' + btn("close", "Schließen", "btn-block") + "</p>");

async function importText(read) {
  try {
    const p = readPayload(await read()), n = (k) => p[k].filter((x) => x.deletedAtMillis == null).length; if (!n("vehicles")) throw new Error("Das ist keine TankPilot-Sicherung.");
    openModal("<h3>Sicherung einlesen?</h3><p>Sie enthält " + count(n("vehicles"), "Fahrzeug", "Fahrzeuge") + ", " + count(n("fuelEntries"), "Tankfüllung", "Tankfüllungen") + ", " + count(n("maintenanceEntries"), "Wartung", "Wartungen") + " und " + count(n("tripEntries"), "Fahrt", "Fahrten") + '. Alles auf diesem Gerät wird ersetzt.</p><div class="row">' + btn("close", "Abbrechen") + '<button class="btn btn-primary" id="impok">Ersetzen</button></div>');
    document.getElementById("impok").onclick = () => { for (const k of LISTS) state[k] = p[k]; Object.assign(state.settings, { vehicleId: garage(state)[0].id, onboardingDone: true }); setup = false; closeModal(); changed("Sicherung eingelesen.", true); };
  } catch (e) { toast(/TankPilot/.test(e?.message || "") ? e.message : "Die Datei lässt sich nicht lesen. Stimmt das Passwort?"); }
}
async function resetAll() {
  try { const p = await Cap.LocalNotifications?.getPending(); if (p?.notifications?.length) await Cap.LocalNotifications.cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) }); } catch {}
  try { await Native?.setPrivacy?.({ on: false }); } catch {}
  try { await Cap.Filesystem?.rmdir({ path: "fotos", directory: "DATA", recursive: true }); } catch {}
  clearState(); location.reload();
}

// ---------- Aktionen ----------
const opt = (k, id) => (id ? byId(k, id) : null);
const group = (i) => { const l = state.checklistItems.filter((c) => c.vehicleId === car().id), g = [...new Set(l.map((c) => c.groupName))][i]; return [g, l.filter((c) => c.groupName === g)]; };
const share = (name, text) => shareFile("TankPilot-" + name + ".csv", "\uFEFF" + text, name);
const A = {
  close: closeModal, page: (p) => { tab = 4; page = p; more = 20; render(); }, back: () => { page = ""; render(); }, more: () => { more += 40; render(); },
  odo: odoForm, fuel: (id) => fuelForm(opt("fuelEntries", id)), station: (n) => { document.getElementById("fs").value = decodeURIComponent(n); haptic(); },
  plan: () => planForm(null), work: () => workForm({}), finish: (id) => workForm({ id: Number(id) }), workEdit: (id) => workForm({ m: byId("maintenanceEntries", id) }),
  dueEdit: (id) => { if (Number(id) < 1) return carForm(car()); const m = byId("maintenanceEntries", id); if (onlyPlan(m)) planForm(m); else workForm({ m }); },
  swap: () => { const v = car(); v.tireSet = v.tireSet === "SUMMER" ? "WINTER" : "SUMMER"; changed(TIRES[v.tireSet] + " eingetragen.", true); },
  carEdit: (id) => carForm(opt("vehicles", id)), garage: garageSheet, carUse: (id) => { state.settings.vehicleId = Number(id); more = 20; closeModal(); haptic(); changed(); },
  trip: (id) => tripForm(opt("tripEntries", id)), route: (id) => { const x = byId("tripEntries", id); for (const [f, k] of [["ts", "startLocation"], ["te", "destination"], ["tk", "distanceKm"], ["tp", "purpose"], ["tn", "notes"]]) document.getElementById(f).value = x[k]; haptic(); },
  lists: () => { addLists(state, car()); changed("Listen angelegt.", true); }, listClear: (i) => { for (const c of group(Number(i))[1]) c.isDone = false; changed("Liste beginnt von vorn.", true); }, unlist: (id) => { state.checklistItems = state.checklistItems.filter((c) => c.id !== Number(id)); changed("Punkt entfernt.", true); },
  listAdd: (i) => { const [g, l] = group(Number(i)); form("Punkt für „" + g + "“", field("ln", "Was ist zu prüfen?"), () => { if (!val("ln")) return need("Schreib den Punkt auf."); make(state, "checklistItems", { vehicleId: car().id, groupName: g, title: val("ln"), sortOrder: Math.max(0, ...l.map((c) => c.sortOrder)) + 1 }); changed("Punkt ergänzt.", true); }); },
  del: (k, id) => { byId(k, id).deletedAtMillis = Date.now(); if (k === "vehicles") state.settings.vehicleId = garage(state)[0].id; closeModal(); changed("Gelöscht. Liegt im Papierkorb.", true); },
  restore: (k, id) => { byId(k, id).deletedAtMillis = null; changed("Zurückgeholt.", true); }, purge: (k, id) => { const n = Number(id); state[k] = state[k].filter((x) => x.id !== n); if (k === "vehicles") for (const l of LISTS.slice(1)) state[l] = state[l].filter((x) => x.vehicleId !== n); changed("Endgültig gelöscht.", true); },
  scan: () => camera(takeReceipt, "Text vom Beleg"),
  csvFuel: () => share("Tankbuch", fuelCsv(state, car())), csvWork: () => share("Wartung", workCsv(state, car())), csvTrip: () => share("Fahrten", tripCsv(state, car())), json: () => shareFile("TankPilot-Daten.json", JSON.stringify(payload(state), null, 2), "TankPilot-Daten"),
  report: async () => { const text = report(state, car(), T()); if (Cap.Share) { try { await Cap.Share.share({ title: "Fahrzeugbericht", text }); } catch {} } else shareFile("Fahrzeugbericht.txt", text, "Fahrzeugbericht"); },
  backup: async () => { const pw = val("bkpw"); if (pw.length < 6) return toast("Das Passwort braucht mindestens 6 Zeichen."); let b; try { b = await encrypt(payload(state), pw); } catch { return toast("Die Sicherung hat nicht geklappt."); } await shareFile("TankPilot-Sicherung.json", b, "TankPilot-Sicherung"); },
  setup: () => { setup = true; haptic(); render(); }, unsetup: () => { setup = false; render(); }, kind: (k) => { const keep = { n: val("sn"), o: val("so") }; kind = k; haptic(); render(); document.getElementById("sn").value = keep.n; document.getElementById("so").value = keep.o; },
  begin: () => { const cap = num(val("sc"), 0), odo = whole("so"); if (!odo) return toast("Trage den Kilometerstand ein, er steht im Fahrzeug."); if (!(cap > 0)) return toast("Trage ein, wie viel hineinpasst."); const s = emptyState(), v = make(s, "vehicles", { ...carDefaults(kind), name: val("sn") || (kind === "MOTORCYCLE" ? "Mein Motorrad" : "Mein Auto"), tankOrBatteryCapacity: cap, initialOdometerKm: odo, currentOdometerKm: odo, huDueEpochDay: fromIso(val("sh")), createdAtMillis: Date.now() }); s.settings = { ...state.settings, onboardingDone: true, vehicleId: v.id }; addLists(s, v); state = s; setup = false; tab = 0; haptic("MEDIUM"); changed(v.name + " ist startklar."); },
  example: () => { state = exampleState(state.settings); tab = 0; changed("Beispiel angelegt. Unter „Einstellungen“ kannst du alles zurücksetzen."); },
  theme: (k) => { state.settings.theme = k; changed(); },
  lockOn: () => { const pin = val("newpin"); if (!/^\d{4,8}$/.test(pin)) return toast("Die PIN braucht 4 bis 8 Ziffern."); state.settings.pinHash = hashPin(pin); try { Native?.setPrivacy?.({ on: true }); } catch {} changed("App-Sperre ist an."); },
  lockOff: () => { Object.assign(state.settings, { pinHash: null, biometricsEnabled: false }); try { Native?.setPrivacy?.({ on: false }); } catch {} changed("App-Sperre ist aus."); },
  reset: () => openModal('<h3>Alle Daten zurücksetzen?</h3><p>Fahrzeuge, Tankfüllungen, Wartung, Fahrten, Fotos und Einstellungen auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere deine Daten vorher unter „Daten sichern“.</p><div class="row">' + btn("close", "Abbrechen") + btn("resetNow", "Alles löschen", "btn-danger") + "</div>"), resetNow: resetAll,
};
async function camera(use, title) {
  const paste = () => form(title, field("rt", "Text einfügen", "", "textarea", 'style="min-height:150px"'), () => { const t = val("rt"); if (!t) return need("Füge zuerst Text ein."); setTimeout(() => use(t, null)); }, "", "Auslesen");
  try { const shot = await Native?.scanDocument?.(); if (!shot) return paste(); if (!shot.pages?.length) return; toast("Wird gelesen …"); const texts = []; for (const p of shot.pages) texts.push((await Native.recognize({ data: p }))?.text || ""); use(texts.join("\n"), shot.pages[0]); }
  catch (e) { if (/cancel/i.test(String(e?.message))) return; if (/unavailable/.test(String(e?.message))) return paste(); toast("Der Scan hat nicht geklappt. Erlaube die Kamera in den iOS-Einstellungen."); }
}
async function takeReceipt(text, image) {
  const r = readReceipt(text, T()), found = [r.quantity, r.price, r.total].filter(Boolean).length; let path = null; if (image) try { path = await storePhoto(image); } catch {}
  fuelForm(null, { timestampMillis: noon(r.day ?? T()), quantity: r.quantity || 0, pricePerUnitEur: r.price || 0, totalCostEur: r.total || 0, stationName: r.station, ...(r.type ? { fuelOrChargeType: r.type } : {}), ...(r.odometer ? { odometerKm: r.odometer } : {}), receiptPhotoPath: path, hint: found === 3 ? "Vom Beleg gelesen. Bitte kurz vergleichen" + (r.odometer ? "." : " und den Kilometerstand ergänzen.") : "Nicht alles war lesbar. Bitte ergänze, was fehlt." });
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab],[data-sub],[data-act]");
  if (!t) return;
  if (t.dataset.tab) { tab = Number(t.dataset.tab); page = ""; more = 20; haptic(); return render(); }
  if (t.dataset.sub) { const [k, i] = t.dataset.sub.split(":"); sub[k] = Number(i); return render(); }
  const [n, ...a] = t.dataset.act.split(":"); A[n]?.(...a);
});
document.addEventListener("change", async (e) => {
  const t = e.target, d = t.dataset;
  if (d.set) { state.settings[d.set] = t.checked; if (d.set === "remind" && t.checked) { saveState(state); if (!(await remind(true))) { state.settings.remind = false; toast("Erlaube Mitteilungen in den iOS-Einstellungen."); } } changed(); }
  else if (d.check) { byId("checklistItems", d.check).isDone = t.checked; haptic(); changed(); }
  else if (t.id === "rdays") { state.settings.remindDays = Number(t.value); changed(); }
  else if (t.id === "rat") { const [h, mi] = t.value.split(":").map(Number); state.settings.remindMinute = Number.isFinite(h * 60 + mi) ? h * 60 + mi : 1080; changed(); }
  else if (t.id === "wc") { const c = CATEGORIES[t.value], w = document.getElementById("wt"), im = document.getElementById("wim"); w.placeholder = c[0]; if (im) { im.value = c[2] || ""; document.getElementById("wik").value = c[3] || ""; } }
  else if (t.id === "vd") { const x = DRIVETRAINS[t.value]; for (const [id, i, label] of [["vc", 4, "Tank oder Akku ("], ["vt", 5, "Ziel auf 100 km ("]]) { const f = document.getElementById(id); f.value = plain(x[i]); f.closest(".fld").firstChild.textContent = label + x[1] + ")"; } }
  else if (t.id === "pfile" && t.files[0]) { const f = t.files[0]; t.value = ""; try { photo = await storePhoto(await shrink(f)); document.getElementById("pshow").dataset.path = photo; showPhotos(); } catch { toast("Das Bild lässt sich nicht öffnen."); } }
  else if (t.id === "jsonimp" && t.files[0]) { const f = t.files[0]; t.value = ""; importText(async () => { const p = JSON.parse(await f.text()); if (p.format) throw new Error("Diese TankPilot-Sicherung ist verschlüsselt. Öffne sie oben mit dem Passwort."); return p; }); }
  else if (t.id === "bkimp" && t.files[0]) { const f = t.files[0], pw = val("bkpw"); t.value = ""; if (!pw) return toast("Gib zuerst das Passwort der Sicherung ein."); importText(async () => decrypt(await f.text(), pw)); }
});
document.addEventListener("input", (e) => { const id = e.target.id; if (["fq", "fp", "ft"].includes(id)) balanceForm(id); else if (e.target.closest("#calc")) document.getElementById("calcout").innerHTML = calcOut(); });

// ---------- Rahmen ----------
function renderOnboarding(app) {
  if (!setup) app.innerHTML = '<div class="onboarding"><div class="intro"><div class="dash">' + dial(0.72) + '<p class="range"><b>Noch etwa 560 km</b><span>Tanken etwa am Donnerstag</span></p>' + odometer(54321) + '</div><h1>Wie weit reicht der Tank noch?</h1><p class="muted">Trage beim Tanken drei Zahlen ein. Du siehst Verbrauch, Reichweite, echte Kosten und den nächsten Werkstatttermin. Ohne Konto, ohne Werbung, auch ohne Internet.</p></div>' + btn("setup", "Los geht’s", "btn-primary btn-block big") + btn("example", "Mit Beispieldaten ansehen", "btn-block plain") + "</div>";
  else { const x = DRIVETRAINS[kind]; app.innerHTML = '<div class="onboarding"><h1>Was fährst du?</h1><div class="kinds">' + Object.entries(DRIVETRAINS).map(([k, v]) => '<button class="kind' + (k === kind ? " on" : "") + '" data-act="kind:' + k + '" aria-pressed="' + (k === kind) + '">' + ico(k === "HYBRID" ? "ev" : v[3]) + v[0] + "</button>").join("") + '</div><section class="card">' + field("sn", "Name", "", "text", 'placeholder="' + (kind === "MOTORCYCLE" ? "Mein Motorrad" : "Mein Auto") + '"') + grid(field("so", "Kilometerstand", "", "text", 'inputmode="numeric" placeholder="z. B. 54000"') + field("sc", (kind === "EV" ? "Akku" : "Tank") + " (" + x[1] + ")", plain(x[4]), "number")) + field("sh", "Nächste Hauptuntersuchung (freiwillig)", "", "date") + '</section><div class="row">' + btn("unsetup", "Zurück") + btn("begin", "Fertig", "btn-primary grow") + "</div></div>"; }
}
function renderLock(app) {
  app.innerHTML = '<div class="lock-screen">' + icon("lock") + '<h2>TankPilot ist gesperrt</h2><input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" aria-label="PIN" style="max-width:220px;text-align:center;font-size:22px;letter-spacing:6px" /><p class="danger" id="pinerr"></p><div class="row-wrap" style="justify-content:center"><button class="btn btn-primary" id="unlock">Entsperren</button>' + (biometry && state.settings.biometricsEnabled ? '<button class="btn" id="bio">' + esc(biometry) + "</button>" : "") + "</div></div>";
  const open = () => { if (verifyPin(val("pin"), state.settings.pinHash)) { locked = false; render(); } else document.getElementById("pinerr").textContent = "Die PIN stimmt nicht."; };
  document.getElementById("unlock").onclick = open; document.getElementById("pin").onkeydown = (e) => { if (e.key === "Enter") open(); };
  const b = document.getElementById("bio"); if (b) b.onclick = biometric;
}
async function biometric() { try { if ((await Native?.authenticate?.({ reason: "TankPilot entsperren" }))?.ok) { locked = false; render(); } } catch {} }

const view = { at: "", top: 0 };
let shown = -1;
function render() {
  const app = document.getElementById("app"); view.top = document.getElementById("content")?.scrollTop ?? 0; applyTheme();
  if (locked) { closeModal(); return renderLock(app); }
  if (!state.settings.onboardingDone || !garage(state).length) return renderOnboarding(app);
  const v = car(), w = words(v), tabs = [["gauge", "Heute"], [ev(v) ? "bolt" : "fuel", w.tab], ["calendar", "Termine"], ["coins", "Kosten"], ["more", "Mehr"]], title = tab === 4 && page ? PAGES.find((x) => x[0] === page)[2] : tab ? tabs[tab][1] : garage(state).length > 1 ? "Heute" : v.name, late = dues(state, v, T()).filter((x) => x.status === "past").length;
  app.innerHTML = '<header class="topbar">' + (tab === 4 && page ? '<button class="back" data-act="back" aria-label="Zurück">‹</button>' : "") + "<h1>" + esc(title) + "</h1>" + (garage(state).length > 1 && !["cars", "data", "trash", "settings"].includes(page) && (tab < 4 || page) ? btn("garage", ico(DRIVETRAINS[v.drivetrain][3]) + "<span>" + esc(v.name) + "</span>", "btn-sm") : "") + '</header><main class="content scroll" id="content">' + [renderToday, renderFuel, renderDue, renderCosts, renderMore][tab]() + '</main><nav class="tabbar" aria-label="Bereiche">' + tabs.map((x, i) => '<button class="tab' + (i === tab ? " active" : "") + '" data-tab="' + i + '"' + (i === tab ? ' aria-current="page"' : "") + ">" + ico(x[0]) + (i === 2 && late ? '<span class="pill">' + late + "</span>" : "") + x[1] + "</button>").join("") + "</nav>";
  const c = document.getElementById("content"), at = tab + page + Object.values(sub).join(); if (at === view.at) c.scrollTop = view.top; view.at = at; const o = document.getElementById("calcout"); if (o) o.innerHTML = calcOut(); shown = T();
}
render(); remind();
(async () => { try { biometry = (await Native?.features?.())?.biometry || ""; } catch {} try { await Native?.setPrivacy?.({ on: Boolean(state.settings.pinHash) }); } catch {} if (biometry && !document.querySelector(".modal-sheet") && !setup && (locked || page === "settings")) render(); if (locked && biometry && state.settings.biometricsEnabled) biometric(); })();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (state.settings.pinHash) { locked = true; render(); } } else if (shown !== T() && !document.querySelector(".modal-sheet") && !locked && !setup) { render(); remind(); } });
// Zugriff für die automatischen Aufnahmen (ci/demo.js); im Store-Build ist __demo nie gesetzt.
if (window.__demo) window.__gp = { exampleState, payload, readPayload, encrypt, decrypt, readReceipt, takeReceipt, today: T, iso, A, get state() { return state; }, set state(v) { state = v; saveState(state); render(); }, go(t, k, i) { tab = t; page = typeof k === "string" && t === 4 ? k : ""; if (k && t !== 4) sub[k] = i; if (t === 4 && i != null) sub.calc = i; more = 20; closeModal(); render(); } };
