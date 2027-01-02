/* ==========================================================================
   MODUL: Jednoduchá matematika (+ a -) — Etapa 5.22 (5 didaktických úrovní)
   - 5 postupných úrovní nahoře:
     1) 1 Čísla: Poznej číslo (obtah -> obrázky -> = -> karta) + podrežim Na místa (1:1)
     2) 2 Obrázky: sčítání a odčítání v Montessori 5-rámečku (+ / − / = + volitelný obtah)
     3) 3 Korálky: 2patrová Sčítací deska zleva doprava (+ Volný rozklad Rekenrek)
     4) 4 Dráha: živá číselná dráha s jezdcem (pomalé i rychlé přetahování)
     5) 5 Z hlavy: čistá rovnice + 2stupňová záchranná síť 💡 Pomoc (Kostky -> Korálky/Dráha)
   - Bezchybové učení pro PAS (0 červených křížků, 0 časovačů, 0 px posun!)
   - Sdílené TEACCH přesýpací hvězdičky (KlidnaStarGoal) + API startSession().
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
  let lineMilestoneTimer = null;
  let resultPulseTimer = null;
  let lastHoverPulseAt = 0;
  let resetActiveDrags = null;
  let customBarOpen = false;
  let customDraft = { a: 4, op: 'add', b: 2 };

  function clearLineMilestoneTimer() {
    if (lineMilestoneTimer) {
      clearTimeout(lineMilestoneTimer);
      lineMilestoneTimer = null;
    }
  }

  function clearResultPulseTimer() {
    if (resultPulseTimer) {
      clearTimeout(resultPulseTimer);
      resultPulseTimer = null;
    }
  }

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
        traceDepth: 'full',
        useCustomPhotos: true,
        showDotsHint: true,
        numbersHintMode: 'peek',
        mentalFallback: 'beads',
        visualMode: 'objects',
        mathHints: true,
        lineTwoStep: true,
        cardLockMode: 'after',
        lineShowArcs: true,
        lineShowDots: true,
        lineAutoCheck: false,
        beadsMode: 'problem',
        beadsAutoCheck: false,
        totalSolved: 0
      };
    }
    if (!['hands', 'count', 'visual', 'numbers'].includes(st.math.level)) st.math.level = 'visual';
    if (!['fill', 'add', 'sub'].includes(st.math.handsOp)) st.math.handsOp = 'fill';
    if (![5, 10, 20].includes(Number(st.math.range))) st.math.range = 5;
    if (!['add', 'sub', 'mix'].includes(st.math.op)) st.math.op = 'add';
    const gc = Math.round(Number(st.math.goalCount));
    st.math.goalCount = (Number.isFinite(gc) && gc >= 1 && gc <= 20) ? gc : 5;
    if (!['objects', 'dots', 'number'].includes(st.math.choiceVisual)) st.math.choiceVisual = 'objects';
    if (typeof st.math.showResultVisual !== 'boolean') st.math.showResultVisual = true;
    if (typeof st.math.traceResult !== 'boolean') st.math.traceResult = true;
    if (!['full', 'result', 'off'].includes(st.math.traceDepth)) {
      st.math.traceDepth = st.math.traceResult === false ? 'off' : 'full';
    }
    if (typeof st.math.useCustomPhotos !== 'boolean') st.math.useCustomPhotos = true;
    if (typeof st.math.showDotsHint !== 'boolean') st.math.showDotsHint = true;
    if (!['peek', 'always', 'off'].includes(st.math.numbersHintMode)) {
      st.math.numbersHintMode = st.math.showDotsHint ? 'peek' : 'off';
    }
    if (!['beads', 'line', 'dice', 'off'].includes(st.math.mentalFallback)) {
      st.math.mentalFallback = st.math.numbersHintMode === 'off' ? 'off' : 'beads';
    }
    if (!['objects', 'line', 'beads', 'numbers'].includes(st.math.visualMode)) st.math.visualMode = 'objects';
    if (st.math.level === 'numbers') {
      st.math.level = 'visual';
      if (st.math.visualMode === 'objects') st.math.visualMode = 'numbers';
    }
    if (typeof st.math.mathHints !== 'boolean') st.math.mathHints = true;
    if (typeof st.math.lineTwoStep !== 'boolean') st.math.lineTwoStep = true;
    if (!['after', 'always', 'off'].includes(st.math.cardLockMode)) st.math.cardLockMode = 'after';
    if (typeof st.math.lineShowArcs !== 'boolean') st.math.lineShowArcs = true;
    if (typeof st.math.lineShowDots !== 'boolean') st.math.lineShowDots = true;
    if (typeof st.math.lineAutoCheck !== 'boolean') st.math.lineAutoCheck = (st.math.cardLockMode === 'off');
    if (!['problem', 'explore'].includes(st.math.beadsMode)) st.math.beadsMode = 'problem';
    if (typeof st.math.beadsAutoCheck !== 'boolean') st.math.beadsAutoCheck = (st.math.cardLockMode === 'off');
    return st.math;
  }

  function getTraceDepth(ms) {
    const st = ms || getMathState();
    if (['full', 'result', 'off'].includes(st.traceDepth)) return st.traceDepth;
    return st.traceResult === false ? 'off' : 'full';
  }

  function getMentalFallback(ms) {
    const st = ms || getMathState();
    if (st.numbersHintMode === 'off' && st.mentalFallback === undefined) return 'off';
    return ['beads', 'line', 'dice', 'off'].includes(st.mentalFallback) ? st.mentalFallback : 'beads';
  }

  function getActiveTier(ms) {
    const st = ms || getMathState();
    if (st.level === 'count' || st.level === 'hands') return '1';
    if (st.level === 'numbers' || st.visualMode === 'numbers') return '5';
    if (st.visualMode === 'beads') return '3';
    if (st.visualMode === 'line') return '4';
    return '2';
  }

  function applyMathTier(ms, tier, tier1Sub) {
    const t = String(tier || '2');
    if (t === '1') {
      ms.level = tier1Sub === 'hands' ? 'hands' : (tier1Sub === 'count' ? 'count' : (ms.level === 'hands' ? 'hands' : 'count'));
      return;
    }
    ms.level = 'visual';
    if (t === '3') ms.visualMode = 'beads';
    else if (t === '4') ms.visualMode = 'line';
    else if (t === '5') ms.visualMode = 'numbers';
    else ms.visualMode = 'objects';
  }

  function isMentalHelperActive(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    if (!p || !isNumbersOnlyMode(st, p) || p.mentalHintLevel !== 2) return false;
    const fb = getMentalFallback(st);
    return fb === 'beads' || fb === 'line';
  }

  function isMentalBeadsActive(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    return Boolean(p && isNumbersOnlyMode(st, p) && p.mentalHintLevel === 2 && getMentalFallback(st) === 'beads');
  }

  function isMentalLineActive(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    return Boolean(p && isNumbersOnlyMode(st, p) && p.mentalHintLevel === 2 && getMentalFallback(st) === 'line');
  }

  function isBeadsInteractive(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    return isBeadsActive(st, p) || isMentalBeadsActive(st, p);
  }

  function isLineInteractive(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    return isNumberLineActive(st, p) || isMentalLineActive(st, p);
  }

  function isHintsEnabled(ms) {
    const st = ms || getMathState();
    return st.mathHints !== false;
  }

  function isNumbersOnlyMode(ms, prob) {
    const st = ms || getMathState();
    const lvl = prob ? prob.level : st.level;
    return (lvl === 'numbers' && st.visualMode === 'objects')
      || ((lvl === 'visual' || lvl === 'numbers') && st.visualMode === 'numbers');
  }

  function isPictureOpMode(ms, prob) {
    const st = ms || getMathState();
    const lvl = prob ? prob.level : st.level;
    return lvl === 'visual' && st.visualMode === 'objects';
  }

  function getCardLockMode(ms) {
    const st = ms || getMathState();
    return ['after', 'always', 'off'].includes(st.cardLockMode) ? st.cardLockMode : 'after';
  }

  function getNumbersHintMode(ms) {
    const st = ms || getMathState();
    if (getMentalFallback(st) === 'off') return 'off';
    if (['peek', 'always', 'off'].includes(st.numbersHintMode)) return st.numbersHintMode;
    return st.showDotsHint === false ? 'off' : 'peek';
  }

  function shouldUseCards(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    if (!p || p.level === 'hands') return false;
    if (isBeadsExplore(st, p)) return false;
    const mode = getCardLockMode(st);
    if (isNumberLineActive(st, p)) {
      return mode !== 'off';
    }
    if (isBeadsActive(st, p)) {
      return mode !== 'off';
    }
    return true;
  }

  function isChoiceLocked(ms, prob) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    if (!p || p.solved || p.pickedRight || p.readyForChoice) return false;
    if (p.level === 'hands' || isNumbersOnlyMode(st, p)) return false;
    if (isBeadsExplore(st, p)) return false;
    if (p.level === 'count') {
      return getCardLockMode(st) === 'after';
    }
    if (getCardLockMode(st) !== 'after') return false;
    return isPictureOpMode(st, p) || isNumberLineActive(st, p) || isBeadsActive(st, p);
  }

  function isPictureTwoStepEligible(ms, prob) {
    const st = ms || getMathState();
    if (st.lineTwoStep === false || !prob) return false;
    return (prob.op === 'add' || prob.op === 'sub') && Number(prob.a) > 0;
  }

  function ensureProblemPictureState(prob, forceReset) {
    if (!prob) return;
    const ms = getMathState();
    const twoStepOk = isPictureTwoStepEligible(ms, prob);
    if (!(prob.picRemoved instanceof Set)) prob.picRemoved = new Set();
    if (prob.solved || prob.pickedRight) {
      prob.picStage = 'op';
      return;
    }
    if (forceReset || !prob.picStage) {
      prob.picStage = twoStepOk ? 'build' : 'op';
      prob.countedOrder = new Map();
      prob.picRemoved = new Set();
      prob.picGateClicks = 0;
      prob.picGateNudge = false;
      prob.readyForChoice = false;
    } else if (!twoStepOk && (prob.picStage === 'build' || prob.picStage === 'gate')) {
      prob.picStage = 'op';
      prob.picGateNudge = false;
    }
  }

  function isLineTwoStepEligible(ms, prob) {
    const st = ms || getMathState();
    if (st.lineTwoStep === false || !prob) return false;
    if (isMentalLineActive(st, prob)) return false;
    if (prob.op !== 'add' && prob.op !== 'sub') return false;
    return prob.lineMin === 0 && Number(prob.a) > 0;
  }

  function isNumberLineActive(ms, prob) {
    const st = ms || getMathState();
    const lvl = prob ? prob.level : st.level;
    return (lvl === 'visual' || lvl === 'numbers') && st.visualMode === 'line';
  }

  function isBeadsActive(ms, prob) {
    const st = ms || getMathState();
    const lvl = prob ? prob.level : st.level;
    return (lvl === 'visual' || lvl === 'numbers') && st.visualMode === 'beads';
  }

  function isBeadsExplore(ms, prob) {
    const st = ms || getMathState();
    return isBeadsActive(st, prob) && st.beadsMode === 'explore';
  }

  function getBeadsConfig(effRange) {
    const r = Number(effRange) || 5;
    if (r <= 5) return { rows: 1, perRow: 5, total: 5 };
    if (r <= 10) return { rows: 1, perRow: 10, total: 10 };
    return { rows: 2, perRow: 10, total: 20 };
  }

  function distributeBeadsToRows(val, cfg) {
    const clamped = Math.max(0, Math.min(cfg.total, Math.round(Number(val) || 0)));
    const arr = [];
    let rem = clamped;
    for (let r = 0; r < cfg.rows; r++) {
      const take = Math.min(cfg.perRow, rem);
      arr.push(take);
      rem -= take;
    }
    return arr;
  }

  function getBeadsLeftTotal(prob) {
    if (!prob || !Array.isArray(prob.beadsLeft)) return 0;
    return prob.beadsLeft.reduce((acc, n) => acc + (Number(n) || 0), 0);
  }

  function isBeadsTwoStepEligible(ms, prob) {
    const st = ms || getMathState();
    if (st.lineTwoStep === false || st.beadsMode === 'explore' || !prob) return false;
    if (isMentalBeadsActive(st, prob)) return false;
    return (prob.op === 'add' || prob.op === 'sub') && Number(prob.a) > 0;
  }

  function ensureProblemBeadsState(prob, forceReset) {
    if (!prob) return null;
    const ms = getMathState();
    const cfg = getBeadsConfig(getEffectiveRange(ms));
    const isMental = isMentalBeadsActive(ms, prob);
    const twoStepOk = isBeadsTwoStepEligible(ms, prob);
    const expectedMode = isMental ? 'mental-helper' : ms.beadsMode;
    const needInit = forceReset
      || !Array.isArray(prob.beadsLeft)
      || prob.beadsLeft.length !== cfg.rows
      || prob.beadsPerRow !== cfg.perRow
      || prob.beadsInitMode !== expectedMode
      || !prob.beadsStage;
    if (needInit) {
      let initVal = prob.a;
      let initStage = 'op';
      if (!isMental && ms.beadsMode === 'explore') {
        initVal = cfg.total === 5 ? 3 : (cfg.total === 10 ? 5 : 10);
        initStage = 'op';
      } else if (prob.solved || prob.pickedRight) {
        initVal = prob.answer;
        initStage = 'op';
      } else if (twoStepOk) {
        initVal = 0;
        initStage = 'build';
      }
      prob.beadsPerRow = cfg.perRow;
      prob.beadsTotal = cfg.total;
      prob.beadsLeft = distributeBeadsToRows(initVal, cfg);
      prob.beadsInitMode = expectedMode;
      prob.beadsStage = initStage;
      prob.beadsGateClicks = 0;
      prob.beadsGateNudge = false;
      prob.beadsMoved = false;
      prob.beadsWrongCount = 0;
      prob.beadsNudgeDir = 0;
    } else if (!twoStepOk && (prob.beadsStage === 'build' || prob.beadsStage === 'gate')) {
      prob.beadsStage = 'op';
      prob.beadsLeft = distributeBeadsToRows(prob.solved ? prob.answer : prob.a, cfg);
      prob.beadsGateNudge = false;
      prob.beadsMoved = false;
      prob.beadsWrongCount = 0;
      prob.beadsNudgeDir = 0;
    }
    return cfg;
  }

  function computeNumberLineRange(prob, effRange) {
    const a = prob ? Number(prob.a) || 0 : 0;
    const ans = prob ? Number(prob.answer) || 0 : 0;
    const lo = Math.min(a, ans);
    const hi = Math.max(a, ans);
    const r = Number(effRange) || 5;

    if (r <= 5 && hi <= 5) return { min: 0, max: 5 };
    if (r <= 10 && hi <= 10) return { min: 0, max: 10 };

    // Rozsah do 20: chytré 11bodové okno kolem příkladu (vždy velké dotykové zastávky >= 48 px!)
    if (hi - lo > 10) {
      return { min: Math.max(0, lo), max: Math.min(20, hi) };
    }
    if (hi <= 10) return { min: 0, max: 10 };
    if (lo >= 10) return { min: 10, max: 20 };

    const mid = Math.floor((lo + hi) / 2);
    let min = Math.max(0, Math.min(10, mid - 5));
    if (lo < min) min = Math.max(0, lo);
    if (hi > min + 10) min = Math.min(10, hi - 10);
    return { min, max: min + 10 };
  }

  function ensureProblemLineState(prob, forceReset) {
    if (!prob) return null;
    const ms = getMathState();
    const bounds = computeNumberLineRange(prob, getEffectiveRange(ms));
    const boundsChanged = typeof prob.lineMin !== 'number' || typeof prob.lineMax !== 'number'
      || prob.a < prob.lineMin || prob.a > prob.lineMax
      || prob.answer < prob.lineMin || prob.answer > prob.lineMax;
    if (boundsChanged || forceReset) {
      prob.lineMin = bounds.min;
      prob.lineMax = bounds.max;
    }
    const twoStepOk = isLineTwoStepEligible(ms, prob);
    if (prob.solved || prob.pickedRight) {
      prob.lineStage = 'op';
    } else if (forceReset || !prob.lineStage) {
      prob.lineStage = twoStepOk ? 'build' : 'op';
      prob.linePos = twoStepOk ? 0 : prob.a;
      prob.lineFacingLeft = twoStepOk ? false : (prob.op === 'sub');
      prob.lineMoved = false;
      prob.lineWrongCount = 0;
      prob.lineNudgeDir = 0;
    } else if (!twoStepOk && (prob.lineStage === 'build' || prob.lineStage === 'gate')) {
      prob.lineStage = 'op';
      prob.linePos = prob.a;
      prob.lineFacingLeft = prob.op === 'sub';
      prob.lineMoved = false;
      prob.lineNudgeDir = 0;
      prob.lineGateNudge = false;
    }
    if (typeof prob.linePos !== 'number' || prob.linePos < prob.lineMin || prob.linePos > prob.lineMax) {
      prob.linePos = prob.solved ? prob.answer : (prob.lineStage === 'build' ? 0 : prob.a);
    }
    if (typeof prob.lineFacingLeft !== 'boolean') {
      prob.lineFacingLeft = prob.lineStage === 'build' ? false : (prob.op === 'sub');
    }
    if (typeof prob.lineMoved !== 'boolean') prob.lineMoved = false;
    if (typeof prob.lineWrongCount !== 'number') prob.lineWrongCount = 0;
    if (typeof prob.lineNudgeDir !== 'number') prob.lineNudgeDir = 0;
    return { min: prob.lineMin, max: prob.lineMax };
  }

  function getEffectiveRange(ms) {
    // Obrázkové režimy (0, 1 a 2-Obrázky) držíme max do 10 kvůli čitelnému Montessori 5-rámečku; Korálky, Dráha i Jen čísla umí až do 20
    const allow20 = (ms.level === 'visual' && ms.visualMode !== 'objects') || ms.level === 'numbers';
    if (!allow20 && ms.range > 10) return 10;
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
        const limitStep = isNumberLineActive(ms) && maxR > 10;
        if (op === 'add') {
          const sum = randInt(2, maxR);
          const minA = limitStep ? Math.max(1, sum - 9) : 1;
          a = randInt(minA, sum - 1);
          b = sum - a;
          answer = sum;
        } else {
          // Odčítání: vždy a >= b (0 záporných čísel!); u „do 5“ výsledek >= 1
          const minRes = maxR <= 5 ? 1 : (Math.random() < 0.15 ? 0 : 1);
          a = randInt(Math.max(2, minRes + 1), maxR);
          const maxB = limitStep ? Math.min(9, a - minRes) : (a - minRes);
          b = randInt(1, Math.max(1, maxB));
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

    const lineBounds = computeNumberLineRange({ a, answer }, maxR);
    const useTwoStepInit = ms.lineTwoStep !== false && (op === 'add' || op === 'sub') && lineBounds.min === 0 && a > 0;
    const beadsCfg = getBeadsConfig(maxR);
    const useBeadsTwoStep = ms.lineTwoStep !== false && ms.beadsMode !== 'explore' && (op === 'add' || op === 'sub') && a > 0;
    const beadsInitVal = ms.beadsMode === 'explore'
      ? (beadsCfg.total === 5 ? 3 : (beadsCfg.total === 10 ? 5 : 10))
      : (useBeadsTwoStep ? 0 : a);
    const usePicTwoStep = ms.lineTwoStep !== false && (op === 'add' || op === 'sub') && a > 0;
    const initMentalHint = (getNumbersHintMode(ms) === 'always' && getMentalFallback(ms) !== 'off') ? 1 : 0;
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
      readyForChoice: false,
      awaitingEquals: false,
      equalsClicks: 0,
      equalsNudge: false,
      countStage: 'count',
      tracingActive: false,
      tracedDone: false,
      traceStage: null,
      traceDigit: null,
      tracedA: false,
      tracedB: false,
      hintRevealed: initMentalHint >= 1,
      mentalHintLevel: initMentalHint,
      wrongChoices: new Set(),
      countedOrder: new Map(), // slotKey -> číslo 1..N při klikatelném počítání
      picStage: usePicTwoStep ? 'build' : 'op',
      picRemoved: new Set(),
      picGateClicks: 0,
      picGateNudge: false,
      lineMin: lineBounds.min,
      lineMax: lineBounds.max,
      lineStage: useTwoStepInit ? 'build' : 'op',
      linePos: useTwoStepInit ? 0 : a,
      lineFacingLeft: useTwoStepInit ? false : (op === 'sub'),
      lineMoved: false,
      lineWrongCount: 0,
      lineNudgeDir: 0,
      lineGateClicks: 0,
      lineGateNudge: false,
      beadsPerRow: beadsCfg.perRow,
      beadsTotal: beadsCfg.total,
      beadsLeft: distributeBeadsToRows(beadsInitVal, beadsCfg),
      beadsInitMode: ms.beadsMode,
      beadsStage: useBeadsTwoStep ? 'build' : 'op',
      beadsGateClicks: 0,
      beadsGateNudge: false,
      beadsMoved: false,
      beadsWrongCount: 0,
      beadsNudgeDir: 0
    };
    return currentProblem;
  }

  function isSingleNumberCustomMode(ms) {
    const st = ms || getMathState();
    return st.level === 'count' || (st.level === 'hands' && st.handsOp === 'fill');
  }

  function applyCustomProblem(rawA, rawOp, rawB, opts) {
    const ms = getMathState();
    const o = opts || {};

    // Úroveň 1 — Poznej číslo (count) nebo Na místa (hands): vlastní číslo nebo +/- v Na místa
    if (ms.level === 'count' || ms.level === 'hands') {
      const isHands = ms.level === 'hands';
      const handsOp = isHands && ['fill', 'add', 'sub'].includes(ms.handsOp) ? ms.handsOp : 'fill';
      let a = Math.max(1, Math.min(10, Math.round(Number(rawA) || 1)));
      let b = 0;
      let answer = a;
      if (isHands && (handsOp === 'add' || handsOp === 'sub')) {
        const effOp = handsOp === 'sub' ? 'sub' : 'add';
        b = Math.max(1, Math.min(10, Math.round(Number(rawB) || 1)));
        if (effOp === 'add') {
          if (a >= 10) a = 9;
          b = Math.max(1, Math.min(10 - a, b));
          answer = a + b;
        } else {
          if (a < 2) a = 2;
          b = Math.max(1, Math.min(a - 1, b));
          answer = a - b;
        }
      }
      const neededMax = Math.max(a, answer);
      if (neededMax > 5 && ms.range < 10) ms.range = 10;
      global.KlidnaStorage.save();

      clearLineMilestoneTimer();
      destroyResultRail();
      const maxR = getEffectiveRange(ms);
      const obj = nextObject();
      const startPlaced = (isHands && handsOp === 'add') ? a : 0;
      const targetAdds = (isHands && handsOp === 'add') ? b : a;
      const trayCount = (isHands && handsOp !== 'sub')
        ? Math.min(maxR + 2, Math.max(targetAdds + 2, 4))
        : 0;
      const beadsCfg = getBeadsConfig(maxR);
      currentProblem = {
        level: ms.level,
        handsOp,
        op: isHands ? 'hands' : 'count',
        a,
        b,
        answer,
        isCustom: true,
        choices: isHands ? [] : buildChoices(answer, maxR, getChoiceCount(ms)),
        placedCount: startPlaced,
        removedSlots: new Set(),
        trayTotal: trayCount,
        obj,
        solved: false,
        readyForChoice: false,
        awaitingEquals: false,
        equalsClicks: 0,
        equalsNudge: false,
        countStage: 'count',
        tracingActive: false,
        tracedDone: false,
        traceStage: null,
        traceDigit: null,
        tracedA: false,
        tracedB: false,
        hintRevealed: false,
        mentalHintLevel: 0,
        wrongChoices: new Set(),
        countedOrder: new Map(),
        picStage: 'op',
        picRemoved: new Set(),
        picGateClicks: 0,
        picGateNudge: false,
        lineMin: 0,
        lineMax: maxR,
        lineStage: 'op',
        linePos: 0,
        lineFacingLeft: false,
        lineMoved: false,
        lineWrongCount: 0,
        lineNudgeDir: 0,
        lineGateClicks: 0,
        lineGateNudge: false,
        beadsPerRow: beadsCfg.perRow,
        beadsTotal: beadsCfg.total,
        beadsLeft: distributeBeadsToRows(0, beadsCfg),
        beadsInitMode: ms.beadsMode,
        beadsStage: 'op',
        beadsGateClicks: 0,
        beadsGateNudge: false,
        beadsMoved: false,
        beadsWrongCount: 0,
        beadsNudgeDir: 0
      };
      customBarOpen = false;
      renderAll();
      maybeOpenInitialTrace(currentProblem);
      if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
        global.KlidnaModuleDrawer.refresh();
      }
      if (o.speak !== false) speakProblemPrompt(currentProblem);
      return currentProblem;
    }

    const op = rawOp === 'sub' ? 'sub' : 'add';
    const allow20 = ms.visualMode !== 'objects';
    const maxCap = allow20 ? 20 : 10;
    let a = Math.max(1, Math.min(maxCap, Math.round(Number(rawA) || 1)));
    let b = Math.max(1, Math.min(maxCap, Math.round(Number(rawB) || 1)));
    if (op === 'add') {
      if (a >= maxCap) a = maxCap - 1;
      b = Math.max(1, Math.min(maxCap - a, b));
    } else {
      b = Math.max(1, Math.min(a, b));
    }
    const answer = op === 'add' ? (a + b) : (a - b);
    const neededMax = Math.max(a, answer);
    if (neededMax > 10 && allow20 && ms.range < 20) {
      ms.range = 20;
    } else if (neededMax > 5 && ms.range < 10) {
      ms.range = 10;
    }
    if (ms.beadsMode === 'explore' && isBeadsActive(ms)) {
      ms.beadsMode = 'problem';
    }
    global.KlidnaStorage.save();

    clearLineMilestoneTimer();
    clearResultPulseTimer();
    destroyResultRail();
    const maxR = getEffectiveRange(ms);
    const obj = nextObject();
    const lineBounds = computeNumberLineRange({ a, answer }, maxR);
    const useTwoStepInit = ms.lineTwoStep !== false && lineBounds.min === 0 && a > 0;
    const beadsCfg = getBeadsConfig(maxR);
    const useBeadsTwoStep = ms.lineTwoStep !== false && ms.beadsMode !== 'explore' && a > 0;
    const usePicTwoStep = ms.lineTwoStep !== false && a > 0;
    const initMentalHint = (getNumbersHintMode(ms) === 'always' && getMentalFallback(ms) !== 'off') ? 1 : 0;
    currentProblem = {
      level: ms.level,
      handsOp: 'fill',
      op,
      a,
      b,
      answer,
      isCustom: true,
      choices: buildChoices(answer, maxR, getChoiceCount(ms)),
      placedCount: 0,
      removedSlots: new Set(),
      trayTotal: 0,
      obj,
      solved: false,
      readyForChoice: false,
      awaitingEquals: false,
      equalsClicks: 0,
      equalsNudge: false,
      countStage: 'count',
      tracingActive: false,
      tracedDone: false,
      traceStage: null,
      traceDigit: null,
      tracedA: false,
      tracedB: false,
      hintRevealed: initMentalHint >= 1,
      mentalHintLevel: initMentalHint,
      wrongChoices: new Set(),
      countedOrder: new Map(),
      picStage: usePicTwoStep ? 'build' : 'op',
      picRemoved: new Set(),
      picGateClicks: 0,
      picGateNudge: false,
      lineMin: lineBounds.min,
      lineMax: lineBounds.max,
      lineStage: useTwoStepInit ? 'build' : 'op',
      linePos: useTwoStepInit ? 0 : a,
      lineFacingLeft: useTwoStepInit ? false : (op === 'sub'),
      lineMoved: false,
      lineWrongCount: 0,
      lineNudgeDir: 0,
      lineGateClicks: 0,
      lineGateNudge: false,
      beadsPerRow: beadsCfg.perRow,
      beadsTotal: beadsCfg.total,
      beadsLeft: distributeBeadsToRows(useBeadsTwoStep ? 0 : a, beadsCfg),
      beadsInitMode: ms.beadsMode,
      beadsStage: useBeadsTwoStep ? 'build' : 'op',
      beadsGateClicks: 0,
      beadsGateNudge: false,
      beadsMoved: false,
      beadsWrongCount: 0,
      beadsNudgeDir: 0
    };
    customBarOpen = false;
    renderAll();
    maybeOpenInitialTrace(currentProblem);
    prewarmCurrentProblem(currentProblem);
    if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
      global.KlidnaModuleDrawer.refresh();
    }
    if (o.speak !== false) speakProblemPrompt(currentProblem);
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
    nums.push('Nula.', 'To je správně.', 'Plus.', 'Mínus.', 'Rovná se.', 'Kolik je celkem?', 'Kolik zbývá?');
    global.KlidnaAudio.prewarmTexts(nums, { kind: 'sentence' });
  }

  function prewarmCurrentProblem(prob) {
    if (!prob || !global.KlidnaAudio || typeof global.KlidnaAudio.prewarmTexts !== 'function') return;
    try {
      const parts = buildSolvedSpeechParts(prob);
      if (Array.isArray(parts) && parts.length > 0) {
        global.KlidnaAudio.prewarmTexts(parts, { kind: 'sentence' });
      }
    } catch (_e) { /* tichý background prewarm */ }
  }

  function speakNumber(n) {
    if (!global.KlidnaAudio) return;
    const w = capitalize(numToWord(n)) + '.';
    global.KlidnaAudio.speak(w, { kind: 'sentence' });
  }

  function speakBeadsDecomposition(leftVal, rightVal, totalVal) {
    if (!global.KlidnaAudio) return;
    const verb = (totalVal >= 2 && totalVal <= 4) ? 'jsou' : 'je';
    const text = `${capitalize(numToWord(leftVal))} a ${numToWord(rightVal)} ${verb} ${numToWord(totalVal)}.`;
    global.KlidnaAudio.speak(text, { kind: 'sentence' });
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
      text = `${capitalize(numToWord(prob.a))}.`;
    } else if (prob.op === 'add') {
      text = `Kolik je ${numToWord(prob.a)} plus ${numToWord(prob.b)}?`;
    } else {
      text = `Kolik je ${numToWord(prob.a)} mínus ${numToWord(prob.b)}?`;
    }
    global.KlidnaAudio.speak(text, { kind: 'sentence' });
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
      'To je správně.',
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
      const items = parts.map((text) => ({ text, kind: 'sentence' }));
      global.KlidnaAudio.speakSequence(items, {
        pauseMs: 120,
        onDone: typeof onDone === 'function' ? onDone : undefined
      });
    } else {
      global.KlidnaAudio.speak(parts.join(' '), { kind: 'sentence' });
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

  function isPictureResultReady(prob, ms) {
    const st = ms || getMathState();
    if (!prob || !isHintsEnabled(st)) return false;
    if (prob.level === 'count') {
      return prob.countStage !== 'trace' && prob.countedOrder.size >= prob.a && prob.a > 0;
    }
    if (isPictureOpMode(st, prob)) {
      if (prob.op === 'add') {
        return (prob.picStage === 'op' || prob.solved) && prob.countedOrder.size >= prob.answer && prob.answer > 0;
      }
      if (prob.op === 'sub') {
        const remCnt = prob.picRemoved instanceof Set ? prob.picRemoved.size : 0;
        return (prob.picStage === 'op' || prob.solved) && remCnt >= prob.b && prob.answer > 0;
      }
    }
    return false;
  }

  function isResultAnchorSlot(prob, ms, slotKey) {
    if (!isPictureResultReady(prob, ms) || !slotKey) return false;
    if (prob.op === 'sub' && prob.picRemoved instanceof Set) {
      const idx = Number(String(slotKey).split('-')[1]);
      if (prob.picRemoved.has(idx)) return false;
    }
    const num = prob.countedOrder.get(slotKey);
    const target = prob.level === 'count' ? prob.a : prob.answer;
    return num === target;
  }

  function pulseResultAnchor(opts) {
    const o = opts || {};
    if (!currentProblem) return false;
    const ms = getMathState();
    if (!isHintsEnabled(ms)) return false;
    const area = document.getElementById('math-visual-area');
    if (!area || typeof area.querySelector !== 'function') return false;
    const anchor = area.querySelector('.math-item-btn.is-result-anchor, .math-tray-cell.is-result-anchor');
    if (!anchor || !anchor.classList) return false;
    if (o.fromHover) {
      const now = Date.now();
      if (now - lastHoverPulseAt < 320) return false;
      lastHoverPulseAt = now;
    }
    clearResultPulseTimer();
    anchor.classList.remove('is-result-pulse');
    try { void anchor.offsetWidth; } catch (_e) { /* Node VM */ }
    anchor.classList.add('is-result-pulse');
    resultPulseTimer = setTimeout(() => {
      resultPulseTimer = null;
      try { anchor.classList.remove('is-result-pulse'); } catch (_e) { /* ignore */ }
    }, 720);
    return true;
  }

  function renderCountableItems(count, groupPrefix, removedFromIdx, svgHtml, isFirstGroup, roleClass, opts) {
    const items = [];
    const o = opts || {};
    const ms = getMathState();
    const useSmallLayout = count <= 4;
    const isWaiting = Boolean(o.waiting);
    const removedSet = o.removedSet instanceof Set ? o.removedSet : null;
    const subRemovePhase = Boolean(o.subRemovePhase);
    const showTapCue = Boolean(isFirstGroup && !isWaiting && currentProblem && !currentProblem.solved && currentProblem.countedOrder.size === 0 && (!removedSet || removedSet.size === 0));
    const roleSuffix = roleClass ? ` ${roleClass}` : '';
    for (let i = 0; i < count; i++) {
      const slotKey = `${groupPrefix}-${i}`;
      const isRemoved = removedSet ? removedSet.has(i) : (typeof removedFromIdx === 'number' && i >= removedFromIdx);
      const num = currentProblem.countedOrder.get(slotKey);
      const isCue = showTapCue && i === 0 && !isRemoved;
      const isResultAnchor = !isRemoved && isResultAnchorSlot(currentProblem, ms, slotKey);
      const remRoleCls = (isRemoved && roleClass) ? ' is-role-b-removed' : '';
      const subReadyCls = (subRemovePhase && !isRemoved) ? ' is-sub-removable' : '';
      const cls = `math-item-btn${roleSuffix}${remRoleCls}${subReadyCls}${isWaiting ? ' is-waiting' : ''}${isRemoved ? ' is-removed' : ''}${num && !isRemoved ? ' is-counted' : ''}${isCue ? ' is-tap-cue' : ''}${isResultAnchor ? ' is-result-anchor' : ''}`;
      let badge = '';
      if (isRemoved) {
        badge = '<span class="math-item-badge is-removed-badge" aria-hidden="true">−</span>';
      } else if (num) {
        badge = `<span class="math-item-badge">${num}</span>`;
      } else if (isCue) {
        badge = '<span class="math-item-cue-badge" aria-hidden="true">1</span>';
      }
      const isDisabled = isRemoved && !removedSet;
      items.push(
        `<button type="button" class="${cls}" data-math-item="${slotKey}"${isDisabled ? ' disabled aria-hidden="true"' : ` aria-label="${isRemoved ? 'Odebraný obrázek' : (subRemovePhase ? 'Klepnutím dej pryč' : 'Spočítat obrázek')}"`}>${svgHtml}${badge}</button>`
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

  // Klasické subitizing rozložení teček na hrací kostce 1–6 (mřížka 3×3: indexy 0..8)
  const DIE_PIP_POSITIONS = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  function renderDieFaceHtml(count, roleCls, removedCount) {
    const n = Math.max(0, Math.min(6, Number(count) || 0));
    const rem = Math.max(0, Math.min(n, Number(removedCount) || 0));
    const positions = DIE_PIP_POSITIONS[n] || [];
    const activeCount = n - rem;
    const cells = [];
    for (let cell = 0; cell < 9; cell++) {
      const pipOrder = positions.indexOf(cell);
      if (pipOrder === -1) {
        cells.push('<span class="math-die-cell" aria-hidden="true"></span>');
      } else {
        const isRem = pipOrder >= activeCount;
        cells.push(`<span class="math-die-cell" aria-hidden="true"><span class="math-die-pip${isRem ? ' is-removed' : ''}"></span></span>`);
      }
    }
    return `<span class="math-die-face${roleCls ? ' ' + roleCls : ''}" aria-hidden="true">${cells.join('')}</span>`;
  }

  function renderDiceValueHtml(val, roleCls, removedTotal) {
    const total = Math.max(0, Math.min(20, Number(val) || 0));
    const remAll = Math.max(0, Math.min(total, Number(removedTotal) || 0));
    if (total === 0) {
      return `<span class="math-die-face is-zero${roleCls ? ' ' + roleCls : ''}" aria-hidden="true">0</span>`;
    }
    // Rozklad na kostky: 1..6 = 1 kostka, 7..10 = [5] + [zbytek], 11..20 = 10-rámeček + kostka/dvojice zbytku
    if (total <= 6) {
      return renderDieFaceHtml(total, roleCls, remAll);
    }
    if (total <= 10) {
      const second = total - 5;
      const remSecond = Math.min(second, remAll);
      const remFirst = Math.max(0, remAll - second);
      return `${renderDieFaceHtml(5, roleCls, remFirst)}${renderDieFaceHtml(second, roleCls, remSecond)}`;
    }
    const overTen = total - 10;
    const remOver = Math.min(overTen, remAll);
    const remTen = Math.max(0, remAll - overTen);
    const tenHtml = `<span class="math-die-tenbox${roleCls ? ' ' + roleCls : ''}" aria-hidden="true">${renderDotsHtml(10, '', 10 - remTen)}</span>`;
    const restHtml = overTen <= 6
      ? renderDieFaceHtml(overTen, roleCls, remOver)
      : `${renderDieFaceHtml(5, roleCls, Math.max(0, remOver - (overTen - 5)))}${renderDieFaceHtml(overTen - 5, roleCls, Math.min(overTen - 5, remOver))}`;
    return `${tenHtml}${restHtml}`;
  }

  function getAacHelpVisualHtml() {
    let fallbackSvg = '';
    if (Array.isArray(global.WORDS_DATA)) {
      const found = global.WORDS_DATA.find((w) => w && (w.id === 'core-pomoct' || String(w.slovo || '').toLowerCase() === 'pomoct'));
      if (found && found.fallbackSvg) fallbackSvg = found.fallbackSvg;
    }
    if (!fallbackSvg) {
      fallbackSvg = '<svg viewBox="0 0 80 80" width="44" height="44" aria-hidden="true">'
        + '<circle cx="40" cy="40" r="28" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.4"/>'
        + '<circle cx="40" cy="40" r="13" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.4"/>'
        + '<rect x="36" y="13" width="8" height="14" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<rect x="36" y="53" width="8" height="14" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<rect x="13" y="36" width="14" height="8" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<rect x="53" y="36" width="14" height="8" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/>'
        + '</svg>';
    }
    if (global.KlidnaMedia && typeof global.KlidnaMedia.makeWordKey === 'function' && typeof global.KlidnaMedia.renderVisualHtml === 'function') {
      const key1 = global.KlidnaMedia.makeWordKey('pomoct');
      if (global.KlidnaMedia.hasImage(key1)) return global.KlidnaMedia.renderVisualHtml(key1, fallbackSvg);
      const key2 = global.KlidnaMedia.makeWordKey('pomoc');
      if (global.KlidnaMedia.hasImage(key2)) return global.KlidnaMedia.renderVisualHtml(key2, fallbackSvg);
    }
    return fallbackSvg;
  }

  function renderNumbersHintArea(p, ms) {
    const fallback = getMentalFallback(ms);
    const mode = getNumbersHintMode(ms);
    if (fallback === 'off' || mode === 'off') return { hidden: true, html: '' };
    const hintLvl = Number(p.mentalHintLevel) || (mode === 'always' || p.hintRevealed ? 1 : 0);
    const icoClose = global.KlidnaIcons ? global.KlidnaIcons.svg('close') : '✕';
    const helpSym = getAacHelpVisualHtml();
    const diceMini = global.KlidnaIcons && typeof global.KlidnaIcons.helperCardSvg === 'function'
      ? global.KlidnaIcons.helperCardSvg('dice')
      : '';
    const hintsOn = isHintsEnabled(ms);

    if (hintLvl <= 0) {
      return {
        hidden: false,
        html: `
          <div class="math-dice-stage is-collapsed">
            <button type="button" class="math-help-visual-card" id="btn-math-peek-hint" data-math-peek-hint="1" data-math-hint-level="1" aria-expanded="false" aria-label="Pomoc — ukázat kostky">
              <span class="math-help-aac-slot" aria-hidden="true">${helpSym}</span>
              <span class="math-help-arrow" aria-hidden="true">→</span>
              <span class="math-help-preview-slot" aria-hidden="true">${diceMini}</span>
            </button>
          </div>
        `
      };
    }

    const roleA = hintsOn ? 'is-role-a' : '';
    const roleB = hintsOn ? 'is-role-b' : '';
    const helperPreviewSvg = (fallback === 'beads' || fallback === 'line') && global.KlidnaIcons && typeof global.KlidnaIcons.helperCardSvg === 'function'
      ? global.KlidnaIcons.helperCardSvg(fallback)
      : '';
    const nextHelperBtn = (fallback === 'beads' || fallback === 'line')
      ? `<button type="button" class="math-help-visual-card is-escalate" id="btn-math-hint-helper" data-math-hint-level="2" aria-label="${fallback === 'beads' ? 'Pomoc — otevřít korálky' : 'Pomoc — otevřít číselnou dráhu'}">
           <span class="math-help-aac-slot is-sm" aria-hidden="true">${helpSym}</span>
           <span class="math-help-arrow" aria-hidden="true">→</span>
           <span class="math-help-preview-slot is-wide" aria-hidden="true">${helperPreviewSvg}</span>
         </button>`
      : '';
    const hideBtnHtml = mode === 'peek'
      ? `<button type="button" class="btn btn-sm math-peek-hide-btn" data-math-peek-hint="0" data-math-hint-level="0" aria-label="Schovat pomoc" title="Schovat pomoc">${icoClose}</button>`
      : '';
    const actionsRow = (nextHelperBtn || hideBtnHtml)
      ? `<div class="math-dice-actions-row">${nextHelperBtn}${hideBtnHtml}</div>`
      : '';

    if (p.op === 'add') {
      return {
        hidden: false,
        html: `
          <div class="math-dice-stage is-expanded">
            <div class="math-dice-pair">
              <button type="button" class="math-die-group-btn ${roleA}" data-math-die-val="${p.a}" aria-label="Kostka ${p.a}">
                <span class="math-die-faces">${renderDiceValueHtml(p.a, roleA, 0)}</span>
                <span class="math-die-val">${p.a}</span>
              </button>
              <button type="button" class="math-die-group-btn ${roleB}" data-math-die-val="${p.b}" aria-label="Kostka ${p.b}">
                <span class="math-die-faces">${renderDiceValueHtml(p.b, roleB, 0)}</span>
                <span class="math-die-val">${p.b}</span>
              </button>
            </div>
            ${actionsRow}
          </div>
        `
      };
    }

    return {
      hidden: false,
      html: `
        <div class="math-dice-stage is-expanded">
          <div class="math-dice-pair">
            <button type="button" class="math-die-group-btn ${roleA}" data-math-die-val="${p.a}" aria-label="Kostka ${p.a}, ubylo ${p.b}">
              <span class="math-die-faces">${renderDiceValueHtml(p.a, roleA, p.b)}</span>
              <span class="math-die-val">${p.a} − ${p.b}</span>
            </button>
          </div>
          ${actionsRow}
        </div>
      `
    };
  }

  function renderNumberLineStopDots(val) {
    const n = Number(val) || 0;
    if (n <= 0) return '<span class="math-nline-dots is-zero" aria-hidden="true">·</span>';
    if (n > 10) return '';
    const rows = [];
    let rem = n;
    while (rem > 0) {
      const take = Math.min(5, rem);
      const pips = [];
      for (let i = 0; i < take; i++) pips.push('<span class="math-nline-dot"></span>');
      rows.push(`<span class="math-nline-dots-row">${pips.join('')}</span>`);
      rem -= take;
    }
    return `<span class="math-nline-dots" aria-hidden="true">${rows.join('')}</span>`;
  }

  function getNumberLineSegmentClass(k, prob, pos, hintsOn, inBuildStage) {
    const segEnd = k + 1;
    if (inBuildStage) {
      if (segEnd <= pos) {
        if (!hintsOn) return 'is-neutral';
        return segEnd <= prob.a ? 'is-part-a' : 'is-over';
      }
      return '';
    }
    if (prob.op === 'sub') {
      const keptLimit = Math.min(pos, prob.a);
      if (segEnd <= keptLimit) return hintsOn ? 'is-part-a' : 'is-neutral';
      if (segEnd <= prob.a && segEnd > pos) return hintsOn ? 'is-part-sub-removed' : 'is-neutral-removed';
      return '';
    }
    // Sčítání v Kroku 2: [min..a] zamčená modrá část a, [a..pos] jantarová přidaná část b
    if (segEnd <= prob.a) return hintsOn ? 'is-part-a' : 'is-neutral';
    if (segEnd <= pos) return hintsOn ? 'is-part-b' : 'is-neutral';
    return '';
  }

  function renderNumberLineHtml(prob, ms) {
    ensureProblemLineState(prob, false);
    const min = prob.lineMin;
    const max = prob.lineMax;
    const span = Math.max(1, max - min);
    const pos = Math.max(min, Math.min(max, prob.linePos));
    const curT = (pos - min) / span;
    const hintsOn = isHintsEnabled(ms);
    const isSub = prob.op === 'sub';
    const revealed = Boolean(prob.solved || prob.pickedRight);
    const inBuildStage = prob.lineStage === 'build' && !revealed;
    const startRef = inBuildStage ? min : prob.a;
    const startT = (startRef - min) / span;
    const fillLeftT = Math.min(startT, curT);
    const fillSpanT = Math.abs(curT - startT);
    const showArcs = ms.lineShowArcs !== false && hintsOn && !inBuildStage;
    const showDots = ms.lineShowDots !== false && max <= 10;
    const riderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
      ? global.KlidnaIcons.getActiveRiderId()
      : 'dot';
    const riderHtml = (global.KlidnaIcons && typeof global.KlidnaIcons.riderSvg === 'function')
      ? global.KlidnaIcons.riderSvg(riderId)
      : '<span class="math-nline-dot-fallback"></span>';

    // 0) Krokový štítek pro 2krokový režim (čisté matematické symboly bez textových povelů)
    const isMentalHelper = isMentalLineActive(ms, prob);
    const inGateStage = !isMentalHelper && prob.lineStage === 'gate' && !revealed;
    const isMilestone = Boolean(prob.lineMilestoneActive && inBuildStage);
    let stepBannerHtml = '';
    if (!isMentalHelper && prob.lineMin === 0 && ms.lineTwoStep !== false && !revealed && (hintsOn || isMilestone || inGateStage)) {
      if (isMilestone || inGateStage) {
        stepBannerHtml = `<div class="math-nline-step-pill is-step-milestone"><strong>${prob.a}</strong> ${isSub ? '−' : '+'}</div>`;
      } else if (inBuildStage) {
        stepBannerHtml = `<div class="math-nline-step-pill is-step-a">0 → <strong>${prob.a}</strong></div>`;
      } else {
        stepBannerHtml = `<div class="math-nline-step-pill is-step-b">${isSub ? `−<strong>${prob.b}</strong>` : `+<strong>${prob.b}</strong>`}</div>`;
      }
    }

    // 1) Volitelné oblouky skoků NAD čísly (v Kroku 2 očíslované 1, 2, ... — jasně odpočítávají kroky!)
    let arcsHtml = '';
    if (showArcs && prob.b > 0) {
      const dir = isSub ? -1 : 1;
      const arcPaths = [];
      for (let s = 0; s < prob.b; s++) {
        const fromV = prob.a + dir * s;
        const toV = fromV + dir;
        if (fromV < min || fromV > max || toV < min || toV > max) continue;
        const x1 = ((fromV - min) / span) * 1000;
        const x2 = ((toV - min) / span) * 1000;
        const mx = (x1 + x2) / 2;
        const isPassed = isSub ? (pos <= toV) : (pos >= toV);
        const passedCls = isPassed ? ' is-passed' : '';
        const arrowDx = dir > 0 ? -9 : 9;
        arcPaths.push(`
          <g class="math-nline-arc-group${passedCls}${isSub ? ' is-sub' : ''}" data-arc-to="${toV}">
            <path class="math-nline-arc-path" d="M ${x1.toFixed(1)} 64 Q ${mx.toFixed(1)} 14 ${x2.toFixed(1)} 64"/>
            <path class="math-nline-arc-head" d="M ${(x2 + arrowDx).toFixed(1)} 55 L ${x2.toFixed(1)} 64 L ${(x2 + arrowDx * 0.4).toFixed(1)} 49"/>
            <text class="math-nline-arc-lbl" x="${mx.toFixed(1)}" y="24" text-anchor="middle">${s + 1}</text>
          </g>
        `);
      }
      arcsHtml = `
        <div class="math-nline-arcs-wrap" aria-hidden="true">
          <svg class="math-nline-arcs-svg" viewBox="0 0 1000 72" preserveAspectRatio="none">
            ${arcPaths.join('')}
          </svg>
        </div>
      `;
    }

    // 1b) Korálkové dílky přímo na kolejnici (Beaded Number Line: modrá a + jantarová b)
    const segsHtml = [];
    for (let k = min; k < max; k++) {
      const segLeft = (k - min) / span;
      const segW = 1 / span;
      const segRoleCls = getNumberLineSegmentClass(k, prob, pos, hintsOn, inBuildStage);
      segsHtml.push(
        `<span class="math-nline-seg${segRoleCls ? ' ' + segRoleCls : ''}" data-nline-seg="${k}" style="--seg-left: ${segLeft.toFixed(5)}; --seg-w: ${segW.toFixed(5)};" aria-hidden="true"></span>`
      );
    }

    // 2) Zastávky: čísla NAD kolejnicí + tečky (volitelně) POD kolejnicí
    const numsHtml = [];
    const ticksHtml = [];
    const dotsHtml = [];
    for (let v = min; v <= max; v++) {
      const f = (v - min) / span;
      const isStart = !inBuildStage && v === prob.a;
      const isBuildTarget = inBuildStage && (hintsOn || isMilestone) && v === prob.a;
      const isMilestoneHit = isMilestone && v === prob.a;
      const isCur = v === pos;
      const isAnsHit = revealed && v === prob.answer;
      const numCls = `math-nline-num${isStart ? ' is-start' : ''}${isBuildTarget ? ' is-build-target' : ''}${isMilestoneHit ? ' is-milestone-hit' : ''}${isCur ? ' is-current' : ''}${isAnsHit ? ' is-answer-hit' : ''}`;
      numsHtml.push(
        `<button type="button" class="${numCls}" data-nline-stop="${v}" style="--stop-t: ${f.toFixed(5)};" aria-label="Zastávka ${v}">${v}</button>`
      );
      const tickCls = `math-nline-tick${isStart ? ' is-start' : ''}${isBuildTarget ? ' is-build-target' : ''}${isMilestoneHit ? ' is-milestone-hit' : ''}${isCur ? ' is-current' : ''}${isAnsHit ? ' is-answer-hit' : ''}`;
      ticksHtml.push(
        `<span class="${tickCls}" data-nline-tick="${v}" style="--stop-t: ${f.toFixed(5)};" aria-hidden="true"></span>`
      );
      if (showDots) {
        dotsHtml.push(
          `<div class="math-nline-dots-col${isCur ? ' is-current' : ''}" data-nline-dots="${v}" style="--stop-t: ${f.toFixed(5)};">${renderNumberLineStopDots(v)}</div>`
        );
      }
    }

    const nudgeCls = prob.lineNudgeDir > 0
      ? ' is-nudge-right'
      : (prob.lineNudgeDir < 0 ? ' is-nudge-left' : '');
    const riderCls = `math-nline-rider is-rider-${riderId}${prob.lineFacingLeft && riderId !== 'dot' ? ' is-facing-left' : ''}${revealed ? ' is-solved' : ''}`;

    return `
      <div class="math-nline-stage${isSub ? ' is-sub' : ''}${inBuildStage ? ' is-stage-build' : ' is-stage-op'}${isMilestone ? ' is-milestone-flash' : ''}${hintsOn ? ' has-hints' : ' no-hints'}${revealed ? ' is-solved' : ''}${nudgeCls}${span > 6 ? ' is-wide' : ''}"
           id="math-nline-stage"
           data-nline-min="${min}"
           data-nline-max="${max}"
           style="--nline-t: ${curT.toFixed(5)}; --nline-fill-left: ${fillLeftT.toFixed(5)}; --nline-fill-span: ${fillSpanT.toFixed(5)};">
        ${stepBannerHtml}
        <div class="math-nline-inner" id="math-nline-inner">
          ${arcsHtml}
          <div class="math-nline-nums-row">${numsHtml.join('')}</div>
          <div class="math-nline-rail" id="math-nline-rail" role="slider"
               aria-label="Číselná dráha od ${min} do ${max}"
               aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${pos}">
            <div class="math-nline-track-bg"></div>
            <div class="math-nline-beads-track" id="math-nline-beads-track">${segsHtml.join('')}</div>
            <div class="math-nline-ticks">${ticksHtml.join('')}</div>
            <div class="${riderCls}" id="math-nline-rider" aria-hidden="true">${riderHtml}</div>
          </div>
          ${showDots ? `<div class="math-nline-dots-row-wrap">${dotsHtml.join('')}</div>` : ''}
        </div>
        <div class="math-nline-parent-hint parent-only-ui">V Nastavení můžete vypnout barevné nápovědy, 2 kroky, oblouky nebo zapnout karty dole.</div>
      </div>
    `;
  }

  function syncNumberLineDom(smoothFrac) {
    const stage = document.getElementById('math-nline-stage');
    if (!stage || !currentProblem) return;
    const ms = getMathState();
    const hintsOn = isHintsEnabled(ms);
    const revealed = Boolean(currentProblem.solved || currentProblem.pickedRight);
    const inBuildStage = currentProblem.lineStage === 'build' && !revealed;
    const min = currentProblem.lineMin;
    const max = currentProblem.lineMax;
    const span = Math.max(1, max - min);
    const pos = Math.max(min, Math.min(max, currentProblem.linePos));
    const t = typeof smoothFrac === 'number' ? Math.max(0, Math.min(1, smoothFrac)) : ((pos - min) / span);
    const startRef = inBuildStage ? min : currentProblem.a;
    const startT = (startRef - min) / span;
    const fillLeftT = Math.min(startT, t);
    const fillSpanT = Math.abs(t - startT);

    stage.style.setProperty('--nline-t', t.toFixed(5));
    stage.style.setProperty('--nline-fill-left', fillLeftT.toFixed(5));
    stage.style.setProperty('--nline-fill-span', fillSpanT.toFixed(5));

    const rail = document.getElementById('math-nline-rail');
    if (rail) rail.setAttribute('aria-valuenow', String(pos));

    const rider = document.getElementById('math-nline-rider');
    if (rider) {
      const isDot = rider.classList.contains('is-rider-dot');
      rider.classList.toggle('is-facing-left', Boolean(currentProblem.lineFacingLeft && !isDot));
    }

    stage.querySelectorAll('[data-nline-seg]').forEach((el) => {
      const k = Number(el.dataset.nlineSeg);
      const roleCls = getNumberLineSegmentClass(k, currentProblem, pos, hintsOn, inBuildStage);
      el.classList.remove('is-part-a', 'is-part-b', 'is-part-sub-removed', 'is-over', 'is-neutral', 'is-neutral-removed');
      if (roleCls) el.classList.add(roleCls);
    });

    stage.querySelectorAll('[data-nline-stop]').forEach((el) => {
      el.classList.toggle('is-current', Number(el.dataset.nlineStop) === pos);
    });
    stage.querySelectorAll('[data-nline-tick]').forEach((el) => {
      el.classList.toggle('is-current', Number(el.dataset.nlineTick) === pos);
    });
    stage.querySelectorAll('[data-nline-dots]').forEach((el) => {
      el.classList.toggle('is-current', Number(el.dataset.nlineDots) === pos);
    });
    const isSub = currentProblem.op === 'sub';
    stage.querySelectorAll('[data-arc-to]').forEach((el) => {
      const toV = Number(el.dataset.arcTo);
      const passed = isSub ? (pos <= toV) : (pos >= toV);
      el.classList.toggle('is-passed', passed);
    });
  }

  function renderBeadsHtml(prob, ms) {
    const cfg = ensureProblemBeadsState(prob, false);
    const isMentalHelper = isMentalBeadsActive(ms, prob);
    const isExplore = !isMentalHelper && ms.beadsMode === 'explore';
    const hintsOn = isHintsEnabled(ms);
    const useRoleColors = !isExplore && hintsOn && (prob.op === 'add' || prob.op === 'sub');
    const leftTotal = getBeadsLeftTotal(prob);
    const rightTotal = Math.max(0, cfg.total - leftTotal);
    const revealed = !isExplore && Boolean(prob.solved || prob.pickedRight);
    const nudgeCls = (!isExplore && prob.beadsNudgeDir > 0)
      ? ' is-nudge-left'
      : ((!isExplore && prob.beadsNudgeDir < 0) ? ' is-nudge-right' : '');

    const icoTarget = global.KlidnaIcons ? global.KlidnaIcons.svg('target') : '';
    const icoExplore = global.KlidnaIcons ? global.KlidnaIcons.svg('explore') : '';

    // 1) Podrežim „Volný rozklad“: klasický 1tyčový / 2tyčový Rekenrek (5+5 subitizing)
    if (isExplore) {
      const rodsHtml = [];
      for (let r = 0; r < cfg.rows; r++) {
        const leftCnt = Math.max(0, Math.min(cfg.perRow, prob.beadsLeft[r] || 0));
        const beadsHtml = [];
        for (let i = 0; i < cfg.perRow; i++) {
          const isLeft = i < leftCnt;
          const isSecondFive = i >= 5;
          const isRightStart = i === leftCnt;
          const groupCls = isSecondFive ? 'is-group-b' : 'is-group-a';
          const cls = `math-bead ${groupCls}${isLeft ? ' is-left' : ' is-right'}${isRightStart ? ' is-right-start' : ''}`;
          beadsHtml.push(
            `<button type="button" class="${cls}" data-bead-row="${r}" data-bead-idx="${i}" aria-label="Korálek ${i + 1} (${isLeft ? 'vlevo' : 'vpravo'})"></button>`
          );
        }
        rodsHtml.push(`
          <div class="math-beads-rod-wrap" data-beads-rod-wrap="${r}">
            <div class="math-beads-rod${cfg.perRow > 5 ? ' is-ten' : ''}" data-beads-rod="${r}" role="slider"
                 aria-label="Tyč ${r + 1}: ${leftCnt} z ${cfg.perRow} vlevo"
                 aria-valuemin="0" aria-valuemax="${cfg.perRow}" aria-valuenow="${leftCnt}">
              <span class="math-beads-wire" aria-hidden="true"></span>
              ${beadsHtml.join('')}
            </div>
          </div>
        `);
      }

      return `
        <div class="math-beads-stage is-explore" id="math-beads-stage">
          <div class="math-beads-submode-row parent-only-ui">
            <div class="segmented" id="math-beads-mode-seg" aria-label="Režim posuvných korálků">
              <button type="button" class="seg-btn" data-beads-mode="problem" aria-pressed="false">${icoTarget}<span class="ui-btn-lbl">Příklady (+ / −)</span></button>
              <button type="button" class="seg-btn" data-beads-mode="explore" aria-pressed="true">${icoExplore}<span class="ui-btn-lbl">Volný rozklad</span></button>
            </div>
          </div>
          <div class="math-beads-header">
            <span class="math-beads-pill is-left-cnt">Vlevo: <strong>${leftTotal}</strong></span>
            <span class="math-beads-pill-op">+</span>
            <span class="math-beads-pill is-right-cnt">Vpravo: <strong>${rightTotal}</strong></span>
            <span class="math-beads-pill-op">=</span>
            <span class="math-beads-pill is-total-cnt">Celkem: <strong>${cfg.total}</strong></span>
          </div>
          <div class="math-beads-frame">
            ${rodsHtml.join('')}
          </div>
          <div class="math-nline-parent-hint parent-only-ui">Ťukněte nebo potáhněte korálek doleva/doprava a zkoumejte rozklad čísla.</div>
        </div>
      `;
    }

    // 2) Podrežim „Příklady (+ / −)“: 2patrová Sčítací deska zleva doprava (3 takty: build -> gate [+/-] -> op)
    const stage = revealed ? 'op' : (prob.beadsStage || 'op');
    const inBuild = stage === 'build';
    const inGate = stage === 'gate';
    const supplyCount = rightTotal;
    const supplyBeadsHtml = [];
    for (let sIdx = 0; sIdx < supplyCount; sIdx++) {
      const gIdx = leftTotal + sIdx;
      const inRowIdx = gIdx % cfg.perRow;
      const groupCls = inRowIdx >= 5 ? 'is-group-b' : 'is-group-a';
      let roleCls = '';
      let moveCueCls = '';
      let arrowHtml = '';

      if (useRoleColors) {
        if (inBuild) {
          if (gIdx < prob.a) {
            roleCls = ' is-role-a';
            moveCueCls = ' is-move-cue-a';
            if (sIdx === 0) {
              arrowHtml = '<span class="math-bead-cue-arrow is-down-dir" aria-hidden="true">↓</span>';
            }
          } else {
            roleCls = ' is-role-rest';
          }
        } else if (inGate) {
          roleCls = ' is-role-rest';
        } else if (prob.op === 'add') {
          if (gIdx < prob.answer) {
            roleCls = ' is-role-b';
            if (!revealed) {
              moveCueCls = ' is-move-cue';
              if (sIdx === 0) {
                arrowHtml = '<span class="math-bead-cue-arrow is-down-dir" aria-hidden="true">↓</span>';
              }
            }
          } else {
            roleCls = ' is-role-rest';
          }
        } else {
          if (gIdx < prob.a) {
            roleCls = ' is-role-b is-taken-up';
          } else {
            roleCls = ' is-role-rest';
          }
        }
      }

      const cls = `math-bead math-tray-supply-bead ${groupCls}${roleCls}${moveCueCls}${inGate ? ' is-gate-locked' : ''}`;
      supplyBeadsHtml.push(
        `<button type="button" class="${cls}" data-bead-supply="${sIdx}" aria-label="${inGate ? (prob.op === 'sub' ? 'Nejdřív zmáčkni mínus' : 'Nejdřív zmáčkni plus') : 'Přidat korálek dolů do výsledku'}">${arrowHtml}</button>`
      );
    }

    const supplyBodyHtml = supplyCount > 0
      ? supplyBeadsHtml.join('')
      : '<span class="math-tray-empty-msg">Všechny korálky jsou ve výsledku.</span>';

    const resultRowsHtml = [];
    for (let r = 0; r < cfg.rows; r++) {
      const slotsHtml = [];
      for (let i = 0; i < cfg.perRow; i++) {
        const slotIdx = r * cfg.perRow + i;
        const filled = slotIdx < leftTotal;
        const groupCls = i >= 5 ? 'is-group-b' : 'is-group-a';
        const isFiveBreak = i === 4 && cfg.perRow === 10;

        let slotExtraCls = '';
        let beadHtml = '';
        if (filled) {
          let roleCls = '';
          let moveCueCls = '';
          let arrowHtml = '';
          if (useRoleColors) {
            if (inBuild || inGate) {
              roleCls = slotIdx < prob.a ? ' is-role-a' : ' is-role-rest';
            } else if (prob.op === 'add') {
              if (slotIdx < prob.a) roleCls = ' is-role-a';
              else if (slotIdx < prob.answer) roleCls = ' is-role-b';
              else roleCls = ' is-role-rest';
            } else {
              if (slotIdx < prob.answer) {
                roleCls = ' is-role-a';
              } else if (slotIdx < prob.a) {
                roleCls = ' is-role-b';
                if (!revealed) {
                  moveCueCls = ' is-move-cue';
                  if (slotIdx === leftTotal - 1) {
                    arrowHtml = '<span class="math-bead-cue-arrow is-up-dir" aria-hidden="true">↑</span>';
                  }
                }
              } else {
                roleCls = ' is-role-rest';
              }
            }
          }
          beadHtml = `<span class="math-bead math-tray-result-bead ${groupCls}${roleCls}${moveCueCls}" aria-hidden="true">${arrowHtml}</span>`;
        } else if (useRoleColors) {
          if (inBuild && slotIdx < prob.a) {
            slotExtraCls = ' is-target-slot-a';
          } else if (!inBuild && !inGate && prob.op === 'add' && slotIdx < prob.answer) {
            slotExtraCls = ' is-target-slot';
          } else if (!inBuild && !inGate && prob.op === 'sub' && slotIdx < prob.a) {
            slotExtraCls = ' is-removed-slot';
          }
        }

        const numRoleCls = (useRoleColors && filled)
          ? ((inBuild || inGate)
            ? (slotIdx < prob.a ? ' is-role-a' : '')
            : (prob.op === 'add'
              ? (slotIdx < prob.a ? ' is-role-a' : (slotIdx < prob.answer ? ' is-role-b' : ''))
              : (slotIdx < prob.answer ? ' is-role-a' : (slotIdx < prob.a ? ' is-role-b' : ''))))
          : '';

        const isBeadResultAnchor = Boolean(
          hintsOn
          && !inBuild
          && !inGate
          && filled
          && leftTotal === prob.answer
          && prob.answer > 0
          && slotIdx === leftTotal - 1
        );

        slotsHtml.push(`
          <div class="math-tray-cell${isFiveBreak ? ' is-five-break' : ''}${isBeadResultAnchor ? ' is-result-anchor' : ''}">
            ${hintsOn ? `<span class="math-tray-num${numRoleCls}" aria-hidden="true">${slotIdx + 1}</span>` : ''}
            <button type="button"
              class="math-tray-slot${filled ? ' is-filled' : ' is-empty'}${slotExtraCls}"
              data-tray-slot="${slotIdx}"
              aria-label="${filled ? `Pozice ${slotIdx + 1}: korálek (klepnutím vrátíš nahoru)` : `Pozice ${slotIdx + 1}: prázdný důlek (klepnutím doplníš)`}">
              ${beadHtml}
            </button>
          </div>
        `);
      }
      resultRowsHtml.push(`<div class="math-tray-row${cfg.perRow > 5 ? ' is-ten' : ''}">${slotsHtml.join('')}</div>`);
    }

    const freeToTotal = Math.max(0, cfg.total - leftTotal);
    const supplyLbl = inBuild
      ? `${leftTotal} / ${prob.a}`
      : (inGate
        ? `${prob.a} ${prob.op === 'sub' ? '−' : '+'}`
        : (prob.op === 'sub'
          ? `Odložené (${supplyCount})`
          : `Zásobník (${supplyCount})`));
    const resultLbl = revealed
      ? `Výsledek: ${leftTotal}`
      : (inBuild
        ? `Výsledek (${leftTotal} / ${prob.a})`
        : `Výsledek (${leftTotal} / ${cfg.total})`);

    const submodeRowHtml = isMentalHelper
      ? ''
      : `
        <div class="math-beads-submode-row parent-only-ui">
          <div class="segmented" id="math-beads-mode-seg" aria-label="Režim posuvných korálků">
            <button type="button" class="seg-btn" data-beads-mode="problem" aria-pressed="true">${icoTarget}<span class="ui-btn-lbl">Příklady (+ / −)</span></button>
            <button type="button" class="seg-btn" data-beads-mode="explore" aria-pressed="false">${icoExplore}<span class="ui-btn-lbl">Volný rozklad</span></button>
          </div>
        </div>
      `;

    return `
      <div class="math-beads-stage math-beads-tray-stage is-stage-${stage}${useRoleColors ? ' has-role-colors' : ''}${revealed ? ' is-solved' : ''}${nudgeCls}" id="math-beads-stage">
        ${submodeRowHtml}
        <div class="math-beads-header">
          <span class="math-beads-pill is-left-cnt${revealed ? ' is-solved' : ''}">Ve výsledku: <strong>${leftTotal}</strong></span>
          <span class="math-beads-pill is-rest-cnt">Do ${cfg.total} zbývá: <strong>${freeToTotal}</strong></span>
        </div>
        <div class="math-beads-tray-board">
          <div class="math-tray-zone is-supply${inGate ? ' is-gate-locked' : ''}" id="math-beads-supply" aria-label="Horní zásobník korálků">
            <span class="math-tray-zone-lbl">${supplyLbl}</span>
            <div class="math-tray-supply-row${cfg.perRow > 5 ? ' is-ten' : ''}">
              ${supplyBodyHtml}
            </div>
          </div>
          <div class="math-tray-zone is-result${revealed ? ' is-solved' : ''}" id="math-beads-result" aria-label="Dolní výsledková deska zleva doprava">
            <span class="math-tray-zone-lbl">${resultLbl}</span>
            ${resultRowsHtml.join('')}
          </div>
        </div>
        <div class="math-nline-parent-hint parent-only-ui">Stavbu od 0 a barevné nápovědy lze přepnout v Nastavení.</div>
      </div>
    `;
  }

  function renderVisualArea() {
    const area = document.getElementById('math-visual-area');
    if (!area || !currentProblem) return;
    const ms = getMathState();
    const p = currentProblem;

    // Úroveň 5 (Z hlavy) s rozbalenou 2. úrovní záchranné pomoci (Korálky nebo Dráha pro tento 1 příklad)
    if (isMentalHelperActive(ms, p)) {
      const fb = getMentalFallback(ms);
      const helpSym = getAacHelpVisualHtml();
      const icoClose = global.KlidnaIcons ? global.KlidnaIcons.svg('close') : '✕';
      const headerHtml = `
        <div class="math-mental-helper-bar">
          <span class="math-mental-helper-lbl"><span class="math-help-aac-slot is-xs" aria-hidden="true">${helpSym}</span></span>
          <button type="button" class="btn btn-sm math-peek-hide-btn" data-math-hint-level="0" aria-label="Schovat pomoc" title="Schovat pomoc">${icoClose}</button>
        </div>
      `;
      area.classList.remove('hidden', 'is-compact', 'is-beads', 'is-number-line');
      if (fb === 'beads') {
        area.classList.add('is-beads');
        area.innerHTML = `<div class="math-mental-helper-wrap">${headerHtml}${renderBeadsHtml(p, ms)}</div>`;
      } else {
        area.classList.add('is-number-line');
        area.innerHTML = `<div class="math-mental-helper-wrap">${headerHtml}${renderNumberLineHtml(p, ms)}</div>`;
      }
      return;
    }

    // Úroveň 3: Posuvné korálky Rekenrek
    if (isBeadsActive(ms, p)) {
      area.classList.remove('hidden', 'is-compact', 'is-number-line');
      area.classList.add('is-beads');
      area.innerHTML = renderBeadsHtml(p, ms);
      return;
    }
    area.classList.remove('is-beads');

    // Úroveň 4: Živá číselná dráha
    if (isNumberLineActive(ms, p)) {
      area.classList.remove('hidden', 'is-compact');
      area.classList.add('is-number-line');
      area.innerHTML = renderNumberLineHtml(p, ms);
      return;
    }
    area.classList.remove('is-number-line');

    // Úroveň 5: Z hlavy (čistá rovnice + 💡 Pomoc -> subitizing kostky -> záchranná pomůcka)
    if (isNumbersOnlyMode(ms, p)) {
      const res = renderNumbersHintArea(p, ms);
      if (res.hidden) {
        area.classList.add('hidden');
        area.innerHTML = '';
        return;
      }
      area.classList.remove('hidden');
      area.classList.add('is-compact');
      area.innerHTML = res.html;
      return;
    }

    area.classList.remove('hidden', 'is-compact');
    const visual = getObjectVisual(p.obj);

    if (p.level === 'hands') {
      const hintsOn = isHintsEnabled(ms);
      if (p.handsOp === 'sub') {
        const slots = [];
        let remainIdx = 0;
        for (let i = 0; i < p.a; i++) {
          const removed = p.removedSlots && p.removedSlots.has(i);
          if (!removed) remainIdx += 1;
          const roleCls = hintsOn ? (removed ? ' is-role-b-removed' : ' is-role-a') : '';
          const cls = `math-hand-slot${roleCls}${removed ? ' is-taken-away' : ' is-filled is-removable'}`;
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
        const roleCls = (hintsOn && p.handsOp === 'add') ? (isBase ? ' is-role-a' : ' is-role-b') : '';
        const inner = filled
          ? `<span class="math-hand-slot-pic" aria-hidden="true">${visual}</span>`
          : `<span class="math-hand-slot-plus" aria-hidden="true">${isNext ? '＋' : ''}</span>`;
        slots.push(`
          <button type="button" class="math-hand-slot${roleCls}${filled ? ' is-filled' : ''}${isBase ? ' is-base' : ''}${isNext ? ' is-next' : ''}"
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

    const touchHintHtml = (p.countedOrder.size === 0 && !p.solved && p.countStage !== 'trace')
      ? '<div class="math-touch-cue-hint">Ťukej nebo přejížděj prstem přes obrázky</div>'
      : '';

    const hintsOn = isHintsEnabled(ms);
    if (p.level === 'count') {
      if (p.countStage === 'trace' && !p.solved) {
        area.innerHTML = `
          <div class="math-group-box math-count-preview-box${hintsOn ? ' is-role-a' : ''}">
            <span class="math-count-preview-pic" aria-hidden="true">${visual}</span>
            <span class="math-count-preview-text">${p.a}</span>
          </div>
        `;
      } else {
        area.innerHTML = `
          <div class="math-group-box${hintsOn ? ' is-role-a' : ''}">
            ${renderCountableItems(p.a, 'c', null, visual, true, hintsOn ? 'is-role-a' : '')}
          </div>
          ${touchHintHtml}
        `;
      }
    } else if (p.op === 'add') {
      ensureProblemPictureState(p, false);
      const rightWaiting = !p.solved && (p.picStage === 'build' || p.picStage === 'gate');
      const opWaiting = !p.solved && !p.tracingActive && p.picStage === 'build';
      const gateActive = !p.solved && !p.tracingActive && p.picStage === 'gate';
      const picPlusCls = `math-pic-op-btn is-op-add${opWaiting ? ' is-waiting' : ''}${gateActive ? ' is-gate-active' : ''}${p.picGateNudge ? ' is-gate-nudge' : ''}`;
      area.innerHTML = `
        <div class="math-group-box${hintsOn ? ' is-role-a' : ''}${p.picStage === 'build' && !p.solved ? ' is-active-group' : ''}">
          ${renderCountableItems(p.a, 'a', null, visual, true, hintsOn ? 'is-role-a' : '')}
          <span class="math-group-caption${hintsOn ? ' is-role-a' : ''}">${p.a}</span>
        </div>
        <button type="button" class="${picPlusCls}" data-math-pic-op="add"${gateActive ? ' data-math-gate="1"' : ''} aria-label="${gateActive ? 'Zmáčkni plus a přidej další obrázky' : 'Plus'}">
          <span aria-hidden="true">+</span>
        </button>
        <div class="math-group-box${hintsOn ? ' is-role-b' : ''}${rightWaiting ? ' is-waiting-group' : ''}${p.picStage === 'op' && !p.solved && !p.readyForChoice ? ' is-active-group' : ''}">
          ${renderCountableItems(p.b, 'b', null, visual, false, hintsOn ? 'is-role-b' : '', { waiting: rightWaiting })}
          <span class="math-group-caption${hintsOn ? ' is-role-b' : ''}">${p.b}</span>
        </div>
        ${touchHintHtml}
      `;
    } else {
      // Interaktivní 3taktové odčítání: všech „a“ živých -> funkční [ − ] za řadou -> klikem odebrat „b“ pryč!
      ensureProblemPictureState(p, false);
      const remSet = p.picRemoved instanceof Set ? p.picRemoved : new Set();
      const inSubOp = !p.solved && p.picStage === 'op' && remSet.size < p.b;
      const opWaiting = !p.solved && !p.tracingActive && p.picStage === 'build';
      const gateActive = !p.solved && !p.tracingActive && p.picStage === 'gate';
      const picMinusCls = `math-pic-op-btn is-op-sub${opWaiting ? ' is-waiting' : ''}${gateActive ? ' is-gate-active' : ''}${p.picGateNudge ? ' is-gate-nudge' : ''}`;
      const capText = p.picStage === 'build' && !p.solved
        ? `${p.a}`
        : (p.picStage === 'gate' && !p.solved
          ? `${p.a} −`
          : (remSet.size < p.b
            ? `− ${remSet.size} / ${p.b}`
            : `${p.a - remSet.size}`));
      area.innerHTML = `
        <div class="math-group-box${hintsOn ? ' is-role-a' : ''}">
          ${renderCountableItems(p.a, 's', null, visual, true, hintsOn ? 'is-role-a' : '', { removedSet: remSet, subRemovePhase: inSubOp })}
          <span class="math-group-caption">${capText}</span>
        </div>
        <button type="button" class="${picMinusCls}" data-math-pic-op="sub"${gateActive ? ' data-math-gate="1"' : ''} aria-label="${gateActive ? 'Zmáčkni mínus a uber obrázky' : 'Mínus'}">
          <span aria-hidden="true">−</span>
        </button>
        ${touchHintHtml}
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
    if (prob.op === 'hands' || prob.level === 'numbers' || isNumberLineActive(ms, prob) || isBeadsActive(ms, prob)) return '';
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
    const ms = getMathState();

    // V režimu Rekenrek „Volný rozklad“ rovnice živě ukazuje levá + pravá = celek
    if (isBeadsExplore(ms, p)) {
      const cfg = ensureProblemBeadsState(p, false);
      const leftTotal = getBeadsLeftTotal(p);
      const rightTotal = Math.max(0, cfg.total - leftTotal);
      eq.innerHTML = `
        <span class="math-beads-eq-part is-left">${leftTotal}</span>
        <span>+</span>
        <span class="math-beads-eq-part is-right">${rightTotal}</span>
        <span>=</span>
        <span class="math-answer-slot is-solved">${cfg.total}</span>
      `;
      return;
    }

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
      const hintsOn = isHintsEnabled(ms);
      const isTracingCount = Boolean(p.tracingActive && p.traceStage === 'count');
      const eqBtnHtml = (!revealed && p.awaitingEquals)
        ? `<button type="button" class="math-eq-op-btn is-gate-active is-op-equals${p.equalsNudge ? ' is-gate-nudge' : ''}" id="btn-math-eq-equals" data-math-equals="1" aria-label="Zmáčkni rovná se"><span class="math-eq-op-sign" aria-hidden="true">=</span></button>`
        : `<button type="button" class="math-eq-speak-btn math-eq-op-plain" data-math-eq-speak="equals" aria-label="Rovná se">=</button>`;
      const slotReadyCls = (!revealed && p.readyForChoice) ? ' is-ready-choice' : '';
      const aCls = hintsOn
        ? `math-eq-role-a${isTracingCount ? ' is-active-step is-tracing-now' : (p.countStage === 'count' && !revealed ? ' is-active-step' : '')}`
        : `${isTracingCount ? 'is-tracing-now' : ''}`;
      eq.innerHTML = `
        <button type="button" class="math-eq-speak-btn ${aCls}" data-math-eq-speak="num" data-math-eq-val="${p.a}" aria-label="Číslo ${p.a}">${p.a}</button>
        ${eqBtnHtml}
        <button type="button" class="math-eq-speak-btn ${slotCls}${slotReadyCls}" data-math-eq-speak="answer" aria-label="${revealed ? `Výsledek ${p.answer}` : 'Nápověda k výsledku'}">${slotVal}</button>${resultVis}
      `;
    } else {
      const sign = p.op === 'add' ? '+' : '−';
      const opAria = p.op === 'sub' ? 'Mínus' : 'Plus';
      const hintsOn = isHintsEnabled(ms);
      const inLine = isNumberLineActive(ms, p);
      const inBeads = isBeadsActive(ms, p) && ms.beadsMode !== 'explore';
      const inPic = isPictureOpMode(ms, p);
      const isTracingA = Boolean(p.tracingActive && p.traceStage === 'a');
      const isTracingB = Boolean(p.tracingActive && p.traceStage === 'b');
      const inBuild = !revealed && (
        isTracingA
        || (inLine && p.lineStage === 'build')
        || (inBeads && p.beadsStage === 'build')
        || (inPic && p.picStage === 'build')
      );
      const inAnyGate = !revealed && !p.tracingActive && (
        (inBeads && p.beadsStage === 'gate')
        || (inPic && p.picStage === 'gate')
        || (inLine && p.lineStage === 'gate')
      );
      const isPicMirrorGate = Boolean(inAnyGate && inPic && p.picStage === 'gate');
      const gateNudge = Boolean((inBeads && p.beadsGateNudge) || (inPic && p.picGateNudge) || (inLine && p.lineGateNudge));
      const inSecondStep = !revealed && !p.readyForChoice && !p.awaitingEquals && (
        isTracingB
        || (inLine && p.lineStage === 'op' && ms.lineTwoStep !== false && p.lineMin === 0)
        || (inBeads && p.beadsStage === 'op' && ms.lineTwoStep !== false)
        || (inPic && p.picStage === 'op' && ms.lineTwoStep !== false)
      );
      const opGateCls = isPicMirrorGate
        ? `math-eq-op-btn is-gate-mirror is-op-${p.op}${gateNudge ? ' is-gate-nudge' : ''}`
        : `math-eq-op-btn is-gate-active is-op-${p.op}${gateNudge ? ' is-gate-nudge' : ''}`;
      const opHtml = inAnyGate
        ? `<button type="button" class="${opGateCls}" id="btn-math-eq-gate" data-math-gate="1" data-beads-gate="1" aria-label="Zmáčkni ${opAria.toLowerCase()}"><span class="math-eq-op-sign" aria-hidden="true">${sign}</span></button>`
        : `<button type="button" class="math-eq-speak-btn math-eq-op-plain${hintsOn ? ' math-eq-role-op' : ''}" data-math-eq-speak="op" aria-label="${opAria}">${sign}</button>`;
      const eqHtml = (!revealed && !p.tracingActive && p.awaitingEquals)
        ? `<button type="button" class="math-eq-op-btn is-gate-active is-op-equals${p.equalsNudge ? ' is-gate-nudge' : ''}" id="btn-math-eq-equals" data-math-equals="1" aria-label="Zmáčkni rovná se"><span class="math-eq-op-sign" aria-hidden="true">=</span></button>`
        : `<button type="button" class="math-eq-speak-btn math-eq-op-plain" data-math-eq-speak="equals" aria-label="Rovná se">=</button>`;
      const slotReadyCls = (!revealed && p.readyForChoice) ? ' is-ready-choice' : '';
      const aTraceCls = isTracingA ? ' is-tracing-now' : '';
      const bTraceCls = isTracingB ? ' is-tracing-now' : '';
      const aBtnCls = hintsOn
        ? `math-eq-speak-btn math-eq-role-a${inBuild ? ' is-active-step' : ''}${aTraceCls}`
        : `math-eq-speak-btn${aTraceCls}`;
      const bBtnCls = hintsOn
        ? `math-eq-speak-btn math-eq-role-b${inSecondStep ? ' is-active-step' : ''}${bTraceCls}`
        : `math-eq-speak-btn${bTraceCls}`;
      eq.innerHTML = `
        <button type="button" class="${aBtnCls}" data-math-eq-speak="num" data-math-eq-val="${p.a}" aria-label="Číslo ${p.a}">${p.a}</button>
        ${opHtml}
        <button type="button" class="${bBtnCls}" data-math-eq-speak="num" data-math-eq-val="${p.b}" aria-label="Číslo ${p.b}">${p.b}</button>
        ${eqHtml}
        <button type="button" class="math-eq-speak-btn ${slotCls}${slotReadyCls}" data-math-eq-speak="answer" aria-label="${revealed ? `Výsledek ${p.answer}` : 'Nápověda k výsledku'}">${slotVal}</button>${resultVis}
      `;
    }
  }

  function destroyResultRail() {
    if (resultRailInstance && typeof resultRailInstance.destroy === 'function') {
      resultRailInstance.destroy();
    }
    resultRailInstance = null;
  }

  function shouldTraceDigitNow(n) {
    if (!Number.isInteger(n) || n < 0 || n > 9) return false;
    if (!global.KlidnaRailCanvas || typeof global.KlidnaRailCanvas.create !== 'function') return false;
    const box = document.getElementById('math-trace-box');
    const canvas = document.getElementById('math-trace-canvas');
    return Boolean(box && canvas);
  }

  function shouldTraceInputDigit(ms, prob, which) {
    const st = ms || getMathState();
    const p = prob || currentProblem;
    if (!p || p.solved) return false;
    const depth = getTraceDepth(st);
    if (depth !== 'full') return false;
    if (which === 'count') {
      return p.level === 'count' && shouldTraceDigitNow(p.a);
    }
    if (p.level !== 'visual' || isNumbersOnlyMode(st, p) || isBeadsExplore(st, p)) return false;
    if (st.lineTwoStep === false) return false;
    const val = which === 'a' ? p.a : p.b;
    return shouldTraceDigitNow(val);
  }

  function shouldTraceResult(prob) {
    const ms = getMathState();
    const depth = getTraceDepth(ms);
    if (depth === 'off') return false;
    if (!prob || prob.level === 'hands') return false;
    if (prob.level === 'count' && depth !== 'result') return false;
    if (isBeadsExplore(ms, prob)) return false;
    return shouldTraceDigitNow(prob.answer);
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
        const stage = p.traceStage || 'result';
        const digitShown = p.tracedDone ? p.answer : (p.traceDigit !== null && p.traceDigit !== undefined ? p.traceDigit : p.answer);
        traceBox.classList.remove('hidden', 'is-trace-role-a', 'is-trace-role-b', 'is-trace-role-result', 'is-trace-role-count');
        traceBox.classList.add(`is-trace-role-${stage}`);
        traceBox.classList.toggle('is-traced-done', Boolean(p.tracedDone));
        const promptEl = document.getElementById('math-trace-prompt');
        if (promptEl) {
          promptEl.textContent = p.tracedDone ? `${digitShown} ✓` : `${digitShown}`;
        }
        const demoBtn = document.getElementById('btn-math-trace-demo');
        if (demoBtn) demoBtn.classList.toggle('hidden', Boolean(p.tracedDone));
      }
      return;
    }
    if (traceBox) {
      traceBox.classList.add('hidden');
      traceBox.classList.remove('is-traced-done', 'is-trace-role-a', 'is-trace-role-b', 'is-trace-role-result', 'is-trace-role-count');
    }
    const ms = getMathState();
    // V režimu „Bez karet (jen pomůcka)“ pro Dráhu/Korálky nebo v Korálky „Volný rozklad“ spodní karty skryjeme
    if (!shouldUseCards(ms, p)) {
      grid.classList.add('hidden');
      grid.classList.remove('is-locked-until-built');
      grid.innerHTML = '';
      return;
    }
    grid.classList.remove('hidden');
    const locked = isChoiceLocked(ms, p);
    grid.classList.toggle('is-locked-until-built', locked);
    if (grid.dataset) grid.dataset.count = String(p.choices.length);

    const visMode = ms.choiceVisual || 'objects';
    const effLvlForVis = isNumbersOnlyMode(ms, p) ? 'numbers' : p.level;

    grid.innerHTML = p.choices.map((val) => {
      const isWrong = p.wrongChoices.has(val);
      const isRight = p.solved && val === p.answer;
      const disabled = p.solved || isWrong;
      const visHtml = renderChoiceVisualHtml(val, p.obj, visMode, effLvlForVis);
      const cls = `math-choice-btn${visHtml ? ' has-visual' : ''}${locked ? ' is-locked' : ''}${isWrong ? ' is-faded' : ''}${isRight ? ' is-correct' : ''}`;
      return `<button type="button" class="${cls}" data-math-choice="${val}"${disabled ? ' disabled' : ''}${locked ? ' aria-disabled="true"' : ''}>${visHtml}<span class="math-choice-num">${val}</span></button>`;
    }).join('');
  }

  function renderStarBarAndStatus() {
    const ms = getMathState();
    const goal = ms.goalCount || 5;
    const starBar = document.getElementById('math-star-bar');
    const inBeadsExplore = isBeadsExplore(ms, currentProblem);
    if (starBar) {
      if (inBeadsExplore) {
        const icoExp = global.KlidnaIcons ? global.KlidnaIcons.svg('explore') : '';
        starBar.innerHTML = `<span class="math-explore-badge">${icoExp} Volné objevování (bez chyb)</span>`;
      } else if (global.KlidnaStarGoal) {
        starBar.innerHTML = global.KlidnaStarGoal.renderStarsHtml(sessionSolved, goal, {
          interactive: false,
          compact: goal > 5
        });
      }
    }

    const statusBar = document.getElementById('math-status-bar');
    if (!statusBar || !currentProblem) return;
    const p = currentProblem;

    if (inBeadsExplore) {
      statusBar.classList.remove('is-success');
      const cfg = ensureProblemBeadsState(p, false);
      const l = getBeadsLeftTotal(p);
      const r = Math.max(0, cfg.total - l);
      statusBar.innerHTML = `<span>Posouvej korálky sem a tam: <strong>${l} + ${r} = ${cfg.total}</strong>.</span>`;
      return;
    }

    const isLessonDone = p.solved && sessionSolved >= goal;

    const isNudge = !p.solved && (
      (isBeadsActive(ms, p) && Boolean(p.beadsNudgeDir))
      || (isNumberLineActive(ms, p) && Boolean(p.lineNudgeDir))
      || p.wrongChoices.size > 0
    );
    statusBar.classList.add('pas-cue');
    statusBar.classList.toggle('is-celebrate', isLessonDone);
    statusBar.classList.toggle('is-success', p.solved && !isLessonDone);
    statusBar.classList.toggle('is-nudge', isNudge);
    statusBar.classList.toggle('is-action', !p.solved && !isNudge);

    if (isLessonDone) {
      const starIco = global.KlidnaIcons ? global.KlidnaIcons.svg('star') : '';
      const resetIco = global.KlidnaIcons ? global.KlidnaIcons.svg('reset') : '';
      statusBar.innerHTML = `
        <span>${starIco} Výborně! Celá lekce splněna (${goal}/${goal})</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="new-series">${resetIco}<span class="ui-btn-lbl">Nová série</span></button>
      `;
    } else if (p.solved) {
      const starIco = global.KlidnaIcons ? global.KlidnaIcons.svg('star') : '';
      const nextIco = global.KlidnaIcons ? global.KlidnaIcons.svg('next') : '▶';
      const replayTxt = (isNumberLineActive(ms, p) || isBeadsActive(ms, p) || p.level === 'count' || p.level === 'visual')
        ? ' — můžeš si projet ještě jednou'
        : '';
      statusBar.innerHTML = `
        <span>${starIco} ${sessionSolved}/${goal} — Správně!${replayTxt}</span>
        <button type="button" class="btn btn-sm btn-primary" data-math-action="next"><span class="ui-btn-lbl">Další příklad</span>${nextIco}</button>
      `;
    } else if (p.tracingActive) {
      const numVal = p.traceDigit !== null && p.traceDigit !== undefined ? p.traceDigit : p.answer;
      statusBar.innerHTML = `<span><strong>${numVal}</strong></span>`;
    } else if (p.awaitingEquals) {
      statusBar.innerHTML = `<span><strong>=</strong></span>`;
    } else if (isBeadsActive(ms, p) && p.beadsNudgeDir) {
      const dirTip = p.beadsNudgeDir > 0
        ? 'Přidej ještě korálek dolů do výsledku.'
        : 'O kousek míň — vrať korálek nahoru.';
      statusBar.innerHTML = `<span>${dirTip}</span>`;
    } else if (isNumberLineActive(ms, p) && p.lineNudgeDir) {
      let dirTip = p.lineNudgeDir > 0
        ? 'Zkus dojet ještě kousek doprava.'
        : 'Zkus couvnout kousek doleva.';
      if (p.lineStage === 'build') {
        dirTip = `0 → ${p.a}`;
      }
      statusBar.innerHTML = `<span>${dirTip}</span>`;
    } else if (p.wrongChoices.size > 0) {
      statusBar.innerHTML = `<span>Zkus v klidu jiné číslo.</span>`;
    } else if (p.readyForChoice && shouldUseCards(ms, p)) {
      statusBar.innerHTML = `<span>?</span>`;
    } else {
      let hint = '';
      if (isBeadsActive(ms, p)) {
        const leftNow = getBeadsLeftTotal(p);
        if (p.beadsStage === 'build') {
          hint = `${leftNow} / ${p.a}`;
        } else if (p.beadsStage === 'gate') {
          hint = `${p.a} ${p.op === 'sub' ? '−' : '+'}`;
        } else {
          hint = `${leftNow}`;
        }
      } else if (isNumberLineActive(ms, p)) {
        if (p.lineMilestoneActive || p.lineStage === 'gate') {
          hint = `${p.a} ${p.op === 'sub' ? '−' : '+'}`;
        } else if (p.lineStage === 'build') {
          hint = `0 → ${p.a}`;
        } else {
          hint = `${p.a} ${p.op === 'sub' ? '−' : '+'} ${p.b}`;
        }
      } else if (isPictureOpMode(ms, p)) {
        if (p.picStage === 'build') {
          hint = `${p.countedOrder.size} / ${p.a}`;
        } else if (p.picStage === 'gate') {
          hint = `${p.a} ${p.op === 'sub' ? '−' : '+'}`;
        } else if (p.op === 'sub') {
          const remCnt = p.picRemoved instanceof Set ? p.picRemoved.size : 0;
          hint = `− ${remCnt} / ${p.b}`;
        } else {
          hint = `${p.countedOrder.size}`;
        }
      } else if (p.level === 'count') {
        hint = `${p.countedOrder.size} / ${p.a}`;
      } else if (p.level === 'hands') {
        if (p.handsOp === 'add') {
          const added = Math.max(0, p.placedCount - p.a);
          hint = `${p.a} + ${added} / ${p.b}`;
        } else if (p.handsOp === 'sub') {
          const rem = p.removedSlots ? p.removedSlots.size : 0;
          hint = `${p.a} − ${rem} / ${p.b}`;
        } else {
          hint = `${p.placedCount} / ${p.a}`;
        }
      } else if (isNumbersOnlyMode(ms, p)) {
        hint = `${p.a} ${p.op === 'sub' ? '−' : '+'} ${p.b} = ?`;
      }
      statusBar.innerHTML = hint ? `<span>${hint}</span>` : '';
    }
  }

  function normalizeCustomDraft() {
    const ms = getMathState();
    if (isSingleNumberCustomMode(ms)) {
      const a = Math.max(1, Math.min(10, Math.round(Number(customDraft.a) || 1)));
      customDraft = { a, op: 'add', b: 0 };
      return customDraft;
    }
    const maxCap = (ms.level === 'visual' && ms.visualMode !== 'objects') ? 20 : 10;
    const op = ms.level === 'hands'
      ? (ms.handsOp === 'sub' ? 'sub' : 'add')
      : (customDraft.op === 'sub' ? 'sub' : 'add');
    let a = Math.max(1, Math.min(maxCap, Math.round(Number(customDraft.a) || 1)));
    let b = Math.max(1, Math.min(maxCap, Math.round(Number(customDraft.b) || 1)));
    if (op === 'add') {
      if (a >= maxCap) a = maxCap - 1;
      b = Math.max(1, Math.min(maxCap - a, b));
    } else {
      if (ms.level === 'hands' && a < 2) a = 2;
      b = Math.max(1, Math.min(ms.level === 'hands' ? a - 1 : a, b));
    }
    customDraft = { a, op, b };
    return customDraft;
  }

  function renderCustomBarUI() {
    const ms = getMathState();
    const singleMode = isSingleNumberCustomMode(ms);
    const d = normalizeCustomDraft();
    const lblEl = document.getElementById('math-custom-lbl');
    const aEl = document.getElementById('math-custom-a');
    const bEl = document.getElementById('math-custom-b');
    const bWrap = document.getElementById('math-custom-b-wrap');
    const prevEl = document.getElementById('math-custom-preview');
    const opSeg = document.getElementById('math-custom-op-seg');
    if (lblEl) lblEl.textContent = singleMode ? 'Vlastní číslo:' : 'Vlastní příklad:';
    if (aEl) aEl.textContent = String(d.a);
    if (bEl) bEl.textContent = String(d.b);
    if (bWrap) bWrap.classList.toggle('hidden', singleMode);
    if (opSeg) {
      opSeg.classList.toggle('hidden', singleMode || ms.level === 'hands');
      opSeg.querySelectorAll('[data-custom-op]').forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.customOp === d.op ? 'true' : 'false');
      });
    }
    if (prevEl) {
      prevEl.classList.toggle('hidden', singleMode);
      const ans = d.op === 'add' ? (d.a + d.b) : (d.a - d.b);
      prevEl.textContent = `= ${ans}`;
    }
  }

  const TIER_DESCRIPTIONS = {
    1: 'Úroveň 1 z 5 (nejlehčí): Poznávání číslic a množství',
    2: 'Úroveň 2 z 5: Sčítání a odčítání s obrázky',
    3: 'Úroveň 3 z 5: Přechod od obrázků ke korálkům',
    4: 'Úroveň 4 z 5: Zrychlení počítání na číselné dráze',
    5: 'Úroveň 5 z 5 (nejtěžší): Počítání z hlavy s tichou pomocí'
  };

  function renderControlsUI() {
    const ms = getMathState();
    const effRange = getEffectiveRange(ms);
    const activeTier = getActiveTier(ms);
    const activeNum = Number(activeTier) || 2;

    document.querySelectorAll('#math-level-seg [data-math-tier]').forEach((b) => {
      const tNum = Number(b.dataset.mathTier) || 0;
      const isAct = b.dataset.mathTier === activeTier;
      b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      b.classList.toggle('is-step-active', isAct);
      b.classList.toggle('is-step-before', tNum > 0 && tNum < activeNum);
    });
    const descEl = document.getElementById('math-tier-desc');
    if (descEl) {
      descEl.textContent = TIER_DESCRIPTIONS[activeNum] || TIER_DESCRIPTIONS[2];
    }
    // Zpětná podpora pro případ starého DOMu v testech
    document.querySelectorAll('#math-level-seg [data-math-level]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.mathLevel === ms.level ? 'true' : 'false');
    });

    const tier1SubSeg = document.getElementById('math-tier1-sub-seg');
    if (tier1SubSeg) {
      tier1SubSeg.classList.toggle('hidden', activeTier !== '1');
      const curSub = ms.level === 'hands' ? 'hands' : 'count';
      tier1SubSeg.querySelectorAll('[data-math-tier1-sub]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.mathTier1Sub === curSub ? 'true' : 'false');
      });
    }

    document.querySelectorAll('#math-range-seg [data-math-range]').forEach((b) => {
      const val = Number(b.dataset.mathRange);
      const allow20 = (ms.level === 'visual' && ms.visualMode !== 'objects') || ms.level === 'numbers';
      const hide20 = val === 20 && !allow20;
      b.classList.toggle('hidden', hide20);
      b.setAttribute('aria-pressed', val === effRange ? 'true' : 'false');
    });

    const opSeg = document.getElementById('math-op-seg');
    if (opSeg) {
      opSeg.classList.toggle('hidden', activeTier === '1');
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

    const customToggleBtn = document.getElementById('btn-math-custom-toggle');
    const customBar = document.getElementById('math-custom-bar');
    const canCustom = !isBeadsExplore(ms);
    if (!canCustom) customBarOpen = false;
    if (customToggleBtn) {
      customToggleBtn.classList.toggle('hidden', !canCustom);
      customToggleBtn.setAttribute('aria-expanded', customBarOpen ? 'true' : 'false');
      customToggleBtn.classList.toggle('is-active', customBarOpen);
    }
    if (customBar) {
      customBar.classList.toggle('hidden', !canCustom || !customBarOpen);
      if (canCustom && customBarOpen) renderCustomBarUI();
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

  function setBeadsRowLeft(rowIdx, nextLeft, opts) {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    if (!isBeadsInteractive(ms, currentProblem)) return false;
    const cfg = ensureProblemBeadsState(currentProblem, false);
    const r = Number(rowIdx);
    if (!Number.isInteger(r) || r < 0 || r >= cfg.rows) return false;
    const clamped = Math.max(0, Math.min(cfg.perRow, Math.round(Number(nextLeft))));
    const prev = currentProblem.beadsLeft[r] || 0;
    if (clamped === prev) return false;

    const prevTotal = getBeadsLeftTotal(currentProblem);
    currentProblem.beadsLastPrevTotal = prevTotal;
    currentProblem.beadsLeft[r] = clamped;
    currentProblem.beadsMoved = true;
    currentProblem.beadsNudgeDir = 0;

    renderVisualArea();
    renderEquation();
    renderStarBarAndStatus();

    const o = opts || {};
    if (o.speak !== false) {
      const leftTotal = getBeadsLeftTotal(currentProblem);
      if (ms.beadsMode === 'explore') {
        speakBeadsDecomposition(leftTotal, Math.max(0, cfg.total - leftTotal), cfg.total);
      } else {
        speakNumber(leftTotal);
      }
    }
    return true;
  }

  function handleBeadTap(rowIdx, beadIdx) {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    if (!isBeadsInteractive(ms, currentProblem)) return false;
    const cfg = ensureProblemBeadsState(currentProblem, false);
    const r = Number(rowIdx);
    const i = Number(beadIdx);
    if (!Number.isInteger(r) || r < 0 || r >= cfg.rows) return false;
    if (!Number.isInteger(i) || i < 0 || i >= cfg.perRow) return false;

    const curLeft = currentProblem.beadsLeft[r] || 0;
    // Blokový posun jako na dřevěném Rekenreku: pravý korálek přisune blok doleva, levý odsune doprava
    const nextLeft = i >= curLeft ? (i + 1) : i;
    const nextTotal = getBeadsLeftTotal(currentProblem) - curLeft + nextLeft;
    const willSolveNow = ms.beadsMode !== 'explore'
      && ms.beadsAutoCheck !== false
      && !currentProblem.solved
      && nextTotal === currentProblem.answer;
    const changed = setBeadsRowLeft(r, nextLeft, { speak: !willSolveNow });
    if (changed) commitBeadsPosition();
    return changed;
  }

  function unlockCardsWithPrompt(prob, opts) {
    if (!prob || prob.solved || prob.readyForChoice) return false;
    const o = opts || {};
    const ms = getMathState();
    prob.awaitingEquals = false;
    prob.equalsNudge = false;
    prob.equalsClicks = 0;
    prob.readyForChoice = true;
    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();
    pulseResultAnchor();

    if (o.speak !== false && global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      if (o.fromEquals && typeof global.KlidnaAudio.speak === 'function') {
        global.KlidnaAudio.speak('Rovná se.', { kind: 'sentence' });
      } else if (typeof o.leadNumber === 'number') {
        speakNumber(o.leadNumber);
      }
    }
    return true;
  }

  function openEqualsGate(prob, opts) {
    if (!prob || prob.solved || prob.readyForChoice || prob.awaitingEquals) return false;
    const o = opts || {};
    const ms = getMathState();
    if (getCardLockMode(ms) !== 'after') {
      return unlockCardsWithPrompt(prob, o);
    }
    prob.awaitingEquals = true;
    prob.equalsNudge = false;
    prob.equalsClicks = 0;
    if (prob.level === 'count') prob.countStage = 'equals';
    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();
    pulseResultAnchor();

    if (o.speak !== false && global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      if (typeof o.leadNumber === 'number') {
        speakNumber(o.leadNumber);
      }
    }
    return true;
  }

  function nudgeEqualsGate() {
    if (!currentProblem || !currentProblem.awaitingEquals) return false;
    currentProblem.equalsNudge = true;
    currentProblem.equalsClicks = (currentProblem.equalsClicks || 0) + 1;
    renderEquation();
    renderStarBarAndStatus();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
  }

  function handleMathEqualsClick() {
    if (!currentProblem || currentProblem.solved || currentProblem.tracingActive || !currentProblem.awaitingEquals) return false;
    if (currentProblem.level === 'count') currentProblem.countStage = 'choice';
    return unlockCardsWithPrompt(currentProblem, { fromEquals: true });
  }

  function nudgeLineGate() {
    if (!currentProblem || currentProblem.lineStage !== 'gate') return false;
    currentProblem.lineGateNudge = true;
    currentProblem.lineGateClicks = (currentProblem.lineGateClicks || 0) + 1;
    renderEquation();
    renderStarBarAndStatus();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
  }

  function nudgeBeadsGate() {
    if (!currentProblem || currentProblem.beadsStage !== 'gate') return false;
    currentProblem.beadsGateNudge = true;
    currentProblem.beadsGateClicks = (currentProblem.beadsGateClicks || 0) + 1;
    renderVisualArea();
    renderEquation();
    renderStarBarAndStatus();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
  }

  function nudgePictureGate() {
    if (!currentProblem || currentProblem.picStage !== 'gate') return false;
    currentProblem.picGateNudge = true;
    currentProblem.picGateClicks = (currentProblem.picGateClicks || 0) + 1;
    renderEquation();
    renderStarBarAndStatus();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
  }

  function handleMathGateClick() {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();

    const speakOpTransition = (prob) => {
      if (!global.KlidnaAudio) return;
      global.KlidnaAudio.playGentleChime();
      const opTitle = prob.op === 'sub' ? 'Mínus.' : 'Plus.';
      if (typeof global.KlidnaAudio.speak === 'function') {
        global.KlidnaAudio.speak(opTitle, { kind: 'sentence' });
      }
    };

    // Větev 1: Korálky (Ú3)
    if (isBeadsActive(ms, currentProblem) && ms.beadsMode !== 'explore' && currentProblem.beadsStage === 'gate') {
      currentProblem.beadsStage = 'op';
      currentProblem.beadsGateNudge = false;
      currentProblem.beadsGateClicks = 0;
      currentProblem.beadsMoved = false;
      currentProblem.beadsWrongCount = 0;
      currentProblem.beadsNudgeDir = 0;

      const traceB = !currentProblem.tracedB && shouldTraceInputDigit(ms, currentProblem, 'b');
      if (traceB) {
        openDigitTracing(currentProblem, 'b', { silent: true });
      } else {
        renderVisualArea();
        renderEquation();
        renderStarBarAndStatus();
      }
      speakOpTransition(currentProblem, traceB);
      return true;
    }

    // Větev 2: Obrázky (Ú2)
    if (isPictureOpMode(ms, currentProblem) && currentProblem.picStage === 'gate') {
      currentProblem.picStage = 'op';
      currentProblem.picGateNudge = false;
      currentProblem.picGateClicks = 0;

      const traceB = !currentProblem.tracedB && shouldTraceInputDigit(ms, currentProblem, 'b');
      if (traceB) {
        openDigitTracing(currentProblem, 'b', { silent: true });
      } else {
        renderVisualArea();
        renderEquation();
        renderStarBarAndStatus();
      }
      speakOpTransition(currentProblem, traceB);
      return true;
    }

    // Větev 3: Dráha (Ú4)
    if (isNumberLineActive(ms, currentProblem) && currentProblem.lineStage === 'gate') {
      currentProblem.lineStage = 'op';
      currentProblem.linePos = currentProblem.a;
      currentProblem.lineFacingLeft = currentProblem.op === 'sub';
      currentProblem.lineGateNudge = false;
      currentProblem.lineGateClicks = 0;
      currentProblem.lineMoved = false;
      currentProblem.lineWrongCount = 0;
      currentProblem.lineNudgeDir = 0;

      const traceB = !currentProblem.tracedB && shouldTraceInputDigit(ms, currentProblem, 'b');
      if (traceB) {
        openDigitTracing(currentProblem, 'b', { silent: true });
      } else {
        renderVisualArea();
        renderEquation();
        renderStarBarAndStatus();
      }
      speakOpTransition(currentProblem, traceB);
      return true;
    }
    return false;
  }

  function handleBeadsGateClick() {
    return handleMathGateClick();
  }

  function setBeadsTrayCount(nextTotal, opts) {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    const isMental = isMentalBeadsActive(ms, currentProblem);
    if (!isBeadsInteractive(ms, currentProblem) || (!isMental && ms.beadsMode === 'explore')) return false;
    const cfg = ensureProblemBeadsState(currentProblem, false);
    const o = opts || {};

    if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) {
      nudgeEqualsGate();
      return false;
    }

    // Takt 2 (brána +/-): dokud dítě nezmáčkne plus/mínus, další korálky se nepřidávají (jemné připomenutí bez trestu)
    if (!currentProblem.solved && !isMental && currentProblem.beadsStage === 'gate') {
      nudgeBeadsGate();
      return false;
    }

    let clamped = Math.max(0, Math.min(cfg.total, Math.round(Number(nextTotal))));
    const inBuild = !currentProblem.solved && currentProblem.beadsStage === 'build';
    if (inBuild) {
      // Magnetická zarážka v Taktu 1: nejde přestřelit přes první číslo „a“
      clamped = Math.min(currentProblem.a, clamped);
    }

    const prevTotal = getBeadsLeftTotal(currentProblem);
    if (clamped === prevTotal) return false;

    currentProblem.beadsLastPrevTotal = prevTotal;
    currentProblem.beadsLeft = distributeBeadsToRows(clamped, cfg);
    currentProblem.beadsMoved = true;
    currentProblem.beadsNudgeDir = 0;

    // Takt 1 dokončen: dosaženo přesně „a“ modrých -> otevřeme bránu [ + ] / [ − ] s bezkolizní hláškou
    if (inBuild && clamped === currentProblem.a) {
      currentProblem.beadsStage = 'gate';
      currentProblem.beadsGateNudge = false;
      currentProblem.beadsGateClicks = 0;
      renderVisualArea();
      renderEquation();
      renderStarBarAndStatus();

      if (o.speak !== false && global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
        speakNumber(currentProblem.a);
      }
      return true;
    }

    renderVisualArea();
    renderEquation();
    renderStarBarAndStatus();

    const willHitAnswerNow = !inBuild
      && !currentProblem.solved
      && clamped === currentProblem.answer;
    if (o.speak !== false && !willHitAnswerNow) {
      speakNumber(clamped);
    }
    if (!inBuild && o.commit !== false) {
      commitBeadsPosition();
    }
    return true;
  }

  function handleTraySupplyTap() {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    const isMental = isMentalBeadsActive(ms, currentProblem);
    if (!isBeadsInteractive(ms, currentProblem) || (!isMental && ms.beadsMode === 'explore')) return false;
    if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) {
      nudgeEqualsGate();
      return false;
    }
    if (!currentProblem.solved && !isMental && currentProblem.beadsStage === 'gate') {
      nudgeBeadsGate();
      return false;
    }
    const cur = getBeadsLeftTotal(currentProblem);
    return setBeadsTrayCount(cur + 1);
  }

  function handleTraySlotTap(slotIdx) {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    const isMental = isMentalBeadsActive(ms, currentProblem);
    if (!isBeadsInteractive(ms, currentProblem) || (!isMental && ms.beadsMode === 'explore')) return false;
    if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) {
      nudgeEqualsGate();
      return false;
    }
    if (!currentProblem.solved && !isMental && currentProblem.beadsStage === 'gate') {
      nudgeBeadsGate();
      return false;
    }
    const idx = Number(slotIdx);
    const cfg = ensureProblemBeadsState(currentProblem, false);
    if (!Number.isInteger(idx) || idx < 0 || idx >= cfg.total) return false;
    const cur = getBeadsLeftTotal(currentProblem);
    // Prázdný důlek -> doplní zleva doprava až po tento důlek; obsazený -> odebere zprava od tohoto důlku nahoru
    const nextTotal = idx >= cur ? (idx + 1) : idx;
    return setBeadsTrayCount(nextTotal);
  }

  function commitBeadsPosition() {
    if (!currentProblem || currentProblem.tracingActive) return 'ignored';
    const ms = getMathState();
    const isMental = isMentalBeadsActive(ms, currentProblem);
    if (!isBeadsInteractive(ms, currentProblem)) return 'ignored';
    ensureProblemBeadsState(currentProblem, false);

    if (!isMental && ms.beadsMode === 'explore') return 'explore';
    if (currentProblem.solved) return 'replay';
    if (!currentProblem.beadsMoved) return 'not-moved';

    const leftTotal = getBeadsLeftTotal(currentProblem);
    if (leftTotal === currentProblem.answer) {
      currentProblem.beadsNudgeDir = 0;
      currentProblem.beadsWrongCount = 0;
      if (isMental) {
        if (global.KlidnaAudio) {
          global.KlidnaAudio.playGentleChime();
          speakNumber(leftTotal);
        }
        return 'mental-ready';
      }
      if (shouldUseCards(ms, currentProblem)) {
        openEqualsGate(currentProblem, { leadNumber: leftTotal });
        return currentProblem.awaitingEquals ? 'await-equals' : 'ready-choice';
      }
      if (shouldTraceResult(currentProblem)) {
        openResultTracing(currentProblem);
        return 'trace';
      }
      completeCurrentProblem();
      return 'solved';
    }

    // Postup správným směrem k cíli (třeba přidávání po 1 korálku 3 -> 4 -> 5 -> 6) NENÍ chyba!
    const prevTotal = typeof currentProblem.beadsLastPrevTotal === 'number'
      ? currentProblem.beadsLastPrevTotal
      : currentProblem.a;
    const steppingToward = currentProblem.op === 'add'
      ? (leftTotal < currentProblem.answer && leftTotal > prevTotal)
      : (leftTotal > currentProblem.answer && leftTotal < prevTotal);

    if (steppingToward) {
      currentProblem.beadsNudgeDir = 0;
      currentProblem.beadsWrongCount = 0;
      renderVisualArea();
      renderStarBarAndStatus();
      return 'progress';
    }

    // Teprve přestřel cíle nebo opačný směr dá jemný klidný ťuk
    currentProblem.beadsWrongCount = (currentProblem.beadsWrongCount || 0) + 1;
    currentProblem.beadsNudgeDir = leftTotal < currentProblem.answer ? 1 : -1;
    if (global.KlidnaAudio) {
      if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
      else global.KlidnaAudio.playSoftTap();
    }
    renderVisualArea();
    renderStarBarAndStatus();

    if (currentProblem.beadsWrongCount === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      const prompt = currentProblem.beadsNudgeDir > 0
        ? 'Přidej ještě korálek dolů.'
        : 'O kousek míň, vrať korálek nahoru.';
      global.KlidnaAudio.speak(prompt, { kind: 'sentence' });
    }
    return 'nudge';
  }

  function finishBuildMilestone(prob) {
    clearLineMilestoneTimer();
    if (!prob || prob.lineStage !== 'build') return false;
    const ms = getMathState();
    prob.lineMilestoneActive = false;
    prob.lineStage = isMentalLineActive(ms, prob) ? 'op' : 'gate';
    prob.linePos = prob.a;
    prob.lineMoved = false;
    prob.lineWrongCount = 0;
    prob.lineNudgeDir = 0;
    prob.lineGateNudge = false;
    prob.lineGateClicks = 0;
    prob.lineFacingLeft = prob.op === 'sub';
    if (currentProblem === prob) {
      renderVisualArea();
      renderEquation();
      renderStarBarAndStatus();
    }
    return true;
  }

  function triggerBuildMilestone(prob) {
    if (!prob || prob.lineStage !== 'build' || prob.lineMilestoneActive) return false;
    clearLineMilestoneTimer();
    prob.linePos = prob.a;
    prob.lineMilestoneActive = true;
    prob.lineMoved = false;
    prob.lineWrongCount = 0;
    prob.lineNudgeDir = 0;
    prob.lineFacingLeft = false;

    renderVisualArea();
    renderEquation();
    renderStarBarAndStatus();

    if (global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      speakNumber(prob.a);
    }

    const targetProb = prob;
    lineMilestoneTimer = setTimeout(() => {
      lineMilestoneTimer = null;
      if (currentProblem === targetProb && targetProb.lineStage === 'build') {
        finishBuildMilestone(targetProb);
      }
    }, 650);
    return true;
  }

  function flushLineMilestone() {
    if (currentProblem && currentProblem.lineMilestoneActive) {
      return finishBuildMilestone(currentProblem);
    }
    return false;
  }

  function moveNumberLineTo(targetVal, opts) {
    if (!currentProblem || currentProblem.tracingActive) return false;
    const ms = getMathState();
    const isMental = isMentalLineActive(ms, currentProblem);
    if (!isLineInteractive(ms, currentProblem)) return false;
    ensureProblemLineState(currentProblem);
    if (currentProblem.lineMilestoneActive) return false;
    if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) {
      nudgeEqualsGate();
      return false;
    }
    if (!currentProblem.solved && !isMental && currentProblem.lineStage === 'gate') {
      nudgeLineGate();
      return false;
    }
    const o = opts || {};
    let clamped = Math.max(currentProblem.lineMin, Math.min(currentProblem.lineMax, Math.round(Number(targetVal))));

    // Magnetická zarážka v 1. kroku (build): rychlý tah nikdy nepřejede přes výchozí číslo „a“!
    const hitBuildMilestone = currentProblem.lineStage === 'build'
      && !currentProblem.solved
      && clamped >= currentProblem.a;
    if (hitBuildMilestone) {
      clamped = currentProblem.a;
    }

    const prev = currentProblem.linePos;
    if (clamped === prev && !hitBuildMilestone) {
      if (o.speakEvenSame) speakNumber(clamped);
      return false;
    }

    const allowReverse = Boolean(currentProblem.solved) || !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
    if (o.fromDrag && !allowReverse) {
      const forwardRight = currentProblem.lineStage === 'build' || currentProblem.op === 'add';
      const isGoingBack = forwardRight ? (clamped < prev) : (clamped > prev);
      if (isGoingBack) return false;
    }

    currentProblem.lineFacingLeft = clamped < prev;
    currentProblem.linePos = clamped;
    currentProblem.lineMoved = true;
    currentProblem.lineNudgeDir = 0;

    if (hitBuildMilestone) {
      triggerBuildMilestone(currentProblem);
      return true;
    }

    const stage = document.getElementById('math-nline-stage');
    if (stage) stage.classList.remove('is-nudge-left', 'is-nudge-right');
    syncNumberLineDom(o.smoothFrac);
    if (o.speak !== false) speakNumber(clamped);
    return true;
  }

  function commitNumberLinePosition() {
    if (!currentProblem || currentProblem.tracingActive) return 'ignored';
    const ms = getMathState();
    const isMental = isMentalLineActive(ms, currentProblem);
    if (!isLineInteractive(ms, currentProblem)) return 'ignored';
    ensureProblemLineState(currentProblem);
    if (currentProblem.lineMilestoneActive) return 'stage1-done';
    if (!currentProblem.solved && !isMental && currentProblem.lineStage === 'gate') return 'gate';
    if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) return 'await-equals';
    syncNumberLineDom();

    // Po splnění příkladu jen klidné volné opakování (0 hvězdiček navíc, 0 chybového ťuku!)
    if (currentProblem.solved) return 'replay';

    // Krok 1 (2krokový režim od 0): nejprve dojet na modré výchozí číslo „a“
    if (currentProblem.lineStage === 'build') {
      if (!currentProblem.lineMoved && currentProblem.linePos !== currentProblem.a) return 'not-moved';
      if (currentProblem.linePos === currentProblem.a) {
        triggerBuildMilestone(currentProblem);
        return 'stage1-done';
      }

      currentProblem.lineWrongCount = (currentProblem.lineWrongCount || 0) + 1;
      currentProblem.lineNudgeDir = currentProblem.linePos < currentProblem.a ? 1 : -1;
      if (global.KlidnaAudio) {
        if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
        else global.KlidnaAudio.playSoftTap();
      }
      const stage = document.getElementById('math-nline-stage');
      if (stage) {
        stage.classList.toggle('is-nudge-right', currentProblem.lineNudgeDir > 0);
        stage.classList.toggle('is-nudge-left', currentProblem.lineNudgeDir < 0);
      }
      renderStarBarAndStatus();
      if (currentProblem.lineWrongCount === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
        global.KlidnaAudio.speak(`Dojeď nejdřív na ${numToWord(currentProblem.a)}.`, { kind: 'sentence' });
      }
      return 'nudge-build';
    }

    if (!currentProblem.lineMoved && currentProblem.linePos !== currentProblem.answer) return 'not-moved';

    if (currentProblem.linePos === currentProblem.answer) {
      currentProblem.lineNudgeDir = 0;
      if (isMental) {
        if (global.KlidnaAudio) global.KlidnaAudio.playGentleChime();
        return 'mental-ready';
      }
      if (shouldUseCards(ms, currentProblem)) {
        openEqualsGate(currentProblem, { leadNumber: currentProblem.answer });
        return currentProblem.awaitingEquals ? 'await-equals' : 'ready-choice';
      }
      if (shouldTraceResult(currentProblem)) {
        openResultTracing(currentProblem);
        return 'trace';
      }
      completeCurrentProblem();
      return 'solved';
    }

    // Klidná PAS odezva bez červeného křížku a bez násilného vracení jezdce
    currentProblem.lineWrongCount = (currentProblem.lineWrongCount || 0) + 1;
    currentProblem.lineNudgeDir = currentProblem.linePos < currentProblem.answer ? 1 : -1;
    if (global.KlidnaAudio) {
      if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
      else global.KlidnaAudio.playSoftTap();
    }
    const stage = document.getElementById('math-nline-stage');
    if (stage) {
      stage.classList.toggle('is-nudge-right', currentProblem.lineNudgeDir > 0);
      stage.classList.toggle('is-nudge-left', currentProblem.lineNudgeDir < 0);
    }
    renderStarBarAndStatus();

    if (currentProblem.lineWrongCount === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      const prompt = currentProblem.lineNudgeDir > 0
        ? 'Zkus jet ještě kousek dál.'
        : 'Zkus couvnout kousek zpátky.';
      global.KlidnaAudio.speak(prompt, { kind: 'sentence' });
    }
    return 'nudge';
  }

  function handleCountItemTap(slotKey) {
    if (!currentProblem || currentProblem.tracingActive) return;
    const ms = getMathState();
    const p = currentProblem;

    if (!p.solved && p.awaitingEquals) {
      if (isResultAnchorSlot(p, ms, slotKey)) {
        pulseResultAnchor();
        speakNumber(p.level === 'count' ? p.a : p.answer);
        return;
      }
      nudgeEqualsGate();
      return;
    }

    // 3taktová interaktivní logika pro Úroveň 2 Obrázky (+ i opravené −)
    if (isPictureOpMode(ms, p)) {
      ensureProblemPictureState(p, false);
      if (!p.solved && p.picStage === 'gate') {
        nudgePictureGate();
        return;
      }

      if (p.op === 'add') {
        const isRightGroup = String(slotKey || '').startsWith('b-');
        if (!p.solved && p.picStage === 'build' && isRightGroup) {
          // Pravá skupina čeká až po spočítání modré „a“ a stisku [ + ]
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          return;
        }
        const existing = p.countedOrder.get(slotKey);
        if (existing) {
          if (isResultAnchorSlot(p, ms, slotKey)) pulseResultAnchor();
          speakNumber(existing);
          return;
        }
        const nextNum = p.countedOrder.size + 1;
        p.countedOrder.set(slotKey, nextNum);

        // Konec Taktu 1 (všechny „a“ vlevo spočítány -> otevřeme bránu [ + ] v rovnici)
        if (!p.solved && p.picStage === 'build') {
          let cntA = 0;
          p.countedOrder.forEach((_v, k) => { if (String(k).startsWith('a-')) cntA += 1; });
          if (cntA >= p.a) {
            p.picStage = 'gate';
            p.picGateNudge = false;
            p.picGateClicks = 0;
            renderVisualArea();
            renderEquation();
            renderStarBarAndStatus();
            if (global.KlidnaAudio) {
              global.KlidnaAudio.playGentleChime();
              speakNumber(p.a);
            }
            return;
          }
        }

        // Konec Taktu 3 (všechny „a + b“ spočítány -> rozsvítíme tlačítko [ = ] v rovnici!)
        if (!p.solved && p.picStage === 'op' && p.countedOrder.size >= p.answer && !p.readyForChoice) {
          openEqualsGate(p, { leadNumber: nextNum });
          return;
        }

        renderVisualArea();
        speakNumber(nextNum);
        return;
      }

      // Interaktivní odčítání (3 − 2): Takt 1 spočítej všechny 3 -> Takt 2 [ − ] -> Takt 3 klikem odeber 2 pryč -> [ = ]!
      if (p.op === 'sub') {
        const idx = Number(String(slotKey || '').split('-')[1]);
        if (!Number.isInteger(idx) || idx < 0 || idx >= p.a) return;

        if (!p.solved && p.picStage === 'build') {
          const existing = p.countedOrder.get(slotKey);
          if (existing) {
            speakNumber(existing);
            return;
          }
          const nextNum = p.countedOrder.size + 1;
          p.countedOrder.set(slotKey, nextNum);
          if (p.countedOrder.size >= p.a) {
            p.picStage = 'gate';
            p.picGateNudge = false;
            p.picGateClicks = 0;
            renderVisualArea();
            renderEquation();
            renderStarBarAndStatus();
            if (global.KlidnaAudio) {
              global.KlidnaAudio.playGentleChime();
              speakNumber(p.a);
            }
            return;
          }
          renderVisualArea();
          speakNumber(nextNum);
          return;
        }

        // Takt 3 odčítání (picStage === 'op'): odebírání „b“ obrázků klikem pryč!
        if (!(p.picRemoved instanceof Set)) p.picRemoved = new Set();
        if (!p.solved && p.picRemoved.size < p.b) {
          if (p.picRemoved.has(idx)) {
            if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
            return;
          }
          p.picRemoved.add(idx);
          // Přečíslovat zbývající modré obrázky, ať dítě jasně vidí, kolik jich zbývá!
          p.countedOrder.clear();
          let remOrd = 0;
          for (let k = 0; k < p.a; k++) {
            if (!p.picRemoved.has(k)) {
              remOrd += 1;
              p.countedOrder.set(`s-${k}`, remOrd);
            }
          }
          if (p.picRemoved.size >= p.b && !p.readyForChoice) {
            openEqualsGate(p, { leadNumber: p.picRemoved.size });
            return;
          }
          renderVisualArea();
          renderStarBarAndStatus();
          speakNumber(p.picRemoved.size);
          return;
        }

        // Po odebrání všech „b“ si dítě může kdykoli kliknout na zbývající obrázky a spočítat si je
        if (!p.picRemoved.has(idx)) {
          const val = p.countedOrder.get(slotKey);
          if (isResultAnchorSlot(p, ms, slotKey)) pulseResultAnchor();
          if (val) speakNumber(val);
        }
        return;
      }
    }

    // Úroveň 1 (Poznej číslo — count): po spočítání všech „a“ obrázků otevřeme tlačítko [ = ]
    if (p.level === 'count' && !p.solved) {
      if (p.countStage === 'trace') return;
      const existing = p.countedOrder.get(slotKey);
      if (existing) {
        if (isResultAnchorSlot(p, ms, slotKey)) pulseResultAnchor();
        speakNumber(existing);
        return;
      }
      const nextNum = p.countedOrder.size + 1;
      p.countedOrder.set(slotKey, nextNum);
      if (p.countStage === 'count' && p.countedOrder.size >= p.a && !p.readyForChoice) {
        openEqualsGate(p, { leadNumber: nextNum });
        return;
      }
      renderVisualArea();
      speakNumber(nextNum);
      return;
    }

    // Replay
    const existing = p.countedOrder.get(slotKey);
    if (existing) {
      if (isResultAnchorSlot(p, ms, slotKey)) pulseResultAnchor();
      speakNumber(existing);
      return;
    }
    const nextNum = p.countedOrder.size + 1;
    p.countedOrder.set(slotKey, nextNum);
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
    if (typeof global.KlidnaStorage.recordDailyActivity === 'function') {
      global.KlidnaStorage.recordDailyActivity('math', 1);
    }

    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();
    pulseResultAnchor();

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
            const sliceIdx = parts.length > 2 ? 2 : (parts.length > 1 ? 1 : 0);
            const tail = parts.slice(sliceIdx).map((text) => ({ text, kind: 'sentence' }));
            global.KlidnaAudio.speakSequence(tail, { pauseMs: 160, onDone: finishSeriesAfterSpeech });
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

  function getTracePenColorForStage(stage) {
    const ms = getMathState();
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
    const fallback = (st.tracing && st.tracing.penColor) ? st.tracing.penColor : '#3c5a6e';
    if (!isHintsEnabled(ms)) return fallback;
    if (stage === 'a' || stage === 'count') return '#3c6e8f';
    if (stage === 'b') return '#c47c32';
    if (stage === 'result') return '#4e7a5d';
    return fallback;
  }

  function openDigitTracing(prob, stage, opts) {
    if (!prob || prob.solved) return false;
    const o = opts || {};
    const digit = (stage === 'a' || stage === 'count')
      ? prob.a
      : (stage === 'b' ? prob.b : prob.answer);
    if (!shouldTraceDigitNow(digit)) return false;

    if (stage === 'result') prob.pickedRight = true;
    if (stage === 'count') prob.countStage = 'trace';
    prob.tracingActive = true;
    prob.traceStage = stage;
    prob.traceDigit = digit;
    prob.tracedDone = false;

    if (!o.silent && global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      if (stage === 'result') {
        const ansText = `${capitalize(numToWord(digit))}.`;
        if (typeof global.KlidnaAudio.speakSequence === 'function') {
          global.KlidnaAudio.speakSequence([
            { text: ansText, kind: 'sentence' },
            { text: 'To je správně.', kind: 'sentence' }
          ], { pauseMs: 160 });
        } else {
          speakNumber(digit);
        }
      }
    }

    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();

    destroyResultRail();
    const canvas = document.getElementById('math-trace-canvas');
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
    const penColor = getTracePenColorForStage(stage);
    const colorDot = document.getElementById('math-trace-color-dot');
    if (colorDot) colorDot.style.background = penColor;

    if (canvas && global.KlidnaRailCanvas && typeof global.KlidnaRailCanvas.create === 'function') {
      const endGoalCue = !(st.tracing && st.tracing.endGoalCue === false);
      const targetProb = prob;
      resultRailInstance = global.KlidnaRailCanvas.create(canvas, {
        char: String(digit),
        width: 280,
        height: 210,
        penColor,
        endGoalCue,
        onComplete: () => {
          if (currentProblem === targetProb && targetProb.tracingActive && targetProb.traceStage === stage && !targetProb.solved) {
            handleDigitTraceComplete(targetProb, stage);
          }
        }
      });
    }
    return true;
  }

  function handleDigitTraceComplete(prob, stage) {
    if (!prob || currentProblem !== prob || prob.solved || !prob.tracingActive) return false;
    const activeStage = stage || prob.traceStage || 'result';
    destroyResultRail();
    prob.tracingActive = false;
    prob.traceStage = null;
    prob.traceDigit = null;

    if (activeStage === 'count') {
      prob.tracedA = true;
      prob.countStage = 'count';
      renderVisualArea();
      renderEquation();
      renderChoices();
      renderStarBarAndStatus();
      if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
        speakNumber(prob.a);
      }
      return true;
    }

    if (activeStage === 'a') {
      prob.tracedA = true;
      renderVisualArea();
      renderEquation();
      renderChoices();
      renderStarBarAndStatus();
      if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
        speakNumber(prob.a);
      }
      return true;
    }

    if (activeStage === 'b') {
      prob.tracedB = true;
      renderVisualArea();
      renderEquation();
      renderChoices();
      renderStarBarAndStatus();
      if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
        speakNumber(prob.b);
      }
      return true;
    }

    prob.tracedDone = true;
    completeCurrentProblem({ afterTrace: true });
    return true;
  }

  function maybeOpenInitialTrace(prob) {
    if (!prob || prob.solved) return false;
    const ms = getMathState();
    if (prob.level === 'count' && shouldTraceInputDigit(ms, prob, 'count')) {
      return openDigitTracing(prob, 'count', { silent: true });
    }
    if (prob.level === 'visual' && shouldTraceInputDigit(ms, prob, 'a')) {
      return openDigitTracing(prob, 'a', { silent: true });
    }
    return false;
  }

  function openResultTracing(prob) {
    return openDigitTracing(prob, 'result', { silent: false });
  }

  function completeActiveTrace() {
    if (!currentProblem || !currentProblem.tracingActive) return false;
    return handleDigitTraceComplete(currentProblem, currentProblem.traceStage);
  }

  function setMentalHintLevel(lvl) {
    if (!currentProblem) return false;
    const ms = getMathState();
    if (!isNumbersOnlyMode(ms, currentProblem)) return false;
    const fb = getMentalFallback(ms);
    if (fb === 'off') return false;
    const maxLvl = (fb === 'beads' || fb === 'line') ? 2 : 1;
    const clamped = Math.max(0, Math.min(maxLvl, Number(lvl) || 0));
    currentProblem.mentalHintLevel = clamped;
    currentProblem.hintRevealed = clamped >= 1;
    if (clamped === 2) {
      if (fb === 'beads') ensureProblemBeadsState(currentProblem, true);
      else if (fb === 'line') ensureProblemLineState(currentProblem, true);
    }
    renderVisualArea();
    renderEquation();
    renderChoices();
    renderStarBarAndStatus();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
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
      global.KlidnaAudio.speak(prompt, { kind: 'sentence' });
    }
  }

  function handleChoiceTap(val) {
    if (!currentProblem || currentProblem.solved || currentProblem.tracingActive) return;
    const ms = getMathState();
    if (currentProblem.awaitingEquals) {
      nudgeEqualsGate();
      return;
    }
    if (isChoiceLocked(ms, currentProblem)) {
      if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      const statusBar = document.getElementById('math-status-bar');
      if (statusBar) {
        statusBar.innerHTML = '<span>Nejdřív poskládej příklad nahoře — pak se čísla dole odemknou.</span>';
      }
      return;
    }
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
    clearLineMilestoneTimer();
    clearResultPulseTimer();
    destroyResultRail();
    generateProblem();
    renderAll();
    maybeOpenInitialTrace(currentProblem);
    prewarmCurrentProblem(currentProblem);
    if (shouldSpeak) speakProblemPrompt(currentProblem);
  }

  /* Etapa 5.32: Chytrá 3-stavová reakce na klik na [ ? ] / výsledek v rovnici (nikdy neprozradí!) */
  function handleEquationAnswerClick() {
    if (!currentProblem) return 'none';
    const p = currentProblem;
    const ms = getMathState();
    if (p.solved || p.pickedRight) {
      const parts = buildSolvedSpeechParts(p);
      const lastLine = parts[parts.length - 1] || `${capitalize(numToWord(p.answer))}.`;
      if (global.KlidnaAudio) global.KlidnaAudio.speak(lastLine, { kind: 'sentence' });
      return 'solved';
    }
    if (p.awaitingEquals) {
      nudgeEqualsGate();
      return 'equals';
    }
    if (p.readyForChoice && shouldUseCards(ms, p)) {
      const qTxt = p.op === 'sub' ? 'Kolik zbývá?' : 'Kolik je celkem?';
      if (global.KlidnaAudio) global.KlidnaAudio.speak(qTxt, { kind: 'sentence' });
      pulseResultAnchor();
      const grid = document.getElementById('math-choices-grid');
      if (grid && grid.classList) {
        grid.classList.remove('is-choices-cue');
        grid.classList.add('is-choices-cue');
        setTimeout(() => { try { grid.classList.remove('is-choices-cue'); } catch (_e) { /* ignore */ } }, 680);
      }
      return 'ready';
    }
    // Příklad se teprve staví: zopakujeme otázku a jemně pulzneme aktivní prvek pod rovnicí
    speakProblemPrompt(p);
    const visual = document.getElementById('math-visual-area');
    if (visual && visual.classList) {
      visual.classList.remove('is-guide-highlight');
      visual.classList.add('is-guide-highlight');
      setTimeout(() => { try { visual.classList.remove('is-guide-highlight'); } catch (_e) { /* ignore */ } }, 900);
    }
    return 'prompt';
  }

  let sessionSavedSettings = null;

  function syncSessionSnapshot(patch) {
    if (!sessionSavedSettings || !patch || typeof patch !== 'object') return;
    Object.assign(sessionSavedSettings, patch);
  }

  function restoreSessionSettings() {
    if (!sessionSavedSettings) return;
    const ms = getMathState();
    const snap = sessionSavedSettings;
    sessionSavedSettings = null;
    ms.level = snap.level;
    ms.handsOp = snap.handsOp;
    ms.range = snap.range;
    ms.op = snap.op;
    ms.goalCount = snap.goalCount;
    ms.choiceCount = snap.choiceCount;
    ms.choiceVisual = snap.choiceVisual;
    ms.traceDepth = snap.traceDepth;
    ms.traceResult = snap.traceResult;
    ms.visualMode = snap.visualMode;
    ms.beadsMode = snap.beadsMode;
  }

  /* Architektonický háček pro Etapu 3.5 (Denní plán úkolů / TEACCH Mise) — dočasně přepíná bez přepsání trvalého nastavení uživatele! */
  function startSession(opts) {
    const cfg = opts || {};
    const ms = getMathState();
    if (!sessionSavedSettings) {
      sessionSavedSettings = {
        level: ms.level,
        handsOp: ms.handsOp,
        range: ms.range,
        op: ms.op,
        goalCount: ms.goalCount,
        choiceCount: ms.choiceCount,
        choiceVisual: ms.choiceVisual,
        traceDepth: getTraceDepth(ms),
        traceResult: getTraceDepth(ms) !== 'off',
        visualMode: ms.visualMode,
        beadsMode: ms.beadsMode
      };
    }
    if (['hands', 'count', 'visual', 'numbers'].includes(cfg.level)) ms.level = cfg.level;
    if (['fill', 'add', 'sub'].includes(cfg.handsOp)) ms.handsOp = cfg.handsOp;
    if ([5, 10, 20].includes(Number(cfg.range))) ms.range = Number(cfg.range);
    if (['add', 'sub', 'mix'].includes(cfg.op)) ms.op = cfg.op;
    const cfgGoal = Math.round(Number(cfg.goalCount));
    if (Number.isFinite(cfgGoal) && cfgGoal >= 1 && cfgGoal <= 20) ms.goalCount = cfgGoal;
    if ([2, 3, 4].includes(Number(cfg.choiceCount))) ms.choiceCount = Number(cfg.choiceCount);
    if (['objects', 'dots', 'number'].includes(cfg.choiceVisual)) ms.choiceVisual = cfg.choiceVisual;
    if (['full', 'result', 'off'].includes(cfg.traceDepth)) {
      ms.traceDepth = cfg.traceDepth;
      ms.traceResult = cfg.traceDepth !== 'off';
    } else if (typeof cfg.traceResult === 'boolean') {
      ms.traceResult = cfg.traceResult;
      ms.traceDepth = cfg.traceResult ? 'full' : 'off';
    }
    if (['objects', 'line', 'beads', 'numbers'].includes(cfg.visualMode)) ms.visualMode = cfg.visualMode;
    if (ms.level === 'numbers') {
      ms.level = 'visual';
      if (!cfg.visualMode || cfg.visualMode === 'objects') ms.visualMode = 'numbers';
    }
    if (ms.visualMode === 'beads') ms.beadsMode = 'problem';
    sessionSolved = 0;
    sessionCallback = typeof cfg.onComplete === 'function' ? cfg.onComplete : null;
    startNewProblem(Boolean(cfg.speak));
  }

  /* ---------- Eventy ---------- */

  function bindEvents() {
    const levelSeg = document.getElementById('math-level-seg');
    if (levelSeg) {
      levelSeg.addEventListener('click', (ev) => {
        const tierBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-tier]') : null;
        if (tierBtn) {
          const ms = getMathState();
          applyMathTier(ms, tierBtn.dataset.mathTier);
          sessionSolved = 0;
          global.KlidnaStorage.save();
          startNewProblem(false);
          if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
            global.KlidnaModuleDrawer.refresh();
          }
          return;
        }
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-level]') : null;
        if (!btn) return;
        const ms = getMathState();
        ms.level = btn.dataset.mathLevel;
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(false);
        if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
          global.KlidnaModuleDrawer.refresh();
        }
      });
    }

    const tier1SubSeg = document.getElementById('math-tier1-sub-seg');
    if (tier1SubSeg) {
      tier1SubSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-tier1-sub]') : null;
        if (!btn) return;
        const ms = getMathState();
        applyMathTier(ms, '1', btn.dataset.mathTier1Sub);
        sessionSolved = 0;
        global.KlidnaStorage.save();
        startNewProblem(false);
        if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
          global.KlidnaModuleDrawer.refresh();
        }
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

    const vModeSeg = document.getElementById('math-visual-mode-seg');
    if (vModeSeg) {
      vModeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-math-visual-mode]') : null;
        if (!btn) return;
        const ms = getMathState();
        const nextMode = btn.dataset.mathVisualMode;
        ms.visualMode = ['objects', 'line', 'beads', 'numbers'].includes(nextMode) ? nextMode : 'objects';
        global.KlidnaStorage.save();
        if (currentProblem) {
          ensureProblemLineState(currentProblem, false);
          ensureProblemBeadsState(currentProblem, false);
          ensureProblemPictureState(currentProblem, false);
        }
        renderAll();
        if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
          global.KlidnaModuleDrawer.refresh();
        }
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      });
    }

    const customToggleBtn = document.getElementById('btn-math-custom-toggle');
    if (customToggleBtn) {
      customToggleBtn.addEventListener('click', () => {
        customBarOpen = !customBarOpen;
        if (customBarOpen && currentProblem) {
          if (currentProblem.op === 'add' || currentProblem.op === 'sub') {
            customDraft = { a: currentProblem.a, op: currentProblem.op, b: currentProblem.b };
          } else {
            customDraft = { a: currentProblem.a || 3, op: currentProblem.handsOp === 'sub' ? 'sub' : 'add', b: currentProblem.b || 2 };
          }
        }
        renderControlsUI();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      });
    }

    const customBar = document.getElementById('math-custom-bar');
    if (customBar) {
      customBar.addEventListener('click', (ev) => {
        const stepBtn = ev.target && ev.target.closest ? ev.target.closest('[data-custom-step]') : null;
        if (stepBtn) {
          const act = stepBtn.dataset.customStep;
          normalizeCustomDraft();
          if (act === 'a-inc') customDraft.a += 1;
          else if (act === 'a-dec') customDraft.a -= 1;
          else if (act === 'b-inc') customDraft.b += 1;
          else if (act === 'b-dec') customDraft.b -= 1;
          renderCustomBarUI();
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          return;
        }
        const opBtn = ev.target && ev.target.closest ? ev.target.closest('[data-custom-op]') : null;
        if (opBtn) {
          customDraft.op = opBtn.dataset.customOp === 'sub' ? 'sub' : 'add';
          renderCustomBarUI();
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          return;
        }
        const applyBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-math-custom-apply') : null;
        if (applyBtn) {
          const d = normalizeCustomDraft();
          applyCustomProblem(d.a, d.op, d.b, { speak: true });
          return;
        }
        const closeBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-math-custom-close') : null;
        if (closeBtn) {
          customBarOpen = false;
          renderControlsUI();
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        }
      });
    }

    const visualArea = document.getElementById('math-visual-area');
    if (visualArea) {
      // 🧮 Interakce Posuvných korálků Rekenrek (blokové ťuknutí i tažení po tyči — Etapa 5.15)
      let beadsDrag = null; // { pointerId, rowIdx, beadIdx, startX, didDrag, changedDuringDrag }

      // 🛣 Interakce Živé číselné dráhy (tažení prstem s 3% hysterezí i přímé klepnutí na zastávku — Etapa 5.14)
      let nlineDrag = null; // { pointerId, startX, moved, lastStop }
      const NLINE_HYSTERESIS = 0.03;

      const calcLineFracFromClientX = (clientX) => {
        const rail = document.getElementById('math-nline-rail');
        if (!rail || typeof rail.getBoundingClientRect !== 'function') return null;
        const rect = rail.getBoundingClientRect();
        if (!rect || !(rect.width > 0)) return null;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      };

      const resolveStopWithHysteresis = (frac, min, max, curStop) => {
        const span = Math.max(1, max - min);
        const exact = min + frac * span;
        const nearest = Math.max(min, Math.min(max, Math.round(exact)));
        if (nearest === curStop) return curStop;
        const boundaryFrac = ((curStop + nearest) / 2 - min) / span;
        if (nearest > curStop && frac < boundaryFrac + NLINE_HYSTERESIS) return curStop;
        if (nearest < curStop && frac > boundaryFrac - NLINE_HYSTERESIS) return curStop;
        return nearest;
      };

      // Počítání obrázků přejetím prstu tam a zpět v Úrovni 1 a 2 (1 → 2 → 3 ↔ 2 → 1, Cesta B)
      let mathScrub = null; // { pointerId, lastSlotKey, lastAt, moved }
      let suppressMathClickUntil = 0;

      resetActiveDrags = () => {
        beadsDrag = null;
        nlineDrag = null;
        mathScrub = null;
        clearMathScrubHighlight();
      };

      const clearMathScrubHighlight = () => {
        visualArea.querySelectorAll('.math-item-btn.is-scrub-active').forEach((el) => {
          el.classList.remove('is-scrub-active');
        });
      };

      const touchMathScrubItem = (itemBtn, isFirst) => {
        if (!itemBtn || itemBtn.disabled) return;
        const slotKey = itemBtn.dataset.mathItem;
        const ms = getMathState();
        if (!slotKey || !currentProblem || currentProblem.tracingActive || currentProblem.level === 'hands' || isNumbersOnlyMode(ms, currentProblem)) return;
        if (mathScrub && mathScrub.lastSlotKey === slotKey) return;

        const now = Date.now();
        if (!isFirst && mathScrub && now - mathScrub.lastAt < 140) return;

        // V Úrovni 1 (Poznej číslo) i Úrovni 2 (Obrázky) sdílí přejetí prstem stejnou logiku s handleCountItemTap
        if (isPictureOpMode(ms, currentProblem) || currentProblem.level === 'count') {
          const existing = currentProblem.countedOrder.get(slotKey);
          const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
          if (currentProblem.level === 'count' && existing && !allowReverse && !isFirst) return;
          if (mathScrub) {
            mathScrub.lastSlotKey = slotKey;
            mathScrub.lastAt = now;
            if (!isFirst) {
              mathScrub.moved = true;
              suppressMathClickUntil = now + 350;
            }
          }
          handleCountItemTap(slotKey);
          const freshBtn = visualArea.querySelector(`.math-item-btn[data-math-item="${slotKey}"]`);
          if (freshBtn) freshBtn.classList.add('is-scrub-active');
          return;
        }

        const existing = currentProblem.countedOrder.get(slotKey);
        const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());

        if (existing) {
          if (!allowReverse && !isFirst) return;
          if (mathScrub) {
            mathScrub.lastSlotKey = slotKey;
            mathScrub.lastAt = now;
            if (!isFirst) {
              mathScrub.moved = true;
              suppressMathClickUntil = now + 350;
            }
          }
          clearMathScrubHighlight();
          itemBtn.classList.add('is-scrub-active');
          speakNumber(existing);
          return;
        }

        const nextNum = currentProblem.countedOrder.size + 1;
        currentProblem.countedOrder.set(slotKey, nextNum);
        if (mathScrub) {
          mathScrub.lastSlotKey = slotKey;
          mathScrub.lastAt = now;
          if (!isFirst) {
            mathScrub.moved = true;
            suppressMathClickUntil = now + 350;
          }
        }
        renderVisualArea();
        const freshBtn = visualArea.querySelector(`.math-item-btn[data-math-item="${slotKey}"]`);
        if (freshBtn) freshBtn.classList.add('is-scrub-active');
        speakNumber(nextNum);
      };

      // 1 delegovaný listener pro tiché znovuzvýraznění výsledkového obrázku/korálku při najetí myší na PC
      visualArea.addEventListener('pointerover', (ev) => {
        if (!currentProblem || currentProblem.tracingActive) return;
        if (ev.pointerType && ev.pointerType !== 'mouse') return;
        const anchor = ev.target && ev.target.closest
          ? ev.target.closest('.math-item-btn.is-result-anchor, .math-tray-cell.is-result-anchor')
          : null;
        if (!anchor) return;
        const fromEl = ev.relatedTarget;
        if (fromEl && typeof anchor.contains === 'function' && anchor.contains(fromEl)) return;
        pulseResultAnchor({ fromHover: true });
      });

      visualArea.addEventListener('pointerdown', (ev) => {
        if (!currentProblem || currentProblem.tracingActive) return;
        if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;

        // Větev 0: Posuvné korálky Rekenrek (relativní tah od chyceného korálku — 0 skákání!)
        if (isBeadsInteractive(getMathState(), currentProblem)) {
          const beadBtn = ev.target && ev.target.closest ? ev.target.closest('.math-bead[data-bead-row]') : null;
          if (!beadBtn) return;
          const rIdx = Number(beadBtn.dataset.beadRow);
          const bIdx = Number(beadBtn.dataset.beadIdx);
          const startLeft = (Array.isArray(currentProblem.beadsLeft) ? currentProblem.beadsLeft[rIdx] : 0) || 0;
          beadsDrag = {
            pointerId: ev.pointerId,
            rowIdx: rIdx,
            beadIdx: bIdx,
            startX: ev.clientX || 0,
            startLeft,
            startTotal: getBeadsLeftTotal(currentProblem),
            beadWasLeft: bIdx < startLeft,
            didDrag: false,
            changedDuringDrag: false
          };
          return;
        }

        // Větev 1: Živá číselná dráha (Ú4 i záchranná pomoc v Ú5)
        if (isLineInteractive(getMathState(), currentProblem)) {
          const lineStage = ev.target && ev.target.closest ? ev.target.closest('#math-nline-stage') : null;
          if (!lineStage) return;
          ensureProblemLineState(currentProblem);
          if (currentProblem.lineMilestoneActive) return;
          const isMental = isMentalLineActive(getMathState(), currentProblem);
          if (!currentProblem.solved && !isMental && currentProblem.awaitingEquals) {
            nudgeEqualsGate();
            return;
          }
          if (!currentProblem.solved && !isMental && currentProblem.lineStage === 'gate') {
            nudgeLineGate();
            return;
          }
          const stopBtn = ev.target && ev.target.closest ? ev.target.closest('[data-nline-stop]') : null;
          const frac = calcLineFracFromClientX(ev.clientX);
          nlineDrag = {
            pointerId: ev.pointerId,
            startX: ev.clientX,
            moved: false
          };
          if (typeof lineStage.setPointerCapture === 'function' && ev.pointerId !== undefined) {
            try { lineStage.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
          }
          if (stopBtn) {
            const targetV = Number(stopBtn.dataset.nlineStop);
            if (Number.isFinite(targetV)) {
              const moved = moveNumberLineTo(targetV, { speakEvenSame: true });
              if (!moved) currentProblem.lineMoved = true;
              nlineDrag.moved = true;
            }
          } else if (frac !== null) {
            const span = Math.max(1, currentProblem.lineMax - currentProblem.lineMin);
            const targetV = Math.max(currentProblem.lineMin, Math.min(currentProblem.lineMax, Math.round(currentProblem.lineMin + frac * span)));
            if (targetV !== currentProblem.linePos) {
              moveNumberLineTo(targetV, { smoothFrac: frac });
              nlineDrag.moved = true;
            } else {
              syncNumberLineDom(frac);
            }
          }
          return;
        }

        // Větev 2: Obrázkové počítání prstem (Úroveň 1 a 2 v režimu Obrázky)
        if (currentProblem.level === 'hands' || currentProblem.level === 'numbers') return;
        const itemBtn = ev.target && ev.target.closest ? ev.target.closest('.math-item-btn[data-math-item]') : null;
        if (!itemBtn || itemBtn.disabled) return;
        mathScrub = { pointerId: ev.pointerId, lastSlotKey: '', lastAt: 0, moved: false };
        touchMathScrubItem(itemBtn, true);
      });

      if (typeof document.addEventListener === 'function') {
        document.addEventListener('pointermove', (ev) => {
          if (beadsDrag) {
            if (beadsDrag.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== beadsDrag.pointerId) return;
            if (!currentProblem || currentProblem.tracingActive) { beadsDrag = null; return; }
            const dx = (ev.clientX || 0) - beadsDrag.startX;
            if (!beadsDrag.didDrag && Math.abs(dx) < 16) return;
            beadsDrag.didDrag = true;
            // Relativní posun přesně chyceného bloku (bez skákání podle šířky celé tyče!)
            let targetLeft = beadsDrag.startLeft;
            if (!beadsDrag.beadWasLeft) {
              // Chycený korálek byl vpravo: tah doleva přisune přesně blok po tento korálek; návrat doprava vrátí zpět
              if (dx <= -18) targetLeft = beadsDrag.beadIdx + 1;
              else if (dx >= 12) targetLeft = beadsDrag.startLeft;
              else return;
            } else {
              // Chycený korálek byl vlevo: tah doprava odsune přesně blok od tohoto korálku; návrat doleva vrátí zpět
              if (dx >= 18) targetLeft = beadsDrag.beadIdx;
              else if (dx <= -12) targetLeft = beadsDrag.startLeft;
              else return;
            }
            if (setBeadsRowLeft(beadsDrag.rowIdx, targetLeft, { speak: false })) {
              beadsDrag.changedDuringDrag = true;
            }
            return;
          }
          if (nlineDrag) {
            if (nlineDrag.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== nlineDrag.pointerId) return;
            if (!currentProblem || currentProblem.tracingActive || currentProblem.lineMilestoneActive) { nlineDrag = null; return; }
            const frac = calcLineFracFromClientX(ev.clientX);
            if (frac === null) return;
            if (Math.abs((ev.clientX || 0) - (nlineDrag.startX || 0)) > 6) {
              nlineDrag.moved = true;
            }
            const nextStop = resolveStopWithHysteresis(frac, currentProblem.lineMin, currentProblem.lineMax, currentProblem.linePos);
            if (nextStop !== currentProblem.linePos) {
              moveNumberLineTo(nextStop, { fromDrag: true, smoothFrac: frac });
              if (currentProblem.lineMilestoneActive) {
                nlineDrag = null;
                return;
              }
            } else {
              const span = Math.max(1, currentProblem.lineMax - currentProblem.lineMin);
              let clampedFrac = frac;
              if (currentProblem.lineStage === 'build' && !currentProblem.solved) {
                const maxBuildFrac = (currentProblem.a - currentProblem.lineMin) / span;
                clampedFrac = Math.min(maxBuildFrac, clampedFrac);
              }
              const allowReverse = Boolean(currentProblem.solved) || !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
              if (!allowReverse) {
                const curFrac = (currentProblem.linePos - currentProblem.lineMin) / span;
                const forwardRight = currentProblem.lineStage === 'build' || currentProblem.op === 'add';
                clampedFrac = forwardRight ? Math.max(curFrac, clampedFrac) : Math.min(curFrac, clampedFrac);
              }
              syncNumberLineDom(clampedFrac);
            }
            return;
          }
          if (!mathScrub) return;
          if (mathScrub.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== mathScrub.pointerId) return;
          if (typeof document.elementFromPoint !== 'function') return;
          const hit = document.elementFromPoint(ev.clientX, ev.clientY);
          const itemBtn = hit && hit.closest ? hit.closest('.math-item-btn[data-math-item]') : null;
          if (itemBtn && visualArea.contains(itemBtn)) {
            touchMathScrubItem(itemBtn, false);
          }
        });
      }

      const endMathScrub = (ev) => {
        if (beadsDrag) {
          if (beadsDrag.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== beadsDrag.pointerId) return;
          const snap = beadsDrag;
          beadsDrag = null;
          suppressMathClickUntil = Date.now() + 320;
          if (!snap.didDrag) {
            handleBeadTap(snap.rowIdx, snap.beadIdx);
          } else if (snap.changedDuringDrag && currentProblem) {
            const ms = getMathState();
            const cfg = ensureProblemBeadsState(currentProblem, false);
            const leftTotal = getBeadsLeftTotal(currentProblem);
            currentProblem.beadsLastPrevTotal = snap.startTotal;
            const willSolveNow = ms.beadsMode !== 'explore'
              && getCardLockMode(ms) === 'off'
              && !currentProblem.solved
              && leftTotal === currentProblem.answer;
            if (ms.beadsMode === 'explore') {
              speakBeadsDecomposition(leftTotal, Math.max(0, cfg.total - leftTotal), cfg.total);
            } else if (!willSolveNow) {
              speakNumber(leftTotal);
            }
            commitBeadsPosition();
          }
          return;
        }
        if (nlineDrag) {
          if (nlineDrag.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== nlineDrag.pointerId) return;
          const hadMove = nlineDrag.moved;
          nlineDrag = null;
          suppressMathClickUntil = Date.now() + 320;
          if (hadMove) {
            commitNumberLinePosition();
          } else {
            syncNumberLineDom();
          }
          return;
        }
        if (!mathScrub) return;
        if (mathScrub.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== mathScrub.pointerId) return;
        if (mathScrub.lastSlotKey) suppressMathClickUntil = Date.now() + 350;
        mathScrub = null;
        setTimeout(clearMathScrubHighlight, 360);
      };
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('pointerup', endMathScrub);
        document.addEventListener('pointercancel', endMathScrub);
      }

      visualArea.addEventListener('click', (ev) => {
        const beadsModeBtn = ev.target && ev.target.closest ? ev.target.closest('[data-beads-mode]') : null;
        if (beadsModeBtn) {
          const ms = getMathState();
          ms.beadsMode = beadsModeBtn.dataset.beadsMode === 'explore' ? 'explore' : 'problem';
          global.KlidnaStorage.save();
          if (currentProblem) ensureProblemBeadsState(currentProblem, true);
          renderAll();
          if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
            global.KlidnaModuleDrawer.refresh();
          }
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          return;
        }
        if (Date.now() < suppressMathClickUntil) return;
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        // Funkční kulaté znaménko (+) mezi obrázky / (−) za řadou obrázků (Etapa 5.32)
        const picOpBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-pic-op]') : null;
        if (picOpBtn && currentProblem) {
          if (picOpBtn.dataset.mathGate === '1') {
            handleMathGateClick();
            return;
          }
          if (picOpBtn.classList) {
            picOpBtn.classList.remove('is-eq-pulse');
            picOpBtn.classList.add('is-eq-pulse');
            setTimeout(() => { try { picOpBtn.classList.remove('is-eq-pulse'); } catch (_e) { /* ignore */ } }, 360);
          }
          if (global.KlidnaAudio) {
            global.KlidnaAudio.speak(picOpBtn.dataset.mathPicOp === 'sub' ? 'Mínus.' : 'Plus.', { kind: 'sentence' });
          }
          return;
        }
        // Úroveň 5 „Z hlavy“: 2stupňová 💡 Pomoc (0 -> 1 kostky -> 2 korálky/dráha) & klikatelné kostky
        const hintLvlBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-hint-level]') : null;
        if (hintLvlBtn && currentProblem) {
          setMentalHintLevel(Number(hintLvlBtn.dataset.mathHintLevel));
          return;
        }
        const peekBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-peek-hint]') : null;
        if (peekBtn && currentProblem) {
          setMentalHintLevel(peekBtn.dataset.mathPeekHint === '1' ? 1 : 0);
          return;
        }
        const dieBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-die-val]') : null;
        if (dieBtn && currentProblem) {
          const val = Number(dieBtn.dataset.mathDieVal);
          dieBtn.classList.remove('is-die-ping');
          dieBtn.classList.add('is-die-ping');
          setTimeout(() => { try { dieBtn.classList.remove('is-die-ping'); } catch (_e) { /* ignore */ } }, 360);
          if (Number.isFinite(val)) speakNumber(val);
          return;
        }
        // 2patrová Sčítací deska s korálky (Ú3 Příklady i záchranná pomoc v Ú5)
        if (currentProblem && isBeadsInteractive(getMathState(), currentProblem) && (isMentalBeadsActive(getMathState(), currentProblem) || getMathState().beadsMode !== 'explore')) {
          const gateBtn = ev.target && ev.target.closest ? ev.target.closest('[data-beads-gate]') : null;
          if (gateBtn) {
            handleBeadsGateClick();
            return;
          }
          const supplyBtn = ev.target && ev.target.closest ? ev.target.closest('[data-bead-supply]') : null;
          if (supplyBtn) {
            handleTraySupplyTap();
            return;
          }
          const slotBtn = ev.target && ev.target.closest ? ev.target.closest('[data-tray-slot]') : null;
          if (slotBtn) {
            handleTraySlotTap(Number(slotBtn.dataset.traySlot));
            return;
          }
          return;
        }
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
        // Přetahování korálků v 2patrové Sčítací desce (Ú3 i záchranná pomoc v Ú5)
        global.KlidnaDrag.attach(visualArea, {
          selector: '.math-tray-supply-bead[data-bead-supply]',
          holdMs: 0,
          dropPadding: 34,
          canDrag: () => Boolean(currentProblem && !currentProblem.tracingActive && currentProblem.beadsStage !== 'gate' && !currentProblem.awaitingEquals && isBeadsInteractive(getMathState(), currentProblem) && (isMentalBeadsActive(getMathState(), currentProblem) || getMathState().beadsMode !== 'explore')),
          getDropTarget: () => document.getElementById('math-beads-result'),
          onDrop: () => {
            handleTraySupplyTap();
          }
        });
        global.KlidnaDrag.attach(visualArea, {
          selector: '.math-tray-slot.is-filled[data-tray-slot]',
          holdMs: 0,
          dropPadding: 34,
          canDrag: () => Boolean(currentProblem && !currentProblem.tracingActive && currentProblem.beadsStage !== 'gate' && !currentProblem.awaitingEquals && isBeadsInteractive(getMathState(), currentProblem) && (isMentalBeadsActive(getMathState(), currentProblem) || getMathState().beadsMode !== 'explore')),
          getDropTarget: () => document.getElementById('math-beads-supply'),
          onDrop: () => {
            if (!currentProblem) return;
            const cur = getBeadsLeftTotal(currentProblem);
            setBeadsTrayCount(cur - 1);
          }
        });
      }
    }

    const eqRow = document.getElementById('math-equation-row');
    if (eqRow) {
      eqRow.addEventListener('click', (ev) => {
        const eqBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-equals]') : null;
        if (eqBtn) {
          handleMathEqualsClick();
          return;
        }
        const gateBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-gate], [data-beads-gate]') : null;
        if (gateBtn) {
          handleMathGateClick();
          return;
        }
        const spkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-math-eq-speak]') : null;
        if (spkBtn && currentProblem) {
          if (spkBtn.classList) {
            spkBtn.classList.remove('is-eq-pulse');
            spkBtn.classList.add('is-eq-pulse');
            setTimeout(() => { try { spkBtn.classList.remove('is-eq-pulse'); } catch (_e) { /* ignore */ } }, 360);
          }
          const role = spkBtn.dataset.mathEqSpeak;
          if (role === 'num') {
            const val = Number(spkBtn.dataset.mathEqVal);
            if (Number.isFinite(val)) speakNumber(val);
          } else if (role === 'op') {
            if (global.KlidnaAudio) {
              global.KlidnaAudio.speak(currentProblem.op === 'sub' ? 'Mínus.' : 'Plus.', { kind: 'sentence' });
            }
          } else if (role === 'equals') {
            if (global.KlidnaAudio) {
              global.KlidnaAudio.speak('Rovná se.', { kind: 'sentence' });
            }
          } else if (role === 'answer') {
            handleEquationAnswerClick();
          }
        }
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
          canDrag: (btn) => !btn.disabled && currentProblem && !currentProblem.solved && !isChoiceLocked(getMathState(), currentProblem),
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
        const nextOn = getMentalFallback(ms) === 'off';
        ms.showDotsHint = nextOn;
        ms.numbersHintMode = nextOn ? 'peek' : 'off';
        ms.mentalFallback = nextOn ? 'beads' : 'off';
        global.KlidnaStorage.save();
        renderAll();
      });
    }

    const speakBtn = document.getElementById('btn-math-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => {
        if (!currentProblem) return;
        const ms = getMathState();
        if (isBeadsExplore(ms, currentProblem)) {
          const cfg = ensureProblemBeadsState(currentProblem, false);
          const l = getBeadsLeftTotal(currentProblem);
          speakBeadsDecomposition(l, Math.max(0, cfg.total - l), cfg.total);
          return;
        }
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

    const traceColorBtn = document.getElementById('btn-math-trace-color');
    if (traceColorBtn) {
      const TRACE_PALETTE = ['#3c5a6e', '#4e7a5d', '#c87d55', '#7e6394'];
      traceColorBtn.addEventListener('click', () => {
        const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
        if (!st) return;
        if (!st.tracing || typeof st.tracing !== 'object') st.tracing = {};
        const cur = String(st.tracing.penColor || '#3c5a6e').toLowerCase();
        const curIdx = TRACE_PALETTE.indexOf(cur);
        const nextHex = TRACE_PALETTE[(curIdx + 1) % TRACE_PALETTE.length];
        st.tracing.penColor = nextHex;
        global.KlidnaStorage.save();
        const dot = document.getElementById('math-trace-color-dot');
        if (dot) dot.style.background = nextHex;
        if (resultRailInstance && typeof resultRailInstance.setPenColor === 'function') {
          resultRailInstance.setPenColor(nextHex);
        }
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      });
    }
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('math', {
      title: 'Nastavení: Matematika',
      getTitle: () => {
        const ms = getMathState();
        const tier = getActiveTier(ms);
        const names = {
          1: ms.level === 'hands' ? '1 · Čísla (Na místa)' : '1 · Čísla (Poznej)',
          2: '2 · Obrázky',
          3: ms.beadsMode === 'explore' ? '3 · Korálky (Rozklad)' : '3 · Korálky',
          4: '4 · Dráha',
          5: '5 · Z hlavy'
        };
        return `Nastavení: Matematika · ${names[tier] || 'Počítání'}`;
      },
      subtitle: 'Zobrazeny jsou jen volby pro aktuální úroveň. Vše se ukládá ihned.',
      getItems: () => {
        const ms = getMathState();
        const effRange = getEffectiveRange(ms);
        const curChoices = getChoiceCount(ms);
        const curChoiceVis = ms.choiceVisual || 'objects';
        const curResVis = ms.showResultVisual !== false;
        const curTraceDepth = getTraceDepth(ms);
        const curMentalFallback = getMentalFallback(ms);
        const curGoal = [3, 5, 10].includes(Number(ms.goalCount)) ? Number(ms.goalCount) : 5;
        const curPhotos = ms.useCustomPhotos !== false;
        const curHints = isHintsEnabled(ms);
        const curLineTwoStep = ms.lineTwoStep !== false;
        const curCardLock = getCardLockMode(ms);
        const curLineArcs = ms.lineShowArcs !== false;
        const curLineDots = ms.lineShowDots !== false;
        const curBeadsMode = ms.beadsMode === 'explore' ? 'explore' : 'problem';

        return [
          {
            id: 'math-trace-depth',
            type: 'segmented',
            label: 'Obtahování číslic prstem (0–9)',
            hint: '„Plný“ obtahuje čísla příkladu i výsledek (10–20 se přeskakuje). „Jen výsledek“ obtahuje až vybraný výsledek.',
            visible: () => getMathState().level !== 'hands' && !isBeadsExplore(getMathState()),
            getValue: () => getTraceDepth(getMathState()),
            options: [
              { value: 'full', label: 'Plný (a, b, =)' },
              { value: 'result', label: 'Jen výsledek' },
              { value: 'off', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.traceDepth = ['full', 'result', 'off'].includes(val) ? val : 'full';
              st.traceResult = st.traceDepth !== 'off';
              syncSessionSnapshot({ traceDepth: st.traceDepth, traceResult: st.traceResult });
              global.KlidnaStorage.save();
              if (currentProblem && currentProblem.tracingActive) {
                const stage = currentProblem.traceStage;
                const cancelNow = st.traceDepth === 'off' || (st.traceDepth === 'result' && (stage === 'a' || stage === 'b' || stage === 'count'));
                if (cancelNow) {
                  destroyResultRail();
                  currentProblem.tracingActive = false;
                  currentProblem.traceStage = null;
                  currentProblem.traceDigit = null;
                  if (stage === 'count') currentProblem.countStage = 'count';
                  if (stage === 'result') completeCurrentProblem({ afterTrace: true });
                  else renderAll();
                }
              }
            }
          },
          {
            id: 'math-mental-fallback',
            type: 'segmented',
            label: 'Záchranná pomoc v Ú5 (tlačítko Pomoc)',
            hint: '1. klik ukáže hrací kostky, 2. klik rozbalí vybranou pomůcku jen pro tento 1 příklad (u dalšího se sama schová).',
            visible: () => isNumbersOnlyMode(getMathState()),
            getValue: () => curMentalFallback,
            options: [
              { value: 'beads', label: 'Korálky' },
              { value: 'line', label: 'Dráha' },
              { value: 'dice', label: 'Jen kostky' },
              { value: 'off', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.mentalFallback = ['beads', 'line', 'dice', 'off'].includes(val) ? val : 'beads';
              st.numbersHintMode = st.mentalFallback === 'off' ? 'off' : 'peek';
              st.showDotsHint = st.mentalFallback !== 'off';
              global.KlidnaStorage.save();
              if (currentProblem) {
                if (st.mentalFallback === 'off') {
                  currentProblem.mentalHintLevel = 0;
                  currentProblem.hintRevealed = false;
                } else if (st.mentalFallback === 'dice' && currentProblem.mentalHintLevel > 1) {
                  currentProblem.mentalHintLevel = 1;
                }
              }
              renderAll();
            }
          },
          {
            id: 'math-card-lock',
            type: 'segmented',
            label: 'Výběr odpovědi (karty dole)',
            hint: '„Po poskládání“ drží karty ztlumené do kliku na (=). „Bez karet“ stačí u Korálků a Dráhy poskládat výsledek.',
            visible: () => {
              const st = getMathState();
              return st.level !== 'hands' && !isBeadsExplore(st) && !isNumbersOnlyMode(st);
            },
            getValue: () => curCardLock,
            options: [
              { value: 'after', label: 'Po poskládání' },
              { value: 'always', label: 'Hned aktivní' },
              { value: 'off', label: 'Bez karet (jen pomůcka)', hidden: getMathState().level === 'count' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.cardLockMode = ['after', 'always', 'off'].includes(val) ? val : 'after';
              st.lineAutoCheck = st.cardLockMode === 'off';
              st.beadsAutoCheck = st.cardLockMode === 'off';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'math-hints',
            type: 'segmented',
            label: 'Barevné a směrové nápovědy',
            hint: 'Zapnuto: první číslo modře, přidání/ubrání jantarově + šipky. Vypnuto: čistý vzhled pro pokročilé.',
            visible: () => {
              const st = getMathState();
              if (st.level === 'hands' && st.handsOp !== 'fill') return true;
              return (st.level === 'visual' || st.level === 'numbers') && !isBeadsExplore(st);
            },
            getValue: () => String(curHints),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.mathHints = val === 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'math-beads-mode',
            type: 'segmented',
            label: 'Korálky: Režim',
            hint: 'Volný rozklad nechá dítě bez chyb zkoumat, jak poskládat 5, 10 nebo 20.',
            visible: () => isBeadsActive(getMathState()),
            getValue: () => curBeadsMode,
            options: [
              { value: 'problem', label: 'Příklady (+ / −)' },
              { value: 'explore', label: 'Volný rozklad' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.beadsMode = val === 'explore' ? 'explore' : 'problem';
              syncSessionSnapshot({ beadsMode: st.beadsMode });
              global.KlidnaStorage.save();
              if (currentProblem) ensureProblemBeadsState(currentProblem, true);
              renderAll();
            }
          },
          {
            id: 'math-line-twostep',
            type: 'segmented',
            label: 'Stavba příkladu od 0 (vč. + / −)',
            hint: '„Od 0“ nechá dítě nejdřív postavit první číslo a zmáčknout + / − (Obrázky, Korálky i Dráha). Pro pokročilé lze začít rovnou od prvního čísla.',
            visible: () => {
              const st = getMathState();
              return isPictureOpMode(st) || isNumberLineActive(st) || (isBeadsActive(st) && st.beadsMode !== 'explore');
            },
            getValue: () => String(curLineTwoStep),
            options: [
              { value: 'true', label: 'Od 0 (celý postup)' },
              { value: 'false', label: 'Rovnou z prvního čísla' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.lineTwoStep = val === 'true';
              global.KlidnaStorage.save();
              if (currentProblem) {
                ensureProblemLineState(currentProblem, true);
                ensureProblemBeadsState(currentProblem, true);
                ensureProblemPictureState(currentProblem, true);
              }
              renderAll();
            }
          },
          {
            id: 'math-line-arcs',
            type: 'segmented',
            label: 'Dráha: Oblouky skoků',
            hint: 'Když oblouky vypnete, dítě si skoky počítá samo bez nápovědy.',
            visible: () => isNumberLineActive(getMathState()),
            getValue: () => String(curLineArcs),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.lineShowArcs = val === 'true';
              global.KlidnaStorage.save();
              renderVisualArea();
            }
          },
          {
            id: 'math-line-dots',
            type: 'segmented',
            label: 'Dráha: Tečky pod čísly',
            hint: 'Ukazuje množství teček pod zastávkami 0–10. Později můžete vypnout pro čistá čísla.',
            visible: () => isNumberLineActive(getMathState()),
            getValue: () => String(curLineDots),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.lineShowDots = val === 'true';
              global.KlidnaStorage.save();
              renderVisualArea();
            }
          },
          {
            id: 'math-choice-visual',
            type: 'segmented',
            label: 'Tlačítka odpovědí (schůdky k číslům)',
            hint: 'Začni obrázky + číslem, pak uber na tečky (mezistupeň) a nakonec jen číslo. Nad 5 se automaticky použijí přehledné 5-tečky.',
            visible: () => {
              const st = getMathState();
              if (st.level === 'hands' || isBeadsExplore(st)) return false;
              if ((isNumberLineActive(st) || isBeadsActive(st)) && getCardLockMode(st) === 'off') return false;
              return true;
            },
            getValue: () => curChoiceVis,
            options: [
              { value: 'objects', label: 'Obrázky + číslo' },
              { value: 'dots', label: 'Tečky + číslo' },
              { value: 'number', label: 'Jen číslo' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.choiceVisual = val;
              syncSessionSnapshot({ choiceVisual: st.choiceVisual });
              global.KlidnaStorage.save();
              renderChoices();
            }
          },
          {
            id: 'math-result-visual',
            type: 'segmented',
            label: 'Ukázat po splnění obrázek výsledku',
            hint: 'Vedle výsledku rovnice (2 + 1 = 3) rozsvítí všechny obrázky pohromadě.',
            visible: () => {
              const st = getMathState();
              return (st.level === 'count' || st.level === 'visual') && !isNumberLineActive(st) && !isBeadsActive(st) && !isNumbersOnlyMode(st);
            },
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
            label: 'Rozsah čísel',
            hint: 'Pro začátek doporučujeme do 5. Rozsah do 20 funguje pro Korálky, Dráhu i Z hlavy.',
            getValue: () => String(effRange),
            options: [
              { value: '5', label: 'do 5' },
              { value: '10', label: 'do 10' },
              { value: '20', label: 'do 20', hidden: !(ms.level === 'visual' && ms.visualMode !== 'objects') && ms.level !== 'numbers' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.range = Number(val) || 5;
              syncSessionSnapshot({ range: st.range });
              global.KlidnaStorage.save();
              startNewProblem(false);
            }
          },
          {
            id: 'math-choices',
            type: 'segmented',
            label: 'Počet možností v odpovědích',
            hint: 'Méně karet znamená menší stres a snazší soustředění.',
            visible: () => {
              const st = getMathState();
              if (st.level === 'hands' || isBeadsExplore(st)) return false;
              if ((isNumberLineActive(st) || isBeadsActive(st)) && getCardLockMode(st) === 'off') return false;
              return true;
            },
            getValue: () => String(curChoices),
            options: [
              { value: '2', label: '2 možnosti' },
              { value: '3', label: '3 možnosti' },
              { value: '4', label: '4 možnosti' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.choiceCount = Number(val) || 4;
              syncSessionSnapshot({ choiceCount: st.choiceCount });
              global.KlidnaStorage.save();
              startNewProblem(false);
            }
          },
          {
            id: 'math-goal',
            type: 'segmented',
            label: 'Délka lekce (počet příkladů)',
            hint: 'Kolik příkladů zbývá do klidné pochvaly (přesýpací hvězdičky).',
            visible: () => !isBeadsExplore(getMathState()),
            getValue: () => String(curGoal),
            options: [
              { value: '3', label: '3 příklady' },
              { value: '5', label: '5 příkladů' },
              { value: '10', label: '10 příkladů' }
            ],
            onChange: (val) => {
              const st = getMathState();
              st.goalCount = Number(val) || 5;
              syncSessionSnapshot({ goalCount: st.goalCount });
              sessionSolved = Math.min(sessionSolved, st.goalCount);
              global.KlidnaStorage.save();
              renderStarBarAndStatus();
            }
          },
          {
            id: 'math-custom-photos',
            type: 'segmented',
            label: 'Vlastní fotky v Úrovni 1–2',
            hint: 'Počítat vlastní vyfocené hračky nebo ovoce z CardStudia je pro mozek snazší.',
            visible: () => {
              const st = getMathState();
              return !isNumbersOnlyMode(st) && !isNumberLineActive(st) && !isBeadsActive(st);
            },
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
            id: 'math-reverse-scrub',
            type: 'segmented',
            label: 'Opakování přejetím zpět (obrázky i dráha)',
            hint: 'Dítě může prstem přejíždět tam i zpět a znovu slyšet čísla.',
            visible: () => {
              const st = getMathState();
              return !isBeadsActive(st) && !isNumbersOnlyMode(st) && (st.level === 'count' || st.level === 'visual' || isNumberLineActive(st));
            },
            getValue: () => String(!(global.KlidnaStorage.getState().reverseScrubEnabled === false)),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Jen dopředu' }
            ],
            onChange: (val) => {
              global.KlidnaStorage.getState().reverseScrubEnabled = (val !== 'false');
              global.KlidnaStorage.save();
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
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'beads', global.KlidnaI18n.t('modMathTitle'));
          else titleEl.textContent = global.KlidnaI18n.t('modMathTitle');
        }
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
        clearLineMilestoneTimer();
        clearResultPulseTimer();
        destroyResultRail();
        const hadSession = Boolean(sessionSavedSettings);
        sessionCallback = null;
        restoreSessionSettings();
        if (hadSession || (currentProblem && currentProblem.tracingActive)) {
          currentProblem = null;
        }
        if (typeof resetActiveDrags === 'function') resetActiveDrags();
        if (guideHighlightTimer) {
          clearTimeout(guideHighlightTimer);
          guideHighlightTimer = null;
        }
        if (global.KlidnaAudio) global.KlidnaAudio.stopAll();
      }
    });
  }

  function endSession() {
    sessionCallback = null;
    const hadSession = Boolean(sessionSavedSettings);
    restoreSessionSettings();
    if (hadSession) currentProblem = null;
  }

  global.KlidnaMathModule = {
    init,
    startSession,
    endSession,
    startNewProblem,
    applyCustomProblem,
    getActiveTier,
    applyMathTier,
    handleHandsPlaceOne,
    handleHandsRemoveOne,
    handleCountItemTap,
    handleChoiceTap,
    handleMathGateClick,
    handleMathEqualsClick,
    handleEquationAnswerClick,
    completeActiveTrace,
    setMentalHintLevel,
    formatCountPhrase,
    buildSolvedSpeechParts,
    renderChoiceVisualHtml,
    isNumberLineActive,
    computeNumberLineRange,
    moveNumberLineTo,
    commitNumberLinePosition,
    flushLineMilestone,
    isBeadsActive,
    getBeadsConfig,
    getBeadsLeftTotal,
    setBeadsRowLeft,
    handleBeadTap,
    setBeadsTrayCount,
    handleTraySupplyTap,
    handleTraySlotTap,
    handleBeadsGateClick,
    commitBeadsPosition,
    isResultAnchorSlot,
    pulseResultAnchor,
    getResultRail: () => resultRailInstance,
    getCurrentProblem: () => currentProblem
  };
})(window);
