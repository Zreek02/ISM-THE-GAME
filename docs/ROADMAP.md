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

- [ ] Konzept- & Architektur-Dokument reviewen (docs/KONZEPT.md, docs/ARCHITEKTUR.md)
- [ ] Rollen-Sichten final definieren (wer sieht/was, Rechte-Matrix)
- [ ] Event-Katalog: jedes Spielevent → Log-Event + ggf. Broadcast (Namenskonvention)
- [ ] Datenmodell-Skizze für M1–M5 (Account, Firma, Aufgabe, Dokument, Log)

## Phase 2 – Risiko & Minigame-Logik (spielbar, ohne Server)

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

## Phase 5 – Grafik-Politur (parallel möglich)

- [ ] Einzelsprites (32×32): Böden, Wände, Möbel, Türen, Server-Racks
- [ ] Charakter-Walk-Animationen (Mara/Ben, 4 Richtungen)
- [ ] Kamera-/Licht-Politur, Sound (Schritte, Benachrichtigungen)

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
