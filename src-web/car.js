// TankPilot: Rechenregeln, Datenmodell, Belegerkennung, Sicherung (ohne Oberfläche).
import { CATEGORIES, DRIVETRAINS, GRADES, GRADES_FOR, PURPOSES, STATIONS, STYLES } from "./data.js";

// ---------- Datum ----------
const DAY = 86400000;
export const today = (n = new Date()) => Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY);
const utc = (d) => new Date(d * DAY);
export const iso = (d) => utc(d).toISOString().slice(0, 10);
export function fromIso(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; const d = Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY; return iso(d) === s ? d : null; }
const f = (d, o) => utc(d).toLocaleDateString("de-DE", { ...o, timeZone: "UTC" });
export const date = (d) => f(d, { day: "2-digit", month: "2-digit", year: "numeric" });
export const dayShort = (d) => utc(d).getUTCDate() + "." + (utc(d).getUTCMonth() + 1) + ".";
export const dayLong = (d) => f(d, { weekday: "long", day: "numeric", month: "long" });
export const monthYear = (d) => f(d, { month: "long", year: "numeric" });
export const monthOf = (d) => utc(d).getUTCFullYear() * 12 + utc(d).getUTCMonth();
export const yearOf = (d) => utc(d).getUTCFullYear();
export const monthShort = (n) => f(Date.UTC(Math.floor(n / 12), n % 12, 15) / DAY, { month: "short" }).replace(".", "").slice(0, 3);
export const clock = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
/** Gleicher Tag, n Monate später. Den 31. gibt es nicht überall, dann zählt der letzte Tag. */
export function addMonths(d, n) { const x = utc(d), y = x.getUTCFullYear(), m = x.getUTCMonth() + n; return Date.UTC(y, m, Math.min(x.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) / DAY; }
/** Tag eines Zeitpunkts in Ortszeit und umgekehrt der Mittag eines Tages. */
export const dayOf = (ms) => today(new Date(ms));
export const noon = (d) => { const x = utc(d); return new Date(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), 12).getTime(); };

// ---------- Zahlen und Texte ----------
export const r2 = (x) => Math.round(x * 100) / 100;
export const r3 = (x) => Math.round(x * 1000) / 1000;
export const fix = (x, n) => (Math.round(x * 10 ** n) / 10 ** n).toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
export const eur = (x) => fix(x, 2) + " €";
export const euro = (x) => fix(x, 0) + " €";
export const plain = (x, n = 3) => (Math.round(x * 10 ** n) / 10 ** n).toLocaleString("de-DE", { maximumFractionDigits: n, useGrouping: false });
export const km = (x) => fix(x, 0) + " km";
export const kg = (x) => (x >= 1000 ? fix(x / 1000, 1) + " t" : fix(x, 0) + " kg");
export const norm = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
const count = (n, one, many) => n + " " + (n === 1 ? one : many);

// ---------- Datenmodell (gleiche Felder wie die Android-App) ----------
export const LISTS = ["vehicles", "fuelEntries", "maintenanceEntries", "tripEntries", "checklistItems"];
export const DEFAULTS = {
  vehicles: { name: "", brandModel: "", licensePlate: "", vin: "", drivetrain: "PETROL", fuelTypeLabel: "Super E10", tankOrBatteryCapacity: 50, initialOdometerKm: 0, currentOdometerKm: 0, targetConsumption: 6.5, yearlyKmEstimate: 12000, annualInsuranceEur: 0, annualTaxEur: 0, monthlyLeasingEur: 0, huDueEpochDay: null, tireSet: "ALL_SEASON", colorHex: 4278231785, isPinned: false, isArchived: false, deletedAtMillis: null, createdAtMillis: 0 },
  fuelEntries: { vehicleId: 0, timestampMillis: 0, odometerKm: 0, quantity: 0, pricePerUnitEur: 0, totalCostEur: 0, isFullTank: true, isMissedPrevious: false, fuelOrChargeType: "Super E10", stationName: "", drivingStyle: "NORMAL", receiptPhotoPath: null, notes: "", deletedAtMillis: null },
  maintenanceEntries: { vehicleId: 0, title: "", category: "INSPECTION", costEur: 0, dateEpochDay: 0, odometerKm: null, nextDueEpochDay: null, nextDueOdometerKm: null, isRecurring: false, intervalMonths: 12, intervalKm: 0, isCompleted: false, reminderDaysBefore: 14, receiptPhotoPath: null, workshopName: "", notes: "", deletedAtMillis: null },
  tripEntries: { vehicleId: 0, dateEpochDay: 0, startOdometerKm: 0, endOdometerKm: 0, distanceKm: 0, purpose: "PRIVATE", startLocation: "", destination: "", notes: "", deletedAtMillis: null },
  checklistItems: { vehicleId: 0, groupName: "", title: "", isDone: false, sortOrder: 0 },
};
export function make(state, list, values) { const id = state[list].reduce((a, x) => Math.max(a, x.id), 0) + 1, x = { ...DEFAULTS[list], id, ...values }; state[list].push(x); return x; }
export const garage = (state) => state.vehicles.filter((v) => v.deletedAtMillis == null);
export const active = (state) => garage(state).find((v) => v.id === state.settings.vehicleId) || garage(state)[0];
const mine = (state, list, v) => state[list].filter((x) => x.vehicleId === v.id && x.deletedAtMillis == null);
export const fills = (state, v) => mine(state, "fuelEntries", v).sort((a, b) => a.odometerKm - b.odometerKm || a.timestampMillis - b.timestampMillis);
export const works = (state, v) => mine(state, "maintenanceEntries", v);
export const trips = (state, v) => mine(state, "tripEntries", v).sort((a, b) => b.dateEpochDay - a.dateEpochDay || b.id - a.id);

export const unitOf = (v) => DRIVETRAINS[v.drivetrain][1];
export const isPower = (type) => /strom|lad|kwh|wallbox|\bac\b|\bdc\b/i.test(type || "");
/** Beim Hybrid sind Strom und Benzin zwei Sorten: Der Verbrauch in Litern zählt nur Getanktes. */
export const mainFuel = (v, e) => v.drivetrain === "EV" || !isPower(e.fuelOrChargeType);
export const unitFor = (v, e) => (mainFuel(v, e) ? unitOf(v) : "kWh");
export const gradesFor = (v) => GRADES_FOR[v.drivetrain].map((i) => GRADES[i]);
export const per100 = (x, v) => fix(x, 1) + " " + unitOf(v);

// ---------- Verbrauch ----------
/** Von voll zu voll. Teiltankungen zählen mit, nach einer vergessenen Tankung beginnt die Rechnung neu. */
export function segments(v, list) {
  const out = new Map(); let full = null, q = 0, c = 0;
  for (const e of list) {
    if (!mainFuel(v, e)) continue;
    if (e.isMissedPrevious) { full = e.isFullTank ? e.odometerKm : null; q = c = 0; continue; }
    if (full == null) { if (e.isFullTank) full = e.odometerKm; continue; }
    q += e.quantity; c += e.totalCostEur; if (!e.isFullTank) continue;
    const km = e.odometerKm - full; if (km > 0 && q > 0) out.set(e.id, { entry: e, km, quantity: q, cost: c, use: (q / km) * 100, cost100: (c / km) * 100 });
    full = e.odometerKm; q = c = 0;
  }
  return out;
}
const sum = (l, k) => l.reduce((a, x) => a + k(x), 0);
export function usage(state, v) {
  const list = fills(state, v), seg = [...segments(v, list).values()], d = sum(seg, (s) => s.km), avg = d ? (sum(seg, (s) => s.quantity) / d) * 100 : null; let streak = 0;
  for (let i = seg.length - 1; i >= 0 && v.targetConsumption > 0 && seg[i].use <= v.targetConsumption; i--) streak++;
  return { list, seg, avg, cost100: d ? (sum(seg, (s) => s.cost) / d) * 100 : null, best: seg.length ? seg.reduce((a, s) => (s.use < a.use ? s : a)) : null, last: seg.at(-1) || null, streak };
}
/** Durchschnitt je Merkmal (Fahrstil, Sorte), nur mit mindestens zwei Tankfüllungen je Gruppe. */
export function compare(seg, key) {
  const g = new Map(); for (const s of seg) { const k = s.entry[key]; g.set(k, [...(g.get(k) || []), s]); }
  const l = [...g].filter(([, x]) => x.length > 1).map(([k, x]) => { const d = sum(x, (s) => s.km); return { key: k, n: x.length, use: (sum(x, (s) => s.quantity) / d) * 100, cost100: (sum(x, (s) => s.cost) / d) * 100 }; });
  return l.length > 1 ? l.sort((a, b) => a.use - b.use) : [];
}

// ---------- Kilometerstand ----------
/** Alle bekannten Stände als [Tag, km], aufsteigend und ohne Rücksprünge. */
export function readings(state, v, now = null) {
  const l = fills(state, v).map((e) => [dayOf(e.timestampMillis), e.odometerKm]); for (const m of works(state, v)) if (m.odometerKm > 0) l.push([m.dateEpochDay, m.odometerKm]); for (const t of trips(state, v)) if (t.endOdometerKm > 0) l.push([t.dateEpochDay, t.endOdometerKm]);
  l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = []; for (const x of l) if (!out.length || x[1] >= out.at(-1)[1]) out.push(x);
  if (now != null && v.currentOdometerKm > (out.at(-1)?.[1] ?? 0) && (!out.length || now >= out.at(-1)[0])) out.push([now, v.currentOdometerKm]);
  return out;
}
function odoAt(l, d) { if (d <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (d <= l[i][0]) { const [a, x] = l[i - 1], [b, y] = l[i]; return b === a ? y : x + ((y - x) * (d - a)) / (b - a); } return l.at(-1)[1]; }
export const driven = (l, from, to) => (l.length < 2 ? 0 : Math.max(0, odoAt(l, to) - odoAt(l, from)));
/** Kilometer am Tag: aus den letzten vier Monaten, sonst aus der Angabe im Fahrzeug. */
export function pace(state, v) { const l = readings(state, v); if (l.length > 1) { const [b, y] = l.at(-1), s = l.find((x) => x[0] >= b - 120), days = b - s[0]; if (days >= 14 && y > s[1]) return (y - s[1]) / days; } return Math.max(0, v.yearlyKmEstimate) / 365; }

// ---------- Tankuhr ----------
/** Geschätzter Füllstand: letzte Tankungen minus Verbrauch auf den seither vermutlich gefahrenen Kilometern. */
export function tank(state, v, now) {
  const u = usage(state, v), use = u.avg || v.targetConsumption, cap = v.tankOrBatteryCapacity, list = u.list.filter((e) => mainFuel(v, e)), last = list.at(-1); if (!last || !(use > 0) || !(cap > 0)) return null;
  let level = null, at = 0; for (const e of list) { const left = level == null ? null : Math.max(0, level - ((e.odometerKm - at) * use) / 100); level = e.isFullTank ? cap : left == null ? null : Math.min(cap, left + e.quantity); at = e.odometerKm; }
  if (level == null) return null;
  const day = dayOf(last.timestampMillis), rate = pace(state, v), gone = Math.max(rate * Math.max(0, now - day), v.currentOdometerKm - last.odometerKm, 0), left = Math.max(0, level - (gone * use) / 100), range = (left / use) * 100, spare = (cap * 0.12 * 100) / use;
  return { part: left / cap, left, range, next: rate > 0 ? now + Math.max(0, Math.floor((range - spare) / rate)) : null, day };
}
/** Letzter Preis gegen den eigenen Schnitt der fünf Tankungen davor (gleiche Sorte). */
export function price(state, v) { const l = fills(state, v).filter((e) => e.pricePerUnitEur > 0), e = l.at(-1); if (!e) return null; const old = l.slice(0, -1).filter((x) => x.fuelOrChargeType === e.fuelOrChargeType).slice(-5); return { entry: e, now: e.pricePerUnitEur, diff: old.length > 1 ? e.pricePerUnitEur - sum(old, (x) => x.pricePerUnitEur) / old.length : null }; }

// ---------- Termine ----------
const kmText = (n) => (n < 0 ? km(-n) + " drüber" : "in " + km(n));
export const dayText = (n) => (n < 0 ? (n === -1 ? "seit gestern überfällig" : "seit " + -n + " Tagen überfällig") : n === 0 ? "heute" : n === 1 ? "morgen" : n <= 60 ? "in " + n + " Tagen" : "in " + Math.round(n / 30.4) + " Monaten");
export const planned = (m) => m.nextDueEpochDay != null || m.nextDueOdometerKm != null;
/** Nur geplant, noch nie gemacht: kein Kilometerstand, keine Kosten. */
export const onlyPlan = (m) => planned(m) && !m.isCompleted && !(m.costEur > 0) && m.odometerKm == null;
function due(v, x, now) {
  const days = x.day == null ? null : x.day - now, left = x.km == null ? null : x.km - v.currentOdometerKm, parts = []; if (days != null) parts.push(dayText(days)); if (left != null) parts.push(kmText(left));
  const status = (days != null && days < 0) || (left != null && left < 0) ? "past" : (days != null && days <= 30) || (left != null && left <= 1000) ? "due" : (days != null && days <= 90) || (left != null && left <= 3000) ? "soon" : "far";
  return { ...x, days, left, status, text: parts.join(" oder ") };
}
export function dues(state, v, now) {
  const l = works(state, v).filter((m) => !m.isCompleted && planned(m)).map((m) => due(v, { id: m.id, title: m.title, category: m.category, day: m.nextDueEpochDay, km: m.nextDueOdometerKm }, now));
  if (v.huDueEpochDay != null) l.push(due(v, { id: 0, title: "Hauptuntersuchung", category: "HU_TUV", day: v.huDueEpochDay, km: null }, now));
  const m = utc(now).getUTCMonth() + 1; if (v.tireSet === "SUMMER" && (m >= 10 || m <= 3)) l.push({ id: -1, title: "Winterreifen aufziehen", category: "TIRES", days: null, left: null, status: "due", text: "Sommerreifen sind noch eingetragen" }); if (v.tireSet === "WINTER" && m >= 5 && m <= 9) l.push({ id: -1, title: "Sommerreifen aufziehen", category: "TIRES", days: null, left: null, status: "soon", text: "Winterreifen sind noch eingetragen" });
  const rank = { past: 0, due: 1, soon: 2, far: 3 }; return l.sort((a, b) => rank[a.status] - rank[b.status] || (a.days ?? 9999) - (b.days ?? 9999));
}
/** Erledigt: Kosten festhalten und den nächsten Termin aus dem Abstand ableiten. id 0 = Hauptuntersuchung am Fahrzeug. */
export function finish(state, v, id, x) {
  const old = id ? state.maintenanceEntries.find((m) => m.id === id) : null, data = { dateEpochDay: x.day, costEur: x.cost, odometerKm: x.odo, workshopName: x.shop || "", receiptPhotoPath: x.photo || null }, next = { nextDueEpochDay: x.nextDay ?? null, nextDueOdometerKm: x.nextKm ?? null, isRecurring: x.nextDay != null || x.nextKm != null, isCompleted: false };
  if (x.odo > v.currentOdometerKm) v.currentOdometerKm = x.odo;
  if (!old) { v.huDueEpochDay = x.nextDay ?? null; return make(state, "maintenanceEntries", { vehicleId: v.id, title: "Hauptuntersuchung", category: "HU_TUV", intervalMonths: 24, ...data }); }
  if (onlyPlan(old)) return Object.assign(old, data, next); old.isCompleted = true;
  return make(state, "maintenanceEntries", { vehicleId: v.id, title: old.title, category: old.category, intervalMonths: old.intervalMonths, intervalKm: old.intervalKm, reminderDaysBefore: old.reminderDaysBefore, notes: old.notes, ...data, ...next });
}
export const done = (state, v) => works(state, v).filter((m) => !onlyPlan(m)).sort((a, b) => b.dateEpochDay - a.dateEpochDay || b.id - a.id);

// ---------- Kosten ----------
export const fixedMonth = (v) => (v.annualInsuranceEur + v.annualTaxEur) / 12 + v.monthlyLeasingEur;
/** Die letzten zwölf Monate. Feste Kosten zählen ab dem ersten Monat mit einem Eintrag. */
export function costs(state, v, now, span = 12) {
  const l = fills(state, v), w = done(state, v), m0 = monthOf(now), first = Math.min(m0 + 1, ...l.map((e) => monthOf(dayOf(e.timestampMillis))), ...w.map((m) => monthOf(m.dateEpochDay))), fixed = fixedMonth(v), months = [];
  for (let n = m0 - span + 1; n <= m0; n++) months.push({ n, fuel: sum(l.filter((e) => monthOf(dayOf(e.timestampMillis)) === n), (e) => e.totalCostEur), work: sum(w.filter((m) => monthOf(m.dateEpochDay) === n), (m) => m.costEur), fixed: n >= first ? fixed : 0 });
  const from = Math.max(first, m0 - span + 1), start = Date.UTC(Math.floor(from / 12), from % 12, 1) / DAY, way = driven(readings(state, v, now), start, now), fuel = sum(months, (x) => x.fuel), work = sum(months, (x) => x.work), all = fuel + work + sum(months, (x) => x.fixed), byCat = new Map();
  for (const m of w) if (monthOf(m.dateEpochDay) > m0 - span && m.costEur > 0) byCat.set(m.category, (byCat.get(m.category) || 0) + m.costEur);
  return { months, fuel, work, fixed: sum(months, (x) => x.fixed), all, way, perKm: way >= 100 ? all / way : null, byCat: [...byCat].sort((a, b) => b[1] - a[1]), co2: sum(l.filter((e) => monthOf(dayOf(e.timestampMillis)) > m0 - span), (e) => e.quantity * (mainFuel(v, e) ? DRIVETRAINS[v.drivetrain][2] : DRIVETRAINS.EV[2])), count: l.length + w.length };
}

// ---------- Fahrtenbuch ----------
export function tripYear(state, v, year) { const l = trips(state, v).filter((t) => yearOf(t.dateEpochDay) === year), by = {}; for (const k of Object.keys(PURPOSES)) by[k] = sum(l.filter((t) => t.purpose === k), (t) => t.distanceKm); return { list: l, by, all: sum(l, (t) => t.distanceKm), allowance: r2(by.BUSINESS * 0.3) }; }

// ---------- Rechner ----------
export function tripCost({ km, use, price, people = 1, extra = 0 }) { const need = (km * use) / 100, all = need * price + extra; return { need, all, each: all / Math.max(1, people) }; }
/** Entfernungspauschale: seit 2026 0,38 € ab dem ersten Kilometer der einfachen Strecke, volle Kilometer. */
export function commute({ oneWay, days, use, price }) { const way = oneWay * 2 * days; return { way, fuel: (way * use * price) / 100, allowance: r2(Math.floor(oneWay) * 0.38 * days) }; }
export function versus({ km, use, price, evUse, evPrice }) { const a = (km * use * price) / 100, b = (km * evUse * evPrice) / 100; return { fuel: a, power: b, save: a - b, five: (a - b) * 5 }; }
export function saving({ km, use, price, percent }) { const q = (km * use * percent) / 10000; return { use: use * (1 - percent / 100), quantity: q, eur: q * price }; }

// ---------- Beleg ----------
const dec = (s) => Number(String(s).replace(/\s/g, "").replace(/\.(?=\d{3},)/g, "").replace(",", "."));
/** Liest Menge, Preis, Summe, Datum, Sorte, Tankstelle und Kilometerstand. Fehlt eine der drei Zahlen, wird sie ausgerechnet. */
export function readReceipt(raw, now) {
  const text = String(raw || "").replace(/\r/g, "\n"), n = norm(text), pick = (re) => { const m = re.exec(n); return m ? dec(m[1]) : null; };
  let price = pick(/(\d[.,]\d{2,3})\s*(?:€|eur)?\s*\/\s*(?:l|ltr|liter|kwh)\b/) ?? pick(/(?:preis|eur\s*\/\s*l(?:iter)?|€\s*\/\s*l|(?:eur|€)\s*\/\s*kwh|einzelpreis)[^\d\n]{0,12}(\d[.,]\d{2,3})\b/);
  let quantity = pick(/(\d{1,3}[.,]\s?\d{1,3})\s*(?:l|ltr|liter|kwh)\b/) ?? pick(/(?:menge|volumen|liter)[^\d\n]{0,10}(\d{1,3}[.,]\d{1,3})\b/);
  let total = pick(/(?:summe|gesamt(?:betrag)?|zu zahlen|endbetrag|betrag|total)(?!energies)[^\d\n]{0,18}(\d{1,3}(?:\.\d{3})*,\d{2}|\d{1,4}\.\d{2})\b/) ?? pick(/(?:ec-karte|girocard|karte|visa|mastercard|bar)[^\d\n]{0,16}(\d{1,4}[.,]\d{2})\b/);
  if (total == null) { const l = [...n.matchAll(/(\d{1,4}[.,]\d{2})\s*(?:€|eur)(?!\s*\/)/g)].map((m) => dec(m[1])); if (l.length) total = Math.max(...l); }
  const power = /kwh|ladestrom|ladevorgang|supercharger/.test(n);
  if (price == null && quantity > 0 && total > 0) price = r3(total / quantity); else if (total == null && quantity > 0 && price > 0) total = r2(quantity * price); else if (quantity == null && total > 0 && price > 0) quantity = r2(total / price);
  const type = power ? (/\bdc\b|hpc|ionity|fastned|supercharger|schnell/.test(n) ? GRADES[9] : GRADES[8]) : /hvo|(?:ultimate|v-power|premium|excellium)\s*diesel/.test(n) ? GRADES[4] : /diesel/.test(n) ? GRADES[3] : /super\s*plus|v-power|ultimate|98\s*(?:roz|oktan)/.test(n) ? GRADES[2] : /e\s?10\b/.test(n) ? GRADES[0] : /e\s?5\b|super\s*95/.test(n) ? GRADES[1] : /autogas|\blpg\b/.test(n) ? GRADES[5] : /erdgas|\bcng\b/.test(n) ? GRADES[6] : null;
  let day = null; const a = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(n), b = /\b(\d{1,2})[./](\d{1,2})[./](20\d{2}|\d{2})\b/.exec(n); if (a) day = fromIso(a[0]); else if (b) day = fromIso((b[3].length === 2 ? "20" + b[3] : b[3]) + "-" + b[2].padStart(2, "0") + "-" + b[1].padStart(2, "0")); if (day != null && (day > now || day < now - 3650)) day = null;
  const o = /(?:km[\s-]*stand|kilometer(?:stand)?|tacho)\D{0,10}(\d{1,3}(?:\.\d{3})+|\d{3,7})\b/.exec(n), station = STATIONS.find(([k]) => new RegExp("(?<![a-z])" + k.replace("!", "\\!") + "(?![a-z])").test(n));
  return { quantity, price, total, type, day, odometer: o ? Number(o[1].replace(/\./g, "")) : null, station: station ? station[1] : "" };
}
/** Prüft eine Tankung gegen die Nachbarn. Leerer Text = unauffällig. */
export function oddFill(state, v, e) {
  const l = fills(state, v).filter((x) => x.id !== e.id), day = dayOf(e.timestampMillis), before = l.filter((x) => dayOf(x.timestampMillis) < day).at(-1), after = l.find((x) => dayOf(x.timestampMillis) > day);
  if (before && e.odometerKm < before.odometerKm) return "Am " + date(dayOf(before.timestampMillis)) + " waren es schon " + km(before.odometerKm) + "."; if (after && e.odometerKm > after.odometerKm) return "Am " + date(dayOf(after.timestampMillis)) + " waren es erst " + km(after.odometerKm) + ".";
  if (mainFuel(v, e) && v.tankOrBatteryCapacity > 0 && e.quantity > v.tankOrBatteryCapacity * 1.15) return "Das ist mehr, als in " + (v.drivetrain === "EV" ? "den Akku" : "den Tank") + " passt (" + plain(v.tankOrBatteryCapacity, 1) + " " + unitOf(v) + ")."; return "";
}

// ---------- Export und Sicherung ----------
const cell = (x) => { let s = String(x ?? ""); if (/^[=+\-@]/.test(s) && !/^-?[\d.,]+$/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const table = (rows) => rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
export function fuelCsv(state, v) { const seg = segments(v, fills(state, v)); return table([["Datum", "Kilometerstand", "Menge", "Einheit", "Preis je Einheit", "Betrag in Euro", "Vollgetankt", "Verbrauch je 100 km", "Sorte", "Ort", "Fahrweise", "Notiz"], ...fills(state, v).map((e) => [date(dayOf(e.timestampMillis)), e.odometerKm, plain(e.quantity), unitFor(v, e), plain(e.pricePerUnitEur), plain(e.totalCostEur, 2), e.isFullTank ? "ja" : "nein", seg.has(e.id) ? plain(seg.get(e.id).use, 2) : "", e.fuelOrChargeType, e.stationName, STYLES[e.drivingStyle], e.notes])]); }
export const workCsv = (state, v) => table([["Datum", "Art", "Titel", "Kosten in Euro", "Kilometerstand", "Werkstatt", "Nächster Termin", "Nächster Kilometerstand", "Notiz"], ...works(state, v).sort((a, b) => a.dateEpochDay - b.dateEpochDay).map((m) => [date(m.dateEpochDay), CATEGORIES[m.category][0], m.title, plain(m.costEur, 2), m.odometerKm ?? "", m.workshopName, m.nextDueEpochDay == null ? "" : date(m.nextDueEpochDay), m.nextDueOdometerKm ?? "", m.notes])]);
export const tripCsv = (state, v) => table([["Datum", "Zweck", "Start", "Ziel", "Kilometer", "Stand Beginn", "Stand Ende", "Notiz"], ...[...trips(state, v)].reverse().map((t) => [date(t.dateEpochDay), PURPOSES[t.purpose], t.startLocation, t.destination, t.distanceKm, t.startOdometerKm || "", t.endOdometerKm || "", t.notes])]);
export function report(state, v, now) {
  const u = usage(state, v), c = costs(state, v, now), d = dues(state, v, now).filter((x) => x.days != null || x.left != null);
  return [v.name, [v.brandModel, v.licensePlate].filter(Boolean).join(", "), "Stand " + date(now) + ", " + km(v.currentOdometerKm), "", "Verbrauch: " + (u.avg ? per100(u.avg, v) + " auf 100 km" : "noch offen"), "Kosten in zwölf Monaten: " + eur(c.all) + (c.perKm ? ", " + fix(c.perKm * 100, 0) + " Cent je Kilometer" : ""), "", "Wartung und Reparaturen", ...(done(state, v).map((m) => date(m.dateEpochDay) + "  " + m.title + (m.odometerKm ? ", " + km(m.odometerKm) : "") + (m.costEur ? ", " + eur(m.costEur) : "") + (m.workshopName ? ", " + m.workshopName : "")) || []), ...(d.length ? ["", "Nächste Termine", ...d.map((x) => x.title + ": " + x.text)] : [])].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n") + "\n";
}
export function payload(state) { const p = { formatVersion: 2, app: "TankPilot", exportedAtMillis: Date.now() }; for (const k of LISTS) p[k] = state[k]; return p; }
/** Sicherungen der ersten iPhone-Fassung: Text-Kennungen, ISO-Daten und andere Feldnamen. */
function fromV1(p) {
  const ids = new Map(p.vehicles.map((v, i) => [v.id, i + 1])), of = (l) => (l || []).filter((x) => ids.has(x.vehicleId)), cat = { INSURANCE: "INSURANCE_TAX", TAX: "INSURANCE_TAX" }, latest = {}; const T = today();
  for (const m of of(p.maintenance)) { const k = m.vehicleId + m.category; if (!latest[k] || m.dateIso > latest[k].dateIso) latest[k] = m; }
  return { app: "TankPilot",
    vehicles: p.vehicles.map((v) => ({ id: ids.get(v.id), name: v.name, brandModel: [v.brand, v.model].filter(Boolean).join(" "), licensePlate: v.licensePlate || "", drivetrain: v.drivetrain, fuelTypeLabel: v.defaultFuelGrade || "", tankOrBatteryCapacity: v.tankCapacity, currentOdometerKm: v.currentOdometerKm || 0, targetConsumption: v.targetConsumption, huDueEpochDay: fromIso(v.huDueDateIso), tireSet: v.currentTireSet, createdAtMillis: Date.now() })),
    fuelEntries: of(p.fuelEntries).map((e, i) => ({ ...e, id: i + 1, vehicleId: ids.get(e.vehicleId), timestampMillis: noon(fromIso(e.dateIso) ?? T), fuelOrChargeType: e.fuelGrade || "", stationName: e.station || "", notes: e.note || "" })),
    maintenanceEntries: of(p.maintenance).map((m, i) => ({ ...m, id: i + 1, vehicleId: ids.get(m.vehicleId), category: cat[m.category] || m.category, dateEpochDay: fromIso(m.dateIso) ?? T, odometerKm: m.odometerKm || null, nextDueEpochDay: fromIso(m.nextDueDateIso), isCompleted: latest[m.vehicleId + m.category] !== m, workshopName: m.workshop || "", notes: m.note || "" })),
    tripEntries: of(p.trips).map((t, i) => ({ ...t, id: i + 1, vehicleId: ids.get(t.vehicleId), dateEpochDay: fromIso(t.dateIso) ?? T, startOdometerKm: t.startOdo || 0, endOdometerKm: t.endOdo || 0, startLocation: t.startPlace || "", destination: t.endPlace || "", notes: t.note || "" })),
    checklistItems: of(p.checklistItems).map((c, i) => ({ id: i + 1, vehicleId: ids.get(c.vehicleId), groupName: c.groupTitle, title: c.text, isDone: c.done })) };
}
const ALLOWED = { vehicles: { drivetrain: DRIVETRAINS, tireSet: { SUMMER: 1, WINTER: 1, ALL_SEASON: 1 } }, fuelEntries: { drivingStyle: STYLES }, maintenanceEntries: { category: CATEGORIES }, tripEntries: { purpose: PURPOSES } };
/** Prüft eine Sicherung und füllt fehlende oder unbrauchbare Felder mit Vorgaben. */
export function readPayload(p) {
  if (!p || !Array.isArray(p.vehicles) || !p.vehicles.length || (p.app && p.app !== "TankPilot") || !("tankOrBatteryCapacity" in p.vehicles[0] || "tankCapacity" in p.vehicles[0])) throw new Error("Das ist keine TankPilot-Sicherung.");
  if (typeof p.vehicles[0].id === "string") p = fromV1(p); const out = {};
  for (const k of LISTS) out[k] = (Array.isArray(p[k]) ? p[k] : []).filter((x) => x && Number.isInteger(x.id)).map((x) => { const y = { id: x.id }; for (const [n, def] of Object.entries(DEFAULTS[k])) { const g = x[n]; y[n] = ALLOWED[k]?.[n] ? (Object.hasOwn(ALLOWED[k][n], g) ? g : def) : def === null ? (typeof g === "number" ? (Number.isFinite(g) ? g : null) : n === "receiptPhotoPath" && typeof g === "string" ? g : null) : typeof g === typeof def && (typeof g !== "number" || Number.isFinite(g)) ? g : def; } return y; });
  const ids = new Set(out.vehicles.map((v) => v.id)); for (const k of LISTS.slice(1)) out[k] = out[k].filter((x) => ids.has(x.vehicleId)); if (!ids.size) throw new Error("Das ist keine TankPilot-Sicherung."); return out;
}
const C = globalThis.crypto, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const toBase64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
async function key(pw, salt, iterations) { return C.subtle.deriveKey({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, await C.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
export async function encrypt(p, pw) { const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12)), data = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, await key(pw, salt, 120000), new TextEncoder().encode(JSON.stringify(p)))); return JSON.stringify({ format: "TANKPILOT_VAULT_V1", cipher: "AES-256-GCM", kdf: "PBKDF2WithHmacSHA256", iterations: 120000, saltBase64: toBase64(salt), ivBase64: toBase64(iv), ciphertextBase64: toBase64(data) }); }
export async function decrypt(text, pw) { const e = JSON.parse(text); if (e?.format !== "TANKPILOT_VAULT_V1") throw new Error("Das ist keine verschlüsselte TankPilot-Sicherung."); const n = Number(e.iterations); if (!(n >= 1000 && n <= 2000000)) throw new Error("Das ist keine verschlüsselte TankPilot-Sicherung."); return JSON.parse(new TextDecoder().decode(await C.subtle.decrypt({ name: "AES-GCM", iv: un64(e.ivBase64) }, await key(pw, un64(e.saltBase64), n), un64(e.ciphertextBase64)))); }
export function hashPin(pin) { let h = 2166136261; const s = "TP-PIN-v1:" + String(pin || ""); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
export const verifyPin = (pin, hash) => Boolean(pin && hash && hashPin(pin) === hash);
export { count };
