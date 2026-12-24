import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeSegments,
  computeVehicleStats,
  evaluateRadar,
  simulateTrip,
  compareEvVsIce,
  simulateEcoSavings,
  simulateCommute,
  parseReceiptText,
  buildFuelCsv,
  buildPlainTextSummary,
  exportPlainJson,
  importPlainJson,
  encryptBackup,
  decryptBackup,
  isEncryptedBackup,
  ALERT_SEVERITY,
} from "../src-web/domain.js";

const testVehicle = (overrides = {}) => ({
  id: 1,
  name: "Golf 8",
  brand: "VW",
  model: "Golf",
  licensePlate: "B-TP 100",
  drivetrain: "PETROL",
  tankCapacity: 50,
  targetConsumption: 6.0,
  currentOdometerKm: 10000,
  currentTireSet: "SUMMER",
  huDueDateIso: null,
  ...overrides,
});

const entry = (id, odo, qty, price, opts = {}) => ({
  id,
  vehicleId: 1,
  dateIso: opts.dateIso ?? "2026-06-01",
  odometerKm: odo,
  quantity: qty,
  pricePerUnitEur: price,
  totalCostEur: qty * price,
  isFullTank: opts.full ?? true,
  isMissedPrevious: opts.missed ?? false,
  fuelGrade: opts.fuelGrade ?? "Super E10",
  station: opts.station ?? "Aral",
  tireSet: opts.tire ?? "SUMMER",
  drivingStyle: opts.style ?? "NORMAL",
  note: opts.note ?? "",
  createdAt: id,
});

describe("TankPilotEnginesTest (20 Android unit tests ported 1:1)", () => {
  it("01. fullToFullConsumption_basicCalculation", () => {
    const segs = computeSegments([
      entry(1, 10000, 40, 1.80, { dateIso: "2026-05-01" }),
      entry(2, 10500, 30, 1.85, { dateIso: "2026-05-15" }),
    ]);
    assert.equal(segs[0].consumptionPer100, null);
    assert.equal(segs[1].distanceKm, 500);
    assert.ok(Math.abs(segs[1].consumptionPer100 - 6.0) < 0.01);
    assert.ok(Math.abs(segs[1].costPer100Km - 11.10) < 0.05);
  });

  it("02. partialRefuel_aggregatedIntoNextFullTank", () => {
    const segs = computeSegments([
      entry(1, 10000, 40, 1.80, { full: true }),
      entry(2, 10300, 15, 1.90, { full: false }),
      entry(3, 10600, 21, 1.80, { full: true }),
    ]);
    assert.equal(segs[1].consumptionPer100, null);
    assert.equal(segs[2].distanceKm, 600);
    assert.ok(Math.abs(segs[2].consumptionPer100 - 6.0) < 0.01);
    assert.equal(segs[2].aggregatedEntries, 2);
  });

  it("03. missedPrevious_resetsSegmentCalculation", () => {
    const segs = computeSegments([
      entry(1, 10000, 40, 1.80, { full: true }),
      entry(2, 11200, 45, 1.80, { full: true, missed: true }),
      entry(3, 11700, 30, 1.80, { full: true }),
    ]);
    assert.equal(segs[1].consumptionPer100, null);
    assert.equal(segs[2].distanceKm, 500);
    assert.ok(Math.abs(segs[2].consumptionPer100 - 6.0) < 0.01);
  });

  it("04. vehicleStats_weightedAverageAndCo2", () => {
    const v = testVehicle({ drivetrain: "PETROL", tankCapacity: 50, targetConsumption: 6.0 });
    const entries = [
      entry(1, 10000, 40, 1.80, { dateIso: "2026-05-01" }),
      entry(2, 10500, 30, 1.80, { dateIso: "2026-05-15" }),
      entry(3, 11500, 70, 1.80, { dateIso: "2026-06-01" }),
    ];
    const stats = computeVehicleStats(v, entries, []);
    assert.equal(stats.totalDistanceKm, 1500);
    assert.ok(Math.abs(stats.avgConsumption - 6.666) < 0.05);
    assert.ok(Math.abs(stats.bestConsumption - 6.0) < 0.01);
    assert.ok(Math.abs(stats.worstConsumption - 7.0) < 0.01);
    assert.ok(stats.totalCo2Kg > 300);
    assert.ok(stats.estimatedRangeKm > 700);
  });

  it("05. vehicleStats_evDrivetrainUsesKwhAndLowerCo2", () => {
    const v = testVehicle({ drivetrain: "EV", tankCapacity: 60, targetConsumption: 15.0 });
    const entries = [
      entry(1, 5000, 40, 0.35),
      entry(2, 5300, 45, 0.35),
    ];
    const stats = computeVehicleStats(v, entries, []);
    assert.ok(Math.abs(stats.avgConsumption - 15.0) < 0.01);
    assert.equal(stats.estimatedRangeKm, 400);
    assert.ok(stats.co2GramsPerKm < 70);
  });

  it("06. vehicleStats_emptyEntriesAreSafe", () => {
    const stats = computeVehicleStats(testVehicle(), [], []);
    assert.equal(stats.entryCount, 0);
    assert.equal(stats.avgConsumption, null);
    assert.equal(stats.totalCostEur, 0);
  });

  it("07. maintenanceRadar_detectsOverdueHu", () => {
    const alerts = evaluateRadar(testVehicle({ huDueDateIso: "2026-01-01" }), [], 12000, "2026-03-01");
    assert.ok(alerts.some((a) => a.id === "hu" && a.severity === ALERT_SEVERITY.OVERDUE));
  });

  it("08. maintenanceRadar_detectsDueSoonByKm", () => {
    const maint = [{ id: 1, vehicleId: 1, dateIso: "2026-01-10", category: "OIL_CHANGE", title: "Ölwechsel", costEur: 140, odometerKm: 10000, nextDueDateIso: null, nextDueOdometerKm: 25000 }];
    const alerts = evaluateRadar(testVehicle(), maint, 24000, "2026-06-01");
    assert.ok(alerts.some((a) => a.severity === ALERT_SEVERITY.DUE_SOON && a.kmRemaining === 1000));
  });

  it("09. maintenanceRadar_detectsWinterTireSeasonAlert", () => {
    const alerts = evaluateRadar(testVehicle({ currentTireSet: "SUMMER" }), [], 12000, "2026-11-15");
    assert.ok(alerts.some((a) => a.id === "tire_season" && a.severity === ALERT_SEVERITY.DUE_SOON));
  });

  it("10. simulator_tripCostAndSplit", () => {
    const res = simulateTrip({ distanceKm: 400, consumptionPer100: 6.5, pricePerUnit: 1.80, drivetrain: "PETROL", passengers: 2, tollsEur: 12 });
    assert.ok(Math.abs(res.energyNeeded - 26.0) < 0.01);
    assert.ok(Math.abs(res.fuelCostEur - 46.80) < 0.05);
    assert.ok(Math.abs(res.totalCostEur - 58.80) < 0.05);
    assert.ok(Math.abs(res.costPerPersonEur - 29.40) < 0.05);
  });

  it("11. simulator_evVsIceComparison", () => {
    const cmp = compareEvVsIce({ annualKm: 15000, iceConsumptionL100: 6.5, fuelPriceEur: 1.80, evConsumptionKwh100: 16.0, electricityPriceEur: 0.35 });
    assert.ok(cmp.annualSavingsEur > 800);
    assert.ok(cmp.co2SavingsKgPerYear > 1000);
  });

  it("12. simulator_ecoSavings", () => {
    const eco = simulateEcoSavings({ annualKm: 12000, currentConsumption: 7.0, targetReductionPercent: 10, pricePerUnit: 1.80 });
    assert.ok(Math.abs(eco.improvedConsumption - 6.3) < 0.01);
    assert.ok(Math.abs(eco.savedUnitsPerYear - 84.0) < 0.1);
    assert.ok(Math.abs(eco.savedEurPerYear - 151.2) < 0.5);
  });

  it("13. simulator_commutePendlerpauschale", () => {
    const c = simulateCommute({ oneWayKm: 30, workDaysPerYear: 220, consumptionPer100: 6.0, pricePerUnit: 1.80 });
    assert.equal(c.annualCommuteKm, 13200);
    assert.ok(Math.abs(c.pendlerPauschaleEur - 2156.0) < 0.1);
  });

  it("14. ocrParser_germanFuelReceipt", () => {
    const text = "ARAL Tankstelle Musterstadt\nDatum: 14.07.2026 17:42\nSuper E10\n42,35 L x 1,789 EUR/L\nSumme: 75,76 EUR\nEC-KARTE";
    const parsed = parseReceiptText(text);
    assert.equal(parsed.station, "ARAL");
    assert.equal(parsed.fuelGrade, "Super E10");
    assert.equal(parsed.dateIso, "2026-07-14");
    assert.ok(Math.abs(parsed.quantity - 42.35) < 0.01);
    assert.ok(Math.abs(parsed.pricePerUnitEur - 1.789) < 0.001);
    assert.ok(Math.abs(parsed.totalCostEur - 75.76) < 0.01);
  });

  it("15. ocrParser_evChargingReceipt", () => {
    const text = "EnBW mobility+ Schnellladen\n2026-08-03\n38,40 kWh\n0,59 €/kWh\nGesamtbetrag 22,66 €";
    const parsed = parseReceiptText(text);
    assert.equal(parsed.station, "ENBW");
    assert.equal(parsed.fuelGrade, "Ladestrom");
    assert.equal(parsed.dateIso, "2026-08-03");
    assert.ok(Math.abs(parsed.quantity - 38.40) < 0.01);
    assert.ok(Math.abs(parsed.totalCostEur - 22.66) < 0.01);
  });

  it("16. ocrParser_derivesMissingPrice", () => {
    const parsed = parseReceiptText("SHELL\n40,00 L\nSumme 72,00 EUR");
    assert.ok(Math.abs(parsed.pricePerUnitEur - 1.80) < 0.01);
  });

  it("17. cryptoBackup_encryptAndDecryptRoundtrip", async () => {
    const payload = { vehicles: [testVehicle()], fuelEntries: [entry(1, 10000, 40, 1.80)], maintenance: [], trips: [], checklistItems: [] };
    const encrypted = await encryptBackup(payload, "SehrSicher2026!");
    assert.equal(isEncryptedBackup(encrypted), true);
    assert.equal(encrypted.includes("Golf 8"), false);
    const decrypted = await decryptBackup(encrypted, "SehrSicher2026!");
    assert.equal(decrypted.vehicles.length, 1);
    assert.equal(decrypted.vehicles[0].name, "Golf 8");
    assert.equal(decrypted.fuelEntries.length, 1);
  });

  it("18. cryptoBackup_wrongPasswordFails", async () => {
    const payload = { vehicles: [testVehicle()], fuelEntries: [], maintenance: [], trips: [], checklistItems: [] };
    const encrypted = await encryptBackup(payload, "CorrectPass123");
    await assert.rejects(() => decryptBackup(encrypted, "WrongPass123"));
  });

  it("19. cryptoBackup_plainJsonRoundtrip", () => {
    const payload = { vehicles: [testVehicle()], fuelEntries: [entry(1, 10000, 40, 1.80)], maintenance: [], trips: [], checklistItems: [] };
    const json = exportPlainJson(payload);
    const parsed = importPlainJson(json);
    assert.equal(parsed.vehicles[0].name, "Golf 8");
    assert.equal(parsed.fuelEntries[0].odometerKm, 10000);
  });

  it("20. exportEngine_csvAndSummaryContainExpectedValues", () => {
    const v = testVehicle();
    const entries = [entry(1, 10000, 40, 1.80), entry(2, 10500, 30, 1.80, { note: "Urlaub; Autobahn" })];
    const csv = buildFuelCsv(v, entries);
    assert.ok(csv.includes("Datum;Kilometerstand;"));
    assert.ok(csv.includes('"Urlaub; Autobahn"'));
    assert.ok(csv.includes("6,00"));
    const stats = computeVehicleStats(v, entries, []);
    const txt = buildPlainTextSummary(v, stats);
    assert.ok(txt.includes("TankPilot Fahrzeugbericht"));
    assert.ok(txt.includes("Golf 8"));
    assert.ok(txt.includes("100 % offline"));
  });
});
