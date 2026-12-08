/* ==========================================================================
   SehLabor — Erweiterte Biologie-Minispiele (Klasse 8 · iPad-optimiert)
   4. Schärfe-Sniper (Akkommodation)
   5. Pupillen-Reflex (Iris & Adaption)
   6. Zapfen-Mix (Farbsehen & Stäbchen)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Minigames = (function () {
  const SNIPER_TARGETS = [
    { icon: "🐝", name: "Honigbiene", distLabel: "20 cm (Nahbereich)", mode: "Nahsehen", ideal: 88, hint: "Sehr nah: Ziliarmuskel spannt stark an, die Linse kugelartig krümmen." },
    { icon: "🦅", name: "Greifvogel am Himmel", distLabel: "120 m (Weite Ferne)", mode: "Fernsehen", ideal: 12, hint: "Weit entfernt: Ziliarmuskel entspannt, Zonulafasern ziehen die Linse flach." },
    { icon: "📖", name: "Biologie-Lehrbuch", distLabel: "28 cm (Leseabstand)", mode: "Nahsehen", ideal: 80, hint: "Nahbereich: Stark gekrümmte Linse nötig für hohe Brechkraft." },
    { icon: "🚦", name: "Fußgänger-Ampel", distLabel: "45 m (Straße)", mode: "Fernsehen", ideal: 22, hint: "Ferne Sicht: Geringe Linsenkrümmung reicht aus." },
    { icon: "🐞", name: "Marienkäfer auf Blatt", distLabel: "18 cm (Mikroblick)", mode: "Nahsehen", ideal: 92, hint: "Maximale Naheinstellung (Nahpunkt): Linse maximal abrunden!" },
    { icon: "🏔️", name: "Berggipfel am Horizont", distLabel: "500 m (Horizont)", mode: "Fernsehen", ideal: 10, hint: "Unendliche Ferne: Augenlinse maximal abflachen." },
    { icon: "📱", name: "Smartphone-Display", distLabel: "25 cm (Handy)", mode: "Nahsehen", ideal: 84, hint: "Kurzer Abstand: Hohe Linsenwölbung bündelt stark divergente Strahlen." },
    { icon: "🚌", name: "Schulbus an Haltestelle", distLabel: "35 m (Ferne)", mode: "Fernsehen", ideal: 26, hint: "Mittlere Ferne: Flache Linse bringt Brennpunkt auf die Netzhaut." },
    { icon: "🚲", name: "Radfahrer auf Radweg", distLabel: "4 m (Mitteldistanz)", mode: "Mittelbereich", ideal: 48, hint: "Zwischendistanz: Mittlere Wölbung der Augenlinse wählen." }
  ];

  const PUPIL_SCENES = [
    { icon: "☀️", title: "Grelle Mittagssonne am Strand", ambient: "Starkes Sonnenlicht fällt plötzlich ins Auge", tone: "is-bright", answer: "narrow", r: 11, explain: "Bei grellem Licht zieht der Ringmuskel der Iris zusammen — die Pupille verengt sich und schützt die Netzhaut vor Blendung." },
    { icon: "📸", title: "Kamerablitz im dunklen Raum", ambient: "Kurzer extrem heller Lichtblitz!", tone: "is-bright", answer: "narrow", r: 11, explain: "Schneller Pupillenreflex: Der Ringmuskel verengt das Sehloch sofort, um die empfindlichen Sinneszellen zu schützen." },
    { icon: "🚇", title: "Einfahrt in einen dunklen Tunnel", ambient: "Plötzlich fast kein Umgebungslicht mehr", tone: "is-dark", answer: "wide", r: 33, explain: "Im Dunkeln spannt sich der Radialmuskel an und weitet die Pupille — maximal viel Restlicht erreicht Stäbchen und Zapfen." },
    { icon: "🚗", title: "Gegenverkehr mit Fernlicht", ambient: "Blendeffekt durch Autoscheinwerfer bei Nacht", tone: "is-bright", answer: "narrow", r: 11, explain: "Gegen das grelle Scheinwerferlicht schützt nur eine eng gestellte Pupille (Ringmuskel aktiv)." },
    { icon: "🌙", title: "Spaziergang in mondloser Nacht", ambient: "Nur schwaches Sternenlicht", tone: "is-dark", answer: "wide", r: 33, explain: "Um in der Nacht etwas zu erkennen, öffnet der Radialmuskel die Pupille weit." },
    { icon: "⛅", title: "Bewölkter Nachmittag im Freien", ambient: "Angenehmes, gleichmäßiges Tageslicht", tone: "is-medium", answer: "medium", r: 21, explain: "Bei normalem Tageslicht sind Ring- und Radialmuskel ausgeglichen — mittlere Pupillenweite optimal für Bildschärfe." },
    { icon: "🏔️", title: "Strahlendes Schneefeld im Winter", ambient: "Schnee reflektiert bis zu 80 % des Lichts!", tone: "is-bright", answer: "narrow", r: 11, explain: "Starke Schneereflexion blendet stark: Die Pupille wird eng gestellt." },
    { icon: "🎬", title: "Betreten eines dunklen Kinosaals", ambient: "Von der hellen Straße in den dunklen Saal", tone: "is-dark", answer: "wide", r: 33, explain: "Dunkeladaptation beginnt sofort durch Weiten der Pupille mittels Radialmuskel." },
    { icon: "🏫", title: "Normales Licht im Klassenzimmer", ambient: "Gleichmäßige Zimmerbeleuchtung ohne Blendung", tone: "is-medium", answer: "medium", r: 21, explain: "Ausgewogene Lichtverhältnisse: Eine mittlere Pupille balanciert Lichtmenge und Tiefenschärfe." },
    { icon: "🔦", title: "Taschenlampe leuchtet kurz auf", ambient: "Direkter Lichtkegel trifft die Augenpartie", tone: "is-bright", answer: "narrow", r: 11, explain: "Typischer ärztlicher Pupillentest: Bei Lichteinfall verengt sich die Pupille blitzschnell!" },
    { icon: "🏚️", title: "Unbeleuchteter Kellerraum", ambient: "Kaum Licht dringt durch das kleine Fenster", tone: "is-dark", answer: "wide", r: 33, explain: "Wenig Photonen im Raum: Die Pupille öffnet maximal weit." },
    { icon: "🌌", title: "Sternenhimmel beobachten", ambient: "Schwaches Licht weit entfernter Sterne", tone: "is-dark", answer: "wide", r: 33, explain: "Damit schwaches Sternenlicht auf die Stäbchen trifft, weitet sich das Sehloch maximal." }
  ];

  const CONE_MIX_RECIPES = [
    { name: "Leuchtendes Gelb", icon: "🌻", target: [100, 100, 0], explain: "Wenn Rot- und Grün-Zapfen gemeinsam gleich stark gereizt werden, entsteht im Gehirn der Farbeindruck Gelb!" },
    { name: "Meeres-Türkis (Cyan)", icon: "🐬", target: [0, 100, 100], explain: "Starke Reizung von Grün- und Blau-Zapfen ohne Rot ergibt klares Türkis (Cyan)." },
    { name: "Kräftiges Magenta", icon: "🌺", target: [100, 0, 100], explain: "Rot- und Blau-Zapfen zusammen ergeben ein leuchtendes Magenta (Purpur)." },
    { name: "Warmes Orange", icon: "🍊", target: [100, 50, 0], explain: "Volle Rot-Zapfen kombiniert mit halber Grün-Zapfen-Aktivität erzeugen warmes Orange." },
    { name: "Reines Weißlicht", icon: "🤍", target: [100, 100, 100], explain: "Sind alle drei Zapfentypen (Rot, Grün, Blau) maximal und gleichmäßig erregt, sehen wir reines Weiß!" },
    { name: "Dunkles Violett", icon: "🍇", target: [50, 0, 100], explain: "Starke Blau-Zapfen und halbstarke Rot-Zapfen mischen sich zu sattem Violett." },
    { name: "Frühlings-Limette", icon: "🍏", target: [50, 100, 0], explain: "Maximale Grün-Zapfen mit halber Rot-Beimischung erzeugen helles Gelbgrün." }
  ];

  let sniperState = {
    running: false,
    timeLeft: 60,
    score: 0,
    combo: 1,
    hits: 0,
    attempts: 0,
    lensVal: 50,
    target: SNIPER_TARGETS[0],
    queue: [],
    locked: false,
    timerId: null
  };

  let pupilState = {
    running: false,
    round: 0,
    totalRounds: 10,
    score: 0,
    combo: 1,
    correct: 0,
    reactionSumMs: 0,
    roundStartMs: 0,
    limitMs: 3600,
    remainingMs: 3600,
    scenes: [],
    current: null,
    pupilR: 21,
    locked: false,
    timerId: null
  };

  let conesState = {
    running: false,
    step: 0,
    score: 0,
    combo: 1,
    exactCount: 0,
    startTimeMs: 0,
    mix: [0, 0, 0],
    rounds: [],
    locked: false
  };

  let nextStepTimers = [];

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function scheduleTimeout(fn, ms) {
    const id = setTimeout(function () {
      nextStepTimers = nextStepTimers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    nextStepTimers.push(id);
  }

  function pauseAll() {
    if (sniperState.timerId) {
      clearInterval(sniperState.timerId);
      sniperState.timerId = null;
      sniperState.running = false;
    }
    if (pupilState.timerId) {
      clearInterval(pupilState.timerId);
      pupilState.timerId = null;
      pupilState.running = false;
    }
    nextStepTimers.forEach(function (id) { clearTimeout(id); });
    nextStepTimers = [];
  }

  function getBestScore(boardKey) {
    if (!window.OpticLab.Game || !window.OpticLab.Game.getHighscores) return 0;
    const boards = window.OpticLab.Game.getHighscores();
    const list = boards && boards[boardKey];
    return Array.isArray(list) && list.length > 0 ? list[0].points : 0;
  }

  function playGameSound(kind) {
    if (window.OpticLab.Game && window.OpticLab.Game.playSound) {
      window.OpticLab.Game.playSound(kind);
    }
  }

  /* ========================================================================
     SPIEL 4: SCHÄRFE-SNIPER (AKKOMMODATION)
     ======================================================================== */
  function buildLensSvg(lensVal, idealVal) {
    const halfRx = (7 + (lensVal / 100) * 11).toFixed(1);
    const leftX = (86 - Number(halfRx)).toFixed(1);
    const rightX = (86 + Number(halfRx)).toFixed(1);
    const focalX = Math.max(122, Math.min(242, 186 + (idealVal - lensVal) * 1.15));
    const diff = Math.abs(lensVal - idealVal);
    const rayColor = diff <= 6 ? "#10b981" : diff <= 14 ? "#f59e0b" : "#38bdf8";

    return `
      <svg viewBox="0 0 250 130" class="sniper-svg" role="img" aria-label="Querschnitt durch Augenlinse und Brennpunkt auf der Netzhaut">
        <rect x="0" y="0" width="250" height="130" rx="12" fill="#0f172a" />
        <path d="M 185 16 Q 214 65 185 114" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round" />
        <text x="192" y="18" fill="#fde047" font-size="9" font-weight="700">Netzhaut</text>
        <path d="M 86 24 C ${rightX} 42, ${rightX} 88, 86 106 C ${leftX} 88, ${leftX} 42, 86 24 Z" fill="rgba(56, 189, 248, 0.35)" stroke="#7dd3fc" stroke-width="2" />
        <text x="68" y="121" fill="#bae6fd" font-size="9" font-weight="700">Linse (${lensVal} %)</text>
        <line x1="12" y1="42" x2="86" y2="42" stroke="${rayColor}" stroke-width="2" />
        <line x1="12" y1="88" x2="86" y2="88" stroke="${rayColor}" stroke-width="2" />
        <line x1="86" y1="42" x2="${focalX.toFixed(1)}" y2="65" stroke="${rayColor}" stroke-width="2.2" />
        <line x1="86" y1="88" x2="${focalX.toFixed(1)}" y2="65" stroke="${rayColor}" stroke-width="2.2" />
        <circle cx="${focalX.toFixed(1)}" cy="65" r="4.5" fill="${diff <= 6 ? "#34d399" : "#f43f5e"}" stroke="#ffffff" stroke-width="1.5" />
      </svg>
    `;
  }

  function describeLensState(lensVal) {
    if (lensVal >= 66) return "Ziliarmuskel stark angespannt · Linse stark gekrümmt (Nahsehen)";
    if (lensVal <= 34) return "Ziliarmuskel entspannt · Zonulafasern straff · Linse flach (Fernsehen)";
    return "Mittlere Ziliarmuskel-Spannung · mittlere Linsenkrümmung";
  }

  function renderSniperStartScreen() {
    const el = document.getElementById("arcade-sniper");
    if (!el) return;
    const best = getBestScore("sniper");

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Akkommodations-Challenge · Ideal fürs iPad</span>
          <h2>🎯 Schärfe-Sniper: Linse blitzschnell scharf stellen</h2>
          <p class="section-lead">
            Motive springen blitzschnell zwischen Nahbereich und weitem Horizont hin und her. Stelle die Krümmung deiner Augenlinse exakt ein, bis der Brennpunkt genau auf der Netzhaut liegt!
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">⏱️ 60 Sekunden Zeit</div>
            <div class="rule-pill">🎯 Volltreffer = +2 s Zeitbonus</div>
            <div class="rule-pill">🔥 Kombo bis ×3</div>
            <div class="rule-pill">🏆 Bester Rekord: <strong>${best} Punkte</strong></div>
          </div>
          <button class="btn btn-primary btn-lg" id="sniper-start-btn" type="button">▶ Schärfe-Sniper starten!</button>
        </div>
      </div>
    `;
    document.getElementById("sniper-start-btn").addEventListener("click", startSniperGame);
  }

  function startSniperGame() {
    pauseAll();
    const q = shuffle(SNIPER_TARGETS);
    sniperState = {
      running: true,
      timeLeft: 60,
      score: 0,
      combo: 1,
      hits: 0,
      attempts: 0,
      lensVal: 50,
      target: q[0],
      queue: q.slice(1),
      locked: false,
      timerId: null
    };
    playGameSound("tick");
    renderSniperRound();

    sniperState.timerId = setInterval(function () {
      if (!sniperState.running) return;
      sniperState.timeLeft -= 1;
      const tEl = document.getElementById("sniper-timer-val");
      if (tEl) tEl.textContent = Math.max(0, sniperState.timeLeft) + " s";
      if (sniperState.timeLeft <= 0) {
        finishSniperGame();
      }
    }, 1000);
  }

  function updateSniperLiveVisuals() {
    const t = sniperState.target;
    const diff = Math.abs(sniperState.lensVal - t.ideal);
    const blurPx = Math.min(13, diff * 0.25).toFixed(1);

    const objEl = document.getElementById("sniper-blur-object");
    if (objEl) {
      objEl.style.filter = `blur(${blurPx}px)`;
    }
    const statusBadge = document.getElementById("sniper-sharpness-tag");
    if (statusBadge) {
      if (diff <= 6) {
        statusBadge.textContent = "🎯 Gestochen scharf!";
        statusBadge.className = "status-pill status-good";
      } else if (diff <= 14) {
        statusBadge.textContent = "🌡️ Fast scharf!";
        statusBadge.className = "status-pill status-warn";
      } else {
        statusBadge.textContent = "💨 Noch unscharf";
        statusBadge.className = "status-pill status-neutral";
      }
    }
    const svgWrap = document.getElementById("sniper-lens-svg-wrap");
    if (svgWrap) {
      svgWrap.innerHTML = buildLensSvg(sniperState.lensVal, t.ideal);
    }
    const bioEl = document.getElementById("sniper-bio-state");
    if (bioEl) {
      bioEl.textContent = describeLensState(sniperState.lensVal);
    }
    const valEl = document.getElementById("sniper-slider-val");
    if (valEl) {
      valEl.textContent = sniperState.lensVal + " %";
    }
  }

  function renderSniperRound() {
    const el = document.getElementById("arcade-sniper");
    if (!el) return;
    const t = sniperState.target;
    const diff = Math.abs(sniperState.lensVal - t.ideal);
    const blurPx = Math.min(13, diff * 0.25).toFixed(1);

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-hud">
          <div class="hud-pill">⏱️ <strong id="sniper-timer-val">${sniperState.timeLeft} s</strong></div>
          <div class="hud-pill">🏆 Punkte: <strong>${sniperState.score}</strong></div>
          <div class="hud-pill">🔥 Kombo: <strong>×${sniperState.combo}</strong></div>
          <div class="hud-pill">🎯 Treffer: <strong>${sniperState.hits}</strong></div>
        </div>

        <div class="sniper-stage-grid">
          <div class="sniper-target-card">
            <div class="sniper-target-head">
              <span class="badge-chip">${t.mode}</span>
              <span class="status-pill ${diff <= 6 ? "status-good" : diff <= 14 ? "status-warn" : "status-neutral"}" id="sniper-sharpness-tag">${diff <= 6 ? "🎯 Gestochen scharf!" : diff <= 14 ? "🌡️ Fast scharf!" : "💨 Noch unscharf"}</span>
            </div>
            <div class="sniper-target-visual">
              <div class="sniper-blur-object" id="sniper-blur-object" style="filter: blur(${blurPx}px);">
                <span class="sniper-emoji" aria-hidden="true">${t.icon}</span>
                <strong>${t.name}</strong>
              </div>
            </div>
            <p class="sniper-dist-note">Entfernung: <strong>${t.distLabel}</strong></p>
          </div>

          <div class="sniper-lens-card">
            <div id="sniper-lens-svg-wrap">${buildLensSvg(sniperState.lensVal, t.ideal)}</div>
            <p class="sniper-bio-state" id="sniper-bio-state">${describeLensState(sniperState.lensVal)}</p>
          </div>
        </div>

        <div class="sniper-controls">
          <div class="sniper-slider-header">
            <label for="sniper-lens-slider">Linsenkrümmung einstellen (flach ↔ stark gekrümmt):</label>
            <strong id="sniper-slider-val">${sniperState.lensVal} %</strong>
          </div>
          <input type="range" id="sniper-lens-slider" class="sniper-range" min="0" max="100" value="${sniperState.lensVal}" />
          <div class="sniper-btn-row">
            <button type="button" class="btn btn-secondary btn-sm" id="sniper-flat-btn">➖ Flacher (−8)</button>
            <button type="button" class="btn btn-primary btn-lg" id="sniper-fire-btn">🎯 Scharfstellen &amp; Auslösen!</button>
            <button type="button" class="btn btn-secondary btn-sm" id="sniper-round-btn">➕ Stärker (+8)</button>
          </div>
        </div>

        <div class="arcade-feedback" id="sniper-feedback"></div>
      </div>
    `;

    const slider = document.getElementById("sniper-lens-slider");
    slider.addEventListener("input", function () {
      sniperState.lensVal = Number(slider.value);
      updateSniperLiveVisuals();
    });
    document.getElementById("sniper-flat-btn").addEventListener("click", function () {
      sniperState.lensVal = Math.max(0, sniperState.lensVal - 8);
      slider.value = sniperState.lensVal;
      updateSniperLiveVisuals();
    });
    document.getElementById("sniper-round-btn").addEventListener("click", function () {
      sniperState.lensVal = Math.min(100, sniperState.lensVal + 8);
      slider.value = sniperState.lensVal;
      updateSniperLiveVisuals();
    });
    document.getElementById("sniper-fire-btn").addEventListener("click", handleSniperShot);
  }

  function handleSniperShot() {
    if (!sniperState.running || sniperState.locked) return;
    sniperState.locked = true;
    sniperState.attempts += 1;
    const t = sniperState.target;
    const diff = Math.abs(sniperState.lensVal - t.ideal);
    const fb = document.getElementById("sniper-feedback");

    if (diff <= 6) {
      const gained = 150 * sniperState.combo;
      sniperState.score += gained;
      sniperState.hits += 1;
      sniperState.timeLeft = Math.min(90, sniperState.timeLeft + 2);
      sniperState.combo = Math.min(3, sniperState.combo + 1);
      playGameSound("combo");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>🎯 Volltreffer (+${gained} Pkt. · +2 s)!</strong> Brennpunkt genau auf der Netzhaut. ${t.hint}</div>`;
    } else if (diff <= 14) {
      const gained = 100 * sniperState.combo;
      sniperState.score += gained;
      sniperState.hits += 1;
      sniperState.combo = Math.min(3, sniperState.combo + 1);
      playGameSound("correct");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>✓ Gut fokussiert (+${gained} Pkt.)!</strong> ${t.hint}</div>`;
    } else {
      sniperState.combo = 1;
      playGameSound("wrong");
      const diag = sniperState.lensVal < t.ideal
        ? "Linse noch zu flach – die Lichtstrahlen schneiden sich erst HINTER der Netzhaut!"
        : "Linse zu stark gekrümmt – der Brennpunkt liegt VOR der Netzhaut!";
      if (fb) fb.innerHTML = `<div class="quiz-feedback wrong"><strong>✗ Noch unscharf:</strong> ${diag}</div>`;
    }

    scheduleTimeout(function () {
      if (!sniperState.running) return;
      if (sniperState.queue.length === 0) {
        sniperState.queue = shuffle(SNIPER_TARGETS.filter(function (x) { return x.name !== t.name; }));
      }
      sniperState.target = sniperState.queue.shift();
      sniperState.locked = false;
      renderSniperRound();
    }, 850);
  }

  function finishSniperGame() {
    pauseAll();
    const el = document.getElementById("arcade-sniper");
    if (!el) return;

    let xpEarned = 0;
    let hs = { rank: null, isNewRecord: false };
    if (window.OpticLab.Game) {
      hs = window.OpticLab.Game.recordHighscore(
        "sniper",
        sniperState.score,
        `${sniperState.hits} Treffer`,
        60
      );
      if (window.OpticLab.Game.addXP(35, "sniper_played")) xpEarned += 35;
      if (sniperState.score >= 700 && window.OpticLab.Game.addXP(30, "sniper_ace")) xpEarned += 30;
    }

    el.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${sniperState.score}</strong>
          <span>Punkte</span>
        </div>
        <h2>${hs.isNewRecord ? "🏆 Neuer Schärfe-Sniper-Rekord!" : "Zeit abgelaufen!"}</h2>
        <p class="section-lead" style="margin: 8px auto 16px;">
          Du hast <strong>${sniperState.hits} von ${sniperState.attempts}</strong> Motiven sauber auf die Netzhaut fokussiert.
        </p>
        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">🎯 Scharfe Treffer: <strong>${sniperState.hits}</strong></div>
          <div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>
          ${hs.rank ? `<div class="rule-pill">🏅 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>
        <button class="btn btn-primary btn-lg" id="sniper-replay-btn" type="button">Noch eine Runde spielen</button>
      </div>
    `;
    document.getElementById("sniper-replay-btn").addEventListener("click", startSniperGame);
  }

  /* ========================================================================
     SPIEL 5: PUPILLEN-REFLEX (IRIS & ADAPTION)
     ======================================================================== */
  function renderPupilStartScreen() {
    const el = document.getElementById("arcade-pupil");
    if (!el) return;
    const best = getBestScore("pupil");

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Iris-Reaktion · Ideal fürs iPad</span>
          <h2>⚡ Pupillen-Reflex: Blitzschnell auf Licht reagieren</h2>
          <p class="section-lead">
            Plötzliche Kamerablitze, dunkle Tunnel oder strahlendes Sonnenlicht: Steuere den Ring- und Radialmuskel der Regenbogenhaut rechtzeitig, bevor du geblendet wirst!
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">⚡ 10 Licht-Szenen</div>
            <div class="rule-pill">👁️ Ring- vs. Radialmuskel</div>
            <div class="rule-pill">🔥 Kombo bis ×3</div>
            <div class="rule-pill">🏆 Bester Rekord: <strong>${best} Punkte</strong></div>
          </div>
          <button class="btn btn-primary btn-lg" id="pupil-start-btn" type="button">▶ Reflex-Test starten!</button>
        </div>
      </div>
    `;
    document.getElementById("pupil-start-btn").addEventListener("click", startPupilGame);
  }

  function startPupilGame() {
    pauseAll();
    const picked = shuffle(PUPIL_SCENES).slice(0, 10);
    pupilState = {
      running: true,
      round: 0,
      totalRounds: picked.length,
      score: 0,
      combo: 1,
      correct: 0,
      reactionSumMs: 0,
      roundStartMs: 0,
      limitMs: 3800,
      remainingMs: 3800,
      scenes: picked,
      current: picked[0],
      pupilR: 21,
      locked: false,
      timerId: null
    };
    playGameSound("tick");
    renderPupilRound();
  }

  function renderPupilRound() {
    const el = document.getElementById("arcade-pupil");
    if (!el) return;
    const sc = pupilState.scenes[pupilState.round];
    pupilState.current = sc;
    pupilState.locked = false;
    pupilState.limitMs = Math.max(2400, 3800 - pupilState.round * 140);
    pupilState.remainingMs = pupilState.limitMs;
    pupilState.roundStartMs = Date.now();
    pupilState.pupilR = 21;

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-hud">
          <div class="hud-pill">Szene <strong>${pupilState.round + 1} / ${pupilState.totalRounds}</strong></div>
          <div class="hud-pill">🏆 Punkte: <strong>${pupilState.score}</strong></div>
          <div class="hud-pill">🔥 Kombo: <strong>×${pupilState.combo}</strong></div>
          <div class="hud-pill">✓ Richtig: <strong>${pupilState.correct}</strong></div>
        </div>

        <div class="pupil-timer-track" aria-hidden="true">
          <div class="pupil-timer-fill" id="pupil-timer-fill" style="width:100%;"></div>
        </div>

        <div class="pupil-stage ${sc.tone}">
          <div class="pupil-scene-banner">
            <span class="pupil-scene-emoji" aria-hidden="true">${sc.icon}</span>
            <div>
              <h3>${sc.title}</h3>
              <p>${sc.ambient}</p>
            </div>
          </div>

          <div class="pupil-eye-wrap">
            <svg viewBox="0 0 180 120" class="pupil-svg" role="img" aria-label="Iris und Pupille">
              <path d="M 10 60 Q 90 -4 170 60 Q 90 124 10 60 Z" fill="#f8fafc" stroke="#475569" stroke-width="3" />
              <circle cx="90" cy="60" r="42" fill="#0284c7" stroke="#0c4a6e" stroke-width="2.5" />
              <circle cx="90" cy="60" r="35" fill="none" stroke="rgba(255,255,255,0.22)" stroke-dasharray="3 4" stroke-width="6" />
              <circle id="pupil-dynamic-circle" cx="90" cy="60" r="${pupilState.pupilR}" fill="#0f172a" />
              <circle cx="79" cy="49" r="5" fill="rgba(255,255,255,0.75)" />
            </svg>
          </div>
        </div>

        <div class="pupil-actions-grid">
          <button type="button" class="btn btn-secondary pupil-choice-btn" data-pupil-choice="narrow">
            ⚫ <strong>Pupille verengen</strong><br /><small>Ringmuskel spannt an</small>
          </button>
          <button type="button" class="btn btn-secondary pupil-choice-btn" data-pupil-choice="medium">
            🔘 <strong>Mittel lassen</strong><br /><small>Ausgeglichenes Licht</small>
          </button>
          <button type="button" class="btn btn-secondary pupil-choice-btn" data-pupil-choice="wide">
            ⭕ <strong>Pupille weiten</strong><br /><small>Radialmuskel spannt an</small>
          </button>
        </div>

        <div class="arcade-feedback" id="pupil-feedback"></div>
      </div>
    `;

    document.querySelectorAll("[data-pupil-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        handlePupilChoice(btn.getAttribute("data-pupil-choice"));
      });
    });

    if (pupilState.timerId) clearInterval(pupilState.timerId);
    pupilState.timerId = setInterval(function () {
      if (!pupilState.running || pupilState.locked) return;
      const elapsed = Date.now() - pupilState.roundStartMs;
      pupilState.remainingMs = Math.max(0, pupilState.limitMs - elapsed);
      const bar = document.getElementById("pupil-timer-fill");
      if (bar) {
        bar.style.width = ((pupilState.remainingMs / pupilState.limitMs) * 100).toFixed(1) + "%";
      }
      if (pupilState.remainingMs <= 0) {
        handlePupilChoice("timeout");
      }
    }, 60);
  }

  function handlePupilChoice(choice) {
    if (!pupilState.running || pupilState.locked) return;
    pupilState.locked = true;
    clearInterval(pupilState.timerId);
    pupilState.timerId = null;

    const sc = pupilState.current;
    const elapsedMs = Math.min(pupilState.limitMs, Date.now() - pupilState.roundStartMs);
    pupilState.reactionSumMs += elapsedMs;

    const circle = document.getElementById("pupil-dynamic-circle");
    const targetR = sc.r;
    if (circle) circle.setAttribute("r", String(targetR));

    document.querySelectorAll("[data-pupil-choice]").forEach(function (b) {
      b.disabled = true;
      const c = b.getAttribute("data-pupil-choice");
      if (c === sc.answer) b.classList.add("is-right");
      else if (c === choice) b.classList.add("is-wrong");
    });

    const fb = document.getElementById("pupil-feedback");
    if (choice === sc.answer) {
      const speedBonus = Math.round((pupilState.remainingMs / pupilState.limitMs) * 70);
      const gained = (80 + speedBonus) * pupilState.combo;
      pupilState.score += gained;
      pupilState.correct += 1;
      pupilState.combo = Math.min(3, pupilState.combo + 1);
      playGameSound("correct");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>✓ Blitzschnell (+${gained} Pkt.)!</strong> ${sc.explain}</div>`;
    } else {
      pupilState.combo = 1;
      playGameSound("wrong");
      const msg = choice === "timeout" ? "Zeit abgelaufen!" : "Falsche Muskel-Reaktion!";
      if (fb) fb.innerHTML = `<div class="quiz-feedback wrong"><strong>✗ ${msg}</strong> ${sc.explain}</div>`;
    }

    scheduleTimeout(function () {
      if (!pupilState.running) return;
      pupilState.round += 1;
      if (pupilState.round >= pupilState.totalRounds) {
        finishPupilGame();
      } else {
        renderPupilRound();
      }
    }, 1150);
  }

  function finishPupilGame() {
    pauseAll();
    const el = document.getElementById("arcade-pupil");
    if (!el) return;
    const avgSec = Math.round(pupilState.reactionSumMs / Math.max(1, pupilState.totalRounds) / 100) / 10;

    let xpEarned = 0;
    let hs = { rank: null, isNewRecord: false };
    if (window.OpticLab.Game) {
      hs = window.OpticLab.Game.recordHighscore(
        "pupil",
        pupilState.score,
        `${pupilState.correct}/${pupilState.totalRounds} richtig`,
        avgSec
      );
      if (window.OpticLab.Game.addXP(35, "pupil_played")) xpEarned += 35;
      if (pupilState.correct >= 8 && window.OpticLab.Game.addXP(30, "pupil_ace")) xpEarned += 30;
    }

    el.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${pupilState.score}</strong>
          <span>Punkte</span>
        </div>
        <h2>${hs.isNewRecord ? "🏆 Neuer Pupillen-Reflex-Rekord!" : "Reflex-Test beendet!"}</h2>
        <p class="section-lead" style="margin: 8px auto 16px;">
          Du hast bei <strong>${pupilState.correct} von ${pupilState.totalRounds}</strong> Lichtwechseln die Iris optimal gesteuert.
        </p>
        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">⚡ Treffer: <strong>${pupilState.correct} / ${pupilState.totalRounds}</strong></div>
          <div class="rule-pill">⏱️ Ø Reaktion: <strong>${avgSec} s</strong></div>
          <div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>
          ${hs.rank ? `<div class="rule-pill">🏅 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>
        <button class="btn btn-primary btn-lg" id="pupil-replay-btn" type="button">Reflex-Test wiederholen</button>
      </div>
    `;
    document.getElementById("pupil-replay-btn").addEventListener("click", startPupilGame);
  }

  /* ========================================================================
     SPIEL 6: ZAPFEN-MIX (FARBSINN & STÄBCHEN)
     ======================================================================== */
  function rgbCss(arr) {
    return `rgb(${Math.round(arr[0] * 2.55)}, ${Math.round(arr[1] * 2.55)}, ${Math.round(arr[2] * 2.55)})`;
  }

  function buildConesRoundList() {
    const mixes = shuffle(CONE_MIX_RECIPES).slice(0, 6).map(function (r) {
      return { type: "mix", data: r };
    });
    mixes.push({
      type: "quiz",
      badge: "🌙 Stäbchen-Nachtmodus",
      title: "Dämmerlicht im Mondschein: Alle Farben verblassen!",
      visualHtml: `
        <div class="cones-bonus-card is-night">
          <div class="cones-bonus-emojis" aria-hidden="true">🌙 🌲 🦊 🌲</div>
          <p>Im schwachen Mondlicht erscheint derselbe grüne Wald plötzlich grau-silbrig. Warum sehen wir im Dunkeln kaum Farben?</p>
        </div>
      `,
      options: [
        "Stäbchen sind extrem lichtempfindlich, liefern aber nur Hell-Dunkel-Werte; Zapfen brauchen helles Licht.",
        "Nachts färben die Augenlinse und der Glaskörper alle Lichtstrahlen automatisch grau.",
        "Der Sehnerv schaltet bei Dunkelheit auf ein Viertel der Zapfen um."
      ],
      correct: 0,
      explain: "Stäbchen (~120 Mio.) ermöglichen Dämmerungssehen in Graustufen; die ~6 Mio. Farb-Zapfen benötigen ausreichend helles Licht."
    });
    mixes.push({
      type: "quiz",
      badge: "👁️ Farbseh-Check (Rot-Grün)",
      title: "Rot-Grün-Schwäche im Bioblick verstehen",
      visualHtml: `
        <div class="cones-bonus-card is-rg">
          <div class="rg-compare">
            <div><span class="rg-dot" style="background:#ef4444;"></span><span class="rg-dot" style="background:#22c55e;"></span><small>Normales Zapfensehen</small></div>
            <div><span class="rg-dot" style="background:#a1882f;"></span><span class="rg-dot" style="background:#9a9136;"></span><small>Bei Rot-Grün-Schwäche</small></div>
          </div>
          <p>Welche Sinneszellen der Netzhaut arbeiten bei der häufigsten angeborenen Farbsehschwäche verändert?</p>
        </div>
      `,
      options: [
        "Stäbchen am Rand der Netzhaut",
        "Grün- oder Rot-Zapfen (häufig erblich auf dem X-Chromosom)",
        "Ausschließlich die Blinden-Fleck-Zellen am Sehnervaustritt"
      ],
      correct: 1,
      explain: "Bei einer Rot-Grün-Schwäche fehlt oder verändert ein Pigmentprotein der Grün- oder Rot-Zapfen."
    });
    return mixes;
  }

  function renderConesStartScreen() {
    const el = document.getElementById("arcade-cones");
    if (!el) return;
    const best = getBestScore("cones");

    el.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Farbsinn &amp; Netzhaut · Ideal fürs iPad</span>
          <h2>🎨 Zapfen-Mix: Rot-, Grün-, Blau-Zapfen &amp; Stäbchen</h2>
          <p class="section-lead">
            Unsere Netzhaut erzeugt Millionen Farben allein durch drei Zapfentypen. Reize Rot-, Grün- und Blau-Zapfen passend zur Zielfarbe — plus Stäbchen-Nachtmodus und Farbseh-Check!
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">🎨 8 Runden (6× Mix + 2× Netzhaut)</div>
            <div class="rule-pill">🔴🟢🔵 Drei Zapfentypen</div>
            <div class="rule-pill">🌙 Stäbchen-Bonus</div>
            <div class="rule-pill">🏆 Bester Rekord: <strong>${best} Punkte</strong></div>
          </div>
          <button class="btn btn-primary btn-lg" id="cones-start-btn" type="button">▶ Farben-Labor starten!</button>
        </div>
      </div>
    `;
    document.getElementById("cones-start-btn").addEventListener("click", startConesGame);
  }

  function startConesGame() {
    pauseAll();
    conesState = {
      running: true,
      step: 0,
      score: 0,
      combo: 1,
      exactCount: 0,
      startTimeMs: Date.now(),
      mix: [0, 0, 0],
      rounds: buildConesRoundList(),
      locked: false
    };
    playGameSound("tick");
    renderConesRound();
  }

  function renderConesRound() {
    const el = document.getElementById("arcade-cones");
    if (!el) return;
    const item = conesState.rounds[conesState.step];
    conesState.locked = false;

    const hudHtml = `
      <div class="arcade-hud">
        <div class="hud-pill">Runde <strong>${conesState.step + 1} / ${conesState.rounds.length}</strong></div>
        <div class="hud-pill">🏆 Punkte: <strong>${conesState.score}</strong></div>
        <div class="hud-pill">🔥 Kombo: <strong>×${conesState.combo}</strong></div>
        <div class="hud-pill">✓ Gelöst: <strong>${conesState.exactCount}</strong></div>
      </div>
    `;

    if (item.type === "mix") {
      const targetColor = rgbCss(item.data.target);
      const userColor = rgbCss(conesState.mix);
      const channels = [
        { idx: 0, label: "🔴 Rot-Zapfen (L-Zapfen)", tone: "red" },
        { idx: 1, label: "🟢 Grün-Zapfen (M-Zapfen)", tone: "green" },
        { idx: 2, label: "🔵 Blau-Zapfen (S-Zapfen)", tone: "blue" }
      ];

      const chHtml = channels.map(function (ch) {
        const cur = conesState.mix[ch.idx];
        return `
          <div class="cones-channel-row">
            <span class="cones-ch-label">${ch.label}</span>
            <div class="cones-step-btns">
              ${[0, 50, 100].map(function (val) {
                return `<button type="button" class="seg-btn ${cur === val ? "is-active" : ""}" data-cone-ch="${ch.idx}" data-cone-val="${val}">${val} %</button>`;
              }).join("")}
            </div>
          </div>
        `;
      }).join("");

      el.innerHTML = `
        <div class="card arcade-stage-card">
          ${hudHtml}
          <h3 class="arcade-question">Mische: ${item.data.icon} ${item.data.name}</h3>

          <div class="cones-swatch-row">
            <div class="cones-swatch-box">
              <div class="cones-swatch" style="background:${targetColor};"></div>
              <strong>Zielfarbe</strong>
            </div>
            <div class="cones-swatch-box">
              <div class="cones-swatch" id="cones-user-swatch" style="background:${userColor};"></div>
              <strong>Dein Mischlicht</strong>
            </div>
          </div>

          <div class="cones-channel-list">${chHtml}</div>

          <div class="quiz-actions" style="justify-content:center; margin-top: 14px;">
            <button type="button" class="btn btn-primary btn-lg" id="cones-check-btn">🎨 Mischung prüfen!</button>
          </div>
          <div class="arcade-feedback" id="cones-feedback"></div>
        </div>
      `;

      document.querySelectorAll("[data-cone-ch]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (conesState.locked) return;
          const ch = Number(btn.getAttribute("data-cone-ch"));
          const val = Number(btn.getAttribute("data-cone-val"));
          conesState.mix[ch] = val;
          playGameSound("tick");
          document.querySelectorAll(`[data-cone-ch="${ch}"]`).forEach(function (b) {
            b.classList.toggle("is-active", Number(b.getAttribute("data-cone-val")) === val);
          });
          const sw = document.getElementById("cones-user-swatch");
          if (sw) sw.style.background = rgbCss(conesState.mix);
        });
      });

      document.getElementById("cones-check-btn").addEventListener("click", function () {
        handleConesMixSubmit(item.data);
      });
    } else {
      const optsHtml = item.options.map(function (txt, idx) {
        return `<button type="button" class="arcade-option-btn" data-cones-quiz="${idx}">${txt}</button>`;
      }).join("");

      el.innerHTML = `
        <div class="card arcade-stage-card">
          ${hudHtml}
          <span class="exp-badge">${item.badge}</span>
          <h3 class="arcade-question" style="margin-top:8px;">${item.title}</h3>
          ${item.visualHtml}
          <div class="arcade-options-grid">${optsHtml}</div>
          <div class="arcade-feedback" id="cones-feedback"></div>
        </div>
      `;

      document.querySelectorAll("[data-cones-quiz]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          handleConesQuizSubmit(Number(btn.getAttribute("data-cones-quiz")), item);
        });
      });
    }
  }

  function handleConesMixSubmit(recipe) {
    if (!conesState.running || conesState.locked) return;
    conesState.locked = true;
    const t = recipe.target;
    const m = conesState.mix;
    const totalDiff = Math.abs(t[0] - m[0]) + Math.abs(t[1] - m[1]) + Math.abs(t[2] - m[2]);
    const fb = document.getElementById("cones-feedback");

    if (totalDiff === 0) {
      const gained = 150 * conesState.combo;
      conesState.score += gained;
      conesState.exactCount += 1;
      conesState.combo = Math.min(3, conesState.combo + 1);
      playGameSound("combo");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>🎨 Exakte Zapfen-Mischung (+${gained} Pkt.)!</strong> ${recipe.explain}</div>`;
    } else if (totalDiff <= 50) {
      conesState.score += 80;
      conesState.exactCount += 1;
      conesState.combo = 1;
      playGameSound("correct");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>✓ Fast exakt (+80 Pkt.)!</strong> Optimal wären ${t[0]} % Rot · ${t[1]} % Grün · ${t[2]} % Blau. ${recipe.explain}</div>`;
    } else {
      conesState.combo = 1;
      playGameSound("wrong");
      if (fb) fb.innerHTML = `<div class="quiz-feedback wrong"><strong>✗ Andere Zapfen-Erregung:</strong> Richtig ist ${t[0]} % Rot · ${t[1]} % Grün · ${t[2]} % Blau. ${recipe.explain}</div>`;
    }

    scheduleTimeout(advanceConesStep, 1250);
  }

  function handleConesQuizSubmit(idx, item) {
    if (!conesState.running || conesState.locked) return;
    conesState.locked = true;
    const fb = document.getElementById("cones-feedback");

    document.querySelectorAll("[data-cones-quiz]").forEach(function (b) {
      b.disabled = true;
      const bi = Number(b.getAttribute("data-cones-quiz"));
      if (bi === item.correct) b.classList.add("is-correct");
      else if (bi === idx) b.classList.add("is-wrong");
    });

    if (idx === item.correct) {
      const gained = 140 * conesState.combo;
      conesState.score += gained;
      conesState.exactCount += 1;
      conesState.combo = Math.min(3, conesState.combo + 1);
      playGameSound("correct");
      if (fb) fb.innerHTML = `<div class="quiz-feedback correct"><strong>✓ Biologisch exakt (+${gained} Pkt.)!</strong> ${item.explain}</div>`;
    } else {
      conesState.combo = 1;
      playGameSound("wrong");
      if (fb) fb.innerHTML = `<div class="quiz-feedback wrong"><strong>✗ Knapp daneben:</strong> ${item.explain}</div>`;
    }

    scheduleTimeout(advanceConesStep, 1300);
  }

  function advanceConesStep() {
    if (!conesState.running) return;
    conesState.step += 1;
    conesState.mix = [0, 0, 0];
    if (conesState.step >= conesState.rounds.length) {
      finishConesGame();
    } else {
      renderConesRound();
    }
  }

  function finishConesGame() {
    pauseAll();
    const el = document.getElementById("arcade-cones");
    if (!el) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - conesState.startTimeMs) / 1000));

    let xpEarned = 0;
    let hs = { rank: null, isNewRecord: false };
    if (window.OpticLab.Game) {
      hs = window.OpticLab.Game.recordHighscore(
        "cones",
        conesState.score,
        `${conesState.exactCount}/8 gelöst`,
        elapsedSec
      );
      if (window.OpticLab.Game.addXP(35, "cones_played")) xpEarned += 35;
      if (conesState.score >= 750 && window.OpticLab.Game.addXP(30, "cones_ace")) xpEarned += 30;
    }

    el.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${conesState.score}</strong>
          <span>Punkte</span>
        </div>
        <h2>${hs.isNewRecord ? "🏆 Neuer Zapfen-Mix-Rekord!" : "Farben-Labor abgeschlossen!"}</h2>
        <p class="section-lead" style="margin: 8px auto 16px;">
          Du hast <strong>${conesState.exactCount} von 8</strong> Farb- und Netzhaut-Runden in ${elapsedSec} s gemeistert.
        </p>
        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">🎨 Gelöst: <strong>${conesState.exactCount} / 8</strong></div>
          <div class="rule-pill">⏱️ Zeit: <strong>${elapsedSec} s</strong></div>
          <div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>
          ${hs.rank ? `<div class="rule-pill">🏅 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>
        <button class="btn btn-primary btn-lg" id="cones-replay-btn" type="button">Neue Farbmischung starten</button>
      </div>
    `;
    document.getElementById("cones-replay-btn").addEventListener("click", startConesGame);
  }

  function renderStartScreens() {
    if (!sniperState.running) renderSniperStartScreen();
    if (!pupilState.running) renderPupilStartScreen();
    if (!conesState.running) renderConesStartScreen();
  }

  function reloadForUser() {
    pauseAll();
    renderSniperStartScreen();
    renderPupilStartScreen();
    renderConesStartScreen();
  }

  function init() {
    renderStartScreens();
  }

  return {
    init: init,
    pauseAll: pauseAll,
    reloadForUser: reloadForUser,
    renderStartScreens: renderStartScreens
  };
})();
