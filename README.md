<p align="center">
  <img src="src/assets/app-icon.svg" width="96" alt="">
</p>

<h1 align="center">VAEBI-Editor</h1>

<p align="center">
  <strong>VAEBI</strong> [ˈvɛːbi] ist das deutsche Gegenstück zur <strong>RACI-Matrix</strong>:<br>
  <strong>V</strong>erantwortung · <strong>A</strong>usführung · <strong>E</strong>ntscheidung · <strong>B</strong>eratung · <strong>I</strong>nformation.
</p>

<p align="center">
  <strong>Verantwortungsmatrizen im Browser – wer verantwortet, wer führt aus, wer entscheidet, wer berät, wer wird informiert.</strong><br>
  Eine einzige HTML-Datei: kein Server, keine Installation, keine Cloud – oder als App auf Telefon und Tablet.
</p>

<p align="center">
  <a href="https://github.com/flndr/vaebi-editor/releases/latest/download/vaebi-editor.html"><b>⬇&nbsp;vaebi-editor.html herunterladen</b></a>
  &nbsp;·&nbsp; <a href="https://github.com/flndr/vaebi-editor/releases">Alle Versionen</a>
  &nbsp;·&nbsp; <a href="#bedienung">Bedienung</a>
  &nbsp;·&nbsp; <a href="#json-format">JSON-Format</a>
  &nbsp;·&nbsp; <a href="#entwicklung">Entwicklung</a>
</p>

<img src="docs/screenshots/aufgaben.png" alt="VAEBI-Editor im hellen Modus: Aufgaben mit festen Nummern, Rollen als Spalten mit den Kürzeln V, A, E, B, I und der Detailbereich einer Aufgabe">
<p align="center"><sub>Hell</sub></p>

<img src="docs/screenshots/aufgaben-dunkel.png" alt="VAEBI-Editor im dunklen Modus: dieselbe Matrix mit geöffnetem Detailbereich">
<p align="center"><sub>Dunkel</sub></p>

## Worum es geht

Der VAEBI-Editor hält fest, **wer bei welcher Aufgabe welche Rolle hat** – wie eine RACI-Matrix, aber mit fünf deutschen Kürzeln, die dem Editor seinen Namen geben:

| Kürzel | Bedeutung | Erklärung |
| :---: | --- | --- |
| **V** | Ergebnisverantwortung | Verantwortet, dass das vereinbarte Arbeitsergebnis vollständig und in der erforderlichen Qualität vorliegt. |
| **A** | Ausführung | Bearbeitet die Aufgabe und erstellt das Arbeitsergebnis. |
| **E** | Entscheidungsbefugnis | Trifft eine ausdrücklich benannte verbindliche Entscheidung oder Freigabe. |
| **B** | Beratung | Wird mit fachlichen Einschätzungen einbezogen. |
| **I** | Information | Wird über relevante Entscheidungen und Ergebnisse informiert. |

**Zuordnungsregeln:** Je Aufgabe genau eine Rolle mit V und mindestens eine Rolle mit A. Beide können zusammenfallen. E wird für konkret benannte Entscheidungen oder Freigaben vergeben; B und I nach Bedarf. Kombinationen wie **V A**, **V E**, **A E** und **V A E** sind direkt im Zellmenü wählbar.

## Was er kann

- **Matrix bearbeiten** – Rollen als Spalten, Themenbereiche und Aufgaben als Zeilen; Zellen per Klick, Kürzeltaste (<kbd>V</kbd> <kbd>A</kbd> <kbd>E</kbd> <kbd>B</kbd> <kbd>I</kbd>) oder komplett mit der Tastatur.
- **Prüfen** – jede Aufgabe braucht genau ein V und mindestens ein A; Lücken sind sofort sichtbar, in der Tabelle wie in der Seitenleiste.
- **Filtern und suchen** – nach Status, Verantwortung, Entscheidung, Volltext oder Nummer.
- **Feste Nummern** – jede Aufgabe hat eine Nummer wie *1.2*, die beim Sortieren und Verschieben bleibt; auf Wunsch neu vergeben.
- **Versionen vergleichen** – was hat sich seit dem letzten Export geändert? In Sätzen, die jeder versteht: „Marketing führt jetzt aus (vorher: berät)“.
- **Drucken / PDF** – die Matrix im Querformat und/oder je Aufgabe ein Block, farbig.
- **Rollen im Blick** – Übersicht aller Rollen mit ihrer Verteilung und eine eigene Seite je Rolle mit ihren Aufgaben.
- **Für Confluence dokumentieren** – eine fertige Seite je Aufgabe mit „Entscheidet · Verantwortet · Führt aus · Berät · Wird informiert“, als Vorschau und als Wiki-Markup zum Kopieren.
- **Privat und offline** – alles bleibt im Browser; Austausch und Sicherung als JSON-Datei. Hell und dunkel.
- **Auf Telefon und Tablet** – auf dem Telefon je Aufgabe ein Block mit einer Zelle je Rolle, auf dem Tablet die dichtere Tabelle; gehostet lässt sich der Editor als App installieren und läuft dann auch offline.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/rollen.png" alt="Rollenübersicht mit Kürzeln je Rolle, Verteilung und Kürzeln je Themenbereich"></td>
    <td width="50%"><img src="docs/screenshots/dokumentation.png" alt="Dokumentation als Confluence-Seite in der Vorschau"></td>
  </tr>
  <tr>
    <td align="center"><sub>Rollen: Verteilung und Kürzel je Themenbereich</sub></td>
    <td align="center"><sub>Dokumentation: Confluence-Seite in der Vorschau</sub></td>
  </tr>
</table>

## Loslegen

1. Unter **[Releases](https://github.com/flndr/vaebi-editor/releases/latest)** die Datei **`vaebi-editor.html`** herunterladen.
2. Doppelklick – sie öffnet sich im Browser (Chrome, Edge, Firefox, Safari …). Kein Server, keine Installation, keine Internetverbindung nötig.
3. Eine vorhandene Matrix über **Import** laden oder mit **„Neuer Themenbereich“** und **„Rolle hinzufügen“** eine neue beginnen.

**Verknüpfung unter Windows mit eigenem Symbol:** [`docs/vaebi-editor.ico`](docs/vaebi-editor.ico) herunterladen und dauerhaft ablegen, z. B. neben `vaebi-editor.html` (die Verknüpfung merkt sich den Pfad). Dann Rechtsklick auf `vaebi-editor.html` › **Verknüpfung erstellen**, Rechtsklick auf die Verknüpfung › **Eigenschaften** › **Anderes Symbol…** › **Durchsuchen…** › `vaebi-editor.ico` wählen.

**Auf Telefon oder Tablet:** Die Einzeldatei lässt sich dort nicht installieren. Dafür gibt es die gehostete Variante: **`vaebi-editor-web.zip`** aus dem Release (oder `npm run build`, Ordner `dist/`) auf einen beliebigen Webserver mit HTTPS entpacken (auch in einen Unterordner). Die Adresse im Browser öffnen und **„Zum Startbildschirm hinzufügen“** (iOS, Safari) bzw. **„App installieren“** (Android, Chrome, Edge) wählen – der Editor erscheint mit eigenem Symbol und Fenster und funktioniert danach auch ohne Netz. Die Daten liegen je Gerät im Browser; Austausch per JSON wie am Schreibtisch.

<p align="center"><img src="docs/screenshots/telefon.png" alt="Matrix auf dem Telefon: je Aufgabe ein Block mit einer Zelle je Rolle" width="300"></p>

**Zum Ausprobieren:** das erfundene Beispiel [`beispiele/website-relaunch.json`](beispiele/website-relaunch.json) (Website-Relaunch einer Musterfirma: 7 Rollen, 6 Themenbereiche, 37 Aufgaben) herunterladen und über **Import** laden. Daraus stammen auch die Screenshots oben.

> [!IMPORTANT]
> Der Editor speichert automatisch im Browser (`localStorage`) – je Browser und Gerät, bei einer heruntergeladenen Datei unter Umständen auch je Speicherort. Der **JSON-Export** ist der vorgesehene Weg zur dauerhaften Sicherung und Weitergabe.

## Bedienung

**Erste Schritte:** Der Editor startet mit einer leeren Matrix.

1. In der Seitenleiste **„Neuer Themenbereich“** anlegen (Titel und Symbol).
2. Im Tabellenkopf über **„Rolle hinzufügen“** bzw. **+** Rollen (Spalten) anlegen: Kürzel, Name, optional Beschreibung.
3. Unter der Tabelle (oder oben rechts) **„Zeile hinzufügen“** – legt sofort eine Zeile „Neue Aufgabe“ an, im geöffneten Themenbereich bzw. unter „Alle Aufgaben“ im letzten. Die Bezeichnung ist markiert: einfach lostippen, Enter speichert.

**Struktur bearbeiten**

- **Rollen** – Klick auf eine Spaltenüberschrift: Rollenseite öffnen, bearbeiten (ein geändertes Kürzel wird in allen Zuordnungen übernommen), nach links/rechts verschieben, löschen (mit Sicherheitsabfrage und „Rückgängig“). Der Tooltip zeigt die Rollenbeschreibung und die Verteilung der Rolle.
- **Sortieren per Drag & Drop** – Aufgaben am Griff ⠿ vor der Bezeichnung ziehen; eine blaue Linie zeigt die Zielposition. In „Alle Aufgaben“ lassen sich Aufgaben auch in einen anderen (auch leeren) Themenbereich ziehen. Themenbereiche in der Seitenleiste am Symbol ziehen (wird beim Überfahren zum Griff). Per Tastatur: Griff fokussieren, Leertaste, Pfeiltasten, Leertaste (Escape bricht ab). Während Suche oder Filter aktiv sind, ist das Sortieren von Aufgaben deaktiviert.
- **Themenbereiche** – Menü ⋮ am Eintrag in der Seitenleiste (erscheint beim Überfahren): bearbeiten (Titel, Symbol), nach oben/unten, löschen. Enthaltene Aufgaben werden dabei wahlweise in einen anderen Themenbereich verschoben oder mitgelöscht; „Rückgängig“ ist möglich.
- **Dokumenteinstellungen** – Stift neben dem Titel oder Menü ⋯: Titel, Version, Status sowie die wählbaren **Aufgabenstatus** (umbenennen, ergänzen, entfernen, sortieren, Standardstatus für neue Aufgaben). Umbenannte Status werden in allen Aufgaben übernommen; Aufgaben mit entferntem Status erhalten den Standardstatus.
- **Neue leere Matrix** – Menü ⋯; ersetzt nach Bestätigung den gesamten Inhalt.
- **Welche Version?** – die letzte Zeile im Menü ⋯ nennt den Build, z. B. „VAEBI-Editor · Build 12 vom 22.10.2026“ (lokal entwickelt: „Entwicklungsstand“). Die Nummer ist die des GitHub-Releases.
- **Nummern** – jede Aufgabe hat eine feste Nummer wie **1.2** (Themenbereich 1, Aufgabe 2), jeder Themenbereich eine wie **1**. Sie stehen vor der Bezeichnung, im Detailbereich, auf der Rollenseite und in den Confluence-Überschriften; die Suche findet „1.2“. Die Nummern sind Namen, keine Positionen: Sortieren, Umbenennen und Verschieben ändern sie nicht, gelöschte Nummern werden nicht neu vergeben. Wer wieder fortlaufende Nummern möchte, wählt **Menü ⋯ › „Nummern neu vergeben…“** – nach Bestätigung (mit Anzahl der Änderungen und dem Hinweis, dass alte Verweise dann nicht mehr passen) wird alles in der aktuellen Reihenfolge neu nummeriert; „Rückgängig“ ist möglich.

**Aufgaben und Zuordnungen**

- **Zelle ändern** – Zelle anklicken (oder fokussieren und Enter/Pfeiltaste drücken). Das Menü bietet unter „Zuordnung“ V, A, B, I und „– Keine“ (leert die Zelle), unter „Kombinationen“ V A, V E, A E und V A E. Ein Eintrag setzt genau diesen Stand: Kombinationen mit E geben dieser Rolle die Entscheidungsbefugnis (und nehmen sie der bisherigen Rolle), Einträge ohne E nehmen sie dieser Rolle weg. Darunter ergänzt das Häkchen „Entscheidungsbefugnis“ E zu jedem Stand, etwa für I + E. Die Änderung wird sofort übernommen und gespeichert.
- **Darstellung** – jedes Kürzel ist ein eigenes Badge: V (rosa), A (blau) und E (grün) farbig getönt, B und I als blasse Buchstaben; V/A + E erscheint als V A E. Leere Zellen bleiben leer. Der Tooltip einer Zelle nennt Rolle, Kombination und Bedeutungen.
- **Entscheidungsbefugnis (E)** – unabhängig vom Wert der Zelle; je Aufgabe hat höchstens eine Rolle E. Gesetzt über das Zellmenü, die Taste <kbd>E</kbd> auf einer Zelle oder die Auswahl im Detailbereich; wer E neu vergibt, nimmt es der bisherigen Rolle weg.
- **Tastenkürzel** – Mauszeiger auf eine Zelle (oder Zelle fokussieren) und <kbd>V</kbd>, <kbd>A</kbd>, <kbd>B</kbd> oder <kbd>I</kbd> drücken; <kbd>V</kbd> und <kbd>A</kbd> schnell nacheinander (beliebige Reihenfolge) ergibt V/A; <kbd>-</kbd>, Backspace oder Entf leert die Zelle; <kbd>E</kbd> schaltet die Entscheidungsbefugnis um. Es gilt die Zelle, die zuletzt mit der Maus betreten oder mit der Tastatur erreicht wurde. In Textfeldern und Dialogen sind die Kürzel inaktiv.
- **Tabelle mit der Tastatur** – die Aufgabentabelle ist **eine** Station der Tab-Reihenfolge (Tab führt auf die zuletzt benutzte Zelle, ein weiteres Tab wieder hinaus):

  | Taste | Wirkung |
  | --- | --- |
  | <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> | zur Nachbarzelle; ↑/↓ halten auch auf Themenbereich-Zeilen, die Spalte wird gemerkt |
  | <kbd>Pos1</kbd> / <kbd>Ende</kbd> | erste/letzte Zelle der Zeile |
  | <kbd>Strg</kbd>+<kbd>Pos1</kbd> / <kbd>Strg</kbd>+<kbd>Ende</kbd> | erste/letzte Aufgabe |
  | <kbd>Bild↑</kbd> / <kbd>Bild↓</kbd> | vorheriger/nächster Themenbereich |
  | <kbd>Enter</kbd> / <kbd>Leertaste</kbd> auf einer Zelle | Menü der Zelle; <kbd>Esc</kbd> schließt es |
  | <kbd>Enter</kbd> auf der Aufgabe | Detailbereich öffnen (<kbd>Esc</kbd> schließt ihn) |
  | <kbd>F2</kbd> auf der Aufgabe | Bezeichnung bearbeiten; <kbd>Enter</kbd>/<kbd>Esc</kbd> zurück in die Tabelle |
  | <kbd>Shift</kbd>+<kbd>F10</kbd> auf der Aufgabe | Zeilenmenü (Umbenennen, Details, Duplizieren, Verschieben nach, Löschen) |
  | <kbd>Enter</kbd>, <kbd>←</kbd> / <kbd>→</kbd> auf einem Themenbereich | ein-/ausklappen |
- **Spaltenköpfe** – oben das Kürzel der Rolle, darunter klein ihr Name (lange Namen gekürzt; vollständig im Tooltip).
- **Verteilung im Spaltenkopf** – ein schmaler Balken unter jedem Rollennamen zeigt, wie die Rolle an den Aufgaben beteiligt ist: jede Aufgabe einmal, nach dem stärksten Kürzel der Rolle – verantwortet (V, auch V/A, rosa), führt nur aus (A, blau), berät oder wird informiert (B, I, grau). Die Zahlen stehen im Tooltip. Grundlage ist der gewählte Themenbereich (bzw. alle Aufgaben); Suche und Filter ändern den Balken nicht.
- **Rollenübersicht** – Umschalter „Aufgaben | Rollen“ in der Mitte der Kopfzeile. Die Ansicht vergleicht alle Rollen: Zahl der Aufgaben je Kürzel (V/A zählt bei V und bei A), Verteilungsbalken und wie viele Aufgaben die Rolle mit V oder A bearbeitet. Darunter zeigt „Je Themenbereich“ für ein wählbares Kürzel, welche Rolle es in welchem Themenbereich wie oft hat – je kräftiger, desto größer der Anteil. Ein ausgewählter Themenbereich in der Seitenleiste grenzt die Übersicht auf ihn ein; die Suche wechselt zurück zur Tabelle.
- **Rollenseite** – Klick auf eine Rolle in der Übersicht (oder „Rollenseite“ im Spaltenmenü) öffnet eine eigene Seite: Beschreibung, Zähler je Kürzel, Verteilung, die Kürzel der Rolle je Themenbereich und ihre Aufgaben je Kürzel (Reiter V, A, E, B, I) – jeweils mit Ergebnis und den Rollen, die dort V, A und E haben. Ein Klick auf eine Aufgabe springt zu ihr in der Tabelle und hebt sie hervor (Suche und Filter, die sie verbergen würden, werden zurückgesetzt). Mit ‹ › geht es zur vorherigen bzw. nächsten Rolle, über „Rollen“ in der Überschrift oder im Umschalter zurück zur Übersicht.
- **Dokumentation (Confluence)** – dritter Punkt im Umschalter der Kopfzeile. Erzeugt eine Confluence-Seite als **Confluence-Wiki-Markup**: oben Stand, Inhaltsverzeichnis, Legende mit Zuordnungsregeln und die Rollen, danach je Themenbereich **jede Aufgabe** mit einer kleinen Tabelle, wer entscheidet (E), verantwortet (V), ausführt (A), berät (B) und informiert wird (I). Über **„Inhalt ▾“** kommen wahlweise die **Matrix** (je Themenbereich eine Tabelle: Aufgaben als Zeilen, Rollen als Spalten, in den Zellen die Kürzel) und **„Aufgaben je Rolle“** (je Rolle eine Tabelle: was sie entscheidet, verantwortet, ausführt, berät, worüber sie informiert wird) dazu; „Je Aufgabe“ lässt sich dafür auch abwählen (gemerkt). „Vorschau | Wiki-Markup“ schaltet zwischen der Ansicht im Aussehen von Confluence und dem Text um (gemerkt). „Markup kopieren“ legt den Text in die Zwischenablage; in Confluence die Seite (Titel wie angezeigt, Kopierknopf daneben) bearbeiten und über **Einfügen (+) › Markup › Confluence-Wiki** einfügen. Die Seite folgt dem gewählten Themenbereich.
- **Legende** – unten in der Seitenleiste, eingeklappt als Reihe der Kürzel; aufgeklappt mit Erklärungen, Zuordnungsregeln, Kombinationen und Tastenkürzeln (wird im Browser gemerkt).
- **Prüfung** – Jede Aufgabe braucht genau eine Rolle mit V und mindestens eine mit A (V/A zählt für beides). E ist optional und wird nicht geprüft. Abweichungen werden mit ⚠ markiert (alle Punkte im Tooltip und im Detailbereich); die Themenbereich-Zeilen und die Seitenleiste nennen die Zahl unvollständiger Aufgaben je Themenbereich. Oberhalb der Tabelle steht „✓ Vollständig“ bzw. ein Chip „⚠ 2 unvollständig“ (Arten im Tooltip); ein Klick auf den Chip zeigt nur die unvollständigen Aufgaben, ein weiterer wieder alle. Warnungen blockieren weder Bearbeitung noch Export.
- **Aufgabenstatus** – weicht er vom Standardstatus ab (meist „Entwurf“), steht er als kleiner Chip über der Aufgabenbezeichnung, und ein farbiger Streifen am linken Zeilenrand zeigt ihn auf einen Blick; Aufgaben im Standardstatus bleiben ohne Kennzeichnung. Ein Klick auf den Chip öffnet die Auswahl zum Ändern; immer geht es über „Status ›“ im Zeilenmenü ⋮ oder im Detailbereich. Standardstatus sind „Entwurf“ (grau), „In Diskussion“ (amber) und „Beschlossen“ (grün); weitere Status erhalten automatisch eigene Farben.
- **Anzeigefilter** – rechts oberhalb der Tabelle, neben der Prüfung: **„Status“** zum Filtern nach einem oder mehreren Status (z. B. alles „In Diskussion“), **„Verantwortung“** nach der Rolle mit V (V/A zählt; mehrere wählbar) oder „Ohne Verantwortung“ und **„Entscheidung“** nach der Rolle mit Entscheidungsbefugnis (mehrere wählbar) oder „Ohne Entscheidungsbefugnis“. Ein gesetzter Filter färbt seinen Knopf blau und nennt den Wert. Alle Filter, Suche und Themenbereich wirken zusammen; die Zahlen in der Navigation folgen den Filtern.
- **Themenbereiche einklappen** – jede Themenbereich-Zeile zeigt ihre feste Nummer, Titel, Zahl der Aufgaben und ggf. „⚠ n unvollständig“; ein Klick klappt den Themenbereich ein oder aus. Der Knopf im Spaltenkopf „Aufgabe“ klappt alle ein bzw. aus. Der Zustand wird im Browser gemerkt. Während Suche oder Filter aktiv sind, sind alle Themenbereiche mit Treffern aufgeklappt; eine angesprungene oder neu angelegte Aufgabe klappt ihren Themenbereich auf.
- **Kompakte Zeilen** – der zweite Knopf im Spaltenkopf „Aufgabe“: nur Statuspunkt (bei abweichendem Status) und Bezeichnung in einer Zeile (Ergebnis und volle Bezeichnung im Tooltip), so passen etwa doppelt so viele Aufgaben auf den Bildschirm. Die Bezeichnung bleibt direkt bearbeitbar; die Einstellung wird im Browser gemerkt.
- **Seitenleiste einklappen** – Symbol neben dem Suchfeld: die Seitenleiste wird zur schmalen Symbolleiste (Themenbereiche weiter anwählbar, Titel als Tooltip), die Tabelle erhält mehr Platz. Die Einstellung wird im Browser gemerkt.
- **Suche** – filtert sofort nach Aufgabenbezeichnung, Ergebnis und Beschreibung (alle Suchwörter müssen vorkommen); eine Nummer wie „1.2“ findet genau diese Aufgabe.
- **Bearbeiten direkt im Text** – auf Bezeichnung oder Ergebnis einer Aufgabe klicken und lostippen (kein Eingabefeld, kein Stift). **Enter** speichert, **Shift+Enter** fügt im Ergebnis eine neue Zeile ein, **Escape** verwirft, ein Klick daneben speichert. Leere Bezeichnungen werden nicht übernommen. Über das Zeilenmenü ⋮ › „Umbenennen“ geht es auch per Tastatur.
- **Ergebnis** – das erwartete Ergebnis jeder Aufgabe steht klein unter der Bezeichnung (mehrzeilig möglich); ist es leer, erscheint beim Überfahren „Ergebnis hinzufügen …“. Auch im Detailbereich und beim Anlegen einer Aufgabe bearbeitbar; die Suche berücksichtigt es.
- **Detailbereich** – öffnet sich nur bewusst: über das Symbol ▣ (erscheint beim Überfahren der Zeile, auf Touch-Geräten immer), „Details anzeigen“ im Zeilenmenü ⋮ oder Enter auf der Aufgabe – ein Klick irgendwo in die Zeile öffnet ihn nicht. Neu angelegte Aufgaben werden nur hervorgehoben. Rechts zeigt er: oben Nummer (die volle ID im Tooltip), Status und die Bezeichnung als Überschrift (direkt bearbeitbar), darunter die Gruppen **Aufgabe** (Ergebnis, Beschreibung), **Einordnung** (Themenbereich zum Verschieben, Status) und **Verantwortung** (wer entscheidet, alle Zuordnungen).
- **Duplizieren / Löschen** – über das Zeilenmenü oder den Detailbereich; das letzte Löschen kann rückgängig gemacht werden.
- **Import** – JSON-Datei wählen. Ältere Dateien mit den Kürzeln A, R, C werden umgestellt (siehe unten); der Bestätigungsdialog weist darauf hin. Ungültige Dateien werden mit nachvollziehbaren Fehlermeldungen abgelehnt, ohne vorhandene Daten zu verändern. Gültige Dateien ersetzen nach Bestätigung den gesamten Datenbestand. Die Zeichenkodierung wird erkannt – UTF-8 (mit oder ohne BOM), UTF-16 (z. B. aus Windows PowerShell 5) und ANSI/Windows-1252 –, Windows-Zeilenenden sind kein Problem. Der Export ist immer UTF-8.
- **Export** – lädt den vollständigen Datenbestand (unabhängig von Suche/Filter) als `<titel>-JJJJ-MM-TT.json` herunter.
- **Versionen vergleichen** – Menü ⋯ › „Versionen vergleichen…“. Oben „Vorher → Nachher“: der aktuelle Stand, einer der letzten 10 Exporte oder Importe (die App merkt sie sich in diesem Browser, nicht in der Datei) oder eine beliebige Datei. Darunter in einfachen Sätzen, was sich geändert hat – z. B. „Marketing führt jetzt aus (vorher: berät)“, „Entscheidet jetzt: Datenschutz (vorher: Geschäftsführung)“, „Status: Entwurf → Beschlossen“, neue und gelöschte Aufgaben, Rollen und Themenbereiche. Aufgaben werden über ihre festen Nummern zugeordnet, nach „Nummern neu vergeben…“ über ihre Bezeichnung. „Drucken“ gibt den Vergleich aus.
- **Drucken / PDF** – Menü ⋯ › „Drucken / PDF…“: die Matrix als Tabelle (Querformat, Kopfzeile auf jeder Seite, farbige Kürzel) und/oder je Aufgabe ein Block wie auf der Confluence-Seite (Hochformat). Folgt dem gewählten Themenbereich; im Druckfenster des Browsers lässt sich „Als PDF speichern“ wählen. Gedruckt wird immer hell.
- **Telefon und Tablet** – Unter 768 px Breite zeigt der Editor die Matrix als **gestapelte Zeilen**: je Aufgabe ein Block mit Nummer, Bezeichnung, Status und darunter einer Zelle je Rolle (Kürzel der Rolle darüber). Die Zellen zeigen V, A, E, B, I als farbige Buchstaben, Kombinationen als „V E“; Tippen öffnet dasselbe Menü wie in der Tabelle. Die Ansichten „Aufgaben | Rollen | Dokumentation“ liegen in einer Leiste am unteren Rand, „+“ rechts unten legt eine Zeile an und öffnet ihre Details zum Benennen, ☰ öffnet die Themenbereiche, die Lupe die Suche, ⋯ ein Menü mit Import, Export, Legende und allen weiteren Aktionen. Details, Menü und Legende erscheinen als Bogen von unten. Auf dem Tablet (bis 1279 px) bleibt es die Tabelle, nur dichter (Rollennamen im Tooltip); die Seitenleiste startet hochkant als Symbolleiste, Details, Menü ⋯ und Legende kommen von rechts. Ab 1280 px gilt die Darstellung wie oben beschrieben.
- **Hell/Dunkel** – folgt standardmäßig dem Betriebssystem. Der Schalter ☾/☀ oben rechts wechselt zur jeweils anderen Darstellung und merkt sich das im Browser; wer zurück zur System-Darstellung schaltet, folgt wieder automatisch dem Betriebssystem.

Beim Start werden gültige Daten aus dem `localStorage` geladen (Schlüssel `raci-editor/v1`), sonst beginnt der Editor mit einer leeren Matrix. Gespeicherte Daten mit den früheren Kürzeln werden einmalig umgestellt und sofort im neuen Format gespeichert; ein Hinweis „Kürzel auf V, A, B umgestellt“ erscheint.

## JSON-Format

```jsonc
{
  "schema": "raci-matrix/v2",        // Pflicht; ältere Dateien (v1) werden beim Lesen umgestellt
  "title": "…", "version": "…", "status": "…",   // Pflicht
  "roles": [{ "id": "PO", "name": "Product Owner", "description": "…" }],   // Pflicht, darf leer sein
  "sections": [                                                             // Pflicht, darf leer sein
    {
      "id": "S01",
      "title": "Projektstart",
      "icon": "rocket",                // optional, Symbol in der Navigation
      "tasks": [
        {
          "id": "RACI-01-001",
          "title": "Kick-off planen",
          "outcome": "Termin und Agenda stehen",   // optional, erwartetes Ergebnis (mehrzeilig möglich)
          "description": "…",          // optional
          "assignments": { "PO": "V/A", "TEAM": "B" },
          "decisionAuthority": "PO",    // optional, Rolle mit Entscheidungsbefugnis (E); null oder fehlend = niemand
          "status": "Entwurf",
          "comment": "",                // optional, wird erhalten
          "decisionLog": []             // optional, wird erhalten
        }
      ]
    }
  ],
  "workflow": {                        // optional
    "recommendedStatuses": ["Entwurf", "In Diskussion", "Beschlossen"],
    "defaultTaskStatus": "Entwurf"
  },
  "numbering": {                       // optional, pflegt die App
    "lastSection": 9,                  // höchste je vergebene Themenbereichsnummer
    "lastTask": { "3": 12 }            // je Themenbereichsnummer die höchste je vergebene Aufgabennummer
  }
}
```

- **Werte:** `"V"`, `"A"`, `"B"`, `"I"`, `"V/A"` oder `""` (keine Zuordnung). E wird nicht hier gespeichert, sondern in `decisionAuthority`. Ein fehlender Rollenschlüssel gilt ebenfalls als leer. Zuordnungen dürfen nur Rollen aus `roles` referenzieren.
- **Entscheidungsbefugnis** (`decisionAuthority`): Kürzel genau einer Rolle aus `roles`, `null` oder fehlend (niemand). Unabhängig von `assignments` – die Rolle darf dort jeden Wert haben, auch `""`. Ein unbekanntes Kürzel wird beim Import mit Fundstelle abgelehnt; Dateien ohne das Feld bleiben gültig. Ein geändertes Rollenkürzel wird mitgeführt, beim Löschen der Rolle entfällt die Entscheidungsbefugnis.
- **Eindeutigkeit:** Rollen-, Themenbereichs- und Aufgaben-IDs müssen eindeutig sein (Aufgaben-IDs über alle Bereiche).
- **Weitere Felder** (auch unbekannte, auf jeder Ebene) werden unverändert übernommen und exportiert; ein Export ohne Änderungen ist byte-identisch zur importierten Datei (bei Dateien im Format v2).
- **Neue IDs:** Themenbereiche `S01`, `S02`, …; Aufgaben `RACI-<Bereichsnummer>-<laufende Nummer>`, z. B. `RACI-09-001` in `S09`. Verschobene Aufgaben behalten ihre ID. Angezeigt wird die Nummer ohne führende Nullen: `RACI-09-001` → „9.1“, `S09` → „9“; IDs in anderem Schema erscheinen unverändert.
- **Nummern nie doppelt** (`numbering`): Wird die höchste Nummer gelöscht (Aufgabe oder Themenbereich), merkt sich die App sie hier, damit sie nicht neu vergeben wird. Das Feld steht nur in der Datei, solange es gebraucht wird; Dateien ohne Löschungen bleiben unverändert. „Nummern neu vergeben…“ ändert die IDs und entfernt das Feld.
- **Symbole** (`icon`): `folder` (Standard, wird nicht gespeichert), `target`, `graduation-cap`, `users`, `briefcase`, `calendar-days`, `building-2`, `wallet`, `shield`, `book-open`, `lightbulb`, `rocket`, `handshake`, `megaphone`, `scale`, `chart-column`, `settings`, `wrench`, `globe`, `flag`, `file-text`, `layers`, `heart`, `star`. Unbekannte Namen zeigen das Standardsymbol.
- **Darstellung von V/A:** zwei Badges nebeneinander (V rosa, A blau); gespeichert wird immer `"V/A"`. Farben, Badges, Kombinationen und Menüeinträge sind in `src/components/raci-styles.ts` definiert.

### Umstellung älterer Dateien

Bis Format v1 (`raci-matrix/v1`) wurden die internationalen RACI-Buchstaben gespeichert, mit **A** für Ergebnisverantwortung. Weil „A“ heute Ausführung bedeutet, entscheidet allein das Feld `schema`, ob umgerechnet wird. Beim Import und beim Laden aus dem Browser-Speicher werden ältere Daten einmalig umgestellt:

| Früher | Heute | Bedeutung |
| --- | --- | --- |
| A | **V** | Ergebnisverantwortung |
| R | **A** | Ausführung |
| C | **B** | Beratung |
| A/R | **V/A** | Ergebnisverantwortung und Ausführung |
| I | I | unverändert |

Danach trägt die Datei `"schema": "raci-matrix/v2"`. Eine vorhandene Entscheidungsbefugnis bleibt erhalten. Eine vorhandene `raciLegend` (Beschreibung der Kürzel in der Datei) wird mit umgestellt; sonstige Freitexte – etwa ein Grundsatz „genau ein Accountable (A …)“ in einem eigenen Feld – bleiben unverändert und sollten bei Bedarf von Hand angepasst werden.

## Entwicklung

Voraussetzung: Node.js ≥ 20.19 und npm.

```bash
npm install
npm run dev        # Entwicklungsserver, http://localhost:5173
```

| Befehl | Zweck |
| --- | --- |
| `npm test` | Automatisierte Tests (Vitest) |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm run lint` | Linting (oxlint) |
| `npm run build` | Gehosteter Build nach `dist/` – mit Web-App-Manifest und Service Worker, als App installierbar |
| `npm run build:single` | Die Einzeldatei `dist-single/vaebi-editor.html` |
| `npm run preview` | Produktions-Build lokal ausliefern |
| `npm run dev:landing` | Landingpage im Entwicklungsserver, http://localhost:5174 |
| `npm run build:landing` | Landingpage nach `dist-landing/` |
| `npm run scan` | Sicherheitsprüfung des Quellcodes mit Semgrep |
| `npm run scan:dist` | Einzeldatei bauen und mit Semgrep prüfen |
| `npm run scan:deps` | Ausgelieferte Abhängigkeiten auf bekannte Schwachstellen prüfen (`npm audit`) |

**Gehosteter Build (PWA):** `npm run build` schreibt nach `dist/` zusätzlich `manifest.webmanifest`, `sw.js` und die Symbole aus `public/icons/` (erzeugt von [`pwa.ts`](pwa.ts), ohne weitere Bibliothek). Der Ordner kann auf jeden Webserver mit HTTPS, auch in einen Unterordner (relative Pfade). Der Service Worker speichert den ganzen Build beim ersten Aufruf zwischen; ein neuer Build ersetzt den alten beim nächsten Aufruf mit Netz und wird mit einem Hinweis angekündigt. Lokal ausprobieren: `npm run preview` (unter `localhost` erlaubt der Browser den Service Worker auch ohne HTTPS).

**Einzeldatei:** `npm run build:single` bettet JavaScript, CSS, Schriftart und Favicon in eine HTML-Datei ein. Sie läuft ohne Server direkt im Browser (`file://`), kann per E-Mail weitergegeben oder auf einem Laufwerk abgelegt werden und lädt nichts aus dem Netz nach.

**Releases:** Jeder Push auf `main` startet den Workflow [`.github/workflows/release.yml`](.github/workflows/release.yml). Er prüft alles (Typen, Lint, Tests), baut die Einzeldatei, führt die Sicherheitsprüfung aus und veröffentlicht die Datei als neues Release „Build N“ mit den Commit-Nachrichten des Pushs. Am Release hängen außerdem die drei Prüfberichte (`semgrep-source.md`, `semgrep-dist.md`, `npm-audit.md`), die Notizen fassen sie in je einer Zeile zusammen. Meldet Semgrep offene Befunde, entsteht kein Release. Der Link [`releases/latest/download/vaebi-editor.html`](https://github.com/flndr/vaebi-editor/releases/latest/download/vaebi-editor.html) zeigt immer auf die neueste Datei. Am Release hängt außerdem `vaebi-editor-web.zip`, der gehostete Build für Telefon und Tablet.

**Deployment auf den Webserver:** Nach jedem veröffentlichten Release lädt der Job `deploy` den gehosteten Build per FTPS auf den eigenen Webserver – sobald im Repository die Secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD` und `FTP_PATH` gesetzt sind (Settings › Secrets and variables › Actions; `FTP_PATH` darf auch eine Variable sein). `FTP_PATH` ist ein Ordner nur für die App, z. B. `/httpdocs/vaebi`: darin wird `assets/` bereinigt, `index.html`, `sw.js`, `manifest.webmanifest` und `icons/` werden ersetzt, alles andere bleibt unberührt. Der Server muss explizites FTPS (TLS) mit gültigem Zertifikat anbieten; unverschlüsseltes FTP wird abgelehnt. Ohne die Secrets meldet der Job nur „Kein Deployment“. Die Adresse der App bleibt dabei immer dieselbe – Nutzer erhalten neue Builds automatisch (siehe „Gehosteter Build“).

**Landingpage:** [`landing/`](landing/) ist eine eigene Seite, die den Editor vorstellt (Deutsch und Englisch, hell und dunkel, mit einem Ausschnitt des Beispiels zum Ausprobieren). Sie nutzt die Komponenten, Farben, Texte und die Prüfung der App direkt aus `src/` – nichts davon ist kopiert – und zeigt die Bildschirmfotos aus `docs/screenshots/`. Name, Jahr und Links im Seitenfuß stehen in [`landing/src/site.ts`](landing/src/site.ts). `npm run build:landing` legt sie mit relativen Pfaden nach `dist-landing/`; der Ordner kann auf jeden Webserver, auch in einen Unterordner. Veröffentlicht wird sie über GitHub Pages: Der Workflow [`.github/workflows/landing-pages.yml`](.github/workflows/landing-pages.yml) baut sie bei jedem Push nach `main`, der sie betrifft, und von Hand (Actions › „Landingpage auf GitHub Pages“ › Run workflow). Einmal einrichten: Settings › Pages › Build and deployment › Source „GitHub Actions“. Die Seite ist öffentlich; „Herunterladen“, „Alle Versionen“ und „Quelltext“ zeigen auf dieses Repository und funktionieren für alle, solange es öffentlich ist.

Unter Windows funktioniert alles genauso. Die `.gitattributes` hält die Zeilenenden auch in Windows-Checkouts bei LF, damit die Tests, die Exporte Byte für Byte mit der Ausgangsdatei vergleichen, nicht an CRLF scheitern.

**Sicherheitsprüfung:** `npm run scan` und `npm run scan:dist` prüfen Quellcode und Einzeldatei offline mit [Semgrep CE](https://semgrep.dev). Die Ergebnisse stehen in `.semgrep/reports/`. Voraussetzung ist das lokal installierte Werkzeug `sec-scan`; Einstellungen und der Umgang mit Befunden stehen in [.semgrep/README.md](.semgrep/README.md). `npm run scan:deps` prüft die Abhängigkeiten, die in der Einzeldatei landen, auf bekannte Schwachstellen (braucht Netz). Alles zusammen, wie beim Release: `npm run build:single`, dann `scripts/security-reports.sh` (Berichte in `security-reports/`).

### Projektstruktur

```text
beispiele/website-relaunch.json   Erfundenes Beispiel (zum Ausprobieren, für Tests und Screenshots)
src/
├── app/                 App-Layout, Zustand (useRaciEditor), Komponententests
├── components/          UI-Komponenten (Header, Sidebar, Tabelle, Zelle, Dialoge, Detailbereich,
│   │                    gestapelte Zeilen und Menü-Seitenfenster für Telefon und Tablet)
│   └── ui/              shadcn/ui-Basiskomponenten
├── features/raci/       Datenmodell und Logik ohne React:
│   ├── raci.schema.ts       Zod-Schema inkl. Eindeutigkeitsprüfungen
│   ├── raci.operations.ts   Aufgaben: anlegen, ändern, verschieben, duplizieren, löschen
│   ├── raci.structure.ts    Rollen, Themenbereiche, Dokumentdaten, Aufgabenstatus
│   ├── raci.validation.ts   Prüfung (genau ein V, mindestens ein A), lesbare Importfehler
│   ├── raci.filter.ts       Suche und Filter (Status, Verantwortung, Entscheidung, Vollständigkeit)
│   ├── raci.numbering.ts    Nummern (1.2) aus den IDs, nie doppelt vergeben, neu nummerieren
│   ├── raci.diff.ts         Vergleich zweier Stände in einfachen Sätzen
│   ├── raci.versions.ts     gemerkte Exporte und Importe für den Vergleich
│   ├── raci.roles.ts        Kürzel je Rolle, Verteilung und Zählungen für Rollenübersicht und Rollenseite
│   ├── raci.letters.ts      Texte der Kürzel, Zuordnungsregeln, Kombinationen
│   ├── raci.docs.ts         Inhalt der Confluence-Seite (Dokumentmodell)
│   ├── raci.wiki.ts         Confluence-Wiki-Markup inkl. Maskierung
│   ├── raci.io.ts           Import-Parsing, Export, Dateiname
│   ├── raci.migrate.ts      Umstellung älterer Dateien (A, R, C → V, A, B)
│   ├── raci.storage.ts      localStorage inkl. Übernahme älterer Daten
│   └── raci.empty.ts        Leere Matrix
└── test/fixtures.ts     Testdaten aus dem Beispiel beispiele/website-relaunch.json
landing/                 Landingpage (eigener Vite-Einstieg, vite.landing.config.ts)
pwa.ts                   Manifest und Service Worker des gehosteten Builds (Vite-Plugin)
public/icons/            App-Symbole für Manifest und iOS
```

Die Spezifikation (was die Anwendung können muss) steht in [instructions.md](instructions.md), die Arbeitsregeln für KI-Agenten in [CLAUDE.md](CLAUDE.md).

Technik: React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui (Radix), Lucide, Zod 4, dnd-kit (Drag & Drop), Vitest + Testing Library.
