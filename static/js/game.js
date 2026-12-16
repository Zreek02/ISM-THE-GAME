/* ISM – THE GAME */
const state = {
  char: null,
  xp: 0,
  day: 1,
  flags: { management: false, hr: false, it: false, supplier: false, bia: false, kpi: false },
  docs: [], // [{type, name, payload}]
};

const CHARACTERS = [
  {
    id: "ciso",
    emoji: "🕵️",
    name: "Alex – der zertifizierte CISO",
    desc: "ISO 27001 Auditoren-Erfahrung. Überzeugt mit Normen-Knowledge.",
    bonus: "Normen-Fragen geben doppelte XP.",
  },
  {
    id: "praktiker",
    emoji: "🔧",
    name: "Sam – der Praktiker",
    desc: "Aus der IT gekommen. Kennt jede Abteilung, redet simpel.",
    bonus: "Dialoge haben eine zusätzliche Überzeugungs-Option.",
  },
  {
    id: "auditorin",
    emoji: "📊",
    name: "Kim – die Auditorin",
    desc: "Liebt Checklisten und Dokumentation. Strukturiert bis ins Detail.",
    bonus: "Lieferantenbögen und BIA geben doppelte XP.",
  },
];

const DOC_DEFS = {
  policy: { name: "Informationssicherheits-Richtlinie", file: "Informationssicherheits-Richtlinie.docx" },
  supplier: { name: "Lieferantenbogen", file: "Lieferantenbogen.docx" },
  bia: { name: "Business Impact Analyse", file: "Business-Impact-Analyse.docx" },
  kpi: { name: "KPI-Report", file: "KPI-Report.docx" },
};

const $ = (id) => document.getElementById(id);
const screens = ["screen-title", "screen-char", "screen-map", "screen-location", "screen-docs", "screen-inbox"];

function show(screenId) {
  screens.forEach((s) => $(s).classList.add("hidden"));
  $(screenId).classList.remove("hidden");
  $("hud").classList.toggle("hidden", screenId === "screen-title" || screenId === "screen-char");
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
}

function registerDoc(type, payload) {
  if (!state.docs.find((d) => d.type === type)) {
    state.docs.push({ type, payload });
    toast(`Neues Dokument erstellt: ${DOC_DEFS[type].name}`);
  }
}

/* ---------------- Title & Charakterwahl ---------------- */

$("btn-start").addEventListener("click", () => {
  const list = $("char-list");
  list.innerHTML = "";
  CHARACTERS.forEach((c) => {
    const card = document.createElement("div");
    card.className = "char-card";
    card.innerHTML = `<div class="card-emoji">${c.emoji}</div><h3>${c.name}</h3><p>${c.desc}</p><p><strong>${c.bonus}</strong></p>`;
    card.addEventListener("click", () => pickChar(c));
    list.appendChild(card);
  });
  show("screen-char");
});

function pickChar(c) {
  state.char = c;
  $("hud-name").textContent = c.emoji + " " + c.name.split(" – ")[0];
  $("hud-role").textContent = "Integrated Security Manager/in";
  toast(`Willkommen, ${c.name.split(" – ")[0]}! Tag 1 beginnt.`);
  renderMap();
  show("screen-map");
}

/* ---------------- Karte ---------------- */

const LOCATIONS = [
  { id: "management", emoji: "👔", title: "Management (EG)", desc: "Budget und Freigabe holen." },
  { id: "hr", emoji: "🧑‍💼", title: "HR (1. OG)", desc: "Richtlinien erstellen und kommunizieren." },
  { id: "it", emoji: "🖥️", title: "IT-Abteilung (2. OG)", desc: "Technik und Normen-Know-how." },
  { id: "suppliers", emoji: "📦", title: "Lieferantenmanagement (2. OG)", desc: "Checklisten und Lieferantenbögen." },
  { id: "bia", emoji: "📈", title: "Krisenstab / BIA-Raum (3. OG)", desc: "Business Impact Analyse erstellen." },
];

function statusOf(id) {
  if (state.flags[id]) return { cls: "done", label: "✔ erledigt" };
  const prev = { hr: "management", it: "hr", suppliers: "it", bia: "supplier" }[id];
  if (!prev || state.flags[prev]) return { cls: "open", label: "● bereit" };
  return { cls: "locked", label: "🔒 gesperrt" };
}

function renderMap() {
  const grid = $("map-grid");
  grid.innerHTML = "";
  LOCATIONS.forEach((loc) => {
    const st = statusOf(loc.id);
    const card = document.createElement("div");
    card.className = "map-card";
    card.innerHTML = `<div class="card-emoji">${loc.emoji}</div><h3>${loc.title}</h3><p>${loc.desc}</p><p class="status ${st.cls}">${st.label}</p>`;
    card.addEventListener("click", () => {
      if (st.cls === "locked") { toast("Diese Abteilung ist noch gesperrt. Sprich zuerst mit den vorherigen.", true); return; }
      openLocation(loc.id);
    });
    grid.appendChild(card);
  });
  renderQuestLog();
}

function renderQuestLog() {
  const log = $("quest-log");
  const quests = [
    ["management", "Freigabe beim Management erhalten"],
    ["hr", "Sicherheitsrichtlinie mit HR erstellt"],
    ["it", "ISO-27001-Normen-Check in der IT bestanden"],
    ["supplier", "Lieferanten-Checkliste und Lieferantenbogen erstellt"],
    ["bia", "Business Impact Analyse abgeschlossen"],
    ["kpi", "KPI-Report erstellt (Endgame)"],
  ];
  log.innerHTML = "<h3>📋 Questlog</h3>" + quests.map(
    ([f, text]) => `<li class="${state.flags[f] ? "done" : ""}">${text}</li>`
  ).join("");
}

/* ---------------- Abteilungen ---------------- */

function openLocation(id) {
  $("loc-title").textContent = LOCATIONS.find((l) => l.id === id).title;
  const content = $("loc-content");
  content.innerHTML = "";
  CONTENT[id](content);
  show("screen-location");
}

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

const CONTENT = {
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
          registerXPDone(content);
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
          registerXPDone(content);
        },
      });
    }
    choices(content, opts);
  },

  hr(content) {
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
    ];
    rules.forEach(([id, text]) => {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.rule = id;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(text));
      box.appendChild(label);
    });
    content.appendChild(box);
    choices(content, [
      {
        label: "📤 Richtlinie finalisieren und freigeben",
        action: () => {
          const checked = [...box.querySelectorAll("input:checked")].map((cb) => cb.dataset.rule);
          if (checked.length < 4) {
            toast("HR will mindestens 4 Regeln in der Richtlinie.", true);
            return;
          }
          const ruleTexts = {
            pwd: "Passwörter müssen mindestens 12 Zeichen haben und dürfen nicht wiederverwendet werden.",
            lock: "Geräte sind bei Verlassen des Arbeitsplatzes zu sperren.",
            incident: "Sicherheitsvorfälle sind umgehend dem ISM zu melden.",
            phish: "Verdächtige E-Mails (Phishing) dürfen nicht angeklickt werden; Absender sind zu prüfen.",
            device: "Private Geräte dürfen Firmendaten nur nach Freigabe verarbeiten.",
          };
          const chosen = checked.map((id) => ruleTexts[id]);
          dialogue(content, "🧑‍💼 HR-Leitung", "Sehr gut. Ich kommuniziere die Richtlinie an alle Mitarbeitenden. Das Dokument liegt in Ihrem Dokumente-Menü.");
          registerDoc("policy", { rules: chosen, approvedBy: "Geschäftsführung", author: state.char.name });
          state.flags.hr = true;
          addXp(75);
          registerXPDone(content);
        },
      },
    ]);
  },

  it(content) {
    if (state.flags.it) {
      dialogue(content, "🖥️ IT-Leitung", "Wir arbeiten nach den ISO-27001-Maßnahmen. Bei den Lieferanten brauchen Sie die Checkliste.");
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
        q: "2) Was fordert Kapitel 5 der ISO 27001 zuerst?",
        answers: [
          ["Eine Risikobewertung mit behandelten Risiken.", true],
          ["Eine Firewall für alle Systeme.", false],
          ["Jährliche Betriebsfeiern.", false],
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
    let score = 0;
    let idx = 0;
    const askQ = () => {
      if (idx >= quiz.length) {
        if (score >= 2) {
          dialogue(content, "🖥️ IT-Leitung", `Stark! ${score}/3. Sie haben mein Vertrauen – die Lieferantenliste bekommen Sie von mir.`);
          addXp(state.char.id === "ciso" ? 120 : 60);
          state.flags.it = true;
          registerXPDone(content);
        } else {
          dialogue(content, "🖥️ IT-Leitung", `Nur ${score}/3. Üben Sie die ISO-27001-Grundlagen und kommen Sie wieder.`);
          score = 0; idx = 0;
          choices(content, [{ label: "🔁 Nochmal probieren", action: () => { askQ(); } }]);
        }
        return;
      }
      const item = quiz[idx];
      dialogue(content, "🖥️ IT-Leitung", item.q);
      choices(content, item.answers.map(([text, correct]) => ({
        label: text,
        action: () => {
          if (correct) { score++; toast("Richtig! +1"); } else toast("Leider falsch.", true);
          idx++;
          askQ();
        },
      })));
    };
    askQ();
  },

  suppliers(content) {
    if (state.flags.supplier) {
      dialogue(content, "📦 Lieferantenmanagement", "Der Lieferantenbogen liegt in Ihren Dokumenten. Weiter geht's mit der BIA.");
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
    choices(content, [
      {
        label: "📤 Lieferantenbogen finalisieren",
        action: () => {
          const checked = [...form.querySelectorAll("input[data-c]:checked")].length;
          if (checked < 2) { toast("Mindestens 2 Prüfpunkte müssen bestätigt sein.", true); return; }
          dialogue(content, "📦 Einkaufsleitung", "Bogen dokumentiert. Der Lieferant wird mit der nächsten Prüfung nachgefasst. Dokument liegt bereit.");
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
          registerXPDone(content);
        },
      },
    ]);
  },

  bia(content) {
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
            ]});
            state.flags.kpi = true;
            addXp(100);
            dialogue(content, "🏁 Geschäftsführung", "Stark! Das ISMS-Grundgerüst steht: Richtlinie, Lieferantenbogen, BIA und KPI-Report. Sie sind befördert – Level 1 geschafft!");
            registerXPDone(content);
          },
        }]);
      }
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
    choices(content, [
      {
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
          registerXPDone(content);
        },
      },
    ]);
  },
};

function registerXPDone(content) {
  const msg = document.createElement("div");
  msg.className = "dialogue";
  msg.innerHTML = `<div class="text">✔ Aufgabe erledigt! Zurück zur Karte – <strong>Dokumente</strong> können Sie jetzt herunterladen oder per Mail zusenden.</div>`;
  content.appendChild(msg);
  renderMap();
}

/* ---------------- Dokumente ---------------- */

$("btn-docs").addEventListener("click", () => { renderDocs(); show("screen-docs"); });
$("btn-docs-back").addEventListener("click", () => show("screen-map"));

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
  list.innerHTML = "<p class='hint'>Lade ...</p>";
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
$("btn-inbox-back").addEventListener("click", () => show("screen-map"));

/* ---------------- Navigation ---------------- */

$("btn-map").addEventListener("click", () => { renderMap(); show("screen-map"); });
$("btn-back").addEventListener("click", () => { renderMap(); show("screen-map"); });
