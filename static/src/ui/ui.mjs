/* ISM – THE GAME: DOM-UI (Screens, Overlay, Menüs) */
import {
  state, save, registerDoc, DOC_DEFS, ALL_ITEMS, AUDIT_AREAS, bus,
} from "../core/state.mjs";
import { world } from "../data/maps.mjs";

export const $ = (id) => document.getElementById(id);

const screens = ["screen-title", "screen-char", "screen-scope", "screen-game", "screen-inventory", "screen-audit", "screen-docs", "screen-inbox"];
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
