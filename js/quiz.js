/* ==========================================================================
   OpticLab — Biologie-Quiz Klasse 8 (Deutsch)
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Quiz = (function () {
  let questions = [];
  let activeSet = [];
  let currentIdx = 0;
  let answered = false;
  let answers = [];
  let onProgressUpdate = null;

  function init(callbacks) {
    questions = window.OpticLab.DATA.quiz;
    onProgressUpdate = callbacks && callbacks.onProgressUpdate ? callbacks.onProgressUpdate : function () {};
    updateBestScoreBadge();
    startQuiz(questions);
  }

  function startQuiz(questionList) {
    activeSet = questionList.slice();
    currentIdx = 0;
    answered = false;
    answers = [];
    renderQuestion();
  }

  function updateBestScoreBadge() {
    const best = window.OpticLab.Progress.getBestQuizScore();
    const badge = document.getElementById("quiz-best-badge");
    if (!badge) return;
    if (best === null) {
      badge.innerHTML = `Bestleistung: <strong>Noch nicht absolviert</strong>`;
    } else {
      badge.innerHTML = `Bestleistung: <strong>${best} / ${questions.length}</strong>`;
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
        <span>Frage ${currentIdx + 1} von ${activeSet.length}</span>
        <span class="quiz-topic-tag">${q.topic}</span>
      </div>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: ${progressPct}%"></div>
      </div>

      <h2 class="quiz-question-text">${q.question}</h2>

      <div class="quiz-options" id="quiz-options-list">
        ${optionsHtml}
      </div>

      <div id="quiz-feedback-slot"></div>

      <div class="quiz-actions">
        <button class="btn btn-primary is-hidden" id="quiz-next-btn">
          ${currentIdx === activeSet.length - 1 ? "Auswertung anzeigen →" : "Nächste Frage →"}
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

    const optionBtns = document.querySelectorAll("#quiz-options-list .quiz-option-btn");
    optionBtns.forEach(function (btn, idx) {
      btn.disabled = true;
      if (idx === q.correct) btn.classList.add("is-correct");
      if (idx === chosenIdx && !isCorrect) btn.classList.add("is-wrong");
    });

    const feedbackSlot = document.getElementById("quiz-feedback-slot");
    feedbackSlot.innerHTML = `
      <div class="quiz-feedback ${isCorrect ? "correct" : "wrong"}">
        <strong>${isCorrect ? "✓ Richtig!" : "✗ Leider nicht ganz – Erklärung:"}</strong>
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

    if (total === questions.length) {
      window.OpticLab.Progress.saveQuizScore(correctCount);
      updateBestScoreBadge();
      onProgressUpdate();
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
    let message = "Guter Start! Schau dir die Simulationen im Optik-Labor und den Lernzettel noch einmal an und versuche es erneut.";
    if (pct >= 90) message = "Hervorragend! Du beherrschst das Thema „Das menschliche Auge“ (Klasse 8) absolut sicher – bereit für die Klassenarbeit!";
    else if (pct >= 75) message = "Starkes Ergebnis! Die meisten Fachbegriffe sitzen schon – wiederhole unten die offenen Fragen für volle 100 %.";

    container.innerHTML = `
      <div class="quiz-summary">
        <div class="score-circle">
          <strong>${pct}%</strong>
          <span>${correctCount} / ${total}</span>
        </div>
        <h2>${pct >= 80 ? "🎉 Klasse gemacht!" : "Weiter üben!"}</h2>
        <p class="section-lead" style="margin: 8px auto 0;">${message}</p>

        <div class="topic-breakdown">
          ${topicsHtml}
        </div>

        <div class="preset-btns" style="justify-content: center; margin-top: 16px;">
          <button class="btn btn-primary" id="quiz-restart-all">Komplettes Quiz wiederholen</button>
          ${missed.length > 0 ? `<button class="btn btn-secondary" id="quiz-retry-missed">${missed.length} falsche Frage${missed.length > 1 ? "n" : ""} wiederholen</button>` : ""}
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

  return { init: init };
})();
