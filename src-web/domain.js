/**
 * TankPilot iOS - Offline Domain Engine
 * 1:1 port of Android Entities.kt, ConsumptionEngine.kt, MaintenanceRadarEngine.kt,
 * SimulatorEngine.kt, ReceiptOcrParser.kt, ExportEngine.kt, CryptoBackupEngine.kt, Templates.kt.
 * Copyright (c) 2026 Andrej Uvalic. Alle Rechte vorbehalten.
 */

export const DRIVETRAINS = {
  PETROL: { id: "PETROL", label: "Benzin", unit: "L", per100Unit: "L/100 km", priceUnit: "€/L", co2KgPerUnit: 2.37, isElectric: false },
  DIESEL: { id: "DIESEL", label: "Diesel", unit: "L", per100Unit: "L/100 km", priceUnit: "€/L", co2KgPerUnit: 2.65, isElectric: false },
  HYBRID: { id: "HYBRID", label: "Hybrid / PHEV", unit: "L", per100Unit: "L/100 km", priceUnit: "€/L", co2KgPerUnit: 2.37, isElectric: false },
  EV: { id: "EV", label: "Elektro (BEV)", unit: "kWh", per100Unit: "kWh/100 km", priceUnit: "€/kWh", co2KgPerUnit: 0.36, isElectric: true },
  LPG_CNG: { id: "LPG_CNG", label: "LPG / CNG", unit: "L", per100Unit: "L/100 km", priceUnit: "€/L", co2KgPerUnit: 1.64, isElectric: false },
  MOTORCYCLE: { id: "MOTORCYCLE", label: "Motorrad", unit: "L", per100Unit: "L/100 km", priceUnit: "€/L", co2KgPerUnit: 2.37, isElectric: false },
};

export const TIRE_SETS = {
  SUMMER: { id: "SUMMER", label: "Sommerreifen" },
  WINTER: { id: "WINTER", label: "Winterreifen" },
  ALL_SEASON: { id: "ALL_SEASON", label: "Ganzjahresreifen" },
};

export const DRIVING_STYLES = {
  ECO: { id: "ECO", label: "Eco" },
  NORMAL: { id: "NORMAL", label: "Normal" },
  CITY: { id: "CITY", label: "Stadt" },
  AUTOBAHN: { id: "AUTOBAHN", label: "Autobahn" },
  FAST: { id: "FAST", label: "Sportlich" },
};

export const MAINTENANCE_CATEGORIES = {
  INSPECTION: { id: "INSPECTION", label: "Inspektion" },
  OIL_CHANGE: { id: "OIL_CHANGE", label: "Ölwechsel" },
  HU_TUV: { id: "HU_TUV", label: "HU / TÜV" },
  TIRES: { id: "TIRES", label: "Reifen / Wechsel" },
  BRAKES: { id: "BRAKES", label: "Bremsen" },
  BATTERY: { id: "BATTERY", label: "Batterie" },
  INSURANCE: { id: "INSURANCE", label: "Versicherung" },
  TAX: { id: "TAX", label: "Kfz-Steuer" },
  REPAIR: { id: "REPAIR", label: "Reparatur" },
  OTHER: { id: "OTHER", label: "Sonstiges" },
};

export const TRIP_PURPOSES = {
  PRIVATE: { id: "PRIVATE", label: "Privat" },
  COMMUTE: { id: "COMMUTE", label: "Arbeitsweg" },
  BUSINESS: { id: "BUSINESS", label: "Geschäftlich" },
  VACATION: { id: "VACATION", label: "Urlaub" },
};

export const ALERT_SEVERITY = {
  OVERDUE: "OVERDUE",
  DUE_SOON: "DUE_SOON",
  OK: "OK",
};

export const ACCENT_THEMES = [
  { id: "ocean", name: "Ozean-Blau", primary: "#38BDF8", secondary: "#0EA5E9" },
  { id: "emerald", name: "Eco-Smaragd", primary: "#34D399", secondary: "#10B981" },
  { id: "amber", name: "Cockpit-Bernstein", primary: "#F59E0B", secondary: "#D97706" },
  { id: "coral", name: "Sport-Koralle", primary: "#FB7185", secondary: "#E11D48" },
];

export const VEHICLE_TEMPLATES = [
  { label: "VW Golf 8 (Benzin)", brand: "VW", model: "Golf 8 1.5 TSI", drivetrain: "PETROL", tankCapacity: 50, targetConsumption: 6.0, defaultFuelGrade: "Super E10", licensePlate: "B-VW 800" },
  { label: "Skoda Octavia TDI (Diesel)", brand: "Skoda", model: "Octavia 2.0 TDI", drivetrain: "DIESEL", tankCapacity: 50, targetConsumption: 5.0, defaultFuelGrade: "Diesel", licensePlate: "M-SK 200" },
  { label: "Tesla Model 3 (Elektro)", brand: "Tesla", model: "Model 3 Highland", drivetrain: "EV", tankCapacity: 60, targetConsumption: 14.5, defaultFuelGrade: "DC Schnellladen", licensePlate: "HH-EV 33E" },
  { label: "Toyota Corolla Hybrid", brand: "Toyota", model: "Corolla 1.8 Hybrid", drivetrain: "HYBRID", tankCapacity: 43, targetConsumption: 4.8, defaultFuelGrade: "Super E10", licensePlate: "K-HY 180" },
  { label: "Yamaha MT-07 (Motorrad)", brand: "Yamaha", model: "MT-07", drivetrain: "MOTORCYCLE", tankCapacity: 14, targetConsumption: 4.3, defaultFuelGrade: "Super E5", licensePlate: "S-MT 70" },
];

export const FUEL_GRADES_BY_DRIVETRAIN = {
  PETROL: ["Super E10", "Super E5", "Super Plus 98", "V-Power / Ultimate"],
  DIESEL: ["Diesel", "Premium Diesel", "HVO100"],
  HYBRID: ["Super E10", "Super E5", "AC Laden", "DC Laden"],
  EV: ["AC Wallbox", "AC Öffentlich", "DC Schnellladen", "Supercharger", "PV-Überschuss"],
  LPG_CNG: ["LPG Autogas", "CNG Erdgas", "Super E10"],
  MOTORCYCLE: ["Super E5", "Super Plus 98", "Super E10"],
};

export const CHECKLIST_TEMPLATES = [
  { id: "winter", title: "Winter-Check", items: ["Winterreifen montiert (min. 4 mm Profil)", "Frostschutz Scheibenwaschanlage (-20 °C)", "Kühlmittel-Frostschutz geprüft", "Starterbatterie Spannung geprüft", "Eiskratzer, Handfeger & Enteiserspray im Auto", "Scheibenwischerblätter schlierenfrei"] },
  { id: "urlaub", title: "Urlaubs- & Langstrecken-Check", items: ["Reifendruck für volle Beladung angepasst", "Ölstand & Kühlwasser geprüft", "Verbandkasten (Ablaufdatum), Warnwesten & Warndreieck", "Vignette / Mautbox / Umweltplakette bereit", "Grüne Versicherungskarte & Fahrzeugschein dabei", "Ladekabel / Adapter (EV/PHEV) eingepackt"] },
  { id: "hu", title: "HU / TÜV Vorbereitung", items: ["Alle Lichter, Blinker & Bremslichter funktionieren", "Hupe & Scheibenwischer okay", "Reifenprofil ≥ 1,6 mm & keine Risse", "Keine Warnleuchten im Cockpit", "Fahrzeugschein (Zulassungsbescheinigung Teil I) & ABEs dabei", "Verbandkasten & Warndreieck vollständig"] },
];

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function isoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(str) {
  if (!str) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str).trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function daysBetween(fromIso, toIso) {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function monthKey(iso) {
  return String(iso || "").slice(0, 7);
}

export function formatDe(val, decimals = 2) {
  if (val == null || Number.isNaN(val)) return "–";
  return Number(val).toFixed(decimals).replace(".", ",");
}

export function formatEur(val) {
  return `${formatDe(val, 2)} €`;
}

export function formatDateDe(iso) {
  const d = parseIsoDate(iso);
  if (!d) return iso || "–";
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

export function drivetrainInfo(id) {
  return DRIVETRAINS[id] || DRIVETRAINS.PETROL;
}

// =========================================================================
// ConsumptionEngine (1:1 port of ConsumptionEngine.kt)
// =========================================================================

export function computeSegments(entries) {
  if (!entries || !entries.length) return [];
  const sorted = [...entries].sort((a, b) => {
    if (a.odometerKm !== b.odometerKm) return a.odometerKm - b.odometerKm;
    if (a.dateIso !== b.dateIso) return a.dateIso.localeCompare(b.dateIso);
    return (a.createdAt || 0) - (b.createdAt || 0);
  });

  const result = [];
  let lastFullOdo = null;
  let pendingQty = 0;
  let pendingCost = 0;

  for (const e of sorted) {
    if (e.isMissedPrevious) {
      lastFullOdo = e.isFullTank ? e.odometerKm : null;
      pendingQty = 0;
      pendingCost = 0;
      result.push({ entry: e, distanceKm: null, consumptionPer100: null, costPer100Km: null, aggregatedEntries: 1 });
      continue;
    }

    if (e.isFullTank) {
      if (lastFullOdo == null) {
        lastFullOdo = e.odometerKm;
        pendingQty = 0;
        pendingCost = 0;
        result.push({ entry: e, distanceKm: null, consumptionPer100: null, costPer100Km: null, aggregatedEntries: 1 });
      } else {
        const dist = e.odometerKm - lastFullOdo;
        const totalQty = pendingQty + e.quantity;
        const totalCost = pendingCost + e.totalCostEur;
        if (dist > 0 && totalQty > 0) {
          const cons = (totalQty / dist) * 100.0;
          const c100 = (totalCost / dist) * 100.0;
          result.push({
            entry: e,
            distanceKm: dist,
            consumptionPer100: cons,
            costPer100Km: c100,
            aggregatedEntries: pendingQty > 0 ? 2 : 1,
          });
        } else {
          result.push({ entry: e, distanceKm: null, consumptionPer100: null, costPer100Km: null, aggregatedEntries: 1 });
        }
        lastFullOdo = e.odometerKm;
        pendingQty = 0;
        pendingCost = 0;
      }
    } else {
      if (lastFullOdo != null) {
        pendingQty += e.quantity;
        pendingCost += e.totalCostEur;
      }
      result.push({ entry: e, distanceKm: null, consumptionPer100: null, costPer100Km: null, aggregatedEntries: 1 });
    }
  }
  return result;
}

export function computeVehicleStats(vehicle, entries, maintenance) {
  const dt = drivetrainInfo(vehicle.drivetrain);
  const segs = computeSegments(entries);
  const validCons = segs.filter((s) => s.consumptionPer100 != null);
  const sorted = [...entries].sort((a, b) => a.odometerKm - b.odometerKm);

  const totalDistanceKm = sorted.length >= 2
    ? Math.max(0, sorted[sorted.length - 1].odometerKm - sorted[0].odometerKm)
    : 0;
  const latestOdometerKm = Math.max(
    vehicle.currentOdometerKm || 0,
    sorted.length ? sorted[sorted.length - 1].odometerKm : 0,
  );
  const totalFuelQty = entries.reduce((a, e) => a + (e.quantity || 0), 0);
  const totalFuelCostEur = entries.reduce((a, e) => a + (e.totalCostEur || 0), 0);
  const totalMaintenanceCostEur = (maintenance || []).reduce((a, m) => a + (m.costEur || 0), 0);
  const totalCostEur = totalFuelCostEur + totalMaintenanceCostEur;

  let avgConsumption = null;
  if (validCons.length) {
    const sumDist = validCons.reduce((a, s) => a + (s.distanceKm || 0), 0);
    const sumConsWeighted = validCons.reduce((a, s) => a + (s.consumptionPer100 * (s.distanceKm || 0) / 100.0), 0);
    avgConsumption = sumDist > 0 ? (sumConsWeighted / sumDist) * 100.0 : null;
  }

  const lastConsumption = validCons.length ? validCons[validCons.length - 1].consumptionPer100 : null;
  const bestConsumption = validCons.length ? Math.min(...validCons.map((s) => s.consumptionPer100)) : null;
  const worstConsumption = validCons.length ? Math.max(...validCons.map((s) => s.consumptionPer100)) : null;

  let avgPricePerUnit = null;
  if (entries.length) {
    if (totalFuelQty > 0) avgPricePerUnit = totalFuelCostEur / totalFuelQty;
    else avgPricePerUnit = entries.reduce((a, e) => a + (e.pricePerUnitEur || 0), 0) / entries.length;
  }

  let fuelCostPer100Km = null;
  if (validCons.length) {
    fuelCostPer100Km = validCons.reduce((a, s) => a + (s.costPer100Km || 0), 0) / validCons.length;
  } else if (avgConsumption != null && avgPricePerUnit != null) {
    fuelCostPer100Km = avgConsumption * avgPricePerUnit;
  }

  const totalCostPerKm = totalDistanceKm > 0 ? totalCostEur / totalDistanceKm : null;
  const estimatedRangeKm = avgConsumption != null && avgConsumption > 0 && vehicle.tankCapacity > 0
    ? Math.round((vehicle.tankCapacity / avgConsumption) * 100)
    : null;
  const totalCo2Kg = totalFuelQty * dt.co2KgPerUnit;
  const co2GramsPerKm = avgConsumption != null ? Math.round((avgConsumption * dt.co2KgPerUnit * 1000) / 100) : null;

  let efficiencyScore = null;
  if (avgConsumption != null && vehicle.targetConsumption > 0) {
    const ratio = vehicle.targetConsumption / avgConsumption;
    efficiencyScore = Math.max(20, Math.min(100, Math.round(ratio * 85)));
  }

  const byMonth = new Map();
  for (const e of entries) {
    const k = monthKey(e.dateIso);
    if (!byMonth.has(k)) byMonth.set(k, { fuelEur: 0, maintEur: 0, qty: 0 });
    const row = byMonth.get(k);
    row.fuelEur += e.totalCostEur || 0;
    row.qty += e.quantity || 0;
  }
  for (const m of maintenance || []) {
    const k = monthKey(m.dateIso);
    if (!byMonth.has(k)) byMonth.set(k, { fuelEur: 0, maintEur: 0, qty: 0 });
    byMonth.get(k).maintEur += m.costEur || 0;
  }
  const monthlyStats = [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([monthLabel, v]) => ({
      monthLabel,
      fuelCostEur: v.fuelEur,
      maintenanceCostEur: v.maintEur,
      totalEur: v.fuelEur + v.maintEur,
      quantity: v.qty,
    }));

  const byTire = new Map();
  for (const s of validCons) {
    const t = s.entry.tireSet || "SUMMER";
    if (!byTire.has(t)) byTire.set(t, []);
    byTire.get(t).push(s.consumptionPer100);
  }
  const byTireAvg = {};
  for (const [k, list] of byTire.entries()) {
    byTireAvg[k] = list.reduce((a, b) => a + b, 0) / list.length;
  }

  const byStyle = new Map();
  for (const s of validCons) {
    const st = s.entry.drivingStyle || "NORMAL";
    if (!byStyle.has(st)) byStyle.set(st, []);
    byStyle.get(st).push(s.consumptionPer100);
  }
  const byStyleAvg = {};
  for (const [k, list] of byStyle.entries()) {
    byStyleAvg[k] = list.reduce((a, b) => a + b, 0) / list.length;
  }

  return {
    totalDistanceKm,
    totalFuelQty,
    totalFuelCostEur,
    totalMaintenanceCostEur,
    totalCostEur,
    avgConsumption,
    lastConsumption,
    bestConsumption,
    worstConsumption,
    avgPricePerUnit,
    fuelCostPer100Km,
    totalCostPerKm,
    estimatedRangeKm,
    totalCo2Kg,
    co2GramsPerKm,
    efficiencyScore,
    entryCount: entries.length,
    latestOdometerKm,
    monthlyStats,
    byTireAvg,
    byStyleAvg,
  };
}

// =========================================================================
// MaintenanceRadarEngine (1:1 port of MaintenanceRadarEngine.kt)
// =========================================================================

export function evaluateRadar(vehicle, maintenance, currentOdometerKm, todayIso = isoDate()) {
  const alerts = [];
  const today = parseIsoDate(todayIso) || new Date();

  if (vehicle.huDueDateIso) {
    const days = daysBetween(todayIso, vehicle.huDueDateIso);
    if (days < 0) {
      alerts.push({ id: "hu", title: "HU / TÜV überfällig!", subtitle: `Seit ${-days} Tagen abgelaufen (${vehicle.huDueDateIso})`, severity: ALERT_SEVERITY.OVERDUE, daysRemaining: days, kmRemaining: null });
    } else if (days <= 60) {
      alerts.push({ id: "hu", title: "HU / TÜV steht an", subtitle: `Noch ${days} Tage bis ${vehicle.huDueDateIso}`, severity: ALERT_SEVERITY.DUE_SOON, daysRemaining: days, kmRemaining: null });
    } else {
      alerts.push({ id: "hu", title: "HU / TÜV gültig", subtitle: `Fällig am ${vehicle.huDueDateIso} (noch ${days} Tage)`, severity: ALERT_SEVERITY.OK, daysRemaining: days, kmRemaining: null });
    }
  }

  const m = today.getMonth() + 1;
  if (vehicle.currentTireSet === "SUMMER" && (m >= 10 || m <= 3)) {
    alerts.push({ id: "tire_season", title: "Winterreifen empfohlen (O bis O)", subtitle: "Aktuell sind Sommerreifen montiert. Bei Kälte/Glätte rechtzeitig wechseln.", severity: ALERT_SEVERITY.DUE_SOON, daysRemaining: null, kmRemaining: null });
  } else if (vehicle.currentTireSet === "WINTER" && m >= 5 && m <= 9) {
    alerts.push({ id: "tire_season", title: "Sommerreifen-Saison", subtitle: "Winterreifen im Sommer erhöhen Verschleiß und Verbrauch.", severity: ALERT_SEVERITY.DUE_SOON, daysRemaining: null, kmRemaining: null });
  }

  const latestByCat = new Map();
  for (const item of maintenance || []) {
    const prev = latestByCat.get(item.category);
    if (!prev || item.dateIso > prev.dateIso) latestByCat.set(item.category, item);
  }

  for (const item of latestByCat.values()) {
    const daysLeft = item.nextDueDateIso ? daysBetween(todayIso, item.nextDueDateIso) : null;
    const kmLeft = item.nextDueOdometerKm != null ? item.nextDueOdometerKm - currentOdometerKm : null;
    if (daysLeft == null && kmLeft == null) continue;

    let severity = ALERT_SEVERITY.OK;
    if ((daysLeft != null && daysLeft < 0) || (kmLeft != null && kmLeft < 0)) severity = ALERT_SEVERITY.OVERDUE;
    else if ((daysLeft != null && daysLeft <= 30) || (kmLeft != null && kmLeft <= 1500)) severity = ALERT_SEVERITY.DUE_SOON;

    const parts = [];
    if (daysLeft != null) parts.push(daysLeft < 0 ? `${-daysLeft} Tage überfällig` : `in ${daysLeft} Tagen`);
    if (kmLeft != null) parts.push(kmLeft < 0 ? `${-kmLeft} km überfällig` : `in ${kmLeft} km`);

    alerts.push({
      id: `maint_${item.id}`,
      title: item.title || (MAINTENANCE_CATEGORIES[item.category]?.label || "Wartung"),
      subtitle: parts.join(" · "),
      severity,
      daysRemaining: daysLeft,
      kmRemaining: kmLeft,
    });
  }

  const rank = { OVERDUE: 0, DUE_SOON: 1, OK: 2 };
  alerts.sort((a, b) => rank[a.severity] - rank[b.severity]);
  return alerts;
}

// =========================================================================
// SimulatorEngine (1:1 port of SimulatorEngine.kt)
// =========================================================================

export function simulateTrip({ distanceKm, consumptionPer100, pricePerUnit, drivetrain = "PETROL", passengers = 1, tollsEur = 0 }) {
  const dt = drivetrainInfo(drivetrain);
  const d = Math.max(0, Number(distanceKm) || 0);
  const c = Math.max(0, Number(consumptionPer100) || 0);
  const p = Math.max(0, Number(pricePerUnit) || 0);
  const pax = Math.max(1, Number(passengers) || 1);
  const tolls = Math.max(0, Number(tollsEur) || 0);
  const energyNeeded = (d * c) / 100.0;
  const fuelCost = energyNeeded * p;
  const totalCost = fuelCost + tolls;
  return {
    distanceKm: d,
    energyNeeded,
    fuelCostEur: fuelCost,
    totalCostEur: totalCost,
    costPerPersonEur: totalCost / pax,
    co2Kg: energyNeeded * dt.co2KgPerUnit,
  };
}

export function compareEvVsIce({ annualKm, iceConsumptionL100, fuelPriceEur, evConsumptionKwh100, electricityPriceEur, iceCo2PerLiter = 2.37, evCo2PerKwh = 0.36 }) {
  const km = Math.max(0, Number(annualKm) || 0);
  const iceLiters = (km * iceConsumptionL100) / 100.0;
  const evKwh = (km * evConsumptionKwh100) / 100.0;
  const iceCost = iceLiters * fuelPriceEur;
  const evCost = evKwh * electricityPriceEur;
  return {
    iceAnnualCostEur: iceCost,
    evAnnualCostEur: evCost,
    annualSavingsEur: iceCost - evCost,
    fiveYearSavingsEur: (iceCost - evCost) * 5.0,
    iceCo2KgPerYear: iceLiters * iceCo2PerLiter,
    evCo2KgPerYear: evKwh * evCo2PerKwh,
    co2SavingsKgPerYear: iceLiters * iceCo2PerLiter - evKwh * evCo2PerKwh,
  };
}

export function simulateEcoSavings({ annualKm, currentConsumption, targetReductionPercent, pricePerUnit, drivetrain = "PETROL" }) {
  const dt = drivetrainInfo(drivetrain);
  const km = Math.max(0, Number(annualKm) || 0);
  const cur = Math.max(0, Number(currentConsumption) || 0);
  const pct = Math.max(0, Math.min(40, Number(targetReductionPercent) || 0));
  const improved = cur * (1.0 - pct / 100.0);
  const savedUnits = (km * (cur - improved)) / 100.0;
  return {
    improvedConsumption: improved,
    savedUnitsPerYear: savedUnits,
    savedEurPerYear: savedUnits * Math.max(0, Number(pricePerUnit) || 0),
    savedCo2KgPerYear: savedUnits * dt.co2KgPerUnit,
  };
}

export function simulateCommute({ oneWayKm, workDaysPerYear = 220, consumptionPer100, pricePerUnit }) {
  const annualKm = Math.max(0, oneWayKm) * 2 * Math.max(0, workDaysPerYear);
  const energy = (annualKm * Math.max(0, consumptionPer100)) / 100.0;
  const fuelCost = energy * Math.max(0, pricePerUnit);
  const first20 = Math.min(Math.max(0, oneWayKm), 20) * 0.30;
  const over20 = Math.max(0, oneWayKm - 20) * 0.38;
  const pendler = (first20 + over20) * Math.max(0, workDaysPerYear);
  return { annualCommuteKm: annualKm, annualFuelCostEur: fuelCost, pendlerPauschaleEur: pendler };
}

// =========================================================================
// ReceiptOcrParser (1:1 port of ReceiptOcrParser.kt)
// =========================================================================

const KNOWN_BRANDS = [
  "ARAL", "SHELL", "TOTALENERGIES", "TOTAL", "ESSO", "JET", "ORLEN", "STAR",
  "HEM", "AGIP", "ENI", "OMV", "AVIA", "BFT", "CLASSIC", "WESTFALEN",
  "OIL!", "RAIFFEISEN", "SPRINT", "SB-TANK", "TESLA", "ENBW", "IONITY", "FASTNED", "EWE GO", "ALLEGO",
];

function parseGermanDecimal(str) {
  const cleaned = String(str || "").replace(/\s+/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseReceiptText(rawText) {
  const normalized = String(rawText || "").replace(/\r/g, "\n");
  const lines = normalized.split("\n").map((l) => l.trim()).filter(Boolean);
  const upper = normalized.toUpperCase();

  const station = KNOWN_BRANDS.find((b) => upper.includes(b)) || null;

  let fuelGrade = null;
  if (upper.includes("SUPER E10") || upper.includes(" E10")) fuelGrade = "Super E10";
  else if (upper.includes("SUPER E5") || upper.includes(" E5")) fuelGrade = "Super E5";
  else if (upper.includes("SUPER PLUS") || upper.includes("98 OKTAN") || upper.includes("ULTIMATE 102")) fuelGrade = "Super Plus";
  else if (upper.includes("V-POWER")) fuelGrade = "V-Power";
  else if (upper.includes("DIESEL")) fuelGrade = "Diesel";
  else if (upper.includes("AUTOGAS") || upper.includes("LPG")) fuelGrade = "LPG";
  else if (upper.includes("KWH") || upper.includes("LADESTROM") || upper.includes("SUPERCHARGER")) fuelGrade = "Ladestrom";

  let dateIso = null;
  const isoM = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(normalized);
  if (isoM) {
    dateIso = `${isoM[1]}-${isoM[2]}-${isoM[3]}`;
  } else {
    const deM = /\b(\d{2})\.(\d{2})\.(20\d{2}|\d{2})\b/.exec(normalized);
    if (deM) {
      const yr = deM[3].length === 2 ? `20${deM[3]}` : deM[3];
      dateIso = `${yr}-${deM[2]}-${deM[1]}`;
    }
  }

  let quantity = null;
  let pricePerUnit = null;
  let totalCost = null;

  const qtyRe = /(\d{1,3}[.,]\d{2,3})\s*(?:L|LITER|KWH)\b/i;
  const priceRe = /(\d[.,]\d{2,3})\s*(?:€|EUR)?\s*\/\s*(?:L|KWH)/i;
  const totalRe = /(?:SUMME|GESAMT|TOTAL|BETRAG|ZU ZAHLEN|EC-KARTE|BAR|VISA|MASTERCARD)[^\d]{0,16}(\d{1,4}[.,]\d{2})/i;
  const eurRe = /(\d{1,4}[.,]\d{2})\s*(?:€|EUR)/i;

  for (const line of lines) {
    if (quantity == null) {
      const q = qtyRe.exec(line);
      if (q) quantity = parseGermanDecimal(q[1]);
    }
    if (pricePerUnit == null) {
      const p = priceRe.exec(line);
      if (p) pricePerUnit = parseGermanDecimal(p[1]);
    }
    if (totalCost == null) {
      const t = totalRe.exec(line);
      if (t) totalCost = parseGermanDecimal(t[1]);
    }
  }

  if (totalCost == null) {
    const amounts = [];
    for (const line of lines) {
      const m = eurRe.exec(line);
      if (m) {
        const v = parseGermanDecimal(m[1]);
        if (v != null) amounts.push(v);
      }
    }
    if (amounts.length) totalCost = Math.max(...amounts);
  }

  if (pricePerUnit == null && quantity != null && quantity > 0 && totalCost != null) {
    pricePerUnit = Math.round((totalCost / quantity) * 1000) / 1000;
  } else if (totalCost == null && quantity != null && pricePerUnit != null) {
    totalCost = Math.round(quantity * pricePerUnit * 100) / 100;
  } else if (quantity == null && totalCost != null && pricePerUnit != null && pricePerUnit > 0) {
    quantity = Math.round((totalCost / pricePerUnit) * 100) / 100;
  }

  return {
    station,
    fuelGrade,
    quantity,
    pricePerUnitEur: pricePerUnit,
    totalCostEur: totalCost,
    dateIso,
    rawText: String(rawText || ""),
  };
}

// =========================================================================
// ExportEngine (1:1 port of ExportEngine.kt)
// =========================================================================

function escCsv(val) {
  const s = String(val ?? "");
  return (s.includes(";") || s.includes('"') || s.includes("\n"))
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

export function buildFuelCsv(vehicle, entries) {
  const dt = drivetrainInfo(vehicle.drivetrain);
  const segs = computeSegments(entries);
  const header = `Datum;Kilometerstand;Menge (${dt.unit});Preis (${dt.priceUnit});Gesamt (€);Volltank;Verbrauch (${dt.per100Unit});Kraftstoff;Tankstelle;Reifen;Fahrstil;Notiz`;
  const rows = segs.map(({ entry: e, consumptionPer100 }) => [
    e.dateIso,
    e.odometerKm,
    formatDe(e.quantity, 2),
    formatDe(e.pricePerUnitEur, 3),
    formatDe(e.totalCostEur, 2),
    e.isFullTank ? "Ja" : "Nein",
    consumptionPer100 != null ? formatDe(consumptionPer100, 2) : "",
    escCsv(e.fuelGrade || ""),
    escCsv(e.station || ""),
    TIRE_SETS[e.tireSet]?.label || e.tireSet || "",
    DRIVING_STYLES[e.drivingStyle]?.label || e.drivingStyle || "",
    escCsv(e.note || ""),
  ].join(";"));
  return [header, ...rows].join("\n") + "\n";
}

export function buildPlainTextSummary(vehicle, stats) {
  const dt = drivetrainInfo(vehicle.drivetrain);
  const lines = [
    `TankPilot Fahrzeugbericht — ${vehicle.name}`,
    `${vehicle.brand || ""} ${vehicle.model || ""} (${vehicle.licensePlate || "ohne Kennzeichen"})`.trim(),
    `Antrieb: ${dt.label} · Kilometerstand: ${stats.latestOdometerKm} km`,
    "",
    "=== Kennzahlen ===",
    `Einträge: ${stats.entryCount}`,
    `Erfasste Strecke: ${stats.totalDistanceKm} km`,
    `Ø Verbrauch: ${stats.avgConsumption != null ? `${formatDe(stats.avgConsumption, 2)} ${dt.per100Unit}` : "–"}`,
    `Bester Verbrauch: ${stats.bestConsumption != null ? `${formatDe(stats.bestConsumption, 2)} ${dt.per100Unit}` : "–"}`,
    `Kraftstoffkosten: ${formatEur(stats.totalFuelCostEur)}`,
    `Wartung & Fixkosten: ${formatEur(stats.totalMaintenanceCostEur)}`,
    `Gesamtkosten: ${formatEur(stats.totalCostEur)}`,
    `CO₂-Bilanz: ${Math.round(stats.totalCo2Kg)} kg`,
    "",
    "100 % offline erstellt mit TankPilot",
  ];
  return lines.join("\n");
}

// =========================================================================
// CryptoBackupEngine (1:1 compatible with TANKPILOT_VAULT_V1)
// AES-256-GCM + PBKDF2-HMAC-SHA256 (120,000 iterations)
// =========================================================================

const VAULT_FORMAT = "TANKPILOT_VAULT_V1";
const VAULT_ITERATIONS = 120000;

function bytesToB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveVaultKey(password, saltBytes, iterations = VAULT_ITERATIONS) {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return globalThis.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function exportPlainJson(payload) {
  return JSON.stringify({
    version: 1,
    exportedAtEpochMs: Date.now(),
    vehicles: payload.vehicles || [],
    fuelEntries: payload.fuelEntries || [],
    maintenance: payload.maintenance || [],
    trips: payload.trips || [],
    checklistItems: payload.checklistItems || [],
  }, null, 2);
}

export function importPlainJson(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || !Array.isArray(parsed.vehicles)) throw new Error("Ungültiges TankPilot-Backup.");
  return parsed;
}

export async function encryptBackup(payload, password) {
  if (!password || password.length < 6) throw new Error("Passwort muss mindestens 6 Zeichen lang sein.");
  const plain = new TextEncoder().encode(exportPlainJson(payload));
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);
  const key = await deriveVaultKey(password, salt, VAULT_ITERATIONS);
  const ct = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return JSON.stringify({
    format: VAULT_FORMAT,
    iterations: VAULT_ITERATIONS,
    saltBase64: bytesToB64(salt),
    ivBase64: bytesToB64(iv),
    ciphertextBase64: bytesToB64(ct),
  }, null, 2);
}

export async function decryptBackup(envelopeJson, password) {
  const env = JSON.parse(envelopeJson);
  if (env?.format !== VAULT_FORMAT) throw new Error("Unbekanntes Backup-Format.");
  const salt = b64ToBytes(env.saltBase64);
  const iv = b64ToBytes(env.ivBase64);
  const ct = b64ToBytes(env.ciphertextBase64);
  const key = await deriveVaultKey(password, salt, env.iterations || VAULT_ITERATIONS);
  const plainBuf = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return importPlainJson(new TextDecoder().decode(plainBuf));
}

export function isEncryptedBackup(text) {
  return String(text || "").includes(VAULT_FORMAT);
}

export function hashPin(pin) {
  let h = 2166136261;
  const s = "TP-PIN-v1:" + String(pin || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
