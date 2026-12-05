/* ==========================================================================
   SehLabor — Biologische Selbstversuche (100 % Deutsch)
   1. Nachweis des Blinden Flecks
   2. Farb-Nachbild (Ermüdung der Zapfen)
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
    const bsBtn = document.getElementById("exp-blindspot-done-btn");
    const aiBtn = document.getElementById("exp-afterimage-done-btn");

    if (bsBtn) {
      if (tried.has("blindspot")) {
        bsBtn.textContent = "Selbstversuch durchgeführt ✓";
        bsBtn.classList.add("btn-primary");
        bsBtn.classList.remove("btn-secondary");
      } else {
        bsBtn.textContent = "Als durchgeführt markieren ✓";
        bsBtn.classList.remove("btn-primary");
        bsBtn.classList.add("btn-secondary");
      }
    }
    if (aiBtn) {
      if (tried.has("afterimage")) {
        aiBtn.textContent = "Selbstversuch durchgeführt ✓";
        aiBtn.classList.add("btn-primary");
        aiBtn.classList.remove("btn-secondary");
      } else {
        aiBtn.textContent = "Als durchgeführt markieren ✓";
        aiBtn.classList.remove("btn-primary");
        aiBtn.classList.add("btn-secondary");
      }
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

  return { init: init, refreshUI: syncDoneButtons };
})();
