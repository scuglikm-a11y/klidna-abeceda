/* ==========================================================================
   MODUL: 🎨 Barvy a tvary (Etapa 5.13 — 100 % offline, Haven PAS)
   - Režim 1: 👀 Objevuj (Barvy s reálným předmětem / CardStudiem | Tvary)
   - Režim 2: 🎯 Najdi (Jen barvy | Jen tvary | Barva + tvar, Field Size 2/3/4,
     TEACCH přesýpací hvězdičky, klidná PAS zpětná vazba bez červené)
   - Režim 3: ✏️ Obtáhni tvar (6 čistých tvarů na sdíleném KlidnaRailCanvas)
   - Plná integrace: KlidnaModuleDrawer, KlidnaMissionPlan, KlidnaReward, KlidnaNudge
   ========================================================================== */

(function (global) {
  'use strict';

  const TRACE_PALETTE = [
    { hex: '#3c5a6e', label: 'Modrošedá' },
    { hex: '#c85a48', label: 'Cihlová' },
    { hex: '#4f7d5b', label: 'Zelená' },
    { hex: '#7b5fa3', label: 'Fialová' }
  ];

  let activeSession = null;     // { mode, focus, shapeId, goalCount, choiceCount, onComplete }
  let findState = null;         // { goalCount, doneCount, task, locked, wrongStreak }
  let traceGoalDone = 0;
  let traceLocked = false;
  let railInstance = null;
  let nextTimer = null;
  let viewEpoch = 0;
  let initialized = false;

  function getCsState() {
    const st = global.KlidnaStorage.getState();
    const data = global.COLORS_SHAPES_DATA;
    if (!st.colorsShapes || typeof st.colorsShapes !== 'object') {
      st.colorsShapes = {
        mode: 'explore',
        exploreTab: 'colors',
        findFocus: 'colors',
        choiceCount: 3,
        goalCount: 5,
        traceTargetStars: 3,
        currentShapeId: 'circle',
        useCustomPhotos: true,
        activeColors: data ? data.DEFAULT_COLOR_IDS.slice() : ['red', 'blue', 'yellow', 'green', 'orange', 'purple'],
        activeShapes: data ? data.DEFAULT_SHAPE_IDS.slice() : ['circle', 'square', 'triangle', 'rectangle', 'diamond', 'heart', 'star']
      };
    }
    return st.colorsShapes;
  }

  function getActiveColors() {
    const data = global.COLORS_SHAPES_DATA;
    if (!data) return [];
    const cs = getCsState();
    const ids = Array.isArray(cs.activeColors) && cs.activeColors.length >= 2
      ? cs.activeColors
      : data.DEFAULT_COLOR_IDS;
    const set = new Set(ids);
    const list = data.COLORS.filter((c) => set.has(c.id));
    return list.length >= 2 ? list : data.COLORS.slice(0, 6);
  }

  function getActiveShapes(onlyTraceable) {
    const data = global.COLORS_SHAPES_DATA;
    if (!data) return [];
    const cs = getCsState();
    const ids = Array.isArray(cs.activeShapes) && cs.activeShapes.length >= 2
      ? cs.activeShapes
      : data.DEFAULT_SHAPE_IDS;
    const set = new Set(ids);
    const base = onlyTraceable ? data.TRACEABLE_SHAPES : data.SHAPES;
    const list = base.filter((s) => set.has(s.id));
    if (onlyTraceable) return list.length >= 1 ? list : data.TRACEABLE_SHAPES;
    return list.length >= 2 ? list : data.SHAPES;
  }

  function clearPendingTimer() {
    if (nextTimer) {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
  }

  function getCurrentPenColor() {
    const st = global.KlidnaStorage.getState();
    return (st.tracing && st.tracing.penColor) ? st.tracing.penColor : '#3c5a6e';
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function updateNudgeContext() {
    if (!global.KlidnaNudge) return;
    if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;
    const cs = getCsState();
    if (cs.mode === 'find') {
      if (typeof global.KlidnaNudge.arm === 'function') {
        global.KlidnaNudge.arm({
          module: 'colorsShapes',
          highlightSelector: '#cs-find-choices',
          getPrompt: () => 'najdeme správnou barvu nebo tvar?'
        });
      }
    } else if (cs.mode === 'trace') {
      if (typeof global.KlidnaNudge.arm === 'function') {
        global.KlidnaNudge.arm({
          module: 'colorsShapes',
          highlightSelector: '#cs-trace-canvas',
          getPrompt: () => 'obtáhneme společně tvar?'
        });
      }
    } else if (typeof global.KlidnaNudge.disarm === 'function') {
      global.KlidnaNudge.disarm();
    }
  }

  function syncTopTabs() {
    const cs = getCsState();
    document.querySelectorAll('#seg-cs-mode [data-cs-mode]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.csMode === cs.mode ? 'true' : 'false');
    });

    const exploreStage = document.getElementById('cs-explore-stage');
    const findStage = document.getElementById('cs-find-stage');
    const traceStage = document.getElementById('cs-trace-stage');

    if (exploreStage) exploreStage.classList.toggle('hidden', cs.mode !== 'explore');
    if (findStage) findStage.classList.toggle('hidden', cs.mode !== 'find');
    if (traceStage) traceStage.classList.toggle('hidden', cs.mode !== 'trace');

    if (cs.mode !== 'trace' && railInstance) {
      railInstance.stopDemo();
    }
    updateNudgeContext();
  }

  /* ========================================================================
     REŽIM 1: 👀 OBJEVUJ (bezchybové objevování barev & tvarů)
     ======================================================================== */

  function renderExplore() {
    const data = global.COLORS_SHAPES_DATA;
    const grid = document.getElementById('cs-explore-grid');
    if (!data || !grid) return;

    const cs = getCsState();
    const tab = cs.exploreTab === 'shapes' ? 'shapes' : 'colors';
    document.querySelectorAll('#seg-cs-explore-tab [data-cs-explore-tab]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.csExploreTab === tab ? 'true' : 'false');
    });

    const { escapeHtml } = global.KlidnaI18n;

    if (tab === 'colors') {
      const colors = getActiveColors();
      grid.classList.remove('is-shapes-grid');
      grid.innerHTML = colors.map((c) => {
        const exampleHtml = data.getColorExampleVisualHtml(c, cs.useCustomPhotos !== false);
        const swatchCls = `cs-color-swatch${c.isLight ? ' is-light' : ''}`;
        return `
          <button type="button" class="cs-explore-card" data-cs-explore-color="${escapeHtml(c.id)}" style="--cs-accent:${c.border}; --cs-soft:${c.soft};">
            <span class="${swatchCls}" style="background:${c.hex}; border-color:${c.border};" aria-hidden="true"></span>
            <span class="cs-explore-name">${escapeHtml(c.name)}</span>
            <span class="cs-explore-example">
              <span class="cs-explore-example-pic" aria-hidden="true">${exampleHtml}</span>
              <span class="cs-explore-example-lbl">jako ${escapeHtml(c.exampleLabel)}</span>
            </span>
          </button>
        `;
      }).join('');
    } else {
      const shapes = getActiveShapes(false);
      const penHex = getCurrentPenColor();
      grid.classList.add('is-shapes-grid');
      grid.innerHTML = shapes.map((s) => `
        <button type="button" class="cs-explore-card is-shape" data-cs-explore-shape="${escapeHtml(s.id)}">
          <span class="cs-explore-shape-pic" aria-hidden="true">${data.renderShapeSvg(s.id, penHex, '#2a4150')}</span>
          <span class="cs-explore-name">${escapeHtml(s.name)}</span>
        </button>
      `).join('');
    }
  }

  /* ========================================================================
     REŽIM 2: 🎯 NAJDI (Barvy | Tvary | Barva + tvar, Field Size 2/3/4)
     ======================================================================== */

  function setFindStatus(text, toneOrOk) {
    const el = document.getElementById('cs-find-status');
    if (!el) return;
    const tone = toneOrOk === true ? 'success' : (typeof toneOrOk === 'string' ? toneOrOk : 'action');
    el.textContent = text || '';
    el.classList.add('pas-cue');
    el.classList.remove('is-action', 'is-nudge', 'is-success', 'is-celebrate', 'is-ok');
    el.classList.add(`is-${tone}`);
    if (tone === 'success' || tone === 'celebrate') el.classList.add('is-ok');
  }

  function renderFindStars() {
    const bar = document.getElementById('cs-find-star-bar');
    if (!bar || !findState || !global.KlidnaStarGoal) return;
    bar.innerHTML = global.KlidnaStarGoal.renderStarsHtml(findState.doneCount, findState.goalCount);
  }

  function generateFindTask() {
    const data = global.COLORS_SHAPES_DATA;
    const cs = getCsState();
    const focus = (activeSession && activeSession.focus) || cs.findFocus || 'colors';
    const rawChoices = (activeSession && activeSession.choiceCount) || cs.choiceCount || 3;
    const desiredCount = [2, 3, 4].includes(Number(rawChoices)) ? Number(rawChoices) : 3;

    const activeColors = getActiveColors();
    const activeShapes = getActiveShapes(false);
    const prevKey = findState && findState.task ? findState.task.answerKey : '';

    if (focus === 'colors') {
      const pool = shuffle(activeColors);
      const count = Math.min(desiredCount, pool.length);
      let picked = pool.slice(0, count);
      let target = picked[0];
      if (target.id === prevKey && picked.length > 1) target = picked[1];
      picked = shuffle(picked);
      return {
        focus: 'colors',
        answerKey: target.id,
        targetColor: target,
        promptText: `Najdi barvu: ${target.name}`,
        speakPrompt: `Najdi ${target.accF} barvu.`,
        praiseText: `Ano! To je ${target.name.toLowerCase()}.`,
        options: picked.map((c) => ({
          key: c.id,
          color: c,
          shape: null,
          ariaLabel: c.name
        }))
      };
    }

    if (focus === 'shapes') {
      const pool = shuffle(activeShapes);
      const count = Math.min(desiredCount, pool.length);
      let picked = pool.slice(0, count);
      let target = picked[0];
      if (target.id === prevKey && picked.length > 1) target = picked[1];
      picked = shuffle(picked);
      // Všechny možnosti mají stejnou klidnou barvu, aby dítě rozhodovalo čistě podle tvaru
      const uniformColor = activeColors[Math.floor(Math.random() * activeColors.length)] || data.COLORS[1];
      return {
        focus: 'shapes',
        answerKey: target.id,
        targetShape: target,
        promptText: `Najdi tvar: ${target.name}`,
        speakPrompt: `Najdi ${target.acc}.`,
        praiseText: `Ano! To je ${target.name.toLowerCase()}.`,
        options: picked.map((s) => ({
          key: s.id,
          color: uniformColor,
          shape: s,
          ariaLabel: s.name
        }))
      };
    }

    // Režim 'both': Barva + tvar
    const combos = [];
    activeColors.forEach((c) => {
      activeShapes.forEach((s) => {
        combos.push({ key: `${c.id}:${s.id}`, color: c, shape: s });
      });
    });
    const shuffledCombos = shuffle(combos);
    let target = shuffledCombos[0];
    if (target && target.key === prevKey && shuffledCombos.length > 1) target = shuffledCombos[1];

    // Chytrý výběr distraktorů (směs jiné barvy se stejným tvarem i jiného tvaru)
    const others = shuffledCombos.filter((x) => x.key !== target.key);
    const sameShapeDiffColor = others.find((x) => x.shape.id === target.shape.id && x.color.id !== target.color.id);
    const sameColorDiffShape = others.find((x) => x.color.id === target.color.id && x.shape.id !== target.shape.id);
    const chosen = [target];
    if (sameShapeDiffColor && chosen.length < desiredCount) chosen.push(sameShapeDiffColor);
    if (sameColorDiffShape && chosen.length < desiredCount) chosen.push(sameColorDiffShape);
    for (let i = 0; i < others.length && chosen.length < desiredCount; i++) {
      if (!chosen.some((x) => x.key === others[i].key)) chosen.push(others[i]);
    }
    const finalOpts = shuffle(chosen);
    const nomLabel = data.formatColorShapeNom(target.color, target.shape);
    const accLabel = data.formatColorShapeAcc(target.color, target.shape);

    return {
      focus: 'both',
      answerKey: target.key,
      targetColor: target.color,
      targetShape: target.shape,
      promptText: `Najdi: ${nomLabel}`,
      speakPrompt: `Najdi ${accLabel}.`,
      praiseText: `Ano! ${nomLabel}.`,
      options: finalOpts.map((o) => ({
        key: o.key,
        color: o.color,
        shape: o.shape,
        ariaLabel: data.formatColorShapeNom(o.color, o.shape)
      }))
    };
  }

  function renderFindTask(speakNow) {
    const data = global.COLORS_SHAPES_DATA;
    if (!data || !findState) return;
    const cs = getCsState();
    const { escapeHtml } = global.KlidnaI18n;
    const task = findState.task;
    if (!task) return;

    const promptEl = document.getElementById('cs-find-prompt');
    const choicesEl = document.getElementById('cs-find-choices');
    const focusSel = document.getElementById('seg-cs-find-focus');

    if (focusSel) {
      const curFocus = (activeSession && activeSession.focus) || cs.findFocus || 'colors';
      focusSel.querySelectorAll('[data-cs-find-focus]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.csFindFocus === curFocus ? 'true' : 'false');
      });
    }

    if (promptEl) {
      promptEl.textContent = task.promptText;
      promptEl.classList.remove('is-prompt-hint');
    }

    renderFindStars();

    if (choicesEl) {
      choicesEl.dataset.choiceCount = String(task.options.length);
      choicesEl.innerHTML = task.options.map((opt) => {
        if (task.focus === 'colors') {
          const exampleHtml = data.getColorExampleVisualHtml(opt.color, cs.useCustomPhotos !== false);
          const swatchCls = `cs-choice-swatch${opt.color.isLight ? ' is-light' : ''}`;
          return `
            <button type="button" class="cs-choice-btn is-color-choice" data-cs-choice="${escapeHtml(opt.key)}" aria-label="${escapeHtml(opt.ariaLabel)}">
              <span class="${swatchCls}" style="background:${opt.color.hex}; border-color:${opt.color.border};" aria-hidden="true"></span>
              <span class="cs-choice-hint-pic" aria-hidden="true">${exampleHtml}</span>
            </button>
          `;
        }
        return `
          <button type="button" class="cs-choice-btn is-shape-choice" data-cs-choice="${escapeHtml(opt.key)}" aria-label="${escapeHtml(opt.ariaLabel)}">
            <span class="cs-choice-shape-pic" aria-hidden="true">${data.renderShapeSvg(opt.shape.id, opt.color.hex, opt.color.border)}</span>
          </button>
        `;
      }).join('');
    }

    setFindStatus('', false);

    if (speakNow && global.KlidnaAudio) {
      global.KlidnaAudio.speak(task.speakPrompt, { kind: 'sentence' });
    }
  }

  function startFindRound(speakNow) {
    clearPendingTimer();
    const cs = getCsState();
    const goalCount = (activeSession && Number(activeSession.goalCount)) || ([3, 5, 10].includes(Number(cs.goalCount)) ? Number(cs.goalCount) : 5);
    findState = {
      goalCount,
      doneCount: 0,
      task: null,
      locked: false,
      wrongStreak: 0
    };
    findState.task = generateFindTask();
    renderFindTask(speakNow);
  }

  async function handleFindChoice(btn) {
    if (!findState || findState.locked || !findState.task) return;
    const chosenKey = btn.dataset.csChoice;
    const task = findState.task;

    if (chosenKey !== task.answerKey) {
      // Jednotná klidná PAS zpětná vazba (0 červené, teplý ťuk + 260ms zavrtění + hlas po 2. omylu)
      findState.wrongStreak = (findState.wrongStreak || 0) + 1;
      if (global.KlidnaAudio && typeof global.KlidnaAudio.playSoftNudge === 'function') {
        global.KlidnaAudio.playSoftNudge();
      }
      btn.classList.remove('is-nudge-wrong');
      if (typeof btn.offsetWidth === 'number') void btn.offsetWidth;
      btn.classList.add('is-nudge-wrong');
      setTimeout(() => btn.classList.remove('is-nudge-wrong'), 280);

      const promptEl = document.getElementById('cs-find-prompt');
      if (promptEl) {
        promptEl.classList.remove('is-prompt-hint');
        if (typeof promptEl.offsetWidth === 'number') void promptEl.offsetWidth;
        promptEl.classList.add('is-prompt-hint');
        setTimeout(() => promptEl.classList.remove('is-prompt-hint'), 650);
      }

      if (findState.wrongStreak >= 2 && global.KlidnaAudio) {
        setFindStatus(`Zkus jinou kartu — ${task.speakPrompt}`, 'nudge');
        global.KlidnaAudio.speak(`Zkus jinou kartu. ${task.speakPrompt}`, { kind: 'sentence' });
      } else {
        setFindStatus('Zkus jinou kartu.', 'nudge');
      }
      return;
    }

    // Správná odpověď! Počkáme na dohrání celé pochvaly (žádné přerušení dalším úkolem uprostřed věty)
    const roundRef = findState;
    const epochRef = viewEpoch;
    findState.locked = true;
    findState.wrongStreak = 0;
    btn.classList.add('is-correct');
    findState.doneCount += 1;
    if (global.KlidnaStorage && typeof global.KlidnaStorage.recordDailyActivity === 'function') {
      global.KlidnaStorage.recordDailyActivity('colorsShapes', 1);
    }
    renderFindStars();
    const finished = findState.doneCount >= findState.goalCount;
    setFindStatus(task.praiseText, finished ? 'celebrate' : 'success');
    if (global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      try {
        await global.KlidnaAudio.speak(task.praiseText, { kind: 'sentence' });
      } catch (_e) { /* tichý fallback */ }
    }
    if (findState !== roundRef || viewEpoch !== epochRef) return;
    if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;

    if (finished) {
      if (global.KlidnaReward) {
        global.KlidnaReward.celebrate({ playChime: false, speak: true, speakDelayMs: 220 });
      }
      clearPendingTimer();
      nextTimer = setTimeout(() => {
        if (findState !== roundRef || viewEpoch !== epochRef) return;
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;
        if (activeSession && typeof activeSession.onComplete === 'function') {
          const cb = activeSession.onComplete;
          activeSession = null;
          cb();
          return;
        }
        startFindRound(true);
      }, 1500);
    } else {
      clearPendingTimer();
      nextTimer = setTimeout(() => {
        if (findState !== roundRef || viewEpoch !== epochRef) return;
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;
        findState.locked = false;
        findState.task = generateFindTask();
        renderFindTask(true);
      }, 450);
    }
  }

  /* ========================================================================
     REŽIM 3: ✏️ OBTÁHNI TVAR (sdílený KlidnaRailCanvas)
     ======================================================================== */

  function getTraceableShapesList() {
    return getActiveShapes(true);
  }

  function getCurrentTraceShape() {
    const cs = getCsState();
    const list = getTraceableShapesList();
    const wanted = (activeSession && activeSession.shapeId) || cs.currentShapeId || 'circle';
    return list.find((s) => s.id === wanted) || list[0];
  }

  function renderTraceStars() {
    const bar = document.getElementById('cs-trace-star-bar');
    if (!bar || !global.KlidnaStarGoal) return;
    const cs = getCsState();
    const target = (activeSession && Number(activeSession.goalCount))
      || ([1, 2, 3, 5].includes(Number(cs.traceTargetStars)) ? Number(cs.traceTargetStars) : 3);
    bar.innerHTML = global.KlidnaStarGoal.renderStarsHtml(traceGoalDone, target);
  }

  function renderTracePenPalette() {
    const wrap = document.getElementById('cs-trace-colors');
    if (!wrap) return;
    const activeHex = getCurrentPenColor().toLowerCase();
    wrap.innerHTML = TRACE_PALETTE.map((p) => {
      const active = p.hex.toLowerCase() === activeHex;
      return `<button type="button" class="pen-swatch${active ? ' is-active' : ''}" data-cs-pen="${p.hex}" style="background:${p.hex};" aria-label="Barva tužky: ${p.label}" aria-pressed="${active ? 'true' : 'false'}"></button>`;
    }).join('');
  }

  function ensureTraceRail() {
    const canvas = document.getElementById('cs-trace-canvas');
    const data = global.COLORS_SHAPES_DATA;
    if (!canvas || !data || !global.KlidnaRailCanvas) return null;

    if (!railInstance) {
      railInstance = global.KlidnaRailCanvas.create(canvas, {
        width: 440,
        height: 320,
        char: getCurrentTraceShape().id,
        penColor: getCurrentPenColor(),
        endGoalCue: !(global.KlidnaStorage.getState().tracing && global.KlidnaStorage.getState().tracing.endGoalCue === false),
        showLines: false,
        strokesProvider: data.getShapeStrokes,
        onStrokeDone: () => {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        },
        onComplete: () => {
          handleTraceCompleted();
        }
      });
    }
    return railInstance;
  }

  function loadCurrentTraceShape(resetCounter, speakNow) {
    clearPendingTimer();
    traceLocked = false;
    if (resetCounter) traceGoalDone = 0;

    const shape = getCurrentTraceShape();
    const cs = getCsState();
    const data = global.COLORS_SHAPES_DATA;
    if (!shape || !data) return;

    cs.currentShapeId = shape.id;

    const titleEl = document.getElementById('cs-trace-shape-name');
    const previewEl = document.getElementById('cs-trace-shape-preview');
    const statusEl = document.getElementById('cs-trace-status');

    if (titleEl) titleEl.textContent = shape.name;
    if (previewEl) previewEl.innerHTML = data.renderShapeSvg(shape.id, getCurrentPenColor(), '#2a4150');
    if (statusEl) {
      const icoPlay = global.KlidnaIcons ? global.KlidnaIcons.svg('play') : '';
      const target = (activeSession && Number(activeSession.goalCount))
        || ([1, 2, 3, 5].includes(Number(cs.traceTargetStars)) ? Number(cs.traceTargetStars) : 3);
      const isRepeat = !resetCounter && traceGoalDone > 0 && traceGoalDone < target;
      statusEl.innerHTML = isRepeat
        ? `${icoPlay} <span>Jedeme znova od puntíku (${traceGoalDone}/${target})</span>`
        : `${icoPlay} <span>Obtáhni ${shape.acc} prstem od puntíku.</span>`;
      statusEl.classList.add('pas-cue');
      statusEl.classList.remove('is-ok', 'is-success', 'is-celebrate', 'is-nudge');
      statusEl.classList.add('is-action');
    }

    renderTraceStars();
    renderTracePenPalette();

    const rail = ensureTraceRail();
    if (rail) {
      rail.setPenColor(getCurrentPenColor());
      rail.setChar(shape.id);
    }

    if (speakNow && global.KlidnaAudio) {
      global.KlidnaAudio.speak(shape.name, { kind: 'word' });
    }
  }

  function handleTraceCompleted() {
    if (traceLocked) return;
    traceLocked = true;

    const shape = getCurrentTraceShape();
    const cs = getCsState();
    const target = (activeSession && Number(activeSession.goalCount))
      || ([1, 2, 3, 5].includes(Number(cs.traceTargetStars)) ? Number(cs.traceTargetStars) : 3);

    traceGoalDone += 1;
    if (global.KlidnaStorage && typeof global.KlidnaStorage.recordDailyActivity === 'function') {
      global.KlidnaStorage.recordDailyActivity('colorsShapes', 1);
    }
    renderTraceStars();

    const finished = traceGoalDone >= target;
    const statusEl = document.getElementById('cs-trace-status');
    if (statusEl) {
      const icoDone = global.KlidnaIcons ? global.KlidnaIcons.svg(finished ? 'trophy' : 'check') : '';
      statusEl.innerHTML = finished
        ? `${icoDone} <span>Hotovo! To je ${shape.name.toLowerCase()} (${target}/${target}).</span>`
        : `${icoDone} <span>Skvělé! To je ${shape.name.toLowerCase()} (${traceGoalDone}/${target}).</span>`;
      statusEl.classList.add('pas-cue');
      statusEl.classList.remove('is-action', 'is-nudge', 'is-success', 'is-celebrate');
      statusEl.classList.add(finished ? 'is-celebrate' : 'is-success', 'is-ok');
    }

    let wordDone = Promise.resolve(false);
    if (global.KlidnaAudio) {
      global.KlidnaAudio.playGentleChime();
      wordDone = Promise.resolve(global.KlidnaAudio.speak(shape.name, { kind: 'word' })).catch(() => false);
    }

    const epochRef = viewEpoch;
    let waitEnd = wordDone;
    if (finished && global.KlidnaReward) {
      const inMission = Boolean(activeSession && typeof activeSession.onComplete === 'function');
      const cel = global.KlidnaReward.celebrate({
        playChime: false,
        speak: !inMission,
        speakDelayMs: 220,
        afterPromise: wordDone,
        shouldStillSpeak: () => viewEpoch === epochRef && global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'colorsShapes'
      });
      if (cel && cel.speechPromise) waitEnd = cel.speechPromise;
    }

    clearPendingTimer();
    Promise.race([waitEnd, new Promise((r) => setTimeout(r, finished ? 4800 : 3000))]).then(() => {
      if (viewEpoch !== epochRef) return;
      if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;
      nextTimer = setTimeout(() => {
        if (viewEpoch !== epochRef) return;
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() !== 'colorsShapes') return;
        if (finished && activeSession && typeof activeSession.onComplete === 'function') {
          const cb = activeSession.onComplete;
          activeSession = null;
          cb();
          return;
        }
        if (finished) {
          traceGoalDone = 0;
        }
        traceLocked = false;
        loadCurrentTraceShape(false, false);
      }, finished ? 420 : 320);
    });
  }

  function stepTraceShape(dir) {
    const list = getTraceableShapesList();
    if (list.length === 0) return;
    const cs = getCsState();
    const idx = Math.max(0, list.findIndex((s) => s.id === cs.currentShapeId));
    const nextIdx = (idx + dir + list.length) % list.length;
    cs.currentShapeId = list[nextIdx].id;
    global.KlidnaStorage.save();
    loadCurrentTraceShape(true, true);
  }

  /* ========================================================================
     VEŘEJNÉ OVLÁDÁNÍ PRO ROZCESTNÍK, ÚKOLNÍK A ŽIVÝ INSPEKTOR
     ======================================================================== */

  function renderAll(speakNow) {
    syncTopTabs();
    const cs = getCsState();
    if (cs.mode === 'explore') {
      renderExplore();
    } else if (cs.mode === 'find') {
      if (!findState || !findState.task) startFindRound(Boolean(speakNow));
      else renderFindTask(Boolean(speakNow));
    } else if (cs.mode === 'trace') {
      loadCurrentTraceShape(false, Boolean(speakNow));
    }
  }

  function setMode(nextMode, speakNow) {
    if (!['explore', 'find', 'trace'].includes(nextMode)) return;
    clearPendingTimer();
    const cs = getCsState();
    cs.mode = nextMode;
    global.KlidnaStorage.save();
    syncTopTabs();
    if (nextMode === 'explore') renderExplore();
    else if (nextMode === 'find') startFindRound(Boolean(speakNow));
    else if (nextMode === 'trace') loadCurrentTraceShape(true, Boolean(speakNow));
  }

  let sessionSavedSettings = null;

  function restoreSessionSettings() {
    if (!sessionSavedSettings) return;
    const cs = getCsState();
    const snap = sessionSavedSettings;
    sessionSavedSettings = null;
    cs.mode = snap.mode;
    cs.findFocus = snap.findFocus;
    cs.choiceCount = snap.choiceCount;
    cs.currentShapeId = snap.currentShapeId;
  }

  function startSession(opts) {
    const cfg = opts || {};
    const cs = getCsState();
    if (!sessionSavedSettings) {
      sessionSavedSettings = {
        mode: cs.mode,
        findFocus: cs.findFocus,
        choiceCount: cs.choiceCount,
        currentShapeId: cs.currentShapeId
      };
    }
    const targetMode = cfg.mode === 'trace' ? 'trace' : 'find';
    activeSession = {
      mode: targetMode,
      focus: ['colors', 'shapes', 'both'].includes(cfg.focus) ? cfg.focus : 'colors',
      shapeId: cfg.shapeId || 'circle',
      goalCount: Number(cfg.goalCount) || 3,
      choiceCount: [2, 3, 4].includes(Number(cfg.choiceCount)) ? Number(cfg.choiceCount) : 3,
      onComplete: typeof cfg.onComplete === 'function' ? cfg.onComplete : null
    };
    cs.mode = targetMode;
    if (targetMode === 'find') {
      cs.findFocus = activeSession.focus;
      cs.choiceCount = activeSession.choiceCount;
    } else if (activeSession.shapeId) {
      cs.currentShapeId = activeSession.shapeId;
    }
    syncTopTabs();
    if (targetMode === 'find') startFindRound(cfg.speak !== false);
    else loadCurrentTraceShape(true, cfg.speak !== false);
  }

  function endSession() {
    clearPendingTimer();
    activeSession = null;
    restoreSessionSettings();
    if (railInstance) railInstance.stopDemo();
  }

  function refreshFromExternal() {
    if (railInstance) {
      railInstance.setPenColor(getCurrentPenColor());
      railInstance.redraw();
    }
    if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'colorsShapes') {
      renderAll(false);
    }
  }

  function registerDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('colorsShapes', {
      title: 'Nastavení: Barvy a tvary',
      getTitle: () => {
        const cs = getCsState();
        if (cs.mode === 'find') return 'Nastavení: Barvy a tvary · Najdi';
        if (cs.mode === 'trace') return 'Nastavení: Obtahování tvarů';
        return cs.exploreTab === 'shapes' ? 'Nastavení: Objevuj tvary' : 'Nastavení: Objevuj barvy';
      },
      subtitle: 'Zobrazeny jsou jen volby pro aktuální režim.',
      getItems: () => {
        const cs = getCsState();
        const data = global.COLORS_SHAPES_DATA;
        const usesColors = () => {
          const cur = getCsState();
          if (cur.mode === 'explore') return cur.exploreTab !== 'shapes';
          if (cur.mode === 'find') return cur.findFocus !== 'shapes';
          return false;
        };
        const usesShapes = () => {
          const cur = getCsState();
          if (cur.mode === 'trace') return true;
          if (cur.mode === 'explore') return cur.exploreTab === 'shapes';
          if (cur.mode === 'find') return cur.findFocus !== 'colors';
          return false;
        };
        return [
          {
            id: 'cs-choice-count',
            type: 'segmented',
            label: 'Počet karet na výběr (Field Size)',
            visible: () => cs.mode === 'find',
            getValue: () => String(cs.choiceCount || 3),
            options: [
              { value: '2', label: '2 možnosti' },
              { value: '3', label: '3 možnosti' },
              { value: '4', label: '4 možnosti' }
            ],
            onChange: (val) => {
              cs.choiceCount = Number(val) || 3;
              global.KlidnaStorage.save();
              startFindRound(false);
            }
          },
          {
            id: 'cs-goal-count',
            type: 'segmented',
            label: 'Počet úkolů do pochvaly',
            visible: () => cs.mode === 'find',
            getValue: () => String(cs.goalCount || 5),
            options: [
              { value: '3', label: '3×' },
              { value: '5', label: '5×' },
              { value: '10', label: '10×' }
            ],
            onChange: (val) => {
              cs.goalCount = Number(val) || 5;
              global.KlidnaStorage.save();
              startFindRound(false);
            }
          },
          {
            id: 'cs-trace-stars',
            type: 'segmented',
            label: 'Kolikrát obtáhnout tvar',
            visible: () => cs.mode === 'trace',
            getValue: () => String(cs.traceTargetStars || 3),
            options: [
              { value: '1', label: '1×' },
              { value: '2', label: '2×' },
              { value: '3', label: '3×' },
              { value: '5', label: '5×' }
            ],
            onChange: (val) => {
              cs.traceTargetStars = Number(val) || 3;
              global.KlidnaStorage.save();
              renderTraceStars();
            }
          },
          {
            id: 'cs-custom-photos',
            type: 'segmented',
            label: 'Vlastní fotky z CardStudia u příkladů barev',
            visible: usesColors,
            getValue: () => (cs.useCustomPhotos !== false ? 'true' : 'false'),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Jen kresby' }
            ],
            hint: 'Když máš vyfocené třeba jablko nebo banán v CardStudiu, automaticky se ukáže u dané barvy.',
            onChange: (val) => {
              cs.useCustomPhotos = val !== 'false';
              global.KlidnaStorage.save();
              renderAll(false);
            }
          },
          {
            id: 'cs-active-colors',
            type: 'custom',
            visible: usesColors,
            render: (sec, ctx) => {
              if (!data) return;
              const activeSet = new Set(getActiveColors().map((c) => c.id));
              const lbl = document.createElement('div');
              lbl.className = 'drawer-setting-label';
              lbl.textContent = `Aktivní barvy (${activeSet.size} / ${data.COLORS.length})`;
              sec.appendChild(lbl);

              const presets = document.createElement('div');
              presets.className = 'action-group';
              presets.style.marginBottom = '8px';
              const addPreset = (txt, ids) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'btn btn-sm';
                b.textContent = txt;
                b.addEventListener('click', () => {
                  cs.activeColors = ids.slice();
                  global.KlidnaStorage.save();
                  if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
                  if (cs.mode === 'find') startFindRound(false);
                  else renderAll(false);
                  ctx.refresh();
                });
                presets.appendChild(b);
              };
              addPreset('6 základních', data.DEFAULT_COLOR_IDS);
              addPreset('Všech 10', data.COLORS.map((c) => c.id));
              sec.appendChild(presets);

              const chips = document.createElement('div');
              chips.className = 'cs-drawer-chips';
              data.COLORS.forEach((c) => {
                const isOn = activeSet.has(c.id);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `cs-drawer-chip${isOn ? ' is-selected' : ''}`;
                btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
                btn.innerHTML = `<span class="cs-drawer-dot" style="background:${c.hex};border-color:${c.border};"></span><span>${global.KlidnaI18n.escapeHtml(c.name)}</span>`;
                btn.addEventListener('click', () => {
                  const cur = new Set(getActiveColors().map((x) => x.id));
                  if (cur.has(c.id)) {
                    if (cur.size <= 2) return; // vždy min. 2 barvy
                    cur.delete(c.id);
                  } else {
                    cur.add(c.id);
                  }
                  cs.activeColors = data.COLORS.filter((x) => cur.has(x.id)).map((x) => x.id);
                  global.KlidnaStorage.save();
                  if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
                  if (cs.mode === 'find') startFindRound(false);
                  else renderAll(false);
                  ctx.refresh();
                });
                chips.appendChild(btn);
              });
              sec.appendChild(chips);
            }
          },
          {
            id: 'cs-active-shapes',
            type: 'custom',
            visible: usesShapes,
            render: (sec, ctx) => {
              if (!data) return;
              const activeSet = new Set(getActiveShapes(false).map((s) => s.id));
              const lbl = document.createElement('div');
              lbl.className = 'drawer-setting-label';
              lbl.textContent = `Aktivní tvary (${activeSet.size} / ${data.SHAPES.length})`;
              sec.appendChild(lbl);

              const chips = document.createElement('div');
              chips.className = 'cs-drawer-chips';
              data.SHAPES.forEach((s) => {
                const isOn = activeSet.has(s.id);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `cs-drawer-chip${isOn ? ' is-selected' : ''}`;
                btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
                btn.textContent = `${s.symbol} ${s.name}`;
                btn.addEventListener('click', () => {
                  const cur = new Set(getActiveShapes(false).map((x) => x.id));
                  if (cur.has(s.id)) {
                    if (cur.size <= 2) return; // vždy min. 2 tvary
                    cur.delete(s.id);
                  } else {
                    cur.add(s.id);
                  }
                  cs.activeShapes = data.SHAPES.filter((x) => cur.has(x.id)).map((x) => x.id);
                  global.KlidnaStorage.save();
                  if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
                  if (cs.mode === 'find') startFindRound(false);
                  else renderAll(false);
                  ctx.refresh();
                });
                chips.appendChild(btn);
              });
              sec.appendChild(chips);
            }
          },
          {
            id: 'cs-rider-icon',
            type: 'segmented',
            label: 'Jezdec při obtahování tvaru',
            visible: () => cs.mode === 'trace',
            getValue: () => String(global.KlidnaStorage.getState().riderIcon || 'dot'),
            options: [
              { value: 'dot', label: 'Tečka' },
              { value: 'car', label: 'Autíčko' },
              { value: 'train', label: 'Vláček' },
              { value: 'ladybug', label: 'Beruška' }
            ],
            onChange: (val) => {
              const st = global.KlidnaStorage.getState();
              st.riderIcon = val;
              global.KlidnaStorage.save();
              if (railInstance) railInstance.redraw();
            }
          }
        ];
      }
    });
  }

  function bindEvents() {
    const modeSeg = document.getElementById('seg-cs-mode');
    if (modeSeg) {
      modeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-mode]') : null;
        if (!btn) return;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        setMode(btn.dataset.csMode, true);
      });
    }

    const exploreTabSeg = document.getElementById('seg-cs-explore-tab');
    if (exploreTabSeg) {
      exploreTabSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-explore-tab]') : null;
        if (!btn) return;
        const cs = getCsState();
        cs.exploreTab = btn.dataset.csExploreTab === 'shapes' ? 'shapes' : 'colors';
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderExplore();
      });
    }

    const exploreGrid = document.getElementById('cs-explore-grid');
    if (exploreGrid) {
      exploreGrid.addEventListener('click', (ev) => {
        const data = global.COLORS_SHAPES_DATA;
        if (!data) return;
        const colorBtn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-explore-color]') : null;
        if (colorBtn) {
          const c = data.getColorById(colorBtn.dataset.csExploreColor);
          colorBtn.classList.remove('is-active-pulse');
          if (typeof colorBtn.offsetWidth === 'number') void colorBtn.offsetWidth;
          colorBtn.classList.add('is-active-pulse');
          setTimeout(() => colorBtn.classList.remove('is-active-pulse'), 600);
          if (global.KlidnaAudio) {
            global.KlidnaAudio.playSoftTap();
            global.KlidnaAudio.speak(`${c.name}. Jako ${c.exampleLabel}.`, { kind: 'sentence' });
          }
          return;
        }
        const shapeBtn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-explore-shape]') : null;
        if (shapeBtn) {
          const s = data.getShapeById(shapeBtn.dataset.csExploreShape);
          shapeBtn.classList.remove('is-active-pulse');
          if (typeof shapeBtn.offsetWidth === 'number') void shapeBtn.offsetWidth;
          shapeBtn.classList.add('is-active-pulse');
          setTimeout(() => shapeBtn.classList.remove('is-active-pulse'), 600);
          if (global.KlidnaAudio) {
            global.KlidnaAudio.playSoftTap();
            global.KlidnaAudio.speak(s.name, { kind: 'word' });
          }
        }
      });
    }

    const findFocusSeg = document.getElementById('seg-cs-find-focus');
    if (findFocusSeg) {
      findFocusSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-find-focus]') : null;
        if (!btn) return;
        const cs = getCsState();
        cs.findFocus = btn.dataset.csFindFocus;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        startFindRound(true);
      });
    }

    const findChoices = document.getElementById('cs-find-choices');
    if (findChoices) {
      findChoices.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-choice]') : null;
        if (!btn) return;
        handleFindChoice(btn);
      });
    }

    const btnFindSpeak = document.getElementById('btn-cs-find-speak');
    if (btnFindSpeak) {
      btnFindSpeak.addEventListener('click', () => {
        if (findState && findState.task && global.KlidnaAudio) {
          global.KlidnaAudio.speak(findState.task.speakPrompt, { kind: 'sentence' });
        }
      });
    }

    const btnTracePrev = document.getElementById('btn-cs-trace-prev');
    const btnTraceNext = document.getElementById('btn-cs-trace-next');
    const btnTraceDemo = document.getElementById('btn-cs-trace-demo');
    const btnTraceReset = document.getElementById('btn-cs-trace-reset');
    const btnTraceSpeak = document.getElementById('btn-cs-trace-speak');

    if (btnTracePrev) btnTracePrev.addEventListener('click', () => { if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap(); stepTraceShape(-1); });
    if (btnTraceNext) btnTraceNext.addEventListener('click', () => { if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap(); stepTraceShape(1); });
    if (btnTraceDemo) btnTraceDemo.addEventListener('click', () => { if (railInstance) railInstance.playDemo(); });
    if (btnTraceReset) btnTraceReset.addEventListener('click', () => { if (railInstance) { railInstance.reset(); traceLocked = false; } });
    if (btnTraceSpeak) {
      btnTraceSpeak.addEventListener('click', () => {
        const shape = getCurrentTraceShape();
        if (shape && global.KlidnaAudio) global.KlidnaAudio.speak(shape.name, { kind: 'word' });
      });
    }

    const penWrap = document.getElementById('cs-trace-colors');
    if (penWrap) {
      penWrap.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-pen]') : null;
        if (!btn) return;
        const hex = btn.dataset.csPen;
        const st = global.KlidnaStorage.getState();
        if (st.tracing) st.tracing.penColor = hex;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderTracePenPalette();
        if (railInstance) railInstance.setPenColor(hex);
        const shape = getCurrentTraceShape();
        const previewEl = document.getElementById('cs-trace-shape-preview');
        if (previewEl && shape && global.COLORS_SHAPES_DATA) {
          previewEl.innerHTML = global.COLORS_SHAPES_DATA.renderShapeSvg(shape.id, hex, '#2a4150');
        }
      });
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    bindEvents();
    registerDrawer();

    if (global.KlidnaRouter) {
      global.KlidnaRouter.register('colorsShapes', {
        onEnter: () => {
          const homeBtn = document.getElementById('btn-nav-home');
          const titleEl = document.getElementById('topbar-title');
          if (homeBtn) homeBtn.classList.remove('hidden');
          if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'palette', 'Barvy a tvary');
          else titleEl.textContent = 'Barvy a tvary';
        }
          if (!activeSession) {
            renderAll(false);
          }
          updateNudgeContext();
        },
        onLeave: () => {
          viewEpoch += 1;
          clearPendingTimer();
          activeSession = null;
          restoreSessionSettings();
          if (railInstance) railInstance.stopDemo();
          if (global.KlidnaNudge && typeof global.KlidnaNudge.disarm === 'function') {
            global.KlidnaNudge.disarm();
          }
        }
      });
    }
  }

  global.KlidnaColorsShapesModule = {
    init,
    renderAll,
    setMode,
    startSession,
    endSession,
    refreshFromExternal,
    getRailInstance: () => railInstance,
    getFindState: () => findState
  };
})(window);
