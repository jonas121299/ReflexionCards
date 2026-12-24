# Impulskarten (Version 1.1)

Minimalistische, lokal laufende Web-App (HTML, CSS, Vanilla JavaScript) für Alltags-Challenges und Abend-Reflexionen im Stil analoger Karteikarten – ohne Frameworks, ohne eigenes Backend, ohne Gamification und offline nutzbar als PWA.

**Live-App (GitHub Pages):** https://jonas121299.github.io/ReflexionCards/

## Funktionen

- **Tages-Rhythmus (Standardmodus):** Wechselt automatisch zwischen einer **Alltags-Challenge** für den Tag und einer **Abend-Reflexion** (inkl. dezentem Rückbezug auf die heute umgesetzte Challenge). Über die obere Leiste lässt sich jederzeit direkt zu **Challenges** oder **Reflexion** wechseln.
- **120 bodenständige Startkarten (Quartals-Set):** **90 Alltags-Challenges** (gestuft in `30 leicht`, `35 angemessen`, `25 fordernd` – aufgebaut auf Forschung zu Charisma/Präsenz, offenen Alltagskontakten, Beziehungsaufbau und lockerem Kennenlernen) und **30 Abend-Reflexionen** in `cards.js`, sachlich formuliert ohne Floskeln.
- **Analoge Karteikarten-Interaktion:**
  - **Swipen (oder Klick/Pfeiltasten `←` / `→`):** Rechts = **Gemacht** / **Reflektiert** (mit dezentem Stempel-Abdruck und 5-Sekunden-**Rückgängig**), Links = **Später** (intelligente Wiedervorlage nach 3 Tagen oder 3–5 anderen Karten).
  - **3D-Kartenrückseite für Notizen:** Ein Tipp auf **Notiz** dreht die aktuelle Karteikarte per 3D-Flip auf eine linierte Rückseite mit automatischer lokaler Speicherung; gespeicherte Notizen werden auf der Vorderseite durch einen kleinen Stempelpunkt angezeigt.
  - **Dynamische Stapelhöhe & Einstiegsanimation:** Der Stapel fällt beim ersten Öffnen einer Sitzung physisch auf die Unterlage (`sessionStorage`-gesteuert, respektiert `prefers-reduced-motion`) und wird sichtbar dünner, je weniger Karten noch offen sind.
  - **Sanfter Einstieg & Wenig-Energie-Modus:** Neue Runden beginnen mit 4 leichten Einstiegs-Karten; der optionale **Wenig-Energie-Modus** (unter **Verwalten → Einstellungen**) filtert den Stapel automatisch auf ausschließlich leichte Challenges.
  - **Haptik & optionale Klänge:** Kurzes Vibrations-Feedback auf Mobilgeräten sowie abschaltbare, über die Web Audio API synthetisierte Papier- und Stempelklänge (standardmäßig aus).
- **Analoge 90er-Stempelkarte (`Fortschritt`):** Ein 10×9-Kästchenraster statt Diagrammen oder Prozentbalken – jedes erledigte Kästchen ist antippbar und zeigt Datum, Einschätzung, Aufgabentext und Notiz. Dazu Wochen-Überblick, filterbarer Verlauf (**Alle**, **Challenges**, **Reflexionen**, **Fordernd**, **Mit Notiz**) und sicherer 2-Schritt-Reset.
- **Kartenverwaltung (`Verwalten`):** Durchsuchen aller Karten, neue Karten anlegen, bestehende Karten direkt inline bearbeiten, gezielt anzeigen oder mit 2-Klick-Bestätigung löschen.
- **Design & Typografie:** Matte tannengrüne Schreibunterlage mit feinem SVG-Rauschen, warmes Naturpapier (`#F4F0E8`) mit perforiertem Kopfstreifen, dezentem Karoraster und sparsamem ziegelrotem Stempel-Akzent (`#A63A2E`). Typografie in **Fraunces** + **IBM Plex Mono** (offline im Service Worker gecacht), rein typografische Navigation oben und unten, automatischer Hell-/Dunkelmodus mit manuellem Umschalter.

## Dateien

- `index.html` – Hauptansicht, 3D-Karteikartenstapel, Stempelkarten-Fortschritt, Verwaltungs-Panel und Sync-Dialog
- `styles.css` – Analoges Design-System, Light-/Dark-Mode, 3D-Flip, GPU-Animationen und mobile Safe-Areas
- `cards.js` – 120 Standardkarten für ein Quartal (90 Alltags-Challenges mit `level`, 30 Abend-Reflexionen)
- `app.js` – Karten- & Rhythmus-Logik, Swipe-Physik, intelligente „Später“-Logik, Web-Audio-Klänge, Stempelkarte, `localStorage`-Speicherung, GitHub Gist Cloud-Sync, 1-Klick-Sync-Link und Service-Worker-Registrierung
- `manifest.webmanifest` – PWA-Metadaten für die Installation auf dem Homescreen
- `sw.js` – Service Worker für Offline-Betrieb (Cache-First für versionierte Assets & Google Fonts, Network-First mit Timeout und Cache-Fallback für HTML)
- `icons/` – App-Icons im Tannengrün-/Naturpapier-Stil (SVG und PNGs für Android, iOS und Desktop)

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
   - Die App legt automatisch einen privaten Gist (`impulskarten-state.json`) an und sichert ab sofort jede Änderung im Hintergrund (Statuspunkt neben **Verwalten** in der unteren Leiste).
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
