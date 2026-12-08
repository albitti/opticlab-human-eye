/* ==========================================================================
   SehLabor — Start-Lobby, Schüler-PIN, aktive Zeitmessung & Lehrer-Statistik
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Lobby = (function () {
  const SESSION_KEY = "sehlabor_klasse8_session_v1";
  const LOCAL_STUDENTS_KEY = "sehlabor_klasse8_local_students_v1";
  const TEACHER_PIN_KEY = "sehlabor_teacher_pin_v1";
  const TEACHER_TOKEN_KEY = "sehlabor_teacher_token_v1";
  const STUDENT_TOKEN_KEY = "sehlabor_student_token_v1";
  const ACK_RESETS_KEY = "sehlabor_ack_resets_v1";
  const CLASS_LOCKS_KEY = "sehlabor_class_locks_v1";
  const LOCKABLE_TABS = ["arcade", "finaltest", "escape"];
  const DEFAULT_TEACHER_PIN = "8888";
  const IDLE_LOGOUT_MS = 15 * 60 * 1000;

  const TAB_LABELS = {
    lobby: "Lobby",
    explore: "Auge & Ohr",
    labs: "Optik-Versuche",
    experiments: "Selbstversuche",
    quiz: "Wissenstest",
    escape: "Escape Room",
    finaltest: "Abschlusstest",
    arcade: "Spiele",
    records: "Rekorde & Bestenlisten",
    study: "Lernübersicht"
  };

  let session = {
    studentId: "",
    name: "",
    classCode: "",
    pinHash: "",
    loggedIn: false,
    lastActivityAt: 0,
    ackResetAt: "",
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
  let serverRedisQuota = null;
  let serverStatsOnline = false;
  let teacherUnlocked = false;
  let teacherClassFilter = "";
  let teacherSort = "score_desc";
  let expandedRows = {};
  let pinResetOpenForId = null;
  let classLocks = { lockedTabs: { arcade: false, finaltest: false, escape: false }, byClass: {}, updatedAt: "" };

  let currentTab = "lobby";
  let lastActivityMs = Date.now();
  let lastActivitySavedMs = 0;
  let tickCount = 0;
  let syncTimeoutId = null;
  let lastSyncedSignature = "";
  let pinVisible = false;
  let lobbyFeedback = "";
  let lobbyFeedbackType = "error";
  let teacherFeedback = "";
  let expiredOnBoot = false;

  function getSessionStorageToken(key) {
    try {
      return sessionStorage.getItem(key) || "";
    } catch (e) {
      return "";
    }
  }

  function setSessionStorageToken(key, val) {
    try {
      if (val) sessionStorage.setItem(key, val);
      else sessionStorage.removeItem(key);
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function getTeacherToken() {
    return getSessionStorageToken(TEACHER_TOKEN_KEY);
  }

  function setTeacherToken(token) {
    setSessionStorageToken(TEACHER_TOKEN_KEY, token);
  }

  function getStudentToken() {
    return getSessionStorageToken(STUDENT_TOKEN_KEY);
  }

  function setStudentToken(token) {
    setSessionStorageToken(STUDENT_TOKEN_KEY, token);
  }

  function buildTeacherHeaders(withJson) {
    const headers = {};
    if (withJson) headers["Content-Type"] = "application/json";
    const tok = getTeacherToken();
    if (tok) headers["x-teacher-token"] = tok;
    return headers;
  }

  function loadClassLocks() {
    try {
      const raw = localStorage.getItem(CLASS_LOCKS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === "object") {
          classLocks = {
            lockedTabs: Object.assign({ arcade: false, finaltest: false, escape: false }, p.lockedTabs || {}),
            byClass: p.byClass && typeof p.byClass === "object" ? p.byClass : {},
            updatedAt: p.updatedAt || ""
          };
        }
      }
    } catch (e) {}
  }

  function saveClassLocks() {
    try {
      localStorage.setItem(CLASS_LOCKS_KEY, JSON.stringify(classLocks));
    } catch (e) {}
  }

  function normalizeLockClass(cls) {
    return String(cls || "").replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "").trim().toLowerCase();
  }

  function getEffectiveLocks(cls) {
    const ck = normalizeLockClass(cls);
    const base = Object.assign({ arcade: false, finaltest: false, escape: false }, classLocks.lockedTabs || {});
    if (ck && ck !== "alle" && classLocks.byClass && classLocks.byClass[ck]) {
      const ov = classLocks.byClass[ck];
      LOCKABLE_TABS.forEach(function (t) {
        if (Object.prototype.hasOwnProperty.call(ov, t)) base[t] = Boolean(ov[t]);
      });
    }
    return base;
  }

  function isTabLocked(tabKey) {
    const teacherHasAuth =
      teacherUnlocked &&
      (Boolean(getTeacherToken()) || !window.location.protocol.startsWith("http"));
    if (teacherHasAuth) return false;
    if (LOCKABLE_TABS.indexOf(tabKey) === -1) return false;
    const cls = session && session.loggedIn ? session.classCode : "";
    return Boolean(getEffectiveLocks(cls)[tabKey]);
  }

  function applyLockBadgesToNav() {
    document.querySelectorAll(".nav-btn[data-tab]").forEach(function (btn) {
      const tabKey = btn.getAttribute("data-tab");
      btn.classList.toggle("is-tab-locked", isTabLocked(tabKey));
    });
  }

  function applyIncomingClassLocks(locksObj) {
    if (!locksObj || typeof locksObj !== "object") return;
    classLocks = {
      lockedTabs: Object.assign({ arcade: false, finaltest: false, escape: false }, locksObj.lockedTabs || {}),
      byClass: locksObj.byClass && typeof locksObj.byClass === "object" ? locksObj.byClass : {},
      updatedAt: locksObj.updatedAt || ""
    };
    saveClassLocks();
    applyLockBadgesToNav();
  }

  function fetchClassLocks() {
    if (!window.location.protocol.startsWith("http")) {
      applyLockBadgesToNav();
      return Promise.resolve(classLocks);
    }
    return fetch("/api/stats?action=locks", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        if (json && json.ok && json.locks) {
          applyIncomingClassLocks(json.locks);
        }
        return classLocks;
      })
      .catch(function () {
        return classLocks;
      });
  }

  function buildStudentHeaders(withJson) {
    const headers = {};
    if (withJson) headers["Content-Type"] = "application/json";
    const tok = getStudentToken();
    if (tok) headers["x-student-token"] = tok;
    return headers;
  }

  function collectLocalProgressState(studentId) {
    if (!studentId) return null;
    const readJson = function (key) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    };
    const ftMap = readJson("sehlabor_finaltest_results_v1");
    return {
      lernstand: readJson("sehlabor_klasse8_lernstand_v1__" + studentId),
      game: readJson("sehlabor_klasse8_game_v1__" + studentId),
      escape: readJson("sehlabor_escape_progress_v1__" + studentId),
      escapeRun: readJson("sehlabor_escape_run_v1__" + studentId),
      easteregg: readJson("sehlabor_easteregg_fish_v1__" + studentId),
      jumpnrun: readJson("sehlabor_jumpnrun_best_v1__" + studentId),
      ear: readJson("sehlabor_ear_explored_v1__" + studentId),
      flashcards: readJson("sehlabor_flashcards_v1__" + studentId),
      quizWrong: readJson("sehlabor_quiz_wrong_v1__" + studentId),
      finalTest: ftMap && typeof ftMap === "object" ? (ftMap[studentId] || null) : null
    };
  }

  function applyServerProgressState(studentId, state) {
    if (!studentId || !state || typeof state !== "object") return;
    try {
      const writeIfMissingOrSet = function (key, val) {
        if (val === null || val === undefined) return;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, JSON.stringify(val));
        }
      };

      if (state.lernstand && typeof state.lernstand === "object") {
        const lKey = "sehlabor_klasse8_lernstand_v1__" + studentId;
        const curRaw = localStorage.getItem(lKey);
        if (!curRaw) {
          localStorage.setItem(lKey, JSON.stringify(state.lernstand));
        } else {
          const cur = JSON.parse(curRaw) || {};
          const srv = state.lernstand;
          const uniq = function (a, b) {
            const set = new Set([].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : []));
            return Array.from(set);
          };
          const merged = {
            exploredParts: uniq(cur.exploredParts, srv.exploredParts),
            labsTried: uniq(cur.labsTried, srv.labsTried),
            experimentsTried: uniq(cur.experimentsTried, srv.experimentsTried),
            challengeCompleted: Boolean(cur.challengeCompleted || srv.challengeCompleted),
            bestQuizScore: cur.bestQuizScore === null || cur.bestQuizScore === undefined
              ? srv.bestQuizScore
              : srv.bestQuizScore === null || srv.bestQuizScore === undefined
                ? cur.bestQuizScore
                : Math.max(cur.bestQuizScore, srv.bestQuizScore)
          };
          localStorage.setItem(lKey, JSON.stringify(merged));
        }
      }

      writeIfMissingOrSet("sehlabor_klasse8_game_v1__" + studentId, state.game);
      writeIfMissingOrSet("sehlabor_escape_progress_v1__" + studentId, state.escape);
      writeIfMissingOrSet("sehlabor_escape_run_v1__" + studentId, state.escapeRun);
      writeIfMissingOrSet("sehlabor_easteregg_fish_v1__" + studentId, state.easteregg);
      writeIfMissingOrSet("sehlabor_jumpnrun_best_v1__" + studentId, state.jumpnrun);
      writeIfMissingOrSet("sehlabor_ear_explored_v1__" + studentId, state.ear);
      writeIfMissingOrSet("sehlabor_flashcards_v1__" + studentId, state.flashcards);
      writeIfMissingOrSet("sehlabor_quiz_wrong_v1__" + studentId, state.quizWrong);

      if (state.finalTest && typeof state.finalTest === "object") {
        const ftRaw = localStorage.getItem("sehlabor_finaltest_results_v1");
        const ftMap = ftRaw ? (JSON.parse(ftRaw) || {}) : {};
        if (!ftMap[studentId] || (state.finalTest.percent || 0) > (ftMap[studentId].percent || 0)) {
          ftMap[studentId] = state.finalTest;
          localStorage.setItem("sehlabor_finaltest_results_v1", JSON.stringify(ftMap));
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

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
          session.pinHash = "";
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
      if (session.loggedIn) {
        if (session.lastActivityAt > 0 && (Date.now() - session.lastActivityAt >= IDLE_LOGOUT_MS)) {
          session.loggedIn = false;
          session.studentId = "";
          session.name = "";
          session.classCode = "";
          session.pinHash = "";
          session.lastActivityAt = 0;
          session.activeTimeTotalSec = 0;
          session.activeTimeByTab = { lobby: 0, explore: 0, labs: 0, experiments: 0, quiz: 0, escape: 0, finaltest: 0, arcade: 0, study: 0 };
          session.visitLog = [];
          lobbyFeedbackType = "info";
          lobbyFeedback = "⏱️ Automatische Abmeldung nach 15 Minuten Inaktivität — dein Lernstand wurde gesichert. Melde dich bei Bedarf einfach wieder mit Name & PIN an.";
          expiredOnBoot = true;
          saveSession();
        } else {
          lastActivityMs = session.lastActivityAt || Date.now();
          session.lastActivityAt = lastActivityMs;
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

  function getAckResetsMap() {
    try {
      const raw = localStorage.getItem(ACK_RESETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
    return {};
  }

  function recordAckReset(studentId, ts) {
    if (!studentId || !ts) return;
    try {
      const map = getAckResetsMap();
      if (!map[studentId] || map[studentId] < ts) {
        map[studentId] = ts;
        localStorage.setItem(ACK_RESETS_KEY, JSON.stringify(map));
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function removeAckReset(studentId) {
    if (!studentId) return;
    try {
      const map = getAckResetsMap();
      if (Object.prototype.hasOwnProperty.call(map, studentId)) {
        delete map[studentId];
        localStorage.setItem(ACK_RESETS_KEY, JSON.stringify(map));
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function clearLocalProgressForStudentId(studentId) {
    if (!studentId) return;
    try {
      [
        "sehlabor_klasse8_lernstand_v1__",
        "sehlabor_klasse8_game_v1__",
        "sehlabor_escape_progress_v1__",
        "sehlabor_escape_run_v1__",
        "sehlabor_easteregg_fish_v1__",
        "sehlabor_jumpnrun_best_v1__",
        "sehlabor_ear_explored_v1__",
        "sehlabor_flashcards_v1__",
        "sehlabor_quiz_wrong_v1__"
      ].forEach(function (prefix) {
        localStorage.removeItem(prefix + studentId);
      });
      const rawFt = localStorage.getItem("sehlabor_finaltest_results_v1");
      if (rawFt) {
        const parsedFt = JSON.parse(rawFt);
        if (parsedFt && typeof parsedFt === "object" && Object.prototype.hasOwnProperty.call(parsedFt, studentId)) {
          delete parsedFt[studentId];
          localStorage.setItem("sehlabor_finaltest_results_v1", JSON.stringify(parsedFt));
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function zeroStudentRecord(student, nowIso) {
    const ts = nowIso || new Date().toISOString();
    const zeroTime = {};
    Object.keys(TAB_LABELS).forEach(function (k) {
      zeroTime[k] = 0;
    });
    return {
      studentId: student.studentId,
      name: student.name || "Spieler/in",
      classCode: student.classCode || "",
      pinHash: student.pinHash || "",
      pinResetPending: Boolean(student.pinResetPending),
      pinUpdatedAt: student.pinUpdatedAt || "",
      percentScore: 0,
      breakdown: {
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
        xp: 0
      },
      activeTimeTotalSec: 0,
      activeTimeByTab: zeroTime,
      visitLog: [],
      finalTest: null,
      rank: "Augen-Neuling",
      progressResetAt: ts,
      updatedAt: ts
    };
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

  function formatGermanInt(val) {
    const n = Math.max(0, Math.round(Number(val) || 0));
    return n.toLocaleString("de-DE");
  }

  function formatBytesGerman(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= 1024 * 1024) {
      return (b / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB";
    }
    if (b >= 1024) {
      return (b / 1024).toFixed(1).replace(".", ",") + " KB";
    }
    return Math.round(b) + " B";
  }

  function formatMonthGerman(monthKey) {
    const m = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ""));
    if (!m) return monthKey || "";
    const months = [
      "Januar", "Februar", "März", "April", "Mai", "Juni",
      "Juli", "August", "September", "Oktober", "November", "Dezember"
    ];
    const idx = Number(m[2]) - 1;
    return (months[idx] || m[2]) + " " + m[1];
  }

  function formatPctGerman(pct) {
    const n = Math.max(0, Math.min(100, Number(pct) || 0));
    return (n > 99 && n < 100 ? n.toFixed(2) : n.toFixed(1)).replace(".", ",");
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
      quizWrongIds: window.OpticLab.Quiz && window.OpticLab.Quiz.getWrongQuestionIds
        ? window.OpticLab.Quiz.getWrongQuestionIds(session.studentId)
        : null,
      rank: full.rank,
      updatedAt: new Date().toISOString()
    };
  }

  function saveSnapshotLocally(forceOverwrite) {
    if (!session.loggedIn || !session.studentId) return null;
    const snap = computeSnapshot();
    const prev = localStudents[session.studentId];
    if (prev) {
      if (prev.pinResetPending) {
        snap.pinResetPending = true;
        snap.pinHash = "";
      } else if (prev.pinHash && !snap.pinHash) {
        snap.pinHash = prev.pinHash;
      }
      if (prev.pinUpdatedAt) snap.pinUpdatedAt = prev.pinUpdatedAt;
      if (prev.progressResetAt) snap.progressResetAt = prev.progressResetAt;
      if (!forceOverwrite) {
        snap.activeTimeTotalSec = Math.max(prev.activeTimeTotalSec || 0, snap.activeTimeTotalSec);
        snap.visitLog = mergeVisitLogsClient(prev.visitLog, snap.visitLog);
        snap.finalTest = mergeFinalTestClient(prev.finalTest, snap.finalTest);
      }
    }
    localStudents[session.studentId] = snap;
    saveLocalStudents();
    return snap;
  }

  function buildSyncSignature(payload) {
    try {
      return JSON.stringify({
        sid: payload.studentId,
        name: payload.name,
        cls: payload.classCode,
        pct: payload.percentScore,
        bd: payload.breakdown,
        ft: payload.finalTest,
        qzw: payload.quizWrongIds,
        rank: payload.rank,
        ps: payload.progressState,
        tBucket: Math.floor((payload.activeTimeTotalSec || 0) / 30)
      });
    } catch (e) {
      return "";
    }
  }

  function syncNow(isReset) {
    if (!session.loggedIn || !session.studentId) return Promise.resolve(false);
    const snap = saveSnapshotLocally(Boolean(isReset));
    if (!snap || !window.location.protocol.startsWith("http")) {
      return Promise.resolve(false);
    }

    const payload = Object.assign({}, snap, {
      ackResetAt: session.ackResetAt || "",
      reset: Boolean(isReset),
      progressState: isReset ? null : collectLocalProgressState(session.studentId)
    });
    const sig = buildSyncSignature(payload);
    if (!isReset && sig && sig === lastSyncedSignature) {
      return Promise.resolve(true);
    }
    return fetch("/api/stats", {
      method: "POST",
      headers: buildStudentHeaders(true),
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (res.status === 401) {
          return res.json().catch(function () { return {}; }).then(function (errJson) {
            if (errJson && errJson.accountDeleted) {
              performStudentLogout("deleted", true);
            } else if (errJson && errJson.pinChanged) {
              performStudentLogout("pin_changed", true);
            } else if (errJson && errJson.sessionExpired) {
              performStudentLogout("session_expired", true);
            }
            return null;
          });
        }
        return res.ok ? res.json() : null;
      })
      .then(function (json) {
        if (json && json.ok) {
          lastSyncedSignature = sig;
          if (json.classLocks) applyIncomingClassLocks(json.classLocks);
        }
        if (json && json.forceLocalReset && json.student) {
          const resetTs = json.progressResetAt || new Date().toISOString();
          session.ackResetAt = resetTs;
          recordAckReset(session.studentId, resetTs);
          saveSession();
          if (window.OpticLab.resetCurrentUserProgress) {
            window.OpticLab.resetCurrentUserProgress(true);
          }
          localStudents[session.studentId] = json.student;
          saveLocalStudents();
          if (Array.isArray(serverStudents)) {
            const sIdx = serverStudents.findIndex(function (st) { return st.studentId === session.studentId; });
            if (sIdx >= 0) serverStudents[sIdx] = json.student;
          }
          renderTeacherView();
          if (window.OpticLab.Game && window.OpticLab.Game.showToast) {
            window.OpticLab.Game.showToast(
              "🔄",
              "Fortschritt zurückgesetzt",
              "Die Lehrkraft hat deinen Lernstand auf 0 % zurückgesetzt."
            );
          }
        }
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
    }, 8000);
  }

  function performStudentLogout(reason, skipSync) {
    const prevStudentId = session.studentId;
    if (!skipSync && reason !== "deleted" && session.loggedIn && prevStudentId) {
      syncNow();
    }
    lastSyncedSignature = "";
    setStudentToken("");
    session.loggedIn = false;
    session.studentId = "";
    session.name = "";
    session.classCode = "";
    session.pinHash = "";
    session.lastActivityAt = 0;
    session.ackResetAt = "";
    session.activeTimeTotalSec = 0;
    session.activeTimeByTab = { lobby: 0, explore: 0, labs: 0, experiments: 0, quiz: 0, escape: 0, finaltest: 0, arcade: 0, study: 0 };
    session.visitLog = [];
    saveSession();

    if (window.OpticLab.reloadAllUserState) {
      window.OpticLab.reloadAllUserState();
    }
    updateHeaderPlayerChip();

    if (reason === "idle") {
      lobbyFeedbackType = "info";
      lobbyFeedback = "⏱️ Automatische Abmeldung nach 15 Minuten Inaktivität — dein Lernstand wurde gesichert. Melde dich bei Bedarf einfach wieder mit Name & PIN an.";
      if (window.OpticLab.Game && window.OpticLab.Game.showToast) {
        window.OpticLab.Game.showToast(
          "⏱️",
          "Automatisch abgemeldet",
          "15 Minuten Inaktivität — Schülerkonto zum Schutz deiner Daten abgemeldet."
        );
      }
      if (currentTab !== "teacher" && typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("lobby");
      }
    } else if (reason === "deleted") {
      lobbyFeedbackType = "info";
      lobbyFeedback = "🗑️ Dieses Schülerkonto wurde von der Lehrkraft entfernt.";
      if (currentTab !== "teacher" && typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("lobby");
      }
    } else if (reason === "pin_changed") {
      lobbyFeedbackType = "info";
      lobbyFeedback = "🔑 Deine PIN wurde von der Lehrkraft aktualisiert. Bitte melde dich mit deiner neuen PIN wieder an.";
      if (currentTab !== "teacher" && typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("lobby");
      }
    } else if (reason === "session_expired") {
      lobbyFeedbackType = "info";
      lobbyFeedback = "🔐 Sicherheits-Hinweis: Deine verschlüsselte Sitzung ist abgelaufen. Bitte melde dich kurz wieder mit Name & PIN an.";
      if (currentTab !== "teacher" && typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("lobby");
      }
    } else {
      lobbyFeedback = "";
    }
    renderLobby();
  }

  /* ========================================================================
     AKTIVE ZEITMESSUNG (NUR BEI AKTIVITÄT & SICHTBAREM TAB + 15-MIN LOGOUT)
     ======================================================================== */
  function startActivityTracking() {
    const bumpActivity = function () {
      const now = Date.now();
      if (session.loggedIn && lastActivityMs > 0 && (now - lastActivityMs >= IDLE_LOGOUT_MS)) {
        performStudentLogout("idle");
        return;
      }
      lastActivityMs = now;
      if (session.loggedIn) {
        session.lastActivityAt = now;
        if (now - lastActivitySavedMs >= 5000) {
          lastActivitySavedMs = now;
          saveSession();
        }
      }
    };
    ["pointerdown", "keydown", "input", "scroll", "touchstart"].forEach(function (evt) {
      window.addEventListener(evt, bumpActivity, { passive: true });
    });

    document.addEventListener("visibilitychange", function () {
      const now = Date.now();
      if (document.hidden) {
        saveSession();
        syncNow();
      } else {
        if (session.loggedIn && lastActivityMs > 0 && (now - lastActivityMs >= IDLE_LOGOUT_MS)) {
          performStudentLogout("idle");
          return;
        }
        lastActivityMs = now;
        if (session.loggedIn) {
          session.lastActivityAt = now;
          saveSession();
        }
      }
    });

    setInterval(function () {
      if (!session.loggedIn) return;
      const now = Date.now();
      if (lastActivityMs > 0 && (now - lastActivityMs >= IDLE_LOGOUT_MS)) {
        performStudentLogout("idle");
        return;
      }
      if (document.hidden) return;
      if (now - lastActivityMs > 60000) return;

      const tabKey = TAB_LABELS[currentTab] ? currentTab : "lobby";
      session.activeTimeByTab[tabKey] = (session.activeTimeByTab[tabKey] || 0) + 1;
      session.activeTimeTotalSec = (session.activeTimeTotalSec || 0) + 1;
      session.lastActivityAt = lastActivityMs;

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
      if (tickCount % 120 === 0) {
        syncNow();
      }
    }, 1000);
  }

  function setActiveTab(tabName) {
    if (currentTab !== tabName) {
      currentTab = tabName;
      lastActivityMs = Date.now();
      if (session.loggedIn) {
        session.lastActivityAt = lastActivityMs;
        if (TAB_LABELS[tabName]) {
          recordTabVisit(tabName);
        }
      }
      saveSession();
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
      labs: `${snap.breakdown.labsCount} / 4 Labore`,
      experiments: `${snap.breakdown.expCount} / 4 Versuche`,
      quiz: snap.breakdown.bestQuizScore !== null ? `Bestwert: ${snap.breakdown.bestQuizScore}/12` : "Noch offen",
      escape: snap.breakdown.escapeCompleted ? "✓ Gelöst (100 %)" : `${snap.breakdown.escapeStations} / 5 Stationen`,
      finaltest: snap.finalTest && snap.finalTest.completed
        ? `✓ ${snap.finalTest.score}/${snap.finalTest.total} (${snap.finalTest.percent} %)`
        : "Noch offen (16 Fragen)",
      arcade: `${snap.breakdown.xp} EP · ${snap.breakdown.badgesCount}/10 Abzeichen`,
      study: "Tabellen, Glossar & 24 Lernkarten"
    };
  }

  function buildFocusMissionSteps(snap) {
    const b = (snap && snap.breakdown) || {};
    const ft = snap && snap.finalTest;
    const explored = Number(b.exploredCount) || 0;
    const challengeDone = Boolean(b.challengeCompleted);
    const labsCount = Number(b.labsCount) || 0;
    const escStations = Number(b.escapeStations) || 0;
    const escDone = Boolean(b.escapeCompleted);
    const ftDone = Boolean(ft && ft.completed);
    const ftPct = ftDone && typeof ft.percent === "number" ? ft.percent : null;

    return [
      {
        tab: "explore",
        num: 1,
        icon: "👁️",
        title: "Bau erkunden",
        done: explored >= 6 || challengeDone,
        detail: challengeDone ? `${explored}/13 · Übung ✓` : `${explored} / 13 Teile`
      },
      {
        tab: "labs",
        num: 2,
        icon: "🔬",
        title: "Optik-Versuche",
        done: labsCount >= 2,
        detail: `${labsCount} / 4 Labore`
      },
      {
        tab: "escape",
        num: 3,
        icon: "🔐",
        title: "Escape Room",
        done: escDone,
        detail: escDone ? "Geschafft ✓" : `${escStations} / 5 Stationen`
      },
      {
        tab: "finaltest",
        num: 4,
        icon: "🎓",
        title: "Abschlusstest",
        done: ftDone,
        detail: ftDone ? `${ftPct} % erreicht` : "Noch offen"
      }
    ];
  }

  function renderFocusMissionHtml(snap) {
    const steps = buildFocusMissionSteps(snap);
    const doneCount = steps.filter(function (s) { return s.done; }).length;
    const pct = Math.round((doneCount / steps.length) * 100);
    const nextStep = steps.find(function (s) { return !s.done; }) || null;

    const stepsHtml = steps.map(function (st) {
      const isNext = nextStep && nextStep.tab === st.tab;
      return `
        <button type="button" class="focus-step-btn ${st.done ? "is-done" : ""} ${isNext ? "is-next" : ""}" data-lobby-go="${st.tab}">
          <span class="focus-step-badge" aria-hidden="true">${st.done ? "✓" : st.num}</span>
          <span class="focus-step-body">
            <strong>${st.icon} ${st.title}</strong>
            <span>${st.detail}</span>
          </span>
        </button>
      `;
    }).join("");

    return `
      <section class="card lobby-focus-mission" id="lobby-focus-mission" aria-label="Heute im Fokus">
        <div class="focus-mission-head">
          <div>
            <span class="eyebrow">🎯 Heute im Fokus · Empfohlene Stunden-Mission</span>
            <p class="muted-note" style="margin: 2px 0 0;">
              Arbeite die 4 Kernschritte der Reihe nach durch (${doneCount} von ${steps.length} erledigt):
            </p>
          </div>
          <div class="focus-mission-cta-wrap">
            ${nextStep
              ? `<button type="button" class="btn btn-primary btn-sm" data-lobby-go="${nextStep.tab}">Nächster Schritt: ${nextStep.icon} ${nextStep.title} →</button>`
              : `<span class="status-pill status-good">🏆 Alle 4 Tagesziele erreicht!</span>`}
          </div>
        </div>
        <div class="focus-progress-track" aria-hidden="true">
          <div class="focus-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="focus-steps-grid">${stepsHtml}</div>
      </section>
    `;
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
    const missionEl = document.getElementById("lobby-focus-mission");
    if (missionEl) {
      const tmp = document.createElement("div");
      tmp.innerHTML = renderFocusMissionHtml(snap).trim();
      const fresh = tmp.firstElementChild;
      if (fresh) {
        missionEl.replaceWith(fresh);
        fresh.querySelectorAll("[data-lobby-go]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const target = btn.getAttribute("data-lobby-go");
            if (window.OpticLab.switchTab && target) window.OpticLab.switchTab(target);
          });
        });
      }
    }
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
        title: "Auge & Ohr",
        desc: "Interaktiver Augen-Längsschnitt (13 Teile), 3D-Auge & Ohr-Anatomie (8 Teile)",
        stat: statMap.explore
      },
      {
        tab: "labs",
        icon: "🔬",
        title: "Optik-Versuche",
        desc: "Akkommodation, Pupillenreflex, Fehlsichtigkeit (inkl. Astigmatismus) & Farbsehen",
        stat: statMap.labs
      },
      {
        tab: "experiments",
        icon: "⚡",
        title: "Selbstversuche",
        desc: "Blinder Fleck, Farb-Nachbild, Sehtest & Optische Täuschungen",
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
        icon: "🎮",
        title: "Spiele",
        desc: "Brillen-Doktor, Lichtweg-Sprint, Nerven-Hopser, Schärfe-Sniper, Pupillen-Reflex & Zapfen-Mix",
        stat: statMap.arcade
      },
      {
        tab: "study",
        icon: "📚",
        title: "Lernübersicht",
        desc: "24 Lernkarten, Vergleichstabellen, Auge vs. Fotoapparat & Fachwörterverzeichnis",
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
                  Lernstand (Gesamtscore): <strong id="lobby-live-score">${snap.percentScore} %</strong> · Aktive Lernzeit: <strong id="lobby-active-time" class="mono-readout">${formatDuration(session.activeTimeTotalSec)}</strong> · ⏱️ Auto-Logout nach 15 Min. Inaktivität
                </p>
              </div>
              <div class="lobby-signed-actions">
                <button class="btn btn-primary" id="lobby-quick-start-btn" type="button">👁️ Direkt weiterlernen</button>
                <button class="btn btn-secondary btn-sm" id="lobby-switch-btn" type="button">🔄 Abmelden / Name ändern</button>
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
              <span class="muted-note">🔐 Anmeldung &amp; Lernstand werden verschlüsselt auf dem Server gespeichert · ⏱️ Auto-Logout nach 15 Min. Inaktivität.</span>
            </div>
            ${lobbyFeedback ? `<div class="${lobbyFeedbackType === "info" ? "callout callout-info" : "quiz-feedback wrong"}" style="margin-top:12px;">${escapeHtml(lobbyFeedback)}</div>` : ""}
          `}
        </div>
      </div>

      ${renderFocusMissionHtml(snap)}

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

  function resolveStudentLoginLocally(name, classCode, pinHash, fallbackId) {
    const normTarget = (name.trim().toLowerCase() + "|" + classCode.trim().toLowerCase());
    const entries = Object.keys(localStudents).map(function (id) { return localStudents[id]; }).filter(Boolean);
    const matchesByName = entries.filter(function (s) {
      const nk = String(s.name || "").trim().toLowerCase() + "|" + String(s.classCode || "").trim().toLowerCase();
      return nk === normTarget;
    });

    const pending = matchesByName.find(function (s) { return s.pinResetPending === true; });
    if (pending) {
      pending.pinHash = pinHash;
      pending.pinResetPending = false;
      pending.pinUpdatedAt = new Date().toISOString();
      localStudents[pending.studentId] = pending;
      saveLocalStudents();
      return { ok: true, status: "pin_reset_completed", student: pending, studentId: pending.studentId };
    }

    const pinMatched = matchesByName.find(function (s) {
      return s.pinHash && String(s.pinHash).toLowerCase() === pinHash.toLowerCase();
    });
    if (pinMatched) {
      return { ok: true, status: "matched", student: pinMatched, studentId: pinMatched.studentId };
    }

    if (matchesByName.length > 0) {
      return {
        ok: false,
        status: "wrong_pin",
        error: "Falsche PIN für dieses Schülerkonto. Falls jemand in deiner Klasse denselben Namen hat, ergänze bitte z. B. den Nachnamensbuchstaben („Lukas M.“)."
      };
    }

    const existingFallback = localStudents[fallbackId];
    if (existingFallback && existingFallback.pinHash && existingFallback.pinHash.toLowerCase() !== pinHash.toLowerCase()) {
      return {
        ok: false,
        status: "pin_revoked",
        error: "Deine bisherige PIN wurde von der Lehrkraft zurückgesetzt. Bitte gib deine neue 4-stellige PIN ein."
      };
    }

    return { ok: true, status: existingFallback ? "legacy_matched" : "new", student: existingFallback || null, studentId: fallbackId };
  }

  function resolveStudentLogin(name, classCode, pin, fallbackId) {
    const pinHash = fnv1aHash(pin);
    if (!window.location.protocol.startsWith("http")) {
      return Promise.resolve(resolveStudentLoginLocally(name, classCode, pinHash, fallbackId));
    }

    return fetch("/api/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        name: name,
        classCode: classCode,
        pin: pin,
        fallbackStudentId: fallbackId
      })
    })
      .then(function (res) {
        if (res.status === 404 || res.status === 405 || res.status === 501) {
          return { __offlineFallback: true };
        }
        return res.json().catch(function () { return null; }).then(function (json) {
          if (!res.ok) {
            return { ok: false, error: (json && json.error) || ("Serverfehler (" + res.status + ")") };
          }
          return json;
        });
      })
      .then(function (json) {
        if (json && json.__offlineFallback) {
          return resolveStudentLoginLocally(name, classCode, pinHash, fallbackId);
        }
        if (json && json.ok === false) {
          return json;
        }
        if (json && json.ok) {
          const resolvedId = (json.student && json.student.studentId) || json.studentId || fallbackId;
          if (json.studentToken) {
            setStudentToken(json.studentToken);
          }
          if (json.student) {
            localStudents[resolvedId] = json.student;
            saveLocalStudents();
          }
          return {
            ok: true,
            status: json.status || "matched",
            student: json.student || localStudents[resolvedId] || null,
            studentId: resolvedId
          };
        }
        throw new Error("Ungültige Login-Antwort");
      })
      .catch(function () {
        return resolveStudentLoginLocally(name, classCode, pinHash, fallbackId);
      });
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
          lobbyFeedbackType = "error";
          lobbyFeedback = "Bitte gib zuerst deinen Namen (mindestens 2 Zeichen) ein.";
          renderLobby();
          return;
        }
        if (pin.length !== 4) {
          lobbyFeedbackType = "error";
          lobbyFeedback = "Bitte lege eine genau 4-stellige Zahlen-PIN fest (z. B. 1234).";
          renderLobby();
          return;
        }

        const fallbackId = computeStudentId(name, classCode, pin);
        confirmBtn.disabled = true;

        resolveStudentLogin(name, classCode, pin, fallbackId).then(function (loginRes) {
          if (!loginRes || !loginRes.ok) {
            confirmBtn.disabled = false;
            lobbyFeedbackType = "error";
            lobbyFeedback = (loginRes && loginRes.error) || "Anmeldung fehlgeschlagen. Bitte überprüfe deine 4-stellige PIN.";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
            renderLobby();
            return;
          }

          const newId = loginRes.studentId || fallbackId;
          const existingLocal = loginRes.student || localStudents[newId];
          const serverResetAt = (existingLocal && existingLocal.progressResetAt) || "";
          const ackMap = getAckResetsMap();

          session.studentId = newId;
          session.name = name;
          session.classCode = classCode;
          session.pinHash = "";
          session.loggedIn = true;
          session.lastActivityAt = Date.now();

          if (serverResetAt && (!ackMap[newId] || ackMap[newId] < serverResetAt)) {
            clearLocalProgressForStudentId(newId);
            recordAckReset(newId, serverResetAt);
            session.ackResetAt = serverResetAt;
            session.activeTimeTotalSec = 0;
            session.activeTimeByTab = { lobby: 0, explore: 0, labs: 0, experiments: 0, quiz: 0, escape: 0, finaltest: 0, arcade: 0, study: 0 };
            session.visitLog = [];
          } else {
            session.ackResetAt = serverResetAt || ackMap[newId] || "";
            if (existingLocal && existingLocal.progressState) {
              applyServerProgressState(newId, existingLocal.progressState);
            }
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
          }

          recordTabVisit(currentTab);
          lobbyFeedback = "";
          lobbyFeedbackType = "error";
          lastActivityMs = Date.now();
          lastActivitySavedMs = lastActivityMs;
          saveSession();
          if (window.OpticLab.reloadAllUserState) {
            window.OpticLab.reloadAllUserState();
          }
          applyIdentityToGame();
          syncNow();

          if (window.OpticLab.Game) {
            window.OpticLab.Game.playSound("correct");
            if (loginRes.status === "pin_reset_completed") {
              window.OpticLab.Game.showToast("🔑", "Neue PIN aktiviert!", `Willkommen zurück, ${name} — dein Lernstand wurde übernommen!`);
            } else {
              window.OpticLab.Game.showToast("👋", `Willkommen, ${name}!`, "Dein Profil ist aktiv – viel Erfolg im SehLabor!");
            }
          }
          renderLobby();
        });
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
        performStudentLogout("manual");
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
  function handleTeacherUnauthorized(msg) {
    setTeacherToken("");
    teacherUnlocked = false;
    serverStatsOnline = false;
    serverRedisQuota = null;
    teacherFeedback = msg || "Lehrer-Sitzung abgelaufen — bitte erneut entsperren.";
    renderTeacherView();
  }

  function fetchTeacherStats(silent) {
    saveSnapshotLocally();
    if (!window.location.protocol.startsWith("http")) {
      serverStatsOnline = false;
      renderTeacherView();
      return Promise.resolve(false);
    }

    return fetch("/api/stats", {
      cache: "no-store",
      headers: buildTeacherHeaders(false)
    })
      .then(function (res) {
        if (res.status === 401) {
          handleTeacherUnauthorized("Lehrer-Anmeldung erforderlich oder abgelaufen. Bitte PIN erneut eingeben.");
          return null;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!json) return false;
        if (json.mode === "online" && Array.isArray(json.students)) {
          serverStatsOnline = true;
          serverStudents = json.students;
          serverRedisQuota = json.redisQuota || null;
          if (json.classLocks) applyIncomingClassLocks(json.classLocks);
          renderTeacherView();
          if (!silent && window.OpticLab.Game) {
            window.OpticLab.Game.showToast("📊", "Statistik aktualisiert", `${serverStudents.length} verschlüsselte Schülerdatensätze geladen.`);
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
      let s = String(val === null || val === undefined ? "" : val);
      if (/^[=+\-@\t\r]/.test(s) && !/^-[0-9]+([.,][0-9]+)?$/.test(s)) {
        s = "'" + s;
      }
      s = s.replace(/"/g, '""');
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
    applyLockBadgesToNav();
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
            <input type="password" id="teacher-pin-input" class="search-input mono-readout" inputmode="numeric" maxlength="24" placeholder="Lehrer-PIN eingeben..." />
            <button class="btn btn-primary" id="teacher-unlock-btn" type="button">🔓 Entsperren</button>
          </div>
          <p class="muted-note" style="margin-top: 10px;">Bitte melden Sie sich mit Ihrer persönlichen Lehrer-PIN an (kann nach dem Login geändert werden).</p>
          ${teacherFeedback ? `<div class="quiz-feedback wrong" style="margin-top:12px;">${escapeHtml(teacherFeedback)}</div>` : ""}
        </div>
      `;

      const unlockBtn = document.getElementById("teacher-unlock-btn");
      const pinInput = document.getElementById("teacher-pin-input");
      const tryUnlock = function () {
        const entered = (pinInput ? pinInput.value : "").trim();
        if (entered.length < 4) {
          teacherFeedback = "Bitte eine gültige Lehrer-PIN (mindestens 4 Zeichen) eingeben.";
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
          renderTeacherView();
          return;
        }

        const unlockLocally = function () {
          if (entered === getTeacherPin()) {
            teacherUnlocked = true;
            teacherFeedback = "";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            serverStatsOnline = false;
            renderTeacherView();
          } else {
            teacherFeedback = "Falsche Lehrer-PIN. Bitte erneut versuchen.";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
            renderTeacherView();
          }
        };

        if (!window.location.protocol.startsWith("http")) {
          unlockLocally();
          return;
        }

        if (unlockBtn) unlockBtn.disabled = true;
        fetch("/api/stats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "teacherAuth", pin: entered })
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (json) {
              return { status: res.status, ok: res.ok, json: json };
            });
          })
          .then(function (result) {
            if (result && result.ok && result.json && result.json.ok && result.json.teacherToken) {
              setTeacherToken(result.json.teacherToken);
              teacherUnlocked = true;
              teacherFeedback = "";
              if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
              fetchTeacherStats(true);
              return;
            }
            if (unlockBtn) unlockBtn.disabled = false;
            teacherFeedback = (result && result.json && result.json.error) || "Falsche Lehrer-PIN. Bitte erneut versuchen.";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
            renderTeacherView();
          })
          .catch(function () {
            if (unlockBtn) unlockBtn.disabled = false;
            teacherFeedback = "Server aktuell nicht erreichbar – Lehrer-Anmeldung benötigt eine Online-Verbindung.";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
            renderTeacherView();
          });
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

          const isPinResetOpen = pinResetOpenForId === s.studentId;
          return `
            <tr>
              <td data-label="Schüler / Klasse">
                <div>
                  <strong>${escapeHtml(s.name)}</strong>
                  ${s.classCode ? `<span class="class-pill">${escapeHtml(s.classCode)}</span>` : ""}
                  <div class="muted-note" style="font-size:0.74rem;">${escapeHtml(s.rank || "Augen-Neuling")} · ${b.xp || 0} EP</div>
                  ${s.pinResetPending ? `<span class="pin-reset-pill">🔑 PIN-Reset offen</span>` : ""}
                </div>
              </td>
              <td data-label="Gesamtscore">
                <div class="score-cell">
                  <span class="score-badge ${scoreCls}">${pct} %</span>
                  <div class="mini-progress-track"><div class="mini-progress-fill ${scoreCls}" style="width:${pct}%"></div></div>
                </div>
              </td>
              <td data-label="Aufbau"><div><strong>${b.anatomyPct || 0} %</strong><div class="muted-note">${b.exploredCount || 0}/13 Teile</div></div></td>
              <td data-label="Optik &amp; Labor"><div><strong>${b.labsExpPct || 0} %</strong><div class="muted-note">${(b.labsCount || 0) + (b.expCount || 0)}/8 Labor</div></div></td>
              <td data-label="Wissenstest"><div><strong>${b.quizPct || 0} %</strong><div class="muted-note">${b.bestQuizScore !== null && b.bestQuizScore !== undefined ? `${b.bestQuizScore}/12` : "offen"}</div></div></td>
              <td data-label="Escape Room"><div><strong>${b.escapePct || 0} %</strong><div class="muted-note">${b.escapeCompleted ? "✓ Gelöst" : `${b.escapeStations || 0}/5 Stat.`}</div></div></td>
              <td data-label="Abschlusstest"><div>${ftCellHtml}</div></td>
              <td data-label="Aktive Zeit &amp; Aktionen">
                <div class="time-cell">
                  <div>
                    <strong class="mono-readout">${formatDuration(s.activeTimeTotalSec || 0)}</strong>
                    <div class="muted-note" style="font-size:0.72rem;">${vLog.length} Schritte</div>
                  </div>
                  <div class="teacher-row-actions no-print">
                    <button class="btn btn-ghost btn-sm" data-toggle-detail="${escapeHtml(s.studentId)}" type="button">${isExpanded ? "▲ Weniger" : "📊 Details"}</button>
                    <button class="btn btn-secondary btn-sm" data-open-pin-reset="${escapeHtml(s.studentId)}" type="button">🔑 PIN-Reset</button>
                    <button class="btn btn-ghost btn-sm teacher-danger-btn" data-reset-student-progress="${escapeHtml(s.studentId)}" type="button" title="Fortschritt dieses Schülers auf 0 % zurücksetzen">🔄 Reset</button>
                    <button class="btn btn-ghost btn-sm teacher-delete-btn" data-delete-student="${escapeHtml(s.studentId)}" type="button" title="Schülerkonto und alle Daten dauerhaft löschen">🗑️ Löschen</button>
                  </div>
                </div>
              </td>
            </tr>
            ${isPinResetOpen ? `
              <tr class="teacher-detail-row teacher-pin-reset-row">
                <td colspan="8">
                  <div class="teacher-pin-reset-box">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                      <strong>🔑 Individueller PIN-Reset für ${escapeHtml(s.name)}${s.classCode ? ` (${escapeHtml(s.classCode)})` : ""}</strong>
                      <span class="muted-note">Der bisherige Lernstand (${pct} %) bleibt vollständig erhalten.</span>
                    </div>
                    <div class="teacher-pin-reset-controls">
                      <input type="text" id="teacher-student-new-pin" class="search-input mono-readout" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Neue 4-stellige PIN (z. B. 0000)" autocomplete="off" />
                      <button class="btn btn-primary btn-sm" id="teacher-apply-new-pin-btn" data-pin-target="${escapeHtml(s.studentId)}" type="button">✓ Neue PIN setzen</button>
                      <button class="btn btn-secondary btn-sm" id="teacher-clear-student-pin-btn" data-pin-target="${escapeHtml(s.studentId)}" type="button">🔓 PIN zurücksetzen (Schüler vergibt neue PIN)</button>
                      <button class="btn btn-ghost btn-sm" id="teacher-cancel-pin-reset-btn" type="button">Abbrechen</button>
                    </div>
                  </div>
                </td>
              </tr>
            ` : ""}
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
            ${serverStatsOnline ? "🔐 Verschlüsselte Serverdaten (AES-256-GCM)" : "💾 Lokale Gerätedaten"}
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
          <button class="btn btn-ghost btn-sm teacher-danger-btn" id="teacher-reset-all-btn" type="button"${students.length === 0 ? " disabled" : ""}>🔄 Alle zurücksetzen</button>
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

      ${(function () {
        if (!serverStatsOnline || !serverRedisQuota) return "";
        const q = serverRedisQuota;
        const cmdRemPct = Number(q.commandsRemainingPct);
        const memRemPct = Number(q.memoryRemainingPct);
        const cmdUsedPct = Math.max(0, Math.min(100, 100 - cmdRemPct));
        const memUsedPct = Math.max(0, Math.min(100, 100 - memRemPct));
        const minRemPct = Math.min(cmdRemPct, memRemPct);
        const pillCls = minRemPct <= 10 ? "status-bad" : minRemPct <= 30 ? "status-warn" : "status-good";
        const cmdFillCls = cmdRemPct <= 10 ? "is-danger" : cmdRemPct <= 30 ? "is-warn" : "is-ok";
        const memFillCls = memRemPct <= 10 ? "is-danger" : memRemPct <= 30 ? "is-warn" : "is-ok";
        const cmdBarWidth = Math.max(cmdUsedPct > 0 ? 1.5 : 0, Math.round(cmdUsedPct * 10) / 10);
        const memBarWidth = Math.max(memUsedPct > 0 ? 1.5 : 0, Math.round(memUsedPct * 10) / 10);
        const sourceNote = q.source === "upstash-info+meter"
          ? "Live-Abfrage via Upstash INFO + Monatszähler"
          : "App-Monatszähler (geschätzt)";
        const keysNote = typeof q.dbKeys === "number" ? ` · ${formatGermanInt(q.dbKeys)} Keys aktiv` : "";
        return `
          <div class="card teacher-quota-card no-print">
            <div class="quota-header-row">
              <div class="quota-title-group">
                <h3>⚡ Upstash Redis Kontingent</h3>
                <span class="muted-note">${escapeHtml(q.planLabel || "Free-Tarif")} · ${escapeHtml(formatMonthGerman(q.monthKey))}</span>
              </div>
              <span class="status-pill ${pillCls}">Verfügbar: ${formatPctGerman(minRemPct)} %</span>
            </div>
            <div class="quota-metrics-grid">
              <div class="quota-metric-box">
                <div class="quota-metric-top">
                  <span>Verbleibende Befehle (Monat)</span>
                  <strong class="mono-readout">${formatGermanInt(q.commandsRemaining)} / ${formatGermanInt(q.commandsLimit)} (${formatPctGerman(cmdRemPct)} % frei)</strong>
                </div>
                <div class="quota-bar-track">
                  <div class="quota-bar-fill ${cmdFillCls}" style="width:${cmdBarWidth}%"></div>
                </div>
                <div class="quota-metric-sub muted-note">Genutzt: ${formatGermanInt(q.commandsUsed)} Befehle${keysNote}</div>
              </div>
              <div class="quota-metric-box">
                <div class="quota-metric-top">
                  <span>Verbleibender Speicher</span>
                  <strong class="mono-readout">${formatBytesGerman(q.memoryRemainingBytes)} / ${formatBytesGerman(q.memoryLimitBytes)} (${formatPctGerman(memRemPct)} % frei)</strong>
                </div>
                <div class="quota-bar-track">
                  <div class="quota-bar-fill ${memFillCls}" style="width:${memBarWidth}%"></div>
                </div>
                <div class="quota-metric-sub muted-note">Belegt: ${formatBytesGerman(q.memoryUsedBytes)}</div>
              </div>
            </div>
            <p class="quota-meta-note muted-note">
              ${sourceNote} · Aktualisiert sich beim Öffnen &amp; über „🔄 Aktualisieren“ · Upstash Redis · Region Frankfurt (EU)
            </p>
          </div>
        `;
      })()}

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

      ${(function () {
        const eff = getEffectiveLocks(teacherClassFilter);
        const scopeCls = normalizeLockClass(teacherClassFilter);
        const scopeLabel = scopeCls && scopeCls !== "alle" ? `Klasse ${escapeHtml(teacherClassFilter.trim())}` : "Alle Klassen (Standard)";
        const lockItems = [
          { tab: "arcade", icon: "🎮", label: "Spiele" },
          { tab: "escape", icon: "🔐", label: "Escape Room" },
          { tab: "finaltest", icon: "🎓", label: "Abschlusstest" }
        ];
        const btnsHtml = lockItems.map(function (it) {
          const isLocked = Boolean(eff[it.tab]);
          return `
            <button type="button" class="teacher-lock-toggle ${isLocked ? "is-locked" : "is-open"}" data-toggle-lock="${it.tab}" aria-pressed="${isLocked ? "true" : "false"}">
              <span>${it.icon} ${it.label}</span>
              <span class="status-pill ${isLocked ? "status-warn" : "status-good"}">${isLocked ? "🔒 Gesperrt" : "🟢 Freigegeben"}</span>
            </button>
          `;
        }).join("");
        const isBeamer = Boolean(document.body && document.body.classList.contains("is-beamer-mode"));
        return `
          <div class="card teacher-locks-card no-print">
            <div class="teacher-locks-head">
              <div>
                <h3>🎛️ Unterrichts-Steuerung &amp; Fokus-Sperren</h3>
                <p class="muted-note" style="margin:2px 0 0;">Sperre einzelne Bereiche gezielt für Erarbeitungs- oder Prüfungsphasen · Gilt für: <strong>${scopeLabel}</strong></p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="teacher-beamer-btn">${isBeamer ? "✕ Beamer-Modus aus" : "📽️ Beamer-Modus"}</button>
            </div>
            <div class="teacher-locks-grid">${btnsHtml}</div>
          </div>
        `;
      })()}

      ${(function () {
        const domainAgg = {
          anatomy: { label: "Bau des Auges", wrong: 0, total: 0 },
          optics: { label: "Optik & Reflexe", wrong: 0, total: 0 },
          experiments: { label: "Selbstversuche", wrong: 0, total: 0 },
          protection: { label: "Schutz (Auge & Ohr)", wrong: 0, total: 0 }
        };
        const qMeta = {};
        if (window.OpticLab.FinalTest && window.OpticLab.FinalTest.getQuestionBank) {
          window.OpticLab.FinalTest.getQuestionBank().forEach(function (q) {
            qMeta[q.id] = { label: q.domainLabel || "Abschlusstest", text: q.question };
          });
        }
        if (window.OpticLab.Quiz && window.OpticLab.Quiz.getQuestionMeta) {
          window.OpticLab.Quiz.getQuestionMeta().forEach(function (q) {
            qMeta[q.id] = { label: q.domainLabel || "Wissenstest", text: q.question };
          });
        }
        const qWrongCounts = {};
        let ftSampleCount = 0;
        let qzSampleCount = 0;

        students.forEach(function (s) {
          const ft = s.finalTest && s.finalTest.completed ? s.finalTest : null;
          if (ft) {
            ftSampleCount += 1;
            const ts = ft.topicStats || {};
            Object.keys(domainAgg).forEach(function (dk) {
              if (ts[dk] && ts[dk].total > 0) {
                domainAgg[dk].total += ts[dk].total;
                domainAgg[dk].wrong += Math.max(0, ts[dk].total - (ts[dk].correct || 0));
              }
            });
            if (Array.isArray(ft.wrongQuestionIds)) {
              ft.wrongQuestionIds.forEach(function (qid) {
                qWrongCounts[qid] = (qWrongCounts[qid] || 0) + 1;
              });
            }
          }
          const qzWrong = Array.isArray(s.quizWrongIds) ? s.quizWrongIds : [];
          if (qzWrong.length > 0 || (s.breakdown && s.breakdown.bestQuizScore !== null && s.breakdown.bestQuizScore !== undefined)) {
            qzSampleCount += 1;
            qzWrong.forEach(function (qid) {
              qWrongCounts[qid] = (qWrongCounts[qid] || 0) + 1;
            });
          }
        });

        const domainBarsHtml = Object.keys(domainAgg).map(function (dk) {
          const d = domainAgg[dk];
          const errPct = d.total > 0 ? Math.round((d.wrong / d.total) * 100) : 0;
          const tone = errPct >= 45 ? "is-high" : errPct >= 20 ? "is-mid" : "is-low";
          return `
            <div class="heatmap-row">
              <div class="time-chip-top">
                <span>${d.label}</span>
                <strong class="mono-readout">${d.total > 0 ? `${errPct} % Fehler (${d.wrong}/${d.total})` : "keine Daten"}</strong>
              </div>
              <div class="heatmap-bar-track"><div class="heatmap-bar-fill ${tone}" style="width:${errPct}%"></div></div>
            </div>
          `;
        }).join("");

        const rankedWrong = Object.keys(qWrongCounts)
          .map(function (qid) {
            const isQuiz = qid.indexOf("QZ-") === 0;
            const denom = isQuiz ? Math.max(1, qzSampleCount) : Math.max(1, ftSampleCount);
            const cnt = qWrongCounts[qid];
            const pct = Math.min(100, Math.round((cnt / denom) * 100));
            const info = qMeta[qid] || { label: isQuiz ? "Wissenstest" : "Abschlusstest", text: "Aufgabe " + qid };
            return { qid: qid, cnt: cnt, denom: denom, pct: pct, label: info.label, text: info.text };
          })
          .sort(function (a, b) { return b.cnt - a.cnt || b.pct - a.pct; })
          .slice(0, 6);

        const wrongListHtml = rankedWrong.length > 0
          ? rankedWrong.map(function (item) {
              const cls = item.pct >= 45 ? "status-bad" : item.pct >= 20 ? "status-warn" : "status-neutral";
              return `
                <div class="heatmap-q-item">
                  <div class="heatmap-q-meta">
                    <span class="class-pill">${escapeHtml(item.qid)} · ${escapeHtml(item.label)}</span>
                    <span class="status-pill ${cls}">${item.cnt}/${item.denom} falsch (${item.pct} %)</span>
                  </div>
                  <div class="heatmap-q-text">${escapeHtml(item.text)}</div>
                </div>
              `;
            }).join("")
          : '<p class="muted-note" style="margin:0;">Sobald Abgaben vom Wissenstest oder Abschlusstest vorliegen, erscheinen hier die häufigsten Fehlerfragen für die Nachbesprechung.</p>';

        return `
          <div class="card teacher-heatmap-card">
            <h3>🔥 Fehler-Heatmap (Stolpersteine im Test)</h3>
            <div class="analytics-grid">
              <div class="analytics-col">
                <p class="muted-note" style="margin:0 0 10px;">Fehlerquote nach Kompetenzbereich (${ftSampleCount} Abschlusstest-Abgaben):</p>
                <div class="analytics-bars-list">${domainBarsHtml}</div>
              </div>
              <div class="analytics-col">
                <p class="muted-note" style="margin:0 0 10px;">Top-Fehlerfragen zum gezielten Nachbesprechen:</p>
                <div class="heatmap-questions-list">${wrongListHtml}</div>
              </div>
            </div>
          </div>
        `;
      })()}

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
        const cleanVal = filterInput.value.replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "");
        const caretPos = filterInput.selectionStart || cleanVal.length;
        teacherClassFilter = cleanVal;
        renderTeacherView();
        const freshFilter = document.getElementById("teacher-class-filter");
        if (freshFilter) {
          freshFilter.focus();
          const safePos = Math.min(caretPos, freshFilter.value.length);
          if (typeof freshFilter.setSelectionRange === "function") {
            freshFilter.setSelectionRange(safePos, safePos);
          }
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
        const nextPin = prompt("Neue Lehrer-PIN eingeben (4–24 Zeichen):", "");
        const trimmed = nextPin ? nextPin.trim() : "";
        if (trimmed.length >= 4 && trimmed.length <= 24) {
          setTeacherPin(trimmed);
          if (window.location.protocol.startsWith("http")) {
            fetch("/api/stats", {
              method: "POST",
              headers: buildTeacherHeaders(true),
              body: JSON.stringify({ action: "changeTeacherPin", newPin: trimmed })
            })
              .then(function (res) {
                if (res.status === 401) {
                  handleTeacherUnauthorized("Lehrer-Sitzung abgelaufen.");
                  return null;
                }
                return res.ok ? res.json() : null;
              })
              .then(function (json) {
                if (json && json.teacherToken) {
                  setTeacherToken(json.teacherToken);
                }
              })
              .catch(function () {
                // Offline-Fallback bleibt aktiv
              });
          }
          if (window.OpticLab.Game) {
            window.OpticLab.Game.showToast("🔑", "Lehrer-PIN geändert", "Die neue Lehrer-PIN wird verschlüsselt gespeichert.");
          }
        }
      });
    }

    const lockBtn = document.getElementById("teacher-lock-btn");
    if (lockBtn) {
      lockBtn.addEventListener("click", function () {
        setTeacherToken("");
        teacherUnlocked = false;
        serverRedisQuota = null;
        applyLockBadgesToNav();
        renderTeacherView();
      });
    }

    const teacherBeamerBtn = document.getElementById("teacher-beamer-btn");
    if (teacherBeamerBtn && window.OpticLab.toggleBeamerMode) {
      teacherBeamerBtn.addEventListener("click", function () {
        window.OpticLab.toggleBeamerMode();
        renderTeacherView();
      });
    }

    document.querySelectorAll("[data-toggle-lock]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const tabKey = btn.getAttribute("data-toggle-lock");
        if (LOCKABLE_TABS.indexOf(tabKey) === -1) return;
        const scopeCls = normalizeLockClass(teacherClassFilter);
        const eff = getEffectiveLocks(scopeCls);
        eff[tabKey] = !eff[tabKey];
        if (scopeCls && scopeCls !== "alle") {
          classLocks.byClass[scopeCls] = eff;
        } else {
          classLocks.lockedTabs = eff;
        }
        classLocks.updatedAt = new Date().toISOString();
        saveClassLocks();
        applyLockBadgesToNav();
        renderTeacherView();

        if (window.location.protocol.startsWith("http")) {
          fetch("/api/stats", {
            method: "POST",
            headers: buildTeacherHeaders(true),
            body: JSON.stringify({
              action: "setLocks",
              classCode: scopeCls && scopeCls !== "alle" ? scopeCls : "",
              lockedTabs: eff
            })
          })
            .then(function (res) {
              if (res.status === 401) {
                handleTeacherUnauthorized();
                return null;
              }
              return res.ok ? res.json() : null;
            })
            .then(function (json) {
              if (json && json.ok && json.locks) {
                applyIncomingClassLocks(json.locks);
              }
            })
            .catch(function () {});
        }
      });
    });

    document.querySelectorAll("[data-toggle-detail]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-toggle-detail");
        expandedRows[id] = !expandedRows[id];
        renderTeacherView();
      });
    });

    function executeIndividualPinReset(targetId, pinResetPending, newPinRaw) {
      const targetStudent = students.find(function (st) { return st.studentId === targetId; });
      const targetName = targetStudent ? targetStudent.name : "Schülerkonto";
      const newPinHash = pinResetPending ? "" : fnv1aHash(newPinRaw);
      const nowIso = new Date().toISOString();

      if (localStudents[targetId]) {
        localStudents[targetId].pinHash = newPinHash;
        localStudents[targetId].pinResetPending = pinResetPending;
        localStudents[targetId].pinUpdatedAt = nowIso;
        saveLocalStudents();
      }
      if (Array.isArray(serverStudents)) {
        serverStudents.forEach(function (st) {
          if (st.studentId === targetId) {
            st.pinHash = newPinHash;
            st.pinResetPending = pinResetPending;
            st.pinUpdatedAt = nowIso;
          }
        });
      }
      if (session.loggedIn && session.studentId === targetId) {
        session.pinHash = newPinHash;
        saveSession();
      }

      pinResetOpenForId = null;
      renderTeacherView();

      const doneMsg = pinResetPending
        ? `${targetName} kann beim nächsten Login in der Lobby eine neue 4-stellige PIN vergeben.`
        : `Neue PIN für ${targetName} gespeichert (Lernstand bleibt erhalten).`;

      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound("correct");
        window.OpticLab.Game.showToast(pinResetPending ? "🔓" : "🔑", pinResetPending ? "PIN-Reset freigegeben" : "Schüler-PIN geändert", doneMsg);
      }

      if (window.location.protocol.startsWith("http")) {
        fetch("/api/stats", {
          method: "POST",
          headers: buildTeacherHeaders(true),
          body: JSON.stringify({
            action: "resetPin",
            studentId: targetId,
            newPin: pinResetPending ? "" : newPinRaw,
            pinResetPending: pinResetPending
          })
        })
          .then(function (res) {
            if (res.status === 401) handleTeacherUnauthorized();
          })
          .catch(function () {
            // Lokal bereits aktualisiert
          });
      }
    }

    document.querySelectorAll("[data-open-pin-reset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-open-pin-reset");
        pinResetOpenForId = pinResetOpenForId === id ? null : id;
        renderTeacherView();
      });
    });

    const applyPinBtn = document.getElementById("teacher-apply-new-pin-btn");
    if (applyPinBtn) {
      applyPinBtn.addEventListener("click", function () {
        const targetId = applyPinBtn.getAttribute("data-pin-target");
        const input = document.getElementById("teacher-student-new-pin");
        const digits = (input ? input.value : "").replace(/\D/g, "").slice(0, 4);
        if (digits.length !== 4) {
          if (window.OpticLab.Game) {
            window.OpticLab.Game.playSound("wrong");
            window.OpticLab.Game.showToast("⚠️", "Ungültige PIN", "Bitte genau 4 Ziffern eingeben (z. B. 0000).");
          }
          if (input) input.focus();
          return;
        }
        executeIndividualPinReset(targetId, false, digits);
      });
    }

    const clearPinBtn = document.getElementById("teacher-clear-student-pin-btn");
    if (clearPinBtn) {
      clearPinBtn.addEventListener("click", function () {
        const targetId = clearPinBtn.getAttribute("data-pin-target");
        executeIndividualPinReset(targetId, true, "");
      });
    }

    const cancelPinBtn = document.getElementById("teacher-cancel-pin-reset-btn");
    if (cancelPinBtn) {
      cancelPinBtn.addEventListener("click", function () {
        pinResetOpenForId = null;
        renderTeacherView();
      });
    }

    document.querySelectorAll("[data-reset-student-progress]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-reset-student-progress");
        const targetStudent = students.find(function (st) { return st.studentId === targetId; });
        const targetName = targetStudent ? targetStudent.name : "Schülerkonto";
        const confirmed = window.confirm(
          "Möchten Sie den gesamten Fortschritt (Lernstand %, EP, Abzeichen, Wissenstest, Escape Room, Abschlusstest & aktive Zeit) für „" +
            targetName +
            "“ auf 0 zurücksetzen?\n\nDas Konto und die Schüler-PIN bleiben dabei erhalten."
        );
        if (!confirmed) return;

        const nowIso = new Date().toISOString();
        if (localStudents[targetId]) {
          localStudents[targetId] = zeroStudentRecord(localStudents[targetId], nowIso);
          saveLocalStudents();
        } else if (targetStudent) {
          localStudents[targetId] = zeroStudentRecord(targetStudent, nowIso);
          saveLocalStudents();
        }
        if (Array.isArray(serverStudents)) {
          serverStudents = serverStudents.map(function (st) {
            return st.studentId === targetId ? zeroStudentRecord(st, nowIso) : st;
          });
        }
        clearLocalProgressForStudentId(targetId);
        recordAckReset(targetId, nowIso);

        if (session.loggedIn && session.studentId === targetId) {
          session.ackResetAt = nowIso;
          saveSession();
          if (window.OpticLab.resetCurrentUserProgress) {
            window.OpticLab.resetCurrentUserProgress(true);
          }
        }

        renderTeacherView();
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("tick");
          window.OpticLab.Game.showToast(
            "🔄",
            "Schülerfortschritt zurückgesetzt",
            `${targetName} steht wieder auf 0 %.`
          );
        }

        if (window.location.protocol.startsWith("http")) {
          fetch("/api/stats", {
            method: "POST",
            headers: buildTeacherHeaders(true),
            body: JSON.stringify({ action: "resetProgress", studentId: targetId })
          })
            .then(function (res) {
              if (res.status === 401) handleTeacherUnauthorized();
            })
            .catch(function () {
              // Lokal bereits zurückgesetzt
            });
        }
      });
    });

    document.querySelectorAll("[data-delete-student]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-delete-student");
        const targetStudent = students.find(function (st) { return st.studentId === targetId; });
        const targetName = targetStudent ? targetStudent.name : "Schülerkonto";
        const confirmed = window.confirm(
          "ACHTUNG: Möchten Sie das Schülerkonto „" +
            targetName +
            "“ (inkl. Lernstand, Tests, aktiver Zeit & PIN) wirklich DAUERHAFT löschen?\n\nDieser Vorgang kann nicht rückgängig gemacht werden."
        );
        if (!confirmed) return;

        if (localStudents[targetId]) {
          delete localStudents[targetId];
          saveLocalStudents();
        }
        if (Array.isArray(serverStudents)) {
          serverStudents = serverStudents.filter(function (st) { return st.studentId !== targetId; });
        }
        delete expandedRows[targetId];
        if (pinResetOpenForId === targetId) pinResetOpenForId = null;
        clearLocalProgressForStudentId(targetId);
        removeAckReset(targetId);

        if (session.loggedIn && session.studentId === targetId) {
          performStudentLogout("deleted", true);
        }

        renderTeacherView();
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("tick");
          window.OpticLab.Game.showToast(
            "🗑️",
            "Schülerkonto gelöscht",
            `${targetName} wurde dauerhaft entfernt.`
          );
        }

        if (window.location.protocol.startsWith("http")) {
          fetch("/api/stats", {
            method: "POST",
            headers: buildTeacherHeaders(true),
            body: JSON.stringify({ action: "deleteStudent", studentId: targetId })
          })
            .then(function (res) {
              if (res.status === 401) handleTeacherUnauthorized();
            })
            .catch(function () {
              // Lokal bereits entfernt
            });
        }
      });
    });

    const resetAllBtn = document.getElementById("teacher-reset-all-btn");
    if (resetAllBtn) {
      resetAllBtn.addEventListener("click", function () {
        const allIdsMap = {};
        Object.keys(localStudents).forEach(function (id) { allIdsMap[id] = localStudents[id]; });
        if (Array.isArray(serverStudents)) {
          serverStudents.forEach(function (st) {
            if (st && st.studentId && !allIdsMap[st.studentId]) {
              allIdsMap[st.studentId] = st;
            }
          });
        }
        const allIds = Object.keys(allIdsMap);
        if (allIds.length === 0) return;

        const confirmed = window.confirm(
          "ACHTUNG: Möchten Sie wirklich den gesamten Fortschritt (Lernstand %, EP, Abzeichen, Tests, Escape Room & aktive Zeit) ALLER " +
            allIds.length +
            " erfassten Schülerinnen und Schüler auf 0 zurücksetzen?\n\nAlle Konten und Schüler-PINs bleiben erhalten."
        );
        if (!confirmed) return;

        const nowIso = new Date().toISOString();
        allIds.forEach(function (id) {
          localStudents[id] = zeroStudentRecord(allIdsMap[id], nowIso);
          clearLocalProgressForStudentId(id);
          recordAckReset(id, nowIso);
        });
        saveLocalStudents();

        if (Array.isArray(serverStudents)) {
          serverStudents = serverStudents.map(function (st) {
            return zeroStudentRecord(st, nowIso);
          });
        }

        if (session.loggedIn) {
          session.ackResetAt = nowIso;
          saveSession();
          if (window.OpticLab.resetCurrentUserProgress) {
            window.OpticLab.resetCurrentUserProgress(true);
          }
        }

        renderTeacherView();
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("tick");
          window.OpticLab.Game.showToast(
            "🗑️",
            "Alle Fortschritte zurückgesetzt",
            `Alle ${allIds.length} Schülerkonten wurden auf 0 % zurückgesetzt.`
          );
        }

        if (window.location.protocol.startsWith("http")) {
          fetch("/api/stats", {
            method: "POST",
            headers: buildTeacherHeaders(true),
            body: JSON.stringify({ action: "resetAllProgress" })
          })
            .then(function (res) {
              if (res.status === 401) handleTeacherUnauthorized();
            })
            .catch(function () {
              // Lokal bereits zurückgesetzt
            });
        }
      });
    }
  }

  function init() {
    loadState();
    loadClassLocks();
    if (expiredOnBoot && window.OpticLab.reloadAllUserState) {
      window.OpticLab.reloadAllUserState();
    }
    applyIdentityToGame();
    applyLockBadgesToNav();
    if (window.location.protocol.startsWith("http")) {
      fetchClassLocks();
    }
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
    fetchClassLocks: fetchClassLocks,
    isTabLocked: isTabLocked,
    applyLockBadgesToNav: applyLockBadgesToNav,
    getCurrentStudent: getCurrentStudent,
    getStudentToken: getStudentToken,
    setActiveTab: setActiveTab,
    scheduleSync: scheduleSync,
    syncNow: syncNow,
    resetActiveSessionProgress: resetActiveSessionProgress
  };
})();
