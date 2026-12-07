/* ==========================================================================
   SehLabor Mini-Spiel 3: „👁️ Nerven-Hopser: Flucht durch die Sehbahn!“
   Skurriles Biologie-Jump-&-Run mit Olli dem Augapfel, Nervenbahnen,
   Hörschnecken-Plattformen, Konvexlinsen-Trampolinen, Lichtphotonen,
   Farb-Zapfen, 110-dB-Kopfhörer-Monstern, Blaulicht-Handys & UV400-Schild!
   Optimiert für iPad-Multitouch und Tastatur.
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.JumpNRun = (function () {
  const CANVAS_W = 840;
  const CANVAS_H = 380;
  const WORLD_W = 3600;
  const GOAL_X = 3450;
  const GRAVITY = 1520;

  function bestScoreKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_jumpnrun_best_v1__" + uid;
  }

  let bestScore = 0;
  let running = false;
  let rafId = null;
  let lastFrameMs = 0;
  let worldTime = 0;
  let level = null;

  const keys = {
    left: false,
    right: false
  };

  let player = null;
  let floatTexts = [];
  let sparks = [];

  function loadBestScore() {
    bestScore = 0;
    try {
      const raw = localStorage.getItem(bestScoreKey());
      if (raw) {
        const n = Number(raw);
        if (Number.isFinite(n) && n >= 0) bestScore = Math.round(n);
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function saveBestScore(score) {
    if (score <= bestScore) return;
    bestScore = score;
    try {
      localStorage.setItem(bestScoreKey(), String(bestScore));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function buildLevel() {
    const platforms = [
      { x: 0,    y: 318, w: 320,  h: 62, type: "nerve", label: "Hornhaut-Start" },
      { x: 370,  y: 282, w: 180,  h: 22, type: "nerve" },
      { x: 590,  y: 244, w: 150,  h: 22, type: "nerve" },
      { x: 785,  y: 292, w: 220,  h: 24, type: "nerve", label: "Linsen-Sprung" },
      { x: 855,  y: 274, w: 70,   h: 18, type: "lens" },
      { x: 1055, y: 185, w: 175,  h: 22, type: "nerve" },
      { x: 1290, y: 248, w: 135,  h: 22, type: "cochlea", baseY: 248, ampY: 36, speed: 2.0 },
      { x: 1475, y: 294, w: 310,  h: 86, type: "nerve", label: "Netzhaut-Tal" },
      { x: 1835, y: 248, w: 130,  h: 22, type: "cochlea", baseX: 1835, ampX: 48, baseY: 248, ampY: 0, speed: 1.7 },
      { x: 2040, y: 278, w: 240,  h: 24, type: "nerve", label: "Hörschnecken-Brücke" },
      { x: 2120, y: 260, w: 72,   h: 18, type: "lens" },
      { x: 2330, y: 168, w: 190,  h: 22, type: "nerve" },
      { x: 2575, y: 240, w: 140,  h: 22, type: "cochlea", baseY: 235, ampY: 42, speed: 2.3 },
      { x: 2760, y: 296, w: 310,  h: 84, type: "nerve", label: "Sehnerv-Autobahn" },
      { x: 3120, y: 256, w: 120,  h: 22, type: "nerve" },
      { x: 3290, y: 296, w: 310,  h: 84, type: "nerve", label: "🧠 Sehzentrum" }
    ];

    const coins = [
      // Photonen
      { x: 185, y: 272, kind: "photon", taken: false },
      { x: 245, y: 272, kind: "photon", taken: false },
      { x: 430, y: 238, kind: "photon", taken: false },
      { x: 485, y: 238, kind: "photon", taken: false },
      { x: 660, y: 196, kind: "cone", color: "#ef4444", taken: false },
      { x: 890, y: 190, kind: "photon", taken: false },
      { x: 890, y: 145, kind: "photon", taken: false },
      { x: 1110, y: 138, kind: "cone", color: "#22c55e", taken: false },
      { x: 1165, y: 138, kind: "photon", taken: false },
      { x: 1358, y: 170, kind: "photon", taken: false },
      { x: 1580, y: 246, kind: "photon", taken: false },
      { x: 1645, y: 246, kind: "uv", taken: false },
      { x: 1900, y: 198, kind: "photon", taken: false },
      { x: 2155, y: 155, kind: "cone", color: "#3b82f6", taken: false },
      { x: 2405, y: 122, kind: "photon", taken: false },
      { x: 2455, y: 122, kind: "photon", taken: false },
      { x: 2645, y: 155, kind: "uv", taken: false },
      { x: 2875, y: 246, kind: "photon", taken: false },
      { x: 2945, y: 246, kind: "photon", taken: false },
      { x: 3180, y: 205, kind: "cone", color: "#eab308", taken: false },
      { x: 3360, y: 246, kind: "photon", taken: false }
    ];

    const enemies = [
      { id: "hp1", kind: "headphone", x: 825, minX: 792, maxX: 965, y: 264, vx: 62, muted: false },
      { id: "ph1", kind: "phone", x: 1560, minX: 1495, maxX: 1735, y: 262, vx: 82, muted: false },
      { id: "hp2", kind: "headphone", x: 1680, minX: 1500, maxX: 1745, y: 264, vx: -74, muted: false },
      { id: "hp3", kind: "headphone", x: 2370, minX: 2340, maxX: 2488, y: 140, vx: 58, muted: false },
      { id: "ph2", kind: "phone", x: 2860, minX: 2775, maxX: 3025, y: 264, vx: 94, muted: false },
      { id: "hp4", kind: "headphone", x: 2970, minX: 2780, maxX: 3030, y: 264, vx: -80, muted: false }
    ];

    const lasers = [
      { x: 1625, topY: 145, bottomY: 294, phase: 0.4 },
      { x: 2920, topY: 145, bottomY: 296, phase: 1.9 }
    ];

    const zones = [
      { x: 140,  label: "Hornhaut-Start" },
      { x: 870,  label: "Linsen-Trampolin" },
      { x: 1580, label: "Netzhaut-Tal" },
      { x: 2150, label: "Hörschnecken-Brücke" },
      { x: 2890, label: "Sehnerv-Autobahn" },
      { x: 3420, label: "🧠 Sehzentrum" }
    ];

    return {
      platforms: platforms,
      coins: coins,
      enemies: enemies,
      lasers: lasers,
      zones: zones
    };
  }

  function resetRunState() {
    level = buildLevel();
    worldTime = 0;
    floatTexts = [];
    sparks = [];
    player = {
      x: 90,
      y: 250,
      vx: 0,
      vy: 0,
      r: 20,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpsLeft: 2,
      hearts: 3,
      score: 0,
      invulnTimer: 0,
      uvTimer: 0,
      rainbowTimer: 0,
      blinkTimer: 0,
      safeX: 90,
      safeY: 260,
      squash: 1
    };
    updateHud();
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || "#fef08a",
      life: 1.05
    });
  }

  function addSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        color: color,
        life: 0.45 + Math.random() * 0.25,
        size: 3 + Math.random() * 3
      });
    }
  }

  function triggerJump() {
    if (!running || !player) return;
    if (player.grounded || player.coyoteTimer > 0) {
      player.vy = -565;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = 1;
      player.squash = 1.24;
      addSparks(player.x, player.y + player.r, "#38bdf8", 6);
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
    } else if (player.jumpsLeft > 0) {
      player.vy = -515;
      player.jumpsLeft = 0;
      player.squash = 1.28;
      addSparks(player.x, player.y + player.r, "#fde047", 9);
      addFloatText(player.x, player.y - 24, "2× Impuls!", "#7dd3fc");
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
    }
  }

  function updateHud() {
    if (!player) return;
    const heartsEl = document.getElementById("jnr-hud-hearts");
    const scoreEl = document.getElementById("jnr-hud-score");
    const progEl = document.getElementById("jnr-hud-progress");
    const shieldEl = document.getElementById("jnr-hud-shield");
    const bestEl = document.getElementById("jnr-hud-best");

    if (heartsEl) {
      let h = "";
      for (let i = 0; i < 3; i++) {
        h += i < player.hearts ? "👁️" : "🫥";
      }
      heartsEl.textContent = h;
    }
    if (scoreEl) scoreEl.textContent = String(player.score);
    if (progEl) {
      const pct = Math.max(0, Math.min(100, Math.round(((player.x - 90) / (GOAL_X - 90)) * 100)));
      progEl.textContent = pct + " %";
    }
    if (shieldEl) {
      shieldEl.textContent = player.uvTimer > 0
        ? "🕶️ UV400 (" + Math.ceil(player.uvTimer) + "s)"
        : "Aus";
    }
    if (bestEl) bestEl.textContent = String(bestScore);
  }

  function showOverlay(mode, title, text, btnLabel) {
    const overlay = document.getElementById("jnr-overlay");
    const titleEl = document.getElementById("jnr-overlay-title");
    const textEl = document.getElementById("jnr-overlay-text");
    const btnEl = document.getElementById("jnr-overlay-btn");
    if (!overlay) return;

    if (mode === "hidden") {
      overlay.classList.add("is-hidden");
      return;
    }
    if (titleEl) titleEl.textContent = title;
    if (textEl) textEl.textContent = text;
    if (btnEl) btnEl.textContent = btnLabel;
    overlay.classList.remove("is-hidden");
  }

  function startGame() {
    keys.left = false;
    keys.right = false;
    resetRunState();
    running = true;
    showOverlay("hidden");
    lastFrameMs = performance.now();
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function endGame(won) {
    running = false;
    keys.left = false;
    keys.right = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    const runTimeSec = Math.round(worldTime * 10) / 10;
    const timeStr = runTimeSec.toFixed(1).replace(".", ",") + " s";

    if (won && player) {
      const heartBonus = player.hearts * 60;
      const goalBonus = 250;
      player.score += goalBonus + heartBonus;
      saveBestScore(player.score);
      updateHud();

      const Game = window.OpticLab.Game;
      let hs = null;
      if (Game) {
        hs = Game.recordHighscore(
          "jumpnrun",
          player.score,
          "🧠 Ziel · " + timeStr,
          runTimeSec
        );
        if (!hs || !hs.isNewRecord) {
          Game.playSound("fanfare");
          Game.launchConfetti();
          Game.showToast(
            "🧠",
            "Sehzentrum erreicht! " + player.score + " Pkt.",
            "Olli hat die Sehbahn gemeistert (+60 EP)!"
          );
        }
        Game.addXP(60, "jumpnrun_cleared");
      }

      const rankText = hs && hs.rank ? " · Bestenliste: Platz " + hs.rank : "";
      showOverlay(
        "win",
        "🧠 Geschafft! Das Gehirn empfängt das scharfe Bild!",
        "Endpunktzahl: " + player.score + " Punkte (inkl. +" + goalBonus + " Zielbonus & +" + heartBonus + " Herzbonus) in " + timeStr + ". Rekord: " + bestScore + " Pkt." + rankText,
        "🔁 Nochmal durch die Sehbahn!"
      );
    } else if (player) {
      saveBestScore(player.score);
      updateHud();
      const pct = Math.max(0, Math.min(100, Math.round(((player.x - 90) / (GOAL_X - 90)) * 100)));
      let hs = null;
      if (player.score > 0 && window.OpticLab.Game) {
        hs = window.OpticLab.Game.recordHighscore(
          "jumpnrun",
          player.score,
          pct + " % Sehbahn",
          null
        );
      } else if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
        window.OpticLab.Lobby.scheduleSync();
      }
      if (window.OpticLab.Game && (!hs || !hs.isNewRecord)) {
        window.OpticLab.Game.playSound("wrong");
      }
      const rankText = hs && hs.rank ? " · Bestenliste: Platz " + hs.rank : "";
      showOverlay(
        "lose",
        "😵 Autsch! Olli braucht eine kurze Seh-Pause!",
        "Erreichte Punkte: " + player.score + " (" + pct + " % Sehbahn)" + rankText + " · Tipp: Spring auf 110-dB-Kopfhörer drauf, um sie auf 60 dB zu muten, und nutze UV400-Brillen gegen Laser!",
        "🔄 Neuen Lauf starten"
      );
    }
  }

  function damagePlayer(msg) {
    if (!player || player.invulnTimer > 0) return;
    if (player.uvTimer > 0) {
      addSparks(player.x, player.y, "#38bdf8", 8);
      addFloatText(player.x, player.y - 28, "🕶️ UV400 abgewehrt!", "#38bdf8");
      return;
    }

    player.hearts -= 1;
    player.invulnTimer = 1.45;
    player.vy = -340;
    addSparks(player.x, player.y, "#ef4444", 12);
    addFloatText(player.x, player.y - 30, msg || "-1 Lidschlag!", "#f87171");
    if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
    updateHud();

    if (player.hearts <= 0) {
      endGame(false);
    }
  }

  function step(dt) {
    worldTime += dt;

    // Bewegliche Hörschnecken-Plattformen aktualisieren
    level.platforms.forEach(function (p) {
      if (p.type === "cochlea") {
        p.prevX = p.x;
        p.prevY = p.y;
        if (p.ampY) {
          p.y = p.baseY + Math.sin(worldTime * p.speed) * p.ampY;
        }
        if (p.ampX) {
          p.x = p.baseX + Math.sin(worldTime * p.speed) * p.ampX;
        }
        p.dx = p.x - (p.prevX || p.x);
        p.dy = p.y - (p.prevY || p.y);
      } else {
        p.dx = 0;
        p.dy = 0;
      }
    });

    // Spielerbewegung
    const moveSpeed = 285;
    let targetVx = 0;
    if (keys.left) {
      targetVx -= moveSpeed;
      player.facing = -1;
    }
    if (keys.right) {
      targetVx += moveSpeed;
      player.facing = 1;
    }
    player.vx += (targetVx - player.vx) * Math.min(1, dt * 14);
    player.vy = Math.min(880, player.vy + GRAVITY * dt);

    const prevBottom = player.y + player.r;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    player.x = Math.max(player.r, Math.min(WORLD_W - player.r, player.x));

    // Plattform-Kollision (nur beim Fallen / Stehen von oben)
    let landedPlatform = null;
    player.grounded = false;

    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (
        player.vy >= 0 &&
        player.x + player.r * 0.65 > p.x &&
        player.x - player.r * 0.65 < p.x + p.w &&
        prevBottom <= p.y + 14 &&
        player.y + player.r >= p.y
      ) {
        player.y = p.y - player.r;
        landedPlatform = p;

        if (p.type === "lens") {
          player.vy = -790;
          player.grounded = false;
          player.jumpsLeft = 1;
          player.squash = 1.38;
          addSparks(player.x, p.y, "#38bdf8", 12);
          addFloatText(player.x, p.y - 20, "BOING! Sammellinse!", "#7dd3fc");
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("combo");
        } else {
          player.vy = 0;
          player.grounded = true;
          player.coyoteTimer = 0.11;
          player.jumpsLeft = 2;
          if (p.dx) player.x += p.dx;
          if (p.type === "nerve") {
            player.safeX = Math.max(p.x + 28, Math.min(p.x + p.w - 28, player.x));
            player.safeY = p.y - player.r - 4;
          }
        }
        break;
      }
    }

    if (!player.grounded && !landedPlatform) {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    // Blinder-Fleck-Absturz abfangen
    if (player.y > CANVAS_H + 55) {
      player.hearts -= 1;
      addFloatText(player.safeX, player.safeY - 26, "In den Blinden Fleck gefallen!", "#f87171");
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
      updateHud();
      if (player.hearts <= 0) {
        endGame(false);
        return;
      }
      player.x = player.safeX;
      player.y = player.safeY - 12;
      player.vx = 0;
      player.vy = 0;
      player.invulnTimer = 1.4;
    }

    // Timer aktualisieren
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    player.uvTimer = Math.max(0, player.uvTimer - dt);
    player.rainbowTimer = Math.max(0, player.rainbowTimer - dt);
    player.squash += (1 - player.squash) * Math.min(1, dt * 12);
    player.blinkTimer += dt;
    if (player.blinkTimer > 3.6) player.blinkTimer = 0;

    // Collectibles prüfen
    for (let i = 0; i < level.coins.length; i++) {
      const c = level.coins[i];
      if (c.taken) continue;
      const dx = player.x - c.x;
      const dy = player.y - c.y;
      if (dx * dx + dy * dy < (player.r + 16) * (player.r + 16)) {
        c.taken = true;
        if (c.kind === "photon") {
          player.score += 25;
          addSparks(c.x, c.y, "#fde047", 7);
          addFloatText(c.x, c.y - 16, "+25 Photon!", "#fde047");
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
        } else if (c.kind === "cone") {
          player.score += 50;
          player.rainbowTimer = 4.2;
          addSparks(c.x, c.y, c.color || "#38bdf8", 12);
          addFloatText(c.x, c.y - 18, "+50 Farb-Zapfen!", c.color || "#38bdf8");
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("combo");
        } else if (c.kind === "uv") {
          player.score += 40;
          player.uvTimer = 6.5;
          addSparks(c.x, c.y, "#38bdf8", 14);
          addFloatText(c.x, c.y - 20, "🕶️ UV400-Schild!", "#7dd3fc");
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("combo");
        }
        updateHud();
      }
    }

    // Gegner patrouillieren & Kollision prüfen
    for (let i = 0; i < level.enemies.length; i++) {
      const e = level.enemies[i];
      if (e.muted) continue;

      e.x += e.vx * dt;
      if (e.x < e.minX) {
        e.x = e.minX;
        e.vx = Math.abs(e.vx);
      } else if (e.x > e.maxX) {
        e.x = e.maxX;
        e.vx = -Math.abs(e.vx);
      }

      const ex = e.x + 18;
      const ey = e.y + 16;
      const dx = player.x - ex;
      const dy = player.y - ey;
      const hitDist = player.r + 17;

      if (dx * dx + dy * dy < hitDist * hitDist) {
        if (e.kind === "headphone" && player.vy > 30 && player.y < e.y + 8) {
          // Kopfhörer auf 60 dB muten!
          e.muted = true;
          player.vy = -440;
          player.jumpsLeft = 1;
          player.score += 80;
          addSparks(ex, ey, "#34d399", 12);
          addFloatText(ex, ey - 22, "🔇 60 dB! Gemutet! +80", "#34d399");
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("combo");
          updateHud();
        } else {
          damagePlayer(e.kind === "headphone" ? "🔊 Zu laut (110 dB)!" : "📱 Blaulicht-Falle!");
          if (!running) return;
        }
      }
    }

    // Laser-Barrieren prüfen
    for (let i = 0; i < level.lasers.length; i++) {
      const l = level.lasers[i];
      const cycle = (worldTime + l.phase) % 3.6;
      const isFiring = cycle > 2.2;
      if (isFiring && Math.abs(player.x - l.x) < player.r + 5 && player.y + player.r > l.topY && player.y - player.r < l.bottomY) {
        damagePlayer("🔴 Laser-Blendung!");
        if (!running) return;
      }
    }

    // Ziel erreicht: 🧠 Sehzentrum!
    if (player.x >= GOAL_X) {
      endGame(true);
      return;
    }

    // Partikel & Schwebetexte
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].y -= 34 * dt;
      floatTexts[i].life -= dt;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      sparks[i].x += sparks[i].vx * dt;
      sparks[i].y += sparks[i].vy * dt;
      sparks[i].vy += 380 * dt;
      sparks[i].life -= dt;
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }

    updateHud();
  }

  function drawWorld() {
    const canvas = document.getElementById("jnr-canvas");
    if (!canvas || !player || !level) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const camX = Math.max(0, Math.min(WORLD_W - CANVAS_W, player.x - CANVAS_W * 0.34));

    // Tiefer Kortex-Nervenbahn-Hintergrund
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bgGrad.addColorStop(0, "#0b1126");
    bgGrad.addColorStop(0.55, "#111b3b");
    bgGrad.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Parallax-Axonbahnen & Synapsen-Knoten
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const px = ((i * 290) - camX * 0.35) % (CANVAS_W + 240);
      const drawX = px < -120 ? px + CANVAS_W + 240 : px;
      const py = 55 + (i % 4) * 58;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(drawX - 90, py + 14);
      ctx.quadraticCurveTo(drawX, py - 24, drawX + 110, py + 8);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? "rgba(250, 204, 21, 0.25)" : "rgba(56, 189, 248, 0.28)";
      ctx.beginPath();
      ctx.arc(drawX, py, 5 + Math.sin(worldTime * 3 + i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(-camX, 0);

    // Zonen-Schilder im Hintergrund
    level.zones.forEach(function (z) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(z.x - 68, 22, 136, 26);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(z.x - 68, 22, 136, 26);
      ctx.fillStyle = "#bae6fd";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(z.label, z.x, 39);
    });

    // Plattformen zeichnen
    level.platforms.forEach(function (p) {
      if (p.x + p.w < camX - 40 || p.x > camX + CANVAS_W + 40) return;

      if (p.type === "lens") {
        // Bikonvexe Sammellinse als Trampolin
        ctx.save();
        ctx.fillStyle = "rgba(56, 189, 248, 0.72)";
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(p.x + p.w * 0.5, p.y + 8, p.w * 0.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⬆ LINSE", p.x + p.w * 0.5, p.y + 12);
        ctx.restore();
        return;
      }

      if (p.type === "cochlea") {
        // Bewegliche Hörschnecken-Plattform
        const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
        grad.addColorStop(0, "#d97706");
        grad.addColorStop(1, "#f59e0b");
        ctx.fillStyle = grad;
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#451a03";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("👂 COCHLEA", p.x + p.w * 0.5, p.y + 15);
        return;
      }

      // Nervenbahn-Plattform mit Myelinscheiden-Segmenten
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();

      const myelinGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 14);
      myelinGrad.addColorStop(0, "#38bdf8");
      myelinGrad.addColorStop(1, "#0284c7");
      ctx.fillStyle = myelinGrad;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 13, 6);
      ctx.fill();

      // Ranvier-Schnürringe
      ctx.fillStyle = "#fde047";
      for (let rx = p.x + 28; rx < p.x + p.w - 16; rx += 54) {
        ctx.fillRect(rx, p.y + 1, 5, 11);
      }
    });

    // Ziel: 🧠 SEHZENTRUM
    ctx.save();
    const goalPulse = 1 + Math.sin(worldTime * 4) * 0.06;
    ctx.translate(GOAL_X + 20, 240);
    ctx.scale(goalPulse, goalPulse);
    const goalGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, 58);
    goalGlow.addColorStop(0, "rgba(250, 204, 21, 0.85)");
    goalGlow.addColorStop(0.6, "rgba(244, 114, 182, 0.35)");
    goalGlow.addColorStop(1, "rgba(244, 114, 182, 0)");
    ctx.fillStyle = goalGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "44px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🧠", 0, 0);
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillStyle = "#fef08a";
    ctx.fillText("ZIEL: SEHZENTRUM", 0, 38);
    ctx.restore();

    // Laserpointer-Barrieren
    level.lasers.forEach(function (l) {
      const cycle = (worldTime + l.phase) % 3.6;
      const warning = cycle > 1.6 && cycle <= 2.2;
      const firing = cycle > 2.2;

      ctx.fillStyle = "#64748b";
      ctx.fillRect(l.x - 10, l.topY - 12, 20, 12);
      ctx.fillStyle = firing ? "#ef4444" : warning ? "#f59e0b" : "#334155";
      ctx.beginPath();
      ctx.arc(l.x, l.topY, 5, 0, Math.PI * 2);
      ctx.fill();

      if (warning) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(l.x, l.topY);
        ctx.lineTo(l.x, l.bottomY);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (firing) {
        ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(l.x, l.topY);
        ctx.lineTo(l.x, l.bottomY);
        ctx.stroke();

        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(l.x, l.topY);
        ctx.lineTo(l.x, l.bottomY);
        ctx.stroke();
      }
    });

    // Collectibles
    level.coins.forEach(function (c) {
      if (c.taken) return;
      const bob = Math.sin(worldTime * 4.5 + c.x * 0.03) * 4;
      const cy = c.y + bob;

      if (c.kind === "photon") {
        ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
        ctx.beginPath();
        ctx.arc(c.x, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(c.x, cy, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.kind === "cone") {
        ctx.fillStyle = c.color || "#38bdf8";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x, cy - 12);
        ctx.lineTo(c.x + 10, cy + 10);
        ctx.lineTo(c.x - 10, cy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (c.kind === "uv") {
        ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
        ctx.beginPath();
        ctx.arc(c.x, cy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🕶️", c.x, cy);
      }
    });

    // Skurrile Gegner (110-dB Kopfhörer & Blaulicht-Handys)
    level.enemies.forEach(function (e) {
      if (e.x + 50 < camX || e.x - 50 > camX + CANVAS_W) return;
      ctx.save();
      if (e.kind === "headphone") {
        const cx = e.x + 18;
        const cy = e.y + 16;
        if (e.muted) {
          ctx.globalAlpha = 0.7;
          ctx.font = "24px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🎧", cx, cy + 8);
          ctx.fillStyle = "#34d399";
          ctx.font = "bold 10px system-ui, sans-serif";
          ctx.fillText("60 dB ✓", cx, cy - 14);
        } else {
          // Schallwellen-Warnringe
          const wave = (worldTime * 3) % 1;
          ctx.strokeStyle = "rgba(239, 68, 68, " + (1 - wave) * 0.65 + ")";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 16 + wave * 14, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(cx, cy, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = "20px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🎧", cx, cy + 1);
          ctx.fillStyle = "#fecaca";
          ctx.font = "bold 10px system-ui, sans-serif";
          ctx.fillText("110 dB!", cx, cy - 20);
        }
      } else {
        // Blaulicht-Handy-Zombie
        const cx = e.x + 16;
        const cy = e.y + 16;
        ctx.fillStyle = "rgba(59, 130, 246, 0.35)";
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(e.x + 4, e.y, 24, 34, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(e.x + 8, e.y + 5, 16, 22);
        ctx.fillStyle = "#dbeafe";
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("📱", cx, cy + 1);
      }
      ctx.restore();
    });

    // Funken-Partikel
    sparks.forEach(function (s) {
      ctx.globalAlpha = Math.max(0, s.life * 1.5);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // PROTAGONIST: OLLI DER AUGAPFEL!
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.invulnTimer > 0 && Math.floor(worldTime * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Regenbogen-Aura bei Zapfen-Boost
    if (player.rainbowTimer > 0) {
      ctx.strokeStyle = "hsla(" + Math.round(worldTime * 260 % 360) + ", 90%, 60%, 0.7)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, player.r + 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hinterer wackelnder Sehnerv-Schwanz
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-player.facing * (player.r - 2), 2);
    ctx.quadraticCurveTo(
      -player.facing * (player.r + 12),
      -6 + Math.sin(worldTime * 14) * 5,
      -player.facing * (player.r + 22),
      4 + Math.cos(worldTime * 14) * 4
    );
    ctx.stroke();

    // Squash & Stretch beim Springen
    ctx.scale(2 - player.squash, player.squash);

    // Flitzende Füße
    const stride = player.grounded ? Math.sin(worldTime * 18) * (Math.abs(player.vx) > 20 ? 6 : 0) : 4;
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.ellipse(-6 + stride, player.r - 1, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(6 - stride, player.r - 1, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weißer Augapfel (Lederhaut)
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kleine Äderchen außen
    ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-9, -4);
    ctx.moveTo(-15, 5);
    ctx.lineTo(-10, 4);
    ctx.stroke();

    // Dynamische Iris & Pupille blickt in Bewegungsrichtung
    const lookX = player.facing * 5.5;
    const lookY = Math.max(-4, Math.min(4, player.vy * 0.01));
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.arc(lookX, lookY, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(lookX + player.facing * 1.2, lookY, 4.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lookX - 2.2, lookY - 2.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Gelegentlicher Lidschlag
    if (player.blinkTimer > 3.45) {
      ctx.fillStyle = "#fed7aa";
      ctx.beginPath();
      ctx.arc(0, 0, player.r, Math.PI, 0);
      ctx.fill();
    }

    // Coole UV400-Sonnenbrille beim Schild-Powerup!
    if (player.uvTimer > 0) {
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -8, 28, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
      ctx.fillRect(-10, -5, 8, 3);
      ctx.fillRect(3, -5, 8, 3);
    }

    ctx.restore();

    // Schwebende Comic-Texte
    floatTexts.forEach(function (ft) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.fillStyle = ft.color;
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.globalAlpha = 1;
    });

    ctx.restore();
  }

  function loop(nowMs) {
    if (!running) return;
    const dt = Math.min(0.04, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    step(dt);
    if (running) {
      drawWorld();
      rafId = requestAnimationFrame(loop);
    } else {
      drawWorld();
    }
  }

  function bindTouchHold(btn, dirKey) {
    if (!btn) return;
    const setDown = function (ev) {
      ev.preventDefault();
      keys[dirKey] = true;
      btn.classList.add("is-pressed");
    };
    const setUp = function (ev) {
      if (ev) ev.preventDefault();
      keys[dirKey] = false;
      btn.classList.remove("is-pressed");
    };
    btn.addEventListener("pointerdown", setDown);
    btn.addEventListener("pointerup", setUp);
    btn.addEventListener("pointerleave", setUp);
    btn.addEventListener("pointercancel", setUp);
  }

  function renderShell() {
    const root = document.getElementById("arcade-jumpnrun");
    if (!root) return;

    root.innerHTML =
      '<div class="card jnr-card">' +
      '  <div class="jnr-header">' +
      '    <div>' +
      '      <span class="eyebrow">Skurriles Biologie-Jump-&amp;-Run · iPad &amp; Desktop</span>' +
      "      <h2>👁️ Nerven-Hopser: Flucht durch die Sehbahn!</h2>" +
      '      <p class="section-lead" style="margin-bottom:0;">Hilf <strong>Olli dem Augapfel</strong> auf seinem Sprint bis zum 🧠 Sehzentrum! Nutze <strong>Konvexlinsen</strong> als Trampolin, mutes laute <strong>110-dB-Kopfhörer</strong> per Kopfsprung auf 60 dB, schnapp dir 🕶️ UV400-Brillen gegen Laser und weiche Blaulicht-Handys aus.</p>' +
      "    </div>" +
      '    <button type="button" class="btn btn-primary" id="jnr-start-btn">🎮 Neu starten</button>' +
      "  </div>" +
      '  <div class="jnr-hud">' +
      '    <div class="stat-badge">Lidschläge: <strong id="jnr-hud-hearts">👁️👁️👁️</strong></div>' +
      '    <div class="stat-badge">Punkte: <strong id="jnr-hud-score" class="mono-readout">0</strong></div>' +
      '    <div class="stat-badge">Sehbahn: <strong id="jnr-hud-progress" class="mono-readout">0 %</strong></div>' +
      '    <div class="stat-badge">Schutz: <strong id="jnr-hud-shield">Aus</strong></div>' +
      '    <div class="stat-badge">Dein Rekord: <strong id="jnr-hud-best" class="mono-readout">' + bestScore + "</strong></div>" +
      "  </div>" +
      '  <div class="jnr-canvas-wrap">' +
      '    <canvas id="jnr-canvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '" aria-label="Jump and Run Spiel: Nerven-Hopser"></canvas>' +
      '    <div id="jnr-overlay" class="jnr-overlay">' +
      '      <div class="jnr-overlay-box">' +
      '        <h3 id="jnr-overlay-title">👁️ Bereit für den Sehnerv-Sprint?</h3>' +
      '        <p id="jnr-overlay-text">Steuerung auf dem iPad über die großen Tasten unten, am Computer mit Pfeiltasten / WASD + Leertaste (Doppelsprung möglich!).</p>' +
      '        <button type="button" class="btn btn-primary btn-lg glow-btn" id="jnr-overlay-btn">🚀 Loslaufen!</button>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="jnr-touch-controls" aria-label="Touch-Steuerung für iPad">' +
      '    <div class="jnr-move-cluster">' +
      '      <button type="button" class="jnr-pad-btn" id="jnr-btn-left" aria-label="Nach links laufen">◀ Links</button>' +
      '      <button type="button" class="jnr-pad-btn" id="jnr-btn-right" aria-label="Nach rechts laufen">Rechts ▶</button>' +
      "    </div>" +
      '    <button type="button" class="jnr-pad-btn jnr-jump-btn" id="jnr-btn-jump" aria-label="Springen und Doppelsprung">⬆️ SPRINGEN (2×)</button>' +
      "  </div>" +
      "</div>";

    const startBtn = document.getElementById("jnr-start-btn");
    const overlayBtn = document.getElementById("jnr-overlay-btn");
    if (startBtn) startBtn.addEventListener("click", startGame);
    if (overlayBtn) overlayBtn.addEventListener("click", startGame);

    bindTouchHold(document.getElementById("jnr-btn-left"), "left");
    bindTouchHold(document.getElementById("jnr-btn-right"), "right");

    const jumpBtn = document.getElementById("jnr-btn-jump");
    if (jumpBtn) {
      jumpBtn.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        jumpBtn.classList.add("is-pressed");
        triggerJump();
      });
      const releaseJump = function () {
        jumpBtn.classList.remove("is-pressed");
      };
      jumpBtn.addEventListener("pointerup", releaseJump);
      jumpBtn.addEventListener("pointerleave", releaseJump);
      jumpBtn.addEventListener("pointercancel", releaseJump);
    }

    resetRunState();
    drawWorld();
  }

  function bindKeyboardControls() {
    window.addEventListener("keydown", function (ev) {
      if (!running) return;
      if (ev.code === "ArrowLeft" || ev.code === "KeyA") {
        ev.preventDefault();
        keys.left = true;
      } else if (ev.code === "ArrowRight" || ev.code === "KeyD") {
        ev.preventDefault();
        keys.right = true;
      } else if (ev.code === "Space" || ev.code === "ArrowUp" || ev.code === "KeyW") {
        ev.preventDefault();
        if (!ev.repeat) triggerJump();
      }
    });

    window.addEventListener("keyup", function (ev) {
      if (ev.code === "ArrowLeft" || ev.code === "KeyA") {
        keys.left = false;
      } else if (ev.code === "ArrowRight" || ev.code === "KeyD") {
        keys.right = false;
      }
    });
  }

  function pauseIfRunning() {
    keys.left = false;
    keys.right = false;
    if (!running) return;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    showOverlay(
      "pause",
      "⏸️ Lauf pausiert",
      "Du hast den Bereich gewechselt — starte direkt eine neue Runde, sobald du wieder im Nerven-Hopser bist!",
      "🔁 Neuen Lauf starten"
    );
  }

  function reloadForUser() {
    pauseIfRunning();
    loadBestScore();
    resetRunState();
    drawWorld();
  }

  function resetForUser() {
    pauseIfRunning();
    try {
      localStorage.removeItem(bestScoreKey());
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
    bestScore = 0;
    resetRunState();
    drawWorld();
    showOverlay(
      "start",
      "👁️ Bereit für den Sehnerv-Sprint?",
      "Steuerung auf dem iPad über die großen Tasten unten, am Computer mit Pfeiltasten / WASD + Leertaste (Doppelsprung möglich!).",
      "🚀 Loslaufen!"
    );
  }

  function init() {
    loadBestScore();
    renderShell();
    bindKeyboardControls();
  }

  return {
    init: init,
    pauseIfRunning: pauseIfRunning,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser
  };
})();
