# Spezifikation: VAEBI-Editor

> Diese Datei beschreibt den **aktuellen** Soll-Stand der Anwendung. Die Bedienung im Detail und das JSON-Format mit Beispiel stehen im [README](README.md), die Arbeitsregeln für KI-Agenten in [CLAUDE.md](CLAUDE.md).

## 1. Ziel und Rahmen

Der **VAEBI-Editor** ist ein lokaler Single-User-Editor für Verantwortungsmatrizen, angelehnt an RACI, aber mit deutschen Kürzeln. Rollen (Spalten), Themenbereiche und Aufgaben (Zeilen) sind frei anlegbar.

- Die Anwendung läuft vollständig im Browser. Es gibt kein Backend, keine API, kein Login und keine Datenbank.
- Daten werden automatisch im `localStorage` zwischengespeichert und als JSON-Datei importiert bzw. exportiert. **Der JSON-Export ist der vorgesehene Weg zur dauerhaften Sicherung und Weitergabe**; der `localStorage` ist nur eine lokale Arbeitskopie.
- Nach dem Laden der Assets funktioniert alles ohne Netzwerk. Zusätzlich gibt es eine **Einzeldatei** (`npm run build:single` → `dist-single/vaebi-editor.html`), die ohne Server über `file://` geöffnet und z. B. per E-Mail weitergegeben werden kann. Sie lädt nichts aus dem Netz nach.
- Die Anwendung startet mit einer **leeren Matrix**. `beispiele/website-relaunch.json` ist ein erfundenes Beispiel (Format v2, 6 Themenbereiche, 37 Aufgaben, 7 Rollen) – zum Ausprobieren per Import und als Testdatensatz; es wird nicht automatisch geladen.
- **Keine echten Daten** im Repository, in Tests oder Screenshots – nur das erfundene Beispiel.
- Die Anwendung ist primär für Desktop-Browser gedacht, bleibt aber auf schmalen Bildschirmen bedienbar.

## 2. Technik

- React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`/`noUnusedParameters`), Vite 8
- Tailwind CSS 4, shadcn/ui (Radix), Lucide-Icons, Schrift Inter (eingebettet)
- Zod 4 (deutsche Fehlermeldungen über `zod/locales`) zur Prüfung importierter und gespeicherter Daten
- dnd-kit für Drag & Drop, sonner für Hinweise (Toasts)
- Vitest mit jsdom und Testing Library, oxlint
- vite-plugin-singlefile für die Einzeldatei
- Für die gehostete Variante (`npm run build`) Web-App-Manifest und Service Worker aus `pwa.ts` (eigener Vite-Plugin, keine Bibliothek); die Einzeldatei enthält beides nicht
- Paketmanager **npm** (`package-lock.json`); Start mit `npm install` und `npm run dev`

Weitere Bibliotheken nur, wenn sie einen konkreten Mehrwert bieten.

Architekturprinzipien:

- Fachlogik ohne React in `src/features/raci/`, Oberfläche in `src/components/`, Zusammenspiel in `src/app/`.
- Daten werden unveränderlich bearbeitet; Operationen ohne Wirkung geben das unveränderte Dokument zurück.
- Strikte Typisierung, keine unnötigen Abstraktionen.

## 3. Kürzel und Regeln

| Kürzel | Bedeutung | Erklärung |
| --- | --- | --- |
| **V** | Ergebnisverantwortung | Verantwortet, dass das vereinbarte Arbeitsergebnis vollständig und in der erforderlichen Qualität vorliegt. |
| **A** | Ausführung | Bearbeitet die Aufgabe und erstellt das Arbeitsergebnis. |
| **E** | Entscheidungsbefugnis | Trifft eine ausdrücklich benannte verbindliche Entscheidung oder Freigabe. |
| **B** | Beratung | Wird mit fachlichen Einschätzungen einbezogen. |
| **I** | Information | Wird über relevante Entscheidungen und Ergebnisse informiert. |

**Zuordnungsregeln:** Je Aufgabe genau eine Rolle mit V und mindestens eine Rolle mit A. Beide können zusammenfallen. E wird für konkret benannte Entscheidungen oder Freigaben vergeben; B und I nach Bedarf.

**Kombinationen:**

| Kombination | Bedeutung |
| --- | --- |
| **V A** | Verantwortet das Ergebnis und führt die Aufgabe selbst aus. |
| **V E** | Verantwortet das Ergebnis und trifft die benannte Entscheidung. |
| **A E** | Führt die Aufgabe aus und trifft die benannte Entscheidung. |
| **V A E** | Verantwortet das Ergebnis, führt die Aufgabe aus und trifft die benannte Entscheidung. |

Speicherung:

- Je Zelle einer der Werte `V`, `A`, `B`, `I`, `V/A` oder leer. V und A zusammen werden immer als `V/A` gespeichert.
- E ist **kein Zellwert**, sondern das eigene Feld `decisionAuthority` der Aufgabe: das Kürzel genau einer Rolle oder nichts. Je Aufgabe hat höchstens eine Rolle E; wer E neu vergibt, nimmt es der bisherigen Rolle. E ist unabhängig vom Zellwert (auch I + E oder E bei leerer Zelle sind möglich).
- Diese Texte (Legende, Regeln, Kombinationen) sind vom Fachbereich vorgegeben und werden wörtlich verwendet. Sie liegen zentral in `src/components/raci-styles.ts`.

## 4. Datenformat

Kanonisches Format ist JSON mit `"schema": "raci-matrix/v2"`. Ein vollständiges Beispiel und alle Felder stehen im README (Abschnitt „JSON-Format“).

- **Dokument:** `schema`, `title`, `version`, `status`, `roles`, `sections` sind Pflicht (`roles` und `sections` dürfen leer sein); `workflow` mit `recommendedStatuses` und `defaultTaskStatus` ist optional, ebenso `numbering` (siehe Regel 4).
- **Rolle:** `id` (Kürzel), `name`, optional `description`.
- **Themenbereich:** `id`, `title`, optional `icon`, `tasks`.
- **Aufgabe:** `id`, `title`, `assignments` (Rollenkürzel → Wert), `status`; optional `outcome` (Ergebnis, mehrzeilig), `description`, `decisionAuthority`, `comment`, `decisionLog`.

Regeln:

1. **Nichts geht verloren.** Unbekannte Felder bleiben auf allen Ebenen erhalten (z. B. `projekt` im Beispiel, `notes`, `raciLegend`). Die Schlüsselreihenfolge bleibt erhalten.
2. **Byte-identischer Export.** Eine importierte v2-Datei wird ohne Änderung byte-identisch wieder exportiert (2 Leerzeichen Einrückung, abschließender Zeilenumbruch, LF). Leere optionale Felder werden entfernt statt leer gespeichert.
3. **Eindeutigkeit.** Rollen-, Themenbereichs- und Aufgaben-IDs sind eindeutig (Aufgaben-IDs über alle Themenbereiche). Zuordnungen und `decisionAuthority` dürfen nur Rollen aus `roles` nennen.
4. **IDs und Nummern.** Themenbereiche `S01`, `S02`, …; Aufgaben `RACI-<Bereichsnummer>-<laufende Nummer>`, z. B. `RACI-09-001`. Eine ID wird einmal vergeben und ändert sich nicht – nicht beim Sortieren, Umbenennen oder Verschieben. Angezeigt wird sie als **Nummer** ohne führende Nullen („9.1“, Themenbereich „9“); IDs in anderem Schema erscheinen unverändert. Nummern sind Namen, keine Positionen: Nach dem Sortieren stehen sie nicht mehr in Folge, Löschen hinterlässt Lücken, eine verschobene Aufgabe behält ihre Nummer. **Keine Nummer wird zweimal vergeben:** Wird die höchste Nummer gelöscht, merkt sich das Dokument sie in `numbering` (`lastSection`, `lastTask` je Themenbereichsnummer) – nur solange keine ID sie zeigt, sodass Dokumente ohne Löschungen unverändert bleiben. Nur „Nummern neu vergeben…“ (Menü ⋯, mit Bestätigung und „Rückgängig“) vergibt alle Nummern in der aktuellen Reihenfolge neu und entfernt `numbering`. Ein geändertes Rollenkürzel wird in allen Zuordnungen und in `decisionAuthority` übernommen.
5. **Keine eigenmächtigen Änderungen.** Fachliche Texte und Zuordnungen werden nie automatisch korrigiert.
6. **Umstellung älterer Dateien.** Bis v1 (`raci-matrix/v1`) wurden die Buchstaben A, R, C, I gespeichert. Beim Import und beim Laden aus dem Browser-Speicher wird einmalig umgestellt: A → V, R → A, C → B, A/R → V/A; I und leer bleiben. Weil „A“ in beiden Formaten Verschiedenes bedeutet, entscheidet **allein das Feld `schema`**, nie der Inhalt. Eine vorhandene `raciLegend` wird mit umgestellt; sonstige Freitexte bleiben unverändert. Danach trägt die Datei `raci-matrix/v2`.
7. **Status.** Standard sind „Entwurf“, „In Diskussion“, „Beschlossen“. Die wählbaren Status stehen in `workflow.recommendedStatuses` und sind in den Dokumenteinstellungen änderbar.
8. **Symbole** (`icon`) für Themenbereiche aus einer festen Liste (siehe README); unbekannte Namen zeigen das Standardsymbol.

## 5. Oberfläche

### 5.1 Kopfzeile

- Links: Dokumenttitel, Status-Badge, Stift für die Dokumenteinstellungen, darunter „VAEBI-Editor · Alle Änderungen lokal gespeichert“ (bzw. Speicherfehler).
- **Mitte: Umschalter „Aufgaben | Rollen | Dokumentation“.** Ab 1280 px exakt mittig, darunter zwischen Titel und Knöpfen. Ein erneuter Klick auf „Rollen“ führt von einer Rollenseite zurück zur Übersicht.
- Rechts: Import, Export, primär „Zeile hinzufügen“ (ohne Themenbereich deaktiviert, mit Hinweis), Menü ⋯ (Dokumenteinstellungen…, Nummern neu vergeben…, Versionen vergleichen…, Drucken / PDF…, Neue leere Matrix…; als letzte Zeile „VAEBI-Editor · Build N vom TT.MM.JJJJ“ bzw. lokal „Entwicklungsstand“), Hell/Dunkel.
- **Telefon und Tablet** (siehe 5.10): auf dem Tablet dieselbe Zeile mit Symbolknöpfen für Import und Export und dem Menü ⋯ als Seitenfenster; auf dem Telefon nur ☰ (Themenbereiche), Titel mit Status, Suche (Feld unter der Kopfzeile) und ⋯.
- Der Browser-Tab heißt „<Titel> – VAEBI-Editor“. Der Name steht an einer Stelle (`src/lib/app-name.ts`); das Dokument selbst heißt weiterhin Verantwortungsmatrix (z. B. „Neue Verantwortungsmatrix“). Die Schlüssel im `localStorage` (`raci-editor/…`) bleiben unverändert, damit vorhandene Daten weiter geladen werden.

### 5.2 Seitenleiste

- Suchfeld, „Alle Aufgaben“ und die Themenbereiche mit Symbol und Anzahl (die Zahlen folgen Suche und Filtern). Namen stehen vollständig da (mehrzeilig statt gekürzt); darunter, rechts unter der Anzahl, ⚠ mit der Zahl unvollständiger Aufgaben des Themenbereichs (unabhängig von Suche und Filtern).
- Themenbereiche per Drag & Drop sortierbar; Menü ⋮ je Eintrag (erscheint beim Überfahren an der Stelle der Anzahl): bearbeiten, nach oben/unten, löschen (Aufgaben verschieben oder mitlöschen, mit „Rückgängig“).
- Einklappbar zur schmalen Symbolleiste (gemerkt).
- Unten die **Legende** (nur am Schreibtisch; auf Telefon und Tablet im Menü ⋯): eingeklappt als Reihe der Kürzel-Badges; aufgeklappt mit Erklärungen, Zuordnungsregeln, Kombinationen und Tastenkürzeln (gemerkt).
- Auf dem Tablet hochkant startet sie als Symbolleiste, quer offen; auf dem Telefon ist sie ein Seitenfenster (☰ in der Kopfzeile), siehe 5.10.

### 5.3 Aufgaben-Ansicht

**Kopf der Karte:** Titel des Themenbereichs bzw. „Alle Aufgaben“ mit Anzahl. Rechts in einer Zeile:

- die Prüfung als „✓ Vollständig“ oder als Chip „⚠ N unvollständig“ (Arten der Probleme im Tooltip; Klick zeigt nur diese Aufgaben, mit ✕, erneuter Klick wieder alle),
- ein Trennstrich,
- **„Status“**, **„Verantwortung“** und **„Entscheidung“** als schlichte Textknöpfe mit Mehrfachauswahl und Anzahl je Option. Ist ein Filter gesetzt, wird der Knopf blau und nennt den Wert („Status: Entwurf“, „DSB verantwortet“, „GF entscheidet“, „… 2 ausgewählt“).

**Tabelle:**

- Die Aufgabenspalte ist links fixiert, der Tabellenkopf oben; horizontal und vertikal scrollbar. Überfahren einer Zelle oder eines Spaltenkopfs hebt die ganze Spalte hervor.
- **Spaltenkopf je Rolle:** oben das Kürzel (fett), darunter klein der Name (bei Bedarf mit „…“ gekürzt) und ein schmaler **Verteilungsbalken** (siehe 5.5). Tooltip mit Name, Beschreibung und den Zahlen der Verteilung. Klick öffnet das Menü: Rollenseite, Rolle bearbeiten…, nach links/rechts, Rolle löschen… (mit „Rückgängig“). „+“ fügt eine Rolle hinzu.
- **Spaltenkopf „Aufgabe“:** zwei kleine Knöpfe – alle Themenbereiche ein-/ausklappen und „Kompakte Zeilen“.
- **Themenbereich-Zeilen** (nur unter „Alle Aufgaben“): feste Nummer des Themenbereichs („1“ für `S01`, siehe Regel 4), Titel, Chip „n Aufgaben“ und – falls vorhanden – „⚠ n unvollständig“; zwischen zwei Themenbereichen etwas Abstand. Klick klappt den Themenbereich ein oder aus. Der Zustand wird gemerkt. Während Suche oder Filter aktiv sind, sind alle Themenbereiche mit Treffern aufgeklappt und das Einklappen ist ausgesetzt. Eine angesprungene, neu angelegte, duplizierte oder verschobene Aufgabe klappt ihren Themenbereich auf.
- **Aufgabenzeile (komfortabel):** Griff zum Ziehen, die Nummer („1.2“) in einer eigenen schmalen Spalte auf Höhe der Bezeichnung, Status als kleiner Chip über der Bezeichnung (Klick öffnet die Auswahl), Bezeichnung und darunter das Ergebnis – beides direkt im Text bearbeitbar (Enter speichert, Shift+Enter neue Zeile im Ergebnis, Escape verwirft, leere Bezeichnung wird nicht übernommen). Ein leeres Ergebnis zeigt beim Überfahren „Ergebnis hinzufügen …“. Dazu ⚠ bei unvollständiger Zuordnung, Knopf ▣ für den Detailbereich (nur sichtbar, solange die Maus über der Zeile ist; auf Touch-Geräten immer) und das Zeilenmenü ⋮ (Umbenennen, Details anzeigen, Status ›, Duplizieren, Verschieben nach ›, Löschen). Ein farbiger Streifen links zeigt den Status. **Status-Chip und Streifen erscheinen nur, wenn der Status vom Standardstatus abweicht** – Aufgaben im Standardstatus (meist „Entwurf“) bleiben ruhig; ihr Status ist über das Zeilenmenü oder den Detailbereich änderbar.
- **Kompakte Zeilen:** nur Statuspunkt (wie oben nur bei abweichendem Status), Nummer und Bezeichnung in einer Zeile, zeichenweise mit „…“ gekürzt; volle Bezeichnung und Ergebnis im Tooltip. Die Bezeichnung bleibt direkt bearbeitbar (beim Bearbeiten erscheint der volle Text). Gemerkt.
- **Zellen:** jedes Kürzel als eigenes Badge – V rosa, A blau, E grün getönt (farbige Schrift, heller Grund, dünner Rand), B und I als blasse Buchstaben; V/A + E erscheint als „V A E“; leere Zellen bleiben leer. Ein **gemeinsamer Tooltip** nennt Rolle, Kombination und Bedeutungen.
- **Zellmenü:** „Zuordnung“ (V, A, B, I und direkt darunter „– Keine“, leert die Zelle), „Kombinationen“ (V A, V E, A E, V A E), darunter das Häkchen „Entscheidungsbefugnis“ mit Hinweis („Diese Rolle entscheidet“, „liegt bisher bei …“ bzw. „Für eine benannte Entscheidung oder Freigabe“). Ein Eintrag setzt genau diesen Stand: Kombinationen mit E geben dieser Rolle E (und nehmen es der bisherigen), Einträge ohne E nehmen es dieser Rolle. Das Häkchen ergänzt E zu jedem Stand. Der markierte Eintrag ergibt sich aus Wert und E.
- **Tastenkürzel** auf der zuletzt mit der Maus betretenen oder mit der Tastatur erreichten Zelle: V, A, B, I; V und A innerhalb von 800 ms (beliebige Reihenfolge) ergibt V/A; -, Backspace oder Entf leert; E schaltet die Entscheidungsbefugnis um. Der Fokus bleibt auf der Zelle. In Textfeldern und Dialogen inaktiv.
- **Bedienung mit der Tastatur** (nur die Aufgabentabelle): Die Tabelle ist eine einzige Station der Tab-Reihenfolge; Tab führt auf die zuletzt benutzte Zelle, ein weiteres Tab hinaus. Pfeiltasten wechseln die Zelle (↑/↓ halten auf Themenbereich-Zeilen, die Spalte wird gemerkt), Pos1/Ende springen an Anfang/Ende der Zeile, Strg+Pos1/Ende zur ersten/letzten Aufgabe, Bild↑/↓ zum vorherigen/nächsten Themenbereich. Auf einer Rollenzelle öffnet Enter/Leertaste das Zellmenü (die Pfeiltasten öffnen es nicht). Auf der Aufgabe öffnet Enter den Detailbereich, F2 die Bearbeitung der Bezeichnung (Enter/Escape führt zurück), Shift+F10 das Zeilenmenü. Auf einer Themenbereich-Zeile klappen Enter sowie ←/→ ein und aus. Escape schließt den Detailbereich. Fokussierte Zelle, Zeile und Spalte sind hervorgehoben; die Zelle bleibt unter dem fixierten Kopf und neben der fixierten Aufgabenspalte sichtbar.
- **Drag & Drop** von Aufgaben am Griff, auch in andere (auch leere oder eingeklappte) Themenbereiche; eine Linie zeigt die Zielposition; per Tastatur bedienbar. Während Suche oder Filter aktiv sind, ist das Sortieren deaktiviert.
- Leerzustände: „Noch keine Themenbereiche“ mit Einladung, „Keine Aufgaben entsprechen der Suche oder dem Filter.“ mit Zurücksetzen.

**Detailbereich** (rechts; auf dem Tablet als Seitenfenster von rechts, auf dem Telefon als Bogen von unten). Er öffnet sich **nur bewusst**: über ▣, „Details anzeigen“ im Zeilenmenü oder Enter auf der Aufgabe – nicht durch einen Klick in die Zeile, nicht beim Anlegen einer Aufgabe und nicht beim Springen zu einer Aufgabe. Beim Duplizieren wechselt er zur Kopie, wenn er für das Original offen war.
- Kopf: Nummer (volle ID im Tooltip) und Status als Chips, darunter die Bezeichnung groß als Überschrift (direkt bearbeitbar) und klein der Themenbereich.
- Warnungen, dann drei Gruppen: **Aufgabe** (Ergebnis, Beschreibung), **Einordnung** (Themenbereich – verschiebt die Aufgabe –, Status), **Verantwortung** („Entscheidet“: Rolle mit Entscheidungsbefugnis oder „Niemand“; darunter die Zuordnungen aller Rollen als umrahmte Liste mit demselben Zellmenü).
- Unten Duplizieren und Löschen.

**Aufgabe anlegen** („Zeile hinzufügen“, oben rechts und unter der Tabelle): sofort, ohne Dialog – eine Zeile „Neue Aufgabe“ am Ende des geöffneten Themenbereichs, unter „Alle Aufgaben“ am Ende des letzten (andere Ansichten wechseln zur Aufgabentabelle). Die Bezeichnung steht im Bearbeitungsmodus und ist markiert: Tippen ersetzt sie, Enter speichert, Escape behält „Neue Aufgabe“. Suche und Filter, die die Zeile verbergen würden, werden zurückgesetzt. Ergebnis und Beschreibung folgen in der Zeile oder im Detailbereich. Neue Aufgaben erhalten eine neue ID (die nächste nie vergebene Nummer des Themenbereichs), den Standardstatus und leere Zuordnungen und werden hervorgehoben (ohne den Detailbereich zu öffnen). Auf dem Telefon gibt es kein Textfeld in der Zeile; dort öffnet sich stattdessen der Detailbereich mit der Bezeichnung zum Benennen.

### 5.4 Rollen-Ansicht

- Titel „Rollen“ mit „N Rollen · M Aufgaben in …“.
- **Vergleichstabelle:** je Rolle die Zahl der Aufgaben pro Kürzel (V/A zählt bei V und bei A; V, A, E getönt, B, I schlicht, 0 als „–“), der Verteilungsbalken und „x mit V/A“. Darunter eine Legende des Balkens. Klick auf eine Rolle öffnet ihre Rollenseite.
- **„Je Themenbereich“** (nur ohne ausgewählten Themenbereich): Raster Themenbereiche × Rollen für ein wählbares Kürzel (V, A, E, B, I); je kräftiger die Zelle, desto größer der Anteil am Themenbereich.
- Ohne Rollen: Hinweis „Noch keine Rollen angelegt.“ mit „Rolle hinzufügen“.

### 5.5 Rollenseite und Verteilungsbalken

- Überschrift als Breadcrumb „Rollen › <Name> <Kürzel>“; „Rollen“ führt zurück. Knöpfe ‹ › springen zur vorherigen/nächsten Rolle.
- Beschreibung, fünf Zähler (Verantwortet, Führt aus, Entscheidet, Berät, Informiert), „Arbeitet an x von y Aufgaben mit (V oder A)“ und der Verteilungsbalken.
- „Je Themenbereich“: die Kürzel dieser Rolle je Themenbereich (nur ohne ausgewählten Themenbereich).
- „Aufgaben“: Reiter je Kürzel mit Anzahl (Kürzel ohne Aufgaben deaktiviert). Tabelle nach Themenbereich gruppiert: Aufgabe mit Ergebnis, Kürzel dieser Rolle, und welche Rollen dort V, A und E haben (die Rolle der Seite hervorgehoben). Klick auf eine Aufgabe wechselt zur Aufgaben-Ansicht, hebt sie hervor und setzt Suche/Filter zurück, die sie verbergen würden; der Detailbereich bleibt zu.
- **Verteilungsbalken:** jede Aufgabe einmal, nach dem stärksten Kürzel der Rolle (V vor A vor E vor B vor I): rosa = V (auch mit A), blau = A ohne V, grau = B bzw. I. Grundlage ist der gewählte Themenbereich bzw. alle Aufgaben – **nicht** Suche und Filter.
- Beim Wechsel zu „Rollen“ endet die Auswahl einer Aufgabe; die Suche wechselt zurück zu „Aufgaben“.

### 5.6 Dokumentation für Confluence

Die Ansicht „Dokumentation“ erzeugt **eine Confluence-Seite** im Format **Confluence-Wiki-Markup** (einfügen über „Einfügen › Markup › Confluence-Wiki“). Gedacht für Leserinnen und Leser ohne die App: **pro Aufgabe** steht, wer entscheidet, wer verantwortet, wer ausführt, wer berät und wer informiert wird. Wahlweise kommen die Matrix als Tabelle und die Aufgaben je Rolle dazu.

- **Kopf der Karte:** „Dokumentation“, Unterzeile „Confluence-Wiki-Markup · <Umfang>“, rechts das Menü **„Inhalt ▾“** (Häkchen „Matrix“, „Je Aufgabe“, „Aufgaben je Rolle“; mindestens eines bleibt an; der Knopf nennt die Auswahl; gemerkt unter `raci-editor/ui/docs-matrix|docs-tasks|docs-roles`, Standard nur „Je Aufgabe“) und der Umschalter **„Vorschau | Wiki-Markup“** (gemerkt).
- Darunter der vorgeschlagene **Seitentitel** (= Dokumenttitel) mit Kopierknopf und **„Markup kopieren“** (Zwischenablage, mit Ausweichweg; Bestätigung als Hinweis).
- **Vorschau:** die Seite im Aussehen von Confluence (weißes Blatt, auch im Dunkelmodus – bewusste Ausnahme, weil sie Confluence abbildet).
- **Wiki-Markup:** schreibgeschütztes Textfeld zum Markieren und Kopieren, darunter der Weg zum Einfügen in Confluence.
- **Inhalt der Seite:**
  1. Hinweiskasten „Stand“ (`{info}`): Version, Status, Exportdatum, ggf. Umfang; Hinweis, Änderungen in der Matrix vorzunehmen.
  2. Inhaltsverzeichnis (`{toc:maxLevel=2}`), also nur Legende, Rollen und Themenbereiche.
  3. Legende (Kürzel als farbiger Status-Badge, Bedeutung, Erklärung) und Zuordnungsregeln.
  4. Rollen (Name, Kürzel, Beschreibung).
  5. **Matrix** (nur mit Häkchen): Überschrift „Matrix“, darunter je Themenbereich eine Unterüberschrift mit Nummer („1 Planung und Steuerung“) und eine Tabelle – Spalten „Aufgabe“ und die Kürzel der Rollen, je Aufgabe eine Zeile mit Nummer und Bezeichnung und in den Zellen die Badges der Kürzel (V, A, E, B, I; V/A + E als „V A E“), leere Zellen leer; ohne Aufgaben „Keine Aufgaben.“
  6. **Je Aufgabe** (Standard): Je Themenbereich eine Überschrift mit Nummer und Anzahl („1 Planung und Steuerung (6 Aufgaben)“), darunter **je Aufgabe** eine Überschrift mit Nummer („1.2 …“), ggf. „Ergebnis:“ und „Beschreibung:“, und eine Tabelle mit fünf Zeilen in dieser Reihenfolge: **Entscheidet (E), Verantwortet (V), Führt aus (A), Berät (B), Wird informiert (I)**. Die linke Spalte ist eine graue Beschriftung mit farbigem Kürzel, rechts stehen die Rollen ausgeschrieben („Geschäftsführung (GF)“), ohne Rolle „–“.
  7. **Aufgaben je Rolle** (nur mit Häkchen): Überschrift „Aufgaben je Rolle“, darunter je Rolle eine Unterüberschrift „Name (Kürzel)“, ihre Beschreibung und eine Tabelle mit denselben fünf Zeilen (Entscheidet, Verantwortet, Führt aus, Berät, Wird informiert); rechts die Aufgaben der Rolle mit Nummer und Bezeichnung, eine je Zeile (im Markup `\\`), ohne Aufgabe „–“. Eine Aufgabe mit V/A steht unter Verantwortet und unter Führt aus.
- Badge-Farben: V rot, A blau, E grün, B und I grau (`{status:colour=…|title=…}`).
- Nutzertexte werden so maskiert, dass sie wörtlich erscheinen (keine ungewollte Formatierung, keine Emoticons wie „(i)“, Bindestriche in Wörtern bleiben lesbar).
- Die Seite folgt dem in der Seitenleiste gewählten Themenbereich (auch Matrix und Aufgaben je Rolle); die Suche wechselt zurück zu „Aufgaben“. „Drucken / PDF › Je Aufgabe“ druckt weiterhin nur die Blöcke je Aufgabe.

### 5.7 Versionen vergleichen

- Eigene Seite, geöffnet über Menü ⋯ › „Versionen vergleichen…“ (nicht im Umschalter); ein Klick im Umschalter führt zurück.
- Zwei Auswahlfelder **„Vorher → Nachher“**. Jede Seite ist der aktuelle Stand, einer der letzten Exporte oder Importe dieses Browsers oder eine gewählte Datei („Datei wählen…“; ungültige Dateien werden mit Grund gemeldet). Vorbelegt: „Vorher“ = der neueste gemerkte Stand, der sich vom aktuellen unterscheidet; „Nachher“ = aktueller Stand. Ohne gemerkte Stände erklärt ein Hinweis den Weg.
- **Für Nicht-Techniker:** Zusammenfassung („6 Unterschiede · Aufgaben: 1 neu, 1 gelöscht, 3 geändert“), dann „Allgemein“ (Titel, Version, Status des Dokuments, Rollen, Themenbereiche) und je Themenbereich eine Karte pro geänderter Aufgabe (Nummer, Bezeichnung, „Neu“/„Gelöscht“/„Geändert“) mit Sätzen wie „Marketing führt jetzt aus (vorher: berät)“, „Entscheidet jetzt: Datenschutz (vorher: Geschäftsführung)“, „Status: Entwurf → Beschlossen“, „Verschoben von … nach …“, „Bezeichnung: „alt“ → „neu““. Zuordnungen zusätzlich als Kürzel „B → A“. Neue und gelöschte Aufgaben nennen, wer verantwortet, ausführt und entscheidet.
- Zuordnung der Stände über die festen IDs; was keinen Partner hat, über eine eindeutige Bezeichnung bzw. einen eindeutigen Rollennamen (nach „Nummern neu vergeben…“ oder geändertem Kürzel). Die Reihenfolge allein gilt nicht als Änderung.
- „Drucken“ gibt den Vergleich als Seite aus.

### 5.8 Drucken / PDF

- Menü ⋯ › „Drucken / PDF…“ öffnet einen Dialog: **„Matrix als Tabelle (Querformat)“** und/oder **„Je Aufgabe, wie in Confluence (Hochformat)“**; der Umfang folgt dem gewählten Themenbereich. „Drucken…“ öffnet das Druckfenster des Browsers (dort auch „Als PDF speichern“).
- Matrix: Titel, Version, Status, Stand und Umfang; Tabelle mit Nummer, Aufgabe (mit Ergebnis) und den Kürzeln **farbig** wie in der App; der Tabellenkopf wiederholt sich auf jeder Seite; am Ende Legende und Rollen.
- Je Aufgabe: Inhalt der Confluence-Seite (Abschnitt 5.6) ohne Seitenrahmen; Überschriften bleiben bei ihrer Tabelle, Tabellen werden nicht geteilt.
- Gedruckt wird immer hell, auch im Dunkelmodus; Hintergrundfarben werden mitgedruckt. Papier: A4.

### 5.9 Dialoge und Hinweise

- **Dokumenteinstellungen:** Titel, Version, Status sowie die Aufgabenstatus (umbenennen, ergänzen, entfernen, sortieren, Standardstatus). Umbenannte Status werden übernommen; Aufgaben mit entferntem Status erhalten den Standardstatus.
- **Neue leere Matrix** ersetzt nach Bestätigung den gesamten Inhalt.
- Löschen von Aufgaben, Rollen und Themenbereichen fragt nach und bietet danach „Rückgängig“.
- Bestätigungen und Fehler über Toasts; Dialoge mit klaren deutschen Texten.

### 5.10 Telefon, Tablet und Installation als App

Drei Layouts nach Breite (`useLayout`): **Telefon** unter 768 px, **Tablet** bis 1279 px, **Schreibtisch** ab 1280 px (unverändert, siehe oben).

**Tablet:** dieselbe Oberfläche, nur dichter.

- Tabelle mit Aufgabenspalte 15 rem und Rollenspalten 3,75 rem: im Spaltenkopf nur Kürzel und Verteilungsbalken, der Name im Tooltip. Sieben Rollen passen so neben die Seitenleiste.
- Seitenleiste hochkant (unter 1024 px) als Symbolleiste, quer offen – bis der Nutzer sie umschaltet (nicht gemerkt). Ohne Legende.
- Detailbereich, Menü ⋯ und Legende als Seitenfenster von rechts. Das Menü ⋯ enthält Import, Export, „Legende“, die Einträge des Schreibtisch-Menüs, Hell/Dunkel und den Speicherstand.

**Telefon:** Bedienung mit dem Daumen, nur senkrechtes Scrollen.

- Kopfzeile einzeilig: ☰ (Themenbereiche als Seitenfenster von links, mit Suchfeld, ohne Legende), Titel mit Status, Suche (Knopf; das Feld erscheint unter der Kopfzeile, Escape oder ✕ schließt es und leert die Suche) und ⋯.
- Die Ansichten „Aufgaben | Rollen | Dokumentation“ als Leiste am unteren Rand (mit Beschriftung, Platz für die Home-Leiste des Geräts). „Zeile hinzufügen“ als schwebender Knopf „+“ rechts unten (nur in der Aufgaben-Ansicht).
- Kopf der Karte wie oben, die Filter in einer seitlich scrollbaren Reihe.
- **Gestapelte Zeilen statt Tabelle:** je Aufgabe ein Block – Nummer, Bezeichnung, ggf. Status-Chip, ⚠ und ▣ in der ersten Zeile; darunter je Rolle eine Zelle (40 × 44 px) mit dem Kürzel der Rolle darüber. Sieben Rollen passen in eine Reihe (390 px), weitere brechen um. Die Zellen zeigen ihre Kürzel als **farbige Buchstaben ohne Kästchen** (V rosa, A blau, E grün, B und I grau), Kombinationen als „V E“ oder „V A E“; das Zellmenü ist dasselbe wie in der Tabelle. Themenbereich-Köpfe wie in der Tabelle (Nummer, Titel, Anzahl, ⚠), klappen ein und aus, bleiben beim Scrollen oben. Kein Drag & Drop, keine Tastenkürzel; Bezeichnung, Ergebnis und Status werden im Detailbereich bearbeitet.
- Detailbereich, Menü ⋯ und Legende als Bogen von unten (Griff oben, abgerundete Kanten). Die Legende zeigt die Kürzel wie in den Zellen (farbige Buchstaben), ohne Tastenkürzel.
- Hinweise (Toasts) oben, damit sie die Leiste nicht verdecken.

**Installation als App (PWA):** Die gehostete Variante (`npm run build`, Ordner `dist/`) bringt ein Web-App-Manifest (Name, Symbole, eigenes Fenster) und einen Service Worker mit, der den ganzen Build beim ersten Aufruf zwischenspeichert: danach läuft die App auch offline, und „Zum Startbildschirm hinzufügen“ (iOS) bzw. „App installieren“ (Android, Chrome, Edge) legt sie mit Symbol ab. Ein neuer Build wird beim nächsten Aufruf mit Netz geladen und mit einem Hinweis angekündigt. Voraussetzungen: HTTPS (oder `localhost`); der Build darf in einem Unterordner liegen (relative Pfade). Die Einzeldatei bleibt wie sie ist – ohne Manifest und Service Worker, da beides über `file://` nicht möglich ist. Die Daten liegen je Gerät und Browser im `localStorage` der Adresse; Austausch weiterhin per JSON.

## 6. Prüfung

- Regeln: genau eine Rolle mit V (V oder V/A) und mindestens eine mit A (A oder V/A). E wird nicht geprüft.
- Arten: kein V, mehrere V, kein A. Je Aufgabe werden alle zutreffenden Punkte genannt.
- Anzeige: ⚠ in der Zeile (alle Punkte im Tooltip), Hinweiskasten im Detailbereich, Chip oberhalb der Tabelle, Zahl in der Themenbereich-Zeile und in der Seitenleiste.
- Warnungen blockieren weder Bearbeitung noch Export; nichts wird automatisch korrigiert.

## 7. Suche und Filter

- Die Suche filtert sofort nach Bezeichnung, Ergebnis und Beschreibung; alle Suchwörter müssen vorkommen, Groß-/Kleinschreibung egal. Eine Nummer („1.2“) oder volle ID findet genau diese Aufgabe (nur als Ganzes, „1.2“ findet nicht 1.20).
- Themenbereich (Seitenleiste), Suche, der gedrückte Prüf-Chip (nur unvollständige Aufgaben), Status und Entscheidung wirken zusammen. Die Zahlen in der Navigation und in den Filtermenüs folgen dem jeweiligen Umfang.
- Suche und Filter verändern die Daten nicht. Leere Themenbereiche erscheinen nur ohne Suche/Filter.
- Statusfilter: ein oder mehrere Status. Verantwortungsfilter: eine oder mehrere Rollen mit V (V/A zählt) und/oder „Ohne Verantwortung“; eine Aufgabe mit mehreren V passt zu jeder dieser Rollen. Entscheidungsfilter: eine oder mehrere Rollen mit E und/oder „Ohne Entscheidungsbefugnis“. Die Zahlen in jedem Filtermenü berücksichtigen alle anderen Filter, aber nicht den eigenen.

## 8. Import und Export

**Import** (Knopf „Import“, JSON-Datei):

- Erkennung der Zeichenkodierung: UTF-8 mit oder ohne BOM, UTF-16 LE/BE (z. B. Windows PowerShell 5), sonst Windows-1252. Windows-Zeilenenden sind kein Problem.
- Prüfung mit Zod: Pflichtfelder, erlaubte Werte, eindeutige IDs, bekannte Rollen. Fehlermeldungen nennen die Fundstelle lesbar, z. B. „Themenbereich S03 › Aufgabe RACI-03-005 › Rolle RED: …“.
- Ungültige Dateien werden abgelehnt, ohne vorhandene Daten zu verändern.
- Gültige Dateien ersetzen nach Bestätigung den gesamten Datenbestand. Bei älteren Dateien nennt der Dialog die Umstellung (A → V, R → A, C → B).
- Kein Zusammenführen mehrerer Dateien.

**Export** (Knopf „Export“):

- Immer der vollständige Datenbestand, unabhängig von Suche und Filter, inklusive aller nicht bearbeitbaren Metadaten.
- Formatiertes JSON in UTF-8; Dateiname `<titel>-JJJJ-MM-TT.json` (Umlaute umschrieben, ohne Titel `verantwortungsmatrix-…`).
- Funktioniert auch bei unvollständigen Zuordnungen. Download mit Browser-Standardfunktionen.

Jeder Export und jeder bestätigte Import wird zusätzlich **in diesem Browser gemerkt** (für „Versionen vergleichen“), nicht in der Datei.

## 9. Lokale Speicherung

- Autosave nach jeder Änderung unter `raci-editor/v1`; Anzeige „Alle Änderungen lokal gespeichert“ bzw. ein verständlicher Fehler (z. B. Speicher voll oder nicht verfügbar).
- Beim Start werden gültige Daten geladen, sonst beginnt eine leere Matrix (ungültige Daten mit Hinweis).
- Gespeicherte Daten mit den früheren Kürzeln werden umgestellt, sofort im neuen Format zurückgeschrieben und mit dem Hinweis „Kürzel auf V, A, B umgestellt“ gemeldet.
- Gemerkte Stände für den Vergleich unter `raci-editor/versions`: die letzten 10 Exporte und Importe (vollständiger Dateitext, Zeitpunkt, Dateiname). Gleicher Inhalt wie der neueste Eintrag ersetzt diesen; wird der Speicher knapp, fallen die ältesten weg, damit das Autosave nie leidet.
- UI-Einstellungen je Browser unter `raci-editor/ui/…`: `theme`, `sidebar-collapsed`, `legend-open`, `compact-rows`, `collapsed-sections`, `docs-markup`.

## 10. Design

- Helles, ruhiges Enterprise-Design mit Dunkelmodus. Hell/Dunkel folgt dem Betriebssystem; der Schalter überschreibt das und wird gemerkt.
- **Ruhe vor Vollständigkeit:** Die eigentlichen Aufgaben und Themenbereiche sollen im Vordergrund stehen. Neue, dauerhaft sichtbare Bedienelemente nur mit gutem Grund; Erklärungen gehören in Tooltips, Legende oder Detailbereiche.
- Umschalter (Ansichten in der Kopfzeile, „Vorschau | Wiki-Markup“, Kürzel-Reiter) sind eine **segmentierte Leiste**: graue Schiene, die gewählte Option als helle Fläche mit leichtem Schatten. In der Kopfzeile unter 1360 px nur mit Symbolen (Name im Tooltip).
- Farben der Kürzel wie in 5.3; jede Farbe auch im Dunkelmodus. Status: Entwurf grau, In Diskussion amber, Beschlossen grün, weitere Status automatisch eigene Farben.
- Gut lesbare Tabellen, dezente Linien, sichtbare Hover- und Auswahlzustände, deutlich erkennbare primäre Aktionen.
- Alle Texte der Oberfläche auf Deutsch, mit typografischen Anführungszeichen („…“) und Gedankenstrichen.
- Bedienbar per Tastatur und mit Screenreader (zugängliche Namen für Zellen, Menüs, Knöpfe).

## 11. Projektstruktur

```text
src/
├── app/
│   ├── App.tsx              Layout, Ansichten, Auswahl, Filter, Dialoge
│   ├── useRaciEditor.ts     Dokumentzustand, Aktionen, Autosave, Rückgängig
│   └── App.test.tsx         Komponententests der ganzen Anwendung
├── components/              Oberfläche (Kopfzeile, Seitenleiste, Tabelle, Zellen, Dialoge,
│   │                        Detailbereich, Rollen-Ansicht, Rollenseite, Filter)
│   ├── raci-styles.ts       Farben, Kürzeltexte, Kombinationen, Menüeinträge
│   ├── raci-shortcuts.ts    Tastenkürzel für Zellen
│   ├── cell-tooltip.ts      gemeinsamer Tooltip aller Zellen
│   ├── StackedRows.tsx      Matrix auf dem Telefon (ein Block je Aufgabe)
│   ├── AppMenuSheet.tsx     Menü ⋯ und Legende als Seitenfenster (Telefon, Tablet)
│   ├── Legend.tsx           Inhalt der Legende (Seitenleiste und Seitenfenster)
│   ├── CompareView.tsx      Versionen vergleichen
│   ├── PrintDialog.tsx      Drucken / PDF (Matrix, je Aufgabe)
│   ├── PrintJob.tsx         druckt Inhalte außerhalb der App, immer hell
│   └── ui/                  shadcn/ui-Basiskomponenten
├── features/raci/           Datenmodell und Logik ohne React
│   ├── raci.types.ts        Typen, Werte, Bezeichnungen
│   ├── raci.schema.ts       Zod-Schema inkl. Eindeutigkeitsprüfungen
│   ├── raci.migrate.ts      Umstellung älterer Dateien (A, R, C → V, A, B)
│   ├── raci.io.ts           Import (Kodierung, Prüfung), Export, Dateiname
│   ├── raci.storage.ts      localStorage inkl. Übernahme älterer Daten
│   ├── raci.operations.ts   Aufgaben, Zuordnungen, Entscheidungsbefugnis
│   ├── raci.structure.ts    Rollen, Themenbereiche, Dokumentdaten, Status
│   ├── raci.validation.ts   Prüfung, lesbare Importfehler
│   ├── raci.filter.ts       Suche und Filter
│   ├── raci.roles.ts        Kürzel je Rolle, Verteilung, Zählungen
│   ├── raci.letters.ts      Texte der Kürzel, Zuordnungsregeln, Kombinationen
│   ├── raci.docs.ts         Inhalt der Confluence-Seite (Dokumentmodell)
│   ├── raci.wiki.ts         Confluence-Wiki-Markup, Maskierung
│   ├── raci.workflow.ts     Aufgabenstatus
│   ├── raci.numbering.ts    Nummern aus IDs, nie doppelt vergeben, neu nummerieren
│   ├── raci.diff.ts         Vergleich zweier Stände, Sätze für Nicht-Techniker
│   ├── raci.versions.ts     gemerkte Exporte und Importe (localStorage)
│   └── raci.empty.ts        leere Matrix
├── hooks/                   Medienabfragen, Layout (Telefon, Tablet, Schreibtisch), Hell/Dunkel, gemerkte UI-Einstellungen
├── lib/pwa.ts               Registrierung des Service Workers (nur gehosteter Build)
└── test/                    Test-Setup und Testdaten
pwa.ts                       Vite-Plugin: Manifest und Service Worker des gehosteten Builds
public/icons/                App-Symbole für Manifest und iOS
```

## 12. Tests und Akzeptanzkriterien

Automatisierte Tests decken die Fachlogik (Unit-Tests je Modul) und die Bedienung (App-Tests mit Testing Library) ab. Mindestens:

1. Das Beispiel wird vollständig geladen (6 Themenbereiche, 37 Aufgaben, 7 Rollen); seine v1-Fassung wird dabei auf v2 umgestellt.
2. Eine v2-Datei wird ohne Änderung byte-identisch exportiert; Export → Import → Export verliert nichts, auch unbekannte Felder und Metadaten nicht.
3. Ungültige Dateien erzeugen verständliche Fehlermeldungen mit Fundstelle und verändern keine Daten; alle unterstützten Kodierungen werden gelesen.
4. Themenbereiche, Rollen und Aufgaben lassen sich anlegen, bearbeiten, sortieren, verschieben, duplizieren und löschen (mit „Rückgängig“).
5. Jede Zelle lässt sich über Menü, Kombinationen, E-Häkchen und Tastenkürzel setzen und leeren; E liegt höchstens bei einer Rolle.
6. Unvollständige Zuordnungen werden gekennzeichnet, bleiben aber bearbeitbar und exportierbar.
7. Suche, Themenbereich und Filter wirken zusammen; der Chip zeigt nur unvollständige Aufgaben.
8. Rollen-Ansicht und Rollenseite zeigen korrekte Zahlen und führen zur Aufgabe.
9. Themenbereiche lassen sich einklappen (gemerkt, bei Suche/Filter und beim Anspringen aufgeklappt); kompakte Zeilen sind bearbeitbar und gemerkt.
10. Änderungen bleiben nach einem Neuladen erhalten; ältere gespeicherte Daten werden umgestellt.
11. Die Dokumentation zeigt pro Aufgabe die fünf Zeilen (E, V, A, B, I) in Vorschau und Wiki-Markup gleich; das Markup lässt sich kopieren und folgt dem gewählten Themenbereich.
12. Die Einzeldatei funktioniert über `file://` ohne Netzwerkzugriff.

Fertig ist eine Änderung erst, wenn `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` und `npm run build:single` erfolgreich durchlaufen.

## 13. Nicht implementieren

Ausdrücklich nicht im Umfang:

- Multi-User-Bearbeitung, Echtzeit-Synchronisation, WebSockets
- Login, Authentifizierung, Rollen- und Berechtigungsmanagement für App-Benutzer
- Backend, Datenbank, serverbasierte Dateispeicherung
- Kommentare und Diskussionen, Änderungshistorie bzw. Audit-Log
- Workflow- oder Freigabeprozesse
- PDF-Export, Excel-Import oder -Export (der Export für Confluence als Wiki-Markup ist dagegen Teil des Umfangs, siehe 5.6)
- KI-Funktionen

Bewusst verworfen:

- **Hierarchische Ziele** mit eigenem Kürzel Z – ausprobiert und geparkt auf dem Zweig `ziele`.
- **Benannte Entscheidung** (`decisionSubject`, „Worüber wird entschieden?“) – wieder entfernt; E steht allein.
- **Rollenprofil als Seitenleiste** – ersetzt durch die Rollenseite.
- **Confluence-Export als eigene Seite je Rolle** – ausprobiert und verworfen; stattdessen (seit Oktober 2026) wahlweise Matrix und „Aufgaben je Rolle“ als Abschnitte derselben Seite (5.6).

Die Anwendung soll bewusst ein schlanker, lokaler Tabelleneditor bleiben.

## 14. Offene Ideen (nicht beauftragt)

Nur nach Rücksprache umsetzen:

- Zwischen Zellen mit den Pfeiltasten wechseln (wie in einer Tabellenkalkulation).
- Rückgängig/Wiederholen für alle Änderungen (Strg+Z / Strg+Umschalt+Z).
- Ansichten und Rollenseiten in der Adresse abbilden (Zurück-Knopf, Links auf eine Rolle).
- Vergleich beim Import (was hat sich gegenüber dem aktuellen Stand geändert?).
- `comment` und `decisionLog` je Aufgabe im Detailbereich anzeigen und bearbeiten.
- Weitere Exportformate (CSV, Druckansicht) – widersprechen Abschnitt 13 und brauchen eine ausdrückliche Freigabe.
