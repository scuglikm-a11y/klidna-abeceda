/* ==========================================================================
   MODUL: ➕ Jednoduchá matematika (+ a -) — Etapa 3
   - 3 postupné úrovně:
     1) 🍎 Počítání obrázků (1–10) s klikatelným počítáním nahlas (1-to-1)
     2) 🍎+🍎 Sčítání a odčítání s obrázky v Montessori 5-rámečku (Ten-Frame)
     3) 🔢 Čísla do 5 / 10 / 20 s volitelnými pomocnými tečkami (Fading)
   - Bezchybové učení pro PAS (0 červených křížků, 0 časovačů, 0 px posun!)
   - Sdílené TEACCH přesýpací hvězdičky (KlidnaStarGoal) + API startSession()
     připravené pro Denní plán úkolů (Etapa 3.5).
   ========================================================================== */

(function (global) {
  'use strict';

  // 100 % autorské pastelové SVG objekty z data-abeceda.js
  const COUNT_OBJECTS = [
    { id: 'j',  name: 'jablko' },
    { id: 'a',  name: 'auto' },
    { id: 'h',  name: 'hvězda' },
    { id: 'oo', name: 'balón' },
    { id: 'ii', name: 'míč' },
    { id: 'k',  name: 'kočka' },
    { id: 'p',  name: 'pes' },
    { id: 'd',  name: 'dort' },
    { id: 'l',  name: 'list' },
    { id: 'c',  name: 'citron' }
  ];

  // Přirozená česká výslovnost číslovek 0–20 (ověřeno v piper_phonemize.wasm)
  const NUM_WORDS_CS = [
    'nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset',
    'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct', 'dvacet'
  ];

  let currentProblem = null;   // { level, op, a, b, answer, choices, obj, solved, wrongChoices: Set, countedOrder: Map }
  let lastProblemKey = '';
  let sessionSolved = 0;
  let sessionCallback = null;  // architektonický háček pro Etapu 3.5 (Denní plán úkolů)
  let objectCycleIdx = 0;

  function getMathState() {
    const st = global.KlidnaStorage.getState();
    if (!st.math || typeof st.math !== 'object') {
      st.math = {
        level: 'visual',
        range: 5,
        op: 'add',
        goalCount: 5,
        showDotsHint: true,
        totalSolved: 0
      };
    }
    if (!['count', 'visual', 'numbers'].includes(st.math.level)) st.math.level = 'visual';
    if (![5, 10, 20].includes(Number(st.math.range))) st.math.range = 5;
    if (!['add', 'sub', 'mix'].includes(st.math.op)) st.math.op = 'add';
    if (![3, 5, 10].includes(Number(st.math.goalCount))) st.math.goalCount = 5;
    if (typeof st.math.showDotsHint !== 'boolean') st.math.showDotsHint = true;
    return st.math;
  }

  function getEffectiveRange(ms) {
    // Obrázkové úrovně (1 a 2) držíme max do 10 kvůli čitelnému Montessori 5-rámečku
    if (ms.level !== 'numbers' && ms.range > 10) return 10;
    return ms.range;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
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

  function getChoiceCount(ms) {
    const c = Number(ms && ms.choiceCount);
    return (c === 2 || c === 3 || c === 4) ? c : 4;
  }

  function buildChoices(answer, maxVal, count) {
    const targetCount = (count === 2 || count === 3 || count === 4) ? count : 4;
    const set = new Set([answer]);
    const cap = Math.max(maxVal, answer + 2, 4);
    const minVal = answer === 0 ? 0 : (maxVal <= 5 ? 1 : 0);

    // Nejdřív blízcí sousedé (±1, ±2, ±3), aby dítě muselo počítat a nehádalo z extrémů
    const deltas = shuffleArray([-1, 1, -2, 2, -3, 3, -4, 4]);
    for (let i = 0; i < deltas.length && set.size < targetCount; i++) {
      const cand = answer + deltas[i];
      if (cand >= minVal && cand <= cap) set.add(cand);
    }
    let fallback = minVal;
    while (set.size < targetCount && fallback <= cap + 5) {
      set.add(fallback);
      fallback += 1;
    }
    return shuffleArray(Array.from(set).slice(0, targetCount));
  }

  function nextObject() {
    const obj = COUNT_OBJECTS[objectCycleIdx % COUNT_OBJECTS.length];
    objectCycleIdx = (objectCycleIdx + 1) % COUNT_OBJECTS.length;
    return obj;
  }

  function generateProblem() {
    const ms = getMathState();
    const maxR = getEffectiveRange(ms);
    let a = 1;
    let b = 0;
    let op = 'count';
    let answer = 1;
    let key = '';

    for (let attempt = 0; attempt < 18; attempt++) {
      if (ms.level === 'count') {
        op = 'count';
        a = randInt(1, maxR);
        b = 0;
        answer = a;
      } else {
        op = ms.op === 'mix' ? (Math.random() < 0.5 ? 'add' : 'sub') : ms.op;
        if (op === 'add') {
          const sum = randInt(2, maxR);
          a = randInt(1, sum - 1);
          b = sum - a;
          answer = sum;
        } else {
          // Odčítání: vždy a >= b (0 záporných čísel!); u „do 5“ výsledek >= 1
          const minRes = maxR <= 5 ? 1 : (Math.random() < 0.15 ? 0 : 1);
          a = randInt(Math.max(2, minRes + 1), maxR);
          b = randInt(1, a - minRes);
          answer = a - b;
        }
      }
      key = `${ms.level}|${op}|${a}|${b}`;
      if (key !== lastProblemKey) break;
    }

    lastProblemKey = key;
    const obj = nextObject();

    currentProblem = {
      level: ms.level,
      op,
      a,
      b,
      answer,
      choices: buildChoices(answer, maxR, getChoiceCount(ms)),
      obj,
      solved: false,
      wrongChoices: new Set(),
      countedOrder: new Map() // slotKey -> číslo 1..N při klikatelném počítání
    };
    return currentProblem;
  }

  /* ---------- Přirozené české čtení čísel a příkladů (tempo 0.94) ---------- */

  function numToWord(n) {
    return NUM_WORDS_CS[n] !== undefined ? NUM_WORDS_CS[n] : String(n);
  }

  function capitalize(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function speakNumber(n) {
    if (!global.KlidnaAudio) return;
    const w = capitalize(numToWord(n)) + '.';
    global.KlidnaAudio.speak(w, { kind: 'sentence', rate: 0.94 });
  }

  function speakProblemPrompt(prob) {
    if (!prob || !global.KlidnaAudio) return;
    let text = '';
    if (prob.op === 'count') {
      text = 'Kolik je na obrázku?';
    } else if (prob.op === 'add') {
      text = `${capitalize(numToWord(prob.a))} plus ${numToWord(prob.b)} rovná se?`;
    } else {
      text = `${capitalize(numToWord(prob.a))} mínus ${numToWord(prob.b)} rovná se?`;
    }
    global.KlidnaAudio.speak(text, { kind: 'sentence', rate: 0.94 });
  }

  function speakSolvedEquation(prob) {
    if (!prob || !global.KlidnaAudio) return;
    let text = '';
    const ansWord = numToWord(prob.answer);
    const verb = (prob.answer >= 2 && prob.answer <= 4) ? 'jsou' : 'je';
    if (prob.op === 'count') {
      text = `Správně, ${ansWord}.`;
    } else if (prob.op === 'add') {
      text = `${capitalize(numToWord(prob.a))} plus ${numToWord(prob.b)} ${verb} ${ansWord}.`;
    } else {
      text = `${capitalize(numToWord(prob.a))} mínus ${numToWord(prob.b)} ${verb} ${ansWord}.`;
    }
    global.KlidnaAudio.speak(text, { kind: 'sentence', rate: 0.94 });
  }

  /* ---------- Vykreslování ---------- */

  function getObjectSvg(objId) {
    if (typeof global.getAlphabetWordSvg === 'function') {
      return global.getAlphabetWordSvg(objId);
    }
    return '';
  }

  function renderCountableItems(count, groupPrefix, removedFromIdx, svgHtml) {
    const items = [];
    const useSmallLayout = count <= 4;
    for (let i = 0; i < count; i++) {
      const slotKey = `${groupPrefix}-${i}`;
      const isRemoved = typeof removedFromIdx === 'number' && i >= removedFromIdx;
      const num = currentProblem.countedOrder.get(slotKey);
      const cls = `math-item-btn${isRemoved ? ' is-removed' : ''}${num ? ' is-counted' : ''}`;
      const badge = num ? `<span class="math-item-badge">${num}</span>` : '';
      items.push(
        `<button type="button" class="${cls}" data-math-item="${slotKey}"${isRemoved ? ' disabled aria-hidden="true"' : ` aria-label="Spočítat obrázek"`}>${svgHtml}${badge}</button>`
      );
    }
    return `<div class="math-ten-frame${useSmallLayout ? ' is-small-count' : ''}">${items.join('')}</div>`;
  }

  function renderDotsHtml(count, clsExtra, removedFromIdx) {
    const pips = [];
    for (let i = 0; i < count; i++) {
      const isRem = typeof removedFromIdx === 'number' && i >= removedFromIdx;
      pips.push(`<span class="math-dot-pip${clsExtra ? ' ' + clsExtra : ''}${isRem ? ' is-removed' : ''}" aria-hidden="true"></span>`);
    }
    return `<div class="math-dots-row">${pips.join('')}</div>`;
  }

  function renderVisualArea() {
    const area = document.getElementById('math-visual-area');
    if (!area || !currentProblem) return;
    const ms = getMathState();
    const p = currentProblem;

    if (p.level === 'numbers') {
      if (!ms.showDotsHint) {
        area.classList.add('hidden');
        area.innerHTML = '';
        return;
      }
      area.classList.remove('hidden');
      area.classList.add('is-compact');
      if (p.op === 'add') {
        area.innerHTML = `
          <div class="math-group-box">
            ${renderDotsHtml(p.a, '', null)}
            <span class="math-group-caption">${p.a}</span>
          </div>
          <span class="math-op-symbol" aria-hidden="true">+</span>
          <div class="math-group-box">
            ${renderDotsHtml(p.b, 'is-second', null)}
            <span class="math-group-caption">${p.b}</span>
          </div>
        `;
      } else {
        area.innerHTML = `
          <div class="math-group-box">
            ${renderDotsHtml(p.a, '', p.a - p.b)}
            <span class="math-group-caption">${p.a} − ${p.b}</span>
          </div>
        `;
      }
      return;
    }

    area.classList.remove('hidden', 'is-compact');
    const svg = getObjectSvg(p.obj.id);

    if (p.level === 'count') {
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 'c', null, svg)}
        </div>
      `;
    } else if (p.op === 'add') {
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 'a', null, svg)}
          <span class="math-group-caption">${p.a}</span>
        </div>
        <span class="math-op-symbol" aria-hidden="true">+</span>
        <div class="math-group-box">
          ${renderCountableItems(p.b, 'b', null, svg)}
          <span class="math-group-caption">${p.b}</span>
        </div>
      `;
    } else {
      // Odčítání: ukážeme celkem „a“ předmětů a posledních „b“ je jemně zesvětlených (ubylo!)
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 's', p.a - p.b, svg)}
          <span class="math-group-caption">Zbývá z ${p.a} (ubylo ${p.b})</span>
        </div>
      `;
    }
  }

  function renderEquation() {
    const eq = document.getElementById('math-equation-row');
    if (!eq || !currentProblem) return;
    const p = currentProblem;
    const slotCls = `math-answer-slot${p.solved ? ' is-solved' : ''}`;
    const slotVal = p.solved ? String(p.answer) : '?';

    if (p.op === 'count') {
      eq.innerHTML = `
        <span class="math-prompt-text">Kolik jich je?</span>
        <span class="${slotCls}">${slotVal}</span>
      `;
    } else {
      const sign = p.op === 'add' ? '+' : '−';
      eq.innerHTML = `
        <span>${p.a}</span>
        <span>${sign}</span>
        <span>${p.b}</span>
        <span>=</span>
        <span class="${slotCls}">${slotVal}</span>
      `;
    }
  }

  function renderChoices() {
    const grid = document.getElementById('math-choices-grid');
    if (!grid || !currentProblem) return;
    const p = currentProblem;
    if (grid.dataset) grid.dataset.count = String(p.choices.length);

    grid.innerHTML = p.choices.map((val) => {
      const isWrong = p.wrongChoices.has(val);
      const isRight = p.solved && val === p.answer;
      const disabled = p.solved || isWrong;
      const cls = `math-choice-btn${isWrong ? ' is-faded' : ''}${isRight ? ' is-correct' : ''}`;
      return `<button type="button" class="${cls}" data-math-choice="${val}"${disabled ? ' disabled' : ''}>${val}</button>`;
    }).join('');
  }

  function renderStarBarAndStatus() {
    const ms = getMathState();
    const goal = ms.goalCount || 5;
    const starBar = document.getElementById('math-star-bar');
    if (starBar && global.KlidnaStarGoal) {
      starBar.innerHTML = global.KlidnaStarGoal.renderStarsHtml(sessionSolved, goal, {
        interactive: false,
        compact: goal > 5
      });
    }

    const statusBar = document.getElementById('math-status-bar');
    if (!statusBar || !currentProblem) return;
    const p = currentProblem;
    const isLessonDone = p.solved && sessionSolved >= goal;

    statusBar.classList.toggle('is-success', p.solved);

    if (isLessonDone) {
      statusBar.innerHTML = `
        <span>⭐ Výborně! Celá lekce splněna (${goal}/${goal})</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="new-series">↺ Nová série</button>
      `;
    } else if (p.solved) {
      statusBar.innerHTML = `
        <span>⭐ ${sessionSolved}/${goal} — Správně!</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="next">Další příklad ▶</button>
      `;
    } else if (p.wrongChoices.size > 0) {
      const tip = p.level === 'numbers'
        ? 'Zkus v klidu jiné číslo.'
        : 'Zkus jiné číslo — můžeš si obrázky spočítat prstem.';
      statusBar.innerHTML = `<span>${tip}</span>`;
    } else {
      const hint = p.level === 'numbers'
        ? 'Vyber správný výsledek.'
        : 'Klepni na obrázky pro počítání nahlas, pak vyber číslo.';
      statusBar.innerHTML = `<span>${hint}</span>`;
    }
  }

  function renderControlsUI() {
    const ms = getMathState();
    const effRange = getEffectiveRange(ms);

    document.querySelectorAll('#math-level-seg [data-math-level]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.mathLevel === ms.level ? 'true' : 'false');
    });
    document.querySelectorAll('#math-range-seg [data-math-range]').forEach((b) => {
      const val = Number(b.dataset.mathRange);
      const hide20 = val === 20 && ms.level !== 'numbers';
      b.classList.toggle('hidden', hide20);
      b.setAttribute('aria-pressed', val === effRange ? 'true' : 'false');
    });

    const opSeg = document.getElementById('math-op-seg');
    if (opSeg) {
      opSeg.classList.toggle('hidden', ms.level === 'count');
      opSeg.querySelectorAll('[data-math-op]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.mathOp === ms.op ? 'true' : 'false');
      });
    }

    const dotsBtn = document.getElementById('btn-math-dots-toggle');
    if (dotsBtn) {
      dotsBtn.classList.toggle('hidden', ms.level !== 'numbers');
      dotsBtn.setAttribute('aria-pressed', ms.showDotsHint ? 'true' : 'false');
      dotsBtn.textContent = ms.showDotsHint ? '💡 Tečky: Zap' : '💡 Tečky: Vyp';
    }
  }

  function renderAll() {
    renderControlsUI();
    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();
  }

  /* ---------- Interakce ---------- */

  function handleCountItemTap(slotKey) {
    if (!currentProblem || currentProblem.solved) return;
    const existing = currentProblem.countedOrder.get(slotKey);
    if (existing) {
      speakNumber(existing);
      return;
    }
    const nextNum = currentProblem.countedOrder.size + 1;
    currentProblem.countedOrder.set(slotKey, nextNum);
    renderVisualArea();
    speakNumber(nextNum);
  }

  function handleChoiceTap(val) {
    if (!currentProblem || currentProblem.solved) return;
    if (currentProblem.wrongChoices.has(val)) return;

    if (val !== currentProblem.answer) {
      // Bezchybové učení PAS: žádné červené X, žádný bzučák — jen tiché zesvětlení karty
      currentProblem.wrongChoices.add(val);
      renderChoices();
      renderStarBarAndStatus();
      return;
    }

    currentProblem.solved = true;
    const ms = getMathState();
    const goal = ms.goalCount || 5;
    sessionSolved = Math.min(goal, sessionSolved + 1);
    ms.totalSolved = (ms.totalSolved || 0) + 1;
    global.KlidnaStorage.save();

    renderEquation();
    renderChoices();
    renderStarBarAndStatus();

    if (global.KlidnaStarGoal) {
      global.KlidnaStarGoal.playProgressSound(sessionSolved, goal);
    } else if (global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
    }

    const solvedProb = currentProblem;
    setTimeout(() => {
      if (global.KlidnaRouter.getCurrent() === 'math' && currentProblem === solvedProb) {
        speakSolvedEquation(solvedProb);
      }
    }, 320);

    if (sessionSolved >= goal && global.KlidnaReward) {
      const inMission = typeof sessionCallback === 'function';
      global.KlidnaReward.celebrate({
        playChime: false,
        speak: !inMission,
        speakDelayMs: 1150
      });
    }

    if (sessionSolved >= goal && typeof sessionCallback === 'function') {
      const cb = sessionCallback;
      sessionCallback = null;
      setTimeout(() => cb({ solved: sessionSolved, goal }), 1400);
    }
  }

  function startNewProblem(shouldSpeak) {
    generateProblem();
    renderAll();
    if (shouldSpeak) speakProblemPrompt(currentProblem);
  }

  /* Architektonický háček pro Etapu 3.5 (Denní plán úkolů / TEACCH Mise) */
  function startSession(opts) {
    const cfg = opts || {};
    const ms = getMathState();
    if (['count', 'visual', 'numbers'].includes(cfg.level)) ms.level = cfg.level;
    if ([5, 10, 20].includes(Number(cfg.range))) ms.range = Number(cfg.range);
    if (['add', 'sub', 'mix'].includes(cfg.op)) ms.op = cfg.op;
    if ([3, 5, 10].includes(Number(cfg.goalCount))) ms.goalCount = Number(cfg.goalCount);
    if ([2, 3, 4].includes(Number(cfg.choiceCount))) ms.choiceCount = Number(cfg.choiceCount);
    sessionSolved = 0;
    sessionCallback = typeof cfg.onComplete === 'function' ? cfg.onComplete : null;
    global.KlidnaStorage.save();
    startNewProblem(Boolean(cfg.speak));
  }

  /* ---------- Eventy ---------- */

  function bindEvents() {
    const levelSeg = document.getElementById('math-level-seg');
    if (levelSeg) {
      levelSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-level]') : null;
        if (!btn) return;
        const ms = getMathState();
        ms.level = btn.dataset.mathLevel;
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(false);
      });
    }

    const rangeSeg = document.getElementById('math-range-seg');
    if (rangeSeg) {
      rangeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-range]') : null;
        if (!btn) return;
        const ms = getMathState();
        ms.range = Number(btn.dataset.mathRange);
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(false);
      });
    }

    const opSeg = document.getElementById('math-op-seg');
    if (opSeg) {
      opSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-op]') : null;
        if (!btn) return;
        const ms = getMathState();
        ms.op = btn.dataset.mathOp;
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(false);
      });
    }

    const visualArea = document.getElementById('math-visual-area');
    if (visualArea) {
      visualArea.addEventListener('click', (ev) => {
        const itemBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-item]') : null;
        if (!itemBtn || itemBtn.disabled) return;
        handleCountItemTap(itemBtn.dataset.mathItem);
      });
    }

    const choicesGrid = document.getElementById('math-choices-grid');
    if (choicesGrid) {
      choicesGrid.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-choice]') : null;
        if (!btn || btn.disabled) return;
        handleChoiceTap(Number(btn.dataset.mathChoice));
      });

      // Přetahování karty čísla přímo do Zeigarnik okénka [ ? ] (jako suchý zip!)
      if (global.KlidnaDrag) {
        global.KlidnaDrag.attach(choicesGrid, {
          selector: '.math-choice-btn[data-math-choice]',
          holdMs: 0,
          dropPadding: 40,
          canDrag: (btn) => !btn.disabled && currentProblem && !currentProblem.solved,
          getDropTarget: () => document.querySelector('#math-equation-row .math-answer-slot'),
          onDrop: (btn) => {
            if (!btn || btn.disabled) return;
            handleChoiceTap(Number(btn.dataset.mathChoice));
          }
        });
      }
    }

    const statusBar = document.getElementById('math-status-bar');
    if (statusBar) {
      statusBar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-action]') : null;
        if (!btn) return;
        if (btn.dataset.mathAction === 'next') {
          global.KlidnaAudio.playSoftTap();
          startNewProblem(true);
        } else if (btn.dataset.mathAction === 'new-series') {
          global.KlidnaAudio.playSoftTap();
          sessionSolved = 0;
          startNewProblem(true);
        }
      });
    }

    const dotsBtn = document.getElementById('btn-math-dots-toggle');
    if (dotsBtn) {
      dotsBtn.addEventListener('click', () => {
        const ms = getMathState();
        ms.showDotsHint = !ms.showDotsHint;
        global.KlidnaStorage.save();
        renderAll();
      });
    }

    const speakBtn = document.getElementById('btn-math-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => {
        if (!currentProblem) return;
        if (currentProblem.solved) speakSolvedEquation(currentProblem);
        else speakProblemPrompt(currentProblem);
      });
    }
  }

  function init() {
    bindEvents();
    global.KlidnaRouter.register('math', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) titleEl.textContent = `➕ ${global.KlidnaI18n.t('modMathTitle')}`;
        if (!currentProblem) startNewProblem(false);
        else renderAll();
      },
      onLeave: () => {
        if (global.KlidnaAudio) global.KlidnaAudio.stopAll();
      }
    });
  }

  global.KlidnaMathModule = {
    init,
    startSession,
    startNewProblem,
    getCurrentProblem: () => currentProblem
  };
})(window);
