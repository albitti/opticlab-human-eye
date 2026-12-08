/* ==========================================================================
   SehLabor — Interaktiver Augenbau & Zuordnungs-Übung (100 % Deutsch)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Anatomy = (function () {
  const LAYOUT = {
    "cornea":        { pin: [168, 172], box: [12, 82, 76],   short: "Hornhaut" },
    "aqueous-humor": { pin: [176, 200], box: [12, 134, 110], short: "Kammerwasser" },
    "pupil":         { pin: [195, 210], box: [12, 198, 66],  short: "Pupille" },
    "lens":          { pin: [232, 224], box: [12, 264, 88],  short: "Augenlinse" },
    "iris":          { pin: [196, 160], box: [68, 30, 118],  short: "Regenbogenhaut" },
    "ciliary-body":  { pin: [225, 138], box: [194, 10, 166], short: "Ziliarmuskel & Bänder" },
    "sclera":        { pin: [364, 67],  box: [386, 10, 82],  short: "Lederhaut" },
    "choroid":       { pin: [424, 105], box: [508, 38, 78],  short: "Aderhaut" },
    "retina":        { pin: [449, 150], box: [528, 102, 78], short: "Netzhaut" },
    "fovea":         { pin: [471, 210], box: [524, 174, 100], short: "Gelber Fleck" },
    "optic-nerve":   { pin: [550, 275], box: [540, 226, 76], short: "Sehnerv" },
    "blind-spot":    { pin: [456, 268], box: [522, 336, 108], short: "Blinder Fleck" },
    "vitreous-humor":{ pin: [348, 268], box: [294, 380, 92], short: "Glaskörper" }
  };

  let state = {
    mode: "explore",
    selectedId: "cornea",
    filter: "all",
    showLabels: true,
    isFullscreen: false,
    challenge: {
      queue: [],
      currentId: null,
      score: 0,
      points: 0,
      streak: 0,
      attemptsOnCurrent: 0,
      finished: false,
      startTimeMs: 0,
      elapsedSec: 0,
      timerId: null
    }
  };

  let parts = [];
  let partsById = {};
  let onProgressUpdate = null;

  function init(callbacks) {
    parts = window.OpticLab.DATA.parts;
    partsById = {};
    parts.forEach(function (p) { partsById[p.id] = p; });
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};

    buildSVG();
    const stage3d = document.getElementById("eye-3d-stage");
    if (stage3d && window.OpticLab.Eye3D) {
      window.OpticLab.Eye3D.mount(stage3d, {
        onSelectPart: function (partId, markExplored) {
          selectPart(partId, markExplored);
        }
      });
    }
    bindEvents();
    selectPart("cornea", false);
    renderPartPills();
    updateExploredCounter();
  }

  function getExploredSet() {
    return window.OpticLab.Progress.getExploredParts();
  }

  function buildSVG() {
    const stage = document.getElementById("eye-svg-stage");
    const pinColor = {
      optics: "#0284c7",
      coats: "#475569",
      neural: "#d97706"
    };

    let pinsMarkup = "";
    parts.forEach(function (part) {
      const cfg = LAYOUT[part.id];
      const [px, py] = cfg.pin;
      const [bx, by, bw] = cfg.box;
      const bh = 24;
      const anchorX = bx + bw / 2;
      const anchorY = by + bh / 2;
      let lx = anchorX;
      let ly = anchorY;
      if (px > bx + bw) lx = bx + bw;
      else if (px < bx) lx = bx;
      if (py > by + bh) ly = by + bh;
      else if (py < by) ly = by;

      const color = pinColor[part.category] || "#0e7490";

      pinsMarkup += `
        <g class="pin-group" data-part="${part.id}" data-category="${part.category}" tabindex="0" role="button" aria-label="${part.name}">
          <line class="pin-leader" x1="${lx}" y1="${ly}" x2="${px}" y2="${py}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="3 2" />
          <circle class="pin-hit-area" cx="${px}" cy="${py}" r="17" fill="transparent" />
          <circle class="pin-dot" cx="${px}" cy="${py}" r="6.5" fill="${color}" stroke="#ffffff" stroke-width="2.2" />
          <g class="pin-label-wrap">
            <rect class="pin-label-bg" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2" />
            <text class="pin-label-text" x="${bx + bw / 2}" y="${by + 15.5}" text-anchor="middle" font-size="11.2" font-weight="700" fill="#1e293b">${cfg.short}</text>
          </g>
        </g>
      `;
    });

    stage.innerHTML = `
      <svg id="eye-anatomy-svg" viewBox="0 0 680 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Interaktiver Längsschnitt durch das menschliche Auge">
        <defs>
          <radialGradient id="vitreousGrad" cx="45%" cy="45%" r="58%">
            <stop offset="0%" stop-color="#f0f9ff" />
            <stop offset="75%" stop-color="#dbeafe" />
            <stop offset="100%" stop-color="#bfdbfe" />
          </radialGradient>
          <linearGradient id="lensGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
            <stop offset="50%" stop-color="#bae6fd" stop-opacity="0.88" />
            <stop offset="100%" stop-color="#e0f2fe" stop-opacity="0.95" />
          </linearGradient>
          <linearGradient id="aqueousGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.7" />
            <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.35" />
          </linearGradient>
          <linearGradient id="nerveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#fcd34d" />
            <stop offset="100%" stop-color="#f59e0b" />
          </linearGradient>
          <linearGradient id="irisGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0e7490" />
            <stop offset="50%" stop-color="#06b6d4" />
            <stop offset="100%" stop-color="#155e75" />
          </linearGradient>
        </defs>

        <!-- Lichteinfall -->
        <g opacity="0.78">
          <text x="12" y="20" font-size="11" font-weight="700" fill="#d97706">☀ Lichteinfall →</text>
        </g>

        <!-- 1. LEDERHAUT -->
        <g class="eye-part" data-part="sclera" data-category="coats">
          <path d="M 214 128
                   A 152 152 0 1 1 214 292
                   L 225 280
                   A 137 137 0 1 0 225 140 Z"
                fill="#e2e8f0" stroke="#64748b" stroke-width="2" />
          <path d="M 476 244 L 598 254 L 598 300 L 462 294 Z"
                fill="#e2e8f0" stroke="#64748b" stroke-width="1.8" />
        </g>

        <!-- 2. ADERHAUT -->
        <g class="eye-part" data-part="choroid" data-category="coats">
          <path d="M 225 140
                   A 137 137 0 1 1 225 280
                   L 234 270
                   A 126 126 0 1 0 234 150 Z"
                fill="#9f1239" stroke="#881337" stroke-width="1.2" />
        </g>

        <!-- 3. GLASKÖRPER -->
        <g class="eye-part" data-part="vitreous-humor" data-category="coats">
          <circle cx="345" cy="210" r="124" fill="url(#vitreousGrad)" />
          <ellipse cx="326" cy="172" rx="46" ry="20" fill="#ffffff" opacity="0.35" transform="rotate(-16 326 172)" />
        </g>

        <!-- 4. NETZHAUT -->
        <g class="eye-part" data-part="retina" data-category="neural">
          <path d="M 234 148
                   A 126 126 0 0 1 469 196
                   Q 478 210 469 224
                   A 126 126 0 0 1 460 254
                   L 450 248
                   A 115 115 0 0 0 460 222
                   Q 468 210 460 198
                   A 115 115 0 0 0 242 156 Z"
                fill="#fbbf24" stroke="#d97706" stroke-width="1.5" />
          <path d="M 448 282
                   A 126 126 0 0 1 234 272
                   L 242 264
                   A 115 115 0 0 0 439 275 Z"
                fill="#fbbf24" stroke="#d97706" stroke-width="1.5" />
        </g>

        <!-- 5. GELBER FLECK -->
        <g class="eye-part" data-part="fovea" data-category="neural">
          <ellipse cx="471" cy="210" rx="8" ry="15" fill="#fef08a" stroke="#ca8a04" stroke-width="2" />
          <circle cx="472" cy="210" r="3.5" fill="#d97706" />
        </g>

        <!-- 6. SEHNERV -->
        <g class="eye-part" data-part="optic-nerve" data-category="neural">
          <path d="M 454 256 L 596 263 L 596 291 L 444 282 Z"
                fill="url(#nerveGrad)" stroke="#b45309" stroke-width="1.6" />
          <line x1="472" y1="266" x2="590" y2="271" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <line x1="468" y1="274" x2="590" y2="279" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <line x1="464" y1="281" x2="590" y2="286" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <text x="602" y="280" font-size="10.2" font-weight="700" fill="#b45309">Zum Gehirn →</text>
        </g>

        <!-- 7. BLINDER FLECK -->
        <g class="eye-part" data-part="blind-spot" data-category="neural">
          <ellipse cx="456" cy="268" rx="9" ry="15" fill="#fef3c7" stroke="#b45309" stroke-width="2" transform="rotate(20 456 268)" />
        </g>

        <!-- 8. KAMMERWASSER -->
        <g class="eye-part" data-part="aqueous-humor" data-category="optics">
          <path d="M 207 136 Q 112 210 207 284 L 222 276 L 222 144 Z"
                fill="url(#aqueousGrad)" />
        </g>

        <!-- 9. HORNHAUT -->
        <g class="eye-part" data-part="cornea" data-category="optics">
          <path d="M 215 128 Q 92 210 215 292 L 207 284 Q 112 210 207 136 Z"
                fill="#bae6fd" stroke="#0284c7" stroke-width="2.2" />
        </g>

        <!-- 10. ZILIARMUSKEL & LINSENBÄNDER -->
        <g class="eye-part" data-part="ciliary-body" data-category="optics">
          <path d="M 210 132 C 218 122, 236 124, 242 142 L 228 152 L 208 148 Z"
                fill="#e11d48" stroke="#9f1239" stroke-width="1.5" />
          <path d="M 210 288 C 218 298, 236 296, 242 278 L 228 268 L 208 272 Z"
                fill="#e11d48" stroke="#9f1239" stroke-width="1.5" />
          <g stroke="#64748b" stroke-width="1.3">
            <line x1="222" y1="146" x2="228" y2="165" />
            <line x1="229" y1="148" x2="233" y2="164" />
            <line x1="236" y1="146" x2="238" y2="166" />
            <line x1="222" y1="274" x2="228" y2="255" />
            <line x1="229" y1="272" x2="233" y2="256" />
            <line x1="236" y1="274" x2="238" y2="254" />
          </g>
        </g>

        <!-- 11. REGENBOGENHAUT -->
        <g class="eye-part" data-part="iris" data-category="optics">
          <path d="M 192 144 Q 204 146 204 180 Q 196 184 188 180 Q 186 154 192 144 Z"
                fill="url(#irisGrad)" stroke="#0f4c5c" stroke-width="1.5" />
          <path d="M 192 276 Q 204 274 204 240 Q 196 236 188 240 Q 186 266 192 276 Z"
                fill="url(#irisGrad)" stroke="#0f4c5c" stroke-width="1.5" />
        </g>

        <!-- 12. PUPILLE -->
        <g class="eye-part" data-part="pupil" data-category="optics">
          <rect x="184" y="182" width="22" height="56" rx="8" fill="#0f172a" fill-opacity="0.16" stroke="#0f172a" stroke-width="1.3" stroke-dasharray="3 3" />
        </g>

        <!-- 13. AUGENLINSE -->
        <g class="eye-part" data-part="lens" data-category="optics">
          <path d="M 232 162 Q 256 210 232 258 Q 208 210 232 162 Z"
                fill="url(#lensGrad)" stroke="#0284c7" stroke-width="2" />
          <path d="M 227 174 Q 220 210 227 246" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7" />
        </g>

        <!-- Strahlengang -->
        <g pointer-events="none" opacity="0.78">
          <polyline points="82,188 158,188 232,193 470,210" fill="none" stroke="#f59e0b" stroke-width="1.7" stroke-dasharray="6 4" />
          <polyline points="82,210 470,210" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="6 4" />
          <polyline points="82,232 158,232 232,227 470,210" fill="none" stroke="#f59e0b" stroke-width="1.7" stroke-dasharray="6 4" />
        </g>

        <!-- Beschriftungspfeile & Schilder -->
        <g id="eye-pins-layer">
          ${pinsMarkup}
        </g>
      </svg>
      <button type="button" class="stage-fs-icon-btn" id="explore-svg-fs-btn" data-explore-fs-toggle="true" aria-pressed="false" aria-label="Vollbildmodus ein- oder ausschalten" title="Vollbildmodus">
        ${getFsIconSvg(false)}
      </button>
    `;
  }

  function getFsIconSvg(active) {
    return active
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }

  function bindEvents() {
    const svg = document.getElementById("eye-anatomy-svg");
    svg.addEventListener("click", function (e) {
      const target = e.target.closest("[data-part]");
      if (!target) return;
      handlePartInteraction(target.getAttribute("data-part"));
    });

    svg.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        const target = e.target.closest("[data-part]");
        if (!target) return;
        e.preventDefault();
        handlePartInteraction(target.getAttribute("data-part"));
      }
    });

    document.querySelectorAll("[data-anatomy-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-anatomy-mode"));
      });
    });

    document.querySelectorAll("[data-filter]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.filter = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach(function (c) {
          c.classList.toggle("is-active", c === chip);
        });
        applyVisualHighlights();
      });
    });

    const labelToggle = document.getElementById("toggle-diagram-labels");
    labelToggle.addEventListener("change", function () {
      state.showLabels = labelToggle.checked;
      updateLabelVisibility();
    });

    document.getElementById("challenge-hint-btn").addEventListener("click", showChallengeHint);
    document.getElementById("challenge-reset-btn").addEventListener("click", startChallenge);

    const exploreTab = document.getElementById("tab-explore");
    if (exploreTab) {
      exploreTab.addEventListener("click", function (e) {
        const fsBtn = e.target.closest("[data-explore-fs-toggle]");
        if (!fsBtn) return;
        e.preventDefault();
        e.stopPropagation();
        toggleExploreFullscreen();
      });
    }

    function onNativeFsChange() {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl && state.isFullscreen) {
        state.isFullscreen = false;
        applyFullscreenUI(false);
      }
    }
    document.addEventListener("fullscreenchange", onNativeFsChange);
    document.addEventListener("webkitfullscreenchange", onNativeFsChange);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.isFullscreen) {
        exitExploreFullscreen();
      }
    });
  }

  function applyFullscreenUI(active) {
    const tab = document.getElementById("tab-explore");
    if (tab) {
      tab.classList.toggle("is-explore-fullscreen", active);
    }
    if (document.body) {
      document.body.classList.toggle("explore-fs-open", active);
    }
    document.querySelectorAll("#tab-explore [data-explore-fs-toggle]").forEach(function (fsBtn) {
      fsBtn.classList.toggle("is-active", active);
      fsBtn.setAttribute("aria-pressed", active ? "true" : "false");
      fsBtn.setAttribute("aria-label", active ? "Vollbildmodus beenden" : "Vollbildmodus aktivieren");
      fsBtn.setAttribute("title", active ? "Vollbildmodus beenden" : "Vollbildmodus");
      fsBtn.innerHTML = getFsIconSvg(active);
    });
  }

  function enterExploreFullscreen() {
    state.isFullscreen = true;
    applyFullscreenUI(true);
    const tab = document.getElementById("tab-explore");
    if (tab) {
      try {
        if (tab.requestFullscreen) {
          const p = tab.requestFullscreen();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else if (tab.webkitRequestFullscreen) {
          tab.webkitRequestFullscreen();
        }
      } catch (err) {}
    }
  }

  function exitExploreFullscreen() {
    state.isFullscreen = false;
    applyFullscreenUI(false);
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      try {
        if (document.exitFullscreen) {
          const p = document.exitFullscreen();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch (err) {}
    }
  }

  function toggleExploreFullscreen() {
    if (state.isFullscreen) exitExploreFullscreen();
    else enterExploreFullscreen();
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll("[data-anatomy-mode]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-anatomy-mode") === mode);
    });

    const exploreToolbar = document.getElementById("explore-toolbar");
    const challengeBanner = document.getElementById("challenge-banner");
    const labelsWrap = document.getElementById("labels-toggle-wrap");
    const svgStage = document.getElementById("eye-svg-stage");
    const stage3d = document.getElementById("eye-3d-stage");
    const eyeGrid = document.querySelector("#tab-explore > .anatomy-grid");
    const eyeStrip = document.querySelector("#tab-explore > .parts-strip-card");
    const earRoot = document.getElementById("ear-module-root");
    const captionEl = document.querySelector("#tab-explore .diagram-caption");

    if (mode === "ear") {
      if (window.OpticLab.Eye3D) window.OpticLab.Eye3D.stopLoop();
      stopChallengeTimer();
      clearChallengePinMarks();
      if (exploreToolbar) exploreToolbar.classList.add("is-hidden");
      if (challengeBanner) challengeBanner.classList.add("is-hidden");
      if (eyeGrid) eyeGrid.classList.add("is-hidden");
      if (eyeStrip) eyeStrip.classList.add("is-hidden");
      if (earRoot) earRoot.classList.remove("is-hidden");
      if (window.OpticLab.Ear && window.OpticLab.Ear.refreshUI) {
        window.OpticLab.Ear.refreshUI();
      }
      return;
    }

    if (eyeGrid) eyeGrid.classList.remove("is-hidden");
    if (eyeStrip) eyeStrip.classList.remove("is-hidden");
    if (earRoot) earRoot.classList.add("is-hidden");

    if (mode === "challenge") {
      if (window.OpticLab.Eye3D) window.OpticLab.Eye3D.stopLoop();
      if (svgStage) svgStage.classList.remove("is-hidden");
      if (stage3d) stage3d.classList.add("is-hidden");
      if (captionEl) captionEl.textContent = "Waagerechter Längsschnitt durch das menschliche Auge (links = Vorderseite, rechts = Richtung Gehirn)";
      exploreToolbar.classList.add("is-hidden");
      challengeBanner.classList.remove("is-hidden");
      labelsWrap.classList.add("is-hidden");
      state.filter = "all";
      startChallenge();
    } else if (mode === "explore3d") {
      stopChallengeTimer();
      exploreToolbar.classList.remove("is-hidden");
      challengeBanner.classList.add("is-hidden");
      labelsWrap.classList.remove("is-hidden");
      clearChallengePinMarks();
      if (svgStage) svgStage.classList.add("is-hidden");
      if (stage3d) stage3d.classList.remove("is-hidden");
      if (captionEl) captionEl.textContent = "Dreh- & befahrbares 3D-Modell des Augapfels (links = Hornhaut, rechts = Sehnerv)";
      if (window.OpticLab.Eye3D) {
        window.OpticLab.Eye3D.setSelectedPart(state.selectedId);
        window.OpticLab.Eye3D.setShowLabels(state.showLabels);
        window.OpticLab.Eye3D.setFilter(state.filter);
        window.OpticLab.Eye3D.startLoop();
      }
      selectPart(state.selectedId, false);
    } else {
      if (window.OpticLab.Eye3D) window.OpticLab.Eye3D.stopLoop();
      if (svgStage) svgStage.classList.remove("is-hidden");
      if (stage3d) stage3d.classList.add("is-hidden");
      if (captionEl) captionEl.textContent = "Waagerechter Längsschnitt durch das menschliche Auge (links = Vorderseite, rechts = Richtung Gehirn)";
      stopChallengeTimer();
      exploreToolbar.classList.remove("is-hidden");
      challengeBanner.classList.add("is-hidden");
      labelsWrap.classList.remove("is-hidden");
      clearChallengePinMarks();
      updateLabelVisibility();
      selectPart(state.selectedId, false);
    }
  }

  function handlePartInteraction(partId) {
    if (state.mode === "explore" || state.mode === "explore3d") {
      selectPart(partId, true);
    } else {
      handleChallengeGuess(partId);
    }
  }

  function selectPart(partId, markExplored) {
    if (!partsById[partId]) return;
    state.selectedId = partId;

    if (markExplored) {
      window.OpticLab.Progress.markPartExplored(partId);
      if (window.OpticLab.Game) {
        window.OpticLab.Game.addXP(15, "part_" + partId);
        window.OpticLab.Game.checkProgressBadges();
      }
      onProgressUpdate();
    }

    renderDetailCard(partsById[partId]);
    applyVisualHighlights();
    renderPartPills();
    updateExploredCounter();
  }

  function applyVisualHighlights() {
    if (window.OpticLab.Eye3D) {
      window.OpticLab.Eye3D.setSelectedPart(state.selectedId);
      window.OpticLab.Eye3D.setFilter(state.filter);
    }
    const svg = document.getElementById("eye-anatomy-svg");
    if (!svg) return;
    const isExploreLike = state.mode === "explore" || state.mode === "explore3d";

    svg.querySelectorAll(".eye-part, .pin-group").forEach(function (el) {
      const id = el.getAttribute("data-part");
      const cat = el.getAttribute("data-category");
      const matchesFilter = state.filter === "all" || cat === state.filter;

      el.classList.toggle("is-dimmed", isExploreLike && !matchesFilter);
      el.classList.toggle("is-selected", isExploreLike && id === state.selectedId);
    });
  }

  function updateLabelVisibility() {
    if (window.OpticLab.Eye3D) {
      window.OpticLab.Eye3D.setShowLabels(state.showLabels);
    }
    const svg = document.getElementById("eye-anatomy-svg");
    if (!svg) return;
    const hide = state.mode === "challenge" || !state.showLabels;
    svg.querySelectorAll(".pin-label-wrap, .pin-leader").forEach(function (el) {
      el.style.display = hide ? "none" : "";
    });
  }

  function renderDetailCard(part) {
    const card = document.getElementById("part-detail-card");
    const idx = parts.findIndex(function (p) { return p.id === part.id; });
    const prevPart = parts[(idx - 1 + parts.length) % parts.length];
    const nextPart = parts[(idx + 1) % parts.length];

    const extraRetinaCard = (part.id === "retina" || part.id === "fovea")
      ? `<div class="micro-retina-box">
           <h4>Feinbau: Lichtsinneszellen (Fotorezeptoren)</h4>
           <div class="micro-cells">
             <div class="micro-cell">
               <strong>🌙 Stäbchen (ca. 120 Mio.)</strong>
               <span>Sehr lichtempfindlich für Dämmerungs- und Hell-Dunkel-Sehen (nur Grautöne).</span>
             </div>
             <div class="micro-cell">
               <strong>🌈 Zapfen (ca. 6 Mio.)</strong>
               <span>Für helles Tageslicht. Rot-, Grün- und Blau-Zapfen ermöglichen Farbsehen und hohe Sehschärfe.</span>
             </div>
           </div>
         </div>`
      : "";

    card.innerHTML = `
      <div class="detail-header-row">
        <span class="detail-cat-pill cat-${part.category}">${part.categoryLabel}</span>
        <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="part-detail-card" aria-pressed="false" title="Text vorlesen">🔊 Vorlesen</button>
      </div>
      <h2 class="detail-title">${part.name}</h2>
      <p class="muted-note" style="margin: -8px 0 0;">Wissenschaftlicher Fachbegriff: <em>${part.latin}</em></p>
      <p class="detail-role">${part.shortRole}</p>
      <p class="detail-desc">${part.description}</p>

      ${extraRetinaCard}

      <div class="detail-box">
        <span class="detail-box-title">📷 Vergleich mit dem Fotoapparat</span>
        ${part.analogy}
      </div>

      <div class="detail-box">
        <span class="detail-box-title">✨ Biologisches Wissen</span>
        ${part.funFact}
      </div>

      <div class="detail-nav-row">
        <button class="btn btn-secondary btn-sm" id="detail-prev-btn">← ${LAYOUT[prevPart.id].short}</button>
        <button class="btn btn-primary btn-sm" id="detail-next-btn">${LAYOUT[nextPart.id].short} →</button>
      </div>
    `;

    document.getElementById("detail-prev-btn").addEventListener("click", function () {
      selectPart(prevPart.id, true);
    });
    document.getElementById("detail-next-btn").addEventListener("click", function () {
      selectPart(nextPart.id, true);
    });
  }

  function renderPartPills() {
    const grid = document.getElementById("parts-pill-grid");
    const explored = getExploredSet();
    grid.innerHTML = "";

    parts.forEach(function (part) {
      const btn = document.createElement("button");
      const isExploreLike = state.mode === "explore" || state.mode === "explore3d";
      btn.className = "part-pill" + (isExploreLike && part.id === state.selectedId ? " is-active" : "");
      const isDone = explored.has(part.id);
      btn.innerHTML = `${isDone ? '<span class="check-mark" aria-hidden="true">✓</span>' : ""}<span>${part.name}</span>`;
      btn.addEventListener("click", function () {
        if (state.mode === "challenge") setMode("explore");
        selectPart(part.id, true);
      });
      grid.appendChild(btn);
    });
  }

  function updateExploredCounter() {
    const explored = getExploredSet();
    const el = document.getElementById("explored-counter");
    if (el) {
      el.innerHTML = `Erkundet: <strong>${explored.size} / ${parts.length}</strong>`;
    }
  }

  /* -------- Zuordnungs-Übung -------- */
  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function stopChallengeTimer() {
    if (state.challenge.timerId) {
      clearInterval(state.challenge.timerId);
      state.challenge.timerId = null;
    }
  }

  function startChallenge() {
    stopChallengeTimer();
    const shuffled = parts.map(function (p) { return p.id; });
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }

    state.challenge = {
      queue: shuffled,
      currentId: shuffled[0],
      score: 0,
      points: 0,
      streak: 0,
      attemptsOnCurrent: 0,
      finished: false,
      startTimeMs: Date.now(),
      elapsedSec: 0,
      timerId: null
    };

    const timerEl = document.getElementById("challenge-timer");
    if (timerEl) timerEl.textContent = "00:00";

    state.challenge.timerId = setInterval(function () {
      if (state.challenge.finished || state.mode !== "challenge") {
        stopChallengeTimer();
        return;
      }
      state.challenge.elapsedSec = Math.floor((Date.now() - state.challenge.startTimeMs) / 1000);
      const tEl = document.getElementById("challenge-timer");
      if (tEl) tEl.textContent = formatTime(state.challenge.elapsedSec);
    }, 1000);

    clearChallengePinMarks();
    updateLabelVisibility();
    applyVisualHighlights();
    updateChallengeUI();
    renderChallengeSidebar("Klicke den gesuchten Punkt oder das passende Bauteil direkt im Längsschnitt an!", "neutral");
  }

  function clearChallengePinMarks() {
    const svg = document.getElementById("eye-anatomy-svg");
    if (!svg) return;
    svg.querySelectorAll(".pin-group").forEach(function (g) {
      g.classList.remove("is-correct", "is-wrong");
    });
  }

  function updateChallengeUI() {
    const ch = state.challenge;
    const targetEl = document.getElementById("challenge-target-text");
    const hintEl = document.getElementById("challenge-hint-text");
    document.getElementById("challenge-score").textContent = ch.score;
    const pointsEl = document.getElementById("challenge-points");
    if (pointsEl) pointsEl.textContent = ch.points;
    document.getElementById("challenge-streak").textContent = ch.streak;
    document.getElementById("challenge-remaining").textContent = ch.queue.length;

    if (ch.finished) {
      targetEl.textContent = `🎉 Übung abgeschlossen! ${ch.score}/${parts.length} · ${ch.points} Punkte`;
      hintEl.textContent = "Sehr gut! Klicke auf „Neu beginnen“ für einen weiteren Durchgang oder kehre zu „Erkunden“ zurück.";
    } else {
      const targetPart = partsById[ch.currentId];
      targetEl.textContent = `Klicke auf: ${targetPart.name} (${targetPart.latin})`;
      hintEl.textContent = "";
    }
  }

  function showChallengeHint() {
    if (state.challenge.finished || !state.challenge.currentId) return;
    const targetPart = partsById[state.challenge.currentId];
    document.getElementById("challenge-hint-text").textContent =
      `Hinweis (${targetPart.categoryLabel}): ${targetPart.shortRole}.`;
  }

  function handleChallengeGuess(clickedId) {
    const ch = state.challenge;
    if (ch.finished) return;

    const svg = document.getElementById("eye-anatomy-svg");
    const clickedPin = svg.querySelector(`.pin-group[data-part="${clickedId}"]`);

    if (clickedId === ch.currentId) {
      const part = partsById[clickedId];
      if (ch.attemptsOnCurrent === 0) {
        ch.score += 1;
        ch.streak += 1;
        ch.points += 100 + ch.streak * 20;
      } else {
        ch.points += 40;
      }

      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound(ch.streak >= 3 ? "combo" : "correct");
        window.OpticLab.Game.recordStreak(ch.streak);
      }

      if (clickedPin) {
        clickedPin.classList.remove("is-wrong");
        clickedPin.classList.add("is-correct");
        clickedPin.querySelectorAll(".pin-label-wrap, .pin-leader").forEach(function (el) {
          el.style.display = "";
        });
      }

      window.OpticLab.Progress.markPartExplored(clickedId);
      if (window.OpticLab.Game) {
        window.OpticLab.Game.addXP(15, "part_" + clickedId);
        window.OpticLab.Game.checkProgressBadges();
      }
      onProgressUpdate();
      renderPartPills();
      updateExploredCounter();

      ch.queue.shift();
      ch.attemptsOnCurrent = 0;

      if (ch.queue.length === 0) {
        ch.finished = true;
        ch.currentId = null;
        stopChallengeTimer();
        ch.elapsedSec = Math.max(1, Math.floor((Date.now() - ch.startTimeMs) / 1000));
        const timeStr = formatTime(ch.elapsedSec);
        const speedBonus = Math.max(0, Math.round((120 - ch.elapsedSec) * 5));
        ch.points += speedBonus;

        const tEl = document.getElementById("challenge-timer");
        if (tEl) tEl.textContent = timeStr;

        window.OpticLab.Progress.markChallengeCompleted();
        onProgressUpdate();

        if (window.OpticLab.Game) {
          const xpEarned = Math.min(120, Math.max(25, Math.round(ch.points / 25)));
          window.OpticLab.Game.recordHighscore(
            "anatomy",
            ch.points,
            `${ch.score}/${parts.length} · ${timeStr}`,
            ch.elapsedSec
          );
          window.OpticLab.Game.addXP(xpEarned);
          if (ch.score >= 11) {
            window.OpticLab.Game.unlockBadge("sharpshooter");
          }
        }

        renderChallengeSidebar(
          `Du hast alle ${parts.length} Bestandteile in ${timeStr} richtig zugeordnet! Erstversuchs-Treffer: ${ch.score}/${parts.length} · Zeitbonus: +${speedBonus} · Gesamt: ${ch.points} Punkte.`,
          "good",
          part
        );
      } else {
        ch.currentId = ch.queue[0];
        renderChallengeSidebar(
          `Richtig erkannt! Das ist: ${part.name} (${part.latin}) — ${part.shortRole}.`,
          "good",
          part
        );
      }
      updateChallengeUI();
    } else {
      ch.attemptsOnCurrent += 1;
      ch.streak = 0;
      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound("wrong");
      }
      const wrongPart = partsById[clickedId];
      if (clickedPin) {
        clickedPin.classList.add("is-wrong");
        setTimeout(function () {
          clickedPin.classList.remove("is-wrong");
        }, 650);
      }
      renderChallengeSidebar(
        `Knapp daneben! Du hast „${wrongPart.name}“ ausgewählt. Gesucht ist: ${partsById[ch.currentId].name} (nutze bei Bedarf „Hinweis zeigen“).`,
        "warn"
      );
      updateChallengeUI();
    }
  }

  function renderChallengeSidebar(message, tone, foundPart) {
    const card = document.getElementById("part-detail-card");
    const badgeClass = tone === "good" ? "status-good" : tone === "warn" ? "status-warn" : "status-neutral";
    const badgeText = tone === "good" ? "Richtig zugeordnet!" : tone === "warn" ? "Noch einmal prüfen" : "Zuordnungs-Übung läuft";

    card.innerHTML = `
      <span class="status-pill ${badgeClass}" style="width:fit-content">${badgeText}</span>
      <h2 class="detail-title">${state.challenge.finished ? "Alle Begriffe sitzen!" : "Bestandteil zuordnen"}</h2>
      <p class="detail-desc">${message}</p>
      ${foundPart ? `
        <div class="detail-box">
          <span class="detail-box-title">Merksatz · ${foundPart.name} (${foundPart.latin})</span>
          ${foundPart.description}
        </div>
      ` : `
        <div class="detail-box">
          <span class="detail-box-title">Anleitung</span>
          Alle Beschriftungsschilder sind verdeckt. Klicke direkt auf den passenden Punkt oder das gesuchte Gewebe im Längsschnitt. Richtige Antworten färben sich grün und decken das Schild auf.
        </div>
      `}
      <div class="detail-nav-row">
        <button class="btn btn-secondary btn-sm" id="challenge-back-explore">Zurück zum Erkunden</button>
      </div>
    `;

    document.getElementById("challenge-back-explore").addEventListener("click", function () {
      setMode("explore");
    });
  }

  function markActivePartViewed() {
    if (state.mode === "explore3d" && window.OpticLab.Eye3D) {
      window.OpticLab.Eye3D.startLoop();
    }
    if ((state.mode === "explore" || state.mode === "explore3d") && state.selectedId && partsById[state.selectedId]) {
      selectPart(state.selectedId, true);
    }
  }

  function refreshUI() {
    renderPartPills();
    applyVisualHighlights();
    updateExploredCounter();
  }

  return {
    init: init,
    selectPart: selectPart,
    refreshUI: refreshUI,
    markActivePartViewed: markActivePartViewed,
    exitFullscreen: exitExploreFullscreen
  };
})();
