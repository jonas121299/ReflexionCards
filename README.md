# Impulskarten (Version 1.0)

Minimalistische, lokal laufende Web-App (HTML, CSS, Vanilla JavaScript) für Alltags-Challenges und Abend-Reflexionen – ohne Frameworks, ohne Backend, ohne Gamification und offline nutzbar als PWA.

**Live-App (GitHub Pages):** https://jonas121299.github.io/ReflexionCards/

## Funktionen

- **Tages-Rhythmus (Standardmodus):** Wechselt automatisch zwischen einer **Alltags-Challenge** für den Tag und einer **Abend-Reflexion** (inkl. dezentem Rückbezug auf die heute umgesetzte Challenge). Über die obere Leiste lässt sich jederzeit direkt zu **Challenges** oder **Reflexion** wechseln.
- **Swipe-Stapel & Klick-Bedienung:** Karten werden nach rechts (**Gemacht** / **Reflektiert**) oder nach links (**Später nochmal** / **Andere Frage**) gewischt – alternativ auch per Klick auf die Aktionshinweise unter der Karte oder per Pfeiltasten (`←` / `→`). Nach jedem Zug steht für 5 Sekunden eine **Rückgängig**-Option bereit.
  - Neue Challenge-Runden beginnen bewusst mit 4 leichten Einstiegs-Karten; übersprungene Challenges wandern in die hintere Hälfte des Stapels (und nach einer übersprungenen fordernden Karte folgt nach Möglichkeit eine leichtere).
  - Reflexionsfragen laufen als wiederholbare Shuffle-Queue einmal komplett durch, bevor neu gemischt wird.
- **Eigene Einschätzung & Notizen:** Vor dem Abschließen einer Challenge lässt sich optional einschätzen, wie fordernd sie war (**Leicht**, **Angemessen**, **Fordernd**). Jede Karte bietet ein ausklappbares Notizfeld (z. B. für eine kurze Wenn-Dann-Planung) mit automatischer lokaler Speicherung und Multi-Tab-Abgleich.
- **Fortschritt-Übersicht:** Zeigt den aktuellen Stand der gemeisterten Challenges, absolvierte fordernde Aufgaben, Reflexionen sowie den filterbaren Verlauf (**Alle**, **Challenges**, **Reflexionen**, **Fordernd**, **Mit Notiz**). Der Fortschritt lässt sich bei Bedarf vollständig zurücksetzen (eigene Karten bleiben erhalten).
- **120 bodenständige Startkarten (Quartals-Set):** 90 alltagsnahe soziale Challenges (aufgebaut auf Forschung zu Charisma/Präsenz, offenen Alltagskontakten, Beziehungsaufbau und lockerem Kennenlernen; gestuft in 30 leicht, 35 angemessen, 25 fordernd) und 30 ruhige Abend-Reflexionen in `cards.js` – sachlich formuliert, ohne Floskeln.
- **Kartenverwaltung:** Eigene Karten anlegen, gezielt anzeigen oder mit 2-Klick-Bestätigung löschen.
- **Design & Farbschema:** Ruhige, papiernahe Oberfläche mit Serifenschrift und WCAG-AA-Kontrasten. Folgt automatisch dem Hell-/Dunkel-Modus des Systems, respektiert reduzierte Bewegung (`prefers-reduced-motion`) und lässt sich manuell umschalten.

## Dateien

- `index.html` – Hauptansicht, Swipe-Kartenstapel, Fortschritt- & Verwaltungs-Panel sowie Sync-Bestätigungsdialog
- `styles.css` – Layout, Light-/Dark-Mode, Animationen und mobile Safe-Areas
- `cards.js` – 120 Standardkarten für ein Quartal (90 Alltags-Challenges mit `level`, 30 Abend-Reflexionen)
- `app.js` – Karten- & Rhythmus-Logik, Swipe-Physik, `localStorage`-Speicherung, Fortschritt, 1-Klick-Sync-Link mit Merge-Logik und Service-Worker-Registrierung
- `manifest.webmanifest` – PWA-Metadaten für die Installation auf dem Homescreen
- `sw.js` – Service Worker für Offline-Betrieb (Cache-First für versionierte Assets, Network-First mit Timeout und Cache-Fallback für HTML)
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

## Schutz vor Browser-Bereinigung (GitHub Cloud-Sync)

Damit dein Fortschritt und eigene Karten selbst nach einer kompletten Browser-Bereinigung oder auf einem zweiten Gerät erhalten bleiben, bietet **Verwalten → GitHub Cloud-Sync** eine automatische Sicherung in einem privaten GitHub Gist:

1. Auf GitHub unter **Settings → Developer settings → Personal access tokens → Tokens (classic)** einen Token mit ausschließlich dem Scope **`gist`** erstellen und im Passwortmanager sichern.
2. In der App unter **Verwalten → GitHub Cloud-Sync** den Token einfügen und auf **Verbinden & synchronisieren** klicken.
   - Die App legt automatisch einen privaten Gist (`impulskarten-state.json`) an und sichert ab sofort jede Änderung im Hintergrund.
   - Nach einer Browser-Bereinigung oder auf einem weiteren Gerät reicht derselbe Token: Der bestehende private Gist wird automatisch gefunden und dein kompletter Stand wiederhergestellt.
3. Zusätzlich fragt die App beim Browser `navigator.storage.persist()` an, um den lokalen Speicher vor automatischem Räumen zu schützen.

## Stand zwischen Geräten abgleichen (ohne Konto/Token)

1. Auf Gerät A **Verwalten → Stand teilen** klicken.
   - Auf dem Handy öffnet sich der native Teilen-Dialog (z. B. AirDrop, Signal, Mail, Notizen).
   - Am Laptop wird ein komprimierter Link in die Zwischenablage kopiert.
   - Der gesamte Stand liegt im URL-Fragment (`#sync=...`) und wird nie an einen Server übertragen.
2. Den Link auf Gerät B öffnen.
3. Im angezeigten Dialog **Zusammenführen** bestätigen.
   - Karten beider Geräte bleiben erhalten, Löschungen werden berücksichtigt und bei Überschneidungen gewinnt der jeweils neuere Stand.
4. Alternativ lässt sich jederzeit über **JSON exportieren** und **JSON importieren** (ebenfalls mit automatischem Merge) sichern und abgleichen.
