import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../src-web/car.js";
import { CATEGORIES, CHECKLISTS, DRIVETRAINS, GRADES, GRADES_FOR, ICONS } from "../src-web/data.js";
import { defaultSettings, emptyState, exampleState } from "../src-web/store.js";

const eq = assert.deepEqual, d = M.fromIso, NOW = d("2026-10-14"), near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, a + " statt " + b);
const state = (o = {}) => { const s = emptyState(); s.settings.vehicleId = M.make(s, "vehicles", { name: "Test", ...o }).id; return [s, s.vehicles[0]]; };
const fill = (s, day, odometerKm, quantity, price = 1.7, o = {}) => M.make(s, "fuelEntries", { vehicleId: s.settings.vehicleId, timestampMillis: M.noon(d(day)), odometerKm, quantity, pricePerUnitEur: price, totalCostEur: M.r2(quantity * price), ...o });

test("Daten sind vollständig", () => {
  for (const [k, v] of Object.entries(DRIVETRAINS)) { assert.ok(ICONS[v[3]] || v[3] === "car", k); assert.ok(GRADES.includes(v[6]), k); assert.ok(GRADES_FOR[k].every((i) => GRADES[i]), k); }
  for (const l of Object.values(CHECKLISTS)) assert.ok(l.length > 3); assert.equal(CATEGORIES.HU_TUV[2], 24);
});
test("Datum", () => {
  eq([M.fromIso("2026-02-30"), M.fromIso(""), M.iso(d("2026-12-31"))], [null, null, "2026-12-31"]); assert.equal(M.iso(M.addMonths(d("2026-01-31"), 1)), "2026-02-28"); assert.equal(M.iso(M.addMonths(d("2026-11-15"), 14)), "2028-01-15"); assert.equal(M.dayOf(M.noon(NOW)), NOW);
  eq([-3, -1, 0, 1, 20, 120].map(M.dayText), ["seit 3 Tagen überfällig", "seit gestern überfällig", "heute", "morgen", "in 20 Tagen", "in 4 Monaten"]);
});
test("Verbrauch von voll zu voll mit Teiltankung", () => {
  const [s, v] = state(); fill(s, "2026-08-01", 10000, 40); fill(s, "2026-08-10", 10300, 15, 1.7, { isFullTank: false }); fill(s, "2026-08-20", 10600, 21); fill(s, "2026-09-05", 11100, 30);
  const u = M.usage(s, v); eq(u.seg.map((x) => [x.km, M.r2(x.use)]), [[600, 6], [500, 6]]); near(u.avg, 6); near(u.cost100, 10.2);
});
test("Vergessene Tankung und erste Teiltankung verfälschen nichts", () => {
  const [s, v] = state(); fill(s, "2026-08-01", 9000, 20, 1.7, { isFullTank: false }); fill(s, "2026-08-02", 10000, 40); fill(s, "2026-08-20", 11500, 30, 1.7, { isMissedPrevious: true }); fill(s, "2026-09-01", 12000, 35); eq(M.usage(s, v).seg.map((x) => M.r2(x.use)), [7]);
});
test("Hybrid: Strom zählt nicht als Liter", () => {
  const [s, v] = state({ drivetrain: "HYBRID" }); fill(s, "2026-08-01", 1000, 30); fill(s, "2026-08-05", 1200, 9, 0.35, { fuelOrChargeType: GRADES[7] }); fill(s, "2026-08-20", 1500, 20); eq(M.usage(s, v).seg.map((x) => M.r2(x.use)), [4]); assert.equal(M.unitFor(v, s.fuelEntries[1]), "kWh"); near(M.costs(s, v, NOW).fuel, 30 * 1.7 + 9 * 0.35 + 34);
});
test("Serie unter dem Ziel", () => { const [s, v] = state({ targetConsumption: 6.5 }); fill(s, "2026-07-01", 1000, 40); fill(s, "2026-07-10", 1500, 40); fill(s, "2026-07-20", 2000, 30); fill(s, "2026-07-30", 2500, 32); assert.equal(M.usage(s, v).streak, 2); });
test("Tankuhr schätzt aus Tempo und Verbrauch", () => {
  const [s, v] = state({ tankOrBatteryCapacity: 50 }); assert.equal(M.tank(s, v, NOW), null); fill(s, "2026-08-15", 10000, 50); fill(s, "2026-09-24", 11000, 60); fill(s, "2026-10-04", 11500, 30); v.currentOdometerKm = 11500;
  near(M.pace(s, v), 30); const t = M.tank(s, v, NOW); near(t.left, 50 - 18); near(t.range, 533.3, 0.1); assert.equal(M.tank(s, v, NOW + 100).left, 0); assert.ok(t.next > NOW); v.currentOdometerKm = 11900; near(M.tank(s, v, NOW).left, 26);
});
test("Tankuhr nach Teiltankung", () => { const [s, v] = state({ yearlyKmEstimate: 0, targetConsumption: 10 }); fill(s, "2026-10-01", 1000, 50); fill(s, "2026-10-14", 1300, 10, 1.7, { isFullTank: false }); near(M.tank(s, v, NOW).left, 50 - 30 + 10); });
test("Gefahrene Kilometer zwischen zwei Tagen", () => { const l = [[0, 1000], [10, 1100], [30, 1700]]; eq([M.driven(l, 5, 20), M.driven(l, -5, 40), M.driven([[1, 5]], 0, 9)], [350, 700, 0]); });
test("Preis gegen eigenen Schnitt", () => { const [s, v] = state(); fill(s, "2026-08-01", 1, 9, 1.7); fill(s, "2026-08-11", 2, 9, 1.8); fill(s, "2026-08-21", 3, 9, 1.7); near(M.price(s, v).diff, -0.05); });
test("Termine nach Datum und Kilometern", () => {
  const [s, v] = state({ currentOdometerKm: 50000, huDueEpochDay: NOW - 2, tireSet: "SUMMER" }); M.make(s, "maintenanceEntries", { vehicleId: 1, title: "Öl", category: "OIL_CHANGE", costEur: 100, dateEpochDay: NOW - 300, nextDueEpochDay: NOW + 200, nextDueOdometerKm: 50800 }); M.make(s, "maintenanceEntries", { vehicleId: 1, title: "Alt", isCompleted: true, nextDueEpochDay: NOW - 50 });
  eq(M.dues(s, v, NOW).map((x) => [x.title, x.status]), [["Hauptuntersuchung", "past"], ["Öl", "due"], ["Winterreifen aufziehen", "due"]]); assert.match(M.dues(s, v, NOW)[1].text, /in 7 Monaten oder in 800 km/);
});
test("Erledigen legt den nächsten Termin an", () => {
  const [s, v] = state({ currentOdometerKm: 50000, huDueEpochDay: NOW }); const p = M.make(s, "maintenanceEntries", { vehicleId: 1, title: "Batterie", dateEpochDay: NOW, nextDueEpochDay: NOW + 5 }); assert.equal(M.done(s, v).length, 0);
  M.finish(s, v, p.id, { day: NOW, cost: 20, odo: 50100, nextDay: null, nextKm: null }); assert.equal(s.maintenanceEntries.length, 1); assert.equal(M.done(s, v).length, 1); assert.equal(v.currentOdometerKm, 50100);
  const o = M.make(s, "maintenanceEntries", { vehicleId: 1, title: "Öl", costEur: 90, dateEpochDay: NOW - 365, nextDueEpochDay: NOW }); M.finish(s, v, o.id, { day: NOW, cost: 99, odo: 50100, nextDay: NOW + 365, nextKm: 65100 }); assert.ok(o.isCompleted); assert.equal(s.maintenanceEntries.at(-1).nextDueOdometerKm, 65100);
  M.finish(s, v, 0, { day: NOW, cost: 150, odo: 50100, nextDay: M.addMonths(NOW, 24) }); assert.equal(M.iso(v.huDueEpochDay), "2028-10-14"); assert.equal(s.maintenanceEntries.at(-1).category, "HU_TUV");
});
test("Kosten der letzten zwölf Monate", () => {
  const [s, v] = state({ annualInsuranceEur: 600, annualTaxEur: 120, currentOdometerKm: 12000 }); fill(s, "2026-09-01", 10000, 50, 2); fill(s, "2026-10-01", 11000, 50, 2); M.make(s, "maintenanceEntries", { vehicleId: 1, title: "x", category: "REPAIR", costEur: 80, dateEpochDay: d("2026-10-02") });
  const c = M.costs(s, v, NOW); eq([c.fuel, c.work, c.fixed, c.all, c.way], [200, 80, 120, 400, 2000]); near(c.perKm, 0.2); eq(c.byCat, [["REPAIR", 80]]); near(c.co2, 237); assert.equal(c.months.length, 12);
});
test("Rechner", () => { near(M.tripCost({ km: 500, use: 6, price: 1.7, people: 2, extra: 10 }).each, 30.5); near(M.commute({ oneWay: 25.8, days: 200, use: 6, price: 1.7 }).allowance, 1900); near(M.versus({ km: 10000, use: 7, price: 1.8, evUse: 17, evPrice: 0.35 }).save, 665); near(M.saving({ km: 10000, use: 7, price: 1.8, percent: 10 }).eur, 126); });
test("Beleg lesen", () => {
  const r = M.readReceipt("ARAL Station Weber\nSUPER E10\n42,35 l x 1,789 EUR/l\nSumme 75,76 EUR\nMwSt 19% 12,10 EUR\n12.10.2026 17:42\nkm-Stand 54.321", NOW); eq([r.station, r.type, r.quantity, r.price, r.total, r.day, r.odometer], ["Aral", GRADES[0], 42.35, 1.789, 75.76, d("2026-10-12"), 54321]);
  const e = M.readReceipt("IONITY GmbH\nHPC Ladevorgang\n31,200 kWh\nBetrag: 21,53 €", NOW); eq([e.station, e.type, e.quantity, e.price, e.total, e.day], ["Ionity", GRADES[9], 31.2, 0.69, 21.53, null]);
  assert.equal(M.readReceipt("TotalEnergies\nDiesel 40,00 l\n1,599 €/l", NOW).total, 63.96); assert.equal(M.readReceipt("Starkes Wochenende", NOW).station, ""); assert.equal(M.readReceipt("Datum 01.01.2030", NOW).day, null); assert.equal(M.readReceipt("Ultimate Diesel 1,899 EUR/L", NOW).type, GRADES[4]); assert.equal(M.readReceipt("", NOW).quantity, null);
});
test("Auffällige Eingaben", () => { const [s, v] = state(); fill(s, "2026-08-01", 10000, 40); fill(s, "2026-09-01", 11000, 40); const t = (day, o, q) => M.oddFill(s, v, { id: 0, timestampMillis: M.noon(d(day)), odometerKm: o, quantity: q, fuelOrChargeType: "Super E10" }); assert.match(t("2026-10-01", 9000, 30), /schon 11\.000/); assert.match(t("2026-08-15", 12000, 30), /erst 11\.000/); assert.match(t("2026-10-01", 12000, 80), /mehr, als/); assert.equal(t("2026-10-01", 12000, 45), ""); });
test("Vergleich nach Fahrweise", () => { const s = exampleState(defaultSettings()), u = M.usage(s, s.vehicles[0]), c = M.compare(u.seg, "drivingStyle"); assert.ok(c.length > 1 && c[0].use < c.at(-1).use); eq(M.compare(u.seg.slice(0, 1), "drivingStyle"), []); });
test("Fahrtenbuch", () => { const s = exampleState(defaultSettings()), v = s.vehicles[0], y = M.yearOf(M.today()), t = M.tripYear(s, v, y), u = M.tripYear(s, v, y - 1); near(t.by.BUSINESS + u.by.BUSINESS, 566); near(t.allowance + u.allowance, 169.8, 0.02); });
test("Beispiel ist stimmig", () => { const s = exampleState(defaultSettings()), v = s.vehicles[0], T = M.today(), u = M.usage(s, v); assert.ok(u.streak >= 3); assert.ok(u.avg > 5.8 && u.avg < 6.8); const t = M.tank(s, v, T); assert.ok(t.part > 0.4 && t.part < 0.95, String(t.part)); for (const e of s.fuelEntries) assert.equal(M.oddFill(s, s.vehicles.find((x) => x.id === e.vehicleId), e), ""); assert.ok(M.dues(s, v, T).length >= 4); });
test("CSV", () => { const s = exampleState(defaultSettings()), v = s.vehicles[0]; s.fuelEntries[0].notes = '=1+1;"x"'; const c = M.fuelCsv(s, v); assert.match(c, /"'=1\+1;""x"""/); assert.equal(c.trim().split("\r\n").length, 24); assert.match(M.workCsv(s, v), /Autohaus Weber/); assert.match(M.tripCsv(s, v), /Düsseldorf/); assert.match(M.report(s, v, M.today()), /Nächste Termine/); });
test("Sicherung hin und zurück", async () => { const s = exampleState(defaultSettings()), p = M.payload(s), b = M.readPayload(await M.decrypt(await M.encrypt(p, "geheim1"), "geheim1")); for (const k of M.LISTS) eq(b[k], s[k]); await assert.rejects(M.decrypt(await M.encrypt(p, "geheim1"), "falsch1")); assert.throws(() => M.readPayload({ vehicles: [{ id: 1 }] })); assert.throws(() => M.readPayload({ app: "GartenPilot", vehicles: [{ id: 1, tankOrBatteryCapacity: 1 }] })); });
test("Unbrauchbare Felder bekommen Vorgaben", () => { const p = M.readPayload({ app: "TankPilot", vehicles: [{ id: 3, name: "A", tankOrBatteryCapacity: "x", drivetrain: "toString" }], fuelEntries: [{ id: 1, vehicleId: 9 }, { id: 2, vehicleId: 3, quantity: 5 }] }); eq([p.vehicles[0].tankOrBatteryCapacity, p.vehicles[0].drivetrain, p.fuelEntries.length, p.checklistItems], [50, "PETROL", 1, []]); });
test("Sicherung der ersten Fassung", () => {
  const p = M.readPayload({ version: 1, vehicles: [{ id: "abc", name: "Golf", brand: "VW", model: "Golf 8", drivetrain: "PETROL", tankCapacity: 50, targetConsumption: 6, currentOdometerKm: 500, huDueDateIso: "2027-03-01", currentTireSet: "WINTER", defaultFuelGrade: "Super E10" }], fuelEntries: [{ id: "f", vehicleId: "abc", dateIso: "2026-05-01", odometerKm: 400, quantity: 30, pricePerUnitEur: 1.7, totalCostEur: 51, isFullTank: true, fuelGrade: "Super E10", station: "JET", note: "n" }], maintenance: [{ id: "a", vehicleId: "abc", dateIso: "2025-01-01", category: "TAX", title: "Steuer", costEur: 90, nextDueDateIso: "2026-01-01" }, { id: "b", vehicleId: "abc", dateIso: "2026-01-01", category: "TAX", title: "Steuer", costEur: 95, nextDueDateIso: "2027-01-01" }], trips: [{ id: "t", vehicleId: "abc", dateIso: "2026-05-02", distanceKm: 20, purpose: "BUSINESS", startPlace: "A", endPlace: "B" }], checklistItems: [{ id: "c", vehicleId: "abc", groupTitle: "Winter", text: "x", done: true }] });
  eq([p.vehicles[0].brandModel, M.iso(p.vehicles[0].huDueEpochDay), p.fuelEntries[0].stationName, M.iso(M.dayOf(p.fuelEntries[0].timestampMillis)), p.maintenanceEntries.map((m) => m.isCompleted), p.maintenanceEntries[0].category, p.tripEntries[0].destination, p.checklistItems[0].isDone], ["VW Golf 8", "2027-03-01", "JET", "2026-05-01", [true, false], "INSURANCE_TAX", "B", true]);
});
test("PIN", () => { assert.ok(M.verifyPin("1234", M.hashPin("1234"))); assert.equal(M.verifyPin("", M.hashPin("")), false); });
