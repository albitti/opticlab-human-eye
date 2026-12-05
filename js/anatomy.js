/* ==========================================================================
   OpticLab — Interactive Eye Anatomy Explorer & Label Challenge
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Anatomy = (function () {
  const LAYOUT = {
    "cornea":        { pin: [146, 184], box: [12, 82, 76],   short: "Cornea" },
    "aqueous-humor": { pin: [173, 204], box: [12, 134, 118], short: "Aqueous Humor" },
    "pupil":         { pin: [194, 210], box: [12, 198, 62],  short: "Pupil" },
    "lens":          { pin: [232, 224], box: [12, 264, 114], short: "Crystalline Lens" },
    "iris":          { pin: [195, 156], box: [114, 30, 50],  short: "Iris" },
    "ciliary-body":  { pin: [222, 132], box: [194, 10, 156], short: "Ciliary Muscle & Lig." },
    "sclera":        { pin: [364, 64],  box: [390, 10, 68],  short: "Sclera" },
    "choroid":       { pin: [426, 94],  box: [506, 38, 76],  short: "Choroid" },
    "retina":        { pin: [456, 148], box: [528, 102, 68], short: "Retina" },
    "fovea":         { pin: [472, 210], box: [524, 174, 136], short: "Fovea (Yellow Spot)" },
    "optic-nerve":   { pin: [552, 276], box: [534, 226, 102], short: "Optic Nerve" },
    "blind-spot":    { pin: [458, 266], box: [512, 336, 148], short: "Blind Spot (Optic Disc)" },
    "vitreous-humor":{ pin: [348, 268], box: [276, 380, 126], short: "Vitreous Humor" }
  };

  let state = {
    mode: "explore", // "explore" | "challenge"
    selectedId: "cornea",
    filter: "all",
    showLabels: true,
    challenge: {
      queue: [],
      currentId: null,
      score: 0,
      streak: 0,
      attemptsOnCurrent: 0,
      finished: false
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

    // Build pin + label SVG markup
    let pinsMarkup = "";
    parts.forEach(function (part) {
      const cfg = LAYOUT[part.id];
      const [px, py] = cfg.pin;
      const [bx, by, bw] = cfg.box;
      const bh = 24;
      const anchorX = bx + bw / 2;
      const anchorY = by + bh / 2;
      // Connect leader line from nearest edge of pill to pin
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
          <circle class="pin-dot" cx="${px}" cy="${py}" r="6.5" fill="${color}" stroke="#ffffff" stroke-width="2.2" />
          <g class="pin-label-wrap">
            <rect class="pin-label-bg" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2" />
            <text class="pin-label-text" x="${bx + bw / 2}" y="${by + 15.5}" text-anchor="middle" font-size="11.2" font-weight="700" fill="#1e293b">${cfg.short}</text>
          </g>
        </g>
      `;
    });

    stage.innerHTML = `
      <svg id="eye-anatomy-svg" viewBox="0 0 680 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Interactive cross-section diagram of the human eye">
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

        <!-- Direction hint at left -->
        <g opacity="0.72">
          <text x="16" y="42" font-size="11" font-weight="700" fill="#d97706">☀ Incoming Light →</text>
        </g>

        <!-- 1. SCLERA (Outer tough white coat + optic nerve sheath) -->
        <g class="eye-part" data-part="sclera" data-category="coats">
          <path d="M 214 128
                   A 152 152 0 1 1 214 292
                   L 225 280
                   A 137 137 0 1 0 225 140 Z"
                fill="#e2e8f0" stroke="#64748b" stroke-width="2" />
          <!-- Optic nerve outer protective sheath -->
          <path d="M 476 244 L 602 254 L 602 300 L 462 294 Z"
                fill="#e2e8f0" stroke="#64748b" stroke-width="1.8" />
        </g>

        <!-- 2. CHOROID (Dark blood-vessel-rich middle layer) -->
        <g class="eye-part" data-part="choroid" data-category="coats">
          <path d="M 225 140
                   A 137 137 0 1 1 225 280
                   L 234 270
                   A 126 126 0 1 0 234 150 Z"
                fill="#9f1239" stroke="#881337" stroke-width="1.2" />
        </g>

        <!-- 3. VITREOUS HUMOR (Main posterior gel cavity) -->
        <g class="eye-part" data-part="vitreous-humor" data-category="coats">
          <circle cx="345" cy="210" r="124" fill="url(#vitreousGrad)" />
          <!-- Subtle gel highlight -->
          <ellipse cx="326" cy="172" rx="46" ry="20" fill="#ffffff" opacity="0.35" transform="rotate(-16 326 172)" />
        </g>

        <!-- 4. RETINA (Innermost golden light-sensitive screen) -->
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
          <!-- Lower segment below optic disc -->
          <path d="M 448 282
                   A 126 126 0 0 1 234 272
                   L 242 264
                   A 115 115 0 0 0 439 275 Z"
                fill="#fbbf24" stroke="#d97706" stroke-width="1.5" />
        </g>

        <!-- 5. FOVEA (Yellow Spot — sharpest vision pit on optical axis) -->
        <g class="eye-part" data-part="fovea" data-category="neural">
          <ellipse cx="471" cy="210" rx="8" ry="15" fill="#fef08a" stroke="#ca8a04" stroke-width="2" />
          <circle cx="472" cy="210" r="3.5" fill="#d97706" />
        </g>

        <!-- 6. OPTIC NERVE (Bundle of nerve fibers exiting to brain) -->
        <g class="eye-part" data-part="optic-nerve" data-category="neural">
          <path d="M 454 256 L 600 263 L 600 291 L 444 282 Z"
                fill="url(#nerveGrad)" stroke="#b45309" stroke-width="1.6" />
          <!-- Nerve fiber striations -->
          <line x1="472" y1="266" x2="594" y2="271" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <line x1="468" y1="274" x2="594" y2="279" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <line x1="464" y1="281" x2="594" y2="286" stroke="#b45309" stroke-width="1.1" opacity="0.7" />
          <text x="606" y="280" font-size="10.5" font-weight="700" fill="#b45309">To Brain →</text>
        </g>

        <!-- 7. BLIND SPOT / OPTIC DISC -->
        <g class="eye-part" data-part="blind-spot" data-category="neural">
          <ellipse cx="456" cy="268" rx="9" ry="15" fill="#fef3c7" stroke="#b45309" stroke-width="2" transform="rotate(20 456 268)" />
        </g>

        <!-- 8. AQUEOUS HUMOR (Front chamber fluid) -->
        <g class="eye-part" data-part="aqueous-humor" data-category="optics">
          <path d="M 206 135 Q 144 210 206 285 L 222 276 L 222 144 Z"
                fill="url(#aqueousGrad)" />
        </g>

        <!-- 9. CORNEA (Clear front dome) -->
        <g class="eye-part" data-part="cornea" data-category="optics">
          <path d="M 215 128 Q 126 210 215 292 L 207 284 Q 142 210 207 136 Z"
                fill="#bae6fd" stroke="#0284c7" stroke-width="2.2" />
        </g>

        <!-- 10. CILIARY MUSCLES & SUSPENSORY LIGAMENTS -->
        <g class="eye-part" data-part="ciliary-body" data-category="optics">
          <!-- Upper ciliary muscle -->
          <path d="M 210 132 C 218 122, 236 124, 242 142 L 228 152 L 208 148 Z"
                fill="#e11d48" stroke="#9f1239" stroke-width="1.5" />
          <!-- Lower ciliary muscle -->
          <path d="M 210 288 C 218 298, 236 296, 242 278 L 228 268 L 208 272 Z"
                fill="#e11d48" stroke="#9f1239" stroke-width="1.5" />
          <!-- Suspensory ligaments (zonule fibers) -->
          <g stroke="#64748b" stroke-width="1.3">
            <line x1="222" y1="146" x2="228" y2="165" />
            <line x1="229" y1="148" x2="233" y2="164" />
            <line x1="236" y1="146" x2="238" y2="166" />
            <line x1="222" y1="274" x2="228" y2="255" />
            <line x1="229" y1="272" x2="233" y2="256" />
            <line x1="236" y1="274" x2="238" y2="254" />
          </g>
        </g>

        <!-- 11. IRIS (Upper & lower colored muscular curtain) -->
        <g class="eye-part" data-part="iris" data-category="optics">
          <path d="M 192 144 Q 204 146 204 180 Q 196 184 188 180 Q 186 154 192 144 Z"
                fill="url(#irisGrad)" stroke="#0f4c5c" stroke-width="1.5" />
          <path d="M 192 276 Q 204 274 204 240 Q 196 236 188 240 Q 186 266 192 276 Z"
                fill="url(#irisGrad)" stroke="#0f4c5c" stroke-width="1.5" />
        </g>

        <!-- 12. PUPIL (Central opening between iris flaps) -->
        <g class="eye-part" data-part="pupil" data-category="optics">
          <rect x="184" y="182" width="22" height="56" rx="8" fill="#0f172a" fill-opacity="0.16" stroke="#0f172a" stroke-width="1.3" stroke-dasharray="3 3" />
        </g>

        <!-- 13. CRYSTALLINE LENS -->
        <g class="eye-part" data-part="lens" data-category="optics">
          <path d="M 232 162 Q 256 210 232 258 Q 208 210 232 162 Z"
                fill="url(#lensGrad)" stroke="#0284c7" stroke-width="2" />
          <path d="M 227 174 Q 220 210 227 246" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7" />
        </g>

        <!-- Subtle Light Ray Path (non-blocking pointer-events) -->
        <g pointer-events="none" opacity="0.78">
          <polyline points="82,188 158,188 232,193 470,210" fill="none" stroke="#f59e0b" stroke-width="1.7" stroke-dasharray="6 4" />
          <polyline points="82,210 470,210" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="6 4" />
          <polyline points="82,232 158,232 232,227 470,210" fill="none" stroke="#f59e0b" stroke-width="1.7" stroke-dasharray="6 4" />
        </g>

        <!-- Interactive Pins & Label Pills -->
        <g id="eye-pins-layer">
          ${pinsMarkup}
        </g>
      </svg>
    `;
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

    // Mode toggle buttons
    document.querySelectorAll("[data-anatomy-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-anatomy-mode"));
      });
    });

    // Layer filter chips
    document.querySelectorAll("[data-filter]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.filter = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach(function (c) {
          c.classList.toggle("is-active", c === chip);
        });
        applyVisualHighlights();
      });
    });

    // Show/hide labels checkbox
    const labelToggle = document.getElementById("toggle-diagram-labels");
    labelToggle.addEventListener("change", function () {
      state.showLabels = labelToggle.checked;
      updateLabelVisibility();
    });

    // Challenge controls
    document.getElementById("challenge-hint-btn").addEventListener("click", showChallengeHint);
    document.getElementById("challenge-reset-btn").addEventListener("click", startChallenge);
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll("[data-anatomy-mode]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-anatomy-mode") === mode);
    });

    const exploreToolbar = document.getElementById("explore-toolbar");
    const challengeBanner = document.getElementById("challenge-banner");
    const labelsWrap = document.getElementById("labels-toggle-wrap");

    if (mode === "challenge") {
      exploreToolbar.classList.add("is-hidden");
      challengeBanner.classList.remove("is-hidden");
      labelsWrap.classList.add("is-hidden");
      state.filter = "all";
      startChallenge();
    } else {
      exploreToolbar.classList.remove("is-hidden");
      challengeBanner.classList.add("is-hidden");
      labelsWrap.classList.remove("is-hidden");
      clearChallengePinMarks();
      updateLabelVisibility();
      selectPart(state.selectedId, false);
    }
  }

  function handlePartInteraction(partId) {
    if (state.mode === "explore") {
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
      onProgressUpdate();
    }

    renderDetailCard(partsById[partId]);
    applyVisualHighlights();
    renderPartPills();
    updateExploredCounter();
  }

  function applyVisualHighlights() {
    const svg = document.getElementById("eye-anatomy-svg");
    if (!svg) return;

    svg.querySelectorAll(".eye-part, .pin-group").forEach(function (el) {
      const id = el.getAttribute("data-part");
      const cat = el.getAttribute("data-category");
      const matchesFilter = state.filter === "all" || cat === state.filter;

      el.classList.toggle("is-dimmed", state.mode === "explore" && !matchesFilter);
      el.classList.toggle("is-selected", state.mode === "explore" && id === state.selectedId);
    });
  }

  function updateLabelVisibility() {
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
           <h4>Micro-View: Photoreceptor Cells</h4>
           <div class="micro-cells">
             <div class="micro-cell">
               <strong>🌙 Rod Cells (~120M)</strong>
               <span>Super sensitive in dim light. See shapes &amp; gray tones (no color).</span>
             </div>
             <div class="micro-cell">
               <strong>🌈 Cone Cells (~6M)</strong>
               <span>Need bright light. Red, Green &amp; Blue cones create vivid color &amp; sharp detail.</span>
             </div>
           </div>
         </div>`
      : "";

    card.innerHTML = `
      <span class="detail-cat-pill cat-${part.category}">${part.categoryLabel}</span>
      <h2 class="detail-title">${part.name}</h2>
      <p class="detail-role">${part.shortRole}</p>
      <p class="detail-desc">${part.description}</p>

      ${extraRetinaCard}

      <div class="detail-box">
        <span class="detail-box-title">📷 Camera Analogy</span>
        ${part.analogy}
      </div>

      <div class="detail-box">
        <span class="detail-box-title">✨ Biology Fact</span>
        ${part.funFact}
      </div>

      <div class="detail-nav-row">
        <button class="btn btn-secondary btn-sm" id="detail-prev-btn">← ${prevPart.name}</button>
        <button class="btn btn-primary btn-sm" id="detail-next-btn">${nextPart.name} →</button>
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
      btn.className = "part-pill" + (state.mode === "explore" && part.id === state.selectedId ? " is-active" : "");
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
      el.innerHTML = `Explored: <strong>${explored.size} / ${parts.length}</strong>`;
    }
  }

  /* -------- Label Challenge Game -------- */
  function startChallenge() {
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
      streak: 0,
      attemptsOnCurrent: 0,
      finished: false
    };

    clearChallengePinMarks();
    updateLabelVisibility();
    applyVisualHighlights();
    updateChallengeUI();
    renderChallengeSidebar("Click the matching dot or structure on the eye diagram!", "neutral");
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
    document.getElementById("challenge-streak").textContent = ch.streak;
    document.getElementById("challenge-remaining").textContent = ch.queue.length;

    if (ch.finished) {
      targetEl.textContent = `🎉 Challenge Complete! Final Score: ${ch.score} / ${parts.length}`;
      hintEl.textContent = "Awesome job! Click Restart to beat your score or return to Explore Mode.";
    } else {
      const targetPart = partsById[ch.currentId];
      targetEl.textContent = `Click on: ${targetPart.name}`;
      hintEl.textContent = "";
    }
  }

  function showChallengeHint() {
    if (state.challenge.finished || !state.challenge.currentId) return;
    const targetPart = partsById[state.challenge.currentId];
    document.getElementById("challenge-hint-text").textContent =
      `Hint (${targetPart.categoryLabel}): ${targetPart.shortRole}.`;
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
      }
      if (clickedPin) {
        clickedPin.classList.remove("is-wrong");
        clickedPin.classList.add("is-correct");
        // Reveal that pin's label as a reward
        clickedPin.querySelectorAll(".pin-label-wrap, .pin-leader").forEach(function (el) {
          el.style.display = "";
        });
      }

      window.OpticLab.Progress.markPartExplored(clickedId);
      onProgressUpdate();
      renderPartPills();
      updateExploredCounter();

      ch.queue.shift();
      ch.attemptsOnCurrent = 0;

      if (ch.queue.length === 0) {
        ch.finished = true;
        ch.currentId = null;
        window.OpticLab.Progress.markChallengeCompleted();
        onProgressUpdate();
        renderChallengeSidebar(
          `You identified all ${parts.length} parts of the human eye! Final first-try accuracy: ${ch.score}/${parts.length}.`,
          "good",
          part
        );
      } else {
        ch.currentId = ch.queue[0];
        renderChallengeSidebar(
          `Correct! That is the ${part.name} — ${part.shortRole.toLowerCase()}.`,
          "good",
          part
        );
      }
      updateChallengeUI();
    } else {
      ch.attemptsOnCurrent += 1;
      ch.streak = 0;
      const wrongPart = partsById[clickedId];
      if (clickedPin) {
        clickedPin.classList.add("is-wrong");
        setTimeout(function () {
          clickedPin.classList.remove("is-wrong");
        }, 650);
      }
      renderChallengeSidebar(
        `Not quite! You clicked the ${wrongPart.name}. Keep looking for the ${partsById[ch.currentId].name} (or press "Show Hint").`,
        "warn"
      );
      updateChallengeUI();
    }
  }

  function renderChallengeSidebar(message, tone, foundPart) {
    const card = document.getElementById("part-detail-card");
    const badgeClass = tone === "good" ? "status-good" : tone === "warn" ? "status-warn" : "status-neutral";
    const badgeText = tone === "good" ? "Spot On!" : tone === "warn" ? "Try Again" : "Label Challenge Active";

    card.innerHTML = `
      <span class="status-pill ${badgeClass}" style="width:fit-content">${badgeText}</span>
      <h2 class="detail-title">${state.challenge.finished ? "Eye Anatomy Mastered!" : "Locate the Structure"}</h2>
      <p class="detail-desc">${message}</p>
      ${foundPart ? `
        <div class="detail-box">
          <span class="detail-box-title">Quick Recap · ${foundPart.name}</span>
          ${foundPart.description}
        </div>
      ` : `
        <div class="detail-box">
          <span class="detail-box-title">How to Play</span>
          Labels are hidden! Click directly on the colored dots or anatomical layers of the eye. Correct pins stay green and reveal their labels.
        </div>
      `}
      <div class="detail-nav-row">
        <button class="btn btn-secondary btn-sm" id="challenge-back-explore">Exit to Explore Mode</button>
      </div>
    `;

    document.getElementById("challenge-back-explore").addEventListener("click", function () {
      setMode("explore");
    });
  }

  return { init: init, selectPart: selectPart };
})();
