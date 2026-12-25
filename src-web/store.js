import { LISTS, addMonths, make, noon, r2, r3, readPayload, today } from "./car.js";
import { CHECKLISTS } from "./data.js";

const KEY = "tankpilot.state.v2", OLD = "tankpilot.state.v1";
export const defaultSettings = () => ({ onboardingDone: false, theme: "tacho", darkMode: false, highContrast: false, reducedMotion: false, pinHash: null, biometricsEnabled: false, vehicleId: 0, remind: false, remindMinute: 1080, remindDays: 14 });
export function emptyState() { const s = { settings: defaultSettings() }; for (const k of LISTS) s[k] = []; return s; }
export function loadState() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p) return { ...emptyState(), ...p, settings: { ...defaultSettings(), ...p.settings } }; } catch {}
  try { const p = JSON.parse(localStorage.getItem(OLD)); if (p?.vehicles?.length) return { settings: { ...defaultSettings(), onboardingDone: true, pinHash: p.settings?.pinHash || null, biometricsEnabled: Boolean(p.settings?.biometricsEnabled) }, ...readPayload(p) }; } catch {}
  return emptyState();
}
export const saveState = (s) => localStorage.setItem(KEY, JSON.stringify(s));
export const savedRaw = () => localStorage.getItem(KEY);
export const clearState = () => { localStorage.removeItem(KEY); localStorage.removeItem(OLD); };

/** Legt die vier Listen für ein Fahrzeug an. */
export function addLists(s, v) { for (const [groupName, l] of Object.entries(CHECKLISTS)) l.forEach((title, i) => make(s, "checklistItems", { vehicleId: v.id, groupName, title, sortOrder: i })); }

/** Beispiel: ein Benziner und ein Motorrad, ein Jahr Tanken, Wartung, Fahrten. */
export function exampleState(settings) {
  const s = emptyState(), T = today(), v = make(s, "vehicles", { name: "Golf", brandModel: "VW Golf 1.5 TSI", licensePlate: "K-TP 2026", tankOrBatteryCapacity: 50, initialOdometerKm: 41200, targetConsumption: 6.4, yearlyKmEstimate: 13000, annualInsuranceEur: 548, annualTaxEur: 108, huDueEpochDay: addMonths(T, 5), tireSet: "WINTER", createdAtMillis: noon(T - 380) });
  const m = make(s, "vehicles", { name: "Motorrad", brandModel: "Yamaha MT-07", licensePlate: "K-MT 70", drivetrain: "MOTORCYCLE", fuelTypeLabel: "Super E5", tankOrBatteryCapacity: 14, initialOdometerKm: 12100, currentOdometerKm: 12980, targetConsumption: 4.6, yearlyKmEstimate: 3000, annualInsuranceEur: 142, annualTaxEur: 51, huDueEpochDay: addMonths(T, 14), createdAtMillis: noon(T - 200) });
  s.settings = { ...settings, onboardingDone: true, vehicleId: v.id };
  const use = [6.9, 7.1, 6.8, 6.6, 6.7, 6.3, 6.1, 6.4, 5.9, 6.2, 6.0, 6.5, 6.8, 6.3, 6.1, 5.8, 6.2, 6.0, 6.6, 6.4, 6.3, 6.1, 6.0], prices = [1.739, 1.759, 1.729, 1.749, 1.769, 1.719, 1.709, 1.739, 1.699, 1.729, 1.719, 1.759, 1.779, 1.749, 1.729, 1.709, 1.699, 1.739, 1.719, 1.729, 1.709, 1.719, 1.679], where = ["Aral", "JET", "Shell", "JET", "HEM", "star"], how = ["NORMAL", "CITY", "NORMAL", "AUTOBAHN", "NORMAL", "ECO"];
  let odo = 41200; use.forEach((u, i) => { const way = 520 + ((i * 47) % 110); odo += way; const q = r2((way * u) / 100); make(s, "fuelEntries", { vehicleId: v.id, timestampMillis: noon(T - 5 - (use.length - 1 - i) * 16), odometerKm: odo, quantity: q, pricePerUnitEur: prices[i], totalCostEur: r2(q * prices[i]), fuelOrChargeType: i % 5 === 3 ? "Super E5" : "Super E10", stationName: where[i % 6], drivingStyle: u >= 6.7 ? "CITY" : u <= 6.05 ? "ECO" : how[i % 6] === "CITY" ? "NORMAL" : how[i % 6] }); });
  v.currentOdometerKm = odo;
  [[150, 12320, 10.4], [118, 12540, 10.1], [84, 12765, 10.5], [52, 12980, 9.8]].forEach(([back, o, q]) => make(s, "fuelEntries", { vehicleId: m.id, timestampMillis: noon(T - back), odometerKm: o, quantity: q, pricePerUnitEur: r3(1.779), totalCostEur: r2(q * 1.779), fuelOrChargeType: "Super E5", stationName: "Shell" }));
  const work = (back, category, title, costEur, more = {}) => make(s, "maintenanceEntries", { vehicleId: v.id, dateEpochDay: T - back, category, title, costEur, ...more });
  work(338, "OIL_CHANGE", "Ölwechsel", 139.9, { odometerKm: 42300, workshopName: "Autohaus Weber", nextDueEpochDay: T + 27, nextDueOdometerKm: 57300, isRecurring: true, intervalMonths: 12, intervalKm: 15000 }); work(247, "TIRES", "Reifenwechsel", 39, { odometerKm: 45600, workshopName: "Reifen Schmitz", isCompleted: true }); work(196, "REPAIR", "Bremsbeläge vorn", 214.5, { odometerKm: 47400, workshopName: "Autohaus Weber" }); work(61, "TIRES", "Reifenwechsel", 39, { odometerKm: 52500, workshopName: "Reifen Schmitz", nextDueEpochDay: T + 118, isRecurring: true, intervalMonths: 6 }); work(33, "WASH_CARE", "Handwäsche und Wachs", 24.9);
  make(s, "maintenanceEntries", { vehicleId: v.id, dateEpochDay: T, category: "BATTERY", title: "Batterie prüfen lassen", nextDueEpochDay: T + 12, intervalMonths: 0 });
  [[3, "BUSINESS", "Köln", "Düsseldorf", 84, "Kundentermin"], [6, "PRIVATE", "Köln", "Bonn", 56, ""], [10, "BUSINESS", "Köln", "Aachen", 142, "Messe"], [17, "COMMUTE", "Zuhause", "Büro", 38, ""], [24, "BUSINESS", "Köln", "Essen", 148, "Schulung"], [31, "VACATION", "Köln", "Monschau", 176, "Wochenende"], [45, "BUSINESS", "Köln", "Dortmund", 192, "Kundentermin"]].forEach(([back, purpose, startLocation, destination, distanceKm, notes]) => make(s, "tripEntries", { vehicleId: v.id, dateEpochDay: T - back, purpose, startLocation, destination, distanceKm, notes }));
  addLists(s, v); addLists(s, m); s.checklistItems.filter((c) => c.vehicleId === v.id && c.groupName === "Winter").slice(0, 3).forEach((c) => (c.isDone = true)); return s;
}
