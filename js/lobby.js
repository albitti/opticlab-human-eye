/* ==========================================================================
   SehLabor — Start-Lobby, Schüler-PIN, aktive Zeitmessung & Lehrer-Statistik
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Lobby = (function () {
  const SESSION_KEY = "sehlabor_klasse8_session_v1";
  const LOCAL_STUDENTS_KEY = "sehlabor_klasse8_local_students_v1";
  const TEACHER_PIN_KEY = "sehlabor_teacher_pin_v1";
  const DEFAULT_TEACHER_PIN = "8888";

  const TAB_LABELS = {
    lobby: "Lobby",
    explore: "Bau des Auges",
    labs: "Optik-Versuche",
    experiments: "Selbstversuche",
    quiz: "Wissenstest",
    escape: "Escape Room",
    finaltest: "Abschlusstest",
    arcade: "Spiele & Rekorde",
    study: "Lernübersicht"
  };

  let session = {
    studentId: "",
    name: "",
    classCode: "",
    pinHash: "",
    loggedIn: false,
    activeTimeTotalSec: 0,
    activeTimeByTab: {
      lobby: 0,
      explore: 0,
      labs: 0,
      experiments: 0,
      quiz: 0,
      escape: 0,
      finaltest: 0,
      arcade: 0,
      study: 0
    },
    visitLog: []
  };

  let localStudents = {};
  let serverStudents = [];
  let serverStatsOnline = false;
  let teacherUnlocked = false;
  let teacherClassFilter = "";
  let teacherSort = "score_desc";
  let expandedRows = {};

  let currentTab = "lobby";
  let lastActivityMs = Date.now();
  let tickCount = 0;
  let syncTimeoutId = null;
  let pinVisible = false;
  let lobbyFeedback = "";
  let teacherFeedback = "";

  function fnv1aHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function computeStudentId(name, classCode, pin) {
    const norm = [
      String(name || "").trim().toLowerCase(),
      String(classCode || "").trim().toLowerCase(),
      String(pin || "").trim()
    ].join("|");
    return "stu_" + fnv1aHash(norm) + fnv1aHash(norm.split("").reverse().join(""));
  }

  function loadState() {
    try {
      const rawSession = localStorage.getItem(SESSION_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed && typeof parsed === "object") {
          session = Object.assign({}, session, parsed);
          session.activeTimeByTab = Object.assign(
            { lobby: 0, explore: 0, labs: 0, experiments: 0, quiz: 0, escape: 0, finaltest: 0, arcade: 0, study: 0 },
            parsed.activeTimeByTab || {}
          );
          session.visitLog = Array.isArray(parsed.visitLog) ? parsed.visitLog.slice(-80) : [];
        }
      }
      const rawMap = localStorage.getItem(LOCAL_STUDENTS_KEY);
      if (rawMap) {
        const parsedMap = JSON.parse(rawMap);
        if (parsedMap && typeof parsedMap === "object") {
          localStudents = parsedMap;
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function saveSession() {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function saveLocalStudents() {
    try {
      localStorage.setItem(LOCAL_STUDENTS_KEY, JSON.stringify(localStudents));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function getTeacherPin() {
    try {
      const stored = localStorage.getItem(TEACHER_PIN_KEY);
      return stored && stored.length >= 4 ? stored : DEFAULT_TEACHER_PIN;
    } catch (e) {
      return DEFAULT_TEACHER_PIN;
    }
  }

  function setTeacherPin(newPin) {
    try {
      localStorage.setItem(TEACHER_PIN_KEY, newPin);
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) {
      return `${hrs}h ${String(mins).padStart(2, "0")}m`;
    }
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function recordTabVisit(tabKey) {
    if (!TAB_LABELS[tabKey]) return;
    if (!Array.isArray(session.visitLog)) session.visitLog = [];
    const last = session.visitLog.length > 0 ? session.visitLog[session.visitLog.length - 1] : null;
    if (!last || last.tab !== tabKey) {
      session.visitLog.push({
        tab: tabKey,
        enteredAt: new Date().toISOString(),
        durationSec: 0
      });
      if (session.visitLog.length > 80) {
        session.visitLog = session.visitLog.slice(-80);
      }
    }
  }

  function mergeVisitLogsClient(prevLog, nextLog) {
    const map = {};
    const combined = []
      .concat(Array.isArray(prevLog) ? prevLog : [])
      .concat(Array.isArray(nextLog) ? nextLog : []);
    combined.forEach(function (entry) {
      if (!entry || !TAB_LABELS[entry.tab] || !entry.enteredAt) return;
      const key = entry.enteredAt + "|" + entry.tab;
      if (map[key]) {
        map[key].durationSec = Math.max(map[key].durationSec || 0, Number(entry.durationSec) || 0);
      } else {
        map[key] = {
          tab: entry.tab,
          enteredAt: entry.enteredAt,
          durationSec: Math.max(0, Math.round(Number(entry.durationSec) || 0))
        };
      }
    });
    return Object.keys(map)
      .map(function (k) { return map[k]; })
      .sort(function (a, b) { return String(a.enteredAt).localeCompare(String(b.enteredAt)); })
      .slice(-80);
  }

  function formatClockTime(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }

  function mergeFinalTestClient(prevFt, nextFt) {
    if (!prevFt && !nextFt) return null;
    if (!prevFt) return nextFt;
    if (!nextFt) return prevFt;
    const best =
      (nextFt.percent || 0) > (prevFt.percent || 0) ||
      ((nextFt.percent || 0) === (prevFt.percent || 0) && (nextFt.score || 0) >= (prevFt.score || 0))
        ? nextFt
        : prevFt;
    return Object.assign({}, best, {
      attempts: Math.max(prevFt.attempts || 1, nextFt.attempts || 1)
    });
  }

  function getCurrentStudent() {
    return {
      studentId: session.studentId || "",
      name: session.name || "",
      classCode: session.classCode || "",
      loggedIn: Boolean(session.loggedIn && session.studentId)
    };
  }

  /* ========================================================================
     DIFFERENZIERTER PROZENTSCORE & TELEMETRIE-SNAPSHOT
     ======================================================================== */
  function computeSnapshot() {
    const full = window.OpticLab.Progress && window.OpticLab.Progress.computeFullBreakdown
      ? window.OpticLab.Progress.computeFullBreakdown(session.studentId)
      : {
          percentScore: 0,
          anatomyPct: 0,
          labsExpPct: 0,
          quizPct: 0,
          escapePct: 0,
          finalTestPct: 0,
          arcadePct: 0,
          exploredCount: 0,
          challengeCompleted: false,
          labsCount: 0,
          expCount: 0,
          bestQuizScore: null,
          escapeStations: 0,
          escapeCompleted: false,
          badgesCount: 0,
          xp: 0,
          rank: "Augen-Neuling",
          finalTest: null
        };

    return {
      studentId: session.studentId,
      name: session.name || "Spieler/in",
      classCode: session.classCode || "",
      percentScore: full.percentScore,
      breakdown: {
        anatomyPct: full.anatomyPct,
        labsExpPct: full.labsExpPct,
        quizPct: full.quizPct,
        escapePct: full.escapePct,
        finalTestPct: full.finalTestPct,
        arcadePct: full.arcadePct,
        exploredCount: full.exploredCount,
        challengeCompleted: full.challengeCompleted,
        labsCount: full.labsCount,
        expCount: full.expCount,
        bestQuizScore: full.bestQuizScore,
        escapeStations: full.escapeStations,
        escapeCompleted: full.escapeCompleted,
        badgesCount: full.badgesCount,
        xp: full.xp
      },
      activeTimeTotalSec: session.activeTimeTotalSec || 0,
      activeTimeByTab: Object.assign({}, session.activeTimeByTab),
      visitLog: Array.isArray(session.visitLog) ? session.visitLog.slice(-80) : [],
      finalTest: full.finalTest,
      rank: full.rank,
      updatedAt: new Date().toISOString()
    };
  }

  function saveSnapshotLocally(forceOverwrite) {
    if (!session.loggedIn || !session.studentId) return null;
    const snap = computeSnapshot();
    const prev = localStudents[session.studentId];
    if (prev && !forceOverwrite) {
      snap.activeTimeTotalSec = Math.max(prev.activeTimeTotalSec || 0, snap.activeTimeTotalSec);
      snap.visitLog = mergeVisitLogsClient(prev.visitLog, snap.visitLog);
      snap.finalTest = mergeFinalTestClient(prev.finalTest, snap.finalTest);
    }
    localStudents[session.studentId] = snap;
    saveLocalStudents();
    return snap;
  }

  function syncNow(isReset) {
    if (!session.loggedIn || !session.studentId) return Promise.resolve(false);
    const snap = saveSnapshotLocally(Boolean(isReset));
    if (!snap || !window.location.protocol.startsWith("http")) {
      return Promise.resolve(false);
    }

    const payload = isReset ? Object.assign({}, snap, { reset: true }) : snap;
    return fetch("/api/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        return Boolean(json && json.ok);
      })
      .catch(function () {
        return false;
      });
  }

  function scheduleSync() {
    if (!session.loggedIn) return;
    if (syncTimeoutId) clearTimeout(syncTimeoutId);
    syncTimeoutId = setTimeout(function () {
      syncTimeoutId = null;
      syncNow();
    }, 1500);
  }

  /* ========================================================================
     AKTIVE ZEITMESSUNG (NUR BEI AKTIVITÄT & SICHTBAREM TAB)
     ======================================================================== */
  function startActivityTracking() {
    const bumpActivity = function () {
      lastActivityMs = Date.now();
    };
    ["pointerdown", "keydown", "input", "scroll", "touchstart"].forEach(function (evt) {
      window.addEventListener(evt, bumpActivity, { passive: true });
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        saveSession();
        syncNow();
      } else {
        lastActivityMs = Date.now();
      }
    });

    setInterval(function () {
      if (document.hidden || !session.loggedIn) return;
      if (Date.now() - lastActivityMs > 60000) return;

      const tabKey = TAB_LABELS[currentTab] ? currentTab : "lobby";
      session.activeTimeByTab[tabKey] = (session.activeTimeByTab[tabKey] || 0) + 1;
      session.activeTimeTotalSec = (session.activeTimeTotalSec || 0) + 1;

      if (TAB_LABELS[currentTab]) {
        recordTabVisit(currentTab);
        const lastVisit = session.visitLog[session.visitLog.length - 1];
        if (lastVisit && lastVisit.tab === currentTab) {
          lastVisit.durationSec = (lastVisit.durationSec || 0) + 1;
        }
      }

      const liveTimeEl = document.getElementById("lobby-active-time");
      if (liveTimeEl) liveTimeEl.textContent = formatDuration(session.activeTimeTotalSec);

      tickCount += 1;
      if (tickCount % 10 === 0) {
        saveSession();
        saveSnapshotLocally();
      }
      if (tickCount % 30 === 0) {
        syncNow();
      }
    }, 1000);
  }

  function setActiveTab(tabName) {
    if (currentTab !== tabName) {
      currentTab = tabName;
      lastActivityMs = Date.now();
      if (session.loggedIn && TAB_LABELS[tabName]) {
        recordTabVisit(tabName);
      }
      saveSession();
      scheduleSync();
    }
  }

  /* ========================================================================
     HEADER-SPIELERCHIP & IDENTITÄTS-SYNCHRONISATION
     ======================================================================== */
  function updateHeaderPlayerChip() {
    const chipText = document.getElementById("header-player-name");
    const chip = document.getElementById("header-player-chip");
    if (!chipText || !chip) return;

    if (session.loggedIn && session.name) {
      chipText.textContent = session.classCode ? `${session.name} · ${session.classCode}` : session.name;
      chip.classList.add("is-signed-in");
    } else {
      chipText.textContent = "Anmelden";
      chip.classList.remove("is-signed-in");
    }
  }

  function applyIdentityToGame() {
    if (session.loggedIn && session.name && window.OpticLab.Game && window.OpticLab.Game.setPlayerIdentity) {
      window.OpticLab.Game.setPlayerIdentity(session.name, session.classCode || "");
    }
    updateHeaderPlayerChip();
  }

  /* ========================================================================
     LOBBY-ANSICHT (STARTSEITE)
     ======================================================================== */
  function buildCardStatMap(snap) {
    return {
      explore: snap.breakdown.challengeCompleted
        ? `${snap.breakdown.exploredCount}/13 · Übung ✓`
        : `${snap.breakdown.exploredCount} / 13 erkundet`,
      labs: `${snap.breakdown.labsCount} / 3 Modelle`,
      experiments: `${snap.breakdown.expCount} / 2 Versuche`,
      quiz: snap.breakdown.bestQuizScore !== null ? `Bestwert: ${snap.breakdown.bestQuizScore}/12` : "Noch offen",
      escape: snap.breakdown.escapeCompleted ? "✓ Gelöst (100 %)" : `${snap.breakdown.escapeStations} / 5 Stationen`,
      finaltest: snap.finalTest && snap.finalTest.completed
        ? `✓ ${snap.finalTest.score}/${snap.finalTest.total} (${snap.finalTest.percent} %)`
        : "Noch offen (16 Fragen)",
      arcade: `${snap.breakdown.xp} EP · ${snap.breakdown.badgesCount}/10 Abzeichen`,
      study: "Tabellen & Glossar"
    };
  }

  function updateLiveProgressDisplays() {
    const snap = computeSnapshot();
    const scoreEl = document.getElementById("lobby-live-score");
    if (scoreEl) {
      scoreEl.textContent = snap.percentScore + " %";
    }
    const statMap = buildCardStatMap(snap);
    Object.keys(statMap).forEach(function (tabKey) {
      const pill = document.querySelector('[data-lobby-stat="' + tabKey + '"]');
      if (pill) pill.textContent = statMap[tabKey];
    });
  }

  function renderLobby() {
    const root = document.getElementById("lobby-root");
    if (!root) return;

    const snap = computeSnapshot();
    const signedIn = session.loggedIn && Boolean(session.name);
    const statMap = buildCardStatMap(snap);

    const cards = [
      {
        tab: "explore",
        icon: "👁️",
        title: "Bau des Auges",
        desc: "Interaktiver Längsschnitt mit 13 Bestandteilen & Zuordnungs-Übung",
        stat: statMap.explore
      },
      {
        tab: "labs",
        icon: "🔬",
        title: "Optik-Versuche",
        desc: "Akkommodation, Pupillenreflex & Brillengläser live steuern",
        stat: statMap.labs
      },
      {
        tab: "experiments",
        icon: "⚡",
        title: "Selbstversuche",
        desc: "Blinden Fleck nachweisen & Farb-Nachbild (Zapfen-Ermüdung)",
        stat: statMap.experiments
      },
      {
        tab: "quiz",
        icon: "📝",
        title: "Wissenstest",
        desc: "12 Prüfungsaufgaben Klasse 8 mit direkter Begründung",
        stat: statMap.quiz
      },
      {
        tab: "escape",
        icon: "🔐",
        title: "Escape Room",
        desc: "Schutz von Auge & Ohr: Smartphones, Kopfhörer, Lärm, Laser & Verkehr",
        stat: statMap.escape
      },
      {
        tab: "finaltest",
        icon: "🎓",
        title: "Abschlusstest",
        desc: "16 gemischte Prüfungsfragen zu allen App-Inhalten mit individueller Reihenfolge",
        stat: statMap.finaltest
      },
      {
        tab: "arcade",
        icon: "🏆",
        title: "Spiele & Rekorde",
        desc: "Brillen-Doktor, Lichtweg-Sprint, Nerven-Hopser, Bestenlisten & Abzeichen",
        stat: statMap.arcade
      },
      {
        tab: "study",
        icon: "📚",
        title: "Lernübersicht",
        desc: "Vergleichstabellen, Auge vs. Fotoapparat & Fachwörterverzeichnis zum Drucken",
        stat: statMap.study
      }
    ];

    const cardsHtml = cards.map(function (c) {
      return `
        <button class="card lobby-mission-card" data-lobby-go="${c.tab}" type="button">
          <div class="mission-top">
            <span class="mission-icon" aria-hidden="true">${c.icon}</span>
            <span class="status-pill status-neutral" data-lobby-stat="${c.tab}">${c.stat}</span>
          </div>
          <h3>${c.title}</h3>
          <p>${c.desc}</p>
          <span class="mission-cta">Öffnen →</span>
        </button>
      `;
    }).join("");

    root.innerHTML = `
      <div class="card lobby-hero">
        <div class="lobby-hero-intro">
          <div class="lobby-emblem" aria-hidden="true">👁️‍🗨️</div>
          <div>
            <span class="eyebrow">Biologie Klasse 8 · Gymnasium Sachsen</span>
            <h1 id="lobby-heading">Willkommen im SehLabor</h1>
            <p class="section-lead">
              Trage hier deinen <strong>Namen</strong> und deine persönliche <strong>4-stellige Schüler-PIN</strong> ein. Dein Name erscheint automatisch in allen Online-Bestenlisten und dein persönlicher Lernstand wird individuell gezählt.
            </p>
          </div>
        </div>

        <div class="lobby-auth-card ${signedIn ? "is-logged-in" : ""}">
          ${signedIn ? `
            <div class="lobby-signed-banner">
              <div>
                <span class="status-pill status-good">✓ Aktiv angemeldet</span>
                <h2 style="margin-top:6px;">Hallo, ${escapeHtml(session.name)}${session.classCode ? ` (${escapeHtml(session.classCode)})` : ""}!</h2>
                <p class="muted-note" style="margin:4px 0 0;">
                  Lernstand (Gesamtscore): <strong id="lobby-live-score">${snap.percentScore} %</strong> · Aktive Lernzeit: <strong id="lobby-active-time" class="mono-readout">${formatDuration(session.activeTimeTotalSec)}</strong>
                </p>
              </div>
              <div class="lobby-signed-actions">
                <button class="btn btn-primary" id="lobby-quick-start-btn" type="button">👁️ Direkt weiterlernen</button>
                <button class="btn btn-secondary btn-sm" id="lobby-switch-btn" type="button">🔄 Name / PIN ändern</button>
              </div>
            </div>
          ` : `
            <div class="lobby-guest-status" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <span class="status-pill status-neutral">👤 Gastmodus aktiv (noch nicht angemeldet)</span>
              <span class="muted-note">Aktueller Lernstand (Gast): <strong id="lobby-live-score">${snap.percentScore} %</strong></span>
            </div>
            <div class="lobby-form-grid">
              <div class="form-field">
                <label for="lobby-name-input">Dein Vorname / Spitzname *</label>
                <input type="text" id="lobby-name-input" class="search-input" maxlength="22" placeholder="z. B. Mia oder Lukas" value="${escapeHtml(session.name)}" autocomplete="off" />
              </div>
              <div class="form-field">
                <label for="lobby-class-input">Klasse (optional)</label>
                <input type="text" id="lobby-class-input" class="search-input" maxlength="10" placeholder="z. B. 8a" value="${escapeHtml(session.classCode)}" autocomplete="off" />
              </div>
              <div class="form-field">
                <label for="lobby-pin-input">Deine 4-stellige PIN *</label>
                <div class="pin-input-wrap">
                  <input type="${pinVisible ? "text" : "password"}" id="lobby-pin-input" class="search-input mono-readout" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="z. B. 1234" autocomplete="off" />
                  <button class="icon-btn" id="lobby-pin-toggle" type="button" aria-label="PIN ein- oder ausblenden">${pinVisible ? "🙈" : "👁️"}</button>
                </div>
              </div>
            </div>
            <div class="lobby-form-actions">
              <button class="btn btn-primary btn-lg glow-btn" id="lobby-confirm-btn" type="button">🚀 Name &amp; PIN bestätigen — Los geht's!</button>
              <span class="muted-note">Die PIN trennt und schützt deinen eigenen Lernstand auf einem geteilten Klassen-iPad.</span>
            </div>
            ${lobbyFeedback ? `<div class="quiz-feedback wrong" style="margin-top:12px;">${lobbyFeedback}</div>` : ""}
          `}
        </div>
      </div>

      <div class="section-header" style="margin-top: 22px; margin-bottom: 14px;">
        <div>
          <span class="eyebrow">Lernbereiche &amp; Herausforderungen</span>
          <h2>Wähle deine nächste Station</h2>
        </div>
      </div>

      <div class="lobby-cards-grid stagger-grid">
        ${cardsHtml}
      </div>
    `;

    bindLobbyEvents();
  }

  function bindLobbyEvents() {
    const confirmBtn = document.getElementById("lobby-confirm-btn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", function () {
        const nameEl = document.getElementById("lobby-name-input");
        const classEl = document.getElementById("lobby-class-input");
        const pinEl = document.getElementById("lobby-pin-input");

        const name = (nameEl ? nameEl.value : "").trim().slice(0, 22);
        const classCode = (classEl ? classEl.value : "").replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "").trim().slice(0, 10);
        const pin = (pinEl ? pinEl.value : "").replace(/\D/g, "").slice(0, 4);

        if (name.length < 2) {
          lobbyFeedback = "Bitte gib zuerst deinen Namen (mindestens 2 Zeichen) ein.";
          renderLobby();
          return;
        }
        if (pin.length !== 4) {
          lobbyFeedback = "Bitte lege eine genau 4-stellige Zahlen-PIN fest (z. B. 1234).";
          renderLobby();
          return;
        }

        const newId = computeStudentId(name, classCode, pin);
        const existingLocal = localStudents[newId];

        session.studentId = newId;
        session.name = name;
        session.classCode = classCode;
        session.pinHash = fnv1aHash(pin);
        session.loggedIn = true;

        if (existingLocal) {
          if (existingLocal.activeTimeTotalSec > session.activeTimeTotalSec) {
            session.activeTimeTotalSec = existingLocal.activeTimeTotalSec;
            if (existingLocal.activeTimeByTab) {
              session.activeTimeByTab = Object.assign({}, session.activeTimeByTab, existingLocal.activeTimeByTab);
            }
          }
          if (Array.isArray(existingLocal.visitLog)) {
            session.visitLog = mergeVisitLogsClient(existingLocal.visitLog, session.visitLog);
          }
        }

        recordTabVisit(currentTab);
        lobbyFeedback = "";
        lastActivityMs = Date.now();
        saveSession();
        if (window.OpticLab.reloadAllUserState) {
          window.OpticLab.reloadAllUserState();
        }
        applyIdentityToGame();
        syncNow();

        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("correct");
          window.OpticLab.Game.showToast("👋", `Willkommen, ${name}!`, "Dein Profil ist aktiv – viel Erfolg im SehLabor!");
        }
        renderLobby();
      });
    }

    const pinToggle = document.getElementById("lobby-pin-toggle");
    if (pinToggle) {
      pinToggle.addEventListener("click", function () {
        pinVisible = !pinVisible;
        const pinInput = document.getElementById("lobby-pin-input");
        if (pinInput) pinInput.type = pinVisible ? "text" : "password";
        pinToggle.textContent = pinVisible ? "🙈" : "👁️";
      });
    }

    const switchBtn = document.getElementById("lobby-switch-btn");
    if (switchBtn) {
      switchBtn.addEventListener("click", function () {
        syncNow();
        session.loggedIn = false;
        session.studentId = "";
        session.pinHash = "";
        session.activeTimeTotalSec = 0;
        session.activeTimeByTab = { lobby: 0, explore: 0, labs: 0, experiments: 0, quiz: 0, escape: 0, finaltest: 0, arcade: 0, study: 0 };
        session.visitLog = [];
        saveSession();
        if (window.OpticLab.reloadAllUserState) {
          window.OpticLab.reloadAllUserState();
        }
        updateHeaderPlayerChip();
        renderLobby();
      });
    }

    const quickBtn = document.getElementById("lobby-quick-start-btn");
    if (quickBtn) {
      quickBtn.addEventListener("click", function () {
        if (typeof window.OpticLab.switchTab === "function") {
          window.OpticLab.switchTab("explore");
        }
      });
    }

    document.querySelectorAll("[data-lobby-go]").forEach(function (card) {
      card.addEventListener("click", function () {
        const target = card.getAttribute("data-lobby-go");
        if (typeof window.OpticLab.switchTab === "function") {
          window.OpticLab.switchTab(target);
        }
      });
    });
  }

  /* ========================================================================
     LEHRER-STATISTIK (PIN-GESCHÜTZTES AUSWERTUNGS-DASHBOARD)
     ======================================================================== */
  function fetchTeacherStats(silent) {
    saveSnapshotLocally();
    if (!window.location.protocol.startsWith("http")) {
      serverStatsOnline = false;
      renderTeacherView();
      return Promise.resolve(false);
    }

    const qs = teacherClassFilter ? `?classCode=${encodeURIComponent(teacherClassFilter)}` : "";
    return fetch("/api/stats" + qs, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (json && json.mode === "online" && Array.isArray(json.students)) {
          serverStatsOnline = true;
          serverStudents = json.students;
          renderTeacherView();
          if (!silent && window.OpticLab.Game) {
            window.OpticLab.Game.showToast("📊", "Statistik aktualisiert", `${serverStudents.length} Schülerdatensätze geladen.`);
          }
          return true;
        }
        throw new Error("Ungültige Antwort");
      })
      .catch(function () {
        serverStatsOnline = false;
        renderTeacherView();
        return false;
      });
  }

  function getMergedStudentsList() {
    const map = {};
    Object.keys(localStudents).forEach(function (id) {
      map[id] = localStudents[id];
    });
    if (serverStatsOnline && Array.isArray(serverStudents)) {
      serverStudents.forEach(function (s) {
        map[s.studentId] = s;
      });
    }

    let list = Object.keys(map).map(function (id) { return map[id]; });
    const normFilter = teacherClassFilter.trim().toLowerCase();
    if (normFilter && normFilter !== "alle") {
      list = list.filter(function (s) {
        return typeof s.classCode === "string" && s.classCode.toLowerCase() === normFilter;
      });
    }

    list.sort(function (a, b) {
      if (teacherSort === "finaltest_desc") {
        const fa = a.finalTest && a.finalTest.completed ? a.finalTest.percent : -1;
        const fb = b.finalTest && b.finalTest.completed ? b.finalTest.percent : -1;
        if (fb !== fa) return fb - fa;
      }
      if (teacherSort === "time_desc") {
        return (b.activeTimeTotalSec || 0) - (a.activeTimeTotalSec || 0);
      }
      if (teacherSort === "name_asc") {
        return String(a.name || "").localeCompare(String(b.name || ""), "de");
      }
      if (teacherSort === "recent") {
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
      }
      if ((b.percentScore || 0) !== (a.percentScore || 0)) {
        return (b.percentScore || 0) - (a.percentScore || 0);
      }
      return (b.activeTimeTotalSec || 0) - (a.activeTimeTotalSec || 0);
    });

    return list;
  }

  function exportTeacherCSV(students) {
    const headers = [
      "Schüler", "Klasse", "Gesamtscore (%)",
      "Aufbau (%)", "Optik/Versuche (%)", "Wissenstest (%)", "Escape Room (%)", "Spiele (%)",
      "Aktive Zeit Gesamt (Min)", "Zeit Lobby (Sek)", "Zeit Aufbau (Sek)", "Zeit Optik (Sek)",
      "Zeit Selbstversuche (Sek)", "Zeit Wissenstest (Sek)", "Zeit Escape Room (Sek)",
      "Zeit Abschlusstest (Sek)", "Zeit Spiele (Sek)", "Zeit Lernübersicht (Sek)",
      "Reihenfolge der App-Bereiche", "Abschlusstest Punkte", "Abschlusstest (%)",
      "Orientierungsnote", "Abschlusstest Dauer (Sek)", "Abschlusstest Variante",
      "Abschlusstest Versuche", "EP", "Abzeichen", "Letzte Aktivität"
    ];

    const csvCell = function (val) {
      const s = String(val === null || val === undefined ? "" : val).replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = students.map(function (s) {
      const b = s.breakdown || {};
      const t = s.activeTimeByTab || {};
      const ft = s.finalTest && s.finalTest.completed ? s.finalTest : null;
      const mins = ((s.activeTimeTotalSec || 0) / 60).toFixed(1).replace(".", ",");
      const seqText = Array.isArray(s.visitLog) && s.visitLog.length > 0
        ? s.visitLog.map(function (v, idx) {
            const label = TAB_LABELS[v.tab] || v.tab;
            return (idx + 1) + ". " + label + " (" + formatDuration(v.durationSec || 0) + ")";
          }).join(" -> ")
        : "";
      return [
        s.name || "Spieler/in",
        s.classCode || "",
        s.percentScore || 0,
        b.anatomyPct || 0,
        b.labsExpPct || 0,
        b.quizPct || 0,
        b.escapePct || 0,
        b.arcadePct || 0,
        mins,
        t.lobby || 0,
        t.explore || 0,
        t.labs || 0,
        t.experiments || 0,
        t.quiz || 0,
        t.escape || 0,
        t.finaltest || 0,
        t.arcade || 0,
        t.study || 0,
        seqText,
        ft ? `${ft.score}/${ft.total}` : "",
        ft ? ft.percent : "",
        ft ? ft.grade : "",
        ft ? ft.durationSec : "",
        ft ? ft.variantCode : "",
        ft ? ft.attempts : "",
        b.xp || 0,
        b.badgesCount || 0,
        s.updatedAt ? new Date(s.updatedAt).toLocaleString("de-DE") : ""
      ].map(csvCell).join(";");
    });

    const csvContent = "\uFEFF" + headers.map(csvCell).join(";") + "\r\n" + rows.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sehlabor-lehrerstatistik.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function renderTeacherView() {
    const root = document.getElementById("teacher-root");
    if (!root) return;

    if (!teacherUnlocked) {
      root.innerHTML = `
        <div class="card teacher-lock-card">
          <span class="eyebrow">Geschützter Bereich für Lehrkräfte</span>
          <h2>🔒 Lehrer-Statistik entsperren</h2>
          <p class="section-lead" style="margin-bottom: 14px;">
            Hier sehen Sie den differenzierten Gesamt-Prozentscore, alle Teilkompetenzen sowie die protokollierten aktiven Lernzeiten je App-Bereich für jede Schülerin und jeden Schüler.
          </p>
          <div class="teacher-pin-row">
            <input type="password" id="teacher-pin-input" class="search-input mono-readout" inputmode="numeric" maxlength="10" placeholder="Lehrer-PIN eingeben..." />
            <button class="btn btn-primary" id="teacher-unlock-btn" type="button">🔓 Entsperren</button>
          </div>
          <p class="muted-note" style="margin-top: 10px;">Standard-PIN bei Auslieferung: <code>8888</code> (kann nach dem Login geändert werden).</p>
          ${teacherFeedback ? `<div class="quiz-feedback wrong" style="margin-top:12px;">${teacherFeedback}</div>` : ""}
        </div>
      `;

      const unlockBtn = document.getElementById("teacher-unlock-btn");
      const pinInput = document.getElementById("teacher-pin-input");
      const tryUnlock = function () {
        const entered = (pinInput ? pinInput.value : "").trim();
        if (entered === getTeacherPin()) {
          teacherUnlocked = true;
          teacherFeedback = "";
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
          fetchTeacherStats(true);
        } else {
          teacherFeedback = "Falsche Lehrer-PIN. Bitte erneut versuchen (Standard: 8888).";
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
          renderTeacherView();
        }
      };
      if (unlockBtn) unlockBtn.addEventListener("click", tryUnlock);
      if (pinInput) {
        pinInput.addEventListener("keydown", function (e) {
          if (e.key === "Enter") tryUnlock();
        });
      }
      return;
    }

    const students = getMergedStudentsList();
    const count = students.length;
    const avgScore = count > 0
      ? Math.round(students.reduce(function (sum, s) { return sum + (s.percentScore || 0); }, 0) / count)
      : 0;
    const avgTime = count > 0
      ? Math.round(students.reduce(function (sum, s) { return sum + (s.activeTimeTotalSec || 0); }, 0) / count)
      : 0;
    const escapeSolvedCount = students.filter(function (s) {
      return s.breakdown && s.breakdown.escapeCompleted;
    }).length;
    const escapeRate = count > 0 ? Math.round((escapeSolvedCount / count) * 100) : 0;
    const finalCompletedStudents = students.filter(function (s) {
      return s.finalTest && s.finalTest.completed;
    });
    const finalDoneCount = finalCompletedStudents.length;
    const avgFinalPct = finalDoneCount > 0
      ? Math.round(finalCompletedStudents.reduce(function (sum, s) { return sum + (s.finalTest.percent || 0); }, 0) / finalDoneCount)
      : 0;

    // Klassenweite Nutzungsdauer & typische Reihenfolge je App-Bereich berechnen
    const tabKeys = Object.keys(TAB_LABELS);
    const totalClassTimeByTab = {};
    let totalClassTimeAll = 0;
    const firstOrderSums = {};
    const firstOrderCounts = {};

    tabKeys.forEach(function (k) {
      totalClassTimeByTab[k] = 0;
      firstOrderSums[k] = 0;
      firstOrderCounts[k] = 0;
    });

    students.forEach(function (s) {
      const t = s.activeTimeByTab || {};
      tabKeys.forEach(function (k) {
        const sec = Number(t[k]) || 0;
        totalClassTimeByTab[k] += sec;
        totalClassTimeAll += sec;
      });

      const vLog = Array.isArray(s.visitLog) ? s.visitLog : [];
      const seen = {};
      let orderPos = 1;
      vLog.forEach(function (entry) {
        if (!entry || !TAB_LABELS[entry.tab] || seen[entry.tab]) return;
        seen[entry.tab] = true;
        firstOrderSums[entry.tab] += orderPos;
        firstOrderCounts[entry.tab] += 1;
        orderPos += 1;
      });
    });

    const classDurationBarsHtml = tabKeys.map(function (k) {
      const sumSec = totalClassTimeByTab[k];
      const avgSec = count > 0 ? Math.round(sumSec / count) : 0;
      const sharePct = totalClassTimeAll > 0 ? Math.round((sumSec / totalClassTimeAll) * 100) : 0;
      return `
        <div class="analytics-bar-row">
          <div class="analytics-bar-meta">
            <span>${TAB_LABELS[k]}</span>
            <strong class="mono-readout">Ø ${formatDuration(avgSec)} · ${sharePct} %</strong>
          </div>
          <div class="analytics-bar-track">
            <div class="analytics-bar-fill" style="width:${sharePct}%"></div>
          </div>
        </div>
      `;
    }).join("");

    const orderedTabs = tabKeys
      .filter(function (k) { return firstOrderCounts[k] > 0; })
      .sort(function (a, b) {
        return (firstOrderSums[a] / firstOrderCounts[a]) - (firstOrderSums[b] / firstOrderCounts[b]);
      });

    const typicalOrderHtml = orderedTabs.length > 0
      ? orderedTabs.map(function (k, idx) {
          const avgPos = (firstOrderSums[k] / firstOrderCounts[k]).toFixed(1).replace(".", ",");
          return `<span class="visit-step-pill"><span class="visit-step-num">${idx + 1}</span><span>${TAB_LABELS[k]}</span><small class="mono-readout">Ø Pos. ${avgPos}</small></span>`;
        }).join('<span class="visit-step-arrow" aria-hidden="true">→</span>')
      : '<p class="muted-note" style="margin:0;">Noch keine Verlaufsdaten vorhanden — werden automatisch beim Bereichswechsel protokolliert.</p>';

    const rowsHtml = students.length === 0
      ? `<tr><td colspan="8" style="text-align:center; padding: 24px;" class="muted-note">Noch keine Schülerdatensätze vorhanden. Schülerinnen und Schüler müssen sich zuerst in der Lobby anmelden.</td></tr>`
      : students.map(function (s) {
          const b = s.breakdown || {};
          const t = s.activeTimeByTab || {};
          const vLog = Array.isArray(s.visitLog) ? s.visitLog : [];
          const ft = s.finalTest && s.finalTest.completed ? s.finalTest : null;
          const pct = s.percentScore || 0;
          const totalStuSec = Math.max(1, Number(s.activeTimeTotalSec) || 0);
          const scoreCls = pct >= 80 ? "score-high" : pct >= 50 ? "score-mid" : "score-low";
          const isExpanded = !!expandedRows[s.studentId];

          const ftCellHtml = ft
            ? `<strong>${ft.score}/${ft.total} (${ft.percent} %)</strong><div class="muted-note">Note ${ft.grade} · #${escapeHtml(ft.variantCode || "—")}</div>`
            : `<span class="muted-note">Noch offen</span>`;

          const ftDomainLabels = {
            anatomy: "Bau des Auges",
            optics: "Optik & Reflexe",
            experiments: "Selbstversuche",
            protection: "Schutz (Auge & Ohr)"
          };
          const ftDetailHtml = ft
            ? `
              <div class="teacher-finaltest-box">
                <div class="finaltest-meta-row" style="margin-bottom:8px;">
                  <span>Ergebnis: <strong>${ft.score}/${ft.total} (${ft.percent} %)</strong> · Orientierungsnote <strong>${ft.grade}</strong> · Dauer <strong class="mono-readout">${formatDuration(ft.durationSec || 0)}</strong> · Versuche: <strong>${ft.attempts || 1}</strong></span>
                  <span class="finaltest-variant-badge">Variante #${escapeHtml(ft.variantCode || "—")}</span>
                </div>
                <div class="teacher-finaltest-grid">
                  ${Object.keys(ftDomainLabels).map(function (dk) {
                    const ts = ft.topicStats && ft.topicStats[dk] ? ft.topicStats[dk] : { correct: 0, total: 0 };
                    const dPct = ts.total > 0 ? Math.round((ts.correct / ts.total) * 100) : 0;
                    return `<div class="time-chip"><div class="time-chip-top"><span>${ftDomainLabels[dk]}</span><strong class="mono-readout">${ts.correct}/${ts.total} (${dPct} %)</strong></div></div>`;
                  }).join("")}
                </div>
                ${Array.isArray(ft.questionOrder) && ft.questionOrder.length > 0 ? `
                  <div class="finaltest-order-list" style="margin-top:8px;">
                    <span class="muted-note" style="font-size:0.76rem; margin-right:4px;">Fragenreihenfolge:</span>
                    ${ft.questionOrder.map(function (qid, idx) {
                      return `<span class="ft-order-pill">${idx + 1}. ${escapeHtml(qid)}</span>`;
                    }).join("")}
                  </div>
                ` : ""}
              </div>
            `
            : '<span class="muted-note">Abschlusstest wurde von dieser Schülerin / diesem Schüler noch nicht abgegeben.</span>';

          const timePills = tabKeys.map(function (tabKey) {
            const sec = t[tabKey] || 0;
            const share = s.activeTimeTotalSec > 0 ? Math.round((sec / totalStuSec) * 100) : 0;
            return `
              <div class="time-chip">
                <div class="time-chip-top">
                  <span>${TAB_LABELS[tabKey]}</span>
                  <strong class="mono-readout">${formatDuration(sec)} (${share} %)</strong>
                </div>
                <div class="time-chip-bar"><div class="time-chip-bar-fill" style="width:${share}%"></div></div>
              </div>
            `;
          }).join("");

          const sequenceHtml = vLog.length > 0
            ? vLog.map(function (entry, idx) {
                const label = TAB_LABELS[entry.tab] || entry.tab;
                const clk = formatClockTime(entry.enteredAt);
                const dur = formatDuration(entry.durationSec || 0);
                return `<span class="visit-step-pill"><span class="visit-step-num">${idx + 1}</span><span>${escapeHtml(label)}</span><small class="mono-readout">${clk ? clk + " · " : ""}${dur}</small></span>`;
              }).join('<span class="visit-step-arrow" aria-hidden="true">→</span>')
            : '<span class="muted-note">Reihenfolge wird ab dem nächsten Bereichswechsel protokolliert.</span>';

          return `
            <tr>
              <td>
                <strong>${escapeHtml(s.name)}</strong>
                ${s.classCode ? `<span class="class-pill">${escapeHtml(s.classCode)}</span>` : ""}
                <div class="muted-note" style="font-size:0.74rem;">${escapeHtml(s.rank || "Augen-Neuling")} · ${b.xp || 0} EP</div>
              </td>
              <td>
                <div class="score-cell">
                  <span class="score-badge ${scoreCls}">${pct} %</span>
                  <div class="mini-progress-track"><div class="mini-progress-fill ${scoreCls}" style="width:${pct}%"></div></div>
                </div>
              </td>
              <td><strong>${b.anatomyPct || 0} %</strong><div class="muted-note">${b.exploredCount || 0}/13 Teile</div></td>
              <td><strong>${b.labsExpPct || 0} %</strong><div class="muted-note">${(b.labsCount || 0) + (b.expCount || 0)}/5 Labor</div></td>
              <td><strong>${b.quizPct || 0} %</strong><div class="muted-note">${b.bestQuizScore !== null && b.bestQuizScore !== undefined ? `${b.bestQuizScore}/12` : "offen"}</div></td>
              <td><strong>${b.escapePct || 0} %</strong><div class="muted-note">${b.escapeCompleted ? "✓ Gelöst" : `${b.escapeStations || 0}/5 Stat.`}</div></td>
              <td>${ftCellHtml}</td>
              <td>
                <div class="time-cell">
                  <div>
                    <strong class="mono-readout">${formatDuration(s.activeTimeTotalSec || 0)}</strong>
                    <div class="muted-note" style="font-size:0.72rem;">${vLog.length} Schritte</div>
                  </div>
                  <button class="btn btn-ghost btn-sm no-print" data-toggle-detail="${escapeHtml(s.studentId)}" type="button">${isExpanded ? "▲ Weniger" : "📊 Details"}</button>
                </div>
              </td>
            </tr>
            ${isExpanded ? `
              <tr class="teacher-detail-row">
                <td colspan="8">
                  <div class="teacher-detail-section">
                    <h4>🎓 Abschlusstest-Auswertung</h4>
                    ${ftDetailHtml}
                  </div>
                  <div class="teacher-detail-section">
                    <h4>⏱️ Nutzungsdauer je App-Bereich</h4>
                    <div class="time-breakdown-grid">${timePills}</div>
                  </div>
                  <div class="teacher-detail-section">
                    <h4>🧭 Chronologische Reihenfolge der besuchten Bereiche (${vLog.length} Wechsel)</h4>
                    <div class="visit-sequence-trail">${sequenceHtml}</div>
                  </div>
                </td>
              </tr>
            ` : ""}
          `;
        }).join("");

    root.innerHTML = `
      <div class="card teacher-toolbar-card no-print">
        <div class="scores-status-group">
          <span class="status-pill ${serverStatsOnline ? "status-good" : "status-neutral"}">
            ${serverStatsOnline ? "🌐 Live-Serverdaten (Vercel Blob)" : "💾 Lokale Gerätedaten"}
          </span>
          <input type="text" id="teacher-class-filter" class="search-input class-filter-input" maxlength="10" placeholder="Klasse filtern (z. B. 8a)" value="${escapeHtml(teacherClassFilter)}" />
          <select id="teacher-sort-select" class="search-input" style="min-width:170px;">
            <option value="score_desc" ${teacherSort === "score_desc" ? "selected" : ""}>Sortierung: Prozentscore ↓</option>
            <option value="finaltest_desc" ${teacherSort === "finaltest_desc" ? "selected" : ""}>Sortierung: Abschlusstest ↓</option>
            <option value="time_desc" ${teacherSort === "time_desc" ? "selected" : ""}>Sortierung: Aktive Zeit ↓</option>
            <option value="name_asc" ${teacherSort === "name_asc" ? "selected" : ""}>Sortierung: Name A–Z</option>
            <option value="recent" ${teacherSort === "recent" ? "selected" : ""}>Sortierung: Zuletzt aktiv</option>
          </select>
        </div>
        <div class="scores-filter-group">
          <button class="btn btn-secondary btn-sm" id="teacher-refresh-btn" type="button">🔄 Aktualisieren</button>
          <button class="btn btn-primary btn-sm" id="teacher-csv-btn" type="button">📥 CSV-Export</button>
          <button class="btn btn-secondary btn-sm" id="teacher-print-btn" type="button">🖨️ Drucken</button>
          <button class="btn btn-ghost btn-sm" id="teacher-change-pin-btn" type="button">🔑 PIN ändern</button>
          <button class="btn btn-ghost btn-sm" id="teacher-lock-btn" type="button">🔒 Sperren</button>
        </div>
      </div>

      <div class="teacher-kpi-grid stagger-grid">
        <div class="card kpi-card">
          <span>Erfasste Schüler</span>
          <strong>${count}</strong>
        </div>
        <div class="card kpi-card">
          <span>Ø Gesamt-Prozentscore</span>
          <strong>${avgScore} %</strong>
        </div>
        <div class="card kpi-card">
          <span>Ø Aktive Lernzeit</span>
          <strong class="mono-readout">${formatDuration(avgTime)}</strong>
        </div>
        <div class="card kpi-card">
          <span>Escape-Room gelöst</span>
          <strong>${escapeRate} %</strong>
        </div>
        <div class="card kpi-card">
          <span>Ø Abschlusstest</span>
          <strong>${finalDoneCount > 0 ? avgFinalPct + " %" : "—"}</strong>
          <small class="muted-note">${finalDoneCount}/${count} abgegeben</small>
        </div>
      </div>

      <div class="card teacher-analytics-card">
        <div class="analytics-grid">
          <div class="analytics-col">
            <h3>⏱️ Nutzungsdauer je App-Bereich (Klassenschnitt)</h3>
            <div class="analytics-bars-list">${classDurationBarsHtml}</div>
          </div>
          <div class="analytics-col">
            <h3>🧭 Typische Reihenfolge in der Klasse</h3>
            <p class="muted-note" style="margin:0 0 10px;">Durchschnittliche Erstbesuchs-Position über alle protokollierten Schülerverläufe:</p>
            <div class="visit-sequence-trail">${typicalOrderHtml}</div>
          </div>
        </div>
      </div>

      <div class="card teacher-table-wrap">
        <p class="muted-note" style="margin: 0 0 10px;">
          <strong>Berechnung des Lernstands (Gesamtscore):</strong> 15 % Bau des Auges · 15 % Optik-Versuche &amp; Selbstversuche · 20 % Wissenstest · 20 % Escape Room · 20 % Abschlusstest · 10 % Spiele &amp; Abzeichen.
        </p>
        <table class="study-table teacher-table">
          <thead>
            <tr>
              <th>Schüler / Klasse</th>
              <th>Gesamtscore</th>
              <th>Aufbau</th>
              <th>Optik &amp; Labor</th>
              <th>Wissenstest</th>
              <th>Escape Room</th>
              <th>Abschlusstest</th>
              <th>Aktive Zeit</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;

    bindTeacherDashboardEvents(students);
  }

  function bindTeacherDashboardEvents(students) {
    const filterInput = document.getElementById("teacher-class-filter");
    if (filterInput) {
      filterInput.addEventListener("input", function () {
        teacherClassFilter = filterInput.value.replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "");
        if (window.location.protocol.startsWith("http")) {
          fetchTeacherStats(true);
        } else {
          renderTeacherView();
        }
      });
    }

    const sortSel = document.getElementById("teacher-sort-select");
    if (sortSel) {
      sortSel.addEventListener("change", function () {
        teacherSort = sortSel.value;
        renderTeacherView();
      });
    }

    const refreshBtn = document.getElementById("teacher-refresh-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () { fetchTeacherStats(false); });
    }

    const csvBtn = document.getElementById("teacher-csv-btn");
    if (csvBtn) {
      csvBtn.addEventListener("click", function () { exportTeacherCSV(students); });
    }

    const printBtn = document.getElementById("teacher-print-btn");
    if (printBtn) {
      printBtn.addEventListener("click", function () { window.print(); });
    }

    const changePinBtn = document.getElementById("teacher-change-pin-btn");
    if (changePinBtn) {
      changePinBtn.addEventListener("click", function () {
        const nextPin = prompt("Neue Lehrer-PIN eingeben (mindestens 4 Zeichen):", "");
        if (nextPin && nextPin.trim().length >= 4) {
          setTeacherPin(nextPin.trim());
          if (window.OpticLab.Game) {
            window.OpticLab.Game.showToast("🔑", "Lehrer-PIN geändert", "Die neue PIN ist ab sofort auf diesem Gerät aktiv.");
          }
        }
      });
    }

    const lockBtn = document.getElementById("teacher-lock-btn");
    if (lockBtn) {
      lockBtn.addEventListener("click", function () {
        teacherUnlocked = false;
        renderTeacherView();
      });
    }

    document.querySelectorAll("[data-toggle-detail]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-toggle-detail");
        expandedRows[id] = !expandedRows[id];
        renderTeacherView();
      });
    });
  }

  function init() {
    loadState();
    applyIdentityToGame();
    renderLobby();
    renderTeacherView();
    startActivityTracking();
    if (session.loggedIn) {
      scheduleSync();
    }
  }

  function resetActiveSessionProgress() {
    session.activeTimeTotalSec = 0;
    session.activeTimeByTab = {
      lobby: 0,
      explore: 0,
      labs: 0,
      experiments: 0,
      quiz: 0,
      escape: 0,
      finaltest: 0,
      arcade: 0,
      study: 0
    };
    session.visitLog = session.loggedIn && TAB_LABELS[currentTab]
      ? [{ tab: currentTab, enteredAt: new Date().toISOString(), durationSec: 0 }]
      : [];
    saveSession();
    if (session.loggedIn && session.studentId) {
      localStudents[session.studentId] = computeSnapshot();
      saveLocalStudents();
    }
    renderTeacherView();
  }

  return {
    init: init,
    renderLobby: renderLobby,
    updateLiveProgressDisplays: updateLiveProgressDisplays,
    renderTeacherView: renderTeacherView,
    fetchTeacherStats: fetchTeacherStats,
    getCurrentStudent: getCurrentStudent,
    setActiveTab: setActiveTab,
    scheduleSync: scheduleSync,
    syncNow: syncNow,
    resetActiveSessionProgress: resetActiveSessionProgress
  };
})();
