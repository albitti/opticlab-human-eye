/* ==========================================================================
   SehLabor — Karteikarten-Trainer (Auge, Ohr, Optik & Schutzregeln)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Flashcards = (function () {
  const EXTRA_CARDS = [
    {
      id: "fc_accommodation",
      category: "optics",
      categoryLabel: "Optik & Schutz",
      front: "Wie funktioniert die Akkommodation bei Nah- und Fernsicht?",
      role: "Anpassung der Linsenkrümmung durch Ziliarmuskel & Linsenbänder",
      desc: "NAH: Der ringförmige Ziliarmuskel spannt sich an → Linsenbänder erschlaffen → die elastische Linse rundet sich stark (hohe Brechkraft). FERN: Ziliarmuskel entspannt → Bänder straffen sich → Linse flacht ab.",
      tip: "Merksatz: Muskel AN = Linse RUND (Nah) · Muskel AB = Linse FLACH (Fern)."
    },
    {
      id: "fc_defects",
      category: "optics",
      categoryLabel: "Optik & Schutz",
      front: "Kurzsichtigkeit vs. Weitsichtigkeit — Bau & Brille?",
      role: "Abweichung von Augapfellänge und Brechkraft",
      desc: "Kurzsichtigkeit (Myopie): Augapfel zu lang → Brennpunkt VOR der Netzhaut → Korrektur mit Zerstreuungslinse ) (. Weitsichtigkeit (Hyperopie): Augapfel zu kurz → Brennpunkt HINTER der Netzhaut → Korrektur mit Sammellinse ( ).",
      tip: "Bei Hornhautverkrümmung (Astigmatismus) hilft ein Zylinderglas, bei Alterssichtigkeit eine Lesebrille (Sammellinse)."
    },
    {
      id: "fc_protection",
      category: "optics",
      categoryLabel: "Optik & Schutz",
      front: "Welche 3 wichtigen Regeln schützen Auge & Ohr im Alltag?",
      role: "20-20-20-Regel, 60/60-Regel & UV-400 / Tageslicht",
      desc: "1) Auge: Alle 20 Min. Bildschirmarbeit mind. 20 Sek. in 6 m Ferne blicken + täglich mind. 2 Std. Tageslicht draußen. 2) Ohr: 60/60-Regel (max. 60 % Lautstärke, max. 60 Min. am Stück; ab 85 dB droht Hörschaden!). 3) Sonne: Nur echte UV-400-Sonnenbrillen.",
      tip: "Blaulichtfilter ersetzen abends nicht das rechtzeitige Weglegen des Smartphones (30–60 Min. vorm Schlafen)."
    }
  ];

  function buildAllCards() {
    const cards = [];
    const eyeParts = (window.OpticLab.DATA && window.OpticLab.DATA.parts) || [];
    eyeParts.forEach(function (p) {
      cards.push({
        id: "eye_" + p.id,
        category: "eye",
        categoryLabel: "👁️ Auge · " + p.categoryLabel,
        front: p.name + " (" + p.latin + ")",
        role: p.shortRole,
        desc: p.description,
        tip: "📷 Kamera-Vergleich: " + p.analogy
      });
    });

    const earParts = (window.OpticLab.Ear && window.OpticLab.Ear.PARTS) || [];
    earParts.forEach(function (p) {
      cards.push({
        id: "ear_" + p.id,
        category: "ear",
        categoryLabel: "👂 Ohr · " + p.categoryLabel,
        front: p.name + " (" + p.latin + ")",
        role: p.shortRole,
        desc: p.description,
        tip: "🛡️ Gehörschutz: " + p.protectionTip
      });
    });

    EXTRA_CARDS.forEach(function (c) { cards.push(c); });
    return cards;
  }

  function storageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_flashcards_v1__" + uid;
  }

  let masteredSet = new Set();

  function loadMastered() {
    masteredSet = new Set();
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach(function (id) { masteredSet.add(id); });
      }
    } catch (e) {}
  }

  function saveMastered() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(Array.from(masteredSet)));
    } catch (e) {}
  }

  loadMastered();

  let state = {
    filter: "all", // all | eye | ear | optics
    index: 0,
    flipped: false
  };

  function getFilteredDeck(allCards) {
    if (state.filter === "all") return allCards;
    return allCards.filter(function (c) { return c.category === state.filter; });
  }

  function render() {
    const root = document.getElementById("flashcards-root");
    if (!root) return;

    const allCards = buildAllCards();
    const deck = getFilteredDeck(allCards);
    if (deck.length === 0) return;

    if (state.index >= deck.length) state.index = 0;
    if (state.index < 0) state.index = deck.length - 1;

    const card = deck[state.index];
    const masteredTotal = allCards.filter(function (c) { return masteredSet.has(c.id); }).length;
    const pct = Math.round((masteredTotal / allCards.length) * 100);
    const isMastered = masteredSet.has(card.id);

    const filterBtns = [
      { id: "all", label: "Alle (" + allCards.length + ")" },
      { id: "eye", label: "👁️ Auge" },
      { id: "ear", label: "👂 Ohr" },
      { id: "optics", label: "🔬 Optik & Schutz" }
    ].map(function (f) {
      return `<button type="button" class="chip ${state.filter === f.id ? "is-active" : ""}" data-fc-filter="${f.id}">${f.label}</button>`;
    }).join("");

    root.innerHTML = `
      <div class="card flashcard-shell">
        <div class="flashcard-top">
          <div>
            <span class="eyebrow">🃏 Klassenarbeits-Trainer</span>
            <h2 style="margin: 2px 0 4px;">Interaktive Lernkarten (${state.index + 1} / ${deck.length})</h2>
            <p class="muted-note" style="margin:0;">Tippe auf die Karte, um die Erklärung aufzudecken und deinen Lernstand abzuhaken.</p>
          </div>
          <div class="flashcard-stats-wrap">
            <div class="stat-badge" id="fc-mastered-count">${masteredTotal} / ${allCards.length} gemeistert (${pct} %)</div>
            <button type="button" class="btn btn-ghost btn-sm" id="fc-reset-btn">🔄 Zurücksetzen</button>
          </div>
        </div>

        <div class="focus-progress-track" aria-hidden="true">
          <div class="focus-progress-fill" style="width:${pct}%"></div>
        </div>

        <div class="filter-group" role="group" aria-label="Lernkarten filtern">
          ${filterBtns}
        </div>

        <div class="flashcard-card ${state.flipped ? "is-flipped" : ""} ${isMastered ? "is-mastered" : ""}" id="flashcard-card">
          <div class="flashcard-card-bar">
            <span class="detail-cat-pill cat-optics">${card.categoryLabel}</span>
            <div class="flashcard-bar-right">
              ${isMastered ? '<span class="status-pill status-good">✓ Kann ich</span>' : ""}
              <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="flashcard-active-face" aria-pressed="false">🔊 Vorlesen</button>
            </div>
          </div>

          <div id="flashcard-active-face" class="flashcard-face">
            ${state.flipped
              ? `
                <h3 class="fc-front-mini">${card.front}</h3>
                <p class="fc-role"><strong>Kurzaufgabe:</strong> ${card.role}</p>
                <p class="fc-desc">${card.desc}</p>
                <div class="callout callout-info" style="margin:0;">${card.tip}</div>
              `
              : `
                <span class="fc-side-tag">BEGRIFF / FRAGE</span>
                <h3 class="fc-front-title">${card.front}</h3>
                <p class="muted-note" style="margin:0;">Überlege kurz die Funktion – dann Karte umdrehen!</p>
              `}
          </div>

          <div class="flashcard-controls">
            <button type="button" class="btn btn-ghost btn-sm" id="fc-prev-btn">← Vorherige</button>
            <button type="button" class="btn btn-secondary" id="flashcard-flip-btn">
              ${state.flipped ? "🔄 Vorderseite zeigen" : "🔄 Umdrehen (Lösung)"}
            </button>
            ${state.flipped
              ? `
                <button type="button" class="btn btn-primary" id="flashcard-known-btn">✓ Kann ich!</button>
                <button type="button" class="btn btn-ghost btn-sm" id="fc-again-btn">🔁 Nochmal üben</button>
              `
              : `<button type="button" class="btn btn-ghost btn-sm" id="fc-next-btn">Nächste →</button>`}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-fc-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-fc-filter");
        state.index = 0;
        state.flipped = false;
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        render();
      });
    });

    const flipBtn = document.getElementById("flashcard-flip-btn");
    if (flipBtn) {
      flipBtn.addEventListener("click", function () {
        state.flipped = !state.flipped;
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        render();
      });
    }

    const prevBtn = document.getElementById("fc-prev-btn");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        state.index = (state.index - 1 + deck.length) % deck.length;
        state.flipped = false;
        render();
      });
    }

    const nextBtn = document.getElementById("fc-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        state.index = (state.index + 1) % deck.length;
        state.flipped = false;
        render();
      });
    }

    const knownBtn = document.getElementById("flashcard-known-btn");
    if (knownBtn) {
      knownBtn.addEventListener("click", function () {
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        masteredSet.add(card.id);
        saveMastered();
        if (window.OpticLab.Game) {
          window.OpticLab.Game.playSound("correct");
          if (masteredSet.size >= 10) window.OpticLab.Game.addXP(30, "flashcards_10");
        }
        state.index = (state.index + 1) % deck.length;
        state.flipped = false;
        render();
      });
    }

    const againBtn = document.getElementById("fc-again-btn");
    if (againBtn) {
      againBtn.addEventListener("click", function () {
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        masteredSet.delete(card.id);
        saveMastered();
        state.index = (state.index + 1) % deck.length;
        state.flipped = false;
        render();
      });
    }

    const resetBtn = document.getElementById("fc-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
        masteredSet = new Set();
        saveMastered();
        state.index = 0;
        state.flipped = false;
        render();
      });
    }
  }

  return {
    init: render,
    reloadForUser: function () { loadMastered(); state.index = 0; state.flipped = false; render(); },
    resetForUser: function () { masteredSet = new Set(); saveMastered(); state.index = 0; state.flipped = false; render(); }
  };
})();
