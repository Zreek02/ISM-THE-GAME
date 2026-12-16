/* ISM – THE GAME: Bootstrap (Phaser + UI-Verdrahtung) */
import { WorldScene } from "./scene/world-scene.mjs";
import {
  state, CHARACTERS, DEFAULT_FLAGS, bus, save, loadSave, registerDoc,
} from "./core/state.mjs";

import { findSpawn, TILE_SIZE } from "./data/maps.mjs";
import {
  $, show, toast, overlayContent, registerOverlayHandler, renderQuestLog,
  checkBackend, closeOverlay, currentGameScreen,
} from "./ui/ui.mjs";
import { CONTENT } from "./data/content.mjs";

let phaserGame = null;

/* Overlay: Content anhand der Action rendern */
registerOverlayHandler((action, title) => {
  $("overlay-title").textContent = title;
  const content = overlayContent();
  content.innerHTML = "";
  if (CONTENT[action]) CONTENT[action](content);
});

/* HUD-XP via Bus */
bus.on("xp", (xp) => { $("hud-xp").textContent = `XP: ${xp}`; });
bus.on("xp-bonus", ({ amount, base, skill, active }) => {
  if (active) toast(`✨ Skill-Bonus ${skill}: +${amount - base} XP`);
});
bus.on("doc", (type) => toast("📄 Neues Dokument erstellt"));

/* Global: Esc schließt Overlay */
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeOverlay();
});

/* ---------------- Titel & Charakter ---------------- */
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

if (loadSave() && loadSave().char) $("btn-continue").style.display = "";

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

/* ---------------- Scope & Normen ---------------- */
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
  const normCount = 1 + (state.norms.qm ? 1 : 0) + (state.norms.bcm ? 1 : 0) + (state.norms.privacy ? 1 : 0);
  /* Einführungs-Briefing (Ladebildschirm-Ersatz) */
  $("intro-content").innerHTML = `
    <div class="speaker">📡 Einsatzbriefing – Tag 1</div>
    <div class="text">Du bist jetzt <strong>ISM-Manager/in</strong> bei <strong>${name}</strong>.<br><br>
    Deine Aufgabe: das integrierte Managementsystem aufbauen – <strong>${normCount} Norm${normCount > 1 ? "en" : ""}</strong> integriert (ISO/IEC 27001${state.norms.qm ? " + ISO 9001" : ""}${state.norms.bcm ? " + ISO 22301" : ""}${state.norms.privacy ? " + ISO 27701" : ""}).<br><br>
    Dein Toolset ist noch leer – dein Beutel sammelt Richtlinien, Stifte für Audits und Action-Items.<br>
    <strong>Dein erster Termin: Geschäftsführung (1. OG).</strong> Halte die Präsentation – das Protokoll schreibt sich automatisch mit.<br><br>
    <em>Jede Handlung landet im unveränderlichen Log (📜 im HUD).</em></div>`;
  show("screen-intro");
});

$("btn-intro-continue").addEventListener("click", () => {
  const spawn = findSpawn("outside");
  startGame("outside", spawn.x, spawn.y);
  toast("👉 Erster Termin: Geschäftsführung im 1. OG – die Tür ins Gebäude ist geradeaus.");
});

/* ---------------- Spielstart ---------------- */
function startGame(mapId, px, py) {
  $("hud-name").textContent = state.char.emoji + " " + state.char.name.split(" – ")[0];
  $("hud-role").textContent = `ISM bei ${state.company.name}`;
  $("hud-xp").textContent = `XP: ${state.xp}`;
  if (typeof px === "number" && typeof py === "number" && px > 8) {
    state.map = mapId;
    state.px = px;
    state.py = py;
  } else {
    state.map = mapId;
    state.px = px * TILE_SIZE + TILE_SIZE / 2;
    state.py = py * TILE_SIZE + TILE_SIZE / 2;
  }
  show("screen-game");
  bootPhaser();
  checkBackend();
  registerDoc("concept", {});
  save();
}

function bootPhaser() {
  if (phaserGame) {
    phaserGame.scene.getScene("world").scene.restart();
    return;
  }
  phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-wrap",
    width: 768,
    height: 512,
    backgroundColor: "#0d1117",
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [WorldScene],
  });
}

/* Resize: Kamera-Zoom an Container anpassen */
window.addEventListener("resize", () => {
  const scene = phaserGame && phaserGame.scene.getScene("world");
  if (scene && scene.scaleCanvas) scene.scaleCanvas();
});
