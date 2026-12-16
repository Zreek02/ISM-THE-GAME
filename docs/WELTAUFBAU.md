# ISM – THE GAME: Scope-getriebener Weltaufbau & Organigramm

> Status: Konzeption. Kernidee: **Der Scope baut die Welt** (Minecraft-Prinzip),
> nicht umgekehrt. Branche, Größe, Abteilungen und Abgrenzungen definieren
> Gebäude, Bereiche, Organigramm und Rollen – bevor der erste Spieler läuft.

## 1. Das Problem, das das löst

Die Firmenauswahl ist heute abstrakt (Name, Branche, Größe als Textfeld) und
die Welt ist eine feste Karte. Das führt zu zwei Brüchen:
1. Die Welt passt nicht zur Firma (eine Arztpraxis mit Serverraum-Etage?).
2. Das ISMS lebt von **Scope & Abgrenzung** – aber beides ist im Spiel keine
   sichtbare Struktur.

**Lösung**: Scope-Assistent → Weltaufbau → Organigramm → Userliste → Rollen.
Jede Änderung wird getrackt und nachgefragt („Du hast X hinzugefügt – im
Organigramm ändern?").

## 2. Der Scope-Assistent (Schritt-für-Schritt)

```
Schritt 1: Branche wählen
           → presetzt Abteilungsliste, typische Prozesse (BIA-Vorlage),
             Normen-Empfehlung, Branchenkontrolle (SoA)
Schritt 2: Mitarbeitergröße (oder direkt MA-Zahl je Abteilung)
           → presetzt Gebäudegröße: Etagen, Räume, Budget
Schritt 3: Abteilungen bestätigen/anpassen/hinzufügen
           → jede Abteilung wird zu einem begehbaren Bereich (Zone)
Schritt 4: Abgrenzungen (Scope-Grenzen) setzen
           → z. B. „Tochtergesellschaft X nicht im Scope", „Homeoffice",
             „Produktion Standort B im Scope, Verwaltung nicht"
           → Abgegrenztes wird in der Welt sichtbar markiert (Zaun/Schild/
             graue Zone), NICHT gelöscht – Abgrenzung muss man zeigen können
Schritt 5: Organigramm generieren lassen ODER importieren
           → Struktur wird Userliste & Rollengerüst
```

**Branchen-Presets** (beispielhaft, erweiterbar über den Marktplatz):

| Branche | Abteilungs-Preset | Besondere Bereiche | Norm-Empfehlung |
|---|---|---|---|
| Fertigung | Produktion (OT), Logistik, Einkauf, IT, Verwaltung, QA | Werksfläche/Maschinenraum | ISO 27001 + ISO 9001 (+ IEC 62443-Hinweis) |
| Software/IT | Entwicklung, Operations, Vertrieb, HR, IT-Security | Build-Server, Cloud-Panel | ISO 27001 (+ 27701 bei Kundendaten) |
| Gesundheitswesen | Verwaltung, Aufnahme, Ambulanz, IT, Datenschutz | Patientenakte (TIM)-Raum | ISO 27001 + ISO 27701 |
| Beratung/Finance | Consulting, Compliance, Vertrieb, Backoffice | Mandantendaten-Raum | ISO 27001 (+ ISO 22301) |

Größen-Skalierung: klein = eine Etage + Keller; mittel = 2–3 Etagen + Außen;
groß = Campus (mehrere Gebäude, aus der Key Art: „GILDE HQ"-Campus) mit
Gebäudezuweisung je Abteilung.

## 3. Weltaufbau aus dem Scope (Minecraft-Prinzip)

Die Welt wird **generiert** (nicht handgebaut), aus denselben Daten, die das
ISMS beschreiben:

- **Abteilung → Zone**: jede Abteilung aus Schritt 3 wird ein begehbarer
  Bereich (im 3D-Zielbild: Etage/Flügel mit echtem Interieur-Preset).
- **Audit-Teilbereiche = Zonen**: Der Map Manager (Auditplan) zeigt automatisch
  die Zonen aus dem Scope – nicht mehr eine feste Liste.
- **Abgrenzung → sichtbare Grenze**: ausgeschlossene Bereiche existieren in
  der Welt als abgegrenzte Zonen mit Schild („nicht im Scope – Grund: …").
  Das ist *genau* das, was ein Auditor sehen will: dokumentierte Abgrenzung.
- **Homeoffice/Außenstelle → Portal/Instanz**: im Multiplayer spätere
  Erweiterung (MA-Accounts „betreten" die Firma remote).

## 4. Organigramm: generieren, importieren, übernehmen

**Generieren**: Aus Abteilungen + Größe erzeugt das Spiel ein
**Organigramm-Entwurf** (Abteilungen → Leitungsebene → Rollenvorschläge inkl.
der Pflichtrollen ISM, IT-Admin, DSB aus ROLLEN-RECHTE.md).

**Importieren**: Org-Import aus CSV/Excel (Spalten: Name, Abteilung, Funktion,
E-Mail) oder später über HR-Connector (siehe ROLLEN-RECHTE.md, Connector-
Katalog). Import-Vorschau → Bestätigung → Live.

**Übernehmen in die Userliste**:

```
Organigramm-Eintrag          Userliste (Multi-Account)
Abteilung: IT                 → Zone „IT" im Spiel
Leitung: Alex (intern)        → Account, Rolle: IT-Admin
Mitarbeiter: Sam (intern)     → Account, Rolle: MA
Externer: T. Netter (Firma X) → Gast-Account, Rolle: Extern
                              (Besuchsrechte, Zeitlimit, Log)
```

- Externe Mitarbeitende bekommen **Gast-Accounts** (Besuchsrolle aus
  ROLLEN-RECHTE.md, Abschnitt 5) mit Zeitlimit – jede Aktion im Hash-Log.
- **Rollen bilden**: Aus den Org-Einheiten entstehen die RACI-Zuweisungen als
  **Aufgaben** („Du leitest IT – akzeptiere die Rolle A für Zutrittskontrolle
  Serverraum"). Die RACI-Matrix füllt sich aus dem Organigramm statt aus
  Handarbeit.

## 5. Änderungs-Tracking („möchtest du das im Organigramm ändern?")

Jede Strukturänderung im Spiel (neue Abteilung gebaut, MA-Account angelegt,
Bereich abgegrenzt/geändert) erzeugt einen **Abgleichsvorschlag**:

```
Spielerisch passiert:  Neue Zone „Labor" gebaut
        ↓
System: „Du hast den Bereich 'Labor' hinzugefügt –
         möchtest du das Organigramm ändern?"
        ↓ Optionen:
   [ JA: Abteilung 'Labor' anlegen + Leitung benennen + SoA-Update ]
   [ Nein: Nur Welt-Bereich, ohne ISMS-Bezug (markiert als 'unzugeordnet') ]
        ↓
HR-Rollen-User erhält die Aufgabe, den Organigramm-Eintrag im Spiel zu
bestätigen/erstellen → Freigabe → Change-Log + Hash-Log-Eintrag
```

Damit ist das Organigramm **nie veraltet**: Es ist keine statische Datei,
sondern lebt im Spiel und wird von denselben Ereignissen getragen wie alle
Dokumente (Event-Katalog: `ism:org_updated`, `hr:org_confirmed`).

## 6. Warum das alles „einfacher" macht (Nutzen-Zusammenfassung)

1. **Einmal Scope definieren → Welt, Bereiche, Auditplan, Organigramm und
   Rollengerüst entstehen konsistent.** Keine doppelte Pflege.
2. **Abgrenzungen werden sichtbar und nachweisbar** – das schwierigste Thema
   jeder Zertifizierung, gelöst durch Weltdesign.
3. **RACI wächst aus echten Menschen** (Userliste) statt abstrakter Tabellen.
4. **HR bekommt eine echte Rolle im Spiel** (Organigramm-Pflege), statt nur
   Richtlinien zu kommunizieren.
5. Firmen, die schon Strukturen haben (CSV/HR-System), importieren statt
   tippen – Onboarding-Zeit sinkt drastisch.

## 7. Datenmodell-Erweiterung (ergänzt ARCHITEKTUR.md Abschnitt 5)

```
org_unit     (id, firma_id, name, typ [abteilung|extern], zone_id, scope_in)
org_entry    (id, org_unit_id, person_name, email, account_id→account NULL,
              rolle, quelle [generiert|importiert], status)
org_change   (id, firma_id, eintrag, art [neu|geaendert|abgegrenzt],
              vorschlag_status [offen|bestaetigt|abgelehnt], von_account, ts)
```

Events: `scope:wizard_done` (Welt generieren), `ism:org_updated`,
`hr:org_confirmed`, `scope:boundary_changed`. Alles ins Hash-Log.

## 8. Umsetzungs-Reihenfolge (konzeptionell)

1. Scope-Assistent (Schritte 1–5) als Spielstart ersetzt heutige drei Felder.
2. Zonen-System: Bereiche aus Scope ersetzen die festen Audit-Teilbereiche.
3. Organigramm-Entwurf + RACI-Vorschlag aus Struktur (HR-Quest wird
   „Bestätigen" statt „Tippen").
4. CSV-Import, später HR-Connector.
5. Abgrenzungs-Zonen mit Begründungsschildern (Abgrenzung = Weltdesign).
6. Im 3D-Zielbild: Zonen = generierte Interieur-Presets je Abteilung.
