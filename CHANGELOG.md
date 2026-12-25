# Changelog — TankPilot iOS

## v2.0.0 (2026-12-25)
- Tankuhr: geschätzter Füllstand, Reichweite und nächster Tankstopp
- Zwei Zahlen beim Tanken genügen, die dritte wird ausgerechnet
- Belege scannen und prüfen, bevor gespeichert wird
- Verbrauch von voll zu voll, auch mit Teiltankungen; Hybrid trennt Strom und Benzin
- Termine nach Datum oder Kilometern, Folgetermine werden vorgeschlagen
- Echte Kosten je Kilometer mit Versicherung, Steuer und Rate
- Fahrtenbuch mit häufigen Strecken, Checklisten und vier Rechner
- Entfernungspauschale mit dem Satz ab 2026
- Rückgängig nach jedem Schritt, Papierkorb, Zurücksetzen
- Sicherungen sind mit der Android-App austauschbar

## v1.0.0 (2026-12-24)
- Erste iOS-Version von TankPilot (1:1 Port von TankPilot Android v1.0)
- Cockpit mit Verbrauchs-, Kosten/100-km-, Reichweiten- & Eco-Score-Anzeige
- Multi-Fahrzeug-Garage für Benzin, Diesel, Hybrid/PHEV, Elektro (BEV), LPG/CNG und Motorrad (inkl. 5 Vorlagen)
- Präzise Voll-zu-Voll- & Teiltank-Verbrauchsberechnung inkl. Lücken-Reset (`isMissedPrevious`)
- Offline-Belegscanner via Apple VisionKit + Apple Vision OCR (`ReceiptOcrParser`)
- Wartungs- & HU/TÜV-Radar, O-bis-O-Reifenhinweise, Fahrtenbuch & Checklisten (Winter, Urlaub, HU)
- Analyse mit Monatskosten-Diagramm, Reifen-/Fahrstil-Auswertung & 4 interaktiven Simulatoren (Reise, E-Auto vs. Verbrenner, Eco-Sparrechner, Pendlerpauschale)
- Export als CSV (Excel-DE) & Textbericht sowie Klartext-JSON & AES-256-GCM Tresor-Backup (`TANKPILOT_VAULT_V1`)
- App-PIN, Face ID / Touch ID, Sichtschutz & lokale Benachrichtigungen — 100 % offline
