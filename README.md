# Impulskarten (Version 1.2)

Minimalistische, lokal laufende Web-App (HTML, CSS, Vanilla JavaScript) für tägliche Alltags-Challenges und ruhige Abend-Reflexionen im Stil analoger Karteikarten – ohne Frameworks, ohne eigenes Backend, ohne Gamification und offline nutzbar als PWA.

**Live-App (GitHub Pages):** https://jonas121299.github.io/ReflexionCards/

---

## Projektbeschreibung & Zweck

**Impulskarten** ist ein ruhiges Alltags-Werkzeug für Menschen, die ihre sozialen Fähigkeiten, Präsenz, Offenheit und Lockerheit im Umgang mit anderen schrittweise im echten Alltag trainieren möchten – vom ersten entspannten Blickkontakt und guten Gesprächen bis hin zum Aufbau echter Freundschaften und entspanntem, authentischem Kennenlernen.

Statt überladener Habit-Tracker, Streaks oder künstlicher Gamification setzt die App bewusst auf **eine einzige konkrete Karteikarte pro Moment**: eine kleine soziale Alltags-Challenge für den Tag und eine ruhige Reflexionsfrage für den Abend – ausgelegt auf ein volles Vierteljahr (**90 Alltags-Challenges** + **30 Abend-Reflexionen**).

---

## Wissenschaftliche Grundlagen

Sowohl die Mechanik der App als auch die Inhalte der 120 Standardkarten stützen sich auf Befunde aus der Motivations- und Sozialpsychologie:

- **Mastery Experiences & Selbstwirksamkeit (Albert Bandura):** Erfolgserlebnisse zu Beginn senken Reibung und Abbruchrisiko. Neue Runden starten daher automatisch mit 4 leichten Einstiegs-Karten; der optionale **Wenig-Energie-Modus** begrenzt den Stapel an anstrengenden Tagen auf leichte Impulse.
- **The Progress Principle (Teresa Amabile & Steven Kramer):** Sichtbare, konkrete kleine Fortschritte sind der stärkste nachhaltige Motivator. Die analoge **90er-Stempelkarte** unter *Fortschritt* macht jede erledigte Karte inklusive Datum, Einschätzung und eigener Notiz als realen Nachweis greifbar – ohne Punkte oder künstlichen Streak-Druck.
- **Implementation Intentions / Wenn-Dann-Planung (Peter Gollwitzer):** Die linierte **3D-Kartenrückseite** lädt mit dem Platzhalter *„Wann und wo heute? (z. B. nach dem Mittagessen)“* dazu ein, einen konkreten Ausführungs-Anker festzulegen, was die Umsetzungswahrscheinlichkeit deutlich erhöht.
- **Charisma als trainierbares Verhalten (Fiske & Cuddy; Olivia Fox Cabane; Guy Itzchakov):** Wärme, Präsenz und Ruhe (Handy weg, Blickkontakt, 1–2-Sekunden-Pausen, ruhige Haltung, ungeteiltes Zuhören) statt einstudiertem Auftreten.
- **Follow-up-Fragen & Active-Constructive Responding (Karen Huang et al.; Shelly Gable):** Gezielte vertiefende Nachfragen und echtes Mitfreuen bei guten Nachrichten steigern Sympathie und Beziehungsqualität messbar.
- **Weak Ties, QUICK-Formel & Liking Gap (Gillian Sandstrom; Boothby, Cooney & Epley):** Tägliche kleine Alltagskontakte mit Unbekannten bauen soziale Hemmungen ab; Menschen unterschätzen systematisch, wie positiv und warm ihr Gegenüber reagiert (*Liking Gap*) und wie willkommen ehrliche Komplimente sind (Zhao & Epley).
- **Kontaktstunden, Mere Exposure & schrittweise Selbstöffnung (Jeffrey Hall; Arthur Aron):** Wiederkehrende Präsenz an festen Orten, konkrete Einladungen statt vagem *„Man sieht sich“* und schrittweise Ehrlichkeit statt *Performen* schaffen echte Nähe.

---

## Design & Haptik

- **Analoge Karteikarten-Ästhetik:** Matte tannengrüne Schreibunterlage (`#1C2B24` im Hellmodus, tiefes Nacht-Tannengrün `#0F1713` im Dunkelmodus) mit feinem SVG-Rauschen (~4 %). Die Karten liegen als warmes Naturpapier (`#F4F0E8`) mit dezenter Papierfaser, zweistufigem Kontakt- und Umgebungsschatten, perforiertem Abriss-Kopfstreifen und dezentem Karoraster darauf.
- **Sparsamer Farbakzent:** Ein einziges mattes Ziegelrot (`#A63A2E` / `#CF6B5D`) im Stil von Stempelfarbe – ausschließlich für Kartennummern (`№ 01 / 90`), die stiftartige Schwierigkeits-Markierung, den Notiz-Indikatorpunkt, den Abschluss-Stempel und die 90er-Stempelkarte.
- **Klares 2-Schriften-System:** **Fraunces** (mit `text-wrap: balance`) ausschließlich für die Kartentexte; **IBM Plex Mono** durchgängig für die gesamte übrige Oberfläche (Navigation, Metadaten, Verwaltung, Fortschritt, Notizen). Beide Schriften werden im Service Worker offline mit-gecacht.
- **Konsistente, ruhige Bewegung:** Einheitliche Kartenhöhe (`456px` Desktop / `390px` mobil mit großzügigem Rand), fester Hintergrund ohne Sprünge, ruhige `deckSettle`-Animation beim Öffnen und beim Tab-Wechsel, 3D-Flip auf eine linierte Rückseite für Notizen sowie schwebende Rückgängig-Meldung ohne Verschiebung des Stapels.

---

## Funktionen

- **Tages-Rhythmus (Standardmodus):** Wechselt automatisch zwischen **Alltags-Challenge** (Tag) und **Abend-Reflexion** (inkl. dezentem Rückbezug auf die heute umgesetzte Challenge). Direkter Wechsel zu **Challenges** oder **Reflexion** jederzeit möglich.
- **120 Standardkarten (Quartals-Set):** 90 Alltags-Challenges (`30 leicht`, `35 angemessen`, `25 fordernd`) + 30 Abend-Reflexionen als wiederholbare Shuffle-Queue.
- **Swipen, Klicken & Tastatur (`←` / `→`):**
  - Rechts = **Gemacht / Reflektiert** (analoger Stempel-Abdruck + 5-Sekunden-**Rückgängig**).
  - Links = **Später** (intelligente Wiedervorlage nach 3 Tagen oder 3–5 anderen Karten).
- **3D-Notizrückseite:** Tipp auf **Notiz** dreht die Karte auf liniertes Papier; gespeicherte Notizen erscheinen als dezenter Punkt neben **Notiz** auf der Vorderseite.
- **Wenig-Energie-Modus & optionale Klänge:** Unter **Verwalten → Einstellungen** aktivierbar (nur leichte Challenges; trockene Papier- und Stempelklänge via Web Audio API, standardmäßig aus).
- **Fortschritt als analoge 90er-Stempelkarte:** 10×9-Kästchenraster – jedes erledigte Feld öffnet per Tipp Datum, Einschätzung, Text und Notiz; dazu Wochen-Überblick, filterbarer Verlauf und 2-Schritt-Reset.
- **Kartenverwaltung:** Volltextsuche, neue Karten anlegen, bestehende Karten inline bearbeiten, gezielt anzeigen oder mit 2-Klick-Schutz löschen.

---

## Technischer Hintergrund

- **Zero-Dependencies & Zero-Backend:** 100 % Vanilla HTML, CSS und JavaScript mit klassischen `<script>`-Tags (kein Framework, kein Build-Step). Läuft sowohl als installierbare **PWA** über GitHub Pages (HTTPS) als auch direkt lokal per Doppelklick (`file://`).
- **Offline-PWA & Performance:** Service Worker (`sw.js`) mit Cache-First für versionierte statische Assets & Google Fonts sowie Network-First mit 2,5-s-Timeout und Cache-Fallback für HTML; GPU-beschleunigte 60fps-Animationen (`transform`, `opacity`), `prefers-reduced-motion`-Unterstützung und WCAG-AA-Kontraste.
- **Sichere Datenhaltung & Sync:**
  - Lokale Persistenz in `localStorage` (debounced, Multi-Tab-`storage`-Sync, `navigator.storage.persist()`).
  - **Privater GitHub Gist Cloud-Sync:** Automatische Sicherung im Hintergrund gegen Browser-Bereinigung; der Token liegt strikt isoliert lokal und wird niemals exportiert oder in den Gist geschrieben.
  - **Client-seitiger 1-Klick-Sync-Link (`#sync=...`):** Komprimiert per `CompressionStream` (`deflate-raw`) + Base64URL im URL-Fragment (wird nie an einen Server übertragen) mit Last-Write-Wins-Merge und Lösch-Tombstones.
  - **Sicheres DOM-Rendering:** Vollständig ohne `innerHTML` (ausschließlich `document.createElement` / `replaceChildren`).

---

## Dateien

- `index.html` – Hauptansicht, 3D-Karteikartenstapel, Stempelkarten-Fortschritt, Verwaltungs-Panel und Sync-Dialog
- `styles.css` – Analoges Design-System, Light-/Dark-Mode, 3D-Flip, GPU-Animationen und mobile Safe-Areas
- `cards.js` – 120 Standardkarten für ein Quartal (90 Alltags-Challenges mit `level`, 30 Abend-Reflexionen)
- `app.js` – Karten- & Rhythmus-Logik, Swipe-Physik, intelligente „Später“-Logik, Web-Audio-Klänge, Stempelkarte, `localStorage`-Speicherung, GitHub Gist Cloud-Sync, 1-Klick-Sync-Link und Service-Worker-Registrierung
- `manifest.webmanifest` – PWA-Metadaten für die Installation auf dem Homescreen
- `sw.js` – Service Worker für Offline-Betrieb
- `icons/` – App-Icons im Notizblatt-Stil (SVG und PNGs für Android, iOS und Desktop)

## Lokal starten

- Direkt per Doppelklick auf `index.html` (alle Kernfunktionen sowie JSON-Export/-Import laufen ohne Server).
- Für den Offline-Service-Worker und Sync-Links im lokalen Test:
  ```bash
  python3 -m http.server 8000
  ```
  Danach `http://localhost:8000` im Browser öffnen.

## Als Offline-App (PWA) installieren

- **iOS (Safari):** URL öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.
- **Android (Chrome):** URL öffnen → Menü → **App installieren** bzw. **Zum Startbildschirm hinzufügen**.
- **Desktop (Chrome / Edge):** URL öffnen → Installations-Symbol in der Adressleiste klicken.

## Schutz vor Browser-Bereinigung (GitHub Cloud-Sync)

1. Auf GitHub unter **Settings → Developer settings → Personal access tokens → Tokens (classic)** einen Token mit ausschließlich dem Scope **`gist`** erstellen und im Passwortmanager sichern.
2. In der App unter **Verwalten → GitHub Cloud-Sync** den Token einfügen und auf **Verbinden & synchronisieren** klicken.
   - Die App legt automatisch einen privaten Gist (`impulskarten-state.json`) an und sichert ab sofort jede Änderung im Hintergrund (Statuspunkt neben **Verwalten** in der unteren Leiste).
   - Nach einer Browser-Bereinigung oder auf einem zweiten Gerät reicht derselbe Token: Der bestehende private Gist wird automatisch gefunden und dein kompletter Stand wiederhergestellt.

## Stand zwischen Geräten abgleichen (ohne Konto/Token)

1. Auf Gerät A **Verwalten → Stand teilen** klicken (nativer Teilen-Dialog am Handy bzw. Zwischenablage am Desktop).
2. Den Link (`#sync=...`) auf Gerät B öffnen und im Dialog **Zusammenführen** bestätigen.
3. Alternativ jederzeit über **JSON exportieren** und **JSON importieren** (ebenfalls mit automatischem Merge) sichern.
