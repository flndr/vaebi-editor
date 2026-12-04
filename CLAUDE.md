# CLAUDE.md – Arbeitsregeln für dieses Projekt

**VAEBI-Editor:** lokaler Single-User-Editor für Verantwortungsmatrizen (Kürzel V · A · E · B · I) – React, TypeScript, Vite, ohne Backend; Daten im `localStorage`, Austausch als JSON. Was die App können muss, steht in [instructions.md](instructions.md) (Spezifikation); Bedienung und JSON-Format im [README](README.md). Beide aktuell halten, wenn sich Verhalten ändert.

## Befehle (nur npm)

```bash
npm install
npm run dev            # http://localhost:5173
npm run typecheck      # tsc -b
npm run lint           # oxlint
npm test               # vitest run (jsdom)
npm run build          # dist/ (gehostet, mit Manifest und Service Worker – als App installierbar)
npm run build:single   # dist-single/vaebi-editor.html (Einzeldatei, läuft über file://)
npm run dev:landing    # Landingpage, http://localhost:5174
npm run build:landing  # dist-landing/ (Landingpage)
npm run scan           # Semgrep-Prüfung des Quellcodes → .semgrep/reports/source.md
npm run scan:dist      # baut die Einzeldatei und prüft sie → .semgrep/reports/dist.md
npm run scan:deps      # npm audit der ausgelieferten Abhängigkeiten (braucht Netz)
```

- **Fertig** heißt: typecheck, lint, test, build und build:single sind grün. Vor einem Push auf `main` außerdem `npm run scan` und `npm run scan:dist` ohne offene Befunde – sonst gibt es kein Release.
- Nur npm verwenden; keine `pnpm-lock.yaml` oder `yarn.lock` anlegen.

## Architektur

- `src/features/raci/` – reine Fachlogik ohne React. Je Modul eine Aufgabe:
  - `raci.schema` (Zod, Eindeutigkeit), `raci.io` (Import inkl. Zeichenkodierung, Export, Dateiname), `raci.migrate` (v1 → v2)
  - `raci.storage` (localStorage, ältere Schlüssel), `raci.operations` (Aufgaben, Zellen, E), `raci.structure` (Rollen, Themenbereiche, Dokumentdaten, Status)
  - `raci.validation` (Prüfung, lesbare Importfehler), `raci.filter` (Suche, Filter, Zähler), `raci.roles` (Kürzel je Rolle, Verteilung), `raci.workflow`, `raci.empty`
  - `raci.numbering` (angezeigte Nummern „1.2“ aus den IDs, `numbering` gegen doppelte Vergabe, `renumber`)
  - `raci.diff` (Vergleich zweier Stände: Zuordnung über ID, sonst eindeutige Bezeichnung bzw. Rollenname; Sätze für Nicht-Techniker in `describe…`) und `raci.versions` (letzte 10 Exporte/Importe unter `raci-editor/versions`, verdrängt nie das Autosave)
  - `raci.letters` (Texte der Kürzel, Zuordnungsregeln, Kombinationen – vom Fachbereich vorgegeben, wörtlich verwenden)
  - `raci.docs` (Inhalt der Confluence-Seite als kleines Dokumentmodell) und `raci.wiki` (daraus Confluence-Wiki-Markup, `escapeWiki` für Nutzertexte). Vorschau und Markup entstehen aus demselben Modell – Inhalte nur in `raci.docs` ändern.
- **Operationen sind unveränderlich.** Ohne Wirkung geben sie das unveränderte Dokument selbst zurück; Tests prüfen das mit `toBe`.
- `src/app/useRaciEditor.ts` hält den einzigen Dokumentzustand (Aktionen, Autosave, Rückgängig). `App.tsx` steuert Ansichten (`'tasks' | 'roles' | 'docs'`, Rollenseite), Auswahl, Suche, Filter, Einklappen und Dialoge.
- `src/components/raci-styles.ts` ist die **einzige Quelle** für Kürzelfarben, die Menüeinträge der Zelle (`CELL_OPTIONS`), Balkenfarben, Filterknopf-Stile, den Status-Chip (`STATUS_CHIP`, `statusStyle`) und das App-Symbol (`APP_ICON_FILLS` für `AppIcon`; das Favicon `src/assets/app-icon.svg` wiederholt Formen und Farben, `AppIcon.test.tsx` gleicht ab, `vite.config.ts` bettet es ein); die Texte (`LETTER_TEXTS`, `COMBINATIONS`, `ASSIGNMENT_RULES`) kommen aus `raci.letters` und werden hier weitergereicht. Keine Farben oder Texte doppelt definieren.
- **Tabelle:** `RaciTable` → `RaciRow` → `RaciCell`. Dazu gehören `cell-tooltip.ts` (ein gemeinsamer Tooltip über `data-tip`), `lazy-trigger.ts` (Menüs erst beim ersten Öffnen laden) und `raci-shortcuts.ts`.
- **Rollen:** `RolesView` (Übersicht), `RolePage` (Rollenseite), `RoleDistributionBar`, `ViewSwitch` (in der Kopfzeile; `ViewTabBar` ist die Leiste am unteren Rand des Telefons).
- **Layouts:** `useLayout()` in `src/hooks/use-layout.ts` liefert `'phone' | 'tablet' | 'desktop'` (< 768, < 1280, ab 1280 px). `App.tsx` wählt danach: Telefon `StackedRows` (ein Block je Aufgabe, `RaciCell` mit `appearance="letters"` und `className`), Bogen von unten für Details, Menü ⋯ (`AppMenuSheet`) und Legende; Tablet `RaciTable` mit `dense`, Seitenleiste als Rail (hochkant), Seitenfenster von rechts; Desktop unverändert. `AppHeader` bekommt `layout`. Die Legende (`Legend.tsx`, `LegendContent`) ist am Schreibtisch in der Seitenleiste (`showLegend`), sonst im Menü ⋯.
- **PWA:** `pwa.ts` (Wurzel, Vite-Plugin ohne Bibliothek) erzeugt im gehosteten Build `manifest.webmanifest` und `sw.js` (Precache des ganzen Builds, Seite „network first“, alte Caches weg); `src/lib/pwa.ts` registriert den Worker nur mit `__APP_PWA__` (nicht in der Einzeldatei) und `import.meta.env.PROD`. `base: './'` im Build, damit ein Unterordner geht. Symbole in `public/icons/` (siehe „Veröffentlichung“).
- **Dokumentation:** `DocsView` (Seitentitel, Kopieren, Vorschau oder Markup), `DocsContentMenu` („Inhalt ▾“: Matrix, Je Aufgabe, Aufgaben je Rolle → `DocContent`, drei `usePersistentFlag` in `App.tsx`) und `ConfluencePreview` (Confluence-Aussehen; `bare` für den Druck). `buildDocPage(doc, sections, now, content)` – ohne `content` bleibt die Seite wie bisher (Tests vergleichen das Markup).
- **Vergleich und Druck:** `CompareView` (Ansicht `'compare'`, aus dem Menü ⋯, nicht im Umschalter), `PrintDialog` (Matrix/je Aufgabe) und `PrintJob`.
  - `PrintJob` rendert in einen eigenen Container neben der App, setzt für die Dauer des Drucks `data-theme="light"` und ruft `window.print()`; `index.css` blendet beim Druck alles andere aus.
  - Seitenformate über benannte Seiten: `[page:matrix]` (A4 quer), `[page:portrait]`.
  - Tests ersetzen `window.print` und lesen `.print-root`.
- **Landingpage** (`landing/`, `vite.landing.config.ts`, Wurzel `landing/`): eigene Seite, nicht Teil der App-Builds. Nutzt Komponenten, Farben und Texte direkt aus `src/` (`@`-Alias), nichts kopieren; `landing.css` bindet `src/index.css` ein und lässt Tailwind auch `src/` scannen (sonst fehlen die Farben der Kürzel). Daten nur aus `beispiele/website-relaunch.json` (`landing/src/sample.ts`), Bilder aus `docs/screenshots/`. Deutsch und Englisch (`?lang=`, `raci-editor/ui/landing-lang`), die fachlichen Texte bleiben deutsch; Hell/Dunkel teilt sich `raci-editor/ui/theme` mit der App – `useTheme()` nur einmal in `Landing`, alle Teile lesen es über `ThemeContext` (`landing/src/theme.ts`), sonst wechseln die Bildschirmfotos beim Umschalten nicht mit. Jedes Bildschirmfoto gibt es hell und dunkel (`…-dunkel.png`). Oben die Kürzel als Glasleiste über den Bildschirmen (`LetterBand`, `HERO_GLASS`; Farben `LETTER_EDGE`, `LETTER_GLOW`, `PALE_LETTER_BOX` in `raci-styles.ts`). „Ausprobieren“ (`Playground.tsx`) nutzt die Zelle der App (`RaciCell` mit Menü, `useRaciCellShortcuts`, `useCellTooltip`, `useGridNavigation`) und ihre Operationen (`updatePlayground` in `sample.ts`) – kein eigenes Bedienmodell. Name, Jahr und Links des Besitzers stehen nur in `landing/src/site.ts` (Fußzeile „Ein Projekt von …“ mit Quelltext, Alle Versionen, Weitere Projekte; GitHub-Symbol in der Kopfzeile; Download-Knöpfe). Anrede „Sie“. Tests in `landing/src/*.test.ts(x)` laufen mit `npm test`.
- **Build-Nummer:** `vite.config.ts` setzt `__APP_BUILD__` aus `VAEBI_BUILD` (vom Release-Workflow) und `__APP_BUILD_DATE__`; `appVersionText()` in `src/lib/app-name.ts`.

## Daten-Invarianten (nicht brechen)

- **Byte-identisch:** Eine v2-Datei wird ohne Änderung byte-identisch exportiert.
  - Validierte Eingabe unverändert durchreichen (`z.looseObject`, Schlüsselreihenfolge erhalten).
  - Leere optionale Felder entfernen statt leer speichern.
  - LF-Zeilenenden (`.gitattributes`).
- **Formate nur über `schema` unterscheiden.** „A“ bedeutet in v1 Ergebnisverantwortung, in v2 Ausführung. Eine neue Formatversion bekommt eine Umstellung in `raci.migrate.ts` samt Tests.
- **IDs ändern sich nie** – außer über „Nummern neu vergeben…“ (`renumber`, mit Bestätigung und „Rückgängig“). Die angezeigten Nummern („1.2“, Themenbereich „1“) werden aus den IDs abgeleitet, nie aus der Position. Jede Operation, die Aufgaben oder Themenbereiche hinzufügt oder entfernt, läuft durch `carryNumbering`, damit keine Nummer zweimal vergeben wird; `numbering` steht nur in der Datei, solange es gebraucht wird.
- **E ist kein Zellwert,** sondern `decisionAuthority` (höchstens eine Rolle). V + A wird als `V/A` gespeichert.
- **Fachliche Texte und Zuordnungen nie eigenmächtig ändern**, auch nicht „zur Korrektur“.
- **Testdaten** (`src/test/fixtures.ts`), alle aus dem erfundenen Beispiel `beispiele/website-relaunch.json` (v2, 6 Themenbereiche, 37 Aufgaben, Rollen GF, PL, MK, RED, UX, DEV, DSB):
  - `SAMPLE_TEXT` – die Datei (ihr Export ist byte-identisch),
  - `SAMPLE` – geparst,
  - `SAMPLE_V1_TEXT` / `sampleV1Text({ legend })` – daraus erzeugte v1-Fassung für die Umstellungstests,
  - `ANCHOR_TASK` – Titel der absichtlich schlichten Aufgabe `RACI-01-001` (Entwurf, kein E, kein Ergebnis; GF = V, PL = einziges A).

  Erwartete Zahlen aus `SAMPLE` berechnen. Wer das Beispiel ändert, prüft die Tests mit.
- **Keine echten Nutzerdaten** ins Repository, in Tests, Kommentare oder Screenshots – auch nicht als Beispiel. Nur das erfundene Beispiel verwenden.

## UI-Konventionen

- **Sprache:** Oberfläche auf Deutsch, mit typografischen Anführungszeichen „…“ und Gedankenstrichen. Feste Begriffe:
  - Themenbereich, Aufgabe, Rolle, Kürzel, Zuordnung, Ergebnis, Entscheidungsbefugnis, Verantwortungsmatrix.
  - „RACI“ nur noch in Aufgaben-IDs.
- **Code:** Kommentare und Testnamen auf Englisch, wie im bestehenden Code.
- **Ruhige Oberfläche:** Der Nutzer empfindet zu viele dauerhaft sichtbare Elemente als überladen. Neues lieber in Tooltips, Menüs, Legende oder Detailbereiche legen. Beispiele:
  - Aufgabenzeilen zeigen Status-Chip und Streifen nur, wenn der Status vom Standardstatus (`getDefaultTaskStatus`) abweicht; geändert wird er sonst über „Status ›“ im Zeilenmenü.
  - Der Knopf ▣ (Details) in der Aufgabenzeile erscheint nur beim Überfahren der Zeile (Touch: immer).
  - Das Menü ⋮ der Themenbereiche in der Seitenleiste liegt über der Anzahl und erscheint erst beim Überfahren, damit lange Namen ihre Breite behalten.
- **Details nur bewusst öffnen:** ▣, „Details anzeigen“ im Zeilenmenü, Enter auf der Aufgabe. Kein Klick-Handler an der Zeile; Anlegen, Springen zu einer Aufgabe und „Anzeigen“ heben nur hervor (`flash`), statt `selectedTaskId` zu setzen. Der Nutzer öffnete die Details sonst ständig aus Versehen.
- **„Zeile hinzufügen“ ohne Dialog:** legt sofort „Neue Aufgabe“ (`NEW_TASK_TITLE`) an – im geöffneten Themenbereich, unter „Alle Aufgaben“ im letzten – und setzt die Bezeichnung markiert in den Bearbeitungsmodus (`editTitleTaskId` → `RaciRow` `editTitle`). Einzige Ausnahme: auf dem Telefon (keine Textfelder in den gestapelten Zeilen) öffnen sich stattdessen die Details der neuen Aufgabe.
- **Dunkelmodus:** Jede Farbe braucht eine `dark:`-Variante; im Hell- und Dunkelmodus prüfen. Einzige Ausnahme: das Blatt in `ConfluencePreview` bleibt hell, weil es eine Confluence-Seite abbildet.
- **Umschalter** (Ansichten in der Kopfzeile, „Vorschau | Wiki-Markup“, Kürzel-Reiter) sind eine segmentierte Leiste: `<ToggleGroup spacing={0} className={SEGMENTED}>` mit `SEGMENTED_ITEM` aus `raci-styles.ts` – keine einzelnen umrandeten Knöpfe.
- **Tooltips:** `TooltipContent` ist `inline-flex`. Mehrzeiliger Inhalt gehört in ein `<div className="flex flex-col">`.
- **Leistung:** Die Tabelle hat über 700 Zellen. Daher:
  - keine Radix-Tooltips oder -Menüs je Zelle beim ersten Rendern,
  - Zeilen sind `memo` und brauchen stabile Callbacks (`useCallback`).
- **UI-Einstellungen** über `usePersistentFlag` / `usePersistentList`, Schlüssel `raci-editor/ui/…`.
- **Breakpoints** nur über `useLayout()` (plus `(min-width: 1024px)` für die Rail des Tablets hochkant), nicht über eigene Medienabfragen in Komponenten. Telefon: Bogen von unten (`side="bottom"`, Höhe mit `data-[side=bottom]:h-…`, sonst gewinnt das `h-auto` des Sheets), `pb-[env(safe-area-inset-bottom)]`, Toasts oben. Tablet: Seitenfenster von rechts. Desktop ab 1280 px: unverändert lassen.
- **`data-task-id`** steht nur an Zeilen der Aufgabentabelle, `data-stacked-task` nur an Blöcken der gestapelten Zeilen; die Tests zählen darüber.
- **Telefon-Zellen:** Buchstaben ohne Kästchen (`PlainLetter`, Farben `LETTER_TEXT_STYLES` in `raci-styles.ts`); die Legende dort ebenso. Badges bleiben Tabelle, Detailbereich und Tablet vorbehalten.
- **Tastaturnavigation der Aufgabentabelle** (`grid-navigation.ts`): Ziele tragen `data-grid-cell` (`task`, `role`, `section`) und `tabIndex={-1}`; der Hook setzt genau eine Zelle auf `tabindex=0`. Weitere Bedienelemente in Zeilen bekommen `tabIndex={-1}` (sonst wird die Tabelle wieder zur Tab-Wüste). Pfeiltasten gehören der Navigation – Menü-Trigger öffnen nur mit Enter/Leertaste (`lazy-trigger.ts`). `RaciCell` außerhalb der Tabelle (Detailbereich) ohne `inGrid`.

## Tests

- Vitest mit jsdom. `src/test/setup.ts` simuliert `matchMedia` als breiten Desktop, `ResizeObserver` und Pointer-APIs und leert nach jedem Test `localStorage` und Toasts.
- App-Tests (`src/app/App.test.tsx`) arbeiten über Rollen und zugängliche Namen:
  - `getByRole('button', { name: … })`,
  - Helfer `setup`, `row`, `rows`, `chooseCell`, `storedDocument`.

  Gibt es mehrere gleichnamige Elemente, mit `within(…)` eingrenzen (z. B. `screen.getByRole('main')`).
- Telefon und Tablet: `mockViewport(390)` bzw. `mockViewport(1000)` in `App.test.tsx` beantwortet `min-width`-Abfragen für diese Breite (`beforeEach`/`afterEach` stellt zurück). `pwa.test.ts` (Wurzel) prüft Manifest und Service Worker als Text.
- Radix-Untermenüs brauchen in jsdom die Tastatur.
- Jedes neue Verhalten bekommt einen Test. Bei geänderten UI-Texten die Tests mitziehen. Erwartete Zahlen aus der Fixture berechnen, nicht schätzen.

## Sicherheitsprüfung

Auf „Sicherheitsprüfung“, „Security-Check“ o. Ä. hin:

1. `npm run scan` und `npm run scan:dist` ausführen, immer beide. Code 1 heißt „offene Befunde“, Code 2 Werkzeug- oder Build-Fehler. Fehlt `sec-scan`, abbrechen und auf `~/git/sec-scan/README.md` verweisen; nichts nachinstallieren, kein `semgrep --config auto`.
2. `.semgrep/reports/source.md` und `dist.md` lesen und jeden offenen Befund im Code nachvollziehen: echtes Problem, nicht ausgelieferter Code oder Fehlalarm? Befunde in der Einzeldatei der Stelle im Quellcode zuordnen.
3. **Abhängigkeiten** prüfen (braucht Netz):
   - `npm run scan:deps` prüft die Pakete, die in der Einzeldatei landen. Treffer dort sind ernst.
   - Danach `npm audit` für alle Pakete. Treffer in Dev-Abhängigkeiten betreffen nur Entwicklungs- und Build-Rechner, außer der ausgelieferte Code importiert das Paket. `tailwindcss` und `shadcn` liefern nur CSS über `src/index.css`.
   - Nie `npm audit fix --force`. Paket-Updates nur nach Rückfrage.
4. **Echte Probleme** beheben (mit Test, „Fertig“ wie oben), dann die Prüfungen wiederholen.
5. **Ausnehmen** (`.semgrepignore`) oder **akzeptieren** (`.semgrep/waivers.toml`) nur nach Rückfrage. Ein Waiver braucht `reason` und `added`, möglichst auch `contains`; für die Einzeldatei ein eigener Eintrag mit `scan = "dist"`.
6. Abgelaufene oder ins Leere zeigende Waiver und „Scan problems“ aus den Berichten ansprechen.
7. Abschließend berichten: Befunde je Prüfung (Quellcode, Einzeldatei, Abhängigkeiten), Behobenes, offene Entscheidungen.

Die Berichte in `.semgrep/reports/` schreibt nur `sec-scan`, nie von Hand. Einzelheiten: [.semgrep/README.md](.semgrep/README.md).

Jedes Release prüft genauso (siehe „Veröffentlichung“). `scripts/security-reports.sh` nach `npm run build:single` liefert lokal dieselben Berichte und dieselbe Zusammenfassung wie das Release.

## Arbeitsweise mit dem Nutzer

- **Sprache:** Antworten in der Sprache, in der der Nutzer schreibt (Deutsch oder Englisch), knapp. Am Ende sagen, was geprüft wurde und was noch nicht committet ist.
- **Größere Vorhaben:** erst planen und abstimmen, wenn der Nutzer „plane“ sagt oder der Weg nicht eindeutig ist.
- **Sichtbare Änderungen:** erst eine **Vorschau** zum Auswählen.
  - Temporär `<name>-preview.html` im Projektordner plus `src/preview/<name>-preview.tsx`.
  - Echte Komponenten, Daten aus `localStorage` (`raci-editor/v1`), sonst die Fixture.
  - Varianten benennen (z. B. F1, F2).
  - Nach der Entscheidung umsetzen und die Vorschau-Dateien löschen.
- **Commits nur auf ausdrückliche Anfrage.**
  - Autor wie im letzten Commit (`git log -1 --format='%an <%ae>'`), übergeben mit `git -c user.name=… -c user.email=… commit`.
  - Die Git-Konfiguration nie dauerhaft ändern.
  - Commit-Nachrichten auf Deutsch.
- **Dateien des Nutzers** (z. B. Exporte in `~/Downloads`) nie überschreiben, sondern neue Dateien anlegen.

## Veröffentlichung

- **Repository:** privat auf GitHub, `flndr/vaebi-editor`, Zweig `main`.
- **Releases:** Jeder Push auf `main` startet `.github/workflows/release.yml`: `npm ci`, typecheck, lint, test, `build:single`, Sicherheitsprüfung (`scripts/security-reports.sh`), dann ein Release „Build N“. Es enthält `vaebi-editor.html` und die Berichte `semgrep-source.md`, `semgrep-dist.md` und `npm-audit.md`; die Notizen nennen die Commit-Nachrichten des Pushs und je Prüfung eine Zeile „Sicherheitsprüfung“. Schlägt ein Schritt fehl oder meldet Semgrep offene Befunde, gibt es kein Release; `npm audit` meldet nur.
  - Die Prüfung nutzt das private Repository `flndr/sec-scan` (Werkzeug, Regel-Snapshot, Semgrep-Version in `requirements.txt`), festgelegt auf einen Commit (`ref` im Workflow), gelesen über den Deploy-Key im Secret `SEC_SCAN_DEPLOY_KEY`. Nach neuen Regeln oder einer neuen Semgrep-Version dort pushen und `ref` nachziehen.
  - Weichen die Berichte des Laufs von `.semgrep/reports/` ab, warnt der Lauf („Semgrep-Berichte veraltet“): lokal scannen und committen.
  - Job `deploy` (nach dem Release, nicht bei `dry_run`): baut `dist/` mit derselben Build-Nummer und lädt es per `lftp` über explizites FTPS in `FTP_PATH` (Secret oder Repository-Variable) hoch; Zugang über die Secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`. Fehlen sie, nur ein Hinweis. Nur `assets/` wird dort bereinigt (`--delete`), damit ein falsch gesetzter Pfad nie eine Website löscht. Reihenfolge: Assets, Icons, dann `index.html` – kein Fenster, in dem die Seite auf fehlende Dateien zeigt.
  - **Keine Version in der URL.** Die Adresse bleibt stabil; der Service Worker holt neue Builds, Formatänderungen laufen über `raci.migrate` (gespeicherte Daten werden beim Laden umgestellt). `localStorage` gilt je Origin, nicht je Pfad – zwei Versionen unter einem Host teilten sich die Daten.
  - Testlauf ohne Release: `gh workflow run release.yml --ref <zweig> -f dry_run=true`. Die Berichte stehen in der Zusammenfassung des Laufs und im Artefakt `security-reports` (auch bei einem gestoppten Release).
- **Name:** „VAEBI-Editor“ steht nur in `src/lib/app-name.ts` (plus `index.html`, Einzeldateiname und Manifest-Name in `vite.config.ts`, `package.json`). Die `localStorage`-Schlüssel `raci-editor/…` nie umbenennen – sonst sind gespeicherte Daten der Nutzer weg.
- **Windows-Symbol** `docs/vaebi-editor.ico` (16–256 px) ist aus `src/assets/app-icon.svg` erzeugt: mit Chromium im hellen Farbschema je Größe als PNG gerendert (ImageMagick versteht die `oklch`-Farben nicht), dann mit `magick … vaebi-editor.ico` zusammengefügt. Bei einem geänderten App-Symbol neu erzeugen.
- **App-Symbole** `public/icons/icon-192.png`, `icon-512.png` (transparent), `icon-maskable-512.png` (weißer Grund, Symbol auf 64 %) und `icon-180.png` (iOS, weißer Grund, 82 %) sind wie das Windows-Symbol mit Chromium aus `src/assets/app-icon.svg` gerendert. Bei einem geänderten App-Symbol neu erzeugen.
- **Landingpage auf GitHub Pages:** `.github/workflows/landing-pages.yml` (Push nach `main` mit Änderungen an `landing/`, `src/`, `docs/screenshots/`, `beispiele/` u. a., oder von Hand): Tests der Landingpage, `npm run build:landing`, Veröffentlichung von `dist-landing/`. Quelle in den Einstellungen: „GitHub Actions“. Ihre Links (Download, Releases, Quelltext) setzen ein öffentliches Repository voraus.
- **Hosting** ist nicht Teil des Repositories: `dist/` auf einen beliebigen HTTPS-Host kopieren (GitHub Pages braucht für private Repositories einen bezahlten Plan).
- **README-Bilder** liegen in `docs/screenshots/` (aufgenommen mit `beispiele/website-relaunch.json`, nie mit Nutzerdaten), je hell und dunkel (`-dunkel`, für die Landingpage); bei sichtbaren Änderungen beide neu aufnehmen. Aufnahme mit Playwright im gebauten `dist/`: Beispiel als `raci-editor/v1` in `localStorage`, `colorScheme` hell bzw. dunkel, `deviceScaleFactor: 2`, Schreibtisch 1600 × 920, Telefon 390 × 780 (`isMobile`, `hasTouch`), Uhr auf 22.10.2026 (Datum auf der Confluence-Seite).

## Fallstricke

- **Tailwind und neue Dateien:** Klassen aus Dateien, die nach dem Start von `npm run dev` angelegt wurden, fehlen manchmal im CSS. Dann den Dev-Server neu starten.
- **Prozesse beenden:** `pkill -f` mit breiten Mustern (etwa „vite preview“) kann die eigene Shell beenden. Lieber gezielt über die Prozess-ID beenden.
- **Schriften unter Linux:** fontconfig bildet hier Systemschriften (sogar `-apple-system`, „Segoe UI“, `sans-serif`) auf JetBrains Mono ab. Eigene Schriftlisten daher mit `'Inter Variable'` beginnen (wird mitgeliefert).
- **Nach `npm ci`/`npm install`:** einen laufenden Dev-Server neu starten, sonst lädt er Dateien aus dem alten `node_modules` (z. B. Schriften) nicht mehr.
- **Abgeschnittene Texte:** Gekürzter Text in der Tabelle braucht `min-w-0` bzw. `grid-cols-[minmax(0,1fr)]`, sonst wird die Spalte breiter.
- **Browserprüfung,** falls Playwright verfügbar ist (`playwright-core` mit `/usr/bin/chromium`). Prüfen:
  - mit echten Daten, hell und dunkel,
  - als Telefon (390 × 780, `isMobile`, `hasTouch`) und Tablet (820 × 1100 und 1180 × 760),
  - die Einzeldatei über `file://` ohne Netzwerkzugriffe.
- **Bewusst verworfen:**
  - hierarchische Ziele (Zweig `ziele`),
  - benannte Entscheidung (`decisionSubject`),
  - Rollenprofil als Seitenleiste,
  - Confluence-Export als eigene Seite je Rolle (Matrix und „Aufgaben je Rolle“ gibt es seit Oktober 2026 als wählbare Abschnitte derselben Seite, `DocContent` in `raci.docs`).

  Siehe `instructions.md` Abschnitt 13. Nicht ohne Rücksprache wieder einführen.
