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

  // 100 % autorské pastelové SVG objekty z data-abeceda.js + přirozené české skloňování (1 / 2–4 / 5+)
  const COUNT_OBJECTS = [
    { id: 'j',  name: 'jablko', forms: { gender: 'n', nom1: 'jablko', acc1: 'jablko', nom24: 'jablka', acc24: 'jablka', gen5: 'jablek' } },
    { id: 'a',  name: 'auto',   forms: { gender: 'n', nom1: 'auto',   acc1: 'auto',   nom24: 'auta',   acc24: 'auta',   gen5: 'aut' } },
    { id: 'h',  name: 'hvězda', forms: { gender: 'f', nom1: 'hvězda', acc1: 'hvězdu', nom24: 'hvězdy', acc24: 'hvězdy', gen5: 'hvězd' } },
    { id: 'oo', name: 'balón',  forms: { gender: 'm', nom1: 'balón',  acc1: 'balón',  nom24: 'balóny', acc24: 'balóny', gen5: 'balónů' } },
    { id: 'ii', name: 'míč',    forms: { gender: 'm', nom1: 'míč',    acc1: 'míč',    nom24: 'míče',   acc24: 'míče',   gen5: 'míčů' } },
    { id: 'k',  name: 'kočka',  forms: { gender: 'f', nom1: 'kočka',  acc1: 'kočku',  nom24: 'kočky',  acc24: 'kočky',  gen5: 'koček' } },
    { id: 'p',  name: 'pes',    forms: { gender: 'ma', nom1: 'pes',   acc1: 'psa',    nom24: 'psi',    acc24: 'psy',    gen5: 'psů' } },
    { id: 'd',  name: 'dort',   forms: { gender: 'm', nom1: 'dort',   acc1: 'dort',   nom24: 'dorty',  acc24: 'dorty',  gen5: 'dortů' } },
    { id: 'l',  name: 'list',   forms: { gender: 'm', nom1: 'list',   acc1: 'list',   nom24: 'listy',  acc24: 'listy',  gen5: 'listů' } },
    { id: 'c',  name: 'citron', forms: { gender: 'm', nom1: 'citron', acc1: 'citron', nom24: 'citrony', acc24: 'citrony', gen5: 'citronů' } }
  ];

  // Přirozený bezpečný český fallback pro vlastní fotky rodiče (když neznáme rod/skloňování)
  const GENERIC_OBJECT_FORMS = {
    gender: 'm',
    nom1: 'obrázek',
    acc1: 'obrázek',
    nom24: 'obrázky',
    acc24: 'obrázky',
    gen5: 'obrázků'
  };

  // Přirozená česká výslovnost číslovek 0–20 (ověřeno v piper_phonemize.wasm)
  const NUM_WORDS_CS = [
    'nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset',
    'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct', 'dvacet'
  ];

  let currentProblem = null;   // { level, op, a, b, answer, choices, obj, solved, pickedRight, tracingActive, tracedDone, wrongChoices: Set, countedOrder: Map }
  let lastProblemKey = '';
  let sessionSolved = 0;
  let sessionCallback = null;  // architektonický háček pro Etapu 3.5 (Denní plán úkolů)
  let objectCycleIdx = 0;
  let resultRailInstance = null;
  let guideHighlightTimer = null;

  function getMathState() {
    const st = global.KlidnaStorage.getState();
    if (!st.math || typeof st.math !== 'object') {
      st.math = {
        level: 'visual',
        handsOp: 'fill',
        range: 5,
        op: 'add',
        goalCount: 5,
        choiceCount: 4,
        choiceVisual: 'objects',
        showResultVisual: true,
        traceResult: true,
        useCustomPhotos: true,
        showDotsHint: true,
        totalSolved: 0
      };
    }
    if (!['hands', 'count', 'visual', 'numbers'].includes(st.math.level)) st.math.level = 'visual';
    if (!['fill', 'add', 'sub'].includes(st.math.handsOp)) st.math.handsOp = 'fill';
    if (![5, 10, 20].includes(Number(st.math.range))) st.math.range = 5;
    if (!['add', 'sub', 'mix'].includes(st.math.op)) st.math.op = 'add';
    if (![3, 5, 10].includes(Number(st.math.goalCount))) st.math.goalCount = 5;
    if (!['objects', 'dots', 'number'].includes(st.math.choiceVisual)) st.math.choiceVisual = 'objects';
    if (typeof st.math.showResultVisual !== 'boolean') st.math.showResultVisual = true;
    if (typeof st.math.traceResult !== 'boolean') st.math.traceResult = true;
    if (typeof st.math.useCustomPhotos !== 'boolean') st.math.useCustomPhotos = true;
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

  function getCountObjectPool() {
    const ms = getMathState();
    const usePhotos = ms.useCustomPhotos !== false && Boolean(global.KlidnaMedia);
    const pool = [];
    const seenKeys = new Set();

    // 1. Pokud má rodič vlastní fotky věcí (word:*), zařadíme je přednostně do počítání (1. stupeň abstrakce!)
    if (usePhotos && typeof global.KlidnaMedia.getAllImageKeys === 'function') {
      const customKeys = global.KlidnaMedia.getAllImageKeys().filter((k) => k.startsWith('word:'));
      customKeys.forEach((key) => {
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        const matchedBase = COUNT_OBJECTS.find((c) => global.KlidnaMedia.makeWordKey(c.name) === key);
        pool.push({
          id: matchedBase ? matchedBase.id : '',
          name: matchedBase ? matchedBase.name : key.slice(5).replace(/_/g, ' '),
          forms: matchedBase ? matchedBase.forms : GENERIC_OBJECT_FORMS,
          mediaKey: key,
          isPhoto: true
        });
      });
    }

    // 2. Zbytek doplníme autorskými pastelovými SVG (aby bylo počítání pestré i s 1–2 fotkami)
    COUNT_OBJECTS.forEach((c) => {
      const mk = (global.KlidnaMedia && typeof global.KlidnaMedia.makeWordKey === 'function')
        ? global.KlidnaMedia.makeWordKey(c.name)
        : '';
      if (usePhotos && mk && seenKeys.has(mk)) return;
      pool.push({ id: c.id, name: c.name, forms: c.forms, mediaKey: mk, isPhoto: false });
    });

    return pool.length > 0 ? pool : COUNT_OBJECTS;
  }

  function nextObject() {
    const pool = getCountObjectPool();
    const obj = pool[objectCycleIdx % pool.length];
    objectCycleIdx = (objectCycleIdx + 1) % pool.length;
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

    const handsOp = ms.level === 'hands'
      ? (['fill', 'add', 'sub'].includes(ms.handsOp) ? ms.handsOp : 'fill')
      : 'fill';

    for (let attempt = 0; attempt < 18; attempt++) {
      if (ms.level === 'hands') {
        op = 'hands';
        if (handsOp === 'add') {
          const sum = randInt(2, maxR);
          a = randInt(1, sum - 1);
          b = sum - a;
          answer = sum;
        } else if (handsOp === 'sub') {
          a = randInt(2, maxR);
          b = randInt(1, a - 1);
          answer = a - b;
        } else {
          a = randInt(1, maxR);
          b = 0;
          answer = a;
        }
      } else if (ms.level === 'count') {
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
      key = `${ms.level}|${handsOp}|${op}|${a}|${b}`;
      if (key !== lastProblemKey) break;
    }

    lastProblemKey = key;
    const obj = nextObject();

    const startPlaced = (ms.level === 'hands' && handsOp === 'add') ? a : 0;
    const targetAdds = (ms.level === 'hands' && handsOp === 'add') ? b : a;
    const trayCount = (ms.level === 'hands' && handsOp !== 'sub')
      ? Math.min(maxR + 2, Math.max(targetAdds + 2, 4))
      : 0;

    currentProblem = {
      level: ms.level,
      handsOp,
      op,
      a,
      b,
      answer,
      choices: ms.level === 'hands' ? [] : buildChoices(answer, maxR, getChoiceCount(ms)),
      placedCount: startPlaced,
      removedSlots: new Set(),
      trayTotal: trayCount,
      obj,
      solved: false,
      wrongChoices: new Set(),
      countedOrder: new Map() // slotKey -> číslo 1..N při klikatelném počítání
    };
    return currentProblem;
  }

  /* ---------- Přirozené české čtení čísel, skloňování a příkladů (tempo 0.94) ---------- */

  function numToWord(n) {
    return NUM_WORDS_CS[n] !== undefined ? NUM_WORDS_CS[n] : String(n);
  }

  function capitalize(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function formatCountPhrase(n, obj, gramCase) {
    const f = (obj && obj.forms) ? obj.forms : GENERIC_OBJECT_FORMS;
    const isAcc = gramCase === 'acc';
    const num = Number(n) || 0;
    if (num === 1) {
      let oneWord = 'jeden';
      if (f.gender === 'n') oneWord = 'jedno';
      else if (f.gender === 'f') oneWord = isAcc ? 'jednu' : 'jedna';
      else if (f.gender === 'ma') oneWord = isAcc ? 'jednoho' : 'jeden';
      return `${oneWord} ${isAcc ? f.acc1 : f.nom1}`;
    }
    if (num === 2) {
      const twoWord = (f.gender === 'f' || f.gender === 'n') ? 'dvě' : 'dva';
      return `${twoWord} ${isAcc ? f.acc24 : f.nom24}`;
    }
    if (num === 3 || num === 4) {
      return `${numToWord(num)} ${isAcc ? f.acc24 : f.nom24}`;
    }
    return `${numToWord(num)} ${f.gen5}`;
  }

  function prewarmMathNumbers() {
    if (!global.KlidnaAudio || typeof global.KlidnaAudio.prewarmTexts !== 'function') return;
    const nums = [];
    for (let i = 1; i <= 10; i++) nums.push(capitalize(numToWord(i)) + '.');
    nums.push('Nula.');
    global.KlidnaAudio.prewarmTexts(nums, { kind: 'sentence', rate: 0.94 });
  }

  function speakNumber(n) {
    if (!global.KlidnaAudio) return;
    const w = capitalize(numToWord(n)) + '.';
    global.KlidnaAudio.speak(w, { kind: 'sentence', rate: 0.94 });
  }

  function speakProblemPrompt(prob) {
    if (!prob || !global.KlidnaAudio) return;
    let text = '';
    if (prob.op === 'hands') {
      if (prob.handsOp === 'add') {
        text = `Máš ${formatCountPhrase(prob.a, prob.obj, 'acc')}. Přidej ještě ${formatCountPhrase(prob.b, prob.obj, 'acc')}.`;
      } else if (prob.handsOp === 'sub') {
        text = `Máš ${formatCountPhrase(prob.a, prob.obj, 'acc')}. Dej pryč ${formatCountPhrase(prob.b, prob.obj, 'acc')}.`;
      } else {
        const placeWord = prob.a === 1 ? 'na místo' : 'na místa';
        text = `Dej ${formatCountPhrase(prob.a, prob.obj, 'acc')} ${placeWord}.`;
      }
    } else if (prob.op === 'count') {
      text = 'Kolik je na obrázku?';
    } else if (prob.op === 'add') {
      text = `Kolik je ${numToWord(prob.a)} plus ${numToWord(prob.b)}?`;
    } else {
      text = `Kolik je ${numToWord(prob.a)} mínus ${numToWord(prob.b)}?`;
    }
    global.KlidnaAudio.speak(text, { kind: 'sentence', rate: 0.94 });
  }

  function buildSolvedSpeechParts(prob) {
    const ansWord = numToWord(prob.answer);
    const verb = (prob.answer >= 2 && prob.answer <= 4) ? 'jsou' : 'je';
    if (prob.op === 'hands') {
      const nomPhrase = formatCountPhrase(prob.answer, prob.obj, 'nom');
      if (prob.handsOp === 'add' || prob.handsOp === 'fill') {
        return [
          `${capitalize(ansWord)}.`,
          `Celkem ${nomPhrase}.`
        ];
      }
      const remVerb = (prob.answer >= 2 && prob.answer <= 4) ? 'Zbývají' : 'Zbývá';
      const stepWord = capitalize(numToWord(prob.b));
      return [
        `${stepWord}.`,
        prob.answer === 0 ? 'Nezbývá nic, nula.' : `${remVerb} ${nomPhrase}.`
      ];
    }
    if (prob.op === 'count') {
      const nomPhrase = formatCountPhrase(prob.answer, prob.obj, 'nom');
      return [
        `${capitalize(ansWord)}.`,
        `Celkem ${nomPhrase}.`
      ];
    }
    const opWord = prob.op === 'add' ? 'plus' : 'mínus';
    return [
      `${capitalize(ansWord)}.`,
      `${capitalize(numToWord(prob.a))} ${opWord} ${numToWord(prob.b)} ${verb} ${ansWord}.`
    ];
  }

  function speakSolvedEquation(prob, onDone) {
    if (!prob || !global.KlidnaAudio) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const parts = buildSolvedSpeechParts(prob);
    if (typeof global.KlidnaAudio.speakSequence === 'function') {
      const items = parts.map((text) => ({ text, kind: 'sentence', rate: 0.94 }));
      global.KlidnaAudio.speakSequence(items, {
        pauseMs: 140,
        onDone: typeof onDone === 'function' ? onDone : undefined
      });
    } else {
      global.KlidnaAudio.speak(parts.join(' '), { kind: 'sentence', rate: 0.94 });
      if (typeof onDone === 'function') setTimeout(onDone, 1250);
    }
  }

  /* ---------- Vykreslování ---------- */

  function getObjectSvg(objId) {
    if (objId && typeof global.getAlphabetWordSvg === 'function') {
      return global.getAlphabetWordSvg(objId);
    }
    return '';
  }

  function getObjectVisual(obj) {
    const ms = getMathState();
    const usePhotos = ms.useCustomPhotos !== false;
    if (usePhotos && obj && obj.mediaKey && global.KlidnaMedia && global.KlidnaMedia.hasImage(obj.mediaKey)) {
      const url = global.KlidnaMedia.getImageUrl(obj.mediaKey);
      if (url) {
        // V Montessori 5-rámečku vždy bez rohového odznaku (0 vizuálního šumu na malých položkách!)
        return `<img class="math-obj-photo-img" src="${url}" alt="" draggable="false">`;
      }
    }
    return getObjectSvg(obj && obj.id);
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
    const visual = getObjectVisual(p.obj);

    if (p.level === 'hands') {
      if (p.handsOp === 'sub') {
        const slots = [];
        let remainIdx = 0;
        for (let i = 0; i < p.a; i++) {
          const removed = p.removedSlots && p.removedSlots.has(i);
          if (!removed) remainIdx += 1;
          const cls = `math-hand-slot${removed ? ' is-taken-away' : ' is-filled is-removable'}`;
          const inner = removed
            ? '<span class="math-hand-slot-minus" aria-hidden="true">−</span>'
            : `<span class="math-hand-slot-pic" aria-hidden="true">${visual}</span>`;
          slots.push(`
            <button type="button" class="${cls}"
              data-math-hand-remove="${i}"${removed || p.solved ? ' disabled' : ''}
              aria-label="${removed ? 'Odebráno' : `Dát pryč obrázek ${i + 1}`}">
              ${inner}
              <span class="math-hand-slot-num">${removed ? '' : remainIdx}</span>
            </button>
          `);
        }

        const removedCnt = p.removedSlots ? p.removedSlots.size : 0;
        const binItems = [];
        for (let k = 0; k < removedCnt; k++) {
          binItems.push(`<span class="math-hand-bin-chip" aria-hidden="true">${visual}</span>`);
        }
        const binPlaceholder = removedCnt < p.b
          ? `<span class="math-hand-bin-hint">− Pryč (${removedCnt}/${p.b})</span>`
          : `<span class="math-hand-bin-hint is-done">✓ Odebráno (${p.b}/${p.b})</span>`;

        area.innerHTML = `
          <div class="math-hands-stage">
            <div class="math-hands-slots${p.a <= 5 ? ' is-single-row' : ''}" id="math-hands-slots" aria-label="Předměty na místě">
              ${slots.join('')}
            </div>
            <div class="math-hands-tray-wrap">
              <span class="math-hands-tray-lbl">${p.solved ? `Hotovo! Zbývá: ${formatCountPhrase(p.answer, p.obj, 'nom')}.` : 'Klepni na obrázek nahoře nebo ho stáhni sem pryč:'}</span>
              <div class="math-hands-tray is-remove-bin${p.solved ? ' is-done' : ''}" id="math-hands-remove-bin" aria-label="Košík pryč">
                ${binItems.join('')}${binPlaceholder}
              </div>
            </div>
          </div>
        `;
        return;
      }

      const totalSlots = p.handsOp === 'add' ? p.answer : p.a;
      const slots = [];
      for (let i = 0; i < totalSlots; i++) {
        if (p.handsOp === 'add' && i === p.a) {
          slots.push('<span class="math-hands-plus-sep" aria-hidden="true">+</span>');
        }
        const isBase = p.handsOp === 'add' && i < p.a;
        const filled = i < p.placedCount;
        const isNext = !p.solved && i === p.placedCount;
        const inner = filled
          ? `<span class="math-hand-slot-pic" aria-hidden="true">${visual}</span>`
          : `<span class="math-hand-slot-plus" aria-hidden="true">${isNext ? '＋' : ''}</span>`;
        slots.push(`
          <button type="button" class="math-hand-slot${filled ? ' is-filled' : ''}${isBase ? ' is-base' : ''}${isNext ? ' is-next' : ''}"
            data-math-hand-slot="${i}"${filled || p.solved ? ' disabled' : ''}
            aria-label="${filled ? `Místo ${i + 1} plné` : `Vložit na místo ${i + 1}`}">
            ${inner}
            <span class="math-hand-slot-num">${i + 1}</span>
          </button>
        `);
      }

      const addedSoFar = p.handsOp === 'add' ? Math.max(0, p.placedCount - p.a) : p.placedCount;
      const remaining = Math.max(0, (p.trayTotal || (totalSlots + 2)) - addedSoFar);
      const trayItems = [];
      for (let j = 0; j < remaining; j++) {
        trayItems.push(`
          <button type="button" class="math-hand-item" data-math-hand-put="1"${p.solved ? ' disabled' : ''}
            aria-label="Přidat 1 kus na místo">
            ${visual}
          </button>
        `);
      }

      const trayLbl = p.solved
        ? `Hotovo! Celkem: ${formatCountPhrase(p.answer, p.obj, 'nom')}.`
        : (p.handsOp === 'add'
          ? 'Klepni nebo přetáhni nahoru a přidej:'
          : 'Klepni nebo přetáhni nahoru na místa:');

      area.innerHTML = `
        <div class="math-hands-stage">
          <div class="math-hands-slots${totalSlots <= 5 ? ' is-single-row' : ''}" id="math-hands-slots" aria-label="Místa pro předměty">
            ${slots.join('')}
          </div>
          <div class="math-hands-tray-wrap">
            <span class="math-hands-tray-lbl">${trayLbl}</span>
            <div class="math-hands-tray" id="math-hands-tray" aria-label="Košík s předměty">
              ${trayItems.join('')}
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (p.level === 'count') {
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 'c', null, visual)}
        </div>
      `;
    } else if (p.op === 'add') {
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 'a', null, visual)}
          <span class="math-group-caption">${p.a}</span>
        </div>
        <span class="math-op-symbol" aria-hidden="true">+</span>
        <div class="math-group-box">
          ${renderCountableItems(p.b, 'b', null, visual)}
          <span class="math-group-caption">${p.b}</span>
        </div>
      `;
    } else {
      // Odčítání: ukážeme celkem „a“ předmětů a posledních „b“ je jemně zesvětlených (ubylo!)
      area.innerHTML = `
        <div class="math-group-box">
          ${renderCountableItems(p.a, 's', p.a - p.b, visual)}
          <span class="math-group-caption">Zbývá z ${p.a} (ubylo ${p.b})</span>
        </div>
      `;
    }
  }

  function renderChoiceVisualHtml(val, obj, mode, level) {
    const n = Number(val) || 0;
    if (mode === 'number' || n <= 0 || n > 10) return '';
    // Do 5 v obrázkových úrovních ukážeme přímo mini-obrázky (např. kočky); nad 5 nebo v Úrovni 3 přehledné 5-tečky
    const useObjects = mode === 'objects' && level !== 'numbers' && n <= 5;
    if (useObjects) {
      const vis = getObjectVisual(obj);
      const pics = [];
      for (let i = 0; i < n; i++) {
        pics.push(`<span class="math-choice-mini-pic" aria-hidden="true">${vis}</span>`);
      }
      return `<span class="math-choice-visual is-objects">${pics.join('')}</span>`;
    }
    // Montessori 5-tečky (max 2 řádky po 5 — jasný CRA mezistupeň!)
    const rows = [];
    let rem = n;
    while (rem > 0) {
      const take = Math.min(5, rem);
      const dots = [];
      for (let d = 0; d < take; d++) dots.push('<span class="math-choice-dot"></span>');
      rows.push(`<span class="math-choice-dots-row">${dots.join('')}</span>`);
      rem -= take;
    }
    return `<span class="math-choice-visual math-choice-dots" aria-hidden="true">${rows.join('')}</span>`;
  }

  function renderSolvedResultVisual(prob) {
    const ms = getMathState();
    if (!prob || (!prob.solved && !prob.pickedRight) || ms.showResultVisual === false) return '';
    if (prob.op === 'hands' || prob.level === 'numbers') return '';
    const n = Number(prob.answer) || 0;
    if (n <= 0 || n > 10) return '';
    const vis = getObjectVisual(prob.obj);
    const pics = [];
    for (let i = 0; i < n; i++) {
      pics.push(`<span class="math-choice-mini-pic" aria-hidden="true">${vis}</span>`);
    }
    return `<span class="math-result-visual-pill" aria-hidden="true">${pics.join('')}</span>`;
  }

  function renderEquation() {
    const eq = document.getElementById('math-equation-row');
    if (!eq || !currentProblem) return;
    const p = currentProblem;
    const revealed = Boolean(p.solved || p.pickedRight);
    const slotCls = `math-answer-slot${revealed ? ' is-solved' : ''}`;
    const slotVal = revealed ? String(p.answer) : '?';
    const resultVis = renderSolvedResultVisual(p);

    if (p.op === 'hands') {
      if (p.handsOp === 'add') {
        if (p.solved) {
          eq.innerHTML = `
            <span>${p.a}</span>
            <span class="math-eq-plus">+</span>
            <span>${p.b}</span>
            <span>=</span>
            <span class="${slotCls}">${p.answer}</span>
          `;
        } else {
          eq.innerHTML = `
            <span class="math-prompt-text">Přidej ještě:</span>
            <span class="${slotCls} is-op-add">+${p.b}</span>
          `;
        }
      } else if (p.handsOp === 'sub') {
        if (p.solved) {
          eq.innerHTML = `
            <span>${p.a}</span>
            <span class="math-eq-minus">−</span>
            <span>${p.b}</span>
            <span>=</span>
            <span class="${slotCls}">${p.answer}</span>
          `;
        } else {
          eq.innerHTML = `
            <span class="math-prompt-text">Dej pryč:</span>
            <span class="${slotCls} is-op-sub">−${p.b}</span>
          `;
        }
      } else {
        eq.innerHTML = `
          <span class="math-prompt-text">Dej na místa:</span>
          <span class="${slotCls}">${p.answer}</span>
        `;
      }
    } else if (p.op === 'count') {
      eq.innerHTML = `
        <span class="math-prompt-text">Kolik jich je?</span>
        <span class="${slotCls}">${slotVal}</span>${resultVis}
      `;
    } else {
      const sign = p.op === 'add' ? '+' : '−';
      eq.innerHTML = `
        <span>${p.a}</span>
        <span>${sign}</span>
        <span>${p.b}</span>
        <span>=</span>
        <span class="${slotCls}">${slotVal}</span>${resultVis}
      `;
    }
  }

  function destroyResultRail() {
    if (resultRailInstance && typeof resultRailInstance.destroy === 'function') {
      resultRailInstance.destroy();
    }
    resultRailInstance = null;
  }

  function shouldTraceResult(prob) {
    const ms = getMathState();
    if (ms.traceResult === false) return false;
    if (!prob || prob.level === 'hands') return false;
    if (!Number.isInteger(prob.answer) || prob.answer < 0 || prob.answer > 9) return false;
    if (!global.KlidnaRailCanvas || typeof global.KlidnaRailCanvas.create !== 'function') return false;
    const box = document.getElementById('math-trace-box');
    const canvas = document.getElementById('math-trace-canvas');
    return Boolean(box && canvas);
  }

  function renderChoices() {
    const grid = document.getElementById('math-choices-grid');
    const traceBox = document.getElementById('math-trace-box');
    if (!grid || !currentProblem) return;
    const p = currentProblem;
    if (p.level === 'hands') {
      grid.classList.add('hidden');
      grid.innerHTML = '';
      if (traceBox) traceBox.classList.add('hidden');
      return;
    }
    if (p.tracingActive || p.tracedDone) {
      grid.classList.add('hidden');
      if (traceBox) {
        traceBox.classList.remove('hidden');
        traceBox.classList.toggle('is-traced-done', Boolean(p.tracedDone));
        const promptEl = document.getElementById('math-trace-prompt');
        if (promptEl) {
          promptEl.textContent = p.tracedDone
            ? `⭐ Skvělé! Číslo ${p.answer} je obtažené:`
            : `✏️ Obtáhni číslo ${p.answer} prstem:`;
        }
        const demoBtn = document.getElementById('btn-math-trace-demo');
        if (demoBtn) demoBtn.classList.toggle('hidden', Boolean(p.tracedDone));
      }
      return;
    }
    if (traceBox) {
      traceBox.classList.add('hidden');
      traceBox.classList.remove('is-traced-done');
    }
    grid.classList.remove('hidden');
    if (grid.dataset) grid.dataset.count = String(p.choices.length);

    const ms = getMathState();
    const visMode = ms.choiceVisual || 'objects';

    grid.innerHTML = p.choices.map((val) => {
      const isWrong = p.wrongChoices.has(val);
      const isRight = p.solved && val === p.answer;
      const disabled = p.solved || isWrong;
      const visHtml = renderChoiceVisualHtml(val, p.obj, visMode, p.level);
      const cls = `math-choice-btn${visHtml ? ' has-visual' : ''}${isWrong ? ' is-faded' : ''}${isRight ? ' is-correct' : ''}`;
      return `<button type="button" class="${cls}" data-math-choice="${val}"${disabled ? ' disabled' : ''}>${visHtml}<span class="math-choice-num">${val}</span></button>`;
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
      const nextIco = global.KlidnaIcons ? global.KlidnaIcons.svg('next') : '▶';
      statusBar.innerHTML = `
        <span>⭐ ${sessionSolved}/${goal} — Správně!</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="next">Další příklad ${nextIco}</button>
      `;
    } else if (p.tracingActive) {
      statusBar.innerHTML = `<span>✏️ Výborně! Teď obtáhni číslo <strong>${p.answer}</strong> prstem.</span>`;
    } else if (p.wrongChoices.size > 0) {
      const tip = p.level === 'numbers'
        ? 'Zkus v klidu jiné číslo.'
        : 'Zkus jiné číslo — můžeš si obrázky spočítat prstem.';
      statusBar.innerHTML = `<span>${tip}</span>`;
    } else {
      let hint = 'Klepni na obrázky pro počítání nahlas, pak vyber číslo.';
      if (p.level === 'hands') {
        if (p.handsOp === 'add') {
          const added = Math.max(0, p.placedCount - p.a);
          hint = `Máš ${p.a} — přidej ještě ${p.b} (${added}/${p.b}).`;
        } else if (p.handsOp === 'sub') {
          const rem = p.removedSlots ? p.removedSlots.size : 0;
          hint = `Máš ${p.a} — dej pryč ${p.b} (${rem}/${p.b}).`;
        } else {
          hint = `Klepni na obrázek dole nebo ho přetáhni na volné místo (${p.placedCount}/${p.a}).`;
        }
      } else if (p.level === 'numbers') {
        hint = 'Vyber správný výsledek.';
      }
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
      opSeg.classList.toggle('hidden', ms.level === 'count' || ms.level === 'hands');
      opSeg.querySelectorAll('[data-math-op]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.mathOp === ms.op ? 'true' : 'false');
      });
    }

    const handsOpSeg = document.getElementById('math-hands-op-seg');
    if (handsOpSeg) {
      handsOpSeg.classList.toggle('hidden', ms.level !== 'hands');
      handsOpSeg.querySelectorAll('[data-math-hands-op]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.mathHandsOp === ms.handsOp ? 'true' : 'false');
      });
    }

    const dotsBtn = document.getElementById('btn-math-dots-toggle');
    if (dotsBtn) {
      dotsBtn.classList.toggle('hidden', ms.level !== 'numbers');
      dotsBtn.setAttribute('aria-pressed', ms.showDotsHint ? 'true' : 'false');
      const dotsLbl = ms.showDotsHint ? 'Tečky: Zap' : 'Tečky: Vyp';
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(dotsBtn, 'bulb', dotsLbl);
      else dotsBtn.textContent = `💡 ${dotsLbl}`;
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

  function completeCurrentProblem(opts) {
    if (!currentProblem || currentProblem.solved) return;
    const o = opts || {};
    currentProblem.solved = true;
    const ms = getMathState();
    const goal = ms.goalCount || 5;
    sessionSolved = Math.min(goal, sessionSolved + 1);
    ms.totalSolved = (ms.totalSolved || 0) + 1;
    global.KlidnaStorage.save();

    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();

    const solvedProb = currentProblem;
    const isSeriesDone = sessionSolved >= goal;
    const inMission = typeof sessionCallback === 'function';
    const cb = isSeriesDone && inMission ? sessionCallback : null;
    if (cb) sessionCallback = null;

    let seriesFinished = false;
    const finishSeriesAfterSpeech = () => {
      if (seriesFinished || !isSeriesDone) return;
      seriesFinished = true;
      if (global.KlidnaReward) {
        global.KlidnaReward.celebrate({
          playChime: false,
          speak: !inMission,
          speakDelayMs: 180
        });
      }
      if (cb) {
        setTimeout(() => cb({ solved: sessionSolved, goal }), 350);
      }
    };

    if (o.immediateSpeak) {
      // V Úrovni 0 okamžitě vyslovíme poslední číslici z cache (0 ms) + navážeme přirozenou větou
      if (global.KlidnaRouter.getCurrent() === 'math' && currentProblem === solvedProb) {
        speakSolvedEquation(solvedProb, finishSeriesAfterSpeech);
      } else {
        finishSeriesAfterSpeech();
      }
      if (global.KlidnaStarGoal) {
        global.KlidnaStarGoal.playProgressSound(sessionSolved, goal);
      } else if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
      }
    } else {
      if (global.KlidnaStarGoal) {
        global.KlidnaStarGoal.playProgressSound(sessionSolved, goal);
      } else if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
      }
      setTimeout(() => {
        if (global.KlidnaRouter.getCurrent() === 'math' && currentProblem === solvedProb) {
          if (o.afterTrace && global.KlidnaAudio && typeof global.KlidnaAudio.speakSequence === 'function') {
            const parts = buildSolvedSpeechParts(solvedProb);
            const tail = parts.length > 1 ? parts.slice(1) : parts;
            global.KlidnaAudio.speakSequence(tail, { pauseMs: 140, onDone: finishSeriesAfterSpeech });
          } else {
            speakSolvedEquation(solvedProb, finishSeriesAfterSpeech);
          }
        } else {
          finishSeriesAfterSpeech();
        }
      }, o.afterTrace ? 160 : 260);
    }
  }

  function handleHandsPlaceOne() {
    if (!currentProblem || currentProblem.level !== 'hands' || currentProblem.solved) return false;
    if (currentProblem.handsOp === 'sub') return false;
    const targetTotal = currentProblem.handsOp === 'add' ? currentProblem.answer : currentProblem.a;
    if (currentProblem.placedCount >= targetTotal) return false;
    currentProblem.placedCount += 1;
    if (currentProblem.placedCount >= targetTotal) {
      completeCurrentProblem({ immediateSpeak: true });
    } else {
      renderVisualArea();
      renderStarBarAndStatus();
      speakNumber(currentProblem.placedCount);
    }
    return true;
  }

  function handleHandsRemoveOne(slotIdx) {
    if (!currentProblem || currentProblem.level !== 'hands' || currentProblem.handsOp !== 'sub' || currentProblem.solved) return false;
    if (!currentProblem.removedSlots) currentProblem.removedSlots = new Set();
    if (currentProblem.removedSlots.size >= currentProblem.b) return false;

    let idx = Number(slotIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= currentProblem.a || currentProblem.removedSlots.has(idx)) {
      idx = -1;
      for (let i = currentProblem.a - 1; i >= 0; i--) {
        if (!currentProblem.removedSlots.has(i)) { idx = i; break; }
      }
    }
    if (idx < 0) return false;

    currentProblem.removedSlots.add(idx);
    if (currentProblem.removedSlots.size >= currentProblem.b) {
      completeCurrentProblem({ immediateSpeak: true });
    } else {
      renderVisualArea();
      renderStarBarAndStatus();
      speakNumber(currentProblem.removedSlots.size);
    }
    return true;
  }

  function openResultTracing(prob) {
    if (!prob || prob.solved || prob.tracingActive) return;
    prob.pickedRight = true;
    prob.tracingActive = true;
    prob.tracedDone = false;

    if (global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      speakNumber(prob.answer);
    }

    renderEquation();
    renderChoices();
    renderStarBarAndStatus();

    destroyResultRail();
    const canvas = document.getElementById('math-trace-canvas');
    if (canvas && global.KlidnaRailCanvas && typeof global.KlidnaRailCanvas.create === 'function') {
      const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
      const penColor = (st.tracing && st.tracing.penColor) ? st.tracing.penColor : '#3c5a6e';
      const endGoalCue = !(st.tracing && st.tracing.endGoalCue === false);
      const targetProb = prob;
      resultRailInstance = global.KlidnaRailCanvas.create(canvas, {
        char: String(prob.answer),
        width: 280,
        height: 210,
        penColor,
        endGoalCue,
        onComplete: () => {
          if (currentProblem === targetProb && targetProb.tracingActive && !targetProb.solved) {
            finishTraceAndComplete();
          }
        }
      });
    }
  }

  function finishTraceAndComplete() {
    if (!currentProblem || currentProblem.solved) return;
    currentProblem.tracingActive = false;
    currentProblem.tracedDone = true;
    completeCurrentProblem({ afterTrace: true });
  }

  function triggerWrongFeedback(val) {
    if (global.KlidnaAudio) {
      if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
      else global.KlidnaAudio.playSoftTap();
    }
    const grid = document.getElementById('math-choices-grid');
    if (grid && typeof grid.querySelector === 'function') {
      const wrongBtn = grid.querySelector(`[data-math-choice="${val}"]`);
      if (wrongBtn && wrongBtn.classList) {
        wrongBtn.classList.remove('is-gentle-nope');
        wrongBtn.classList.add('is-gentle-nope');
        setTimeout(() => {
          try { wrongBtn.classList.remove('is-gentle-nope'); } catch (_e) { /* ignore */ }
        }, 320);
      }
    }
    const guideTarget = (currentProblem && currentProblem.level === 'numbers')
      ? document.getElementById('math-equation-row')
      : document.getElementById('math-visual-area');
    if (guideTarget && guideTarget.classList) {
      if (guideHighlightTimer) clearTimeout(guideHighlightTimer);
      guideTarget.classList.remove('is-guide-highlight');
      guideTarget.classList.add('is-guide-highlight');
      guideHighlightTimer = setTimeout(() => {
        guideHighlightTimer = null;
        try { guideTarget.classList.remove('is-guide-highlight'); } catch (_e) { /* ignore */ }
      }, 1500);
    }
    // Po 2. omylu u téhož příkladu klidná motivující pobídka hlasem (bez slova „špatně“)
    if (currentProblem && currentProblem.wrongChoices.size === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      const prompt = currentProblem.level === 'numbers'
        ? 'Zkus v klidu jiné číslo.'
        : 'Zkus si obrázky spočítat prstem.';
      global.KlidnaAudio.speak(prompt, { kind: 'sentence', rate: 0.94 });
    }
  }

  function handleChoiceTap(val) {
    if (!currentProblem || currentProblem.solved || currentProblem.tracingActive) return;
    if (currentProblem.wrongChoices.has(val)) return;

    if (val !== currentProblem.answer) {
      // Klidná PAS zpětná vazba: teplý dřevěný ťuk + 1× jemné zavrtění + pulz obrázků nahoře (0 červených X)
      currentProblem.wrongChoices.add(val);
      renderChoices();
      renderStarBarAndStatus();
      triggerWrongFeedback(val);
      return;
    }

    if (shouldTraceResult(currentProblem)) {
      openResultTracing(currentProblem);
      return;
    }

    completeCurrentProblem();
  }

  function startNewProblem(shouldSpeak) {
    destroyResultRail();
    generateProblem();
    renderAll();
    if (shouldSpeak) speakProblemPrompt(currentProblem);
  }

  /* Architektonický háček pro Etapu 3.5 (Denní plán úkolů / TEACCH Mise) */
  function startSession(opts) {
    const cfg = opts || {};
    const ms = getMathState();
    if (['hands', 'count', 'visual', 'numbers'].includes(cfg.level)) ms.level = cfg.level;
    if (['fill', 'add', 'sub'].includes(cfg.handsOp)) ms.handsOp = cfg.handsOp;
    if ([5, 10, 20].includes(Number(cfg.range))) ms.range = Number(cfg.range);
    if (['add', 'sub', 'mix'].includes(cfg.op)) ms.op = cfg.op;
    if ([3, 5, 10].includes(Number(cfg.goalCount))) ms.goalCount = Number(cfg.goalCount);
    if ([2, 3, 4].includes(Number(cfg.choiceCount))) ms.choiceCount = Number(cfg.choiceCount);
    if (['objects', 'dots', 'number'].includes(cfg.choiceVisual)) ms.choiceVisual = cfg.choiceVisual;
    if (typeof cfg.traceResult === 'boolean') ms.traceResult = cfg.traceResult;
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

    const handsOpSeg = document.getElementById('math-hands-op-seg');
    if (handsOpSeg) {
      handsOpSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-hands-op]') : null;
        if (!btn) return;
        const ms = getMathState();
        ms.handsOp = btn.dataset.mathHandsOp;
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(true);
      });
    }

    const visualArea = document.getElementById('math-visual-area');
    if (visualArea) {
      visualArea.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        if (currentProblem && currentProblem.level === 'hands') {
          if (currentProblem.handsOp === 'sub') {
            const remBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-hand-remove]') : null;
            if (remBtn && !remBtn.disabled) {
              handleHandsRemoveOne(Number(remBtn.dataset.mathHandRemove));
            }
            return;
          }
          const putBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-hand-put], [data-math-hand-slot]') : null;
          if (putBtn && !putBtn.disabled) {
            handleHandsPlaceOne();
          }
          return;
        }
        const itemBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-item]') : null;
        if (!itemBtn || itemBtn.disabled) return;
        handleCountItemTap(itemBtn.dataset.mathItem);
      });

      // Přetahování v Úrovni 0 (CRA 1:1 — zdola nahoru pro Na místa / + Přidej, shora dolů pro − Dej pryč)
      if (global.KlidnaDrag) {
        global.KlidnaDrag.attach(visualArea, {
          selector: '.math-hand-item[data-math-hand-put]',
          holdMs: 0,
          dropPadding: 34,
          canDrag: (btn) => !btn.disabled && currentProblem && currentProblem.level === 'hands' && currentProblem.handsOp !== 'sub' && !currentProblem.solved,
          getDropTarget: () => document.getElementById('math-hands-slots'),
          onDrop: () => {
            handleHandsPlaceOne();
          }
        });
        global.KlidnaDrag.attach(visualArea, {
          selector: '.math-hand-slot[data-math-hand-remove]',
          holdMs: 0,
          dropPadding: 34,
          canDrag: (btn) => !btn.disabled && currentProblem && currentProblem.level === 'hands' && currentProblem.handsOp === 'sub' && !currentProblem.solved,
          getDropTarget: () => document.getElementById('math-hands-remove-bin'),
          onDrop: (btn) => {
            if (!btn || btn.disabled) return;
            handleHandsRemoveOne(Number(btn.dataset.mathHandRemove));
          }
        });
      }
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

    const demoBtn = document.getElementById('btn-math-trace-demo');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        if (resultRailInstance && typeof resultRailInstance.playDemo === 'function') {
          resultRailInstance.playDemo();
        }
      });
    }
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('math', {
      title: 'Nastavení: Matematika',
      subtitle: 'Změny se hned projeví v příkladu vedle šuplíku.',
      getItems: () => {
        const ms = getMathState();
        const effRange = getEffectiveRange(ms);
        const curChoices = getChoiceCount(ms);
        const curChoiceVis = ms.choiceVisual || 'objects';
        const curResVis = ms.showResultVisual !== false;
        const curTraceRes = ms.traceResult !== false;
        const curGoal = [3, 5, 10].includes(Number(ms.goalCount)) ? Number(ms.goalCount) : 5;
        const curPhotos = ms.useCustomPhotos !== false;
        const curDots = ms.showDotsHint !== false;

        return [
          {
            id: 'math-trace-result',
            type: 'segmented',
            label: '✏️ Obtáhnout výsledek prstem (0–9)',
            hint: 'Po výběru správného výsledku se dole otevře kolejnicové obtahování číslice. Pro čísla 10–20 pokračuje rovnou dál.',
            visible: () => getMathState().level !== 'hands',
            getValue: () => String(curTraceRes),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.traceResult = val === 'true';
              global.KlidnaStorage.save();
              if (!st.traceResult && currentProblem && currentProblem.tracingActive) {
                destroyResultRail();
                currentProblem.tracingActive = false;
                currentProblem.tracedDone = false;
                completeCurrentProblem({ afterTrace: true });
              }
            }
          },
          {
            id: 'math-choice-visual',
            type: 'segmented',
            label: '🎨 Tlačítka odpovědí (schůdky k číslům)',
            hint: 'Začni obrázky + číslem, pak uber na tečky (mezistupeň) a nakonec jen číslo. Nad 5 se automaticky použijí přehledné 5-tečky.',
            visible: () => getMathState().level !== 'hands',
            getValue: () => curChoiceVis,
            options: [
              { value: 'objects', label: '🐱+3 Obrázky' },
              { value: 'dots', label: '•••+3 Tečky' },
              { value: 'number', label: '3 Jen číslo' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.choiceVisual = val;
              global.KlidnaStorage.save();
              renderChoices();
            }
          },
          {
            id: 'math-result-visual',
            type: 'segmented',
            label: '✨ Ukázat po splnění obrázek výsledku',
            hint: 'Vedle výsledku rovnice (2 + 1 = 3) rozsvítí všechny obrázky pohromadě.',
            visible: () => getMathState().level === 'count' || getMathState().level === 'visual',
            getValue: () => String(curResVis),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.showResultVisual = val === 'true';
              global.KlidnaStorage.save();
              renderEquation();
            }
          },
          {
            id: 'math-range',
            type: 'segmented',
            label: '🔢 Rozsah čísel',
            hint: 'Pro začátek doporučujeme do 5. Rozsah do 20 je pro Úroveň 3 (Čísla).',
            getValue: () => String(effRange),
            options: [
              { value: '5', label: 'do 5' },
              { value: '10', label: 'do 10' },
              { value: '20', label: 'do 20', hidden: ms.level !== 'numbers' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.range = Number(val) || 5;
              global.KlidnaStorage.save();
              startNewProblem(false);
            }
          },
          {
            id: 'math-choices',
            type: 'segmented',
            label: '🎯 Počet možností v odpovědích',
            hint: 'Méně karet znamená menší stres a snažší soustředění.',
            visible: () => getMathState().level !== 'hands',
            getValue: () => String(curChoices),
            options: [
              { value: '2', label: '2 možnosti' },
              { value: '3', label: '3 možnosti' },
              { value: '4', label: '4 možnosti' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.choiceCount = Number(val) || 4;
              global.KlidnaStorage.save();
              startNewProblem(false);
            }
          },
          {
            id: 'math-goal',
            type: 'segmented',
            label: '⭐ Délka lekce (počet příkladů)',
            hint: 'Kolik příkladů zbývá do klidné pochvaly (přesýpací hvězdičky).',
            getValue: () => String(curGoal),
            options: [
              { value: '3', label: '3 příklady' },
              { value: '5', label: '5 příkladů' },
              { value: '10', label: '10 příkladů' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.goalCount = Number(val) || 5;
              sessionSolved = Math.min(sessionSolved, st.goalCount);
              global.KlidnaStorage.save();
              renderStarBarAndStatus();
            }
          },
          {
            id: 'math-custom-photos',
            type: 'segmented',
            label: '📷 Vlastní fotky v Úrovni 0–2',
            hint: 'Počítat vlastní vyfocené hračky nebo ovoce z CardStudia je pro mozek snazší.',
            visible: () => getMathState().level !== 'numbers',
            getValue: () => String(curPhotos),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Jen kresby' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.useCustomPhotos = val === 'true';
              global.KlidnaStorage.save();
              startNewProblem(false);
            }
          },
          {
            id: 'math-dots-hint',
            type: 'segmented',
            label: '💡 Pomocné tečky v Úrovni 3 (Fading)',
            hint: 'Opěrná kolečka k číslům — až dítě počítá z hlavy, jedním klikem je vypnete.',
            visible: () => getMathState().level === 'numbers',
            getValue: () => String(curDots),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.showDotsHint = val === 'true';
              global.KlidnaStorage.save();
              renderControlsUI();
              renderVisualArea();
            }
          }
        ];
      }
    });
  }

  function init() {
    bindEvents();
    registerModuleDrawer();
    global.KlidnaRouter.register('math', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) titleEl.textContent = `➕ ${global.KlidnaI18n.t('modMathTitle')}`;
        if (!currentProblem) startNewProblem(false);
        else renderAll();
        prewarmMathNumbers();
        if (global.KlidnaNudge) {
          global.KlidnaNudge.arm({
            module: 'math',
            getPrompt: () => 'spočítáme ještě tenhle příklad?',
            highlightSelector: '#math-equation-row .math-answer-slot'
          });
        }
      },
      onLeave: () => {
        destroyResultRail();
        if (guideHighlightTimer) {
          clearTimeout(guideHighlightTimer);
          guideHighlightTimer = null;
        }
        if (global.KlidnaAudio) global.KlidnaAudio.stopAll();
      }
    });
  }

  global.KlidnaMathModule = {
    init,
    startSession,
    startNewProblem,
    handleHandsPlaceOne,
    handleHandsRemoveOne,
    handleChoiceTap,
    formatCountPhrase,
    buildSolvedSpeechParts,
    renderChoiceVisualHtml,
    getResultRail: () => resultRailInstance,
    getCurrentProblem: () => currentProblem
  };
})(window);
