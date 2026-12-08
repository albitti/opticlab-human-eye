/* ==========================================================================
   SehLabor — Hauptsteuerung, Lernstand & Lernübersicht (100 % Deutsch)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Progress = (function () {
  function storageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_klasse8_lernstand_v1__" + uid;
  }

  function createFreshData() {
    return {
      exploredParts: [],
      labsTried: [],
      experimentsTried: [],
      challengeCompleted: false,
      bestQuizScore: null
    };
  }

  let data = createFreshData();

  function load() {
    data = createFreshData();
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          data = Object.assign(createFreshData(), parsed);
          if (!Array.isArray(data.exploredParts)) data.exploredParts = [];
          if (!Array.isArray(data.labsTried)) data.labsTried = [];
          if (!Array.isArray(data.experimentsTried)) data.experimentsTried = [];
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(data));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function resetForUser() {
    try {
      localStorage.removeItem(storageKey());
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
    data = createFreshData();
    save();
    notifySync();
  }

  function notifySync() {
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }
  }

  function markPartExplored(id) {
    if (data.exploredParts.indexOf(id) === -1) {
      data.exploredParts.push(id);
      save();
      notifySync();
    }
  }

  function markLabTried(id) {
    if (data.labsTried.indexOf(id) === -1) {
      data.labsTried.push(id);
      save();
      notifySync();
    }
  }

  function markExperimentTried(id) {
    if (data.experimentsTried.indexOf(id) === -1) {
      data.experimentsTried.push(id);
      save();
      notifySync();
    }
  }

  function markChallengeCompleted() {
    data.challengeCompleted = true;
    save();
    notifySync();
  }

  function saveQuizScore(score) {
    if (data.bestQuizScore === null || score > data.bestQuizScore) {
      data.bestQuizScore = score;
      save();
      notifySync();
    }
  }

  function computeFullBreakdown(explicitStudentId) {
    const totalParts = window.OpticLab.DATA && window.OpticLab.DATA.parts ? window.OpticLab.DATA.parts.length : 13;
    const totalQuiz = window.OpticLab.DATA && window.OpticLab.DATA.quiz ? window.OpticLab.DATA.quiz.length : 12;

    const game = window.OpticLab.Game && window.OpticLab.Game.getStatsSummary
      ? window.OpticLab.Game.getStatsSummary()
      : { xp: 0, rank: "Augen-Neuling", badgesCount: 0 };

    const esc = window.OpticLab.EscapeRoom && window.OpticLab.EscapeRoom.getProgressSummary
      ? window.OpticLab.EscapeRoom.getProgressSummary()
      : { stationsSolved: 0, completed: false };

    const ft = window.OpticLab.FinalTest && window.OpticLab.FinalTest.getResultSummary
      ? window.OpticLab.FinalTest.getResultSummary(explicitStudentId)
      : null;

    const exploredCount = data.exploredParts.length;
    const labsCount = data.labsTried.length;
    const expCount = data.experimentsTried.length;
    const challengeCompleted = Boolean(data.challengeCompleted);
    const bestQuizScore = data.bestQuizScore;

    const anatomyPct = Math.round(
      Math.min(1, exploredCount / totalParts) * 75 + (challengeCompleted ? 25 : 0)
    );
    const labsExpPct = Math.round(
      Math.min(1, labsCount / 4) * 60 + Math.min(1, expCount / 4) * 40
    );
    const quizPct = bestQuizScore !== null
      ? Math.round(Math.min(1, bestQuizScore / totalQuiz) * 100)
      : 0;
    const escapePct = esc.completed
      ? 100
      : Math.round(Math.min(1, (esc.stationsSolved || 0) / 5) * 80);
    const finalTestPct = ft && ft.completed
      ? Math.max(0, Math.min(100, Math.round(Number(ft.percent) || 0)))
      : 0;
    const arcadePct = Math.min(
      100,
      Math.round(Math.min(1, (game.badgesCount || 0) / 10) * 60 + Math.min(1, (game.xp || 0) / 600) * 40)
    );

    const percentScore = Math.round(
      anatomyPct * 0.15 +
      labsExpPct * 0.15 +
      quizPct * 0.20 +
      escapePct * 0.20 +
      finalTestPct * 0.20 +
      arcadePct * 0.10
    );

    return {
      percentScore: percentScore,
      anatomyPct: anatomyPct,
      labsExpPct: labsExpPct,
      quizPct: quizPct,
      escapePct: escapePct,
      finalTestPct: finalTestPct,
      arcadePct: arcadePct,
      exploredCount: exploredCount,
      challengeCompleted: challengeCompleted,
      labsCount: labsCount,
      expCount: expCount,
      bestQuizScore: bestQuizScore,
      escapeStations: esc.stationsSolved || 0,
      escapeCompleted: Boolean(esc.completed),
      badgesCount: game.badgesCount || 0,
      xp: game.xp || 0,
      rank: game.rank || "Augen-Neuling",
      finalTest: ft
    };
  }

  function getOverallPercent() {
    return computeFullBreakdown().percentScore;
  }

  load();

  return {
    getExploredParts: function () { return new Set(data.exploredParts); },
    getLabsCount: function () { return data.labsTried.length; },
    getExperimentsTried: function () { return new Set(data.experimentsTried); },
    getBestQuizScore: function () { return data.bestQuizScore; },
    getProgressSnapshot: function () {
      return {
        exploredCount: data.exploredParts.length,
        labsCount: data.labsTried.length,
        expCount: data.experimentsTried.length,
        challengeCompleted: Boolean(data.challengeCompleted),
        bestQuizScore: data.bestQuizScore
      };
    },
    computeFullBreakdown: computeFullBreakdown,
    markPartExplored: markPartExplored,
    markLabTried: markLabTried,
    markExperimentTried: markExperimentTried,
    markChallengeCompleted: markChallengeCompleted,
    saveQuizScore: saveQuizScore,
    getOverallPercent: getOverallPercent,
    reloadForUser: load,
    resetForUser: resetForUser
  };
})();

(function () {
  const TAB_ORDER = ["lobby", "explore", "labs", "experiments", "quiz", "escape", "finaltest", "arcade", "records", "study", "teacher"];
  const TAB_TITLES = {
    lobby: "📍 LOBBY",
    explore: "👁️ AUGE & OHR",
    labs: "🔬 OPTIK-VERSUCHE",
    experiments: "⚡ SELBSTVERSUCHE",
    quiz: "📝 WISSENSTEST",
    escape: "🔐 ESCAPE ROOM",
    finaltest: "🎓 ABSCHLUSSTEST",
    arcade: "🎮 SPIELE",
    records: "🏆 REKORDE & BESTENLISTEN",
    study: "📚 LERNÜBERSICHT",
    teacher: "📊 LEHRER-STATISTIK"
  };

  const TAB_FX_MODE = {
    lobby: "fx-blink",
    explore: "fx-blink",
    labs: "fx-focus",
    experiments: "fx-focus",
    quiz: "fx-focus",
    escape: "fx-aperture",
    finaltest: "fx-focus",
    arcade: "fx-aperture",
    records: "fx-aperture",
    study: "fx-blink",
    teacher: "fx-blink"
  };

  let currentActiveTab = "lobby";
  let fxTimeoutId = null;

  function ensureTransitionOverlay() {
    let el = document.getElementById("tab-transition-fx");
    if (el) return el;
    el = document.createElement("div");
    el.id = "tab-transition-fx";
    el.className = "tab-transition-fx no-print";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<div class="tab-fx-lid tab-fx-lid-top"></div>' +
      '<div class="tab-fx-lid tab-fx-lid-bottom"></div>' +
      '<div class="tab-fx-aperture"></div>' +
      '<div class="tab-fx-iris"></div>' +
      '<div class="tab-fx-stamp" id="tab-fx-stamp"></div>';
    document.body.appendChild(el);
    return el;
  }

  function getFxModeForTab(target) {
    return TAB_FX_MODE[target] || "fx-blink";
  }

  function triggerTabTransitionFx(target, isForward) {
    const fxEl = ensureTransitionOverlay();
    const stampEl = document.getElementById("tab-fx-stamp");
    const mode = getFxModeForTab(target);
    if (stampEl) {
      stampEl.textContent = TAB_TITLES[target] || target.toUpperCase();
    }
    fxEl.classList.remove("is-running", "dir-forward", "dir-backward", "fx-blink", "fx-focus", "fx-aperture");
    void fxEl.offsetWidth;
    fxEl.classList.add("is-running", mode, isForward ? "dir-forward" : "dir-backward");

    if (fxTimeoutId !== null) clearTimeout(fxTimeoutId);
    fxTimeoutId = setTimeout(function () {
      fxEl.classList.remove("is-running", "dir-forward", "dir-backward", "fx-blink", "fx-focus", "fx-aperture");
      fxTimeoutId = null;
    }, 960);
  }

  function updateProgressUI() {
    const pct = window.OpticLab.Progress.getOverallPercent();
    const textEl = document.getElementById("overall-progress-text");
    const arcEl = document.getElementById("progress-ring-arc");

    if (textEl) textEl.textContent = pct + " %";
    if (arcEl) {
      const circumference = 2 * Math.PI * 14;
      arcEl.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(2);
    }
    if (currentActiveTab === "lobby" && window.OpticLab.Lobby && window.OpticLab.Lobby.updateLiveProgressDisplays) {
      window.OpticLab.Lobby.updateLiveProgressDisplays();
    }
  }

  window.OpticLab.updateProgressUI = updateProgressUI;

  function switchTab(target) {
    if (window.OpticLab.Speech && window.OpticLab.Speech.stop) {
      window.OpticLab.Speech.stop();
    }
    if (target !== "explore" && window.OpticLab.Anatomy && window.OpticLab.Anatomy.exitFullscreen) {
      window.OpticLab.Anatomy.exitFullscreen();
    }
    if (target !== "escape" && window.OpticLab.EscapeRoom && window.OpticLab.EscapeRoom.exitSearchFullscreen) {
      window.OpticLab.EscapeRoom.exitSearchFullscreen();
    }
    const navBtns = document.querySelectorAll(".nav-btn[data-tab]");
    const panels = document.querySelectorAll(".tab-panel");
    const prevTab = currentActiveTab;
    const oldIdx = TAB_ORDER.indexOf(prevTab);
    const newIdx = TAB_ORDER.indexOf(target);
    const isForward = newIdx === -1 || oldIdx === -1 ? true : newIdx >= oldIdx;
    const fxMode = getFxModeForTab(target);
    const panelModeClass = "panel-" + fxMode;
    currentActiveTab = target;

    navBtns.forEach(function (b) {
      const active = b.getAttribute("data-tab") === target;
      b.classList.toggle("is-active", active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });

    const xpPill = document.getElementById("xp-rank-pill");
    if (xpPill) {
      const recordsActive = target === "records";
      xpPill.classList.toggle("is-active", recordsActive);
      if (recordsActive) xpPill.setAttribute("aria-current", "page");
      else xpPill.removeAttribute("aria-current");
    }

    const lockedView = document.getElementById("tab-locked-view");
    const lockedTitle = document.getElementById("tab-locked-title");
    const tabLocked = Boolean(
      window.OpticLab.Lobby &&
      typeof window.OpticLab.Lobby.isTabLocked === "function" &&
      window.OpticLab.Lobby.isTabLocked(target)
    );

    if (tabLocked && lockedView) {
      panels.forEach(function (panel) {
        panel.classList.remove("is-active");
      });
      const labelMap = { arcade: "Spiele", finaltest: "Abschlusstest", escape: "Escape Room" };
      if (lockedTitle) {
        lockedTitle.textContent = "🔒 „" + (labelMap[target] || target) + "“ ist gerade pausiert";
      }
      lockedView.hidden = false;
    } else {
      if (lockedView) lockedView.hidden = true;
      panels.forEach(function (panel) {
        const isTarget = panel.id === "tab-" + target;
        panel.classList.remove("enter-forward", "enter-backward", "panel-fx-blink", "panel-fx-focus", "panel-fx-aperture");
        if (isTarget) {
          panel.classList.remove("is-active");
          void panel.offsetWidth;
          panel.classList.add("is-active", panelModeClass, isForward ? "enter-forward" : "enter-backward");
        } else {
          panel.classList.remove("is-active");
        }
      });
    }

    if (target !== prevTab) {
      triggerTabTransitionFx(target, isForward);
      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound("tick");
      }
    }

    if (window.scrollY > 40) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (window.OpticLab.Lobby) {
      window.OpticLab.Lobby.setActiveTab(target);
      if (target === "lobby") {
        window.OpticLab.Lobby.renderLobby();
      } else if (target === "teacher") {
        window.OpticLab.Lobby.renderTeacherView();
      }
    }

    if (target === "explore" && window.OpticLab.Anatomy && window.OpticLab.Anatomy.markActivePartViewed) {
      window.OpticLab.Anatomy.markActivePartViewed();
      updateProgressUI();
    } else if (target === "labs") {
      window.OpticLab.Progress.markLabTried("accommodation");
      if (window.OpticLab.Game) {
        window.OpticLab.Game.addXP(25, "lab_accommodation");
        window.OpticLab.Game.checkProgressBadges();
      }
      updateProgressUI();
      window.OpticLab.Labs.drawAccommodation();
      window.OpticLab.Labs.drawPupil();
      window.OpticLab.Labs.drawDefects();
    } else if (target === "arcade" && window.OpticLab.Game) {
      window.OpticLab.Game.renderArcadeHub();
    } else if (target === "records" && window.OpticLab.Game) {
      window.OpticLab.Game.renderArcadeHub();
      window.OpticLab.Game.fetchServerHighscores(true);
    } else if (target === "quiz" && prevTab !== "quiz" && window.OpticLab.Quiz && window.OpticLab.Quiz.onTabVisit) {
      window.OpticLab.Quiz.onTabVisit();
    } else if (target === "finaltest" && window.OpticLab.FinalTest) {
      window.OpticLab.FinalTest.render();
    }

    if (target !== "arcade" && window.OpticLab.JumpNRun && window.OpticLab.JumpNRun.pauseIfRunning) {
      window.OpticLab.JumpNRun.pauseIfRunning();
    }
    if (target !== "arcade" && window.OpticLab.Game && window.OpticLab.Game.pauseActiveGames) {
      window.OpticLab.Game.pauseActiveGames();
    }
    if (target !== "arcade" && window.OpticLab.Minigames && window.OpticLab.Minigames.pauseAll) {
      window.OpticLab.Minigames.pauseAll();
    }
    if (target !== "experiments" && window.OpticLab.Experiments && window.OpticLab.Experiments.pauseAll) {
      window.OpticLab.Experiments.pauseAll();
    }

    if (target !== "explore" && window.OpticLab.Eye3D && window.OpticLab.Eye3D.stopLoop) {
      window.OpticLab.Eye3D.stopLoop();
    }

    if (window.OpticLab.Media && window.OpticLab.Media.setActiveTab) {
      window.OpticLab.Media.setActiveTab(target);
    }
  }

  function initTabs() {
    window.OpticLab.switchTab = switchTab;
    document.querySelectorAll(".nav-btn[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });
  }

  function initStudySheet() {
    const tablesContainer = document.getElementById("comparison-tables-container");
    const glossaryGrid = document.getElementById("glossary-grid");
    const searchInput = document.getElementById("glossary-search");
    const printBtn = document.getElementById("print-study-btn");

    let tablesHtml = "";
    window.OpticLab.DATA.comparisons.forEach(function (comp) {
      let headersHtml = comp.headers.map(function (h) { return `<th>${h}</th>`; }).join("");
      let rowsHtml = comp.rows.map(function (row) {
        return `<tr>${row.map(function (cell, i) {
          return i === 0 ? `<td><strong>${cell}</strong></td>` : `<td>${cell}</td>`;
        }).join("")}</tr>`;
      }).join("");

      tablesHtml += `
        <div class="card table-card">
          <h3>${comp.title}</h3>
          <table class="study-table">
            <thead><tr>${headersHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
    });
    tablesContainer.innerHTML = tablesHtml;

    function renderGlossary(query) {
      const q = (query || "").trim().toLowerCase();
      const filtered = window.OpticLab.DATA.parts.filter(function (p) {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.latin && p.latin.toLowerCase().includes(q)) ||
          p.shortRole.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.analogy.toLowerCase().includes(q)
        );
      });

      if (filtered.length === 0) {
        const safeQ = String(query || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
        glossaryGrid.innerHTML = `<p class="muted-note">Keine passenden Fachbegriffe für „${safeQ}“ gefunden.</p>`;
        return;
      }

      glossaryGrid.innerHTML = filtered.map(function (p) {
        return `
          <article class="card glossary-card">
            <div class="glossary-card-top">
              <div>
                <h3>${p.name}</h3>
                <span class="muted-note">Fachbegriff: <em>${p.latin}</em></span>
              </div>
              <span class="detail-cat-pill cat-${p.category}">${p.categoryLabel}</span>
            </div>
            <p>${p.description}</p>
            <div class="glossary-analogy">📷 ${p.analogy}</div>
          </article>
        `;
      }).join("");
    }

    searchInput.addEventListener("input", function () {
      renderGlossary(searchInput.value);
    });

    printBtn.addEventListener("click", function () {
      window.print();
    });

    renderGlossary("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTabs();
    initStudySheet();

    const callbacks = { onProgressUpdate: updateProgressUI };
    if (window.OpticLab.Game) {
      window.OpticLab.Game.init();
    }
    window.OpticLab.Anatomy.init(callbacks);
    window.OpticLab.Labs.init(callbacks);
    window.OpticLab.Experiments.init(callbacks);
    window.OpticLab.Quiz.init(callbacks);
    if (window.OpticLab.EscapeRoom) {
      window.OpticLab.EscapeRoom.init();
    }
    if (window.OpticLab.FinalTest) {
      window.OpticLab.FinalTest.init();
    }
    if (window.OpticLab.JumpNRun) {
      window.OpticLab.JumpNRun.init();
    }
    if (window.OpticLab.Minigames) {
      window.OpticLab.Minigames.init();
    }
    if (window.OpticLab.EasterEgg) {
      window.OpticLab.EasterEgg.init();
    }
    if (window.OpticLab.Lobby) {
      window.OpticLab.Lobby.init();
    }
    if (window.OpticLab.Media) {
      window.OpticLab.Media.init();
    }
    if (window.OpticLab.Speech) {
      window.OpticLab.Speech.init();
    }
    if (window.OpticLab.Ear) {
      window.OpticLab.Ear.init();
    }
    if (window.OpticLab.Flashcards) {
      window.OpticLab.Flashcards.init();
    }

    const playerChip = document.getElementById("header-player-chip");
    if (playerChip) {
      playerChip.addEventListener("click", function () { switchTab("lobby"); });
    }
    const brandHomeLink = document.getElementById("header-brand-home");
    if (brandHomeLink) {
      brandHomeLink.addEventListener("click", function (ev) {
        ev.preventDefault();
        switchTab("lobby");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
    const footerTeacherLink = document.getElementById("footer-teacher-link");
    if (footerTeacherLink) {
      footerTeacherLink.addEventListener("click", function () { switchTab("teacher"); });
    }

    function reloadAllUserState() {
      if (window.OpticLab.Progress && window.OpticLab.Progress.reloadForUser) {
        window.OpticLab.Progress.reloadForUser();
      }
      if (window.OpticLab.Game && window.OpticLab.Game.reloadForUser) {
        window.OpticLab.Game.reloadForUser();
      }
      if (window.OpticLab.EscapeRoom && window.OpticLab.EscapeRoom.reloadForUser) {
        window.OpticLab.EscapeRoom.reloadForUser();
      }
      if (window.OpticLab.EasterEgg && window.OpticLab.EasterEgg.reloadForUser) {
        window.OpticLab.EasterEgg.reloadForUser();
      }
      if (window.OpticLab.FinalTest && window.OpticLab.FinalTest.reloadForUser) {
        window.OpticLab.FinalTest.reloadForUser();
      }
      if (window.OpticLab.JumpNRun && window.OpticLab.JumpNRun.reloadForUser) {
        window.OpticLab.JumpNRun.reloadForUser();
      }
      if (window.OpticLab.Minigames && window.OpticLab.Minigames.reloadForUser) {
        window.OpticLab.Minigames.reloadForUser();
      }
      if (window.OpticLab.Anatomy && window.OpticLab.Anatomy.refreshUI) {
        window.OpticLab.Anatomy.refreshUI();
      }
      if (window.OpticLab.Ear && window.OpticLab.Ear.reloadForUser) {
        window.OpticLab.Ear.reloadForUser();
      }
      if (window.OpticLab.Flashcards && window.OpticLab.Flashcards.reloadForUser) {
        window.OpticLab.Flashcards.reloadForUser();
      }
      if (window.OpticLab.Experiments && window.OpticLab.Experiments.refreshUI) {
        window.OpticLab.Experiments.refreshUI();
      }
      if (window.OpticLab.Quiz && window.OpticLab.Quiz.reloadForUser) {
        window.OpticLab.Quiz.reloadForUser();
      } else if (window.OpticLab.Quiz && window.OpticLab.Quiz.refreshBestBadge) {
        window.OpticLab.Quiz.refreshBestBadge();
      }
      updateProgressUI();
    }

    function resetCurrentUserProgress(skipServerSync) {
      if (window.OpticLab.Progress && window.OpticLab.Progress.resetForUser) {
        window.OpticLab.Progress.resetForUser();
      }
      if (window.OpticLab.Game && window.OpticLab.Game.resetForUser) {
        window.OpticLab.Game.resetForUser();
      }
      if (window.OpticLab.EscapeRoom && window.OpticLab.EscapeRoom.resetForUser) {
        window.OpticLab.EscapeRoom.resetForUser();
      }
      if (window.OpticLab.EasterEgg && window.OpticLab.EasterEgg.resetForUser) {
        window.OpticLab.EasterEgg.resetForUser();
      }
      if (window.OpticLab.FinalTest && window.OpticLab.FinalTest.resetForUser) {
        window.OpticLab.FinalTest.resetForUser();
      }
      if (window.OpticLab.JumpNRun && window.OpticLab.JumpNRun.resetForUser) {
        window.OpticLab.JumpNRun.resetForUser();
      }
      if (window.OpticLab.Minigames && window.OpticLab.Minigames.reloadForUser) {
        window.OpticLab.Minigames.reloadForUser();
      }
      if (window.OpticLab.Lobby && window.OpticLab.Lobby.resetActiveSessionProgress) {
        window.OpticLab.Lobby.resetActiveSessionProgress();
      }
      if (window.OpticLab.Anatomy && window.OpticLab.Anatomy.refreshUI) {
        window.OpticLab.Anatomy.refreshUI();
      }
      if (window.OpticLab.Ear && window.OpticLab.Ear.resetForUser) {
        window.OpticLab.Ear.resetForUser();
      }
      if (window.OpticLab.Flashcards && window.OpticLab.Flashcards.resetForUser) {
        window.OpticLab.Flashcards.resetForUser();
      }
      if (window.OpticLab.Experiments && window.OpticLab.Experiments.refreshUI) {
        window.OpticLab.Experiments.refreshUI();
      }
      if (window.OpticLab.Quiz && window.OpticLab.Quiz.resetForUser) {
        window.OpticLab.Quiz.resetForUser();
      } else if (window.OpticLab.Quiz && window.OpticLab.Quiz.refreshBestBadge) {
        window.OpticLab.Quiz.refreshBestBadge();
      }
      updateProgressUI();
      if (window.OpticLab.Lobby) {
        window.OpticLab.Lobby.renderLobby();
        if (!skipServerSync && window.OpticLab.Lobby.syncNow) window.OpticLab.Lobby.syncNow(true);
      }
    }

    window.OpticLab.reloadAllUserState = reloadAllUserState;
    window.OpticLab.resetCurrentUserProgress = resetCurrentUserProgress;

    const resetBtn = document.getElementById("arcade-reset-progress-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        const stu =
          window.OpticLab.Lobby && window.OpticLab.Lobby.getCurrentStudent
            ? window.OpticLab.Lobby.getCurrentStudent()
            : { name: "", loggedIn: false };
        const userLabel = stu.loggedIn && stu.name ? stu.name : "Gast";
        const confirmed = window.confirm(
          "Möchtest du wirklich alle persönlichen Fortschrittszähler für „" +
            userLabel +
            "“ (Lernstand %, EP, Abzeichen, Wissenstest, Escape Room, Abschlusstest & Suchspiel) auf 0 zurücksetzen?"
        );
        if (!confirmed) return;

        resetCurrentUserProgress();
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("tick");
          window.OpticLab.Game.showToast(
            "🔄",
            "Fortschritt zurückgesetzt",
            "Alle persönlichen Zähler für " + userLabel + " stehen wieder auf 0."
          );
        }
      });
    }

    updateProgressUI();

    const beamerBtn = document.getElementById("beamer-mode-btn");
    const beamerExitBtn = document.getElementById("beamer-exit-btn");
    const beamerBar = document.getElementById("beamer-bar");

    function setBeamerMode(active) {
      const on = Boolean(active);
      if (document.body) {
        document.body.classList.toggle("is-beamer-mode", on);
      }
      if (beamerBar) {
        beamerBar.hidden = !on;
      }
      if (beamerBtn) {
        beamerBtn.classList.toggle("is-active", on);
        beamerBtn.setAttribute("aria-pressed", on ? "true" : "false");
      }
      try {
        sessionStorage.setItem("sehlabor_beamer_mode", on ? "1" : "0");
      } catch (e) {}
    }

    function toggleBeamerMode() {
      const isOn = Boolean(document.body && document.body.classList.contains("is-beamer-mode"));
      setBeamerMode(!isOn);
    }

    window.OpticLab.setBeamerMode = setBeamerMode;
    window.OpticLab.toggleBeamerMode = toggleBeamerMode;

    if (beamerBtn) {
      beamerBtn.addEventListener("click", toggleBeamerMode);
    }
    if (beamerExitBtn) {
      beamerExitBtn.addEventListener("click", function () { setBeamerMode(false); });
    }
    document.addEventListener("keydown", function (e) {
      if (
        e.key === "Escape" &&
        document.body &&
        document.body.classList.contains("is-beamer-mode") &&
        !document.body.classList.contains("explore-fs-open") &&
        !document.body.classList.contains("escape-search-fs-open")
      ) {
        setBeamerMode(false);
      }
    });
    try {
      if (sessionStorage.getItem("sehlabor_beamer_mode") === "1") {
        setBeamerMode(true);
      }
    } catch (e) {}

    const lockedHomeBtn = document.getElementById("tab-locked-home-btn");
    if (lockedHomeBtn) {
      lockedHomeBtn.addEventListener("click", function () { switchTab("lobby"); });
    }
    const lockedRecheckBtn = document.getElementById("tab-locked-recheck-btn");
    if (lockedRecheckBtn) {
      lockedRecheckBtn.addEventListener("click", function () {
        if (window.OpticLab.Lobby && window.OpticLab.Lobby.fetchClassLocks) {
          window.OpticLab.Lobby.fetchClassLocks().then(function () {
            switchTab(currentActiveTab);
          });
        } else {
          switchTab(currentActiveTab);
        }
      });
    }

    const offlineBanner = document.getElementById("offline-status-banner");
    function updateOfflineBanner() {
      if (!offlineBanner) return;
      offlineBanner.hidden = navigator.onLine !== false;
    }
    updateOfflineBanner();
    window.addEventListener("offline", updateOfflineBanner);
    window.addEventListener("online", function () {
      updateOfflineBanner();
      if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
        window.OpticLab.Lobby.scheduleSync();
      }
    });

    if (
      "serviceWorker" in navigator &&
      (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
    ) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {
          // Service Worker optional
        });
      });
    }
  });
})();
