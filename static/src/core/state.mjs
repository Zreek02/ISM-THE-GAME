/* ISM – THE GAME: Spielzustand, Definitionen, Save/Load */
export const SAVE_KEY = "ism_save_v6";
export const TILE_SIZE = 32;

export const DEFAULT_FLAGS = {
  management: false, visitor: false, norms: false, gap: false,
  hr: false, roles: false, raci: false,
  access: false, it: false, supplier: false, soa: false, physical: false,
  bia: false, kpi: false, qm: false, bcm: false, privacy: false,
  audit: false, cert2: false, review: false,
};

export const CHARACTERS = [
  {
    id: "mara",
    emoji: "👩‍💼",
    art: "assets/mara-sheet.png",
    name: "Mara Weber – ISM-Managerin",
    desc: "Externe Auditorin mit ISO-27001-Zertifizierung. Denkt in Prozessen, Richtlinien und Nachvollziehbarkeit.",
    skills: [
      { name: "Struktur & Dokumentation", desc: "Checklisten, SoA, RACI und Rollenkonzept geben +50 % XP" },
      { name: "Empathie", desc: "Zusätzliche Überzeugungs-Option beim Management" },
    ],
  },
  {
    id: "ben",
    emoji: "🧑‍💻",
    art: "assets/ben-sheet.png",
    name: "Ben Novak – ISM-Manager",
    desc: "Gelernter IT-Security-Engineer. Kennt Switches, Racks und Firewalls aus dem Eff-Eff.",
    skills: [
      { name: "Technik-Affinität", desc: "Werkstatt-Maßnahmen und Serverraum-Checks geben +50 % XP" },
      { name: "Analytisch", desc: "Im IT-Quiz wird ein Fehler pro Durchlauf verziehen" },
    ],
  },
];

export const SIZES = {
  klein: { label: "Klein (< 50 MA)", kpiTargetSchulung: "80 %", scope: "ein Standort, alle Kernprozesse" },
  mittel: { label: "Mittel (50–250 MA)", kpiTargetSchulung: "90 %", scope: "Hauptsitz und Außendienst" },
  gross: { label: "Groß (> 250 MA)", kpiTargetSchulung: "95 %", scope: "alle Standorte inkl. Tochtergesellschaften" },
};

export const INDUSTRIES = {
  fertigung: { label: "Fertigung / Produktion", extra: "Produktionsanlagen (OT) im Scope – Anlagensicherheit" },
  software: { label: "Software / IT-Dienstleistung", extra: "Entwicklung und Cloud-Betrieb im Scope – SDLC & Cloud-Controls" },
  gesundheit: { label: "Gesundheitswesen", extra: "Patientendaten im Scope – besondere Datenabtrennung" },
};

/* Annex-A-Kontrollen für die SoA */
export const SOA_CONTROLS = [
  { key: "a51", name: "A.5.1 – Richtlinien für Informationssicherheit", required: () => true },
  { key: "a59", name: "A.5.9 – Schutz von Vermögenswerten", required: () => true },
  { key: "a63", name: "A.6.3 – Awareness & Schulungen", required: () => true },
  { key: "a72", name: "A.7.1/A.7.2 – Physische Zutrittskontrolle", required: () => true },
  { key: "a74", name: "A.7.4 – Überwachung von Umgebungen (Video)", required: () => false },
  { key: "a88", name: "A.8.8 – Management technischer Schwachstellen", required: () => true },
  { key: "a816", name: "A.8.16 – Datenlecks-Management", required: () => true },
  { key: "a824", name: "A.8.24 – Einsatz von Kryptografie", required: () => true },
  { key: "branch", name: "Branchenkontrolle (siehe Scope)", required: () => true, branch: true },
  { key: "a524", name: "A.5.24–A.5.28 – Incident Management & Kommunikation", required: (c) => c.size !== "klein" },
];

/* Action-Items: grants = Flag, ab der man das Item besitzt; req = Flags zum Verbauen */
export const ALL_ITEMS = [
  { id: "wlan", emoji: "📶", name: "WLAN-Segmentierung (Gast-Netz/VLAN)", grants: "it", req: ["access"], desc: "Trennt Gast- und Firmennetz. Braucht erst die Zugriffsrichtlinie." },
  { id: "2fa", emoji: "🔐", name: "2FA für alle Accounts", grants: "it", req: ["raci"], desc: "Zwei-Faktor-Schutz rollenbasiert eingeführt. Braucht die RACI-Matrix." },
  { id: "vuln", emoji: "🐞", name: "Schwachstellen-Management", grants: "it", req: ["it"], desc: "Regelmäßiges Scannen und Patchen nach A.8.8." },
  { id: "shredder", emoji: "🗑️", name: "DIN-66399-Aktenvernichtung", grants: "dumpster", req: [], desc: "Geschützte Papierentsorgung inkl. Container-Service." },
  { id: "awareness", emoji: "🎓", name: "Awareness-Training-Kit", grants: "management", req: [], desc: "Materialien für Schulungen und Onboarding." },
  { id: "badges", emoji: "🪪", name: "Besucher-Badge-System", grants: "visitor", req: [], desc: "Tagesbadges mit Protokollierung am Empfang." },
  { id: "av", emoji: "📜", name: "AV-Vertrags-Vorlage (Art. 28 DSGVO)", grants: "supplier", req: [], desc: "Standardvertrag für Lieferanten-Datenverarbeitung." },
  { id: "drp", emoji: "🚨", name: "Notfallhandbuch-Vorlage", grants: "physical", req: ["bia"], desc: "Incident-Response- und Notfallpläne. Braucht die BIA." },
];

/* Audit-Bereiche für den Map Manager + deterministische Differenzen je Bereich */
export const AUDIT_AREAS = [
  { id: "outside", name: "Außenbereich & Gebäudehülle", finding: { text: "Mülltonne mit Papierabfall steht außerhalb des kontrollierten Bereichs – Vernichtungsnachweis (DIN 66399) fehlt.", requires: "shredder", reqLabel: "Action-Item 'DIN-66399-Aktenvernichtung' verbauen" } },
  { id: "lobby", name: "Foyer / Besucherlenkung", finding: { text: "Besucherbadges: Rückgabeprotokoll für 2 Besucher lückenhaft.", requires: "badges", reqLabel: "Action-Item 'Besucher-Badge-System' verbauen" } },
  { id: "floor1", name: "Management, HR & Rollen", finding: { text: "Richtlinie: Passwort-Regel wird in der Praxis nicht durchgesetzt (Stichprobe ergab 12-Zeichen-Grenze ungeprüft).", requires: "2fa", reqLabel: "Action-Item '2FA für alle Accounts' verbauen" } },
  { id: "floor2", name: "IT, Einkauf & ISMS-Ablage", finding: { text: "Schwachstellen-Management: Patch-Stand einiger Systeme nicht nachweisbar dokumentiert.", requires: "vuln", reqLabel: "Action-Item 'Schwachstellen-Management' verbauen" } },
  { id: "serverroom", name: "Serverraum (physische Sicherheit)", finding: { text: "Zutrittsprotokoll: Der Wartungstechniker von Tag 1 wurde ohne Nachregistrierung geführt.", requires: null, reqLabel: "Zutrittsprotokoll nachtragen (Maßnahme umsetzen)" } },
];

export const DOC_DEFS = {
  policy: { name: "Informationssicherheits-Richtlinie", file: "Informationssicherheits-Richtlinie.docx" },
  supplier: { name: "Lieferantenbogen", file: "Lieferantenbogen.docx" },
  physical: { name: "Physische Sicherheits-Checkliste", file: "Physische-Sicherheits-Checkliste.docx" },
  visitor: { name: "Besucher-Protokoll", file: "Besucher-Protokoll.docx" },
  soa: { name: "Statement of Applicability", file: "Statement-of-Applicability.docx" },
  roles: { name: "Rollenkonzept", file: "Rollenkonzept.docx" },
  raci: { name: "RACI-Matrix", file: "RACI-Matrix.docx" },
  access: { name: "Zugriffsrichtlinie", file: "Zugriffsrichtlinie.docx" },
  qmanual: { name: "QM-Handbuch (ISO 9001)", file: "QM-Handbuch.docx" },
  bcm: { name: "BCM-Notfallplan (ISO 22301)", file: "BCM-Notfallplan.docx" },
  privacy: { name: "Datenschutz-Verarbeitungsübersicht", file: "Datenschutz-Verarbeitungsuebersicht.docx" },
  gap: { name: "Gap-Analyse (Ist-Soll)", file: "Gap-Analyse.docx" },
  concept: { name: "Spielkonzept Multi-Account", file: "Spielkonzept-Multi-Account.docx" },
  audit: { name: "Interner Auditbericht", file: "Auditbericht.docx" },
  bia: { name: "Business Impact Analyse", file: "Business-Impact-Analyse.docx" },
  kpi: { name: "KPI-Report", file: "KPI-Report.docx" },
};

/* Einfacher Event-Bus für UI-Aktualisierungen */
export const bus = {
  listeners: {},
  on(event, fn) { (this.listeners[event] = this.listeners[event] || []).push(fn); },
  emit(event, data) { (this.listeners[event] || []).forEach((fn) => fn(data)); },
};

export const ACHIEVEMENTS = [
  { id: "kickoff", name: "🚀 Kickoff", desc: "Freigabe beim Management erteilt", check: (st) => st.flags.management },
  { id: "normen", name: "📚 Normen-Kenner", desc: "Norm-Kataloge besorgt", check: (st) => st.flags.norms },
  { id: "gap", name: "📊 Lücken-Finder", desc: "Gap-Analyse erstellt", check: (st) => st.flags.gap },
  { id: "struktur", name: "🧭 Strukturkopf", desc: "Rollenkonzept + RACI-Matrix stehen", check: (st) => st.flags.roles && st.flags.raci },
  { id: "checklisten", name: "✅ Checklisten-Meister", desc: "6 Checklisten-Quests abgeschlossen (HR, SoA, Lieferanten, Serverraum, Besucher, BIA)", check: (st) => ["hr", "soa", "supplier", "physical", "visitor", "bia"].every((f) => st.flags[f]) },
  { id: "dokumente", name: "📄 Dokumenten-Maschine", desc: "10 Dokumente erstellt", check: (st) => st.docs.length >= 10 },
  { id: "massnahmen", name: "🛠️ Maßnahmen-Vollstrecker", desc: "Alle Action-Items verbaut", check: (st) => ALL_ITEMS.every((i) => st.deployed[i.id]) },
  { id: "awareness", name: "🎣 Phishing-Detektor", desc: "Phishing-Simulation als Mitarbeiter bestanden", check: (st) => st.minigames.phishing >= 2 },
  { id: "freigabe", name: "🤝 Doppelt geprüft", desc: "Richtlinie von der Geschäftsführungs-Rolle freigegeben", check: (st) => st.approvals.policy },
  { id: "raci-ok", name: "🧾 Rolle akzeptiert", desc: "RACI-Rollen von der Geschäftsführung akzeptiert", check: (st) => st.approvals.raci },
  { id: "audit", name: "🔍 Auditor/in", desc: "Internes Audit abgeschlossen, alle Differenzen geschlossen", check: (st) => st.flags.audit },
  { id: "review", name: "📅 Jahresrunde", desc: "Jährliche Dokumentenüberprüfung durchgeführt", check: (st) => st.flags.review },
  { id: "integrator", name: "🏗️ Norm-Integrator", desc: "Alle 4 Normen integriert (ISM + QM + BCM + Privacy)", check: (st) => st.flags.qm && st.flags.bcm && st.flags.privacy },
  { id: "zertifiziert", name: "🏆 Zertifiziert", desc: "Externe Zertifizierung bestanden (Level 2)", check: (st) => st.flags.cert2 },
];

export const state = {
  char: null,
  company: null,
  xp: 0,
  role: "ism",
  achievements: [],
  approvals: { policy: false, raci: false },
  minigames: { phishing: 0 },
  localLog: [],
  flags: { ...DEFAULT_FLAGS, dumpster: false },
  norms: { ism: true, qm: false, bcm: false, privacy: false },
  deployed: {},
  storage: {},
  findings: [],
  auditAreas: [],
  docs: [],
  localReplies: [],
  kpiData: null,
  map: "outside",
  px: 0,
  py: 0,
};

export function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) { /* localStorage evtl. nicht verfügbar */ }
}

export function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
}

export function addXp(amount) {
  state.xp += amount;
  bus.emit("xp", state.xp);
  save();
}

/* Skill-Multiplikatoren: Mara (+50 % auf Check/Doku), Ben (+50 % auf Technik) */
export function xpFor(tag, base) {
  const mara = state.char && state.char.id === "mara";
  const ben = state.char && state.char.id === "ben";
  const mult = (tag === "check" && mara) || (tag === "tech" && ben) ? 1.5 : 1;
  const amount = Math.round(base * mult);
  bus.emit("xp-bonus", { amount, base, skill: state.char && state.char.skills[0].name, active: mult > 1 });
  addXp(amount);
  return amount;
}

/* Unveränderbares Spiel-Log (hash-geketted im Backend, lokal im Demo-Modus) */
export async function appendLog(event, details) {
  const entry = {
    actor: state.char ? state.char.name : "System",
    role: state.role || "ism",
    event,
    details: details || "",
  };
  try {
    const resp = await fetch("/api/log/append", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    if (!resp.ok) throw new Error();
    const saved = await resp.json();
    state.localLog.push({ ...entry, ts: saved.ts, hash: saved.hash, id: saved.id });
  } catch (e) {
    state.localLog.push({ ...entry, ts: new Date().toISOString(), hash: "demo-ungekettet", id: state.localLog.length + 1 });
  }
  bus.emit("log", entry);
}

export function checkAchievements() {
  ACHIEVEMENTS.forEach((a) => {
    if (!state.achievements.includes(a.id) && a.check(state)) {
      state.achievements.push(a.id);
      state.xp += 20;
      bus.emit("achievement", a);
      appendLog("Achievement freigeschaltet", `${a.name}: ${a.desc}`);
    }
  });
  bus.emit("xp", state.xp);
  save();
}

export function registerDoc(type, payload) {
  if (!state.docs.find((d) => d.type === type)) {
    if (state.company) payload.company = state.company.name;
    state.docs.push({ type, payload });
    bus.emit("doc", type);
    save();
  }
}

export function updateDoc(type, payload) {
  const doc = state.docs.find((d) => d.type === type);
  if (doc) {
    Object.assign(doc.payload, payload);
  } else if (state.company) {
    payload.company = state.company.name;
    state.docs.push({ type, payload });
  }
  save();
}
