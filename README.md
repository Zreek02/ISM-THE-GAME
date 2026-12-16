# ISM – THE GAME

Ein rollenbasiertes Browser-RPG über ein integriertes Managementsystem: Als
ISM-Manager/in baust du das ISMS eines Unternehmens auf – mit echten,
herunterladbaren Word-Dokumenten, unveränderlichem Hash-Log und Rollen-Gameplay.

**Investoren-Kurzfassung:** [`docs/PITCH.md`](docs/PITCH.md)

**Konzeption des Multi-Account-/Live-Spiels:** siehe [`docs/KONZEPT.md`](docs/KONZEPT.md)
(Game Design), [`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md) (Technik),
[`docs/ROLLEN-RECHTE.md`](docs/ROLLEN-RECHTE.md) (Rechte-Matrix, Meldewesen,
Connector-Onboarding mit Mock-Prinzip),
[`docs/MMO-PARALLELEN.md`](docs/MMO-PARALLELEN.md) (WoW/Minecraft-Mapping,
Real-Life-Consequences via Connectors, Steam & Federation),
[`docs/WELTAUFBAU.md`](docs/WELTAUFBAU.md) (scope-getriebener Weltaufbau,
Organigramm & Userliste), [`docs/GESCHAEFTSMODELL.md`](docs/GESCHAEFTSMODELL.md)
(Marktwert-Evaluation, Abo-Server-Cluster, Marktplatz & Item-Shop) und
[`docs/ROADMAP.md`](docs/ROADMAP.md) (Phasenplan).

## Features (MVP)

- **Begehbares RPG**: Top-Down-Charakter (WASD/Pfeiltasten, **E** interagieren, **Esc** Dialog schließen)
  mit 5 Karten: Außenbereich (Parkplatz, Zaun) → Foyer (Empfang) → 1. OG (Management, HR) → 2. OG (IT, Einkauf, Krisenstab) → Serverraum (Keller)
- **Charakterwahl**: Verschiedene ISM-Profile mit eigenen Stärken; Autosave mit „Weiterspielen“
- **Kern-Questloop**: Management-Freigabe → Besucher-Protokoll am Empfang → HR (Richtlinie) → IT (ISO-27001-Quiz)
  → Lieferantenbogen (Einkauf) → **Physische Sicherheits-Checkliste im Serverraum** → Business Impact Analyse → KPI-Report
- **Physische Sicherheit**: Social-Engineering-Abwehr am Tor, Dumpster-Diving-Fund an der Mülltonne (DIN 66399),
  Besucherlenkung (Badge, Begleitung), Zutritts-/Brandschutz-Checks im Serverraum
- **Normen**: ISO/IEC 27001 (Annex A 7/8) mit In-Game-Wissensfragen
- **Echte Dokumente**: Über das Menü „Dokumente“ kannst du generierte `.docx`-Dateien herunterladen
  (Sicherheitsrichtlinie, Lieferantenbogen, Physische Sicherheits-Checkliste, Besucher-Protokoll, BIA, KPI-Report)
  oder dir im simulierten Postfach zusenden lassen.

## Setup (vollständige Version mit echten Word-Dokumenten)

```bash
pip install -r requirements.txt
python server.py
```

Dann im Browser öffnen: <http://localhost:8000>

## Demo-Webversion

Der komplette Frontend-Ordner `static/` läuft auch **ohne Backend** als kleine Demo:
einfach `static/index.html` im Browser öffnen. Das Spiel ist voll spielbar; Downloads
und Mail-Versand zeigen dann den Hinweis „Demo-Modus“.

Über **GitHub Pages** wird die Demo automatisch veröffentlicht: Workflow `.github/workflows/pages.yml`
deployt bei jedem Push auf `main` den aktuellen Stand. Aktiviere dafür einmalig
*Settings → Pages → Source: GitHub Actions*.

## Unternehmenskontext & Scope

Bei Spielstart legst du **Firmenname, Branche (Fertigung, Software, Gesundheitswesen)
und Größe (klein/mittel/groß)** fest. Der Scope wirkt sich aus auf:

- die **Statement of Applicability**: je nach Branche/Größe werden andere Annex-A-Kontrollen
  Pflicht (z. B. OT-Kontrolle bei Fertigung, Patientendaten im Gesundheitswesen,
  Incident Management ab Mittelstand) – Ausschlüsse brauchen eine Begründung
- die **Kernprozesse in der Business Impact Analyse** (branchenspezifisch)
- die **KPI-Ziele** (Schulungsteilnahme 80/90/95 %)
- Dialoge und generierte Dokumente (Firmenname überall enthalten)

## KPIs & Vorfälle erheben

Nach dem ISO-Quiz bietet die IT-Leitung zwei Wege für den KPI-Report:
**selbst eintippen** oder **per Mail anfragen** – die Antwort mit Kennzahlen und
Vorfällen des letzten Monats landet im simulierten Postfach und lässt sich
mit einem Klick übernehmen.

## Struktur

```
server.py          # Flask-Backend: statische Dateien + Dokumentgenerierung (python-docx)
requirements.txt   # Python-Abhängigkeiten
static/            # Frontend
  src/main.mjs           # Bootstrap: Phaser + UI-Verdrahtung
  src/scene/             # Phaser-Welt-Szene (Bewegung, Kollision, Interaktion)
  src/core/state.mjs     # Spielzustand, Definitionen (Normen, Items, SoA, Audits), Save/Load
  src/data/maps.mjs      # Karten, Tiles, NPCs (top-down, Kartengröße via Strings)
  src/data/content.mjs   # Quest-Dialoge (HR, IT, SoA, RACI, Audits, ...)
  src/ui/ui.mjs          # DOM-UI: Screens, Overlay, Inventar, Auditplan, Postfach
  vendor/phaser.min.js   # Phaser 3 (lokal, offline-fähig)
  assets/                # Pixel-Art (Charaktere, Zertifikat, Icons)
tests/world.test.mjs     # Welttest: Türen, Spawns, Entities (node tests/world.test.mjs)
.github/workflows/       # CI: automatisches Demo-Deployment auf GitHub Pages
```

## Engine

Das Spiel läuft auf **Phaser 3** (lokal eingebunden, kein CDN nötig) mit modularem ES-Module-Frontend:
Weltdaten, Zustand, Inhalt und UI sind getrennt – neue Karten und Quests sind reine Datenpflege.
Der Welttest prüft bei jedem Lauf Türen, Spawns und NPCs automatisch:

```bash
node tests/world.test.mjs
```

## Roadmap

- Weitere Normen (ISO 22301, ISO 27701, NIS2)
- Gast-Konto für Mitarbeiter-Schulungen mit Minigames
- KPI-Dashboard mit Live-Verfolgung der Schulungsteilnahmen
