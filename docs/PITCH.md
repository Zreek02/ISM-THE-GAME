# ISM – THE GAME: Pitch (Investoren-Exposé)

> Das eine Dokument, wenn nur 5 Minuten Zeit sind. Details in den
> Konzept-Dokumenten (siehe README-Linkliste).

## 1. Die Idee (Elevator Pitch, 30 Sekunden)

> **ISM – THE GAME ist ein MMO für Sicherheitsmanagement.** Firmen hosten
> ihren eigenen Spieleserver wie in Minecraft: Die Gilde ist die Firma, die
> Klassen sind die echten Rollen (ISM, GF, IT, HR, Mitarbeitende), der
> Raidboss ist das Zertifizierungsaudit. Der Unterschied zu jedem anderen
> Spiel: **Die Beute ist echt.** Wer spielt, baut simultaneously das
> reale ISMS auf – mit 18 Dokumenttypen als echte Word-Dateien,
> Confluence-/Excel-Exporten, Akzeptanz-Workflows und einem
> manipulationssicheren Hash-Log als Nachweis. Am Ende steht nicht
> „gespielt", sondern **ein zertifizierungsfähiges Informationssicherheits-
> Managementsystem mit lückenloser Historie**.

## 2. Warum jetzt? (Problem)

- **NIS2, DORA, Versicherungsvorgaben, Ausschreibungen** zwingen zehntausende
  KMU Richtung ISO 27001 – der Markt wächst zweistellig.
- Status quo ist öde und teuer: Beratungsprojekte 10.000–50.000+ €,
  GRC-Tools ohne Motivation, PDF-Schulungen ohne Wirkung.
- **Mitarbeitende sind der schwächste Punkt** – Awareness funktioniert nur
  mit Wiederholung und Motivation. Genau das sind Kerneigenschaften von Spielen.

## 3. Wie es funktioniert (Produkt in 5 Sätzen)

1. Die Firma lädt das Spiel (Steam oder Docker-Server) – der ISM ist
   **Server-Administrator** und vergibt die Rollen-Accounts.
2. Die Rollen bauen gemeinsam das ISMS auf: Norm besorgen → Gap-Analyse →
   Maßnahmen → RACI mit **echten Akzeptanzen** („Ich akzeptiere die Rolle")
   → Auditplan → Zertifizierung.
3. **Mitarbeitende spielen Awareness-Minigames** (Phishing-Simulation,
   Social Engineering); Incident-Wellen treffen alle Accounts live.
4. Jede Handlung erzeugt **reale Artefakte**: Word-Dokumente, Wiki-Seiten,
   KPI-Dashboards – brandbar mit dem **Corporate Design der Firma** –
   und einen Eintrag im **sha256-geketten Log** (wer hat was akzeptiert,
   verändert, wann geprüft).
5. Lieferanten spielen auf ihren eigenen Servern: Die Lieferantenbewertung
   ist ein **Spielbündnis mit signiertem Supplier-Score** statt Fragebögen.

## 3b. Wie es aussehen wird (Key Art)

![Key Art: ISM – THE GAME](assets/keyart.jpg)

Visualisierung des Zielbilds: Firmen-Campus als begehbare Welt
(„GILDE HQ: DEIN UNTERNEHMEN"), Klassen-Auswahl mit den fünf Rollen,
Firmen-Statistiken (Security, Awareness, Logs, Training …) und Ingame-Sichten
auf Serverraum, Arbeitsplatz und Audit-Konferenzraum.

## 4. Was davon schon existiert (Proof, nicht Folie)

Kein „Wir planen ein Spiel" – der Prototyp ist spielbar und auf GitHub:

- ✅ Begehbare Welt (Phaser 3), Rollen mit Skills, komplette ISMS-Logik-Kette
  (Norm → Gap-Analyse → RACI → Auditplan → Zertifizierung)
- 🎯 Zielbild der Darstellung: **GTA-V-artiges Third-Person-Office** – das
  Gebäude als begehbare 3D-Welt mit Wegen und getrennten Bereichen
  (Konzept inkl. Engine-Migrationspfad Three.js → Godot/Unity)
- ✅ **18 echte Word-Dokumenttypen** (Richtlinie, SoA, RACI, BIA, KPI-Report …)
- ✅ GF-Meeting mit Präsentation + **automatischem Meeting-Protokoll**
- ✅ Multi-Rollen-Gameplay (ISM / GF / Mitarbeiter) mit Freigaben & Minigames
- ✅ **Manipulationssicheres Hash-Log – getestet: Manipulation wird erkannt**
- ✅ Achievements-Engine, Dokumentenlenkung mit Versionierung, Demo-Webversion

## 5. Markt & Business (Kurzfassung, Details: GESCHAEFTSMODELL.md)

- Schnittstelle dreier Budget-Töpfe: **GRC-Software (~30–50 Mrd. $)**,
  **Awareness-Training (~1–1,5 Mrd. $)**, Serious Games. Anchor: **KnowBe4
  (Security-Gamification) wurde für ~4,4 Mrd. $ verkauft.**
- Umsatzmodell: **Spieler kostenlos, Firma zahlt** – Abo-Tiers mit
  Server-/Cluster-Skalierung (Team ~39–79 €/Monat, Business ~199–499 €/Monat,
  Enterprise individuell) + **Marktplatz** (editierbare Vorlagenpakete,
  Task-Pakete, AI-Services, Premium-Konnektoren) + **Partnerprogramm** für
  Beratungen und MSPs (White-Label-Reseller).
- Szenarien (Schätzungen): ~375 T€ ARR (Basis) → **~2 Mio. € ARR (Wachstum)**
  → 5–10 Mio. € (Best Case mit Föderation). Bewertung von Compliance-Learning-
  SaaS typischerweise 5–10× ARR.

## 6. Moat (Warum uns niemand einfach kopiert)

1. **Wechselkosten = dokumentierte ISMS-Historie** – das Spiel ist das Führungswerkzeug.
2. **Föderations-Netzwerkeffekt** – jede Lieferantenbeziehung bindet zwei Firmen.
3. **Hash-Log als Notar** – rechtlicher Nachweiswert statt nur Punktejagd.
4. **Marktplatz-Inhaltseffekt** – Beratungen erzeugen die Content-Ökonomie mit.

## 7. Der Weg (Meilensteine)

| Phase | Inhalt | Beweis/Messgröße |
|---|---|---|
| Jetzt | Prototyp + Konzeption (dieses Repo, 6 Dokumente) | Demo-Spielrunden, Feedback |
| Pilot | 3–5 Firmenserver live, Meldewesen & Mock-Connectors | **Zahlungsbereitschaft nach Pilot** |
| Paid Beta | Abo + Marktplatz-Pilot mit Berater-Partnern | MRR, Bindungsrate |
| Scale | Steam, Föderation, Enterprise-Cluster, KI-Services | ARR, Firmen pro Föderation |

## 8. Was wir suchen

- **Pilotfirmen** (KMU mit ISO-27001-Ziel) und 2–3 **Berater-Partner** für
  Marktplatz-Pilot und Validierung der Zahlungsbereitschaft.
- **Start-Finanzierung** für 12–18 Monate Entwicklungs- und Pilotbetrieb
  (Kern-Team, Infrastruktur, Steamworks, Grafik-Assets).
- **Technische Zugänge** für die echten Connector-Phase: Confluence-API-Token,
  SMTP/Graph, Hosting-Pilot (siehe MMO-PARALLELEN.md, Abschnitt 6).

## 9. Der eine Kernsatz

> Compliance-Budgets sind da – sie werden nur gerade für öde Tools und
> PDF-Schulungen ausgegeben. Wir geben demselben Budget ein MMO, dessen
> Beute das ISMS selbst ist: **Spielstand = Firmenwert.**
