/**
 * SehLabor Medien & Ermutigungs-Impulse:
 * 1. Lädt bei jedem Seitenaufruf rotierende Bibelverse vom Server (/api/verses) in die Kopfzeile
 * 2. Stellt eine iPad-freundliche Zoom-Lightbox für die Themenbilder bereit
 */
(function () {
  "use strict";

  window.OpticLab = window.OpticLab || {};

  const FALLBACK_VERSES = [
    {
      id: "ps139_14",
      tag: "Wunderbar geschaffen",
      quote: "Ich danke dir dafür, dass ich wunderbar gemacht bin; wunderbar sind deine Werke; das erkennt meine Seele.",
      ref: "Psalm 139,14"
    },
    {
      id: "spr20_12",
      tag: "Auge & Ohr",
      quote: "Ein hörendes Ohr und ein sehendes Auge, die macht beide der HERR.",
      ref: "Sprüche 20,12"
    },
    {
      id: "mt6_22",
      tag: "Licht des Leibes",
      quote: "Das Auge ist des Leibes Licht. Wenn dein Auge lauter ist, so wird dein ganzer Leib licht sein.",
      ref: "Matthäus 6,22"
    },
    {
      id: "pred11_7",
      tag: "Freude am Licht",
      quote: "Es ist das Licht süß, und den Augen lieblich, die Sonne zu sehen.",
      ref: "Prediger 11,7"
    },
    {
      id: "ps36_10",
      tag: "Quelle des Lichts",
      quote: "Denn bei dir ist die Quelle des Lebens, und in deinem Lichte sehen wir das Licht.",
      ref: "Psalm 36,10"
    },
    {
      id: "ps17_8",
      tag: "Schutz & Bewahrung",
      quote: "Behüte mich wie einen Augapfel im Auge, beschirme mich unter dem Schatten deiner Flügel.",
      ref: "Psalm 17,8"
    },
    {
      id: "spr15_30",
      tag: "Freundlicher Blick",
      quote: "Freundlicher Blick erfreut das Herz; eine gute Botschaft labt das Gebein.",
      ref: "Sprüche 15,30"
    },
    {
      id: "ps94_9",
      tag: "Staunen über die Sinne",
      quote: "Der das Ohr gepflanzt hat, sollte der nicht hören? Der das Auge gemacht hat, sollte der nicht sehen?",
      ref: "Psalm 94,9"
    },
    {
      id: "eph1_18",
      tag: "Erleuchtete Augen",
      quote: "Er erleuchte die Augen eures Herzens, damit ihr erkennt, zu welcher Hoffnung ihr berufen seid.",
      ref: "Epheser 1,18"
    },
    {
      id: "joh8_12",
      tag: "Licht des Lebens",
      quote: "Ich bin das Licht der Welt. Wer mir nachfolgt, der wird nicht wandeln in der Finsternis, sondern wird das Licht des Lebens haben.",
      ref: "Johannes 8,12"
    },
    {
      id: "ps119_18",
      tag: "Offene Augen",
      quote: "Öffne mir die Augen, dass ich sehe die Wunder an deinem Gesetz.",
      ref: "Psalm 119,18"
    },
    {
      id: "jak1_19",
      tag: "Achtsames Hören",
      quote: "Ein jeder Mensch sei schnell zum Hören, langsam zum Reden, langsam zum Zorn.",
      ref: "Jakobus 1,19"
    }
  ];

  const TAB_KEYS = [
    "lobby",
    "explore",
    "labs",
    "experiments",
    "quiz",
    "escape",
    "finaltest",
    "arcade",
    "records",
    "study",
    "teacher"
  ];

  let serverSelection = null;
  let activeTab = "lobby";
  let lightboxItems = [];
  let activeLightboxIdx = 0;
  let lightboxBackdrop = null;

  function getHeaderVerseCard() {
    return document.getElementById("header-bible-verse");
  }

  function applyVerseToCard(card, verse) {
    if (!card || !verse) return;
    const tagEl = card.querySelector(".bible-verse-tag");
    const quoteEl = card.querySelector(".bible-verse-quote");
    const refEl = card.querySelector(".bible-verse-ref");

    if (tagEl && verse.tag) tagEl.textContent = verse.tag;
    if (quoteEl && verse.quote) quoteEl.textContent = "„" + verse.quote + "“";
    if (refEl && verse.ref) refEl.textContent = "— " + verse.ref;
    if (verse.id) card.setAttribute("data-verse-id", verse.id);

    card.classList.remove("is-updating");
  }

  function pickLocalVerse(excludeId) {
    const pool = FALLBACK_VERSES.filter(function (v) {
      return v.id !== excludeId;
    });
    const list = pool.length > 0 ? pool : FALLBACK_VERSES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function buildLocalSelection() {
    const shuffled = FALLBACK_VERSES.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }

    const map = {};
    TAB_KEYS.forEach(function (tab, idx) {
      map[tab] = shuffled[idx % shuffled.length];
    });
    return map;
  }

  function renderHeaderVerseForTab(tabId) {
    const card = getHeaderVerseCard();
    if (!card) return;
    const key = tabId || activeTab || "lobby";
    card.setAttribute("data-verse-tab", key);

    let verse = null;
    if (serverSelection && serverSelection[key]) {
      verse = serverSelection[key];
    } else {
      verse = pickLocalVerse(card.getAttribute("data-verse-id") || "");
    }
    applyVerseToCard(card, verse);
  }

  function setActiveTab(tabId) {
    activeTab = tabId || "lobby";
    renderHeaderVerseForTab(activeTab);
  }

  function loadServerVerses() {
    if (window.location.protocol === "file:") {
      serverSelection = buildLocalSelection();
      renderHeaderVerseForTab(activeTab);
      return;
    }

    fetch("/api/verses?_=" + Date.now(), {
      cache: "no-store",
      headers: { Accept: "application/json" }
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (payload) {
        if (!payload || !payload.selection) {
          serverSelection = buildLocalSelection();
        } else {
          serverSelection = payload.selection;
        }
        renderHeaderVerseForTab(activeTab);
      })
      .catch(function () {
        serverSelection = buildLocalSelection();
        renderHeaderVerseForTab(activeTab);
      });
  }

  function refreshSingleVerse(card) {
    if (!card) return;
    const tab = activeTab || card.getAttribute("data-verse-tab") || "lobby";
    const currentId = card.getAttribute("data-verse-id") || "";
    card.classList.add("is-updating");

    if (window.OpticLab.Game) {
      window.OpticLab.Game.playSound("tick");
    }

    function applyNext(verse) {
      if (!serverSelection) serverSelection = {};
      serverSelection[tab] = verse;
      applyVerseToCard(card, verse);
    }

    if (window.location.protocol === "file:") {
      applyNext(pickLocalVerse(currentId));
      return;
    }

    const url =
      "/api/verses?tab=" +
      encodeURIComponent(tab) +
      "&exclude=" +
      encodeURIComponent(currentId) +
      "&_=" +
      Date.now();

    fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" }
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (payload) {
        if (payload && payload.verse) {
          applyNext(payload.verse);
        } else {
          applyNext(pickLocalVerse(currentId));
        }
      })
      .catch(function () {
        applyNext(pickLocalVerse(currentId));
      });
  }

  function setupVerseRefreshButtons() {
    document.querySelectorAll(".bible-verse-refresh-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const card = btn.closest(".bible-verse-card") || getHeaderVerseCard();
        refreshSingleVerse(card);
      });
    });
  }

  function buildLightboxDom() {
    lightboxBackdrop = document.createElement("div");
    lightboxBackdrop.id = "media-lightbox-backdrop";
    lightboxBackdrop.className = "media-lightbox-backdrop no-print";
    lightboxBackdrop.hidden = true;
    lightboxBackdrop.innerHTML =
      '<div class="media-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="media-lightbox-title">' +
      '  <div class="media-lightbox-topbar">' +
      '    <span id="media-lightbox-counter" class="media-lightbox-counter">Bild 1 / 1</span>' +
      '    <button type="button" id="media-lightbox-close" class="btn btn-secondary btn-sm" aria-label="Bildansicht schließen">✕ Schließen</button>' +
      "  </div>" +
      '  <div class="media-lightbox-stage">' +
      '    <img id="media-lightbox-img" src="" alt="" />' +
      "  </div>" +
      '  <div class="media-lightbox-footer">' +
      '    <div class="media-lightbox-meta">' +
      '      <h3 id="media-lightbox-title"></h3>' +
      '      <p id="media-lightbox-caption"></p>' +
      "    </div>" +
      '    <div class="media-lightbox-nav">' +
      '      <button type="button" id="media-lightbox-prev" class="btn btn-ghost btn-sm" aria-label="Vorheriges Bild">◀ Zurück</button>' +
      '      <button type="button" id="media-lightbox-next" class="btn btn-ghost btn-sm" aria-label="Nächstes Bild">Weiter ▶</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(lightboxBackdrop);

    lightboxBackdrop.addEventListener("click", function (ev) {
      if (ev.target === lightboxBackdrop) {
        closeLightbox();
      }
    });

    const closeBtn = document.getElementById("media-lightbox-close");
    const prevBtn = document.getElementById("media-lightbox-prev");
    const nextBtn = document.getElementById("media-lightbox-next");

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        stepLightbox(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        stepLightbox(1);
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (!lightboxBackdrop || lightboxBackdrop.hidden) return;
      if (ev.key === "Escape") closeLightbox();
      if (ev.key === "ArrowLeft") stepLightbox(-1);
      if (ev.key === "ArrowRight") stepLightbox(1);
    });
  }

  function renderLightboxItem() {
    if (!lightboxItems.length) return;
    const item = lightboxItems[activeLightboxIdx];
    const imgEl = document.getElementById("media-lightbox-img");
    const titleEl = document.getElementById("media-lightbox-title");
    const captionEl = document.getElementById("media-lightbox-caption");
    const counterEl = document.getElementById("media-lightbox-counter");

    if (imgEl) {
      imgEl.src = item.src;
      imgEl.alt = item.title;
    }
    if (titleEl) titleEl.textContent = item.title;
    if (captionEl) captionEl.textContent = item.caption;
    if (counterEl) {
      counterEl.textContent = "Bild " + (activeLightboxIdx + 1) + " / " + lightboxItems.length;
    }
  }

  function openLightbox(index) {
    if (!lightboxBackdrop || !lightboxItems.length) return;
    activeLightboxIdx = (index + lightboxItems.length) % lightboxItems.length;
    renderLightboxItem();
    lightboxBackdrop.hidden = false;
    if (window.OpticLab.Game) {
      window.OpticLab.Game.playSound("tick");
    }
  }

  function stepLightbox(delta) {
    if (!lightboxItems.length) return;
    activeLightboxIdx = (activeLightboxIdx + delta + lightboxItems.length) % lightboxItems.length;
    renderLightboxItem();
  }

  function closeLightbox() {
    if (!lightboxBackdrop) return;
    lightboxBackdrop.hidden = true;
  }

  function setupTopicLightbox() {
    const buttons = document.querySelectorAll(".topic-figure-btn");
    if (!buttons.length) return;

    lightboxItems = [];
    buttons.forEach(function (btn, idx) {
      const img = btn.querySelector("img");
      const src = btn.getAttribute("data-lightbox-src") || (img ? img.getAttribute("src") : "");
      const title = btn.getAttribute("data-lightbox-title") || (img ? img.getAttribute("alt") : "");
      const caption = btn.getAttribute("data-lightbox-caption") || "";
      lightboxItems.push({
        src: src,
        title: title,
        caption: caption
      });

      btn.addEventListener("click", function () {
        openLightbox(idx);
      });
    });

    buildLightboxDom();
  }

  function init() {
    setupVerseRefreshButtons();
    loadServerVerses();
    setupTopicLightbox();
  }

  window.OpticLab.Media = {
    init: init,
    setActiveTab: setActiveTab,
    openLightbox: openLightbox,
    refreshVerses: loadServerVerses
  };
})();
