/* ==========================================================================
   SehLabor — Wissenstest Biologie Klasse 8 (100 % Deutsch)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Quiz = (function () {
  let questions = [];
  let activeSet = [];
  let currentIdx = 0;
  let answered = false;
  let answers = [];
  let quizPoints = 0;
  let quizStreak = 0;
  let onProgressUpdate = null;

  function wrongStorageKey(explicitUid) {
    const uid = explicitUid || (window.OpticLab.getActiveUserKey ? window.OpticLab.getActiveUserKey() : "guest");
    return "sehlabor_quiz_wrong_v1__" + uid;
  }

  function saveQuizWrongIds(ids) {
    try {
      localStorage.setItem(wrongStorageKey(), JSON.stringify(ids || []));
    } catch (e) {}
  }

  function getWrongQuestionIds(explicitUid) {
    try {
      const raw = localStorage.getItem(wrongStorageKey(explicitUid));
      if (raw === null || raw === undefined) return null;
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return null;
    }
  }

  function reloadForUser() {
    updateBestScoreBadge();
    if (questions && questions.length > 0) {
      startQuiz(questions);
    }
  }

  function resetForUser() {
    try {
      localStorage.removeItem(wrongStorageKey());
    } catch (e) {}
    updateBestScoreBadge();
    if (questions && questions.length > 0) {
      startQuiz(questions);
    }
  }

  function getQuestionMeta() {
    const list = (window.OpticLab.DATA && window.OpticLab.DATA.quiz) || questions || [];
    return list.map(function (q, idx) {
      return {
        id: "QZ-" + String(idx + 1).padStart(2, "0"),
        domainLabel: "Wissenstest · " + (q.topic || "Allgemein"),
        question: q.question
      };
    });
  }

  function init(callbacks) {
    questions = window.OpticLab.DATA.quiz;
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    updateBestScoreBadge();
    startQuiz(questions);
  }

  function randomInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const buf = new Uint32Array(1);
      const limit = Math.floor(4294967296 / maxExclusive) * maxExclusive;
      let val = 0;
      do {
        window.crypto.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return val % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function randomizeQuestionOptions(q, avoidSameOrder) {
    const indexed = q.options.map(function (text, idx) {
      return { text: text, isCorrect: idx === q.correct };
    });
    let mixed = shuffleArray(indexed);
    if (avoidSameOrder && indexed.length > 1) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const same = mixed.every(function (opt, i) {
          return opt.text === q.options[i];
        });
        if (!same) break;
        mixed = shuffleArray(indexed);
      }
    }
    let correctIdx = 0;
    mixed.forEach(function (opt, i) {
      if (opt.isCorrect) correctIdx = i;
    });
    return {
      id: q.id,
      topic: q.topic,
      question: q.question,
      options: mixed.map(function (o) { return o.text; }),
      correct: correctIdx,
      explanation: q.explanation
    };
  }

  function startQuiz(questionList) {
    activeSet = shuffleArray(questionList).map(function (q) {
      return randomizeQuestionOptions(q, false);
    });
    currentIdx = 0;
    answered = false;
    answers = [];
    quizPoints = 0;
    quizStreak = 0;
    updateQuizHeaderBadges();
    renderQuestion();
  }

  function onTabVisit() {
    if (!questions || questions.length === 0) return;
    if (answers.length === 0 || answers.length >= activeSet.length) {
      startQuiz(questions);
      return;
    }
    const startIdx = answered ? currentIdx + 1 : currentIdx;
    for (let i = startIdx; i < activeSet.length; i++) {
      activeSet[i] = randomizeQuestionOptions(activeSet[i], true);
    }
    if (!answered) {
      renderQuestion();
    }
  }

  function updateQuizHeaderBadges() {
    const ptsBadge = document.getElementById("quiz-points-badge");
    const comboBadge = document.getElementById("quiz-combo-badge");
    if (ptsBadge) ptsBadge.innerHTML = `Punkte: <strong>${quizPoints}</strong>`;
    if (comboBadge) comboBadge.innerHTML = `Serie: <strong>${quizStreak}</strong> 🔥`;
  }

  function updateBestScoreBadge() {
    const best = window.OpticLab.Progress.getBestQuizScore();
    const badge = document.getElementById("quiz-best-badge");
    if (!badge) return;
    if (best === null) {
      badge.innerHTML = `Bestes Ergebnis: <strong>Noch offen</strong>`;
    } else {
      badge.innerHTML = `Bestes Ergebnis: <strong>${best} von ${questions.length}</strong>`;
    }
  }

  function renderQuestion() {
    const container = document.getElementById("quiz-container");
    const q = activeSet[currentIdx];
    const progressPct = Math.round((currentIdx / activeSet.length) * 100);
    const letters = ["A", "B", "C", "D"];

    let optionsHtml = "";
    q.options.forEach(function (optText, idx) {
      optionsHtml += `
        <button class="quiz-option-btn" data-opt-index="${idx}">
          <span class="opt-letter">${letters[idx]}</span>
          <span>${optText}</span>
        </button>
      `;
    });

    container.innerHTML = `
      <div class="quiz-progress-row">
        <span>Aufgabe ${currentIdx + 1} von ${activeSet.length}</span>
        <div class="detail-head-actions">
          <span class="quiz-topic-tag">${q.topic}</span>
          <button type="button" class="btn btn-ghost btn-sm speak-btn" data-speak-target="quiz-question-read-area" aria-pressed="false" title="Frage &amp; Antworten vorlesen">🔊 Vorlesen</button>
        </div>
      </div>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: ${progressPct}%"></div>
      </div>

      <div id="quiz-question-read-area">
        <h2 class="quiz-question-text">${q.question}</h2>

        <div class="quiz-options" id="quiz-options-list">
          ${optionsHtml}
        </div>
      </div>

      <div id="quiz-feedback-slot"></div>

      <div class="quiz-actions">
        <button class="btn btn-primary is-hidden" id="quiz-next-btn">
          ${currentIdx === activeSet.length - 1 ? "Ergebnis auswerten →" : "Nächste Aufgabe →"}
        </button>
      </div>
    `;

    answered = false;

    container.querySelectorAll(".quiz-option-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (answered) return;
        handleAnswer(Number(btn.getAttribute("data-opt-index")));
      });
    });

    document.getElementById("quiz-next-btn").addEventListener("click", function () {
      if (currentIdx < activeSet.length - 1) {
        currentIdx += 1;
        renderQuestion();
      } else {
        renderSummary();
      }
    });
  }

  function handleAnswer(chosenIdx) {
    answered = true;
    const q = activeSet[currentIdx];
    const isCorrect = chosenIdx === q.correct;

    answers.push({ question: q, chosen: chosenIdx, isCorrect: isCorrect });

    let gained = 0;
    if (isCorrect) {
      quizStreak += 1;
      const mult = quizStreak >= 6 ? 2 : quizStreak >= 4 ? 1.5 : quizStreak >= 2 ? 1.25 : 1;
      gained = Math.round(100 * mult);
      quizPoints += gained;
      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound(quizStreak >= 3 ? "combo" : "correct");
        window.OpticLab.Game.recordStreak(quizStreak);
      }
    } else {
      quizStreak = 0;
      if (window.OpticLab.Game) {
        window.OpticLab.Game.playSound("wrong");
      }
    }
    updateQuizHeaderBadges();

    const optionBtns = document.querySelectorAll("#quiz-options-list .quiz-option-btn");
    optionBtns.forEach(function (btn, idx) {
      btn.disabled = true;
      if (idx === q.correct) btn.classList.add("is-correct");
      if (idx === chosenIdx && !isCorrect) btn.classList.add("is-wrong");
    });

    const feedbackSlot = document.getElementById("quiz-feedback-slot");
    feedbackSlot.innerHTML = `
      <div class="quiz-feedback ${isCorrect ? "correct" : "wrong"}">
        <strong>${isCorrect ? `✓ Richtig beantwortet! (+${gained} Punkte)` : "✗ Nicht richtig – fachliche Begründung:"}</strong>
        ${q.explanation}
      </div>
    `;

    document.getElementById("quiz-next-btn").classList.remove("is-hidden");
  }

  function renderSummary() {
    const container = document.getElementById("quiz-container");
    const total = activeSet.length;
    const correctCount = answers.filter(function (a) { return a.isCorrect; }).length;
    const pct = Math.round((correctCount / total) * 100);

    let hs = null;
    let xpEarned = 0;
    if (total === questions.length) {
      const wrongIds = answers
        .filter(function (a) { return !a.isCorrect; })
        .map(function (a) {
          const idx = questions.findIndex(function (item) { return item.question === a.question.question; });
          return idx >= 0 ? ("QZ-" + String(idx + 1).padStart(2, "0")) : "";
        })
        .filter(Boolean);
      saveQuizWrongIds(wrongIds);
      window.OpticLab.Progress.saveQuizScore(correctCount);
      updateBestScoreBadge();
      onProgressUpdate();

      if (window.OpticLab.Game) {
        xpEarned = Math.min(180, Math.max(20, Math.round(quizPoints / 12)));
        hs = window.OpticLab.Game.recordHighscore("quiz", quizPoints, `${correctCount}/${total} richtig`);
        window.OpticLab.Game.addXP(xpEarned);
        if (correctCount >= 10) {
          window.OpticLab.Game.unlockBadge("quiz_ace");
        }
      }
    } else if (window.OpticLab.Game && correctCount > 0) {
      xpEarned = correctCount * 10;
      window.OpticLab.Game.addXP(xpEarned);
    }

    const byTopic = {};
    answers.forEach(function (a) {
      const t = a.question.topic;
      if (!byTopic[t]) byTopic[t] = { right: 0, total: 0 };
      byTopic[t].total += 1;
      if (a.isCorrect) byTopic[t].right += 1;
    });

    let topicsHtml = "";
    Object.keys(byTopic).forEach(function (topic) {
      const stat = byTopic[topic];
      topicsHtml += `
        <div class="topic-tile">
          <span>${topic}</span>
          <strong>${stat.right} / ${stat.total}</strong>
        </div>
      `;
    });

    const missed = answers.filter(function (a) { return !a.isCorrect; }).map(function (a) { return a.question; });
    let message = "Guter Anfang! Wiederhole die Modelle bei den Optik-Versuchen und die Lernübersicht und probiere es gleich noch einmal.";
    if (pct >= 90) message = "Ausgezeichnet! Du beherrschst alle Fachbegriffe und Zusammenhänge rund um das menschliche Auge sicher!";
    else if (pct >= 75) message = "Gutes Ergebnis! Die wichtigsten Grundlagen sitzen bereits – übe unten gezielt die falsch beantworteten Aufgaben.";

    container.innerHTML = `
      <div class="quiz-summary">
        <div class="score-circle">
          <strong>${pct} %</strong>
          <span>${correctCount} von ${total}</span>
        </div>
        <h2>${hs && hs.isNewRecord ? "🏆 Neuer Wissenstest-Rekord!" : (pct >= 80 ? "🎉 Sehr gute Leistung!" : "Dranbleiben lohnt sich!")}</h2>
        <p class="section-lead" style="margin: 8px auto 0;">${message}</p>

        <div class="arcade-rules-row" style="justify-content:center; margin-top: 14px;">
          <div class="rule-pill">🏆 Punkte: <strong>${quizPoints}</strong></div>
          ${xpEarned > 0 ? `<div class="rule-pill">✨ Verdiente EP: <strong>+${xpEarned} EP</strong></div>` : ""}
          ${hs && hs.rank ? `<div class="rule-pill">🥇 Bestenliste: <strong>Platz ${hs.rank}</strong></div>` : ""}
        </div>

        <div class="topic-breakdown">
          ${topicsHtml}
        </div>

        <div class="preset-btns" style="justify-content: center; margin-top: 16px;">
          <button class="btn btn-primary" id="quiz-restart-all">Gesamten Wissenstest neu starten</button>
          ${missed.length > 0 ? `<button class="btn btn-secondary" id="quiz-retry-missed">${missed.length} falsche Aufgabe${missed.length > 1 ? "n" : ""} gezielt üben</button>` : ""}
        </div>
      </div>
    `;

    document.getElementById("quiz-restart-all").addEventListener("click", function () {
      startQuiz(questions);
    });

    const retryBtn = document.getElementById("quiz-retry-missed");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        startQuiz(missed);
      });
    }
  }

  return {
    init: init,
    refreshBestBadge: updateBestScoreBadge,
    reloadForUser: reloadForUser,
    resetForUser: resetForUser,
    onTabVisit: onTabVisit,
    getWrongQuestionIds: getWrongQuestionIds,
    getQuestionMeta: getQuestionMeta
  };
})();
