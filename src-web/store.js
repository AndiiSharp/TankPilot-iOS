import { uid, isoDate } from "./domain.js";

const STORAGE_KEY = "tankpilot.state.v1";

export function defaultSettings() {
  return {
    onboardingDone: false,
    accentTheme: "ocean",
    pinHash: null,
    biometricsEnabled: false,
    privacyScreen: false,
    remindersEnabled: true,
    activeVehicleId: null,
  };
}

export function createDemoData() {
  const v1 = {
    id: "v_golf",
    name: "Mein Golf 8",
    brand: "VW",
    model: "Golf 8 1.5 TSI",
    licensePlate: "B-TP 800",
    drivetrain: "PETROL",
    tankCapacity: 50,
    targetConsumption: 6.0,
    currentOdometerKm: 42850,
    currentTireSet: "WINTER",
    huDueDateIso: "2027-02-28",
    defaultFuelGrade: "Super E10",
    year: 2023,
    notes: "Erstbesitz, Scheckheftgepflegt",
  };
  const v2 = {
    id: "v_tesla",
    name: "Model 3 Pendler",
    brand: "Tesla",
    model: "Model 3 Highland",
    licensePlate: "B-EV 303E",
    drivetrain: "EV",
    tankCapacity: 60,
    targetConsumption: 14.5,
    currentOdometerKm: 18420,
    currentTireSet: "ALL_SEASON",
    huDueDateIso: "2027-09-30",
    defaultFuelGrade: "AC Wallbox",
    year: 2024,
    notes: "Wallbox zuhause 0,32 €/kWh",
  };
  const fuelEntries = [
    { id: "f1", vehicleId: "v_golf", dateIso: "2026-09-10", odometerKm: 41050, quantity: 41.2, pricePerUnitEur: 1.749, totalCostEur: 72.06, isFullTank: true, isMissedPrevious: false, fuelGrade: "Super E10", station: "ARAL", tireSet: "SUMMER", drivingStyle: "NORMAL", note: "Autobahn A2", createdAt: 1 },
    { id: "f2", vehicleId: "v_golf", dateIso: "2026-10-08", odometerKm: 41680, quantity: 36.8, pricePerUnitEur: 1.719, totalCostEur: 63.26, isFullTank: true, isMissedPrevious: false, fuelGrade: "Super E10", station: "JET", tireSet: "SUMMER", drivingStyle: "ECO", note: "Ruhige Landstraße", createdAt: 2 },
    { id: "f3", vehicleId: "v_golf", dateIso: "2026-11-12", odometerKm: 42260, quantity: 37.9, pricePerUnitEur: 1.779, totalCostEur: 67.42, isFullTank: true, isMissedPrevious: false, fuelGrade: "Super E10", station: "SHELL", tireSet: "WINTER", drivingStyle: "CITY", note: "Nach Reifenwechsel", createdAt: 3 },
    { id: "f4", vehicleId: "v_golf", dateIso: "2026-12-18", odometerKm: 42850, quantity: 37.4, pricePerUnitEur: 1.759, totalCostEur: 65.79, isFullTank: true, isMissedPrevious: false, fuelGrade: "Super E10", station: "ARAL", tireSet: "WINTER", drivingStyle: "NORMAL", note: "", createdAt: 4 },
    { id: "f5", vehicleId: "v_tesla", dateIso: "2026-11-20", odometerKm: 18020, quantity: 44.5, pricePerUnitEur: 0.32, totalCostEur: 14.24, isFullTank: true, isMissedPrevious: false, fuelGrade: "AC Wallbox", station: "Wallbox", tireSet: "ALL_SEASON", drivingStyle: "ECO", note: "Nachtstrom", createdAt: 5 },
    { id: "f6", vehicleId: "v_tesla", dateIso: "2026-12-15", odometerKm: 18420, quantity: 56.8, pricePerUnitEur: 0.39, totalCostEur: 22.15, isFullTank: true, isMissedPrevious: false, fuelGrade: "DC Schnellladen", station: "ENBW", tireSet: "ALL_SEASON", drivingStyle: "AUTOBAHN", note: "Schnelllader A1", createdAt: 6 },
  ];
  const maintenance = [
    { id: "m1", vehicleId: "v_golf", dateIso: "2026-04-15", category: "OIL_CHANGE", title: "Ölwechsel 5W-30 + Filter", costEur: 165.0, odometerKm: 33500, nextDueDateIso: "2027-04-15", nextDueOdometerKm: 48500, workshop: "Freie Meisterwerkstatt", note: "" },
    { id: "m2", vehicleId: "v_golf", dateIso: "2026-10-28", category: "TIRES", title: "Wechsel auf Winterreifen + Einlagerung", costEur: 69.0, odometerKm: 42010, nextDueDateIso: "2027-04-10", nextDueOdometerKm: null, workshop: "Reifen-Service Nord", note: "Profil 6,5 mm" },
    { id: "m3", vehicleId: "v_golf", dateIso: "2026-01-05", category: "INSURANCE", title: "Kfz-Vollkasko Jahresbeitrag", costEur: 540.0, odometerKm: 30000, nextDueDateIso: "2027-01-05", nextDueOdometerKm: null, workshop: "Direktversicherung", note: "" },
  ];
  const trips = [
    { id: "t1", vehicleId: "v_golf", dateIso: "2026-12-16", startOdo: 42790, endOdo: 42850, distanceKm: 60, purpose: "COMMUTE", startPlace: "Zuhause", endPlace: "Büro", note: "Hin & Rück" },
    { id: "t2", vehicleId: "v_golf", dateIso: "2026-12-10", startOdo: 42610, endOdo: 42790, distanceKm: 180, purpose: "BUSINESS", startPlace: "Büro", endPlace: "Kundentermin", note: "Projektbesprechung" },
  ];
  const checklistItems = [
    { id: "c1", vehicleId: "v_golf", groupTitle: "Winter-Check", text: "Winterreifen montiert (min. 4 mm Profil)", done: true },
    { id: "c2", vehicleId: "v_golf", groupTitle: "Winter-Check", text: "Frostschutz Scheibenwaschanlage (-20 °C)", done: true },
    { id: "c3", vehicleId: "v_golf", groupTitle: "Winter-Check", text: "Starterbatterie Spannung geprüft", done: false },
  ];
  return {
    vehicles: [v1, v2],
    fuelEntries,
    maintenance,
    trips,
    checklistItems,
    settings: { ...defaultSettings(), onboardingDone: true, activeVehicleId: "v_golf" },
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { vehicles: [], fuelEntries: [], maintenance: [], trips: [], checklistItems: [], settings: defaultSettings() };
    const parsed = JSON.parse(raw);
    return {
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
      fuelEntries: Array.isArray(parsed.fuelEntries) ? parsed.fuelEntries : [],
      maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      checklistItems: Array.isArray(parsed.checklistItems) ? parsed.checklistItems : [],
      settings: { ...defaultSettings(), ...(parsed.settings || {}) },
    };
  } catch {
    return { vehicles: [], fuelEntries: [], maintenance: [], trips: [], checklistItems: [], settings: defaultSettings() };
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
}
