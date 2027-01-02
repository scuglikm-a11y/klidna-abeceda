/* ==========================================================================
   JÁDRO: Úložiště stavu, XSS ochrana, Export/Import JSON & Tovární reset
   ========================================================================== */

(function (global) {
  'use strict';

  function getStorageKey() {
    const lang = global.KlidnaI18n ? global.KlidnaI18n.getLang() : 'cs';
    return `klidna_v2_${lang}`;
  }

  function sanitizeImageDataUrl(val) {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed) return '';
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  const DEFAULT_MODULE_ORDER = ['tracing', 'sentences', 'math', 'colorsShapes', 'calendar', 'wordsAac'];

  function sanitizeModuleOrder(rawOrder) {
    const out = [];
    const seen = new Set();
    if (Array.isArray(rawOrder)) {
      rawOrder.forEach((id) => {
        if (typeof id === 'string' && DEFAULT_MODULE_ORDER.includes(id) && !seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      });
    }
    DEFAULT_MODULE_ORDER.forEach((id) => {
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    });
    return out;
  }

  function createDefaultState() {
    return {
      version: 2,
      lang: 'cs',
      theme: 'haven-pas',
      soundEnabled: true,
      voiceId: 'kasandra',       // 'kasandra' | 'jirka' | 'detsky' | 'system'
      systemVoiceUri: '',        // preferovaný lokální český hlas tabletu (Web Speech, Etapa 5.11)
      speechRate: 'calm',        // 'slow' | 'calm' | 'normal'
      letterPronunciation: 'phonetic', // 'phonetic' | 'name'
      parentGateEnabled: true,
      parentHoldMs: 1000,         // 600 | 1000 (výchozí 1 s) | 2000 — délka podržení rodičovských tlačítek a Odemknout
      showParentTips: true,
      rewardStyle: 'pas',        // 'calm' (🌿 Tichá) | 'pas' (⭐ Veselá PAS) | 'playful' (🎉 Hravá)
      riderIcon: 'dot',          // 'dot' (● výchozí PAS) | 'car' | 'train' | 'ladybug' (Etapa 5.12)
      reverseScrubEnabled: true, // true = obousměrné opakování přejetím zpět (věty, slabiky, počítání)
      nudge: {
        delaySec: 0,             // 0 = vypnuto | 30 | 45 | 60 (Etapa 5.4: Klidný návrat k úkolu)
        mode: 'voice'            // 'tone' (🔔 jen tón) | 'voice' (🗣 klidný hlas se jménem)
      },
      childName: '',
      childNameSpeech: '',       // volitelná fonetická výslovnost jména jen pro hlas (na obrazovce zůstává childName)
      childNameSyllables: '',    // volitelné slabiky 1. pádu pro Magnet, Věty a A4 tisk (např. LU-KÁŠ)
      onboardingDone: false,     // Etapa 5.27: tichý 30s úvodní průvodce (jen pro nové spuštění)
      visibleModules: {
        tracing: true,
        sentences: true,
        math: true,
        colorsShapes: true,
        calendar: true,
        wordsAac: true
      },
      moduleOrder: DEFAULT_MODULE_ORDER.slice(),
      // Sdílená sada aktivních písmen pro Věty i Opisování ([] = všech 42 českých písmen)
      learning: {
        activeLetters: []
      },
      // Nastavení modulu Skládání slov a vět
      sentences: {
        blocks: [{ id: 'blk-1', letters: [], groups: [], color: '', locked: false }],
        activeBlockIndex: 0,
        editSyllablesMode: false,
        showQuickSyllables: true,
        customQuickSyllables: null, // null = výchozí z jazykového balíčku cs.js
        starGoalTarget: 0,          // 0 = vypnuto | 3 | 5 (TEACCH žetonová lišta pro opakování slabik)
        starGoalCount: 0,
        showChildEraser: false,     // false = dítě nesmaže slovo gumou ani odlepením tahem dolů (Zero Temptation)
        showPictures: true,
        pictureMode: 'always',      // 'always' (🖼 Vždy) | 'peek' (👁 Jen po ťuknutí) | 'off' (Vypnuto)
        colorVowels: true,
        keyboardLayout: 'az',     // 'az' | 'qwerty'
        letterCase: 'upper',      // 'upper' | 'lower'
        viewMode: 'builder',      // 'builder' (🧩 Věty) | 'magnet' (🧲 Slabičný magnet — Etapa 5.16)
        magnetLevel: 'words2',    // 'phonemes' | 'words2' | 'words3'
        magnetStarTarget: 0,      // 0 (volně) | 3 | 5
        magnetCustomWords: [],    // vlastní slova rodiče s pomlčkou (např. ['MÁ-MA', 'DĚ-DA'])
        savedSentences: [
          {
            id: 'demo-1',
            blocks: [
              { letters: ['M', 'Á', 'M', 'A'], groups: [[0, 1], [2, 3]], color: 'who' },
              { letters: ['M', 'Á'], groups: [[0, 1]], color: 'action' },
              { letters: ['M', 'Í', 'Č'], groups: [], color: 'noun' }
            ]
          }
        ]
      },
      // Nastavení modulu Abeceda a opisování (Etapa 2 + 2.5)
      tracing: {
        currentId: 'a',
        letterCase: 'upper',
        level: 'guided',
        filter: 'all',
        penColor: '#3c5a6e',
        customPenColor: '#b85662',
        endGoalCue: true,
        layoutMode: 'single',     // 'single' (1 velké + hvězdičky) | 'row' (2–3 písmenka vedle sebe)
        targetStars: 3,           // 1 | 2 | 3 | 5 (TEACCH přesýpací hvězdičky)
        completedCounts: {},      // { id: počet obtažení }
        completedIds: []          // udržováno pro zpětnou kompatibilitu
      },
      // Nastavení modulu Jednoduchá matematika + a - (Etapa 3 + 5.6 + 5.7)
      math: {
        level: 'visual',          // 'hands' (0 1:1) | 'count' | 'visual' | 'numbers'
        handsOp: 'fill',          // 'fill' (Na místa) | 'add' (+ Přidej) | 'sub' (− Dej pryč)
        range: 5,                 // 5 | 10 | 20
        op: 'add',                // 'add' | 'sub' | 'mix'
        goalCount: 5,             // 3 | 5 | 10 (TEACCH přesýpací hvězdičky)
        choiceCount: 4,           // 2 | 3 | 4 (Field Size — počet možností odpovědí)
        choiceVisual: 'objects',  // 'objects' (🐱+3) | 'dots' (•••+3) | 'number' (3) — CRA schůdky odpovědí
        showResultVisual: true,   // po splnění příkladu ukáže v rovnici i sjednocený obrázek výsledku
        traceResult: true,        // Zpětná kompatibilita (synchronizováno s traceDepth !== 'off')
        traceDepth: 'full',       // 'full' (a, b i výsledek) | 'result' (jen výsledek) | 'off' (vypnuto) — Etapa 5.22
        useCustomPhotos: true,    // true = v Úrovni 1 a 2 míchá i vlastní fotky z CardStudia (bez rohového šumu)
        showDotsHint: true,       // Zpětná kompatibilita (řídí numbersHintMode)
        numbersHintMode: 'peek',  // Z hlavy: 'peek' (Na vyžádání — výchozí) | 'always' (Vždy vidět) | 'off' (Vypnuto)
        mentalFallback: 'beads',  // Záchranná pomoc v Ú5 (2. klik na 💡): 'beads' | 'line' | 'dice' | 'off' — Etapa 5.22
        visualMode: 'objects',    // 'objects' (Ú2 Obrázky) | 'beads' (Ú3 Korálky) | 'line' (Ú4 Dráha) | 'numbers' (Ú5 Z hlavy)
        mathHints: true,          // Sdílené barevné a směrové nápovědy (modrá a, jantarová b, šipky) — pro pokročilé lze vypnout
        lineTwoStep: true,        // Stavba příkladu od 0 vč. + / − (platí pro Obrázky, Korálky i Dráhu)
        cardLockMode: 'after',    // 'after' (Po poskládání — výchozí) | 'always' (Hned aktivní) | 'off' (Bez karet pro Korálky/Dráhu)
        lineShowArcs: true,       // Dráha: zobrazit oblouky skoků
        lineShowDots: true,       // Dráha: zobrazit tečky množství pod zastávkami 0–10
        lineAutoCheck: false,     // Zpětná kompatibilita (řídí cardLockMode)
        beadsMode: 'problem',     // Korálky: 'problem' (Příklady +/-) | 'explore' (Volný rozklad)
        beadsAutoCheck: false,    // Zpětná kompatibilita (řídí cardLockMode)
        totalSolved: 0
      },
      // Nastavení Denního plánu úkolů — TEACCH vagónky 1–5 kroků (Etapa 3.5)
      mission: {
        steps: [
          { id: 'ms-1', module: 'tracing', letterId: 's', letterCase: 'upper', count: 3 },
          { id: 'ms-2', module: 'math', level: 'visual', range: 5, op: 'add', count: 3 }
        ],
        rewardId: 'play',         // 'play' | 'story' | 'snack' | 'outside' | 'book' | 'rest'
        rewardLabel: '',
        savedRoutines: []
      },
      // Nastavení modulu Slova & AAK komunikátor + CardStudio (Etapa 4 + 5.3 + 5.5)
      aac: {
        density: 'classic',          // 'start' (6 jádro) | 'classic' (12 jádro)
        showSentenceBar: true,       // true = proužek věty [JÁ][CHCI][___], false = jen okamžité čtení
        hideFringeFolders: false,    // true = maskování spodních složek („Jen jádro“) bez posunu horních karet
        showNeedsRow: true,          // true = stálý 3kartičkový pruh Rychlých potřeb (Záchod, Pauza, Bolí mě)
        defaultDisplayMode: 'bridge',// 'photo' | 'bridge' | 'bridge_reverse' | 'svg'
        cardModes: {},               // { 'word:hrnek': 'photo' | 'bridge' | 'bridge_reverse' | 'svg' }
        cardUsage: {},               // { 'word:hrnek': počet úspěšných použití pro tiché doporučení posunu }
        hiddenIds: [],               // maskované karty (zůstávají jako prázdný slot kvůli Motor Planningu)
        spokenOverrides: {},         // { 'word:pauza': 'Potřebuji pauzu' } — vlastní mluvený text karty
        matchChoiceCount: 3,         // 2 | 3 | 4 (Field Size pro 🔗 Fotka → Symbol)
        matchGoalCount: 3,           // 3 | 5 (TEACCH přesýpací hvězdičky pro 🔗 Fotka → Symbol)
        matchRequireTapPhoto: true   // true = Differential Observing Response (nejdřív klepni na fotku nahoře)
      },
      // Nastavení modulu 📅 Čas, dny a rok (Etapa 4.5)
      calendar: {
        showHomeBanner: true,
        showMonths: false,
        level: 'days',               // 'days' | 'seasons' | 'months'
        goalCount: 5,                // 3 | 5
        choiceCount: 4               // 2 | 3 | 4 (Field Size)
      },
      // Nastavení modulu 🎨 Barvy a tvary (Etapa 5.13)
      colorsShapes: {
        mode: 'explore',             // 'explore' | 'find' | 'trace'
        exploreTab: 'colors',        // 'colors' | 'shapes'
        findFocus: 'colors',         // 'colors' | 'shapes' | 'both'
        choiceCount: 3,              // 2 | 3 | 4 (Field Size)
        goalCount: 5,                // 3 | 5 | 10
        traceTargetStars: 3,         // 1 | 2 | 3 | 5
        currentShapeId: 'circle',    // 'circle' | 'square' | 'triangle' | 'rectangle' | 'diamond' | 'heart'
        useCustomPhotos: true,       // automaticky použije fotky z CardStudia u příkladů barev
        activeColors: ['red', 'blue', 'yellow', 'green', 'orange', 'purple'],
        activeShapes: ['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart', 'star']
      },
      activityLog: {},
      customWords: []
    };
  }

  let state = createDefaultState();
  const listeners = new Set();

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function sanitizeMissionStep(step, idx) {
    if (!step || typeof step !== 'object') return null;
    const mod = ['tracing', 'math', 'sentences', 'calendar', 'match', 'colorsShapes'].includes(step.module) ? step.module : null;
    if (!mod) return null;
    const id = (typeof step.id === 'string' && step.id.trim()) ? step.id.trim().slice(0, 24) : `ms-${Date.now()}-${idx}`;

    const clampStepCount = (rawVal, fallback) => {
      const n = Math.round(Number(rawVal));
      if (!Number.isFinite(n) || n < 1) return fallback;
      return Math.min(20, n);
    };

    if (mod === 'tracing') {
      const letterId = (typeof step.letterId === 'string' && step.letterId.trim()) ? step.letterId.trim().slice(0, 8) : 'a';
      const isNum = letterId.startsWith('num-');
      const letterCase = isNum
        ? 'digits'
        : (step.letterCase === 'lower' ? 'lower' : (step.letterCase === 'digits' ? 'digits' : 'upper'));
      const count = clampStepCount(step.count, 3);
      const layoutMode = step.layoutMode === 'row' ? 'row' : 'single';
      return { id, module: 'tracing', letterId, letterCase, count, layoutMode };
    }
    if (mod === 'math') {
      let level = ['hands', 'count', 'visual', 'numbers'].includes(step.level) ? step.level : 'visual';
      const handsOp = ['fill', 'add', 'sub'].includes(step.handsOp) ? step.handsOp : 'fill';
      const range = [5, 10, 20].includes(Number(step.range)) ? Number(step.range) : 5;
      const op = ['add', 'sub', 'mix'].includes(step.op) ? step.op : 'add';
      const count = clampStepCount(step.count, 3);
      const choiceCount = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 4;
      const choiceVisual = ['objects', 'dots', 'number'].includes(step.choiceVisual) ? step.choiceVisual : 'objects';
      const traceDepth = ['full', 'result', 'off'].includes(step.traceDepth)
        ? step.traceDepth
        : (step.traceResult === false ? 'off' : 'full');
      const traceResult = traceDepth !== 'off';
      let visualMode = ['objects', 'line', 'beads', 'numbers'].includes(step.visualMode) ? step.visualMode : 'objects';
      // Bezztrátová migrace starého level='numbers' na sjednocenou Úroveň 5 (visual + visualMode='numbers')
      if (level === 'numbers') {
        level = 'visual';
        if (visualMode === 'objects') visualMode = 'numbers';
      }
      return { id, module: 'math', level, handsOp, range, op, count, choiceCount, choiceVisual, traceResult, traceDepth, visualMode };
    }
    if (mod === 'calendar') {
      const level = ['days', 'seasons', 'months'].includes(step.level) ? step.level : 'days';
      const count = clampStepCount(step.count, 3);
      const choiceCount = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 4;
      return { id, module: 'calendar', level, count, choiceCount };
    }
    if (mod === 'match') {
      const count = clampStepCount(step.count, 3);
      const choiceCount = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 3;
      return { id, module: 'match', count, choiceCount };
    }
    if (mod === 'colorsShapes') {
      const csMode = step.csMode === 'trace' ? 'trace' : 'find';
      const focus = ['colors', 'shapes', 'both'].includes(step.focus) ? step.focus : 'colors';
      const shapeId = ['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart'].includes(step.shapeId) ? step.shapeId : 'circle';
      const choiceCount = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 3;
      const count = clampStepCount(step.count, 3);
      return { id, module: 'colorsShapes', csMode, focus, shapeId, choiceCount, count };
    }
    const prompt = typeof step.prompt === 'string' ? step.prompt.trim().slice(0, 24) : '';
    const count = clampStepCount(step.count, 3);
    const sentMode = step.sentMode === 'magnet' ? 'magnet' : 'builder';
    const magnetLevel = ['phonemes', 'words2', 'words3'].includes(step.magnetLevel) ? step.magnetLevel : 'words2';
    return { id, module: 'sentences', sentMode, magnetLevel, prompt, count };
  }

  function sanitizeBlocks(rawBlocks) {
    if (!Array.isArray(rawBlocks) || rawBlocks.length === 0) {
      return [{ id: 'blk-1', letters: [], groups: [], color: '', locked: false }];
    }
    return rawBlocks.slice(0, 16).map((b, idx) => {
      const letters = Array.isArray(b && b.letters)
        ? b.letters.filter((l) => typeof l === 'string' && l.trim().length > 0).map((l) => l.trim().toUpperCase()).slice(0, 24)
        : [];
      const groups = Array.isArray(b && b.groups)
        ? b.groups
          .filter((g) => Array.isArray(g) && g.length >= 2)
          .map((g) => g.filter((n) => Number.isInteger(n) && n >= 0 && n < letters.length))
          .filter((g) => g.length >= 2)
        : [];
      return {
        id: (b && typeof b.id === 'string' && b.id) ? b.id : `blk-${Date.now()}-${idx}`,
        letters,
        groups,
        color: (b && ['who', 'action', 'noun', 'desc', 'social', 'place', ''].includes(b.color)) ? b.color : '',
        locked: Boolean(b && b.locked)
      };
    });
  }

  function mergeLoadedState(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== 'object') return def;

    const next = cloneDeep(def);
    if (typeof raw.theme === 'string' && ['haven-pas', 'warm-paper'].includes(raw.theme)) next.theme = raw.theme;
    if (typeof raw.soundEnabled === 'boolean') next.soundEnabled = raw.soundEnabled;
    if (typeof raw.voiceId === 'string' && ['kasandra', 'jirka', 'detsky', 'system'].includes(raw.voiceId)) {
      next.voiceId = raw.voiceId;
    }
    if (typeof raw.systemVoiceUri === 'string') {
      next.systemVoiceUri = raw.systemVoiceUri.trim().slice(0, 140);
    }
    if (typeof raw.speechRate === 'string' && ['slow', 'calm', 'normal'].includes(raw.speechRate)) {
      next.speechRate = raw.speechRate;
    }
    if (typeof raw.letterPronunciation === 'string' && ['phonetic', 'name'].includes(raw.letterPronunciation)) {
      next.letterPronunciation = raw.letterPronunciation;
    }
    if (typeof raw.parentGateEnabled === 'boolean') next.parentGateEnabled = raw.parentGateEnabled;
    if ([600, 1000, 2000].includes(Number(raw.parentHoldMs))) next.parentHoldMs = Number(raw.parentHoldMs);
    if (typeof raw.showParentTips === 'boolean') next.showParentTips = raw.showParentTips;
    if (typeof raw.rewardStyle === 'string' && ['calm', 'pas', 'playful'].includes(raw.rewardStyle)) {
      next.rewardStyle = raw.rewardStyle;
    }
    if (typeof raw.riderIcon === 'string' && ['dot', 'car', 'train', 'ladybug'].includes(raw.riderIcon)) {
      next.riderIcon = raw.riderIcon;
    }
    if (typeof raw.reverseScrubEnabled === 'boolean') {
      next.reverseScrubEnabled = raw.reverseScrubEnabled;
    }
    if (raw.nudge && typeof raw.nudge === 'object') {
      const d = Number(raw.nudge.delaySec);
      if ([0, 30, 45, 60].includes(d)) next.nudge.delaySec = d;
      if (raw.nudge.mode === 'tone' || raw.nudge.mode === 'voice') next.nudge.mode = raw.nudge.mode;
    }
    if (typeof raw.childName === 'string') next.childName = raw.childName.trim().slice(0, 24);
    if (typeof raw.childNameSpeech === 'string') next.childNameSpeech = raw.childNameSpeech.trim().slice(0, 32);
    if (typeof raw.childNameSyllables === 'string') next.childNameSyllables = sanitizeNameSyllables(raw.childNameSyllables);
    // Stávající data/zálohy bez pole onboardingDone bereme jako již zaběhnuté (průvodce zbytečně nevyskočí)
    if (typeof raw.onboardingDone === 'boolean') {
      next.onboardingDone = raw.onboardingDone;
    } else {
      next.onboardingDone = true;
    }

    if (raw.visibleModules && typeof raw.visibleModules === 'object') {
      DEFAULT_MODULE_ORDER.forEach((k) => {
        if (typeof raw.visibleModules[k] === 'boolean') {
          next.visibleModules[k] = raw.visibleModules[k];
        }
      });
      if (!DEFAULT_MODULE_ORDER.some((k) => next.visibleModules[k] !== false)) {
        next.visibleModules.tracing = true;
      }
    }
    next.moduleOrder = sanitizeModuleOrder(raw.moduleOrder);

    if (raw.learning && typeof raw.learning === 'object' && Array.isArray(raw.learning.activeLetters)) {
      const pack = global.KlidnaI18n ? global.KlidnaI18n.getPack() : null;
      const validSet = new Set(pack && Array.isArray(pack.alphabetAZ) ? pack.alphabetAZ : []);
      const cleaned = Array.from(new Set(
        raw.learning.activeLetters
          .filter((x) => typeof x === 'string' && x.trim())
          .map((x) => x.trim().toUpperCase())
          .filter((x) => validSet.size === 0 || validSet.has(x))
      ));
      // Pokud jsou vybraná všechna písmena (42), ukládáme [] (= celá abeceda)
      next.learning.activeLetters = (validSet.size > 0 && cleaned.length >= validSet.size) ? [] : cleaned;
    }

    if (raw.sentences && typeof raw.sentences === 'object') {
      const s = raw.sentences;
      next.sentences.blocks = sanitizeBlocks(s.blocks);
      next.sentences.activeBlockIndex = Math.max(0, Math.min(next.sentences.blocks.length - 1, Number(s.activeBlockIndex) || 0));
      if (typeof s.showQuickSyllables === 'boolean') next.sentences.showQuickSyllables = s.showQuickSyllables;
      if (Array.isArray(s.customQuickSyllables)) {
        next.sentences.customQuickSyllables = Array.from(new Set(
          s.customQuickSyllables
            .filter((x) => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().toUpperCase().slice(0, 6))
        )).slice(0, 36);
      } else {
        next.sentences.customQuickSyllables = null;
      }
      if ([0, 3, 5].includes(Number(s.starGoalTarget))) next.sentences.starGoalTarget = Number(s.starGoalTarget);
      if (Number.isFinite(Number(s.starGoalCount)) && Number(s.starGoalCount) >= 0) {
        next.sentences.starGoalCount = Math.min(20, Math.floor(Number(s.starGoalCount)));
      }
      if (typeof s.showChildEraser === 'boolean') next.sentences.showChildEraser = s.showChildEraser;
      if (['always', 'peek', 'off'].includes(s.pictureMode)) {
        next.sentences.pictureMode = s.pictureMode;
        next.sentences.showPictures = s.pictureMode !== 'off';
      } else if (typeof s.showPictures === 'boolean') {
        next.sentences.showPictures = s.showPictures;
        next.sentences.pictureMode = s.showPictures ? 'always' : 'off';
      }
      if (typeof s.colorVowels === 'boolean') next.sentences.colorVowels = s.colorVowels;
      if (['az', 'qwerty'].includes(s.keyboardLayout)) next.sentences.keyboardLayout = s.keyboardLayout;
      if (['upper', 'lower'].includes(s.letterCase)) next.sentences.letterCase = s.letterCase;
      if (['builder', 'magnet'].includes(s.viewMode)) next.sentences.viewMode = s.viewMode;
      if (['phonemes', 'words2', 'words3'].includes(s.magnetLevel)) next.sentences.magnetLevel = s.magnetLevel;
      if ([0, 3, 5].includes(Number(s.magnetStarTarget))) next.sentences.magnetStarTarget = Number(s.magnetStarTarget);
      if (Array.isArray(s.magnetCustomWords)) {
        next.sentences.magnetCustomWords = Array.from(new Set(
          s.magnetCustomWords
            .filter((x) => typeof x === 'string' && x.trim().length >= 2)
            .map((x) => x.trim().toUpperCase().slice(0, 28))
        )).slice(0, 20);
      }
      if (Array.isArray(s.savedSentences)) {
        next.sentences.savedSentences = s.savedSentences
          .filter((entry) => entry && Array.isArray(entry.blocks) && entry.blocks.length > 0)
          .slice(0, 40)
          .map((entry, idx) => ({
            id: typeof entry.id === 'string' ? entry.id : `saved-${idx}`,
            blocks: sanitizeBlocks(entry.blocks)
          }));
      }
    }

    if (raw.tracing && typeof raw.tracing === 'object') {
      const tr = raw.tracing;
      if (typeof tr.currentId === 'string' && tr.currentId.trim()) next.tracing.currentId = tr.currentId.trim().slice(0, 8);
      if (['upper', 'lower', 'digits'].includes(tr.letterCase)) next.tracing.letterCase = tr.letterCase;
      if (['guided', 'free'].includes(tr.level)) next.tracing.level = tr.level;
      if (['all', 'basic'].includes(tr.filter)) next.tracing.filter = tr.filter;
      if (typeof tr.penColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(tr.penColor)) next.tracing.penColor = tr.penColor;
      if (typeof tr.customPenColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(tr.customPenColor)) next.tracing.customPenColor = tr.customPenColor;
      if (typeof tr.endGoalCue === 'boolean') next.tracing.endGoalCue = tr.endGoalCue;
      if (['single', 'row'].includes(tr.layoutMode)) next.tracing.layoutMode = tr.layoutMode;
      if ([1, 2, 3, 5].includes(Number(tr.targetStars))) next.tracing.targetStars = Number(tr.targetStars);

      const counts = {};
      if (tr.completedCounts && typeof tr.completedCounts === 'object') {
        Object.keys(tr.completedCounts).forEach((k) => {
          const cleanKey = String(k || '').trim().slice(0, 8);
          const val = Math.floor(Number(tr.completedCounts[k]) || 0);
          if (cleanKey && val > 0) counts[cleanKey] = Math.min(99, val);
        });
      }
      // Zpětná migrace ze starého pole completedIds (Etapa 2.0–2.4)
      if (Array.isArray(tr.completedIds)) {
        tr.completedIds.forEach((x) => {
          const cleanKey = String(x || '').trim().slice(0, 8);
          if (cleanKey && !counts[cleanKey]) counts[cleanKey] = 1;
        });
      }
      next.tracing.completedCounts = counts;
      next.tracing.completedIds = Object.keys(counts).filter((id) => counts[id] >= next.tracing.targetStars);
    }

    if (raw.math && typeof raw.math === 'object') {
      const m = raw.math;
      if (['hands', 'count', 'visual', 'numbers'].includes(m.level)) next.math.level = m.level;
      if (['fill', 'add', 'sub'].includes(m.handsOp)) next.math.handsOp = m.handsOp;
      if ([5, 10, 20].includes(Number(m.range))) next.math.range = Number(m.range);
      if (['add', 'sub', 'mix'].includes(m.op)) next.math.op = m.op;
      if ([3, 5, 10].includes(Number(m.goalCount))) next.math.goalCount = Number(m.goalCount);
      if ([2, 3, 4].includes(Number(m.choiceCount))) next.math.choiceCount = Number(m.choiceCount);
      if (['objects', 'dots', 'number'].includes(m.choiceVisual)) next.math.choiceVisual = m.choiceVisual;
      if (typeof m.showResultVisual === 'boolean') next.math.showResultVisual = m.showResultVisual;
      if (['full', 'result', 'off'].includes(m.traceDepth)) {
        next.math.traceDepth = m.traceDepth;
        next.math.traceResult = m.traceDepth !== 'off';
      } else if (typeof m.traceResult === 'boolean') {
        next.math.traceResult = m.traceResult;
        next.math.traceDepth = m.traceResult ? 'full' : 'off';
      }
      if (typeof m.useCustomPhotos === 'boolean') next.math.useCustomPhotos = m.useCustomPhotos;
      if (typeof m.showDotsHint === 'boolean') next.math.showDotsHint = m.showDotsHint;
      if (['peek', 'always', 'off'].includes(m.numbersHintMode)) {
        next.math.numbersHintMode = m.numbersHintMode;
      } else if (typeof m.showDotsHint === 'boolean') {
        next.math.numbersHintMode = m.showDotsHint ? 'peek' : 'off';
      }
      if (['beads', 'line', 'dice', 'off'].includes(m.mentalFallback)) {
        next.math.mentalFallback = m.mentalFallback;
      } else if (next.math.numbersHintMode === 'off') {
        next.math.mentalFallback = 'off';
      }
      if (['objects', 'line', 'beads', 'numbers'].includes(m.visualMode)) next.math.visualMode = m.visualMode;
      // Bezztrátová migrace starého level='numbers' -> level='visual' + visualMode='numbers'
      if (next.math.level === 'numbers') {
        next.math.level = 'visual';
        if (next.math.visualMode === 'objects') next.math.visualMode = 'numbers';
      }
      if (typeof m.mathHints === 'boolean') next.math.mathHints = m.mathHints;
      if (typeof m.lineTwoStep === 'boolean') next.math.lineTwoStep = m.lineTwoStep;
      if (['after', 'always', 'off'].includes(m.cardLockMode)) {
        next.math.cardLockMode = m.cardLockMode;
        next.math.lineAutoCheck = (m.cardLockMode === 'off');
        next.math.beadsAutoCheck = (m.cardLockMode === 'off');
      } else {
        if (typeof m.lineAutoCheck === 'boolean') next.math.lineAutoCheck = m.lineAutoCheck;
        if (typeof m.beadsAutoCheck === 'boolean') next.math.beadsAutoCheck = m.beadsAutoCheck;
      }
      if (typeof m.lineShowArcs === 'boolean') next.math.lineShowArcs = m.lineShowArcs;
      if (typeof m.lineShowDots === 'boolean') next.math.lineShowDots = m.lineShowDots;
      if (['problem', 'explore'].includes(m.beadsMode)) next.math.beadsMode = m.beadsMode;
      if (Number.isFinite(Number(m.totalSolved)) && Number(m.totalSolved) >= 0) {
        next.math.totalSolved = Math.min(99999, Math.floor(Number(m.totalSolved)));
      }
    }

    if (raw.mission && typeof raw.mission === 'object') {
      const ms = raw.mission;
      if (Array.isArray(ms.steps)) {
        next.mission.steps = ms.steps
          .slice(0, 5)
          .map((s, idx) => sanitizeMissionStep(s, idx))
          .filter(Boolean);
      }
      if (['play', 'story', 'snack', 'outside', 'book', 'rest'].includes(ms.rewardId)) {
        next.mission.rewardId = ms.rewardId;
      }
      if (typeof ms.rewardLabel === 'string') {
        next.mission.rewardLabel = ms.rewardLabel.trim().slice(0, 28);
      }
      if (Array.isArray(ms.savedRoutines)) {
        next.mission.savedRoutines = ms.savedRoutines
          .filter((r) => r && Array.isArray(r.steps) && r.steps.length > 0)
          .slice(0, 6)
          .map((r, idx) => ({
            id: typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 24) : `rt-${idx}`,
            name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 28) : `Šablona ${idx + 1}`,
            steps: r.steps.slice(0, 5).map((s, i) => sanitizeMissionStep(s, i)).filter(Boolean),
            rewardId: ['play', 'story', 'snack', 'outside', 'book', 'rest'].includes(r.rewardId) ? r.rewardId : 'play',
            rewardLabel: typeof r.rewardLabel === 'string' ? r.rewardLabel.trim().slice(0, 28) : ''
          }))
          .filter((r) => r.steps.length > 0);
      }
    }

    if (raw.aac && typeof raw.aac === 'object') {
      const a = raw.aac;
      const validModes = ['photo', 'bridge', 'bridge_reverse', 'svg'];
      if (['start', 'classic'].includes(a.density)) next.aac.density = a.density;
      if (typeof a.showSentenceBar === 'boolean') next.aac.showSentenceBar = a.showSentenceBar;
      if (typeof a.hideFringeFolders === 'boolean') next.aac.hideFringeFolders = a.hideFringeFolders;
      if (typeof a.showNeedsRow === 'boolean') next.aac.showNeedsRow = a.showNeedsRow;
      if (validModes.includes(a.defaultDisplayMode)) {
        next.aac.defaultDisplayMode = a.defaultDisplayMode;
      }
      if (Array.isArray(a.hiddenIds)) {
        next.aac.hiddenIds = Array.from(new Set(
          a.hiddenIds
            .filter((k) => typeof k === 'string' && k.trim().length > 0 && k.trim().length <= 48)
            .map((k) => k.trim())
        )).slice(0, 300);
      }
      if (a.spokenOverrides && typeof a.spokenOverrides === 'object' && !Array.isArray(a.spokenOverrides)) {
        const cleanSpoken = {};
        Object.keys(a.spokenOverrides).slice(0, 300).forEach((k) => {
          const v = a.spokenOverrides[k];
          if (typeof k === 'string' && k.length <= 48 && typeof v === 'string' && v.trim()) {
            cleanSpoken[k] = v.trim().slice(0, 80);
          }
        });
        next.aac.spokenOverrides = cleanSpoken;
      }
      if (a.cardModes && typeof a.cardModes === 'object' && !Array.isArray(a.cardModes)) {
        const cleanModes = {};
        Object.keys(a.cardModes).slice(0, 300).forEach((k) => {
          const v = a.cardModes[k];
          if (typeof k === 'string' && k.length <= 48 && validModes.includes(v)) {
            cleanModes[k] = v;
          }
        });
        next.aac.cardModes = cleanModes;
      }
      if (a.cardUsage && typeof a.cardUsage === 'object' && !Array.isArray(a.cardUsage)) {
        const cleanUsage = {};
        Object.keys(a.cardUsage).slice(0, 300).forEach((k) => {
          const v = Math.floor(Number(a.cardUsage[k]) || 0);
          if (typeof k === 'string' && k.length <= 48 && v > 0) {
            cleanUsage[k] = Math.min(9999, v);
          }
        });
        next.aac.cardUsage = cleanUsage;
      }
      if ([2, 3, 4].includes(Number(a.matchChoiceCount))) next.aac.matchChoiceCount = Number(a.matchChoiceCount);
      if ([3, 5].includes(Number(a.matchGoalCount))) next.aac.matchGoalCount = Number(a.matchGoalCount);
      if (typeof a.matchRequireTapPhoto === 'boolean') next.aac.matchRequireTapPhoto = a.matchRequireTapPhoto;
    }

    if (raw.calendar && typeof raw.calendar === 'object') {
      const c = raw.calendar;
      if (typeof c.showHomeBanner === 'boolean') next.calendar.showHomeBanner = c.showHomeBanner;
      if (typeof c.showMonths === 'boolean') next.calendar.showMonths = c.showMonths;
      if (['days', 'seasons', 'months'].includes(c.level)) next.calendar.level = c.level;
      if ([3, 5].includes(Number(c.goalCount))) next.calendar.goalCount = Number(c.goalCount);
      if ([2, 3, 4].includes(Number(c.choiceCount))) next.calendar.choiceCount = Number(c.choiceCount);
    }

    if (raw.colorsShapes && typeof raw.colorsShapes === 'object') {
      const cs = raw.colorsShapes;
      if (['explore', 'find', 'trace'].includes(cs.mode)) next.colorsShapes.mode = cs.mode;
      if (['colors', 'shapes'].includes(cs.exploreTab)) next.colorsShapes.exploreTab = cs.exploreTab;
      if (['colors', 'shapes', 'both'].includes(cs.findFocus)) next.colorsShapes.findFocus = cs.findFocus;
      if ([2, 3, 4].includes(Number(cs.choiceCount))) next.colorsShapes.choiceCount = Number(cs.choiceCount);
      if ([3, 5, 10].includes(Number(cs.goalCount))) next.colorsShapes.goalCount = Number(cs.goalCount);
      if ([1, 2, 3, 5].includes(Number(cs.traceTargetStars))) next.colorsShapes.traceTargetStars = Number(cs.traceTargetStars);
      if (['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart'].includes(cs.currentShapeId)) {
        next.colorsShapes.currentShapeId = cs.currentShapeId;
      }
      if (typeof cs.useCustomPhotos === 'boolean') next.colorsShapes.useCustomPhotos = cs.useCustomPhotos;
      const validColors = new Set(['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white']);
      if (Array.isArray(cs.activeColors)) {
        const cleaned = Array.from(new Set(cs.activeColors.filter((x) => validColors.has(x))));
        if (cleaned.length >= 2) next.colorsShapes.activeColors = cleaned;
      }
      const validShapes = new Set(['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart', 'star']);
      if (Array.isArray(cs.activeShapes)) {
        const cleaned = Array.from(new Set(cs.activeShapes.filter((x) => validShapes.has(x))));
        if (cleaned.length >= 2) next.colorsShapes.activeShapes = cleaned;
      }
    }

    if (raw.activityLog && typeof raw.activityLog === 'object' && !Array.isArray(raw.activityLog)) {
      const allowedMods = ['tracing', 'sentences', 'math', 'colorsShapes', 'calendar'];
      const validDates = Object.keys(raw.activityLog)
        .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
        .sort()
        .slice(-14);
      const cleanLog = {};
      validDates.forEach((dk) => {
        const entry = raw.activityLog[dk];
        if (!entry || typeof entry !== 'object') return;
        const cleanEntry = {};
        let hasAny = false;
        allowedMods.forEach((mKey) => {
          const val = Math.floor(Number(entry[mKey]) || 0);
          if (val > 0) {
            cleanEntry[mKey] = Math.min(999, val);
            hasAny = true;
          }
        });
        if (hasAny) cleanLog[dk] = cleanEntry;
      });
      next.activityLog = cleanLog;
    }

    if (Array.isArray(raw.customWords)) {
      next.customWords = raw.customWords
        .filter((w) => w && typeof w.id === 'string' && typeof w.slovo === 'string' && w.slovo.trim())
        .map((w) => ({
          id: w.id,
          slovo: w.slovo.trim().slice(0, 40),
          kategorie: typeof w.kategorie === 'string' ? w.kategorie.trim() : 'Moje karty',
          aacRole: typeof w.aacRole === 'string' ? w.aacRole : 'noun',
          mediaKey: typeof w.mediaKey === 'string' ? w.mediaKey.trim().slice(0, 48) : '',
          spokenText: typeof w.spokenText === 'string' ? w.spokenText.trim().slice(0, 80) : '',
          symbolKey: typeof w.symbolKey === 'string' ? w.symbolKey.trim().slice(0, 48) : '',
          customImageData: sanitizeImageDataUrl(w.customImageData)
        }));
    }

    return next;
  }

  function load() {
    try {
      const rawText = localStorage.getItem(getStorageKey());
      if (rawText) {
        state = mergeLoadedState(JSON.parse(rawText));
      } else {
        state = createDefaultState();
      }
    } catch (err) {
      state = createDefaultState();
    }
    applyTheme();
    return state;
  }

  function save() {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(state));
    } catch (err) {
      // quota or private mode
    }
    listeners.forEach((fn) => {
      try { fn(state); } catch (e) { /* ignore */ }
    });
  }

  function getState() {
    return state;
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function applyTheme() {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = state.theme === 'warm-paper' ? 'warm-paper' : 'haven-pas';
  }

  function exportBackupJson(extraMedia) {
    const payload = {
      app: 'KlidnaAbecedaV2',
      format: extraMedia ? 'full' : 'settings',
      exportedAt: new Date().toISOString(),
      data: state
    };
    if (extraMedia && typeof extraMedia === 'object') {
      payload.media = extraMedia;
    }
    return JSON.stringify(payload, null, 2);
  }

  async function exportFullBackupJson() {
    let media = null;
    if (global.KlidnaMedia && typeof global.KlidnaMedia.exportAllMedia === 'function') {
      media = await global.KlidnaMedia.exportAllMedia();
    }
    return exportBackupJson(media);
  }

  function importBackupJson(jsonText) {
    const parsed = JSON.parse(String(jsonText || ''));
    const payload = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
    state = mergeLoadedState(payload);
    applyTheme();
    save();
    return state;
  }

  async function importFullBackupJson(jsonText) {
    const parsed = JSON.parse(String(jsonText || ''));
    const payload = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
    state = mergeLoadedState(payload);
    applyTheme();
    save();
    let mediaRes = { imagesImported: 0, audioImported: 0 };
    const hasMedia = Boolean(parsed && parsed.media && typeof parsed.media === 'object');
    if (hasMedia && global.KlidnaMedia && typeof global.KlidnaMedia.importAllMedia === 'function') {
      mediaRes = await global.KlidnaMedia.importAllMedia(parsed.media);
    }
    return {
      state,
      hasMedia,
      imagesImported: mediaRes.imagesImported || 0,
      audioImported: mediaRes.audioImported || 0
    };
  }

  async function factoryResetAll() {
    try {
      localStorage.removeItem(getStorageKey());
    } catch (err) {
      // ignore
    }
    if (global.KlidnaAudio && typeof global.KlidnaAudio.deleteAllDatabases === 'function') {
      await global.KlidnaAudio.deleteAllDatabases();
    }
    if (global.KlidnaMedia && typeof global.KlidnaMedia.deleteAllMedia === 'function') {
      await global.KlidnaMedia.deleteAllMedia();
    }
    state = createDefaultState();
    applyTheme();
    window.location.reload();
  }

  const CHILD_AVATAR_KEY = 'child:avatar';
  const CS_VOWEL_SET = new Set(['A', 'Á', 'E', 'É', 'Ě', 'I', 'Í', 'O', 'Ó', 'U', 'Ú', 'Ů', 'Y', 'Ý']);
  const CS_DIPHTHONGS = new Set(['AU', 'OU', 'EU']);
  const CS_ONSET_CLUSTERS = new Set([
    'BR', 'BL', 'PR', 'PL', 'DR', 'DL', 'TR', 'TL', 'GR', 'GL', 'KR', 'KL',
    'VR', 'VL', 'FR', 'FL', 'CHR', 'CHL', 'BŘ', 'PŘ', 'DŘ', 'TŘ', 'KŘ', 'ST', 'SK', 'SP', 'SM', 'SN', 'SL', 'SV'
  ]);

  function sanitizeNameSyllables(raw) {
    return String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ\-\s]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
  }

  function tokenizeCzechUpper(str) {
    const up = String(str || '').toUpperCase().replace(/[^A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/g, '');
    const out = [];
    for (let i = 0; i < up.length; i++) {
      if (up[i] === 'C' && up[i + 1] === 'H') {
        out.push('CH');
        i += 1;
      } else {
        out.push(up[i]);
      }
    }
    return out;
  }

  // Lehký český slabikovač jmen (respektuje spřežku CH, dvojhlásky AU/OU/EU i běžné souhláskové skupiny)
  function suggestNameSyllables(rawName) {
    const tokens = tokenizeCzechUpper(rawName);
    if (tokens.length === 0) return '';
    if (tokens.length <= 2) return tokens.join('');

    // Najít jádra slabik (samohlásky + sloučené dvojhlásky AU/OU/EU)
    const nuclei = [];
    for (let i = 0; i < tokens.length; i++) {
      if (CS_VOWEL_SET.has(tokens[i])) {
        const pair = (i + 1 < tokens.length) ? (tokens[i] + tokens[i + 1]) : '';
        if (CS_DIPHTHONGS.has(pair)) {
          nuclei.push({ start: i, end: i + 1 });
          i += 1;
        } else {
          nuclei.push({ start: i, end: i });
        }
      }
    }
    if (nuclei.length <= 1) return tokens.join('');

    const splitAt = [];
    for (let n = 0; n < nuclei.length - 1; n++) {
      const cStart = nuclei[n].end + 1;
      const cEnd = nuclei[n + 1].start - 1;
      const cCount = cEnd - cStart + 1;
      if (cCount <= 0) {
        splitAt.push(nuclei[n + 1].start);
      } else if (cCount === 1) {
        splitAt.push(cStart);
      } else {
        const pair2 = tokens[cEnd - 1] + tokens[cEnd];
        if (cCount === 2 && CS_ONSET_CLUSTERS.has(pair2)) {
          splitAt.push(cStart);
        } else {
          splitAt.push(cStart + 1);
        }
      }
    }

    const parts = [];
    let prev = 0;
    splitAt.forEach((pos) => {
      if (pos > prev) parts.push(tokens.slice(prev, pos).join(''));
      prev = pos;
    });
    if (prev < tokens.length) parts.push(tokens.slice(prev).join(''));
    return parts.filter(Boolean).join('-');
  }

  function getChildLearningName() {
    const explicit = sanitizeNameSyllables(state && state.childNameSyllables);
    const fallbackRaw = String((state && state.childName) || '').trim();
    const formatted = explicit || suggestNameSyllables(fallbackRaw);
    if (!formatted) return null;
    const rawParts = formatted.split('-').filter(Boolean);
    const word = rawParts.join('');
    if (word.length < 2) return null;
    const tokens = tokenizeCzechUpper(word);
    // Pro 1slabičné jméno v Magnetu rozložíme po hláskách, pro víceslabičné po slabikách
    const pieces = rawParts.length >= 2 ? rawParts.slice(0, 5) : tokens.slice(0, 5);
    return {
      formatted,
      syllables: rawParts,
      pieces,
      tokens,
      word,
      displayWord: word.charAt(0) + word.slice(1).toLowerCase(),
      isExplicit: Boolean(explicit),
      mediaKey: CHILD_AVATAR_KEY
    };
  }

  function getChildAvatarFallbackSvg() {
    if (Array.isArray(global.WORDS_DATA)) {
      const ja = global.WORDS_DATA.find((w) => w && (w.id === 'core-ja' || String(w.slovo || '').toLowerCase() === 'já'));
      if (ja && ja.fallbackSvg) return ja.fallbackSvg;
    }
    return '<svg viewBox="0 0 80 80" width="64" height="64" aria-hidden="true">'
      + '<circle cx="40" cy="40" r="32" fill="#e6f0ec" stroke="#2c3e44" stroke-width="2.4"/>'
      + '<circle cx="40" cy="30" r="12" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/>'
      + '<path d="M20 62 C23 48, 57 48, 60 62" fill="#9bc0d8" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>'
      + '</svg>';
  }

  function getSpokenChildName() {
    const sp = String((state && state.childNameSpeech) || '').trim();
    if (sp) return sp;
    return String((state && state.childName) || '').trim();
  }

  /* ---------- Tichý 7denní rodičovský / logopedický přehled (Etapa 5.28) ---------- */

  const ACTIVITY_MODS = [
    { key: 'tracing',      label: 'Opisování' },
    { key: 'sentences',    label: 'Skládání / Magnet' },
    { key: 'math',         label: 'Matematika' },
    { key: 'colorsShapes', label: 'Barvy a tvary' },
    { key: 'calendar',     label: 'Čas a dny' }
  ];
  const ACTIVITY_MOD_KEYS = ACTIVITY_MODS.map((m) => m.key);
  const CZ_SHORT_DAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

  function getLocalDateKey(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function recordDailyActivity(moduleKey, delta, dateOverride) {
    if (!ACTIVITY_MOD_KEYS.includes(moduleKey)) return false;
    if (!state || typeof state !== 'object') return false;
    if (!state.activityLog || typeof state.activityLog !== 'object') state.activityLog = {};

    const dk = (typeof dateOverride === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateOverride))
      ? dateOverride
      : getLocalDateKey(dateOverride);
    const step = Number.isFinite(Number(delta)) ? Math.max(1, Math.floor(Number(delta))) : 1;
    if (!state.activityLog[dk] || typeof state.activityLog[dk] !== 'object') {
      state.activityLog[dk] = {};
    }
    const prev = Math.floor(Number(state.activityLog[dk][moduleKey]) || 0);
    state.activityLog[dk][moduleKey] = Math.min(999, prev + step);

    const keys = Object.keys(state.activityLog).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    while (keys.length > 14) {
      const oldest = keys.shift();
      delete state.activityLog[oldest];
    }
    save();
    return true;
  }

  function getRecentActivitySummary(daysCount, nowOverride) {
    const count = Math.max(1, Math.min(14, Number(daysCount) || 7));
    const base = nowOverride instanceof Date ? new Date(nowOverride.getTime()) : new Date();
    const log = (state && state.activityLog && typeof state.activityLog === 'object') ? state.activityLog : {};
    const totals = { tracing: 0, sentences: 0, math: 0, colorsShapes: 0, calendar: 0 };
    const days = [];
    let grandTotal = 0;
    let activeDays = 0;

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
      const dk = getLocalDateKey(d);
      const raw = (log[dk] && typeof log[dk] === 'object') ? log[dk] : {};
      const byModule = {};
      let dayTotal = 0;
      ACTIVITY_MOD_KEYS.forEach((mk) => {
        const v = Math.max(0, Math.floor(Number(raw[mk]) || 0));
        byModule[mk] = v;
        totals[mk] += v;
        dayTotal += v;
      });
      if (dayTotal > 0) activeDays += 1;
      grandTotal += dayTotal;
      days.push({
        dateKey: dk,
        shortDay: CZ_SHORT_DAYS[d.getDay()],
        dayMonth: `${d.getDate()}.${d.getMonth() + 1}.`,
        isToday: i === 0,
        total: dayTotal,
        byModule
      });
    }

    const childName = String((state && state.childName) || '').trim();
    const parts = ACTIVITY_MODS
      .filter((m) => totals[m.key] > 0)
      .map((m) => `${m.label}: ${totals[m.key]}x`);
    const header = childName
      ? `Klidná slova — přehled za posledních ${count} dnů (${childName}):`
      : `Klidná slova — přehled za posledních ${count} dnů:`;
    const body = grandTotal > 0
      ? `Aktivní dny: ${activeDays}/${count} · Dokončeno kroků: ${grandTotal} (${parts.join(', ')}).`
      : 'Za posledních 7 dnů zatím nejsou zaznamenaná dokončená cvičení.';

    return {
      days,
      totals,
      grandTotal,
      activeDays,
      textSummary: `${header}\n${body}`
    };
  }

  function clearActivityLog() {
    if (!state || typeof state !== 'object') return;
    state.activityLog = {};
    save();
  }

  function isReverseScrubEnabled() {
    return !(state && state.reverseScrubEnabled === false);
  }

  global.KlidnaStorage = {
    DEFAULT_MODULE_ORDER,
    CHILD_AVATAR_KEY,
    sanitizeModuleOrder,
    sanitizeNameSyllables,
    tokenizeCzechUpper,
    suggestNameSyllables,
    getChildLearningName,
    getChildAvatarFallbackSvg,
    load,
    save,
    getState,
    getSpokenChildName,
    getLocalDateKey,
    recordDailyActivity,
    getRecentActivitySummary,
    clearActivityLog,
    isReverseScrubEnabled,
    subscribe,
    applyTheme,
    sanitizeImageDataUrl,
    exportBackupJson,
    exportFullBackupJson,
    importBackupJson,
    importFullBackupJson,
    factoryResetAll
  };
})(window);
