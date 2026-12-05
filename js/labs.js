/* ==========================================================================
   OpticLab — Interactive Optics & Physiology Labs (Canvas Simulations)
   1. Accommodation & Ray Tracing
   2. Pupil Light Reflex
   3. Vision Defects & Corrective Lenses
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Labs = (function () {
  let onProgressUpdate = null;

  // Lab 1 state
  let accValue = 20; // 0 = very near, 100 = far horizon

  // Lab 2 state (animated smoothly)
  let pupilTargetLight = 50;
  let pupilCurrentLight = 50;
  let pupilAnimId = null;

  // Lab 3 state
  let defectCondition = "normal"; // normal | myopia | hyperopia
  let defectGlasses = "none";     // none | concave | convex

  function init(callbacks) {
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    bindSubtabs();
    initAccommodationLab();
    initPupilLab();
    initDefectsLab();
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

        window.OpticLab.Progress.markLabTried(labId);
        onProgressUpdate();

        if (labId === "accommodation") drawAccommodation();
        if (labId === "pupil") drawPupil();
        if (labId === "defects") drawDefects();
      });
    });
  }

  /* ========================================================================
     LAB 1: ACCOMMODATION & RAY TRACING
     ======================================================================== */
  function initAccommodationLab() {
    const slider = document.getElementById("acc-distance-slider");
    const brainFlip = document.getElementById("acc-brain-flip");

    slider.addEventListener("input", function () {
      accValue = Number(slider.value);
      window.OpticLab.Progress.markLabTried("accommodation");
      onProgressUpdate();
      drawAccommodation();
    });

    document.querySelectorAll("[data-acc-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        accValue = Number(btn.getAttribute("data-acc-preset"));
        slider.value = accValue;
        window.OpticLab.Progress.markLabTried("accommodation");
        onProgressUpdate();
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

    // t = 0 (very near) -> 1 (far horizon)
    const t = accValue / 100;

    // Background optical bench
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0c1829");
    bg.addColorStop(1, "#13263f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Optical axis line
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(W - 20, cy);
    ctx.stroke();
    ctx.restore();

    // Eye geometry
    const eyeCx = 550;
    const eyeR = 112;
    const retinaX = eyeCx + eyeR - 10; // ~652
    const lensX = 468;
    const corneaTipX = 426;

    // Lens thickness changes with accommodation: thick (22) when near, thin (10) when far
    const lensHalfW = 22 - t * 12;
    const lensHalfH = 44 + t * 5;

    // Object position: near = x 255, far = x 56
    const objX = 255 - t * 195;
    const objHalfH = 62 - t * 16; // slightly smaller angular scale far away, still clear
    const objTopY = cy - objHalfH;
    const objBotY = cy + objHalfH;

    // Retinal image height (inverted & smaller!)
    const imgHalfH = 34 - t * 14;
    const imgTopY = cy + imgHalfH; // top of object maps to BOTTOM of retina
    const imgBotY = cy - imgHalfH; // bottom of object maps to TOP of retina

    // Draw Eyeball Outer Sclera + Choroid + Vitreous
    ctx.save();
    // Sclera
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR + 9, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 9;
    ctx.stroke();

    // Choroid
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR + 1, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.strokeStyle = "#9f1239";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Vitreous fill
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR - 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 230, 253, 0.14)";
    ctx.fill();

    // Retina (bright golden inner arc)
    ctx.beginPath();
    ctx.arc(eyeCx, cy, eyeR - 6, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Cornea dome at left
    ctx.beginPath();
    ctx.moveTo(465, cy - 72);
    ctx.quadraticCurveTo(corneaTipX - 18, cy, 465, cy + 72);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
    ctx.fill();
    ctx.restore();

    // Ciliary muscles (contract inward when near -> closer to lens; relax outward when far)
    const muscleShift = (1 - t) * 8;
    const topMuscleY = cy - 74 + muscleShift;
    const botMuscleY = cy + 74 - muscleShift;

    ctx.fillStyle = "#e11d48";
    drawRoundedRect(ctx, lensX - 11, topMuscleY - 12, 22, 16, 6);
    ctx.fill();
    drawRoundedRect(ctx, lensX - 11, botMuscleY - 4, 22, 16, 6);
    ctx.fill();

    // Suspensory ligaments (wavy/slack when near, taut/straight when far)
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.6;
    const slack = (1 - t) * 7;
    [-5, 0, 5].forEach(function (dx) {
      // Top ligaments
      ctx.beginPath();
      ctx.moveTo(lensX + dx, topMuscleY + 3);
      ctx.quadraticCurveTo(lensX + dx + slack, (topMuscleY + cy - lensHalfH) / 2, lensX + dx * 0.6, cy - lensHalfH + 3);
      ctx.stroke();
      // Bottom ligaments
      ctx.beginPath();
      ctx.moveTo(lensX + dx, botMuscleY - 3);
      ctx.quadraticCurveTo(lensX + dx + slack, (botMuscleY + cy + lensHalfH) / 2, lensX + dx * 0.6, cy + lensHalfH - 3);
      ctx.stroke();
    });

    // Iris flaps
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(450, cy - 66);
    ctx.lineTo(450, cy - 34);
    ctx.moveTo(450, cy + 66);
    ctx.lineTo(450, cy + 34);
    ctx.stroke();

    // Crystalline Lens (elastic biconvex shape)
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

    // Draw Light Rays from Object TOP (Amber-Gold) -> through lens -> to BOTTOM of retina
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

    // Draw Light Rays from Object BOTTOM (Sky-Cyan) -> through lens -> to TOP of retina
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

    // Draw Upright Object (Tree / Glowing Arrow) at objX
    drawArrowObject(ctx, objX, objBotY, objTopY, "#f59e0b", "#38bdf8", "Object (Upright)");

    // Draw Inverted Real Image on Retina
    drawInvertedImage(ctx, retinaX, imgBotY, imgTopY);

    // Canvas Annotations
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Ciliary Muscle", lensX, 34);
    ctx.fillText(t < 0.4 ? "Thick Lens" : t > 0.65 ? "Thin Flat Lens" : "Medium Lens", lensX, H - 22);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("Retina (Inverted Image)", eyeCx + 38, 34);

    // Far-distance indicator arrow
    if (t > 0.75) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 11.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Rays arrive nearly parallel →", 122, 54);
    } else if (t < 0.3) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 11.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Rays spread outward (diverge) →", 252, 54);
    }

    // Update UI Readouts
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
    // Stem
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

    // Arrowhead at top (amber)
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(x, topY - 4);
    ctx.lineTo(x - 10, topY + 14);
    ctx.lineTo(x + 10, topY + 14);
    ctx.closePath();
    ctx.fill();

    // Base dot (cyan)
    ctx.fillStyle = botColor;
    ctx.beginPath();
    ctx.arc(x, botY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x, botY + 24);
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

    // Inverted arrowhead pointing DOWN (amber)
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(x, botY + 3);
    ctx.lineTo(x - 6, botY - 9);
    ctx.lineTo(x + 6, botY - 9);
    ctx.closePath();
    ctx.fill();

    // Cyan base now at TOP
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
      distLabel.textContent = `Near (${cm} cm — Reading close up)`;
      ciliary.textContent = "Contracted (Tight)";
      ligament.textContent = "Slack / Loose";
      lens.textContent = "Thick & Strongly Curved";
      explain.textContent =
        "Light rays from a nearby object spread outward (diverge). Your ciliary muscle contracts so the suspensory ligaments go slack, letting the elastic lens bulge thicker to bend those rays sharply onto the retina.";
    } else if (t < 0.7) {
      const m = (0.6 + (t - 0.35) * 8).toFixed(1);
      distLabel.textContent = `Mid-Range (${m} m — Classroom view)`;
      ciliary.textContent = "Moderately Active";
      ligament.textContent = "Medium Tension";
      lens.textContent = "Moderately Curved";
      explain.textContent =
        "At medium distances, your ciliary muscles partially relax to balance the lens curvature so the focal point stays locked precisely on the fovea.";
    } else {
      distLabel.textContent = "Far (6 m to ∞ — Horizon / Mountains)";
      ciliary.textContent = "Relaxed (Wide Ring)";
      ligament.textContent = "Pulled Taut / Tight";
      lens.textContent = "Thin & Flat";
      explain.textContent =
        "Light rays from distant objects arrive nearly parallel, so they need less bending. Your ciliary muscle relaxes, pulling the suspensory ligaments taut to stretch the lens thin and flat!";
    }
  }

  /* ========================================================================
     LAB 2: PUPIL LIGHT REFLEX (ADAPTATION)
     ======================================================================== */
  function initPupilLab() {
    const slider = document.getElementById("pupil-light-slider");

    slider.addEventListener("input", function () {
      pupilTargetLight = Number(slider.value);
      window.OpticLab.Progress.markLabTried("pupil");
      onProgressUpdate();
      animatePupil();
    });

    document.querySelectorAll("[data-pupil-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pupilTargetLight = Number(btn.getAttribute("data-pupil-preset"));
        slider.value = pupilTargetLight;
        window.OpticLab.Progress.markLabTried("pupil");
        onProgressUpdate();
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

    const light = pupilCurrentLight / 100; // 0 = dark, 1 = bright sun

    // Dynamic ambient background
    const rBg = Math.round(10 + light * 195);
    const gBg = Math.round(18 + light * 214);
    const bBg = Math.round(32 + light * 218);
    ctx.fillStyle = `rgb(${rBg}, ${gBg}, ${bBg})`;
    ctx.fillRect(0, 0, W, H);

    // Sunburst / moon indicator in corner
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

    // Almond eye contour (sclera opening)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy);
    ctx.quadraticCurveTo(cx, cy - 135, cx + 210, cy);
    ctx.quadraticCurveTo(cx, cy + 135, cx - 210, cy);
    ctx.closePath();

    // Soft sclera gradient
    const scleraGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 210);
    scleraGrad.addColorStop(0, "#ffffff");
    scleraGrad.addColorStop(0.75, "#f1f5f9");
    scleraGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = scleraGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    // Clip inside eyelid opening
    ctx.clip();

    // Iris circle
    const irisR = 88;
    const pupilMm = 8.0 - light * 6.0; // 8mm in pitch dark -> 2mm in bright sun
    const pupilR = 17 + (1 - light) * 46; // 63px -> 17px

    const irisGrad = ctx.createRadialGradient(cx, cy, pupilR, cx, cy, irisR);
    irisGrad.addColorStop(0, "#083344");
    irisGrad.addColorStop(0.35, "#0e7490");
    irisGrad.addColorStop(0.8, "#06b6d4");
    irisGrad.addColorStop(1, "#164e63");

    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // Radial iris muscle fibers (visualizing radial dilator fibers!)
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

    // Circular sphincter ring highlight when constricting in bright light
    if (light > 0.55) {
      ctx.beginPath();
      ctx.arc(cx, cy, pupilR + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Pupil opening (deep black)
    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fillStyle = "#030712";
    ctx.fill();

    // Realistic corneal light glint
    ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + light * 0.48})`;
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 26, 12, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 20, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Diameter measurement bracket beneath eye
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
    ctx.fillText(`Pupil: ${pupilMm.toFixed(1)} mm`, cx, barY - 10);

    // Update Readout Panel
    updatePupilReadout(light, pupilMm);
  }

  function updatePupilReadout(light, pupilMm) {
    const areaRatio = Math.pow(pupilMm / 2.0, 2);
    const pct = Math.round(light * 100);

    document.getElementById("pupil-mm-readout").textContent = `${pupilMm.toFixed(1)} mm`;
    document.getElementById("pupil-area-readout").textContent = `${areaRatio.toFixed(1)}× min light`;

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
      envBadge.textContent = "Dark Environment";
      luxText.textContent = `${pct}% · Dim / Night`;
      muscle.textContent = "Radial Muscles Contract";
      receptor.textContent = "Mostly Rods (B&W)";
      explain.textContent =
        "In darkness, the iris's radial muscles pull outward to DILATE (widen) the pupil up to 8 mm—letting in up to 16× more light! Sensitive Rod cells dominate, so you see shapes in shades of gray.";
    } else if (light < 0.68) {
      envBadge.textContent = "Moderate Indoor Light";
      luxText.textContent = `${pct}% · Classroom`;
      muscle.textContent = "Balanced Iris Tone";
      receptor.textContent = "Cones + Rods Active";
      explain.textContent =
        "In comfortable indoor light, the pupil stays medium-sized (~4–5 mm). Both sharp detail and vivid colors work smoothly without straining the retina.";
    } else {
      envBadge.textContent = "Bright Glare!";
      luxText.textContent = `${pct}% · Bright Sunlight`;
      muscle.textContent = "Circular Muscles Contract";
      receptor.textContent = "Cones Dominant (Color)";
      explain.textContent =
        "In bright sunlight, circular (sphincter) muscles in the iris tighten to CONSTRICT (shrink) the pupil to ~2 mm. This protects your retina from blinding glare while Cone cells deliver ultra-sharp color vision.";
    }
  }

  /* ========================================================================
     LAB 3: VISION DEFECTS & CORRECTIVE GLASSES
     ======================================================================== */
  function initDefectsLab() {
    document.querySelectorAll("[data-condition]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        defectCondition = btn.getAttribute("data-condition");
        document.querySelectorAll("[data-condition]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        window.OpticLab.Progress.markLabTried("defects");
        onProgressUpdate();
        drawDefects();
      });
    });

    document.querySelectorAll("[data-glasses]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        defectGlasses = btn.getAttribute("data-glasses");
        document.querySelectorAll("[data-glasses]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        window.OpticLab.Progress.markLabTried("defects");
        onProgressUpdate();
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

    // Optical axis
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(W - 20, cy);
    ctx.stroke();
    ctx.restore();

    // Eyeball dimensions depend on condition
    const eyeRx = defectCondition === "myopia" ? 132 : defectCondition === "hyperopia" ? 96 : 112;
    const eyeRy = 108;
    const lensX = 432;
    const eyeCx = lensX + eyeRx - 28;
    const retinaX = eyeCx + eyeRx - 8;

    // Natural eye focal point (without glasses):
    // Normal: lands on retina (retinaX)
    // Myopia: lands ~42px in FRONT of retina
    // Hyperopia: lands ~44px BEHIND retina
    let baseFocalX = retinaX;
    if (defectCondition === "myopia") baseFocalX = retinaX - 46;
    if (defectCondition === "hyperopia") baseFocalX = retinaX + 48;

    // Effect of corrective glasses lens
    let focalShift = 0;
    if (defectGlasses === "concave") focalShift = +46; // diverges rays -> pushes focus BACK
    if (defectGlasses === "convex") focalShift = -48;  // converges rays -> pulls focus FORWARD

    const focalX = baseFocalX + focalShift;
    const errorPx = Math.abs(focalX - retinaX);
    const isSharp = errorPx <= 6;

    // Draw Eyeball (elongated for myopia, shorter for hyperopia)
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

    // Retina arc
    ctx.beginPath();
    ctx.ellipse(eyeCx, cy, eyeRx - 6, eyeRy - 6, 0, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Cornea
    ctx.beginPath();
    ctx.moveTo(lensX - 2, cy - 68);
    ctx.quadraticCurveTo(lensX - 42, cy, lensX - 2, cy + 68);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Eye Lens
    ctx.beginPath();
    ctx.moveTo(lensX, cy - 46);
    ctx.quadraticCurveTo(lensX + 26, cy, lensX, cy + 46);
    ctx.quadraticCurveTo(lensX - 26, cy, lensX, cy - 46);
    ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Draw Corrective Glasses Lens at x = 286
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
      ctx.fillText("Concave Lens", glassesX, cy - 80);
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
      ctx.fillText("Convex Lens", glassesX, cy - 80);
      ctx.restore();
    }

    // Incoming rays + refraction through glasses & eye lens
    const offsets = [-36, -18, 0, 18, 36];
    const startX = 48;
    const isNearTest = defectCondition === "hyperopia";

    offsets.forEach(function (dy) {
      const yStart = isNearTest ? cy + dy * 0.25 : cy + dy;
      const yAtGlasses = cy + dy;
      // Glasses slightly diverge (concave) or converge (convex) rays before eye lens
      let yAtEyeLens = yAtGlasses;
      if (defectGlasses === "concave") yAtEyeLens = cy + dy * 1.16;
      if (defectGlasses === "convex") yAtEyeLens = cy + dy * 0.82;

      ctx.save();
      ctx.strokeStyle = isSharp ? "rgba(52, 211, 153, 0.88)" : "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = dy === 0 ? 1.5 : 2;
      ctx.beginPath();
      ctx.moveTo(startX, yStart);
      ctx.lineTo(glassesX, yAtGlasses);
      ctx.lineTo(lensX, yAtEyeLens);

      if (focalX <= retinaX) {
        // Rays cross at focalX, then continue spreading until retinaX!
        const slope = (cy - yAtEyeLens) / (focalX - lensX);
        const yAtRetina = cy + slope * (retinaX - focalX);
        ctx.lineTo(focalX, cy);
        ctx.lineTo(retinaX, yAtRetina);
        ctx.stroke();
      } else {
        // Rays hit retina BEFORE converging; draw dashed projection behind retina to focalX
        const slope = (cy - yAtEyeLens) / (focalX - lensX);
        const yAtRetina = yAtEyeLens + slope * (retinaX - lensX);
        ctx.lineTo(retinaX, yAtRetina);
        ctx.stroke();

        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(248, 113, 113, 0.78)";
        ctx.moveTo(retinaX, yAtRetina);
        ctx.lineTo(focalX, cy);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Draw glowing Focal Point marker
    ctx.save();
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
    ctx.fillText(isSharp ? "Focal Point (On Retina!)" : "Focal Point", focalX, cy + 28);
    ctx.restore();

    // Label incoming light source
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(isNearTest ? "📖 Rays from Nearby Book" : "🏫 Parallel Rays from Far Whiteboard", 24, 32);

    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center";
    ctx.fillText("Retina", retinaX - 18, cy - eyeRy + 20);

    updateDefectsReadout(focalX, retinaX, errorPx, isSharp);
  }

  function updateDefectsReadout(focalX, retinaX, errorPx, isSharp) {
    const badge = document.getElementById("defect-status-badge");
    const simTarget = document.getElementById("vision-sim-target");
    const simDistTag = document.getElementById("vision-sim-distance-tag");
    const simCaption = document.getElementById("vision-sim-caption");
    const shapeEl = document.getElementById("defect-shape-readout");
    const focalEl = document.getElementById("defect-focal-readout");
    const explain = document.getElementById("defect-explanation");

    simDistTag.textContent =
      defectCondition === "hyperopia" ? "Textbook Page (Close Up)" : "Classroom Whiteboard (Far)";

    const blurPx = isSharp ? 0 : Math.min(8, +(errorPx / 12).toFixed(1));
    simTarget.style.filter = blurPx > 0 ? `blur(${blurPx}px)` : "none";

    badge.className = "status-pill " + (isSharp ? "status-good" : "status-warn");
    badge.textContent = isSharp ? "Sharp Focus on Retina!" : "Blurry Image";

    if (defectCondition === "normal") shapeEl.textContent = "Normal Length";
    else if (defectCondition === "myopia") shapeEl.textContent = "Too Long (Myopic)";
    else shapeEl.textContent = "Too Short (Hyperopic)";

    if (isSharp) focalEl.textContent = "Directly on Retina ✓";
    else if (focalX < retinaX) focalEl.textContent = "In FRONT of Retina";
    else focalEl.textContent = "BEHIND the Retina";

    // Contextual Grade 8 explanation
    if (defectCondition === "normal" && defectGlasses === "none") {
      simCaption.textContent = "Crystal-clear focus right on the retina.";
      explain.textContent = "A normal eye has just the right eyeball length and focusing power, so light rays meet sharply on the retina with no glasses needed.";
    } else if (defectCondition === "normal" && defectGlasses !== "none") {
      simCaption.textContent = "Wearing someone else's glasses blurs a healthy eye!";
      explain.textContent = `Putting a ${defectGlasses} lens in front of a normal eye shifts the focal point ${defectGlasses === "concave" ? "behind" : "in front of"} the retina, making clear vision blurry.`;
    } else if (defectCondition === "myopia" && defectGlasses === "none") {
      simCaption.textContent = "Distant whiteboard looks blurry without glasses.";
      explain.textContent = "In nearsightedness (myopia), the eyeball is slightly too long, so distant light rays meet IN FRONT of the retina and spread out again. Try putting on a Concave lens!";
    } else if (defectCondition === "myopia" && defectGlasses === "concave") {
      simCaption.textContent = "Fixed! Distant whiteboard is now razor sharp.";
      explain.textContent = "A Concave (diverging) lens spreads incoming rays slightly apart before they enter the eye—pushing the focal point back onto the retina!";
    } else if (defectCondition === "myopia" && defectGlasses === "convex") {
      simCaption.textContent = "Even blurrier! Wrong lens type for myopia.";
      explain.textContent = "A Convex lens bends rays inward even MORE, pulling the focal point further in front of the retina. Myopia needs a Concave lens instead.";
    } else if (defectCondition === "hyperopia" && defectGlasses === "none") {
      simCaption.textContent = "Close-up textbook words look blurry without glasses.";
      explain.textContent = "In farsightedness (hyperopia), the eyeball is too short (or lens too weak), so rays from nearby objects aim for a focal point BEHIND the retina. Try a Convex lens!";
    } else if (defectCondition === "hyperopia" && defectGlasses === "convex") {
      simCaption.textContent = "Fixed! Close-up reading is now crystal clear.";
      explain.textContent = "A Convex (converging) lens bends incoming light inward before it enters the eye—pulling the focal point forward directly onto the retina!";
    } else {
      simCaption.textContent = "Even blurrier! Wrong lens type for hyperopia.";
      explain.textContent = "A Concave lens spreads light outward, pushing the focal point even farther behind the retina. Hyperopia needs a Convex lens instead.";
    }
  }

  return { init: init, drawAccommodation: drawAccommodation, drawPupil: drawPupil, drawDefects: drawDefects };
})();
