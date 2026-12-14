/* ==========================================================================
   JÁDRO: Sdílené TEACCH „Přesýpací hvězdičky“ (Etapa 2.5)
   - Jeden stavební blok pro všechny cvičební moduly:
     * ✏️ Opisování (automatické 1× / 2× / 3× / 5× + rozjasňování obrázku)
     * 🧩 Skládání slov a vět (volitelná Žetonová lišta 3× / 5× pro dril slabik)
     * ➕ Matematika (Etapa 3) & Hledačka (Etapa 4.5)
   - Zákaz použití v čistém AAK komunikátoru (komunikace není test!).
   ========================================================================== */

(function (global) {
  'use strict';

  const ALLOWED_TRACING_TARGETS = [1, 2, 3, 5];
  const ALLOWED_SENTENCE_TARGETS = [0, 3, 5];

  let stepAudioCtx = null;

  function clampCount(count) {
    const n = Number(count);
    return Number.isFinite(n) && n > 0 ? Math.min(99, Math.floor(n)) : 0;
  }

  function normalizeTarget(target, allowed, fallback) {
    const n = Number(target);
    return allowed.includes(n) ? n : fallback;
  }

  function isGoalReached(count, target) {
    const t = Math.max(1, Number(target) || 1);
    return clampCount(count) >= t;
  }

  /* Plynulé rozjasňování obrázku (Cesta A): 0 % = 0.46 opacity / 0.30 saturate → 100 % = plné barvy */
  function getRevealStyle(count, target) {
    const t = Math.max(1, Number(target) || 1);
    const ratio = Math.max(0, Math.min(1, clampCount(count) / t));
    const opacity = (0.46 + 0.54 * ratio).toFixed(2);
    const sat = (0.30 + 0.70 * ratio).toFixed(2);
    return `opacity:${opacity};filter:saturate(${sat});`;
  }

  /* Vykreslení řady hvězdiček (neinteraktivní pro Opisování i interaktivní Žetonová lišta pro Věty) */
  function renderStarsHtml(count, target, opts) {
    const options = opts || {};
    const t = Math.max(1, Number(target) || 1);
    const c = clampCount(count);
    const filled = Math.min(t, c);
    const done = c >= t;
    const interactive = Boolean(options.interactive);
    const compact = Boolean(options.compact);

    const stars = [];
    for (let i = 0; i < t; i++) {
      const isLit = i < filled;
      const cls = `star-goal-item${isLit ? ' is-filled' : ''}${done ? ' is-complete' : ''}`;
      if (interactive) {
        stars.push(
          `<button type="button" class="${cls} is-clickable" data-star-slot="${i}" aria-label="${isLit ? 'Splněná hvězdička' : 'Přidat hvězdičku'}">${isLit ? '⭐' : '☆'}</button>`
        );
      } else {
        stars.push(`<span class="${cls}" aria-hidden="true">${isLit ? '⭐' : '☆'}</span>`);
      }
    }

    const labelText = options.label !== undefined
      ? options.label
      : (done ? `${filled}/${t} ✓` : `${filled}/${t}`);
    const labelHtml = labelText ? `<span class="star-goal-counter">${labelText}</span>` : '';
    const extraCls = `${compact ? ' is-compact' : ''}${done ? ' is-complete' : ''}`;

    return `<div class="star-goal-row${extraCls}" role="img" aria-label="Splněno ${filled} z ${t} hvězdiček">${stars.join('')}${labelHtml}</div>`;
  }

  /* Jemný mezikolový tón (odlišný od vítězného akordu při dosypání poslední hvězdičky) */
  function playStarStepTone() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true };
    if (!st.soundEnabled) return;
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        return;
      }
      if (!stepAudioCtx) stepAudioCtx = new Ctx();
      if (stepAudioCtx.state === 'suspended') stepAudioCtx.resume();
      const now = stepAudioCtx.currentTime;
      const osc = stepAudioCtx.createOscillator();
      const gain = stepAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // klidné C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14); // E5
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(stepAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    }
  }

  function playProgressSound(count, target) {
    if (isGoalReached(count, target)) {
      if (global.KlidnaAudio) global.KlidnaAudio.playGentleChime();
    } else {
      playStarStepTone();
    }
  }

  global.KlidnaStarGoal = {
    ALLOWED_TRACING_TARGETS,
    ALLOWED_SENTENCE_TARGETS,
    clampCount,
    normalizeTarget,
    isGoalReached,
    getRevealStyle,
    renderStarsHtml,
    playStarStepTone,
    playProgressSound
  };
})(window);
