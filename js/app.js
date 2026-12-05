/* ==========================================================================
   SehLabor — Hauptsteuerung, Lernstand & Lernübersicht (100 % Deutsch)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Progress = (function () {
  const KEY = "sehlabor_klasse8_lernstand_v1";
  let data = {
    exploredParts: ["cornea"],
    labsTried: [],
    experimentsTried: [],
    challengeCompleted: false,
    bestQuizScore: null
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          data = Object.assign({}, data, parsed);
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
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

  function getOverallPercent() {
    const totalParts = window.OpticLab.DATA.parts.length;
    const totalQuiz = window.OpticLab.DATA.quiz.length;

    const anatomyPct = Math.min(1, data.exploredParts.length / totalParts) * 35;
    const labsPct = Math.min(1, data.labsTried.length / 3) * 20;
    const expPct = Math.min(1, data.experimentsTried.length / 2) * 15;
    const quizPct = data.bestQuizScore !== null ? (data.bestQuizScore / totalQuiz) * 30 : 0;

    return Math.round(anatomyPct + labsPct + expPct + quizPct);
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
    markPartExplored: markPartExplored,
    markLabTried: markLabTried,
    markExperimentTried: markExperimentTried,
    markChallengeCompleted: markChallengeCompleted,
    saveQuizScore: saveQuizScore,
    getOverallPercent: getOverallPercent
  };
})();

(function () {
  const TAB_ORDER = ["lobby", "explore", "labs", "experiments", "quiz", "escape", "finaltest", "arcade", "study", "teacher"];
  const TAB_TITLES = {
    lobby: "📍 LOBBY",
    explore: "👁️ BAU DES AUGES",
    labs: "🔬 OPTIK-VERSUCHE",
    experiments: "⚡ SELBSTVERSUCHE",
    quiz: "📝 WISSENSTEST",
    escape: "🔐 ESCAPE ROOM",
    finaltest: "🎓 ABSCHLUSSTEST",
    arcade: "🏆 SPIELE & REKORDE",
    study: "📚 LERNÜBERSICHT",
    teacher: "📊 LEHRER-STATISTIK"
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
    el.innerHTML = '<div class="tab-fx-wipe"></div><div class="tab-fx-stamp" id="tab-fx-stamp"></div>';
    document.body.appendChild(el);
    return el;
  }

  function triggerTabTransitionFx(target, isForward) {
    const fxEl = ensureTransitionOverlay();
    const stampEl = document.getElementById("tab-fx-stamp");
    if (stampEl) {
      stampEl.textContent = TAB_TITLES[target] || target.toUpperCase();
    }
    fxEl.classList.remove("is-running", "dir-forward", "dir-backward");
    void fxEl.offsetWidth;
    fxEl.classList.add("is-running", isForward ? "dir-forward" : "dir-backward");

    if (fxTimeoutId !== null) clearTimeout(fxTimeoutId);
    fxTimeoutId = setTimeout(function () {
      fxEl.classList.remove("is-running", "dir-forward", "dir-backward");
      fxTimeoutId = null;
    }, 460);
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
  }

  function switchTab(target) {
    const navBtns = document.querySelectorAll(".nav-btn[data-tab]");
    const panels = document.querySelectorAll(".tab-panel");
    const prevTab = currentActiveTab;
    const oldIdx = TAB_ORDER.indexOf(prevTab);
    const newIdx = TAB_ORDER.indexOf(target);
    const isForward = newIdx === -1 || oldIdx === -1 ? true : newIdx >= oldIdx;
    currentActiveTab = target;

    navBtns.forEach(function (b) {
      const active = b.getAttribute("data-tab") === target;
      b.classList.toggle("is-active", active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });

    panels.forEach(function (panel) {
      const isTarget = panel.id === "tab-" + target;
      panel.classList.remove("enter-forward", "enter-backward");
      if (isTarget) {
        panel.classList.remove("is-active");
        void panel.offsetWidth;
        panel.classList.add("is-active", isForward ? "enter-forward" : "enter-backward");
      } else {
        panel.classList.remove("is-active");
      }
    });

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

    if (target === "labs") {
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
      window.OpticLab.Game.fetchServerHighscores(true);
    } else if (target === "finaltest" && window.OpticLab.FinalTest) {
      window.OpticLab.FinalTest.render();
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
        glossaryGrid.innerHTML = `<p class="muted-note">Keine passenden Fachbegriffe für „${query}“ gefunden.</p>`;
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
    if (window.OpticLab.Lobby) {
      window.OpticLab.Lobby.init();
    }
    if (window.OpticLab.FinalTest) {
      window.OpticLab.FinalTest.init();
    }
    if (window.OpticLab.EasterEgg) {
      window.OpticLab.EasterEgg.init();
    }
    if (window.OpticLab.Media) {
      window.OpticLab.Media.init();
    }

    const playerChip = document.getElementById("header-player-chip");
    if (playerChip) {
      playerChip.addEventListener("click", function () { switchTab("lobby"); });
    }
    const footerTeacherLink = document.getElementById("footer-teacher-link");
    if (footerTeacherLink) {
      footerTeacherLink.addEventListener("click", function () { switchTab("teacher"); });
    }

    updateProgressUI();
  });
})();
