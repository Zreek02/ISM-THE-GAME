# ISM – THE GAME: Rollen, Rechte, Meldewesen & Connector-Onboarding

> Status: Konzeption. Kein Systembau – hier wird definiert, **wie es gebaut wird**.
> Grundsatz: Alle Mechaniken funktionieren bereits in **minimalster Grafik**
> (Top-Down-Tiles, prozedural/Emoji). Grafik wird später ausgetauscht, ohne
> dass sich eine Mechanik ändert.

## 1. Rollen-Modell

| Rolle | Typ | Beschreibung |
|---|---|---|
| Server-Admin (ISM) | Technisch | Generiert die Welt (Firmenserver), vergibt Accounts, setzt „Statuten" (Normen, Scope, Regeln) |
| Game-Master | Technisch | Spielleiter für Trainings/Schulungen, kann Übungen starten (z. B. Lehrkraft) |
| ISM-Manager/in | Spiel | Baut das ISMS auf, erstellt/ändert Dokumente, plant Audits, verwaltet Meldungen |
| Geschäftsführung | Spiel | Freigaben, Akzeptanzen, Budget, Jahres-Review |
| IT / HR / Einkauf | Spiel | Fachrollen mit eigenen Quests und Akzeptanz-Pflichten |
| Mitarbeitende (n) | Spiel | Awareness-Trainings, Lese-Zugriff auf freigegebene Dokumente, Meldungen & Vorschläge |
| Externe (Lieferant, Auditor/in) | Spiel | Gastauftritt über Federation/Server-Einladung |

## 2. Rechte-Matrix (Berechtigungs-Katalog)

| Aktion | Admin | GM | ISM | GF | IT/HR/EK | MA | Extern |
|---|---|---|---|---|---|---|---|
| Welt/Server generieren & Accounts vergeben | ✅ | – | – | – | – | – | – |
| Normen & Scope setzen (Statuten) | ✅ | – | vorschlagen | ✅ freigeben | – | – | – |
| Dokumente erstellen/ändern | ✅ | – | ✅ | nur freigeben | eigene Fach-Doku | ❌ | ❌ |
| Dokumente **lesen** | ✅ | ✅ | alle | alle | Fachbereich | nur „freigegeben"-Status | nur freigegebene Profile |
| Richtlinie freigeben & veröffentlichen | – | – | vorbereiten | ✅ | – | – | – |
| RACI-Rolle akzeptieren | – | – | zuweisen | ✅ (+Fachrollen je Zuständigkeit) | ✅ eigene | – | – |
| Auditplan erstellen | – | – | ✅ | freigeben | einsehen | ❌ | Auditor: einsehen |
| Awareness-Training besuchen | – | – | ❌ (Trennung!) | freiwillig | freiwillig | ✅ (Kernpflicht) | ❌ |
| Minigames spielen (Phishing etc.) | – | starten | ❌ | ✅ | ✅ | ✅ | – |
| Meldung einreichen (Bug/Schwachstelle/Risiko) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (über Federation) |
| Meldung bearbeiten (Triage/Status) | – | – | ✅ | einsehen | einsehen | nur eigene einsehen | nur eigene |
| Connector einrichten (API-Key) | ✅ | – | anfordern | – | – | – | – |
| Connector **freigeben** (4-Augen) | ✅ | – | – | ✅ | – | – | – |
| Incident-Welle starten | – | ✅ (Training) | ✅ (Ernstfall) | – | – | – | – |

**Ableitungen (wichtig fürs Verständnis):**
- Mitarbeitende haben **kein Schreibrecht** auf Dokumente – sie bauen **mit Vorschlägen** mit (Abschnitt 3).
- Der ISM selbst darf **keine Awareness-Trainings „ablesen"**: Sein Fortschritt entsteht nur über die Organisation, nicht über das Absolvieren fremder Rollen. (Anti-Cheese-Regel.)
- Leserechte folgen dem **Richtlinien-Status**: Dokument mit Status „freigegeben (GF)" ist firmenweit lesbar; Entwürfe nur für Ersteller + GF.

## 3. Meldewesen: „mitbauen nur mit Vorschlägen"

Jeder kann **melden** – nur die Wirkung unterscheidet sich:

```
Melder (jede Rolle)             ISM-Inbox                    System
   │ 1. Meldung einreichen       │                              │
   │   Typ: Bug | Schwachstelle │ 2. Triage: akzeptieren /      │
   │        | Risiko |           │    ablehnen / einordnen      │
   │        Verbesserung         │    (Duplikat-Erkennung)       │
   │───────────────────────────▶│──────────────────────────────▶│ 3a. akzeptiert:
   │                            │                              │    → Maßnahme im
   │  Feedback + Awareness-XP   │                              │      Maßnahmenplan
   │◀───────────────────────────│                              │      + Gap-Analyse-Update
   │                            │                              │      + Log-Eintrag
   │                            │                              │ 3b. abgelehnt:
   │                            │                              │    → Begründung (Log)
```

- **Bug/Schwachstelle/Risiko**: landet im Spiel als Meldung („Ich habe die
  Tür zum Serverraum offen gefunden") → ISM triagiert → wird zur Maßnahme
  (Quest) oder直接 ins Audit (Differenz).
- **Verbesserungsvorschlag**: „nur mit Vorschlägen" – Mitarbeitende reichen
  Vorschläge ein (z. B. neue Richtlinien-Regel); der ISM/GF übernimmt sie
  in die nächste Dokument-Version → **Change-Log zeigt den Urheber**.
- **Anti-Gaming**: Duplikat-Erkennung (ähnliche Meldungen zusammenführen),
  Meldungen mit Awarness-XP belohnen (aber kein „Farmen" durch gleiche Meldung).
- Alles hash-geketet geloggt → Nachweis einer gelebten Meldekultur
  (genau das, was Auditoren sehen wollen).

## 4. Connector-Onboarding (fiktiv – „theoretisch funktionsfähig")

Connectors werden **nicht** einfach aktiv: Sie folgen einem
**Einrichtungs- und Freigabe-Flow** – wie echte Systemintegrationen:

```
Schritt 1: Anfordern     ISM/Admin öffnet Connector-Menü (z. B. „Confluence"),
                         wählt Ziel-Space, trägt API-Key/URL ein
Schritt 2: Einrichten    Server prüft Verbindung → Status:
                         „eingerichtet – nicht freigegeben" (Test-Call im Log)
Schritt 3: Freigeben     Zweite Rolle (GF) bestätigt die Verbindung
                         (4-Augen-Prinzip) → Status: „aktiv"
Schritt 4: Betrieb      Export-Events laufen; jede Ausgabe (Seite, Liste, Mail)
                         ist im Hash-Log dokumentiert
```

**Mock-Prinzip für die Demo/Trainingsversion**: Fiktive Connectors
(„Confluence (Mock)", „Excel (lokal)", „Mail (Simulation)") zeigen den
kompletten Flow inklusive Formularen, Statusübergängen und Logs – nur der
letzte Schritt „raus ins echte System" wird simuliert (Text:
„Demo-Modus: Export würde jetzt an Space XYZ gehen"). So ist jede Mechanik
erlebbar und testbar, **ohne dass echte Zugänge existieren**.

**Connector-Katalog (geplant, konzeptionell):**

| Connector | Richtung | Objekte | Freigabe durch |
|---|---|---|---|
| Confluence | Spiel → Wiki | Richtlinien/SoA/RACI als Seiten, Auditplan mit Tasks | GF nach Admin-Einrichtung |
| Word (.docx) | Spiel → Datei | 17+ Dokumenttypen (besteht real) | – (lokal, ungefährlich) |
| Excel (.xlsx) | Spiel → Datei | IT-Ausstattungsliste, KPI-Dashboard, Lieferantenliste | GF |
| Mail | Spiel → Postfach | Freigaben, Aufgaben, Incident-Wellen | GF |
| SIEM/Helpdesk | Spiel → Tickets | Vorfälle aus Incident-Wellen als Tickets | IT |

**Fehlerbehandlung (konzeptionell)**: Verbindung weg → Connector-Status
„gestört", Spiel läuft weiter, Export-Events werden **in einer Warteschlange
geloggt** und nachgeholt (genau wie echte Systeme) – nie Daten verlieren,
immer nachweisbar.

## 5. Rollen-Bindung an Achievements & Level

- Rolle ≠ Level: Ein ISM-Level 3 kann jederzeit als Mitarbeiter an einem
  Awareness-Training teilnehmen (Learning), aber seine **Organisations-Quests**
  zählen nur, wenn er die ISM-Rolle innehat.
- Rollenwechsel innerhalb einer Firma: Admin vergibt; gewechselt wird im
  Spiel (🎭 Rolle) – jede Änderung landet im Log.
- Föderation: Externe erhalten eine **Besuchsrolle** mit minimalen Rechten
  (Melden + freigegebene Profile), solange die Spielbündnis-Vereinbarung steht.

## 6. Umsetzungshinweis für die Entwicklung (später)

1. Rechte-Matrix als serverseitige Tabelle (`rolle, aktion, erlaubt`) – niemals
   nur im Frontend prüfen.
2. Meldewesen = eigene DB-Tabellen (`meldung`, `meldung_status`), Workflow
   analog `aufgabe` (ARCHITEKTUR.md, Abschnitt 5).
3. Connector-Onboarding = Tabelle `connector (id, typ, ziel, key_ref,
   status [angefordert|eingerichtet|aktiv|gestoert], freigegeben_durch)`.
4. Mock-Connectors teilen sich die echte UI mit den echten Connectoren – nur
   die Transport-Schicht wird getauscht (Design-Regel: „Mock first, echt später").
