# Impulskarten

Minimalistische, lokal laufende Web-App (HTML, CSS, Vanilla JavaScript) für Gesprächs- und Reflexionskarten – ohne Frameworks, ohne Backend und offline nutzbar als PWA.

## Dateien

- `index.html` – Hauptansicht, Verwaltungs-Panel und Sync-Bestätigungsdialog
- `styles.css` – Minimalistisches Layout, Light-/Dark-Mode und mobile Safe-Areas
- `cards.js` – 15 bodenständige Startkarten (8 Alltags-Challenges, 7 Abend-Reflexionen)
- `app.js` – Kartenlogik, `localStorage`-Speicherung, 1-Klick-Sync-Link mit Merge-Logik und Service-Worker-Registrierung
- `manifest.webmanifest` – PWA-Metadaten für die Installation auf dem Homescreen
- `sw.js` – Service Worker für Offline-Betrieb (Network-First mit Cache-Fallback)
- `icons/` – Geometrische App-Icons (SVG und PNGs für Android, iOS und Desktop)

## Lokal starten

- Direkt per Doppelklick auf `index.html` (alle Kernfunktionen laufen ohne Server; JSON-Export/-Import funktioniert direkt).
- Für den Offline-Service-Worker und Sync-Links im lokalen Test:
  ```bash
  python3 -m http.server 8000
  ```
  Danach `http://localhost:8000` im Browser öffnen.

## Deployment über GitHub Pages (kostenlos, HTTPS)

1. Neues GitHub-Repository anlegen (z. B. `impulskarten`) und alle Dateien dieses Ordners hochladen.
2. Im Repository unter **Settings → Pages** als Source **Deploy from a branch** wählen (`main`, Ordner `/ (root)`) und speichern.
3. Nach ca. einer Minute ist die App unter `https://<benutzername>.github.io/<repo>/` erreichbar.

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
   - Karten beider Geräte bleiben erhalten, Löschungen werden berücksichtigt und bei Überschneidungen gewinnt die jeweils neuere Bewertung/Notiz.
4. Alternativ lässt sich jederzeit über **JSON exportieren** und **JSON importieren** (ebenfalls mit automatischem Merge) sichern und abgleichen.
