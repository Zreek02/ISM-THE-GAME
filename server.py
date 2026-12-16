import hashlib
import io
import json
import os
import time

from docx import Document
from docx.shared import Pt
from flask import Flask, jsonify, request, send_file, send_from_directory

app = Flask(__name__, static_folder="static", static_url_path="")

DOCS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "generated_docs")
os.makedirs(DOCS_DIR, exist_ok=True)

LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gamelog")
LOG_FILE = os.path.join(LOG_DIR, "audit.jsonl")
os.makedirs(LOG_DIR, exist_ok=True)


def _base_doc(title, meta):
    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)

    heading = doc.add_heading(title, level=0)
    doc.add_paragraph(f"Version: {meta.get('version', '1.0')}   Status: {meta.get('status', 'freigegeben')}")
    doc.add_paragraph(f"Erstellt von: {meta.get('author', 'ISM – THE GAME')}")
    doc.add_paragraph(f"Unternehmen: {meta.get('company', 'Muster GmbH')}")
    if meta.get("changeLog"):
        doc.add_heading("Änderungshistorie (Dokumentenlenkung)", level=2)
        for entry in meta["changeLog"]:
            doc.add_paragraph(entry, style="List Bullet")
    doc.add_paragraph("")
    return doc


def _policy_doc(payload):
    doc = _base_doc("Informationssicherheits-Richtlinie", payload)
    doc.add_heading("1. Zweck", level=1)
    doc.add_paragraph(
        "Diese Richtlinie schützt die Vertraulichkeit, Integrität und Verfügbarkeit "
        "von Informationen des Unternehmens gemäß ISO/IEC 27001."
    )
    doc.add_heading("2. Geltungsbereich", level=1)
    doc.add_paragraph(payload.get("scope", "Alle Mitarbeitenden, Prozesse und IT-Systeme der Muster GmbH."))
    doc.add_heading("3. Regeln", level=1)
    for rule in payload.get("rules", [
        "Passwörter müssen mindestens 12 Zeichen haben.",
        "Geräte sind bei Verlass des Arbeitsplatzes zu sperren.",
        "Sicherheitsvorfälle sind umgehend dem ISM zu melden.",
    ]):
        doc.add_paragraph(rule, style="List Bullet")
    doc.add_heading("4. Rollen und Verantwortlichkeiten", level=1)
    doc.add_paragraph("Geschäftsführung: Freigabe und Ressourcen.")
    doc.add_paragraph("HR: Kommunikation und Schulung der Mitarbeitenden.")
    doc.add_paragraph("ISM: Betrieb des Informationssicherheits-Managementsystems.")
    doc.add_heading("5. Freigabe", level=1)
    doc.add_paragraph(f"Freigegeben durch: {payload.get('approvedBy', 'Geschäftsführung')} am heutigen Datum.")
    return doc


def _supplier_doc(payload):
    doc = _base_doc("Lieferantenbogen / Lieferantenbewertung", payload)
    doc.add_heading("Lieferantendaten", level=1)
    table = doc.add_table(rows=1, cols=2)
    table.style = "Light Grid Accent 1"
    cells = table.rows[0].cells
    cells[0].text = "Feld"
    cells[1].text = "Wert"
    fields = [
        ("Lieferant", payload.get("supplier", "Beispiel-Lieferant GmbH")),
        ("Kategorie", payload.get("category", "IT-Dienstleistung")),
        ("Verarbeitet personenbezogene Daten?", payload.get("personalData", "unbekannt")),
        ("Kritikalität (1 = niedrig, 5 = kritisch)", str(payload.get("criticality", 3))),
        ("Maßnahmen beim Lieferanten", payload.get("measures", "AV-Vertrag, ISO 27001-Zertifizierung")),
        ("Bewertung", payload.get("assessment", "in Bearbeitung")),
    ]
    for key, value in fields:
        row = table.add_row().cells
        row[0].text = key
        row[1].text = value
    doc.add_paragraph("")
    doc.add_paragraph(
        "Der Lieferant wurde im Rahmen des ISMS nach ISO/IEC 27001 bewertet. "
        "Bei Änderungen des Dienstes ist der Bogen erneut zu prüfen."
    )
    return doc


def _bia_doc(payload):
    doc = _base_doc("Business Impact Analyse (BIA)", payload)
    doc.add_heading("Bewertete Prozesse", level=1)
    table = doc.add_table(rows=1, cols=4)
    table.style = "Light Grid Accent 1"
    headers = ["Prozess", "Ausfallzeit (max.)", "Schaden", "Kritikalität"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    processes = payload.get("processes", [])
    if not processes:
        processes = [
            {"name": "E-Mail-Kommunikation", "rto": "4 Stunden", "damage": "hoch", "criticality": 4},
            {"name": "ERP-System", "rto": "8 Stunden", "damage": "sehr hoch", "criticality": 5},
            {"name": "Website", "rto": "24 Stunden", "damage": "mittel", "criticality": 2},
        ]
    for process in processes:
        row = table.add_row().cells
        row[0].text = process.get("name", "")
        row[1].text = process.get("rto", "")
        row[2].text = process.get("damage", "")
        row[3].text = str(process.get("criticality", ""))
    doc.add_paragraph("")
    doc.add_paragraph(
        "Die BIA bildet die Grundlage für Schutzbedarfsfeststellung und Maßnahmenableitung "
        "nach ISO/IEC 27001 bzw. ISO 22301 (Business Continuity)."
    )
    return doc


def _physical_doc(payload):
    doc = _base_doc("Physische Sicherheits-Checkliste – Serverraum", payload)
    doc.add_heading("Geprüfte Kontrollen", level=1)
    for check in payload.get("checks", [
        "Zutritt nur mit Einzel-Freigabe (Badge + PIN)",
        "Zutrittsprotokoll vollständig geführt",
        "Brandschutz geprüft",
    ]):
        doc.add_paragraph(check, style="List Bullet")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Die Kontrollen stützen sich auf Annex A der ISO/IEC 27001 "
        "(u. a. A.7 Physische Kontrolle, A.8.1 Arbeitsplätze, A.8.3 Abgesicherte Bereiche). "
        "Die Prüfung ist wiederkehrend mindestens jährlich durchzuführen."
    )
    return doc


def _visitor_doc(payload):
    doc = _base_doc("Besucher-Protokoll (Besucherlenkung)", payload)
    doc.add_heading("Besucherliste", level=1)
    table = doc.add_table(rows=1, cols=5)
    table.style = "Light Grid Accent 1"
    headers = ["Name", "Firma", "Begleitung", "Zweck", "Badge"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    for visitor in payload.get("visitors", []):
        row = table.add_row().cells
        row[0].text = visitor.get("name", "")
        row[1].text = visitor.get("company", "")
        row[2].text = visitor.get("host", "")
        row[3].text = visitor.get("purpose", "")
        row[4].text = visitor.get("badge", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Besucher sind vor Betreten der Sicherheitsbereiche zu registrieren, mit einem "
        "Tagesbadge auszustatten und während des Aufenthalts zu begleiten "
        "(ISO/IEC 27001 Annex A 7.2 – Physischer Zutritt, A 7.3 – Sichern von Bereichen außerhalb der Räumlichkeiten)."
    )
    return doc


def _soa_doc(payload):
    doc = _base_doc("Statement of Applicability (SoA) – ISO/IEC 27001 Annex A", payload)
    doc.add_heading("Scope des ISMS", level=1)
    doc.add_paragraph(
        payload.get("scopeStatement",
                    "Das ISMS umfasst alle Prozesse, Systeme und Standorte laut Scope-Festlegung.")
    )
    doc.add_paragraph(f"Branche: {payload.get('industry', '–')}   Größe: {payload.get('sizeLabel', '–')}")
    doc.add_heading("Kontrollen (Annex A)", level=1)
    table = doc.add_table(rows=1, cols=3)
    table.style = "Light Grid Accent 1"
    headers = ["Kontrolle", "Anwendbarkeit", "Begründung"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    for control in payload.get("controls", []):
        row = table.add_row().cells
        row[0].text = control.get("name", "")
        row[1].text = control.get("applicability", "")
        row[2].text = control.get("justification", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Ausschlüsse sind mit Begründung dokumentiert. Die SoA ist bei Änderungen des "
        "Scopes oder der Risikobewertung erneut zu prüfen (ISO/IEC 27001:2022, Kap. 6.1.3 d)."
    )
    return doc


def _roles_doc(payload):
    doc = _base_doc("Rollenkonzept – Rollen & Verantwortlichkeiten", payload)
    doc.add_heading("Definierte Rollen", level=1)
    table = doc.add_table(rows=1, cols=2)
    table.style = "Light Grid Accent 1"
    table.rows[0].cells[0].text = "Rolle"
    table.rows[0].cells[1].text = "Verantwortung"
    for role in payload.get("roles", []):
        role = role if isinstance(role, dict) else {"name": str(role), "description": ""}
        row = table.add_row().cells
        row[0].text = role.get("name", "")
        row[1].text = role.get("description", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Die Rollen bilden die Grundlage für die RACI-Matrix und die "
        "rollenbasierte Zugriffssteuerung (ISO/IEC 27001 Annex A 5.2, A 5.3)."
    )
    return doc


def _raci_doc(payload):
    doc = _base_doc("RACI-Matrix – Verantwortlichkeiten", payload)
    doc.add_heading("RACI-Matrix", level=1)
    roles = payload.get("roles", ["ISM", "IT-Admin", "Geschäftsführung", "Fachbereichsleitung"])
    table = doc.add_table(rows=1, cols=1 + len(roles))
    table.style = "Light Grid Accent 1"
    table.rows[0].cells[0].text = "Aufgabe"
    for i, role in enumerate(roles):
        table.rows[0].cells[i + 1].text = role
    for task in payload.get("tasks", []):
        task = task if isinstance(task, dict) else {"name": str(task), "raci": []}
        row = table.add_row().cells
        row[0].text = task.get("name", "")
        for i, val in enumerate(task.get("raci", [])):
            if i + 1 <= len(roles):
                row[i + 1].text = str(val)
    doc.add_paragraph("")
    doc.add_paragraph(
        "R = Responsible (durchführend), A = Accountable (verantwortlich, genau eine Rolle pro Aufgabe), "
        "C = Consulted (beraten), I = Informed (informiert)."
    )
    return doc


def _access_doc(payload):
    doc = _base_doc("Zugriffsrichtlinie (rollenbasierter Zugang)", payload)
    doc.add_heading("Grundsatz", level=1)
    doc.add_paragraph(
        "Zugriffe auf Systeme und Räume folgen dem Rollenkonzept und der RACI-Matrix: "
        "Zugriff nur nach Rollenzugehörigkeit, Least Privilege und Need-to-know."
    )
    doc.add_heading("Regelwerke", level=1)
    for rule in payload.get("rules", [
        "Benutzerkonten werden rollenbasiert vergeben (kein privilegierter Standardzugriff).",
        "Zugriffe werden bei Rollenwechsel innerhalb von 5 Arbeitstagen angepasst.",
        "Gast-Netz (WLAN) ist vom Firmennetz segmentiert (VLAN/NAT).",
    ]):
        doc.add_paragraph(rule, style="List Bullet")
    if payload.get("wlanNote"):
        doc.add_paragraph(payload["wlanNote"])
    return doc


def _qmanual_doc(payload):
    doc = _base_doc("QM-Handbuch (ISO 9001)", payload)
    doc.add_heading("Qualitätsgrundsätze", level=1)
    for principle in payload.get("principles", [
        "Kundenorientierung", "Prozessorientierter Ansatz", "Kontinuierliche Verbesserung",
    ]):
        doc.add_paragraph(principle, style="List Bullet")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Das Qualitätsmanagementsystem wird als integriertes Managementsystem (IMS) "
        "gemeinsam mit dem ISMS betrieben: gemeinsame Dokumentenlenkung, gemeinsame Audits, "
        "eine Risikobewertung für Qualität und Informationssicherheit."
    )
    return doc


def _bcm_doc(payload):
    doc = _base_doc("BCM-Notfallplan (ISO 22301)", payload)
    doc.add_heading("Schadensszenarien & Notfallmaßnahmen", level=1)
    table = doc.add_table(rows=1, cols=2)
    table.style = "Light Grid Accent 1"
    table.rows[0].cells[0].text = "Szenario"
    table.rows[0].cells[1].text = "Maßnahme"
    for scenario in payload.get("scenarios", []):
        row = table.add_row().cells
        row[0].text = scenario.get("name", "")
        row[1].text = scenario.get("measure", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Der Notfallplan baut auf der Business Impact Analyse auf und wird über die "
        "Notfallbeauftragte Rolle in der RACI-Matrix gepflegt (ISO 22301, Kap. 8.4)."
    )
    return doc


def _privacy_doc(payload):
    doc = _base_doc("Datenschutz-Verarbeitungsübersicht (ISO 27701 / DSGVO)", payload)
    doc.add_heading("Verarbeitete Datenkategorien", level=1)
    for entry in payload.get("categories", ["Kundendaten", "Mitarbeitendendaten"]):
        doc.add_paragraph(entry, style="List Bullet")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Für jede Kategorie besteht ein Verzeichnis von Verarbeitungstätigkeiten (Art. 30 DSGVO). "
        "Das Privacy-Management ist gemäß ISO 27701 in das ISMS integriert."
    )
    return doc


def _audit_doc(payload):
    doc = _base_doc("Interner Auditbericht (Auditprogramm & Differenzen)", payload)
    doc.add_heading("Geprüfte Bereiche", level=1)
    for area in payload.get("areas", []):
        doc.add_paragraph(area, style="List Bullet")
    doc.add_heading("Festgestellte Differenzen / Abweichungen", level=1)
    table = doc.add_table(rows=1, cols=3)
    table.style = "Light Grid Accent 1"
    headers = ["Bereich", "Abweichung", "Status"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    for finding in payload.get("findings", []):
        row = table.add_row().cells
        row[0].text = finding.get("area", "")
        row[1].text = finding.get("text", "")
        row[2].text = finding.get("status", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Alle Abweichungen sind mit Maßnahmen zu schließen; die Wirksamkeit wird im "
        "nächsten Audit geprüft (ISO/IEC 27001 Kap. 9.2, internes Auditprogramm)."
    )
    return doc


def _gap_doc(payload):
    doc = _base_doc("Gap-Analyse (Ist-Soll-Vergleich zur ISO/IEC 27001)", payload)
    doc.add_heading("Vorgehen", level=1)
    doc.add_paragraph(
        "Anhand der Norm-Checkliste wurde der Ist-Zustand je Kontrolle bewertet: "
        "erfüllt, teilweise erfüllt oder Lücke (fehlt). Aus jeder Lücke wurde eine "
        "Maßnahme im Maßnahmenplan abgeleitet."
    )
    doc.add_heading("Bewertung", level=1)
    table = doc.add_table(rows=1, cols=3)
    table.style = "Light Grid Accent 1"
    headers = ["Kontrolle", "Ist-Bewertung", "Maßnahme (Lücke geschlossen durch)"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    for entry in payload.get("entries", []):
        row = table.add_row().cells
        row[0].text = entry.get("name", "")
        row[1].text = entry.get("ist", "")
        row[2].text = entry.get("measure", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Die Gap-Analyse ist die Grundlage für den Maßnahmenplan und wird nach "
        "Umsetzung der Maßnahmen und vor dem Audit aktualisiert (PDCA-Zyklus)."
    )
    return doc


def _concept_doc(payload):
    doc = _base_doc("Spielkonzept: Multi-Account-ISM-RPG (Konzeption)", payload)
    doc.add_heading("Vision", level=1)
    doc.add_paragraph(
        "Ein rollenbasiertes Browser-RPG über ein integriertes Managementsystem: "
        "Mehrere Spieler-Accounts führen eine Firma – jede Rolle hat eigene Aufgaben, "
        "Akzeptanzen und Sichten. Real-Life-Consequences: Was eine Rolle freigibt, "
        "gilt für alle und ist im unveränderlichen Hash-Log nachweisbar."
    )
    doc.add_heading("Rollen", level=1)
    for role in payload.get("roles", [
        "ISM-Manager/in: ISMS aufbauen, Audits planen, Dokumente erstellen",
        "Geschäftsführung: Freigaben, RACI-Akzeptanz, Jahres-Review, Budget",
        "IT: Kennzahlen & Maßnahmen (auf Mail-Anfrage im Spiel)",
        "HR: Richtlinien, Rollen, Schulungen, Datenschutz",
        "Mitarbeitende: Awareness-Minigames (Phishing, Social Engineering)",
    ]):
        doc.add_paragraph(role, style="List Bullet")
    doc.add_heading("Live-Mechaniken", level=1)
    for mechanic in payload.get("mechanics", [
        "Akzeptanz-Inbox: RACI-Zuweisungen und Freigaben müssen von der Zielrolle bestätigt werden – Dokument aktualisiert sich automatisch.",
        "Incident-Wellen: Phishing-/BCM-Übungen treffen live alle Mitarbeitenden-Accounts.",
        "Jährliche Gaming-Runde: gemeinsame Dokumentenprüfung mit Review-Ergebnis.",
        "Unveränderliches Log: sha256-geketet, serverseitig, manipulationssicher.",
        "Achievements: Dokumentenmanagement-Engine – Fortschritt = Security-Score.",
    ]):
        doc.add_paragraph(mechanic, style="List Bullet")
    doc.add_heading("Technik (Zielbild)", level=1)
    doc.add_paragraph(
        "Browser-Client (Phaser 3, statisch via CDN/Pages) + autoritativer Spieleserver "
        "(Python/Flask) mit Accounts, Firmen-Räumen, WebSocket-Broadcast (Flask-SocketIO) "
        "und Datenbank (PostgreSQL). Jede Spielhandlung ist ein Event; das bestehende "
        "Hash-Log wird zum Event-Sourcing-Fundament ausgebaut. Details: docs/ARCHITEKTUR.md, "
        "Phasenplan: docs/ROADMAP.md."
    )
    return doc


def _protocol_doc(payload):
    doc = _base_doc("Meeting-Protokoll: Geschäftsführungs-Meeting (ISMS-Kickoff)", payload)
    doc.add_heading("Teilnehmende", level=1)
    for attendee in payload.get("attendees", ["Geschäftsführung", "ISM-Manager/in"]):
        doc.add_paragraph(attendee, style="List Bullet")
    doc.add_heading("Agenda / Präsentationspunkte", level=1)
    for slide in payload.get("slides", []):
        doc.add_paragraph(slide, style="List Number")
    doc.add_heading("Beschlüsse", level=1)
    for decision in payload.get("decisions", ["Freigabe und Budget für den ISMS-Aufbau erteilt."]):
        doc.add_paragraph(decision, style="List Bullet")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Protokoll wurde automatisch erstellt und ist Teil des unveränderlichen "
        "Spiel-Logs (Dokumentenlenkung)."
    )
    return doc


def _review_doc(payload):
    doc = _base_doc("Jahresüberprüfung – Dokumenten-Review", payload)
    doc.add_heading("Geprüfte Dokumente", level=1)
    table = doc.add_table(rows=1, cols=3)
    table.style = "Light Grid Accent 1"
    headers = ["Dokument", "Aktuell?", "Anmerkung"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    for entry in payload.get("reviews", []):
        row = table.add_row().cells
        row[0].text = entry.get("name", "")
        row[1].text = entry.get("ok", "")
        row[2].text = entry.get("note", "")
    doc.add_paragraph("")
    doc.add_paragraph(
        "Die jährliche Überprüfung prüft Aktualität, Zugriffszeiten (RTO aus der BIA) "
        "und Wiederherstellbarkeit (Backups/USV). Ergebnis ist dokumentenpflichtig "
        "(ISO/IEC 27001 Kap. 9.3 – Management Review)."
    )
    return doc


def _kpi_doc(payload):
    doc = _base_doc("KPI-Report Informationssicherheit", payload)
    doc.add_heading("Kennzahlen", level=1)
    table = doc.add_table(rows=1, cols=3)
    table.style = "Light Grid Accent 1"
    headers = ["KPI", "Ziel", "Ist"]
    for i, header in enumerate(headers):
        table.rows[0].cells[i].text = header
    kpis = payload.get("kpis", [
        {"name": "Schulungsteilnahme", "target": "95 %", "actual": "–"},
        {"name": "Gemeldete Vorfälle", "target": "alle gemeldet", "actual": "–"},
        {"name": "Abgeschlossene Lieferantenbögen", "target": "100 %", "actual": "–"},
    ])
    for kpi in kpis:
        row = table.add_row().cells
        row[0].text = kpi.get("name", "")
        row[1].text = kpi.get("target", "")
        row[2].text = kpi.get("actual", "")
    measures = payload.get("measures")
    if measures:
        doc.add_heading("Umgesetzte Maßnahmen (Action-Items)", level=1)
        for m in measures:
            doc.add_paragraph(m, style="List Bullet")
    return doc


GENERATORS = {
    "policy": ("Informationssicherheits-Richtlinie.docx", _policy_doc),
    "supplier": ("Lieferantenbogen.docx", _supplier_doc),
    "physical": ("Physische-Sicherheits-Checkliste.docx", _physical_doc),
    "visitor": ("Besucher-Protokoll.docx", _visitor_doc),
    "bia": ("Business-Impact-Analyse.docx", _bia_doc),
    "soa": ("Statement-of-Applicability.docx", _soa_doc),
    "roles": ("Rollenkonzept.docx", _roles_doc),
    "raci": ("RACI-Matrix.docx", _raci_doc),
    "access": ("Zugriffsrichtlinie.docx", _access_doc),
    "qmanual": ("QM-Handbuch.docx", _qmanual_doc),
    "bcm": ("BCM-Notfallplan.docx", _bcm_doc),
    "privacy": ("Datenschutz-Verarbeitungsuebersicht.docx", _privacy_doc),
    "gap": ("Gap-Analyse.docx", _gap_doc),
    "protocol": ("Meeting-Protokoll.docx", _protocol_doc),
    "concept": ("Spielkonzept-Multi-Account.docx", _concept_doc),
    "review": ("Jahresueberpruefung.docx", _review_doc),
    "audit": ("Auditbericht.docx", _audit_doc),
    "kpi": ("KPI-Report.docx", _kpi_doc),
}


def _generate(doc_type, payload):
    filename, generator = GENERATORS[doc_type]
    doc = generator(payload or {})
    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return filename, buffer


@app.route("/")
def index():
    return send_from_directory("static", "index.html")


@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("static", path)


@app.route("/api/documents/<doc_type>", methods=["POST"])
def download_document(doc_type):
    if doc_type not in GENERATORS:
        return jsonify({"error": "unknown document type"}), 404
    payload = request.get_json(silent=True) or {}
    filename, buffer = _generate(doc_type, payload)
    return send_file(
        buffer,
        as_attachment=True,
        download_name=filename,
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@app.route("/api/mail/send", methods=["POST"])
def send_mail():
    body = request.get_json(silent=True) or {}
    doc_type = body.get("docType", "")
    if doc_type not in GENERATORS:
        return jsonify({"error": "unknown document type"}), 404
    filename, buffer = _generate(doc_type, body.get("payload", {}))
    filepath = os.path.join(DOCS_DIR, filename)
    with open(filepath, "wb") as handle:
        handle.write(buffer.read())
    return jsonify({
        "message": f"Dokument '{filename}' wurde an {body.get('recipient', 'ism@muster-gmbh.example')} versendet.",
        "attachment": filename,
    })


@app.route("/api/mail/ask", methods=["POST"])
def ask_mail():
    """Anfrage an die IT: KPI-/Incident-Zahlen werden als Mail-Antwort erzeugt."""
    body = request.get_json(silent=True) or {}
    size = body.get("size", "mittel")
    data = {
        "klein": {"schulung": "72 %", "incidents": 2, "incidentsClosed": 2, "suppliers": "5 von 12"},
        "mittel": {"schulung": "78 %", "incidents": 3, "incidentsClosed": 2, "suppliers": "8 von 18"},
        "gross": {"schulung": "84 %", "incidents": 5, "incidentsClosed": 4, "suppliers": "15 von 24"},
    }.get(size, {"schulung": "78 %", "incidents": 3, "incidentsClosed": 2, "suppliers": "8 von 18"})
    text = (
        "Hallo ISM,\n\n"
        f"hier die Kennzahlen des letzten Monats:\n"
        f"- Schulungsteilnahme: {data['schulung']}\n"
        f"- Gemeldete Vorfälle: {data['incidents']} (davon abgeschlossen: {data['incidentsClosed']})\n"
        f"- Abgeschlossene Lieferantenbögen: {data['suppliers']}\n\n"
        "Ein Vorfall war ein Phishing-Versuch (Mail mit Rechnungsanhang) – "
        "gemeldet und bereinigt.\n\nViele Grüße, Ihre IT"
    )
    reply = {
        "id": f"reply_{abs(hash(text))}",
        "from": "it-leitung@" + (body.get("companySlug") or "muster-gmbh") + ".example",
        "subject": "AW: Kennzahlen & Vorfälle des letzten Monats",
        "text": text,
        "values": data,
    }
    with open(os.path.join(DOCS_DIR, reply["id"] + ".json"), "w", encoding="utf-8") as handle:
        json.dump(reply, handle, ensure_ascii=False)
    return jsonify({"message": "Anfrage an die IT-Leitung gesendet. Die Antwort liegt in Ihrem Postfach.", "reply": reply})


@app.route("/api/mail/replies", methods=["GET"])
def mail_replies():
    replies = []
    for name in sorted(os.listdir(DOCS_DIR)):
        if name.endswith(".json"):
            with open(os.path.join(DOCS_DIR, name), encoding="utf-8") as handle:
                replies.append(json.load(handle))
    return jsonify({"replies": replies})


@app.route("/api/mail/inbox", methods=["GET"])
def inbox():
    messages = []
    for name in sorted(os.listdir(DOCS_DIR)):
        if name.endswith(".docx"):
            messages.append({"attachment": name})
        elif name.endswith(".json"):
            with open(os.path.join(DOCS_DIR, name), encoding="utf-8") as handle:
                r = json.load(handle)
                messages.append({"from": r.get("from"), "subject": r.get("subject"), "text": r.get("text")})
    return jsonify({"messages": messages})


def _read_log():
    entries = []
    if not os.path.exists(LOG_FILE):
        return entries
    with open(LOG_FILE, encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if line:
                try:
                    entries.append(json.loads(line))
                except json.JSONDecodeError:
                    pass
    return entries


@app.route("/api/log/append", methods=["POST"])
def log_append():
    """Unveränderbares Spiel-Log: append-only, hash-geketted (sha256 über Eintrag + Vorgänger-Hash)."""
    body = request.get_json(silent=True) or {}
    entries = _read_log()
    prev_hash = entries[-1]["hash"] if entries else "GENESIS"
    entry = {
        "id": len(entries) + 1,
        "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "actor": body.get("actor", "unbekannt"),
        "role": body.get("role", "unbekannt"),
        "event": body.get("event", ""),
        "details": body.get("details", ""),
    }
    entry_hash = hashlib.sha256((prev_hash + json.dumps(entry, ensure_ascii=False, sort_keys=True)).encode("utf-8")).hexdigest()
    entry["hash"] = entry_hash
    entry["prevHash"] = prev_hash
    with open(LOG_FILE, "a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return jsonify(entry)


@app.route("/api/log", methods=["GET"])
def log_get():
    entries = _read_log()
    valid = True
    prev = "GENESIS"
    for entry in entries:
        check = {k: v for k, v in entry.items() if k not in ("hash", "prevHash")}
        expected = hashlib.sha256((prev + json.dumps(check, ensure_ascii=False, sort_keys=True)).encode("utf-8")).hexdigest()
        if entry.get("prevHash") != prev or entry.get("hash") != expected:
            valid = False
            break
        prev = entry["hash"]
    return jsonify({"entries": entries, "chainValid": valid})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000)
