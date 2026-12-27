/* ============================================================
   QUIZ APPLICATION — Test Series 4 Main Logic
   Negative Marking: +1 Correct | -0.25 Wrong | 0 Skipped
   Full Skip Support & Section-wise Scorecard
   ============================================================ */
(function () {
  "use strict";

  const MARK_CORRECT = 1;
  const MARK_WRONG = -0.25;
  const TOTAL = QUIZ_QUESTIONS.length;

  /* ---------- State ---------- */
  let userName = "";
  let currentQ = 0;
  let userAnswers = new Array(TOTAL).fill(null);
  let skippedSet = new Set(); // tracks questions explicitly skipped
  let activeStatusFilter = "all";
  let activeSectionFilter = "all";

  /* ---------- Helpers ---------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function fmtMarks(val) {
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? `${rounded}.00` : rounded.toFixed(2).replace(/\.?0+$/, (m) => (m.startsWith(".") ? m : ""));
  }
  function fmtScoreExact(val) {
    const rounded = Math.round(val * 100) / 100;
    return rounded.toFixed(2).replace(/\.00$/, "");
  }

  /* ---------- DOM Refs ---------- */
  const screenWelcome = $("#screen-welcome");
  const screenQuiz = $("#screen-quiz");
  const screenResults = $("#screen-results");
  const nameInput = $("#user-name");
  const nameError = $("#name-error");
  const btnStart = $("#btn-start");
  const btnPrev = $("#btn-prev");
  const btnSkip = $("#btn-skip");
  const btnClear = $("#btn-clear");
  const btnNext = $("#btn-next");
  const btnSubmit = $("#btn-submit");
  const btnHeaderSubmit = $("#btn-header-submit");
  const btnTogglePalette = $("#btn-toggle-palette");
  const palettePanel = $("#palette-panel");
  const btnRetake = $("#btn-retake");
  const btnPrint = $("#btn-print");
  const questionText = $("#question-text");
  const optionsList = $("#options-list");
  const questionBadge = $("#question-number-badge");
  const unitBadge = $("#question-unit-badge");
  const statusNote = $("#question-status-note");
  const progressText = $("#quiz-progress-text");
  const progressFill = $("#progress-bar-fill");
  const sectionLabel = $("#quiz-section-label");
  const topicLabel = $("#quiz-topic-label");
  const quizUserName = $("#quiz-user-name");
  const questionDots = $("#question-dots");
  const modalOverlay = $("#modal-submit");
  const modalCancel = $("#modal-cancel");
  const modalConfirm = $("#modal-confirm");

  /* ---------- Screens ---------- */
  function showScreen(screen) {
    [screenWelcome, screenQuiz, screenResults].forEach((s) =>
      s.classList.remove("active")
    );
    screen.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Welcome ---------- */
  nameInput.addEventListener("input", () => {
    const v = nameInput.value.trim();
    btnStart.disabled = v.length < 2;
    if (v.length >= 2) nameError.textContent = "";
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !btnStart.disabled) btnStart.click();
  });

  btnStart.addEventListener("click", () => {
    const v = nameInput.value.trim();
    if (v.length < 2) {
      nameError.textContent = "कृपया अपना पूरा नाम लिखें (कम से कम 2 अक्षर)।";
      nameInput.focus();
      return;
    }
    userName = v;
    quizUserName.textContent = userName;
    resetQuizState();
    buildPalette();
    renderQuestion();
    showScreen(screenQuiz);
  });

  function resetQuizState() {
    currentQ = 0;
    userAnswers.fill(null);
    skippedSet.clear();
    activeStatusFilter = "all";
    activeSectionFilter = "all";
    palettePanel.classList.remove("open");
    btnTogglePalette.textContent = "प्रश्न सूची ▾";
  }

  /* ---------- Section-grouped Question Palette ---------- */
  function buildPalette() {
    questionDots.innerHTML = "";
    const sections = [
      { key: "I", title: "खण्ड – I (प्रश्न 1–30) · समसामयिकी, सामान्य अध्ययन, विज्ञान एवं ICT" },
      { key: "II", title: "खण्ड – II (प्रश्न 31–60) · सामान्य हिन्दी एवं General English" },
      { key: "III", title: "खण्ड – III (प्रश्न 61–120) · शिक्षा, अधिनियम 1921, प्रशासन, वित्त एवं योजनाएँ" }
    ];

    sections.forEach((sec) => {
      const indices = [];
      QUIZ_QUESTIONS.forEach((q, idx) => {
        if (q.section === sec.key) indices.push(idx);
      });
      if (!indices.length) return;

      const group = document.createElement("div");
      const title = document.createElement("div");
      title.className = "palette-section-title";
      title.textContent = sec.title;
      const grid = document.createElement("div");
      grid.className = "palette-section-nums";

      indices.forEach((i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pnum";
        btn.dataset.index = i;
        btn.textContent = i + 1;
        btn.title = `Q${i + 1}: ${QUIZ_QUESTIONS[i].topic}`;
        btn.addEventListener("click", () => {
          currentQ = i;
          renderQuestion();
        });
        grid.appendChild(btn);
      });

      group.appendChild(title);
      group.appendChild(grid);
      questionDots.appendChild(group);
    });
  }

  function updatePaletteAndStats() {
    let answered = 0;
    let skipped = 0;
    userAnswers.forEach((ans, i) => {
      if (ans !== null) answered++;
      else if (skippedSet.has(i)) skipped++;
    });
    const left = TOTAL - answered - skipped;

    $("#live-answered-count").textContent = answered;
    $("#live-skipped-count").textContent = skipped;
    $("#live-left-count").textContent = left;

    questionDots.querySelectorAll(".pnum").forEach((btn) => {
      const i = parseInt(btn.dataset.index, 10);
      btn.classList.toggle("answered", userAnswers[i] !== null);
      btn.classList.toggle("skipped", userAnswers[i] === null && skippedSet.has(i));
      btn.classList.toggle("current", i === currentQ);
    });
  }

  btnTogglePalette.addEventListener("click", () => {
    const isOpen = palettePanel.classList.toggle("open");
    btnTogglePalette.textContent = isOpen ? "प्रश्न सूची ▴" : "प्रश्न सूची ▾";
  });

  /* ---------- Render Question ---------- */
  function renderQuestion() {
    const q = QUIZ_QUESTIONS[currentQ];
    const card = $("#question-card");
    card.classList.remove("slide-in");
    void card.offsetWidth;
    card.classList.add("slide-in");

    questionBadge.textContent = `प्र.${currentQ + 1}`;
    unitBadge.textContent = q.unit || `खण्ड ${q.section}`;
    questionText.textContent = q.question;
    sectionLabel.textContent = `खण्ड – ${q.section}`;
    topicLabel.textContent = q.topic;
    progressText.textContent = `${currentQ + 1} / ${TOTAL}`;
    progressFill.style.width = `${((currentQ + 1) / TOTAL) * 100}%`;

    const labels = ["A", "B", "C", "D"];
    optionsList.innerHTML = "";
    q.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      if (userAnswers[currentQ] === i) btn.classList.add("selected");
      btn.innerHTML = `<span class="option-label">${labels[i]}</span><span class="option-text">${opt}</span>`;
      btn.addEventListener("click", () => selectOption(i));
      optionsList.appendChild(btn);
    });

    btnClear.disabled = userAnswers[currentQ] === null;
    if (userAnswers[currentQ] === null && skippedSet.has(currentQ)) {
      statusNote.textContent = "छोड़ा गया चिह्नित (0 अंक)";
      statusNote.style.color = "#f5b942";
    } else if (userAnswers[currentQ] !== null) {
      statusNote.textContent = `चयनित विकल्प: ${labels[userAnswers[currentQ]]}`;
      statusNote.style.color = "#f7da7c";
    } else {
      statusNote.textContent = "";
    }

    // Never block Next or Submit — user can skip freely
    btnPrev.disabled = currentQ === 0;
    if (currentQ === TOTAL - 1) {
      btnNext.style.display = "none";
      btnSubmit.style.display = "inline-flex";
      btnSubmit.disabled = false;
    } else {
      btnNext.style.display = "inline-flex";
      btnNext.disabled = false;
      btnSubmit.style.display = "none";
    }

    updatePaletteAndStats();
  }

  function selectOption(idx) {
    userAnswers[currentQ] = idx;
    skippedSet.delete(currentQ);
    const labels = ["A", "B", "C", "D"];
    optionsList.querySelectorAll(".option-btn").forEach((b, i) =>
      b.classList.toggle("selected", i === idx)
    );
    btnClear.disabled = false;
    statusNote.textContent = `चयनित विकल्प: ${labels[idx]}`;
    statusNote.style.color = "#f7da7c";
    updatePaletteAndStats();
  }

  function clearCurrentSelection() {
    userAnswers[currentQ] = null;
    optionsList.querySelectorAll(".option-btn").forEach((b) =>
      b.classList.remove("selected")
    );
    btnClear.disabled = true;
    statusNote.textContent = "चयन हटाया गया";
    statusNote.style.color = "#d9c2a3";
    updatePaletteAndStats();
  }

  function skipCurrentQuestion() {
    userAnswers[currentQ] = null;
    skippedSet.add(currentQ);
    updatePaletteAndStats();
    if (currentQ < TOTAL - 1) {
      currentQ++;
      renderQuestion();
    } else {
      renderQuestion();
      openSubmitModal();
    }
  }

  /* ---------- Navigation Events ---------- */
  btnPrev.addEventListener("click", () => {
    if (currentQ > 0) {
      currentQ--;
      renderQuestion();
    }
  });

  btnNext.addEventListener("click", () => {
    if (currentQ < TOTAL - 1) {
      // If user moves forward without answering, leave as unanswered (counts as 0 marks)
      currentQ++;
      renderQuestion();
    }
  });

  btnSkip.addEventListener("click", skipCurrentQuestion);
  btnClear.addEventListener("click", clearCurrentSelection);

  /* ---------- Submit Modal ---------- */
  function openSubmitModal() {
    const answered = userAnswers.filter((a) => a !== null).length;
    let skipped = 0;
    userAnswers.forEach((a, i) => {
      if (a === null && skippedSet.has(i)) skipped++;
    });
    const unanswered = TOTAL - answered - skipped;

    $("#modal-answered").textContent = answered;
    $("#modal-skipped").textContent = skipped;
    $("#modal-unanswered").textContent = unanswered;

    if (skipped + unanswered === 0) {
      $("#modal-message").textContent = `आपने सभी ${TOTAL} प्रश्नों के उत्तर दिए हैं। क्या आप अंतिम स्कोरकार्ड देखने हेतु सबमिट करना चाहते हैं?`;
    } else {
      $("#modal-message").textContent = `आपने ${TOTAL} में से ${answered} प्रश्नों के उत्तर दिए हैं। आप अभी सबमिट कर सकते हैं अथवा वापस जाकर समीक्षा कर सकते हैं।`;
    }
    modalOverlay.classList.add("open");
  }

  btnSubmit.addEventListener("click", openSubmitModal);
  btnHeaderSubmit.addEventListener("click", openSubmitModal);

  modalCancel.addEventListener("click", () => {
    modalOverlay.classList.remove("open");
  });

  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove("open");
  });

  modalConfirm.addEventListener("click", () => {
    modalOverlay.classList.remove("open");
    showResults();
  });

  /* ---------- Results ---------- */
  function showResults() {
    let correct = 0;
    let incorrect = 0;
    let skipped = 0;

    const sectionStats = {
      I: { name: "खण्ड – I", total: 0, correct: 0, wrong: 0, skipped: 0 },
      II: { name: "खण्ड – II", total: 0, correct: 0, wrong: 0, skipped: 0 },
      III: { name: "खण्ड – III", total: 0, correct: 0, wrong: 0, skipped: 0 }
    };

    QUIZ_QUESTIONS.forEach((q, i) => {
      const s = sectionStats[q.section];
      if (s) s.total++;

      if (userAnswers[i] === null) {
        skipped++;
        if (s) s.skipped++;
      } else if (userAnswers[i] === q.correct) {
        correct++;
        if (s) s.correct++;
      } else {
        incorrect++;
        if (s) s.wrong++;
      }
    });

    const posMarks = correct * MARK_CORRECT;
    const negDeduction = incorrect * Math.abs(MARK_WRONG);
    const netScore = posMarks - negDeduction;
    const pctRaw = (netScore / TOTAL) * 100;
    const pctDisplay = (Math.round(pctRaw * 100) / 100).toFixed(2);
    const pctClamped = Math.max(0, Math.min(100, pctRaw));

    // Score ring animation
    const circumference = 2 * Math.PI * 70;
    const fill = $("#score-ring-fill");
    fill.style.strokeDasharray = circumference;
    fill.style.strokeDashoffset = circumference;
    setTimeout(() => {
      fill.style.strokeDashoffset = circumference - (pctClamped / 100) * circumference;
    }, 250);

    // Populate summary
    $("#score-number").textContent = fmtScoreExact(netScore);
    $("#score-total-label").textContent = `/ ${TOTAL}`;
    $("#score-percent").textContent = `${pctDisplay}%`;
    $("#score-formula").textContent = `(+${posMarks.toFixed(2)}) − (${negDeduction.toFixed(2)}) = ${netScore.toFixed(2)} / ${TOTAL}`;
    $("#results-user-name").textContent = userName;

    $("#stat-correct").textContent = correct;
    $("#stat-pos-marks").textContent = `+${posMarks.toFixed(2)}`;
    $("#stat-incorrect").textContent = incorrect;
    $("#stat-neg-marks").textContent = `−${negDeduction.toFixed(2)}`;
    $("#stat-skipped").textContent = skipped;
    $("#stat-net-score").textContent = netScore.toFixed(2);
    $("#stat-max-marks").textContent = `${TOTAL} में से`;

    // Grade badge
    const gradeEl = $("#score-grade");
    let grade, gradeClass;
    if (pctRaw >= 85) { grade = "असाधारण — शीर्ष मेरिट स्तर"; gradeClass = "grade-a"; }
    else if (pctRaw >= 70) { grade = "उत्कृष्ट — चयन हेतु सशक्त तैयारी"; gradeClass = "grade-b"; }
    else if (pctRaw >= 55) { grade = "अच्छा — निरंतर अभ्यास जारी रखें"; gradeClass = "grade-c"; }
    else if (pctRaw >= 40) { grade = "औसत — और गहन पुनरावृत्ति आवश्यक"; gradeClass = "grade-d"; }
    else { grade = "अधिक परिश्रम एवं मूल संकल्पना अभ्यास आवश्यक"; gradeClass = "grade-f"; }
    gradeEl.textContent = grade;
    gradeEl.className = `score-grade ${gradeClass}`;

    // Section breakdown cards
    const breakdownEl = $("#section-breakdown");
    breakdownEl.innerHTML = `
      <div class="breakdown-title">खण्डवार प्रदर्शन (ऋणात्मक अंकन सहित)</div>
      <div class="breakdown-grid">
        ${Object.values(sectionStats)
          .map((s) => {
            const sNet = s.correct * MARK_CORRECT - s.wrong * Math.abs(MARK_WRONG);
            return `
              <div class="breakdown-box">
                <div class="breakdown-sec-name">${s.name}</div>
                <div class="breakdown-sec-score">${fmtScoreExact(sNet)} <span style="font-size:0.85rem;color:#9d7f63;">/ ${s.total}</span></div>
                <div class="breakdown-sec-meta">✓ ${s.correct} · ✗ ${s.wrong} (−${(s.wrong * 0.25).toFixed(2)}) · ⏭ ${s.skipped}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    // Update filter buttons
    $("#filter-all-btn").textContent = `सभी (${TOTAL})`;
    $("#filter-correct-btn").textContent = `✓ सही (${correct})`;
    $("#filter-incorrect-btn").textContent = `✗ गलत (${incorrect})`;
    $("#filter-skipped-btn").textContent = `⏭ छोड़े गए (${skipped})`;

    // Reset filter active state
    activeStatusFilter = "all";
    activeSectionFilter = "all";
    $$(".filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
    $$(".sec-filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.section === "all"));

    buildResultsList();
    showScreen(screenResults);
  }

  function buildResultsList() {
    const list = $("#results-list");
    list.innerHTML = "";
    const labels = ["A", "B", "C", "D"];
    let shown = 0;

    QUIZ_QUESTIONS.forEach((q, i) => {
      const chosen = userAnswers[i];
      const isSkipped = chosen === null;
      const isCorrect = !isSkipped && chosen === q.correct;
      const status = isSkipped ? "skipped" : isCorrect ? "correct" : "incorrect";

      if (activeStatusFilter !== "all" && status !== activeStatusFilter) return;
      if (activeSectionFilter !== "all" && q.section !== activeSectionFilter) return;

      shown++;
      const markText = status === "correct" ? "+1.00" : status === "incorrect" ? "−0.25" : "0.00";
      const markClass = status === "correct" ? "mark-pos" : status === "incorrect" ? "mark-neg" : "mark-zero";
      const badgeLabel = status === "correct" ? "✓ सही" : status === "incorrect" ? "✗ गलत" : "⏭ छोड़ा गया";

      const card = document.createElement("div");
      card.className = `result-card result-${status}`;
      card.innerHTML = `
        <div class="result-header">
          <span class="result-badge result-badge-${status}">${badgeLabel}</span>
          <span class="result-qnum">प्र.${i + 1}</span>
          <span class="result-mark-pill ${markClass}">${markText}</span>
          <span class="result-topic">खण्ड ${q.section} · ${q.unit || q.topic}</span>
        </div>
        <p class="result-question" style="white-space: pre-line;">${q.question}</p>
        <div class="result-options">
          ${q.options
            .map(
              (opt, oi) =>
                `<div class="result-option ${oi === q.correct ? "is-correct" : ""} ${
                  oi === chosen && oi !== q.correct ? "is-wrong" : ""
                }">
                  <span class="ro-label">${labels[oi]}</span>
                  <span class="ro-text">${opt}</span>
                  ${oi === q.correct ? '<span class="ro-tag correct-tag">✓ सही उत्तर</span>' : ""}
                  ${oi === chosen && oi !== q.correct ? '<span class="ro-tag wrong-tag">✗ आपका उत्तर</span>' : ""}
                </div>`
            )
            .join("")}
        </div>
        <div class="result-explanation">
          <strong>व्याख्या (${q.topic}):</strong> ${q.explanation}
        </div>
      `;
      list.appendChild(card);
    });

    $("#visible-results-count").textContent = `${shown} प्रश्न प्रदर्शित`;

    if (shown === 0) {
      list.innerHTML = `<div class="empty-filter-msg">इस फ़िल्टर के अंतर्गत कोई प्रश्न उपलब्ध नहीं है।</div>`;
    }
  }

  // Filter buttons
  $$(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeStatusFilter = btn.dataset.filter;
      buildResultsList();
    });
  });

  $$(".sec-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".sec-filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSectionFilter = btn.dataset.section;
      buildResultsList();
    });
  });

  /* ---------- Print & Retake ---------- */
  btnPrint.addEventListener("click", () => window.print());

  btnRetake.addEventListener("click", () => {
    resetQuizState();
    buildPalette();
    renderQuestion();
    showScreen(screenQuiz);
  });

  /* ---------- Keyboard Nav ---------- */
  document.addEventListener("keydown", (e) => {
    if (!screenQuiz.classList.contains("active")) return;
    if (modalOverlay.classList.contains("open")) {
      if (e.key === "Escape") modalOverlay.classList.remove("open");
      return;
    }
    if (e.key === "ArrowRight" && currentQ < TOTAL - 1) btnNext.click();
    if (e.key === "ArrowLeft" && !btnPrev.disabled) btnPrev.click();
    if (["1", "2", "3", "4"].includes(e.key)) selectOption(parseInt(e.key, 10) - 1);
    if (["a", "A"].includes(e.key)) selectOption(0);
    if (["b", "B"].includes(e.key)) selectOption(1);
    if (["c", "C"].includes(e.key)) selectOption(2);
    if (["d", "D"].includes(e.key)) selectOption(3);
    if (["s", "S"].includes(e.key)) skipCurrentQuestion();
    if (["x", "X"].includes(e.key)) clearCurrentSelection();
  });
})();
