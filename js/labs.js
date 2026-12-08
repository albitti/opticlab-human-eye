/* ==========================================================================
   OpticLab — Interaktive Optik- & Physiologie-Simulationen (Deutsch)
   1. Akkommodation & Strahlengang
   2. Pupillenreflex (Adaptation)
   3. Fehlsichtigkeiten & Brillengläser
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Labs = (function () {
  let onProgressUpdate = null;

  // Labor 1
  let accValue = 20;

  // Labor 2
  let pupilTargetLight = 50;
  let pupilCurrentLight = 50;
  let pupilAnimId = null;

  // Labor 3
  let defectCondition = "normal"; // normal | myopia | hyperopia | presbyopia | astigmatism
  let defectGlasses = "none";     // none | concave | convex | cylinder

  // Labor 4
  let colorVisionMode = "normal"; // normal | deuteranopia | protanopia | tritanopia

  function init(callbacks) {
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    bindSubtabs();
    initAccommodationLab();
    initPupilLab();
    initDefectsLab();
    initColorVisionLab();
  }

  function recordLabProgress(labId) {
    window.OpticLab.Progress.markLabTried(labId);
    if (window.OpticLab.Game) {
      window.OpticLab.Game.addXP(25, "lab_" + labId);
      window.OpticLab.Game.checkProgressBadges();
    }
    onProgressUpdate();
  }

  function bindSubtabs() {
    document.querySelectorAll("[data-lab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const labId = btn.getAttribute("data-lab");
        document.querySelectorAll("[data-lab]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        document.querySelectorAll(".lab-pane").forEach(function (pane) {
          pane.classList.toggle("is-active", pane.id === "lab-" + labId);
        });

        recordLabProgress(labId);

        if (labId === "accommodation") drawAccommodation();
        if (labId === "pupil") drawPupil();
        if (labId === "defects") drawDefects();
      });
    });
  }

  /* ========================================================================
     LABOR 1: AKKOMMODATION & STRAHLENGANG
     ======================================================================== */
  function initAccommodationLab() {
    const slider = document.getElementById("acc-distance-slider");
    const brainFlip = document.getElementById("acc-brain-flip");

    slider.addEventListener("input", function () {
      accValue = Number(slider.value);
      recordLabProgress("accommodation");
      drawAccommodation();
    });

    document.querySelectorAll("[data-acc-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        accValue = Number(btn.getAttribute("data-acc-preset"));
        slider.value = accValue;
        recordLabProgress("accommodation");
        drawAccommodation();
      });
    });

    brainFlip.addEventListener("change", function () {
      document.getElementById("acc-brain-box").classList.toggle("is-hidden", !brainFlip.checked);
    });

    drawAccommodation();
  }

  function drawAccommodation() {
    const canvas = document.getElementById("accommodation-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    const t = accValue / 100;

    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0c1829");
    bg.addColorStop(1, "#13263f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Optische Achse
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(W - 20, cy);
    ctx.stroke();
    ctx.restore();

    const eyeCx = 550;
    const eyeR = 112;
    const retinaX = eyeCx + eyeR - 10;
    const lensX = 468;
    const corneaTipX = 426;

    const lensHalfW = 22 - t * 12;
    const lensHalfH = 44 + t * 5;

    const objX = 255 - t * 195;
    const objHalfH = 62 - t * 16;
    const objTopY = cy - objHalfH;
    const objBotY = cy + objHalfH;

    const imgHalfH = 34 - t * 14;
    const imgTopY = cy + imgHalfH;
    const imgBotY = cy - imgHalfH;

    ctx.save();
    // Lederhaut
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR + 9, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 9;
    ctx.stroke();

    // Aderhaut
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR + 1, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.strokeStyle = "#9f1239";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Glaskörper
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR - 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 230, 253, 0.14)";
    ctx.fill();

    // Netzhaut
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR - 6, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Hornhaut
    ctx.beginPath();
    ctx.moveTo(465, cy - 72);
    ctx.quadraticCurveTo(corneaTipX - 18, cy, 465, cy + 72);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
    ctx.fill();
    ctx.restore();

    // Ziliarmuskel
    const muscleShift = (1 - t) * 8;
    const topMuscleY = cy - 74 + muscleShift;
    const botMuscleY = cy + 74 - muscleShift;

    ctx.fillStyle = "#e11d48";
    drawRoundedRect(ctx, lensX - 11, topMuscleY - 12, 22, 16, 6);
    ctx.fill();
    drawRoundedRect(ctx, lensX - 11, botMuscleY - 4, 22, 16, 6);
    ctx.fill();

    // Linsenbänder (Zonulafasern)
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.6;
    const slack = (1 - t) * 7;
    [-5, 0, 5].forEach(function (dx) {
      ctx.beginPath();
      ctx.moveTo(lensX + dx, topMuscleY + 3);
      ctx.quadraticCurveTo(lensX + dx + slack, (topMuscleY + cy - lensHalfH) / 2, lensX + dx * 0.6, cy - lensHalfH + 3);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(lensX + dx, botMuscleY - 3);
      ctx.quadraticCurveTo(lensX + dx + slack, (botMuscleY + cy + lensHalfH) / 2, lensX + dx * 0.6, cy + lensHalfH - 3);
      ctx.stroke();
    });

    // Regenbogenhaut (Iris)
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(450, cy - 66);
    ctx.lineTo(450, cy - 34);
    ctx.moveTo(450, cy + 66);
    ctx.lineTo(450, cy + 34);
    ctx.stroke();

    // Augenlinse
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lensX, cy - lensHalfH);
    ctx.quadraticCurveTo(lensX + lensHalfW * 1.9, cy, lensX, cy + lensHalfH);
    ctx.quadraticCurveTo(lensX - lensHalfW * 1.9, cy, lensX, cy - lensHalfH);
    const lensGrad = ctx.createLinearGradient(lensX - lensHalfW, cy, lensX + lensHalfW, cy);
    lensGrad.addColorStop(0, "rgba(186, 230, 253, 0.85)");
    lensGrad.addColorStop(0.5, "rgba(224, 242, 254, 0.95)");
    lensGrad.addColorStop(1, "rgba(125, 211, 252, 0.85)");
    ctx.fillStyle = lensGrad;
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Lichtstrahlen (Spitze gold, Fuß cyan)
    const rayHitsY = [cy - 28, cy, cy + 28];
    ctx.save();
    rayHitsY.forEach(function (hy) {
      ctx.beginPath();
      ctx.moveTo(objX, objTopY);
      ctx.lineTo(lensX, hy);
      ctx.lineTo(retinaX, imgTopY);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.82)";
      ctx.lineWidth = 1.9;
      ctx.stroke();
    });

    rayHitsY.forEach(function (hy) {
      ctx.beginPath();
      ctx.moveTo(objX, objBotY);
      ctx.lineTo(lensX, hy);
      ctx.lineTo(retinaX, imgBotY);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
      ctx.lineWidth = 1.7;
      ctx.stroke();
    });
    ctx.restore();

    drawArrowObject(ctx, objX, objBotY, objTopY, "#f59e0b", "#38bdf8", "Gegenstand (aufrecht)");
    drawInvertedImage(ctx, retinaX, imgBotY, imgTopY);

    // Beschriftungen im Canvas
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Ziliarmuskel", lensX, 34);
    ctx.fillText(t < 0.4 ? "Kugelige Linse" : t > 0.65 ? "Flache Linse" : "Mittlere Wölbung", lensX, H - 22);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("Netzhaut (umgekehrtes Bild)", eyeCx + 32, 34);

    if (t > 0.75) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 11.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Strahlen fallen fast parallel ein →", 118, 54);
    } else if (t < 0.3) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 11.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Strahlen laufen auseinander (divergieren) →", 222, 54);
    }

    updateAccommodationReadout(t);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawArrowObject(ctx, x, botY, topY, topColor, botColor, label) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, topY, x, botY);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, botColor);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, botY);
    ctx.lineTo(x, topY + 6);
    ctx.stroke();

    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(x, topY - 4);
    ctx.lineTo(x - 10, topY + 14);
    ctx.lineTo(x + 10, topY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = botColor;
    ctx.beginPath();
    ctx.arc(x, botY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11.5px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, Math.max(76, x), botY + 24);
    ctx.restore();
  }

  function drawInvertedImage(ctx, x, topY, botY) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, topY, x, botY);
    grad.addColorStop(0, "#38bdf8");
    grad.addColorStop(1, "#f59e0b");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, botY - 4);
    ctx.stroke();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(x, botY + 3);
    ctx.lineTo(x - 6, botY - 9);
    ctx.lineTo(x + 6, botY - 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(x, topY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function updateAccommodationReadout(t) {
    const distLabel = document.getElementById("acc-distance-label");
    const ciliary = document.getElementById("acc-ciliary-state");
    const ligament = document.getElementById("acc-ligament-state");
    const lens = document.getElementById("acc-lens-state");
    const explain = document.getElementById("acc-explanation");

    if (t < 0.35) {
      const cm = Math.round(15 + t * 70);
      distLabel.textContent = `Nah (${cm} cm – Nahakkommodation)`;
      ciliary.textContent = "Angespannt";
      ligament.textContent = "Erschlafft / locker";
      lens.textContent = "Dick & kugelig";
      explain.textContent =
        "Lichtstrahlen eines nahen Gegenstands laufen stark auseinander (divergieren). Der Ziliarmuskel spannt sich an, die Linsenbänder erschlaffen und die elastische Augenlinse wölbt sich stark kugelig, um die Strahlen genau auf der Netzhaut zu bündeln.";
    } else if (t < 0.7) {
      const m = (0.6 + (t - 0.35) * 8).toFixed(1).replace(".", ",");
      distLabel.textContent = `Mittel (${m} m – Klassenraum)`;
      ciliary.textContent = "Mäßig angespannt";
      ligament.textContent = "Mittlere Spannung";
      lens.textContent = "Mittel gewölbt";
      explain.textContent =
        "Bei mittleren Entfernungen entspannt sich der Ziliarmuskel teilweise, sodass die Linsenkrümmung das Bild exakt im Gelben Fleck (Fovea centralis) scharf hält.";
    } else {
      distLabel.textContent = "Fern (ab 6 m bis ∞ – Fernakkommodation)";
      ciliary.textContent = "Entspannt";
      ligament.textContent = "Gespannt / straff";
      lens.textContent = "Flach & dünn";
      explain.textContent =
        "Lichtstrahlen weit entfernter Gegenstände fallen fast parallel ins Auge und müssen weniger stark gebrochen werden. Der Ziliarmuskel entspannt sich, die straffen Linsenbänder ziehen die Augenlinse flach!";
    }
  }

  /* ========================================================================
     LABOR 2: PUPILLENREFLEX (ADAPTATION)
     ======================================================================== */
  function initPupilLab() {
    const slider = document.getElementById("pupil-light-slider");

    slider.addEventListener("input", function () {
      pupilTargetLight = Number(slider.value);
      recordLabProgress("pupil");
      animatePupil();
    });

    document.querySelectorAll("[data-pupil-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pupilTargetLight = Number(btn.getAttribute("data-pupil-preset"));
        slider.value = pupilTargetLight;
        recordLabProgress("pupil");
        animatePupil();
      });
    });

    drawPupil();
  }

  function animatePupil() {
    if (pupilAnimId) cancelAnimationFrame(pupilAnimId);
    function step() {
      const diff = pupilTargetLight - pupilCurrentLight;
      if (Math.abs(diff) < 0.35) {
        pupilCurrentLight = pupilTargetLight;
        drawPupil();
        pupilAnimId = null;
        return;
      }
      pupilCurrentLight += diff * 0.14;
      drawPupil();
      pupilAnimId = requestAnimationFrame(step);
    }
    pupilAnimId = requestAnimationFrame(step);
  }

  function drawPupil() {
    const canvas = document.getElementById("pupil-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;

    const light = pupilCurrentLight / 100;

    const rBg = Math.round(10 + light * 195);
    const gBg = Math.round(18 + light * 214);
    const bBg = Math.round(32 + light * 218);
    ctx.fillStyle = `rgb(${rBg}, ${gBg}, ${bBg})`;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (light > 0.35) {
      const glow = ctx.createRadialGradient(88, 66, 6, 88, 66, 65 + light * 40);
      glow.addColorStop(0, `rgba(254, 240, 138, ${0.4 + light * 0.6})`);
      glow.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(88, 66, 110, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(88, 66, 16 + light * 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(84, 66, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${rBg}, ${gBg}, ${bBg})`;
      ctx.beginPath();
      ctx.arc(92, 60, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 135, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 135, cx - 210, cy);
    ctx.closePath();

    const scleraGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 210);
    scleraGrad.addColorStop(0, "#ffffff");
    scleraGrad.addColorStop(0.75, "#f1f5f9");
    scleraGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = scleraGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    ctx.clip();

    const irisR = 88;
    const pupilMm = 8.0 - light * 6.0;
    const pupilR = 17 + (1 - light) * 46;

    const irisGrad = ctx.createRadialGradient(cx, cy, pupilR, cx, cy, irisR);
    irisGrad.addColorStop(0, "#083344");
    irisGrad.addColorStop(0.35, "#0e7490");
    irisGrad.addColorStop(0.8, "#06b6d4");
    irisGrad.addColorStop(1, "#164e63");

    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // Radialmuskeln der Iris
    ctx.save();
    ctx.strokeStyle = light < 0.45 ? "rgba(186, 230, 253, 0.42)" : "rgba(186, 230, 253, 0.22)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (pupilR + 3), cy + Math.sin(a) * (pupilR + 3));
      ctx.lineTo(cx + Math.cos(a) * (irisR - 4), cy + Math.sin(a) * (irisR - 4));
      ctx.stroke();
    }
    ctx.restore();

    // Ringmuskel-Hervorhebung bei hellem Licht
    if (light > 0.55) {
      ctx.beginPath();
      ctx.arc(cx, cy, pupilR + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fillStyle = "#030712";
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + light * 0.48})`;
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 26, 12, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 20, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    const textColor = light > 0.55 ? "#0f172a" : "#f8fafc";
    ctx.strokeStyle = textColor;
    ctx.fillStyle = textColor;
    ctx.lineWidth = 1.5;
    const barY = H - 28;
    ctx.beginPath();
    ctx.moveTo(cx - pupilR, barY);
    ctx.lineTo(cx + pupilR, barY);
    ctx.moveTo(cx - pupilR, barY - 6);
    ctx.lineTo(cx - pupilR, barY + 6);
    ctx.moveTo(cx + pupilR, barY - 6);
    ctx.lineTo(cx + pupilR, barY + 6);
    ctx.stroke();

    ctx.font = "700 13px 'Consolas', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`Pupille: ${pupilMm.toFixed(1).replace(".", ",")} mm`, cx, barY - 10);

    updatePupilReadout(light, pupilMm);
  }

  function updatePupilReadout(light, pupilMm) {
    const areaRatio = Math.pow(pupilMm / 2.0, 2);
    const pct = Math.round(light * 100);

    document.getElementById("pupil-mm-readout").textContent = `${pupilMm.toFixed(1).replace(".", ",")} mm`;
    document.getElementById("pupil-area-readout").textContent = `${areaRatio.toFixed(1).replace(".", ",")}× Min.-Licht`;

    const rodsPct = Math.round(100 - light * 82);
    const conesPct = Math.round(15 + light * 85);
    document.getElementById("meter-rods-bar").style.width = rodsPct + "%";
    document.getElementById("meter-cones-bar").style.width = conesPct + "%";

    const envBadge = document.getElementById("pupil-env-badge");
    const luxText = document.getElementById("pupil-lux-readout");
    const muscle = document.getElementById("pupil-muscle-readout");
    const receptor = document.getElementById("pupil-receptor-readout");
    const explain = document.getElementById("pupil-explanation");

    if (light < 0.25) {
      envBadge.textContent = "Dunkle Umgebung";
      luxText.textContent = `${pct} % · Dunkelheit / Nacht`;
      muscle.textContent = "Radialmuskeln aktiv";
      receptor.textContent = "Vor allem Stäbchen";
      explain.textContent =
        "Im Dunkeln ziehen sich die Radialmuskeln der Iris zusammen und WEITEN die Pupille bis auf 8 mm – so fällt bis zu 16-mal mehr Licht ein! Die empfindlichen Stäbchen übernehmen das Sehen in Graustufen.";
    } else if (light < 0.68) {
      envBadge.textContent = "Normales Innenlicht";
      luxText.textContent = `${pct} % · Klassenraum`;
      muscle.textContent = "Ausgeglichene Iris";
      receptor.textContent = "Zapfen + Stäbchen aktiv";
      explain.textContent =
        "Bei angenehmem Raumlicht bleibt die Pupille mittelgroß (ca. 4–5 mm). Schärfe und Farbsehen funktionieren entspannt, ohne die Netzhaut zu überlasten.";
    } else {
      envBadge.textContent = "Grelles Licht!";
      luxText.textContent = `${pct} % · Helle Sonne`;
      muscle.textContent = "Ringmuskel aktiv";
      receptor.textContent = "Zapfen dominant (Farbe)";
      explain.textContent =
        "Bei grellem Sonnenlicht zieht sich der Ringmuskel der Iris zusammen und VERENGT die Pupille auf ca. 2 mm. Das schützt die Netzhaut vor Blendung, während die Zapfen gestochen scharfe Farben liefern.";
    }
  }

  /* ========================================================================
     LABOR 3: FEHLSICHTIGKEITEN & BRILLENGLÄSER
     ======================================================================== */
  function initDefectsLab() {
    document.querySelectorAll("[data-condition]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        defectCondition = btn.getAttribute("data-condition");
        document.querySelectorAll("[data-condition]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        recordLabProgress("defects");
        drawDefects();
      });
    });

    document.querySelectorAll("[data-glasses]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        defectGlasses = btn.getAttribute("data-glasses");
        document.querySelectorAll("[data-glasses]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        recordLabProgress("defects");
        drawDefects();
      });
    });

    drawDefects();
  }

  function drawDefects() {
    const canvas = document.getElementById("defects-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0c1829");
    bg.addColorStop(1, "#142740");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(W - 20, cy);
    ctx.stroke();
    ctx.restore();

    const eyeRx = defectCondition === "myopia" ? 132 : defectCondition === "hyperopia" ? 96 : 112;
    const eyeRy = 108;
    const lensX = 432;
    const eyeCx = lensX + eyeRx - 28;
    const retinaX = eyeCx + eyeRx - 8;

    let baseFocalX = retinaX;
    if (defectCondition === "myopia") baseFocalX = retinaX - 46;
    if (defectCondition === "hyperopia" || defectCondition === "presbyopia") baseFocalX = retinaX + 46;

    let focalShift = 0;
    if (defectGlasses === "concave") focalShift = +46;
    if (defectGlasses === "convex") focalShift = -46;

    let focalX = baseFocalX + focalShift;
    let focalX2 = focalX;
    let isAstigUncorrected = false;
    if (defectCondition === "astigmatism") {
      if (defectGlasses === "cylinder") {
        focalX = retinaX;
        focalX2 = retinaX;
      } else {
        focalX = retinaX - 24 + (defectGlasses === "convex" ? -24 : defectGlasses === "concave" ? +24 : 0);
        focalX2 = retinaX + 26 + (defectGlasses === "convex" ? -24 : defectGlasses === "concave" ? +24 : 0);
        isAstigUncorrected = true;
      }
    }
    const errorPx = isAstigUncorrected
      ? Math.max(Math.abs(focalX - retinaX), Math.abs(focalX2 - retinaX))
      : Math.abs(focalX - retinaX);
    const isSharp = !isAstigUncorrected && errorPx <= 6;

    // Augapfel
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx + 6, eyeRy + 6, 0, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 230, 253, 0.13)";
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx - 6, eyeRy - 6, 0, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Hornhaut (mit Wellungs-Hinweis bei Astigmatismus)
    ctx.beginPath();
    if (defectCondition === "astigmatism") {
      ctx.moveTo(lensX - 2, cy - 68);
      ctx.bezierCurveTo(lensX - 48, cy - 28, lensX - 22, cy + 28, lensX - 2, cy + 68);
      ctx.strokeStyle = "#f472b6";
    } else {
      ctx.moveTo(lensX - 2, cy - 68);
      ctx.quadraticCurveTo(lensX - 42, cy, lensX - 2, cy + 68);
      ctx.strokeStyle = "#38bdf8";
    }
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Augenlinse (flacher & gelblicher bei Alterssichtigkeit)
    const lensBulge = defectCondition === "presbyopia" ? 13 : 26;
    ctx.beginPath();
    ctx.moveTo(lensX, cy - 46);
    ctx.quadraticCurveTo(lensX + lensBulge, cy, lensX, cy + 46);
    ctx.quadraticCurveTo(lensX - lensBulge, cy, lensX, cy - 46);
    ctx.fillStyle = defectCondition === "presbyopia" ? "rgba(253, 224, 71, 0.78)" : "rgba(186, 230, 253, 0.85)";
    ctx.fill();
    ctx.strokeStyle = defectCondition === "presbyopia" ? "#f59e0b" : "#38bdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Brillenglas
    const glassesX = 286;
    if (defectGlasses === "concave") {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(glassesX - 14, cy - 68);
      ctx.lineTo(glassesX + 14, cy - 68);
      ctx.quadraticCurveTo(glassesX + 2, cy, glassesX + 14, cy + 68);
      ctx.lineTo(glassesX - 14, cy + 68);
      ctx.quadraticCurveTo(glassesX - 2, cy, glassesX - 14, cy - 68);
      ctx.closePath();
      ctx.fillStyle = "rgba(167, 243, 208, 0.35)";
      ctx.fill();
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Zerstreuungslinse", glassesX, cy - 80);
      ctx.restore();
    } else if (defectGlasses === "convex") {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(glassesX, cy - 68);
      ctx.quadraticCurveTo(glassesX + 24, cy, glassesX, cy + 68);
      ctx.quadraticCurveTo(glassesX - 24, cy, glassesX, cy - 68);
      ctx.closePath();
      ctx.fillStyle = "rgba(196, 181, 253, 0.35)";
      ctx.fill();
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = "#c4b5fd";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Sammellinse", glassesX, cy - 80);
      ctx.restore();
    } else if (defectGlasses === "cylinder") {
      ctx.save();
      ctx.fillStyle = "rgba(244, 114, 182, 0.3)";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2.4;
      ctx.fillRect(glassesX - 9, cy - 68, 18, 136);
      ctx.strokeRect(glassesX - 9, cy - 68, 18, 136);
      ctx.beginPath();
      ctx.moveTo(glassesX, cy - 62);
      ctx.lineTo(glassesX, cy + 62);
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#f9a8d4";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Zylinderlinse | |", glassesX, cy - 80);
      ctx.restore();
    }

    const offsets = [-36, -18, 0, 18, 36];
    const startX = 48;
    const isNearTest = defectCondition === "hyperopia" || defectCondition === "presbyopia";

    function traceBeamSet(fx, colorStr, rayOffsets) {
      rayOffsets.forEach(function (dy) {
        const yStart = isNearTest ? cy + dy * 0.25 : cy + dy;
        const yAtGlasses = cy + dy;
        let yAtEyeLens = yAtGlasses;
        if (defectGlasses === "concave") yAtEyeLens = cy + dy * 1.16;
        if (defectGlasses === "convex") yAtEyeLens = cy + dy * 0.82;

        ctx.save();
        ctx.strokeStyle = colorStr;
        ctx.lineWidth = dy === 0 ? 1.5 : 2;
        ctx.beginPath();
        ctx.moveTo(startX, yStart);
        ctx.lineTo(glassesX, yAtGlasses);
        ctx.lineTo(lensX, yAtEyeLens);

        if (fx <= retinaX) {
          const slope = (cy - yAtEyeLens) / (fx - lensX);
          const yAtRetina = cy + slope * (retinaX - fx);
          ctx.lineTo(fx, cy);
          ctx.lineTo(retinaX, yAtRetina);
          ctx.stroke();
        } else {
          const slope = (cy - yAtEyeLens) / (fx - lensX);
          const yAtRetina = yAtEyeLens + slope * (retinaX - lensX);
          ctx.lineTo(retinaX, yAtRetina);
          ctx.stroke();

          ctx.beginPath();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = "rgba(248, 113, 113, 0.78)";
          ctx.moveTo(retinaX, yAtRetina);
          ctx.lineTo(fx, cy);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    if (isAstigUncorrected) {
      traceBeamSet(focalX, "rgba(56, 189, 248, 0.9)", [-34, 34]);
      traceBeamSet(focalX2, "rgba(244, 114, 182, 0.9)", [-18, 18]);
    } else {
      traceBeamSet(focalX, isSharp ? "rgba(52, 211, 153, 0.88)" : "rgba(251, 191, 36, 0.85)", offsets);
    }

    // Brennpunkt-Markierung(en)
    ctx.save();
    if (isAstigUncorrected) {
      [focalX, focalX2].forEach(function (fx, idx) {
        ctx.beginPath();
        ctx.arc(fx, cy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? "#38bdf8" : "#f472b6";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      });
      ctx.fillStyle = "#f9a8d4";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("2 getrennte Brennlinien!", retinaX, cy + 28);
    } else {
      ctx.beginPath();
      ctx.arc(focalX, cy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = isSharp ? "#10b981" : "#ef4444";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = isSharp ? "#6ee7b7" : "#fca5a5";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isSharp ? "Brennpunkt (auf Netzhaut!)" : "Brennpunkt", focalX, cy + 28);
    }
    ctx.restore();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(isNearTest ? "📖 Strahlen eines nahen Buchs" : "🏫 Parallele Strahlen von der Tafel", 24, 32);

    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center";
    ctx.fillText("Netzhaut", retinaX - 20, cy - eyeRy + 20);

    updateDefectsReadout(focalX, retinaX, errorPx, isSharp, isAstigUncorrected);
  }

  function updateDefectsReadout(focalX, retinaX, errorPx, isSharp, isAstigUncorrected) {
    const badge = document.getElementById("defect-status-badge");
    const simTarget = document.getElementById("vision-sim-target");
    const simDistTag = document.getElementById("vision-sim-distance-tag");
    const simCaption = document.getElementById("vision-sim-caption");
    const shapeEl = document.getElementById("defect-shape-readout");
    const focalEl = document.getElementById("defect-focal-readout");
    const explain = document.getElementById("defect-explanation");

    simDistTag.textContent =
      defectCondition === "hyperopia" || defectCondition === "presbyopia"
        ? "Schulbuch / Smartphone (Nähe ~30 cm)"
        : "Tafel im Klassenraum (Ferne)";

    if (isAstigUncorrected) {
      simTarget.style.filter = "blur(1.8px)";
      simTarget.style.transform = "scaleX(1.08) skewX(-5deg)";
    } else {
      const blurPx = isSharp ? 0 : Math.min(8, +(errorPx / 12).toFixed(1));
      simTarget.style.filter = blurPx > 0 ? `blur(${blurPx}px)` : "none";
      simTarget.style.transform = "none";
    }

    badge.className = "status-pill " + (isSharp ? "status-good" : "status-warn");
    badge.textContent = isSharp ? "Scharf auf Netzhaut!" : "Unscharfes Bild";

    if (defectCondition === "normal") shapeEl.textContent = "Normale Länge";
    else if (defectCondition === "myopia") shapeEl.textContent = "Zu lang (kurzsichtig)";
    else if (defectCondition === "hyperopia") shapeEl.textContent = "Zu kurz (weitsichtig)";
    else if (defectCondition === "presbyopia") shapeEl.textContent = "Linse unelastisch (Alter)";
    else shapeEl.textContent = "Hornhaut ungleich gewölbt";

    if (isSharp) focalEl.textContent = "Genau auf der Netzhaut ✓";
    else if (isAstigUncorrected) focalEl.textContent = "2 getrennte Brennlinien";
    else if (focalX < retinaX) focalEl.textContent = "VOR der Netzhaut";
    else focalEl.textContent = "HINTER der Netzhaut";

    if (defectCondition === "normal" && defectGlasses === "none") {
      simCaption.textContent = "Gestochen scharfe Abbildung direkt auf der Netzhaut.";
      explain.textContent = "Ein normalsichtiges Auge (Emmetropie) hat genau die passende Augapfellänge und Brechkraft – die Strahlen treffen sich ohne Brille exakt auf der Netzhaut.";
    } else if (defectCondition === "normal" && defectGlasses !== "none") {
      simCaption.textContent = "Eine fremde Brille macht ein gesundes Auge unscharf!";
      explain.textContent = "Eine unnötige Brille verschiebt den Brennpunkt weg von der Netzhaut oder verzerrt die Abbildung.";
    } else if (defectCondition === "myopia" && defectGlasses === "none") {
      simCaption.textContent = "Die entfernte Tafel wirkt ohne Brille verschwommen.";
      explain.textContent = "Bei Kurzsichtigkeit (Myopie) ist der Augapfel zu lang: Ferne Lichtstrahlen treffen sich bereits VOR der Netzhaut. Teste eine Zerstreuungslinse!";
    } else if (defectCondition === "myopia" && defectGlasses === "concave") {
      simCaption.textContent = "Korrigiert! Die Tafel ist jetzt gestochen scharf.";
      explain.textContent = "Die Zerstreuungslinse (Konkavlinse) spreizt die einfallenden Strahlen leicht auseinander – so wandert der Brennpunkt genau zurück auf die Netzhaut!";
    } else if (defectCondition === "myopia") {
      simCaption.textContent = "Falsches Brillenglas bei Kurzsichtigkeit.";
      explain.textContent = "Kurzsichtigkeit braucht eine Zerstreuungslinse (Konkavlinse), die den Brennpunkt weiter nach hinten auf die Netzhaut verschiebt.";
    } else if (defectCondition === "hyperopia" && defectGlasses === "none") {
      simCaption.textContent = "Nahe Buchstaben wirken ohne Brille verschwommen.";
      explain.textContent = "Bei Weitsichtigkeit (Hyperopie) ist der Augapfel zu kurz: Strahlen naher Gegenstände würden sich erst HINTER der Netzhaut treffen. Teste eine Sammellinse!";
    } else if (defectCondition === "hyperopia" && defectGlasses === "convex") {
      simCaption.textContent = "Korrigiert! Lesen aus der Nähe ist jetzt glasklar.";
      explain.textContent = "Die Sammellinse (Konvexlinse) bündelt das Licht vor dem Auge stärker nach innen – dadurch rückt der Brennpunkt direkt auf die Netzhaut!";
    } else if (defectCondition === "hyperopia") {
      simCaption.textContent = "Falsches Brillenglas bei Weitsichtigkeit.";
      explain.textContent = "Weitsichtigkeit braucht eine Sammellinse (Konvexlinse), damit der Brennpunkt nach vorn auf die Netzhaut rückt.";
    } else if (defectCondition === "presbyopia" && defectGlasses === "none") {
      simCaption.textContent = "Kleine Schrift aus 30 cm Abstand wirkt unscharf.";
      explain.textContent = "Bei Alterssichtigkeit (Presbyopie, meist ab ~45 Jahren) verliert die Augenlinse ihre Elastizität: Sie kann sich für die Nähe nicht mehr stark genug wölben – der Brennpunkt liegt HINTER der Netzhaut.";
    } else if (defectCondition === "presbyopia" && defectGlasses === "convex") {
      simCaption.textContent = "Korrigiert! Die Lesebrille macht den Text wieder scharf.";
      explain.textContent = "Eine Lesebrille enthält Sammellinsen (Konvexlinsen). Sie übernimmt die fehlende Nah-Brechkraft der steiferen Linse und zieht den Brennpunkt auf die Netzhaut!";
    } else if (defectCondition === "presbyopia") {
      simCaption.textContent = "Ungeeignete Linse bei Alterssichtigkeit.";
      explain.textContent = "Bei Alterssichtigkeit fehlt positive Brechkraft für die Nähe – geholfen wird mit einer Sammellinse (Lesebrille).";
    } else if (defectCondition === "astigmatism" && defectGlasses === "cylinder") {
      simCaption.textContent = "Korrigiert! Beide Achsen werden punktgenau abgebildet.";
      explain.textContent = "Eine torische Zylinderlinse bricht Licht in nur einer Achse gezielt stärker oder schwächer und gleicht die ungleichmäßig gekrümmte Hornhaut aus!";
    } else {
      simCaption.textContent = "Verzerrte Buchstaben durch zwei getrennte Brennlinien!";
      explain.textContent = "Bei einer Hornhautverkrümmung (Astigmatismus) ist die Hornhaut nicht exakt kugelförmig, sondern in zwei Richtungen verschieden gewölbt: Punkte wirken wie kleine Striche. Teste die Zylinderlinse!";
    }
  }

  /* ========================================================================
     LABOR 4: FARBSEHEN & ROT-GRÜN-SEHSCHWÄCHE-SIMULATOR
     ======================================================================== */
  const COLOR_VISION_INFO = {
    normal: {
      badge: "Alle 3 Zapfentypen aktiv",
      tone: "status-good",
      l: 100,
      m: 100,
      s: 100,
      explain: "Normales Farbsehen (Trichromasie): Im Tageslicht arbeiten alle drei Zapfentypen auf der Netzhaut zusammen – L-Zapfen (Rot), M-Zapfen (Grün) und S-Zapfen (Blau). Erst ihr Mischsignal lässt uns Millionen Farbtöne und Ampelfarben sicher unterscheiden."
    },
    deuteranopia: {
      badge: "Grün-Schwäche (Deuteranopie)",
      tone: "status-warn",
      l: 100,
      m: 8,
      s: 100,
      explain: "Bei der häufigsten Rot-Grün-Sehschwäche (Deuteranopie) fehlen oder schwächeln die Grün-Zapfen (M-Zapfen). Rot und Grün verschwimmen zu ähnlichen Gelb-/Brauntönen – die Zahl 74 im Testkreis verschwindet fast! Sie wird X-chromosomal vererbt (~8 % der Jungen, ~0,4 % der Mädchen)."
    },
    protanopia: {
      badge: "Rot-Schwäche (Protanopie)",
      tone: "status-warn",
      l: 8,
      m: 100,
      s: 100,
      explain: "Bei einer Rot-Schwäche (Protanopie) arbeiten die L-Zapfen (langwelliges Rot) kaum. Rotes Licht – etwa Bremslichter im Straßenverkehr oder rote Beeren im Laub – erscheint deutlich dunkler und bräunlich-grün."
    },
    tritanopia: {
      badge: "Blau-Gelb-Schwäche (Tritanopie)",
      tone: "status-warn",
      l: 100,
      m: 100,
      s: 8,
      explain: "Sehr seltene Störung der Blau-Zapfen (S-Zapfen, ca. 1 von 10.000 Menschen): Blau wirkt grünlich und Gelb erscheint blass oder rosa. Im Gegensatz zur Rot-Grün-Schwäche liegt das Gen dafür auf Chromosom 7 (nicht geschlechtsgebunden)."
    }
  };

  function applyColorVisionUI() {
    const svg = document.getElementById("cv-scene-svg");
    const info = COLOR_VISION_INFO[colorVisionMode] || COLOR_VISION_INFO.normal;
    if (svg) {
      svg.style.filter = colorVisionMode === "normal" ? "none" : `url(#cv-filter-${colorVisionMode})`;
    }
    const badge = document.getElementById("cv-mode-badge");
    if (badge) {
      badge.className = "status-pill " + info.tone;
      badge.textContent = info.badge;
    }
    const barL = document.getElementById("cv-cone-l");
    const barM = document.getElementById("cv-cone-m");
    const barS = document.getElementById("cv-cone-s");
    if (barL) barL.style.width = info.l + "%";
    if (barM) barM.style.width = info.m + "%";
    if (barS) barS.style.width = info.s + "%";
    const exp = document.getElementById("cv-explanation");
    if (exp) exp.textContent = info.explain;
  }

  function initColorVisionLab() {
    document.querySelectorAll("[data-cv-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        colorVisionMode = btn.getAttribute("data-cv-mode");
        document.querySelectorAll("[data-cv-mode]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        recordLabProgress("colorvision");
        applyColorVisionUI();
      });
    });
    applyColorVisionUI();
  }

  return { init: init, drawAccommodation: drawAccommodation, drawPupil: drawPupil, drawDefects: drawDefects };
})();
