/* ==========================================================================
   OpticLab — Grade 8 Eye Biology Quiz Engine
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.Quiz = (function () {
  let questions = [];
  let activeSet = [];
  let currentIdx = 0;
  let answered = false;
  let answers = []; // { question, chosen, isCorrect }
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
      badge.innerHTML = `Best Score: <strong>Not taken yet</strong>`;
    } else {
      badge.innerHTML = `Best Score: <strong>${best} / ${questions.length}</strong>`;
    }
  }

  function renderQuestion() {
    const container = document.getElementById("quiz-container");
    const q = activeSet[currentIdx];
    const progressPct = Math.round(((currentIdx) / activeSet.length) * 100);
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
        <span>Question ${currentIdx + 1} of ${activeSet.length}</span>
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
          ${currentIdx === activeSet.length - 1 ? "See My Results →" : "Next Question →"}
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
        <strong>${isCorrect ? "✓ Correct!" : "✗ Not quite — here's why:"}</strong>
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

    // Only save best score for full quiz runs
    if (total === questions.length) {
      window.OpticLab.Progress.saveQuizScore(correctCount);
      updateBestScoreBadge();
      onProgressUpdate();
    }

    // Topic breakdown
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
    let message = "Great effort! Review the Optics Labs and Study Sheet, then try again to master all topics.";
    if (pct >= 90) message = "Outstanding Grade 8 Biology mastery! You really understand how the human eye works.";
    else if (pct >= 75) message = "Strong job! You've got most concepts locked in—review the missed questions below to hit 100%.";

    container.innerHTML = `
      <div class="quiz-summary">
        <div class="score-circle">
          <strong>${pct}%</strong>
          <span>${correctCount} / ${total}</span>
        </div>
        <h2>${pct >= 80 ? "🎉 Well Done!" : "Keep Practicing!"}</h2>
        <p class="section-lead" style="margin: 8px auto 0;">${message}</p>

        <div class="topic-breakdown">
          ${topicsHtml}
        </div>

        <div class="preset-btns" style="justify-content: center; margin-top: 16px;">
          <button class="btn btn-primary" id="quiz-restart-all">Retake Full Quiz</button>
          ${missed.length > 0 ? `<button class="btn btn-secondary" id="quiz-retry-missed">Retry ${missed.length} Missed Question${missed.length > 1 ? "s" : ""}</button>` : ""}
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
