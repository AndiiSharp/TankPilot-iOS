# TankPilot iOS (v1.0)

**100 % offline Tankbuch, Verbrauchs-, Wartungs- & Kosten-Cockpit für iPhone.**

TankPilot iOS ist die native iOS-Portierung von TankPilot Android v1.0 (Capacitor + Swift-Brücke für Apple VisionKit/Vision OCR, Face ID / Touch ID und Sichtschutz). Alle Daten bleiben lokal auf dem Gerät — kein Account, keine Cloud, keine Werbung, keine Tracker.

## Funktionsumfang
- **Cockpit:** Ø Verbrauch, Kosten/100 km, geschätzte Reichweite, Eco-Score (20–100), CO₂-Bilanz & Wartungs-Radar.
- **Tankbuch & Beleg-OCR:** Voll-zu-Voll, Teiltank-Aggregation, Lücken-Reset, Suche & lokaler Quittungs-Parser für deutsche Tank- und EV-Ladebelege.
- **Wartung, Fahrtenbuch & Checklisten:** HU/TÜV- & O-bis-O-Reifenradar, Wartungskosten, Fahrtenbuch und fertige Checklisten (Winter, Urlaub, HU).
- **Analyse & 4 Simulatoren:** Monatskosten-Diagramm, Reifen-/Fahrstil-Vergleich, Reisekosten-Rechner, E-Auto vs. Verbrenner, Eco-Sparrechner und Pendlerpauschale (DE).
- **Export & Tresor:** CSV (Excel-DE), Fahrzeugbericht, Klartext-JSON sowie AES-256-GCM verschlüsseltes Backup (`TANKPILOT_VAULT_V1`, 100 % kompatibel zu Android).
- **Schutz:** App-PIN, Face ID / Touch ID, Sichtschutz im App-Umschalter und lokale Mitteilungen.

## Tests & Build
```bash
npm ci && npm test && npm run build
```
Alle 20 Unit-Tests aus `TankPilotEnginesTest.kt` sind 1:1 in `test/domain.test.mjs` portiert.

## Lizenz & Urheberrecht
Copyright © 2026 Andrej Uvalic. Alle Rechte vorbehalten.
