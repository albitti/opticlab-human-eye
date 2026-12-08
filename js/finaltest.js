/* ==========================================================================
   SehLabor — Abschlusstest (Biologie Klasse 8 Gymnasium Sachsen)
   - Greift alle 4 App-Bereiche auf: Bau des Auges, Optik, Selbstversuche & Sinnesschutz
   - Erzeugt für jeden Schüler / Versuch eine individuelle Fragen- & Antwortreihenfolge
   - Synchronisiert die Ergebnisse in den Lehrerbereich (/api/stats)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.FinalTest = (function () {
  const STORAGE_KEY = "sehlabor_finaltest_results_v1";
  const SALT_KEY = "sehlabor_finaltest_salt_v1";

  const DOMAIN_LABELS = {
    anatomy: "Bau des Auges",
    optics: "Optik & Reflexe",
    experiments: "Selbstversuche & Sinne",
    protection: "Schutz von Auge & Ohr"
  };

  const QUESTION_BANK = [
    {
      id: "FT01",
      domain: "anatomy",
      domainLabel: DOMAIN_LABELS.anatomy,
      question: "In welcher richtigen Reihenfolge durchdringt das Licht die lichtbrechenden Teile des Auges bis zur Netzhaut?",
      options: [
        "Hornhaut → vordere Augenkammer → Pupille → Augenlinse → Glaskörper → Netzhaut",
        "Netzhaut → Glaskörper → Augenlinse → Pupille → Hornhaut",
        "Regenbogenhaut → Lederhaut → Hornhaut → Augenlinse → Aderhaut",
        "Lederhaut → Aderhaut → Sehnerv → Augenlinse → Hornhaut"
      ],
      correctIndex: 0,
      explanation: "Licht trifft zuerst auf die durchsichtige Hornhaut, gelangt durch Kammerwasser und Pupille zur Linse, durchquert den Glaskörper und fällt auf die Netzhaut."
    },
    {
      id: "FT02",
      domain: "anatomy",
      domainLabel: DOMAIN_LABELS.anatomy,
      question: "Worin unterscheidet sich der Gelbe Fleck (Makula) vom Blinden Fleck auf der Netzhaut?",
      options: [
        "Im Gelben Fleck liegen besonders viele Zapfen für schärfstes Sehen; am Blinden Fleck tritt der Sehnerv ohne Sinneszellen aus",
        "Im Blinden Fleck wird besonders bunt gesehen, im Gelben Fleck nur schwarz-weiß",
        "Der Gelbe Fleck liegt außen auf der Hornhaut, der Blinde Fleck vor der Augenlinse",
        "Am Blinden Fleck befinden sich ausschließlich Stäbchen für das Nachtsehen"
      ],
      correctIndex: 0,
      explanation: "In der Sehgrube des Gelben Flecks ist die Zapfendichte maximal (schärfstes Farbsehen). An der Austrittsstelle des Sehnervs (Blinder Fleck) fehlen Lichtsinneszellen vollständig."
    },
    {
      id: "FT03",
      domain: "anatomy",
      domainLabel: DOMAIN_LABELS.anatomy,
      question: "Welche Analogie zwischen dem menschlichen Auge und einem Fotoapparat stimmt biologisch?",
      options: [
        "Regenbogenhaut (Iris) = verstellbare Blende; Netzhaut = lichtempfindlicher Bildsensor",
        "Lederhaut = Speicherkarte; Glaskörper = Auslöseknopf",
        "Hornhaut = Gehäuse; Aderhaut = Objektivdeckel",
        "Sehnerv = Blitzlicht; Augenlinse = Sucher"
      ],
      correctIndex: 0,
      explanation: "Die Iris regelt wie die Kamerablende den Lichteinfall, die Linse stellt scharf und die Netzhaut wandelt wie ein Sensor das reelle Bild in Signale um."
    },
    {
      id: "FT04",
      domain: "anatomy",
      domainLabel: DOMAIN_LABELS.anatomy,
      question: "Welche drei Aufgaben erfüllen Lederhaut, Aderhaut und Netzhaut gemeinsam als Schichten des Augapfels?",
      options: [
        "Lederhaut schützt und gibt Form, Aderhaut ernährt und dunkelt ab, Netzhaut wandelt Licht in Nervenimpulse um",
        "Alle drei Schichten brechen das Licht wie drei Sammellinsen",
        "Netzhaut bildet Tränenflüssigkeit, Lederhaut bewegt die Iris, Aderhaut speichert Farben",
        "Aderhaut schützt vor Wind, Lederhaut enthält Zapfen, Netzhaut spannt die Linsenbänder"
      ],
      correctIndex: 0,
      explanation: "Die stabile weiße Lederhaut schützt das Auge, die blutgefäßreiche Aderhaut versorgt es mit Nährstoffen und verhindert Streulicht, die Netzhaut trägt die Fotorezeptoren."
    },
    {
      id: "FT05",
      domain: "optics",
      domainLabel: DOMAIN_LABELS.optics,
      question: "Was geschieht im Auge bei der Nah-Akkommodation (z. B. beim Lesen eines Buchs in 25 cm Entfernung)?",
      options: [
        "Der ringförmige Ziliarmuskel spannt sich an, die Linsenbänder erschlaffen und die elastische Linse rundet sich stärker",
        "Der Ziliarmuskel erschlafft, die Linsenbänder ziehen die Linse ganz flach",
        "Die Hornhaut verkrümmt sich nach außen und die Pupille wird maximal groß",
        "Die Augenlinse schiebt sich mehrere Millimeter nach hinten vor die Netzhaut"
      ],
      correctIndex: 0,
      explanation: "Für kurze Distanzen muss die Brechkraft hoch sein: Der Ziliarmuskel kontrahiert, die Zonulafasern werden locker und die Linse wölbt sich stark ab."
    },
    {
      id: "FT06",
      domain: "optics",
      domainLabel: DOMAIN_LABELS.optics,
      question: "Welche Brillenlinse korrigiert eine Kurzsichtigkeit (Myopie) und warum?",
      options: [
        "Eine Zerstreuungslinse (Konkavlinse), weil die Lichtstrahlen sonst vor der Netzhaut im Glaskörper zusammentreffen",
        "Eine Sammellinse (Konvexlinse), weil das Bild hinter der Netzhaut entsteht",
        "Ein Planspiegel ohne Krümmung, um Farben zu verstärken",
        "Ein Prismenglas, das den Blinden Fleck ausblendet"
      ],
      correctIndex: 0,
      explanation: "Bei Kurzsichtigkeit ist der Augapfel zu lang oder die Brechkraft zu stark: Das scharfe Bild liegt vor der Netzhaut. Eine Zerstreuungslinse verschiebt den Brennpunkt zurück auf die Netzhaut."
    },
    {
      id: "FT07",
      domain: "optics",
      domainLabel: DOMAIN_LABELS.optics,
      question: "Wie reagiert der Pupillenreflex, wenn du aus einem dunklen Kinosaal ins helle Sonnenlicht trittst?",
      options: [
        "Der Ringmuskel der Iris zieht sich zusammen, die Pupille verengt sich und schützt die Netzhaut vor Blendung",
        "Der Speichenmuskel zieht sich zusammen und öffnet die Pupille noch weiter",
        "Die Augenlinse wird undurchsichtig, um Sonnenstrahlen abzuwehren",
        "Nur das Augenlid schließt sich; die Pupillengröße bleibt stets gleich"
      ],
      correctIndex: 0,
      explanation: "Unwillkürlich verkleinert der Ringmuskel der Iris die Pupille (Adaptation), damit die empfindlichen Lichtsinneszellen nicht überreizt werden."
    },
    {
      id: "FT08",
      domain: "optics",
      domainLabel: DOMAIN_LABELS.optics,
      question: "Warum sehen viele ältere Menschen beim Lesen ohne Lesebrille (Altersweitsichtigkeit) unscharf?",
      options: [
        "Die Augenlinse verliert an Elastizität und kann sich beim Naheinstellen nicht mehr stark genug abrunden",
        "Die Netzhaut löst sich im Alter vom Sehnerv ab",
        "Der Augapfel wächst im Alter stark in die Länge",
        "Die Hornhaut verliert ihre Durchsichtigkeit für blaues Licht"
      ],
      correctIndex: 0,
      explanation: "Mit den Jahren wird die Linse fester; obwohl der Ziliarmuskel arbeitet, bleibt die Linse zu flach (Sammellinse als Lesebrille hilft)."
    },
    {
      id: "FT09",
      domain: "experiments",
      domainLabel: DOMAIN_LABELS.experiments,
      question: "Warum verschwindet beim Selbstversuch zum Blinden Fleck der schwarze Punkt ab einem bestimmten Abstand plötzlich?",
      options: [
        "Sein Abbild fällt genau auf die sehnervenaustrittsstelle der Netzhaut, an der sich keine Stäbchen und Zapfen befinden",
        "Die Augenlinse schaltet bei genau 30 cm Abstand automatisch auf Fernakkommodation um",
        "Der gelbe Fleck ermüdet innerhalb von zwei Sekunden",
        "Das Gehirn löscht dunkle Punkte im rechten Gesichtsfeld absichtlich aus"
      ],
      correctIndex: 0,
      explanation: "Wo die Sehnervenfasern gebündelt das Auge verlassen, fehlt Platz für Sinneszellen – dort ist man auf einem Auge objektiv blind."
    },
    {
      id: "FT10",
      domain: "experiments",
      domainLabel: DOMAIN_LABELS.experiments,
      question: "Warum siehst du beim Betrachten einer weißen Fläche ein blaues Nachbild, nachdem du lange auf ein gelbes Quadrat gestarrt hast?",
      options: [
        "Die Rot- und Grün-Zapfen wurden durch das gelbe Licht ermüdet; auf weißes Licht antworten nun die erholten Blau-Zapfen viel stärker",
        "Die Hornhaut verfärbt sich durch gelbes Licht vorübergehend blau",
        "Gelbes Licht speichert sich im Glaskörper als blaue Fluoreszenz",
        "Die Stäbchen übernehmen bei hellem Licht das Farbensehen"
      ],
      correctIndex: 0,
      explanation: "Gelb reizt Rot- und Grün-Zapfen gemeinsam. Sind sie erschöpft, überwiegt beim Blick auf Weiß (alle Farben) das Signal der ausgeruhten Blau-Zapfen."
    },
    {
      id: "FT11",
      domain: "experiments",
      domainLabel: DOMAIN_LABELS.experiments,
      question: "Warum wirken Gegenstände im Mondlicht bei Nacht für uns fast grau und farblos?",
      options: [
        "Bei wenig Licht sind vor allem die sehr lichtempfindlichen Stäbchen aktiv, die jedoch keine Farben unterscheiden können",
        "Mondlicht enthält physikalisch keine anderen Wellenlängen außer Grau",
        "Bei Nacht schließen sich die Zapfen hinter der Regenbogenhaut ein",
        "Die Pupille filtert bei Dunkelheit alle bunten Strahlen heraus"
      ],
      correctIndex: 0,
      explanation: "Für das Farbensehen benötigen Zapfen deutlich mehr Licht. In der Dämmerung übernehmen die lichtempfindlichen Stäbchen – sie liefern nur Helligkeitsstufen."
    },
    {
      id: "FT12",
      domain: "protection",
      domainLabel: DOMAIN_LABELS.protection,
      question: "Was empfiehlt die 20-20-20-Regel zum Schutz der Augen bei längerer Smartphone- oder Bildschirmarbeit?",
      options: [
        "Alle 20 Minuten für etwa 20 Sekunden in mindestens 20 Fuß (ca. 6 Meter) Ferne blicken und bewusst blinzeln",
        "Pro Tag maximal 20 Sekunden in die Sonne schauen",
        "Bildschirmhelligkeit auf 20 Prozent stellen und nur im Abstand von 20 Millimetern lesen",
        "Alle 20 Stunden 20 Tropfen Leitungswasser ins Auge geben"
      ],
      correctIndex: 0,
      explanation: "Der Blick in die Ferne entspannt den Ziliarmuskel von der Dauer-Nahakkommodation, und häufiges Blinzeln schützt den Tränenfilm vor dem Austrocknen."
    },
    {
      id: "FT13",
      domain: "protection",
      domainLabel: DOMAIN_LABELS.protection,
      question: "Welche Gefahr droht beim Tragen einer sehr dunklen Sonnenbrille, die keinen echten UV400-Schutz besitzt?",
      options: [
        "Hinter dem dunklen Glas weitet sich die Pupille – dadurch gelangt besonders viel ungefilterte UV-Strahlung bis auf Netzhaut und Linse",
        "Das dunkle Glas verstärkt die Kurzsichtigkeit dauerhaft",
        "Die Hornhaut friert durch das Schattenlicht aus",
        "Der Sehnerv leitet doppelt so viele Schallwellen ans Gehirn"
      ],
      correctIndex: 0,
      explanation: "Ohne UV-Filter wird nur sichtbares Licht gedämpft. Die geweiteten Pupillen lassen anschließend sogar mehr schädliche UV-Strahlen ins Augeninnere."
    },
    {
      id: "FT14",
      domain: "protection",
      domainLabel: DOMAIN_LABELS.protection,
      question: "Ab welcher Dauerbelastung (Schalldruckpegel) beim Musikhören über Kopfhörer können feine Haarzellen in der Hörschnecke dauerhaft absterben?",
      options: [
        "Ab etwa 85 Dezibel (dB) über längere Zeit – deshalb greift die 60/60-Regel (max. 60 % Lautstärke, höchstens 60 Min. am Stück)",
        "Erst ab etwa 180 Dezibel bei genau zwei Stunden",
        "Bereits ab 20 Dezibel wie bei leisem Flüstern",
        "Haarzellen wachsen innerhalb von 24 Stunden vollständig nach, daher besteht keine Gefahr"
      ],
      correctIndex: 0,
      explanation: "Zerstörte Haarzellen im Innenohr (Cochlea) regenerieren beim Menschen nicht! Dauerpegel ab ~85 dB schädigen das Gehör irreversibel und können Tinnitus auslösen."
    },
    {
      id: "FT15",
      domain: "protection",
      domainLabel: DOMAIN_LABELS.protection,
      question: "Warum darf ein Laserpointer (z. B. Klasse 2/3) niemals in Richtung menschlicher Augen gerichtet werden?",
      options: [
        "Hornhaut und Augenlinse bündeln das extrem parallele Laserlicht auf einen winzigen Punkt der Netzhaut und können dort Verbrennungen auslösen",
        "Laserlicht verändert sofort die Augenfarbe der Iris",
        "Laserstrahlen prallen am Glaskörper ab und zerstören die Gehörknöchelchen",
        "Laserlicht verursacht nur vorübergehende Müdigkeit der Augenlider"
      ],
      correctIndex: 0,
      explanation: "Wie ein Brennglas fokussiert unsere Augenlinse den gebündelten Strahl extrem stark auf die Netzhaut – in Bruchteilen einer Sekunde drohen bleibende Sehschäden."
    },
    {
      id: "FT16",
      domain: "protection",
      domainLabel: DOMAIN_LABELS.protection,
      question: "Warum erhöhen In-Ear-Kopfhörer mit Noise-Cancelling plus Blick aufs Smartphone im Straßenverkehr das Unfallrisiko extrem?",
      options: [
        "Akustische Warnsignale werden ausgeblendet und das fokussierte Blickfeld schränkt die periphere Wahrnehmung herannahender Fahrzeuge massiv ein",
        "Noise-Cancelling verlangsamt den Blutdruck in der Lederhaut",
        "Die Netzhaut schaltet beim Gehen automatisch alle Stäbchen ab",
        "Smartphones senden Signale, die Ampellichter unsichtbar machen"
      ],
      correctIndex: 0,
      explanation: "Für sichere Orientierung arbeiten Auge (inkl. peripherem Gesichtsfeld) und Ohr (Richtungshören) zusammen. Sind beide blockiert, werden Gefahren zu spät bemerkt."
    }
  ];

  let resultsByStudent = {};
  let browserSalt = "";
  let mode = "intro"; // "intro" | "running" | "result"
  let activeRun = null;
  let timerIntervalId = null;

  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") resultsByStudent = parsed;
      }
      let salt = localStorage.getItem(SALT_KEY);
      if (!salt) {
        salt = Math.random().toString(36).slice(2, 10);
        localStorage.setItem(SALT_KEY, salt);
      }
      browserSalt = salt;
    } catch (e) {
      browserSalt = "default";
    }
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resultsByStudent));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function fnv1a32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getStudentContext() {
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.getCurrentStudent) {
      return window.OpticLab.Lobby.getCurrentStudent();
    }
    return { studentId: "", name: "", classCode: "", loggedIn: false };
  }

  function getActiveStudentKey() {
    const stu = getStudentContext();
    return stu.loggedIn && stu.studentId ? stu.studentId : "guest_" + browserSalt;
  }

  function computeGermanGrade(pct) {
    if (pct >= 92) return 1;
    if (pct >= 81) return 2;
    if (pct >= 67) return 3;
    if (pct >= 50) return 4;
    if (pct >= 30) return 5;
    return 6;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stopRunTimer() {
    if (timerIntervalId !== null) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function startRunTimer() {
    stopRunTimer();
    timerIntervalId = setInterval(function () {
      if (!activeRun || mode !== "running") return;
      const el = document.getElementById("finaltest-live-timer");
      if (el) {
        const sec = Math.floor((Date.now() - activeRun.startedAtMs) / 1000);
        el.textContent = formatDuration(sec);
      }
    }, 1000);
  }

  function startNewAttempt() {
    const stu = getStudentContext();
    const key = getActiveStudentKey();
    const prev = resultsByStudent[key];
    const nextAttempt = (prev && prev.attempts ? prev.attempts : 0) + 1;

    const identityStr = (stu.loggedIn && stu.studentId ? stu.studentId : browserSalt) + "|" + (stu.name || "") + "|v" + nextAttempt;
    const seed = fnv1a32(identityStr);
    const rng = mulberry32(seed);
    const variantCode = seed.toString(16).toUpperCase().padStart(8, "0").slice(0, 4);

    // Zuerst alle 16 Fragen individuell mischen, danach jeweils A-D mischen
    const shuffledQuestions = seededShuffle(QUESTION_BANK, rng).map(function (q) {
      const indexedOpts = q.options.map(function (text, idx) {
        return { text: text, isCorrect: idx === q.correctIndex };
      });
      const mixedOpts = seededShuffle(indexedOpts, rng);
      let correctShuffledIdx = 0;
      mixedOpts.forEach(function (opt, i) {
        if (opt.isCorrect) correctShuffledIdx = i;
      });
      return {
        id: q.id,
        domain: q.domain,
        domainLabel: q.domainLabel,
        question: q.question,
        options: mixedOpts.map(function (o) { return o.text; }),
        correctIndex: correctShuffledIdx,
        explanation: q.explanation
      };
    });

    activeRun = {
      studentKey: key,
      attemptNumber: nextAttempt,
      variantCode: variantCode,
      questions: shuffledQuestions,
      questionOrder: shuffledQuestions.map(function (q) { return q.id; }),
      currentIdx: 0,
      chosenIndices: new Array(shuffledQuestions.length).fill(null),
      startedAtMs: Date.now()
    };

    mode = "running";
    startRunTimer();
    render();
  }

  function finishAttempt() {
    if (!activeRun) return;
    stopRunTimer();

    const durationSec = Math.max(1, Math.round((Date.now() - activeRun.startedAtMs) / 1000));
    const total = activeRun.questions.length;
    let score = 0;

    const topicStats = {
      anatomy: { correct: 0, total: 0 },
      optics: { correct: 0, total: 0 },
      experiments: { correct: 0, total: 0 },
      protection: { correct: 0, total: 0 }
    };

    const reviewItems = activeRun.questions.map(function (q, idx) {
      const chosen = activeRun.chosenIndices[idx];
      const isRight = chosen === q.correctIndex;
      if (isRight) score += 1;
      if (topicStats[q.domain]) {
        topicStats[q.domain].total += 1;
        if (isRight) topicStats[q.domain].correct += 1;
      }
      return {
        id: q.id,
        domainLabel: q.domainLabel,
        question: q.question,
        chosenText: chosen !== null && q.options[chosen] ? q.options[chosen] : "Keine Antwort gewählt",
        correctText: q.options[q.correctIndex],
        isCorrect: isRight,
        explanation: q.explanation
      };
    });

    const percent = Math.round((score / total) * 100);
    const grade = computeGermanGrade(percent);
    const key = activeRun.studentKey;
    const prev = resultsByStudent[key];
    const attempts = Math.max(activeRun.attemptNumber, prev && prev.attempts ? prev.attempts : 1);

    const completedRecord = {
      completed: true,
      score: score,
      total: total,
      percent: percent,
      grade: grade,
      durationSec: durationSec,
      attempts: attempts,
      variantCode: activeRun.variantCode,
      questionOrder: activeRun.questionOrder.slice(),
      wrongQuestionIds: reviewItems.filter(function (item) { return !item.isCorrect; }).map(function (item) { return item.id; }),
      topicStats: topicStats,
      reviewItems: reviewItems,
      completedAt: new Date().toISOString()
    };

    // Für die Besten-/Lehrer-Statistik bleibt das beste Ergebnis pro Schüler erhalten,
    // falls mehrere Versuche absolviert wurden; im UI zeigen wir das aktuelle und das beste.
    if (!prev || !prev.completed || percent >= prev.percent) {
      resultsByStudent[key] = completedRecord;
    } else {
      resultsByStudent[key] = Object.assign({}, prev, {
        attempts: attempts,
        lastAttempt: completedRecord
      });
    }
    saveStorage();

    activeRun.completedResult = completedRecord;
    mode = "result";

    const Game = window.OpticLab.Game;
    if (Game) {
      Game.addXP(120, "finaltest_completed");
      if (percent >= 67) {
        Game.playSound("fanfare");
        Game.launchConfetti();
      } else {
        Game.playSound("correct");
      }
      Game.showToast(
        "🎓",
        "Abschlusstest ausgewertet: " + score + "/" + total + " (" + percent + " %)",
        "Orientierungsnote " + grade + " · Variante #" + activeRun.variantCode
      );
    }

    if (window.OpticLab.updateProgressUI) {
      window.OpticLab.updateProgressUI();
    }
    if (window.OpticLab.Lobby && window.OpticLab.Lobby.syncNow) {
      window.OpticLab.Lobby.syncNow();
    }

    render();
  }

  function renderIntro(root) {
    const stu = getStudentContext();
    const key = getActiveStudentKey();
    const saved = resultsByStudent[key];
    const hasResult = Boolean(saved && saved.completed);

    let prevBannerHtml = "";
    if (hasResult) {
      const gradeCls = saved.grade <= 2 ? "grade-good" : saved.grade <= 4 ? "grade-mid" : "grade-low";
      prevBannerHtml =
        '<div class="callout callout-info" style="margin-bottom: 16px;">' +
        '  <div class="finaltest-prev-row">' +
        "    <div>" +
        "      <strong>Bisheriges Best-Ergebnis:</strong> " +
        saved.score + " von " + saved.total + " Punkten (<strong>" + saved.percent + " %</strong> · " +
        '      <span class="grade-pill ' + gradeCls + '">Note ' + saved.grade + "</span>) · Dauer " + formatDuration(saved.durationSec) +
        " · Variante <code>#" + escapeHtml(saved.variantCode) + "</code>" +
        "    </div>" +
        '    <button type="button" class="btn btn-secondary btn-sm" id="ft-view-saved-btn">📋 Auswertung ansehen</button>' +
        "  </div>" +
        "</div>";
    }

    const identityHtml = stu.loggedIn
      ? '<span class="status-pill status-good">✓ Angemeldet als ' + escapeHtml(stu.name) + (stu.classCode ? " (" + escapeHtml(stu.classCode) + ")" : "") + "</span>"
      : '<span class="status-pill status-neutral">⚠️ Gastmodus — für die Lehrer-Auswertung bitte zuerst in der Lobby anmelden</span>';

    root.innerHTML =
      '<div class="card finaltest-card">' +
      '  <div class="finaltest-meta-row">' +
      "    " + identityHtml +
      '    <span class="finaltest-variant-badge">🔀 Individuelle Aufgabenreihenfolge je Schüler</span>' +
      "  </div>" +
      "  <h2>Abschlusstest: Sinnesorgane &amp; Sinnesschutz (Klasse 8)</h2>" +
      '  <p class="section-lead" style="margin-bottom: 14px;">Dieser Test prüft alle Inhalte aus <strong>Bau des Auges</strong>, <strong>Optik &amp; Reflexen</strong>, <strong>Selbstversuchen</strong> und dem <strong>Schutz von Auge &amp; Ohr</strong>. Jeder Schüler und jeder Versuch erhält eine eigene, gemischte Fragen- und Antwortreihenfolge.</p>' +
      '  <div class="finaltest-domain-grid">' +
      '    <div class="finaltest-domain-box"><strong>👁️ Bau des Auges</strong><span>4 Aufgaben</span></div>' +
      '    <div class="finaltest-domain-box"><strong>🔬 Optik &amp; Reflexe</strong><span>4 Aufgaben</span></div>' +
      '    <div class="finaltest-domain-box"><strong>⚡ Selbstversuche &amp; Sinne</strong><span>3 Aufgaben</span></div>' +
      '    <div class="finaltest-domain-box"><strong>🛡️ Schutz von Auge &amp; Ohr</strong><span>5 Aufgaben</span></div>' +
      "  </div>" +
      prevBannerHtml +
      '  <div class="finaltest-actions">' +
      '    <button type="button" class="btn btn-primary btn-lg glow-btn" id="ft-start-btn">' +
      (hasResult ? "🔄 Neuen Versuch starten (neue Reihenfolge)" : "🎓 Abschlusstest starten (16 Fragen)") +
      "</button>" +
      (stu.loggedIn ? "" : '<button type="button" class="btn btn-secondary" id="ft-go-lobby-btn">🏠 Zur Lobby (Name &amp; PIN)</button>') +
      "  </div>" +
      "</div>";

    const startBtn = document.getElementById("ft-start-btn");
    if (startBtn) startBtn.addEventListener("click", startNewAttempt);

    const lobbyBtn = document.getElementById("ft-go-lobby-btn");
    if (lobbyBtn) {
      lobbyBtn.addEventListener("click", function () {
        if (typeof window.OpticLab.switchTab === "function") {
          window.OpticLab.switchTab("lobby");
        }
      });
    }

    const viewSavedBtn = document.getElementById("ft-view-saved-btn");
    if (viewSavedBtn && saved) {
      viewSavedBtn.addEventListener("click", function () {
        activeRun = {
          studentKey: key,
          variantCode: saved.variantCode,
          questionOrder: saved.questionOrder || [],
          completedResult: saved
        };
        mode = "result";
        render();
      });
    }
  }

  function renderRunning(root) {
    if (!activeRun) {
      mode = "intro";
      renderIntro(root);
      return;
    }

    const idx = activeRun.currentIdx;
    const total = activeRun.questions.length;
    const q = activeRun.questions[idx];
    const chosen = activeRun.chosenIndices[idx];
    const progressPct = Math.round(((idx + 1) / total) * 100);
    const elapsedSec = Math.floor((Date.now() - activeRun.startedAtMs) / 1000);
    const letters = ["A", "B", "C", "D"];

    const optionsHtml = q.options.map(function (optText, optIdx) {
      const selectedCls = chosen === optIdx ? " is-selected" : "";
      return (
        '<button type="button" class="quiz-option-btn ft-option-btn' + selectedCls + '" data-ft-opt="' + optIdx + '">' +
        '  <span class="opt-letter">' + letters[optIdx] + "</span>" +
        "  <span>" + escapeHtml(optText) + "</span>" +
        "</button>"
      );
    }).join("");

    root.innerHTML =
      '<div class="card finaltest-card">' +
      '  <div class="quiz-progress-row">' +
      "    <span>Aufgabe <strong>" + (idx + 1) + "</strong> von " + total + "</span>" +
      '    <div class="finaltest-run-pills">' +
      '      <span class="quiz-topic-tag">' + escapeHtml(q.domainLabel) + "</span>" +
      '      <span class="finaltest-variant-badge">Variante #' + escapeHtml(activeRun.variantCode) + "</span>" +
      '      <span class="stat-badge mono-readout">⏱️ <strong id="finaltest-live-timer">' + formatDuration(elapsedSec) + "</strong></span>" +
      "    </div>" +
      "  </div>" +
      '  <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:' + progressPct + '%"></div></div>' +
      '  <h2 class="quiz-question-text">' + escapeHtml(q.question) + "</h2>" +
      '  <div class="quiz-options">' + optionsHtml + "</div>" +
      '  <div class="finaltest-actions" style="justify-content: space-between; margin-top: 18px;">' +
      '    <button type="button" class="btn btn-ghost btn-sm" id="ft-prev-btn"' + (idx === 0 ? " disabled" : "") + ">← Vorherige</button>" +
      '    <button type="button" class="btn btn-primary" id="ft-next-btn"' + (chosen === null ? " disabled" : "") + ">" +
      (idx === total - 1 ? "✓ Abschlusstest abgeben" : "Nächste Aufgabe →") +
      "</button>" +
      "  </div>" +
      "</div>";

    root.querySelectorAll("[data-ft-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const picked = Number(btn.getAttribute("data-ft-opt"));
        activeRun.chosenIndices[idx] = picked;
        if (window.OpticLab.Game) window.OpticLab.Game.playSound("tick");
        renderRunning(root);
      });
    });

    const prevBtn = document.getElementById("ft-prev-btn");
    if (prevBtn && idx > 0) {
      prevBtn.addEventListener("click", function () {
        activeRun.currentIdx = idx - 1;
        renderRunning(root);
      });
    }

    const nextBtn = document.getElementById("ft-next-btn");
    if (nextBtn && chosen !== null) {
      nextBtn.addEventListener("click", function () {
        if (idx < total - 1) {
          activeRun.currentIdx = idx + 1;
          renderRunning(root);
        } else {
          finishAttempt();
        }
      });
    }
  }

  function renderResult(root) {
    const res = activeRun && activeRun.completedResult ? activeRun.completedResult : resultsByStudent[getActiveStudentKey()];
    if (!res) {
      mode = "intro";
      renderIntro(root);
      return;
    }

    const gradeCls = res.grade <= 2 ? "grade-good" : res.grade <= 4 ? "grade-mid" : "grade-low";
    const domainKeys = ["anatomy", "optics", "experiments", "protection"];

    const domainsHtml = domainKeys.map(function (dk) {
      const stat = res.topicStats && res.topicStats[dk] ? res.topicStats[dk] : { correct: 0, total: 0 };
      const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
      return (
        '<div class="finaltest-domain-box">' +
        "  <strong>" + DOMAIN_LABELS[dk] + "</strong>" +
        '  <span class="mono-readout">' + stat.correct + " / " + stat.total + " richtig (" + pct + " %)</span>" +
        '  <div class="analytics-bar-track" style="margin-top:6px;"><div class="analytics-bar-fill" style="width:' + pct + '%"></div></div>' +
        "</div>"
      );
    }).join("");

    const orderHtml = Array.isArray(res.questionOrder) && res.questionOrder.length > 0
      ? res.questionOrder.map(function (qid, idx) {
          return '<span class="ft-order-pill">' + (idx + 1) + ". " + escapeHtml(qid) + "</span>";
        }).join("")
      : "";

    const reviewHtml = Array.isArray(res.reviewItems)
      ? res.reviewItems.map(function (item, idx) {
          return (
            '<article class="finaltest-review-item ' + (item.isCorrect ? "is-correct" : "is-wrong") + '">' +
            '  <div class="finaltest-review-head">' +
            "    <span><strong>Frage " + (idx + 1) + "</strong> (" + escapeHtml(item.id) + " · " + escapeHtml(item.domainLabel) + ")</span>" +
            '    <span class="status-pill ' + (item.isCorrect ? "status-good" : "status-neutral") + '">' + (item.isCorrect ? "✓ Richtig" : "✕ Falsch") + "</span>" +
            "  </div>" +
            '  <p class="finaltest-review-q">' + escapeHtml(item.question) + "</p>" +
            '  <p class="finaltest-review-ans">Deine Antwort: <strong>' + escapeHtml(item.chosenText) + "</strong>" +
            (item.isCorrect ? "" : " · Richtig: <strong>" + escapeHtml(item.correctText) + "</strong>") + "</p>" +
            '  <p class="muted-note" style="margin:4px 0 0;">' + escapeHtml(item.explanation) + "</p>" +
            "</article>"
          );
        }).join("")
      : "";

    root.innerHTML =
      '<div class="card finaltest-card">' +
      '  <div class="finaltest-meta-row">' +
      '    <span class="status-pill status-good">✓ Ergebnis im Lehrerbereich gespeichert</span>' +
      '    <span class="finaltest-variant-badge">Variante #' + escapeHtml(res.variantCode) + " · Versuch " + res.attempts + "</span>" +
      "  </div>" +
      "  <h2>Auswertung: " + res.score + " von " + res.total + " Punkten (" + res.percent + " %) " +
      '    <span class="grade-pill ' + gradeCls + '">Orientierungsnote ' + res.grade + "</span></h2>" +
      '  <p class="muted-note" style="margin-bottom: 16px;">Benötigte Bearbeitungszeit: <strong class="mono-readout">' + formatDuration(res.durationSec) + "</strong> · Alle Ergebnisse werden direkt für die Lehrkraft protokolliert.</p>" +
      '  <div class="finaltest-domain-grid">' + domainsHtml + "</div>" +
      (orderHtml
        ? '<div class="finaltest-order-box"><strong>Deine individuelle Aufgabenreihenfolge:</strong><div class="finaltest-order-list">' + orderHtml + "</div></div>"
        : "") +
      '  <div class="finaltest-actions" style="margin-top: 16px;">' +
      '    <button type="button" class="btn btn-primary" id="ft-retry-btn">🔄 Erneut ablegen (neue Reihenfolge)</button>' +
      "  </div>" +
      (reviewHtml ? '<div class="finaltest-review-list"><h3>Detaillierte Musterlösung &amp; Begründung</h3>' + reviewHtml + "</div>" : "") +
      "</div>";

    const retryBtn = document.getElementById("ft-retry-btn");
    if (retryBtn) retryBtn.addEventListener("click", startNewAttempt);
  }

  function render() {
    const root = document.getElementById("finaltest-root");
    if (!root) return;

    if (mode === "running") {
      renderRunning(root);
    } else if (mode === "result") {
      renderResult(root);
    } else {
      renderIntro(root);
    }
  }

  function getResultSummary(studentId) {
    const key = studentId || getActiveStudentKey();
    const res = resultsByStudent[key];
    if (!res || !res.completed) return null;
    return {
      completed: true,
      score: res.score,
      total: res.total,
      percent: res.percent,
      grade: res.grade,
      durationSec: res.durationSec,
      attempts: res.attempts,
      variantCode: res.variantCode,
      completedAt: res.completedAt,
      topicStats: res.topicStats || {},
      questionOrder: Array.isArray(res.questionOrder) ? res.questionOrder.slice() : [],
      wrongQuestionIds: Array.isArray(res.wrongQuestionIds) ? res.wrongQuestionIds.slice() : []
    };
  }

  function reloadForUser() {
    stopRunTimer();
    activeRun = null;
    mode = "intro";
    render();
  }

  function resetForUser() {
    stopRunTimer();
    const key = getActiveStudentKey();
    if (resultsByStudent && Object.prototype.hasOwnProperty.call(resultsByStudent, key)) {
      delete resultsByStudent[key];
      saveStorage();
    }
    activeRun = null;
    mode = "intro";
    render();
  }

  function init() {
    loadStorage();
    render();
  }

  function getQuestionBank() {
    return QUESTION_BANK.map(function (q) {
      return {
        id: q.id,
        domain: q.domain,
        domainLabel: q.domainLabel,
        question: q.question
      };
    });
  }

  return {
    init: init,
    render: render,
    getResultSummary: getResultSummary,
    getQuestionBank: getQuestionBank,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser
  };
})();
