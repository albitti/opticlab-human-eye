# SehLabor — Auge, Ohr & Sinnesschutz (Biologie Klasse 8 Gymnasium Sachsen)

Eine interaktive, spielerische Lernanwendung für Schülerinnen und Schüler der 8. Jahrgangsstufe rund um Bau, Funktion und Schutz von Auge & Ohr — mit gemeinsamer Online-Bestenliste und Touch-Optimierung fürs **iPad**.

## Live-App (Vercel mit Online-Bestenliste)
https://opticlab-human-eye.vercel.app

## Lernbereiche & Spielmodi
- **Bau des Auges & Zuordnungs-Übung:** Interaktiver Längsschnitt mit allen 13 Bestandteilen, großen iPad-Trefferzonen, Stoppuhr und Highscore-Wertung.
- **Optik- & Funktionsmodelle:** Akkommodation (Nah & Fern), Pupillenreflex (Adaptation) und Fehlsichtigkeiten (Kurzsichtigkeit, Weitsichtigkeit, Zerstreuungs- & Sammellinse).
- **Biologische Selbstversuche:** Nachweis des Blinden Flecks & Farb-Nachbild (Ermüdung der Zapfen).
- **Wissenstest:** 12 Prüfungsfragen mit Punkte-Kombo und fachlicher Begründung.
- **🔐 Escape Room „Sinnes-Alarm: Rettet Auge & Ohr!“ (Klasse 8 Sachsen):**
  - Station 1: Smartphone-Falle, Schulmyopie & Blaulicht (20-20-20-Regel, 2 Std. Tageslicht).
  - Station 2: Kopfhörer-Alarm, interaktives Dezibel-Pegel-Labor (ab 85 dB Gefahr), Haarsinneszellen & 60/60-Regel.
  - Station 3: Laserpointer, UV-400-Sonnenbrillen, Kontaktlinsen-Hygiene & Schutzbrille.
  - Station 4: Schallweg im Ohr (6 Stationen per Antippen ordnen) & Noise-Cancelling im Straßenverkehr.
  - Station 5: Notfall-Zahlenschloss mit iPad-Tastenfeld & Schutz-Merkblatt.
- **🏆 Spiele & Online-Bestenlisten (`api/highscores.js` + Vercel Blob):**
  - Serverbasierte Top-8-Bestenlisten über alle Geräte hinweg (inkl. Klassenfilter z. B. `8a`) mit automatischem Offline-Fallback.
  - Minispiele *Brillen-Doktor (60 s)* und *Lichtweg-Sprint*, Erfahrungspunkte (EP), 6 Ränge & 9 Abzeichen.
- **Lernübersicht:** Vergleichstabellen, durchsuchbares Fachwörterverzeichnis und Druckansicht.
