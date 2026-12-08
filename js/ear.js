/* ==========================================================================
   SehLabor — Interaktives Ohr-Modul (Außen-, Mittel- & Innenohr + Übung)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Ear = (function () {
  const EAR_PARTS = [
    {
      id: "pinna",
      name: "Ohrmuschel",
      latin: "Auricula",
      category: "outer",
      categoryLabel: "Außenohr",
      shortRole: "Fängt Schallwellen trichterförmig ein und zeigt die Richtung.",
      description: "Die elastische Ohrmuschel besteht aus Haut und Knorpel. Ihre Trichterform bündelt Schallwellen aus der Luft in den Gehörgang und hilft dem Gehirn beim Richtungshören.",
      protectionTip: "Bei extremer Kälte schützt eine Mütze; Ohrringe beim Sport abnehmen, um Rissverletzungen zu vermeiden.",
      funFact: "Die feinen Windungen der Ohrmuschel verändern Schall aus oben/unten leicht – so hört man, ob ein Geräusch über oder hinter einem entsteht.",
      hint: "Ganz außen am Kopf, faltiges Knorpelgebilde links."
    },
    {
      id: "canal",
      name: "Äußerer Gehörgang",
      latin: "Meatus acusticus externus",
      category: "outer",
      categoryLabel: "Außenohr",
      shortRole: "Leitet Schallwellen zum Trommelfell und reinigt sich selbst.",
      description: "Der ca. 2,5–3 cm lange Gang führt von der Ohrmuschel ins Innere. Drüsen bilden Ohrenschmalz (Cerumen), das Staub und Bakterien abfängt.",
      protectionTip: "Niemals Wattestäbchen tief in den Gehörgang schieben – sonst drückt man Ohrenschmalz als Pfropf direkt vor das Trommelfell!",
      funFact: "Durch den leicht gebogenen Verlauf des Gehörgangs werden bestimmte Sprachfrequenzen automatisch etwas verstärkt.",
      hint: "Waagerechter Tunnel hinter der Ohrmuschel."
    },
    {
      id: "eardrum",
      name: "Trommelfell",
      latin: "Membrana tympani",
      category: "middle",
      categoryLabel: "Mittelohr",
      shortRole: "Dünne Membran, die durch Schall in Schwingung gerät.",
      description: "Das ca. 0,1 mm dünne Trommelfell trennt Außen- und Mittelohr luftdicht. Auftreffende Schallwellen versetzen es im passenden Rhythmus in mechanische Schwingung.",
      protectionTip: "Extreme Druckwellen (Böller dicht am Ohr) oder spitze Gegenstände können das Trommelfell zum Reißen bringen.",
      funFact: "Selbst ein Flüstern bewegt das Trommelfell bereits um weniger als den Durchmesser eines Wasserstoffatoms!",
      hint: "Schräge rote/violette Membran am Ende des Gehörgangs."
    },
    {
      id: "ossicles",
      name: "Gehörknöchelchen",
      latin: "Malleus, Incus & Stapes",
      category: "middle",
      categoryLabel: "Mittelohr",
      shortRole: "Hammer, Amboss und Steigbügel verstärken die Schwingung.",
      description: "Die drei kleinsten Knochen des Körpers (Hammer, Amboss, Steigbügel) bilden eine Hebelkette. Sie übertragen den Schall vom Trommelfell verstärkt auf das ovale Fenster der Hörschnecke.",
      protectionTip: "Bei dauerhaftem Lärm ermüdet der winzige Steigbügel-Schutzmuskel (Stapedius-Reflex) und kann das Innenohr nicht mehr rechtzeitig abdämpfen.",
      funFact: "Der Steigbügel ist mit etwa 3 mm Länge und rund 3 mg Gewicht der kleinste Knochen im menschlichen Körper!",
      hint: "Drei winzige gelbe Knöchelchen direkt hinter dem Trommelfell."
    },
    {
      id: "tube",
      name: "Ohrtrompete (Eustachische Röhre)",
      latin: "Tuba auditiva",
      category: "middle",
      categoryLabel: "Mittelohr",
      shortRole: "Sorgt für den Druckausgleich zwischen Mittelohr und Rachen.",
      description: "Dieser Verbindungskanal führt vom luftgefüllten Mittelohr zum Nasen-Rachen-Raum. Beim Gähnen oder Schlucken öffnet er sich kurz, sodass derselbe Luftdruck wie außen herrscht.",
      protectionTip: "Bei starkem Schnupfen schwillt die Ohrtrompete zu – dann klappt der Druckausgleich im Flugzeug oder beim Tauchen schlechter.",
      funFact: "Das bekannte ‚Knacken‘ im Ohr in der Seilbahn entsteht genau dann, wenn sich die Ohrtrompete kurz öffnet.",
      hint: "Schmaler Kanal vom Mittelohr schräg nach unten."
    },
    {
      id: "vestibular",
      name: "Gleichgewichtsorgan (Bogengänge)",
      latin: "Organum vestibulare",
      category: "inner",
      categoryLabel: "Innenohr",
      shortRole: "Meldet Drehbewegungen und Lage des Kopfes an das Gehirn.",
      description: "Drei senkrecht zueinander stehende Bogengänge sind mit Flüssigkeit gefüllt. Dreht sich dein Kopf, bleibt die Flüssigkeit träge zurück und biegt Sinneshärchen um.",
      protectionTip: "Auch beim sicheren Fahrradfahren arbeiten Gleichgewichtsorgan und Augen eng zusammen!",
      funFact: "Wenn man sich lange im Kreis dreht und plötzlich anhält, schwappt die Flüssigkeit noch kurz weiter – deshalb entsteht Schwindel.",
      hint: "Drei gebogene Schleifen oberhalb der Schnecke."
    },
    {
      id: "cochlea",
      name: "Hörschnecke (Cochlea)",
      latin: "Cochlea",
      category: "inner",
      categoryLabel: "Innenohr",
      shortRole: "Wandelt Schwingungen über Haarsinneszellen in Nervenimpulse um.",
      description: "In der spiralförmig gewundenen, flüssigkeitsgefüllten Schnecke sitzen Tausende feinster Haarsinneszellen. Hohe Töne regen den Anfang, tiefe Töne die Spitze der Schnecke an.",
      protectionTip: "Kritisch! Lärm über 85 Dezibel (z. B. zu laute Kopfhörer) lässt Haarsinneszellen abknicken – einmal zerstört, wachsen sie beim Menschen NIE wieder nach!",
      funFact: "Jede einzelne Schnecke macht beim Menschen etwa 2,5 Spiralwindungen.",
      hint: "Auffällige spiralförmige Schnecke rechts im Innenohr."
    },
    {
      id: "nerve",
      name: "Hör- & Gleichgewichtsnerv",
      latin: "Nervus vestibulocochlearis",
      category: "inner",
      categoryLabel: "Innenohr",
      shortRole: "Leitet elektrische Impulse ins Hör- und Gleichgewichtszentrum.",
      description: "Die gebündelten Nervenfasern transportieren die elektrischen Aktionspotenziale aus Hörschnecke und Bogengängen rasend schnell zur Hörrinde im Gehirn.",
      protectionTip: "Erst im Gehirn erkennen wir aus den elektrischen Impulsen Sprache, Musik oder Warnsignale wie eine Fahrradklingel.",
      funFact: "Der Hörnerv arbeitet ununterbrochen – selbst im tiefen Schlaf bleibt er aufmerksam für laute Warngeräusche.",
      hint: "Gelber Nervenstrang ganz rechts neben Schnecke und Bogengängen."
    }
  ];

  const partsById = {};
  EAR_PARTS.forEach(function (p) { partsById[p.id] = p; });

  function storageKey() {
    const uid = window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest";
    return "sehlabor_ear_explored_v1__" + uid;
  }

  let exploredSet = new Set();

  function loadExplored() {
    exploredSet = new Set();
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach(function (id) { if (partsById[id]) exploredSet.add(id); });
      }
    } catch (e) {}
  }

  function saveExplored() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(Array.from(exploredSet)));
    } catch (e) {}
  }

  loadExplored();

  let state = {
    mode: "explore", // "explore" | "challenge"
    filter: "all",
    selectedId: "cochlea",
    showLabels: true,
    challenge: {
      queue: [],
      currentId: "",
      score: 0,
      wrong: 0,
      hintText: ""
    }
  };

  function getFsIconSvg(active) {
    return active
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }

  function startEarChallenge() {
    const q = EAR_PARTS.map(function (p) { return p.id; });
    for (let i = q.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = q[i]; q[i] = q[j]; q[j] = tmp;
    }
    state.challenge = {
      queue: q,
      currentId: q[0],
      score: 0,
      wrong: 0,
      hintText: ""
    };
  }

  function buildEarSvg() {
    const isChallenge = state.mode === "challenge";
    const labelsHidden = isChallenge || !state.showLabels ? "is-hidden" : "";
    const isFs = Boolean(document.body && document.body.classList.contains("explore-fs-open"));

    return `
      <svg id="ear-anatomy-svg" viewBox="0 0 820 440" role="img" aria-label="Interaktiver Schnitt durch das menschliche Ohr">
        <defs>
          <linearGradient id="earBgGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f8fafc" />
            <stop offset="100%" stop-color="#e0f2fe" />
          </linearGradient>
          <linearGradient id="boneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fed7aa" stop-opacity="0.55" />
            <stop offset="100%" stop-color="#fdba74" stop-opacity="0.32" />
          </linearGradient>
        </defs>

        <rect width="820" height="440" rx="18" fill="url(#earBgGrad)" />

        <!-- Regionen-Bänder im Hintergrund -->
        <rect x="20" y="14" width="320" height="24" rx="12" fill="rgba(14, 165, 233, 0.14)" />
        <text x="180" y="30" text-anchor="middle" class="ear-zone-tag">AUSSENOHR</text>
        <rect x="348" y="14" width="166" height="24" rx="12" fill="rgba(245, 158, 11, 0.16)" />
        <text x="431" y="30" text-anchor="middle" class="ear-zone-tag">MITTELOHR</text>
        <rect x="522" y="14" width="278" height="24" rx="12" fill="rgba(16, 185, 129, 0.16)" />
        <text x="661" y="30" text-anchor="middle" class="ear-zone-tag">INNENOHR</text>

        <!-- Knochen-Umriss um Mittel- und Innenohr -->
        <path d="M 195 162 L 350 162 L 385 110 L 535 90 L 760 110 L 760 355 L 540 370 L 420 412 L 355 412 L 355 256 L 195 256 Z" fill="url(#boneGrad)" stroke="#cbd5e1" stroke-width="2" />

        <!-- Schallwellen links -->
        <g stroke="#0284c7" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.72">
          <path d="M 36 175 Q 50 212 36 248" />
          <path d="M 52 160 Q 70 212 52 264" />
          <path d="M 68 184 Q 80 212 68 240" />
        </g>

        <!-- 1. Ohrmuschel (pinna) -->
        <g class="ear-part" data-ear-part="pinna" data-ear-cat="outer" tabindex="0" role="button" aria-label="Ohrmuschel">
          <path d="M 185 88 C 102 72 78 158 98 228 C 110 272 106 346 150 362 C 178 372 204 342 198 308 C 194 282 178 260 198 248 L 198 170 C 176 164 198 112 185 88 Z" fill="#fdba74" stroke="#c2410c" stroke-width="3.5" />
          <path d="M 164 114 C 122 114 114 176 134 218 C 148 246 134 306 164 316" fill="none" stroke="#9a3412" stroke-width="3" stroke-linecap="round" />
          <path d="M 166 154 C 142 164 146 218 168 232" fill="none" stroke="#9a3412" stroke-width="2.6" stroke-linecap="round" />
        </g>

        <!-- 2. Äußerer Gehörgang (canal) -->
        <g class="ear-part" data-ear-part="canal" data-ear-cat="outer" tabindex="0" role="button" aria-label="Äußerer Gehörgang">
          <path d="M 184 176 Q 272 164 358 176 L 352 246 Q 268 238 184 246 Z" fill="#fed7aa" stroke="#ea580c" stroke-width="3" />
          <path d="M 205 210 L 332 210" stroke="#0284c7" stroke-width="2" stroke-dasharray="6 5" opacity="0.65" />
        </g>

        <!-- Mittelohr-Paukenhöhle -->
        <path d="M 358 148 Q 430 112 504 156 L 504 280 Q 430 295 352 246 Z" fill="#fef3c7" stroke="#d97706" stroke-width="2.5" />

        <!-- 5. Ohrtrompete (tube) -->
        <g class="ear-part" data-ear-part="tube" data-ear-cat="middle" tabindex="0" role="button" aria-label="Ohrtrompete (Eustachische Röhre)">
          <path d="M 412 268 L 462 272 L 392 414 L 356 414 Z" fill="#fde68a" stroke="#b45309" stroke-width="3" stroke-linejoin="round" />
        </g>

        <!-- 3. Trommelfell (eardrum) -->
        <g class="ear-part" data-ear-part="eardrum" data-ear-cat="middle" tabindex="0" role="button" aria-label="Trommelfell">
          <ellipse cx="358" cy="211" rx="14" ry="42" transform="rotate(-14 358 211)" fill="#fda4af" stroke="#be123c" stroke-width="3.5" />
        </g>

        <!-- 4. Gehörknöchelchen (ossicles) -->
        <g class="ear-part" data-ear-part="ossicles" data-ear-cat="middle" tabindex="0" role="button" aria-label="Gehörknöchelchen (Hammer, Amboss, Steigbügel)">
          <!-- Hammer -->
          <path d="M 358 206 L 392 152 Q 402 140 412 152 L 406 172 L 372 214 Z" fill="#fef08a" stroke="#a16207" stroke-width="2.5" />
          <!-- Amboss -->
          <path d="M 404 154 Q 432 140 446 164 L 434 210 L 420 206 L 424 176 L 404 172 Z" fill="#fde047" stroke="#a16207" stroke-width="2.5" />
          <!-- Steigbügel -->
          <path d="M 434 198 L 474 184 L 474 214 L 434 202 M 474 178 L 474 220" fill="none" stroke="#854d0e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="456" cy="199" r="30" fill="transparent" />
        </g>

        <!-- 6. Gleichgewichtsorgan (vestibular) -->
        <g class="ear-part" data-ear-part="vestibular" data-ear-cat="inner" tabindex="0" role="button" aria-label="Gleichgewichtsorgan (Bogengänge)">
          <path d="M 488 182 C 470 118 525 84 554 128 C 568 148 548 182 522 184" fill="none" stroke="#0d9488" stroke-width="12" stroke-linecap="round" />
          <path d="M 488 182 C 470 118 525 84 554 128 C 568 148 548 182 522 184" fill="none" stroke="#99f6e4" stroke-width="5.5" stroke-linecap="round" />
          <path d="M 520 176 C 518 102 586 78 606 132 C 618 164 590 196 552 194" fill="none" stroke="#0f766e" stroke-width="12" stroke-linecap="round" />
          <path d="M 520 176 C 518 102 586 78 606 132 C 618 164 590 196 552 194" fill="none" stroke="#5eead4" stroke-width="5.5" stroke-linecap="round" />
          <ellipse cx="520" cy="196" rx="34" ry="26" fill="#2dd4bf" stroke="#0f766e" stroke-width="3" />
        </g>

        <!-- 7. Hörschnecke (cochlea) -->
        <g class="ear-part" data-ear-part="cochlea" data-ear-cat="inner" tabindex="0" role="button" aria-label="Hörschnecke (Cochlea)">
          <circle cx="578" cy="252" r="56" fill="#a7f3d0" stroke="#047857" stroke-width="3.5" />
          <path d="M 524 236 C 520 202 558 188 594 198 C 632 208 642 254 622 284 C 600 314 550 310 538 278 C 528 250 550 226 578 228 C 602 230 608 258 592 272 C 578 282 560 274 562 256" fill="none" stroke="#065f46" stroke-width="6.5" stroke-linecap="round" />
          <circle cx="574" cy="256" r="10" fill="#059669" />
        </g>

        <!-- 8. Hör- & Gleichgewichtsnerv (nerve) -->
        <g class="ear-part" data-ear-part="nerve" data-ear-cat="inner" tabindex="0" role="button" aria-label="Hör- und Gleichgewichtsnerv">
          <path d="M 594 176 Q 668 184 786 164 L 786 248 Q 674 242 622 260 Q 634 220 594 176 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="3.5" stroke-linejoin="round" />
          <path d="M 624 192 Q 700 198 780 184" fill="none" stroke="#a16207" stroke-width="2" stroke-dasharray="6 5" />
          <path d="M 632 222 Q 706 226 780 220" fill="none" stroke="#a16207" stroke-width="2" stroke-dasharray="6 5" />
          <text x="726" y="274" text-anchor="middle" font-size="12" font-weight="700" fill="#854d0e">→ Gehirn</text>
        </g>

        <!-- Beschriftungs-Markierungen -->
        <g class="ear-labels ${labelsHidden}" pointer-events="none">
          <line x1="138" y1="88" x2="112" y2="62" stroke="#334155" stroke-width="1.6" />
          <rect x="44" y="42" width="114" height="24" rx="7" class="ear-label-box" /><text x="101" y="58" text-anchor="middle" class="ear-label-txt">Ohrmuschel</text>

          <line x1="262" y1="170" x2="262" y2="118" stroke="#334155" stroke-width="1.6" />
          <rect x="200" y="94" width="124" height="24" rx="7" class="ear-label-box" /><text x="262" y="110" text-anchor="middle" class="ear-label-txt">Gehörgang</text>

          <line x1="358" y1="254" x2="318" y2="306" stroke="#334155" stroke-width="1.6" />
          <rect x="242" y="306" width="110" height="24" rx="7" class="ear-label-box" /><text x="297" y="322" text-anchor="middle" class="ear-label-txt">Trommelfell</text>

          <line x1="414" y1="146" x2="418" y2="76" stroke="#334155" stroke-width="1.6" />
          <rect x="348" y="52" width="146" height="24" rx="7" class="ear-label-box" /><text x="421" y="68" text-anchor="middle" class="ear-label-txt">Gehörknöchelchen</text>

          <line x1="418" y1="364" x2="478" y2="378" stroke="#334155" stroke-width="1.6" />
          <rect x="478" y="366" width="124" height="24" rx="7" class="ear-label-box" /><text x="540" y="382" text-anchor="middle" class="ear-label-txt">Ohrtrompete</text>

          <line x1="560" y1="98" x2="588" y2="66" stroke="#334155" stroke-width="1.6" />
          <rect x="556" y="44" width="166" height="24" rx="7" class="ear-label-box" /><text x="639" y="60" text-anchor="middle" class="ear-label-txt">Gleichgewichtsorgan</text>

          <line x1="594" y1="304" x2="626" y2="338" stroke="#334155" stroke-width="1.6" />
          <rect x="596" y="338" width="154" height="24" rx="7" class="ear-label-box" /><text x="673" y="354" text-anchor="middle" class="ear-label-txt">Hörschnecke</text>

          <line x1="726" y1="170" x2="732" y2="128" stroke="#334155" stroke-width="1.6" />
          <rect x="668" y="102" width="124" height="24" rx="7" class="ear-label-box" /><text x="730" y="118" text-anchor="middle" class="ear-label-txt">Hörnerv</text>
        </g>
      </svg>
      <button type="button" class="stage-fs-icon-btn ${isFs ? "is-active" : ""}" id="ear-fs-btn" data-explore-fs-toggle="true" aria-pressed="${isFs ? "true" : "false"}" aria-label="Vollbildmodus ein- oder ausschalten" title="Vollbildmodus">
        ${getFsIconSvg(isFs)}
      </button>
    `;
  }

  function renderDetailCard() {
    const card = document.getElementById("ear-detail-card");
    if (!card) return;

    if (state.mode === "challenge") {
      const done = state.challenge.queue.length === 0;
      const target = partsById[state.challenge.currentId];
      card.innerHTML = done
        ? `
          <div class="callout callout-info">
            <h3>🏆 Ohr-Beschriftung gemeistert!</h3>
            <p>Du hast alle ${EAR_PARTS.length} Bestandteile des Ohrs bei nur ${state.challenge.wrong} Fehlversuchen sicher gefunden (+40 EP).</p>
            <button type="button" class="btn btn-primary btn-sm" id="ear-ch-replay">🔁 Nochmal üben</button>
          </div>
        `
        : `
          <div class="detail-header-row">
            <span class="detail-cat-pill cat-optics">Zuordnungs-Übung</span>
            <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="ear-detail-card" aria-pressed="false">🔊 Vorlesen</button>
          </div>
          <h2>Tippe im Ohrbild auf:<br/>${target ? target.name : ""}</h2>
          <p class="muted-note">Treffer: <strong>${state.challenge.score} / ${EAR_PARTS.length}</strong> · Fehlversuche: <strong>${state.challenge.wrong}</strong></p>
          ${state.challenge.hintText ? `<div class="callout callout-science">${state.challenge.hintText}</div>` : ""}
          <div class="detail-nav-row" style="margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" id="ear-ch-hint">💡 Hinweis</button>
            <button type="button" class="btn btn-ghost btn-sm" id="ear-ch-reset">Neu mischen</button>
          </div>
        `;
      const replay = document.getElementById("ear-ch-replay");
      if (replay) replay.addEventListener("click", function () { startEarChallenge(); render(); });
      const hint = document.getElementById("ear-ch-hint");
      if (hint && target) hint.addEventListener("click", function () { state.challenge.hintText = target.hint; renderDetailCard(); });
      const rst = document.getElementById("ear-ch-reset");
      if (rst) rst.addEventListener("click", function () { startEarChallenge(); render(); });
      return;
    }

    const p = partsById[state.selectedId] || EAR_PARTS[0];
    const idx = EAR_PARTS.indexOf(p);
    const prev = EAR_PARTS[(idx - 1 + EAR_PARTS.length) % EAR_PARTS.length];
    const next = EAR_PARTS[(idx + 1) % EAR_PARTS.length];
    const catMap = { outer: "cat-optics", middle: "cat-coats", inner: "cat-neural" };

    card.innerHTML = `
      <div class="detail-header-row">
        <span class="detail-cat-pill ${catMap[p.category] || "cat-optics"}">${p.categoryLabel}</span>
        <div class="detail-head-actions">
          <span class="detail-step">${idx + 1} / ${EAR_PARTS.length}</span>
          <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="ear-detail-card" aria-pressed="false" title="Text vorlesen">🔊 Vorlesen</button>
        </div>
      </div>
      <h2>${p.name}</h2>
      <p class="muted-note" style="margin: -8px 0 0;">Fachbegriff: <em>${p.latin}</em></p>
      <p class="detail-role">${p.shortRole}</p>
      <p class="detail-desc">${p.description}</p>
      <div class="detail-box">
        <span class="detail-box-title">🛡️ Gehörschutz &amp; Gesundheit</span>
        ${p.protectionTip}
      </div>
      <div class="detail-box">
        <span class="detail-box-title">✨ Biologisches Wissen</span>
        ${p.funFact}
      </div>
      <div class="detail-nav-row">
        <button type="button" class="btn btn-secondary btn-sm" id="ear-prev-btn">← ${prev.name}</button>
        <button type="button" class="btn btn-primary btn-sm" id="ear-next-btn">${next.name} →</button>
      </div>
    `;

    document.getElementById("ear-prev-btn").addEventListener("click", function () {
      selectPart(prev.id, true);
    });
    document.getElementById("ear-next-btn").addEventListener("click", function () {
      selectPart(next.id, true);
    });
  }

  function applySvgHighlights() {
    document.querySelectorAll("#ear-anatomy-svg [data-ear-part]").forEach(function (el) {
      const id = el.getAttribute("data-ear-part");
      const cat = el.getAttribute("data-ear-cat");
      const isSelected = state.mode === "explore" && state.selectedId === id;
      const isDim = state.mode === "explore" && state.filter !== "all" && state.filter !== cat;
      el.classList.toggle("is-selected", isSelected);
      el.classList.toggle("is-dimmed", isDim);
    });
  }

  function selectPart(id, markExplored) {
    if (!partsById[id]) return;
    state.selectedId = id;
    if (markExplored) {
      const wasNew = !exploredSet.has(id);
      exploredSet.add(id);
      saveExplored();
      if (wasNew && window.OpticLab.Game) {
        window.OpticLab.Game.addXP(12, "ear_" + id);
      }
      if (exploredSet.size === EAR_PARTS.length && window.OpticLab.Game) {
        window.OpticLab.Game.addXP(40, "ear_all_explored");
      }
    }
    if (window.OpticLab.Speech) window.OpticLab.Speech.stop();
    applySvgHighlights();
    renderDetailCard();
    renderPills();
    updateCounter();
  }

  function handleGuess(id) {
    if (!state.challenge.currentId) return;
    const svgEl = document.querySelector('#ear-anatomy-svg [data-ear-part="' + id + '"]');
    if (id === state.challenge.currentId) {
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("correct");
      state.challenge.score += 1;
      state.challenge.hintText = "";
      if (svgEl) svgEl.classList.add("is-correct-flash");
      state.challenge.queue.shift();
      state.challenge.currentId = state.challenge.queue[0] || "";
      if (!state.challenge.currentId && window.OpticLab.Game) {
        window.OpticLab.Game.addXP(40, "ear_challenge_done");
        window.OpticLab.Game.showToast("👂", "Ohr-Übung abgeschlossen!", "+40 EP verdient!");
      }
      renderDetailCard();
    } else {
      if (window.OpticLab.Game) window.OpticLab.Game.playSound("wrong");
      state.challenge.wrong += 1;
      if (svgEl) {
        svgEl.classList.add("is-wrong-flash");
        setTimeout(function () { svgEl.classList.remove("is-wrong-flash"); }, 450);
      }
      renderDetailCard();
    }
  }

  function renderPills() {
    const grid = document.getElementById("ear-pills-grid");
    if (!grid) return;
    grid.innerHTML = EAR_PARTS.map(function (p) {
      const active = state.mode === "explore" && state.selectedId === p.id;
      const done = exploredSet.has(p.id);
      return `<button type="button" class="part-pill ${active ? "is-active" : ""}" data-ear-pill="${p.id}">${done ? '<span class="check-mark" aria-hidden="true">✓</span>' : ""}<span>${p.name}</span></button>`;
    }).join("");

    grid.querySelectorAll("[data-ear-pill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-ear-pill");
        if (state.mode === "challenge") {
          state.mode = "explore";
          render();
        }
        selectPart(id, true);
      });
    });
  }

  function updateCounter() {
    const el = document.getElementById("ear-explored-counter");
    if (el) el.innerHTML = `Ohr erkundet: <strong>${exploredSet.size} / ${EAR_PARTS.length}</strong>`;
  }

  function render() {
    const root = document.getElementById("ear-module-root");
    if (!root) return;

    const filterButtons = [
      { id: "all", label: "Alle 8 Bestandteile" },
      { id: "outer", label: "Außenohr" },
      { id: "middle", label: "Mittelohr" },
      { id: "inner", label: "Innenohr" }
    ].map(function (f) {
      return `<button type="button" class="chip ${state.filter === f.id ? "is-active" : ""}" data-ear-filter="${f.id}">${f.label}</button>`;
    }).join("");

    root.innerHTML = `
      <div class="toolbar-row ear-toolbar">
        <div class="filter-group" role="group" aria-label="Bereiche des Ohrs filtern">
          ${filterButtons}
        </div>
        <div class="ear-mode-actions">
          <button type="button" class="btn btn-sm ${state.mode === "explore" ? "btn-primary" : "btn-secondary"}" data-ear-submode="explore">👂 Ohr erkunden</button>
          <button type="button" class="btn btn-sm ${state.mode === "challenge" ? "btn-primary" : "btn-secondary"}" data-ear-submode="challenge">🎯 Ohr-Beschriftung üben</button>
          <div class="stat-badge" id="ear-explored-counter">Ohr erkundet: <strong>${exploredSet.size} / ${EAR_PARTS.length}</strong></div>
        </div>
      </div>

      <div class="anatomy-grid">
        <div class="card diagram-card">
          <div class="diagram-header">
            <span class="diagram-caption">Schematischer Schnitt durch Außen-, Mittel- und Innenohr (links = außen, rechts = Richtung Gehirn)</span>
            <label class="toggle-inline">
              <input type="checkbox" id="toggle-ear-labels" ${state.showLabels ? "checked" : ""} ${state.mode === "challenge" ? "disabled" : ""} />
              <span>Beschriftung einblenden</span>
            </label>
          </div>
          <div class="svg-stage" id="ear-svg-stage">${buildEarSvg()}</div>
          <div class="diagram-legend">
            <span><i class="dot dot-optics"></i> Außenohr (Schallaufnahme)</span>
            <span><i class="dot dot-coats"></i> Mittelohr (Verstärkung)</span>
            <span><i class="dot dot-neural"></i> Innenohr (Haarzellen &amp; Gleichgewicht)</span>
          </div>
        </div>

        <aside class="card detail-card" id="ear-detail-card" aria-live="polite"></aside>
      </div>

      <div class="card parts-strip-card">
        <div class="parts-strip-header">
          <h3>Direktauswahl — Alle 8 Ohr-Bestandteile</h3>
          <span class="muted-note">Grünes Häkchen = bereits gelesen</span>
        </div>
        <div class="parts-pill-grid" id="ear-pills-grid"></div>
      </div>
    `;

    root.querySelectorAll("[data-ear-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-ear-filter");
        if (state.mode !== "explore") state.mode = "explore";
        render();
      });
    });

    root.querySelectorAll("[data-ear-submode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-ear-submode");
        if (state.mode === "challenge") startEarChallenge();
        render();
      });
    });

    const lblToggle = document.getElementById("toggle-ear-labels");
    if (lblToggle) {
      lblToggle.addEventListener("change", function () {
        state.showLabels = lblToggle.checked;
        const lblG = document.querySelector("#ear-anatomy-svg .ear-labels");
        if (lblG) lblG.classList.toggle("is-hidden", !state.showLabels);
      });
    }

    const svg = document.getElementById("ear-anatomy-svg");
    if (svg) {
      svg.addEventListener("click", function (e) {
        const part = e.target.closest("[data-ear-part]");
        if (!part) return;
        const id = part.getAttribute("data-ear-part");
        if (state.mode === "challenge") handleGuess(id);
        else selectPart(id, true);
      });
      svg.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          const part = e.target.closest("[data-ear-part]");
          if (!part) return;
          e.preventDefault();
          const id = part.getAttribute("data-ear-part");
          if (state.mode === "challenge") handleGuess(id);
          else selectPart(id, true);
        }
      });
    }

    applySvgHighlights();
    renderDetailCard();
    renderPills();
  }

  function init() {
    render();
  }

  return {
    PARTS: EAR_PARTS,
    init: init,
    refreshUI: render,
    reloadForUser: function () { loadExplored(); render(); },
    resetForUser: function () {
      exploredSet = new Set();
      saveExplored();
      state.selectedId = "cochlea";
      state.mode = "explore";
      render();
    },
    getExploredCount: function () { return exploredSet.size; }
  };
})();
