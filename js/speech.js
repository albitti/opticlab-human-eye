/* ==========================================================================
   SehLabor — Vorlese-Hilfe (Web Speech API, lokal ohne Server)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Speech = (function () {
  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined";

  let activeBtn = null;

  function cleanText(raw) {
    return String(raw || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}✓✗✕●▬]/gu, " ")
      .replace(/→/g, " zu ")
      .replace(/\bz\.\s*B\./g, "zum Beispiel")
      .replace(/\bmind\./g, "mindestens")
      .replace(/\bca\./g, "circa")
      .replace(/\bdB\b/g, "Dezibel")
      .replace(/\bEP\b/g, "Erfahrungspunkte")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractTargetText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone.querySelectorAll("button, .speak-btn, .detail-nav-row, [aria-hidden='true']").forEach(function (n) {
      n.remove();
    });
    return cleanText(clone.textContent || "");
  }

  function pickGermanVoice() {
    if (!supported) return null;
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      return (
        voices.find(function (v) { return (v.lang || "").toLowerCase() === "de-de"; }) ||
        voices.find(function (v) { return (v.lang || "").toLowerCase().indexOf("de") === 0; }) ||
        null
      );
    } catch (e) {
      return null;
    }
  }

  function restoreButton(btn) {
    if (!btn) return;
    btn.classList.remove("is-speaking");
    btn.setAttribute("aria-pressed", "false");
    if (btn.dataset.origLabel) {
      btn.textContent = btn.dataset.origLabel;
    }
  }

  function stop() {
    if (activeBtn) {
      restoreButton(activeBtn);
      activeBtn = null;
    }
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      // Sprachausgabe-Abbruch optional
    }
  }

  function speak(text, btn) {
    const cleaned = cleanText(text);
    if (!cleaned || !supported) return;

    if (btn && activeBtn === btn) {
      stop();
      return;
    }

    stop();

    try {
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = "de-DE";
      utter.rate = 0.96;
      const deVoice = pickGermanVoice();
      if (deVoice) utter.voice = deVoice;

      if (btn) {
        if (!btn.dataset.origLabel) {
          btn.dataset.origLabel = btn.textContent.trim();
        }
        activeBtn = btn;
        btn.classList.add("is-speaking");
        btn.setAttribute("aria-pressed", "true");
        btn.textContent = "⏹ Stopp";
      }

      utter.onend = function () {
        if (activeBtn === btn) {
          restoreButton(btn);
          activeBtn = null;
        }
      };
      utter.onerror = function () {
        if (activeBtn === btn) {
          restoreButton(btn);
          activeBtn = null;
        }
      };

      window.speechSynthesis.speak(utter);
    } catch (e) {
      if (btn) restoreButton(btn);
      activeBtn = null;
    }
  }

  function init() {
    if (typeof document === "undefined") return;
    if (!supported && document.body) {
      document.body.classList.add("no-speech-api");
      return;
    }

    document.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-speak-target], [data-speak-text]");
      if (!btn) return;
      const targetId = btn.getAttribute("data-speak-target");
      const rawText = targetId
        ? extractTargetText(document.getElementById(targetId))
        : btn.getAttribute("data-speak-text");
      if (rawText) {
        speak(rawText, btn);
      }
    });
  }

  return {
    init: init,
    speak: speak,
    stop: stop,
    isSupported: function () { return supported; }
  };
})();
