# ISM – THE GAME: Roadmap

> Logik vor Grafik: Jede Phase liefert spielbaren Wert; Grafik-Assets
> (Einzelsprites) können jederzeit parallel eingereicht werden und ersetzen
> die prozeduralen Tiles, ohne die Logik zu ändern.

## Phase 0 – Fundament (fertig ✅)

- [x] Phaser 3 + modulares ES-Modul-Frontend
- [x] Weltdaten & Test-Harness (`tests/world.test.mjs`)
- [x] ISM-Logik-Kette: Management → Normen → Gap-Analyse → Maßnahmen → SoA → BIA/KPI → Auditplan → Zertifizierung
- [x] Rollen (lokal), GF-Meeting mit Präsentation + automatischem Protokoll
- [x] Unveränderliches Hash-Log (getestet inkl. Manipulationserkennung)
- [x] Achievements-Engine, Inventar, Dokumentenlenkung (Ablagen, Versionen)
- [x] Echte Word-Dokumente (16 Typen), Mail-Anfragen, Demo-Webversion

## Phase 1 – Konzeption abschließen (aktuell)

- [x] Konzept- & Architektur-Dokument reviewen (docs/KONZEPT.md, docs/ARCHITEKTUR.md)
- [x] Rollen-Sichten final definieren: docs/ROLLEN-RECHTE.md (Rechte-Matrix,
      Meldewesen „nur mit Vorschlägen", Connector-Onboarding mit 4-Augen-Freigabe,
      Mock-Connector-Prinzip „theoretisch funktionsfähig, simulierter Transport")
- [ ] Event-Katalog: jedes Spielevent → Log-Event + ggf. Broadcast (Namenskonvention)
      (Vorarbeit steht in ARCHITEKTUR.md Abschnitt 4)
- [ ] Datenmodell-Skizze für M1–M5 (Account, Firma, Aufgabe, Dokument, Log)
      (Vorarbeit steht in ARCHITEKTUR.md Abschnitt 5)

## Phase 2 – Scope-Weltaufbau, Risiko & Minigame-Logik (spielbar, ohne Server)

- [ ] **Scope-Assistent**: Branche → Abteilungs-Preset, Größe → Gebäude,
      Abgrenzungen → sichtbare Zonen (Welt entsteht aus dem Scope, siehe
      docs/WELTAUFBAU.md)
- [ ] **Zonen-System**: Audit-Teilbereiche = Scope-Zonen statt fester Liste
- [ ] **Organigramm generieren/importieren** (CSV) → Userliste & Rollengerüst;
      Änderungs-Tracking („im Organigramm ändern?") + HR-Bestätigung;
      externe Mitarbeitende als Gast-Accounts
- [ ] Risikobewertung als Quest (Bedrohungen × Schaden → Schutzbedarf, vor der Gap-Analyse)
- [ ] PDCA-Runde 2: Gap-Analyse aktualisiert sich nach Quest-Abschluss
- [ ] Weitere Awareness-Minigames: Social-Engineering-Quiz, Tailgating, Passwort-Regeln
- [ ] Schulungs-Gastkonto (Avatar-Grid): Kurse buchen, Minigames, KPI „Schulungsteilnahme" steigt live

- [ ] Risikobewertung als Quest (Bedrohungen × Schaden → Schutzbedarf, vor der Gap-Analyse)
- [ ] PDCA-Runde 2: Gap-Analyse aktualisiert sich nach Quest-Abschluss
- [ ] Weitere Awareness-Minigames: Social-Engineering-Quiz, Tailgating, Passwort-Regeln
- [ ] Schulungs-Gastkonto (Avatar-Grid): Kurse buchen, Minigames, KPI „Schulungsteilnahme" steigt live

## Phase 3 – Multi-Account-Vorbereitung (Server, noch ohne Live-Sync)

- [ ] Account-/Rollen-Modell serverseitig (Login, Firma = Raum)
- [ ] Aufgaben-/Akzeptanz-Inbox als DB-Tabelle (RACI-Zuweisung → Akzeptanz)
- [ ] Dokumente serverseitig zentral (statt nur Client-Save)

## Phase 4 – Live-Multiplayer

- [ ] WebSocket-Broadcast (Flask-SocketIO), Live-Posteingänge aller Rollen
- [ ] Incident-Engine: zeitgesteuerte Phishing-/BCM-Wellen an alle Accounts
- [ ] Jährliche Gaming-Runde als Live-Termin (alle Rollen gleichzeitig)

## Phase 5 – Grafik & Darstellung (parallel möglich)

- [ ] **Web-3D-Pilot (GTA-V-artiges Third-Person-Office)**: eine Etage als
      3D-Modell (Three.js/GLTF), Third-Person-Kamera, bestehende
      Interaktionspunkte 1:1 andocken (Beweis: Logik engine-agnostisch)
- [ ] Ausbau auf das ganze Gebäude: Flure/Wege, getrennte Bereiche
      (Audit-Teilbereiche sichtbar), Interieur, Corporate-Design-Branding
- [ ] Einzelsprites (32×32) für den 2D-Modus: Böden, Wände, Möbel, Türen,
      Server-Racks; Charakter-Walk-Animationen (Mara/Ben, 4 Richtungen)
- [ ] Kamera-/Licht-Politur, Sound (Schritte, Benachrichtigungen)
- [ ] Engine-Entscheidung bei Skalierung: Three.js (Web) → Godot/Unity
      (Steam-Native), siehe ARCHITEKTUR.md 9b

## Phase 6 – Betrieb, Verbreitung & Real-Life-Consequences

- [ ] Deployment (Docker, Hoster, HTTPS), Backup & Restore
- [ ] Onboarding für neue Firmen/Gruppen („eine Stunde ISM-Unterricht")
- [ ] Auswertungen: Export von Log + KPIs als Schulungsnachweis
- [ ] **Connector-Framework** (siehe MMO-PARALLELEN.md): Confluence-Export,
      Excel-Listen (IT-Ausstattung, KPIs), echte Freigabe-Mails
- [ ] **Federation**: Server-zu-Server-Lieferantenbeziehungen, signierte
      Supplier-Scores statt Fragebögen
- [ ] **Profil-Export**: ISM-Level portabel zwischen Firmenservern
- [ ] **Steam-Release**: Electron/Tauri-Wrapper, Steamworks-Account

## Phase 7 – Kommerzialisierung (Konzept: GESCHAEFTSMODELL.md)

- [ ] Pilot mit 3–5 Firmenservern (kostenlos) → Messgröße: Zahlungsbereitschaft
- [ ] Abo-Tiers (Team/Business/Enterprise) mit Cluster-Skalierung
- [ ] Corporate Design: Logos + Branding auf alle exportierten Dokumente
- [ ] Marktplatz: Vorlagenpakete, Task-Pakete, Rezensionen/Feedback,
      Ersteller-Provision
- [ ] AI-Services: KI-Auditor, KI-Risikoanalyse (Credits/Bundle)
- [ ] Partnerprogramm: Beratungen/MSPs als White-Label-Reseller
