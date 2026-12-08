/* ==========================================================================
   SehLabor — Dreh- & befahrbares 3D-Modell des menschlichen Augapfels
   Reine Canvas-3D-Engine (ohne externe Abhängigkeiten, iPad Touch-optimiert)
   Mit animierten Lichtstrahlen, Schnittansicht, Kamerafahrt & 13 Beschriftungen
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Eye3D = (function () {
  const PIN_3D = [
    { id: "cornea",         short: "Hornhaut",              cat: "optics", pos: [-1.06, -0.18, 0.28], flyT: 0.22 },
    { id: "aqueous-humor",  short: "Kammerwasser",          cat: "optics", pos: [-0.88, 0.16, 0.24],  flyT: 0.28 },
    { id: "iris",           short: "Regenbogenhaut",        cat: "optics", pos: [-0.76, -0.36, 0.34], flyT: 0.40 },
    { id: "pupil",          short: "Pupille",               cat: "optics", pos: [-0.77, 0.00, 0.00],  flyT: 0.44 },
    { id: "ciliary-body",   short: "Ziliarmuskel & Bänder", cat: "optics", pos: [-0.66, -0.58, 0.20], flyT: 0.48 },
    { id: "lens",           short: "Augenlinse",            cat: "optics", pos: [-0.54, 0.24, 0.22],  flyT: 0.56 },
    { id: "sclera",         short: "Lederhaut",             cat: "coats",  pos: [0.05, -0.96, 0.34],  flyT: 0.08 },
    { id: "choroid",        short: "Aderhaut",              cat: "coats",  pos: [0.35, -0.82, 0.32],  flyT: 0.72 },
    { id: "vitreous-humor", short: "Glaskörper",            cat: "coats",  pos: [0.08, 0.22, 0.26],   flyT: 0.74 },
    { id: "retina",         short: "Netzhaut",              cat: "neural", pos: [0.58, -0.54, 0.30],  flyT: 0.90 },
    { id: "fovea",          short: "Gelber Fleck",          cat: "neural", pos: [0.85, 0.00, 0.00],   flyT: 1.00 },
    { id: "blind-spot",     short: "Blinder Fleck",         cat: "neural", pos: [0.81, 0.25, 0.14],   flyT: 0.96 },
    { id: "optic-nerve",    short: "Sehnerv",               cat: "neural", pos: [1.18, 0.34, 0.16],   flyT: 0.12 }
  ];

  const CAT_COLORS = {
    optics: "#0284c7",
    coats:  "#475569",
    neural: "#d97706"
  };

  const FS_ENTER_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  const FS_EXIT_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';

  let container = null;
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let isRunning = false;
  let lastFrameMs = 0;

  let callbacks = {
    onSelectPart: null,
    onToggleLabels: null
  };

  let viewState = {
    mode: "orbit",         // "orbit" | "fly"
    yaw: 0.46,             // Orbit-Azimut (rad)
    pitch: 0.22,           // Orbit-Neigung (rad)
    dist: 2.75,            // Orbit-Abstand
    cutaway: 0.85,         // 0 = geschlossen, 1 = Halbschnitt offen
    flyProgress: 0.0,      // 0..1 entlang der optischen Achse (-X -> +X)
    autoFly: false,
    lookYaw: 0.0,          // Zusätzlicher Blickwinkel im Flugmodus
    lookPitch: 0.0,
    showRays: true,
    showTree: false,
    showLabels: true,
    selectedId: "cornea",
    filter: "all"
  };

  let hitBoxes = [];       // Projektionen der anklickbaren Labels / Pins
  let pointer = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false
  };

  /* ---------------- 3D VEKTOR-HELFER ---------------- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function buildCameraBasis() {
    let camPos;
    let target;
    let fov;

    if (viewState.mode === "fly") {
      const t = Math.max(0, Math.min(1, viewState.flyProgress));
      // Kamerafahrt von -2.35 (vor Hornhaut) durch Pupille & Linse bis +0.52 (Blick auf Netzhaut/Fovea)
      const camX = -2.35 + t * 2.88;
      const camY = Math.sin(t * Math.PI) * 0.02;
      const camZ = (1 - t) * 0.08;
      camPos = [camX, camY, camZ];

      const baseDir = norm([1.0, 0.02 * t, -0.02 * (1 - t)]);
      // Drehung durch lookYaw / lookPitch beim Umschauen im Inneren
      const cosY = Math.cos(viewState.lookYaw);
      const sinY = Math.sin(viewState.lookYaw);
      const cosP = Math.cos(viewState.lookPitch);
      const sinP = Math.sin(viewState.lookPitch);
      const dx = baseDir[0] * cosY * cosP - baseDir[2] * sinY * cosP;
      const dz = baseDir[0] * sinY * cosP + baseDir[2] * cosY * cosP;
      const dy = sinP + baseDir[1] * cosP;
      target = add(camPos, norm([dx, dy, dz]));
      fov = 1.05;
    } else {
      target = viewState.showTree ? [-0.26, 0.02, 0.0] : [0.06, 0.02, 0.0];
      const d = viewState.dist;
      const cp = Math.cos(viewState.pitch);
      const sp = Math.sin(viewState.pitch);
      const cy = Math.cos(viewState.yaw);
      const sy = Math.sin(viewState.yaw);
      camPos = [
        target[0] - d * Math.sin(viewState.yaw) * cp,
        target[1] - d * sp,
        target[2] + d * cy * cp
      ];
      fov = 1.48;
    }

    const forward = norm(sub(target, camPos));
    let upHint = [0, 1, 0];
    if (Math.abs(dot(forward, upHint)) > 0.96) upHint = [0, 0, 1];
    const right = norm(cross(forward, upHint));
    const up = cross(right, forward);

    return { camPos: camPos, forward: forward, right: right, up: up, fov: fov };
  }

  function projectPoint(pt, cam, w, h) {
    const rel = sub(pt, cam.camPos);
    const zCam = dot(rel, cam.forward);
    if (zCam <= 0.08) return null;
    const xCam = dot(rel, cam.right);
    const yCam = dot(rel, cam.up);
    const scale = Math.min(w, h) * 0.56 * cam.fov / zCam;
    return {
      x: w * 0.5 + xCam * scale,
      y: h * 0.5 - yCam * scale,
      z: zCam,
      scale: scale
    };
  }

  /* ---------------- SHADED 3D MESH GENERATOR ---------------- */
  function shadeColor(rgb, normal, viewDir, specPower, boost) {
    const light1 = norm([-0.55, -0.65, 0.52]);
    const light2 = norm([0.45, 0.35, 0.72]);
    const diff1 = Math.max(0, dot(normal, light1));
    const diff2 = Math.max(0, dot(normal, light2)) * 0.35;
    const ambient = 0.42;
    const halfVec = norm(add(light1, viewDir));
    const spec = specPower > 0 ? Math.pow(Math.max(0, dot(normal, halfVec)), specPower) * 0.45 : 0;
    const mult = Math.min(1.28, ambient + diff1 * 0.58 + diff2 + (boost || 0));
    const r = Math.min(255, Math.round(rgb[0] * mult + spec * 255));
    const g = Math.min(255, Math.round(rgb[1] * mult + spec * 255));
    const b = Math.min(255, Math.round(rgb[2] * mult + spec * 255));
    return [r, g, b];
  }

  function isSelectedHighlight(id) {
    return viewState.selectedId === id;
  }

  function matchesFilter(cat) {
    return viewState.filter === "all" || viewState.filter === cat;
  }

  function pushShellQuads(faces, radius, rgb, alpha, alphaStartPhi, alphaSpanPhi, thetaMin, thetaMax, stepsU, stepsV, id, cat, invertNormal) {
    if (!matchesFilter(cat) && viewState.filter !== "all") {
      alpha *= 0.26;
    }
    const sel = isSelectedHighlight(id);
    const dTheta = (thetaMax - thetaMin) / stepsU;
    const dPhi = alphaSpanPhi / stepsV;

    for (let i = 0; i < stepsU; i++) {
      const t0 = thetaMin + i * dTheta;
      const t1 = t0 + dTheta;
      for (let j = 0; j < stepsV; j++) {
        const p0 = alphaStartPhi + j * dPhi;
        const p1 = p0 + dPhi;

        const pts = [
          sphToEye(radius, t0, p0),
          sphToEye(radius, t1, p0),
          sphToEye(radius, t1, p1),
          sphToEye(radius, t0, p1)
        ];
        const center = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
        let n = norm(center);
        if (invertNormal) n = mul(n, -1);

        faces.push({
          pts: pts,
          center: center,
          n: n,
          rgb: sel ? [Math.min(255, rgb[0] + 42), Math.min(255, rgb[1] + 55), Math.min(255, rgb[2] + 65)] : rgb,
          alpha: alpha,
          stroke: sel ? "rgba(14, 165, 233, 0.65)" : "rgba(15, 23, 42, 0.08)",
          spec: id === "sclera" ? 28 : 10,
          id: id
        });
      }
    }
  }

  // theta = 0 ist Vorderseite (-X), theta = PI ist Rückseite (+X)
  function sphToEye(r, theta, phi) {
    const x = -r * Math.cos(theta);
    const sinT = r * Math.sin(theta);
    const y = sinT * Math.sin(phi);
    const z = sinT * Math.cos(phi);
    return [x, y, z];
  }

  function buildScenePrimitives(timeSec) {
    const faces = [];
    const lines = [];
    const cutAngle = viewState.cutaway * Math.PI * 0.92;
    const phiStart = cutAngle * 0.52;
    const phiSpan = Math.max(0.25, Math.PI * 2 - cutAngle);

    // 1. Äußere Hüllen (Lederhaut, Aderhaut, Netzhaut) mit Halbschnitt-Öffnung
    pushShellQuads(faces, 1.00, [226, 232, 240], 1.0, phiStart, phiSpan, 0.56, Math.PI, 14, 20, "sclera", "coats", false);
    pushShellQuads(faces, 0.93, [159, 18, 57],  1.0, phiStart, phiSpan, 0.58, Math.PI, 13, 18, "choroid", "coats", true);
    pushShellQuads(faces, 0.86, [245, 184, 38], 0.98, phiStart, phiSpan, 0.60, Math.PI * 0.99, 12, 18, "retina", "neural", true);

    // Schnittkanten-Wände bei offenem Schnitt (zeigt 3 Schichten deutlich!)
    if (cutAngle > 0.12) {
      const cutPhis = [phiStart, phiStart + phiSpan];
      const cutSteps = 12;
      const tMin = 0.58;
      const tMax = Math.PI;
      const dt = (tMax - tMin) / cutSteps;
      cutPhis.forEach(function (phi) {
        for (let i = 0; i < cutSteps; i++) {
          const t0 = tMin + i * dt;
          const t1 = t0 + dt;
          // Lederhaut-Schnittkante
          faces.push({
            pts: [sphToEye(1.0, t0, phi), sphToEye(1.0, t1, phi), sphToEye(0.93, t1, phi), sphToEye(0.93, t0, phi)],
            center: sphToEye(0.965, (t0 + t1) * 0.5, phi),
            n: [0, Math.cos(phi), -Math.sin(phi)],
            rgb: [203, 213, 225],
            alpha: 1,
            stroke: "rgba(71, 85, 105, 0.35)",
            spec: 8,
            id: "sclera"
          });
          // Aderhaut-Schnittkante
          faces.push({
            pts: [sphToEye(0.93, t0, phi), sphToEye(0.93, t1, phi), sphToEye(0.86, t1, phi), sphToEye(0.86, t0, phi)],
            center: sphToEye(0.895, (t0 + t1) * 0.5, phi),
            n: [0, Math.cos(phi), -Math.sin(phi)],
            rgb: [190, 18, 60],
            alpha: 1,
            stroke: "rgba(136, 19, 55, 0.35)",
            spec: 8,
            id: "choroid"
          });
        }
      });
    }

    // 2. Hornhaut (transparente gewölbte Vorderkappe)
    const corneaStepsU = 7;
    const corneaStepsV = 18;
    const corneaAlpha = viewState.mode === "fly" && viewState.flyProgress > 0.25 ? 0.16 : 0.44;
    for (let i = 0; i < corneaStepsU; i++) {
      const a0 = (i / corneaStepsU) * 0.62;
      const a1 = ((i + 1) / corneaStepsU) * 0.62;
      for (let j = 0; j < corneaStepsV; j++) {
        const p0 = (j / corneaStepsV) * Math.PI * 2;
        const p1 = ((j + 1) / corneaStepsV) * Math.PI * 2;
        function cPt(ang, p) {
          return [-0.52 - 0.64 * Math.cos(ang), 0.64 * Math.sin(ang) * Math.sin(p) * 0.88, 0.64 * Math.sin(ang) * Math.cos(p) * 0.88];
        }
        const pts = [cPt(a0, p0), cPt(a1, p0), cPt(a1, p1), cPt(a0, p1)];
        const cen = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
        faces.push({
          pts: pts,
          center: cen,
          n: norm(sub(cen, [-0.52, 0, 0])),
          rgb: isSelectedHighlight("cornea") ? [56, 189, 248] : [186, 230, 253],
          alpha: corneaAlpha,
          stroke: "rgba(14, 165, 233, 0.32)",
          spec: 64,
          id: "cornea"
        });
      }
    }

    // 3. Regenbogenhaut (Iris-Ring mit echtem Loch für Pupille!) & Pupillen-Markierungsring
    const irisSegs = 22;
    const irisX = -0.77;
    const rPupil = 0.20;
    const rIrisOuter = 0.54;
    for (let j = 0; j < irisSegs; j++) {
      const p0 = (j / irisSegs) * Math.PI * 2;
      const p1 = ((j + 1) / irisSegs) * Math.PI * 2;
      const pts = [
        [irisX, rPupil * Math.sin(p0), rPupil * Math.cos(p0)],
        [irisX - 0.02, rIrisOuter * Math.sin(p0), rIrisOuter * Math.cos(p0)],
        [irisX - 0.02, rIrisOuter * Math.sin(p1), rIrisOuter * Math.cos(p1)],
        [irisX, rPupil * Math.sin(p1), rPupil * Math.cos(p1)]
      ];
      const cen = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
      faces.push({
        pts: pts,
        center: cen,
        n: [-1, 0, 0],
        rgb: isSelectedHighlight("iris") ? [34, 211, 238] : [14, 116, 144],
        alpha: 0.94,
        stroke: "rgba(165, 243, 252, 0.45)",
        spec: 20,
        id: "iris"
      });
    }

    // Ziliarmuskel-Ring & Linsenbänder
    const cilSegs = 18;
    for (let j = 0; j < cilSegs; j++) {
      const p0 = (j / cilSegs) * Math.PI * 2;
      const p1 = ((j + 1) / cilSegs) * Math.PI * 2;
      const pts = [
        [-0.70, 0.54 * Math.sin(p0), 0.54 * Math.cos(p0)],
        [-0.60, 0.72 * Math.sin(p0), 0.72 * Math.cos(p0)],
        [-0.60, 0.72 * Math.sin(p1), 0.72 * Math.cos(p1)],
        [-0.70, 0.54 * Math.sin(p1), 0.54 * Math.cos(p1)]
      ];
      faces.push({
        pts: pts,
        center: [-0.65, 0.63 * Math.sin((p0 + p1) * 0.5), 0.63 * Math.cos((p0 + p1) * 0.5)],
        n: [-0.4, -Math.sin(p0), -Math.cos(p0)],
        rgb: isSelectedHighlight("ciliary-body") ? [251, 113, 133] : [225, 29, 72],
        alpha: 0.92,
        stroke: "rgba(136, 19, 55, 0.4)",
        spec: 12,
        id: "ciliary-body"
      });

      // Linsenbänder (Zonulafasern)
      lines.push({
        a: [-0.64, 0.56 * Math.sin(p0), 0.56 * Math.cos(p0)],
        b: [-0.55, 0.36 * Math.sin(p0), 0.36 * Math.cos(p0)],
        color: "rgba(148, 163, 184, 0.75)",
        width: 1.2
      });
    }

    // 4. Augenlinse (transluzentes bikonvexes Ellipsoid)
    const lensU = 8;
    const lensV = 18;
    const lensAlpha = viewState.mode === "fly" && viewState.flyProgress > 0.54 ? 0.16 : 0.62;
    for (let i = 0; i < lensU; i++) {
      const t0 = (i / lensU) * Math.PI;
      const t1 = ((i + 1) / lensU) * Math.PI;
      for (let j = 0; j < lensV; j++) {
        const p0 = (j / lensV) * Math.PI * 2;
        const p1 = ((j + 1) / lensV) * Math.PI * 2;
        function lPt(t, p) {
          return [-0.55 - 0.14 * Math.cos(t), 0.36 * Math.sin(t) * Math.sin(p), 0.36 * Math.sin(t) * Math.cos(p)];
        }
        const pts = [lPt(t0, p0), lPt(t1, p0), lPt(t1, p1), lPt(t0, p1)];
        const cen = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
        faces.push({
          pts: pts,
          center: cen,
          n: norm(sub(cen, [-0.55, 0, 0])),
          rgb: isSelectedHighlight("lens") ? [56, 189, 248] : [216, 243, 255],
          alpha: lensAlpha,
          stroke: "rgba(2, 132, 199, 0.25)",
          spec: 70,
          id: "lens"
        });
      }
    }

    // 5. Gelber Fleck (Fovea centralis) & Blinder Fleck auf hinterer Netzhaut
    function pushDisc(center, normal, rDisc, rgb, id, alpha) {
      const segs = 12;
      let upV = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
      const uAxis = norm(cross(normal, upV));
      const vAxis = cross(normal, uAxis);
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI * 2;
        const a1 = ((k + 1) / segs) * Math.PI * 2;
        const p1 = add(center, add(mul(uAxis, rDisc * Math.cos(a0)), mul(vAxis, rDisc * Math.sin(a0))));
        const p2 = add(center, add(mul(uAxis, rDisc * Math.cos(a1)), mul(vAxis, rDisc * Math.sin(a1))));
        faces.push({
          pts: [center, p1, p2, center],
          center: center,
          n: normal,
          rgb: rgb,
          alpha: alpha,
          stroke: "rgba(180, 83, 9, 0.45)",
          spec: 16,
          id: id
        });
      }
    }
    pushDisc([0.845, 0, 0], [-1, 0, 0], 0.11, isSelectedHighlight("fovea") ? [254, 240, 138] : [250, 204, 21], "fovea", 0.98);
    pushDisc([0.79, 0.24, 0.13], norm([-0.92, -0.28, -0.15]), 0.10, isSelectedHighlight("blind-spot") ? [255, 251, 235] : [254, 243, 199], "blind-spot", 0.98);

    // 6. Sehnerv-Strang nach hinten (+X Richtung Gehirn)
    const nerveSteps = 6;
    const nerveSegs = 14;
    for (let s = 0; s < nerveSteps; s++) {
      const f0 = s / nerveSteps;
      const f1 = (s + 1) / nerveSteps;
      const c0 = [0.92 + f0 * 0.56, 0.26 + f0 * 0.14, 0.13 + f0 * 0.05];
      const c1 = [0.92 + f1 * 0.56, 0.26 + f1 * 0.14, 0.13 + f1 * 0.05];
      const rN = 0.12;
      for (let j = 0; j < nerveSegs; j++) {
        const a0 = (j / nerveSegs) * Math.PI * 2;
        const a1 = ((j + 1) / nerveSegs) * Math.PI * 2;
        const nVec = [0, Math.sin((a0 + a1) * 0.5), Math.cos((a0 + a1) * 0.5)];
        const pts = [
          [c0[0], c0[1] + rN * Math.sin(a0), c0[2] + rN * Math.cos(a0)],
          [c1[0], c1[1] + rN * Math.sin(a0), c1[2] + rN * Math.cos(a0)],
          [c1[0], c1[1] + rN * Math.sin(a1), c1[2] + rN * Math.cos(a1)],
          [c0[0], c0[1] + rN * Math.sin(a1), c0[2] + rN * Math.cos(a1)]
        ];
        faces.push({
          pts: pts,
          center: mul(add(c0, c1), 0.5),
          n: nVec,
          rgb: isSelectedHighlight("optic-nerve") ? [251, 191, 36] : [217, 119, 6],
          alpha: 0.98,
          stroke: "rgba(146, 64, 14, 0.35)",
          spec: 12,
          id: "optic-nerve"
        });
      }
    }

    // 7. Motiv: Baum (aufrechtes 3D-Objekt vor der Hornhaut + verkleinertes, umgekehrtes Bild auf der Netzhaut)
    const tx = -1.68;
    function mapToRetina(u, v, rOffset) {
      const yRet = -v * 0.70;
      const zRet = -u * 0.70;
      const rRet = 0.826 - (rOffset || 0);
      const xRet = Math.sqrt(Math.max(0.08, rRet * rRet - yRet * yRet - zRet * zRet));
      return [xRet, yRet, zRet];
    }

    if (viewState.showTree) {
      function pushWorldPanel(pts, rgb, alpha, stroke, id, nVec) {
        const cen = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
        faces.push({ pts: pts, center: cen, n: nVec || [0, 0, 1], rgb: rgb, alpha: alpha, stroke: stroke, spec: 4, id: id || "tree-motif" });
      }
      function pushRetinaQuad(uvList, rgb, alpha, stroke, rOffset) {
        const pts = uvList.map(function (uv) { return mapToRetina(uv[0], uv[1], rOffset); });
        const cen = mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25);
        faces.push({ pts: pts, center: cen, n: [-1, 0, 0], rgb: rgb, alpha: alpha, stroke: stroke, spec: 0, id: "retina-image" });
      }

      // A) Aufrechter 3D-Baum vor der Hornhaut (kreuzende Ebenen in XY & XZ für volle 3D-Sichtbarkeit)
      // Bodenstreifen unter dem Stamm (y = -0.38)
      pushWorldPanel(
        [[tx - 0.07, -0.38, -0.19], [tx + 0.07, -0.38, -0.19], [tx + 0.07, -0.38, 0.19], [tx - 0.07, -0.38, 0.19]],
        [63, 131, 78], 0.92, "rgba(22, 101, 52, 0.45)", "tree-motif", [0, 1, 0]
      );
      // 3D-Stamm (zwei senkrechte Ebenen)
      pushWorldPanel(
        [[tx, -0.38, -0.045], [tx, -0.01, -0.045], [tx, -0.01, 0.045], [tx, -0.38, 0.045]],
        [146, 92, 48], 0.98, "rgba(69, 26, 3, 0.45)", "tree-motif", [-1, 0, 0]
      );
      pushWorldPanel(
        [[tx - 0.045, -0.38, 0], [tx - 0.045, -0.01, 0], [tx + 0.045, -0.01, 0], [tx + 0.045, -0.38, 0]],
        [120, 74, 36], 0.98, "rgba(69, 26, 3, 0.45)", "tree-motif", [0, 0, 1]
      );

      // Dreistufige Baumkrone in 3D (je Ebene entlang Z und entlang X)
      const crownTiers = [
        { y0: -0.03, y1: 0.14, wBot: 0.25, wTop: 0.12, rgb: [22, 163, 74] },
        { y0: 0.10,  y1: 0.26, wBot: 0.20, wTop: 0.09, rgb: [34, 197, 94] },
        { y0: 0.21,  y1: 0.39, wBot: 0.13, wTop: 0.015, rgb: [74, 222, 128] }
      ];
      crownTiers.forEach(function (tier) {
        pushWorldPanel(
          [[tx, tier.y0, -tier.wBot], [tx, tier.y1, -tier.wTop], [tx, tier.y1, tier.wTop], [tx, tier.y0, tier.wBot]],
          tier.rgb, 0.96, "rgba(20, 83, 45, 0.45)", "tree-motif", [-0.7, 0.3, 0.6]
        );
        pushWorldPanel(
          [[tx - tier.wBot * 0.85, tier.y0, 0], [tx - tier.wTop * 0.85, tier.y1, 0], [tx + tier.wTop * 0.85, tier.y1, 0], [tx + tier.wBot * 0.85, tier.y0, 0]],
          tier.rgb, 0.96, "rgba(20, 83, 45, 0.45)", "tree-motif", [0, 0.3, 1]
        );
      });

      // Roter Blüten-/Apfelpunkt oben an der Krone als klares Orientierungsmerkmal
      pushWorldPanel(
        [[tx - 0.032, 0.26, 0.015], [tx - 0.032, 0.32, 0.015], [tx + 0.032, 0.32, 0.015], [tx + 0.032, 0.26, 0.015]],
        [239, 68, 68], 1.0, "rgba(153, 27, 27, 0.6)", "tree-motif", [0, 0, 1]
      );

      // B) Verkleinertes, umgekehrtes Netzhautbild direkt auf der inneren Netzhautfläche
      const haloSegs = 14;
      for (let k = 0; k < haloSegs; k++) {
        const a0 = (k / haloSegs) * Math.PI * 2;
        const a1 = ((k + 1) / haloSegs) * Math.PI * 2;
        pushRetinaQuad(
          [[0, 0], [0.34 * Math.cos(a0), 0.35 * Math.sin(a0)], [0.34 * Math.cos(a1), 0.35 * Math.sin(a1)], [0, 0]],
          [255, 251, 235], 0.34, null, 0
        );
      }
      // Umgekehrter Stamm auf der Netzhaut (zeigt nach OBEN!)
      pushRetinaQuad(
        [[-0.05, -0.38], [-0.05, -0.01], [0.05, -0.01], [0.05, -0.38]],
        [146, 84, 38], 0.98, "rgba(69, 26, 3, 0.55)", 0.002
      );
      // Umgekehrte grüne Baumkrone auf der Netzhaut (zeigt nach UNTEN!)
      crownTiers.forEach(function (tier) {
        pushRetinaQuad(
          [[-tier.wBot, tier.y0], [-tier.wTop, tier.y1], [tier.wTop, tier.y1], [tier.wBot, tier.y0]],
          tier.rgb, 0.98, "rgba(20, 83, 45, 0.55)", 0.003
        );
      });
      // Roter Orientierungspunkt zeigt auf der Netzhaut nach UNTEN (leicht vorgelagert, damit er deutlich sichtbar bleibt)
      pushRetinaQuad(
        [[-0.036, 0.26], [-0.036, 0.32], [0.036, 0.32], [0.036, 0.26]],
        [248, 113, 113], 1.0, "rgba(153, 27, 27, 0.7)", 0.008
      );
    }

    // 8. Sichtbare animierte Lichtstrahlen (Parallelstrahlen oder kreuzende Baum-Strahlen)
    if (viewState.showRays && viewState.showTree) {
      const topSrc = [tx, 0.37, 0];
      const topRet = mapToRetina(0, 0.37, 0.004);
      const botSrc = [tx, -0.36, 0];
      const botRet = mapToRetina(0, -0.36, 0.004);

      const treeRays = [
        // Kronenspitze -> untere Netzhaut (leuchtend grün)
        { pts: [topSrc, [-1.06, 0.16, 0], [-0.55, 0.00, 0], topRet], color: "rgba(74, 222, 128, 0.95)", w: 2.2, pOff: 0.00 },
        { pts: [topSrc, [-1.06, 0.25, 0], [-0.55, 0.20, 0], topRet], color: "rgba(134, 239, 172, 0.78)", w: 1.7, pOff: 0.35 },
        // Stammfuß -> obere Netzhaut (warmes orange-gelb)
        { pts: [botSrc, [-1.06, -0.16, 0], [-0.55, 0.00, 0], botRet], color: "rgba(251, 146, 60, 0.95)", w: 2.2, pOff: 0.18 },
        { pts: [botSrc, [-1.06, -0.25, 0], [-0.55, -0.20, 0], botRet], color: "rgba(253, 186, 116, 0.78)", w: 1.7, pOff: 0.55 }
      ];

      treeRays.forEach(function (tr) {
        for (let s = 0; s < tr.pts.length - 1; s++) {
          lines.push({ a: tr.pts[s], b: tr.pts[s + 1], color: tr.color, width: tr.w });
        }
        const ph = (timeSec * 0.42 + tr.pOff) % 1;
        let pulsePos;
        if (ph < 0.36) {
          pulsePos = add(tr.pts[0], mul(sub(tr.pts[1], tr.pts[0]), ph / 0.36));
        } else if (ph < 0.56) {
          pulsePos = add(tr.pts[1], mul(sub(tr.pts[2], tr.pts[1]), (ph - 0.36) / 0.20));
        } else {
          pulsePos = add(tr.pts[2], mul(sub(tr.pts[3], tr.pts[2]), (ph - 0.56) / 0.44));
        }
        lines.push({ isPhoton: true, pt: pulsePos });
      });

      const impT = (timeSec * 0.6) % 1;
      lines.push({
        isImpulse: true,
        pt: [0.90 + impT * 0.56, 0.25 + impT * 0.14, 0.13 + impT * 0.05]
      });
    } else if (viewState.showRays) {
      const rayOffsets = [
        [0, 0],
        [0.14, 0],
        [-0.14, 0],
        [0, 0.14],
        [0, -0.14]
      ];
      rayOffsets.forEach(function (off, idx) {
        const y0 = off[0];
        const z0 = off[1];
        const pStart = [-2.25, y0 * 1.15, z0 * 1.15];
        const pCornea = [-1.05, y0 * 0.92, z0 * 0.92];
        const pLens = [-0.55, y0 * 0.62, z0 * 0.62];
        const pFovea = [0.845, 0, 0];

        lines.push({ a: pStart, b: pCornea, color: "rgba(251, 191, 36, 0.92)", width: 2.1 });
        lines.push({ a: pCornea, b: pLens,  color: "rgba(250, 204, 21, 0.88)", width: 2.0 });
        lines.push({ a: pLens, b: pFovea,   color: "rgba(245, 158, 11, 0.94)", width: 2.2 });

        // Bewegtes Photonen-Paket entlang des Strahls
        const phase = (timeSec * 0.48 + idx * 0.19) % 1;
        let pulsePos;
        if (phase < 0.36) {
          const u = phase / 0.36;
          pulsePos = add(pStart, mul(sub(pCornea, pStart), u));
        } else if (phase < 0.56) {
          const u = (phase - 0.36) / 0.20;
          pulsePos = add(pCornea, mul(sub(pLens, pCornea), u));
        } else {
          const u = (phase - 0.56) / 0.44;
          pulsePos = add(pLens, mul(sub(pFovea, pLens), u));
        }
        lines.push({ isPhoton: true, pt: pulsePos });
      });

      // Elektrischer Impuls entlang Sehnerv Richtung Gehirn
      const impT = (timeSec * 0.6) % 1;
      lines.push({
        isImpulse: true,
        pt: [0.90 + impT * 0.56, 0.25 + impT * 0.14, 0.13 + impT * 0.05]
      });
    }

    return { faces: faces, lines: lines };
  }

  /* ---------------- RENDER LOOP ---------------- */
  function drawFrame(nowMs) {
    if (!canvas || !ctx) return;

    const dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;

    if (viewState.mode === "fly" && viewState.autoFly) {
      viewState.flyProgress += dt * 0.16;
      if (viewState.flyProgress > 1) {
        viewState.flyProgress = 1;
        viewState.autoFly = false;
        syncHudValues();
      } else {
        const flySlider = document.getElementById("eye3d-fly-slider");
        if (flySlider) flySlider.value = Math.round(viewState.flyProgress * 100);
        const flyVal = document.getElementById("eye3d-fly-val");
        if (flyVal) flyVal.textContent = Math.round(viewState.flyProgress * 100) + " %";
      }
    }

    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(280, Math.round(rect.width));
    const cssH = Math.max(240, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Kosmischer/Klinischer Tiefenhintergrund
    const bgGrad = ctx.createRadialGradient(cssW * 0.42, cssH * 0.42, 20, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    bgGrad.addColorStop(0, "#102a43");
    bgGrad.addColorStop(1, "#06111e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const cam = buildCameraBasis();
    const scene = buildScenePrimitives(nowMs * 0.001);

    // Painter-Sort nach Kamera-Tiefe (weit -> nah)
    const projectedFaces = [];
    for (let i = 0; i < scene.faces.length; i++) {
      const f = scene.faces[i];
      const p0 = projectPoint(f.pts[0], cam, cssW, cssH);
      const p1 = projectPoint(f.pts[1], cam, cssW, cssH);
      const p2 = projectPoint(f.pts[2], cam, cssW, cssH);
      const p3 = projectPoint(f.pts[3], cam, cssW, cssH);
      if (!p0 || !p1 || !p2 || !p3) continue;
      const depth = (p0.z + p1.z + p2.z + p3.z) * 0.25;
      projectedFaces.push({ f: f, p: [p0, p1, p2, p3], depth: depth });
    }
    projectedFaces.sort(function (a, b) { return b.depth - a.depth; });

    for (let i = 0; i < projectedFaces.length; i++) {
      const item = projectedFaces[i];
      const f = item.f;
      const viewDir = norm(sub(cam.camPos, f.center));
      const litRgb = shadeColor(f.rgb, f.n, viewDir, f.spec, isSelectedHighlight(f.id) ? 0.14 : 0);

      ctx.beginPath();
      ctx.moveTo(item.p[0].x, item.p[0].y);
      ctx.lineTo(item.p[1].x, item.p[1].y);
      ctx.lineTo(item.p[2].x, item.p[2].y);
      ctx.lineTo(item.p[3].x, item.p[3].y);
      ctx.closePath();

      ctx.fillStyle = `rgba(${litRgb[0]},${litRgb[1]},${litRgb[2]},${f.alpha})`;
      ctx.fill();
      if (f.stroke) {
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = isSelectedHighlight(f.id) ? 1.3 : 0.7;
        ctx.stroke();
      }
    }

    // Linien, Linsenbänder, Lichtstrahlen & Photonen
    for (let i = 0; i < scene.lines.length; i++) {
      const ln = scene.lines[i];
      if (ln.isPhoton || ln.isImpulse) {
        const pp = projectPoint(ln.pt, cam, cssW, cssH);
        if (!pp) continue;
        const rad = Math.max(3, Math.min(8, (ln.isImpulse ? 5.5 : 4.5) * (2.6 / pp.z)));
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = ln.isImpulse ? "#38bdf8" : "#fef08a";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, rad * 1.9, 0, Math.PI * 2);
        ctx.fillStyle = ln.isImpulse ? "rgba(56, 189, 248, 0.3)" : "rgba(253, 224, 71, 0.32)";
        ctx.fill();
      } else {
        const pa = projectPoint(ln.a, cam, cssW, cssH);
        const pb = projectPoint(ln.b, cam, cssW, cssH);
        if (!pa || !pb) continue;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = ln.color;
        ctx.lineWidth = ln.width;
        ctx.stroke();
      }
    }

    // Beschriftungen projizieren, radial fächern & Überlappungen entzerren
    hitBoxes = [];
    if (viewState.showLabels) {
      const origin2D = projectPoint([0, 0, 0], cam, cssW, cssH) || { x: cssW * 0.5, y: cssH * 0.5 };
      const visiblePins = [];
      ctx.font = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

      PIN_3D.forEach(function (pin) {
        const pr = projectPoint(pin.pos, cam, cssW, cssH);
        if (!pr) return;
        if (pr.x < 8 || pr.x > cssW - 8 || pr.y < 10 || pr.y > cssH - 10) return;

        const textW = Math.ceil(ctx.measureText(pin.short).width);
        const boxW = textW + 12;
        const boxH = 19;

        let lx, ly;
        if (viewState.mode === "orbit") {
          // Radial nach außen fächern, damit der Schnitt im Zentrum frei bleibt
          let rx = pr.x - origin2D.x;
          let ry = pr.y - origin2D.y;
          const rLen = Math.hypot(rx, ry);
          if (rLen < 12) {
            rx = pin.pos[0] >= 0 ? 1 : -1;
            ry = -0.5;
          } else {
            rx /= rLen;
            ry /= rLen;
          }
          const push = Math.min(72, Math.max(38, 86 - rLen * 0.35));
          lx = pr.x + rx * push - (rx < -0.1 ? boxW : (rx > 0.1 ? 0 : boxW * 0.5));
          ly = pr.y + ry * push - boxH * 0.5;
        } else {
          lx = pr.x + 8;
          ly = pr.y - 22;
        }

        lx = Math.max(8, Math.min(cssW - boxW - 8, lx));
        ly = Math.max(36, Math.min(cssH - boxH - 8, ly));

        visiblePins.push({ pin: pin, pr: pr, lx: lx, ly: ly, boxW: boxW, boxH: boxH });
      });

      // Schnelle 2D-Kollisionsauflösung zwischen Label-Boxen (links & rechts getrennt)
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < visiblePins.length; i++) {
          for (let j = i + 1; j < visiblePins.length; j++) {
            const a = visiblePins[i];
            const b = visiblePins[j];
            const overlapX = a.lx < b.lx + b.boxW + 4 && a.lx + a.boxW + 4 > b.lx;
            const overlapY = a.ly < b.ly + b.boxH + 3 && a.ly + a.boxH + 3 > b.ly;
            if (overlapX && overlapY) {
              const pushY = (b.ly >= a.ly ? 1 : -1) * 11;
              a.ly = Math.max(36, Math.min(cssH - a.boxH - 6, a.ly - pushY));
              b.ly = Math.max(36, Math.min(cssH - b.boxH - 6, b.ly + pushY));
            }
          }
        }
      }

      // Entfernte Pins zuerst zeichnen
      visiblePins.sort(function (a, b) { return b.pr.z - a.pr.z; });

      visiblePins.forEach(function (entry) {
        const pin = entry.pin;
        const pr = entry.pr;
        const lx = entry.lx;
        const ly = entry.ly;
        const boxW = entry.boxW;
        const boxH = entry.boxH;
        const selected = isSelectedHighlight(pin.id);
        const dimmed = !matchesFilter(pin.cat);
        const alpha = dimmed ? 0.35 : (pr.z > 3.6 ? 0.78 : 0.98);

        ctx.save();
        ctx.globalAlpha = alpha;

        // Führungslinie vom Pin zum Label
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y);
        ctx.lineTo(lx + boxW * 0.5, ly + boxH * 0.5);
        ctx.strokeStyle = selected ? "#fde047" : "rgba(226, 232, 240, 0.72)";
        ctx.lineWidth = selected ? 1.6 : 1.1;
        ctx.stroke();

        // Punkt-Pin auf dem 3D-Bauteil
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, selected ? 6 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = CAT_COLORS[pin.cat] || "#0284c7";
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = selected ? "#fef08a" : "#ffffff";
        ctx.stroke();

        roundRect(ctx, lx, ly, boxW, boxH, 6);
        ctx.fillStyle = selected ? "#0284c7" : "rgba(255, 255, 255, 0.94)";
        ctx.fill();
        ctx.lineWidth = selected ? 1.8 : 1;
        ctx.strokeStyle = selected ? "#fef08a" : "#94a3b8";
        ctx.stroke();

        ctx.fillStyle = selected ? "#ffffff" : "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pin.short, lx + boxW * 0.5, ly + boxH * 0.5 + 0.5);

        hitBoxes.push({
          id: pin.id,
          flyT: pin.flyT,
          x: lx - 4,
          y: ly - 4,
          w: boxW + 8,
          h: boxH + 8,
          px: pr.x,
          py: pr.y
        });

        ctx.restore();
      });
    } else {
      // Ohne Schilder bleiben die 3D-Punkte trotzdem anklickbar
      PIN_3D.forEach(function (pin) {
        const pr = projectPoint(pin.pos, cam, cssW, cssH);
        if (!pr) return;
        hitBoxes.push({
          id: pin.id,
          flyT: pin.flyT,
          x: pr.x - 16,
          y: pr.y - 16,
          w: 32,
          h: 32,
          px: pr.x,
          py: pr.y
        });
      });
    }

    // Info-Hinweis oben links im 3D-Canvas
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    roundRect(ctx, 10, 10, viewState.mode === "fly" ? 236 : 210, 24, 8);
    ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      viewState.mode === "fly"
        ? "🚀 Kamerafahrt · Ziehen = Umschauen"
        : "🧊 Ziehen = Drehen · Tippen = Auswählen",
      18,
      22
    );

    if (viewState.showTree) {
      ctx.fillStyle = "rgba(6, 78, 59, 0.86)";
      roundRect(ctx, 10, 40, 290, 24, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(74, 222, 128, 0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#dcfce7";
      ctx.font = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("🌳 Abbild auf Netzhaut: verkleinert & auf dem Kopf!", 18, 52);

      // Kurze 3D-Praxisschilder direkt unter Baum & über/unter Netzhautbild (ohne Überlappung)
      const treeTagPr = projectPoint([-1.68, -0.54, 0], cam, cssW, cssH);
      if (treeTagPr && treeTagPr.x > 60 && treeTagPr.x < cssW - 60 && treeTagPr.y > 22 && treeTagPr.y < cssH - 18) {
        roundRect(ctx, treeTagPr.x - 58, treeTagPr.y - 10, 116, 20, 6);
        ctx.fillStyle = "rgba(22, 101, 52, 0.92)";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText("🌳 Baum (aufrecht)", treeTagPr.x, treeTagPr.y);
      }
      const retTagPr = projectPoint([0.84, 0.56, 0], cam, cssW, cssH);
      if (retTagPr && retTagPr.x > 70 && retTagPr.x < cssW - 70 && retTagPr.y > 22 && retTagPr.y < cssH - 18) {
        roundRect(ctx, retTagPr.x - 74, retTagPr.y - 10, 148, 20, 6);
        ctx.fillStyle = "rgba(154, 52, 18, 0.92)";
        ctx.fill();
        ctx.fillStyle = "#fef3c7";
        ctx.textAlign = "center";
        ctx.fillText("🙃 Netzhautbild (umgekehrt)", retTagPr.x, retTagPr.y);
      }
      ctx.textAlign = "left";
    }

    ctx.restore();

    if (isRunning) {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  /* ---------------- UI & EVENTS ---------------- */
  function renderControls() {
    if (!container) return;
    const expTab = document.getElementById("tab-explore");
    const isFs = Boolean(expTab && expTab.classList.contains("is-explore-fullscreen"));
    container.innerHTML = `
      <div class="eye3d-viewport">
        <canvas id="eye-3d-canvas" class="eye3d-canvas" aria-label="Interaktives dreh- und befahrbares 3D-Modell des Augapfels"></canvas>
        <button type="button" class="stage-fs-icon-btn ${isFs ? "is-active" : ""}" id="explore-3d-fs-btn" data-explore-fs-toggle="true" aria-pressed="${isFs ? "true" : "false"}" aria-label="${isFs ? "Vollbildmodus beenden" : "Vollbildmodus aktivieren"}" title="${isFs ? "Vollbildmodus beenden" : "Vollbildmodus"}">
          ${isFs ? FS_EXIT_SVG : FS_ENTER_SVG}
        </button>
      </div>

      <div class="eye3d-controls">
        <div class="eye3d-ctrl-row">
          <div class="eye3d-btn-group" role="group" aria-label="3D-Ansichtsmodus">
            <button type="button" class="btn btn-sm ${viewState.mode === "orbit" ? "btn-primary" : "btn-secondary"}" id="eye3d-orbit-btn">🔄 Außen drehen</button>
            <button type="button" class="btn btn-sm ${viewState.mode === "fly" ? "btn-primary" : "btn-secondary"}" id="eye3d-fly-btn">🚀 Durchs Auge fliegen</button>
          </div>
          <div class="eye3d-btn-group">
            <button type="button" class="btn btn-sm ${viewState.showRays ? "btn-primary" : "btn-ghost"}" id="eye3d-rays-btn">☀ Lichtstrahlen</button>
            <button type="button" class="btn btn-sm ${viewState.showTree ? "btn-primary" : "btn-ghost"}" id="eye3d-tree-btn">🌳 Motiv: Baum</button>
            <button type="button" class="btn btn-sm btn-ghost" id="eye3d-reset-btn">↻ Zurücksetzen</button>
          </div>
        </div>

        ${viewState.mode === "orbit" ? `
          <div class="eye3d-sliders-grid">
            <label class="eye3d-slider-item">
              <span>🔪 Augapfel aufschneiden (<strong id="eye3d-cut-val">${Math.round(viewState.cutaway * 100)} %</strong>)</span>
              <input type="range" id="eye3d-cut-slider" min="0" max="100" value="${Math.round(viewState.cutaway * 100)}" />
            </label>
            <label class="eye3d-slider-item">
              <span>🔎 Zoom (<strong id="eye3d-zoom-val">${viewState.dist.toFixed(1).replace(".", ",")}</strong>)</span>
              <input type="range" id="eye3d-zoom-slider" min="18" max="46" value="${Math.round(viewState.dist * 10)}" />
            </label>
          </div>
        ` : `
          <div class="eye3d-flybar">
            <button type="button" class="btn btn-sm ${viewState.autoFly ? "btn-secondary" : "btn-primary"}" id="eye3d-autofly-btn">
              ${viewState.autoFly ? "⏸ Flug pausieren" : "▶ Auto-Flug starten"}
            </button>
            <label class="eye3d-slider-item" style="flex:1;">
              <span>📍 Flugposition im Auge (<strong id="eye3d-fly-val">${Math.round(viewState.flyProgress * 100)} %</strong>)</span>
              <input type="range" id="eye3d-fly-slider" min="0" max="100" value="${Math.round(viewState.flyProgress * 100)}" />
            </label>
          </div>
          <div class="eye3d-waypoints">
            <button type="button" class="btn btn-ghost btn-sm" data-fly-wp="0.20" data-fly-part="cornea">1. Hornhaut</button>
            <button type="button" class="btn btn-ghost btn-sm" data-fly-wp="0.44" data-fly-part="pupil">2. Pupille &amp; Iris</button>
            <button type="button" class="btn btn-ghost btn-sm" data-fly-wp="0.58" data-fly-part="lens">3. Augenlinse</button>
            <button type="button" class="btn btn-ghost btn-sm" data-fly-wp="0.80" data-fly-part="vitreous-humor">4. Glaskörper</button>
            <button type="button" class="btn btn-ghost btn-sm" data-fly-wp="1.00" data-fly-part="fovea">5. Netzhaut &amp; Gelber Fleck</button>
          </div>
        `}
      </div>
    `;

    canvas = document.getElementById("eye-3d-canvas");
    ctx = canvas ? canvas.getContext("2d") : null;
    bindControlEvents();
    bindCanvasPointerEvents();
  }

  function syncHudValues() {
    renderControls();
  }

  function bindControlEvents() {
    const orbitBtn = document.getElementById("eye3d-orbit-btn");
    const flyBtn = document.getElementById("eye3d-fly-btn");
    const raysBtn = document.getElementById("eye3d-rays-btn");
    const treeBtn = document.getElementById("eye3d-tree-btn");
    const resetBtn = document.getElementById("eye3d-reset-btn");

    if (orbitBtn) {
      orbitBtn.addEventListener("click", function () {
        viewState.mode = "orbit";
        viewState.autoFly = false;
        renderControls();
      });
    }
    if (flyBtn) {
      flyBtn.addEventListener("click", function () {
        viewState.mode = "fly";
        viewState.lookYaw = 0;
        viewState.lookPitch = 0;
        if (viewState.flyProgress < 0.05) viewState.flyProgress = 0.22;
        renderControls();
      });
    }
    if (raysBtn) {
      raysBtn.addEventListener("click", function () {
        viewState.showRays = !viewState.showRays;
        renderControls();
      });
    }
    if (treeBtn) {
      treeBtn.addEventListener("click", function () {
        viewState.showTree = !viewState.showTree;
        if (viewState.showTree) {
          viewState.showRays = true;
          if (viewState.mode === "orbit") {
            viewState.cutaway = Math.max(viewState.cutaway, 0.80);
            viewState.dist = Math.max(viewState.dist, 3.65);
          }
        } else if (viewState.mode === "orbit" && viewState.dist > 3.1) {
          viewState.dist = 2.75;
        }
        renderControls();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        viewState.yaw = 0.46;
        viewState.pitch = 0.22;
        viewState.dist = viewState.showTree ? 3.65 : 2.75;
        viewState.cutaway = 0.85;
        viewState.flyProgress = 0.0;
        viewState.autoFly = false;
        viewState.lookYaw = 0;
        viewState.lookPitch = 0;
        renderControls();
      });
    }

    const cutSlider = document.getElementById("eye3d-cut-slider");
    if (cutSlider) {
      cutSlider.addEventListener("input", function () {
        viewState.cutaway = Number(cutSlider.value) / 100;
        const val = document.getElementById("eye3d-cut-val");
        if (val) val.textContent = cutSlider.value + " %";
      });
    }

    const zoomSlider = document.getElementById("eye3d-zoom-slider");
    if (zoomSlider) {
      zoomSlider.addEventListener("input", function () {
        viewState.dist = Number(zoomSlider.value) / 10;
        const val = document.getElementById("eye3d-zoom-val");
        if (val) val.textContent = viewState.dist.toFixed(1).replace(".", ",");
      });
    }

    const autoFlyBtn = document.getElementById("eye3d-autofly-btn");
    if (autoFlyBtn) {
      autoFlyBtn.addEventListener("click", function () {
        if (viewState.flyProgress >= 0.99) viewState.flyProgress = 0.0;
        viewState.autoFly = !viewState.autoFly;
        renderControls();
      });
    }

    const flySlider = document.getElementById("eye3d-fly-slider");
    if (flySlider) {
      flySlider.addEventListener("input", function () {
        viewState.autoFly = false;
        viewState.flyProgress = Number(flySlider.value) / 100;
        const val = document.getElementById("eye3d-fly-val");
        if (val) val.textContent = flySlider.value + " %";
      });
    }

    container.querySelectorAll("[data-fly-wp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        viewState.autoFly = false;
        viewState.flyProgress = Number(btn.getAttribute("data-fly-wp")) || 0;
        viewState.lookYaw = 0;
        viewState.lookPitch = 0;
        const pid = btn.getAttribute("data-fly-part");
        if (pid && typeof callbacks.onSelectPart === "function") {
          callbacks.onSelectPart(pid, true);
        }
        renderControls();
      });
    });
  }

  function handleTap(clientX, clientY) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // 1. Zuerst direkte Label-Boxen prüfen (von vorne -> hinten)
    for (let i = hitBoxes.length - 1; i >= 0; i--) {
      const hb = hitBoxes[i];
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        if (typeof callbacks.onSelectPart === "function") {
          callbacks.onSelectPart(hb.id, true);
        }
        return;
      }
    }

    // 2. Sonst nächsten Pin-Punkt (Umkreis 22 px)
    let bestId = null;
    let bestDist = 22;
    hitBoxes.forEach(function (hb) {
      const d = Math.hypot(x - hb.px, y - hb.py);
      if (d < bestDist) {
        bestDist = d;
        bestId = hb.id;
      }
    });
    if (bestId && typeof callbacks.onSelectPart === "function") {
      callbacks.onSelectPart(bestId, true);
    }
  }

  function bindCanvasPointerEvents() {
    if (!canvas) return;

    canvas.addEventListener("pointerdown", function (e) {
      pointer.active = true;
      pointer.id = e.pointerId;
      pointer.startX = e.clientX;
      pointer.startY = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.moved = false;
      if (typeof canvas.setPointerCapture === "function") {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!pointer.active || pointer.id !== e.pointerId) return;
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;

      if (Math.hypot(e.clientX - pointer.startX, e.clientY - pointer.startY) > 6) {
        pointer.moved = true;
      }

      if (viewState.mode === "fly") {
        viewState.lookYaw = Math.max(-1.25, Math.min(1.25, viewState.lookYaw - dx * 0.006));
        viewState.lookPitch = Math.max(-0.85, Math.min(0.85, viewState.lookPitch + dy * 0.005));
      } else {
        viewState.yaw -= dx * 0.008;
        viewState.pitch = Math.max(-1.18, Math.min(1.18, viewState.pitch + dy * 0.007));
      }
    });

    function onEnd(e) {
      if (!pointer.active || pointer.id !== e.pointerId) return;
      pointer.active = false;
      if (!pointer.moved) {
        handleTap(e.clientX, e.clientY);
      }
    }

    canvas.addEventListener("pointerup", onEnd);
    canvas.addEventListener("pointercancel", onEnd);

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (viewState.mode === "fly") {
        viewState.autoFly = false;
        viewState.flyProgress = Math.max(0, Math.min(1, viewState.flyProgress + (e.deltaY > 0 ? 0.04 : -0.04)));
        const fs = document.getElementById("eye3d-fly-slider");
        if (fs) fs.value = Math.round(viewState.flyProgress * 100);
        const fv = document.getElementById("eye3d-fly-val");
        if (fv) fv.textContent = Math.round(viewState.flyProgress * 100) + " %";
      } else {
        viewState.dist = Math.max(1.8, Math.min(4.6, viewState.dist + (e.deltaY > 0 ? 0.16 : -0.16)));
        const zs = document.getElementById("eye3d-zoom-slider");
        if (zs) zs.value = Math.round(viewState.dist * 10);
        const zv = document.getElementById("eye3d-zoom-val");
        if (zv) zv.textContent = viewState.dist.toFixed(1).replace(".", ",");
      }
    }, { passive: false });
  }

  function mount(el, opts) {
    container = el;
    callbacks = Object.assign({ onSelectPart: null }, opts || {});
    renderControls();
  }

  function startLoop() {
    if (isRunning) return;
    isRunning = true;
    lastFrameMs = 0;
    rafId = requestAnimationFrame(drawFrame);
  }

  function stopLoop() {
    isRunning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return {
    mount: mount,
    startLoop: startLoop,
    stopLoop: stopLoop,
    setSelectedPart: function (id) { viewState.selectedId = id; },
    setShowLabels: function (flag) { viewState.showLabels = Boolean(flag); },
    setFilter: function (cat) { viewState.filter = cat || "all"; },
    setShowTree: function (flag) {
      viewState.showTree = Boolean(flag);
      renderControls();
    }
  };
})();
