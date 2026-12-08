/* ==========================================================================
   SehLabor — Gamification, Bestenlisten & iPad-Minispiele (100 % Deutsch)
   Erfahrungspunkte (EP), Ränge, 8 Abzeichen, 4 Highscore-Tabellen,
   Brillen-Doktor (60-s-Spiel), Lichtweg-Sprint, Sound-Effekte & Konfetti
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Game = (function () {
  const SOUND_PREF_KEY = "sehlabor_sound_pref_v1";

  function storageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_klasse8_game_v1__" + uid;
  }

  function loadSoundPref() {
    try {
      const v = localStorage.getItem(SOUND_PREF_KEY);
      return v === null ? true : v !== "false";
    } catch (e) {
      return true;
    }
  }

  const RANKS = [
    { minXP: 0,    icon: "🔎", name: "Augen-Neuling" },
    { minXP: 150,  icon: "👁️", name: "Licht-Entdecker" },
    { minXP: 350,  icon: "🔬", name: "Optik-Forscher" },
    { minXP: 600,  icon: "👓", name: "Brillen-Profi" },
    { minXP: 900,  icon: "🧠", name: "Netzhaut-Meister" },
    { minXP: 1300, icon: "🏆", name: "Augen-Professor" }
  ];

  const BADGES = [
    {
      id: "explorer_all",
      icon: "👁️",
      title: "Anatomie-Entdecker",
      desc: "Alle 13 Bestandteile des Auges erkundet",
      xp: 50
    },
    {
      id: "sharpshooter",
      icon: "🎯",
      title: "Scharfschütze",
      desc: "Mindestens 11 von 13 Erstversuchs-Treffern in der Zuordnungs-Übung",
      xp: 60
    },
    {
      id: "lab_master",
      icon: "🔬",
      title: "Optik-Tüftler",
      desc: "Alle 4 interaktiven Optik-Labore ausprobiert",
      xp: 50
    },
    {
      id: "self_tester",
      icon: "⚡",
      title: "Selbstforscher",
      desc: "Mindestens 2 der 4 Selbstversuche durchgeführt",
      xp: 50
    },
    {
      id: "hot_streak",
      icon: "🔥",
      title: "Heiße Serie",
      desc: "5 richtige Antworten in Folge ohne Fehler",
      xp: 50
    },
    {
      id: "clinic_pro",
      icon: "👓",
      title: "Meister-Optiker",
      desc: "Mindestens 800 Punkte im Brillen-Doktor erreicht",
      xp: 75
    },
    {
      id: "light_guide",
      icon: "💡",
      title: "Licht-Lotse",
      desc: "Lichtweg-Sprint ohne einzigen Fehler abgeschlossen",
      xp: 60
    },
    {
      id: "quiz_ace",
      icon: "🎓",
      title: "Klassenarbeits-Ass",
      desc: "Mindestens 10 von 12 Aufgaben im Wissenstest richtig gelöst",
      xp: 75
    },
    {
      id: "escape_hero",
      icon: "🔐",
      title: "Sinnes-Retter",
      desc: "Escape Room „Schutz von Auge & Ohr“ erfolgreich gelöst",
      xp: 100
    },
    {
      id: "fish_hunter",
      icon: "🐠",
      title: "Fisch-Detektiv",
      desc: "Alle 6 geheimen Puzzleteile gefunden und das BitApps-Fischlogo zusammengesetzt",
      xp: 100,
      secret: true
    }
  ];

  const CLINIC_CASES = [
    {
      patient: "👦 Tim (13)",
      tag: "Kurzsichtigkeit",
      prompt: "„Ich kann mein Heft problemlos lesen, aber die Schrift an der Wandtafel ist total verschwommen! Mein Augapfel ist etwas zu lang.“",
      options: ["Zerstreuungslinse (Konkavlinse)", "Sammellinse (Konvexlinse)", "Pupille weiten", "Dunkelbrille"],
      correct: 0,
      explain: "Bei Kurzsichtigkeit liegt der Brennpunkt vor der Netzhaut – eine Zerstreuungslinse verschiebt ihn zurück."
    },
    {
      patient: "👧 Lea (14)",
      tag: "Weitsichtigkeit",
      prompt: "„In der Ferne sehe ich Adler-scharf, doch beim Lesen im Biologiebuch verschwimmen die Buchstaben. Die Strahlen würden sich erst hinter meiner Netzhaut treffen!“",
      options: ["Zerstreuungslinse (Konkavlinse)", "Sammellinse (Konvexlinse)", "Blinden Fleck verschieben", "Aderhaut entfernen"],
      correct: 1,
      explain: "Bei Weitsichtigkeit hilft eine Sammellinse (Konvexlinse): Sie bündelt die Strahlen stärker nach vorn auf die Netzhaut."
    },
    {
      patient: "🧑 Jonas (14)",
      tag: "Nahakkommodation",
      prompt: "„Ich schaue gerade vom Berg-Horizont herunter auf mein Smartphone in 20 cm Abstand. Wie muss sich meine Augenlinse verformen?“",
      options: ["Flach und dünn", "Dick und kugelig", "Komplett starr bleiben", "Nach hinten klappen"],
      correct: 1,
      explain: "Beim Nahsehen spannt sich der Ziliarmuskel an, die Linsenbänder erschlaffen und die elastische Augenlinse rundet sich kugelig ab."
    },
    {
      patient: "👩 Frau Weber (48)",
      tag: "Fernakkommodation",
      prompt: "„Ich blicke entspannt über einen weiten See in die Ferne. Was macht der Ziliarmuskel dabei?“",
      options: ["Er zieht sich maximal zusammen", "Er entspannt sich (Linsenbänder straff)", "Er schließt die Pupille", "Er verfärbt die Iris"],
      correct: 1,
      explain: "Beim Fernsehen entspannt sich der Ziliarmuskel, wodurch die gespannten Linsenbänder die Augenlinse flach ziehen."
    },
    {
      patient: "🐱 Nacht-Beobachtung",
      tag: "Lichtsinneszellen",
      prompt: "„Im schwachen Mondlicht kann ich Umrisse erkennen, aber die Farbe der Autos nicht sicher unterscheiden. Welche Sinneszellen arbeiten jetzt?“",
      options: ["Vor allem die Stäbchen", "Ausschließlich die Zapfen", "Nur der Blinde Fleck", "Die Linsenbänder"],
      correct: 0,
      explain: "Stäbchen sind extrem lichtempfindlich für Dämmerungssehen, liefern aber nur Hell-Dunkel-Werte (Grautöne)."
    },
    {
      patient: "☀️ Sommer-Mittag",
      tag: "Pupillenreflex",
      prompt: "„Ich trete aus dem dunklen Kinosaal ins grelle Sonnenlicht! Wie schützt mein Auge sofort die Netzhaut?“",
      options: ["Radialmuskeln weiten die Pupille", "Ringmuskel der Iris verengt die Pupille", "Hornhaut klappt zu", "Glaskörper wird trüb"],
      correct: 1,
      explain: "Beim Pupillenreflex verengt der Ringmuskel der Regenbogenhaut die Pupille bis auf ca. 2 mm."
    },
    {
      patient: "📖 Klein-Gedrucktes",
      tag: "Netzhautzentrum",
      prompt: "„Auf welche winzige Stelle der Netzhaut richte ich mein Auge beim Lesen, damit ich jeden Buchstaben gestochen scharf und farbig sehe?“",
      options: ["Blinder Fleck", "Gelber Fleck (Fovea centralis)", "Lederhaut", "Kammerwasser"],
      correct: 1,
      explain: "Im Gelben Fleck (Sehgrube) liegen die Farb-Zapfen extrem dicht beieinander – der Ort des schärfsten Sehens."
    },
    {
      patient: "🔍 Anatomie-Check",
      tag: "Lichtbrechung",
      prompt: "„Welcher durchsichtige Teil ganz vorn am Auge übernimmt rund 70 % der gesamten Lichtbrechung?“",
      options: ["Hornhaut (Cornea)", "Lederhaut (Sclera)", "Aderhaut (Choroidea)", "Sehnerv"],
      correct: 0,
      explain: "Die stark gekrümmte Hornhaut bricht das Licht beim Übergang von Luft ins Auge am stärksten."
    },
    {
      patient: "📸 Fotoapparat-Vergleich",
      tag: "Streulichtschutz",
      prompt: "„Im Auge darf kein Licht störend hin- und herspiegeln. Welche dunkle Schicht schluckt überschüssiges Streulicht wie das mattschwarze Innere einer Kamera?“",
      options: ["Hornhaut", "Pigmentschicht / Aderhaut", "Glaskörper", "Augenlinse"],
      correct: 1,
      explain: "Die dunkel pigmentierte Aderhaut absorbiert Streulicht und sorgt für ein klares, kontrastreiches Netzhautbild."
    },
    {
      patient: "⚫ Lücke im Blick",
      tag: "Sehnervenaustritt",
      prompt: "„Beim Ein-Auge-Test verschwindet der schwarze Punkt plötzlich völlig! Worauf ist sein Abbild genau gefallen?“",
      options: ["Gelber Fleck", "Blinder Fleck (Sehnervenpapille)", "Pupille", "Ziliarmuskel"],
      correct: 1,
      explain: "An der Austrittsstelle des Sehnervs (Blinder Fleck) gibt es keine Stäbchen und Zapfen."
    },
    {
      patient: "🌲 Auf dem Kopf",
      tag: "Netzhautbild",
      prompt: "„Welches Bild entsteht physikalisch durch die Sammellinse auf meiner Netzhaut, bevor das Gehirn es auswertet?“",
      options: ["Aufrecht und vergrößert", "Umgekehrt und verkleinert", "Aufrecht und gleich groß", "Nur in Schwarz-Weiß"],
      correct: 1,
      explain: "Durch die Kreuzung der Lichtstrahlen entsteht auf der Netzhaut ein umgekehrtes, seitenverkehrtes und verkleinertes Bild."
    },
    {
      patient: "🌈 Farbtest",
      tag: "Zapfentypen",
      prompt: "„Welche drei Grundfarben können meine Zapfen in der Netzhaut wahrnehmen, um daraus Millionen Farbtöne zu mischen?“",
      options: ["Gelb, Cyan, Magenta", "Rot, Grün und Blau", "Weiß, Grau, Schwarz", "Rot, Gelb, Violett"],
      correct: 1,
      explain: "Unsere Netzhaut besitzt drei Zapfensorten: Rot-, Grün- und Blau-Zapfen."
    },
    {
      patient: "🛡️ Schutz-Check",
      tag: "Augenhäute",
      prompt: "„Welche zähe, weiße Außenhülle schützt meinen Augapfel und hält die runde Form stabil?“",
      options: ["Lederhaut (Sclera)", "Netzhaut (Retina)", "Regenbogenhaut (Iris)", "Kammerwasser"],
      correct: 0,
      explain: "Die weiße Lederhaut bildet die feste äußere Schutzhülle des Augapfels und dient den Augenmuskeln als Ansatz."
    },
    {
      patient: "⚡ Reizleitung",
      tag: "Nervensystem",
      prompt: "„Die Lichtsinneszellen haben das Licht in elektrische Impulse übersetzt. Wer leitet sie mit bis zu 100 m/s weiter?“",
      options: ["Zonulafasern", "Sehnerv (Nervus opticus)", "Kammerwasser", "Glaskörper"],
      correct: 1,
      explain: "Der Sehnerv bündelt über eine Million Nervenfasern und leitet die Erregung zum Sehzentrum im Gehirn."
    }
  ];

  const LIGHTPATH_STATIONS = [
    { id: "cornea",   name: "Hornhaut",              hint: "Stärkste Lichtbrechung außen" },
    { id: "aqueous",  name: "Kammerwasser",          hint: "Vordere Augenkammer" },
    { id: "pupil",    name: "Pupille (Sehloch)",     hint: "Öffnung in der Regenbogenhaut" },
    { id: "lens",     name: "Augenlinse",            hint: "Feine Scharfstellung (Akkommodation)" },
    { id: "vitreous", name: "Glaskörper",            hint: "Durchsichtige Gallertmasse" },
    { id: "retina",   name: "Netzhaut",              hint: "Stäbchen & Zapfen erzeugen Erregung" },
    { id: "nerve",    name: "Sehnerv",               hint: "Leitet elektrische Impulse weiter" },
    { id: "brain",    name: "Gehirn (Sehzentrum)",   hint: "Bewusstes & aufrechtes Bild" }
  ];

  const DISCIPLINE_BOARDS = ["escape", "clinic", "lightpath", "jumpnrun", "sniper", "pupil", "cones", "anatomy", "quiz"];

  const BOARD_META = [
    { key: "total",     title: "🏆 Gesamtpunktzahl (Alle Bereiche)", isTotal: true },
    { key: "escape",    title: "🔐 Escape Room (Auge & Ohr)" },
    { key: "clinic",    title: "👓 Brillen-Doktor (60 s)" },
    { key: "lightpath", title: "💡 Lichtweg-Sprint" },
    { key: "jumpnrun",  title: "🎮 Nerven-Hopser (Jump & Run)" },
    { key: "sniper",    title: "🎯 Schärfe-Sniper (60 s)" },
    { key: "pupil",     title: "⚡ Pupillen-Reflex" },
    { key: "cones",     title: "🎨 Zapfen-Mix" },
    { key: "anatomy",   title: "👁️ Zuordnungs-Übung" },
    { key: "quiz",      title: "📝 Wissenstest (12 Fragen)" }
  ];

  function createEmptyHighscores() {
    return {
      escape: [],
      clinic: [],
      lightpath: [],
      jumpnrun: [],
      sniper: [],
      pupil: [],
      cones: [],
      anatomy: [],
      quiz: []
    };
  }

  function compareHighscoreEntries(a, b) {
    const pointsDiff = (Number(b && b.points) || 0) - (Number(a && a.points) || 0);
    if (pointsDiff !== 0) return pointsDiff;
    const aHasTime = typeof (a && a.timeSec) === "number" && Number.isFinite(a.timeSec);
    const bHasTime = typeof (b && b.timeSec) === "number" && Number.isFinite(b.timeSec);
    if (aHasTime && bHasTime && a.timeSec !== b.timeSec) {
      return a.timeSec - b.timeSec;
    }
    if (aHasTime !== bHasTime) {
      return aHasTime ? -1 : 1;
    }
    return 0;
  }

  function normalizeHighscoreUserKey(entry) {
    const name = String((entry && entry.name) || "Spieler/in")
      .replace(/[<>&"'\x00-\x1F\x7F]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 22)
      .toLowerCase() || "spieler/in";
    const cls = String((entry && entry.classCode) || "")
      .replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "")
      .trim()
      .slice(0, 10)
      .toLowerCase();
    return name + "|" + cls;
  }

  function deduplicateHighscores(entries) {
    if (!Array.isArray(entries) || entries.length === 0) return [];
    const sorted = entries.slice().sort(compareHighscoreEntries);
    const seen = Object.create(null);
    const unique = [];
    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      if (!item || typeof item !== "object") continue;
      const key = normalizeHighscoreUserKey(item);
      if (seen[key]) continue;
      seen[key] = true;
      unique.push(item);
    }
    return unique;
  }

  function createFreshGameData(preserveIdentity) {
    const prevName = preserveIdentity && data ? data.playerName : "Spieler/in";
    const prevClass = preserveIdentity && data ? data.classCode : "";
    return {
      playerName: prevName,
      classCode: prevClass,
      xp: 0,
      soundEnabled: loadSoundPref(),
      badges: [],
      bestStreak: 0,
      xpSources: {},
      highscores: createEmptyHighscores()
    };
  }

  let data = {
    playerName: "Spieler/in",
    classCode: "",
    xp: 0,
    soundEnabled: loadSoundPref(),
    badges: [],
    bestStreak: 0,
    xpSources: {},
    highscores: createEmptyHighscores()
  };

  let serverOnline = false;
  let serverBoards = null;
  let lastServerFetchMs = 0;
  let activeClassFilter = "";
  let audioCtx = null;
  let confettiAnimId = null;

  // Minispiel 1: Brillen-Doktor
  let clinicState = {
    running: false,
    timeLeft: 60,
    hearts: 3,
    score: 0,
    streak: 0,
    answered: 0,
    correctCount: 0,
    locked: false,
    queue: [],
    current: null,
    timerId: null
  };

  // Minispiel 2: Lichtweg-Sprint
  let lightState = {
    running: false,
    nextIndex: 0,
    mistakes: 0,
    startTime: 0,
    timerId: null,
    tiles: []
  };

  /* ========================================================================
     PERSISTENZ & INITIALISIERUNG
     ======================================================================== */
  function load() {
    data = createFreshGameData(false);
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          data = Object.assign(createFreshGameData(false), parsed);
          data.soundEnabled = loadSoundPref();
          data.highscores = Object.assign(
            createEmptyHighscores(),
            parsed.highscores || {}
          );
          Object.keys(data.highscores).forEach(function (k) {
            data.highscores[k] = deduplicateHighscores(data.highscores[k]).slice(0, 5);
          });
          if (!Array.isArray(data.badges)) data.badges = [];
          if (!data.xpSources || typeof data.xpSources !== "object") data.xpSources = {};
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(data));
      localStorage.setItem(SOUND_PREF_KEY, String(Boolean(data.soundEnabled)));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function reloadForUser() {
    load();
    updateHeaderUI();
    renderArcadeHub();
  }

  function resetForUser() {
    try {
      localStorage.removeItem(storageKey());
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
    data = createFreshGameData(true);
    save();
    updateHeaderUI();
    renderArcadeHub();
  }

  function init() {
    load();
    bindGlobalControls();
    bindArcadeSubtabs();
    updateHeaderUI();
    checkProgressBadges();
    renderArcadeHub();
    fetchServerHighscores(true);
  }

  function bindGlobalControls() {
    const soundBtn = document.getElementById("sound-toggle-btn");
    if (soundBtn) {
      updateSoundButtonUI();
      soundBtn.addEventListener("click", function () {
        data.soundEnabled = !data.soundEnabled;
        save();
        updateSoundButtonUI();
        if (data.soundEnabled) playSound("tick");
      });
    }

    const xpPill = document.getElementById("xp-rank-pill");
    if (xpPill) {
      xpPill.addEventListener("click", function () {
        if (typeof window.OpticLab.switchTab === "function") {
          window.OpticLab.switchTab("records");
        }
      });
    }

    const nameInput = document.getElementById("player-name-input");
    if (nameInput) {
      nameInput.value = data.playerName || "Spieler/in";
      nameInput.addEventListener("input", function () {
        const clean = nameInput.value.trim();
        data.playerName = clean ? clean.slice(0, 22) : "Spieler/in";
        save();
      });
    }

    const classInput = document.getElementById("player-class-input");
    if (classInput) {
      classInput.value = data.classCode || "";
      classInput.addEventListener("input", function () {
        data.classCode = classInput.value.replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "").slice(0, 10);
        save();
      });
    }

    const classFilterInput = document.getElementById("leaderboard-class-filter");
    if (classFilterInput) {
      classFilterInput.addEventListener("input", function () {
        activeClassFilter = classFilterInput.value.replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "").trim();
        renderLeaderboards();
      });
    }

    const refreshBtn = document.getElementById("refresh-highscores-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        fetchServerHighscores(false);
      });
    }

    const resetScoresBtn = document.getElementById("reset-highscores-btn");
    if (resetScoresBtn) {
      resetScoresBtn.addEventListener("click", function () {
        if (confirm("Möchtest du wirklich die lokal auf diesem Gerät gespeicherten Bestenlisten zurücksetzen?")) {
          data.highscores = createEmptyHighscores();
          save();
          renderLeaderboards();
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }
          showToast("🗑️", "Lokale Bestenlisten geleert", "Geräte-Einträge wurden zurückgesetzt.");
        }
      });
    }
  }

  function bindArcadeSubtabs() {
    document.querySelectorAll("[data-arcade]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-arcade");
        document.querySelectorAll("[data-arcade]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        document.querySelectorAll(".arcade-pane").forEach(function (pane) {
          pane.classList.toggle("is-active", pane.id === "arcade-" + target);
        });
        if (target !== "jumpnrun" && window.OpticLab.JumpNRun && window.OpticLab.JumpNRun.pauseIfRunning) {
          window.OpticLab.JumpNRun.pauseIfRunning();
        }
        if (target !== "clinic" && clinicState.running) {
          pauseClinicGame();
        }
        if (target !== "lightpath" && lightState.running) {
          pauseLightPathGame();
        }
        if (window.OpticLab.Minigames && window.OpticLab.Minigames.pauseAll) {
          window.OpticLab.Minigames.pauseAll();
        }
      });
    });

    document.querySelectorAll("[data-records]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-records");
        document.querySelectorAll("[data-records]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        document.querySelectorAll(".records-pane").forEach(function (pane) {
          pane.classList.toggle("is-active", pane.id === "arcade-" + target);
        });
        if (target === "scores") renderLeaderboards();
        if (target === "badges") renderBadgesGrid();
      });
    });
  }

  /* ========================================================================
     EP, RÄNGE & ABZEICHEN
     ======================================================================== */
  function getRankForXP(xp) {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXP) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    return { current: current, next: next };
  }

  function addXP(amount, onceKey) {
    if (!amount || amount <= 0) return false;
    if (onceKey) {
      if (data.xpSources[onceKey]) return false;
      data.xpSources[onceKey] = true;
    }

    const oldRank = getRankForXP(data.xp).current;
    data.xp += amount;
    const newRank = getRankForXP(data.xp).current;
    save();
    updateHeaderUI();
    renderHeroStats();
    spawnFloatingXP(amount);

    if (newRank.minXP > oldRank.minXP) {
      playSound("fanfare");
      launchConfetti();
      showToast(newRank.icon, "Neuer Rang erreicht!", `Du bist jetzt ${newRank.name} (${data.xp} EP)`);
    }
    if (window.OpticLab.updateProgressUI) {
      window.OpticLab.updateProgressUI();
    }
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }
    return true;
  }

  function spawnFloatingXP(amount) {
    const pill = document.getElementById("xp-rank-pill");
    if (!pill) return;
    const rect = pill.getBoundingClientRect();
    const pop = document.createElement("div");
    pop.className = "floating-xp-pop";
    pop.textContent = `+${amount} EP`;
    pop.style.left = Math.max(12, rect.left + rect.width / 2 - 24) + "px";
    pop.style.top = (rect.bottom + 4) + "px";
    document.body.appendChild(pop);
    setTimeout(function () {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 1050);
  }

  function setPlayerIdentity(name, classCode) {
    const cleanName = String(name || "").trim().slice(0, 22) || "Spieler/in";
    const cleanClass = String(classCode || "").replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, "").trim().slice(0, 10);
    data.playerName = cleanName;
    data.classCode = cleanClass;
    save();

    const nameEl = document.getElementById("player-name-input");
    const classEl = document.getElementById("player-class-input");
    if (nameEl) nameEl.value = cleanName;
    if (classEl) classEl.value = cleanClass;
    renderLeaderboards();
  }

  function getStatsSummary() {
    return {
      xp: data.xp,
      rank: getRankForXP(data.xp).current.name,
      badgesCount: data.badges.length
    };
  }

  function recordStreak(streak) {
    if (streak > data.bestStreak) {
      data.bestStreak = streak;
      save();
    }
    if (streak >= 5) {
      unlockBadge("hot_streak");
    }
  }

  function unlockBadge(id) {
    if (data.badges.indexOf(id) !== -1) return false;
    const badge = BADGES.find(function (b) { return b.id === id; });
    if (!badge) return false;

    data.badges.push(id);
    save();
    playSound("fanfare");
    launchConfetti();
    showToast(badge.icon, `Abzeichen: ${badge.title}`, `+${badge.xp} EP · ${badge.desc}`);
    addXP(badge.xp);
    renderBadgesGrid();
    renderHeroStats();
    if (window.OpticLab.updateProgressUI) {
      window.OpticLab.updateProgressUI();
    }
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }
    return true;
  }

  function checkProgressBadges() {
    if (!window.OpticLab.Progress) return;
    const prog = window.OpticLab.Progress;
    if (prog.getExploredParts && prog.getExploredParts().size >= window.OpticLab.DATA.parts.length) {
      unlockBadge("explorer_all");
    }
    if (prog.getLabsCount && prog.getLabsCount() >= 4) {
      unlockBadge("lab_master");
    }
    if (prog.getExperimentsTried && prog.getExperimentsTried().size >= 2) {
      unlockBadge("self_tester");
    }
  }

  /* ========================================================================
     HIGHSCORES / ONLINE- & LOKAL-BESTENLISTEN
     ======================================================================== */
  function updateServerBadge() {
    const badge = document.getElementById("server-status-badge");
    if (!badge) return;
    const hasToken = Boolean(
      window.OpticLab.Lobby &&
      window.OpticLab.Lobby.getStudentToken &&
      window.OpticLab.Lobby.getStudentToken()
    );
    if (serverOnline) {
      badge.className = "status-pill status-good";
      badge.textContent = hasToken
        ? "🌐 Online-Bestenliste aktiv (Server)"
        : "🌐 Online-Bestenliste aktiv (Eintrag nach Login)";
    } else {
      badge.className = "status-pill status-neutral";
      badge.textContent = "💾 Lokaler Offline-Modus";
    }
  }

  function fetchServerHighscores(silent) {
    if (!window.location.protocol.startsWith("http")) {
      serverOnline = false;
      updateServerBadge();
      renderLeaderboards();
      return Promise.resolve(false);
    }

    if (silent && serverBoards && (Date.now() - lastServerFetchMs < 15000)) {
      renderLeaderboards();
      return Promise.resolve(true);
    }

    return fetch("/api/highscores", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (json && json.mode === "online" && json.boards) {
          serverOnline = true;
          serverBoards = json.boards;
          lastServerFetchMs = Date.now();
          updateServerBadge();
          renderLeaderboards();
          if (!silent) {
            playSound("tick");
            showToast("🌐", "Bestenliste aktualisiert", "Aktuelle Server-Rekorde geladen.");
          }
          return true;
        }
        throw new Error("Ungültige Server-Antwort");
      })
      .catch(function () {
        serverOnline = false;
        updateServerBadge();
        renderLeaderboards();
        if (!silent) {
          showToast("💾", "Offline-Modus", "Server nicht erreichbar – zeige lokale Geräte-Rekorde.");
        }
        return false;
      });
  }

  function recordHighscore(boardKey, points, detail, timeSec) {
    if (!data.highscores[boardKey]) data.highscores[boardKey] = [];
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");

    const entry = {
      name: data.playerName || "Spieler/in",
      classCode: data.classCode || "",
      points: Math.max(0, Math.round(points)),
      detail: detail || "",
      timeSec: typeof timeSec === "number" ? timeSec : null,
      date: `${dd}.${mm}.`
    };

    const existing = deduplicateHighscores(data.highscores[boardKey]);
    const prevBest = existing.length > 0 ? existing[0].points : -1;
    const list = deduplicateHighscores(existing.concat([entry]));

    data.highscores[boardKey] = list.slice(0, 5);
    save();

    const rankIdx = data.highscores[boardKey].indexOf(entry);
    const isNewRecord = entry.points > 0 && entry.points > prevBest && rankIdx === 0;

    if (isNewRecord) {
      playSound("fanfare");
      launchConfetti();
      showToast("🏆", "Neuer Highscore!", `${entry.points} Punkte (${entry.name})`);
    }

    renderLeaderboards();
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }

    // Server-Synchronisation im Hintergrund (nur für angemeldete Schüler mit Token)
    const sTok =
      window.OpticLab.Lobby && window.OpticLab.Lobby.getStudentToken
        ? window.OpticLab.Lobby.getStudentToken()
        : "";
    if (window.location.protocol.startsWith("http") && sTok) {
      const hsHeaders = {
        "Content-Type": "application/json",
        "x-student-token": sTok
      };
      fetch("/api/highscores", {
        method: "POST",
        headers: hsHeaders,
        body: JSON.stringify({
          board: boardKey,
          name: entry.name,
          classCode: entry.classCode,
          points: entry.points,
          detail: entry.detail,
          timeSec: entry.timeSec
        })
      })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (json) {
          if (json && json.ok) {
            serverOnline = true;
            if (!serverBoards) serverBoards = createEmptyHighscores();
            if (Array.isArray(json.entries)) {
              serverBoards[boardKey] = json.entries;
              serverBoards.total = computeClientTotalBoard(serverBoards, "");
              lastServerFetchMs = Date.now();
            }
            updateServerBadge();
            if (json.isNewRecord && !isNewRecord) {
              playSound("fanfare");
              launchConfetti();
              showToast("🌐", "Neuer Online-Rekord!", `${entry.points} Punkte (${entry.name})`);
            }
            renderLeaderboards();
          }
        })
        .catch(function () {
          // Offline-Fallback bleibt aktiv
        });
    }

    return { isNewRecord: isNewRecord, rank: rankIdx >= 0 ? rankIdx + 1 : null };
  }

  /* ========================================================================
     AUDIO (iPad Safari kompatibel) & KONFETTI / TOASTS
     ======================================================================== */
  function ensureAudio() {
    if (!data.soundEnabled) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, delay, duration, type, volume) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (e) {
      // Audio-Fehler still ignorieren
    }
  }

  function playSound(type) {
    if (!data.soundEnabled) return;
    if (type === "correct") {
      playTone(587.33, 0, 0.12, "triangle", 0.13);
      playTone(880, 0.08, 0.16, "triangle", 0.12);
    } else if (type === "combo") {
      playTone(659.25, 0, 0.1, "triangle", 0.12);
      playTone(880, 0.07, 0.1, "triangle", 0.12);
      playTone(1174.66, 0.14, 0.18, "triangle", 0.13);
    } else if (type === "wrong") {
      playTone(220, 0, 0.16, "sawtooth", 0.08);
      playTone(174.61, 0.11, 0.2, "sawtooth", 0.07);
    } else if (type === "fanfare") {
      playTone(523.25, 0, 0.12, "triangle", 0.13);
      playTone(659.25, 0.1, 0.12, "triangle", 0.13);
      playTone(783.99, 0.2, 0.14, "triangle", 0.14);
      playTone(1046.5, 0.32, 0.28, "triangle", 0.15);
    } else if (type === "tick") {
      playTone(740, 0, 0.05, "sine", 0.08);
    }
  }

  function updateSoundButtonUI() {
    const btn = document.getElementById("sound-toggle-btn");
    if (!btn) return;
    btn.textContent = data.soundEnabled ? "🔊" : "🔇";
    btn.title = data.soundEnabled ? "Ton ausschalten" : "Ton einschalten";
    btn.setAttribute("aria-pressed", String(data.soundEnabled));
  }

  function showToast(icon, title, subtitle) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const item = document.createElement("div");
    item.className = "toast-item";

    const iconEl = document.createElement("span");
    iconEl.className = "toast-icon";
    iconEl.setAttribute("aria-hidden", "true");
    iconEl.textContent = String(icon || "");

    const bodyEl = document.createElement("div");
    bodyEl.className = "toast-body";
    const strongEl = document.createElement("strong");
    strongEl.textContent = String(title || "");
    const subEl = document.createElement("span");
    subEl.textContent = String(subtitle || "");
    bodyEl.appendChild(strongEl);
    bodyEl.appendChild(subEl);

    item.appendChild(iconEl);
    item.appendChild(bodyEl);
    container.appendChild(item);

    setTimeout(function () {
      item.classList.add("is-leaving");
      setTimeout(function () {
        if (item.parentNode) item.parentNode.removeChild(item);
      }, 320);
    }, 3400);
  }

  function launchConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    const colors = ["#0e7490", "#06b6d4", "#f59e0b", "#10b981", "#6366f1", "#ec4899"];
    const particles = [];
    for (let i = 0; i < 72; i++) {
      particles.push({
        x: canvas.width * (0.2 + Math.random() * 0.6),
        y: canvas.height * 0.25 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 11,
        vy: -4 - Math.random() * 8,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1
      });
    }

    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vrot;
        p.life -= 0.014;
        if (p.life > 0 && p.y < canvas.height + 20) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          ctx.restore();
        }
      });
      if (alive > 0) {
        confettiAnimId = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiAnimId = null;
      }
    }
    confettiAnimId = requestAnimationFrame(step);
  }

  /* ========================================================================
     UI-AKTUALISIERUNG: HEADER, HELDEN-BANNER, BESTENLISTEN, ABZEICHEN
     ======================================================================== */
  function updateHeaderUI() {
    const rankInfo = getRankForXP(data.xp);
    const iconEl = document.getElementById("header-rank-icon");
    const nameEl = document.getElementById("header-rank-name");
    const xpEl = document.getElementById("header-xp-value");

    if (iconEl) iconEl.textContent = rankInfo.current.icon;
    if (nameEl) nameEl.textContent = rankInfo.current.name;
    if (xpEl) xpEl.textContent = `${data.xp} EP`;
  }

  function renderHeroStats() {
    const rankInfo = getRankForXP(data.xp);
    const rankBadge = document.getElementById("arcade-rank-title");
    const xpLabel = document.getElementById("arcade-xp-readout");
    const xpBar = document.getElementById("arcade-xp-bar");
    const badgeCount = document.getElementById("arcade-badge-count");

    if (rankBadge) rankBadge.textContent = `${rankInfo.current.icon} ${rankInfo.current.name}`;
    if (badgeCount) badgeCount.textContent = `${data.badges.length} / ${BADGES.length} Abzeichen`;

    if (xpLabel && xpBar) {
      if (rankInfo.next) {
        const span = rankInfo.next.minXP - rankInfo.current.minXP;
        const done = data.xp - rankInfo.current.minXP;
        const pct = Math.min(100, Math.round((done / span) * 100));
        xpLabel.textContent = `${data.xp} EP · Noch ${rankInfo.next.minXP - data.xp} EP bis „${rankInfo.next.name}“`;
        xpBar.style.width = pct + "%";
      } else {
        xpLabel.textContent = `${data.xp} EP · Höchster Rang erreicht!`;
        xpBar.style.width = "100%";
      }
    }
  }

  function renderArcadeHub() {
    renderHeroStats();
    if (!clinicState.running) renderClinicStartScreen();
    if (!lightState.running) renderLightPathStartScreen();
    if (window.OpticLab.Minigames && window.OpticLab.Minigames.renderStartScreens) {
      window.OpticLab.Minigames.renderStartScreens();
    }
    renderLeaderboards();
    renderBadgesGrid();
  }

  function computeClientTotalBoard(sourceBoards, normFilter) {
    const byPlayer = Object.create(null);
    DISCIPLINE_BOARDS.forEach(function (boardKey) {
      let entries = deduplicateHighscores((sourceBoards && sourceBoards[boardKey]) || []);
      if (normFilter && normFilter !== "alle") {
        entries = entries.filter(function (e) {
          return typeof e.classCode === "string" && e.classCode.toLowerCase() === normFilter;
        });
      }
      entries.forEach(function (e) {
        const pts = Math.max(0, Math.round(Number(e.points) || 0));
        if (pts <= 0) return;
        const userKey = normalizeHighscoreUserKey(e);
        if (!byPlayer[userKey]) {
          byPlayer[userKey] = {
            name: e.name || "Spieler/in",
            classCode: e.classCode || "",
            points: 0,
            boardsPlayed: 0
          };
        }
        byPlayer[userKey].points += pts;
        byPlayer[userKey].boardsPlayed += 1;
        if (e.classCode && !byPlayer[userKey].classCode) {
          byPlayer[userKey].classCode = e.classCode;
        }
      });
    });

    return Object.keys(byPlayer)
      .map(function (k) {
        const p = byPlayer[k];
        return {
          name: p.name,
          classCode: p.classCode,
          points: p.points,
          detail: `${p.boardsPlayed}/${DISCIPLINE_BOARDS.length} Disziplin${p.boardsPlayed === 1 ? "" : "en"}`,
          boardsPlayed: p.boardsPlayed
        };
      })
      .sort(function (a, b) {
        if (b.points !== a.points) return b.points - a.points;
        if (b.boardsPlayed !== a.boardsPlayed) return b.boardsPlayed - a.boardsPlayed;
        return String(a.name || "").localeCompare(String(b.name || ""), "de");
      });
  }

  function renderLeaderboards() {
    const container = document.getElementById("leaderboards-grid");
    if (!container) return;

    updateServerBadge();
    const medals = ["🥇", "🥈", "🥉", "4.", "5.", "6.", "7.", "8."];
    const sourceBoards = serverOnline && serverBoards ? serverBoards : data.highscores;
    const normFilter = activeClassFilter.toLowerCase();

    container.innerHTML = BOARD_META.map(function (board) {
      let entries;
      if (board.isTotal) {
        if (serverOnline && serverBoards && Array.isArray(serverBoards.total)) {
          entries = serverBoards.total.slice();
          if (normFilter && normFilter !== "alle") {
            entries = entries.filter(function (e) {
              return typeof e.classCode === "string" && e.classCode.toLowerCase() === normFilter;
            });
          }
        } else {
          entries = computeClientTotalBoard(sourceBoards, normFilter);
        }
      } else {
        entries = deduplicateHighscores(sourceBoards[board.key] || []);
        if (normFilter && normFilter !== "alle") {
          entries = entries.filter(function (e) {
            return typeof e.classCode === "string" && e.classCode.toLowerCase() === normFilter;
          });
        }
      }
      entries = entries.slice(0, serverOnline ? 8 : 5);

      let rowsHtml = "";
      if (entries.length === 0) {
        rowsHtml = `<p class="muted-note" style="padding: 12px 0;">Noch kein Eintrag – spiel die erste Runde!</p>`;
      } else {
        rowsHtml = `<ol class="hs-list">${entries.map(function (e, i) {
          const classBadge = e.classCode ? `<span class="class-pill">${escapeHtml(e.classCode)}</span>` : "";
          return `
            <li class="hs-row ${i === 0 ? "is-first" : ""}">
              <span class="hs-medal">${medals[i] || (i + 1 + ".")}</span>
              <span class="hs-name">${escapeHtml(e.name)} ${classBadge}</span>
              <span class="hs-detail">${escapeHtml(e.detail)}</span>
              <strong class="hs-points">${e.points}</strong>
            </li>
          `;
        }).join("")}</ol>`;
      }

      const subHint = board.isTotal ? `Summe aller ${DISCIPLINE_BOARDS.length} Disziplinen · ` : "";
      return `
        <article class="card hs-card ${board.isTotal ? "is-total-board" : ""}">
          <div class="hs-card-head">
            <h3>${board.title}</h3>
            <span class="muted-note">${subHint}${serverOnline ? "Online Top 8" : "Lokal Top 5"}</span>
          </div>
          ${rowsHtml}
        </article>
      `;
    }).join("");
  }

  function renderBadgesGrid() {
    const container = document.getElementById("badges-grid");
    if (!container) return;

    container.innerHTML = BADGES.map(function (b) {
      const unlocked = data.badges.indexOf(b.id) !== -1;
      const isHiddenSecret = Boolean(b.secret) && !unlocked;
      const badgeIcon = unlocked ? b.icon : isHiddenSecret ? "❓" : "🔒";
      const badgeTitle = isHiddenSecret ? "Geheimes Abzeichen" : b.title;
      const badgeDesc = isHiddenSecret
        ? "??? — Verstecktes Suchspiel überall im SehLabor entdecken"
        : b.desc;
      return `
        <article class="card badge-card ${unlocked ? "is-unlocked" : "is-locked"}">
          <div class="badge-icon-circle">${badgeIcon}</div>
          <div class="badge-info">
            <div class="badge-top-line">
              <h3>${badgeTitle}</h3>
              <span class="badge-xp-tag">+${b.xp} EP</span>
            </div>
            <p>${badgeDesc}</p>
            <span class="badge-status">${unlocked ? "✓ Freigeschaltet" : "Noch gesperrt"}</span>
          </div>
        </article>
      `;
    }).join("");
  }

  /* ========================================================================
     MINISPIEL 1: BRILLEN-DOKTOR (60-SEKUNDEN-TEMPOSPIEL)
     ======================================================================== */
  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function renderClinicStartScreen() {
    const el = document.getElementById("arcade-clinic");
    if (!el) return;
    const best = data.highscores.clinic.length > 0 ? data.highscores.clinic[0].points : 0;

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Reaktions- &amp; Fachwissensspiel · Ideal fürs iPad</span>
          <h2>👓 Brillen-Doktor: 60-Sekunden-Sprechstunde</h2>
          <p class="section-lead">
            Schülerinnen und Schüler kommen mit Sehproblemen in deine Praxis. Tippe so schnell und genau wie möglich die richtige Diagnose oder Brillenlinse an!
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">⏱️ 60 Sekunden Zeit</div>
            <div class="rule-pill">❤️❤️❤️ 3 Leben</div>
            <div class="rule-pill">🔥 Kombo bis ×3</div>
            <div class="rule-pill">🏆 Bester Rekord: <strong>${best} Punkte</strong></div>
          </div>
          <button class="btn btn-primary btn-lg" id="clinic-start-btn">▶ Sprechstunde starten!</button>
        </div>
      </div>
    `;

    document.getElementById("clinic-start-btn").addEventListener("click", startClinicGame);
  }

  function startClinicGame() {
    if (clinicState.timerId) clearInterval(clinicState.timerId);
    clinicState = {
      running: true,
      timeLeft: 60,
      hearts: 3,
      score: 0,
      streak: 0,
      answered: 0,
      correctCount: 0,
      locked: false,
      queue: shuffleArray(CLINIC_CASES),
      current: null,
      timerId: null
    };

    playSound("tick");
    nextClinicCase();

    clinicState.timerId = setInterval(function () {
      clinicState.timeLeft -= 1;
      const timeEl = document.getElementById("clinic-time-text");
      const barEl = document.getElementById("clinic-time-bar");
      if (timeEl) timeEl.textContent = clinicState.timeLeft + " s";
      if (barEl) barEl.style.width = Math.max(0, (clinicState.timeLeft / 60) * 100) + "%";

      if (clinicState.timeLeft <= 0) {
        finishClinicGame("Die 60 Sekunden sind abgelaufen!");
      }
    }, 1000);
  }

  function getComboMultiplier(streak) {
    if (streak >= 6) return 3;
    if (streak >= 4) return 2;
    if (streak >= 2) return 1.5;
    return 1;
  }

  function randomizeClinicCase(c) {
    const indexed = c.options.map(function (text, idx) {
      return { text: text, isCorrect: idx === c.correct };
    });
    const mixed = shuffleArray(indexed);
    let correctIdx = 0;
    mixed.forEach(function (opt, i) {
      if (opt.isCorrect) correctIdx = i;
    });
    return {
      patient: c.patient,
      tag: c.tag,
      prompt: c.prompt,
      options: mixed.map(function (o) { return o.text; }),
      correct: correctIdx,
      explain: c.explain
    };
  }

  function nextClinicCase() {
    if (clinicState.queue.length === 0) {
      clinicState.queue = shuffleArray(CLINIC_CASES);
    }
    clinicState.current = randomizeClinicCase(clinicState.queue.shift());
    clinicState.locked = false;
    renderClinicActiveScreen();
  }

  function renderClinicActiveScreen() {
    const el = document.getElementById("arcade-clinic");
    if (!el || !clinicState.current) return;
    const c = clinicState.current;
    const mult = getComboMultiplier(clinicState.streak);
    const heartsStr = "❤️".repeat(clinicState.hearts) + "🤍".repeat(Math.max(0, 3 - clinicState.hearts));

    const optionsHtml = c.options.map(function (opt, idx) {
      return `<button class="arcade-option-btn" data-clinic-opt="${idx}">${opt}</button>`;
    }).join("");

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="clinic-hud">
          <div class="hud-pill">Punkte: <strong class="mono-readout">${clinicState.score}</strong></div>
          <div class="hud-pill">Kombo: <strong>×${String(mult).replace(".", ",")}</strong> (${clinicState.streak} 🔥)</div>
          <div class="hud-pill">${heartsStr}</div>
          <div class="hud-pill">⏱️ <strong id="clinic-time-text" class="mono-readout">${clinicState.timeLeft} s</strong></div>
        </div>
        <div class="clinic-timer-track">
          <div class="clinic-timer-fill" id="clinic-time-bar" style="width: ${(clinicState.timeLeft / 60) * 100}%"></div>
        </div>

        <div class="clinic-patient-card">
          <div class="patient-head">
            <span class="patient-name">${c.patient}</span>
            <span class="quiz-topic-tag">${c.tag}</span>
          </div>
          <p class="patient-quote">${c.prompt}</p>
        </div>

        <div class="arcade-options-grid" id="clinic-options-grid">
          ${optionsHtml}
        </div>

        <div id="clinic-feedback" class="clinic-feedback"></div>
      </div>
    `;

    el.querySelectorAll("[data-clinic-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (clinicState.locked || !clinicState.running) return;
        handleClinicChoice(Number(btn.getAttribute("data-clinic-opt")));
      });
    });
  }

  function handleClinicChoice(chosenIdx) {
    clinicState.locked = true;
    clinicState.answered += 1;
    const c = clinicState.current;
    const isCorrect = chosenIdx === c.correct;
    const fbEl = document.getElementById("clinic-feedback");
    const btns = document.querySelectorAll("#clinic-options-grid .arcade-option-btn");

    btns.forEach(function (b, idx) {
      b.disabled = true;
      if (idx === c.correct) b.classList.add("is-correct");
      if (idx === chosenIdx && !isCorrect) b.classList.add("is-wrong");
    });

    if (isCorrect) {
      const mult = getComboMultiplier(clinicState.streak);
      const gained = Math.round(100 * mult);
      clinicState.score += gained;
      clinicState.streak += 1;
      clinicState.correctCount += 1;
      recordStreak(clinicState.streak);
      playSound(clinicState.streak >= 3 ? "combo" : "correct");
      if (fbEl) {
        fbEl.innerHTML = `<div class="quiz-feedback correct"><strong>✓ +${gained} Punkte!</strong> ${c.explain}</div>`;
      }
    } else {
      clinicState.hearts -= 1;
      clinicState.streak = 0;
      playSound("wrong");
      if (fbEl) {
        fbEl.innerHTML = `<div class="quiz-feedback wrong"><strong>✗ Nicht ganz (1 Herz verloren):</strong> ${c.explain}</div>`;
      }
    }

    setTimeout(function () {
      if (!clinicState.running) return;
      if (clinicState.hearts <= 0) {
        finishClinicGame("Alle 3 Herzen verbraucht!");
      } else {
        nextClinicCase();
      }
    }, isCorrect ? 850 : 1450);
  }

  function finishClinicGame(reason) {
    if (clinicState.timerId) {
      clearInterval(clinicState.timerId);
      clinicState.timerId = null;
    }
    clinicState.running = false;

    const xpEarned = Math.min(180, Math.max(15, Math.round(clinicState.score / 10)));
    const hs = recordHighscore(
      "clinic",
      clinicState.score,
      `${clinicState.correctCount}/${clinicState.answered} richtig`
    );
    addXP(xpEarned);
    if (clinicState.score >= 800) {
      unlockBadge("clinic_pro");
    }

    const el = document.getElementById("arcade-clinic");
    if (!el) return;
    el.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${clinicState.score}</strong>
          <span>Punkte</span>
        </div>
        <h2>${hs.isNewRecord ? "🏆 Neuer Praxis-Rekord!" : "Sprechstunde beendet!"}</h2>
        <p class="section-lead" style="margin: 8px auto 16px;">${reason}</p>
        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">✓ Richtig: <strong>${clinicState.correctCount} / ${clinicState.answered}</strong></div>
          <div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>
          ${hs.rank ? `<div class="rule-pill">🏅 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>
        <div class="preset-btns" style="justify-content:center; margin-top: 16px;">
          <button class="btn btn-primary btn-lg" id="clinic-replay-btn">Noch eine Runde spielen!</button>
        </div>
      </div>
    `;

    document.getElementById("clinic-replay-btn").addEventListener("click", startClinicGame);
  }

  /* ========================================================================
     MINISPIEL 2: LICHTWEG-SPRINT (TIPP-REIHENFOLGE FÜR IPAD)
     ======================================================================== */
  function renderLightPathStartScreen() {
    const el = document.getElementById("arcade-lightpath");
    if (!el) return;
    const best = data.highscores.lightpath.length > 0 ? data.highscores.lightpath[0].points : 0;

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Reihenfolge-Sprint · Optimiert für Touch &amp; iPad</span>
          <h2>💡 Lichtweg-Sprint: Von der Hornhaut ins Gehirn</h2>
          <p class="section-lead">
            Tippe alle 8 Stationen in der exakten Reihenfolge an, die ein Lichtstrahl bzw. Nervenimpuls durch dein Auge nimmt – so schnell und fehlerfrei wie möglich!
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">👆 Einfach antippen (kein Ziehen nötig)</div>
            <div class="rule-pill">⏱️ Stoppuhr auf Zehntelsekunden</div>
            <div class="rule-pill">🏆 Bester Rekord: <strong>${best} Punkte</strong></div>
          </div>
          <button class="btn btn-primary btn-lg" id="lightpath-start-btn">▶ Sprint starten!</button>
        </div>
      </div>
    `;

    document.getElementById("lightpath-start-btn").addEventListener("click", startLightPathGame);
  }

  function startLightPathGame() {
    if (lightState.timerId) clearInterval(lightState.timerId);
    lightState = {
      running: true,
      nextIndex: 0,
      mistakes: 0,
      startTime: Date.now(),
      timerId: null,
      tiles: shuffleArray(LIGHTPATH_STATIONS)
    };

    playSound("tick");
    renderLightPathActiveScreen();

    lightState.timerId = setInterval(function () {
      const sec = (Date.now() - lightState.startTime) / 1000;
      const timerEl = document.getElementById("lightpath-timer");
      if (timerEl) timerEl.textContent = sec.toFixed(1).replace(".", ",") + " s";
    }, 100);
  }

  function renderLightPathActiveScreen() {
    const el = document.getElementById("arcade-lightpath");
    if (!el) return;

    const slotsHtml = LIGHTPATH_STATIONS.map(function (st, idx) {
      const filled = idx < lightState.nextIndex;
      const active = idx === lightState.nextIndex;
      return `
        <div class="lightpath-slot ${filled ? "is-filled" : ""} ${active ? "is-current" : ""}">
          <span class="slot-num">${idx + 1}</span>
          <span class="slot-label">${filled ? st.name : (active ? "Nächste Station wählen..." : "—")}</span>
        </div>
      `;
    }).join("");

    const placedIds = LIGHTPATH_STATIONS.slice(0, lightState.nextIndex).map(function (s) { return s.id; });
    const tilesHtml = lightState.tiles.map(function (tile) {
      const used = placedIds.indexOf(tile.id) !== -1;
      return `
        <button class="light-tile ${used ? "is-used" : ""}" data-light-id="${tile.id}" ${used ? "disabled" : ""}>
          <strong>${tile.name}</strong>
          <span>${tile.hint}</span>
        </button>
      `;
    }).join("");

    const elapsed = ((Date.now() - lightState.startTime) / 1000).toFixed(1).replace(".", ",");

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="clinic-hud">
          <div class="hud-pill">Station: <strong>${lightState.nextIndex} / ${LIGHTPATH_STATIONS.length}</strong></div>
          <div class="hud-pill">Fehler: <strong>${lightState.mistakes}</strong></div>
          <div class="hud-pill">⏱️ <strong id="lightpath-timer" class="mono-readout">${elapsed} s</strong></div>
          <button class="btn btn-ghost btn-sm" id="lightpath-restart-inline">Neu starten</button>
        </div>

        <h3 style="margin: 12px 0 8px;">1. Weg des Lichts &amp; der Erregung (Reihenfolge):</h3>
        <div class="lightpath-slots">${slotsHtml}</div>

        <h3 style="margin: 16px 0 8px;">2. Tippe die nächste Station an:</h3>
        <div class="lightpath-bank">${tilesHtml}</div>
      </div>
    `;

    document.getElementById("lightpath-restart-inline").addEventListener("click", startLightPathGame);

    el.querySelectorAll(".light-tile:not(:disabled)").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!lightState.running) return;
        const clickedId = btn.getAttribute("data-light-id");
        const expected = LIGHTPATH_STATIONS[lightState.nextIndex];

        if (clickedId === expected.id) {
          lightState.nextIndex += 1;
          playSound(lightState.nextIndex === LIGHTPATH_STATIONS.length ? "fanfare" : "correct");
          if (lightState.nextIndex >= LIGHTPATH_STATIONS.length) {
            finishLightPathGame();
          } else {
            renderLightPathActiveScreen();
          }
        } else {
          lightState.mistakes += 1;
          playSound("wrong");
          btn.classList.add("is-wrong-shake");
          setTimeout(function () {
            btn.classList.remove("is-wrong-shake");
          }, 450);
          const errCounters = el.querySelectorAll(".clinic-hud .hud-pill strong");
          if (errCounters[1]) errCounters[1].textContent = lightState.mistakes;
        }
      });
    });
  }

  function finishLightPathGame() {
    if (lightState.timerId) {
      clearInterval(lightState.timerId);
      lightState.timerId = null;
    }
    lightState.running = false;

    const elapsedSec = (Date.now() - lightState.startTime) / 1000;
    const points = Math.max(100, Math.round(1200 - elapsedSec * 25 - lightState.mistakes * 120));
    const timeStr = elapsedSec.toFixed(1).replace(".", ",") + " s";
    const xpEarned = Math.min(120, Math.max(25, Math.round(points / 12)));

    const hs = recordHighscore(
      "lightpath",
      points,
      `${timeStr} · ${lightState.mistakes} Fehler`,
      elapsedSec
    );
    addXP(xpEarned);
    if (lightState.mistakes === 0) {
      unlockBadge("light_guide");
    }

    const el = document.getElementById("arcade-lightpath");
    if (!el) return;
    el.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${points}</strong>
          <span>Punkte</span>
        </div>
        <h2>${hs.isNewRecord ? "🏆 Neuer Sprint-Rekord!" : "Lichtweg komplett!"}</h2>
        <p class="section-lead" style="margin: 8px auto 16px;">
          Du hast den kompletten Weg von der Hornhaut bis ins Sehzentrum im Gehirn in <strong>${timeStr}</strong> gelöst!
        </p>
        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">⏱️ Zeit: <strong>${timeStr}</strong></div>
          <div class="rule-pill">❌ Fehler: <strong>${lightState.mistakes}</strong></div>
          <div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>
          ${hs.rank ? `<div class="rule-pill">🏅 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>
        <div class="preset-btns" style="justify-content:center; margin-top: 16px;">
          <button class="btn btn-primary btn-lg" id="lightpath-replay-btn">Schnellere Zeit versuchen!</button>
        </div>
      </div>
    `;

    document.getElementById("lightpath-replay-btn").addEventListener("click", startLightPathGame);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pauseClinicGame() {
    if (clinicState.timerId) {
      clearInterval(clinicState.timerId);
      clinicState.timerId = null;
    }
    if (clinicState.running) {
      clinicState.running = false;
      renderClinicStartScreen();
    }
  }

  function pauseLightPathGame() {
    if (lightState.timerId) {
      clearInterval(lightState.timerId);
      lightState.timerId = null;
    }
    if (lightState.running) {
      lightState.running = false;
      renderLightPathStartScreen();
    }
  }

  function pauseActiveGames() {
    pauseClinicGame();
    pauseLightPathGame();
  }

  return {
    init: init,
    addXP: addXP,
    recordStreak: recordStreak,
    unlockBadge: unlockBadge,
    checkProgressBadges: checkProgressBadges,
    recordHighscore: recordHighscore,
    fetchServerHighscores: fetchServerHighscores,
    setPlayerIdentity: setPlayerIdentity,
    getStatsSummary: getStatsSummary,
    getHighscores: function () { return data.highscores; },
    playSound: playSound,
    launchConfetti: launchConfetti,
    showToast: showToast,
    renderArcadeHub: renderArcadeHub,
    pauseActiveGames: pauseActiveGames,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser
  };
})();
