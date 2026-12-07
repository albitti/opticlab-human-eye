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
    }
  };

  function init(callbacks) {
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    loadCalib();
    buildChartRows();
    initBlindSpot();
    initAfterimage();
    initEyeTest();
    syncDoneButtons();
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
      { id: "exp-eyetest-done-btn", key: "eyetest" }
    ];
    pairs.forEach(function (pair) {
      const btn = document.getElementById(pair.id);
      if (!btn) return;
      if (tried.has(pair.key)) {
        btn.textContent = "Selbstversuch durchgeführt ✓";
        btn.classList.add("btn-primary");
        btn.classList.remove("btn-secondary");
      } else {
        btn.textContent = "Als durchgeführt markieren ✓";
        btn.classList.remove("btn-primary");
        btn.classList.add("btn-secondary");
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

        <div class="eyetest-btn-group" role="group" aria-label="Testmodus wählen">
          <button type="button" class="btn btn-sm ${eyeState.mode === "chart" ? "btn-primary" : "btn-ghost"}" data-mode-pick="chart">📋 Sehtafel</button>
          <button type="button" class="btn btn-sm ${eyeState.mode === "partner" ? "btn-primary" : "btn-ghost"}" data-mode-pick="partner">🎯 Partner-Einzeltest</button>
          <button type="button" class="btn btn-sm btn-ghost" id="eyetest-calib-toggle">📏 Kalibrierung (${isDefaultIpad ? "Standard-iPad" : eyeState.pxPerMm.toFixed(2).replace(".", ",") + " px/mm"})</button>
        </div>
      </div>

      ${eyeState.calibOpen ? `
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
      </div>
    `;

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

  return { init: init, refreshUI: syncDoneButtons };
})();
