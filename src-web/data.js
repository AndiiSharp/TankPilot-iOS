// TankPilot: feste Listen, Vorlagen und Symbole. Die Android-App nutzt dieselben Schlüssel.

/** Antrieb: Name, Einheit, kg CO2 je Einheit, Symbol, übliche Größe von Tank oder Akku, Verbrauch, Sorte. */
export const DRIVETRAINS = {
  PETROL: ["Benzin", "l", 2.37, "car", 50, 6.5, "Super E10"],
  DIESEL: ["Diesel", "l", 2.65, "car", 55, 5.6, "Diesel"],
  HYBRID: ["Hybrid", "l", 2.37, "car", 43, 4.8, "Super E10"],
  EV: ["Elektro", "kWh", 0.36, "ev", 60, 17, "Strom Wallbox (AC)"],
  LPG_CNG: ["Autogas", "l", 1.64, "car", 50, 8.5, "LPG Autogas"],
  MOTORCYCLE: ["Motorrad", "l", 2.37, "moto", 16, 4.8, "Super E5"],
};
export const TIRES = { SUMMER: "Sommerreifen", WINTER: "Winterreifen", ALL_SEASON: "Ganzjahresreifen" };
export const STYLES = { NORMAL: "Gemischt", CITY: "Stadt", AUTOBAHN: "Autobahn", ECO: "Sparsam", FAST: "Zügig" };

/** Wartung: Name, Symbol, übliche Abstände in Monaten und Kilometern (0 = keine Vorgabe). */
export const CATEGORIES = {
  HU_TUV: ["Hauptuntersuchung", "shield", 24, 0],
  INSPECTION: ["Inspektion", "tool", 12, 15000],
  OIL_CHANGE: ["Ölwechsel", "drop", 12, 15000],
  TIRES: ["Reifen", "tire", 6, 0],
  BRAKES: ["Bremsen", "disc", 24, 0],
  BATTERY: ["Batterie", "battery", 0, 0],
  REPAIR: ["Reparatur", "tool", 0, 0],
  INSURANCE_TAX: ["Versicherung und Steuer", "paper", 12, 0],
  WASH_CARE: ["Wäsche und Pflege", "wash", 0, 0],
  OTHER: ["Sonstiges", "paper", 0, 0],
};
export const PURPOSES = { PRIVATE: "Privat", COMMUTE: "Arbeitsweg", BUSINESS: "Dienstlich", VACATION: "Urlaub" };

export const GRADES = ["Super E10", "Super E5", "Super Plus 98", "Diesel", "HVO100 / Premium Diesel", "LPG Autogas", "CNG Erdgas", "Strom Wallbox (AC)", "Strom Öffentl. (AC)", "Strom Schnelllader (DC)"];
/** Welche Sorten ein Antrieb angeboten bekommt. */
export const GRADES_FOR = { PETROL: [0, 1, 2], DIESEL: [3, 4], HYBRID: [0, 1, 2, 7, 8, 9], EV: [7, 8, 9], LPG_CNG: [5, 6, 0], MOTORCYCLE: [1, 2, 0] };

/** Suchwort auf dem Beleg, Name der Tankstelle. Längere Namen zuerst. */
export const STATIONS = [["totalenergies", "TotalEnergies"], ["raiffeisen", "Raiffeisen"], ["westfalen", "Westfalen"], ["kaufland", "Kaufland"], ["fastned", "Fastned"], ["ewe go", "EWE Go"], ["allego", "Allego"], ["ionity", "Ionity"], ["supercharger", "Tesla"], ["tesla", "Tesla"], ["enbw", "EnBW"], ["classic", "Classic"], ["sprint", "Sprint"], ["orlen", "Orlen"], ["shell", "Shell"], ["aral", "Aral"], ["esso", "Esso"], ["agip", "Agip"], ["avia", "Avia"], ["star", "star"], ["lidl", "Lidl"], ["aldi", "Aldi"], ["omv", "OMV"], ["jet", "JET"], ["hem", "HEM"], ["bft", "bft"], ["oil!", "OIL!"], ["total", "TotalEnergies"]];

export const CHECKLISTS = {
  "Hauptuntersuchung": ["Fahrzeugschein dabei", "Verbandkasten, Warnweste und Warndreieck vollständig", "Alle Lampen, Blinker und Bremslichter leuchten", "Reifenprofil mindestens 1,6 mm, keine Risse", "Scheibenwischer wischen sauber, Scheibe ohne Riss", "Keine Warnleuchte im Display"],
  "Reifenwechsel": ["Profiltiefe und Alter der Reifen prüfen", "Position auf den abgenommenen Reifen markieren", "Luftdruck einstellen und Sensoren anlernen", "Radschrauben nach 50 km nachziehen"],
  "Winter": ["Frostschutz in Scheibenwasser und Kühlmittel", "Batterie testen lassen", "Türdichtungen pflegen", "Eiskratzer, Handfeger und Decke im Auto"],
  "Urlaub": ["Ölstand, Kühlmittel und Scheibenwasser prüfen", "Luftdruck an die Beladung anpassen", "Vignette oder Maut besorgt", "Fahrzeugschein und Versicherungskarte dabei", "Ladekabel oder Pannenset eingepackt"],
};

/** Linienzeichnungen in einem Feld von 24 mal 24. */
export const ICONS = {
  gauge: '<path d="M4 17.500a8.500 8.500 0 1 1 16 0"/><path d="M12 15l4-5.500"/><circle cx="12" cy="15.500" r="1.300"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
  tire: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.600"/><path d="M12 3.500v4.900M12 15.600v4.900M3.500 12h4.900M15.600 12h4.900"/>',
  disc: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/><path d="M12 6.500v.1M17.500 12h.1M12 17.500v.1M6.500 12h.1"/>',
  drop: '<path d="M12 3.500c3.500 4.500 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.500 5.500-10z"/>',
  battery: '<path d="M4 8h16v10H4zM7 8V6h3v2M14 8V6h3v2M7 13h3M14 13h3M15.500 11.500v3"/>',
  shield: '<path d="M12 3.500l7 2.500v5.500c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M9 12l2.200 2.200L15.200 10"/>',
  paper: '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6"/>',
  wash: '<path d="M4 16v-3l2-4.500h12l2 4.500v3zM7 16v2M17 16v2M8 5.500v-1M12 5.500v-1M16 5.500v-1"/>',
  ev: '<path d="M4 16v-4l2-5.500h12l2 5.500v4zM7 16v2.500M17 16v2.500M13 7.500l-3 4h4l-3 4"/>',
  moto: '<circle cx="5.500" cy="16" r="3"/><circle cx="18.500" cy="16" r="3"/><path d="M5.500 16l4-5h5l4 5M14.500 11l-1.500-4h3M8 11H5"/>',
  calc: '<path d="M6 3.500h12v17H6zM9 7h6M9 11.500h.1M12 11.500h.1M15 11.500h.1M9 14.500h.1M12 14.500h.1M15 14.500h.1M9 17.500h.1M12 17.500h.1M15 17.500h.1"/>',
  check2: '<path d="M4 6.500l1.500 1.500L8 5M4 13l1.500 1.500L8 11.500M11 6.500h9M11 13h9M11 19h9M4.500 19h2"/>',
};
