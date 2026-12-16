/* ISM – THE GAME: Quest-Inhalte & Dialoge */
import {
  state, SIZES, INDUSTRIES, SOA_CONTROLS, ALL_ITEMS, DOC_DEFS,
  registerDoc, updateDoc, addXp, xpFor, save, appendLog, checkAchievements,
} from "../core/state.mjs";
import {
  dialogue, choices, done, gated, toast, overlayContent, closeOverlay,
  checkBackend, backendAvailable,
} from "../ui/ui.mjs";
import { world } from "../data/maps.mjs";

function demoKpiReply() {
  return {
    from: `it-leitung@${(state.company.name || "muster").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.example`,
    subject: "AW: Kennzahlen & Vorfälle des letzten Monats (Demo)",
    text: "Demo-Antwort der IT mit Kennzahlen des letzten Monats.",
    values: { schulung: "78 %", incidents: 3, incidentsClosed: 2, suppliers: "8 von 18" },
  };
}

export const CONTENT = {
  /* --- Foyer: Besucherlenkung --- */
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

  /* --- Außenbereich: Dumpster Diving --- */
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

  /* --- Management: Kickoff-Meeting mit Präsentation --- */
  management(content) {
    if (state.flags.management) {
      dialogue(content, "👔 Geschäftsführung", "Die Freigabe ist erteilt (siehe Meeting-Protokoll). Vergessen Sie nicht: Scope und SoA sind das Fundament des ISMS.");
      return;
    }
    dialogue(content, "👔 Geschäftsführung", `Guten Tag! Setzen Sie sich. ${state.company.name} erwartet heute eine Präsentation: Wie bauen Sie unser integriertes Managementsystem auf? Gehen Sie die Punkte durch – das Protokoll schreibt sich automatisch mit.`);
    const slides = [
      "Punkt 1 – Ziel: integriertes Management nach ISO 27001 – Risiken senken, Nachweisbarkeit erhöhen, Versicherungsprämie optimieren.",
      "Punkt 2 – Zuerst Richtlinien & Managementbewusstsein: ohne Freigabe und Kommunikationsregel kein ISMS. Richtlinien werden mit HR erstellt und von Ihnen (GF-Rolle) freigegeben.",
      `Punkt 3 – Scope & ISMS-Bereiche: ${SIZES[state.company.size].scope}. ${INDUSTRIES[state.company.industry].extra}.`,
      "Punkt 4 – Vorgehen: Norm-Kataloge besorgen → Gap-Analyse (Ist/Soll) → Maßnahmen & Rollen (RACI) → Auditplan → interne Prüfung → Zertifizierung.",
      "Punkt 5 – Rollen & Verantwortung: Jede Rolle (GF, IT, HR) muss ihre Aufgaben in der RACI-Matrix akzeptieren – Mehrspieler-Accounts bestätigen im Spiel.",
    ];
    let slideIdx = 0;
    const slideBox = document.createElement("div");
    slideBox.className = "dialogue";
    const renderSlide = () => {
      slideBox.innerHTML = `<div class="speaker">📊 Deine Präsentation (${slideIdx + 1}/${slides.length})</div><div class="text">${slides[slideIdx]}</div><div class="text" style="color:#8b949e;margin-top:8px">📝 Protokoll wird automatisch mitgeschrieben …</div>`;
    };
    renderSlide();
    content.appendChild(slideBox);
    const nextBtn = {
      label: "▶️ Nächsten Präsentationspunkt vortragen",
      action: () => {
        if (slideIdx < slides.length - 1) {
          slideIdx++;
          renderSlide();
          rerender();
        }
      },
    };
    const finishBtn = {
      label: "🏁 Präsentation abschließen & Freigabe erbitten",
      action: () => {
        dialogue(content, "👔 Geschäftsführung", "Überzeugend – strukturiert, mit klarem Scope und Rollen. Freigabe und Budget sind erteilt. Das Protokoll liegt in Ihren Dokumenten. Erste Schritte: Empfang (Besucherprotokoll) und Normen-Bibliothek (Kataloge für die Gap-Analyse).");
        registerDoc("protocol", {
          attendees: ["Geschäftsführung", state.char.name],
          slides,
          decisions: [
            "Freigabe und Budget für den ISMS-Aufbau erteilt.",
            "Vorgehen bestätigt: Normen → Gap-Analyse → Maßnahmen → Auditplan → Zertifizierung.",
            `Scope: ${SIZES[state.company.size].scope} (${INDUSTRIES[state.company.industry].label}).`,
          ],
        });
        appendLog("Geschäftsführungs-Meeting", "Präsentation gehalten, Protokoll erstellt, Freigabe & Budget erteilt");
        addXp(60);
        state.flags.management = true;
        toast("🎒 Action-Item erhalten: Awareness-Training-Kit");
        checkAchievements();
        done(content, "Tutorial abgeschlossen. Folge dem Questlog – Empfang und Normen-Bibliothek warten.");
      },
    };
    let choicesBox = null;
    const rerender = () => {
      if (choicesBox) choicesBox.remove();
      choicesBox = document.createElement("div");
      choices(content, [nextBtn, finishBtn]);
      choicesBox = content.lastElementChild;
    };
    rerender();
  },

  /* --- HR: Richtlinie, Rollen, Privacy --- */
  hr(content) {
    if (gated(content, "management", "Ohne Management-Freigabe kann HR nicht arbeiten.")) return;
    if (state.flags.hr && state.flags.roles && (!state.norms.privacy || state.flags.privacy)) {
      dialogue(content, "🧑‍💼 HR-Leitung", "Richtlinie, Rollenkonzept" + (state.norms.privacy ? " und Datenschutz-Übersicht" : "") + " stehen. Die Rollenzuweisung erfolgt am Organigramm (Flur unten).");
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
    /* Stufe 3: Privacy (ISO 27701) – erst nach Rollenkonzept */
    if (state.flags.roles && state.norms.privacy && !state.flags.privacy) {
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

  /* --- Organigramm: RACI --- */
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

  /* --- IT: Quiz + Zugriffsrichtlinie + Kennzahlen --- */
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
          if (backendAvailable() !== false) {
            try {
              const resp = await fetch("/api/mail/replies");
              const data = await resp.json();
              if (data.replies.length) values = data.replies[data.replies.length - 1].values;
            } catch (e) { /* fällt auf Demo zurück */ }
          }
          if (!values && state.localReplies.length) values = state.localReplies[state.localReplies.length - 1].values;
          if (!values) { toast("Noch keine Antwort da. Fragen Sie zuerst per Mail an – oder tippen Sie selbst.", true); return; }
          document.getElementById("kpi-schulung").value = values.schulung;
          document.getElementById("kpi-incidents").value = String(values.incidents);
          document.getElementById("kpi-suppliers").value = values.suppliers;
          state.kpiData = values;
          toast("Werte aus der IT-Antwort übernommen.");
          save();
        },
      },
      {
        label: "📊 KPI-Report mit den eingetragenen Werten erstellen",
        action: () => {
          if (gated(content, "bia", "Der KPI-Report braucht erst die abgeschlossene BIA (Krisenstab).")) return;
          const schulung = document.getElementById("kpi-schulung").value.trim();
          const incidents = document.getElementById("kpi-incidents").value.trim();
          const suppliers = document.getElementById("kpi-suppliers").value.trim();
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
          done(content, "Level 2 freigeschaltet: 🗺️ Auditplan im HUD – internes Audit & externe Zertifizierung!");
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
          category: document.getElementById("sup-category").value,
          personalData: document.getElementById("sup-pdata").value,
          criticality: Number(document.getElementById("sup-crit").value),
          measures: document.getElementById("sup-measures").value,
          assessment: "bewertet im ISMS-Prozess",
        });
        state.flags.supplier = true;
        xpFor("check", 75);
        toast("🎒 Action-Item erhalten: AV-Vertrags-Vorlage");
        done(content);
      },
    }]);
  },

  /* --- Normen-Bibliothek: Norm-Kataloge besorgen --- */
  normlibrary(content) {
    if (gated(content, "management", "Ohne Management-Freigabe bestellen Sie keine Normen-Kataloge.")) return;
    if (state.flags.norms) {
      dialogue(content, "📚 Normen-Bibliothek", "Ihre Norm-Kataloge liegen bereit: ISO/IEC 27001" + (state.norms.qm ? ", ISO 9001" : "") + (state.norms.bcm ? ", ISO 22301" : "") + (state.norms.privacy ? ", ISO 27701" : "") + ". Die Checklisten stecken in der ISMS-Ablage (Gap-Analyse).");
      return;
    }
    const normList = ["ISO/IEC 27001 – Informationssicherheit (Katalog + Annex-A-Checkliste)"]
      .concat(state.norms.qm ? ["ISO 9001 – Qualitätsmanagement (Prozess-Checkliste)"] : [])
      .concat(state.norms.bcm ? ["ISO 22301 – Business Continuity (Notfall-Checkliste)"] : [])
      .concat(state.norms.privacy ? ["ISO 27701 – Privacy (Datenkategorien-Checkliste)"] : []);
    dialogue(content, "📚 Normen-Bibliothek", "Bevor Sie irgendetwas abhaken: Ohne Norm keine Checkliste, ohne Checkliste keine Gap-Analyse. Ich habe die Kataloge für Ihre gewählten Normen bereitgestellt:");
    const box = document.createElement("div");
    box.className = "checklist";
    normList.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = "📕 " + text;
      box.appendChild(p);
    });
    content.appendChild(box);
    choices(content, [{
      label: "📥 Norm-Kataloge & Checklisten mitnehmen",
      action: () => {
        dialogue(content, "📚 Normen-Bibliothek", "Alles mitgenommen. Damit können Sie jetzt die Gap-Analyse in der ISMS-Ablage (2. OG) durchführen: jede Kontrolle mit Ist-Bewertung abhaken – daraus entsteht automatisch Ihr Maßnahmenplan.");
        state.flags.norms = true;
        toast("📚 Norm-Kataloge erhalten – Checklisten verfügbar");
        done(content, "Weiter: ISMS-Ablage (2. OG) → Gap-Analyse (Ist-Soll-Checkliste).");
      },
    }]);
  },

  /* --- Gap-Analyse + SoA (ISMS-Ablage) --- */
  soa(content) {
    if (gated(content, "norms", "Für die Gap-Analyse brauchen Sie erst die Norm-Checklisten aus der Normen-Bibliothek (1. OG, beim QMB).")) return;
    if (!state.flags.gap) {
      dialogue(content, "🗂️ ISMS-Ablage", "Gap-Analyse: Bewerten Sie je Annex-A-Kontrolle den Ist-Zustand. 'Lücke' bedeutet: Maßnahme fehlt noch – sie landet automatisch in Ihrem Maßnahmenplan. Bereits abgeschlossene Quests zeigen 'erfüllt' als Vorschlag.");
      /* Mapping Kontrolle -> Maßnahme/Quest */
      const gapMeasures = {
        a51: { flag: "hr", measure: "HR: Sicherheitsrichtlinie erstellen" },
        a59: { flag: "supplier", measure: "Einkauf: Lieferantenbogen (Schutz von Vermögenswerten)" },
        a63: { flag: "kpi", measure: "Awareness & Schulungen etablieren (KPI-Report)" },
        a72: { flag: "physical", measure: "Serverraum: physische Zutrittskontrolle prüfen" },
        a74: { flag: "soa", measure: "SoA: Anwendbarkeit der Videoüberwachung begründen" },
        a88: { flag: "it", measure: "IT: Schwachstellen-Management etablieren (A.8.8)" },
        a816: { flag: "visitor", measure: "Incident-/Meldeprozess (Besucher-, Vorfall-Protokolle)" },
        a824: { flag: "access", measure: "IT: Krypto- & Zugriffsrichtlinie (2FA, Passwort-Regeln)" },
        branch: { flag: "soa", measure: "Branchenkontrolle in der SoA bewerten" },
        a524: { flag: "raci", measure: "RACI: Incident-Management-Rollen festlegen" },
      };
      const c = state.company;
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
        const mapped = gapMeasures[ctrl.key];
        const defaultIst = mapped && state.flags[mapped.flag] ? "erfuellt" : "luecke";
        const row = document.createElement("div");
        row.className = "form-row";
        row.innerHTML = `<div style="flex:2;min-width:240px">${name}</div>`;
        const sel = document.createElement("select");
        sel.dataset.key = ctrl.key;
        sel.innerHTML = `
          <option value="erfuellt" ${defaultIst === "erfuellt" ? "selected" : ""}>erfüllt</option>
          <option value="teilweise" ${defaultIst === "teilweise" ? "selected" : ""}>teilweise</option>
          <option value="luecke" ${defaultIst === "luecke" ? "selected" : ""}>Lücke</option>`;
        sel.style.flex = "1";
        sel.style.minWidth = "130px";
        row.appendChild(sel);
        box.appendChild(row);
        rows.push({ ctrl, name, sel });
      });
      content.appendChild(box);
      choices(content, [{
        label: "📤 Gap-Analyse abschließen & Maßnahmenplan erstellen",
        action: () => {
          const entries = [];
          let gaps = 0;
          rows.forEach(({ ctrl, name, sel }) => {
            const ist = { erfuellt: "erfüllt", teilweise: "teilweise erfüllt", luecke: "Lücke" }[sel.value];
            const mapped = gapMeasures[ctrl.key];
            if (sel.value !== "erfuellt") gaps++;
            entries.push({
              name,
              ist,
              measure: sel.value === "erfuellt" ? "keine – Kontrolle erfüllt" : (mapped ? mapped.measure : "Maßnahme festlegen"),
            });
          });
          dialogue(content, "🗂️ ISMS-Ablage", `Gap-Analyse abgeschlossen: ${gaps} Lücke(n)/Teilweise-Bewertungen dokumentiert. Ihr Maßnahmenplan steht im Dokument – jede Lücke zeigt, welcher Quest sie schließt. Die Gap-Analyse wird vor dem Audit aktualisiert (PDCA).`);
          registerDoc("gap", { entries });
          state.flags.gap = true;
          xpFor("check", 90);
          done(content, "Weiter in dieser Ablage: Statement of Applicability (SoA).");
        },
      }]);
      return;
    }
    if (state.flags.soa) {
      dialogue(content, "🗂️ ISMS-Ablage", "Ihre Statement of Applicability liegt in den Dokumenten. Bei Scope-Änderungen erneut prüfen!");
      return;
    }
    if (gated(content, "it", "Die SoA erstellen wir, sobald die IT hinter Ihnen steht (IT-Quiz im 2. OG).")) return;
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

  /* --- Serverraum --- */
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

  /* --- Technik-Workshop --- */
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
          toast(`🔧 Maßnahme umgesetzt: ${item.name}`);
          card.className = card.className.replace(" missing", "") + " deployed";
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
    dialogue(content, "🛠️ Technik-Workshop", `Umgesetzte Maßnahmen: ${deployedCount} von ${ALL_ITEMS.length}. Verbaute Maßnahmen fließen später in den KPI-Report ein.`);
  },

  /* --- QMB (ISO 9001) --- */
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

  /* --- Externer Auditor --- */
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

  /* --- Bereichs-Ablage --- */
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

  /* --- Krisenstab: BIA + BCM --- */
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
