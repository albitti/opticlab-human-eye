/* ==========================================================================
   OpticLab — Biologische Selbstversuche (Deutsch)
   1. Blinder Fleck
   2. Farb-Nachbild (Zapfen-Ermüdung)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Experiments = (function () {
  let onProgressUpdate = null;
  let bsSwapped = false;
  let bsAnimInterval = null;
  let afterimageInterval = null;

  function init(callbacks) {
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    initBlindSpot();
    initAfterimage();
    syncDoneButtons();
  }

  function syncDoneButtons() {
    const tried = window.OpticLab.Progress.getExperimentsTried();
    const bsBtn = document.getElementById("exp-blindspot-done-btn");
    const aiBtn = document.getElementById("exp-afterimage-done-btn");

    if (tried.has("blindspot")) {
      bsBtn.textContent = "Versuch erledigt ✓";
      bsBtn.classList.add("btn-primary");
      bsBtn.classList.remove("btn-secondary");
    }
    if (tried.has("afterimage")) {
      aiBtn.textContent = "Versuch erledigt ✓";
      aiBtn.classList.add("btn-primary");
      aiBtn.classList.remove("btn-secondary");
    }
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
        ? "Rechtes Auge testen (zurücktauschen)"
        : "Linkes Auge testen (Seiten tauschen)";
      updateDotPos();
    });

    animBtn.addEventListener("click", function () {
      if (bsAnimInterval) {
        clearInterval(bsAnimInterval);
        bsAnimInterval = null;
        animBtn.textContent = "▶ Langsam automatisch bewegen";
        return;
      }
      let dir = 1;
      animBtn.textContent = "⏸ Automatische Bewegung stoppen";
      bsAnimInterval = setInterval(function () {
        let v = Number(slider.value) + dir * 1;
        if (v >= 92) { v = 92; dir = -1; }
        if (v <= 28) { v = 28; dir = 1; }
        slider.value = v;
        updateDotPos();
      }, 95);
    });

    doneBtn.addEventListener("click", function () {
      window.OpticLab.Progress.markExperimentTried("blindspot");
      syncDoneButtons();
      onProgressUpdate();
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
      status.textContent = "Bereit zum Testen deiner Zapfen";
      countdown.textContent = "15s";
      startBtn.disabled = false;
      startBtn.textContent = "15-Sekunden-Test starten";
    }

    startBtn.addEventListener("click", function () {
      resetPattern();
      let remaining = 15;
      startBtn.disabled = true;
      startBtn.textContent = "Blick auf dem Mittelpunkt halten...";
      status.textContent = "Halte deinen Blick ruhig auf dem schwarzen Mittelpunkt!";
      countdown.textContent = remaining + "s";

      afterimageInterval = setInterval(function () {
        remaining -= 1;
        if (remaining > 0) {
          countdown.textContent = remaining + "s";
        } else {
          clearInterval(afterimageInterval);
          afterimageInterval = null;
          stimulus.classList.add("is-hidden");
          blank.classList.remove("is-hidden");
          status.textContent = "Weiter auf den weißen Bildschirm schauen – die Komplementärfarben erscheinen!";
          countdown.textContent = "0s ✓";
          startBtn.disabled = false;
          startBtn.textContent = "Noch einmal testen";

          window.OpticLab.Progress.markExperimentTried("afterimage");
          syncDoneButtons();
          onProgressUpdate();
        }
      }, 1000);
    });

    resetBtn.addEventListener("click", resetPattern);

    doneBtn.addEventListener("click", function () {
      window.OpticLab.Progress.markExperimentTried("afterimage");
      syncDoneButtons();
      onProgressUpdate();
    });
  }

  return { init: init };
})();
