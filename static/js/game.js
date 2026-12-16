/* ISM – THE GAME – Hauptlogik */
const SAVE_KEY = "ism_save_v4";
const TILE_SIZE = 32;

const DEFAULT_FLAGS = { management: false, visitor: false, hr: false, roles: false, raci: false, access: false, it: false, supplier: false, soa: false, physical: false, bia: false, kpi: false, qm: false, bcm: false, privacy: false, audit: false, cert2: false };

const state = {
  char: null,
  company: null,
  xp: 0,
  flags: { ...DEFAULT_FLAGS, dumpster: false },
  norms: { ism: true, qm: false, bcm: false, privacy: false },
  deployed: {}, // action-item id -> true
  storage: {}, // mapId -> [{type, note}]
  findings: [], // Audit-Differenzen
  auditAreas: [], // geprüfte Bereiche
  docs: [], // [{type, payload}]
  localReplies: [], // Demo-Modus: simulierte Mail-Antworten
  kpiData: null,
  map: "outside",
  px: 0,
  py: 0,
};

const CHARACTERS = [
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

const SIZES = {
  klein: { label: "Klein (< 50 MA)", kpiTargetSchulung: "80 %", scope: "ein Standort, alle Kernprozesse" },
  mittel: { label: "Mittel (50–250 MA)", kpiTargetSchulung: "90 %", scope: "Hauptsitz und Außendienst" },
  gross: { label: "Groß (> 250 MA)", kpiTargetSchulung: "95 %", scope: "alle Standorte inkl. Tochtergesellschaften" },
};

const INDUSTRIES = {
  fertigung: { label: "Fertigung / Produktion", extra: "Produktionsanlagen (OT) im Scope – Anlagensicherheit" },
  software: { label: "Software / IT-Dienstleistung", extra: "Entwicklung und Cloud-Betrieb im Scope – SDLC & Cloud-Controls" },
  gesundheit: { label: "Gesundheitswesen", extra: "Patientendaten im Scope – besondere Datenabtrennung" },
};

/* Annex-A-Kontrollen für die SoA; required: company => boolean */
const SOA_CONTROLS = [
  { key: "a51", name: "A.5.1 – Richtlinien für Informationssicherheit", required: () => true, always: true },
  { key: "a59", name: "A.5.9 – Schutz von Vermögenswerten", required: () => true, always: true },
  { key: "a63", name: "A.6.3 – Awareness & Schulungen", required: () => true, always: true },
  { key: "a72", name: "A.7.1/A.7.2 – Physische Zutrittskontrolle", required: () => true, always: true },
  { key: "a74", name: "A.7.4 – Überwachung von Umgebungen (Video)", required: () => false, always: false },
  { key: "a88", name: "A.8.8 – Management technischer Schwachstellen", required: () => true, always: true },
  { key: "a816", name: "A.8.16 – Datenlecks-Management", required: () => true, always: true },
  { key: "a824", name: "A.8.24 – Einsatz von Kryptografie", required: () => true, always: true },
  { key: "branch", name: "Branchenkontrolle (siehe Scope)", required: () => true, always: false, branch: true },
  { key: "a524", name: "A.5.24–A.5.28 – Incident Management & Kommunikation", required: (c) => c.size !== "klein", always: false },
];

/* Action-Items: grants = Flag, ab der man das Item besitzt; req = Flags, die zum Verbauen nötig sind */
const ALL_ITEMS = [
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
const AUDIT_AREAS = [
  { id: "outside", name: "Außenbereich & Gebäudehülle", finding: { text: "Mülltonne mit Papierabfall steht außerhalb des kontrollierten Bereichs – Vernichtungsnachweis (DIN 66399) fehlt.", requires: "shredder", reqLabel: "Action-Item 'DIN-66399-Aktenvernichtung' verbauen" } },
  { id: "lobby", name: "Foyer / Besucherlenkung", finding: { text: "Besucherbadges: Rückgabeprotokoll für 2 Besucher lückenhaft.", requires: "badges", reqLabel: "Action-Item 'Besucher-Badge-System' verbauen" } },
  { id: "floor1", name: "Management, HR & Rollen", finding: { text: "Richtlinie: Passwort-Regel wird in der Praxis nicht durchgesetzt (Stichprobe ergab 12-Zeichen-Grenze ungeprüft).", requires: "2fa", reqLabel: "Action-Item '2FA für alle Accounts' verbauen" } },
  { id: "floor2", name: "IT, Einkauf & ISMS-Ablage", finding: { text: "Schwachstellen-Management: Patch-Stand einiger Systeme nicht nachweisbar dokumentiert.", requires: "vuln", reqLabel: "Action-Item 'Schwachstellen-Management' verbauen" } },
  { id: "serverroom", name: "Serverraum (physische Sicherheit)", finding: { text: "Zutrittsprotokoll: Der Wartungstechniker von Tag 1 wurde ohne Nachregistrierung geführt.", requires: null, reqLabel: "Zutrittsprotokoll nachtragen (Maßnahme umsetzen)" } },
];

const DOC_DEFS = {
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
  audit: { name: "Interner Auditbericht", file: "Auditbericht.docx" },
  bia: { name: "Business Impact Analyse", file: "Business-Impact-Analyse.docx" },
  kpi: { name: "KPI-Report", file: "KPI-Report.docx" },
};

const $ = (id) => document.getElementById(id);
const screens = ["screen-title", "screen-char", "screen-scope", "screen-game", "screen-inventory", "screen-audit", "screen-docs", "screen-inbox"];
let currentScreen = "screen-title";
let backendOnline = null; // null = unbekannt, true/false nach Check

function show(screenId) {
  screens.forEach((s) => $(s).classList.add("hidden"));
  $(screenId).classList.remove("hidden");
  currentScreen = screenId;
  $("hud").classList.toggle("hidden", screenId === "screen-title" || screenId === "screen-char" || screenId === "screen-scope");
  if (screenId === "screen-game") renderQuestLog();
}

function toast(msg, isError) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.toggle("error", !!isError);
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 3500);
}

function addXp(amount) {
  state.xp += amount;
  $("hud-xp").textContent = `XP: ${state.xp}`;
  save();
}

/* Skill-Multiplikatoren: Mara (+50 % auf Check/Doku), Ben (+50 % auf Technik) */
function xpFor(tag, base) {
  const mara = state.char && state.char.id === "mara";
  const ben = state.char && state.char.id === "ben";
  const mult = (tag === "check" && mara) || (tag === "tech" && ben) ? 1.5 : 1;
  const amount = Math.round(base * mult);
  if (mult > 1) toast(`✨ Skill-Bonus ${state.char.skills[0].name}: +${amount - base} XP`);
  addXp(amount);
}

function registerDoc(type, payload) {
  if (!state.docs.find((d) => d.type === type)) {
    if (state.company) payload.company = state.company.name;
    state.docs.push({ type, payload });
    toast(`📄 Neues Dokument erstellt: ${DOC_DEFS[type].name}`);
    save();
  }
}

function updateDoc(type, payload) {
  const doc = state.docs.find((d) => d.type === type);
  if (doc) {
    Object.assign(doc.payload, payload);
  } else if (state.company) {
    payload.company = state.company.name;
    state.docs.push({ type, payload });
  }
  save();
}

/* ---------------- Save / Load ---------------- */
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) { /* localStorage evtl. nicht verfügbar */ }
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
}

/* ---------------- Titel, Charakter, Scope ---------------- */
$("btn-start").addEventListener("click", () => {
  if (loadSave() && !confirm("Es existiert ein Spielstand. Wirklich neu starten?")) return;
  renderCharSelect();
  show("screen-char");
});
$("btn-continue").addEventListener("click", () => {
  const s = loadSave();
  if (!s) return;
  Object.assign(state, s);
  startGame(state.map, state.px, state.py);
});

const existing = loadSave();
if (existing && existing.char) $("btn-continue").style.display = "";

function renderCharSelect() {
  const list = $("char-list");
  list.innerHTML = "";
  CHARACTERS.forEach((c) => {
    const card = document.createElement("div");
    card.className = "char-card";
    card.innerHTML = `<img class="char-img" src="${c.art}" alt="${c.name}"><h3>${c.emoji} ${c.name}</h3><p>${c.desc}</p>`
      + c.skills.map((s) => `<p><strong>✨ ${s.name}:</strong> ${s.desc}</p>`).join("");
    card.addEventListener("click", () => {
      state.char = c;
      show("screen-scope");
    });
    list.appendChild(card);
  });
}

$("btn-scope-confirm").addEventListener("click", () => {
  const name = $("company-name").value.trim() || "Muster GmbH";
  const industry = $("company-industry").value;
  const size = $("company-size").value;
  state.company = { name, industry, size };
  state.xp = 0;
  state.flags = { ...DEFAULT_FLAGS, dumpster: false };
  state.norms = { ism: true, qm: $("norm-qm").checked, bcm: $("norm-bcm").checked, privacy: $("norm-privacy").checked };
  state.deployed = {};
  state.storage = {};
  state.findings = [];
  state.auditAreas = [];
  state.docs = [];
  state.localReplies = [];
  state.kpiData = null;
  const normCount = 1 + (state.norms.qm ? 1 : 0) + (state.norms.bcm ? 1 : 0) + (state.norms.privacy ? 1 : 0);
  toast(`Willkommen bei ${name}! Branche: ${INDUSTRIES[industry].label}, Größe: ${SIZES[size].label} – Integriertes Management mit ${normCount} Norm${normCount > 1 ? "en" : ""}: schwieriger, aber mehr Wert.`);
  const spawn = findSpawn("outside");
  startGame("outside", spawn.x, spawn.y);
});

function findSpawn(mapId) {
  const map = world[mapId];
  for (let y = 0; y < map.h; y++) {
    const x = map.rows[y].indexOf("@");
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}

function startGame(mapId, px, py) {
  $("hud-name").textContent = state.char.emoji + " " + state.char.name.split(" – ")[0];
  $("hud-role").textContent = `ISM bei ${state.company.name}`;
  $("hud-xp").textContent = `XP: ${state.xp}`;
  show("screen-game");
  const map = world[mapId];
  if (typeof px === "number" && typeof py === "number" && px > map.w * TILE_SIZE) {
    setMap(mapId, px, py);
  } else {
    setMap(mapId, px, py, true);
  }
  checkBackend();
  save();
}

/* ---------------- Backend / Demo-Modus ---------------- */
async function checkBackend() {
  if (backendOnline !== null) return backendOnline;
  try {
    const resp = await fetch("/api/mail/inbox");
    backendOnline = resp.ok;
  } catch (e) {
    backendOnline = false;
  }
  if (!backendOnline) toast("Demo-Modus: ohne Backend sind Downloads und Mail simuliert.", true);
  return backendOnline;
}

function demoKpiReply() {
  return {
    from: `it-leitung@${(state.company.name || "muster").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.example`,
    subject: "AW: Kennzahlen & Vorfälle des letzten Monats (Demo)",
    text: "Demo-Antwort der IT mit Kennzahlen des letzten Monats.",
    values: { schulung: "78 %", incidents: 3, incidentsClosed: 2, suppliers: "8 von 18" },
  };
}

/* ---------------- Bewegung & Rendering ---------------- */
const canvas = $("game-canvas");
const ctx = canvas.getContext("2d");
const keys = {};
let paused = false;
let doorCooldown = 0;
const PLAYER_SIZE = 20;
const SPEED = 140;

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true;
  if (e.key === "Escape") closeOverlay();
  if (e.key.toLowerCase() === "e" && !paused && currentScreen === "screen-game") tryInteract();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

function setMap(mapId, px, py, tileCoords) {
  const map = world[mapId];
  canvas.width = map.w * TILE_SIZE;
  canvas.height = map.h * TILE_SIZE;
  state.map = mapId;
  if (tileCoords) {
    state.px = px * TILE_SIZE + TILE_SIZE / 2;
    state.py = py * TILE_SIZE + TILE_SIZE / 2;
  } else {
    state.px = px;
    state.py = py;
  }
  doorCooldown = 0.5;
  $("hud-map").textContent = "📍 " + map.name;
  save();
}

function solidAt(map, x, y) {
  return tileAt(map, x, y).solid;
}

function canMove(map, nx, ny) {
  const half = PLAYER_SIZE / 2;
  const corners = [
    [nx - half, ny - half], [nx + half, ny - half],
    [nx - half, ny + half], [nx + half, ny + half],
  ];
  return corners.every(([cx, cy]) => !solidAt(map, Math.floor(cx / TILE_SIZE), Math.floor(cy / TILE_SIZE)));
}

function charUnder(map, x, y) {
  return map.rows[Math.floor(y / TILE_SIZE)][Math.floor(x / TILE_SIZE)];
}

function update(dt) {
  if (paused || currentScreen !== "screen-game") return;
  const map = world[state.map];
  let dx = 0, dy = 0;
  if (keys["arrowleft"] || keys["a"]) dx -= 1;
  if (keys["arrowright"] || keys["d"]) dx += 1;
  if (keys["arrowup"] || keys["w"]) dy -= 1;
  if (keys["arrowdown"] || keys["s"]) dy += 1;
  if (dx && dy) { dx *= 0.707; dy *= 0.707; }

  const nx = state.px + dx * SPEED * dt;
  const ny = state.py + dy * SPEED * dt;
  if (canMove(map, nx, state.py)) state.px = nx;
  if (canMove(map, state.px, ny)) state.py = ny;

  doorCooldown = Math.max(0, doorCooldown - dt);

  const ch = charUnder(map, state.px, state.py);
  const doorTarget = DOORS[state.map] && DOORS[state.map][ch];
  if (doorTarget && doorCooldown === 0) {
    const back = world[doorTarget];
    const backChar = Object.entries(DOORS[doorTarget]).find(([, tgt]) => tgt === state.map);
    if (backChar) {
      outer:
      for (let y = 0; y < back.h; y++) {
        for (let x = 0; x < back.w; x++) {
          if (back.rows[y][x] === backChar[0]) {
            const spots = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]];
            const spot = spots.find(([sx, sy]) => !solidAt(back, sx, sy));
            if (spot) { setMap(doorTarget, spot[0], spot[1], true); return; }
            break outer;
          }
        }
      }
    }
    const spawn = findSpawn(doorTarget);
    setMap(doorTarget, spawn.x, spawn.y, true);
  }

  const near = nearestEntity();
  $("interact-hint").classList.toggle("hidden", !near);
  if (near) $("interact-hint").textContent = `E – ${near.label}`;
}

function nearestEntity() {
  const map = world[state.map];
  let best = null, bestDist = 48;
  for (const e of map.entities) {
    const ex = e.x * TILE_SIZE + TILE_SIZE / 2;
    const ey = e.y * TILE_SIZE + TILE_SIZE / 2;
    const dist = Math.hypot(ex - state.px, ey - state.py);
    if (dist < bestDist) { best = e; bestDist = dist; }
  }
  return best;
}

function tryInteract() {
  const e = nearestEntity();
  if (e) openOverlay(e);
}

function draw() {
  const map = world[state.map];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const ch = map.rows[y][x];
      const ent = ENTITIES[ch];
      const t = ent ? TILE[ent.bg] : (TILE[ch] || TILE["#"]);
      ctx.fillStyle = t.color;
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      if (t.rack) {
        ctx.fillStyle = "#3fb27f";
        for (let i = 0; i < 3; i++) ctx.fillRect(x * TILE_SIZE + 6 + i * 8, y * TILE_SIZE + 6, 4, 4);
        ctx.fillStyle = "#f0c674";
        for (let i = 0; i < 3; i++) ctx.fillRect(x * TILE_SIZE + 6 + i * 8, y * TILE_SIZE + 14, 4, 4);
      }
      if (t.desk) {
        ctx.fillStyle = "#5d452a";
        ctx.fillRect(x * TILE_SIZE + 4, y * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      }
      if (ch === "W") {
        ctx.fillStyle = "#7fb3d9";
        ctx.fillRect(x * TILE_SIZE + 4, y * TILE_SIZE + 8, TILE_SIZE - 8, TILE_SIZE - 20);
      }
      if (t.emoji) {
        ctx.font = `${TILE_SIZE - 6}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.emoji, x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2 + 1);
      }
    }
  }
  for (const e of map.entities) {
    ctx.font = `${TILE_SIZE - 6}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e.emoji, e.x * TILE_SIZE + TILE_SIZE / 2, e.y * TILE_SIZE + TILE_SIZE / 2 + 1);
  }
  ctx.font = "24px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(state.char ? state.char.emoji : "🧑‍💼", state.px, state.py + 1);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  if (currentScreen === "screen-game") draw();
  requestAnimationFrame(loop);
}

/* ---------------- Overlay-Dialoge ---------------- */
function openOverlay(entity) {
  paused = true;
  $("overlay-title").textContent = entity.emoji + " " + entity.label;
  const content = $("overlay-content");
  content.innerHTML = "";
  CONTENT[entity.action](content);
  $("overlay").classList.remove("hidden");
}
function closeOverlay() {
  $("overlay").classList.add("hidden");
  paused = false;
  save();
}
$("btn-overlay-close").addEventListener("click", closeOverlay);

function dialogue(content, speaker, text) {
  const div = document.createElement("div");
  div.className = "dialogue";
  div.innerHTML = `<div class="speaker">${speaker}</div><div class="text">${text}</div>`;
  content.appendChild(div);
}
function choices(content, options) {
  const box = document.createElement("div");
  box.className = "choices";
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = opt.label;
    btn.addEventListener("click", opt.action);
    box.appendChild(btn);
  });
  content.appendChild(box);
}
function done(content, text) {
  const msg = document.createElement("div");
  msg.className = "dialogue";
  msg.innerHTML = `<div class="text">✔ ${text || "Aufgabe erledigt! Fortsetzen: Esc oder ✖."}</div>`;
  content.appendChild(msg);
}

function gated(content, flag, msg) {
  if (state.flags[flag]) return false;
  if (msg) toast(msg, true);
  return true;
}

/* ---------------- Inhalte ---------------- */
const CONTENT = {
  /* --- Foyer: Besucherlenkung (physische Sicherheit) --- */
  reception(content) {
    if (state.flags.visitor) {
      dialogue(content, "🛎️ Empfang", "Alle heutigen Besucher sind protokolliert und begleitet. Danke!");
      return;
    }
    dialogue(content, "🛎️ Empfang", `Willkommen bei ${state.company.name}! Vorhin kam ein Techniker, der 'nur kurz zum Serverraum' wollte – ohne Termin. Wir brauchen ein Besucher-Protokoll. Nehmen Sie die Daten auf:`);
    const form = document.createElement("div");
    form.innerHTML = `
      <div class="form-row"><input id="vis-name" placeholder="Name des Besuchers" value="Techniker, T. Netter"></div>
      <div class="form-row"><input id="vis-company" placeholder="Firma" value="Schnell-Service GmbH"></div>
      <div class="form-row"><input id="vis-host" placeholder="Begleitung (Mitarbeitender)" value="Ich selbst"></div>
      <div class="checklist">
        <label><input type="checkbox" data-c="badge"> Besucherbadge mit Tagesgültigkeit ausgehändigt?</label>
        <label><input type="checkbox" data-c="escort"> Begleitung während des Aufenthalts geregelt?</label>
        <label><input type="checkbox" data-c="out"> Aus-/Eintrag mit Uhrzeit protokolliert?</label>
      </div>`;
    content.appendChild(form);
    choices(content, [{
      label: "📤 Besucher-Protokoll abschließen",
      action: () => {
        const checked = form.querySelectorAll("input[data-c]:checked").length;
        if (checked < 3) { toast("Das Protokoll ist unvollständig – alle 3 Punkte nötig (Zutrittskonzept!).", true); return; }
        dialogue(content, "🛎️ Empfang", "Perfekt – der Techniker wartet jetzt begleitet. Das Protokoll liegt in Ihren Dokumenten. Und: Er hatte keine Badgedatei dabei – gehen Sie später den Serverraum prüfen!");
        registerDoc("visitor", {
          visitors: [{
            name: $("vis-name").value, company: $("vis-company").value,
            host: $("vis-host").value, purpose: "Wartung Serverraum", badge: "Tagesbadge",
          }],
        });
        state.flags.visitor = true;
        xpFor("check", 60);
        toast("🎒 Action-Item erhalten: Besucher-Badge-System");
        done(content);
      },
    }]);
  },

  /* --- Außenbereich: Social Engineering --- */
  stranger(content) {
    dialogue(content, "🕶️ Unbekannte Person", "Hey! Ich bin der neue IT-Dienstleister. Mein Ausweis? Hab ich vergessen – aber Sie kennen mich doch sicher vom Telefon. Lassen Sie mich kurz rein, ich muss nur was am Server 'updaten'.");
    choices(content, [
      {
        label: "🚪 'Ohne Ausweis und Anmeldung kein Zutritt. Ich begleite Sie zum Empfang zur Registrierung.'",
        action: () => {
          dialogue(content, "🕶️ Unbekannte Person", "Registrierung? Vergessen Sie's … *geht schnell weg*");
          dialogue(content, "🧠 deine Einschätzung", "Klassischer Social-Engineering-Versuch abgewehrt. Ohne Legitimation kein Zutritt – genau richtig. Das gehört auch in die Richtlinien-Kommunikation!");
          addXp(40);
          toast("🎒 Action-Item erhalten: Awareness-Training-Kit");
          done(content);
        },
      },
      {
        label: "🔓 'Na gut, wenn Sie vom Telefon kommen, öffne ich kurz.'",
        action: () => {
          dialogue(content, "🚨 KONSEQUENZ", "Der Unbekannte verschafft sich Zutritt zum Gebäude. Stunden später fehlen dem Empfang zwei Laptops. Nicht jeder Zutritt ist dokumentiert – ein echter Sicherheitsvorfall.");
          addXp(5);
          dialogue(content, "🧠 deine Einschätzung", "Merkregel: Niemand kommt ohne Legitimation und Protokoll rein – egal wie glaubwürdig die Story klingt. Versuchen Sie es nochmal!");
        },
      },
    ]);
  },

  /* --- Außenbereich: Aktenschredder / Dumpster Diving --- */
  dumpster(content) {
    if (state.flags.dumpster) {
      dialogue(content, "🗑️ Mülltonne", "Keine Akten mehr auffindbar. Der Datenschutz ist gewahrt.");
      return;
    }
    dialogue(content, "🗑️ Mülltonne (Papier)", "Sie öffnen die Tonne am Firmenrand: Kundendaten, Gehaltslisten und ein Organigramm – ungeschreddert. Was tun?");
    choices(content, [
      {
        label: "🧯 Alles sofort bergen, vernichten lassen und eine Vernichtungsrichtlinie (DIN 66399) etablieren.",
        action: () => {
          dialogue(content, "🧠 deine Einschätzung", "Richtig: Data Disposal nach DIN 66399 – Vertraulichkeitsstufe mindestens P-4. Und das gehört als Regel in die Sicherheitsrichtlinie beim HR-Termin!");
          state.flags.dumpster = true;
          addXp(40);
          toast("🎒 Action-Item erhalten: DIN-66399-Aktenvernichtung");
          done(content);
        },
      },
      {
        label: "🙈 Die Tonne zumachen – das ist Papierkram, nicht mein Bereich.",
        action: () => {
          dialogue(content, "🚨 KONSEQUENZ", "Abends fotografiert jemand die Dokumente am Zaun. Datenpanne mit Meldepflicht. Physische Sicherheit IST Ihr Bereich.");
          addXp(5);
        },
      },
    ]);
  },

  /* --- Management --- */
  management(content) {
    if (state.flags.management) {
      dialogue(content, "👔 Geschäftsführung", "Die Freigabe ist erteilt. Vergessen Sie nicht: Scope und SoA sind das Fundament des ISMS.");
      return;
    }
    dialogue(content, "👔 Geschäftsführung", `Was kann ich für Sie tun? Bei ${state.company.name} fragt die Versicherung nach unserem Sicherheitsniveau – und nach dem Scope.`);
    const opts = [
      {
        label: "🗂️ 'Wir brauchen ein ISMS nach ISO 27001 – das senkt unser Risiko und unsere Versicherungsprämie.'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Risiko und Prämie klingt gut. Freigabe erteilt – und definieren Sie den Scope sauber. Fangen Sie beim Empfang und HR an!");
          addXp(50);
          state.flags.management = true;
          toast("🎒 Action-Item erhalten: Awareness-Training-Kit");
          done(content);
        },
      },
      {
        label: `📍 'Unser Scope: ${SIZES[state.company.size].scope}. ${INDUSTRIES[state.company.industry].extra}.'`,
        action: () => {
          dialogue(content, "👔 Geschäftsführung", `Guter Scope! ${SIZES[state.company.size].label} – damit kenne ich unsere Erwartungen. Freigabe erteilt.`);
          addXp(60);
          state.flags.management = true;
          done(content);
        },
      },
      {
        label: "⚠️ 'Hacker! Wir werden sonst jederzeit attackiert!'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Panik hilft nicht. Kommen Sie wieder mit Zahlen, Risiken und einem Scope.");
          addXp(10);
        },
      },
    ];
    if (state.char.id === "mara") {
      opts.push({
        label: "🤝 'Sie kennen mich – ich kenne jede Abteilung. Lassen Sie mich das pragmatisch angehen.'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Das glaube ich Ihnen. Freigabe erteilt – los geht's beim Empfang und bei HR!");
          addXp(50);
          state.flags.management = true;
          done(content);
        },
      });
    }
    choices(content, opts);
  },

  /* --- HR: Richtlinie --- */
  hr(content) {
    if (gated(content, "management", "Ohne Management-Freigabe kann HR nicht arbeiten.")) return;
    if (state.flags.hr && state.flags.roles && (!state.norms.privacy || state.flags.privacy)) {
      dialogue(content, "🧑‍💼 HR-Leitung", "Richtlinie, Rollenkonzept" + (state.norms.privacy ? " und Datenschutz-Übersicht" : "") + " stehen. Die Rollenzuweisung erfolgt am Organigramm (Flur unten).");
      return;
    }
    /* Stufe 3: Datenschutz-Verarbeitungsübersicht (nur bei ISO 27701) */
    if (state.flags.hr && state.flags.roles && state.norms.privacy) {
      dialogue(content, "🧑‍💼 HR-Leitung", "Sie haben ISO 27701 gewählt – also Privacy integriert! Erfassen Sie die Datenkategorien, die wir verarbeiten:");
      const pbox = document.createElement("div");
      pbox.className = "checklist";
      const cats = [
        "Kundendaten (Verträge, Rechnungen)",
        "Mitarbeitendendaten (Personalakten, Gehalt)",
        "Bewerberdaten (Bewerbungsunterlagen)",
        "Zugangsdaten & Logdaten (IT-Systeme)",
        "Besucherdaten (Protokolle vom Empfang)",
      ];
      cats.forEach((text) => {
        const label = document.createElement("label");
        const cb = document.createElement("input");
        cb.type = "checkbox";
        label.appendChild(cb);
        label.appendChild(document.createTextNode(text));
        pbox.appendChild(label);
      });
      content.appendChild(pbox);
      choices(content, [{
        label: "📤 Datenschutz-Verarbeitungsübersicht finalisieren",
        action: () => {
          const chosen = [...pbox.querySelectorAll("input:checked")].map((cb) => cb.parentElement.textContent.trim());
          if (chosen.length < 3) { toast("Mindestens 3 Datenkategorien erfassen.", true); return; }
          dialogue(content, "🧑‍💼 HR-Leitung", "Verarbeitungsübersicht dokumentiert – Basis für das Verzeichnis der Verarbeitungstätigkeiten (Art. 30 DSGVO).");
          registerDoc("privacy", { categories: chosen });
          state.flags.privacy = true;
          xpFor("check", 90);
          done(content);
        },
      }]);
      return;
    }
    if (!state.flags.hr) {
    dialogue(content, "🧑‍💼 HR-Leitung", "Eine Sicherheitsrichtlinie? Gut – aber die Regeln müssen für alle verständlich sein. Wählen Sie die Kernregeln-Sätze aus:");
    const box = document.createElement("div");
    box.className = "checklist";
    const rules = [
      ["pwd", "Passwörter: mindestens 12 Zeichen, kein Wiederverwenden"],
      ["lock", "Arbeitsplätze: Bildschirm sperren beim Verlassen"],
      ["incident", "Sicherheitsvorfälle umgehend dem ISM melden"],
      ["phish", "Phishing-Mails nicht anklicken, Absender prüfen"],
      ["device", "Private Geräte nur mit Freigabe für Firmen-Daten"],
      ["dispose", "Papier mit vertraulichen Daten nur geschreddert vernichten (DIN 66399)"],
      ["badge", "Fremde Personen ohne Badge nicht durch Türen lassen (Tailgating)"],
    ];
    rules.forEach(([id, text]) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.rule = id;
      if (state.flags.dumpster && id === "dispose") cb.checked = true;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(text));
      box.appendChild(label);
    });
    content.appendChild(box);
    choices(content, [{
      label: "📤 Richtlinie finalisieren und freigeben",
      action: () => {
        const checked = [...box.querySelectorAll("input:checked")].map((cb) => cb.dataset.rule);
        if (checked.length < 5) {
          toast("HR will mindestens 5 Regeln in der Richtlinie.", true);
          return;
        }
        const ruleTexts = {
          pwd: "Passwörter müssen mindestens 12 Zeichen haben und dürfen nicht wiederverwendet werden.",
          lock: "Geräte sind bei Verlassen des Arbeitsplatzes zu sperren.",
          incident: "Sicherheitsvorfälle sind umgehend dem ISM zu melden.",
          phish: "Verdächtige E-Mails (Phishing) dürfen nicht angeklickt werden; Absender sind zu prüfen.",
          device: "Private Geräte dürfen Firmendaten nur nach Freigabe verarbeiten.",
          dispose: "Papier mit vertraulichen Daten ist nach DIN 66399 zu vernichten (Schutzstufe mindestens P-4).",
          badge: "Fremde Personen sind ohne Besucherbadge nicht einzulassen; Tailgating ist untersagt.",
        };
        const chosen = checked.map((id) => ruleTexts[id]);
        dialogue(content, "🧑‍💼 HR-Leitung", "Sehr gut. Ich kommuniziere die Richtlinie an alle Mitarbeitenden. Das Dokument liegt in Ihrem Dokumente-Menü.");
        registerDoc("policy", { rules: chosen, approvedBy: "Geschäftsführung", author: state.char.name });
        state.flags.hr = true;
        xpFor("check", 75);
        done(content, "Nächster Schritt bei HR: Rollen & Verantwortlichkeiten klären!");
      },
    }]);
    return;
    }
    /* Stufe 2: Rollen definieren */
    dialogue(content, "🧑‍💼 HR-Leitung", "Bevor Sie irgendwo Zugriffe oder Technik planen: Welche Rollen gibt es bei uns überhaupt im Security-Kontext? Wählen Sie die Rollen für das Rollenkonzept aus:");
    const rbox = document.createElement("div");
    rbox.className = "checklist";
    const rolesDef = [
      ["ism", "ISM – Integrated Security Manager/in (ISMS-Betrieb)", true],
      ["itadmin", "IT-Administrator/in (Systeme & Zugriffe)", true],
      ["dsb", "Datenschutzbeauftragte/r (DSGVO)", true],
      ["hrdev", "HR-Entwicklung (Schulungen, Onboarding)", false],
      ["fachbereich", "Fachbereichsleitung (Prozessverantwortung)", false],
      ["notfall", "Notfall-/Krisenbeauftragte/r", false],
    ];
    rolesDef.forEach(([id, text, req]) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.role = id;
      if (req) cb.checked = true;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(text + (req ? " (Pflicht)" : "")));
      rbox.appendChild(label);
    });
    content.appendChild(rbox);
    choices(content, [{
      label: "📤 Rollenkonzept finalisieren",
      action: () => {
        const checked = [...rbox.querySelectorAll("input:checked")].map((cb) => cb.dataset.role);
        if (!checked.includes("ism") || !checked.includes("itadmin") || !checked.includes("dsb")) {
          toast("ISM, IT-Administration und Datenschutz sind Pflichtrollen.", true);
          return;
        }
        const desc = {
          ism: "Betrieb und Weiterentwicklung des ISMS, Bericht an die Geschäftsführung",
          itadmin: "Administration der Systeme, Zugriffsverwaltung, Technical Measures",
          dsb: "Datenschutz-Compliance (DSGVO), Meldewesen bei Datenpannen",
          hrdev: "Schulungsplanung, Onboarding, Richtlinien-Kommunikation",
          fachbereich: "Prozessverantwortung und Risiko-Bewertung im Fachbereich",
          notfall: "Krisenmanagement, Notfallpläne, Incident-Response-Koordination",
        };
        const names = {
          ism: "ISM", itadmin: "IT-Administrator/in", dsb: "Datenschutzbeauftragte/r",
          hrdev: "HR-Entwicklung", fachbereich: "Fachbereichsleitung", notfall: "Notfallbeauftragte/r",
        };
        registerDoc("roles", { roles: checked.map((id) => ({ name: names[id], description: desc[id] })) });
        dialogue(content, "🧑‍💼 HR-Leitung", "Rollenkonzept dokumentiert. Ordnen Sie die Rollen jetzt am Organigramm im Flur konkreten Aufgaben zu – daraus wird die RACI-Matrix.");
        state.flags.roles = true;
        xpFor("check", 75);
        done(content, state.norms.privacy ? "Weiter bei HR: Datenschutz-Verarbeitungsübersicht (ISO 27701). Danach Organigramm → RACI." : "Weiter am Organigramm (im Flur): Rollen zuweisen → RACI-Matrix.");
      },
    }]);
  },

  /* --- Organigramm: Rollenzuweisung & RACI --- */
  orgchart(content) {
    if (gated(content, "roles", "Für die RACI-Matrix brauche ich zuerst das Rollenkonzept von HR.")) return;
    if (state.flags.raci) {
      dialogue(content, "🧭 Organigramm", "Die RACI-Matrix ist dokumentiert. Die Zugriffsrichtlinie erstellen Sie bei der IT.");
      return;
    }
    dialogue(content, "🧭 Organigramm", "Rollenkonzept liegt vor. Weisen Sie jeder Aufgabe die RACI-Werte zu – pro Aufgabe genau EIN 'A' (Accountable) und mindestens ein 'R' (Responsible):");
    const tasks = [
      "Informationssicherheits-Richtlinie pflegen",
      "Zutrittskontrolle Serverraum",
      "Incident-Response & Vorfallmeldung",
      "Schulungen & Awareness",
    ];
    const roleCols = ["ISM", "IT-Admin", "GF", "Fachbereich", "DSB", "Notfall"];
    const table = document.createElement("table");
    table.className = "raci";
    table.innerHTML = "<tr><th>Aufgabe</th>" + roleCols.map((r) => `<th>${r}</th>`).join("") + "</tr>";
    const defaults = [
      ["A", "C", "I", "C", "C", "I"],
      ["C", "A", "I", "I", "I", "C"],
      ["R", "R", "I", "C", "C", "A"],
      ["R", "C", "I", "A", "C", "C"],
    ];
    const rows = tasks.map((task, ti) => {
      const tr = document.createElement("tr");
      const nameTd = document.createElement("td");
      nameTd.textContent = task;
      tr.appendChild(nameTd);
      roleCols.forEach((role, ri) => {
        const td = document.createElement("td");
        const sel = document.createElement("select");
        sel.dataset.task = ti;
        ["R", "A", "C", "I"].forEach((v) => {
          const opt = document.createElement("option");
          opt.value = v;
          opt.textContent = v;
          if (defaults[ti][ri] === v) opt.selected = true;
          sel.appendChild(opt);
        });
        td.appendChild(sel);
        tr.appendChild(td);
      });
      table.appendChild(tr);
      return tr;
    });
    content.appendChild(table);
    choices(content, [{
      label: "📤 RACI-Matrix finalisieren",
      action: () => {
        const tasksOut = tasks.map((name, ti) => {
          const raci = [...table.querySelectorAll('select[data-task="' + ti + '"]')].map((s) => s.value);
          return { name, raci, aCount: raci.filter((v) => v === "A").length, rCount: raci.filter((v) => v === "R").length };
        });
        const bad = tasksOut.filter((t) => t.aCount !== 1 || t.rCount < 1);
        if (bad.length) {
          toast("Jede Aufgabe braucht genau ein 'A' (Accountable) und mindestens ein 'R'.", true);
          return;
        }
        dialogue(content, "🧭 Organigramm", "RACI-Matrix steht – jede Aufgabe hat eine accountable Rolle. Mit dieser Basis kann die IT die rollenbasierte Zugriffsrichtlinie erstellen. Und der Technik-Workshop wartet auf Ihre Action-Items (2. OG)!");
        registerDoc("raci", { roles: roleCols, tasks: tasksOut.map((t) => ({ name: t.name, raci: t.raci })) });
        state.flags.raci = true;
        xpFor("check", 90);
        done(content, "Weiter: bei der IT die Zugriffsrichtlinie erstellen (im IT-Dialog wählen).");
      },
    }]);
  },

  /* --- IT: Quiz + Kennzahlen & Vorfälle --- */
  it(content) {
    if (gated(content, "hr", "Die IT will erst eine kommunizierte Richtlinie sehen.")) return;
    if (!state.flags.it) {
      dialogue(content, "🖥️ IT-Leitung", "Bevor ich Ihnen meine Systeme und Lieferanten offenlege, beweisen Sie mir Ihr ISO-27001-Wissen. Drei Fragen:");
      const quiz = [
        {
          q: "1) Was ist das oberste Ziel eines ISMS nach ISO/IEC 27001?",
          answers: [
            ["Die Vertraulichkeit, Integrität und Verfügbarkeit von Informationen zu schützen.", true],
            ["Mitarbeitende zu überwachen.", false],
            ["Software-Lizenzen zu sparen.", false],
          ],
        },
        {
          q: "2) Welche Reihenfolge entspricht dem ISMS-Prozess?",
          answers: [
            ["Risikobewertung → Risikobehandlung → Maßnahmen → Wirksamkeitsprüfung.", true],
            ["Maßnahmen kaufen → hoffen → Audit.", false],
            ["Passwort ändern → fertig.", false],
          ],
        },
        {
          q: "3) Was gehört zu einem verpflichtenden Lieferantencheck?",
          answers: [
            ["Verträge, Datenschutz (AVV) und Sicherheitsmaßnahmen des Lieferanten prüfen.", true],
            ["Nur den günstigsten Preis vergleichen.", false],
            ["Gar nichts – Vertrauen reicht.", false],
          ],
        },
      ];
      let score = 0, idx = 0, jokerUsed = false;
      const askQ = () => {
        if (idx >= quiz.length) {
          if (score >= 2) {
            dialogue(content, "🖥️ IT-Leitung", `Stark! ${score}/3. Sie haben mein Vertrauen – die Lieferantenliste bekommen Sie vom Einkauf, die SoA-Ablage steht im Flur.`);
            xpFor("check", 60);
            state.flags.it = true;
            toast("🎒 Action-Items erhalten: WLAN-Segmentierung, 2FA, Schwachstellen-Management");
            done(content);
          } else {
            dialogue(content, "🖥️ IT-Leitung", `Nur ${score}/3. Üben Sie die ISO-27001-Grundlagen und kommen Sie wieder.`);
            score = 0; idx = 0;
            choices(content, [{ label: "🔁 Nochmal probieren", action: askQ }]);
          }
          return;
        }
        const item = quiz[idx];
        dialogue(content, "🖥️ IT-Leitung", item.q);
        choices(content, item.answers.map(([text, correct]) => ({
          label: text,
          action: () => {
            if (correct) {
              score++; toast("Richtig!");
            } else if (state.char.id === "ben" && !jokerUsed) {
              jokerUsed = true;
              score++;
              toast("✨ Skill 'Analytisch': Ein Fehler wird verziehen und als richtig gewertet.");
            } else {
              toast("Leider falsch.", true);
            }
            idx++;
            askQ();
          },
        })));
      };
      askQ();
      return;
    }
    /* Quiz bestanden: Menü mit Zugriffsrichtlinie + Kennzahlen & Vorfällen */
    dialogue(content, "🖥️ IT-Leitung", "Was brauchen Sie? Ich kann die rollenbasierte Zugriffsrichtlinie erstellen (braucht Rollenkonzept + RACI) – oder Sie holen Kennzahlen und Vorfälle für den KPI-Report (eintippen oder per Mail anfragen).");
    const accessOpt = {
      label: "🔐 Rollenbasierte Zugriffsrichtlinie erstellen",
      action: () => {
        if (gated(content, "raci", "Ohne fertige RACI-Matrix (Organigramm, 1. OG) keine Zugriffsrichtlinie – Reihenfolge!")) return;
        if (state.flags.access) {
          toast("Die Zugriffsrichtlinie existiert bereits – jetzt Action-Items im Workshop verbauen!");
          return;
        }
        const rules = [
          "Benutzerkonten werden rollenbasiert gemäß RACI-Matrix vergeben (Least Privilege).",
          "Bei Rollenwechsel werden Zugriffe innerhalb von 5 Arbeitstagen angepasst.",
          "Gast-Netz (WLAN) wird vom Firmennetz segmentiert (VLAN) – Umsetzung im Technik-Workshop.",
          "Privilegierte Zugriffe werden protokolliert und regelmäßig geprüft.",
        ];
        dialogue(content, "🖥️ IT-Leitung", "Zugriffsrichtlinie erstellt – rollenbasiert nach Ihrer RACI-Matrix. Damit sind die Voraussetzungen da, um im Technik-Workshop die WLAN-Segmentierung zu verbauen!");
        registerDoc("access", { rules, wlanNote: "Die technische Umsetzung der Netzsegmentierung erfolgt über die Action-Items im Technik-Workshop (2. OG)." });
        state.flags.access = true;
        xpFor("check", 90);
        done(content, "Weiter: Technik-Workshop (2. OG) – Action-Items verbauen!");
      },
    };
    const form = document.createElement("div");
    form.innerHTML = `
      <div class="form-row"><input id="kpi-schulung" placeholder="Schulungsteilnahme (z. B. 78 %)"></div>
      <div class="form-row"><input id="kpi-incidents" placeholder="Gemeldete Vorfälle (Anzahl)"></div>
      <div class="form-row"><input id="kpi-suppliers" placeholder="Abgeschlossene Lieferantenbögen (z. B. 8 von 18)"></div>`;
    content.appendChild(form);
    choices(content, [
      accessOpt,
      {
        label: "✉️ Per Mail bei der IT anfragen (Antwort kommt ins Postfach)",
        action: async () => {
          let reply;
          try {
            const resp = await fetch("/api/mail/ask", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ size: state.company.size, companySlug: state.company.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") }),
            });
            if (!resp.ok) throw new Error();
            const data = await resp.json();
            reply = data.reply;
          } catch (e) {
            reply = demoKpiReply();
            state.localReplies.push(reply);
            save();
          }
          toast(`Anfrage gesendet – Antwort von ${reply.from} liegt im Postfach (✉️ im HUD).`);
          dialogue(content, "🖥️ IT-Leitung", "Anfrage ist raus. Sobald die Antwort im Postfach liegt, können Sie sie mit '📥 Antwort übernehmen' direkt eintragen.");
        },
      },
      {
        label: "📥 Antwort aus dem Postfach übernehmen",
        action: async () => {
          let values = null;
          if (backendOnline !== false) {
            try {
              const resp = await fetch("/api/mail/replies");
              const data = await resp.json();
              if (data.replies.length) values = data.replies[data.replies.length - 1].values;
            } catch (e) { /* fällt auf Demo zurück */ }
          }
          if (!values && state.localReplies.length) values = state.localReplies[state.localReplies.length - 1].values;
          if (!values) { toast("Noch keine Antwort da. Fragen Sie zuerst per Mail an – oder tippen Sie selbst.", true); return; }
          $("kpi-schulung").value = values.schulung;
          $("kpi-incidents").value = String(values.incidents);
          $("kpi-suppliers").value = values.suppliers;
          state.kpiData = values;
          toast("Werte aus der IT-Antwort übernommen.");
          save();
        },
      },
      {
        label: "📊 KPI-Report mit den eingetragenen Werten erstellen",
        action: () => {
          if (gated(content, "bia", "Der KPI-Report braucht erst die abgeschlossene BIA (Krisenstab).")) return;
          const schulung = $("kpi-schulung").value.trim();
          const incidents = $("kpi-incidents").value.trim();
          const suppliers = $("kpi-suppliers").value.trim();
          if (!schulung || !incidents || !suppliers) { toast("Bitte alle drei Kennzahlen eintragen (selbst oder per Mail).", true); return; }
          updateDoc("kpi", { kpis: [
            { name: "Schulungsteilnahme", target: SIZES[state.company.size].kpiTargetSchulung, actual: schulung },
            { name: "Gemeldete Vorfälle (letzter Monat)", target: "alle gemeldet & dokumentiert", actual: incidents },
            { name: "Abgeschlossene Lieferantenbögen", target: "100 %", actual: suppliers },
            { name: "Besucher-Protokolle vollständig", target: "100 %", actual: state.flags.visitor ? "ja" : "nein" },
            { name: "Physische Checks Serverraum", target: "100 %", actual: state.flags.physical ? "ja" : "nein" },
          ], measures: ALL_ITEMS.filter((i) => state.deployed[i.id]).map((i) => `${i.emoji} ${i.name}`) });
          state.flags.kpi = true;
          addXp(100);
          dialogue(content, "🏁 Geschäftsführung", "Stark! Das ISMS-Grundgerüst steht: Richtlinie, SoA, RACI, Zugriffsrichtlinie, Lieferantenbogen, physische Checks, BIA und ein KPI-Report mit echten Zahlen. Hier Ihr Zertifikat – Level 1 geschafft!");
          const reward = document.createElement("img");
          reward.src = "assets/certificate.png";
          reward.className = "reward-img";
          reward.alt = "ISMS-Zertifikat";
          content.appendChild(reward);
          done(content);
        },
      },
    ]);
  },

  /* --- Einkauf: Lieferantenbogen --- */
  suppliers(content) {
    if (gated(content, "it", "Der Einkauf wartet auf das Okay der IT.")) return;
    if (state.flags.supplier) {
      dialogue(content, "📦 Einkaufsleitung", "Der Lieferantenbogen liegt in Ihren Dokumenten. Weiter geht's mit der SoA und der physischen Sicherheitsprüfung.");
      return;
    }
    dialogue(content, "📦 Einkaufsleitung", `Wir haben viele Lieferanten. Nehmen Sie den wichtigsten auf: 'CloudHost AG' – die hosten unser ERP bei ${state.company.name}. Füllen Sie den Prüfbogen aus:`);
    const form = document.createElement("div");
    form.innerHTML = `
      <div class="form-row"><input id="sup-category" placeholder="Kategorie (z. B. Cloud-Hosting)" value="Cloud-Hosting"></div>
      <div class="form-row"><select id="sup-pdata"><option>ja</option><option>nein</option><option selected>unbekannt</option></select>
      <select id="sup-crit"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5" selected>5</option></select></div>
      <div class="form-row"><input id="sup-measures" placeholder="Maßnahmen (z. B. AV-Vertrag, ISO 27001-Zertifikat)" value="AV-Vertrag, ISO 27001-Zertifikat"></div>
      <div class="checklist">
        <label><input type="checkbox" data-c="av"> AV-Vertrag (Art. 28 DSGVO) vorhanden?</label>
        <label><input type="checkbox" data-c="cert"> Zertifizierung (z. B. ISO 27001) geprüft?</label>
        <label><input type="checkbox" data-c="exit"> Exit-Strategie / Datenrückgabe geregelt?</label>
      </div>`;
    content.appendChild(form);
    choices(content, [{
      label: "📤 Lieferantenbogen finalisieren",
      action: () => {
        const checked = form.querySelectorAll("input[data-c]:checked").length;
        if (checked < 2) { toast("Mindestens 2 Prüfpunkte müssen bestätigt sein.", true); return; }
        dialogue(content, "📦 Einkaufsleitung", "Bogen dokumentiert. Und jetzt die SoA-Ablage im Flur – und der Serverraum wartet auch.");
        registerDoc("supplier", {
          supplier: "CloudHost AG",
          category: $("sup-category").value,
          personalData: $("sup-pdata").value,
          criticality: Number($("sup-crit").value),
          measures: $("sup-measures").value,
          assessment: "bewertet im ISMS-Prozess",
        });
        state.flags.supplier = true;
        xpFor("check", 75);
        toast("🎒 Action-Item erhalten: AV-Vertrags-Vorlage");
        done(content);
      },
    }]);
  },

  /* --- SoA (ISMS-Ablage) --- */
  soa(content) {
    if (gated(content, "it", "Die SoA-Ablage schließen Sie auf, sobald die IT hinter Ihnen steht.")) return;
    if (state.flags.soa) {
      dialogue(content, "🗂️ ISMS-Ablage", "Ihre Statement of Applicability liegt in den Dokumenten. Bei Scope-Änderungen erneut prüfen!");
      return;
    }
    const c = state.company;
    dialogue(content, "🗂️ ISMS-Ablage", `Statement of Applicability für ${c.name} – Scope: ${SIZES[c.size].scope}. ${INDUSTRIES[c.industry].extra}. Entscheiden Sie je Annex-A-Kontrolle: anwendbar oder mit Begründung ausgeschlossen.`);
    const box = document.createElement("div");
    box.className = "checklist";
    const rows = [];
    SOA_CONTROLS.forEach((ctrl) => {
      let name = ctrl.name;
      if (ctrl.branch) {
        name = {
          fertigung: "OT-Kontrolle – Sichere Produktions-/Anlagensteuerung",
          software: "A.8.25–A.8.31 – Sichere Entwicklung (SDLC) & Cloud-Controls",
          gesundheit: "A.8.12 – Datenabtrennung / Zugriff auf Patientendaten",
        }[c.industry];
      }
      const row = document.createElement("div");
      row.className = "form-row";
      row.innerHTML = `
        <div style="flex:2;min-width:240px">${name}${ctrl.required(c) ? " <strong style='color:#f85149'>(pflicht)</strong>" : ""}</div>`;
      const sel = document.createElement("select");
      sel.dataset.key = ctrl.key;
      sel.innerHTML = `
        <option value="anwendbar">anwendbar</option>
        <option value="ausgeschlossen-kein-bezug">nicht anwendbar – kein Bezug zum Scope</option>
        <option value="ausgeschlossen-anders">nicht anwendbar – Risiko anders behandelt</option>`;
      sel.style.flex = "1";
      sel.style.minWidth = "180px";
      row.appendChild(sel);
      box.appendChild(row);
      rows.push({ ctrl, name, sel });
    });
    content.appendChild(box);
    choices(content, [{
      label: "📤 SoA finalisieren",
      action: () => {
        const controls = [];
        let invalid = false;
        rows.forEach(({ ctrl, name, sel }) => {
          const applicability = sel.value === "anwendbar" ? "anwendbar" : "nicht anwendbar";
          const justification = sel.value === "anwendbar" ? "im Scope enthalten" : sel.value === "ausgeschlossen-kein-bezug" ? "kein Bezug zum definierten Scope" : "Risiko wird anderweitig behandelt";
          if (ctrl.required(c) && sel.value !== "anwendbar") invalid = true;
          controls.push({ name, applicability, justification });
        });
        if (invalid) { toast("Pflicht-Kontrollen für Ihren Scope müssen als 'anwendbar' gesetzt werden.", true); return; }
        dialogue(content, "🗂️ ISMS-Ablage", "Die SoA ist dokumentiert – inklusive begründeter Ausschlüsse. Das Dokument liegt in Ihren Unterlagen. Ab zur physischen Prüfung in den Serverraum!");
        registerDoc("soa", {
          controls,
          scopeStatement: `Das ISMS der ${c.name} umfasst: ${SIZES[c.size].scope}. ${INDUSTRIES[c.industry].extra}.`,
          industry: INDUSTRIES[c.industry].label,
          sizeLabel: SIZES[c.size].label,
        });
        state.flags.soa = true;
        xpFor("check", 75);
        done(content);
      },
    }]);
  },

  /* --- Serverraum: Physische Sicherheit --- */
  serverroom(content) {
    if (gated(content, "supplier", "Konzentrieren Sie sich erst auf die Lieferanten (Einkauf, 2. OG).")) return;
    if (state.flags.physical) {
      dialogue(content, "🧯 Serverraum-Checkpunkt", "Alle Checks grün. Der Serverraum ist physisch abgesichert.");
      return;
    }
    dialogue(content, "🧯 Serverraum-Checkpunkt", "Sie betreten den Serverraum. Die Tür stand einen Spalt offen und die Besucherliste von heute fehlt. Prüfen Sie die physischen Kontrollen:");
    const box = document.createElement("div");
    box.className = "checklist";
    const checks = [
      ["door", "Zutritt nur mit Einzel-Freigabe (Badge + PIN), Tür schließt selbst"],
      ["log", "Zutrittsprotokoll vollständig (auch den Techniker von heute nachtragen)"],
      ["visitor", "Besucher nur begleitet, Badge mit Tagesgültigkeit"],
      ["fire", "Brandschutz: Löschanlage/Feuerlöscher geprüft, Entrauchung frei"],
      ["racks", "Racks verschlossen, keine offenen Kabeldurchführungen in der Wand"],
      ["ups", "USV geprüft, Not-Aus gekennzeichnet"],
    ];
    checks.forEach(([id, text]) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.c = id;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(text));
      box.appendChild(label);
    });
    content.appendChild(box);
    choices(content, [{
      label: "📤 Physische Sicherheits-Checkliste abschließen",
      action: () => {
        const checked = [...box.querySelectorAll("input:checked")].map((cb) => cb.dataset.c);
        if (checked.length < 5) { toast("Mindestens 5 Checks müssen bestätigt sein.", true); return; }
        const texts = {
          door: "Zutritt nur mit Einzel-Freigabe (Badge + PIN), selbstschließende Tür",
          log: "Zutrittsprotokoll vollständig geführt",
          visitor: "Besucher nur in Begleitung mit Tagesbadge",
          fire: "Brandschutz geprüft (Löschanlage, Entrauchung frei)",
          racks: "Racks verschlossen, Wanddurchführungen abgedichtet",
          ups: "USV geprüft, Not-Aus gekennzeichnet",
        };
        dialogue(content, "🧯 Serverraum-Checkpunkt", "Alle Maßnahmen dokumentiert. Der Raum ist jetzt physisch auf ISMS-Niveau – Checklist als Dokument abrufbar.");
        registerDoc("physical", { checks: checked.map((id) => texts[id]) });
        state.flags.physical = true;
        xpFor("tech", 75);
        toast("🎒 Action-Item erhalten: Notfallhandbuch-Vorlage");
        done(content);
      },
    }]);
  },

  /* --- Technik-Workshop: Action-Items verbauen --- */
  workshop(content) {
    if (gated(content, "management", "Ohne Management-Freigabe gibt es kein Budget für den Workshop.")) return;
    dialogue(content, "🛠️ Technik-Workshop", "Hier verbauen Sie erworbene Action-Items zu echten Maßnahmen. Wichtig: Manche brauchen Voraussetzungen – die WLAN-Segmentierung z. B. erst die Zugriffsrichtlinie (IT), 2FA die RACI-Matrix.");
    const list = document.createElement("div");
    list.className = "card-list";
    let deployedCount = 0;
    ALL_ITEMS.forEach((item) => {
      const owned = state.flags[item.grants];
      const deployed = state.deployed[item.id];
      const reqOk = item.req.every((f) => state.flags[f]);
      if (deployed) deployedCount++;
      const card = document.createElement("div");
      card.className = "item-card" + (deployed ? " deployed" : owned ? "" : " missing");
      const status = deployed
        ? `<p class="item-status done">✔ verbaut</p>`
        : !owned
          ? `<p class="item-status warn">🔒 noch nicht erworben (Quest: ${item.grants === "dumpster" ? "Mülltonne außen" : item.grants === "visitor" ? "Empfang" : item.grants === "management" ? "Management" : item.grants === "supplier" ? "Einkauf" : item.grants === "physical" ? "Serverraum" : item.grants === "it" ? "IT-Quiz" : item.grants})</p>`
          : reqOk
            ? `<p class="item-status ok">bereit zum Verbauen</p>`
            : `<p class="item-status warn">⚠ Voraussetzung fehlt: ${item.req.map((f) => ({ access: "Zugriffsrichtlinie", raci: "RACI-Matrix", it: "IT-Quiz", bia: "BIA" }[f] || f)).join(", ")}</p>`;
      card.innerHTML = `<div class="card-emoji">${item.emoji}</div><h3>${item.name}</h3><p>${item.desc}</p>`;
      if (owned && !deployed && reqOk) {
        const btn = document.createElement("button");
        btn.className = "btn-small";
        btn.style.margin = "8px 0 0";
        btn.textContent = "🔧 Verbauen";
        btn.addEventListener("click", () => {
          state.deployed[item.id] = true;
          xpFor("tech", 40);
          toast(`🔧 Maßnahme umgesetzt: ${item.name} (+40 XP)`);
          const cl = card.className.replace(/ missing|/, "");
          card.className = cl + " deployed";
          statusEl.innerHTML = `<p class="item-status done">✔ verbaut</p>`;
          btn.remove();
          const total = ALL_ITEMS.filter((i) => state.deployed[i.id]).length;
          if (total === ALL_ITEMS.length) {
            dialogue(content, "🏆 Technik-Workshop", "Alle Maßnahmen verbaut! Das Sicherheitsniveau ist auf Zielniveau – das sieht auch der Auditor gern.");
          }
          save();
        });
        card.appendChild(btn);
      }
      const statusEl = document.createElement("div");
      card.appendChild(statusEl);
      statusEl.innerHTML = status;
      list.appendChild(card);
    });
    content.appendChild(list);
    dialogue(content, "🛠️ Technik-Workshop", `Umgesetzte Maßnahmen: ${deployedCount} von ${ALL_ITEMS.length}. Verbuchte Maßnahmen fließen später in den KPI-Report ein.`);
  },

  /* --- QMB: Qualitätsmanagement (ISO 9001, nur wenn Norm gewählt) --- */
  qmb(content) {
    if (!state.norms.qm) {
      dialogue(content, "📐 QMB", "Qualitätsmanagement? Das haben Sie bei Spielstart nicht als Norm gewählt – ohne ISO 9001 brauche ich Sie nicht. (Neustart mit Normenauswahl möglich)");
      return;
    }
    if (gated(content, "management", "Ohne Management-Freigabe kein integriertes Managementsystem.")) return;
    if (state.flags.qm) {
      dialogue(content, "📐 QMB", "QM-Handbuch steht. Bei der Zertifizierung prüfe ich die Integration mit Ihrem ISMS.");
      return;
    }
    dialogue(content, "📐 QMB", "ISO 9001 dazu – gut, dann integrieren wir! Wählen Sie die Qualitätsgrundsätze fürs QM-Handbuch (mind. 3):");
    const box = document.createElement("div");
    box.className = "checklist";
    const principles = [
      "Kundenorientierung",
      "Führungsstärke & klare Verantwortung",
      "Prozessorientierter Ansatz",
      "Verbesserung (PDCA-Zyklus)",
      "Faktenbasierte Entscheidungen",
      "Lieferantenbeziehungen",
    ];
    principles.forEach((text) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      label.appendChild(cb);
      label.appendChild(document.createTextNode(text));
      box.appendChild(label);
    });
    content.appendChild(box);
    choices(content, [{
      label: "📤 QM-Handbuch finalisieren",
      action: () => {
        const chosen = [...box.querySelectorAll("input:checked")].map((cb) => cb.parentElement.textContent.trim());
        if (chosen.length < 3) { toast("Mindestens 3 Qualitätsgrundsätze nötig.", true); return; }
        dialogue(content, "📐 QMB", "QM-Handbuch dokumentiert – gemeinsame Dokumentenlenkung, gemeinsame Audits, eine Risikobewertung für Qualität UND Informationssicherheit. Das ist integriertes Management!");
        registerDoc("qmanual", { principles: chosen });
        state.flags.qm = true;
        xpFor("check", 90);
        done(content);
      },
    }]);
  },

  /* --- Externe(r) Auditor/in: Zertifizierungsprüfung (Level 2) --- */
  externalaudit(content) {
    if (gated(content, "audit", "Die externe Zertifizierung braucht erst das abgeschlossene interne Audit (🗺️ Auditplan im HUD).")) return;
    if (state.flags.cert2) {
      dialogue(content, "🎓 Auditor/in", "Zertifiziert! Das Zertifikat gilt 3 Jahre – dann Wiederholungsaudit.");
      const reward = document.createElement("img");
      reward.src = "assets/certificate.png";
      reward.className = "reward-img";
      content.appendChild(reward);
      return;
    }
    const missing = [];
    if (state.norms.qm && !state.flags.qm) missing.push("QM-Handbuch (QMB, 1. OG)");
    if (state.norms.bcm && !state.flags.bcm) missing.push("BCM-Notfallplan (Krisenstab)");
    if (state.norms.privacy && !state.flags.privacy) missing.push("Datenschutz-Verarbeitungsübersicht (HR)");
    if (state.findings.some((f) => !f.closed)) missing.push("geschlossene Differenzen aus dem internen Audit");
    if (missing.length) {
      dialogue(content, "🎓 Auditor/in", "Bevor ich zertifiziere, fehlt noch: " + missing.join(", ") + ". Mehr Normen, mehr Pflicht – so ist das im integrierten Management. Nacharbeiten, dann komme ich wieder!");
      return;
    }
    dialogue(content, "🎓 Auditor/in", "Ich habe alles geprüft: Scope, SoA, RACI, Richtlinien, physische Sicherheit, Auditergebnisse" + (state.norms.qm ? ", QM-Handbuch" : "") + (state.norms.bcm ? ", BCM-Notfallplan" : "") + (state.norms.privacy ? ", Datenschutz-Übersicht" : "") + ". Die Integration stimmt – ich erteile die Zertifizierung. Herzlichen Glückwunsch!");
    const reward = document.createElement("img");
    reward.src = "assets/certificate.png";
    reward.className = "reward-img";
    reward.alt = "Zertifikat";
    content.appendChild(reward);
    state.flags.cert2 = true;
    addXp(200);
    done(content, "🏆 Level 2 abgeschlossen: integriertes Managementsystem zertifiziert!");
  },

  /* --- Bereichs-Ablage: Dokumentenlenkung --- */
  storage(content) {
    const mapId = state.map;
    const areaName = world[mapId].name;
    const stored = state.storage[mapId] || [];
    dialogue(content, "🗄️ Ablage", `Dokumentenlenkung für: ${areaName}. Hier legst du Dokumente dieses Bereichs ab, rufst sie ab oder änderst sie (mit Änderungshistorie).`);
    const box = document.createElement("div");
    box.className = "checklist";
    state.docs.forEach((doc) => {
      const row = document.createElement("div");
      row.style.margin = "8px 0";
      const isHere = stored.some((e) => e.type === doc.type);
      row.innerHTML = `<strong>${DOC_DEFS[doc.type].name}</strong> ${isHere ? "– liegt hier" : ""}`;
      const btn = document.createElement("button");
      btn.className = "btn-small";
      btn.textContent = isHere ? "📂 Ablegen aus diesem Bereich" : "📥 Hier ablegen";
      btn.addEventListener("click", () => {
        if (isHere) {
          state.storage[mapId] = stored.filter((e) => e.type !== doc.type);
          toast("Dokument zurück in den Zentralbestand geholt.");
        } else {
          state.storage[mapId] = [...stored, { type: doc.type, note: "" }];
          toast(`${DOC_DEFS[doc.type].name} in ${areaName} abgelegt.`);
        }
        save();
        closeOverlay();
      });
      row.appendChild(btn);
      const edit = document.createElement("button");
      edit.className = "btn-small";
      edit.textContent = "✏️ Ändern";
      edit.addEventListener("click", () => {
        const note = prompt("Änderungsnotiz (Dokumentenlenkung):", "Überarbeitung nach Audit");
        if (note === null) return;
        const target = state.docs.find((d) => d.type === doc.type);
        if (!target) return;
        target.payload.changeLog = [...(target.payload.changeLog || []), `Geändert (${new Date().toLocaleDateString("de-DE")}): ${note}`];
        const versionMatch = (target.payload.version || "1.0").split(".");
        target.payload.version = `${versionMatch[0]}.${Number(versionMatch[1] || 0) + 1}`;
        save();
        toast(`${DOC_DEFS[doc.type].name} geändert – Version ${target.payload.version}, Änderungshistorie ergänzt.`);
        closeOverlay();
      });
      row.appendChild(edit);
      box.appendChild(row);
    });
    if (!state.docs.length) box.innerHTML = "<p class='hint'>Noch keine Dokumente erstellt.</p>";
    content.appendChild(box);
  },

  /* --- Krisenstab: BIA --- */
  bia(content) {
    if (gated(content, "supplier", "Der Krisenstab wartet auf die Lieferanten- und Sicherheitsprüfung.")) return;
    if (state.flags.bia) {
      if (state.norms.bcm && !state.flags.bcm) {
        dialogue(content, "📈 Krisenstab-Leiterin", "Gute BIA – aber Sie haben ISO 22301 gewählt: Der BCM-Notfallplan fehlt noch. Wählen Sie die Schadensszenarien und Maßnahmen:");
        const cbox = document.createElement("div");
        cbox.className = "checklist";
        const scen = [
          ["fire", "Brand im Serverraum → Notstrom & Löschsystem, Ausweichrechenzentrum"],
          ["cyber", "Ransomware-Angriff → Backups offline, Wiederanlauf-Konzept"],
          ["power", "Stromausfall > 4h → USV, Notfallkommunikation per Funk"],
          ["flood", "Wasserschaden Büro → Homeoffice-Regelung, Ersatzbüro"],
        ];
        scen.forEach(([id, text]) => {
          const label = document.createElement("label");
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.dataset.sc = id;
          label.appendChild(cb);
          label.appendChild(document.createTextNode(text));
          cbox.appendChild(label);
        });
        content.appendChild(cbox);
        choices(content, [{
          label: "📤 BCM-Notfallplan finalisieren",
          action: () => {
            const chosen = [...cbox.querySelectorAll("input:checked")];
            if (chosen.length < 3) { toast("Mindestens 3 Szenarien mit Maßnahmen definieren.", true); return; }
            const texts = {
              fire: "Brand im Serverraum – Notstrom & Löschsystem, Ausweichrechenzentrum",
              cyber: "Ransomware – Backups offline, Wiederanlauf-Konzept",
              power: "Stromausfall > 4h – USV, Notfallkommunikation",
              flood: "Wasserschaden – Homeoffice-Regelung, Ersatzbüro",
            };
            const scenarios = chosen.map((cb) => {
              const text = texts[cb.dataset.sc];
              const [name, measure] = text.split(" – ");
              return { name, measure };
            });
            dialogue(content, "📈 Krisenstab-Leiterin", "BCM-Notfallplan dokumentiert – auf Basis Ihrer BIA, gepflegt über die Notfall-Rolle in der RACI-Matrix. Sauber integriert!");
            registerDoc("bcm", { scenarios });
            state.flags.bcm = true;
            xpFor("check", 90);
            done(content, "Jetzt die Kennzahlen bei der IT abholen → KPI-Report.");
          },
        }]);
        return;
      }
      dialogue(content, "📈 Krisenstab", "Die BIA ist abgeschlossen" + (state.norms.bcm ? " inkl. BCM-Notfallplan" : "") + ". Jetzt die Kennzahlen bei der IT abholen (eintippen oder per Mail anfragen) und den KPI-Report erstellen.");
      return;
    }
    if (!state.flags.physical || !state.flags.soa) {
      const missing = [];
      if (!state.flags.physical) missing.push("die physischen Checks im Serverraum");
      if (!state.flags.soa) missing.push("die fertige Statement of Applicability (2. OG, Ablage)");
      dialogue(content, "📈 Krisenstab", "Für eine belastbare BIA brauche ich erst " + missing.join(" und ") + ".");
      return;
    }
    dialogue(content, "📈 Krisenstab-Leiterin", "Für die Business Impact Analyse: Bewerten Sie unsere Kernprozesse nach Ausfallzeit (RTO) und Schaden.");
    const table = document.createElement("table");
    table.className = "bia";
    table.innerHTML = `<tr><th>Prozess</th><th>max. Ausfallzeit (RTO)</th><th>Schaden</th><th>Kritikalität 1–5</th></tr>`;
    const processes = state.company.industry === "fertigung"
      ? ["E-Mail-Kommunikation", "ERP-System", "Website", "Fertigungssteuerung"]
      : state.company.industry === "gesundheit"
        ? ["E-Mail-Kommunikation", "ERP-System", "Patientenakte (TIM)", "Telefonie/Notfall"]
        : ["E-Mail-Kommunikation", "ERP-System", "Website/Shop", "Produktions-Deployment"];
    const rows = processes.map((name) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${name}</td>
        <td><select data-rto><option>4 Stunden</option><option selected>8 Stunden</option><option>24 Stunden</option><option>72 Stunden</option></select></td>
        <td><select data-dmg><option>niedrig</option><option>mittel</option><option selected>hoch</option><option>sehr hoch</option></select></td>
        <td><select data-crit><option>1</option><option>2</option><option>3</option><option selected>4</option><option>5</option></select></td>`;
      table.appendChild(tr);
      return tr;
    });
    content.appendChild(table);
    choices(content, [{
      label: "📤 BIA abschließen und dokumentieren",
      action: () => {
        const data = rows.map((tr) => ({
          name: tr.cells[0].textContent,
          rto: tr.querySelector("[data-rto]").value,
          damage: tr.querySelector("[data-dmg]").value,
          criticality: Number(tr.querySelector("[data-crit]").value),
        }));
        const highRisk = data.some((d) => d.criticality >= 4);
        dialogue(content, "📈 Krisenstab-Leiterin", highRisk
          ? "Kritikalität ≥ 4 erkannt – die Kernprozesse benötigen Schutzmaßnahmen mit höchster Priorität. Gute Arbeit, die BIA ist dokumentiert."
          : "Bewertung abgeschlossen – prüfen Sie, ob alle kritischen Prozesse korrekt eingestuft sind.");
        registerDoc("bia", { processes: data });
        state.flags.bia = true;
        xpFor("check", 75);
        dialogue(content, "📈 Krisenstab-Leiterin", "Und jetzt: Kennzahlen und Vorfälle bei der IT erheben – tippen oder per Mail anfragen – und den KPI-Report erstellen.");
        done(content);
      },
    }]);
  },
};

/* ---------------- Questlog ---------------- */
function renderQuestLog() {
  const log = $("quest-log");
  const quests = [
    ["management", "👔 Freigabe beim Management erhalten"],
    ["visitor", "🛎️ Besucher-Protokoll am Empfang erstellen"],
    ["hr", "🧑‍💼 Sicherheitsrichtlinie mit HR erstellen"],
    ["roles", "🧭 Rollenkonzept bei HR definieren"],
    ["raci", "🧭 RACI-Matrix am Organigramm zuweisen"],
    ["it", "🖥️ ISO-27001-Check in der IT bestehen"],
    ["access", "🔐 Zugriffsrichtlinie bei der IT erstellen"],
    ["supplier", "📦 Lieferantenbogen beim Einkauf erstellen"],
    ["soa", "🗂️ Statement of Applicability (Ablage 2. OG) finalisieren"],
    ["physical", "🧯 Physische Checks im Serverraum abschließen"],
    ["bia", "📈 Business Impact Analyse abschließen"],
    ["kpi", "📊 KPI-Report mit IT-Kennzahlen & Vorfällen erstellen (IT)"],
    ["qm", state.norms && state.norms.qm ? "📐 QM-Handbuch beim QMB erstellen (ISO 9001)" : null],
    ["privacy", state.norms && state.norms.privacy ? "🛡️ Datenschutz-Verarbeitungsübersicht bei HR (ISO 27701)" : null],
    ["bcm", state.norms && state.norms.bcm ? "🚨 BCM-Notfallplan beim Krisenstab (ISO 22301)" : null],
    ["audit", "🔍 Internes Audit durchführen & Differenzen schließen (🗺️ Auditplan)"],
    ["cert2", "🎓 Externe Zertifizierung beim Auditor/in bestehen (2. OG)"],
  ].filter(Boolean);
  log.innerHTML = "<h3>📋 Questlog</h3>" + quests.map(
    ([f, text]) => `<li class="${state.flags[f] ? "done" : ""}">${text}</li>`
  ).join("");
}

/* ---------------- Inventar ---------------- */
$("btn-inventory").addEventListener("click", () => { renderInventory(); show("screen-inventory"); });
$("btn-inv-back").addEventListener("click", () => show("screen-game"));

function renderInventory() {
  const list = $("item-list");
  list.innerHTML = "";
  ALL_ITEMS.forEach((item) => {
    const owned = state.flags[item.grants];
    const deployed = state.deployed[item.id];
    const card = document.createElement("div");
    card.className = "item-card" + (deployed ? " deployed" : owned ? "" : " missing");
    const status = deployed
      ? `<p class="item-status done">✔ verbaut (Technik-Workshop)</p>`
      : owned
        ? `<p class="item-status ok">im Inventar – bereit zum Verbauen</p>`
        : `<p class="item-status warn">🔒 noch nicht erworben</p>`;
    card.innerHTML = `<div class="card-emoji">${item.emoji}</div><h3>${item.name}</h3><p>${item.desc}</p>${status}`;
    list.appendChild(card);
  });
  const docsBox = $("inv-docs");
  docsBox.innerHTML = "";
  Object.entries(DOC_DEFS).forEach(([type, def]) => {
    const owned = state.docs.find((d) => d.type === type);
    if (!owned) return;
    const card = document.createElement("div");
    card.className = "doc-card";
    card.innerHTML = `<div class="card-emoji">📄</div><h3>${def.name}</h3><p>Erstellt – Downloads im Dokumente-Menü.</p>`;
    docsBox.appendChild(card);
  });
  if (!docsBox.children.length) {
    docsBox.innerHTML = "<p class='hint'>Noch keine Dokumente erstellt.</p>";
  }
}

/* ---------------- Auditplan (Map Manager) ---------------- */
$("btn-audit").addEventListener("click", () => {
  if (!state.flags.kpi) { toast("Der Auditplan öffnet sich, sobald der KPI-Report erstellt ist (Level-1-Abschluss).", true); return; }
  renderAudit();
  show("screen-audit");
});
$("btn-audit-back").addEventListener("click", () => show("screen-game"));

function renderAudit() {
  const box = $("audit-content");
  box.innerHTML = "";
  const intro = document.createElement("div");
  intro.className = "dialogue";
  intro.innerHTML = `<div class="text">${state.flags.audit ? "Internes Audit läuft/abgeschlossen. Differenzen schließen, dann externe Zertifizierung beim Auditor (2. OG)." : "Wähle die Teilbereiche für das interne Audit und starte. Jeder Bereich enthält genau eine typische Differenz (Abweichung)."}</div>`;
  box.appendChild(intro);

  if (!state.auditAreas.length) {
    const areaBox = document.createElement("div");
    areaBox.className = "checklist";
    AUDIT_AREAS.forEach((area) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.area = area.id;
      cb.checked = true;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(area.name + " – " + world[area.id].name));
      areaBox.appendChild(label);
    });
    box.appendChild(areaBox);
    const startBtn = document.createElement("button");
    startBtn.className = "btn";
    startBtn.textContent = "🔍 Internes Audit starten";
    startBtn.addEventListener("click", () => {
      const selected = [...areaBox.querySelectorAll("input:checked")].map((cb) => cb.dataset.area);
      if (!selected.length) { toast("Mindestens einen Bereich wählen.", true); return; }
      state.auditAreas = selected;
      state.findings = AUDIT_AREAS.filter((a) => selected.includes(a.id)).map((a) => ({
        area: a.id,
        areaName: a.name,
        text: a.finding.text,
        requires: a.finding.requires,
        reqLabel: a.finding.reqLabel,
        closed: false,
      }));
      addXp(30);
      toast(`Audit in ${selected.length} Bereich${selected.length > 1 ? "en" : ""} durchgeführt – ${state.findings.length} Differenz(en) dokumentiert.`);
      save();
      renderAudit();
    });
    box.appendChild(startBtn);
    return;
  }

  /* Findings-Liste */
  state.findings.forEach((finding, idx) => {
    const card = document.createElement("div");
    card.className = "item-card" + (finding.closed ? " deployed" : "");
    const reqOk = !finding.requires || state.deployed[finding.requires];
    const status = finding.closed
      ? `<p class="item-status done">✔ Differenz geschlossen (Maßnahme wirksam)</p>`
      : reqOk
        ? `<p class="item-status ok">Maßnahme möglich: ${finding.reqLabel}</p>`
        : `<p class="item-status warn">⚠ Voraussetzung: ${finding.reqLabel}</p>`;
    card.innerHTML = `<h3>🔎 ${finding.areaName}</h3><p>${finding.text}</p>${status}`;
    if (!finding.closed && reqOk) {
      const btn = document.createElement("button");
      btn.className = "btn-small";
      btn.style.margin = "8px 0 0";
      btn.textContent = "🔧 Maßnahme umsetzen & Differenz schließen";
      btn.addEventListener("click", () => {
        finding.closed = true;
        addXp(40);
        toast("Differenz geschlossen. Wirksamkeit wird im nächsten Audit geprüft.");
        save();
        checkAuditComplete();
        renderAudit();
      });
      card.appendChild(btn);
    }
    box.appendChild(card);
  });

  const summary = document.createElement("p");
  summary.className = "hint";
  summary.textContent = `Geprüfte Bereiche: ${state.auditAreas.length} · Offene Differenzen: ${state.findings.filter((f) => !f.closed).length}`;
  box.appendChild(summary);
}

function checkAuditComplete() {
  if (state.flags.audit) return;
  if (state.findings.length && state.findings.every((f) => f.closed)) {
    state.flags.audit = true;
    registerDoc("audit", {
      areas: state.auditAreas.map((id) => AUDIT_AREAS.find((a) => a.id === id).name),
      findings: state.findings.map((f) => ({ area: f.areaName, text: f.text, status: "geschlossen – Maßnahme umgesetzt" })),
    });
    toast("📋 Interner Auditbericht erstellt. Jetzt zur externen Zertifizierung: Auditor/in (2. OG)!");
  }
}

/* ---------------- Dokumente ---------------- */
$("btn-docs").addEventListener("click", () => { renderDocs(); show("screen-docs"); });
$("btn-docs-back").addEventListener("click", () => show("screen-game"));

function renderDocs() {
  const list = $("doc-list");
  list.innerHTML = "";
  checkBackend().then((online) => {
    if (!online) {
      const note = document.createElement("p");
      note.className = "hint";
      note.textContent = "Demo-Modus: Starte server.py (python server.py), um echte Word-Downloads und Mail-Versand zu nutzen.";
      list.appendChild(note);
    }
  });
  Object.entries(DOC_DEFS).forEach(([type, def]) => {
    const owned = state.docs.find((d) => d.type === type);
    const card = document.createElement("div");
    card.className = "doc-card" + (owned ? "" : " locked");
    card.innerHTML = `<div class="card-emoji">📄</div><h3>${def.name}</h3><p>${owned ? "Erstellt – bereit zum Download." : "Noch nicht erstellt – im Spielverlauf freischalten."}</p>`;
    if (owned) {
      const actions = document.createElement("div");
      actions.className = "doc-actions";
      const dl = document.createElement("button");
      dl.className = "btn-small";
      dl.textContent = backendOnline === false ? "⬇️ Download (nur mit Backend)" : "⬇️ Download (.docx)";
      dl.addEventListener("click", () => downloadDoc(type));
      const mail = document.createElement("button");
      mail.className = "btn-small";
      mail.textContent = "✉️ Per Mail zusenden";
      mail.addEventListener("click", () => mailDoc(type));
      actions.appendChild(dl);
      actions.appendChild(mail);
      card.appendChild(actions);
    }
    list.appendChild(card);
  });
}

async function downloadDoc(type) {
  const doc = state.docs.find((d) => d.type === type);
  if (!doc) return;
  if (backendOnline === false) { toast("Demo-Modus: Downloads brauchen das Python-Backend (python server.py).", true); return; }
  try {
    const resp = await fetch(`/api/documents/${type}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doc.payload),
    });
    if (!resp.ok) throw new Error();
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = DOC_DEFS[type].file;
    a.click();
    URL.revokeObjectURL(url);
    toast(`${DOC_DEFS[type].file} heruntergeladen.`);
  } catch (e) {
    backendOnline = false;
    toast("Download fehlgeschlagen – läuft server.py? Sonst Demo-Modus aktiv.", true);
  }
}

async function mailDoc(type) {
  const doc = state.docs.find((d) => d.type === type);
  if (!doc) return;
  if (backendOnline === false) { toast("Demo-Modus: Mail-Versand braucht das Python-Backend.", true); return; }
  try {
    const resp = await fetch("/api/mail/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docType: type, payload: doc.payload, recipient: "ism@muster-gmbh.example" }),
    });
    const data = await resp.json();
    if (resp.ok) toast(data.message); else toast("Versand fehlgeschlagen.", true);
  } catch (e) {
    backendOnline = false;
    toast("Mail-Versand fehlgeschlagen – Demo-Modus aktiv.", true);
  }
}

/* ---------------- Postfach ---------------- */
$("btn-inbox").addEventListener("click", async () => {
  const list = $("inbox-list");
  list.innerHTML = "<p class='hint'>Lade …</p>";
  show("screen-inbox");
  let messages = [];
  try {
    const resp = await fetch("/api/mail/inbox");
    if (resp.ok) messages = (await resp.json()).messages;
  } catch (e) { /* Demo-Modus */ }
  if (backendOnline === false) {
    messages = [
      ...state.localReplies.map((r) => ({ from: r.from, subject: r.subject, text: r.text })),
      ...messages,
    ];
  }
  list.innerHTML = "";
  if (!messages.length) {
    list.innerHTML = "<p class='hint'>Keine Mails. Frage bei der IT per Mail nach Kennzahlen oder sende dir ein Dokument über das Dokumente-Menü.</p>";
    return;
  }
  messages.forEach((m) => {
    const item = document.createElement("div");
    item.className = "inbox-item";
    if (m.attachment) {
      item.innerHTML = `✉️ <strong>Von:</strong> ism@muster-gmbh.example &nbsp; <strong>Anhang:</strong> ${m.attachment}`;
    } else {
      item.innerHTML = `✉️ <strong>Von:</strong> ${m.from} &nbsp; <strong>Betreff:</strong> ${m.subject}<br><br>${(m.text || "").replace(/\n/g, "<br>")}`;
    }
    list.appendChild(item);
  });
});
$("btn-inbox-back").addEventListener("click", () => show("screen-game"));

/* ---------------- Start ---------------- */
requestAnimationFrame(loop);
