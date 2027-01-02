/* ==========================================================================
   MODUL: 📅 Čas, dny a rok (Etapa 4.5)
   - Dva jasně oddělené režimy:
     1) ☀️ Ranní přehled (výchozí klidný rituál bez zkoušení, 100 % offline
        automaticky podle dnešního data + rodinné fotky dne přes CardStudio)
     2) 🎯 Procvičování (3 bezchybové úrovně přes KlidnaDrag „Suchý zip“
        a přesýpací hvězdičky KlidnaStarGoal):
        * Úroveň 1: Dny v týdnu (Včera / Zítra — Co bude dál?)
        * Úroveň 2: 4 roční období (Co sem patří?)
        * Úroveň 3: 12 měsíců (Do kterého období patří měsíc?)
   - Architektonický háček startSession() pro 🧭 Denní plán úkolů!
   ========================================================================== */

(function (global) {
  'use strict';

  let mode = 'overview'; // 'overview' | 'practice'
  let selectedSeasonId = null;
  let currentQuestion = null; // { kind, promptSpeech, visualHtml, promptHtml, answerId, answerLabel, choices: [{id,label,svg,bg,border}], wrongIds: Set, solved }
  let sessionSolved = 0;
  let sessionCallback = null;
  let lastQuestionKey = '';
  let weekScrubState = { active: false, pct: 0, maxPct: 0, lastDayIdx: -1, pointerId: null };

  function getCalState() {
    const st = global.KlidnaStorage.getState();
    if (!st.calendar || typeof st.calendar !== 'object') {
      st.calendar = {
        showHomeBanner: true,
        showMonths: false,
        level: 'days',      // 'days' | 'seasons' | 'months'
        goalCount: 5,       // 3 | 5
        choiceCount: 4      // 2 | 3 | 4 (Field Size)
      };
    }
    return st.calendar;
  }

  function getChoiceCount(cs) {
    const c = Number(cs && cs.choiceCount);
    return (c === 2 || c === 3 || c === 4) ? c : 4;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function renderVisualForWord(word, fallbackSvg) {
    if (global.KlidnaMedia && word) {
      return global.KlidnaMedia.renderVisualHtml(global.KlidnaMedia.makeWordKey(word), fallbackSvg);
    }
    return fallbackSvg || '';
  }

  /* ---------- Generování bezchybové úlohy (3 úrovně) ---------- */

  function generateQuestion(forcedLevel) {
    const data = global.CALENDAR_DATA;
    const cs = getCalState();
    const level = forcedLevel || cs.level || 'days';
    let q = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      if (level === 'days') {
        const askTomorrow = Math.random() < 0.72; // Častěji „Co bude zítra?“, občas „Co bylo včera?“
        const baseIdx = Math.floor(Math.random() * 7);
        const baseDay = data.DAYS_OF_WEEK[baseIdx];
        const targetIdx = askTomorrow ? (baseIdx + 1) % 7 : (baseIdx + 6) % 7;
        const targetDay = data.DAYS_OF_WEEK[targetIdx];
        const key = `d-${askTomorrow ? 'next' : 'prev'}-${baseIdx}`;
        if (key === lastQuestionKey && attempt < 7) continue;

        const choiceCount = getChoiceCount(cs);
        const distractors = shuffleArray(data.DAYS_OF_WEEK.filter((d) => d.idx !== targetIdx)).slice(0, choiceCount - 1);
        const choices = shuffleArray([targetDay].concat(distractors)).map((d) => ({
          id: d.id,
          label: d.name,
          svg: renderVisualForWord(d.name, d.svg),
          bg: d.color,
          border: d.border
        }));

        const baseVis = renderVisualForWord(baseDay.name, baseDay.svg);
        const promptSpeech = askTomorrow
          ? `Když je dnes ${baseDay.name.toLowerCase()}, jaký den bude zítra?`
          : `Když je dnes ${baseDay.name.toLowerCase()}, jaký den byl včera?`;

        q = {
          key,
          level: 'days',
          promptSpeech,
          promptTitle: askTomorrow ? 'Co bude ZÍTRA?' : 'Co bylo VČERA?',
          axisHtml: askTomorrow
            ? `<div class="cal-q-card" style="background:${baseDay.color};border-color:${baseDay.border};"><span class="cal-q-pic">${baseVis}</span><strong>${baseDay.name}</strong><small>Dnes</small></div>`
              + `<span class="cal-q-arrow" aria-hidden="true">→</span>`
              + `<div class="cal-q-slot" id="cal-answer-slot"><span>?</span><small>Zítra</small></div>`
            : `<div class="cal-q-slot" id="cal-answer-slot"><span>?</span><small>Včera</small></div>`
              + `<span class="cal-q-arrow" aria-hidden="true">→</span>`
              + `<div class="cal-q-card" style="background:${baseDay.color};border-color:${baseDay.border};"><span class="cal-q-pic">${baseVis}</span><strong>${baseDay.name}</strong><small>Dnes</small></div>`,
          answerId: targetDay.id,
          answerLabel: targetDay.name,
          solvedSpeech: askTomorrow
            ? `Ano! Po ${baseDay.name.toLowerCase()} je ${targetDay.name.toLowerCase()}.`
            : `Ano! Před ${baseDay.name.toLowerCase()} ${targetDay.pastVerb} ${targetDay.name.toLowerCase()}.`,
          choices,
          wrongIds: new Set(),
          solved: false
        };
        break;
      }

      if (level === 'seasons') {
        const clue = data.SEASON_CLUES[Math.floor(Math.random() * data.SEASON_CLUES.length)];
        const key = `s-${clue.id}`;
        if (key === lastQuestionKey && attempt < 7) continue;

        const targetSeason = data.getSeasonById(clue.seasonId);
        const choiceCount = getChoiceCount(cs);
        const seasonPool = choiceCount >= 4
          ? data.SEASONS
          : shuffleArray([targetSeason].concat(shuffleArray(data.SEASONS.filter((s) => s.id !== targetSeason.id)).slice(0, choiceCount - 1)));
        const choices = seasonPool.map((s) => ({
          id: s.id,
          label: s.name,
          svg: renderVisualForWord(s.name, s.svg),
          bg: s.bg,
          border: s.border
        }));

        q = {
          key,
          level: 'seasons',
          promptSpeech: `${clue.label}. Do kterého ročního období to patří?`,
          promptTitle: 'Do kterého ročního období to patří?',
          axisHtml: `<div class="cal-q-card is-clue"><span class="cal-q-pic">${clue.svg}</span><strong>${clue.label}</strong></div>`
            + `<span class="cal-q-arrow" aria-hidden="true">→</span>`
            + `<div class="cal-q-slot" id="cal-answer-slot"><span>?</span><small>Období</small></div>`,
          answerId: targetSeason.id,
          answerLabel: targetSeason.name,
          solvedSpeech: `Výborně! ${clue.label}, to je ${targetSeason.name.toLowerCase()}.`,
          choices,
          wrongIds: new Set(),
          solved: false
        };
        break;
      }

      // Úroveň 3: Měsíce (Do kterého ročního období patří tento měsíc?)
      const month = data.MONTHS[Math.floor(Math.random() * data.MONTHS.length)];
      const key = `m-${month.idx}`;
      if (key === lastQuestionKey && attempt < 7) continue;

      const targetSeason = data.getSeasonById(month.seasonId);
      const choiceCount = getChoiceCount(cs);
      const seasonPool = choiceCount >= 4
        ? data.SEASONS
        : shuffleArray([targetSeason].concat(shuffleArray(data.SEASONS.filter((s) => s.id !== targetSeason.id)).slice(0, choiceCount - 1)));
      const choices = seasonPool.map((s) => ({
        id: s.id,
        label: s.name,
        svg: renderVisualForWord(s.name, s.svg),
        bg: s.bg,
        border: s.border
      }));

      q = {
        key,
        level: 'months',
        promptSpeech: `Měsíc ${month.name.toLowerCase()}. Do kterého ročního období patří?`,
        promptTitle: 'Do kterého ročního období patří měsíc?',
        axisHtml: `<div class="cal-q-card is-month"><span class="cal-q-month-num">${month.idx + 1}.</span><strong>${month.name}</strong><small>Měsíc</small></div>`
          + `<span class="cal-q-arrow" aria-hidden="true">→</span>`
          + `<div class="cal-q-slot" id="cal-answer-slot"><span>?</span><small>Období</small></div>`,
        answerId: targetSeason.id,
        answerLabel: targetSeason.name,
        solvedSpeech: `Ano! ${month.name} patří k období ${targetSeason.name.toLowerCase()}.`,
        choices,
        wrongIds: new Set(),
        solved: false
      };
      break;
    }

    lastQuestionKey = q ? q.key : '';
    currentQuestion = q;
    return q;
  }

  /* ---------- Vykreslování obrazovky 📅 Čas, dny a rok ---------- */

  function renderTopControls() {
    const cs = getCalState();
    document.querySelectorAll('#cal-mode-seg [data-cal-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.calMode === mode ? 'true' : 'false');
    });
    document.querySelectorAll('#cal-level-seg [data-cal-level]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.calLevel === cs.level ? 'true' : 'false');
    });

    const levelSeg = document.getElementById('cal-level-seg');
    if (levelSeg) levelSeg.classList.toggle('hidden', mode !== 'practice');

    const monthsBtn = document.getElementById('btn-cal-toggle-months');
    if (monthsBtn) {
      monthsBtn.classList.toggle('hidden', mode !== 'overview');
      monthsBtn.setAttribute('aria-pressed', cs.showMonths ? 'true' : 'false');
      monthsBtn.textContent = cs.showMonths ? 'Měsíce: Zap' : 'Měsíce: Vyp';
    }

    const overviewEl = document.getElementById('cal-overview-stage');
    const practiceEl = document.getElementById('cal-practice-stage');
    if (overviewEl) overviewEl.classList.toggle('hidden', mode !== 'overview');
    if (practiceEl) practiceEl.classList.toggle('hidden', mode !== 'practice');
  }

  function renderOverview() {
    const data = global.CALENDAR_DATA;
    const cs = getCalState();
    const today = data.getTodayInfo();
    const { escapeHtml } = global.KlidnaI18n;
    if (!selectedSeasonId) selectedSeasonId = today.season.id;

    // 1. Včera ← DNES → Zítra
    const trioEl = document.getElementById('cal-trio-row');
    if (trioEl) {
      const yVis = renderVisualForWord(today.yesterday.name, today.yesterday.svg);
      const tVis = renderVisualForWord(today.day.name, today.day.svg);
      const nVis = renderVisualForWord(today.tomorrow.name, today.tomorrow.svg);

      trioEl.innerHTML = `
        <button type="button" class="cal-trio-card is-side" data-cal-speak="Včera ${escapeHtml(today.yesterday.pastVerb)} ${escapeHtml(today.yesterday.name.toLowerCase())}.">
          <span class="cal-trio-kicker">◀ Včera</span>
          <span class="cal-trio-pic" aria-hidden="true">${yVis}</span>
          <strong>${escapeHtml(today.yesterday.name)}</strong>
        </button>

        <button type="button" class="cal-trio-card is-today" style="background:${today.day.color};border-color:${today.day.border};" data-cal-speak="${escapeHtml(today.morningSentence)}">
          <span class="cal-trio-kicker">DNES (${today.dayNum}. ${escapeHtml(today.month.name.toLowerCase())}) ${global.KlidnaIcons ? global.KlidnaIcons.svg('speaker') : ''}</span>
          <span class="cal-trio-pic is-big" aria-hidden="true">${tVis}</span>
          <strong class="cal-today-name">${escapeHtml(today.day.name)}</strong>
          <span class="cal-trio-sub">${today.day.isWeekend ? 'Víkend (doma)' : 'Pracovní / školkový den'}</span>
        </button>

        <button type="button" class="cal-trio-card is-side" data-cal-speak="Zítra bude ${escapeHtml(today.tomorrow.name.toLowerCase())}.">
          <span class="cal-trio-kicker">Zítra ▶</span>
          <span class="cal-trio-pic" aria-hidden="true">${nVis}</span>
          <strong>${escapeHtml(today.tomorrow.name)}</strong>
        </button>
      `;
    }

    // 2. 7 barevně stálých dní v týdnu (s 📷 z CardStudia pro rodinnou kotvu dne!)
    const weekEl = document.getElementById('cal-week-grid');
    if (weekEl) {
      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      weekEl.innerHTML = data.DAYS_OF_WEEK.map((d) => {
        const isToday = d.idx === today.dayIdx;
        const vis = renderVisualForWord(d.name, d.svg);
        const camBtn = global.KlidnaCardStudio
          ? `<button type="button" class="cal-cam-btn parent-only-ui" data-cal-edit-word="${escapeHtml(d.name)}" data-cal-edit-kind="day" title="Přidat rodinnou fotku ke dni ${escapeHtml(d.name)} (např. bazén, babička)">${camIco}</button>`
          : '';
        return `
          <div class="cal-day-wrap${isToday ? ' is-today' : ''}${d.isWeekend ? ' is-weekend' : ''}" data-cal-day-idx="${d.idx}" style="background:${d.color};border-color:${d.border};">
            ${camBtn}
            <button type="button" class="cal-day-btn" data-cal-speak="${escapeHtml(d.spokenHint)}" data-cal-word="${escapeHtml(d.name)}">
              <span class="cal-day-pic" aria-hidden="true">${vis}</span>
              <span class="cal-day-name">${escapeHtml(d.name)}</span>
              <span class="cal-day-tag">${isToday ? 'Dnes' : (d.isWeekend ? 'Víkend' : `${d.idx + 1}. den`)}</span>
            </button>
          </div>
        `;
      }).join('');
    }

    // 2b. Obousměrná vodicí kolejnice týdne Po–Ne (přejetím prstem čte dny v pořadí i pozpátku)
    const scrubWrap = document.getElementById('cal-week-scrub-wrap');
    if (scrubWrap) {
      const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
      const riderId = ['dot', 'car', 'train', 'ladybug'].includes(st.riderIcon) ? st.riderIcon : 'dot';
      const riderHtml = (global.KlidnaIcons && typeof global.KlidnaIcons.riderSvg === 'function')
        ? global.KlidnaIcons.riderSvg(riderId)
        : '';
      const shortLabels = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
      const pctInit = Math.round(((today.dayIdx + 0.5) / 7) * 100);
      weekScrubState.pct = pctInit;
      weekScrubState.maxPct = 0;
      weekScrubState.lastDayIdx = -1;
      scrubWrap.innerHTML = `
        <div class="cal-week-scrub-rail" id="cal-week-scrub-rail" role="slider" aria-label="Přejetí prstem přes dny v týdnu Pondělí až Neděle" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctInit}" style="--cal-scrub-pct:${pctInit}%;--cal-scrub-t:${(pctInit / 100).toFixed(4)};">
          <div class="cal-week-scrub-track">
            <div class="cal-week-scrub-fill"></div>
            <div class="cal-week-scrub-ticks" aria-hidden="true">${shortLabels.map((l, idx) => `<span class="cal-week-scrub-tick${idx === today.dayIdx ? ' is-today-tick' : ''}">${l}</span>`).join('')}</div>
            <div class="cal-week-scrub-rider" aria-hidden="true">${riderHtml}</div>
          </div>
        </div>
        <span class="cal-week-scrub-hint">Přejeď prstem po kolejnici od Pondělí k Neděli (i zpět)</span>
      `;
    }

    // 3. 4 roční období
    const seasonsEl = document.getElementById('cal-seasons-grid');
    if (seasonsEl) {
      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      seasonsEl.innerHTML = data.SEASONS.map((s) => {
        const isCurrent = s.id === today.season.id;
        const isSelected = s.id === selectedSeasonId;
        const vis = renderVisualForWord(s.name, s.svg);
        const camBtn = global.KlidnaCardStudio
          ? `<button type="button" class="cal-cam-btn parent-only-ui" data-cal-edit-word="${escapeHtml(s.name)}" data-cal-edit-kind="season" title="Přidat vlastní rodinnou fotku pro období ${escapeHtml(s.name)}">${camIco}</button>`
          : '';
        return `
          <div class="cal-season-wrap${isCurrent ? ' is-current' : ''}${isSelected ? ' is-selected' : ''}" style="background:${s.bg};border-color:${s.border};">
            ${camBtn}
            <button type="button" class="cal-season-btn" data-cal-season="${escapeHtml(s.id)}" data-cal-speak="${escapeHtml(s.spokenHint)}">
              <span class="cal-season-pic" aria-hidden="true">${vis}</span>
              <strong>${escapeHtml(s.name)}</strong>
              ${isCurrent ? '<span class="cal-season-now">Teď</span>' : ''}
            </button>
          </div>
        `;
      }).join('');
    }

    // 4. Volitelný pruh 12 měsíců (pro starší předškoláky/školáky)
    const monthsWrap = document.getElementById('cal-months-panel');
    const monthsList = document.getElementById('cal-months-grid');
    if (monthsWrap && monthsList) {
      monthsWrap.classList.toggle('hidden', !cs.showMonths);
      if (cs.showMonths) {
        monthsList.innerHTML = data.MONTHS.map((m) => {
          const sea = data.getSeasonById(m.seasonId);
          const isNow = m.idx === today.monthIdx;
          const isMatchSeason = m.seasonId === selectedSeasonId;
          return `
            <button type="button" class="cal-month-chip${isNow ? ' is-now' : ''}${isMatchSeason ? ' is-season-hl' : ''}"
              style="border-color:${sea.border};background:${isMatchSeason ? sea.bg : 'var(--surface-raised)'};"
              data-cal-speak="${escapeHtml(m.name)}. Patří k období ${escapeHtml(sea.name.toLowerCase())}.">
              <span class="cal-month-num">${m.idx + 1}.</span>
              <span>${escapeHtml(m.name)}</span>
              ${isNow ? '<span aria-hidden="true">★</span>' : ''}
            </button>
          `;
        }).join('');
      }
    }
  }

  function renderPractice() {
    if (!currentQuestion) generateQuestion();
    const q = currentQuestion;
    const cs = getCalState();
    const goal = cs.goalCount || 5;
    const { escapeHtml } = global.KlidnaI18n;

    const starBar = document.getElementById('cal-star-bar');
    if (starBar && global.KlidnaStarGoal) {
      starBar.innerHTML = global.KlidnaStarGoal.renderStarsHtml(sessionSolved, goal, {
        interactive: false,
        compact: goal > 5
      });
    }

    const promptEl = document.getElementById('cal-practice-prompt');
    if (promptEl) promptEl.textContent = q.promptTitle;

    const axisEl = document.getElementById('cal-practice-axis');
    if (axisEl) {
      axisEl.innerHTML = q.axisHtml;
      if (q.solved) {
        const slot = document.getElementById('cal-answer-slot');
        if (slot) {
          slot.classList.add('is-solved');
          slot.innerHTML = `<strong>${escapeHtml(q.answerLabel)}</strong><small>⭐ Správně</small>`;
        }
      }
    }

    const grid = document.getElementById('cal-choices-grid');
    if (grid) {
      if (grid.dataset) grid.dataset.count = String(q.choices.length);
      grid.innerHTML = q.choices.map((ch) => {
        const isWrong = q.wrongIds.has(ch.id);
        const isRight = q.solved && ch.id === q.answerId;
        const disabled = q.solved || isWrong;
        return `
          <button type="button"
            class="cal-choice-btn${isWrong ? ' is-faded' : ''}${isRight ? ' is-correct' : ''}"
            style="background:${ch.bg};border-color:${ch.border};"
            data-cal-choice="${escapeHtml(ch.id)}"${disabled ? ' disabled' : ''}>
            <span class="cal-choice-pic" aria-hidden="true">${ch.svg}</span>
            <span class="cal-choice-lbl">${escapeHtml(ch.label)}</span>
          </button>
        `;
      }).join('');
    }

    const statusBar = document.getElementById('cal-status-bar');
    if (statusBar) {
      const isLessonDone = q.solved && sessionSolved >= goal;
      const isNudge = !q.solved && q.wrongIds.size > 0;
      const ico = (n, fb) => (global.KlidnaIcons ? global.KlidnaIcons.svg(n) : fb);
      statusBar.classList.add('pas-cue');
      statusBar.classList.toggle('is-celebrate', isLessonDone);
      statusBar.classList.toggle('is-success', q.solved && !isLessonDone);
      statusBar.classList.toggle('is-nudge', isNudge);
      statusBar.classList.toggle('is-action', !q.solved && !isNudge);
      if (isLessonDone) {
        statusBar.innerHTML = `
          <span>${ico('trophy', '')} Výborně! Celá série splněna (${goal}/${goal})</span>
          <button type="button" class="btn btn-sm btn-primary" data-cal-action="new-series">${ico('reset', '↺')} Nová série</button>
        `;
      } else if (q.solved) {
        statusBar.innerHTML = `
          <span>${ico('check', '')} ${sessionSolved}/${goal} — ${escapeHtml(q.answerLabel)}!</span>
          <button type="button" class="btn btn-sm btn-primary" data-cal-action="next">Další otázka ${ico('next', '▶')}</button>
        `;
      } else if (isNudge) {
        statusBar.innerHTML = `<span>${ico('sparkles', '')} Zkus v klidu jinou kartičku.</span>`;
      } else {
        statusBar.innerHTML = `<span>${ico('play', '')} Klepni na správnou kartičku nebo ji přetáhni do okénka [ ? ].</span>`;
      }
    }
  }

  function renderAll() {
    renderTopControls();
    if (mode === 'overview') {
      renderOverview();
      // Ranní přehled je klidný rituál bez tlaku -> hlídač vždy vypnout
      if (global.KlidnaNudge) global.KlidnaNudge.disarm();
    } else {
      renderPractice();
      if (global.KlidnaNudge) {
        global.KlidnaNudge.arm({
          module: 'calendar',
          getPrompt: () => (currentQuestion && currentQuestion.promptSpeech) ? currentQuestion.promptSpeech : 'najdeme správnou odpověď?',
          highlightSelector: '#cal-practice-axis'
        });
      }
    }
  }

  /* ---------- Interakce procvičování (bezchybové + KlidnaStarGoal) ---------- */

  function handleChoiceTap(choiceId) {
    if (!currentQuestion || currentQuestion.solved) return;
    if (currentQuestion.wrongIds.has(choiceId)) return;

    if (choiceId !== currentQuestion.answerId) {
      currentQuestion.wrongIds.add(choiceId);
      if (global.KlidnaAudio) {
        if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
        else global.KlidnaAudio.playSoftTap();
      }
      renderPractice();
      const grid = document.getElementById('cal-choices-grid');
      if (grid && typeof grid.querySelector === 'function') {
        const wrongBtn = grid.querySelector(`[data-cal-choice="${choiceId}"]`);
        if (wrongBtn && wrongBtn.classList) {
          wrongBtn.classList.add('is-gentle-nope');
          setTimeout(() => {
            try { wrongBtn.classList.remove('is-gentle-nope'); } catch (_e) { /* ignore */ }
          }, 320);
        }
      }
      const axisEl = document.getElementById('cal-practice-axis');
      if (axisEl && axisEl.classList) {
        axisEl.classList.remove('is-guide-highlight');
        axisEl.classList.add('is-guide-highlight');
        setTimeout(() => {
          try { axisEl.classList.remove('is-guide-highlight'); } catch (_e) { /* ignore */ }
        }, 1500);
      }
      if (currentQuestion.wrongIds.size === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
        global.KlidnaAudio.speak('Podívej se na kartičky nahoře.', { kind: 'sentence' });
      }
      return;
    }

    currentQuestion.solved = true;
    sessionSolved += 1;
    if (global.KlidnaStorage && typeof global.KlidnaStorage.recordDailyActivity === 'function') {
      global.KlidnaStorage.recordDailyActivity('calendar', 1);
    }
    const cs = getCalState();
    const goal = cs.goalCount || 5;

    if (global.KlidnaStarGoal) {
      global.KlidnaStarGoal.playProgressSound(sessionSolved, goal);
    }
    renderPractice();

    const solvedQ = currentQuestion;
    const speechDone = new Promise((resolve) => {
      setTimeout(() => {
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'calendar' && currentQuestion === solvedQ && global.KlidnaAudio) {
          Promise.resolve(global.KlidnaAudio.speak(solvedQ.solvedSpeech, { kind: 'sentence' })).then(resolve, () => resolve(false));
        } else {
          resolve(false);
        }
      }, 280);
    });

    if (sessionSolved >= goal && global.KlidnaReward) {
      const inMission = typeof sessionCallback === 'function';
      global.KlidnaReward.celebrate({
        playChime: false,
        speak: !inMission,
        speakDelayMs: 220,
        afterPromise: speechDone,
        shouldStillSpeak: () => global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'calendar'
      });
    }

    if (sessionSolved >= goal && typeof sessionCallback === 'function') {
      const cb = sessionCallback;
      sessionCallback = null;
      const doneSolved = sessionSolved;
      Promise.race([speechDone, new Promise((r) => setTimeout(r, 3800))]).then(() => {
        setTimeout(() => cb({ solved: doneSolved, goal }), 350);
      });
    }
  }

  function startNewQuestion(shouldSpeak) {
    generateQuestion();
    renderAll();
    if (shouldSpeak && currentQuestion && global.KlidnaAudio) {
      global.KlidnaAudio.speak(currentQuestion.promptSpeech, { kind: 'sentence' });
    }
  }

  let sessionSavedSettings = null;

  function restoreSessionSettings() {
    if (!sessionSavedSettings) return;
    const cs = getCalState();
    const snap = sessionSavedSettings;
    sessionSavedSettings = null;
    cs.level = snap.level;
    cs.goalCount = snap.goalCount;
    cs.choiceCount = snap.choiceCount;
    mode = snap.mode;
  }

  /* Architektonický háček pro 🧭 Denní plán úkolů (dočasně bez přepsání uživatelova nastavení) */
  function startSession(opts) {
    const cfg = opts || {};
    const cs = getCalState();
    if (!sessionSavedSettings) {
      sessionSavedSettings = {
        level: cs.level,
        goalCount: cs.goalCount,
        choiceCount: cs.choiceCount,
        mode
      };
    }
    if (['days', 'seasons', 'months'].includes(cfg.level)) cs.level = cfg.level;
    const cfgGoal = Math.round(Number(cfg.goalCount));
    if (Number.isFinite(cfgGoal) && cfgGoal >= 1 && cfgGoal <= 20) cs.goalCount = cfgGoal;
    if ([2, 3, 4].includes(Number(cfg.choiceCount))) cs.choiceCount = Number(cfg.choiceCount);
    mode = 'practice';
    sessionSolved = 0;
    sessionCallback = typeof cfg.onComplete === 'function' ? cfg.onComplete : null;
    startNewQuestion(cfg.speak !== false);
  }

  function endSession() {
    sessionCallback = null;
    restoreSessionSettings();
  }

  /* ---------- Eventy ---------- */

  function highlightScrubDay(dayIdx) {
    const weekEl = document.getElementById('cal-week-grid');
    if (!weekEl || typeof weekEl.querySelectorAll !== 'function') return;
    weekEl.querySelectorAll('.cal-day-wrap[data-cal-day-idx]').forEach((el) => {
      el.classList.toggle('is-scrub-active', Number(el.dataset.calDayIdx) === dayIdx);
    });
  }

  function scrubWeekToPct(rawPct) {
    const data = global.CALENDAR_DATA;
    if (!data || !Array.isArray(data.DAYS_OF_WEEK) || data.DAYS_OF_WEEK.length !== 7) return -1;
    const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
    const clamped = Math.max(0, Math.min(100, Number(rawPct) || 0));
    const effective = allowReverse ? clamped : Math.max(weekScrubState.maxPct, clamped);
    if (effective > weekScrubState.maxPct) weekScrubState.maxPct = effective;

    const prevPct = weekScrubState.pct;
    const hyst = 3.0; // 3 % mrtvá zóna proti chvění ruky
    if (weekScrubState.lastDayIdx >= 0 && Math.abs(effective - prevPct) < hyst) {
      return weekScrubState.lastDayIdx;
    }

    weekScrubState.pct = effective;
    const rail = document.getElementById('cal-week-scrub-rail');
    if (rail && rail.style) {
      rail.style.setProperty('--cal-scrub-pct', `${effective.toFixed(1)}%`);
      rail.style.setProperty('--cal-scrub-t', (effective / 100).toFixed(4));
      rail.setAttribute('aria-valuenow', String(Math.round(effective)));
    }

    const dayIdx = Math.max(0, Math.min(6, Math.floor((effective / 100) * 7)));
    if (dayIdx !== weekScrubState.lastDayIdx) {
      weekScrubState.lastDayIdx = dayIdx;
      highlightScrubDay(dayIdx);
      const dayObj = data.DAYS_OF_WEEK[dayIdx];
      if (dayObj) {
        const key = global.KlidnaMedia ? global.KlidnaMedia.makeWordKey(dayObj.name) : '';
        if (key && global.KlidnaMedia && global.KlidnaMedia.hasAudio(key)) {
          global.KlidnaMedia.playCardVoice(key, dayObj.name, { kind: 'word' });
        } else if (global.KlidnaAudio) {
          if (typeof global.KlidnaAudio.stopAll === 'function') global.KlidnaAudio.stopAll();
          global.KlidnaAudio.speak(dayObj.name, { kind: 'word' });
        }
      }
    }
    return dayIdx;
  }

  function bindEvents() {
    const modeSeg = document.getElementById('cal-mode-seg');
    if (modeSeg) {
      modeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-mode]') : null;
        if (!btn) return;
        mode = btn.dataset.calMode === 'practice' ? 'practice' : 'overview';
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (mode === 'practice') {
          sessionSolved = 0;
          startNewQuestion(true);
        } else {
          renderAll();
        }
      });
    }

    const levelSeg = document.getElementById('cal-level-seg');
    if (levelSeg) {
      levelSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-level]') : null;
        if (!btn) return;
        const cs = getCalState();
        cs.level = btn.dataset.calLevel;
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewQuestion(true);
      });
    }

    const monthsBtn = document.getElementById('btn-cal-toggle-months');
    if (monthsBtn) {
      monthsBtn.addEventListener('click', () => {
        const cs = getCalState();
        cs.showMonths = !cs.showMonths;
        global.KlidnaStorage.save();
        renderAll();
      });
    }

    const overviewStage = document.getElementById('cal-overview-stage');
    if (overviewStage) {
      overviewStage.addEventListener('click', (ev) => {
        const camBtn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-edit-word]') : null;
        if (camBtn && global.KlidnaCardStudio && global.KlidnaMedia) {
          ev.stopPropagation();
          const word = camBtn.dataset.calEditWord;
          const data = global.CALENDAR_DATA;
          const dayHit = data.DAYS_OF_WEEK.find((d) => d.name === word);
          const seaHit = data.SEASONS.find((s) => s.name === word);
          global.KlidnaCardStudio.open({
            key: global.KlidnaMedia.makeWordKey(word),
            word,
            fallbackSvg: (dayHit && dayHit.svg) || (seaHit && seaHit.svg) || '',
            aacRole: 'place',
            onSaved: () => renderAll()
          });
          return;
        }

        const seasonBtn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-season]') : null;
        if (seasonBtn) {
          selectedSeasonId = seasonBtn.dataset.calSeason;
          renderOverview();
        }

        const speakEl = ev.target && ev.target.closest ? ev.target.closest('[data-cal-speak]') : null;
        if (speakEl) {
          const word = speakEl.dataset.calWord || '';
          const phrase = speakEl.dataset.calSpeak || word;
          if (word && global.KlidnaMedia && global.KlidnaMedia.hasAudio(global.KlidnaMedia.makeWordKey(word))) {
            global.KlidnaMedia.playCardVoice(global.KlidnaMedia.makeWordKey(word), phrase, { kind: 'sentence' });
          } else if (phrase && global.KlidnaAudio) {
            global.KlidnaAudio.speak(phrase, { kind: 'sentence' });
          }
        }
      });
    }

    const choicesGrid = document.getElementById('cal-choices-grid');
    if (choicesGrid) {
      choicesGrid.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-choice]') : null;
        if (!btn || btn.disabled) return;
        handleChoiceTap(btn.dataset.calChoice);
      });

      if (global.KlidnaDrag) {
        global.KlidnaDrag.attach(choicesGrid, {
          selector: '.cal-choice-btn[data-cal-choice]',
          holdMs: 0,
          dropPadding: 42,
          canDrag: (btn) => !btn.disabled && currentQuestion && !currentQuestion.solved,
          getDropTarget: () => document.getElementById('cal-answer-slot'),
          onDrop: (btn) => {
            if (!btn || btn.disabled) return;
            handleChoiceTap(btn.dataset.calChoice);
          }
        });
      }
    }

    const statusBar = document.getElementById('cal-status-bar');
    if (statusBar) {
      statusBar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cal-action]') : null;
        if (!btn) return;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (btn.dataset.calAction === 'next') {
          startNewQuestion(true);
        } else if (btn.dataset.calAction === 'new-series') {
          sessionSolved = 0;
          startNewQuestion(true);
        }
      });
    }

    const speakQBtn = document.getElementById('btn-cal-speak-q');
    if (speakQBtn) {
      speakQBtn.addEventListener('click', () => {
        if (currentQuestion && global.KlidnaAudio) {
          global.KlidnaAudio.speak(currentQuestion.promptSpeech, { kind: 'sentence' });
        }
      });
    }

    const speakMorningBtn = document.getElementById('btn-cal-speak-morning');
    if (speakMorningBtn) {
      speakMorningBtn.addEventListener('click', () => {
        const today = global.CALENDAR_DATA.getTodayInfo();
        if (global.KlidnaAudio) global.KlidnaAudio.speak(today.morningSentence, { kind: 'sentence' });
      });
    }

    // Delegovaný pointer drag nad vodicí kolejnicí týdne Po–Ne
    const scrubWrap = document.getElementById('cal-week-scrub-wrap');
    if (scrubWrap) {
      const pctFromPointer = (ev, rail) => {
        const rect = rail.getBoundingClientRect();
        if (!rect || !rect.width) return 0;
        return Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
      };
      scrubWrap.addEventListener('pointerdown', (ev) => {
        const rail = ev.target && ev.target.closest ? ev.target.closest('#cal-week-scrub-rail') : null;
        if (!rail) return;
        ev.preventDefault();
        weekScrubState.active = true;
        weekScrubState.pointerId = ev.pointerId;
        weekScrubState.maxPct = 0;
        weekScrubState.lastDayIdx = -1;
        if (typeof rail.setPointerCapture === 'function' && ev.pointerId !== undefined) {
          try { rail.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
        }
        scrubWeekToPct(pctFromPointer(ev, rail));
      });
      scrubWrap.addEventListener('pointermove', (ev) => {
        if (!weekScrubState.active) return;
        if (weekScrubState.pointerId !== null && ev.pointerId !== weekScrubState.pointerId) return;
        const rail = document.getElementById('cal-week-scrub-rail');
        if (!rail) return;
        ev.preventDefault();
        scrubWeekToPct(pctFromPointer(ev, rail));
      });
      const finishScrub = () => {
        if (!weekScrubState.active) return;
        weekScrubState.active = false;
        weekScrubState.pointerId = null;
        setTimeout(() => {
          if (!weekScrubState.active) highlightScrubDay(-1);
        }, 650);
      };
      scrubWrap.addEventListener('pointerup', finishScrub);
      scrubWrap.addEventListener('pointercancel', finishScrub);
    }
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('calendar', {
      title: 'Nastavení: Čas, dny a rok',
      getTitle: () => (mode === 'practice' ? 'Nastavení: Čas · Procvičování' : 'Nastavení: Čas · Ranní přehled'),
      subtitle: 'Zobrazeny jsou jen volby pro aktuální režim.',
      getItems: () => {
        const cs = getCalState();
        const curBanner = cs.showHomeBanner !== false;
        const curMonths = cs.showMonths === true;
        const curCh = [2, 3, 4].includes(Number(cs.choiceCount)) ? Number(cs.choiceCount) : 4;

        return [
          {
            id: 'cal-home-banner',
            type: 'segmented',
            label: 'Ranní pruh „Dnes je…“ na úvodní obrazovce',
            hint: 'Zobrazí dnešní den nad kartami rozcestníku.',
            visible: () => mode === 'overview',
            getValue: () => String(curBanner),
            options: [
              { value: 'true', label: 'Zobrazit' },
              { value: 'false', label: 'Skrýt' }
            ],
            onChange: (val) => {
              const st = getCalState();
              st.showHomeBanner = val === 'true';
              global.KlidnaStorage.save();
              if (global.KlidnaHomeModule && typeof global.KlidnaHomeModule.render === 'function') {
                global.KlidnaHomeModule.render();
              }
            }
          },
          {
            id: 'cal-show-months',
            type: 'segmented',
            label: 'Zobrazit 12 měsíců v Ranním přehledu',
            hint: 'Pro mladší děti doporučujeme začít jen dny v týdnu a ročními obdobími.',
            visible: () => mode === 'overview',
            getValue: () => String(curMonths),
            options: [
              { value: 'false', label: 'Skrýt (doporučeno)' },
              { value: 'true', label: 'Zobrazit měsíce' }
            ],
            onChange: (val) => {
              const st = getCalState();
              st.showMonths = val === 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'cal-choices',
            type: 'segmented',
            label: 'Počet možností v Procvičování',
            hint: 'Méně karet znamená snazší a klidnější výběr.',
            visible: () => mode === 'practice',
            getValue: () => String(curCh),
            options: [
              { value: '2', label: '2 možnosti' },
              { value: '3', label: '3 možnosti' },
              { value: '4', label: '4 možnosti' }
            ],
            onChange: (val) => {
              const st = getCalState();
              st.choiceCount = Number(val) || 4;
              global.KlidnaStorage.save();
              if (mode === 'practice') {
                generateQuestion();
                renderAll();
              }
            }
          }
        ];
      }
    });
  }

  function init() {
    bindEvents();
    registerModuleDrawer();

    if (global.KlidnaMedia && typeof global.KlidnaMedia.onChange === 'function') {
      global.KlidnaMedia.onChange(() => {
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'calendar') {
          renderAll();
        }
      });
    }

    global.KlidnaRouter.register('calendar', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'calendar', 'Dny a čas');
          else titleEl.textContent = 'Dny a čas';
        }
        // Pokud neběží Denní plán, otevíráme vždy v klidném Ranním přehledu (0 stresu!)
        if (!sessionCallback) mode = 'overview';
        renderAll();
      },
      onLeave: () => {
        sessionCallback = null;
        restoreSessionSettings();
      }
    });
  }

  global.KlidnaCalendarModule = {
    init,
    renderAll,
    generateQuestion,
    handleChoiceTap,
    startSession,
    endSession,
    scrubWeekToPct,
    getCurrentQuestion: () => currentQuestion,
    setMode: (m) => { mode = m === 'practice' ? 'practice' : 'overview'; renderAll(); }
  };
})(window);
