/* ==========================================================================
   JÁDRO: 🧭 Denní plán úkolů / TEACCH „Nejdřív → Pak“ (Etapa 3.5)
   - Sdílený plánovač 1–5 kroků napříč všemi 3 cvičebními moduly:
     1) 🧩 Skládání slov a vět (dril slabiky/slova X×)
     2) ✏️ Abeceda a opisování (konkrétní písmeno X× bez mazání starých ★)
     3) ➕ Matematika + a - (zvolená úroveň, rozsah a počet příkladů)
   - Dvě jasně odlišená vizuální patra:
     * Nahoře: očíslované „vagónky mise“ [1 ✓] → [2] → [3] → [🏆 Odměna]
     * Uvnitř úkolu: přesýpací hvězdičky (KlidnaStarGoal)
   - Klidný mezikrok mezi úkoly (mapa postupu + 1 velké tlačítko „Další úkol ▶“)
     a závěrečná karta „🏆 Vše splněno!“ s vybranou odměnou.
   ========================================================================== */

(function (global) {
  'use strict';

  const REWARDS = [
    { id: 'play',    icon: 'car-line', label: 'Hraní',    alphaId: 'a',  wordMatch: 'auto' },
    { id: 'story',   icon: 'star',     label: 'Pohádka',  alphaId: 'h',  wordMatch: '' },
    { id: 'snack',   icon: 'apple',    label: 'Svačina',  alphaId: 'j',  wordMatch: 'jablko' },
    { id: 'outside', icon: 'ball',     label: 'Ven',      alphaId: 'ii', wordMatch: 'míč' },
    { id: 'book',    icon: 'book',     label: 'Knížka',   alphaId: 'h',  wordMatch: 'kniha' },
    { id: 'rest',    icon: 'couch',    label: 'Pauza',    alphaId: 'm',  wordMatch: 'pauza' }
  ];

  let activePlan = null; // { steps: [], rewardId, rewardLabel, currentIdx: 0, phase: 'running' | 'between' | 'done', isPaused: false }
  let lastPauseTapAt = 0;
  const PAUSE_SPAM_MS = 1500;

  function getMissionState() {
    const st = global.KlidnaStorage.getState();
    if (!st.mission || typeof st.mission !== 'object') {
      st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
    }
    if (!Array.isArray(st.mission.steps)) st.mission.steps = [];
    if (!Array.isArray(st.mission.savedRoutines)) st.mission.savedRoutines = [];
    return st.mission;
  }

  function getRewardMeta(rewardId, customLabel) {
    const found = REWARDS.find((r) => r.id === rewardId) || REWARDS[0];
    return {
      ...found,
      displayLabel: (customLabel && customLabel.trim()) ? customLabel.trim() : found.label
    };
  }

  function getRewardSvg(rewardId) {
    const meta = getRewardMeta(rewardId, '');
    let fallbackSvg = '';
    if (meta.wordMatch && Array.isArray(global.WORDS_DATA)) {
      const w = global.WORDS_DATA.find((item) => String(item.slovo || '').toLowerCase() === meta.wordMatch);
      if (w && w.fallbackSvg) fallbackSvg = w.fallbackSvg;
    }
    if (!fallbackSvg && typeof global.getAlphabetWordSvg === 'function') {
      fallbackSvg = global.getAlphabetWordSvg(meta.alphaId);
    }
    if (global.KlidnaMedia) {
      const rewardKey = global.KlidnaMedia.makeRewardKey(meta.id);
      if (global.KlidnaMedia.hasImage(rewardKey)) {
        return global.KlidnaMedia.renderVisualHtml(rewardKey, fallbackSvg);
      }
      if (meta.wordMatch) {
        const wordKey = global.KlidnaMedia.makeWordKey(meta.wordMatch);
        if (global.KlidnaMedia.hasImage(wordKey)) {
          return global.KlidnaMedia.renderVisualHtml(wordKey, fallbackSvg);
        }
      }
    }
    return fallbackSvg;
  }

  function getLetterDisplayById(letterId, letterCase) {
    const idStr = String(letterId || 'a');
    if (idStr.startsWith('num-') || letterCase === 'digits') {
      const digits = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
      const foundD = digits.find((it) => it.id === idStr);
      if (foundD) return foundD.upper;
    }
    const list = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
    const found = list.find((it) => it.id === idStr);
    if (!found) return idStr.replace(/^num-/, '').toUpperCase();
    return letterCase === 'lower' ? found.lower : found.upper;
  }

  function formatStepShort(step) {
    if (!step) return '';
    if (step.module === 'tracing') {
      const ch = getLetterDisplayById(step.letterId, step.letterCase);
      return `Písmeno ${ch}`;
    }
    if (step.module === 'math') {
      if (step.level === 'hands') {
        if (step.handsOp === 'add') return '1 · Přidej';
        if (step.handsOp === 'sub') return '1 · Pryč';
        return '1 · Na místa';
      }
      if (step.level === 'count') return '1 · Čísla';
      if ((step.level === 'visual' || step.level === 'numbers') && step.visualMode === 'beads') {
        return '3 · Korálky';
      }
      if ((step.level === 'visual' || step.level === 'numbers') && step.visualMode === 'line') {
        return '4 · Dráha';
      }
      if (step.level === 'numbers' || (step.level === 'visual' && step.visualMode === 'numbers')) {
        return '5 · Z hlavy';
      }
      return '2 · Obrázky';
    }
    if (step.module === 'calendar') {
      return 'Čas';
    }
    if (step.module === 'match') {
      return 'Fotka→Symbol';
    }
    if (step.module === 'colorsShapes') {
      if (step.csMode === 'trace') {
        const sObj = global.COLORS_SHAPES_DATA ? global.COLORS_SHAPES_DATA.getShapeById(step.shapeId) : null;
        return `Tvar ${sObj ? sObj.name.toLowerCase() : ''}`.trim();
      }
      if (step.focus === 'shapes') return 'Tvary';
      if (step.focus === 'both') return 'Barva+tvar';
      return 'Barvy';
    }
    if (step.sentMode === 'magnet') {
      return step.prompt ? `Magnet: ${step.prompt}` : 'Magnet';
    }
    return step.prompt ? `Slova: ${step.prompt}` : 'Slova';
  }

  function formatStepFull(step) {
    if (!step) return '';
    if (step.module === 'tracing') {
      const ch = getLetterDisplayById(step.letterId, step.letterCase);
      const isDigit = String(step.letterId || '').startsWith('num-') || step.letterCase === 'digits';
      const caseLbl = isDigit ? 'číslo' : (step.letterCase === 'lower' ? 'malé' : 'velké');
      const layoutTxt = step.layoutMode === 'row' && Number(step.count) > 1 ? ', vedle sebe' : '';
      return `Opisování: ${caseLbl} „${ch}“ (${step.count}×${layoutTxt})`;
    }
    if (step.module === 'math') {
      if (step.level === 'hands') {
        const effRange = Math.min(10, Number(step.range) || 5);
        const hMap = { fill: 'Na místa (1:1)', add: 'Přidej (+)', sub: 'Dej pryč (−)' };
        const hLbl = hMap[step.handsOp] || hMap.fill;
        return `Matematika · Ú1 Čísla (${hLbl}) do ${effRange} (${step.count}×)`;
      }
      const isBeads = (step.level === 'visual' || step.level === 'numbers') && step.visualMode === 'beads';
      const isLine = (step.level === 'visual' || step.level === 'numbers') && step.visualMode === 'line';
      const isNums = step.level === 'numbers' || (step.level === 'visual' && step.visualMode === 'numbers');
      const tierName = step.level === 'count'
        ? 'Ú1 Čísla (Poznej číslo)'
        : (isBeads ? 'Ú3 Korálky' : (isLine ? 'Ú4 Dráha' : (isNums ? 'Ú5 Z hlavy' : 'Ú2 Obrázky')));
      const opMap = { add: '+', sub: '−', mix: '+ / −' };
      const opPart = step.level === 'count' ? '' : ` ${opMap[step.op] || '+'}`;
      const chPart = [2, 3, 4].includes(Number(step.choiceCount)) ? `, ${step.choiceCount} volby` : '';
      const visMap = { objects: 'obrázky', dots: 'tečky', number: 'jen čísla' };
      const visPart = (step.choiceVisual && visMap[step.choiceVisual]) ? `, ${visMap[step.choiceVisual]}` : '';
      const td = ['full', 'result', 'off'].includes(step.traceDepth)
        ? step.traceDepth
        : (step.traceResult === false ? 'off' : 'full');
      const trPart = td === 'full' ? ', plný obtah' : (td === 'result' ? ', obtah výsledku' : '');
      return `Matematika · ${tierName}${opPart} do ${step.range} (${step.count}×${chPart}${visPart}${trPart})`;
    }
    if (step.module === 'calendar') {
      const lvlMap = { days: 'Dny v týdnu', seasons: 'Roční období', months: 'Měsíce v roce' };
      const chPart = [2, 3, 4].includes(Number(step.choiceCount)) ? `, ${step.choiceCount} volby` : '';
      return `Čas: ${lvlMap[step.level] || 'Dny v týdnu'} (${step.count}×${chPart})`;
    }
    if (step.module === 'match') {
      const chPart = [2, 3, 4].includes(Number(step.choiceCount)) ? `, ${step.choiceCount} volby` : '';
      return `Fotka → Symbol (${step.count}×${chPart})`;
    }
    if (step.module === 'colorsShapes') {
      if (step.csMode === 'trace') {
        const sObj = global.COLORS_SHAPES_DATA ? global.COLORS_SHAPES_DATA.getShapeById(step.shapeId) : null;
        return `Barvy a tvary: obtáhnout ${sObj ? sObj.name.toLowerCase() : 'kruh'} (${step.count}×)`;
      }
      const fMap = { colors: 'Barvy', shapes: 'Tvary', both: 'Barva + tvar' };
      const chPart = [2, 3, 4].includes(Number(step.choiceCount)) ? `, ${step.choiceCount} volby` : '';
      return `Barvy a tvary: ${fMap[step.focus] || 'Barvy'} (${step.count}×${chPart})`;
    }
    const targetTxt = step.prompt ? ` „${step.prompt}“` : '';
    if (step.sentMode === 'magnet') {
      const mLvlMap = { phonemes: 'Hlásky → Slabika', words2: '2slabičná slova', words3: 'Delší slova' };
      const lvlTxt = targetTxt ? '' : ` (${mLvlMap[step.magnetLevel] || '2slabičná slova'})`;
      return `Slabičný magnet${targetTxt}${lvlTxt} (${step.count}×)`;
    }
    return `Skládání slov${targetTxt} (${step.count}×)`;
  }

  /* ---------- Vykreslování lišty vagónků (horní patro nad úkolem) ---------- */

  function buildWagonsHtml(steps, currentIdx, phase, rewardMeta) {
    const { escapeHtml } = global.KlidnaI18n;
    const items = steps.map((step, idx) => {
      const isDone = phase === 'done' || idx < currentIdx || (phase === 'between' && idx <= currentIdx);
      const isActive = phase === 'running' && idx === currentIdx;
      const isNext = phase === 'between' && idx === currentIdx + 1;
      const cls = `mission-wagon${isDone ? ' is-done' : ''}${isActive ? ' is-active' : ''}${isNext ? ' is-next' : ''}`;
      const statusIcon = isDone ? '✓' : String(idx + 1);
      return `
        <div class="${cls}" data-mod="${escapeHtml(step.module || 'sentences')}" aria-label="Úkol ${idx + 1}: ${escapeHtml(formatStepShort(step))}">
          <span class="mission-wagon-num">${statusIcon}</span>
          <span class="mission-wagon-lbl">${escapeHtml(formatStepShort(step))}</span>
        </div>
      `;
    });

    const rewardDone = phase === 'done';
    const trophyIco = global.KlidnaIcons ? global.KlidnaIcons.svg('trophy') : '';
    items.push(`
      <div class="mission-wagon is-reward${rewardDone ? ' is-done' : ''}">
        <span class="mission-wagon-num">${trophyIco}</span>
        <span class="mission-wagon-lbl">${escapeHtml(rewardMeta.displayLabel)}</span>
      </div>
    `);

    return items.join('<span class="mission-arrow" aria-hidden="true">→</span>');
  }

  function renderProgressBar() {
    const bar = document.getElementById('mission-progress-bar');
    if (!bar) return;

    if (!activePlan) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('is-mission-active');
      }
      return;
    }

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('is-mission-active');
    }

    const rewardMeta = getRewardMeta(activePlan.rewardId, activePlan.rewardLabel);
    const isPaused = Boolean(activePlan.isPaused);
    const showPauseBtn = activePlan.phase === 'running';
    const ico = (name, fb) => (global.KlidnaIcons ? global.KlidnaIcons.svg(name) : fb);
    const pauseBtnHtml = showPauseBtn
      ? `<button type="button" class="btn btn-sm mission-pause-btn${isPaused ? ' is-paused' : ''}" id="btn-mission-pause" aria-pressed="${isPaused ? 'true' : 'false'}" title="${isPaused ? 'Pokračovat v rozdělaném úkolu' : 'Klidná chvilka pauzy bez ztráty hvězdiček'}">
           ${isPaused ? `${ico('play', '')}<span class="ui-btn-lbl">Pokračovat</span>` : `${ico('pause', '')}<span class="ui-btn-lbl">Pauza</span>`}
         </button>`
      : '';
    const pauseNoticeHtml = (showPauseBtn && isPaused)
      ? `<div class="mission-pause-banner pas-cue is-pause" role="status" aria-live="polite">
           ${ico('leaf', '')} Klidná pauza — až budeš připravený, klepni na <strong>Pokračovat</strong> nebo rovnou do úkolu.
         </div>`
      : '';

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="mission-bar-main">
        <div class="mission-wagons-track">
          ${buildWagonsHtml(activePlan.steps, activePlan.currentIdx, activePlan.phase, rewardMeta)}
        </div>
        <div class="mission-bar-controls">
          ${pauseBtnHtml}
          <button type="button" class="btn btn-sm parent-only-ui" id="btn-mission-abort" title="Ukončit aktivní plán úkolů">
            ${ico('close', '✕')} Ukončit plán
          </button>
        </div>
      </div>
      ${pauseNoticeHtml}
    `;
  }

  /* ---------- Obrazovka mezikroku (klidná mapa) & závěrečné oslavy 🏆 ---------- */

  function renderStepOverlay() {
    const box = document.getElementById('mission-step-card');
    if (!box || !activePlan) return;
    const { escapeHtml } = global.KlidnaI18n;
    const rewardMeta = getRewardMeta(activePlan.rewardId, activePlan.rewardLabel);
    const wagonsHtml = buildWagonsHtml(activePlan.steps, activePlan.currentIdx, activePlan.phase, rewardMeta);

    if (activePlan.phase === 'done') {
      const rewardSvg = getRewardSvg(rewardMeta.id);
      const trophyIco = global.KlidnaIcons ? global.KlidnaIcons.svg('trophy') : '';
      const rewIco = global.KlidnaIcons ? global.KlidnaIcons.svg(rewardMeta.icon) : '';
      box.classList.remove('is-between');
      box.classList.add('is-celebrate');
      box.innerHTML = `
        <div class="mission-wagons-track is-large">${wagonsHtml}</div>
        <div class="mission-stage-medal is-celebrate" aria-hidden="true">${trophyIco}</div>
        <h2 class="mission-stage-title">Výborně! Všechny úkoly jsou hotové!</h2>
        <div class="mission-reward-showcase">
          <div class="mission-reward-pic" aria-hidden="true">${rewardSvg}</div>
          <div class="mission-reward-text">
            <span class="mission-reward-kicker">Teď nás čeká odměna:</span>
            <strong>${rewIco} ${escapeHtml(rewardMeta.displayLabel)}</strong>
          </div>
        </div>
        <div class="mission-stage-actions">
          <button type="button" class="btn btn-primary btn-lg" data-mission-ui="finish">Hotovo — zpět na rozcestník</button>
        </div>
      `;
      return;
    }

    const nextIdx = activePlan.currentIdx + 1;
    const nextStep = activePlan.steps[nextIdx];
    const doneNum = activePlan.currentIdx + 1;
    const totalNum = activePlan.steps.length;
    const checkIco = global.KlidnaIcons ? global.KlidnaIcons.svg('check') : '✓';
    const nextIco = global.KlidnaIcons ? global.KlidnaIcons.svg('play') : '▶';
    const modLabels = {
      tracing: 'Abeceda',
      math: 'Matematika',
      sentences: 'Skládání',
      calendar: 'Dny a čas',
      match: 'Fotka→Symbol',
      colorsShapes: 'Barvy a tvary'
    };
    const nextMod = (nextStep && nextStep.module) || 'sentences';
    box.classList.remove('is-celebrate');
    box.classList.add('is-between');

    box.innerHTML = `
      <div class="mission-wagons-track is-large">${wagonsHtml}</div>
      <div class="mission-stage-medal is-success" aria-hidden="true">${checkIco}</div>
      <h2 class="mission-stage-title">Skvělé! Úkol ${doneNum} z ${totalNum} je hotový!</h2>
      <div class="mission-next-card" data-mod="${escapeHtml(nextMod)}">
        <span class="mission-next-kicker">Další úkol (${nextIdx + 1}/${totalNum}):</span>
        <div class="mission-next-body">
          <span class="mission-mod-badge" data-mod="${escapeHtml(nextMod)}">${escapeHtml(modLabels[nextMod] || 'Úkol')}</span>
          <strong>${escapeHtml(formatStepFull(nextStep))}</strong>
        </div>
      </div>
      <div class="mission-stage-actions">
        <button type="button" class="btn btn-primary btn-lg" data-mission-ui="launch-next">${nextIco} <span>Další úkol</span></button>
      </div>
    `;
  }

  /* ---------- Řízení běhu plánu (start → krok → mapa → další krok → 🏆) ---------- */

  function clearModuleSessions() {
    if (global.KlidnaTracingModule && typeof global.KlidnaTracingModule.endSession === 'function') {
      global.KlidnaTracingModule.endSession();
    }
    if (global.KlidnaMathModule && typeof global.KlidnaMathModule.endSession === 'function') {
      global.KlidnaMathModule.endSession();
    }
    if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.endSession === 'function') {
      global.KlidnaSentencesModule.endSession();
    }
    if (global.KlidnaCalendarModule && typeof global.KlidnaCalendarModule.endSession === 'function') {
      global.KlidnaCalendarModule.endSession();
    }
    if (global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.endMatchingSession === 'function') {
      global.KlidnaWordsAacModule.endMatchingSession();
    }
    if (global.KlidnaColorsShapesModule && typeof global.KlidnaColorsShapesModule.endSession === 'function') {
      global.KlidnaColorsShapesModule.endSession();
    }
  }

  function launchStepAt(idx) {
    if (!activePlan || !activePlan.steps[idx]) return;
    activePlan.currentIdx = idx;
    activePlan.phase = 'running';
    activePlan.isPaused = false;
    if (global.KlidnaNudge && typeof global.KlidnaNudge.setPaused === 'function') {
      global.KlidnaNudge.setPaused(false);
    }
    renderProgressBar();

    const step = activePlan.steps[idx];
    const onDone = () => handleCurrentStepCompleted(idx);

    if (step.module === 'tracing') {
      global.KlidnaRouter.navigate('tracing');
      if (global.KlidnaTracingModule && typeof global.KlidnaTracingModule.startSession === 'function') {
        global.KlidnaTracingModule.startSession({
          letterId: step.letterId,
          letterCase: step.letterCase,
          targetStars: step.count,
          layoutMode: step.layoutMode === 'row' ? 'row' : 'single',
          onComplete: onDone
        });
      }
    } else if (step.module === 'math') {
      global.KlidnaRouter.navigate('math');
      if (global.KlidnaMathModule && typeof global.KlidnaMathModule.startSession === 'function') {
        const td = ['full', 'result', 'off'].includes(step.traceDepth)
          ? step.traceDepth
          : (step.traceResult === false ? 'off' : 'full');
        global.KlidnaMathModule.startSession({
          level: step.level,
          handsOp: step.handsOp,
          range: step.range,
          op: step.op,
          goalCount: step.count,
          choiceCount: step.choiceCount,
          choiceVisual: step.choiceVisual,
          traceDepth: td,
          traceResult: td !== 'off',
          visualMode: ['objects', 'line', 'beads', 'numbers'].includes(step.visualMode) ? step.visualMode : 'objects',
          speak: true,
          onComplete: onDone
        });
      }
    } else if (step.module === 'calendar') {
      global.KlidnaRouter.navigate('calendar');
      if (global.KlidnaCalendarModule && typeof global.KlidnaCalendarModule.startSession === 'function') {
        global.KlidnaCalendarModule.startSession({
          level: step.level,
          goalCount: step.count,
          choiceCount: step.choiceCount,
          choiceVisual: step.choiceVisual,
          traceResult: step.traceResult !== false,
          visualMode: ['objects', 'line', 'beads'].includes(step.visualMode) ? step.visualMode : 'objects',
          speak: true,
          onComplete: onDone
        });
      }
    } else if (step.module === 'match') {
      global.KlidnaRouter.navigate('wordsAac');
      if (global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.startMatchingSession === 'function') {
        global.KlidnaWordsAacModule.startMatchingSession({
          goalCount: step.count,
          choiceCount: step.choiceCount,
          choiceVisual: step.choiceVisual,
          traceResult: step.traceResult !== false,
          visualMode: ['objects', 'line', 'beads'].includes(step.visualMode) ? step.visualMode : 'objects',
          speak: true,
          onComplete: onDone
        });
      }
    } else if (step.module === 'colorsShapes') {
      global.KlidnaRouter.navigate('colorsShapes');
      if (global.KlidnaColorsShapesModule && typeof global.KlidnaColorsShapesModule.startSession === 'function') {
        global.KlidnaColorsShapesModule.startSession({
          mode: step.csMode === 'trace' ? 'trace' : 'find',
          focus: step.focus,
          shapeId: step.shapeId,
          goalCount: step.count,
          choiceCount: step.choiceCount,
          speak: true,
          onComplete: onDone
        });
      }
    } else if (step.module === 'sentences') {
      global.KlidnaRouter.navigate('sentences');
      if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.startSession === 'function') {
        global.KlidnaSentencesModule.startSession({
          sentMode: step.sentMode === 'magnet' ? 'magnet' : 'builder',
          magnetLevel: step.magnetLevel,
          prompt: step.prompt,
          goalCount: step.count,
          onComplete: onDone
        });
      }
    }
  }

  function handleCurrentStepCompleted(stepIdx) {
    if (!activePlan || activePlan.currentIdx !== stepIdx) return;
    clearModuleSessions();

    const isLast = stepIdx >= activePlan.steps.length - 1;
    activePlan.phase = isLast ? 'done' : 'between';
    activePlan.isPaused = false;
    if (global.KlidnaNudge && typeof global.KlidnaNudge.setPaused === 'function') {
      global.KlidnaNudge.setPaused(false);
    }
    renderProgressBar();
    global.KlidnaRouter.navigate('mission-step');
    renderStepOverlay();

    if (isLast) {
      if (global.KlidnaReward) {
        global.KlidnaReward.celebrate({ playChime: false, speak: false });
      }
      if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
        const rewardMeta = getRewardMeta(activePlan.rewardId, activePlan.rewardLabel);
        const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
        const childName = (global.KlidnaStorage && typeof global.KlidnaStorage.getSpokenChildName === 'function')
          ? global.KlidnaStorage.getSpokenChildName()
          : String((st && st.childName) || '').trim();
        const helloName = childName ? `, ${childName}` : '';
        setTimeout(() => {
          if (activePlan && activePlan.phase === 'done' && global.KlidnaAudio) {
            global.KlidnaAudio.speak(`Výborně${helloName}! Všechny úkoly jsou hotové. Teď nás čeká ${rewardMeta.displayLabel.toLowerCase()}.`, {
              kind: 'sentence'
            });
          }
        }, 420);
      }
    } else {
      if (global.KlidnaReward) {
        global.KlidnaReward.celebrate({ playChime: false, speak: true, speakDelayMs: 260 });
      }
      if (global.KlidnaAudio) {
        global.KlidnaAudio.playGentleChime();
      }
    }
  }

  function startPlan(customConfig, lockChildFocus) {
    const ms = getMissionState();
    const src = customConfig || ms;
    const steps = Array.isArray(src.steps) ? src.steps.slice(0, 5) : [];
    if (steps.length === 0) return false;

    clearModuleSessions();
    activePlan = {
      steps: steps.map((s) => ({ ...s })),
      rewardId: src.rewardId || 'play',
      rewardLabel: src.rewardLabel || '',
      currentIdx: 0,
      phase: 'running',
      isPaused: false
    };

    if (lockChildFocus !== false && global.KlidnaApp && typeof global.KlidnaApp.setChildFocus === 'function') {
      global.KlidnaApp.setChildFocus(true);
    }

    launchStepAt(0);
    return true;
  }

  function setPaused(nextPaused, opts) {
    if (!activePlan || activePlan.phase !== 'running') return false;
    const o = opts || {};
    const target = Boolean(nextPaused);
    if (target && !o.bypassSpam) {
      const now = Date.now();
      if (now - lastPauseTapAt < PAUSE_SPAM_MS) return activePlan.isPaused;
      lastPauseTapAt = now;
    }
    activePlan.isPaused = target;
    if (global.KlidnaNudge && typeof global.KlidnaNudge.setPaused === 'function') {
      global.KlidnaNudge.setPaused(target);
    }
    renderProgressBar();

    if (target && !o.silent) {
      if (global.KlidnaAudio) {
        if (typeof global.KlidnaAudio.stopAll === 'function') global.KlidnaAudio.stopAll();
        if (typeof global.KlidnaAudio.speak === 'function') {
          global.KlidnaAudio.speak('Potřebuji chvilku pauzu.', { kind: 'phrase' });
        }
      }
    } else if (!target && !o.silent && global.KlidnaAudio && typeof global.KlidnaAudio.playSoftTap === 'function') {
      global.KlidnaAudio.playSoftTap();
    }
    return activePlan.isPaused;
  }

  function togglePause() {
    if (!activePlan || activePlan.phase !== 'running') return false;
    return setPaused(!activePlan.isPaused);
  }

  function stopPlan(goHome) {
    clearModuleSessions();
    if (global.KlidnaNudge && typeof global.KlidnaNudge.setPaused === 'function') {
      global.KlidnaNudge.setPaused(false);
    }
    activePlan = null;
    renderProgressBar();
    if (global.KlidnaApp && typeof global.KlidnaApp.setChildFocus === 'function') {
      global.KlidnaApp.setChildFocus(false);
    }
    if (goHome !== false && global.KlidnaRouter) {
      global.KlidnaRouter.navigate('home');
    }
  }

  function bindEvents() {
    const bar = document.getElementById('mission-progress-bar');
    if (bar) {
      bar.addEventListener('click', (ev) => {
        const pauseBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-mission-pause') : null;
        if (pauseBtn) {
          togglePause();
          return;
        }
        const abortBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-mission-abort') : null;
        if (abortBtn) {
          stopPlan(true);
        }
      });
    }

    // Když je zapnutá klidná pauza a dítě se samo vrátí dotykem do pracovní plochy, pauza se potichu ukončí
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('pointerdown', (ev) => {
        if (!activePlan || !activePlan.isPaused || activePlan.phase !== 'running') return;
        const t = ev.target;
        if (t && t.closest && t.closest('#mission-progress-bar')) return;
        setPaused(false, { silent: true, bypassSpam: true });
      }, { passive: true });
    }

    const card = document.getElementById('mission-step-card');
    if (card) {
      card.addEventListener('click', (ev) => {
        const actBtn = ev.target && ev.target.closest ? ev.target.closest('[data-mission-ui]') : null;
        if (!actBtn || !activePlan) return;
        const act = actBtn.dataset.missionUi;
        if (act === 'launch-next') {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          launchStepAt(activePlan.currentIdx + 1);
        } else if (act === 'finish') {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          stopPlan(true);
        }
      });
    }
  }

  function init() {
    bindEvents();
    global.KlidnaRouter.register('mission-step', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'planner', 'Denní plán úkolů');
          else titleEl.textContent = 'Denní plán úkolů';
        }
        renderStepOverlay();
      }
    });
  }

  global.KlidnaMissionPlan = {
    REWARDS,
    init,
    startPlan,
    stopPlan,
    setPaused,
    togglePause,
    isPaused: () => Boolean(activePlan && activePlan.isPaused),
    isActive: () => Boolean(activePlan),
    getActivePlan: () => activePlan,
    formatStepShort,
    formatStepFull,
    getRewardMeta,
    getRewardSvg
  };
})(window);
