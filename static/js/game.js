/* ISM – THE GAME – Hauptlogik */
const SAVE_KEY = "ism_save_v1";
const TILE_SIZE = 32;

const state = {
  char: null,
  xp: 0,
  flags: { management: false, hr: false, it: false, supplier: false, physical: false, visitor: false, bia: false, kpi: false },
  docs: [], // [{type, payload}]
  map: "outside",
  px: 0,
  py: 0,
};

const CHARACTERS = [
  { id: "ciso", emoji: "🕵️", name: "Alex – die zertifizierte CISO", desc: "ISO-27001-Auditoren-Erfahrung. Überzeugt mit Normen-Knowledge.", bonus: "Normen-Fragen geben doppelte XP." },
  { id: "praktiker", emoji: "🔧", name: "Sam – der Praktiker", desc: "Aus der IT gekommen. Kennt jede Abteilung, redet simpel.", bonus: "Dialoge haben eine zusätzliche Überzeugungs-Option." },
  { id: "auditorin", emoji: "📊", name: "Kim – die Auditorin", desc: "Liebt Checklisten und Dokumentation. Strukturiert bis ins Detail.", bonus: "Bögen und Checklisten geben doppelte XP." },
];

const DOC_DEFS = {
  policy: { name: "Informationssicherheits-Richtlinie", file: "Informationssicherheits-Richtlinie.docx" },
  supplier: { name: "Lieferantenbogen", file: "Lieferantenbogen.docx" },
  physical: { name: "Physische Sicherheits-Checkliste", file: "Physische-Sicherheits-Checkliste.docx" },
  visitor: { name: "Besucher-Protokoll", file: "Besucher-Protokoll.docx" },
  bia: { name: "Business Impact Analyse", file: "Business-Impact-Analyse.docx" },
  kpi: { name: "KPI-Report", file: "KPI-Report.docx" },
};

const $ = (id) => document.getElementById(id);
const screens = ["screen-title", "screen-char", "screen-game", "screen-docs", "screen-inbox"];
let currentScreen = "screen-title";

function show(screenId) {
  screens.forEach((s) => $(s).classList.add("hidden"));
  $(screenId).classList.remove("hidden");
  currentScreen = screenId;
  $("hud").classList.toggle("hidden", screenId === "screen-title" || screenId === "screen-char");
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

function registerDoc(type, payload) {
  if (!state.docs.find((d) => d.type === type)) {
    state.docs.push({ type, payload });
    toast(`📄 Neues Dokument erstellt: ${DOC_DEFS[type].name}`);
    save();
  }
}

/* ---------------- Save / Load ---------------- */
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      char: state.char, xp: state.xp, flags: state.flags, docs: state.docs,
      map: state.map, px: state.px, py: state.py,
    }));
  } catch (e) { /* localStorage evtl. nicht verfügbar */ }
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
}

/* ---------------- Titel & Charakterwahl ---------------- */
$("btn-start").addEventListener("click", () => {
  if (loadSave() && !confirm("Es existiert ein Spielstand. Wirklich neu starten?")) return;
  renderCharSelect();
  show("screen-char");
});
$("btn-continue").addEventListener("click", () => {
  const s = loadSave();
  if (!s) return;
  state.char = s.char; state.xp = s.xp || 0; state.flags = s.flags; state.docs = s.docs || [];
  startGame(s.map, s.px, s.py);
});

if (loadSave() && loadSave().char) $("btn-continue").style.display = "";

function renderCharSelect() {
  const list = $("char-list");
  list.innerHTML = "";
  CHARACTERS.forEach((c) => {
    const card = document.createElement("div");
    card.className = "char-card";
    card.innerHTML = `<div class="card-emoji">${c.emoji}</div><h3>${c.name}</h3><p>${c.desc}</p><p><strong>${c.bonus}</strong></p>`;
    card.addEventListener("click", () => pickChar(c));
    list.appendChild(card);
  });
}

function pickChar(c) {
  state.char = c;
  state.xp = 0;
  state.flags = { management: false, hr: false, it: false, supplier: false, physical: false, visitor: false, bia: false, kpi: false };
  state.docs = [];
  const spawn = findSpawn("outside");
  startGame("outside", spawn.x, spawn.y);
}

function findSpawn(mapId) {
  const map = world[mapId];
  for (let y = 0; y < map.h; y++) {
    const row = map.rows[y];
    const x = row.indexOf("@");
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}

function startGame(mapId, px, py) {
  $("hud-name").textContent = state.char.emoji + " " + state.char.name.split(" – ")[0];
  $("hud-role").textContent = "Integrated Security Manager/in";
  $("hud-xp").textContent = `XP: ${state.xp}`;
  show("screen-game");
  if (typeof px === "number" && typeof py === "number") {
    setMap(mapId, px * TILE_SIZE + TILE_SIZE / 2, py * TILE_SIZE + TILE_SIZE / 2);
  } else {
    const map = world[mapId];
    setMap(mapId, px, py, true);
  }
  save();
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
    dialogue(content, "🛎️ Empfang", "Guten Morgen! Vorhin kam ein Techniker, der 'nur kurz zum Serverraum' wollte – ohne Termin. Wir brauchen ein Besucher-Protokoll. Nehmen Sie die Daten auf:");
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
        addXp(60);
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
      dialogue(content, "🗑️ Mülltonne", "Keine Akten mehr auffindbar. Der Ayurveda ist gewahrt.");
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
      dialogue(content, "👔 Geschäftsführung", "Die Freigabe ist erteilt. Viel Erfolg beim ISMS-Aufbau!");
      return;
    }
    dialogue(content, "👔 Geschäftsführung", "Was kann ich für Sie tun? Wir haben wenig Zeit – die Versicherung fragt nach unserem Sicherheitsniveau.");
    const opts = [
      {
        label: "🗂️ 'Wir brauchen ein ISMS nach ISO 27001 – das senkt unser Risiko und unsere Versicherungsprämie.'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Risiko und Prämie klingt gut. Sie haben meine Freigabe und ein Budget. Fangen Sie bei HR an!");
          addXp(50);
          state.flags.management = true;
          done(content);
        },
      },
      {
        label: "⚠️ 'Hacker! Wir werden sonst jederzeit attackiert!'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Panik hilft nicht. Kommen Sie wieder mit Zahlen und Risiken.");
          addXp(10);
        },
      },
    ];
    if (state.char.id === "praktiker") {
      opts.push({
        label: "🤝 'Sie kennen mich – ich kenne jede Abteilung. Lassen Sie mich das pragmatisch angehen.'",
        action: () => {
          dialogue(content, "👔 Geschäftsführung", "Das glaube ich Ihnen. Freigabe erteilt – los geht's bei HR!");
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
    if (state.flags.hr) {
      dialogue(content, "🧑‍💼 HR-Leitung", "Die Richtlinie ist kommuniziert. Neue Mitarbeitende werden beim Onboarding geschult.");
      return;
    }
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
        addXp(75);
        done(content);
      },
    }]);
  },

  /* --- IT: ISO-27001-Quiz --- */
  it(content) {
    if (gated(content, "hr", "Die IT will erst eine kommunizierte Richtlinie sehen.")) return;
    if (state.flags.it) {
      dialogue(content, "🖥️ IT-Leitung", "Wir arbeiten nach den ISO-27001-Maßnahmen. Beim Einkauf bekommen Sie die Lieferantenliste.");
      return;
    }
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
    let score = 0, idx = 0;
    const askQ = () => {
      if (idx >= quiz.length) {
        if (score >= 2) {
          dialogue(content, "🖥️ IT-Leitung", `Stark! ${score}/3. Sie haben mein Vertrauen – die Lieferantenliste bekommen Sie vom Einkauf oben.`);
          addXp(state.char.id === "ciso" ? 120 : 60);
          state.flags.it = true;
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
          if (correct) { score++; toast("Richtig!"); } else toast("Leider falsch.", true);
          idx++;
          askQ();
        },
      })));
    };
    askQ();
  },

  /* --- Einkauf: Lieferantenbogen --- */
  suppliers(content) {
    if (gated(content, "it", "Der Einkauf wartet auf das Okay der IT.")) return;
    if (state.flags.supplier) {
      dialogue(content, "📦 Einkaufsleitung", "Der Lieferantenbogen liegt in Ihren Dokumenten. Weiter geht's mit der physischen Sicherheitsprüfung.");
      return;
    }
    dialogue(content, "📦 Einkaufsleitung", "Wir haben viele Lieferanten. Nehmen Sie den wichtigsten auf: 'CloudHost AG' – die hosten unser ERP. Füllen Sie den Prüfbogen aus:");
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
        dialogue(content, "📦 Einkaufsleitung", "Bogen dokumentiert. Und jetzt schauen Sie sich den Serverraum an – da war ja dieser 'Techniker' …");
        registerDoc("supplier", {
          supplier: "CloudHost AG",
          category: $("sup-category").value,
          personalData: $("sup-pdata").value,
          criticality: Number($("sup-crit").value),
          measures: $("sup-measures").value,
          assessment: "bewertet im ISMS-Prozess",
        });
        state.flags.supplier = true;
        addXp(state.char.id === "auditorin" ? 150 : 75);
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
        addXp(state.char.id === "auditorin" ? 150 : 75);
        done(content);
      },
    }]);
  },

  /* --- Krisenstab: BIA --- */
  bia(content) {
    if (gated(content, "supplier", "Der Krisenstab wartet auf die Lieferanten- und Sicherheitsprüfung.")) return;
    if (state.flags.bia) {
      dialogue(content, "📈 Krisenstab", "Die BIA ist abgeschlossen. Erstellen Sie jetzt den KPI-Report, dann ist das ISMS-Grundgerüst komplett.");
      if (!state.flags.kpi) {
        choices(content, [{
          label: "📊 KPI-Report erstellen",
          action: () => {
            registerDoc("kpi", { kpis: [
              { name: "Schulungsteilnahme", target: "95 %", actual: "initiierend" },
              { name: "Gemeldete Vorfälle", target: "alle gemeldet", actual: "Meldeprozess aktiv" },
              { name: "Abgeschlossene Lieferantenbögen", target: "100 %", actual: "1 von 12" },
              { name: "Besucher-Protokolle vollständig", target: "100 %", actual: state.flags.visitor ? "ja" : "nein" },
              { name: "Physische Checks Serverraum", target: "100 %", actual: state.flags.physical ? "ja" : "nein" },
            ]});
            state.flags.kpi = true;
            addXp(100);
            dialogue(content, "🏁 Geschäftsführung", "Stark! Das ISMS-Grundgerüst steht: Richtlinie, Lieferantenbogen, physische Checks, BIA und KPI-Report. Sie sind befördert – Level 1 geschafft!");
            done(content);
          },
        }]);
      }
      return;
    }
    if (!state.flags.physical) {
      dialogue(content, "📈 Krisenstab", "Für eine belastbare BIA brauche ich erst die physischen Checks im Serverraum. Die Tür stand zuletzt offen …");
      return;
    }
    dialogue(content, "📈 Krisenstab-Leiterin", "Für die Business Impact Analyse: Bewerten Sie unsere Kernprozesse nach Ausfallzeit (RTO) und Schaden.");
    const table = document.createElement("table");
    table.className = "bia";
    table.innerHTML = `<tr><th>Prozess</th><th>max. Ausfallzeit (RTO)</th><th>Schaden</th><th>Kritikalität 1–5</th></tr>`;
    const processes = ["E-Mail-Kommunikation", "ERP-System", "Website", "Fertigungssteuerung"];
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
          ? "Kritikalität ≥ 4 erkannt – das ERP benötigt Schutzmaßnahmen mit höchster Priorität. Gute Arbeit, die BIA ist dokumentiert."
          : "Bewertung abgeschlossen – prüfen Sie, ob alle kritischen Prozesse korrekt eingestuft sind.");
        registerDoc("bia", { processes: data });
        state.flags.bia = true;
        addXp(state.char.id === "auditorin" ? 150 : 75);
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
    ["it", "🖥️ ISO-27001-Check in der IT bestehen"],
    ["supplier", "📦 Lieferantenbogen beim Einkauf erstellen"],
    ["physical", "🧯 Physische Checks im Serverraum abschließen"],
    ["bia", "📈 Business Impact Analyse abschließen"],
    ["kpi", "📊 KPI-Report erstellen (Endgame)"],
  ];
  log.innerHTML = "<h3>📋 Questlog</h3>" + quests.map(
    ([f, text]) => `<li class="${state.flags[f] ? "done" : ""}">${text}</li>`
  ).join("");
}

/* ---------------- Dokumente ---------------- */
$("btn-docs").addEventListener("click", () => { renderDocs(); show("screen-docs"); });
$("btn-docs-back").addEventListener("click", () => show("screen-game"));

function renderDocs() {
  const list = $("doc-list");
  list.innerHTML = "";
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
      dl.textContent = "⬇️ Download (.docx)";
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
  const resp = await fetch(`/api/documents/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(doc.payload),
  });
  if (!resp.ok) { toast("Download fehlgeschlagen.", true); return; }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = DOC_DEFS[type].file;
  a.click();
  URL.revokeObjectURL(url);
  toast(`${DOC_DEFS[type].file} heruntergeladen.`);
}

async function mailDoc(type) {
  const doc = state.docs.find((d) => d.type === type);
  const resp = await fetch("/api/mail/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ docType: type, payload: doc.payload, recipient: "ism@muster-gmbh.example" }),
  });
  const data = await resp.json();
  if (resp.ok) toast(data.message); else toast("Versand fehlgeschlagen.", true);
}

/* ---------------- Postfach ---------------- */
$("btn-inbox").addEventListener("click", async () => {
  const list = $("inbox-list");
  list.innerHTML = "<p class='hint'>Lade …</p>";
  show("screen-inbox");
  const resp = await fetch("/api/mail/inbox");
  const data = await resp.json();
  list.innerHTML = "";
  if (!data.messages.length) {
    list.innerHTML = "<p class='hint'>Keine Mails. Sende dir ein Dokument über das Dokumente-Menü (✉️ Per Mail zusenden).</p>";
    return;
  }
  data.messages.forEach((m) => {
    const item = document.createElement("div");
    item.className = "inbox-item";
    item.innerHTML = `✉️ <strong>Von:</strong> ism@muster-gmbh.example &nbsp; <strong>Anhang:</strong> ${m.attachment}`;
    list.appendChild(item);
  });
});
$("btn-inbox-back").addEventListener("click", () => show("screen-game"));

/* ---------------- Start ---------------- */
requestAnimationFrame(loop);
