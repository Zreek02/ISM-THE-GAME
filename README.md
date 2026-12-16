# ISM – THE GAME

Ein RPG, in dem du als Integrated Security Manager (ISM) ein Informationssicherheits-Managementsystem (ISMS)
in einem Unternehmen aufbaust – von der Freigabe beim Management über Richtlinien mit HR, der Technik-Abteilung,
Lieferanten-Checklisten und Business Impact Analysen bis zu echten, herunterladbaren Word-Dokumenten.

## Features (MVP)

- **Charakterwahl**: Verschiedene ISM-Profile mit eigenen Stärken.
- **Kern-Loop**: Management → HR (Richtlinien) → IT (Technik) → Lieferanten (Checklisten) → Business Impact Analyse.
- **Norm**: ISO/IEC 27001 als erste begleitende Norm mit In-Game-Wissensfragen.
- **Echte Dokumente**: Über das Menü „Dokumente“ kannst du generierte `.docx`-Dateien herunterladen
  (Sicherheitsrichtlinie, Lieferantenbogen, Business Impact Analyse, KPI-Report)
  oder dir im simulierten Postfach zusenden lassen.

## Setup

```bash
pip install -r requirements.txt
python server.py
```

Dann im Browser öffnen: <http://localhost:8000>

## Struktur

```
server.py          # Flask-Backend: statische Dateien + Dokumentgenerierung (python-docx)
requirements.txt   # Python-Abhängigkeiten
static/            # Frontend (HTML/CSS/JS)
```

## Roadmap

- Weitere Normen (ISO 22301, ISO 27701, NIS2)
- Gast-Konto für Mitarbeiter-Schulungen mit Minigames
- KPI-Dashboard mit Live-Verfolgung der Schulungsteilnahmen
