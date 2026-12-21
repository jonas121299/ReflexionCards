# Impulskarten

Minimalistische, lokal laufende Web-App (HTML, CSS, Vanilla JavaScript) für Alltags-Challenges und Abend-Reflexionen – ohne Frameworks, ohne Backend, ohne Gamification und offline nutzbar als PWA.

**Live-App (GitHub Pages):** https://jonas121299.github.io/ReflexionCards/

## Funktionen

- **Tages-Rhythmus (Standardmodus):** Wechselt automatisch zwischen einer **Alltags-Challenge** für den Tag und einer **Abend-Reflexion**. Über die obere Leiste lässt sich jederzeit direkt zu **Challenges** oder **Reflexion** wechseln.
- **Swipe-Stapel:** Karten werden nach rechts (**Gemacht** / **Reflektiert**) oder nach links (**Später nochmal** / **Andere Frage**) gewischt – am Desktop auch per Pfeiltasten (`←` / `→`). Nach jedem Swipe steht für 5 Sekunden eine **Rückgängig**-Option bereit.
  - Nicht erledigte Challenges wandern an eine zufällige Stelle zurück in den Stapel, bis sie umgesetzt wurden.
  - Reflexionsfragen bleiben dauerhaft im Stapel und können beliebig oft wiederholt werden.
- **Schwierigkeitsgrad & Notizen:** Vor dem Swipen einer Challenge lässt sich optional der subjektive Schwierigkeitsgrad (**Leicht**, **Angemessen**, **Fordernd**) markieren. Jede Karte bietet auf Anfrage ein ausklappbares Notizfeld mit automatischer lokaler Speicherung.
- **Fortschritt-Übersicht:** Zeigt den aktuellen Stand der gemeisterten Challenges, absolvierte fordernde Aufgaben, Reflexionen sowie den filterbaren Verlauf inklusive Notizen. Der Fortschritt lässt sich bei Bedarf vollständig zurücksetzen (eigene Karten bleiben erhalten).
- **70 bodenständige Startkarten:** 45 alltagsnahe soziale Challenges und 25 ruhige Abend-Reflexionen in `cards.js` – sachlich formuliert, ohne Floskeln.
- **Kartenverwaltung:** Eigene Karten anlegen, gezielt anzeigen oder löschen.
- **Design & Farbschema:** Ruhige, papiernahe Oberfläche mit Serifenschrift. Folgt automatisch dem Hell-/Dunkel-Modus des Systems und lässt sich zusätzlich manuell umschalten.

## Dateien

- `index.html` – Hauptansicht, Swipe-Kartenstapel, Fortschritt- & Verwaltungs-Panel sowie Sync-Bestätigungsdialog
- `styles.css` – Layout, Light-/Dark-Mode, Animationen und mobile Safe-Areas
- `cards.js` – 70 Standardkarten (45 Alltags-Challenges, 25 Abend-Reflexionen)
- `app.js` – Karten- & Rhythmus-Logik, Swipe-Physik, `localStorage`-Speicherung, Fortschritt, 1-Klick-Sync-Link mit Merge-Logik und Service-Worker-Registrierung
- `manifest.webmanifest` – PWA-Metadaten für die Installation auf dem Homescreen
- `sw.js` – Service Worker für Offline-Betrieb (Network-First mit Cache-Fallback)
- `icons/` – App-Icons (SVG und PNGs für Android, iOS und Desktop)

## Lokal starten

- Direkt per Doppelklick auf `index.html` (alle Kernfunktionen sowie JSON-Export/-Import laufen ohne Server).
- Für den Offline-Service-Worker und Sync-Links im lokalen Test:
  ```bash
  python3 -m http.server 8000
  ```
  Danach `http://localhost:8000` im Browser öffnen.

## Deployment über GitHub Pages (kostenlos, HTTPS)

1. Im Repository unter **Settings → Pages** als Source **Deploy from a branch** wählen (`main`, Ordner `/ (root)`) und speichern.
2. Nach ca. einer Minute ist die App unter `https://<benutzername>.github.io/<repo>/` erreichbar.

## Als Offline-App (PWA) installieren

- **iOS (Safari):** URL öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.
- **Android (Chrome):** URL öffnen → Menü → **App installieren** bzw. **Zum Startbildschirm hinzufügen**.
- **Desktop (Chrome / Edge):** URL öffnen → Installations-Symbol in der Adressleiste klicken.

## Stand zwischen Geräten abgleichen (ohne Konto/Token)

1. Auf Gerät A **Verwalten → Stand teilen** klicken.
   - Auf dem Handy öffnet sich der native Teilen-Dialog (z. B. AirDrop, Signal, Mail, Notizen).
   - Am Laptop wird ein komprimierter Link in die Zwischenablage kopiert.
   - Der gesamte Stand liegt im URL-Fragment (`#sync=...`) und wird nie an einen Server übertragen.
2. Den Link auf Gerät B öffnen.
3. Im angezeigten Dialog **Zusammenführen** bestätigen.
   - Karten beider Geräte bleiben erhalten, Löschungen werden berücksichtigt und bei Überschneidungen gewinnt der jeweils neuere Stand.
4. Alternativ lässt sich jederzeit über **JSON exportieren** und **JSON importieren** (ebenfalls mit automatischem Merge) sichern und abgleichen.
