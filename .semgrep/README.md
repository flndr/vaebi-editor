# Sicherheitsprüfung mit Semgrep

Hier liegen die Einstellungen für die statische Sicherheitsprüfung mit [Semgrep CE](https://semgrep.dev). Geprüft werden der Quellcode und die ausgelieferte Einzeldatei `dist-single/vaebi-editor.html`. Die Prüfung läuft offline.

**Voraussetzung:** Semgrep und das Werkzeug `sec-scan` sind lokal installiert. Die Anleitung steht in `~/git/sec-scan/README.md`.

## Prüfen

```bash
npm run scan        # Quellcode                       → reports/source.md
npm run scan:dist   # baut und prüft die Einzeldatei  → reports/dist.md
```

Bleiben offene Befunde, endet der Befehl mit Code 1. Die Berichte gehören ins Repository. Sie ändern sich nur, wenn sich Befunde, Regeln oder die Semgrep-Version ändern.

Bekannte Schwachstellen in npm-Paketen findet Semgrep nicht. Dafür gibt es `npm run scan:deps` (`npm audit` ohne Dev-Abhängigkeiten, braucht Netz).

## Im Release

Der Release-Workflow führt `scripts/security-reports.sh` mit demselben Werkzeug, denselben Regeln und derselben Semgrep-Version aus (aus dem privaten Repository `flndr/sec-scan`). Er prüft die Einzeldatei, die veröffentlicht wird, und hängt `semgrep-source.md`, `semgrep-dist.md` und `npm-audit.md` an das Release. Offene Befunde in einer der beiden Semgrep-Prüfungen verhindern das Release, `npm audit` meldet nur. Weichen die Berichte des Laufs von denen hier ab, warnt der Lauf: dann lokal neu scannen und die Berichte committen.

## Mit Befunden umgehen

Für jeden offenen Befund im Bericht gibt es drei Möglichkeiten:

1. **Beheben**, wenn das Problem echt ist.
2. **Pfad ausnehmen** in [`../.semgrepignore`](../.semgrepignore), wenn die Datei nicht ausgeliefert wird. Tests und `src/test/` sind bereits ausgenommen.
3. **Akzeptieren** mit einem Eintrag in [`waivers.toml`](waivers.toml):

```toml
[[waiver]]
rule     = "prototype-pollution-loop"              # Regelname aus dem Bericht
path     = "src/features/raci/raci.validation.ts"  # Datei; * und ? erlaubt
contains = "current[String(key)]"                  # optional: Text im markierten Code
reason   = "Warum das hier unbedenklich ist"
added    = 2026-10-23
expires  = 2027-04-23                              # optional; danach ist der Befund wieder offen
scan     = "dist"                                  # optional: "source" (Standard), "dist" oder "both"
```

Ein Befund in der Einzeldatei braucht einen eigenen Eintrag mit `scan = "dist"`, weil Pfad und Code dort anders aussehen. Akzeptierte Befunde bleiben mit Begründung im Bericht sichtbar.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `config.toml` | Regelpakete und ausgeschlossene Regeln je Prüfung, Build-Befehl, geprüfte Datei |
| `waivers.toml` | Akzeptierte Befunde mit Begründung |
| `rules/` | Eigene Semgrep-Regeln für dieses Projekt (optional, bei Bedarf anlegen) |
| `reports/` | Ergebnisse; schreibt `sec-scan`, nicht von Hand ändern |
| `../.semgrepignore` | Pfade, die die Quellcode-Prüfung überspringt |
