# ISM – THE GAME: Technische Architektur (Browser-Multiplayer)

> Status: Konzeption. Der Prototyp (dieses Repo) deckt die Bausteine 1–5 bereits
> ab; Baustein 6 (Live-Sync) ist der nächste große Schritt.

## 1. Was das Spiel heute schon hat (Prototyp-Basis)

| Baustein | Umsetzung im Repo | Status |
|---|---|---|
| Spiel-Engine | Phaser 3 (lokal gebundelt, offline-fähig), Top-Down 2D | ✅ |
| Modulares Frontend | ES-Module: `src/data`, `src/core`, `src/ui`, `src/scene` | ✅ |
| Spielzustand & Save | `state.mjs`, localStorage, Versionierung (v6) | ✅ |
| Dokumente | Flask + python-docx: 16 Dokumenttypen, echte .docx | ✅ |
| Simulierte Post / Mail-Anfragen | `/api/mail/*` (Anfrage → Antwort im Postfach) | ✅ |
| **Unveränderliches Log** | `/api/log/append` + `/api/log`: append-only JSONL, **sha256-Hash-Kette**, Manipulationserkennung | ✅ getestet |
| Rollen (lokal) | ISM / GF / Mitarbeiter mit getrennten Aktionen | ✅ |
| Demo-Webversion | Frontend läuft ohne Backend (Demo-Modus), GitHub-Pages-Workflow | ✅ |

## 2. Ziel-Architektur: Multi-Account im Browser

```
Browser (Phaser-Client, pro Spieler ein Account)
        │  HTTPS (statisch: HTML/JS/Assets)        │ WebSocket (live)
        ▼                                          ▼
   CDN / Static Host (Pages)                Game-Server (Python)
                                              │
                    ┌─────────────────────────┼──────────────────────┐
                    ▼                         ▼                      ▼
             Session-/Account-Layer     Event-Queue (Redis/Queue)   Hash-Log
             (Login, Rolle, Firma)      (Incidents, Akzeptanzen)    (bestehend erweitern)
                    │                         │                      │
                    └───────────── Spielzustand (autoritativ, Server) ┘
                                              │
                                        Dokumenten-Engine (python-docx)
```

**Kernprinzip: Server-autoritativer Zustand.** Der Browser rendert nur; jede
Spielhandlung ist ein **Event** an den Server (`dokument_erstellt`,
`richtlinie_freigegeben`, `raci_akzeptiert`, `phishing_gemeldet`,
`audit_massnahme_umgesetzt` …). Der Server validiert (Rollenrechte!),
ändert den Zustand, hängt das Event ans **Hash-Log** und **broadcastet** es
an alle Clients der Firma (Session/Room). Das bestehende Log ist damit
automatisch das **Event-Sourcing-Fundament** – kein Zustand ohne nachweisbares Event.

## 3. Was für echtes Live-Multiplayer nötig ist

1. **Accounts & Sessions**: Registrierung/Login (z. B. E-Mail + Passwort,
   oder OAuth), Firma = „Game-Room", Rolle pro Account. Empfehlung:
   Flask + Flask-Login oder FastAPI + JWT; Passwörter nur gehasht (argon2/bcrypt).
2. **WebSocket-Layer**: Flask-SocketIO (einfachster Weg beim bestehenden
   Flask-Stack) oder FastAPI/uvicorn mit WebSockets. Räume pro Firma
   (`socketio.join_room(firma_id)`); Events: `task_new`, `task_accepted`,
   `incident_triggered`, `doc_updated`, `chat_message`.
3. **Persistenz**: Prototyp schreibt JSON/Dateien; produktiv braucht es
   PostgreSQL (Accounts, Spielstände, Aufgaben) + optional Redis für die
   Event-Queue. Das Hash-Log bleibt Datei/Datenbank mit derselben Ketten-Logik.
4. **Aufgaben-System (Akzeptanz-Inbox)**: Server-seitige Tabelle
   `aufgaben(id, firma, ziel_rolle, typ, referenz_dokument, status, antwort)`.
   Der ISM erzeugt Aufgaben (RACI-Zuweisung, Richtlinien-Freigabe), die
   Ziel-Rolle sieht sie im Account-Postfach und akzeptiert/lehnt ab.
5. **Spielleiter-/Scheduler-Events**: Zeitgesteuerte Incidents
   („jährliche Review-Runde", „Phishing-Welle") via Cron/Scheduler
   (im Prototyp später: einfacher APScheduler im Server).
6. **Deployment**: Kleiner Host reicht für den Anfang
   (Railway/Render/Fly.io oder eigener VPS), Docker-Image aus
   `requirements.txt` + gunicorn/uvicorn; HTTPS über den Hoster;
   statisches Frontend bleibt auf GitHub Pages und spricht die API an
   (CORS konfigurieren).
7. **Browser-Anforderungen**: moderner Browser (WebGL für Phaser, WebSocket);
   kein Plugin nötig; mobil grundsätzlich machbar (Touch-Steuerung ist
   ein eigener späterer Schritt).

## 4. Sicherheits-Anforderungen des Spielservers

Ironie des Projekts: Der Spieleserver sollte selbst ISMS-Standards erfüllen –
ein guter „Meta-Punkt" fürs Konzept:

- HTTPS erzwingen; Passwörter gehasht (argon2); Session-Cookies `Secure`/`HttpOnly`/`SameSite`.
- **Log manipulationssicher**: Dateirechte nur-lese für Server-Prozess; periodische
  Ketten-Prüfung; Export-Möglichkeit (Beweissicherung wie im Spiel).
- Rate-Limiting auf Login und Event-Endpunkte; Rollen-Checks serverseitig
  (niemand „akzeptiert" für eine andere Rolle).
- Backups der Spielstände + des Logs (selbe 3-2-1-Regel, die im Spiel gelehrt wird).

## 5. Migrationspfad (vom Prototyp zum Live-Spiel)

| Phase | Inhalt | Aufwand |
|---|---|---|
| M1 | Accounts + Firmen-Räume (Login, Rollen-Profile) | mittel |
| M2 | Aufgaben-/Akzeptanz-System serverseitig (DB-Tabelle) | mittel |
| M3 | WebSocket-Broadcast + Live-Posteingänge | mittel-hoch |
| M4 | Incident-Engine (Scheduler + Phishing-/BCM-Wellen) | mittel |
| M5 | Deployment (Docker, Hoster, HTTPS) + Beobachtung | gering-mittel |

Jede Phase lässt sich einzeln ausliefern; der Prototyp bleibt als
Solo-/Demo-Modus voll spielbar (Wichtig für Schule/Training ohne Server).
