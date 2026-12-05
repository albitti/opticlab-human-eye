/* ==========================================================================
   OpticLab — Hands-On Eye Experiments
   1. Blind Spot Finder (Optic Disc)
   2. Color Afterimage (Cone Fatigue)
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
      bsBtn.textContent = "Experiment Tried ✓";
      bsBtn.classList.add("btn-primary");
      bsBtn.classList.remove("btn-secondary");
    }
    if (tried.has("afterimage")) {
      aiBtn.textContent = "Experiment Tried ✓";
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
      valEl.textContent = pct + "%";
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
        ? "Test Right Eye Instead (Swap Back)"
        : "Test Left Eye Instead (Swap Sides)";
      updateDotPos();
    });

    animBtn.addEventListener("click", function () {
      if (bsAnimInterval) {
        clearInterval(bsAnimInterval);
        bsAnimInterval = null;
        animBtn.textContent = "▶ Auto-Scan Slowly";
        return;
      }
      let dir = 1;
      animBtn.textContent = "⏸ Pause Auto-Scan";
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
      status.textContent = "Ready to test your Cone cells";
      countdown.textContent = "15s";
      startBtn.disabled = false;
      startBtn.textContent = "Start 15-Second Stare";
    }

    startBtn.addEventListener("click", function () {
      resetPattern();
      let remaining = 15;
      startBtn.disabled = true;
      startBtn.textContent = "Staring at Center Dot...";
      status.textContent = "Keep your eyes locked on the black center dot!";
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
          status.textContent = "Now stare at the white screen — watch the true colors appear!";
          countdown.textContent = "0s ✓";
          startBtn.disabled = false;
          startBtn.textContent = "Try Again";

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
