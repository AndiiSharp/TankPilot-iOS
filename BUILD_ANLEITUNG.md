# Build-Anleitung — TankPilot iOS

## Voraussetzungen
- Node.js 20+ (getestet mit Node 22)
- macOS mit Xcode 16+ (nur für den nativen iOS-Build)

## Web-Bundle & Tests (Windows / Linux / macOS)
```bash
npm ci
npm test
npm run build
```

## iOS-Simulator & App Store Build (macOS oder GitHub Actions)
```bash
npx cap copy ios
open ios/App/App.xcodeproj
```
Für automatische Simulator-Builds auf GitHub Actions die Datei `ci/ios-build.yml` nach `.github/workflows/ios-build.yml` kopieren.
