/* ==========================================================================
   SehLabor — Biologische Selbstversuche (100 % Deutsch)
   1. Nachweis des Blinden Flecks
   2. Farb-Nachbild (Ermüdung der Zapfen)
   3. Klassischer Sehtest (Standard-iPad · 1 m Abstand · DIN EN ISO 8596)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Experiments = (function () {
  const EYETEST_CALIB_KEY = "sehlabor_eyetest_pxmm_v1";
  const STANDARD_IPAD_PX_PER_MM = 132 / 25.4; // 264 PPI physical / DPR 2 => 5,19685 CSS-px/mm
  const VIEW_DISTANCE_MM = 1000; // 1,0 m Betrachtungsabstand
  const BASE_HEIGHT_1M_MM = 2 * VIEW_DISTANCE_MM * Math.tan(((5 / 60) * Math.PI) / 360); // ~1,45444 mm

  const VISUS_ROWS = [
    { visus: 0.1,  label: "0,10", pct: 10,  count: 2 },
    { visus: 0.2,  label: "0,20", pct: 20,  count: 3 },
    { visus: 0.3,  label: "0,30", pct: 30,  count: 4 },
    { visus: 0.4,  label: "0,40", pct: 40,  count: 4 },
    { visus: 0.5,  label: "0,50", pct: 50,  count: 5 },
    { visus: 0.63, label: "0,63", pct: 63,  count: 5 },
    { visus: 0.8,  label: "0,80", pct: 80,  count: 5 },
    { visus: 1.0,  label: "1,00", pct: 100, count: 5, isStandard: true },
    { visus: 1.25, label: "1,25", pct: 125, count: 5 }
  ];

  const SNELLEN_LETTERS = ["C", "D", "E", "F", "H", "K", "N", "P", "R", "T", "V", "Z"];
  const LETTER_PATHS = {
    C: '<path d="M0 0 H5 V1.5 H4 V1 H1 V4 H4 V3.5 H5 V5 H0 Z" fill="#000000"/>',
    D: '<path fill-rule="evenodd" d="M0 0 H4 L5 1 V4 L4 5 H0 Z M1 1 V4 H3.6 L4 3.6 V1.4 L3.6 1 Z" fill="#000000"/>',
    E: '<path d="M0 0 H5 V1 H1 V2 H4 V3 H1 V4 H5 V5 H0 Z" fill="#000000"/>',
    F: '<path d="M0 0 H5 V1 H1 V2 H4 V3 H1 V5 H0 Z" fill="#000000"/>',
    H: '<path d="M0 0 H1 V2 H4 V0 H5 V5 H4 V3 H1 V5 H0 Z" fill="#000000"/>',
    K: '<path d="M0 0 H1 V2 L3.8 0 H5 L2 2.5 L5 5 H3.8 L1 3 V5 H0 Z" fill="#000000"/>',
    N: '<path d="M0 0 H1.1 L3.9 3.6 V0 H5 V5 H3.9 L1.1 1.4 V5 H0 Z" fill="#000000"/>',
    P: '<path fill-rule="evenodd" d="M0 0 H5 V3 H1 V5 H0 Z M1 1 V2 H4 V1 Z" fill="#000000"/>',
    R: '<path fill-rule="evenodd" d="M0 0 H5 V3 H2.8 L5 5 H3.6 L1.5 3 H1 V5 H0 Z M1 1 V2 H4 V1 Z" fill="#000000"/>',
    T: '<path d="M0 0 H5 V1 H3 V5 H2 V1 H0 Z" fill="#000000"/>',
    V: '<path d="M0 0 H1.1 L2.5 3.8 L3.9 0 H5 L3 5 H2 Z" fill="#000000"/>',
    Z: '<path d="M0 0 H5 V1 L1.5 4 H5 V5 H0 V4 L3.5 1 H0 Z" fill="#000000"/>'
  };

  const DIRECTIONS = [
    { deg: 0,   label: "rechts →" },
    { deg: 90,  label: "unten ↓" },
    { deg: 180, label: "links ←" },
    { deg: 270, label: "oben ↑" }
  ];

  let onProgressUpdate = null;
  let bsSwapped = false;
  let bsAnimInterval = null;
  let afterimageInterval = null;

  let eyeState = {
    eye: "right",
    optotype: "letters",
    mode: "chart",
    pxPerMm: STANDARD_IPAD_PX_PER_MM,
    calibOpen: false,
    chartRows: [],
    results: { right: null, left: null },
    partner: {
      active: false,
      finished: false,
      levelIdx: 1,
      hits: 0,
      misses: 0,
      bestIdx: -1,
      currentItem: null
    },
    color: {
      plateIdx: 0,
      answers: {},
      reveal: false,
      finished: false
    }
  };

  /* ---------------- FARBSEHTEST: PSEUDOISOCHROMATISCHE BILDKARTEN ---------------- */
  const COLOR_PLATES = [
    {
      id: "p1",
      seed: 104729,
      digit: "12",
      type: "control",
      badge: "Tafel 1 · Kontrolltafel (für alle sichtbar)",
      options: ["12", "72", "17", "none"],
      fgColors: ["#ef6c2f", "#f48c42", "#e25a24", "#f9a45b"],
      bgColors: ["#4b8ea5", "#63a3b7", "#3c7b91", "#79b4c5"],
      explain: "Die Kontrolltafel 12 erkennen sowohl Menschen mit normalem Farbsehen als auch mit Farbfehlsichtigkeit – sie bestätigt das Testprinzip."
    },
    {
      id: "p2",
      seed: 221953,
      digit: "8",
      type: "rg",
      badge: "Tafel 2 · Rot-Grün-Prüftafel",
      options: ["8", "3", "6", "none"],
      fgColors: ["#d96b43", "#e2835c", "#c95d3b", "#e8966e"],
      bgColors: ["#7e994e", "#93a95f", "#6b8844", "#a4b36c"],
      explain: "Mit intakten Rot- (L) und Grün-Zapfen (M) liest man klar eine 8. Bei einer Rot-Grün-Schwäche verschmelzen die Töne oder erinnern an eine 3."
    },
    {
      id: "p3",
      seed: 334871,
      digit: "74",
      type: "rg",
      badge: "Tafel 3 · Rot-Grün-Verwechslungstafel",
      options: ["74", "21", "71", "none"],
      fgColors: ["#6ba352", "#82b562", "#568f44", "#96c070"],
      bgColors: ["#d97a4b", "#e4945a", "#c76a43", "#dfa665"],
      explain: "Normales Farbsehen erkennt deutlich 74. Bei Rot-Grün-Schwäche wird häufig 21 gelesen oder die Ziffern lösen sich im Punktmuster auf."
    },
    {
      id: "p4",
      seed: 448127,
      digit: "29",
      type: "rg",
      badge: "Tafel 4 · Rot-Grün-Prüftafel",
      options: ["29", "70", "20", "none"],
      fgColors: ["#d45b4b", "#e0765e", "#c44e43", "#ea8d72"],
      bgColors: ["#749368", "#8ca87a", "#5f7e58", "#9cb588"],
      explain: "Trichromaten (alle 3 Zapfentypen aktiv) lesen mühelos 29. Eingeschränkte M-/L-Zapfen verwechseln die Farben oft zu 70."
    },
    {
      id: "p5",
      seed: 559231,
      digit: "5",
      type: "protan",
      badge: "Tafel 5 · Rot-Schwäche (L-Zapfen)",
      options: ["5", "2", "6", "none"],
      fgColors: ["#d45d79", "#e0778e", "#c04d69", "#eb8fa3"],
      bgColors: ["#849483", "#98a396", "#728272", "#a9b2a7"],
      explain: "Diese Tafel prüft besonders die Empfindlichkeit der Rot-Zapfen (L-Zapfen) gegenüber neutralen Grautönen."
    },
    {
      id: "p6",
      seed: 671009,
      digit: "42",
      type: "tritan",
      badge: "Tafel 6 · Blau-Gelb-Prüfung (S-Zapfen)",
      options: ["42", "47", "12", "none"],
      fgColors: ["#647ec9", "#7b92d6", "#536cb8", "#8ea2de"],
      bgColors: ["#b8c25a", "#c9ce6b", "#a3b04f", "#d6d97e"],
      explain: "Diese Karte testet die seltene Blau-Gelb-Schwäche (S-Zapfen): Violettblau und Gelbgrün trennen sich nur bei funktionierenden Blau-Zapfen sauber als 42."
    }
  ];

  const colorPlateCache = {};

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgbJitter(hex, delta) {
    const clean = hex.replace("#", "");
    const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
    const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + delta));
    const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + delta));
    return `rgb(${r},${g},${b})`;
  }

  function buildPlateDots(plate) {
    if (colorPlateCache[plate.id]) return colorPlateCache[plate.id];

    const stencilSize = 200;
    const off = document.createElement("canvas");
    off.width = stencilSize;
    off.height = stencilSize;
    const octx = off.getContext("2d");
    octx.clearRect(0, 0, stencilSize, stencilSize);
    octx.fillStyle = "#000000";
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    const fontSize = plate.digit.length >= 2 ? 92 : 108;
    octx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
    octx.fillText(plate.digit, stencilSize / 2, stencilSize / 2 + 4);
    const imgData = octx.getImageData(0, 0, stencilSize, stencilSize).data;

    function isFgAt(x300, y300) {
      const sx = Math.round((x300 / 300) * stencilSize);
      const sy = Math.round((y300 / 300) * stencilSize);
      if (sx < 0 || sx >= stencilSize || sy < 0 || sy >= stencilSize) return false;
      return imgData[(sy * stencilSize + sx) * 4 + 3] > 110;
    }

    function classifyCircle(x, y, r) {
      const c = isFgAt(x, y);
      const step = r * 0.72;
      if (isFgAt(x + step, y) !== c) return null;
      if (isFgAt(x - step, y) !== c) return null;
      if (isFgAt(x, y + step) !== c) return null;
      if (isFgAt(x, y - step) !== c) return null;
      return c;
    }

    const rng = mulberry32(plate.seed);
    const circles = [];
    const maxRadius = 144;
    const tiers = [
      { minR: 7.0, maxR: 9.4, tries: 850 },
      { minR: 4.5, maxR: 6.9, tries: 2000 },
      { minR: 2.5, maxR: 4.4, tries: 3600 }
    ];

    tiers.forEach(function (tier) {
      for (let t = 0; t < tier.tries; t += 1) {
        const angle = rng() * Math.PI * 2;
        const dist = Math.sqrt(rng()) * (maxRadius - tier.maxR);
        const cx = 150 + Math.cos(angle) * dist;
        const cy = 150 + Math.sin(angle) * dist;
        const rad = tier.minR + rng() * (tier.maxR - tier.minR);

        if (Math.hypot(cx - 150, cy - 150) + rad > maxRadius) continue;

        let overlaps = false;
        for (let k = 0; k < circles.length; k += 1) {
          const other = circles[k];
          const dx = cx - other.x;
          const dy = cy - other.y;
          const minD = rad + other.r + 1.05;
          if (dx * dx + dy * dy < minD * minD) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;

        const fg = classifyCircle(cx, cy, rad);
        if (fg === null) continue;

        const pal = fg ? plate.fgColors : plate.bgColors;
        const baseHex = pal[Math.floor(rng() * pal.length)];
        const jitter = Math.round((rng() - 0.5) * 14);
        circles.push({
          x: cx,
          y: cy,
          r: rad,
          fg: fg,
          color: hexToRgbJitter(baseHex, jitter)
        });
      }
    });

    colorPlateCache[plate.id] = circles;
    return circles;
  }

  function drawColorPlateCanvas(canvas, plate, revealMode) {
    if (!canvas || !plate) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const scale = w / 300;
    ctx.clearRect(0, 0, w, w);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();

    const circles = buildPlateDots(plate);
    for (let i = 0; i < circles.length; i += 1) {
      const c = circles[i];
      ctx.beginPath();
      ctx.arc(c.x * scale, c.y * scale, c.r * scale, 0, Math.PI * 2);
      ctx.fillStyle = revealMode ? (c.fg ? "#0f172a" : "#e2e8f0") : c.color;
      ctx.fill();
    }
  }

  function getColorStats() {
    let answered = 0;
    let totalCorrect = 0;
    let controlCorrect = 0;
    let rgCorrect = 0;
    let tritanCorrect = 0;

    COLOR_PLATES.forEach(function (pl) {
      const ans = eyeState.color.answers[pl.id];
      if (!ans) return;
      answered += 1;
      const ok = ans === pl.digit;
      if (ok) {
        totalCorrect += 1;
        if (pl.type === "control") controlCorrect += 1;
        else if (pl.type === "rg" || pl.type === "protan") rgCorrect += 1;
        else if (pl.type === "tritan") tritanCorrect += 1;
      }
    });

    return {
      answered: answered,
      totalCorrect: totalCorrect,
      totalPlates: COLOR_PLATES.length,
      controlCorrect: controlCorrect,
      rgCorrect: rgCorrect,
      tritanCorrect: tritanCorrect
    };
  }

  function formatOptionLabel(optVal) {
    return optVal === "none" ? "👁️ Keine Zahl erkannt" : optVal;
  }

  let activeExpTab = "blindspot";

  const SUBTAB_LABELS = {
    blindspot: "1. Blinder Fleck",
    afterimage: "2. Farb-Nachbild",
    eyetest: "3. Sehtest & Farbtafeln",
    illusions: "4. Optische Täuschungen"
  };

  function init(callbacks) {
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    loadCalib();
    buildChartRows();
    initSubtabs();
    initBlindSpot();
    initAfterimage();
    initEyeTest();
    initIllusions();
    syncDoneButtons();
  }

  function selectExperiment(expKey, silent) {
    if (!SUBTAB_LABELS[expKey]) return;
    if (activeExpTab === "blindspot" && expKey !== "blindspot" && bsAnimInterval) {
      clearInterval(bsAnimInterval);
      bsAnimInterval = null;
      const animBtn = document.getElementById("bs-animate-btn");
      if (animBtn) animBtn.textContent = "▶ Automatisch hin- und herbewegen";
    }
    if (activeExpTab === "afterimage" && expKey !== "afterimage" && afterimageInterval) {
      clearInterval(afterimageInterval);
      afterimageInterval = null;
      const stim = document.getElementById("afterimage-stimulus");
      const blank = document.getElementById("afterimage-blank");
      const status = document.getElementById("afterimage-status");
      const cd = document.getElementById("afterimage-countdown");
      const sBtn = document.getElementById("afterimage-start-btn");
      if (stim) stim.classList.remove("is-hidden");
      if (blank) blank.classList.add("is-hidden");
      if (status) status.textContent = "Bereit für den Nachbildversuch";
      if (cd) cd.textContent = "15 s";
      if (sBtn) {
        sBtn.disabled = false;
        sBtn.textContent = "15-Sekunden-Versuch beginnen";
      }
    }

    activeExpTab = expKey;
    document.querySelectorAll("[data-exp-tab]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-exp-tab") === expKey);
    });
    document.querySelectorAll("[data-exp-pane]").forEach(function (pane) {
      pane.classList.toggle("is-active", pane.getAttribute("data-exp-pane") === expKey);
    });
    if (!silent && window.OpticLab.Game) {
      window.OpticLab.Game.playSound("tick");
    }
  }

  function initSubtabs() {
    document.querySelectorAll("[data-exp-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectExperiment(btn.getAttribute("data-exp-tab"), false);
      });
    });
    selectExperiment(activeExpTab, true);
  }

  function recordExpProgress(expId) {
    window.OpticLab.Progress.markExperimentTried(expId);
    syncDoneButtons();
    if (window.OpticLab.Game) {
      window.OpticLab.Game.addXP(40, "exp_" + expId);
      window.OpticLab.Game.checkProgressBadges();
    }
    onProgressUpdate();
  }

  function syncDoneButtons() {
    const tried = window.OpticLab.Progress.getExperimentsTried();
    const pairs = [
      { id: "exp-blindspot-done-btn", key: "blindspot" },
      { id: "exp-afterimage-done-btn", key: "afterimage" },
      { id: "exp-eyetest-done-btn", key: "eyetest" },
      { id: "exp-illusions-done-btn", key: "illusions" }
    ];
    pairs.forEach(function (pair) {
      const btn = document.getElementById(pair.id);
      if (btn) {
        if (tried.has(pair.key)) {
          btn.textContent = "Selbstversuch durchgeführt ✓";
          btn.classList.add("btn-primary");
          btn.classList.remove("btn-secondary");
        } else {
          btn.textContent = "Als durchgeführt markieren ✓";
          btn.classList.remove("btn-primary");
          btn.classList.add("btn-secondary");
        }
      }
    });

    document.querySelectorAll("[data-exp-tab]").forEach(function (tabBtn) {
      const key = tabBtn.getAttribute("data-exp-tab");
      const base = SUBTAB_LABELS[key];
      if (base) {
        tabBtn.textContent = tried.has(key) ? base + " ✓" : base;
      }
    });
  }

  function initBlindSpot() {
    const arena = document.getElementById("blindspot-arena");
    const dot = document.getElementById("bs-dot");
    const slider = document.getElementById("bs-slider");
    const valEl = document.getElementById("bs-slider-val");
    const animBtn = document.getElementById("bs-animate-btn");
    const swapBtn = document.getElementById("bs-swap-btn");
    const doneBtn = document.getElementById("exp-blindspot-done-btn");

    function updateDotPos() {
      const pct = Number(slider.value);
      valEl.textContent = pct + " %";
      if (!bsSwapped) {
        dot.style.left = pct + "%";
      } else {
        dot.style.left = (100 - pct) + "%";
      }
    }

    slider.addEventListener("input", updateDotPos);

    swapBtn.addEventListener("click", function () {
      bsSwapped = !bsSwapped;
      arena.classList.toggle("is-swapped", bsSwapped);
      swapBtn.textContent = bsSwapped
        ? "Rechtes Auge prüfen (Seiten zurückwechseln)"
        : "Linkes Auge prüfen (Seiten wechseln)";
      updateDotPos();
    });

    animBtn.addEventListener("click", function () {
      if (bsAnimInterval) {
        clearInterval(bsAnimInterval);
        bsAnimInterval = null;
        animBtn.textContent = "▶ Automatisch hin- und herbewegen";
        return;
      }
      let dir = 1;
      animBtn.textContent = "⏸ Bewegung anhalten";
      bsAnimInterval = setInterval(function () {
        let v = Number(slider.value) + dir * 1;
        if (v >= 92) { v = 92; dir = -1; }
        if (v <= 28) { v = 28; dir = 1; }
        slider.value = v;
        updateDotPos();
      }, 95);
    });

    doneBtn.addEventListener("click", function () {
      recordExpProgress("blindspot");
    });

    updateDotPos();
  }

  function initAfterimage() {
    const stimulus = document.getElementById("afterimage-stimulus");
    const blank = document.getElementById("afterimage-blank");
    const status = document.getElementById("afterimage-status");
    const countdown = document.getElementById("afterimage-countdown");
    const startBtn = document.getElementById("afterimage-start-btn");
    const resetBtn = document.getElementById("afterimage-reset-btn");
    const doneBtn = document.getElementById("exp-afterimage-done-btn");

    function resetPattern() {
      if (afterimageInterval) {
        clearInterval(afterimageInterval);
        afterimageInterval = null;
      }
      stimulus.classList.remove("is-hidden");
      blank.classList.add("is-hidden");
      status.textContent = "Bereit für den Nachbildversuch";
      countdown.textContent = "15 s";
      startBtn.disabled = false;
      startBtn.textContent = "15-Sekunden-Versuch beginnen";
    }

    startBtn.addEventListener("click", function () {
      resetPattern();
      let remaining = 15;
      startBtn.disabled = true;
      startBtn.textContent = "Mittelpunkt ruhig fixieren...";
      status.textContent = "Blick fest auf den schwarzen Punkt in der Mitte richten!";
      countdown.textContent = remaining + " s";

      afterimageInterval = setInterval(function () {
        remaining -= 1;
        if (remaining > 0) {
          countdown.textContent = remaining + " s";
        } else {
          clearInterval(afterimageInterval);
          afterimageInterval = null;
          stimulus.classList.add("is-hidden");
          blank.classList.remove("is-hidden");
          status.textContent = "Jetzt auf die weiße Fläche schauen – das Nachbild in den Gegenfarben erscheint!";
          countdown.textContent = "0 s ✓";
          startBtn.disabled = false;
          startBtn.textContent = "Versuch wiederholen";

          recordExpProgress("afterimage");
        }
      }, 1000);
    });

    resetBtn.addEventListener("click", resetPattern);

    doneBtn.addEventListener("click", function () {
      recordExpProgress("afterimage");
    });
  }

  /* ========================================================================
     SELBSTVERSUCH 3: KLASSISCHER SEHTEST (STANDARD-IPAD · 1 M ABSTAND)
     ======================================================================== */
  function loadCalib() {
    try {
      const saved = parseFloat(localStorage.getItem(EYETEST_CALIB_KEY));
      if (Number.isFinite(saved) && saved >= 3.2 && saved <= 7.5) {
        eyeState.pxPerMm = saved;
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function saveCalib(pxPerMm) {
    eyeState.pxPerMm = Math.max(3.2, Math.min(7.5, Number(pxPerMm) || STANDARD_IPAD_PX_PER_MM));
    try {
      localStorage.setItem(EYETEST_CALIB_KEY, eyeState.pxPerMm.toFixed(4));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function randomPick(arr, excludeValue) {
    const pool = excludeValue !== undefined && arr.length > 1
      ? arr.filter(function (x) { return x !== excludeValue; })
      : arr;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generateOptotypeItem(type, prevValue) {
    if (type === "letters") {
      const ch = randomPick(SNELLEN_LETTERS, prevValue);
      return { type: "letters", value: ch, solution: "Buchstabe " + ch };
    }
    const dir = randomPick(DIRECTIONS, prevValue ? DIRECTIONS.find(function (d) { return d.deg === prevValue; }) : undefined);
    return {
      type: type,
      value: dir.deg,
      solution: "Öffnung nach " + dir.label
    };
  }

  function buildChartRows() {
    eyeState.chartRows = VISUS_ROWS.map(function (row) {
      const items = [];
      let prev = null;
      for (let i = 0; i < row.count; i += 1) {
        const item = generateOptotypeItem(eyeState.optotype, prev);
        prev = item.value;
        items.push(item);
      }
      return items;
    });
  }

  function renderOptotypeSvg(item, sizePx) {
    const px = Math.max(4, Number(sizePx) || 10).toFixed(2);
    const style = `width:${px}px;height:${px}px;`;
    if (item.type === "letters") {
      const path = LETTER_PATHS[item.value] || LETTER_PATHS.E;
      return `<svg class="eyetest-optotype-svg" viewBox="0 0 5 5" style="${style}" shape-rendering="geometricPrecision" aria-hidden="true">${path}</svg>`;
    }
    if (item.type === "snellen-e") {
      return `<svg class="eyetest-optotype-svg" viewBox="0 0 5 5" style="${style}" shape-rendering="geometricPrecision" aria-hidden="true"><g transform="rotate(${item.value} 2.5 2.5)"><path d="M0 0 H5 V1 H1 V2 H4.5 V3 H1 V4 H5 V5 H0 Z" fill="#000000"/></g></svg>`;
    }
    // Landolt-Ring DIN EN ISO 8596 (Außen-Ø 100 = 5', Innen-Ø 60, Strich & Öffnung 20 = 1')
    return `<svg class="eyetest-optotype-svg" viewBox="0 0 100 100" style="${style}" shape-rendering="geometricPrecision" aria-hidden="true"><g transform="rotate(${item.value} 50 50)"><path d="M 98.99 60 A 50 50 0 1 1 98.99 40 L 78.28 40 A 30 30 0 1 0 78.28 60 Z" fill="#000000"/></g></svg>`;
  }

  function optotypeHeightMm(visus) {
    return BASE_HEIGHT_1M_MM / visus;
  }

  function optotypeHeightPx(visus) {
    return optotypeHeightMm(visus) * eyeState.pxPerMm;
  }

  function interpretVisus(row) {
    if (!row) return "Noch nicht geprüft";
    if (row.visus >= 1.0) return "Normale bis überdurchschnittliche Sehschärfe";
    if (row.visus >= 0.8) return "Nahe am Normbereich (eventuell 1 m Abstand / Licht prüfen)";
    if (row.visus >= 0.5) return "Leicht reduziert — mit Brille wiederholen bzw. optisch prüfen lassen";
    return "Deutlich unter 0,50 — bei Bedarf Sehhilfe beim Optiker/Augenarzt abklären";
  }

  function startPartnerTest() {
    eyeState.partner = {
      active: true,
      finished: false,
      levelIdx: 1, // startet bei Visus 0,20
      hits: 0,
      misses: 0,
      bestIdx: -1,
      currentItem: generateOptotypeItem(eyeState.optotype, null)
    };
    renderEyeTest();
  }

  function saveVisusResult(rowIdx) {
    const row = VISUS_ROWS[rowIdx] || null;
    eyeState.results[eyeState.eye] = row;
    if (row) {
      recordExpProgress("eyetest");
    }
  }

  function handlePartnerAnswer(isHit) {
    const p = eyeState.partner;
    if (!p.active || p.finished) return;

    if (isHit) {
      p.hits += 1;
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
      if (p.hits >= 2) {
        p.bestIdx = p.levelIdx;
        if (p.levelIdx < VISUS_ROWS.length - 1) {
          p.levelIdx += 1;
          p.hits = 0;
          p.misses = 0;
        } else {
          p.finished = true;
          saveVisusResult(p.bestIdx);
          renderEyeTest();
          return;
        }
      }
    } else {
      p.misses += 1;
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
      if (p.misses >= 2) {
        p.finished = true;
        saveVisusResult(p.bestIdx >= 0 ? p.bestIdx : 0);
        renderEyeTest();
        return;
      }
    }

    p.currentItem = generateOptotypeItem(eyeState.optotype, p.currentItem ? p.currentItem.value : null);
    renderEyeTest();
  }

  function renderEyeTest() {
    const root = document.getElementById("eyetest-root");
    if (!root) return;

    const rightRes = eyeState.results.right;
    const leftRes = eyeState.results.left;
    const activeRes = eyeState.results[eyeState.eye];
    const ecWidthPx = Math.round(85.6 * eyeState.pxPerMm);
    const isDefaultIpad = Math.abs(eyeState.pxPerMm - STANDARD_IPAD_PX_PER_MM) < 0.05;

    let stageHtml = "";
    if (eyeState.mode === "chart") {
      const rowsHtml = VISUS_ROWS.map(function (row, idx) {
        const hMm = optotypeHeightMm(row.visus);
        const hPx = optotypeHeightPx(row.visus);
        const gapPx = Math.max(6, Math.round(hPx * 0.65));
        const svgs = (eyeState.chartRows[idx] || []).map(function (item) {
          return renderOptotypeSvg(item, hPx);
        }).join("");
        const isSelected = activeRes && activeRes.visus === row.visus;
        return `
          <button type="button"
            class="eyetest-row ${row.isStandard ? "is-standard-row" : ""} ${isSelected ? "is-selected-visus" : ""}"
            data-visus-idx="${idx}"
            title="Zeile als kleinste sicher gelesene Reihe (Visus ${row.label}) speichern">
            <span class="eyetest-row-visus mono-readout">
              <strong>${row.label}</strong>
              <small>${row.pct} %</small>
            </span>
            <span class="eyetest-optotypes" style="gap:${gapPx}px;">
              ${svgs}
            </span>
            <span class="eyetest-row-mm mono-readout">${hMm.toFixed(1).replace(".", ",")} mm</span>
          </button>
        `;
      }).join("");

      stageHtml = `
        <div class="eyetest-board" role="region" aria-label="Kalibrierte Sehtafel für 1 Meter Abstand">
          <div class="eyetest-board-head">
            <span>Sehtafel · 1,0 m Abstand (${eyeState.eye === "right" ? "Rechtes Auge" : "Linkes Auge"})</span>
            <button type="button" class="btn btn-ghost btn-sm" id="eyetest-shuffle-btn">🔀 Zeichen neu mischen</button>
          </div>
          <div class="eyetest-rows-list">${rowsHtml}</div>
          <p class="eyetest-board-hint">Tippe unten auf die <strong>kleinste Zeile</strong>, die noch fehlerfrei gelesen werden konnte, um deinen Visus zu speichern.</p>
        </div>
      `;
    } else if (eyeState.mode === "color") {
      const stats = getColorStats();
      const cs = eyeState.color;

      const navHtml = COLOR_PLATES.map(function (pl, idx) {
        const ans = cs.answers[pl.id];
        const ok = ans === pl.digit;
        const statusCls = ans ? (ok ? "is-correct-plate" : "is-wrong-plate") : "";
        const activeCls = !cs.finished && cs.plateIdx === idx ? "is-active-plate" : "";
        return `
          <button type="button" class="colorplate-step-btn ${statusCls} ${activeCls}" data-color-jump="${idx}">
            Tafel ${idx + 1} ${ans ? (ok ? "✓" : "✗") : ""}
          </button>
        `;
      }).join("");

      if (cs.finished) {
        let diagTitle = "Unauffälliges Farbsehen erkannt";
        let diagText = "Du hast alle 6 pseudoisochromatischen Farbtafeln sicher erkannt! Alle drei Zapfentypen (Rot-, Grün- und Blau-Zapfen) arbeiten gut zusammen.";
        if (stats.totalCorrect < 6) {
          if (stats.rgCorrect < 4) {
            diagTitle = "Hinweis auf mögliche Rot-Grün-Sehschwäche";
            diagText = `Bei den Rot-Grün-Tafeln wurden ${stats.rgCorrect} von 4 Zahlen erkannt. Etwa 8 % der Jungen und 0,4 % der Mädchen haben eine angeborene (X-chromosomal vererbte) Rot-Grün-Schwäche – im Alltag meist kaum einschränkend, beim Augenarzt aber genau testbar.`;
          } else if (stats.tritanCorrect < 1) {
            diagTitle = "Hinweis auf Blau-Gelb-Tafel (S-Zapfen)";
            diagText = "Die Rot-Grün-Tafeln waren komplett sicher, nur die Blau-Gelb-Tafel wurde verwechselt. Falls Night Shift oder Blaulichtfilter aktiv waren, wiederhole Tafel 6 bitte mit deaktiviertem Filter!";
          } else {
            diagTitle = "Teilweise verwechselt — Bildschirmlicht prüfen";
            diagText = `Du hast ${stats.totalCorrect} von 6 Tafeln erkannt. Prüfe, ob Blaulichtfilter aus ist und gutes Raumlicht herrscht.`;
          }
        }

        stageHtml = `
          <div class="eyetest-board colorplate-stage" role="region" aria-label="Auswertung Farbsehtest">
            <div class="eyetest-board-head" style="width:100%;">
              <span>🎨 Auswertung · Farbseh-Bildkarten</span>
              <span class="status-pill ${stats.totalCorrect === 6 ? "status-good" : "status-warn"}">${stats.totalCorrect} / ${stats.totalPlates} erkannt</span>
            </div>
            <div class="colorplate-summary-box">
              <h3>${diagTitle}</h3>
              <p>${diagText}</p>
              <div class="colorplate-summary-grid">
                <div class="eyetest-result-tile">
                  <span>Kontrolltafel</span>
                  <strong>${stats.controlCorrect} / 1</strong>
                </div>
                <div class="eyetest-result-tile">
                  <span>Rot-Grün-Tafeln</span>
                  <strong>${stats.rgCorrect} / 4</strong>
                </div>
                <div class="eyetest-result-tile">
                  <span>Blau-Gelb-Tafel</span>
                  <strong>${stats.tritanCorrect} / 1</strong>
                </div>
              </div>
              <p class="colorplate-disclaimer">
                💡 Hinweis: Farbtemperatur des Displays (z. B. True Tone / Blaulichtfilter) kann das Ergebnis verfälschen. Dieser Schulversuch ersetzt keine augenärztliche Diagnose (Anomaloskop).
              </p>
              <div class="inline-actions" style="justify-content:center; margin-top:12px;">
                <button type="button" class="btn btn-primary" id="colorplate-restart-btn">↻ Farbsehtest neu starten</button>
                <button type="button" class="btn btn-secondary" id="colorplate-review-btn">🔍 Einzelne Tafeln ansehen</button>
              </div>
            </div>
          </div>
        `;
      } else {
        const plate = COLOR_PLATES[cs.plateIdx] || COLOR_PLATES[0];
        const chosen = cs.answers[plate.id];
        const isCorrect = chosen === plate.digit;

        const optsHtml = plate.options.map(function (optVal) {
          let cls = "";
          if (chosen) {
            if (optVal === plate.digit) cls = "is-correct";
            else if (chosen === optVal) cls = "is-wrong";
          }
          return `
            <button type="button" class="colorplate-opt-btn ${cls}" data-color-opt="${optVal}" ${chosen ? "disabled" : ""}>
              ${formatOptionLabel(optVal)}
            </button>
          `;
        }).join("");

        stageHtml = `
          <div class="eyetest-board colorplate-stage" role="region" aria-label="Farbsehtest Bildkarte ${cs.plateIdx + 1}">
            <div class="colorplate-notice">
              💡 <strong>Tipp:</strong> Schalte vor dem Test kurz <em>Blaulichtfilter / Night Shift</em> am iPad/PC aus, damit die Farben exakt dargestellt werden.
            </div>
            <div class="colorplate-nav">${navHtml}</div>
            <div class="eyetest-board-head" style="width:100%;">
              <span><strong>${plate.badge}</strong> (${cs.plateIdx + 1} / ${COLOR_PLATES.length})</span>
              ${chosen
                ? `<button type="button" class="btn btn-secondary btn-sm" id="colorplate-reveal-btn">${cs.reveal ? "🎨 Originalfarben" : "🔍 Kontrast-Auflösung"}</button>`
                : `<span class="muted-note" style="color:#475569;">Welche Zahl erkennst du?</span>`}
            </div>

            <div class="colorplate-canvas-wrap">
              <canvas id="eyetest-color-canvas" class="colorplate-canvas" width="600" height="600" aria-label="Pseudoisochromatische Farbtafel ${cs.plateIdx + 1}"></canvas>
            </div>

            <div class="colorplate-options">${optsHtml}</div>

            ${chosen ? `
              <div class="quiz-feedback ${isCorrect ? "correct" : "wrong"}" style="width:100%; max-width:600px; text-align:left;">
                <strong>${isCorrect ? `✓ Richtig erkannt (${plate.digit})!` : `Zahl auf der Tafel: ${plate.digit}`}</strong> ${plate.explain}
              </div>
              <div class="inline-actions" style="justify-content:center;">
                ${cs.plateIdx < COLOR_PLATES.length - 1
                  ? `<button type="button" class="btn btn-primary" id="colorplate-next-btn">Nächste Bildkarte →</button>`
                  : `<button type="button" class="btn btn-primary" id="colorplate-finish-btn">📊 Farbseh-Auswertung anzeigen</button>`}
              </div>
            ` : ""}
          </div>
        `;
      }
    } else {
      const p = eyeState.partner;
      if (!p.active) {
        stageHtml = `
          <div class="eyetest-board eyetest-partner-stage">
            <h3>🎯 Geführter Partner-Einzeltest (${eyeState.eye === "right" ? "Rechtes Auge" : "Linkes Auge"})</h3>
            <p>Ideal zu zweit mit einem Standard-iPad in <strong>1 m Entfernung</strong>: Es erscheint jeweils nur <strong>ein</strong> kalibriertes Einzelzeichen, damit nichts auswendig gelernt wird. Nach 2 Treffern pro Stufe wird das Zeichen automatisch kleiner.</p>
            <button type="button" class="btn btn-primary" id="eyetest-partner-start-btn">▶ Einzeltest für ${eyeState.eye === "right" ? "Rechtes Auge" : "Linkes Auge"} starten</button>
          </div>
        `;
      } else if (p.finished) {
        const finalRow = VISUS_ROWS[p.bestIdx >= 0 ? p.bestIdx : 0];
        stageHtml = `
          <div class="eyetest-board eyetest-partner-stage">
            <span class="status-pill status-good">✓ Einzeltest abgeschlossen</span>
            <h3>Ergebnis (${eyeState.eye === "right" ? "Rechtes Auge" : "Linkes Auge"}): Visus ${finalRow.label} (${finalRow.pct} %)</h3>
            <p>${interpretVisus(finalRow)}</p>
            <div class="inline-actions" style="justify-content:center;">
              <button type="button" class="btn btn-primary" id="eyetest-partner-restart-btn">↻ Diesen Test wiederholen</button>
              <button type="button" class="btn btn-secondary" id="eyetest-switch-other-eye-btn">👁️ Jetzt ${eyeState.eye === "right" ? "Linkes Auge" : "Rechtes Auge"} testen</button>
            </div>
          </div>
        `;
      } else {
        const row = VISUS_ROWS[p.levelIdx];
        const hPx = optotypeHeightPx(row.visus);
        const hMm = optotypeHeightMm(row.visus);
        stageHtml = `
          <div class="eyetest-board eyetest-partner-stage">
            <div class="eyetest-board-head" style="width:100%;">
              <span>Stufe: <strong>Visus ${row.label} (${row.pct} %)</strong> · ${hMm.toFixed(1).replace(".", ",")} mm</span>
              <span class="mono-readout">Treffer ${p.hits}/2 · Fehler ${p.misses}/2</span>
            </div>
            <div class="eyetest-single-box">
              ${renderOptotypeSvg(p.currentItem, hPx)}
            </div>
            <div class="eyetest-partner-actions">
              <button type="button" class="btn btn-primary" id="eyetest-hit-btn">✓ Richtig erkannt</button>
              <button type="button" class="btn btn-secondary" id="eyetest-miss-btn">✗ Nicht erkannt</button>
            </div>
            <p class="eyetest-helper-solution">Helfer-Lösung auf dem iPad: <strong>${p.currentItem.solution}</strong></p>
          </div>
        `;
      }
    }

    root.innerHTML = `
      <div class="eyetest-toolbar">
        ${eyeState.mode !== "color" ? `
          <div class="eyetest-btn-group" role="group" aria-label="Geprüftes Auge wählen">
            <button type="button" class="btn btn-sm ${eyeState.eye === "right" ? "btn-primary" : "btn-secondary"}" data-eye-pick="right">
              👁️ Rechtes Auge ${rightRes ? `(${rightRes.label})` : ""}
            </button>
            <button type="button" class="btn btn-sm ${eyeState.eye === "left" ? "btn-primary" : "btn-secondary"}" data-eye-pick="left">
              👁️ Linkes Auge ${leftRes ? `(${leftRes.label})` : ""}
            </button>
          </div>

          <div class="eyetest-btn-group" role="group" aria-label="Sehzeichen wählen">
            <button type="button" class="btn btn-sm ${eyeState.optotype === "letters" ? "btn-primary" : "btn-ghost"}" data-opto-pick="letters">🔠 Buchstaben</button>
            <button type="button" class="btn btn-sm ${eyeState.optotype === "landolt" ? "btn-primary" : "btn-ghost"}" data-opto-pick="landolt">⭕ Landolt-Ringe</button>
            <button type="button" class="btn btn-sm ${eyeState.optotype === "snellen-e" ? "btn-primary" : "btn-ghost"}" data-opto-pick="snellen-e">🇪 E-Haken</button>
          </div>
        ` : ""}

        <div class="eyetest-btn-group" role="group" aria-label="Testmodus wählen">
          <button type="button" class="btn btn-sm ${eyeState.mode === "chart" ? "btn-primary" : "btn-ghost"}" data-mode-pick="chart">📋 Sehtafel</button>
          <button type="button" class="btn btn-sm ${eyeState.mode === "partner" ? "btn-primary" : "btn-ghost"}" data-mode-pick="partner">🎯 Partner-Einzeltest</button>
          <button type="button" class="btn btn-sm ${eyeState.mode === "color" ? "btn-primary" : "btn-ghost"}" data-mode-pick="color">🎨 Farbsehtest (Bildkarten)</button>
          ${eyeState.mode !== "color" ? `<button type="button" class="btn btn-sm btn-ghost" id="eyetest-calib-toggle">📏 Kalibrierung (${isDefaultIpad ? "Standard-iPad" : eyeState.pxPerMm.toFixed(2).replace(".", ",") + " px/mm"})</button>` : ""}
        </div>
      </div>

      ${eyeState.calibOpen && eyeState.mode !== "color" ? `
        <div class="eyetest-calib-card">
          <div class="eyetest-calib-head">
            <strong>📏 Bildschirm-Kalibrierung (Standardwert: Standard-iPad 264 PPI = 5,20 CSS-px/mm)</strong>
            <button type="button" class="btn btn-secondary btn-sm" id="eyetest-calib-reset">Standard-iPad wiederherstellen</button>
          </div>
          <p class="muted-note" style="margin:6px 0 10px;">
            Für Standard-iPads (9,7&Prime;, 10,2&Prime;, 10,9&Prime;) passt die Werkskalibrierung exakt. Auf einem anderen Bildschirm kannst du eine echte Bank-/EC-Karte (Breite <strong>85,6 mm</strong>) an diesen Rahmen anlegen und den Regler anpassen:
          </p>
          <div class="eyetest-ec-wrap">
            <div class="eyetest-ec-card" style="width:${ecWidthPx}px;">
              <span>EC-Karten-Referenz (85,6 mm)</span>
              <small class="mono-readout">${ecWidthPx} CSS-px</small>
            </div>
          </div>
          <div class="eyetest-calib-slider-row">
            <input type="range" id="eyetest-calib-slider" min="3.2" max="7.5" step="0.02" value="${eyeState.pxPerMm.toFixed(2)}" />
            <span class="mono-readout"><strong>${eyeState.pxPerMm.toFixed(2).replace(".", ",")} px/mm</strong></span>
          </div>
        </div>
      ` : ""}

      ${stageHtml}

      <div class="eyetest-results-bar">
        <div class="eyetest-result-tile">
          <span>Rechtes Auge (RA)</span>
          <strong>${rightRes ? `Visus ${rightRes.label} (${rightRes.pct} %)` : "noch offen"}</strong>
          <small class="muted-note">${interpretVisus(rightRes)}</small>
        </div>
        <div class="eyetest-result-tile">
          <span>Linkes Auge (LA)</span>
          <strong>${leftRes ? `Visus ${leftRes.label} (${leftRes.pct} %)` : "noch offen"}</strong>
          <small class="muted-note">${interpretVisus(leftRes)}</small>
        </div>
        <div class="eyetest-result-tile">
          <span>🎨 Farbsehen (6 Tafeln)</span>
          <strong>${getColorStats().answered > 0 ? `${getColorStats().totalCorrect} / ${getColorStats().totalPlates} erkannt` : "noch offen"}</strong>
          <small class="muted-note">${getColorStats().answered === COLOR_PLATES.length ? "Vollständig geprüft (L/M/S-Zapfen)" : "Rot-Grün & Blau-Gelb Test"}</small>
        </div>
      </div>
    `;

    if (eyeState.mode === "color" && !eyeState.color.finished) {
      const canvas = document.getElementById("eyetest-color-canvas");
      const activePlate = COLOR_PLATES[eyeState.color.plateIdx] || COLOR_PLATES[0];
      drawColorPlateCanvas(canvas, activePlate, eyeState.color.reveal);
    }

    bindEyeTestEvents();
  }

  function bindEyeTestEvents() {
    document.querySelectorAll("[data-eye-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        eyeState.eye = btn.getAttribute("data-eye-pick");
        if (eyeState.mode === "partner" && eyeState.partner.finished) {
          startPartnerTest();
          return;
        }
        renderEyeTest();
      });
    });

    document.querySelectorAll("[data-opto-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        eyeState.optotype = btn.getAttribute("data-opto-pick");
        buildChartRows();
        if (eyeState.mode === "partner" && eyeState.partner.active && !eyeState.partner.finished) {
          eyeState.partner.currentItem = generateOptotypeItem(eyeState.optotype, null);
        }
        renderEyeTest();
      });
    });

    document.querySelectorAll("[data-mode-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        eyeState.mode = btn.getAttribute("data-mode-pick");
        renderEyeTest();
      });
    });

    const shuffleBtn = document.getElementById("eyetest-shuffle-btn");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", function () {
        buildChartRows();
        renderEyeTest();
      });
    }

    document.querySelectorAll("[data-visus-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = Number(btn.getAttribute("data-visus-idx"));
        saveVisusResult(idx);
        if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
        renderEyeTest();
      });
    });

    const startPartnerBtn = document.getElementById("eyetest-partner-start-btn");
    if (startPartnerBtn) startPartnerBtn.addEventListener("click", startPartnerTest);

    const restartPartnerBtn = document.getElementById("eyetest-partner-restart-btn");
    if (restartPartnerBtn) restartPartnerBtn.addEventListener("click", startPartnerTest);

    const switchEyeBtn = document.getElementById("eyetest-switch-other-eye-btn");
    if (switchEyeBtn) {
      switchEyeBtn.addEventListener("click", function () {
        eyeState.eye = eyeState.eye === "right" ? "left" : "right";
        startPartnerTest();
      });
    }

    const hitBtn = document.getElementById("eyetest-hit-btn");
    if (hitBtn) hitBtn.addEventListener("click", function () { handlePartnerAnswer(true); });

    const missBtn = document.getElementById("eyetest-miss-btn");
    if (missBtn) missBtn.addEventListener("click", function () { handlePartnerAnswer(false); });

    const calibToggle = document.getElementById("eyetest-calib-toggle");
    if (calibToggle) {
      calibToggle.addEventListener("click", function () {
        eyeState.calibOpen = !eyeState.calibOpen;
        renderEyeTest();
      });
    }

    const calibSlider = document.getElementById("eyetest-calib-slider");
    if (calibSlider) {
      calibSlider.addEventListener("input", function () {
        saveCalib(parseFloat(calibSlider.value));
        renderEyeTest();
      });
    }

    const calibReset = document.getElementById("eyetest-calib-reset");
    if (calibReset) {
      calibReset.addEventListener("click", function () {
        saveCalib(STANDARD_IPAD_PX_PER_MM);
        renderEyeTest();
      });
    }

    /* Farbsehtest Events */
    document.querySelectorAll("[data-color-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        eyeState.color.plateIdx = Number(btn.getAttribute("data-color-jump")) || 0;
        eyeState.color.finished = false;
        eyeState.color.reveal = false;
        renderEyeTest();
      });
    });

    document.querySelectorAll("[data-color-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const val = btn.getAttribute("data-color-opt");
        const plate = COLOR_PLATES[eyeState.color.plateIdx];
        if (!plate) return;
        eyeState.color.answers[plate.id] = val;
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound(val === plate.digit ? "correct" : "tick");
        }
        const allDone = COLOR_PLATES.every(function (p) { return !!eyeState.color.answers[p.id]; });
        if (allDone) {
          recordExpProgress("eyetest");
        }
        renderEyeTest();
      });
    });

    const revealBtn = document.getElementById("colorplate-reveal-btn");
    if (revealBtn) {
      revealBtn.addEventListener("click", function () {
        eyeState.color.reveal = !eyeState.color.reveal;
        renderEyeTest();
      });
    }

    const nextPlateBtn = document.getElementById("colorplate-next-btn");
    if (nextPlateBtn) {
      nextPlateBtn.addEventListener("click", function () {
        if (eyeState.color.plateIdx < COLOR_PLATES.length - 1) {
          eyeState.color.plateIdx += 1;
          eyeState.color.reveal = false;
          renderEyeTest();
        }
      });
    }

    const finishPlateBtn = document.getElementById("colorplate-finish-btn");
    if (finishPlateBtn) {
      finishPlateBtn.addEventListener("click", function () {
        eyeState.color.finished = true;
        recordExpProgress("eyetest");
        renderEyeTest();
      });
    }

    const restartPlateBtn = document.getElementById("colorplate-restart-btn");
    if (restartPlateBtn) {
      restartPlateBtn.addEventListener("click", function () {
        eyeState.color = { plateIdx: 0, answers: {}, reveal: false, finished: false };
        renderEyeTest();
      });
    }

    const reviewPlateBtn = document.getElementById("colorplate-review-btn");
    if (reviewPlateBtn) {
      reviewPlateBtn.addEventListener("click", function () {
        eyeState.color.finished = false;
        eyeState.color.plateIdx = 0;
        eyeState.color.reveal = false;
        renderEyeTest();
      });
    }
  }

  function initEyeTest() {
    const doneBtn = document.getElementById("exp-eyetest-done-btn");
    if (doneBtn) {
      doneBtn.addEventListener("click", function () {
        recordExpProgress("eyetest");
      });
    }
    renderEyeTest();
  }

  /* ========================================================================
     SELBSTVERSUCH 4: RÄTSEL-BEREICH OPTISCHE TÄUSCHUNGEN
     ======================================================================== */
  const ILLUSION_PUZZLES = [
    {
      id: "muller-lyer",
      badge: "Rätsel 1 · Längenwahrnehmung",
      title: "Müller-Lyer-Täuschung: Welche blaue Mittelstrecke ist länger?",
      question: "Betrachte beide waagerechten blauen Linien zwischen den Pfeilspitzen genau. Was trifft tatsächlich zu?",
      options: [
        { id: "top", text: "Die obere blaue Linie ist länger" },
        { id: "equal", text: "Beide blauen Linien sind exakt gleich lang" },
        { id: "bottom", text: "Die untere blaue Linie ist länger" }
      ],
      correct: "equal",
      explain: "Beide blauen Strecken messen exakt 160 Einheiten! Nach außen gerichtete Flügel (>---<) erinnern unser Gehirn an weit entfernte Raumecken und lassen die Linie deshalb größer wirken.",
      proofLabel: "📏 Messlinien einblenden (Live-Beweis)"
    },
    {
      id: "ebbinghaus",
      badge: "Rätsel 2 · Größenkontrast",
      title: "Ebbinghaus-Täuschung: Welcher orange Kreis ist größer?",
      question: "Vergleiche den linken orangen Kreis (mit großen Nachbarn) und den rechten orangen Kreis (mit kleinen Nachbarn):",
      options: [
        { id: "left", text: "Der linke orange Kreis ist größer" },
        { id: "right", text: "Der rechte orange Kreis ist größer" },
        { id: "equal", text: "Beide orangen Kreise haben genau denselben Durchmesser" }
      ],
      correct: "equal",
      explain: "Unsere Großhirnrinde bewertet Größen immer im Vergleich zur Umgebung: Neben winzigen Kreisen wirkt ein mittelgroßer Kreis riesig, neben großen Kreisen dagegen winzig!",
      proofLabel: "📏 Vergleichslinien zeigen (Live-Beweis)"
    },
    {
      id: "hermann",
      badge: "Rätsel 3 · Hemmung in der Netzhaut",
      title: "Hermann-Gitter: Warum siehst du graue Geisterpunkte?",
      question: "An den weißen Kreuzungen abseits deines direkten Blickpunkts flimmern graue Flecken. Warum verschwinden sie genau dort, wo du direkt hinschaust?",
      options: [
        { id: "fovea", text: "Seitliche Schaltzellen (laterale Hemmung) dämpfen die Umgebung – nur im Gelben Fleck arbeitet die Netzhaut punktgenau" },
        { id: "blindspot", text: "Weil alle grauen Flecken exakt auf dem Blinden Fleck liegen" },
        { id: "screen", text: "Das entsteht nur durch alte Bildschirme mit niedriger Bildwiederholrate" }
      ],
      correct: "fovea",
      explain: "Laterale Hemmung zwischen Nachbarzellen verstärkt Hell-Dunkel-Kanten, erzeugt an breiten Kreuzungen aber weniger Erregung. Direkt im Gelben Fleck (Fovea) sind die rezeptiven Felder so klein, dass kein grauer Punkt entsteht!",
      proofLabel: "🔍 Eine Kreuzung isolieren (Geisterpunkt verschwindet)"
    },
    {
      id: "cafewall",
      badge: "Rätsel 4 · Kanten- und Orientierungsfilter",
      title: "Café-Wall-Täuschung: Sind die grauen Trennlinien schief?",
      question: "Schau dir die grauen waagerechten Fugen zwischen den versetzten Schwarz-Weiß-Reihen an. Wie verlaufen sie geometrisch wirklich?",
      options: [
        { id: "tilted", text: "Sie kippen abwechselnd nach links und rechts" },
        { id: "parallel", text: "Alle Trennlinien sind perfekt waagerecht und parallel zueinander" },
        { id: "curved", text: "Sie biegen sich zur Mitte hin" }
      ],
      correct: "parallel",
      explain: "Versetzte helle und dunkle Kästchen entlang einer mittelgrauen Fuge täuschen die Kanten-Detektoren in der Sehrinde – alle grauen Linien liegen mathematisch zu 100 % waagerecht parallel!",
      proofLabel: "📐 Parallele Hilfslinien zeigen (Live-Beweis)"
    },
    {
      id: "rubin",
      badge: "Rätsel 5 · Figur-Grund-Trennung im Gehirn",
      title: "Rubin-Vase (Kippbild): Was erkennst du zuerst?",
      question: "Man sieht entweder eine weiße Vase oder zwei sich anschauende Gesichter – warum niemals beides exakt gleichzeitig als Vordergrund?",
      options: [
        { id: "brain", text: "Das Gehirn muss aktiv entscheiden, was ‚Figur‘ (vorne) und was ‚Grund‘ (hinten) ist" },
        { id: "pupil", text: "Weil die Pupille zu klein ist, um links und rechts zugleich zu sehen" },
        { id: "rods", text: "Weil Stäbchen nur Gesichter und Zapfen nur Vasen erkennen" }
      ],
      correct: "brain",
      explain: "Die Information auf deiner Netzhaut bleibt völlig gleich – dein Gehirn schaltet bei der Auswertung aktiv zwischen zwei möglichen Bedeutungen um (Multistabilität)!",
      proofLabel: "🎭 Figur / Grund umschalten"
    }
  ];

  let illusionState = {
    idx: 0,
    answers: {},
    proofMode: false,
    rubinFocus: "vase",
    finished: false
  };

  function buildIllusionSvg(puzzle, proof, rubinFocus) {
    if (puzzle.id === "muller-lyer") {
      const fadeOp = proof ? "0.18" : "1";
      return `
        <svg viewBox="0 0 360 190" class="illusion-svg" role="img" aria-label="Müller-Lyer-Täuschung">
          <rect x="0" y="0" width="360" height="190" fill="#ffffff" />
          <g stroke="#0f172a" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="${fadeOp}">
            <polyline points="82,42 100,60 82,78" />
            <polyline points="278,42 260,60 278,78" />
            <polyline points="118,112 100,130 118,148" />
            <polyline points="242,112 260,130 242,148" />
          </g>
          <line x1="100" y1="60" x2="260" y2="60" stroke="#0284c7" stroke-width="5" stroke-linecap="round" />
          <line x1="100" y1="130" x2="260" y2="130" stroke="#0284c7" stroke-width="5" stroke-linecap="round" />
          ${proof ? `
            <g stroke="#10b981" stroke-width="2.2" stroke-dasharray="5 4">
              <line x1="100" y1="24" x2="100" y2="166" />
              <line x1="260" y1="24" x2="260" y2="166" />
            </g>
            <text x="180" y="176" text-anchor="middle" font-size="13" font-weight="800" fill="#047857">Beide Linien exakt 160 Einheiten lang!</text>
          ` : ""}
        </svg>
      `;
    }

    if (puzzle.id === "ebbinghaus") {
      const fadeOp = proof ? "0.14" : "1";
      let bigRing = "";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        bigRing += `<circle cx="${(105 + Math.cos(a) * 60).toFixed(1)}" cy="${(105 + Math.sin(a) * 60).toFixed(1)}" r="26" fill="#64748b" opacity="${fadeOp}" />`;
      }
      let smallRing = "";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        smallRing += `<circle cx="${(270 + Math.cos(a) * 34).toFixed(1)}" cy="${(105 + Math.sin(a) * 34).toFixed(1)}" r="8" fill="#64748b" opacity="${fadeOp}" />`;
      }
      return `
        <svg viewBox="0 0 360 210" class="illusion-svg" role="img" aria-label="Ebbinghaus-Täuschung">
          <rect x="0" y="0" width="360" height="210" fill="#ffffff" />
          ${bigRing}
          ${smallRing}
          <circle cx="105" cy="105" r="19" fill="#f97316" stroke="#c2410c" stroke-width="1.5" />
          <circle cx="270" cy="105" r="19" fill="#f97316" stroke="#c2410c" stroke-width="1.5" />
          ${proof ? `
            <g stroke="#10b981" stroke-width="2" stroke-dasharray="5 4">
              <line x1="75" y1="86" x2="300" y2="86" />
              <line x1="75" y1="124" x2="300" y2="124" />
            </g>
            <text x="188" y="196" text-anchor="middle" font-size="13" font-weight="800" fill="#047857">Exakt gleicher Kreis-Durchmesser!</text>
          ` : ""}
        </svg>
      `;
    }

    if (puzzle.id === "hermann") {
      let squares = "";
      const size = 34;
      const gap = 12;
      const startX = 62;
      const startY = 14;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 5; c++) {
          const x = startX + c * (size + gap);
          const y = startY + r * (size + gap);
          squares += `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#0f172a" />`;
        }
      }
      return `
        <svg viewBox="0 0 360 205" class="illusion-svg" role="img" aria-label="Hermann-Gitter">
          <rect x="0" y="0" width="360" height="205" fill="#ffffff" />
          ${squares}
          ${proof ? `
            <rect x="0" y="0" width="360" height="205" fill="#ffffff" fill-opacity="0.88" />
            <circle cx="194" cy="99" r="32" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="5 3" />
            <rect x="154" y="60" width="34" height="34" fill="#0f172a" />
            <rect x="200" y="60" width="34" height="34" fill="#0f172a" />
            <rect x="154" y="106" width="34" height="34" fill="#0f172a" />
            <rect x="200" y="106" width="34" height="34" fill="#0f172a" />
            <text x="180" y="192" text-anchor="middle" font-size="12.5" font-weight="800" fill="#047857">Im direkten Blickfeld verschwindet der graue Fleck!</text>
          ` : ""}
        </svg>
      `;
    }

    if (puzzle.id === "cafewall") {
      const shifts = [0, 12, 24, 12, 0];
      let tiles = "";
      const rowH = 34;
      const tileW = 36;
      const tileOp = proof ? "0.24" : "1";
      for (let r = 0; r < 5; r++) {
        const y = 14 + r * rowH;
        const off = shifts[r];
        for (let c = -1; c < 11; c++) {
          if (c % 2 === 0) {
            tiles += `<rect x="${c * tileW + off}" y="${y}" width="${tileW}" height="${rowH - 2}" fill="#0f172a" opacity="${tileOp}" />`;
          }
        }
      }
      let mortar = "";
      for (let r = 1; r < 5; r++) {
        const y = 14 + r * rowH - 1;
        mortar += `<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="${proof ? "#10b981" : "#94a3b8"}" stroke-width="${proof ? "3" : "2"}" />`;
      }
      return `
        <svg viewBox="0 0 360 198" class="illusion-svg" role="img" aria-label="Café-Wall-Täuschung">
          <rect x="0" y="0" width="360" height="198" fill="#ffffff" />
          ${tiles}
          ${mortar}
          ${proof ? `<text x="180" y="191" text-anchor="middle" font-size="12.5" font-weight="800" fill="#047857">Alle grünen Fugen sind exakt waagerecht parallel!</text>` : ""}
        </svg>
      `;
    }

    // Rubin-Vase / Gesichter
    const showVaseHi = proof && rubinFocus === "vase";
    const showFaceHi = proof && rubinFocus === "faces";
    return `
      <svg viewBox="0 0 360 205" class="illusion-svg" role="img" aria-label="Rubin-Vase Kippbild">
        <rect x="40" y="12" width="280" height="176" rx="10" fill="${showFaceHi ? "#0284c7" : "#0f172a"}" />
        <path d="M 118,16
                 L 242,16
                 L 242,26
                 C 226,38 220,52 224,62
                 L 204,70
                 L 220,82
                 L 208,92
                 L 222,102
                 C 222,114 208,126 198,136
                 C 192,146 208,168 232,176
                 L 232,184
                 L 128,184
                 L 128,176
                 C 152,168 168,146 162,136
                 C 152,126 138,114 138,102
                 L 152,92
                 L 140,82
                 L 156,70
                 L 136,62
                 C 140,52 134,38 118,26 Z"
              fill="${showVaseHi ? "#fbbf24" : "#ffffff"}"
              stroke="${proof ? "#10b981" : "none"}"
              stroke-width="${proof ? "2.5" : "0"}" />
        ${proof ? `
          <text x="180" y="198" text-anchor="middle" font-size="12" font-weight="800" fill="#047857">
            ${showVaseHi ? "Fokus: Gelbe Vase als Figur (Vordergrund)" : "Fokus: Blaue Gesichter als Figur (Vordergrund)"}
          </text>
        ` : ""}
      </svg>
    `;
  }

  function getIllusionStats() {
    let solved = 0;
    let answered = 0;
    ILLUSION_PUZZLES.forEach(function (p) {
      const a = illusionState.answers[p.id];
      if (!a) return;
      answered += 1;
      if (a === p.correct) solved += 1;
    });
    return { solved: solved, answered: answered, total: ILLUSION_PUZZLES.length };
  }

  function renderIllusions() {
    const root = document.getElementById("illusions-root");
    if (!root) return;

    const stats = getIllusionStats();
    const navHtml = ILLUSION_PUZZLES.map(function (p, i) {
      const ans = illusionState.answers[p.id];
      const ok = ans === p.correct;
      const cls = ans ? (ok ? "is-correct-plate" : "is-wrong-plate") : "";
      const act = !illusionState.finished && illusionState.idx === i ? "is-active-plate" : "";
      return `<button type="button" class="colorplate-step-btn ${cls} ${act}" data-ill-jump="${i}">Rätsel ${i + 1} ${ans ? (ok ? "✓" : "✗") : ""}</button>`;
    }).join("");

    if (illusionState.finished) {
      root.innerHTML = `
        <div class="illusion-stage">
          <div class="colorplate-nav">${navHtml}</div>
          <div class="illusion-summary-box">
            <span class="status-pill status-good">${stats.solved} / ${stats.total} Rätsel richtig gelöst</span>
            <h3>🧠 Fazit: Sehen entsteht erst im Gehirn!</h3>
            <p>
              Deine Augen liefern wie eine Kamera reine Hell-Dunkel- und Farbpunkte an die Netzhaut. Erst deine <strong>Sehrinde im Gehirn</strong> deutet Perspektive, Größenvergleiche, Kanten und Figur-Grund-Unterschiede – genau diese klugen Abkürzungen lassen sich durch optische Täuschungen austricksen!
            </p>
            <div class="inline-actions" style="justify-content:center; margin-top:12px;">
              <button type="button" class="btn btn-primary" id="ill-restart-btn">↻ Täuschungs-Rätsel neu starten</button>
              <button type="button" class="btn btn-secondary" id="ill-review-btn">🔍 Einzelne Täuschungen ansehen</button>
            </div>
          </div>
        </div>
      `;
    } else {
      const puz = ILLUSION_PUZZLES[illusionState.idx] || ILLUSION_PUZZLES[0];
      const chosen = illusionState.answers[puz.id];
      const isOk = chosen === puz.correct;

      const optsHtml = puz.options.map(function (o) {
        let cls = "";
        if (chosen) {
          if (o.id === puz.correct) cls = "is-correct";
          else if (chosen === o.id) cls = "is-wrong";
        }
        return `<button type="button" class="illusion-opt-btn ${cls}" data-ill-opt="${o.id}" ${chosen ? "disabled" : ""}>${o.text}</button>`;
      }).join("");

      root.innerHTML = `
        <div class="illusion-stage">
          <div class="colorplate-nav">${navHtml}</div>
          <div class="illusion-head-row">
            <span class="exp-badge">${puz.badge} (${illusionState.idx + 1} / ${ILLUSION_PUZZLES.length})</span>
            ${chosen ? `<button type="button" class="btn btn-secondary btn-sm" id="ill-proof-btn">${illusionState.proofMode && puz.id !== "rubin" ? "👁️ Originalbild zeigen" : puz.proofLabel}</button>` : ""}
          </div>
          <h3 class="illusion-title">${puz.title}</h3>
          <p class="illusion-q">${puz.question}</p>

          <div class="illusion-svg-box">
            ${buildIllusionSvg(puz, illusionState.proofMode, illusionState.rubinFocus)}
          </div>

          <div class="illusion-options">${optsHtml}</div>

          ${chosen ? `
            <div class="quiz-feedback ${isOk ? "correct" : "wrong"}" style="width:100%; max-width:660px; text-align:left;">
              <strong>${isOk ? "✓ Richtig erklärt!" : "✗ Aufgepasst:"}</strong> ${puz.explain}
            </div>
            <div class="inline-actions" style="justify-content:center;">
              ${illusionState.idx < ILLUSION_PUZZLES.length - 1
                ? `<button type="button" class="btn btn-primary" id="ill-next-btn">Nächstes Täuschungs-Rätsel →</button>`
                : `<button type="button" class="btn btn-primary" id="ill-finish-btn">🧠 Auswertung anzeigen</button>`}
            </div>
          ` : ""}
        </div>
      `;
    }

    bindIllusionEvents();
  }

  function bindIllusionEvents() {
    document.querySelectorAll("[data-ill-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        illusionState.idx = Number(btn.getAttribute("data-ill-jump")) || 0;
        illusionState.finished = false;
        illusionState.proofMode = false;
        renderIllusions();
      });
    });

    document.querySelectorAll("[data-ill-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const optId = btn.getAttribute("data-ill-opt");
        const puz = ILLUSION_PUZZLES[illusionState.idx];
        if (!puz) return;
        illusionState.answers[puz.id] = optId;
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound(optId === puz.correct ? "correct" : "tick");
        }
        if (ILLUSION_PUZZLES.every(function (p) { return !!illusionState.answers[p.id]; })) {
          recordExpProgress("illusions");
        }
        renderIllusions();
      });
    });

    const proofBtn = document.getElementById("ill-proof-btn");
    if (proofBtn) {
      proofBtn.addEventListener("click", function () {
        const puz = ILLUSION_PUZZLES[illusionState.idx];
        if (puz && puz.id === "rubin") {
          if (!illusionState.proofMode) {
            illusionState.proofMode = true;
            illusionState.rubinFocus = "vase";
          } else {
            illusionState.rubinFocus = illusionState.rubinFocus === "vase" ? "faces" : "vase";
          }
        } else {
          illusionState.proofMode = !illusionState.proofMode;
        }
        renderIllusions();
      });
    }

    const nextBtn = document.getElementById("ill-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (illusionState.idx < ILLUSION_PUZZLES.length - 1) {
          illusionState.idx += 1;
          illusionState.proofMode = false;
          renderIllusions();
        }
      });
    }

    const finishBtn = document.getElementById("ill-finish-btn");
    if (finishBtn) {
      finishBtn.addEventListener("click", function () {
        illusionState.finished = true;
        recordExpProgress("illusions");
        renderIllusions();
      });
    }

    const restartBtn = document.getElementById("ill-restart-btn");
    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        illusionState = { idx: 0, answers: {}, proofMode: false, rubinFocus: "vase", finished: false };
        renderIllusions();
      });
    }

    const reviewBtn = document.getElementById("ill-review-btn");
    if (reviewBtn) {
      reviewBtn.addEventListener("click", function () {
        illusionState.finished = false;
        illusionState.idx = 0;
        illusionState.proofMode = false;
        renderIllusions();
      });
    }
  }

  function initIllusions() {
    const doneBtn = document.getElementById("exp-illusions-done-btn");
    if (doneBtn) {
      doneBtn.addEventListener("click", function () {
        recordExpProgress("illusions");
      });
    }
    renderIllusions();
  }

  function pauseAll() {
    if (bsAnimInterval) {
      clearInterval(bsAnimInterval);
      bsAnimInterval = null;
      const animBtn = document.getElementById("bs-animate-btn");
      if (animBtn) animBtn.textContent = "▶ Automatisch hin- und herbewegen";
    }
    if (afterimageInterval) {
      clearInterval(afterimageInterval);
      afterimageInterval = null;
      const stim = document.getElementById("afterimage-stimulus");
      const blank = document.getElementById("afterimage-blank");
      const status = document.getElementById("afterimage-status");
      const cd = document.getElementById("afterimage-countdown");
      const sBtn = document.getElementById("afterimage-start-btn");
      if (stim) stim.classList.remove("is-hidden");
      if (blank) blank.classList.add("is-hidden");
      if (status) status.textContent = "Bereit für den Nachbildversuch";
      if (cd) cd.textContent = "15 s";
      if (sBtn) {
        sBtn.disabled = false;
        sBtn.textContent = "15-Sekunden-Versuch beginnen";
      }
    }
  }

  return { init: init, refreshUI: syncDoneButtons, selectExperiment: selectExperiment, pauseAll: pauseAll };
})();
