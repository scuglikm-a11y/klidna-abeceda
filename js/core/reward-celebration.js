/* ==========================================================================
   JÁDRO: 🌟 Sdílená Klidná PAS pochvala (Etapa 5.1)
   - 3 úrovně v Nastavení:
     * 'calm'    (🌿 Tichá)       — jen jemný akord, 0 animací, 0 mluvení
     * 'pas'     (⭐ Veselá PAS)  — hlasová pochvala Kasandrou/Jirkou + 6 pomalých hvězdiček
     * 'playful' (🎉 Hravá)       — hlasová pochvala + 10 klidných barevných hvězdiček a bublin
   - 100 % neblokující overlay (pointer-events: none, 0 px posun layoutu, 0 blikání)
   - Sdíleno napříč: Opisování, Matematika, Skládání vět, Kalendář i Denní úkolník
   - Nikdy nepoužívat v AAK komunikátoru!
   ========================================================================== */

(function (global) {
  'use strict';

  const PRAISE_POOL = [
    'Výborně! Skvělá práce.',
    'Paráda, zvládl jsi to!',
    'Máš všechny hvězdičky, super!',
    'Jsi šikulka, povedlo se to!',
    'Skvělá práce, jen tak dál!'
  ];

  const PRAISE_WITH_NAME = [
    (name) => `Výborně, ${name}! Skvělá práce.`,
    (name) => `Paráda, ${name}, zvládl jsi to!`,
    (name) => `Super, ${name}! Máš všechny hvězdičky.`,
    (name) => `Skvělá práce, ${name}!`
  ];

  let praiseIdx = 0;
  let overlayEl = null;
  let cleanupTimer = null;

  function getRewardStyle() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const style = st && st.rewardStyle;
    return (style === 'calm' || style === 'pas' || style === 'playful') ? style : 'pas';
  }

  function buildPraisePhrase(customText) {
    if (customText && String(customText).trim()) return String(customText).trim();
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const childName = (global.KlidnaStorage && typeof global.KlidnaStorage.getSpokenChildName === 'function')
      ? global.KlidnaStorage.getSpokenChildName()
      : String((st && st.childName) || '').trim();
    praiseIdx += 1;
    if (childName) {
      const fn = PRAISE_WITH_NAME[praiseIdx % PRAISE_WITH_NAME.length];
      return fn(childName);
    }
    return PRAISE_POOL[praiseIdx % PRAISE_POOL.length];
  }

  function ensureOverlay() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (overlayEl && overlayEl.parentNode) return overlayEl;
    const existing = document.getElementById('klidna-reward-overlay');
    if (existing) {
      overlayEl = existing;
      return overlayEl;
    }
    if (typeof document.createElement !== 'function') return null;
    overlayEl = document.createElement('div');
    overlayEl.id = 'klidna-reward-overlay';
    overlayEl.className = 'reward-overlay';
    overlayEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function spawnFloatingParticles(style) {
    const layer = ensureOverlay();
    if (!layer) return;
    if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }

    const count = style === 'playful' ? 10 : 6;
    const symbols = style === 'playful'
      ? ['⭐', '🌟', '✨', '💛', '🎈', '⭐', '🌟', '✨', '🎈', '💛']
      : ['⭐', '✨', '🌟', '⭐', '✨', '🌟'];

    const items = [];
    for (let i = 0; i < count; i++) {
      const leftPct = 14 + Math.round((i / Math.max(1, count - 1)) * 72);
      const delayMs = (i % 3) * 140;
      const sizeRem = style === 'playful' ? (1.8 + (i % 3) * 0.35) : (1.6 + (i % 2) * 0.35);
      items.push(
        `<span class="reward-floater" style="left:${leftPct}%; animation-delay:${delayMs}ms; font-size:${sizeRem.toFixed(2)}rem;">${symbols[i % symbols.length]}</span>`
      );
    }
    layer.innerHTML = items.join('');
    layer.classList.add('is-active');

    cleanupTimer = setTimeout(() => {
      if (layer) {
        layer.classList.remove('is-active');
        layer.innerHTML = '';
      }
      cleanupTimer = null;
    }, 2200);
  }

  /* Hlavní funkce: vyvolat po splnění celé série hvězdiček nebo finále plánu.
     Etapa 5.30: vrací také speechPromise a podporuje opts.afterPromise (nikdy neutíná rozmluvené slovo!) */
  function celebrate(opts) {
    const o = opts || {};
    const style = o.forceStyle || getRewardStyle();

    if (o.playChime !== false && global.KlidnaAudio && typeof global.KlidnaAudio.playGentleChime === 'function') {
      global.KlidnaAudio.playGentleChime();
    }

    if (style === 'calm') {
      return { style, spoken: '', speechPromise: Promise.resolve(false) };
    }

    spawnFloatingParticles(style);

    const phrase = buildPraisePhrase(o.spokenText);
    let speechPromise = Promise.resolve(false);
    if (o.speak !== false && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      const delayMs = Number.isFinite(o.speakDelayMs) ? o.speakDelayMs : 280;
      const runSpeak = () => {
        if (typeof o.shouldStillSpeak === 'function' && !o.shouldStillSpeak()) {
          return Promise.resolve(false);
        }
        if (!global.KlidnaAudio || typeof global.KlidnaAudio.speak !== 'function') {
          return Promise.resolve(false);
        }
        return Promise.resolve(global.KlidnaAudio.speak(phrase, { kind: 'phrase' })).catch(() => false);
      };

      const waitPrev = o.afterPromise
        ? Promise.race([
          Promise.resolve(o.afterPromise).catch(() => false),
          new Promise((r) => setTimeout(r, 4500))
        ])
        : Promise.resolve(true);

      speechPromise = waitPrev.then(() => {
        if (delayMs > 0) {
          return new Promise((r) => setTimeout(r, delayMs)).then(runSpeak);
        }
        return runSpeak();
      });
    }

    return { style, spoken: phrase, speechPromise };
  }

  global.KlidnaReward = {
    getRewardStyle,
    buildPraisePhrase,
    celebrate
  };
})(window);
