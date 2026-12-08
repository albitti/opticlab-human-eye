/* ==========================================================================
   SehLabor — Escape Room: „Sinnes-Alarm: Geheimlabor Auge & Ohr“
   Biologie Klasse 8 Gymnasium Sachsen · Suchbilder, Web-Audio & Morse-Rätsel,
   Blaulichtfilter-Simulator, Kopfhörer im Straßenverkehr & Fakten-Dossier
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

  /* ---------------- MORSE-DATEN & ROOM MAP ---------------- */
  const MORSE_DIGITS = [
    { digit: "1", code: ".----", visual: "● ▬ ▬ ▬ ▬" },
    { digit: "2", code: "..---", visual: "● ● ▬ ▬ ▬" },
    { digit: "3", code: "...--", visual: "● ● ● ▬ ▬" },
    { digit: "4", code: "....-", visual: "● ● ● ● ▬" },
    { digit: "5", code: ".....", visual: "● ● ● ● ●" },
    { digit: "6", code: "-....", visual: "▬ ● ● ● ●" },
    { digit: "7", code: "--...", visual: "▬ ▬ ● ● ●" },
    { digit: "8", code: "---..", visual: "▬ ▬ ▬ ● ●" },
    { digit: "9", code: "----.", visual: "▬ ▬ ▬ ▬ ●" },
    { digit: "0", code: "-----", visual: "▬ ▬ ▬ ▬ ▬" }
  ];

  const MORSE_MAP = {
    "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
    "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----."
  };

  const ROOM_META = [
    { num: 1, icon: "📱", short: "Blaulicht" },
    { num: 2, icon: "📻", short: "Funk & dB" },
    { num: 3, icon: "☀️", short: "Werkbank" },
    { num: 4, icon: "🚴", short: "Radweg" },
    { num: 5, icon: "🔐", short: "Tresor" }
  ];

  /* ---------------- SUCHBILD-HOTSPOTS ---------------- */
  const S1_HOTSPOTS = [
    {
      id: "window",
      x: 24,
      y: 40,
      w: 34,
      h: 66,
      title: "Nachtfenster ohne Tageslicht",
      searchHint: "Schau nach links oben aus dem Zimmer hinaus – dort fehlt etwas Wichtiges für gesunde Augen am Tag.",
      clue: "Draußen fehlt das Tageslicht – genau dieses bremst tagsüber (mind. 2 Std./Tag) über Dopamin in der Netzhaut das übermäßige Längenwachstum des Augapfels (Kurzsichtigkeit)."
    },
    {
      id: "phone",
      x: 56,
      y: 55,
      w: 28,
      h: 42,
      title: "Hell leuchtendes Smartphone vorm Gesicht",
      searchHint: "Achte auf die Mitte des Bildes: Welches hell leuchtende Gerät befindet sich viel zu nah am Gesicht?",
      clue: "Kurzer Leseabstand (~15 cm) verkrampft den Ziliarmuskel! Dazu strahlt das Display kurzwelliges Blaulicht ab, das dem Gehirn „Tag“ meldet und Melatonin bremst."
    },
    {
      id: "desk",
      x: 85,
      y: 56,
      w: 28,
      h: 44,
      title: "Später Laptop & Schlafenszeit",
      searchHint: "Wirf einen Blick nach rechts auf den Schreibtisch – dort läuft spät abends noch ein zweiter Bildschirm.",
      clue: "Nicht nur die Lichtfarbe, sondern auch hohe Display-Helligkeit und spannende Inhalte am späten Abend halten das Gehirn wach. Besser: 30–60 Min. vor dem Schlafen Bildschirme aus!"
    }
  ];

  const S3_HOTSPOTS = [
    {
      id: "m1",
      x: 24,
      y: 26,
      w: 46,
      h: 46,
      title: "Dunkle Sonnenbrille",
      searchHint: "Schau links oben auf der Werkbank nach einem dunklen Accessoire für sonnige Tage.",
      clue: "Verdunkelt die Sicht – aber hat sie wirklich einen UV-400-Filter? Ohne Schutz weitet sich die Pupille und lässt noch mehr UV-Licht ins Auge!"
    },
    {
      id: "m2",
      x: 25,
      y: 74,
      w: 46,
      h: 46,
      title: "Grüner Laserpointer & Spiegel",
      searchHint: "Schau links unten auf der Werkbank – dort liegen ein gefährlicher Lichtstrahl und ein Spiegel.",
      clue: "Spiegel & Laser: Hornhaut und Augenlinse wirken wie eine starke Sammellinse und bündeln den Strahl gefährlich exakt auf dem Gelben Fleck."
    },
    {
      id: "m3",
      x: 75,
      y: 26,
      w: 46,
      h: 46,
      title: "Kontaktlinsen-Box am Wasserhahn",
      searchHint: "Schau rechts oben am Waschbecken: Dort liegt etwas Kleines für die Augen direkt neben Leitungswasser.",
      clue: "Achtung am Waschbecken! Leitungswasser ist nicht steril und kann Bakterien sowie Amöben enthalten – Lebensgefahr für die Hornhaut!"
    },
    {
      id: "m4",
      x: 75,
      y: 74,
      w: 46,
      h: 46,
      title: "Schutzbrille & Chemikalien",
      searchHint: "Schau rechts unten auf der Werkbank bei den Chemikalien nach dem passenden Augenschutz.",
      clue: "Klarsicht-Schutzbrille: schützt Hornhaut und Bindehaut zuverlässig vor Spritzern, Säuren, Laugen und Funkenflug."
    }
  ];

  const S4_HOTSPOTS = [
    {
      id: "ecar",
      x: 23,
      y: 51,
      w: 38,
      h: 46,
      title: "Leises E-Auto am Zebrastreifen",
      searchHint: "Schau links an den Zebrastreifen: Welches moderne Fahrzeug nähert sich dort fast lautlos?",
      clue: "Elektroautos sind bei niedrigem Tempo flüsterleise – mit Musik auf den Ohren bemerkst du das herannahende Fahrzeug oft viel zu spät!"
    },
    {
      id: "headphones",
      x: 56.5,
      y: 50,
      w: 25,
      h: 58,
      title: "Over-Ear-Kopfhörer auf dem Rad",
      searchHint: "Schau genau auf den Kopf der Person in der Bildmitte – warum hört sie ihre Umgebung kaum?",
      clue: "Noise-Cancelling und volle Lautstärke schotten beide Ohren ab. Nach § 23 Abs. 1 StVO darf dein Gehör beim Fahren nicht durch Geräte beeinträchtigt werden!"
    },
    {
      id: "ambulance",
      x: 84,
      y: 42,
      w: 28,
      h: 54,
      title: "Rettungswagen mit Martinshorn",
      searchHint: "Schau nach rechts auf die Fahrbahn: Welches Einsatzfahrzeug nähert sich mit Blaulicht und Signal?",
      clue: "Das Martinshorn warnt schon aus großer Entfernung – wer es wegen Kopfhörern überhört, riskiert schwere Unfälle, Bußgeld und Mitschuld."
    }
  ];

  /* ---------------- BLAULICHTFILTER-SIMULATOR ---------------- */
  const BLUELIGHT_MODES = {
    normal: {
      id: "normal",
      label: "📱 Normal-Modus (100 % Blau)",
      melatonin: 24,
      color: "#ef4444",
      tintClass: "is-blue-harsh",
      screenText: "Spätes Scrollen · helles kaltes LED-Licht (~460 nm Blauanteil)",
      summary: "Starkes kurzwelliges Blau + volle Helligkeit melden dem Gehirn ‚Tag‘: Die Zirbeldrüse bremst das Schlafhormon Melatonin deutlich – Einschlafen verzögert sich."
    },
    filter: {
      id: "filter",
      label: "🟠 Blaulichtfilter / Nachtmodus",
      melatonin: 56,
      color: "#f59e0b",
      tintClass: "is-warm-filter",
      screenText: "Nachtmodus aktiv · rötlich-warmes Display, aber weiterhin aktive Mediennutzung",
      summary: "Wichtiger Fakt (AOK / Schlafmedizin): Der Blaulichtfilter reduziert zwar den energiereichen Blauanteil, ist aber KEIN Wundermittel – Display-Helligkeit und spannende Chats/Videos halten das Gehirn trotzdem wach!"
    },
    off: {
      id: "off",
      label: "🌙 Handy 60 Min. vorm Schlafen weg",
      melatonin: 94,
      color: "#10b981",
      tintClass: "is-screen-off",
      screenText: "Bildschirm aus · Augen entspannen im Raum, Melatonin steigt natürlich an",
      summary: "Bester Schutz für Schlaf & Augen: Bildschirm spätestens 30–60 Min. vor dem Schlafen weglegen! Dunkelheit und Ruhe lassen Melatonin ungestört ansteigen."
    }
  };

  /* ---------------- STATIONEN-DATEN ---------------- */
  const S1_OPTIONS = [
    {
      id: "r1",
      text: "20-20-20-Regel anwenden (alle 20 Min. für 20 Sek. in mind. 6 m Ferne blicken)",
      correct: true
    },
    {
      id: "r2",
      text: "Im dunklen Zimmer besonders nah (ca. 10 cm Abstand) ohne Pause aufs Handy starren",
      correct: false
    },
    {
      id: "r3",
      text: "Täglich mindestens 2 Stunden bei Tageslicht draußen verbringen",
      correct: true
    },
    {
      id: "r4",
      text: "Wenn ein Blaulichtfilter aktiviert ist, kann man bedenkenlos bis Mitternacht im Bett zocken",
      correct: false
    },
    {
      id: "r5",
      text: "Abends Blaulicht reduzieren und das Smartphone rechtzeitig (30–60 Min.) vor dem Schlafen weglegen",
      correct: true
    }
  ];

  const S2_Q1_OPTIONS = [
    { id: "rods", text: "Stäbchen und Zapfen", correct: false },
    { id: "hair", text: "Haarsinneszellen", correct: true },
    { id: "ossicles", text: "Gehörknöchelchen", correct: false },
    { id: "ligaments", text: "Linsenbänder", correct: false }
  ];

  const S2_Q2_OPTIONS = [
    { id: "safe60", text: "60/60-Regel (max. 60 % Lautstärke & max. 60 Min. am Stück)", correct: true },
    { id: "loud90", text: "90/90-Regel (90 % Lautstärke für 90 Min. täglich)", correct: false },
    { id: "age30", text: "30/120-Regel (mindestens 120 Min. mit Vollgas hören)", correct: false },
    { id: "one100", text: "100/10-Regel (100 % Lautstärke auf einem Ohr)", correct: false }
  ];

  const S3_MYTHS = [
    {
      id: "m1",
      title: "Sonnenbrille ohne UV-400",
      statement: "„Eine billige, sehr dunkle Sonnenbrille ohne UV-400-Schutz schützt besser als gar keine Brille.“",
      answer: "myth",
      explain: "Gefährlicher Irrtum! Hinter dunklem Glas weitet sich deine Pupille – ohne UV-400-Filter dringt dann sogar NOCH MEHR energiereiche UV-Strahlung auf Augenlinse und Netzhaut!"
    },
    {
      id: "m2",
      title: "Laserpointer & Spiegel",
      statement: "„Ein Laserpointer-Strahl ins Auge kann durch die Sammellinsen-Wirkung sofort den Gelben Fleck verbrennen.“",
      answer: "true",
      explain: "Stimmt! Hornhaut und Augenlinse bündeln den Strahl wie ein Brennglas direkt auf die empfindlichen Zapfen – es drohen bleibende Blindflecken."
    },
    {
      id: "m3",
      title: "Kontaktlinsen & Leitungswasser",
      statement: "„Kontaktlinsen darf man unterwegs im Notfall kurz mit Leitungswasser oder Speichel abspülen.“",
      answer: "myth",
      explain: "Gefährlicher Irrtum! In Leitungswasser und Speichel leben Bakterien und Amöben, die schmerzhafte Hornhautentzündungen verursachen können. Nur sterile Lösung nutzen!"
    },
    {
      id: "m4",
      title: "Schutzbrille im Labor & an Silvester",
      statement: "„Bei Chemie-Versuchen und an Silvester schützt eine Schutzbrille vor Verätzungen und Funkenflug.“",
      answer: "true",
      explain: "Stimmt! Verätzungen der Hornhaut oder Fremdkörper durch Feuerwerk zählen zu den häufigsten schweren Augenverletzungen bei Jugendlichen."
    }
  ];

  const EAR_PATH = [
    { id: "pinna",    name: "Ohrmuschel & Gehörgang", hint: "Schallwellen einfangen & leiten" },
    { id: "eardrum",  name: "Trommelfell",            hint: "Wird in Schwingung versetzt" },
    { id: "ossicles", name: "Gehörknöchelchen",       hint: "Hammer, Amboss, Steigbügel verstärken" },
    { id: "cochlea",  name: "Hörschnecke (Cochlea)",  hint: "Haarsinneszellen erzeugen Impulse" },
    { id: "nerve",    name: "Hörnerv",                hint: "Leitet elektrische Signale weiter" },
    { id: "brain",    name: "Gehirn (Hörzentrum)",    hint: "Bewusste Wahrnehmung von Schall" }
  ];

  const S4_TRAFFIC_OPTIONS = [
    {
      id: "block",
      text: "Sie überdecken Klingeln, Martinshorn & leise E-Autos. Nach § 23 Abs. 1 StVO ist beeinträchtigtes Hören auf dem Rad verboten – es drohen Bußgeld und Mitschuld bei Unfällen!",
      correct: true
    },
    {
      id: "fovea",
      text: "Sie sind völlig verboten, weil sie die Sehschärfe im Gelben Fleck abschalten.",
      correct: false
    },
    {
      id: "uv",
      text: "Nur bei E-Scootern verboten – auf dem Fahrrad darf man immer mit maximalem Noise-Cancelling fahren.",
      correct: false
    },
    {
      id: "wind",
      text: "Sie sind sogar empfohlen, damit man den Fahrtwind auf dem Radweg nicht hört.",
      correct: false
    }
  ];

  const S5_Q_OPTIONS = [
    { id: "db35", text: "Morse-Code = 3 (ab 33 dB Flüstern)", correct: false },
    { id: "db85", text: "Morse-Code = 5 (Einerziffer von 85 dB Lärmgrenze)", correct: true },
    { id: "db60", text: "Morse-Code = 0 (ab 50 dB Gespräch)", correct: false },
    { id: "db12", text: "Morse-Code = 2 (ab 12 dB Blätterrauschen)", correct: false }
  ];

  /* ---------------- SCHÜLERGERECHTE STATISTIKEN & EXTERNE QUELLEN ---------------- */
  const SCIENCE_DOSSIER = [
    {
      id: "myopia",
      badge: "Kurzsichtigkeit (Myopie)",
      icon: "👁️",
      title: "Immer mehr junge Augen werden kurzsichtig",
      fact: "Langanhaltende Naharbeit vor Smartphone & Buch bei zu wenig Tageslicht lässt den Augapfel zu lang wachsen. Täglich 2 Stunden Tageslicht draußen senken das Risiko deutlich.",
      bars: [
        { label: "Jugendliche in Deutschland (betroffen)", pct: 30, value: "ca. 25–33 %", tone: "amber" },
        { label: "Weltbevölkerung (WHO-Prognose bis 2050)", pct: 50, value: "bis ~50 %", tone: "rose" },
        { label: "Großstädte in Ostasien (Schulabgänger)", pct: 85, value: "80–90 %", tone: "danger" }
      ],
      links: [
        { label: "BVA: Tageslicht – bester Schutz vor Kurzsichtigkeit", url: "https://www.augeninfo.de/offen/pressetext.php?pm=tageslicht--der-guenstigste-schutz-vor-kurzsichtigkeit" },
        { label: "DOG: Patienteninfo Kurzsichtigkeit & Brille", url: "https://dog.org/informationen-fuer-patienten/brille-kontaktlinsen-fehlsichtigkeit" }
      ]
    },
    {
      id: "hearing",
      badge: "Lärm & Kopfhörer",
      icon: "🎧",
      title: "Hörverlust durch Freizeitlärm & Musik",
      fact: "Schäden an den Haarsinneszellen schleichen sich unbemerkt ein und heilen nie wieder. Kopfhörer und Clubs erreichen oft 90–110 dB.",
      bars: [
        { label: "Kinder in DE mit auffälliger Hörminderung (UBA)", pct: 13, value: "ca. 13 % (1 von 8)", tone: "amber" },
        { label: "Junge Menschen (12–34 J.) weltweit gefährdet (WHO)", pct: 50, value: "0,67–1,35 Mrd.", tone: "rose" },
        { label: "Typische Kopfhörer-Spitze vs. 85-dB-Grenze", pct: 88, value: "bis 105 dB!", tone: "danger" }
      ],
      links: [
        { label: "Umweltbundesamt: Gehörschäden durch Lärm", url: "https://www.umweltbundesamt.de/themen/laerm/laermwirkungen/gehoerschaeden" },
        { label: "UBA-Studie: Jedes 8. Kind mit Hörminderung", url: "https://www.umweltbundesamt.de/presse/pressemitteilungen/zu-viel-laerm-jedes-achte-kind-weist-auffaellige" },
        { label: "WHO Fact Sheet: Hearing Loss (EN)", url: "https://www.who.int/news-room/fact-sheets/detail/deafness-and-hearing-loss" }
      ]
    },
    {
      id: "bluelight",
      badge: "Blaulichtfilter & Schlaf",
      icon: "📱",
      title: "Was bringt der Blaulichtfilter wirklich?",
      fact: "Kurzwelliges Blau bremst abends die Melatonin-Ausschüttung. Experten der AOK betonen: Der Nachtmodus dämpft Blauanteile, ersetzt aber keine echte Handy-Pause vor dem Schlafen!",
      bars: [
        { label: "Melatonin-Schutz: Helles Display im Bett", pct: 24, value: "gering", tone: "danger" },
        { label: "Melatonin-Schutz: Aktivierter Blaulichtfilter", pct: 56, value: "mittel (Reize bleiben!)", tone: "amber" },
        { label: "Melatonin-Schutz: Handy 60 Min. vorher weg", pct: 94, value: "optimal", tone: "emerald" }
      ],
      links: [
        { label: "AOK: Was bringen Blaulichtfilter wirklich?", url: "https://www.aok.de/pk/magazin/digital-gesund/apps-wearables-tools/was-bringen-blaulichtfilter-in-smartphones-und-brillen/" },
        { label: "AOK: Blaues Licht & Schlafhormon Melatonin", url: "https://www.aok.de/pk/magazin/wohlbefinden/schlaf/blaues-licht-wie-es-schlafbeginn-und-schlafdauer-beeinflusst/" }
      ]
    },
    {
      id: "traffic",
      badge: "Kopfhörer beim Fahrradfahren",
      icon: "🚴",
      title: "Rechtslage (§ 23 StVO) & Unfallgefahr",
      fact: "Auf dem Fahrrad gibt es kein pauschales Kopfhörer-Verbot – ABER dein Gehör darf laut § 23 Abs. 1 StVO nicht beeinträchtigt werden. Überhörst du Sirene, Klingel oder E-Auto, drohen Bußgeld und Teilschuld!",
      bars: [
        { label: "Ohne Kopfhörer: Wahrnehmung Warnsignale", pct: 96, value: "vollständig", tone: "emerald" },
        { label: "Offene leise Ohrhörer (nur Hintergrund)", pct: 58, value: "eingeschränkt", tone: "amber" },
        { label: "In-Ear / Noise-Cancelling bei Verkehrslärm", pct: 14, value: "akute Gefahr!", tone: "danger" }
      ],
      links: [
        { label: "ADAC: Gefahr bei voller Dröhnung (Kopfhörer)", url: "https://presse.adac.de/meldungen/adac-ev/verkehr/gefahr-bei-voller-droehnung.html" },
        { label: "ADFC: Abgelenkt durch Musik auf dem Fahrrad", url: "https://www.adfc.de/artikel/beim-radfahren-abgelenkt-durch-musik-smartphone-und-co" }
      ]
    }
  ];

  /* ---------------- WEB AUDIO API SOUND & MORSE ENGINE ---------------- */
  const AudioLab = (function () {
    let ctx = null;
    let activeTimers = [];
    let activeNodes = [];
    let currentPlayingKey = null;
    let currentLedElId = null;

    function getCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function addTimer(fn, ms) {
      const id = setTimeout(fn, ms);
      activeTimers.push(id);
      return id;
    }

    function registerNode(node) {
      activeNodes.push(node);
    }

    function setLedVisual(ledId, lit, labelId, text) {
      if (ledId) {
        const led = document.getElementById(ledId);
        if (led) {
          if (lit) led.classList.add("is-lit");
          else led.classList.remove("is-lit");
        }
      }
      if (labelId && typeof text === "string") {
        const el = document.getElementById(labelId);
        if (el) el.textContent = text;
      }
    }

    function stopAll() {
      activeTimers.forEach(function (id) { clearTimeout(id); });
      activeTimers = [];
      activeNodes.forEach(function (n) {
        try {
          if (typeof n.stop === "function") n.stop();
        } catch (e) {}
        try {
          if (typeof n.disconnect === "function") n.disconnect();
        } catch (e) {}
      });
      activeNodes = [];
      if (currentLedElId) setLedVisual(currentLedElId, false);
      currentPlayingKey = null;
      currentLedElId = null;
      document.querySelectorAll(".morse-symbol-chip.is-active-sym").forEach(function (el) {
        el.classList.remove("is-active-sym");
      });
    }

    function playTone(freq, startOffsetSec, durationSec, peakGain, type, soundEnabled) {
      if (!soundEnabled) return;
      const audio = getCtx();
      if (!audio) return;
      try {
        const t0 = audio.currentTime + startOffsetSec;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.min(0.14, peakGain || 0.08), t0 + 0.015);
        gain.gain.setValueAtTime(Math.min(0.14, peakGain || 0.08), Math.max(t0 + 0.02, t0 + durationSec - 0.02));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(t0);
        osc.stop(t0 + durationSec + 0.01);
        registerNode(osc);
      } catch (e) {
        // Audio optional
      }
    }

    function playMorseSequence(key, digitsStr, opts) {
      stopAll();
      opts = opts || {};
      const unitMs = opts.slow ? 230 : 125;
      const ledId = opts.ledId || null;
      const statusId = opts.statusId || null;
      const stripSelector = opts.stripSelector || null;
      const soundOn = opts.soundEnabled !== false;

      currentPlayingKey = key;
      currentLedElId = ledId;

      const chars = String(digitsStr).split("");
      let cursorMs = 60;
      let symFlatIdx = 0;

      setLedVisual(ledId, false, statusId, "Signal wird gesendet…");

      chars.forEach(function (ch, charPos) {
        const pattern = MORSE_MAP[ch] || "";
        pattern.split("").forEach(function (sym) {
          const onMs = sym === "-" ? unitMs * 3 : unitMs;
          const idxCaptured = symFlatIdx;
          symFlatIdx += 1;

          addTimer(function () {
            if (currentPlayingKey !== key) return;
            setLedVisual(ledId, true);
            if (stripSelector) {
              const allSyms = document.querySelectorAll(stripSelector);
              allSyms.forEach(function (el, i) {
                el.classList.toggle("is-active-sym", i === idxCaptured);
              });
            }
            playTone(680, 0, onMs / 1000, 0.09, "sine", soundOn);
          }, cursorMs);

          addTimer(function () {
            if (currentPlayingKey !== key) return;
            setLedVisual(ledId, false);
          }, cursorMs + onMs);

          cursorMs += onMs + unitMs; // Pause innerhalb eines Zeichens
        });

        if (charPos < chars.length - 1) {
          cursorMs += unitMs * 3; // Pause zwischen zwei Ziffern
        }
      });

      addTimer(function () {
        if (currentPlayingKey !== key) return;
        setLedVisual(ledId, false, statusId, "Signal beendet – erneut abspielen?");
        document.querySelectorAll(".morse-symbol-chip.is-active-sym").forEach(function (el) {
          el.classList.remove("is-active-sym");
        });
        currentPlayingKey = null;
      }, cursorMs + 80);
    }

    function playDbDemo(dbValue, soundEnabled) {
      stopAll();
      if (!soundEnabled) return;
      if (dbValue < 70) {
        playTone(440, 0.02, 0.28, 0.04, "sine", true);
        playTone(554, 0.34, 0.32, 0.04, "sine", true);
      } else if (dbValue < 85) {
        playTone(587, 0.02, 0.25, 0.07, "triangle", true);
        playTone(587, 0.32, 0.25, 0.07, "triangle", true);
      } else {
        playTone(784, 0.02, 0.18, 0.1, "triangle", true);
        playTone(987, 0.22, 0.18, 0.1, "triangle", true);
        playTone(784, 0.44, 0.18, 0.1, "triangle", true);
        playTone(987, 0.64, 0.22, 0.1, "triangle", true);
      }
    }

    function playTrafficDemo(mode, soundEnabled) {
      stopAll();
      if (!soundEnabled) return;
      const audio = getCtx();
      if (!audio) return;

      try {
        if (mode === "free") {
          // 1. Klare Fahrradklingel (Doppel-Bing) + 2. deutliches Martinshorn (440/587 Hz)
          playTone(1560, 0.03, 0.24, 0.09, "sine", true);
          playTone(3120, 0.03, 0.18, 0.04, "sine", true);
          playTone(1560, 0.32, 0.26, 0.09, "sine", true);
          playTone(3120, 0.32, 0.18, 0.04, "sine", true);

          playTone(440, 0.72, 0.38, 0.09, "triangle", true);
          playTone(587, 1.12, 0.38, 0.09, "triangle", true);
          playTone(440, 1.52, 0.38, 0.09, "triangle", true);
          playTone(587, 1.92, 0.38, 0.09, "triangle", true);
        } else {
          // Mit Noise-Cancelling: dominante Musik übertönt stark tiefpass-gefilterte Sirene
          const beatNotes = [110, 110, 146.8, 130.8, 110, 110, 164.8, 146.8];
          beatNotes.forEach(function (freq, idx) {
            playTone(freq, idx * 0.28, 0.23, 0.12, "sawtooth", true);
            playTone(freq * 2, idx * 0.28 + 0.12, 0.12, 0.05, "triangle", true);
          });
          // Stark gedämpfte, kaum wahrnehmbare Sirene über Tiefpassfilter
          const filter = audio.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(260, audio.currentTime);
          filter.connect(audio.destination);
          registerNode(filter);
          [0.72, 1.12, 1.52, 1.92].forEach(function (startOff, i) {
            const osc = audio.createOscillator();
            const g = audio.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(i % 2 === 0 ? 440 : 587, audio.currentTime + startOff);
            g.gain.setValueAtTime(0.015, audio.currentTime + startOff);
            osc.connect(g);
            g.connect(filter);
            osc.start(audio.currentTime + startOff);
            osc.stop(audio.currentTime + startOff + 0.36);
            registerNode(osc);
          });
        }
      } catch (e) {
        // Audio optional
      }
    }

    function playFoundChime(soundEnabled) {
      if (!soundEnabled) return;
      playTone(659.25, 0.01, 0.11, 0.07, "sine", true);
      playTone(880, 0.11, 0.18, 0.07, "sine", true);
    }

    function playMissTap(soundEnabled) {
      if (!soundEnabled) return;
      playTone(250, 0.01, 0.07, 0.045, "sine", true);
      playTone(190, 0.075, 0.08, 0.04, "sine", true);
    }

    return {
      stopAll: stopAll,
      playMorseSequence: playMorseSequence,
      playDbDemo: playDbDemo,
      playTrafficDemo: playTrafficDemo,
      playFoundChime: playFoundChime,
      playMissTap: playMissTap
    };
  })();

  function createSceneUi() {
    return {
      lastClue: "",
      clueTone: "info",
      justFoundId: "",
      hintTargetId: "",
      hintStage: 0,
      hintPaidIds: {}
    };
  }

  /* ---------------- LAUFZEIT-ZUSTAND ---------------- */
  let state = {
    started: false,
    finished: false,
    station: 1, // 1..5
    digits: [null, null, null, null, null],
    mistakes: 0,
    hintsUsed: 0,
    hintVisible: false,
    soundEnabled: true,
    dossierOpen: false,
    searchFullscreenScene: "",
    searchUi: {
      s1: createSceneUi(),
      s3: createSceneUi(),
      s4: createSceneUi()
    },
    startTimeMs: 0,
    elapsedSec: 0,
    timerId: null,
    // Station 1
    s1Found: {},
    s1BlueMode: "normal",
    s1Options: [],
    s1Selected: {},
    s1Feedback: "",
    s1Solved: false,
    // Station 2
    s2Db: 85,
    s2MorseSlow: false,
    s2MorseShowCode: false,
    s2MorsePlayed: false,
    s2ShowMorseTable: false,
    s2Q1Opts: [],
    s2Q2Opts: [],
    s2Q1: null,
    s2Q2: null,
    s2Feedback: "",
    // Station 3
    s3Found: {},
    s3Myths: [],
    s3Answers: {},
    s3Feedback: "",
    // Station 4
    s4Found: {},
    s4AudioHeard: {},
    s4ActiveAudio: "",
    s4OrderIdx: 0,
    s4Tiles: [],
    s4TrafficOpts: [],
    s4TrafficChoice: null,
    s4Feedback: "",
    // Station 5
    s5MorseSlow: false,
    s5MorseShowCode: false,
    s5MorsePlayed: false,
    s5ShowMorseTable: false,
    s5QOpts: [],
    s5Choice: null,
    s5DigitSolved: false,
    s5DigitFeedback: "",
    s5KeypadInput: "",
    s5LockFeedback: "",
    lastResult: null
  };

  let fsListenersBound = false;
  let hadNativeSearchFs = false;

  function getFsIconSvg(active) {
    return active
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }

  function bindGlobalFullscreenListeners() {
    if (fsListenersBound || typeof document === "undefined") return;
    fsListenersBound = true;

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.searchFullscreenScene) {
        exitSearchFullscreen();
      }
    });

    function onFsChange() {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const host = document.getElementById("tab-escape");
      if (fsEl && host && fsEl === host) {
        hadNativeSearchFs = true;
      } else if (!fsEl && hadNativeSearchFs) {
        hadNativeSearchFs = false;
        if (state.searchFullscreenScene) {
          exitSearchFullscreen(true);
        }
      }
    }

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
  }

  function enterSearchFullscreen(sceneId) {
    bindGlobalFullscreenListeners();
    state.searchFullscreenScene = sceneId;
    if (document.body) document.body.classList.add("escape-search-fs-open");
    render();
    const host = document.getElementById("tab-escape");
    if (host && (host.requestFullscreen || host.webkitRequestFullscreen)) {
      try {
        const p = host.requestFullscreen ? host.requestFullscreen() : host.webkitRequestFullscreen();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (e) {
        // CSS-Overlay bleibt aktiv
      }
    }
  }

  function exitSearchFullscreen(skipRender) {
    const wasOpen = !!state.searchFullscreenScene;
    state.searchFullscreenScene = "";
    hadNativeSearchFs = false;
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.remove("escape-search-fs-open");
    }
    const fsEl = typeof document !== "undefined" ? (document.fullscreenElement || document.webkitFullscreenElement) : null;
    if (fsEl && fsEl.id === "tab-escape") {
      try {
        if (document.exitFullscreen) {
          const p = document.exitFullscreen();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch (e) {
        // Ignorieren
      }
    }
    if (wasOpen && !skipRender) {
      render();
    }
  }

  function toggleSearchFullscreen(sceneId) {
    if (state.searchFullscreenScene === sceneId) {
      exitSearchFullscreen();
    } else {
      enterSearchFullscreen(sceneId);
    }
  }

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

  function resetRuntimeState() {
    stopTimer();
    AudioLab.stopAll();
    exitSearchFullscreen(true);
    state.started = false;
    state.finished = false;
    state.station = 1;
    state.digits = [null, null, null, null, null];
    state.mistakes = 0;
    state.hintsUsed = 0;
    state.hintVisible = false;
    state.dossierOpen = false;
    state.searchUi = {
      s1: createSceneUi(),
      s3: createSceneUi(),
      s4: createSceneUi()
    };
    state.startTimeMs = 0;
    state.elapsedSec = 0;

    state.s1Found = {};
    state.s1BlueMode = "normal";
    state.s1Options = [];
    state.s1Selected = {};
    state.s1Feedback = "";
    state.s1Solved = false;

    state.s2Db = 85;
    state.s2MorseSlow = false;
    state.s2MorseShowCode = false;
    state.s2MorsePlayed = false;
    state.s2ShowMorseTable = false;
    state.s2Q1Opts = [];
    state.s2Q2Opts = [];
    state.s2Q1 = null;
    state.s2Q2 = null;
    state.s2Feedback = "";

    state.s3Found = {};
    state.s3Myths = [];
    state.s3Answers = {};
    state.s3Feedback = "";

    state.s4Found = {};
    state.s4AudioHeard = {};
    state.s4ActiveAudio = "";
    state.s4OrderIdx = 0;
    state.s4Tiles = [];
    state.s4TrafficOpts = [];
    state.s4TrafficChoice = null;
    state.s4Feedback = "";

    state.s5MorseSlow = false;
    state.s5MorseShowCode = false;
    state.s5MorsePlayed = false;
    state.s5ShowMorseTable = false;
    state.s5QOpts = [];
    state.s5Choice = null;
    state.s5DigitSolved = false;
    state.s5DigitFeedback = "";
    state.s5KeypadInput = "";
    state.s5LockFeedback = "";
    state.lastResult = null;
  }

  function escapeRunStorageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_escape_run_v1__" + uid;
  }

  function sanitizeSearchUiSnapshot(src) {
    const out = {};
    ["s1", "s3", "s4"].forEach(function (k) {
      const s = (src && src[k]) || createSceneUi();
      out[k] = {
        lastClue: s.lastClue || "",
        clueTone: s.clueTone || "info",
        justFoundId: "",
        hintTargetId: s.hintTargetId || "",
        hintStage: Number(s.hintStage) || 0,
        hintPaidIds: Object.assign({}, s.hintPaidIds || {})
      };
    });
    return out;
  }

  function saveRunSnapshot() {
    if (!state.started || state.finished) return;
    try {
      const curElapsed = state.startTimeMs
        ? Math.max(state.elapsedSec, Math.floor((Date.now() - state.startTimeMs) / 1000))
        : state.elapsedSec;
      const snap = {
        station: state.station,
        digits: state.digits.slice(),
        mistakes: state.mistakes,
        hintsUsed: state.hintsUsed,
        hintVisible: Boolean(state.hintVisible),
        elapsedSec: curElapsed,
        searchUi: sanitizeSearchUiSnapshot(state.searchUi),
        s1Found: Object.assign({}, state.s1Found),
        s1BlueMode: state.s1BlueMode,
        s1Selected: Object.assign({}, state.s1Selected),
        s1Solved: Boolean(state.s1Solved),
        s2Db: state.s2Db,
        s2Q1: state.s2Q1,
        s2Q2: state.s2Q2,
        s2MorsePlayed: Boolean(state.s2MorsePlayed),
        s3Found: Object.assign({}, state.s3Found),
        s3Answers: Object.assign({}, state.s3Answers),
        s4Found: Object.assign({}, state.s4Found),
        s4AudioHeard: Object.assign({}, state.s4AudioHeard),
        s4OrderIdx: state.s4OrderIdx,
        s4TrafficChoice: state.s4TrafficChoice,
        s5Choice: state.s5Choice,
        s5DigitSolved: Boolean(state.s5DigitSolved),
        s5MorsePlayed: Boolean(state.s5MorsePlayed),
        savedAt: Date.now()
      };
      localStorage.setItem(escapeRunStorageKey(), JSON.stringify(snap));
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  function loadRunSnapshot() {
    try {
      const raw = localStorage.getItem(escapeRunStorageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.station) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function clearRunSnapshot() {
    try {
      localStorage.removeItem(escapeRunStorageKey());
    } catch (e) {
      // Speicherzugriff nicht verfügbar
    }
  }

  let runPersistBound = false;
  function bindRunPersistenceListeners() {
    if (runPersistBound || typeof window === "undefined") return;
    runPersistBound = true;
    window.addEventListener("pagehide", saveRunSnapshot);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") saveRunSnapshot();
    });
  }

  function startLiveTimer() {
    stopTimer();
    bindRunPersistenceListeners();
    let tickCount = 0;
    state.timerId = setInterval(function () {
      if (!state.started || state.finished) {
        stopTimer();
        return;
      }
      state.elapsedSec = Math.floor((Date.now() - state.startTimeMs) / 1000);
      const timerEl = document.getElementById("escape-timer-val");
      if (timerEl) timerEl.textContent = formatTime(state.elapsedSec);
      tickCount += 1;
      if (tickCount % 10 === 0) {
        saveRunSnapshot();
      }
    }, 1000);
  }

  function startMission() {
    clearRunSnapshot();
    resetRuntimeState();
    state.started = true;
    state.startTimeMs = Date.now();
    state.s1Options = shuffle(S1_OPTIONS);
    state.s2Q1Opts = shuffle(S2_Q1_OPTIONS);
    state.s2Q2Opts = shuffle(S2_Q2_OPTIONS);
    state.s3Myths = shuffle(S3_MYTHS);
    state.s4Tiles = shuffle(EAR_PATH);
    state.s4TrafficOpts = shuffle(S4_TRAFFIC_OPTIONS);
    state.s5QOpts = shuffle(S5_Q_OPTIONS);

    if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");

    startLiveTimer();
    render();
  }

  function resumeMission() {
    const snap = loadRunSnapshot();
    if (!snap) {
      startMission();
      return;
    }
    resetRuntimeState();
    state.started = true;
    state.station = Math.max(1, Math.min(5, Number(snap.station) || 1));
    if (Array.isArray(snap.digits) && snap.digits.length === 5) {
      state.digits = snap.digits.slice();
    }
    state.mistakes = Number(snap.mistakes) || 0;
    state.hintsUsed = Number(snap.hintsUsed) || 0;
    state.hintVisible = Boolean(snap.hintVisible);
    state.elapsedSec = Math.max(0, Number(snap.elapsedSec) || 0);
    state.startTimeMs = Date.now() - state.elapsedSec * 1000;
    state.searchUi = sanitizeSearchUiSnapshot(snap.searchUi);

    state.s1Options = shuffle(S1_OPTIONS);
    state.s2Q1Opts = shuffle(S2_Q1_OPTIONS);
    state.s2Q2Opts = shuffle(S2_Q2_OPTIONS);
    state.s3Myths = shuffle(S3_MYTHS);
    state.s4Tiles = shuffle(EAR_PATH);
    state.s4TrafficOpts = shuffle(S4_TRAFFIC_OPTIONS);
    state.s5QOpts = shuffle(S5_Q_OPTIONS);

    state.s1Found = Object.assign({}, snap.s1Found || {});
    state.s1BlueMode = snap.s1BlueMode || "normal";
    state.s1Selected = Object.assign({}, snap.s1Selected || {});
    state.s1Solved = Boolean(snap.s1Solved);

    state.s2Db = typeof snap.s2Db === "number" ? snap.s2Db : 85;
    state.s2Q1 = snap.s2Q1 || null;
    state.s2Q2 = snap.s2Q2 || null;
    state.s2MorsePlayed = Boolean(snap.s2MorsePlayed);

    state.s3Found = Object.assign({}, snap.s3Found || {});
    state.s3Answers = Object.assign({}, snap.s3Answers || {});

    state.s4Found = Object.assign({}, snap.s4Found || {});
    state.s4AudioHeard = Object.assign({}, snap.s4AudioHeard || {});
    state.s4OrderIdx = Math.max(0, Math.min(EAR_PATH.length, Number(snap.s4OrderIdx) || 0));
    state.s4TrafficChoice = snap.s4TrafficChoice || null;

    state.s5Choice = snap.s5Choice || null;
    state.s5DigitSolved = Boolean(snap.s5DigitSolved);
    state.s5MorsePlayed = Boolean(snap.s5MorsePlayed);

    if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");

    startLiveTimer();
    render();
  }

  function recordMistake() {
    state.mistakes += 1;
    if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("wrong");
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
      if (state.soundEnabled) window.OpticLab.Game.playSound("combo");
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
    AudioLab.stopAll();
    exitSearchFullscreen(true);
    state.station = num;
    state.hintVisible = false;
    render();
  }

  function getMaxReachableStation() {
    let unlocked = 1;
    for (let i = 0; i < 4; i++) {
      if (state.digits[i] !== null) unlocked = i + 2;
      else break;
    }
    return Math.min(5, unlocked);
  }

  function getStationHint(station) {
    const hints = {
      1: "Tipp (Smartphones & Blaulicht): Klicke im Suchbild auf Fenster, Handy und Laptop. Ein Blaulichtfilter hilft etwas, ersetzt aber NICHT die 30–60 Min. Bildschirmpause vorm Schlafen. Gesucht sind die 3 echten Schutzregeln (20-20-20, 2 Std. Tageslicht, Abend-Pause).",
      2: "Tipp (Morse-Funk & Dezibel): ▬ ● ● ● ● steht für 6, ▬ ▬ ▬ ▬ ▬ für 0 → 60/60-Regel! In der Hörschnecke sitzen Haarsinneszellen, die ab 85 dB dauerhaft abknicken.",
      3: "Tipp (Werkbank-Suchbild): Hinter dunklem Glas ohne UV-400 weitet sich die Pupille! Leitungswasser enthält gefährliche Amöben für Kontaktlinsen. Laserpointer & fehlende Schutzbrille sind echte Gefahren.",
      4: "Tipp (Radweg & Ohr): Im Straßenverkehr (§ 23 StVO) dürfen Kopfhörer niemals Sirenen, Klingeln oder E-Autos überdecken. Schallweg: Ohrmuschel/Gehörgang → Trommelfell → Gehörknöchelchen → Hörschnecke → Hörnerv → Gehirn.",
      5: "Tipp (Morse-Tresor): Fünf kurze Signale (● ● ● ● ●) stehen im Morse-Alphabet für die 5 – genau die Einerziffer der 85-dB-Grenze! Gib danach alle 5 Ziffern (2-6-4-8-5) ein."
    };
    return hints[station] || "";
  }

  /* ---------------- RENDER HELFER: SUCHBILD, MORSE, DOSSIER ---------------- */
  function resolveSceneImg(key) {
    const isGta = typeof document !== "undefined" && document.body && document.body.classList.contains("theme-gta6");
    if (key === "bedroom") return isGta ? "images/gta-escape-bedroom.jpg?v=de39" : "images/escape-scene-bedroom.jpg";
    if (key === "eyehazards") return isGta ? "images/gta-escape-eyehazards.jpg?v=de39" : "images/escape-scene-eyehazards.jpg";
    return isGta ? "images/gta-escape-bike.jpg?v=de39" : "images/escape-scene-bike-traffic.jpg";
  }

  function getSearchProximity(pctX, pctY, hotspots, foundMap) {
    let minDist = Infinity;
    hotspots.forEach(function (h) {
      if (foundMap[h.id]) return;
      const hw = (h.w || 22) / 2;
      const hh = (h.h || 28) / 2;
      const dx = Math.max(h.x - hw - pctX, 0, pctX - (h.x + hw));
      const dy = Math.max(h.y - hh - pctY, 0, pctY - (h.y + hh)) * (9 / 16);
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) minDist = dist;
    });
    if (!isFinite(minDist)) return null;
    if (minDist <= 0.5) return { dist: minDist, level: "lock", label: "Direkt am Ziel!", icon: "🎯", bars: 3 };
    if (minDist <= 6) return { dist: minDist, level: "hot", label: "Ganz nah!", icon: "🔥", bars: 3 };
    if (minDist <= 13) return { dist: minDist, level: "warm", label: "Wärmer", icon: "🌡️", bars: 2 };
    return { dist: minDist, level: "cold", label: "Kalt", icon: "❄️", bars: 1 };
  }

  function updateRadarPill(radarEl, prox) {
    if (!radarEl) return;
    radarEl.classList.remove("is-cold", "is-warm", "is-hot", "is-lock");
    const textEl = radarEl.querySelector(".radar-text");
    if (!prox) {
      if (textEl) textEl.textContent = "Such-Radar";
      return;
    }
    radarEl.classList.add("is-" + prox.level);
    if (textEl) textEl.textContent = prox.icon + " " + prox.label;
  }

  function renderSearchScene(cfg) {
    const ui = state.searchUi[cfg.sceneId] || createSceneUi();
    const foundCount = cfg.hotspots.filter(function (h) { return !!cfg.foundMap[h.id]; }).length;
    const allFound = foundCount === cfg.hotspots.length;
    const isFs = state.searchFullscreenScene === cfg.sceneId;

    const spotsHtml = cfg.hotspots.map(function (h) {
      const found = !!cfg.foundMap[h.id];
      const justFound = found && ui.justFoundId === h.id;
      const hintPulse = !found && ui.hintStage === 2 && ui.hintTargetId === h.id;
      return `
        <button
          type="button"
          class="escape-hotspot ${found ? "is-found" : ""} ${justFound ? "is-just-found" : ""} ${hintPulse ? "is-hint-pulse" : ""}"
          style="left:${h.x}%; top:${h.y}%; width:${h.w || 22}%; height:${h.h || 28}%;"
          data-hotspot-scene="${cfg.sceneId}"
          data-hotspot-id="${h.id}"
          aria-label="${found ? h.title : "Versteckte Spur im Suchbild"}"
          title="${found ? h.title : "Im Bild suchen &amp; antippen"}">
          <span class="hotspot-ping" aria-hidden="true"></span>
          <span class="hotspot-core">${found ? "✓" : ""}</span>
          ${justFound ? '<span class="hotspot-hit-pop" aria-hidden="true">✓ Gefunden!</span>' : ""}
        </button>
      `;
    }).join("");

    const pillsHtml = cfg.hotspots.map(function (h, idx) {
      const found = !!cfg.foundMap[h.id];
      if (!found) {
        return `<span class="escape-clue-pill is-hidden-slot">❓ Gefahr ${idx + 1}</span>`;
      }
      const justFound = ui.justFoundId === h.id;
      return `
        <button
          type="button"
          class="escape-clue-pill is-found ${justFound ? "is-just-found" : ""}"
          data-hotspot-scene="${cfg.sceneId}"
          data-hotspot-id="${h.id}">
          ✓ ${h.title}
        </button>
      `;
    }).join("");

    let hintCtrlHtml = "";
    if (allFound) {
      hintCtrlHtml = `<span class="status-pill status-ok">✓ Alle ${cfg.hotspots.length} entdeckt</span>`;
    } else if (ui.hintStage === 1) {
      hintCtrlHtml = `<button type="button" class="btn btn-secondary btn-sm escape-hint-stage2-btn" data-scene-hint="${cfg.sceneId}">💡 Ort im Bild zeigen (−40 Pkt.)</button>`;
    } else if (ui.hintStage === 2) {
      hintCtrlHtml = `<span class="status-pill status-warn">✨ Markierung im Bild aktiv</span>`;
    } else {
      hintCtrlHtml = `<button type="button" class="btn btn-ghost btn-sm" data-scene-hint="${cfg.sceneId}">🔍 Suchhilfe</button>`;
    }

    const doneBannerHtml = isFs && allFound
      ? `
        <div class="escape-fs-done-bar">
          <button type="button" class="btn btn-primary" data-scene-fs-done="${cfg.sceneId}">
            ✓ Alle Gefahren entdeckt! Weiter zur Aufgabe →
          </button>
        </div>
      `
      : "";

    return `
      <div class="escape-search-scene ${isFs ? "is-search-fullscreen" : ""}" data-search-scene="${cfg.sceneId}">
        <div class="escape-scene-header">
          <div>
            <strong>${cfg.headline}</strong>
            <span class="muted-note"> (${foundCount} / ${cfg.hotspots.length} Spuren im Bild entdeckt)</span>
          </div>
          ${hintCtrlHtml}
        </div>

        <div class="escape-scene-stage" data-scene-stage="${cfg.sceneId}">
          <img src="${cfg.img}" alt="${cfg.alt}" class="escape-scene-img" />
          ${spotsHtml}
          ${!allFound ? `<span class="escape-proximity-halo" data-scene-halo="${cfg.sceneId}" aria-hidden="true"></span>
          <div class="escape-radar-pill" data-scene-radar="${cfg.sceneId}" aria-hidden="true">
            <span class="radar-dot"></span>
            <span class="radar-bars"><i></i><i></i><i></i></span>
            <span class="radar-text">Such-Radar</span>
          </div>` : ""}
          <button
            type="button"
            class="stage-fs-icon-btn ${isFs ? "is-active" : ""}"
            data-scene-fs-toggle="${cfg.sceneId}"
            aria-pressed="${isFs ? "true" : "false"}"
            aria-label="${isFs ? "Vollbildmodus beenden" : "Suchbild im Vollbild öffnen"}"
            title="${isFs ? "Vollbild beenden" : "Vollbildmodus"}">
            ${getFsIconSvg(isFs)}
          </button>
        </div>

        <div id="escape-clue-box-${cfg.sceneId}" class="callout escape-clue-callout is-tone-${ui.clueTone || "info"} ${ui.lastClue ? "is-visible" : "is-empty"}" aria-live="polite">${ui.lastClue || ""}</div>

        ${doneBannerHtml}

        <div class="escape-clue-pills">${pillsHtml}</div>
      </div>
    `;
  }

  function renderMorseTable(prefix, isOpen) {
    const cells = MORSE_DIGITS.map(function (m) {
      return `
        <div class="morse-table-cell">
          <span class="morse-table-digit">${m.digit}</span>
          <span class="morse-table-code">${m.visual}</span>
        </div>
      `;
    }).join("");

    return `
      <div class="morse-table-wrap">
        <button type="button" class="btn btn-ghost btn-sm" data-morse-table-toggle="${prefix}">
          ${isOpen ? "▲ Morse-Tabelle ausblenden" : "📖 Morse-Code-Tabelle (0–9) anzeigen"}
        </button>
        ${isOpen ? `<div class="morse-table-grid">${cells}</div>` : ""}
      </div>
    `;
  }

  function renderMorseConsole(cfg) {
    const chars = String(cfg.codeDigits).split("");
    const symbolsHtml = chars.map(function (ch) {
      const pat = MORSE_MAP[ch] || "";
      const syms = pat.split("").map(function (s) {
        const isDash = s === "-";
        return `<span class="morse-symbol-chip ${isDash ? "is-dash" : "is-dot"}" data-morse-sym="${cfg.id}">${isDash ? "▬" : "●"}</span>`;
      }).join("");
      return `<span class="morse-char-group">${syms}</span>`;
    }).join(`<span class="morse-char-sep">|</span>`);

    return `
      <div class="morse-console">
        <div class="morse-console-top">
          <div class="morse-led-wrap">
            <div class="morse-led" id="${cfg.ledId}" aria-hidden="true"></div>
            <div>
              <strong>${cfg.title}</strong>
              <div class="morse-status-text" id="${cfg.statusId}">
                ${cfg.played ? "Signal bereit – erneut abspielen oder Morse-Tabelle prüfen" : "Tippe auf „Signal abspielen“ und achte auf Ton &amp; Lampe!"}
              </div>
            </div>
          </div>
          <div class="morse-controls">
            <button type="button" class="btn btn-primary btn-sm" data-morse-play="${cfg.id}">▶ Morse-Signal abspielen</button>
            <button type="button" class="btn btn-secondary btn-sm ${cfg.slow ? "is-active-toggle" : ""}" data-morse-slow="${cfg.id}">
              🐢 ${cfg.slow ? "Langsam: AN" : "Langsam"}
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-morse-stop="${cfg.id}">⏹ Stopp</button>
          </div>
        </div>

        <div class="morse-visual-row">
          <button type="button" class="btn btn-ghost btn-sm" data-morse-reveal="${cfg.id}">
            ${cfg.showCode ? "🙈 Visuellen Morse-Streifen verbergen" : "👁️ Morse-Streifen zum Mitlesen einblenden (barrierefrei)"}
          </button>
          ${cfg.showCode ? `<div class="morse-symbols-bar">${symbolsHtml}</div>` : ""}
        </div>

        ${renderMorseTable(cfg.id, cfg.showTable)}
      </div>
    `;
  }

  function renderScienceDossier(compactHeading) {
    const cardsHtml = SCIENCE_DOSSIER.map(function (item) {
      const barsHtml = item.bars.map(function (b) {
        return `
          <div class="stat-bar-row">
            <div class="stat-bar-meta">
              <span>${b.label}</span>
              <strong>${b.value}</strong>
            </div>
            <div class="stat-bar-track">
              <div class="stat-bar-fill tone-${b.tone}" style="width:${b.pct}%;"></div>
            </div>
          </div>
        `;
      }).join("");

      const linksHtml = item.links.map(function (lnk) {
        return `<a class="dossier-link-chip" href="${lnk.url}" target="_blank" rel="noopener noreferrer">↗ ${lnk.label}</a>`;
      }).join("");

      return `
        <article class="dossier-card">
          <div class="dossier-card-head">
            <span class="exp-badge">${item.icon} ${item.badge}</span>
            <h4>${item.title}</h4>
          </div>
          <p class="dossier-fact">${item.fact}</p>
          <div class="dossier-bars">${barsHtml}</div>
          <div class="dossier-links">
            <span class="dossier-source-label">Weiterlesen (externe Quellen):</span>
            <div class="dossier-links-row">${linksHtml}</div>
          </div>
        </article>
      `;
    }).join("");

    return `
      <section class="card science-dossier" id="escape-science-dossier">
        <div class="dossier-header">
          <div>
            <span class="eyebrow">Wissenschaft, Statistiken &amp; echte Artikel · Klasse 8</span>
            <h3>${compactHeading || "📊 Fakten-Check &amp; Quellen-Dossier: Auge &amp; Ohr"}</h3>
            <p class="muted-note">Schülergerecht aufbereitete Zahlen von WHO, Umweltbundesamt, BVA/DOG, AOK &amp; ADAC/ADFC. Links öffnen sicher in einem neuen Tab.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm dossier-close-btn" id="escape-dossier-close-btn" aria-label="Statistik-Bereich zuklappen">✕ Zuklappen</button>
        </div>
        <div class="dossier-grid">${cardsHtml}</div>
      </section>
    `;
  }

  function renderDossierTeaser(context) {
    const isVictory = context === "victory";
    const question = isVictory
      ? "Wie stark bedrohen Smartphones, Lärm &amp; Kopfhörer junge Augen und Ohren wirklich?"
      : "Fast jeder Zweite bald kurzsichtig &amp; 1 Milliarde junge Ohren in Gefahr – stimmt das wirklich?";
    const heading = isVictory
      ? "📊 Fakten-Check, Statistiken &amp; externe Artikel zum Weiterlesen"
      : "📊 Hintergrund-Statistiken &amp; externe Artikel (WHO, UBA, BVA, ADAC)";

    return `
      <div class="dossier-teaser-wrap">
        <button
          type="button"
          class="dossier-teaser-btn ${state.dossierOpen ? "is-open" : ""}"
          id="escape-dossier-teaser-btn"
          aria-expanded="${state.dossierOpen ? "true" : "false"}"
          aria-controls="escape-science-dossier">
          <span class="dossier-teaser-icon" aria-hidden="true">📊</span>
          <span class="dossier-teaser-copy">
            <span class="dossier-teaser-eyebrow">Fakten-Check &amp; echte Studien · Klasse 8</span>
            <span class="dossier-teaser-question">${question}</span>
          </span>
          <span class="dossier-teaser-cta">${state.dossierOpen ? "Zuklappen ▲" : "Statistiken aufdecken ↓"}</span>
        </button>
        ${state.dossierOpen ? renderScienceDossier(heading) : ""}
      </div>
    `;
  }

  function bindDossierToggleEvents() {
    const teaserBtn = document.getElementById("escape-dossier-teaser-btn");
    if (teaserBtn) {
      teaserBtn.addEventListener("click", function () {
        state.dossierOpen = !state.dossierOpen;
        if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
        render();
      });
    }

    const closeBtn = document.getElementById("escape-dossier-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        state.dossierOpen = false;
        if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
        render();
      });
    }
  }

  /* ---------------- HAUPT-RENDERING ---------------- */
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

    const maxReachable = getMaxReachableStation();
    const mapHtml = ROOM_META.map(function (room) {
      const solved = state.digits[room.num - 1] !== null;
      const active = state.station === room.num;
      const canJump = room.num <= maxReachable;
      return `
        <button
          type="button"
          class="room-node ${active ? "is-active" : ""} ${solved ? "is-solved" : ""} ${!canJump ? "is-locked" : ""}"
          data-jump-station="${room.num}"
          ${!canJump ? "disabled" : ""}>
          <span class="room-node-icon">${solved ? "✓" : room.icon}</span>
          <span class="room-node-label">${room.num}. ${room.short}</span>
        </button>
      `;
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
            <button type="button" class="btn btn-ghost btn-sm" id="escape-sound-btn">${state.soundEnabled ? "🔊 Ton an" : "🔇 Stumm"}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="escape-dossier-toggle">${state.dossierOpen ? "📊 Dossier schließen" : "📊 Fakten-Dossier"}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="escape-restart-btn">Neu starten</button>
          </div>
          <div class="escape-code-bar">
            <span class="code-label">Notfall-Code:</span>
            <div class="code-slots">${codeSlotsHtml}</div>
          </div>
        </div>

        <nav class="escape-room-map" aria-label="Escape-Room-Stationen">
          ${mapHtml}
        </nav>

        ${state.dossierOpen ? renderScienceDossier("📊 Fakten-Dossier (während der Mission)") : ""}

        <div class="card escape-station-card" id="escape-station-card">
          <div class="escape-hint-row">
            <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="escape-station-card" aria-pressed="false" title="Station vorlesen">🔊 Vorlesen</button>
            <button type="button" class="btn btn-secondary btn-sm" id="escape-hint-btn" ${state.hintVisible ? "disabled" : ""}>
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
    saveRunSnapshot();
  }

  function renderIntro(root) {
    const savedRun = loadRunSnapshot();
    const solvedDigits = savedRun && Array.isArray(savedRun.digits)
      ? savedRun.digits.filter(function (d) { return d !== null; }).length
      : 0;
    const savedStation = savedRun ? Math.max(1, Math.min(5, Number(savedRun.station) || 1)) : 1;
    const savedTime = savedRun ? formatTime(Number(savedRun.elapsedSec) || 0) : "00:00";

    const actionHtml = savedRun
      ? `
        <div class="escape-resume-box" id="escape-resume-box">
          <div class="escape-resume-info">
            <span class="status-pill status-good">💾 Spielstand automatisch gesichert</span>
            <p style="margin: 6px 0 0;">
              Du warst bereits bei <strong>Station ${savedStation} von 5</strong> (<strong>${solvedDigits} / 5 Code-Ziffern</strong> · Zeit: <strong class="mono-readout">${savedTime}</strong>).
            </p>
          </div>
          <div class="escape-resume-actions">
            <button type="button" class="btn btn-primary btn-lg" id="escape-resume-btn">▶ Mission fortsetzen (Station ${savedStation})</button>
            <button type="button" class="btn btn-ghost" id="escape-start-btn">🔄 Neu starten</button>
          </div>
        </div>
      `
      : `<button type="button" class="btn btn-primary btn-lg" id="escape-start-btn">▶ Escape Room starten!</button>`;

    root.innerHTML = `
      <div class="escape-shell">
        <div class="card arcade-stage-card">
          <div class="arcade-intro">
            <span class="eyebrow">Biologie Klasse 8 · Gymnasium Sachsen · Interaktive Multimedia-Mission</span>
            <h2>🚨 Sinnes-Alarm: Geheimlabor Auge &amp; Ohr</h2>
            <p class="section-lead">
              <strong>Die Mission:</strong> Im Biologie-Labor ist das Sicherheitsschloss verriegelt! Durchsuche <strong>Wimmelbilder nach versteckten Gefahren</strong>, entschlüssle echte <strong>Morse-Funksprüche (Ton &amp; Licht)</strong>, teste den <strong>Blaulichtfilter-Simulator</strong> und höre den Unterschied beim <strong>Fahrradfahren mit &amp; ohne Kopfhörer</strong>!
            </p>
            <div class="arcade-rules-row">
              <div class="rule-pill">🔍 3 interaktive Suchbilder</div>
              <div class="rule-pill">📻 Töne &amp; Morsesignale</div>
              <div class="rule-pill">📱 Blaulichtfilter-Labor</div>
              <div class="rule-pill">🚴 Kopfhörer im Verkehr</div>
            </div>
            <div class="callout callout-info" style="text-align:left; max-width: 720px;">
              <strong>Hinweis für iPad &amp; Klassenraum:</strong> Schalte deinen Ton gerne moderat an – alle Lautstärke-Demos sind sicher begrenzt, und jedes Morse-Rätsel blinkt zusätzlich über die <strong>Signallampe</strong>, sodass du auch stumm spielen kannst!
            </div>
            ${actionHtml}
          </div>
        </div>
        ${renderDossierTeaser("intro")}
      </div>
    `;
    const resumeBtn = document.getElementById("escape-resume-btn");
    if (resumeBtn) resumeBtn.addEventListener("click", resumeMission);
    document.getElementById("escape-start-btn").addEventListener("click", startMission);
    bindDossierToggleEvents();
  }

  /* ---------------- STATION 1: SUCHBILD & BLAULICHTFILTER ---------------- */
  function renderStation1() {
    const activeMode = BLUELIGHT_MODES[state.s1BlueMode] || BLUELIGHT_MODES.normal;
    const modeButtons = Object.keys(BLUELIGHT_MODES).map(function (k) {
      const m = BLUELIGHT_MODES[k];
      return `
        <button type="button" class="seg-btn ${state.s1BlueMode === m.id ? "is-active" : ""}" data-bluelight-mode="${m.id}">
          ${m.label}
        </button>
      `;
    }).join("");

    const s1Opts = state.s1Options.length > 0 ? state.s1Options : S1_OPTIONS;
    const listHtml = s1Opts.map(function (opt) {
      const selected = !!state.s1Selected[opt.id];
      return `
        <button type="button" class="choice-check-card ${selected ? "is-checked" : ""}" data-s1-opt="${opt.id}" ${state.s1Solved ? "disabled" : ""}>
          <span class="check-box" aria-hidden="true">${selected ? "✓" : ""}</span>
          <span>${opt.text}</span>
        </button>
      `;
    }).join("");

    const sceneHtml = renderSearchScene({
      sceneId: "s1",
      headline: "Aufgabe 1A · Suchbild: Finde die 3 versteckten Hinweise im Jugendzimmer!",
      img: resolveSceneImg("bedroom"),
      alt: "Jugendzimmer bei Nacht mit Smartphone im Bett, verdunkeltem Fenster und Laptop auf dem Schreibtisch",
      hotspots: S1_HOTSPOTS,
      foundMap: state.s1Found
    });

    return `
      <span class="exp-badge">Station 1 von 5 · Suchbild, Blaulichtfilter &amp; Kurzsichtigkeit</span>
      <h2>📱 Blaulicht-Falle &amp; Schulmyopie entschärfen</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Untersuche zuerst die Nacht-Szene im Jugendzimmer, vergleiche im Simulator die echte Wirkung eines <strong>Blaulichtfilters</strong> und wähle anschließend die <strong>3 biologisch richtigen Schutzregeln</strong>.
      </p>

      ${sceneHtml}

      <div class="bluelight-sim">
        <div class="bluelight-sim-head">
          <strong>Aufgabe 1B · Blaulichtfilter-Simulator (AOK &amp; Schlafforschung)</strong>
          <span class="muted-note">Teste die 3 Abend-Einstellungen am Smartphone:</span>
        </div>
        <div class="bluelight-mode-btns">${modeButtons}</div>
        <div class="bluelight-preview-grid">
          <div class="bluelight-phone-screen ${activeMode.tintClass}">
            <div class="bluelight-phone-notch" aria-hidden="true"></div>
            <div class="bluelight-phone-body">
              <strong>${activeMode.label}</strong>
              <p>${activeMode.screenText}</p>
            </div>
          </div>
          <div class="bluelight-analysis">
            <div class="melatonin-meter">
              <div class="stat-bar-meta">
                <span>Schlafhormon Melatonin-Aktivität</span>
                <strong style="color:${activeMode.color};">${activeMode.melatonin} %</strong>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${activeMode.melatonin}%; background:${activeMode.color};"></div>
              </div>
            </div>
            <p class="bluelight-explain">${activeMode.summary}</p>
            <div class="mini-stat-strip">
              📊 <strong>Studien-Fakt:</strong> In Deutschland sind ca. <strong>25–33 % der Jugendlichen</strong> kurzsichtig (WHO-Prognose 2050: weltweit bis ~50 %). <strong>2 Std. Tageslicht</strong> täglich draußen schützt am besten!
            </div>
          </div>
        </div>
      </div>

      <h3 style="margin: 16px 0 8px;">Aufgabe 1C · Wähle genau die 3 wissenschaftlich sinnvollen Schutzregeln aus:</h3>
      <div class="choice-check-grid">${listHtml}</div>

      ${state.s1Feedback ? `<div style="margin-top:14px;">${state.s1Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${state.s1Solved
          ? `<button type="button" class="btn btn-primary btn-lg" id="s1-next-btn">Code-Ziffer 2 sichern &amp; weiter zu Station 2 →</button>`
          : `<button type="button" class="btn btn-primary" id="s1-check-btn">Auswahl überprüfen</button>`}
      </div>
    `;
  }

  /* ---------------- STATION 2: DEZIBEL-LABOR & MORSE-FUNKSIGNAL ---------------- */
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
      return `<button type="button" class="arcade-option-btn ${cls}" data-s2-q1="${opt.id}" ${q1Solved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const q2Html = q2Opts.map(function (opt) {
      const cls = state.s2Q2 === opt.id ? (opt.correct ? "is-correct" : "is-wrong") : "";
      return `<button type="button" class="arcade-option-btn ${cls}" data-s2-q2="${opt.id}" ${q2Solved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const bothSolved = q1Solved && q2Solved;

    const morseHtml = renderMorseConsole({
      id: "s2morse",
      ledId: "s2-morse-led",
      statusId: "s2-morse-status",
      title: "📻 Funkspruch aus dem Hörlabor (2 Ziffern im Morse-Code)",
      codeDigits: "60",
      slow: state.s2MorseSlow,
      played: state.s2MorsePlayed,
      showCode: state.s2MorseShowCode,
      showTable: state.s2ShowMorseTable
    });

    return `
      <span class="exp-badge">Station 2 von 5 · Dezibel-Labor, WHO-Zahlen &amp; Morse-Funkspruch</span>
      <h2>🎧 Kopfhörer-Alarm &amp; Morse-Notruf</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Teste den Dezibel-Regler samt sicherer Ton-Demo und entschlüssle den <strong>2-stelligen Morse-Funkspruch</strong> der Gehörschutz-Regel!
      </p>

      <div class="db-meter-card">
        <div class="db-top">
          <strong>Schalldruckpegel testen: <span id="s2-db-val" class="mono-readout">${state.s2Db} dB</span></strong>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span class="status-pill" id="s2-db-zone" style="background:${info.color}; color:#fff;">${info.zone}</span>
            <button type="button" class="btn btn-secondary btn-sm" id="s2-db-sound-btn">🔊 Ton-Demo</button>
          </div>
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
        <div class="mini-stat-strip" style="margin-top:10px;">
          📊 <strong>WHO &amp; Umweltbundesamt:</strong> Weltweit sind rund <strong>1 Milliarde junge Menschen (12–34 J.)</strong> durch laute Musik &amp; Kopfhörer hörgefährdet; in Deutschland zeigt bereits <strong>jedes 8. Kind (ca. 13 %)</strong> eine auffällige Hörminderung!
        </div>
      </div>

      ${morseHtml}

      <div class="station-q-block">
        <h3>Frage 2A: Welche Sinneszellen in der Hörschnecke knicken bei Dauerlärm ab 85 dB ab und wachsen NIE wieder nach?</h3>
        <div class="arcade-options-grid">${q1Html}</div>
      </div>

      <div class="station-q-block">
        <h3>Frage 2B: Welche 2-stellige Zahl sendet der Morse-Funkspruch oben – und welche Schutzregel gehört dazu?</h3>
        <div class="arcade-options-grid">${q2Html}</div>
      </div>

      ${state.s2Feedback ? `<div style="margin-top:12px;">${state.s2Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${bothSolved
          ? `<button type="button" class="btn btn-primary btn-lg" id="s2-next-btn">Code-Ziffer 6 sichern &amp; weiter zu Station 3 →</button>`
          : `<span class="muted-note">Beantworte Frage 2A und 2B richtig, um Ziffer 6 freizuschalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 3: GEFAHREN-SUCHBILD & MYTHEN-SCANNER ---------------- */
  function renderStation3() {
    const sceneHtml = renderSearchScene({
      sceneId: "s3",
      headline: "Aufgabe 3A · Labor-Suchbild: Tippe alle 4 Alltagsgegenstände auf der Werkbank an!",
      img: resolveSceneImg("eyehazards"),
      alt: "Laborwerkbank mit dunkler Sonnenbrille, grünem Laserpointer, Kontaktlinsenbehälter am Wasserhahn und Labor-Schutzbrille",
      hotspots: S3_HOTSPOTS,
      foundMap: state.s3Found
    });

    const myths = state.s3Myths.length > 0 ? state.s3Myths : S3_MYTHS;
    const rowsHtml = myths.map(function (m, idx) {
      const chosen = state.s3Answers[m.id];
      const isRight = chosen === m.answer;
      const spotted = !!state.s3Found[m.id];
      return `
        <div class="myth-row ${chosen ? (isRight ? "is-right" : "is-wrong") : ""} ${spotted ? "is-spotted" : ""}">
          <div class="myth-text">
            <div class="myth-head-row">
              <strong>Aussage ${idx + 1}: ${m.title}</strong>
              ${spotted ? `<span class="spotted-tag">✓ Im Suchbild gefunden</span>` : `<span class="spotted-tag is-pending">🔍 Im Bild suchen</span>`}
            </div>
            <div>${m.statement}</div>
            ${chosen ? `<p class="myth-explain">${m.explain}</p>` : ""}
          </div>
          <div class="myth-btns">
            <button type="button" class="seg-btn ${chosen === "true" ? "is-active" : ""}" data-s3-id="${m.id}" data-s3-val="true">✓ Stimmt</button>
            <button type="button" class="seg-btn ${chosen === "myth" ? "is-active" : ""}" data-s3-id="${m.id}" data-s3-val="myth">✗ Gefährlicher Irrtum!</button>
          </div>
        </div>
      `;
    }).join("");

    const allSolved = S3_MYTHS.every(function (m) {
      return state.s3Answers[m.id] === m.answer;
    });

    return `
      <span class="exp-badge">Station 3 von 5 · Suchbild Werkbank, Laserpointer &amp; UV-400</span>
      <h2>☀️ Gefahren-Werkbank &amp; Mythen-Scanner</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Finde die 4 versteckten Gegenstände auf der Labor-Werkbank und prüfe danach jede Aussage im Mythen-Scanner: <strong>Stimmt</strong> oder <strong>gefährlicher Irrtum</strong>?
      </p>

      ${sceneHtml}

      <h3 style="margin: 16px 0 10px;">Aufgabe 3B · Mythen-Scanner (${S3_MYTHS.filter(function (m) { return state.s3Answers[m.id] === m.answer; }).length} / 4 gelöst)</h3>
      <div class="myth-list">${rowsHtml}</div>

      ${state.s3Feedback ? `<div style="margin-top:12px;">${state.s3Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${allSolved
          ? `<button type="button" class="btn btn-primary btn-lg" id="s3-next-btn">Code-Ziffer 4 sichern (UV-400) &amp; weiter zu Station 4 →</button>`
          : `<span class="muted-note">Kläre alle 4 Aussagen richtig auf, um Ziffer 4 zu erhalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 4: RADWEG-SUCHBILD, KOPFHÖRER-AUDIO & SCHALLWEG ---------------- */
  function renderStation4() {
    const sceneHtml = renderSearchScene({
      sceneId: "s4",
      headline: "Aufgabe 4A · Radweg-Suchbild: Tippe alle 3 Gefahrenquellen in der Verkehrsszene an!",
      img: resolveSceneImg("bike"),
      alt: "Stadtstraße mit E-Auto am Zebrastreifen, Radfahrer mit Over-Ear-Kopfhörern und Rettungswagen mit Blaulicht",
      hotspots: S4_HOTSPOTS,
      foundMap: state.s4Found
    });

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
        <button type="button" class="light-tile ${used ? "is-used" : ""}" data-s4-tile="${t.id}" ${used ? "disabled" : ""}>
          <strong>${t.name}</strong>
          <span>${t.hint}</span>
        </button>
      `;
    }).join("");

    const trafficOpts = state.s4TrafficOpts.length > 0 ? state.s4TrafficOpts : S4_TRAFFIC_OPTIONS;
    const trafficSolved = state.s4TrafficChoice === "block";
    const trafficHtml = trafficOpts.map(function (opt) {
      const cls = state.s4TrafficChoice === opt.id ? (opt.correct ? "is-correct" : "is-wrong") : "";
      return `<button type="button" class="arcade-option-btn ${cls}" data-s4-traffic="${opt.id}" ${trafficSolved ? "disabled" : ""}>${opt.text}</button>`;
    }).join("");

    const pathDone = state.s4OrderIdx >= EAR_PATH.length;
    const allDone = pathDone && trafficSolved;

    return `
      <span class="exp-badge">Station 4 von 5 · Fahrrad-Suchbild, Hörtest &amp; Schallweg</span>
      <h2>🚴 Radweg-Gefahr &amp; Schallweg im Ohr</h2>
      <p class="section-lead" style="margin-bottom: 12px;">
        Entdecke zuerst die Gefahren im Straßenverkehr, <strong>höre selbst den Unterschied</strong> mit und ohne Kopfhörer und bringe danach den Schallweg in die richtige Reihenfolge!
      </p>

      ${sceneHtml}

      <div class="traffic-audio-box">
        <div class="traffic-audio-head">
          <strong>Aufgabe 4B · Akustik-Test: Fahrradfahren mit vs. ohne Kopfhörer</strong>
          <span class="muted-note">Vergleiche beide Situationen (sichere Lautstärke):</span>
        </div>
        <div class="traffic-audio-btns">
          <button type="button" class="btn ${state.s4ActiveAudio === "free" ? "btn-primary" : "btn-secondary"} traffic-audio-btn" data-traffic-audio="free">
            🔊 Ohne Kopfhörer anhören (Klingel + Sirene) ${state.s4AudioHeard.free ? "✓" : ""}
          </button>
          <button type="button" class="btn ${state.s4ActiveAudio === "headphones" ? "btn-primary" : "btn-secondary"} traffic-audio-btn" data-traffic-audio="headphones">
            🎧 Mit Noise-Cancelling anhören (Musik übertönt Sirene!) ${state.s4AudioHeard.headphones ? "✓" : ""}
          </button>
        </div>
        <div class="mini-stat-strip">
          ⚖️ <strong>ADAC &amp; ADFC zu § 23 Abs. 1 StVO:</strong> Musik über Kopfhörer ist auf dem Rad nicht pauschal verboten, <strong>aber</strong> sobald Warnsignale (Klingel, Hupe, Martinshorn, leises E-Auto) überhört werden, ist das verboten – es drohen Bußgeld und bei Unfällen <strong>Mitschuld</strong>!
        </div>
      </div>

      <div class="station-q-block" style="margin-top: 16px;">
        <h3>Aufgabe 4C · Kopfhörer auf dem Fahrrad &amp; E-Scooter: Was gilt rechtlich und biologisch?</h3>
        <div class="arcade-options-grid">${trafficHtml}</div>
      </div>

      <h3 style="margin: 18px 0 8px;">Aufgabe 4D · Schallweg bis ins Gehirn (${state.s4OrderIdx} / ${EAR_PATH.length})</h3>
      <div class="lightpath-slots" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 10px;">${slotsHtml}</div>
      <div class="lightpath-bank" style="grid-template-columns: repeat(3, 1fr);">${tilesHtml}</div>

      ${state.s4Feedback ? `<div style="margin-top:12px;">${state.s4Feedback}</div>` : ""}

      <div class="quiz-actions" style="margin-top: 16px;">
        ${allDone
          ? `<button type="button" class="btn btn-primary btn-lg" id="s4-next-btn">Code-Ziffer 8 sichern &amp; zum Morse-Tresor →</button>`
          : `<span class="muted-note">Beantworte Aufgabe 4C und ordne alle 6 Stationen bei 4D, um Ziffer 8 zu erhalten.</span>`}
      </div>
    `;
  }

  /* ---------------- STATION 5: MORSE-TRESOR & NOTFALL-ZAHLENSCHLOSS ---------------- */
  function renderStation5() {
    const qOpts = state.s5QOpts.length > 0 ? state.s5QOpts : S5_Q_OPTIONS;
    const qHtml = qOpts.map(function (opt) {
      const cls = state.s5DigitSolved && opt.correct
        ? "is-correct"
        : (state.s5Choice === opt.id && !opt.correct ? "is-wrong" : "");
      return `<button type="button" class="arcade-option-btn ${cls}" data-s5-q="${opt.id}" ${state.s5DigitSolved ? "disabled" : ""}>${opt.text}</button>`;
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
      return `<button type="button" class="keypad-btn ${extraClass}" data-key="${action}">${k}</button>`;
    }).join("");

    const vaultMorseHtml = renderMorseConsole({
      id: "s5morse",
      ledId: "s5-morse-led",
      statusId: "s5-morse-status",
      title: "🔐 Notfall-Tresor sendet die fehlende 5. Code-Ziffer als Morse-Signal",
      codeDigits: "5",
      slow: state.s5MorseSlow,
      played: state.s5MorsePlayed,
      showCode: state.s5MorseShowCode,
      showTable: state.s5ShowMorseTable
    });

    return `
      <span class="exp-badge">Station 5 von 5 · Morse-Tresor &amp; Notfall-Zahlenschloss</span>
      <h2>🔐 Finale: Tresor-Morse entschlüsseln &amp; Tür entriegeln!</h2>

      ${vaultMorseHtml}

      <div class="station-q-block">
        <h3>Letzte Frage für Ziffer 5: Zähle die kurzen Morse-Impulse vom Tresor (und vergleiche mit der Lärmgrenze für Haarsinneszellen)!</h3>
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

  /* ---------------- SIEG, MERKBLATT & QUELLEN-DOSSIER ---------------- */
  function completeEscapeRoom() {
    stopTimer();
    AudioLab.stopAll();
    exitSearchFullscreen(true);
    clearRunSnapshot();
    state.finished = true;
    state.dossierOpen = false;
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
      if (state.soundEnabled) window.OpticLab.Game.playSound("fanfare");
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
      <div class="escape-shell">
        <div class="card arcade-stage-card quiz-summary">
          <div class="score-circle">
            <strong>${r.points}</strong>
            <span>Punkte</span>
          </div>
          <h2>🎉 Entkommen! Auge &amp; Ohr sind geschützt!</h2>
          <p class="section-lead" style="margin: 8px auto 14px;">
            Du hast alle Suchbilder, Morse-Signale &amp; Hörtests gemeistert und den Notfall-Code <strong>2-6-4-8-5</strong> in <strong>${r.timeStr}</strong> geknackt!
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
              <li><strong>Smartphones &amp; Blaulichtfilter:</strong> 20-20-20-Regel, mind. 30 cm Abstand &amp; 2 Std. Tageslicht täglich draußen (Schutz vor Kurzsichtigkeit). Nachtmodus dämpft Blau, ersetzt aber keine Handy-Pause 30–60 Min. vorm Schlafen!</li>
              <li><strong>Kopfhörer &amp; Freizeitlärm:</strong> 60/60-Regel (max. 60 % Lautstärke, max. 60 Min. am Stück) – ab <strong>85 dB</strong> knicken Haarsinneszellen dauerhaft ab!</li>
              <li><strong>Fahrrad &amp; Straßenverkehr (§ 23 Abs. 1 StVO):</strong> Keine Noise-Cancelling-Kopfhörer oder laute Musik – Klingel, Martinshorn &amp; E-Autos müssen hörbar bleiben, sonst drohen Bußgeld und Mitschuld.</li>
              <li><strong>Alltagsgefahren Auge:</strong> Nur Sonnenbrillen mit <strong>UV-400</strong>, niemals Laserpointer ins Auge, Schutzbrille bei Chemie &amp; Feuerwerk, Kontaktlinsen nur steril reinigen.</li>
            </ul>
          </div>

          <div class="preset-btns" style="justify-content:center; margin-top: 18px;">
            <button type="button" class="btn btn-primary btn-lg" id="escape-replay-btn">Schnellere Zeit versuchen!</button>
            <button type="button" class="btn btn-secondary btn-lg" id="escape-to-scores-btn">🏆 Online-Bestenliste ansehen</button>
          </div>
        </div>

        ${renderDossierTeaser("victory")}
      </div>
    `;

    document.getElementById("escape-replay-btn").addEventListener("click", startMission);
    document.getElementById("escape-to-scores-btn").addEventListener("click", function () {
      if (typeof window.OpticLab.switchTab === "function") {
        window.OpticLab.switchTab("records");
        const scoresBtn = document.querySelector('[data-records="scores"]');
        if (scoresBtn) scoresBtn.click();
      }
    });
    bindDossierToggleEvents();
  }

  /* ---------------- EVENT-BINDUNG ---------------- */
  function bindHotspotSceneEvents(sceneId, hotspots, foundMap) {
    const ui = state.searchUi[sceneId] || (state.searchUi[sceneId] = createSceneUi());

    document.querySelectorAll(`[data-hotspot-scene="${sceneId}"]`).forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        const id = btn.getAttribute("data-hotspot-id");
        const item = hotspots.find(function (h) { return h.id === id; });
        if (!item) return;
        const already = !!foundMap[id];
        foundMap[id] = true;
        if (!already) {
          AudioLab.playFoundChime(state.soundEnabled);
          ui.justFoundId = id;
          ui.clueTone = "found";
          const remaining = hotspots.some(function (h) { return !foundMap[h.id]; });
          if (ui.hintTargetId === id || !remaining) {
            ui.hintTargetId = "";
            ui.hintStage = 0;
          }
        } else {
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
          ui.justFoundId = "";
          ui.clueTone = "info";
        }
        ui.lastClue = `<strong>✓ ${item.title}:</strong> ${item.clue}`;
        render();
      });
    });

    const stage = document.querySelector(`[data-scene-stage="${sceneId}"]`);
    if (stage) {
      const haloEl = stage.querySelector(`[data-scene-halo="${sceneId}"]`);
      const radarEl = stage.querySelector(`[data-scene-radar="${sceneId}"]`);

      stage.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        const allDone = hotspots.every(function (h) { return !!foundMap[h.id]; });
        if (allDone || e.target.closest(".stage-fs-icon-btn")) {
          if (haloEl) haloEl.classList.remove("is-visible");
          updateRadarPill(radarEl, null);
          return;
        }
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const pctX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const pctY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        const prox = getSearchProximity(pctX, pctY, hotspots, foundMap);
        if (!prox) {
          if (haloEl) haloEl.classList.remove("is-visible");
          updateRadarPill(radarEl, null);
          return;
        }
        if (haloEl) {
          haloEl.style.left = pctX.toFixed(2) + "%";
          haloEl.style.top = pctY.toFixed(2) + "%";
          haloEl.className = "escape-proximity-halo is-visible is-" + prox.level;
        }
        updateRadarPill(radarEl, prox);
      });

      stage.addEventListener("pointerleave", function (e) {
        if (e.pointerType === "touch") return;
        if (haloEl) haloEl.classList.remove("is-visible");
        updateRadarPill(radarEl, null);
      });

      stage.addEventListener("click", function (e) {
        if (e.target.closest(".escape-hotspot, .stage-fs-icon-btn")) return;
        const allDone = hotspots.every(function (h) { return !!foundMap[h.id]; });
        if (allDone) return;

        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const pctX = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
        const pctY = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
        const prox = getSearchProximity(pctX, pctY, hotspots, foundMap);

        AudioLab.playMissTap(state.soundEnabled);
        updateRadarPill(radarEl, prox);

        const level = prox ? prox.level : "cold";
        const marker = document.createElement("span");
        marker.className = "escape-miss-marker is-prox-" + (level === "lock" ? "hot" : level);
        marker.style.left = pctX.toFixed(2) + "%";
        marker.style.top = pctY.toFixed(2) + "%";
        marker.setAttribute("aria-hidden", "true");
        marker.textContent = level === "hot" || level === "lock" ? "🔥" : (level === "warm" ? "🌡️" : "✕");
        stage.appendChild(marker);
        setTimeout(function () {
          if (marker.parentNode) marker.parentNode.removeChild(marker);
        }, 760);

        ui.justFoundId = "";
        if (level === "hot" || level === "lock") {
          ui.clueTone = "hint";
          ui.lastClue = "<strong>🔥 Ganz nah dran!</strong> Eine versteckte Gefahr liegt direkt neben dieser Stelle – tippe noch etwas genauer hin.";
        } else if (level === "warm") {
          ui.clueTone = "hint";
          ui.lastClue = "<strong>🌡️ Schon wärmer!</strong> Nicht weit von hier befindet sich eine versteckte Gefahr.";
        } else {
          ui.clueTone = "miss";
          ui.lastClue = "<strong>❄️ Noch recht kalt:</strong> Hier ist keine Gefahr – schau dich in einem anderen Bereich des Bildes um!";
        }
        const box = document.getElementById(`escape-clue-box-${sceneId}`);
        if (box) {
          box.className = "callout escape-clue-callout is-tone-" + ui.clueTone + " is-visible";
          box.innerHTML = ui.lastClue;
          void box.offsetWidth;
        }
      });
    }

    const hintBtn = document.querySelector(`[data-scene-hint="${sceneId}"]`);
    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        let target = hotspots.find(function (h) { return h.id === ui.hintTargetId && !foundMap[h.id]; });
        if (!target) {
          target = hotspots.find(function (h) { return !foundMap[h.id]; });
        }
        if (!target) return;

        if (ui.hintStage === 0) {
          ui.hintTargetId = target.id;
          ui.hintStage = 1;
          ui.justFoundId = "";
          ui.clueTone = "hint";
          ui.lastClue = `<strong>💡 Such-Tipp (kostenlos):</strong> ${target.searchHint}`;
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
          render();
        } else if (ui.hintStage === 1) {
          ui.hintTargetId = target.id;
          ui.hintStage = 2;
          if (!ui.hintPaidIds[target.id]) {
            ui.hintPaidIds[target.id] = true;
            state.hintsUsed += 1;
          }
          ui.justFoundId = "";
          ui.clueTone = "hint";
          ui.lastClue = "<strong>✨ Markierung aktiv (−40 Pkt.):</strong> Tippe auf den gelb pulsierenden Kreis im Bild!";
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
          render();
        }
      });
    }

    const fsBtn = document.querySelector(`[data-scene-fs-toggle="${sceneId}"]`);
    if (fsBtn) {
      fsBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleSearchFullscreen(sceneId);
      });
    }

    const fsDoneBtn = document.querySelector(`[data-scene-fs-done="${sceneId}"]`);
    if (fsDoneBtn) {
      fsDoneBtn.addEventListener("click", function () {
        if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
        exitSearchFullscreen();
      });
    }
  }

  function bindMorseEvents(cfg) {
    const playBtn = document.querySelector(`[data-morse-play="${cfg.id}"]`);
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        cfg.onPlayFlag();
        AudioLab.playMorseSequence(cfg.id, cfg.codeDigits, {
          slow: cfg.getSlow(),
          ledId: cfg.ledId,
          statusId: cfg.statusId,
          stripSelector: `[data-morse-sym="${cfg.id}"]`,
          soundEnabled: state.soundEnabled
        });
      });
    }

    const slowBtn = document.querySelector(`[data-morse-slow="${cfg.id}"]`);
    if (slowBtn) {
      slowBtn.addEventListener("click", function () {
        AudioLab.stopAll();
        cfg.toggleSlow();
        render();
      });
    }

    const stopBtn = document.querySelector(`[data-morse-stop="${cfg.id}"]`);
    if (stopBtn) {
      stopBtn.addEventListener("click", function () {
        AudioLab.stopAll();
        const statusEl = document.getElementById(cfg.statusId);
        if (statusEl) statusEl.textContent = "Signal gestoppt.";
      });
    }

    const revealBtn = document.querySelector(`[data-morse-reveal="${cfg.id}"]`);
    if (revealBtn) {
      revealBtn.addEventListener("click", function () {
        AudioLab.stopAll();
        cfg.toggleCode();
        render();
      });
    }

    const tableBtn = document.querySelector(`[data-morse-table-toggle="${cfg.id}"]`);
    if (tableBtn) {
      tableBtn.addEventListener("click", function () {
        AudioLab.stopAll();
        cfg.toggleTable();
        render();
      });
    }
  }

  function bindCommonEvents() {
    const restartBtn = document.getElementById("escape-restart-btn");
    if (restartBtn) restartBtn.addEventListener("click", startMission);

    const soundBtn = document.getElementById("escape-sound-btn");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        state.soundEnabled = !state.soundEnabled;
        if (!state.soundEnabled) AudioLab.stopAll();
        render();
      });
    }

    const dossierBtn = document.getElementById("escape-dossier-toggle");
    if (dossierBtn) {
      dossierBtn.addEventListener("click", function () {
        state.dossierOpen = !state.dossierOpen;
        if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
        render();
      });
    }
    bindDossierToggleEvents();

    const hintBtn = document.getElementById("escape-hint-btn");
    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        if (!state.hintVisible) {
          state.hintVisible = true;
          state.hintsUsed += 1;
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
          render();
        }
      });
    }

    document.querySelectorAll("[data-jump-station]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = Number(btn.getAttribute("data-jump-station"));
        if (target >= 1 && target <= getMaxReachableStation()) {
          goToStation(target);
        }
      });
    });
  }

  function bindStationEvents() {
    // Station 1
    if (state.station === 1) {
      bindHotspotSceneEvents("s1", S1_HOTSPOTS, state.s1Found);

      document.querySelectorAll("[data-bluelight-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.s1BlueMode = btn.getAttribute("data-bluelight-mode");
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
          render();
        });
      });

      document.querySelectorAll("[data-s1-opt]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s1-opt");
          state.s1Selected[id] = !state.s1Selected[id];
          if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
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
            state.s1Feedback = `<div class="quiz-feedback correct"><strong>✓ Perfekt! Ziffer 1 lautet „2“</strong> (20-20-20-Regel &amp; 2 Std. Tageslicht)! Und abends gilt: Blaulichtfilter reicht allein nicht – Handy rechtzeitig weglegen.</div>`;
          } else {
            recordMistake();
            state.s1Feedback = `<div class="quiz-feedback wrong"><strong>✗ Noch nicht ganz richtig:</strong> Du hast ${chosenIds.length} ausgewählt – gesucht sind genau die <strong>3 Schutzregeln</strong> (20-20-20, 2 Std. Tageslicht und Abend-Bildschirmpause).</div>`;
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

      const dbSoundBtn = document.getElementById("s2-db-sound-btn");
      if (dbSoundBtn) {
        dbSoundBtn.addEventListener("click", function () {
          AudioLab.playDbDemo(state.s2Db, state.soundEnabled);
        });
      }

      bindMorseEvents({
        id: "s2morse",
        codeDigits: "60",
        ledId: "s2-morse-led",
        statusId: "s2-morse-status",
        onPlayFlag: function () { state.s2MorsePlayed = true; },
        getSlow: function () { return state.s2MorseSlow; },
        toggleSlow: function () { state.s2MorseSlow = !state.s2MorseSlow; },
        toggleCode: function () { state.s2MorseShowCode = !state.s2MorseShowCode; },
        toggleTable: function () { state.s2ShowMorseTable = !state.s2ShowMorseTable; }
      });

      document.querySelectorAll("[data-s2-q1]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s2-q1");
          state.s2Q1 = optId;
          if (optId === "hair") {
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("correct");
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
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("correct");
            state.s2Feedback = `<div class="quiz-feedback correct"><strong>✓ Morse-Code 60 geknackt!</strong> Die 60/60-Regel (max. 60 % Lautstärke, max. 60 Min.) schützt vor Schwerhörigkeit &amp; Tinnitus.</div>`;
          } else {
            recordMistake();
            state.s2Feedback = `<div class="quiz-feedback wrong"><strong>✗ Nicht ganz:</strong> Das Morse-Signal sendete <strong>▬●●●● (6)</strong> und <strong>▬▬▬▬▬ (0)</strong> → die <strong>60/60-Regel</strong>!</div>`;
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
      bindHotspotSceneEvents("s3", S3_HOTSPOTS, state.s3Found);

      document.querySelectorAll("[data-s3-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s3-id");
          const val = btn.getAttribute("data-s3-val");
          const item = S3_MYTHS.find(function (m) { return m.id === id; });
          state.s3Answers[id] = val;

          if (item && val === item.answer) {
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("correct");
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
      bindHotspotSceneEvents("s4", S4_HOTSPOTS, state.s4Found);

      document.querySelectorAll("[data-traffic-audio]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const mode = btn.getAttribute("data-traffic-audio");
          state.s4AudioHeard[mode] = true;
          state.s4ActiveAudio = mode;
          AudioLab.playTrafficDemo(mode, state.soundEnabled);
          render();
        });
      });

      document.querySelectorAll("[data-s4-tile]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-s4-tile");
          const expected = EAR_PATH[state.s4OrderIdx];
          if (expected && id === expected.id) {
            state.s4OrderIdx += 1;
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("correct");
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
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("correct");
            state.s4Feedback = `<div class="quiz-feedback correct"><strong>✓ Richtig!</strong> Nach § 23 Abs. 1 StVO darf dein Gehör beim Radfahren nicht durch Kopfhörer beeinträchtigt werden – im Straßenverkehr Ohren frei!</div>`;
            if (state.s4OrderIdx >= EAR_PATH.length) unlockDigit(3, "8");
          } else {
            recordMistake();
            state.s4Feedback = `<div class="quiz-feedback wrong"><strong>✗ Falsch:</strong> Im Straßenverkehr zählt § 23 Abs. 1 StVO – Musik/Noise-Cancelling darf Sirenen, Klingeln und leise E-Autos niemals überdecken!</div>`;
          }
          render();
        });
      });

      const nextBtn = document.getElementById("s4-next-btn");
      if (nextBtn) nextBtn.addEventListener("click", function () { goToStation(5); });
    }

    // Station 5
    if (state.station === 5) {
      bindMorseEvents({
        id: "s5morse",
        codeDigits: "5",
        ledId: "s5-morse-led",
        statusId: "s5-morse-status",
        onPlayFlag: function () { state.s5MorsePlayed = true; },
        getSlow: function () { return state.s5MorseSlow; },
        toggleSlow: function () { state.s5MorseSlow = !state.s5MorseSlow; },
        toggleCode: function () { state.s5MorseShowCode = !state.s5MorseShowCode; },
        toggleTable: function () { state.s5ShowMorseTable = !state.s5ShowMorseTable; }
      });

      document.querySelectorAll("[data-s5-q]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optId = btn.getAttribute("data-s5-q");
          state.s5Choice = optId;
          if (optId === "db85") {
            state.s5DigitSolved = true;
            unlockDigit(4, "5");
            state.s5DigitFeedback = `<div class="quiz-feedback correct"><strong>✓ Morse-Code ●●●●● = 5! Alle 5 Code-Ziffern komplett: 2 - 6 - 4 - 8 - 5!</strong> Gib den Code jetzt unten ins Tresor-Schloss ein!</div>`;
          } else {
            recordMistake();
            state.s5DigitFeedback = `<div class="quiz-feedback wrong"><strong>✗ Falsch:</strong> Fünf kurze Töne/Blitze (●●●●●) ergeben im Morse-Alphabet die Ziffer <strong>5</strong> (Einerziffer von <strong>85 dB</strong>)!</div>`;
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
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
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
            if (window.OpticLab.Game && state.soundEnabled) window.OpticLab.Game.playSound("tick");
            render();
          }
        });
      });
    }
  }

  function reloadForUser() {
    resetRuntimeState();
    loadEscapeProgress();
    render();
  }

  function resetForUser() {
    resetRuntimeState();
    clearRunSnapshot();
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
    exitSearchFullscreen: exitSearchFullscreen,
    getProgressSummary: function () {
      return {
        stationsSolved: savedEscapeProgress.stationsSolved || 0,
        completed: Boolean(savedEscapeProgress.completed)
      };
    }
  };
})();
