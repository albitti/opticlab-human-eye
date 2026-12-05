/* ==========================================================================
   OpticLab — Main Application Controller, Progress Store & Study Sheet
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Progress = (function () {
  const KEY = "opticlab_grade8_progress_v1";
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
      // Ignore storage errors (e.g. strict privacy modes)
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage errors
    }
  }

  function markPartExplored(id) {
    if (data.exploredParts.indexOf(id) === -1) {
      data.exploredParts.push(id);
      save();
    }
  }

  function markLabTried(id) {
    if (data.labsTried.indexOf(id) === -1) {
      data.labsTried.push(id);
      save();
    }
  }

  function markExperimentTried(id) {
    if (data.experimentsTried.indexOf(id) === -1) {
      data.experimentsTried.push(id);
      save();
    }
  }

  function markChallengeCompleted() {
    data.challengeCompleted = true;
    save();
  }

  function saveQuizScore(score) {
    if (data.bestQuizScore === null || score > data.bestQuizScore) {
      data.bestQuizScore = score;
      save();
    }
  }

  function getOverallPercent() {
    // Weighted Grade 8 mastery calculation:
    // 35% Anatomy exploration (13 parts)
    // 20% Optics labs (3 labs)
    // 15% Hands-on experiments (2 experiments)
    // 30% Quiz score (12 questions)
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
    getExperimentsTried: function () { return new Set(data.experimentsTried); },
    getBestQuizScore: function () { return data.bestQuizScore; },
    markPartExplored: markPartExplored,
    markLabTried: markLabTried,
    markExperimentTried: markExperimentTried,
    markChallengeCompleted: markChallengeCompleted,
    saveQuizScore: saveQuizScore,
    getOverallPercent: getOverallPercent
  };
})();

(function () {
  function updateProgressUI() {
    const pct = window.OpticLab.Progress.getOverallPercent();
    const textEl = document.getElementById("overall-progress-text");
    const arcEl = document.getElementById("progress-ring-arc");

    if (textEl) textEl.textContent = pct + "%";
    if (arcEl) {
      const circumference = 2 * Math.PI * 14; // ~87.96
      arcEl.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(2);
    }
  }

  function initTabs() {
    const navBtns = document.querySelectorAll(".nav-btn[data-tab]");
    const panels = document.querySelectorAll(".tab-panel");

    navBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-tab");

        navBtns.forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          if (active) b.setAttribute("aria-current", "page");
          else b.removeAttribute("aria-current");
        });

        panels.forEach(function (panel) {
          panel.classList.toggle("is-active", panel.id === "tab-" + target);
        });

        if (target === "labs") {
          window.OpticLab.Progress.markLabTried("accommodation");
          updateProgressUI();
          window.OpticLab.Labs.drawAccommodation();
          window.OpticLab.Labs.drawPupil();
          window.OpticLab.Labs.drawDefects();
        }
      });
    });
  }

  function initStudySheet() {
    const tablesContainer = document.getElementById("comparison-tables-container");
    const glossaryGrid = document.getElementById("glossary-grid");
    const searchInput = document.getElementById("glossary-search");
    const printBtn = document.getElementById("print-study-btn");

    // Render comparison tables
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

    // Render searchable glossary
    function renderGlossary(query) {
      const q = (query || "").trim().toLowerCase();
      const filtered = window.OpticLab.DATA.parts.filter(function (p) {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.shortRole.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.analogy.toLowerCase().includes(q)
        );
      });

      if (filtered.length === 0) {
        glossaryGrid.innerHTML = `<p class="muted-note">No matching eye biology terms found for "${query}".</p>`;
        return;
      }

      glossaryGrid.innerHTML = filtered.map(function (p) {
        return `
          <article class="card glossary-card">
            <div class="glossary-card-top">
              <h3>${p.name}</h3>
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
    window.OpticLab.Anatomy.init(callbacks);
    window.OpticLab.Labs.init(callbacks);
    window.OpticLab.Experiments.init(callbacks);
    window.OpticLab.Quiz.init(callbacks);

    updateProgressUI();
  });
})();
