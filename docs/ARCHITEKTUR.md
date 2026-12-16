# ISM – THE GAME: Technische Architektur (Browser-Multiplayer)

> Status: Konzeption (Phase 1 der Roadmap).
> Der Prototyp (dieses Repo) deckt die Bausteine 1–5 bereits ab; Baustein 6
> (Live-Sync) ist der nächste große Schritt. Dieses Dokument ist die
> verbindliche technische Referenz dafür.

## 1. Was das Spiel heute schon hat (Prototyp-Basis)

| Baustein | Umsetzung im Repo | Status |
|---|---|---|
| Spiel-Engine | Phaser 3 (lokal gebundelt, offline-fähig), Top-Down 2D | ✅ |
| Modulares Frontend | ES-Module: `src/data`, `src/core`, `src/ui`, `src/scene` | ✅ |
| Spielzustand & Save | `state.mjs`, localStorage, Versionierung (v6) | ✅ |
| Dokumente | Flask + python-docx: 18 Dokumenttypen, echte .docx | ✅ |
| Simulierte Post / Mail-Anfragen | `/api/mail/*` (Anfrage → Antwort im Postfach) | ✅ |
| **Unveränderliches Log** | `/api/log/append` + `/api/log`: append-only JSONL, **sha256-Hash-Kette** mit prevHash, Manipulationserkennung (getestet) | ✅ |
| Rollen (lokal) | ISM / GF / Mitarbeiter mit getrennten Aktionen und Log-Rolle | ✅ |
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
             (Login, Rolle, Firma)      (Incidents, Akzeptanzen)    (bestehend, erweitert)
                    │                         │                      │
                    └───────────── Spielzustand (autoritativ, Server) ┘
                                              │
                                        Dokumenten-Engine (python-docx)
```

**Kernprinzip: Server-autoritativer Zustand.** Der Browser rendert nur; jede
Spielhandlung ist ein **Event** an den Server. Der Server validiert (Rollenrechte!),
ändert den Zustand, hängt das Event ans **Hash-Log** und **broadcastet** es an alle
Clients der Firma. Das bestehende Log ist damit automatisch das
**Event-Sourcing-Fundament** – kein Zustandsübergang ohne nachweisbares Event.

## 3. Was für echtes Live-Multiplayer nötig ist

1. **Accounts & Sessions**: Registrierung/Login (E-Mail + Passwort oder OAuth),
   Firma = „Game-Room", Rolle pro Account. Empfehlung: Flask + Flask-Login
   (oder FastAPI + JWT); Passwörter nur gehasht (argon2/bcrypt).
2. **WebSocket-Layer**: Flask-SocketIO beim bestehenden Flask-Stack.
   Räume pro Firma (`socketio.join_room(firma_id)`); Client-Events und
   Server-Pushes siehe Event-Katalog (Abschnitt 4).
3. **Persistenz**: PostgreSQL für Accounts, Spielstände, Aufgaben, Dokumente
   (+ optional Redis für die Event-Queue und Presence). Das Hash-Log bleibt
   Datei/Datenbank mit derselben Ketten-Logik – jede Zeile ist ein
   append-only Event mit `prevHash`.
4. **Aufgaben-System (Akzeptanz-Inbox)**: DB-Tabelle `aufgaben` (siehe
   Datenmodell). Der ISM erzeugt Aufgaben (RACI-Zuweisung, Richtlinien-Freigabe),
   die Ziel-Rolle sieht sie im Account-Postfach und akzeptiert/lehnt ab.
5. **Spielleiter-/Scheduler-Events**: zeitgesteuerte Incidents („jährliche
   Review-Runde", „Phishing-Welle") über APScheduler im Server.
6. **Deployment**: Docker-Image aus `requirements.txt` + gunicorn/gevent
   (wichtig für SocketIO); Hoster: Railway/Render/Fly.io oder eigener VPS;
   HTTPS über den Hoster; statisches Frontend bleibt auf GitHub Pages und
   spricht die API an (CORS konfigurieren).
7. **Browser-Anforderungen**: moderner Browser (WebGL für Phaser, WebSocket);
   kein Plugin; Touch-Steuerung ist ein eigener späterer Schritt.

## 4. Event-Katalog (Namenskonvention)

Jedes Event: `quelle:Aktion` – serverseitig validiert, ins Hash-Log geschrieben,
an den Firmen-Raum gebroadcastet.

| Event | Quelle | Wirkung | Broadcast an |
|---|---|---|---|
| `ism:quest_completed` | ISM | Flag gesetzt, Dokumentversion +1 | Firma |
| `ism:doc_created` | ISM | Dokument erzeugt (docx lazy on demand) | Firma |
| `ism:raci_assign` | ISM | **Aufgabe** an Ziel-Rolle erzeugt (Status `offen`) | Zielrolle (Postfach) + Firma |
| `gf:policy_approved` | GF | Richtlinie → Status „freigegeben", Change-Log, Version +1 | Firma |
| `gf:raci_accepted` | GF | Aufgabe → `akzeptiert`, RACI-Dokument aktualisiert | Firma |
| `gf:review_round_done` | GF | Review-Dokument erzeugt, `flags.review` | Firma |
| `staff:phishing_result` | Mitarbeiter | KPI Awareness +1 (Treffer/Fehlalarm) | Firma (anonymisiert) |
| `system:incident_wave` | Scheduler | Phishing-/BCM-Welle: Mail-Aufgaben an alle Mitarbeitenden | alle Mitarbeitenden |
| `ism:audit_measure_closed` | ISM | Differenz geschlossen, Auditbericht aktualisiert | Firma |
| `system:certification_result` | Server | Zertifikat erteilt/versagt (Log-Beweis) | Firma |

Regeln: Rollen-Check serverseitig (niemand „akzeptiert" für eine andere Rolle);
idempotente Event-Verarbeitung (Client-Retry gefahrlos); jedes Event liefert
`event_id` + `hash` zurück.

## 5. Datenmodell (Skizze)

```
firma        (id, name, branche, groesse, normen[], scope, status)
account      (id, firma_id→firma, name, email, passwort_hash, rolle)
spielstand   (id, firma_id, flags JSON, xp, achievements[], deployed JSON)
dokument     (id, firma_id, typ, version, payload JSON, change_log JSON)
aufgabe      (id, firma_id, ziel_rolle, typ, referenz_typ, referenz_id,
              status [offen|akzeptiert|abgelehnt], antwort, ts_erstellt, ts_bearbeitet)
audit_log    (id, firma_id, ts, actor, rolle, event, details, prev_hash, hash)
incident     (id, firma_id, typ [phishing|bcm], wellen_nr, geplant_fuer, status)
```

Das Frontend-`state.mjs` wird zum **Projektion** dieses Server-Zustands:
`flags` ↔ `spielstand.flags`, `docs` ↔ `dokument`, `approvals`/`findings` ↔ `aufgabe`.

## 6. Akzeptanz-Sequenz (RACI-Flow, Beispiel)

```
ISM-Client            Server                GF-Client
     │  raci_assign   │                        │
     │───────────────▶│ validiert Rolle        │
     │                │ aufgabe=offen, Log++   │
     │                │──────── task_new ─────▶│ Postfach leuchtet
     │◀── broadcast ──│                        │
     │                │◀── gf:raci_accepted ──│ Akzeptanz-Klick
     │                │ aufgabe=akzeptiert,   │
     │                │ Dokument-Version++ ,  │
     │                │ Log++                  │
     │◀── broadcast ──│────────────────────────│
   Quests, die die Akzeptanz brauchen, schalten frei; Fehlendes bleibt
   im Maßnahmenplan rot und blockiert die Zertifizierung.
```

## 7. API-Design

**Bestehend (bleibt):** `GET /`, statische Assets, `POST /api/documents/<typ>`,
`POST /api/mail/send|ask`, `GET /api/mail/inbox|replies`, `POST /api/log/append`,
`GET /api/log`.

**Kommt hinzu (M1–M4):**

| Endpunkt | Zweck |
|---|---|
| `POST /api/auth/register|login|logout` | Account, Session, Rolle in Firma |
| `GET /api/state` | Autoritativer Spielstand (Projektion für den Client) |
| `POST /api/tasks` / `GET /api/tasks/inbox` / `POST /api/tasks/<id>/accept` | Akzeptanz-Inbox |
| `WS connect` + `WS emit` (SocketIO) | Live-Broadcast (Event-Katalog, Abschnitt 4) |
| `POST /api/incidents/wave` (nur ISM/Scheduler) | Incident-Welle auslösen |

Auth: Session-Cookie (`Secure`/`HttpOnly`/`SameSite`); jede Event-Route prüft
Rolle + Firmen-Zugehörigkeit; Rate-Limiting auf Login und Events.

## 8. Sicherheits-Anforderungen des Spielservers

Der Spieleserver soll selbst ISMS-Standards erfüllen – ein guter Meta-Punkt
fürs Konzept (und im Spiel als Easter Egg verwertbar):

- HTTPS erzwingen; Passwörter gehasht (argon2); Session-Cookies `Secure`/`HttpOnly`/`SameSite`.
- **Log manipulationssicher**: Dateirechte nur-lese für den Server-Prozess; periodische
  Ketten-Prüfung (ein Cron-Job ruft `/api/log` und alarmiert bei `chainValid=false`);
  Export-Möglichkeit als Beweissicherung (wie im Spiel).
- Rate-Limiting auf Login und Event-Endpunkte; Rollen-Checks serverseitig.
- Backups von Datenbank + Log nach derselben 3-2-1-Regel, die im Spiel gelehrt wird.

## 9. Test-Strategie

- **Welt-/Logiktests** (bestehend): `node tests/world.test.mjs` — Karten, Türen, Entities.
- **Server-Tests (neu)**: pytest für jeden Endpunkt inkl. Rollen-Check-Fehlerfällen
  (GF-Event ohne GF-Session → 403) und Hash-Ketten-Integrität (Manipulation → `false`).
- **Sync-Tests**: zwei Clients (headless) in einer Firma – Aktion in Client A muss in
  Client B ankommen (SocketIO-Test-Client).
- **Demo-Modus bleibt testbar**: Frontend ohne Backend zeigt Demo-Hinweise (bestehend).

## 10. Migrationspfad (vom Prototyp zum Live-Spiel)

| Phase | Inhalt | Aufwand |
|---|---|---|
| M1 | Accounts + Firmen-Räume (Login, Rollen-Profile) | mittel |
| M2 | Aufgaben-/Akzeptanz-System serverseitig (DB-Tabelle) | mittel |
| M3 | WebSocket-Broadcast + Live-Posteingänge | mittel-hoch |
| M4 | Incident-Engine (Scheduler + Phishing-/BCM-Wellen) | mittel |
| M5 | Deployment (Docker, Hoster, HTTPS) + Beobachtung | gering-mittel |

Jede Phase ist einzeln auslieferbar; der Prototyp bleibt als Solo-/Demo-Modus
voll spielbar (wichtig für Training ohne Server).
