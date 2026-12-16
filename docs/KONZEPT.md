# ISM – THE GAME: Gesamtkonzept (Game Design Document)

> Status: Konzeption – Basis für den Ausbau zum Multi-Account-/Live-Spiel im Browser.
> Das Spielprinzip ist prototypisch umsetzt (siehe README); dieses Dokument beschreibt das Zielbild.

## 1. Vision

Ein **rollenbasiertes Browser-RPG über ein integriertes Managementsystem (IMS)**:
Eine Firma wird von mehreren Spieler-Accounts gleichzeitig geführt – jede Rolle
(ISM, Geschäftsführung, IT, HR, Einkauf, Mitarbeitende) hat eigene Aufgaben,
Akzeptanzen und Sichten. Der ISM-Manager baut das ISMS auf; die anderen Rollen
müssen mitmachen, akzeptieren, freigeben – **Real-Life-Consequences**:
Was eine Rolle freigibt oder verändert, gilt für alle und ist im
**unveränderlichen Log** nachweisbar.

## 2. Spielprinzip (Kern-Loop)

1. **Start**: Hauptmenü (New Game / Load Game / Document Download / Exit) →
   Charakter (ISM-Manager/in mit Skills) → Unternehmenskontext (Name, Branche,
   Größe, Scope) → Normenauswahl (ISO 27001 Kern + ISO 9001 / 22301 / 27701) →
   Einsatzbriefing.
2. **Aufbau (PDCA)**: Norm-Kataloge besorgen → Gap-Analyse (Ist/Soll) →
   Maßnahmen & Rollen (RACI mit Akzeptanz durch andere Accounts) → Dokumente
   (Richtlinie, SoA, Zugriffsrichtlinie, BIA, KPI-Report …) → Auditplan →
   interne Prüfung → externe Zertifizierung.
3. **Betrieb**: Vorfälle (Phishing-/Social-Engineering-Simulationen) treffen
   die Mitarbeitenden-Rollen live; Notfallübungen (BCM) werden ausgelöst;
   jährliche Review-Runde prüft Dokumente auf Aktualität.
4. **Nachweis**: Alles landet im **hash-geketten Log** (wer hat was akzeptiert,
   verändert, wann die letzte Prüfung war) – die technische Grundlage für
   echtes Dokumentenmanagement ist im Prototyp bereits implementiert und getestet.

## 3. Rollen-Modell (Multi-Account)

| Rolle | Aufgaben | Sicht |
|---|---|---|
| ISM-Manager/in | ISMS aufbauen, Audits planen, Dokumente erstellen | Welt + alle Menüs |
| Geschäftsführung | Freigaben, Richtlinie genehmigen, RACI akzeptieren, Budget, Jahres-Review | Meetings, Freigabe-Postfach, KPIs |
| IT-Administration | Kennzahlen liefern (auf Mail-Anfrage), Maßnahmen umsetzen, Technik-Workshop | Technik-Bereiche |
| HR | Richtlinien kommunizieren, Rollen, Schulungen, Datenschutz-Übersicht | HR-Bereiche |
| Einkauf | Lieferantenbögen, AV-Verträge | Einkaufs-Bereiche |
| Mitarbeitende ( beliebig viele ) | Awareness-Minigames (Phishing, Social Engineering, Tailgating), Schulungen im Gast-Konto | Schulungsportal, Posteingang |

**Akzeptanz-Mechanik**: Der ISM erstellt (z. B.) eine RACI-Zuweisung → die
Ziel-Rolle erhält eine **Aufgabe im Account-Postfach** → sie akzeptiert (oder
lehnt ab mit Begründung) → Dokument wird automatisch aktualisiert + Log-Eintrag.
Ohne Akzeptanz bleibt der Punkt im Maßnahmenplan offen (blockiert ggf. Quests).

## 4. Live-Events (Real-Life Consequences)

- **Incident-Übung**: Der Spielleiter (ISM) oder das System startet eine
  Phishing-/Ransomware-Simulation → ALLE Mitarbeitenden-Accounts erhalten
  live eine „echte" Mail im Spiel-Postfach → ihr Verhalten (klicken/melden/
  löschen) fließt in KPI (Schulungsteilnahme, gemeldete Vorfälle) und Log ein.
- **BCM-Notfallübung**: „Serverraum brennt" → Notfall-Rollen müssen nach dem
  BCM-Notfallplan handeln (RTO aus der BIA als Countdown im Spiel).
- **Jährliche Gaming-Runde**: Alle Dokumente werden von allen Rollen
  durchgegangen, Häkchen gesetzt (aktuell / überarbeiten) → Review-Dokument.

## 5. Achievements & Progression

Dokumentenmanagement-Engine: Jedes fertige Dokument, jede Akzeptanz, jedes
geschlossene Audit-Finding schaltet **Achievements** frei (+XP). Je höher die
Achievements, desto besser der „Security-Score" der Firma – sichtbar als
KPI-Dashboard (Ziel: Schulungsteilnahme, gemeldete Vorfälle, geschlossene
Differenzen, Zertifikatsstatus).

## 6. Abgrenzung / Nicht-Ziele (dieser Phase)

- Keine 3D-Grafik; Top-Down 2D („Pokemon-Stil") ist bewusst gesetzt.
- Kein Echzeit-Kampf; das „Gameplay" ist Management, Akzeptanz, Timing.
- Grafik-Assets (Einzelsprites) folgen nach der Logik-Phase.
