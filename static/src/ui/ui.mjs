/* ISM – THE GAME: DOM-UI (Screens, Overlay, Menüs) */
import {
  state, save, registerDoc, updateDoc, checkAchievements, appendLog,
  ACHIEVEMENTS, DOC_DEFS, ALL_ITEMS, AUDIT_AREAS, bus,
} from "../core/state.mjs";
import { world } from "../data/maps.mjs";

export const $ = (id) => document.getElementById(id);

const screens = ["screen-title", "screen-char", "screen-intro", "screen-scope", "screen-game", "screen-inventory", "screen-audit", "screen-docs", "screen-inbox", "screen-role", "screen-achievements", "screen-logbook"];
let currentScreen = "screen-title";
let backendOnline = null;
let openHandler = null; // wird von main registriert: openHandler(action, title)

export function registerOverlayHandler(fn) { openHandler = fn; }

export function show(screenId) {
  screens.forEach((s) => $(s).classList.add("hidden"));
  $(screenId).classList.remove("hidden");
  currentScreen = screenId;
  $("hud").classList.toggle("hidden", screenId === "screen-title" || screenId === "screen-char" || screenId === "screen-scope");
  if (screenId === "screen-game") renderQuestLog();
}

export function toast(msg, isError) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.toggle("error", !!isError);
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 3500);
}

export function isPaused() { return !$("overlay").classList.contains("hidden"); }
export function currentGameScreen() { return currentScreen; }

/* ---------------- Overlay ---------------- */
export function openOverlay(entity) {
  if (!openHandler) return;
  openHandler(entity.action, entity.emoji + " " + entity.label);
  $("overlay").classList.remove("hidden");
  bus.emit("overlay-open");
}
export function closeOverlay() {
  $("overlay").classList.add("hidden");
  bus.emit("overlay-close");
  save();
  checkAchievements();
}
export function overlayContent() { return $("overlay-content"); }

$("btn-overlay-close").addEventListener("click", closeOverlay);

/* ---------------- Dialog-Bausteine ---------------- */
export function dialogue(content, speaker, text) {
  const div = document.createElement("div");
  div.className = "dialogue";
  div.innerHTML = `<div class="speaker">${speaker}</div><div class="text">${text}</div>`;
  content.appendChild(div);
}

export function choices(content, options) {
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

export function done(content, text) {
  const msg = document.createElement("div");
  msg.className = "dialogue";
  msg.innerHTML = `<div class="text">✔ ${text || "Aufgabe erledigt! Fortsetzen: Esc oder ✖."}</div>`;
  content.appendChild(msg);
}

export function gated(content, flag, msg) {
  if (state.flags[flag]) return false;
  if (msg) toast(msg, true);
  return true;
}

/* ---------------- Questlog ---------------- */
function checkAuditComplete() {
  if (state.flags.audit) return;
  if (state.findings.length && state.findings.every((f) => f.closed)) {
    state.flags.audit = true;
    registerDoc("audit", {
      areas: state.auditAreas.map((id) => AUDIT_AREAS.find((a) => a.id === id).name),
      findings: state.findings.map((f) => ({ area: f.areaName, text: f.text, status: "geschlossen – Maßnahme umgesetzt" })),
    });
    toast("📋 Interner Auditbericht erstellt. Jetzt zur externen Zertifizierung: Auditor/in (2. OG)!");
    save();
  }
}

export function renderQuestLog() {
  const log = $("quest-log");
  const quests = [
    ["management", "👔 Freigabe beim Management erhalten"],
    ["norms", "📚 Norm-Kataloge in der Bibliothek abholen (1. OG)"],
    ["gap", "📊 Gap-Analyse (Ist-Soll) in der ISMS-Ablage durchführen"],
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

/* ---------------- Backend / Demo-Modus ---------------- */
export async function checkBackend() {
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
export function backendAvailable() { return backendOnline; }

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

export function renderAudit() {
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
        area: a.id, areaName: a.name, text: a.finding.text,
        requires: a.finding.requires, reqLabel: a.finding.reqLabel, closed: false,
      }));
      bus.emit("xp", state.xp);
      toast(`Audit in ${selected.length} Bereich${selected.length > 1 ? "en" : ""} durchgeführt – ${state.findings.length} Differenz(en) dokumentiert.`);
      save();
      renderAudit();
    });
    box.appendChild(startBtn);
    return;
  }

  state.findings.forEach((finding) => {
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
        bus.emit("xp", state.xp);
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
      note.textContent = "Demo-Modus: Starte server.py, um echte Word-Downloads und Mail-Versand zu nutzen.";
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
      dl.textContent = backendAvailable() === false ? "⬇️ Download (nur mit Backend)" : "⬇️ Download (.docx)";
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
  if (backendAvailable() === false) { toast("Demo-Modus: Downloads brauchen das Python-Backend (python server.py).", true); return; }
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
    toast("Download fehlgeschlagen – läuft server.py? Sonst Demo-Modus aktiv.", true);
  }
}

async function mailDoc(type) {
  const doc = state.docs.find((d) => d.type === type);
  if (!doc) return;
  if (backendAvailable() === false) { toast("Demo-Modus: Mail-Versand braucht das Python-Backend.", true); return; }
  try {
    const resp = await fetch("/api/mail/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docType: type, payload: doc.payload, recipient: "ism@muster-gmbh.example" }),
    });
    const data = await resp.json();
    if (resp.ok) toast(data.message); else toast("Versand fehlgeschlagen.", true);
  } catch (e) {
    toast("Mail-Versand fehlgeschlagen – Demo-Modus aktiv.", true);
  }
}

/* ---------------- Rollenwechsel & Multi-Account ---------------- */
$("btn-role").addEventListener("click", () => { renderRole(); show("screen-role"); });
$("btn-role-back").addEventListener("click", () => show("screen-game"));

function renderRole() {
  const box = $("role-content");
  box.innerHTML = "";
  const roles = [
    { id: "ism", emoji: "🧑‍💼", name: "ISM-Manager/in", desc: "Hauptrolle: ISMS aufbauen, Dokumente erstellen, Audits planen." },
    { id: "gf", emoji: "👔", name: "Geschäftsführung", desc: "Freigaben & Akzeptanzen: Richtlinie genehmigen, RACI-Rollen annehmen, Jahres-Review." },
    { id: "staff", emoji: "🧑‍🎓", name: "Mitarbeiter/in", desc: "Awareness: Phishing-Simulation & Social-Engineering-Minigames." },
  ];
  roles.forEach((r) => {
    const card = document.createElement("div");
    card.className = "role-card" + (state.role === r.id ? " active" : "");
    card.innerHTML = `<h3>${r.emoji} ${r.name} ${state.role === r.id ? "– <span style='color:#2ea043'>aktiv</span>" : ""}</h3><p>${r.desc}</p>`;
    const btn = document.createElement("button");
    btn.className = "btn-small";
    btn.textContent = state.role === r.id ? "🔄 Aktuell gespielt" : "🎭 Rolle übernehmen";
    btn.addEventListener("click", () => {
      state.role = r.id;
      appendLog("Rollenwechsel", `Spielt jetzt als ${r.name}`);
      toast(`🎭 Rolle: ${r.name}`);
      save();
      renderRole();
    });
    card.appendChild(btn);
    box.appendChild(card);
  });

  /* GF-Aktionen: Freigaben & Akzeptanzen (Real-Life-Consequences) */
  const gfBox = document.createElement("div");
  gfBox.className = "role-card";
  gfBox.innerHTML = "<h3>👔 Offene Freigaben & Akzeptanzen (Geschäftsführung)</h3>";
  const pending = [];
  const policy = state.docs.find((d) => d.type === "policy");
  if (policy && !state.approvals.policy) pending.push({ id: "policy", label: "📄 Informationssicherheits-Richtlinie genehmigen und firmenweit veröffentlichen" });
  const raci = state.docs.find((d) => d.type === "raci");
  if (raci && !state.approvals.raci) pending.push({ id: "raci", label: "🧾 RACI-Matrix annehmen (Rollen & Verantwortlichkeiten akzeptieren)" });
  if (!state.flags.review && state.docs.length >= 5) pending.push({ id: "review", label: "📅 Jahresüberprüfung durchführen: Dokumente auf Aktualität prüfen (Review-Runde)" });
  if (!pending.length) {
    gfBox.innerHTML += "<p class='hint'>Keine offenen Punkte. Als GF alles freigegeben. 👍</p>";
  } else {
    pending.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "choice";
      btn.style.marginBottom = "8px";
      btn.textContent = item.label;
      btn.addEventListener("click", () => handleApproval(item.id));
      gfBox.appendChild(btn);
    });
  }
  box.appendChild(gfBox);

  /* Mitarbeiter-Aktionen: Awareness-Minigames */
  const staffBox = document.createElement("div");
  staffBox.className = "role-card";
  staffBox.innerHTML = "<h3>🧑‍🎓 Awareness-Minigames (Mitarbeiter/in)</h3><p class='hint'>Phishing-Erkennung trainieren – Ergebnisse zählen für den KPI 'Schulungsteilnahme' und landen im Log.</p>";
  const phishBtn = document.createElement("button");
  phishBtn.className = "btn-small";
  phishBtn.textContent = "🎣 Phishing-Simulation starten";
  phishBtn.addEventListener("click", phishingMinigame);
  staffBox.appendChild(phishBtn);
  box.appendChild(staffBox);
}

function handleApproval(id) {
  if (id === "policy") {
    const doc = state.docs.find((d) => d.type === "policy");
    doc.payload.status = "freigegeben (GF)";
    doc.payload.changeLog = [...(doc.payload.changeLog || []), "Freigabe durch Geschäftsführungs-Rolle: Richtlinie wird allen Mitarbeitenden zur Verfügung gestellt."];
    state.approvals.policy = true;
    appendLog("Richtlinie freigegeben", "GF-Richtlinie akzeptiert, aktualisiert und firmenweit veröffentlicht");
    toast("📄 Richtlinie freigegeben & veröffentlicht – Mitarbeitende erhalten sie per In-Game-Mail-Verteiler.");
  } else if (id === "raci") {
    state.approvals.raci = true;
    appendLog("RACI-Rollen akzeptiert", "Geschäftsführung hat die RACI-Matrix-Rollen angenommen");
    toast("🧾 RACI-Rollen akzeptiert – Verantwortlichkeiten sind bindend.");
  } else if (id === "review") {
    const reviews = state.docs.map((d) => ({
      name: DOC_DEFS[d.type].name,
      ok: "aktuell",
      note: d.payload.version ? `Version ${d.payload.version}` : "Version 1.0 – geprüft, aktuell",
    }));
    registerDoc("review", { reviews });
    state.flags.review = true;
    appendLog("Jahresüberprüfung", `${reviews.length} Dokumente auf Aktualität, Zugriffszeiten und Wiederherstellbarkeit geprüft – Ergebnis: Review-Dokument`);
    toast(`📅 Jahresüberprüfung: ${reviews.length} Dokumente geprüft – Review-Dokument erstellt.`);
  }
  save();
  checkAchievements();
  renderRole();
}

/* Phishing-Minigame: 3 Mails, eine ist der Phishing-Versuch */
const PHISH_MAILS = [
  { sender: "it-service@unternehmen.example", subject: "Wartung: Passwort läuft ab", body: "Ihr Passwort läuft morgen ab. Bitte über das Intranet-Portal (Lesezeichen) ändern.", phish: false },
  { sender: "it-sicherheit@unternehmens-portal-login.example", subject: "DRINGEND: Konto wird gesperrt!", body: "Klicken Sie JETZT auf den Link, um Ihr Konto zu verifizieren: http://firmen-login-verify.example", phish: true },
  { sender: "personal@unternehmen.example", subject: "Neue Sicherheitsrichtlinie", body: "Im Anhang die neue Richtlinie. Bitte bis Freitag lesen – Fragen an HR.", phish: false },
];

function phishingMinigame() {
  toast("🎣 Phishing-Simulation: Welche Mail ist der Angriff?");
  const box = $("role-content");
  box.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "role-card";
  wrap.innerHTML = "<h3>🎣 Posteingang (Simulation)</h3>";
  PHISH_MAILS.forEach((mail, idx) => {
    const card = document.createElement("div");
    card.className = "log-entry";
    card.innerHTML = `<strong>Von:</strong> ${mail.sender}<br><strong>Betreff:</strong> ${mail.subject}<br>${mail.body}<br>`;
    const btn = document.createElement("button");
    btn.className = "btn-small";
    btn.textContent = "🚩 Diese Mail ist Phishing!";
    btn.addEventListener("click", () => {
      if (mail.phish) {
        state.minigames.phishing += 1;
        appendLog("Phishing-Simulation", "Mitarbeiter-Rolle hat die Phishing-Mail korrekt erkannt");
        toast(`✅ Richtig erkannt! (${state.minigames.phishing}/2 für das Achievement)`);
      } else {
        appendLog("Phishing-Simulation", "Mitarbeiter-Rolle hat eine legitime Mail als Phishing markiert (Fehlalarm)");
        toast("❌ Das war eine legitime Mail – Fehlalarm. Tipp: Absender-Domain genau prüfen!", true);
      }
      save();
      checkAchievements();
      renderRole();
    });
    card.appendChild(btn);
    wrap.appendChild(card);
  });
  box.appendChild(wrap);
}

/* ---------------- Achievements ---------------- */
$("btn-achievements").addEventListener("click", () => { renderAchievements(); show("screen-achievements"); });
$("btn-achievements-back").addEventListener("click", () => show("screen-game"));

function renderAchievements() {
  const box = $("achievements-content");
  box.innerHTML = "";
  ACHIEVEMENTS.forEach((a) => {
    const unlocked = state.achievements.includes(a.id);
    const card = document.createElement("div");
    card.className = "item-card" + (unlocked ? " deployed" : " missing");
    card.innerHTML = `<div class="card-emoji">${unlocked ? "🏆" : "🔒"}</div><h3>${a.name}</h3><p>${a.desc}</p>${unlocked ? '<p class="item-status done">✔ freigeschaltet (+20 XP)</p>' : '<p class="item-status warn">noch offen</p>'}`;
    box.appendChild(card);
  });
}

/* ---------------- Logbuch ---------------- */
$("btn-logbook").addEventListener("click", async () => { await renderLogbook(); show("screen-logbook"); });
$("btn-logbook-back").addEventListener("click", () => show("screen-game"));

async function renderLogbook() {
  const box = $("logbook-content");
  box.innerHTML = "<p class='hint'>Lade Log …</p>";
  let entries = state.localLog;
  let chainValid = null;
  try {
    const resp = await fetch("/api/log");
    if (resp.ok) {
      const data = await resp.json();
      entries = data.entries;
      chainValid = data.chainValid;
    }
  } catch (e) { /* Demo-Modus: lokales Log */ }
  $("log-chain-status").innerHTML = chainValid === null
    ? "<em>Backend offline – Log lokal (Demo, nicht hash-gesichert)</em>"
    : chainValid
      ? "<strong style='color:#2ea043'>✔ Hash-Kette gültig – unverändert</strong>"
      : "<strong style='color:#f85149'>⚠ HASH-KETTE GEBROCHEN – Manipulation erkannt!</strong>";
  box.innerHTML = "";
  if (!entries.length) {
    box.innerHTML = "<p class='hint'>Noch keine Log-Einträge. Handlungen im Spiel werden hier automatisch protokolliert.</p>";
    return;
  }
  [...entries].reverse().forEach((e) => {
    const item = document.createElement("div");
    item.className = "log-entry";
    item.innerHTML = `<strong>#${e.id} [${e.ts}] ${e.actor} (${e.role})</strong><br>${e.event}${e.details ? " – " + e.details : ""}<br><span class="hash">sha256: ${String(e.hash).slice(0, 24)}…</span>`;
    box.appendChild(item);
  });
}

/* ---------------- Hauptmenü: Dokumente & Exit ---------------- */
$("btn-menu-docs").addEventListener("click", () => {
  if (!state.docs.length) { toast("Kein Spielstand geladen – erst New Game oder Load Game.", true); return; }
  renderDocs();
  show("screen-docs");
});
$("btn-exit").addEventListener("click", () => {
  save();
  toast("Spielstand gespeichert. Danke fürs Spielen – Fenster kann geschlossen werden.");
  document.querySelectorAll("section.screen").forEach((s) => s.classList.add("hidden"));
  $("screen-title").classList.remove("hidden");
  currentScreen = "screen-title";
  try { window.close(); } catch (e) { /* Browser blockiert evtl. */ }
});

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
  if (backendAvailable() === false) {
    messages = [...state.localReplies.map((r) => ({ from: r.from, subject: r.subject, text: r.text })), ...messages];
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
