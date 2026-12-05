# SehLabor — Auge, Ohr & Sinnesschutz (Biologie Klasse 8 Gymnasium Sachsen)

Eine interaktive, spielerische Lernanwendung für Schülerinnen und Schüler der 8. Jahrgangsstufe rund um Bau, Funktion und Schutz von Auge & Ohr — mit Start-Lobby, Schüler-PIN, gemeinsamer Online-Bestenliste, differenzierter Lehrer-Statistik und Touch-Optimierung fürs **iPad**.

© 2026 **BitApps**

## Live-App (Vercel mit Online-Bestenliste & Lehrer-Statistik)
https://opticlab-human-eye.vercel.app

## Lernbereiche & Funktionen
- **🏠 Start-Lobby mit Name & Schüler-PIN:** Persönliche Anmeldung direkt auf der Startseite (Name, Klasse z. B. `8a`, 4-stellige Schüler-PIN) mit direkter Übernahme in alle Bestenlisten und Lernstatistiken.
- **👁️ Bau des Auges & Zuordnungs-Übung:** Interaktiver Längsschnitt mit allen 13 Bestandteilen, großen iPad-Trefferzonen, Stoppuhr und Highscore-Wertung.
- **🔬 Optik- & Funktionsmodelle:** Akkommodation (Nah & Fern), Pupillenreflex (Adaptation) und Fehlsichtigkeiten.
- **⚡ Biologische Selbstversuche:** Nachweis des Blinden Flecks & Farb-Nachbild (Ermüdung der Zapfen).
- **📝 Wissenstest:** 12 Prüfungsfragen mit Punkte-Kombo und fachlicher Begründung.
- **🔐 Escape Room „Sinnes-Alarm: Rettet Auge & Ohr!“:** 5 Stationen zu Smartphones, Kopfhörern/Dezibel-Schutz, Laserpointern/UV-400, Schallweg & Straßenverkehr.
- **🏆 Spiele & Online-Bestenlisten (`api/highscores.js` + Vercel Blob):** Serverbasierte Top-8-Bestenlisten mit Klassenfilter und automatischem Offline-Fallback.
- **👩‍🏫 Lehrer-Statistik (`api/stats.js` + Vercel Blob):** PIN-geschütztes Auswertungs-Dashboard (Standard-PIN `8888`) mit differenziertem Gesamt-Prozentscore (0–100 %), Teilbereichsscores, protokollierter aktiver Lernzeit je App-Bereich, CSV-Export und Druckansicht.
- **📚 Lernübersicht:** Vergleichstabellen und durchsuchbares Fachwörterverzeichnis.
