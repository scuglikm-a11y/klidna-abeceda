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
        handsOp: 'fill',
        range: 5,
        op: 'add',
        goalCount: 5,
        showDotsHint: true,
        totalSolved: 0
      };
    }
    if (!['hands', 'count', 'visual', 'numbers'].includes(st.math.level)) st.math.level = 'visual';
    if (!['fill', 'add', 'sub'].includes(st.math.handsOp)) st.math.handsOp = 'fill';
    if (![5, 10, 20].includes(Number(st.math.range))) st.math.range = 5;
    if (!['add', 'sub', 'mix'].includes(st.math.op)) st.math.op = 'add';
    if (![3, 5, 10].includes(Number(st.math.goalCount))) st.math.goalCount = 5;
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
    if (prob.op === 'hands') {
      const nomPhrase = formatCountPhrase(prob.answer, prob.obj, 'nom');
      if (prob.handsOp === 'add') {
        text = `${capitalize(ansWord)}! Celkem ${verb} ${nomPhrase}.`;
      } else if (prob.handsOp === 'sub') {
        const remVerb = (prob.answer >= 2 && prob.answer <= 4) ? 'Zbývají' : 'Zbývá';
        const stepWord = capitalize(numToWord(prob.b));
        text = prob.answer === 0
          ? `${stepWord}! Nezbývá nic, nula.`
          : `${stepWord}! ${remVerb} ${nomPhrase}.`;
      } else {
        text = `${capitalize(ansWord)}! Celkem ${verb} ${nomPhrase}.`;
      }
    } else if (prob.op === 'count') {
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

  function renderEquation() {
    const eq = document.getElementById('math-equation-row');
    if (!eq || !currentProblem) return;
    const p = currentProblem;
    const slotCls = `math-answer-slot${p.solved ? ' is-solved' : ''}`;
    const slotVal = p.solved ? String(p.answer) : '?';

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
    if (p.level === 'hands') {
      grid.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }
    grid.classList.remove('hidden');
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
      const nextIco = global.KlidnaIcons ? global.KlidnaIcons.svg('next') : '▶';
      statusBar.innerHTML = `
        <span>⭐ ${sessionSolved}/${goal} — Správně!</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="next">Další příklad ${nextIco}</button>
      `;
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
    if (o.immediateSpeak) {
      // V Úrovni 0 okamžitě vyslovíme poslední číslici + výsledek (0 prodlevy v rytmu počítání!)
      if (global.KlidnaRouter.getCurrent() === 'math' && currentProblem === solvedProb) {
        speakSolvedEquation(solvedProb);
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
          speakSolvedEquation(solvedProb);
        }
      }, 320);
    }

    if (sessionSolved >= goal && global.KlidnaReward) {
      const inMission = typeof sessionCallback === 'function';
      global.KlidnaReward.celebrate({
        playChime: false,
        speak: !inMission,
        speakDelayMs: 1250
      });
    }

    if (sessionSolved >= goal && typeof sessionCallback === 'function') {
      const cb = sessionCallback;
      sessionCallback = null;
      setTimeout(() => cb({ solved: sessionSolved, goal }), 1500);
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

    completeCurrentProblem();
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
    if (['hands', 'count', 'visual', 'numbers'].includes(cfg.level)) ms.level = cfg.level;
    if (['fill', 'add', 'sub'].includes(cfg.handsOp)) ms.handsOp = cfg.handsOp;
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
        if (global.KlidnaNudge) {
          global.KlidnaNudge.arm({
            module: 'math',
            getPrompt: () => 'spočítáme ještě tenhle příklad?',
            highlightSelector: '#math-equation-row .math-answer-slot'
          });
        }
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
    handleHandsPlaceOne,
    handleHandsRemoveOne,
    formatCountPhrase,
    getCurrentProblem: () => currentProblem
  };
})(window);
