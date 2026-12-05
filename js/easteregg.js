/**
 * SehLabor Easter Egg: Versteckte Fischlogo-Schnitzeljagd & iPad-Puzzle
 * 6 versteckte Puzzleteile über alle Bereiche der App + interaktives 3x2-Tauschpuzzle.
 */
(function () {
  "use strict";

  window.OpticLab = window.OpticLab || {};

  const TOTAL_PIECES = 6;

  function eggStorageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_easteregg_fish_v1__" + uid;
  }

  // Feste statische DOM-Anker, die nicht durch dynamisches innerHTML überschrieben werden
  const SPOTS = [
    {
      id: "spot_lobby",
      pieceIndex: 0,
      selector: "#tab-lobby",
      tabLabel: "Lobby",
      clue: "Suche im Reiter „Lobby“ ganz unten rechts auf der Startseite nach dem Puzzle-Symbol.",
      hint: "Gefunden im Reiter „Lobby“ (unten rechts auf der Startseite).",
      posClass: "egg-pos-corner-br"
    },
    {
      id: "spot_explore",
      pieceIndex: 1,
      selector: "#tab-explore .diagram-legend",
      tabLabel: "Bau des Auges",
      clue: "Suche im Reiter „Bau des Auges“ unter dem Augen-Längsschnitt in der Legende.",
      hint: "Gefunden im Reiter „Bau des Auges“ (Legende unter dem Augen-Längsschnitt).",
      posClass: "egg-pos-inline-end"
    },
    {
      id: "spot_labs",
      pieceIndex: 2,
      selector: "#lab-pupil .lab-readout-card",
      tabLabel: "Optik-Versuche",
      clue: "Suche im Reiter „Optik-Versuche“ beim Unterpunkt „2. Pupillenreflex (Adaptation)“ auf der rechten Messwert-Karte.",
      hint: "Gefunden im Reiter „Optik-Versuche“ → „2. Pupillenreflex (Adaptation)“ (Messwert-Karte).",
      posClass: "egg-pos-card-tr"
    },
    {
      id: "spot_experiments",
      pieceIndex: 3,
      selector: "#tab-experiments .experiment-card .callout-science",
      tabLabel: "Selbstversuche",
      clue: "Suche im Reiter „Selbstversuche“ beim 1. Versuch (Nachweis des Blinden Flecks) im Kasten „Biologische Auswertung“.",
      hint: "Gefunden im Reiter „Selbstversuche“ (Auswertungs-Kasten zum Blinden Fleck).",
      posClass: "egg-pos-card-br"
    },
    {
      id: "spot_escape",
      pieceIndex: 4,
      selector: "#tab-escape .section-header",
      tabLabel: "Escape Room",
      clue: "Suche im Reiter „Escape Room“ oben rechts in der Kopfzeile nach dem Puzzle-Symbol.",
      hint: "Gefunden im Reiter „Escape Room“ (oben rechts in der Kopfzeile).",
      posClass: "egg-pos-header-tr"
    },
    {
      id: "spot_study",
      pieceIndex: 5,
      selector: "#tab-study .glossary-header",
      tabLabel: "Lernübersicht",
      clue: "Suche im Reiter „Lernübersicht“ rechts neben der Überschrift „Fachwörterverzeichnis & Fotoapparat-Vergleich“.",
      hint: "Gefunden im Reiter „Lernübersicht“ (Überschrift „Fachwörterverzeichnis & Fotoapparat-Vergleich“).",
      posClass: "egg-pos-header-tr"
    }
  ];

  // Reihenfolge beim Start garantiert ungleich [0,1,2,3,4,5]
  const INITIAL_SHUFFLE = [3, 0, 5, 2, 4, 1];

  const defaultState = {
    foundIds: [],
    boardOrder: INITIAL_SHUFFLE.slice(),
    solved: false
  };

  let state = loadState();
  let selectedSlot = null;
  let fabEl = null;
  let modalBackdropEl = null;
  let stage3DEl = null;
  let canvas3DRafId = null;
  let confetti3DTimer = null;
  let after3DCloseCb = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(eggStorageKey());
      if (!raw) {
        return {
          foundIds: [],
          boardOrder: INITIAL_SHUFFLE.slice(),
          solved: false
        };
      }
      const parsed = JSON.parse(raw);
      const foundIds = Array.isArray(parsed.foundIds) ? parsed.foundIds.slice() : [];
      const boardOrder =
        Array.isArray(parsed.boardOrder) && parsed.boardOrder.length === TOTAL_PIECES
          ? parsed.boardOrder.slice()
          : INITIAL_SHUFFLE.slice();
      return {
        foundIds: foundIds,
        boardOrder: boardOrder,
        solved: Boolean(parsed.solved)
      };
    } catch (e) {
      return {
        foundIds: defaultState.foundIds.slice(),
        boardOrder: defaultState.boardOrder.slice(),
        solved: false
      };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(eggStorageKey(), JSON.stringify(state));
    } catch (e) {
      // Speicher im privaten Modus ggf. nicht verfügbar
    }
  }

  function syncSpotButtonsUI() {
    document.querySelectorAll(".egg-spot[data-egg-id]").forEach(function (btn) {
      const id = btn.getAttribute("data-egg-id");
      const isFound = state.foundIds.indexOf(id) !== -1;
      btn.classList.toggle("is-found", isFound);
      btn.innerHTML =
        '<span class="egg-spot-glyph" aria-hidden="true">' +
        (isFound ? "✓" : "🧩") +
        "</span>";
    });
  }

  function reloadForUser() {
    state = loadState();
    selectedSlot = null;
    if (modalBackdropEl && !modalBackdropEl.hidden) closeModal();
    if (stage3DEl && !stage3DEl.hidden) close3DStage();
    syncSpotButtonsUI();
    updateFab();
  }

  function resetForUser() {
    try {
      localStorage.removeItem(eggStorageKey());
    } catch (e) {
      // Speicher im privaten Modus ggf. nicht verfügbar
    }
    state = {
      foundIds: [],
      boardOrder: INITIAL_SHUFFLE.slice(),
      solved: false
    };
    saveState();
    selectedSlot = null;
    if (modalBackdropEl && !modalBackdropEl.hidden) closeModal();
    if (stage3DEl && !stage3DEl.hidden) close3DStage();
    syncSpotButtonsUI();
    updateFab();
  }

  function isSolvedOrder(order) {
    for (let i = 0; i < TOTAL_PIECES; i++) {
      if (order[i] !== i) return false;
    }
    return true;
  }

  function createShuffledOrder() {
    const arr = [0, 1, 2, 3, 4, 5];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    if (isSolvedOrder(arr)) {
      const tmp = arr[0];
      arr[0] = arr[5];
      arr[5] = tmp;
    }
    return arr;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let svgCounter = 0;

  /**
   * Geometrisches BitApps-Fischlogo (360 x 200), aufgeteilt über viewBox-Ausschnitte (je 120 x 100)
   */
  function buildFishSvg(viewBoxAttr, cssClass) {
    svgCounter += 1;
    const uid = "eggFish_" + svgCounter;
    const cls = cssClass ? ' class="' + cssClass + '"' : "";
    return (
      '<svg' + cls + ' viewBox="' + viewBoxAttr + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      "<defs>" +
      '<linearGradient id="' + uid + '_body" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#38bdf8"/>' +
      '<stop offset="52%" stop-color="#0ea5e9"/>' +
      '<stop offset="100%" stop-color="#1d4ed8"/>' +
      "</linearGradient>" +
      '<linearGradient id="' + uid + '_fin" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#22d3ee"/>' +
      '<stop offset="100%" stop-color="#6366f1"/>' +
      "</linearGradient>" +
      '<linearGradient id="' + uid + '_gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#fde047"/>' +
      '<stop offset="100%" stop-color="#f59e0b"/>' +
      "</linearGradient>" +
      "</defs>" +
      // Dezenter Meeres-Hintergrund mit Koordinatenraster
      '<rect x="0" y="0" width="360" height="200" rx="14" fill="#0f172a"/>' +
      '<circle cx="195" cy="100" r="84" fill="#1e293b" opacity="0.65"/>' +
      '<path d="M18 168 Q 90 152 162 168 T 306 168 T 350 164" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.25"/>' +
      '<path d="M10 182 Q 85 168 160 182 T 310 182" fill="none" stroke="#818cf8" stroke-width="2" opacity="0.2"/>' +
      // Wasserblasen links & oben
      '<circle cx="52" cy="46" r="8" fill="none" stroke="#7dd3fc" stroke-width="2.5" opacity="0.8"/>' +
      '<circle cx="34" cy="70" r="5" fill="#38bdf8" opacity="0.45"/>' +
      '<circle cx="72" cy="28" r="4.5" fill="#bae6fd" opacity="0.7"/>' +
      // Rückenflosse (oben Mitte)
      '<path d="M148 54 C 170 18, 224 18, 242 48 L 210 62 Z" fill="url(#' + uid + '_fin)"/>' +
      // Schwanzflosse (links)
      '<path d="M98 100 L 34 48 C 44 82, 44 118, 34 152 Z" fill="url(#' + uid + '_fin)"/>' +
      '<path d="M92 100 L 52 72 L 52 128 Z" fill="#38bdf8" opacity="0.55"/>' +
      // Bauchflosse (unten Mitte)
      '<path d="M168 144 L 146 178 L 194 154 Z" fill="url(#' + uid + '_gold)"/>' +
      // Hauptkörper (Mitte bis rechts)
      '<path d="M92 100 C 122 46, 232 42, 314 96 C 322 101, 322 107, 314 112 C 232 162, 122 154, 92 100 Z" fill="url(#' + uid + '_body)"/>' +
      // Schuppen-Akzente & Pixel-Bits für BitApps
      '<path d="M150 78 Q 168 100 150 122" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round" opacity="0.7"/>' +
      '<path d="M178 72 Q 198 100 178 128" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round" opacity="0.7"/>' +
      '<path d="M206 76 Q 224 100 206 124" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round" opacity="0.85"/>' +
      '<rect x="122" y="92" width="12" height="12" rx="2" fill="#e0f2fe" opacity="0.8"/>' +
      '<rect x="138" y="106" width="9" height="9" rx="2" fill="#fde047" opacity="0.85"/>' +
      // Seitenflosse
      '<path d="M204 108 C 184 114, 174 130, 186 138 C 204 138, 220 126, 224 112 Z" fill="url(#' + uid + '_gold)"/>' +
      // Kiemenlinie & Fisch-Auge (Biologie + Optik)
      '<path d="M250 70 Q 238 100 250 130" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>' +
      '<circle cx="278" cy="92" r="14" fill="#ffffff"/>' +
      '<circle cx="281" cy="92" r="7.5" fill="#0f172a"/>' +
      '<circle cx="284" cy="89" r="2.8" fill="#ffffff"/>' +
      // Mund & BitApps-Wortmarke
      '<path d="M294 114 Q 306 112 315 104" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>' +
      '<text x="275" y="176" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#7dd3fc" letter-spacing="1.5">BITAPPS</text>' +
      "</svg>"
    );
  }

  function pieceViewBox(pieceIndex) {
    const col = pieceIndex % 3;
    const row = Math.floor(pieceIndex / 3);
    return col * 120 + " " + row * 100 + " 120 100";
  }

  function injectHiddenSpots() {
    SPOTS.forEach(function (spot) {
      const container = document.querySelector(spot.selector);
      if (!container) return;

      // Doppeltes Einfügen vermeiden
      const existing = container.querySelector('[data-egg-id="' + spot.id + '"]');
      if (existing) return;

      // Anker für absolute Positionierung sicherstellen, falls corner/header Klasse
      const computedPos = window.getComputedStyle(container).position;
      if (computedPos === "static") {
        container.style.position = "relative";
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "egg-spot " + spot.posClass;
      btn.setAttribute("data-egg-id", spot.id);
      btn.setAttribute("aria-label", "Verstecktes Puzzleteil " + (spot.pieceIndex + 1) + " entdecken");
      btn.title = "Geheimes Puzzleteil";

      const isFound = state.foundIds.indexOf(spot.id) !== -1;
      if (isFound) {
        btn.classList.add("is-found");
      }

      btn.innerHTML =
        '<span class="egg-spot-glyph" aria-hidden="true">' +
        (isFound ? "✓" : "🧩") +
        "</span>";

      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        collectSpot(spot, btn);
      });

      container.appendChild(btn);
    });
  }

  function collectSpot(spot, btnEl) {
    const already = state.foundIds.indexOf(spot.id) !== -1;
    if (already) {
      openModal();
      return;
    }

    state.foundIds.push(spot.id);
    saveState();

    if (btnEl) {
      btnEl.classList.add("is-found");
      btnEl.innerHTML = '<span class="egg-spot-glyph" aria-hidden="true">✓</span>';
    }

    const Game = window.OpticLab.Game;
    if (Game) {
      Game.playSound("combo");
      Game.addXP(20, "egg_piece_" + spot.id);
      const count = state.foundIds.length;
      if (count < TOTAL_PIECES) {
        Game.showToast(
          "🧩",
          "Geheimes Puzzleteil gefunden! (" + count + "/" + TOTAL_PIECES + ")",
          "Noch " + (TOTAL_PIECES - count) + " Teile im SehLabor versteckt (+20 EP)"
        );
      } else {
        Game.showToast(
          "🐠",
          "Alle 6 Puzzleteile gefunden!",
          "Setze jetzt das geheime Fischlogo im Puzzle zusammen!"
        );
      }
    }

    updateFab();

    if (state.foundIds.length === TOTAL_PIECES) {
      launchWild3DCelebration("found", function () {
        openModal();
      });
    }
  }

  function createFab() {
    fabEl = document.createElement("button");
    fabEl.type = "button";
    fabEl.id = "egg-fab";
    fabEl.className = "egg-fab no-print";
    fabEl.setAttribute("aria-label", "Fischlogo-Suchspiel öffnen");
    fabEl.addEventListener("click", function () {
      openModal();
    });
    document.body.appendChild(fabEl);
    updateFab();
  }

  function updateFab() {
    if (!fabEl) return;
    const count = state.foundIds.length;
    if (state.solved) {
      fabEl.innerHTML = '<span class="egg-fab-icon">🐠</span> <span>Fischlogo ✓</span>';
      fabEl.classList.add("is-solved");
      fabEl.classList.remove("is-ready");
    } else if (count >= TOTAL_PIECES) {
      fabEl.innerHTML = '<span class="egg-fab-icon">🧩</span> <span>Puzzle bereit!</span>';
      fabEl.classList.add("is-ready");
      fabEl.classList.remove("is-solved");
    } else {
      fabEl.innerHTML =
        '<span class="egg-fab-icon">🐟</span> <span>' + count + " / " + TOTAL_PIECES + "</span>";
      fabEl.classList.remove("is-ready", "is-solved");
    }
  }

  function createModal() {
    modalBackdropEl = document.createElement("div");
    modalBackdropEl.id = "egg-modal-backdrop";
    modalBackdropEl.className = "egg-modal-backdrop no-print";
    modalBackdropEl.hidden = true;
    modalBackdropEl.innerHTML =
      '<div id="egg-modal" class="egg-modal" role="dialog" aria-modal="true" aria-labelledby="egg-modal-title">' +
      '  <div class="egg-modal-header">' +
      '    <div>' +
      '      <span class="badge-pill">🐠 Geheim-Suchspiel · Easter Egg</span>' +
      '      <h2 id="egg-modal-title">Das geheime Fischlogo</h2>' +
      "    </div>" +
      '    <button type="button" id="egg-modal-close" class="btn btn-ghost btn-sm" aria-label="Suchspiel schließen">✕ Schließen</button>' +
      "  </div>" +
      '  <div id="egg-modal-body" class="egg-modal-body"></div>' +
      "</div>";

    modalBackdropEl.addEventListener("click", function (ev) {
      if (ev.target === modalBackdropEl) {
        closeModal();
      }
    });

    document.body.appendChild(modalBackdropEl);

    const closeBtn = document.getElementById("egg-modal-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeModal);
    }

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && stage3DEl && !stage3DEl.hidden) {
        close3DStage();
        return;
      }
      if (ev.key === "Escape" && modalBackdropEl && !modalBackdropEl.hidden) {
        closeModal();
      }
    });
  }

  function create3DStage() {
    stage3DEl = document.createElement("div");
    stage3DEl.id = "egg-3d-stage";
    stage3DEl.className = "egg-3d-stage no-print";
    stage3DEl.hidden = true;

    let tilesHtml = "";
    for (let i = 0; i < TOTAL_PIECES; i++) {
      tilesHtml +=
        '<div class="egg-3d-tile egg-3d-tile-' + i + '">' +
        buildFishSvg(pieceViewBox(i), "egg-3d-tile-svg") +
        "</div>";
    }

    stage3DEl.innerHTML =
      '<canvas id="egg-3d-canvas" class="egg-3d-canvas" aria-hidden="true"></canvas>' +
      '<div class="egg-3d-scene" aria-hidden="true">' +
      '  <div class="egg-3d-shockwave"></div>' +
      '  <div class="egg-3d-shockwave is-delay"></div>' +
      '  <div class="egg-3d-orbit-wrap">' +
      '    <div class="egg-3d-ring">' + tilesHtml + "</div>" +
      "  </div>" +
      '  <div class="egg-3d-core">' +
      buildFishSvg("0 0 360 200", "egg-3d-core-svg") +
      "  </div>" +
      "</div>" +
      '<div class="egg-3d-hud" role="dialog" aria-modal="true" aria-labelledby="egg-3d-title">' +
      '  <span id="egg-3d-badge" class="egg-3d-badge"></span>' +
      '  <h2 id="egg-3d-title"></h2>' +
      '  <p id="egg-3d-sub"></p>' +
      '  <button type="button" id="egg-3d-cta" class="btn btn-primary egg-3d-cta"></button>' +
      "</div>";

    stage3DEl.addEventListener("click", function (ev) {
      if (ev.target === stage3DEl) {
        close3DStage();
      }
    });

    document.body.appendChild(stage3DEl);

    const ctaBtn = document.getElementById("egg-3d-cta");
    if (ctaBtn) {
      ctaBtn.addEventListener("click", close3DStage);
    }
  }

  function stop3DCanvas() {
    if (canvas3DRafId !== null) {
      cancelAnimationFrame(canvas3DRafId);
      canvas3DRafId = null;
    }
    if (confetti3DTimer !== null) {
      clearTimeout(confetti3DTimer);
      confetti3DTimer = null;
    }
  }

  function start3DCanvas() {
    stop3DCanvas();
    const canvas = document.getElementById("egg-3d-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function syncSize() {
      canvas.width = window.innerWidth || 1024;
      canvas.height = window.innerHeight || 768;
    }
    syncSize();

    const colors = ["#38bdf8", "#fde047", "#34d399", "#f472b6", "#a78bfa", "#fb923c"];
    const depthMax = 1100;
    const particles = [];

    function spawnParticle(randomZ) {
      const angle = Math.random() * Math.PI * 2;
      const spread = 80 + Math.random() * 540;
      return {
        x: Math.cos(angle) * spread,
        y: Math.sin(angle) * spread,
        z: randomZ ? Math.random() * depthMax + 40 : depthMax,
        vz: 11 + Math.random() * 17,
        size: 4 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 0.24
      };
    }

    for (let i = 0; i < 145; i++) {
      particles.push(spawnParticle(true));
    }

    function tick() {
      if (!stage3DEl || stage3DEl.hidden) {
        stop3DCanvas();
        return;
      }

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        syncSize();
      }

      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.42;
      const focal = Math.min(w, h) * 0.55;

      ctx.fillStyle = "rgba(2, 6, 23, 0.26)";
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const prevZ = p.z;
        p.z -= p.vz;
        p.spin += p.vSpin;

        if (p.z <= 24) {
          particles[i] = spawnParticle(false);
          continue;
        }

        const scale = focal / p.z;
        const prevScale = focal / prevZ;
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        const px = cx + p.x * prevScale;
        const py = cy + p.y * prevScale;
        const r = Math.max(1.5, p.size * scale * 0.85);

        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, r * 0.55);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Rotierender 3D-Kristallsplitter
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.spin);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      canvas3DRafId = requestAnimationFrame(tick);
    }

    canvas3DRafId = requestAnimationFrame(tick);
  }

  function close3DStage() {
    stop3DCanvas();
    if (stage3DEl) {
      stage3DEl.hidden = true;
    }
    const cb = after3DCloseCb;
    after3DCloseCb = null;
    if (typeof cb === "function") {
      cb();
    }
  }

  function launchWild3DCelebration(mode, onAfterClose) {
    if (!stage3DEl) return;

    const badgeEl = document.getElementById("egg-3d-badge");
    const titleEl = document.getElementById("egg-3d-title");
    const subEl = document.getElementById("egg-3d-sub");
    const ctaEl = document.getElementById("egg-3d-cta");

    if (mode === "solved") {
      if (badgeEl) badgeEl.textContent = "🏆 GEHEIMES EASTER EGG GEKNACKT 🏆";
      if (titleEl) titleEl.textContent = "🐠 BITAPPS FISCHLOGO KOMPLETT! ✨";
      if (subEl) {
        subEl.textContent =
          "Abzeichen „Fisch-Detektiv“ & +100 EP wurden deinem Profil gutgeschrieben!";
      }
      if (ctaEl) ctaEl.textContent = "✨ Zur Erfolgsansicht";
    } else {
      if (badgeEl) badgeEl.textContent = "⚡ MEGA-ERFOLG · 6 / 6 PUZZLETEILE ⚡";
      if (titleEl) titleEl.textContent = "🎉 ALLE 6 PUZZLETEILE GEFUNDEN! 🐠";
      if (subEl) {
        subEl.textContent =
          "Stark gemacht! Starte jetzt das interaktive Fischlogo-Puzzle und hol dir dein geheimes Abzeichen!";
      }
      if (ctaEl) ctaEl.textContent = "🧩 Jetzt Fischlogo puzzeln!";
    }

    after3DCloseCb = typeof onAfterClose === "function" ? onAfterClose : null;
    stage3DEl.hidden = false;
    start3DCanvas();

    const Game = window.OpticLab.Game;
    if (Game) {
      Game.playSound("fanfare");
      Game.launchConfetti();
      confetti3DTimer = setTimeout(function () {
        if (window.OpticLab.Game) {
          window.OpticLab.Game.launchConfetti();
        }
      }, 1200);
    }
  }

  function bindFooterTrigger() {
    const copyrightEl = document.getElementById("bitapps-copyright");
    if (!copyrightEl) return;
    copyrightEl.classList.add("bitapps-secret-trigger");
    copyrightEl.title = "Geheimes Fischlogo-Suchspiel öffnen";
    copyrightEl.setAttribute("role", "button");
    copyrightEl.setAttribute("tabindex", "0");

    copyrightEl.addEventListener("click", function () {
      openModal();
    });
    copyrightEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        openModal();
      }
    });
  }

  function openModal() {
    if (!modalBackdropEl) return;
    selectedSlot = null;
    renderModalContent();
    modalBackdropEl.hidden = false;
  }

  function closeModal() {
    if (!modalBackdropEl) return;
    selectedSlot = null;
    modalBackdropEl.hidden = true;
  }

  function buildCluesListHtml() {
    let html = '<ul class="egg-clues-list">';
    SPOTS.forEach(function (spot, idx) {
      const found = state.foundIds.indexOf(spot.id) !== -1;
      const itemClass = found ? "egg-clue-item is-found" : "egg-clue-item";
      const statusBadge = found ? "✓ Gefunden" : "🔍 Noch versteckt";
      html +=
        '<li class="' + itemClass + '">' +
        '  <div class="egg-clue-head">' +
        "    <strong>Teil " + (idx + 1) + " · Reiter „" + escapeHtml(spot.tabLabel) + "“</strong>" +
        '    <span class="egg-clue-status">' + statusBadge + "</span>" +
        "  </div>" +
        "  <p>" + escapeHtml(found ? spot.hint : spot.clue) + "</p>" +
        "</li>";
    });
    html += "</ul>";
    return html;
  }

  function buildPuzzleGridHtml() {
    let html = '<div class="egg-puzzle-grid" role="group" aria-label="3x2 Fischlogo-Puzzle">';
    for (let slot = 0; slot < TOTAL_PIECES; slot++) {
      const pieceIdx = state.boardOrder[slot];
      const isSelected = selectedSlot === slot;
      const isCorrectPos = pieceIdx === slot;
      let cls = "egg-piece-btn";
      if (isSelected) cls += " is-selected";
      if (isCorrectPos) cls += " is-aligned";

      html +=
        '<button type="button" class="' + cls + '" data-slot="' + slot + '" aria-label="Puzzlefeld ' + (slot + 1) + ' (Motivteil ' + (pieceIdx + 1) + ')">' +
        buildFishSvg(pieceViewBox(pieceIdx), "egg-piece-svg") +
        '<span class="egg-piece-num">' + (pieceIdx + 1) + "</span>" +
        "</button>";
    }
    html += "</div>";
    return html;
  }

  function renderModalContent() {
    const body = document.getElementById("egg-modal-body");
    if (!body) return;

    const count = state.foundIds.length;

    if (count < TOTAL_PIECES) {
      body.innerHTML =
        '<div class="egg-collect-phase">' +
        '  <p class="egg-intro">Überall im SehLabor haben sich <strong>6 blaue Puzzleteile</strong> versteckt. Tippe sie an, um das geheime BitApps-Fischlogo freizuschalten! Für jedes Teil gibt es <strong>+20 EP</strong>.</p>' +
        '  <div class="egg-progress-row">' +
        "    <span>Fortschritt: <strong>" + count + " von " + TOTAL_PIECES + " Teilen</strong></span>" +
        '    <div class="xp-bar-track"><div class="xp-bar-fill" style="width:' + Math.round((count / TOTAL_PIECES) * 100) + '%"></div></div>' +
        "  </div>" +
        buildCluesListHtml() +
        "</div>";
      return;
    }

    if (state.solved) {
      body.innerHTML =
        '<div class="egg-solved-phase">' +
        '  <div class="fish-logo-complete">' +
        buildFishSvg("0 0 360 200", "fish-logo-svg") +
        "  </div>" +
        '  <div class="egg-solved-banner">' +
        "    <h3>🐠 Geschafft! Das geheime Fischlogo leuchtet!</h3>" +
        '    <p>Du hast alle 6 Verstecke aufgespürt und das BitApps-Fischlogo richtig zusammengesetzt. Dafür hast du das geheime Abzeichen <strong>„Fisch-Detektiv“</strong> und <strong>+100 EP</strong> erhalten!</p>' +
        '    <div class="egg-solved-actions">' +
        '      <button type="button" id="egg-replay-btn" class="btn btn-secondary btn-sm">Puzzle neu mischen &amp; nochmal legen</button>' +
        '      <button type="button" id="egg-3d-replay-btn" class="btn btn-primary btn-sm">🌀 3D-Show abspielen</button>' +
        "    </div>" +
        "  </div>" +
        "</div>";

      const replayBtn = document.getElementById("egg-replay-btn");
      if (replayBtn) {
        replayBtn.addEventListener("click", function () {
          state.solved = false;
          state.boardOrder = createShuffledOrder();
          selectedSlot = null;
          saveState();
          updateFab();
          renderModalContent();
        });
      }
      const replay3DBtn = document.getElementById("egg-3d-replay-btn");
      if (replay3DBtn) {
        replay3DBtn.addEventListener("click", function () {
          if (modalBackdropEl) modalBackdropEl.hidden = true;
          launchWild3DCelebration("solved", function () {
            openModal();
          });
        });
      }
      return;
    }

    // Aktives 3x2 Tap-to-Swap Puzzle (vollständig iPad-tauglich)
    body.innerHTML =
      '<div class="egg-puzzle-phase">' +
      '  <p class="egg-intro"><strong>Alle 6 Teile gefunden!</strong> Tippe auf dem iPad oder mit der Maus nacheinander <strong>zwei Felder an</strong>, um sie zu tauschen, bis das ganze Fischlogo vollständig erscheint.</p>' +
      buildPuzzleGridHtml() +
      '  <div class="egg-puzzle-actions">' +
      '    <span id="egg-selection-hint" class="egg-selection-hint">' +
      (selectedSlot === null
        ? "Schritt 1: Erstes Puzzleteil antippen"
        : "Feld " + (selectedSlot + 1) + " gewählt — jetzt zweites Feld zum Tauschen antippen!") +
      "    </span>" +
      '    <div class="egg-puzzle-btns">' +
      '      <button type="button" id="egg-3d-replay-btn" class="btn btn-ghost btn-sm">🌀 3D-Show</button>' +
      '      <button type="button" id="egg-shuffle-btn" class="btn btn-ghost btn-sm">🔀 Neu mischen</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    body.querySelectorAll(".egg-piece-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const slot = Number(btn.getAttribute("data-slot"));
        handlePieceTap(slot);
      });
    });

    const shuffleBtn = document.getElementById("egg-shuffle-btn");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", function () {
        state.boardOrder = createShuffledOrder();
        selectedSlot = null;
        saveState();
        renderModalContent();
      });
    }

    const active3DBtn = document.getElementById("egg-3d-replay-btn");
    if (active3DBtn) {
      active3DBtn.addEventListener("click", function () {
        if (modalBackdropEl) modalBackdropEl.hidden = true;
        launchWild3DCelebration("found", function () {
          openModal();
        });
      });
    }
  }

  function handlePieceTap(slot) {
    const Game = window.OpticLab.Game;

    if (selectedSlot === null) {
      selectedSlot = slot;
      if (Game) Game.playSound("tick");
      renderModalContent();
      return;
    }

    if (selectedSlot === slot) {
      selectedSlot = null;
      renderModalContent();
      return;
    }

    // Zwei Felder tauschen
    const tmp = state.boardOrder[selectedSlot];
    state.boardOrder[selectedSlot] = state.boardOrder[slot];
    state.boardOrder[slot] = tmp;
    selectedSlot = null;

    if (isSolvedOrder(state.boardOrder)) {
      state.solved = true;
      saveState();
      updateFab();

      if (modalBackdropEl) {
        modalBackdropEl.hidden = true;
      }

      if (Game) {
        Game.addXP(100, "egg_fish_solved");
        Game.unlockBadge("fish_hunter");
        Game.showToast(
          "🐠",
          "Geheimes Fischlogo gelöst!",
          "Abzeichen „Fisch-Detektiv“ +100 EP freigeschaltet!"
        );
      }

      launchWild3DCelebration("solved", function () {
        openModal();
      });
      return;
    }

    saveState();
    if (Game) Game.playSound("correct");
    renderModalContent();
  }

  function init() {
    injectHiddenSpots();
    createFab();
    createModal();
    create3DStage();
    bindFooterTrigger();
  }

  window.OpticLab.EasterEgg = {
    init: init,
    openModal: openModal,
    launchWild3DCelebration: launchWild3DCelebration,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser
  };
})();
