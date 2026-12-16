# ISM – THE GAME: MMO-Parallelen & Real-Life-Consequences

> Status: Konzeption. Wir spielen das Genre hier einmal am Vorbild World of
> Warcraft (und Minecraft fürs Server-Modell) durch, um zu zeigen: gleiche
> Mechaniken – aber mit realem Nutzen statt nur „Punkte sammeln".

## 1. Die große Idee in einem Satz

**„WoW, aber die Gilden sind Firmen, die Bosse sind Audits, die Loot-Drops sind
echte Word-/Confluence-/Excel-Dokumente, und dein Charakter-Level ist der
reale ISMS-Reifegrad deiner Firma."**

Der zentrale Unterschied zu allen Welt-/Management-Spielen: **Jede Spielhandlung
erzeugt Artefakte, die im echten Leben Bestand haben.**

## 2. Mechanik-Mapping: WoW → ISM-THE-GAME

| WoW-Mechanik | ISM-THE-GAME-Äquivalent | Real-Life-Konsequenz |
|---|---|---|
| Charakterklassen (Tank/Heiler/DD) | **Rollen**: ISM, GF, IT, HR, Einkauf, Mitarbeitende – jede Klasse hat Pflichten, ohne die der „Raid" nicht aufgeht | Echte Rollen im Unternehmen, echte RACI-Verantwortung |
| Talente/Skillbäume | Skills der Charaktere (Struktur, Technik, Empathie, Analytik) | Trainingsfortschritt der echten Personen |
| Level / Item-Level | **ISM-Level** (Reifegrade: 1 ISMS-Grundgerüst → 2 zertifiziert → 3 integriert multi-norm → 4 live-betrieben) | Realer Security-Score, im Spiel sichtbar |
| Gilde | **Firma** (= Game-Room, M1) | Das echte Unternehmen |
| Gildenbank | **Dokumentenablagen** (im Spiel: Bereichs-Ablagen) | Echtes DMS (Confluence/SharePoint) via Connector |
| Quests / Questlog | **ISM-Questlog**: Norm besorgen → Gap → Maßnahmen → Audit | Der echte Implementierungsplan |
| Dungeon | Abteilungen/Teilbereiche, im Auditplan angewählt (Map Manager) | Echte Auditbereiche |
| Raidplaner | **Auditplan + jährliche Gaming-Runde** | Echter Auditkalender, echte Review-Termine |
| Bossfight | **Zertifizierungsaudit** (externer Auditor = Raidboss; Differenzen = Boss-Phasen; Maßnahmen = DPS) | Bestanden/nicht bestanden hat reale Wirkung |
| PvP/Arena | Konkurrenz-Szenarien: Red-Team-Phishing-Wellen vs. Blaues Team | Echte Incident-Response-Übung |
| Dungeon-Finder / Cross-Realm | **Federation**: Firmen-Server verbinden sich (Lieferanten, Kunden, Partner) | Echte Lieferantenbeziehungen ersetzen Fragebögen |
| Berufe (Enchanting, Mining …) | **ISM-Berufe**: Auditor/in, Trainer/in, Technik, Doku | Spezialisierung = echte Qualifikation |
| Achievements / Sammlungen | Achievements-Engine (besteht: 14 Achievements) | Fortschrittsnachweis, Schulungsnachweis |
| Gildenchat / Trade-Chat | Akzeptanz-Inbox, Meeting-Protokolle, In-Game-Mail | Echte Kommunikation, protokolliert |
| Addons (Erweiterungen) | **Connectors** (Confluence, Word, Excel, Mail, SIEM) | Integration in echte Systeme – siehe Abschnitt 3 |
| Patch-Zyklen | **Normen-Revisionen**: ISO-Update kommt raus → neue Quests, alte Dokumente prüfen | Echte Normänderungen erzeugen Spielinhalt |
| Server-Typen (PvE/PvP/RP) | Trainingsmodus (ohne Konsequenz) / Live-Modus (mit Log & Dokumenten) / Schulungs-RP für Klassen | Für Schulung vs. Ernstbetrieb |

**Design-Regel „same but different"**: Wo WoW Belohnung nur im Spiel lässt,
legt ISM-THE-GAME die Belohnung **außerhalb** ab (Dokument, Log, Score).
Das Spiel ist der **Motivations- und Prozess-Layer**, nicht das Ziel-System.

## 3. Real-Life-Consequences-Schicht: Connectors

Das, was den Spielen der „Weltbearbeitungs"-Kategorie fehlt: die Ergebnisse
landen im echten Arbeitsleben. Architektur: **Connector-Interface** im
Game-Server (gleiche Form wie das bestehende Hash-Log):

```
Spielhandlung (Event, hash-geketet)
        │
        ▼
Connector-Router (Server): entscheidet, welche Targets bedient werden
   ├── Confluence:  Richtlinie/SoA/RACI als Seite im echten Firmen-Wiki
   │                (KPI-Makros, Auditplan als Seite mit Task-Listen)
   ├── Word (.docx): 18 Dokumenttypen (besteht bereits, python-docx)
   ├── Excel:        KPI-Report, Lieferantenliste, Asset-/IT-Ausstattungsliste
   ├── Mail:         Freigaben an echte Postfächer (SMTP/Graph)
   └── (später) SIEM/Helpdesk: Incident-Tickets aus Spiel-Vorfällen
```

Beispiele für konkrete Anwendungsfälle:
- **IT-Ausstattung überprüfen**: Spieler läuft im Spiel durch die Abteilung,
  hakt Gerätekategorien ab → Ergebnis wird als **Excel-Ausstattungsliste**
  exportiert (Gerät, Kategorie, Schutzbedarf aus BIA, Maßnahme).
- **IT-Audit durchführen**: Auditplan im Spiel → Auditbericht als Word-Dokument
  → automatisch als Confluence-Seite mit Task-Todos für die echten Owner.
- **Jahres-Review**: Häkchen-Runde im Spiel → Review-Dokument + Log-Beweis,
  dass alle Rollen teilgenommen haben (Compliance-Nachweis!).

**Sync-Philosophie**: Phase 1 bewusst **einmalig/Export** (Spiel → System),
Phase 2 bidirektional (Confluence-Kommentar landet im Spiel). Grund: Export
ist gefahrlos und sofort nutzbar; Sync braucht Konfliktregeln.

## 4. Verteilung: Steam + Self-Hosting im Minecraft-Modell

**Das Minecraft-Modell**: Jede Firma hostet ihren eigenen Game-Server
(Docker-Image, siehe ARCHITEKTUR.md M5). Der **ISM ist zugleich
Server-Administrator** – er generiert die Welt, vergibt Accounts, setzt die
„Statuten" (Normenauswahl, Scope, Spielregeln, wer mitmachen darf).

```
Steam-Client (Launcher)          Firmenserver A            Firmenserver B
  - kauft Spiel                 (Zreek GmbH, ISO 27001)    (CloudHost AG, Lieferant)
  - Charakter-Profil (ISM-Level)   │   Federation-Handshake  │
  - Server-Browser                 └────────── ▲ ────────────┘
                                                └── Lieferantenbeziehung
                                                    als Spielbündnis
```

- **Steam-Release**: Das Frontend ist bereits ein reines Browser-Game – als
  Electron/Tauri-Wrapper (oder Steam-Web-View) ist ein Steam-Release
  technisch machbar. Steam-App-ID, Store-Text, Alterskennzeichnung nötig.
- **ISM-Level ist portabel**: Dein Profil (Achievements, abgeschlossene
  Zertifizierungen, Berufe) reist über Server – wie ein WoW-Charakter auf
  einem anderen Realm.
- **Lieferanten als Mitspieler statt Fragebögen**: Statt einem AV-Fragebogen
  „spielt" der Lieferant seine Selbstauskunft auf seinem eigenen Server:
  seine Quests = seine Controls. Das Ergebnis ist ein **signierter
  Supplier-Score** (hash-geketet, geprüft), der über die Federation bei dir
  ankommt. **Vereinbarung = Spielbündnis**: Wer die Mindestanforderungen
  (ISM-Level, Normen) nicht erfüllt, kann nicht mitspielen → das ist die
  Lieferantenbewertung. Fragebögen werden überflüssig, weil die Beziehung
  im Spiel gelebt und geloggt wird.
- **Admin-Rollen**: Server-Admin (ISM), Game-Master (z. B. Trainer),
  Spieler (Rollen der Firma + Gäste/Lieferanten).

## 4b. GTA-V-Parallel: Das Office als Third-Person-Open-World

Neben WoW (Gruppenmechanik) und Minecraft (Server-Modell) ist **GTA V das
dritte Vorbild – für die Darstellung**:

| GTA-V-Mechanik | ISM-THE-GAME-Äquivalent | Effekt |
|---|---|---|
| Third-Person-Kamera hinterm Charakter | Kamera folgt dem ISM durchs Büro | Immersion: man „geht zur GF", statt auf ein Quadrat zu klicken |
| Offene Stadt mit Distrikten | **Gebäude mit klar getrennten Bereichen**: Außenbereich/Parkplatz → Foyer → Etagen (Management/HR, IT/Einkauf) → Serverraum | Bereiche = Audit-Teilbereiche aus dem Map Manager – visuell identisch mit der Organisationsstruktur |
| Wege & Flure als Navigation | Flure, Treppenhäuser, Aufzüge als echte Wege | „Den Weg zum Serverraum gehen" fühlt sich an wie ein Termin |
| Interieur betreten (Läden, Büros) | Büros, Konferenzräume, Ablagen, Serverraum betreten und interagieren | Jeder Interaktionspunkt (GF, HR, SoA-Ablage, Workshop) ist ein echter Ort |
| Missionsmarker auf der Minimap | Questlog-Marker zu offenen Terminen | Klare Orientierung im ISMS-Prozess |
| Vehicle/Freizeit (Vergleich endet hier) | bewusst NICHT übernommen | Wir wollen Arbeits-Immersion, keine Ablenkung |

**Design-Regel**: GTA V liefert die **Kamera, die Begehbarkeit und die
Oberflächenqualität** – nicht die Inhalte. Zielgefühl: „Ich arbeite in einem
echten Bürogebäude" statt „Ich klicke ein Diagramm an."

## 5. Was das für den technischen Plan bedeutet (Anpassung Roadmap)

- Phase 6 (Betrieb) wird erweitert um: **Connector-Framework** (Confluence/
  Excel/Mail), **Federation-Protokoll** (Server-zu-Server, signierte
  Supplier-Scores), **Profile-Export** (ISM-Level portabel),
  **Electron/Tauri-Wrapper** für Steam.
- Das Hash-Log wird zum **Notar**: Supplier-Scores und Zertifikate werden
  als Log-Einträge mit Signatur exportiert – nachprüfbar, ohne dass man
  dem anderen Server vertrauen muss.

## 6. Was wir dafür von außen brauchen (Input-Liste)

| Bereich | Benötigt | Wofür |
|---|---|---|
| Confluence-Connector | API-Token/Zugang zu einer Test-Confluence-Instanz (Cloud) | Export-Pilot „Richtlinie als Wiki-Seite" |
| Mail-Connector | SMTP-Zugangsdaten oder Microsoft Graph-Zugang | Echte Freigabe-Mails |
| Steam | Steamworks-Entwicklerkonto (einmalig ~100 $) | Distribution/Launcher |
| Hosting-Pilot | Ein kleiner Host (Railway/Render/Fly.io-Account) | M1–M3 live testen |
| Rechtliches | DSGVO-Klarheit: Firmen- und Spielerdaten, Log-Speicherfristen | Datenschutzerklärung für Multi-Account |
| Inhalte | Eure realen Prozesse/Vorlagen (Richtlinien-Muster, Audit-Checklisten) | Authentische Quests & Exporte |

## 7. Warum das einen Sinn ergibt (Kernsatz fürs Pitch-Deck)

> Sicherheitsmanagement scheitert selten am Wissen, sondern an der Motivation
> und an der Dokumentation. Wir verlagern beides in ein Spiel: Die Motivation
> kommt aus dem MMO-Loop (Rollen, Level, Boss-Audits, Verbündete), die
> Dokumentation entsteht automatisch als Beute – mit Hash-Log als Notar.
> Am Ende ist nicht „gespielt worden", sondern **aufgebaut und nachweisbar
> geführt**: das ISMS der Firma existiert wirklich.
