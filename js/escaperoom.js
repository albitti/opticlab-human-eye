/* ==========================================================================
   SehLabor — Escape Room: „Sinnes-Alarm: Rettet Auge & Ohr!“
   Biologie Klasse 8 Gymnasium Sachsen · Schwerpunkt Smartphones, Kopfhörer
   & weitere jugendtypische Gefahren für Auge und Ohr (iPad-optimiert)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.EscapeRoom = (function () {
  const TARGET_CODE = "26485";

  function escapeStorageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_escape_progress_v1__" + uid;
  }

  let savedEscapeProgress = { stationsSolved: 0, completed: false };

  function loadEscapeProgress() {
    savedEscapeProgress = { stationsSolved: 0, completed: false };
    try {
      const rawEsc = localStorage.getItem(escapeStorageKey());
      if (rawEsc) {
        const parsedEsc = JSON.parse(rawEsc);
        if (parsedEsc && typeof parsedEsc === "object") {
          savedEscapeProgress = Object.assign(savedEscapeProgress, parsedEsc);
        }
      }
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function persistEscapeProgress() {
    try {
      localStorage.setItem(escapeStorageKey(), JSON.stringify(savedEscapeProgress));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  loadEscapeProgress();

  const S1_OPTIONS = [
    {
      id: "r1",
      text: "20-20-20-Regel anwenden (alle 20 Min. für 20 Sek. in mind. 6 m Ferne blicken)",
      correct: true,
      why: "Entspannt den Ziliarmuskel und verhindert eine Verkrampfung beim Nahsehen."
    },
    {
      id: "r2",
      text: "Im dunklen Zimmer besonders nah (ca. 10 cm Abstand) auf dem Handy lesen",
      correct: false,
      why: "Falsch! Zu geringer Abstand zwingt den Ziliarmuskel in Daueranspannung; zudem sinkt die Blinzelfrequenz (trockene Augen)."
    },
    {
      id: "r3",
      text: "Täglich mindestens 2 Stunden bei Tageslicht draußen verbringen",
      correct: true,
      why: "Natürliches Tageslicht hemmt ein übermäßiges Längenwachstum des Augapfels und beugt Kurzsichtigkeit (Myopie) vor."
    },
    {
      id: "r4",
      text: "Stundenlang ohne Pause mit vollem Display-Kontrast durch Videos wischen",
      correct: false,
      why: "Falsch! Dauerstarren ohne Pausen lässt den Tränenfilm aufreißen und überlastet die Augenmuskulatur."
    },
    {
      id: "r5",
      text: "Abends Blaulichtfilter nutzen bzw. Smartphone 1 Std. vor dem Schlafen weglegen",
      correct: true,
      why: "Hoher Blaulichtanteil signalisiert dem Gehirn ‚Tag‘ und hemmt die Ausschüttung des Schlafhormons Melatonin."
    }
  ];

  const S3_MYTHS = [
    {
      id: "m1",
      statement: "„Eine billige, sehr dunkle Sonnenbrille ohne UV-400-Schutz schützt besser als gar keine Brille.“",
      answer: "myth",
      explain: "Gefährlicher Irrtum! Hinter dunklem Glas weitet sich deine Pupille – ohne UV-400-Filter dringt dann sogar NOCH MEHR energiereiche UV-Strahlung auf Augenlinse und Netzhaut!"
    },
    {
      id: "m2",
      statement: "„Ein Laserpointer-Strahl ins Auge kann durch die Sammellinsen-Wirkung sofort den Gelben Fleck verbrennen.“",
      answer: "true",
      explain: "Stimmt! Hornhaut und Augenlinse bündeln den Strahl wie ein Brennglas direkt auf die empfindlichen Zapfen – es drohen bleibende Blindflecken."
    },
    {
      id: "m3",
      statement: "„Kontaktlinsen darf man unterwegs im Notfall kurz mit Leitungswasser oder Speichel abspülen.“",
      answer: "myth",
      explain: "Gefährlicher Irrtum! In Leitungswasser und Speichel leben Bakterien und Amöben, die schmerzhafte Hornhautentzündungen verursachen können. Nur sterile Lösung nutzen!"
    },
    {
      id: "m4",
      statement: "„Bei Chemie-Versuchen und an Silvester schützt eine Schutzbrille vor Verätzungen und Funkenflug.“",
      answer: "true",
      explain: "Stimmt! Verätzungen der Hornhaut oder Fremdkörper durch Feuerwerk zählen zu den häufigsten schweren Augenverletzungen bei Jugendlichen."
    }
  ];

  const EAR_PATH = [
    { id: "pinna",    name: "Ohrmuschel & Gehörgang",     hint: "Schallwellen einfangen & leiten" },
    { id: "eardrum",  name: "Trommelfell",                hint: "Wird in Schwingung versetzt" },
    { id: "ossicles", name: "Gehörknöchelchen",           hint: "Hammer, Amboss, Steigbügel verstärken" },
    { id: "cochlea",  name: "Hörschnecke (Cochlea)",      hint: "Haarsinneszellen erzeugen Impulse" },
    { id: "nerve",    name: "Hörnerv",                    hint: "Leitet elektrische Signale weiter" },
    { id: "brain",    name: "Gehirn (Hörzentrum)",        hint: "Bewusste Wahrnehmung von Schall" }
  ];

  const S2_Q1_OPTIONS = [
    { id: "rods", text: "Stäbchen und Zapfen", correct: false },
    { id: "hair", text: "Haarsinneszellen", correct: true },
    { id: "ossicles", text: "Gehörknöchelchen", correct: false },
    { id: "ligaments", text: "Linsenbänder", correct: false }
  ];

  const S2_Q2_OPTIONS = [
    { id: "safe60", text: "Max. 60 % Lautstärke und max. 60 Minuten am Stück (danach Pause)", correct: true },
    { id: "loud100", text: "Mindestens 60 Minuten pro Tag auf 100 % Lautstärke hören", correct: false },
    { id: "age60", text: "Erst ab 60 Jahren auf die Lautstärke achten", correct: false },
    { id: "oneear", text: "Nur auf einem Ohr (60 %) Musik abspielen", correct: false }
  ];

  const S4_TRAFFIC_OPTIONS = [
    { id: "block", text: "Sie blockieren wichtige Warnsignale (Klingel, Martinshorn, E-Autos &amp; Straßenbahn) – unbedingt absetzen!", correct: true },
    { id: "fovea", text: "Sie verstärken automatisch die Sehschärfe im Gelben Fleck.", correct: false },
    { id: "uv", text: "Sie erzeugen gefährliche UV-Strahlen im Gehörgang.", correct: false },
    { id: "scooter", text: "Sie sind auf E-Scootern Pflicht, damit man den Fahrtwind nicht hört.", correct: false }
  ];

  const S5_Q_OPTIONS = [
    { id: "db35", text: "Ab 35 dB (Einerziffer 5) – Flüstern", correct: false },
    { id: "db85", text: "Ab 85 dB (Einerziffer 5) – Dauerlärm", correct: true },
    { id: "db50", text: "Ab 50 dB (Einerziffer 0) – Gespräch", correct: false },
    { id: "db15", text: "Ab 15 dB (Einerziffer 5) – Atmen", correct: false }
  ];

  let state = {
    started: false,
    finished: false,
    station: 1, // 1..5
    digits: [null, null, null, null, null],
    mistakes: 0,
    hintsUsed: 0,
    hintVisible: false,
    startTimeMs: 0,
    elapsedSec: 0,
    timerId: null,
    // Station-spezifischer Zustand
    s1Options: [],
    s1Selected: {},
    s1Feedback: "",
    s1Solved: false,
    s2Db: 85,
    s2Q1Opts: [],
    s2Q2Opts: [],
    s2Q1: null,
    s2Q2: null,
    s2Feedback: "",
    s3Myths: [],
    s3Answers: {},
    s3Feedback: "",
    s4OrderIdx: 0,
    s4Tiles: [],
    s4TrafficOpts: [],
    s4TrafficChoice: null,
    s4Feedback: "",
    s5QOpts: [],
    s5Choice: null,
    s5DigitSolved: false,
    s5DigitFeedback: "",
    s5KeypadInput: "",
    s5LockFeedback: "",
    lastResult: null
  };

  function init() {
    render();
  }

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

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startMission() {
    stopTimer();
    state = {
      started: true,
      finished: false,
      station: 1,
      digits: [null, null, null, null, null],
      mistakes: 0,
      hintsUsed: 0,
      hintVisible: false,
      startTimeMs: Date.now(),
      elapsedSec: 0,
      timerId: null,
      s1Options: shuffle(S1_OPTIONS),
      s1Selected: {},
      s1Feedback: "",
      s1Solved: false,
      s2Db: 85,
      s2Q1Opts: shuffle(S2_Q1_OPTIONS),
      s2Q2Opts: shuffle(S2_Q2_OPTIONS),
      s2Q1: null,
      s2Q2: null,
      s2Feedback: "",
      s3Myths: shuffle(S3_MYTHS),
      s3Answers: {},
      s3Feedback: "",
      s4OrderIdx: 0,
      s4Tiles: shuffle(EAR_PATH),
      s4TrafficOpts: shuffle(S4_TRAFFIC_OPTIONS),
      s4TrafficChoice: null,
      s4Feedback: "",
      s5QOpts: shuffle(S5_Q_OPTIONS),
      s5Choice: null,
      s5DigitSolved: false,
      s5DigitFeedback: "",
      s5KeypadInput: "",
      s5LockFeedback: "",
      lastResult: null
    };

    if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");

    state.timerId = setInterval(function () {
      if (!state.started || state.finished) {
        stopTimer();
        return;
      }
      state.elapsedSec = Math.floor((Date.now() - state.startTimeMs) / 1000);
      const timerEl = document.getElementById("escape-timer-val");
      if (timerEl) timerEl.textContent = formatTime(state.elapsedSec);
    }, 1000);

    render();
  }

  function recordMistake() {
    state.mistakes += 1;
    if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
    const errEl = document.getElementById("escape-err-val");
    if (errEl) errEl.textContent = state.mistakes;
  }

  function unlockDigit(idx, digit) {
    state.digits[idx] = digit;
    const solvedCount = state.digits.filter(function (d) { return d !== null; }).length;
    if (solvedCount > savedEscapeProgress.stationsSolved) {
      savedEscapeProgress.stationsSolved = solvedCount;
      persistEscapeProgress();
    }
    if (window.OpticLab.Game) {
      window.OpticLab.Game.playSound("combo");
      window.OpticLab.Game.addXP(20, `escape_station_${idx + 1}`);
    }
    if (window.OpticLab.updateProgressUI) {
      window.OpticLab.updateProgressUI();
    }
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }
  }

  function goToStation(num) {
    state.station = num;
    state.hintVisible = false;
    render();
  }

  function getStationHint(station) {
    const hints = {
      1: "Tipp (Smartphones): Achte auf alles, was den Ziliarmuskel entlastet (Ferne/Tageslicht) und abends vor Blaulicht schützt. Dunkelheit + 10 cm Abstand schaden dagegen stark!",
      2: "Tipp (Kopfhörer): In der Hörschnecke sitzen feine Haarsinneszellen. Für Kopfhörer empfiehlt die WHO die 60/60-Regel (max. 60 % Lautstärke, max. 60 Minuten am Stück).",
      3: "Tipp (Auge): Hinter dunklem Glas ohne UV-400 weitet sich die Pupille – UV-Strahlen treffen dann ungebremst die Netzhaut. Leitungswasser enthält gefährliche Keime für Kontaktlinsen.",
      4: "Tipp (Schallweg): Der Schall wandert von außen nach innen: Ohrmuschel/Gehörgang → Trommelfell → Gehörknöchelchen → Hörschnecke → Hörnerv → Gehirn.",
      5: "Tipp (Schloss): Ab 85 dB schädigt Dauerlärm das Gehör – die Einerziffer ist 5! Gib anschließend alle 5 gesammelten Ziffern nacheinander ins Tastenfeld ein."
    };
    return hints[station] || "";
  }

  function render() {
    const root = document.getElementById("escape-room-root");
    if (!root) return;

    if (!state.started) {
      renderIntro(root);
      return;
    }

    if (state.finished) {
      renderVictory(root);
      return;
    }

    const codeSlotsHtml = state.digits.map(function (d, idx) {
      const filled = d !== null;
      return `<div class="code-digit ${filled ? "is-unlocked" : ""}" aria-label="Ziffer ${idx + 1}">${filled ? d : "?"}</div>`;
    }).join("");

    let stationHtml = "";
    if (state.station === 1) stationHtml = renderStation1();
    else if (state.station === 2) stationHtml = renderStation2();
    else if (state.station === 3) stationHtml = renderStation3();
    else if (state.station === 4) stationHtml = renderStation4();
    else stationHtml = renderStation5();

    root.innerHTML = `
      <div class="escape-shell">
        <div class="card escape-hud">
          <div class="escape-hud-stats">
            <span class="hud-pill">Station: <strong>${state.station} / 5</strong></span>
            <span class="hud-pill">⏱️ <strong id="escape-timer-val" class="mono-readout">${formatTime(state.elapsedSec)}</strong></span>
            <span class="hud-pill">❌ Fehler: <strong id="escape-err-val">${state.mistakes}</strong></span>
            <button class="btn btn-ghost btn-sm" id="escape-restart-btn">Neu starten</button>
          </div>
          <div class="escape-code-bar">
            <span class="code-label">Notfall-Code:</span>
            <div class="code-slots">${codeSlotsHtml}</div>
          </div>
        </div>

        <div class="card escape-station-card">
          <div class="escape-hint-row">
            <button class="btn btn-secondary btn-sm" id="escape-hint-btn" ${state.hintVisible ? "disabled" : ""}>
              💡 Bio-Hinweis anzeigen (-40 Punkte)
            </button>
          </div>
          ${state.hintVisible ? `<div class="callout callout-science" style="margin-bottom:14px;">${getStationHint(state.station)}</div>` : ""}
          ${stationHtml}
        </div>
      </div>
    `;

    bindCommonEvents();
    bindStationEvents();
  }

  function renderIntro(root) {
    root.innerHTML = `
      <div class="card arcade-stage-card">
        <div class="arcade-intro">
          <span class="eyebrow">Biologie Klasse 8 · Gymnasium Sachsen · Schutz der Sinnesorgane</span>
          <h2>🚨 Sinnes-Alarm: Rettet Auge &amp; Ohr!</h2>
          <p class="section-lead">
            <strong>Die Mission:</strong> Im Biologie-Fachraum hat ein Fehlalarm das Notfall-Schloss verriegelt! Um den <strong>5-stelligen Befreiungs-Code</strong> zu knacken, müsst ihr 5 knifflige Stationen zum Schutz von Auge und Ohr lösen – mit Fokus auf <strong>Smartphones, Kopfhörer, Lärm, Laserpointer &amp; Verkehr</strong>.
          </p>
          <div class="arcade-rules-row">
            <div class="rule-pill">📱 Smartphone &amp; Kurzsichtigkeit</div>
            <div class="rule-pill">🎧 Kopfhörer &amp; 85-dB-Grenze</div>
            <div class="rule-pill">☀️ Laserpointer &amp; UV-400</div>
            <div class="rule-pill">👂 Schallweg &amp; E-Scooter-Gefahr</div>
          </div>
          <div class="callout callout-info" style="text-align:left; max-width: 680px;">
            <strong>So funktioniert's auf dem iPad &amp; PC:</strong> Jede gelöste Station enthüllt eine Ziffer des geheimen Codes. Am Ende öffnet ihr das Notfall-Zahlenschloss – eure Zeit und Punkte landen direkt in der <strong>Online-Bestenliste</strong>!
          </div>
          <button class="btn btn-primary btn-lg" id="escape-start-btn">▶ Escape Room starten!</button>
        </div>
      </div>
    `;
    document.getElementById("escape-start-btn").addEventListener("click", startMission);
  }

  /* ---------------- STATION 1: SMARTPHONE & AUGE ---------------- */
  function renderStation1() {
    const s1Opts = state.s1Options.length > 0 ? state.s1Options : S1_OPTIONS;
    const listHtml = s1Opts.map(function (opt) {
      const selected = !!state.s1Selected[opt.id];
      return `
        <button class="choice-check-card ${selected ? "is-checked" : ""}" data-s1-opt="${opt.id}" ${state.s1Solved ? "disabled" : ""}>
          <span class="check-box" aria-hidden="true">${selected ? "✓" : ""}</span>
          <span>${opt.text}</span>
        </button>
      `;
    }).join("");

    return `
      <span class="exp-badge">Station 1 von 5 · Smartphone, Kurzsichtigkeit &amp; Blaulicht</span>
      <h2>📱 Die Smartphone-Falle entschärfen</h2>
      <p class="section-lead" style="margin-bottom: 14px;">
        Jugendliche schauen täglich mehrere Stunden aus kurzer Entfernung aufs Smartphone. Dadurch wächst bei vielen der Augapfel zu stark in die Länge (<strong>Kurzsichtigkeit / Schulmyopie</strong>).
        <strong>Wähle genau die 3 biologisch sinnvollen Schutzregeln aus!</strong>
      </p>

      <div class="choice-check-grid">${listHtml}</div>

      ${state.s1Feedback ? `<div style="margin-top:14px;">${state.s1Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${state.s1Solved
          ? `<button class="btn btn-primary btn-lg" id="s1-next-btn">Code-Ziffer 2 sichern &amp; weiter zu Station 2 →</button>`
          : `<button class="btn btn-primary" id="s1-check-btn">Auswahl überprüfen</button>`}
      </div>
    `;
  }

  /* ---------------- STATION 2: KOPFHÖRER & DEZIBEL ---------------- */
  function getDbInfo(db) {
    if (db < 70) {
      return {
        color: "#059669",
        zone: "Sicherer Bereich (< 70 dB)",
        example: db <= 40 ? "Flüstern / ruhiges Schlafzimmer (ca. 30–40 dB)" : "Normales Gespräch / leises Klassenzimmer (ca. 55–65 dB)"
      };
    }
    if (db < 85) {
      return {
        color: "#d97706",
        zone: "Achtung – hohe Belastung (70–84 dB)",
        example: "Starker Straßenverkehr / Pausenhof / Haartrockner (ca. 75–84 dB)"
      };
    }
    if (db < 120) {
      return {
        color: "#dc2626",
        zone: "⚠️ GEFAHR für Haarsinneszellen (ab 85 dB!)",
        example: db < 100
          ? "60/60-Limit überschritten! Dauerlärm ab 85 dB zerstört Haarsinneszellen."
          : "Voll aufgedrehte In-Ear-Kopfhörer (ca. 100–105 dB) oder Konzert (110+ dB)!"
      };
    }
    return {
      color: "#991b1b",
      zone: "🚨 SCHMERZGRENZE · Akutes Knalltrauma (ab 120 dB)",
      example: "Silvesterböller oder Düsenjet (120–140 dB) – sofortiger Gehörschaden möglich!"
    };
  }

  function renderStation2() {
    const info = getDbInfo(state.s2Db);
    const pct = Math.round(((state.s2Db - 30) / (140 - 30)) * 100);

    const q1Opts = state.s2Q1Opts.length > 0 ? state.s2Q1Opts : S2_Q1_OPTIONS;
    const q2Opts = state.s2Q2Opts.length > 0 ? state.s2Q2Opts : S2_Q2_OPTIONS;
    const q1Solved = state.s2Q1 === "hair";
    const q2Solved = state.s2Q2 === "safe60";

    const q1Html = q1Opts.map(function (opt) {
      const cls = state.s2Q1 === opt.id ? (opt.correct ? "is-correct" : "is-wrong") : "";
      return `<button class="arcade-option-btn ${cls}" data-s2-q1="${opt.id}" ${q1Solved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const q2Html = q2Opts.map(function (opt) {
      const cls = state.s2Q2 === opt.id ? (opt.correct ? "is-correct" : "is-wrong") : "";
      return `<button class="arcade-option-btn ${cls}" data-s2-q2="${opt.id}" ${q2Solved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const bothSolved = q1Solved && q2Solved;

    return `
      <span class="exp-badge">Station 2 von 5 · Kopfhörer, Lautstärke &amp; Lärmschäden</span>
      <h2>🎧 Kopfhörer-Alarm &amp; Dezibel-Labor</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Untersuche mit dem Lautstärke-Regler, ab welchem Schalldruckpegel (in Dezibel, dB) bleibende Schäden im Innenohr entstehen, und löse beide Sicherheitsfragen.
      </p>

      <div class="db-meter-card">
        <div class="db-top">
          <strong>Schalldruckpegel testen: <span id="s2-db-val" class="mono-readout">${state.s2Db} dB</span></strong>
          <span class="status-pill" id="s2-db-zone" style="background:${info.color}; color:#fff;">${info.zone}</span>
        </div>
        <div class="db-bar-track">
          <div class="db-bar-fill" id="s2-db-bar" style="width:${pct}%; background:${info.color};"></div>
        </div>
        <input type="range" id="s2-db-slider" min="30" max="140" value="${state.s2Db}" />
        <div class="slider-ticks">
          <span>30 dB (Flüstern)</span>
          <span>85 dB (Lärmgrenze!)</span>
          <span>105 dB (In-Ear 100 %)</span>
          <span>140 dB (Böller)</span>
        </div>
        <p class="db-example" id="s2-db-example">📢 Beispiel: ${info.example}</p>
      </div>

      <div class="station-q-block">
        <h3>Frage 2A: Welche empfindlichen Sinneszellen in der Hörschnecke knicken bei Dauerlärm ab 85 dB ab und wachsen NIE wieder nach?</h3>
        <div class="arcade-options-grid">${q1Html}</div>
      </div>

      <div class="station-q-block">
        <h3>Frage 2B: Wie schützt die berühmte „60/60-Regel“ vor Kopfhörer-Schäden?</h3>
        <div class="arcade-options-grid">${q2Html}</div>
      </div>

      ${state.s2Feedback ? `<div style="margin-top:12px;">${state.s2Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${bothSolved
          ? `<button class="btn btn-primary btn-lg" id="s2-next-btn">Code-Ziffer 6 sichern &amp; weiter zu Station 3 →</button>`
          : `<span class="muted-note">Beantworte Frage 2A und 2B richtig, um Ziffer 6 freizuschalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 3: LASER, UV-400 & AUGENSCHUTZ ---------------- */
  function renderStation3() {
    const myths = state.s3Myths.length > 0 ? state.s3Myths : S3_MYTHS;
    const rowsHtml = myths.map(function (m, idx) {
      const chosen = state.s3Answers[m.id];
      const isRight = chosen === m.answer;
      return `
        <div class="myth-row ${chosen ? (isRight ? "is-right" : "is-wrong") : ""}">
          <div class="myth-text">
            <strong>Aussage ${idx + 1}:</strong> ${m.statement}
            ${chosen ? `<p class="myth-explain">${m.explain}</p>` : ""}
          </div>
          <div class="myth-btns">
            <button class="seg-btn ${chosen === "true" ? "is-active" : ""}" data-s3-id="${m.id}" data-s3-val="true">✓ Stimmt</button>
            <button class="seg-btn ${chosen === "myth" ? "is-active" : ""}" data-s3-id="${m.id}" data-s3-val="myth">✗ Gefährlicher Irrtum!</button>
          </div>
        </div>
      `;
    }).join("");

    const allSolved = S3_MYTHS.every(function (m) {
      return state.s3Answers[m.id] === m.answer;
    });

    return `
      <span class="exp-badge">Station 3 von 5 · Laserpointer, UV-Strahlung &amp; Alltag</span>
      <h2>☀️ Alltagsgefahren &amp; Mythen-Detektor</h2>
      <p class="section-lead" style="margin-bottom: 14px;">
        Stimme zu oder entlarve den gefährlichen Irrtum! Ordne alle 4 typischen Aussagen rund um Sonnenbrillen, Laserpointer, Kontaktlinsen und Chemie-Experimente richtig ein.
      </p>

      <div class="myth-list">${rowsHtml}</div>

      ${state.s3Feedback ? `<div style="margin-top:12px;">${state.s3Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${allSolved
          ? `<button class="btn btn-primary btn-lg" id="s3-next-btn">Code-Ziffer 4 sichern (UV-400) &amp; weiter zu Station 4 →</button>`
          : `<span class="muted-note">Kläre alle 4 Aussagen richtig auf, um Ziffer 4 zu erhalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 4: SCHALLWEG & STRASSENVERKEHR ---------------- */
  function renderStation4() {
    const slotsHtml = EAR_PATH.map(function (st, idx) {
      const filled = idx < state.s4OrderIdx;
      const current = idx === state.s4OrderIdx;
      return `
        <div class="lightpath-slot ${filled ? "is-filled" : ""} ${current ? "is-current" : ""}">
          <span class="slot-num">${idx + 1}</span>
          <span class="slot-label">${filled ? st.name : (current ? "Nächste Station antippen..." : "—")}</span>
        </div>
      `;
    }).join("");

    const placedIds = EAR_PATH.slice(0, state.s4OrderIdx).map(function (s) { return s.id; });
    const tilesHtml = state.s4Tiles.map(function (t) {
      const used = placedIds.indexOf(t.id) !== -1;
      return `
        <button class="light-tile ${used ? "is-used" : ""}" data-s4-tile="${t.id}" ${used ? "disabled" : ""}>
          <strong>${t.name}</strong>
          <span>${t.hint}</span>
        </button>
      `;
    }).join("");

    const trafficOpts = state.s4TrafficOpts.length > 0 ? state.s4TrafficOpts : S4_TRAFFIC_OPTIONS;
    const trafficSolved = state.s4TrafficChoice === "block";
    const trafficHtml = trafficOpts.map(function (opt) {
      const cls = state.s4TrafficChoice === opt.id ? (opt.correct ? "is-correct" : "is-wrong") : "";
      return `<button class="arcade-option-btn ${cls}" data-s4-traffic="${opt.id}" ${trafficSolved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const pathDone = state.s4OrderIdx >= EAR_PATH.length;
    const allDone = pathDone && trafficSolved;

    return `
      <span class="exp-badge">Station 4 von 5 · Schallweg im Ohr &amp; Straßenverkehr</span>
      <h2>👂 Schallweg-Schloss &amp; Kopfhörer im Verkehr</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Bringe zuerst alle 6 Stationen des Schalls durch Antippen in die richtige Reihenfolge und beantworte danach die Verkehrssicherheits-Frage.
      </p>

      <h3 style="margin-bottom: 8px;">Teil A: Weg der Schallwellen bis ins Gehirn (${state.s4OrderIdx} / ${EAR_PATH.length})</h3>
      <div class="lightpath-slots" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 10px;">${slotsHtml}</div>
      <div class="lightpath-bank" style="grid-template-columns: repeat(3, 1fr);">${tilesHtml}</div>

      <div class="station-q-block" style="margin-top: 18px;">
        <h3>Teil B: Warum sind „Noise-Cancelling“-Kopfhörer (aktive Geräuschunterdrückung) auf dem Fahrrad oder E-Scooter lebensgefährlich?</h3>
        <div class="arcade-options-grid">${trafficHtml}</div>
      </div>

      ${state.s4Feedback ? `<div style="margin-top:12px;">${state.s4Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${allDone
          ? `<button class="btn btn-primary btn-lg" id="s4-next-btn">Code-Ziffer 8 sichern &amp; zum End-Schloss →</button>`
          : `<span class="muted-note">Löse Teil A (Schallweg) und Teil B (Verkehr), um Ziffer 8 zu erhalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 5: NOTFALL-ZAHLENSCHLOSS ---------------- */
  function renderStation5() {
    const qOpts = state.s5QOpts.length > 0 ? state.s5QOpts : S5_Q_OPTIONS;
    const qHtml = qOpts.map(function (opt) {
      const cls = state.s5DigitSolved && opt.correct
        ? "is-correct"
        : (state.s5Choice === opt.id && !opt.correct ? "is-wrong" : "");
      return `<button class="arcade-option-btn ${cls}" data-s5-q="${opt.id}" ${state.s5DigitSolved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const enteredArr = state.s5KeypadInput.split("");
    const keypadDisplay = [0, 1, 2, 3, 4].map(function (i) {
      const ch = enteredArr[i];
      return `<div class="code-digit ${ch ? "is-entered" : ""}">${ch || "•"}</div>`;
    }).join("");

    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "🔓"];
    const keysHtml = digits.map(function (k) {
      const action = k === "⌫" ? "back" : k === "🔓" ? "submit" : k;
      const extraClass = k === "🔓" ? "is-submit" : (k === "⌫" ? "is-clear" : "");
      return `<button class="keypad-btn ${extraClass}" data-key="${action}">${k}</button>`;
    }).join("");

    return `
      <span class="exp-badge">Station 5 von 5 · Das Notfall-Zahlenschloss</span>
      <h2>🔐 Finale: Letzte Ziffer finden &amp; Tür entriegeln!</h2>

      <div class="station-q-block">
        <h3>Letzte Frage für Ziffer 5: Ab welchem Schallpegel drohen bei regelmäßiger Beschallung bleibende Schäden an den Haarsinneszellen?</h3>
        <div class="arcade-options-grid">${qHtml}</div>
        ${state.s5DigitFeedback ? `<div style="margin-top:10px;">${state.s5DigitFeedback}</div>` : ""}
      </div>

      <div class="keypad-wrapper">
        <p class="section-lead" style="margin-bottom: 10px; text-align:center;">
          Gib deinen gesammelten 5-stelligen Notfall-Code über die Tastatur ein (Tipp oben in der Leiste!):
        </p>
        <div class="code-slots" style="justify-content:center; margin-bottom: 14px;">${keypadDisplay}</div>
        <div class="keypad-grid">${keysHtml}</div>
        ${state.s5LockFeedback ? `<div style="margin-top:12px;">${state.s5LockFeedback}</div>` : ""}
      </div>
    `;
  }

  /* ---------------- SIEG & MERKBLATT ---------------- */
  function completeEscapeRoom() {
    stopTimer();
    state.finished = true;
    state.elapsedSec = Math.max(1, Math.floor((Date.now() - state.startTimeMs) / 1000));

    const speedBonus = Math.max(0, 600 - state.elapsedSec);
    const points = Math.max(
      250,
      Math.round(1500 + speedBonus - state.mistakes * 60 - state.hintsUsed * 40)
    );
    const timeStr = formatTime(state.elapsedSec);
    savedEscapeProgress.stationsSolved = 5;
    savedEscapeProgress.completed = true;
    persistEscapeProgress();

    let hs = null;
    if (window.OpticLab.Game) {
      hs = window.OpticLab.Game.recordHighscore(
        "escape",
        points,
        `${timeStr} · ${state.mistakes} Fehler`,
        state.elapsedSec
      );
      window.OpticLab.Game.addXP(120, "escape_clear");
      window.OpticLab.Game.unlockBadge("escape_hero");
      window.OpticLab.Game.playSound("fanfare");
      window.OpticLab.Game.launchConfetti();
    }
    if (window.OpticLab.updateProgressUI) {
      window.OpticLab.updateProgressUI();
    }
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.scheduleSync) {
      window.OpticLab.Lobby.scheduleSync();
    }

    state.lastResult = { points: points, timeStr: timeStr, hs: hs };
    render();
  }

  function renderVictory(root) {
    const r = state.lastResult || { points: 1000, timeStr: "00:00", hs: null };
    root.innerHTML = `
      <div class="card arcade-stage-card quiz-summary">
        <div class="score-circle">
          <strong>${r.points}</strong>
          <span>Punkte</span>
        </div>
        <h2>🎉 Entkommen! Auge &amp; Ohr sind geschützt!</h2>
        <p class="section-lead" style="margin: 8px auto 14px;">
          Du hast den Notfall-Code <strong>2-6-4-8-5</strong> geknackt und den Biologie-Fachraum in <strong>${r.timeStr}</strong> geöffnet!
        </p>

        <div class="arcade-rules-row" style="justify-content:center;">
          <div class="rule-pill">⏱️ Zeit: <strong>${r.timeStr}</strong></div>
          <div class="rule-pill">❌ Fehler: <strong>${state.mistakes}</strong></div>
          <div class="rule-pill">💡 Hinweise: <strong>${state.hintsUsed}</strong></div>
          ${r.hs && r.hs.rank ? `<div class="rule-pill">🏆 Bestenliste: <strong>Platz ${r.hs.rank}</strong></div>` : ""}
        </div>

        <div class="protection-checklist">
          <h3>📋 Dein Merkblatt: Schutz von Auge &amp; Ohr (Klasse 8)</h3>
          <ul>
            <li><strong>Smartphones:</strong> 20-20-20-Regel einhalten, mind. 30–40 cm Abstand halten, täglich 2 Std. Tageslicht draußen verbringen &amp; abends Blaulicht meiden.</li>
            <li><strong>Kopfhörer:</strong> 60/60-Regel (max. 60 % Lautstärke, max. 60 Min. am Stück) – ab <strong>85 dB</strong> drohen irreparable Schäden an den Haarsinneszellen!</li>
            <li><strong>Straßenverkehr:</strong> Auf Fahrrad &amp; E-Scooter niemals Noise-Cancelling-Kopfhörer tragen – Warnsignale müssen hörbar bleiben.</li>
            <li><strong>Alltagsgefahren Auge:</strong> Nur Sonnenbrillen mit <strong>UV-400-Schutz</strong> verwenden, niemals mit Laserpointern in Augen leuchten, Schutzbrille bei Experimenten/Feuerwerk tragen &amp; Kontaktlinsen steril reinigen.</li>
          </ul>
        </div>

        <div class="preset-btns" style="justify-content:center; margin-top: 18px;">
          <button class="btn btn-primary btn-lg" id="escape-replay-btn">Schnellere Zeit versuchen!</button>
          <button class="btn btn-secondary btn-lg" id="escape-to-scores-btn">🏆 Online-Bestenliste ansehen</button>
        </div>
      </div>
    `;

    document.getElementById("escape-replay-btn").addEventListener("click", startMission);
    document.getElementById("escape-to-scores-btn").addEventListener("click", function () {
      if (typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("arcade");
        const scoresBtn = document.querySelector('[data-arcade="scores"]');
        if (scoresBtn) scoresBtn.click();
      }
    });
  }

  /* ---------------- EVENT-BINDUNG ---------------- */
  function bindCommonEvents() {
    const restartBtn = document.getElementById("escape-restart-btn");
    if (restartBtn) restartBtn.addEventListener("click", startMission);

    const hintBtn = document.getElementById("escape-hint-btn");
    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        if (!state.hintVisible) {
          state.hintVisible = true;
          state.hintsUsed += 1;
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
          render();
        }
      });
    }
  }

  function bindStationEvents() {
    // Station 1
    if (state.station === 1) {
      document.querySelectorAll("[data-s1-opt]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s1-opt");
          state.s1Selected[id] = !state.s1Selected[id];
          if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
          render();
        });
      });

      const checkBtn = document.getElementById("s1-check-btn");
      if (checkBtn) {
        checkBtn.addEventListener("click", function () {
          const chosenIds = S1_OPTIONS.filter(function (o) { return state.s1Selected[o.id]; }).map(function (o) { return o.id; });
          const expectedIds = S1_OPTIONS.filter(function (o) { return o.correct; }).map(function (o) { return o.id; });
          const exact = chosenIds.length === expectedIds.length && expectedIds.every(function (id) { return !!state.s1Selected[id]; });

          if (exact) {
            state.s1Solved = true;
            unlockDigit(0, "2");
            state.s1Feedback = `<div class="quiz-feedback correct"><strong>✓ Perfekt! Ziffer 1 lautet „2“</strong> (20-20-20-Regel &amp; 2 Std. Tageslicht)! So entlastest du den Ziliarmuskel und schützt vor Schulmyopie.</div>`;
          } else {
            recordMistake();
            state.s1Feedback = `<div class="quiz-feedback wrong"><strong>✗ Noch nicht ganz richtig:</strong> Du hast ${chosenIds.length} ausgewählt – gesucht sind genau die <strong>3 Schutzregeln</strong> (20-20-20, 2 Std. Tageslicht und Blaulicht-Pause am Abend).</div>`;
          }
          render();
        });
      }

      const nextBtn = document.getElementById("s1-next-btn");
      if (nextBtn) nextBtn.addEventListener("click", function () { goToStation(2); });
    }

    // Station 2
    if (state.station === 2) {
      const slider = document.getElementById("s2-db-slider");
      if (slider) {
        slider.addEventListener("input", function () {
          state.s2Db = Number(slider.value);
          const info = getDbInfo(state.s2Db);
          const pct = Math.round(((state.s2Db - 30) / (140 - 30)) * 100);
          document.getElementById("s2-db-val").textContent = `${state.s2Db} dB`;
          const zoneEl = document.getElementById("s2-db-zone");
          zoneEl.textContent = info.zone;
          zoneEl.style.background = info.color;
          const barEl = document.getElementById("s2-db-bar");
          barEl.style.width = pct + "%";
          barEl.style.background = info.color;
          document.getElementById("s2-db-example").textContent = `📢 Beispiel: ${info.example}`;
        });
      }

      document.querySelectorAll("[data-s2-q1]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s2-q1");
          state.s2Q1 = optId;
          if (optId === "hair") {
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            state.s2Feedback = `<div class="quiz-feedback correct"><strong>✓ Richtig!</strong> Abgeknickte Haarsinneszellen in der Hörschnecke regenerieren sich beim Menschen leider nicht mehr.</div>`;
          } else {
            recordMistake();
            state.s2Feedback = `<div class="quiz-feedback wrong"><strong>✗ Falsch:</strong> Stäbchen &amp; Zapfen sitzen im Auge – in der Hörschnecke liegen feine <strong>Haarsinneszellen</strong>!</div>`;
          }
          if (state.s2Q1 === "hair" && state.s2Q2 === "safe60") unlockDigit(1, "6");
          render();
        });
      });

      document.querySelectorAll("[data-s2-q2]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s2-q2");
          state.s2Q2 = optId;
          if (optId === "safe60") {
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            state.s2Feedback = `<div class="quiz-feedback correct"><strong>✓ Genau!</strong> Die 60/60-Regel schützt deine Ohren zuverlässig vor schleichender Schwerhörigkeit und Tinnitus.</div>`;
          } else {
            recordMistake();
            state.s2Feedback = `<div class="quiz-feedback wrong"><strong>✗ Nicht ganz:</strong> 60/60 bedeutet maximal <strong>60 % Lautstärke</strong> für höchstens <strong>60 Minuten</strong> am Stück!</div>`;
          }
          if (state.s2Q1 === "hair" && state.s2Q2 === "safe60") unlockDigit(1, "6");
          render();
        });
      });

      const nextBtn = document.getElementById("s2-next-btn");
      if (nextBtn) nextBtn.addEventListener("click", function () { goToStation(3); });
    }

    // Station 3
    if (state.station === 3) {
      document.querySelectorAll("[data-s3-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s3-id");
          const val = btn.getAttribute("data-s3-val");
          const item = S3_MYTHS.find(function (m) { return m.id === id; });
          state.s3Answers[id] = val;

          if (item && val === item.answer) {
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            state.s3Feedback = "";
          } else {
            recordMistake();
            state.s3Feedback = `<div class="quiz-feedback wrong"><strong>✗ Achtung:</strong> Schau dir die biologische Erklärung direkt bei der Aussage noch einmal genau an!</div>`;
          }

          const allSolved = S3_MYTHS.every(function (m) { return state.s3Answers[m.id] === m.answer; });
          if (allSolved) {
            unlockDigit(2, "4");
            state.s3Feedback = `<div class="quiz-feedback correct"><strong>✓ Stark! Ziffer 3 lautet „4“</strong> (wie UV-<strong>4</strong>00-Schutz)!</div>`;
          }
          render();
        });
      });

      const nextBtn = document.getElementById("s3-next-btn");
      if (nextBtn) nextBtn.addEventListener("click", function () { goToStation(4); });
    }

    // Station 4
    if (state.station === 4) {
      document.querySelectorAll("[data-s4-tile]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s4-tile");
          const expected = EAR_PATH[state.s4OrderIdx];
          if (expected && id === expected.id) {
            state.s4OrderIdx += 1;
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            state.s4Feedback = "";
            if (state.s4OrderIdx >= EAR_PATH.length && state.s4TrafficChoice === "block") {
              unlockDigit(3, "8");
            }
            render();
          } else {
            recordMistake();
            btn.classList.add("is-wrong-shake");
            setTimeout(function () { btn.classList.remove("is-wrong-shake"); }, 420);
          }
        });
      });

      document.querySelectorAll("[data-s4-traffic]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s4-traffic");
          state.s4TrafficChoice = optId;
          if (optId === "block") {
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
            state.s4Feedback = `<div class="quiz-feedback correct"><strong>✓ Richtig!</strong> Im Straßenverkehr müssen beide Ohren freie Bahn für Warnsignale haben.</div>`;
            if (state.s4OrderIdx >= EAR_PATH.length) unlockDigit(3, "8");
          } else {
            recordMistake();
            state.s4Feedback = `<div class="quiz-feedback wrong"><strong>✗ Falsch:</strong> Aktive Geräuschunterdrückung blendet Hupen, Klingeln und E-Autos aus – extrem gefährlich im Straßenverkehr!</div>`;
          }
          render();
        });
      });

      const nextBtn = document.getElementById("s4-next-btn");
      if (nextBtn) nextBtn.addEventListener("click", function () { goToStation(5); });
    }

    // Station 5
    if (state.station === 5) {
      document.querySelectorAll("[data-s5-q]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s5-q");
          state.s5Choice = optId;
          if (optId === "db85") {
            state.s5DigitSolved = true;
            unlockDigit(4, "5");
            state.s5DigitFeedback = `<div class="quiz-feedback correct"><strong>✓ Alle 5 Code-Ziffern komplett: 2 - 6 - 4 - 8 - 5!</strong> Gib den Code jetzt unten ein!</div>`;
          } else {
            recordMistake();
            state.s5DigitFeedback = `<div class="quiz-feedback wrong"><strong>✗ Falsch:</strong> Erinnerst du dich an Station 2? Ab <strong>85 dB</strong> beginnt die dauerhafte Gefahrenzone!</div>`;
          }
          render();
        });
      });

      document.querySelectorAll("[data-key]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const key = btn.getAttribute("data-key");
          if (key === "back") {
            state.s5KeypadInput = state.s5KeypadInput.slice(0, -1);
            state.s5LockFeedback = "";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
            render();
          } else if (key === "submit") {
            if (state.s5KeypadInput === TARGET_CODE) {
              completeEscapeRoom();
            } else {
              recordMistake();
              state.s5LockFeedback = `<div class="quiz-feedback wrong"><strong>✗ Falscher Code („${state.s5KeypadInput || "leer"}“):</strong> Schau oben rechts in deine gesammelten 5 Notfall-Ziffern (<strong>2-6-4-8-5</strong>)!</div>`;
              state.s5KeypadInput = "";
              render();
            }
          } else if (state.s5KeypadInput.length < 5) {
            state.s5KeypadInput += key;
            state.s5LockFeedback = "";
            if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
            render();
          }
        });
      });
    }
  }

  function resetRuntimeState() {
    stopTimer();
    state.started = false;
    state.finished = false;
    state.station = 1;
    state.digits = [null, null, null, null, null];
    state.mistakes = 0;
    state.hintsUsed = 0;
    state.hintVisible = false;
    state.startTimeMs = 0;
    state.elapsedSec = 0;
    state.s1Options = [];
    state.s1Selected = {};
    state.s1Feedback = "";
    state.s1Solved = false;
    state.s2Db = 85;
    state.s2Q1Opts = [];
    state.s2Q2Opts = [];
    state.s2Q1 = null;
    state.s2Q2 = null;
    state.s2Feedback = "";
    state.s3Myths = [];
    state.s3Answers = {};
    state.s3Feedback = "";
    state.s4OrderIdx = 0;
    state.s4Tiles = [];
    state.s4TrafficOpts = [];
    state.s4TrafficChoice = null;
    state.s4Feedback = "";
    state.s5QOpts = [];
    state.s5Choice = null;
    state.s5DigitSolved = false;
    state.s5DigitFeedback = "";
    state.s5KeypadInput = "";
    state.s5LockFeedback = "";
    state.lastResult = null;
  }

  function reloadForUser() {
    resetRuntimeState();
    loadEscapeProgress();
    render();
  }

  function resetForUser() {
    resetRuntimeState();
    try {
      localStorage.removeItem(escapeStorageKey());
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
    savedEscapeProgress = { stationsSolved: 0, completed: false };
    persistEscapeProgress();
    render();
  }

  return {
    init: init,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser,
    getProgressSummary: function () {
      return {
        stationsSolved: savedEscapeProgress.stationsSolved || 0,
        completed: Boolean(savedEscapeProgress.completed)
      };
    }
  };
})();
