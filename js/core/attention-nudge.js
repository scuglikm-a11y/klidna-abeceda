/* ==========================================================================
   JÁDRO: 🔔 Klidný návrat k úkolu (Etapa 5.4 — Least-to-Most Audio Redirect)
   - Pomáhá dítěti s PAS vrátit pozornost k rozdělanému cvičení bez únavného
     lidského napomínání a bez jakéhokoli viditelného časovače (0 stresu!).
   - Tvrdé PAS pojistky:
     * Výchozí stav je VYPNUTO (rodič volí 30 s / 45 s / 60 s — respektuje wait time).
     * Strop max. 2 připomínky za 1 úkol → pak ticho a uvolnění displeje (brání
       stimmingu na nečinnost i volání do prázdného pokoje).
     * NULOVÉ použití v AAK komunikátoru, Ranním přehledu, Nastavení, Úkolníku,
       CardStudiu ani na rozcestníku.
     * Pozitivní, neutrální formulace „Prvně–Potom“ se jménem dítěte a odměnou.
     * Jemný teplý dřevěný tón přes Web Audio API (100 % offline) + bezpečný
       Screen Wake Lock na Android tabletu během aktivního úkolu.
   ========================================================================== */

(function (global) {
  'use strict';

  const ALLOWED_DELAYS = [0, 30, 45, 60];
  const MAX_NUDGES = 2;
  const SECOND_NUDGE_DELAY_SEC = 45;

  let initialized = false;
  let activeContext = null; // { module, getPrompt, highlightSelector }
  let timerId = null;
  let pulseTimerId = null;
  let nudgeCount = 0;
  let wakeLockSentinel = null;
  let audioCtx = null;
  let lastActivityAt = 0;
  let paused = false;

  function getSettings() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const raw = (st && st.nudge && typeof st.nudge === 'object') ? st.nudge : {};
    const delaySec = ALLOWED_DELAYS.includes(Number(raw.delaySec)) ? Number(raw.delaySec) : 0;
    const mode = raw.mode === 'tone' ? 'tone' : 'voice';
    return { delaySec, mode };
  }

  function setSettings(partial) {
    if (!global.KlidnaStorage) return getSettings();
    const st = global.KlidnaStorage.getState();
    if (!st.nudge || typeof st.nudge !== 'object') {
      st.nudge = { delaySec: 0, mode: 'voice' };
    }
    if (partial && partial.delaySec !== undefined) {
      const d = Number(partial.delaySec);
      st.nudge.delaySec = ALLOWED_DELAYS.includes(d) ? d : 0;
    }
    if (partial && partial.mode !== undefined) {
      st.nudge.mode = partial.mode === 'tone' ? 'tone' : 'voice';
    }
    global.KlidnaStorage.save();

    if (st.nudge.delaySec <= 0) {
      clearTimer();
      releaseWakeLock();
    } else if (activeContext) {
      nudgeCount = 0;
      scheduleNext(st.nudge.delaySec);
      requestWakeLock();
    }
    return getSettings();
  }

  /* ---------- Screen Wake Lock (udrží tablet rozsvícený během cvičení) ---------- */

  async function requestWakeLock() {
    try {
      const nav = global.navigator;
      if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== 'function') return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (wakeLockSentinel) return;
      wakeLockSentinel = await nav.wakeLock.request('screen');
      if (wakeLockSentinel && typeof wakeLockSentinel.addEventListener === 'function') {
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } catch (err) {
      wakeLockSentinel = null;
    }
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const ref = wakeLockSentinel;
    wakeLockSentinel = null;
    try {
      if (typeof ref.release === 'function') ref.release();
    } catch (err) { /* ignore */ }
  }

  /* ---------- Teplý offline dřevěný tón (Web Audio API, 0 ostrých alarmů) ---------- */

  function playWarmWoodTone() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true };
    if (st && st.soundEnabled === false) return false;
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return false;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const notes = [
        { freq: 329.63, start: 0,    dur: 0.24, gain: 0.11 }, // jemné E4
        { freq: 392.00, start: 0.14, dur: 0.34, gain: 0.12 }  // teplé G4
      ];
      notes.forEach((n) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        g.gain.setValueAtTime(0.0001, now + n.start);
        g.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ---------- Stavitel neutrální pozitivní věty „Prvně–Potom“ ---------- */

  function getActiveMissionRewardLabel() {
    if (!global.KlidnaMissionPlan || typeof global.KlidnaMissionPlan.getActivePlan !== 'function') return '';
    const plan = global.KlidnaMissionPlan.getActivePlan();
    if (!plan || plan.phase !== 'running') return '';
    if (typeof global.KlidnaMissionPlan.getRewardMeta === 'function') {
      const meta = global.KlidnaMissionPlan.getRewardMeta(plan.rewardId, plan.rewardLabel);
      return (meta && meta.displayLabel) ? meta.displayLabel : '';
    }
    return '';
  }

  function buildNudgePhrase(attemptNumber, ctxOverride) {
    const ctx = ctxOverride || activeContext;
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const childName = (global.KlidnaStorage && typeof global.KlidnaStorage.getSpokenChildName === 'function')
      ? global.KlidnaStorage.getSpokenChildName()
      : String((st && st.childName) || '').trim();
    const prefix = childName ? `${childName}, ` : '';
    const rewardLabel = getActiveMissionRewardLabel();

    let core = '';
    if (ctx && typeof ctx.getPrompt === 'function') {
      try { core = String(ctx.getPrompt() || '').trim(); } catch (err) { core = ''; }
    } else if (ctx && typeof ctx.promptText === 'string') {
      core = ctx.promptText.trim();
    }

    if (rewardLabel) {
      if (core) {
        const cleanCore = core.replace(/[.!?]+$/, '');
        return `${prefix}${cleanCore} a pak bude ${rewardLabel}.`;
      }
      return `${prefix}ještě chvilku a pak bude ${rewardLabel}.`;
    }

    if (core) {
      const hasPunct = /[.!?]$/.test(core);
      return `${prefix}${core}${hasPunct ? '' : '.'}`;
    }
    return attemptNumber >= 2
      ? `${prefix}ještě kousek a máme hotovo.`
      : `${prefix}podívej, můžeme pokračovat v úkolu.`;
  }

  /* ---------- Pomalé vizuální nadechnutí cíle (0 blikání, 0 posunu) ---------- */

  function triggerVisualPulse(selector) {
    if (!selector || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
    const el = document.querySelector(selector);
    if (!el || !el.classList) return;
    if (pulseTimerId) clearTimeout(pulseTimerId);
    el.classList.remove('klidna-nudge-pulse');
    el.classList.add('klidna-nudge-pulse');
    pulseTimerId = setTimeout(() => {
      try { el.classList.remove('klidna-nudge-pulse'); } catch (err) { /* ignore */ }
      pulseTimerId = null;
    }, 1800);
  }

  /* ---------- Kontrola, zda smíme připomenout ---------- */

  function isBlockedNow() {
    if (paused) return true;
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    if (st && st.soundEnabled === false) return true;
    if (typeof document !== 'undefined') {
      if (document.hidden) return true;
      // Nikdy nepřipomínat, když je otevřené 📷 CardStudio
      const csModal = document.getElementById('card-studio-modal');
      if (csModal && csModal.classList && !csModal.classList.contains('hidden')) return true;
    }
    if (global.KlidnaRouter && typeof global.KlidnaRouter.getCurrent === 'function') {
      const route = global.KlidnaRouter.getCurrent();
      if (['home', 'parent', 'planner', 'mission-step'].includes(route)) return true;
    }
    return false;
  }

  function clearTimer() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function scheduleNext(delaySec) {
    clearTimer();
    if (!activeContext || delaySec <= 0 || nudgeCount >= MAX_NUDGES) return;
    timerId = setTimeout(() => {
      timerId = null;
      fireNudge();
    }, delaySec * 1000);
  }

  function fireNudge() {
    const cfg = getSettings();
    if (!activeContext || cfg.delaySec <= 0 || nudgeCount >= MAX_NUDGES) return null;
    if (isBlockedNow()) {
      // Pokud je karta zrovna skrytá nebo ztlumená, zkusíme znovu po pauze (nepřičítáme pokus)
      scheduleNext(cfg.delaySec);
      return null;
    }

    nudgeCount += 1;
    playWarmWoodTone();
    triggerVisualPulse(activeContext.highlightSelector);

    // Etapa 5.5 — čistý Least-to-Most (PMC3680153):
    // 1. připomínka = jen jemný dřevěný tón + pomalé vizuální nadechnutí (dítě má prostor vrátit se samo)
    // 2. připomínka = teprve při přetrvávající nečinnosti klidný, neutrální hlas s „Prvně–Potom“
    let spoken = '';
    if (cfg.mode === 'voice' && nudgeCount >= 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      spoken = buildNudgePhrase(nudgeCount, activeContext);
      setTimeout(() => {
        if (!activeContext || isBlockedNow()) return;
        global.KlidnaAudio.speak(spoken, { kind: 'phrase', rate: 0.94 });
      }, 360);
    }

    if (nudgeCount < MAX_NUDGES) {
      const nextDelay = Math.max(cfg.delaySec, SECOND_NUDGE_DELAY_SEC);
      scheduleNext(nextDelay);
    } else {
      // Strop dosažen → ticho a uvolnění obrazovky (šetří baterii a brání stimmingu)
      clearTimer();
      releaseWakeLock();
    }

    return { attempt: nudgeCount, mode: cfg.mode, spoken };
  }

  /* ---------- Veřejné API pro moduly, Router a Nastavení ---------- */

  function arm(ctx) {
    if (!ctx || typeof ctx !== 'object') {
      disarm();
      return;
    }
    activeContext = {
      module: String(ctx.module || ''),
      getPrompt: typeof ctx.getPrompt === 'function' ? ctx.getPrompt : null,
      promptText: typeof ctx.promptText === 'string' ? ctx.promptText : '',
      highlightSelector: typeof ctx.highlightSelector === 'string' ? ctx.highlightSelector : ''
    };
    nudgeCount = 0;
    const cfg = getSettings();
    if (cfg.delaySec > 0) {
      scheduleNext(cfg.delaySec);
      requestWakeLock();
    } else {
      clearTimer();
      releaseWakeLock();
    }
  }

  function disarm() {
    activeContext = null;
    nudgeCount = 0;
    paused = false;
    clearTimer();
    releaseWakeLock();
  }

  function setPaused(flag) {
    paused = Boolean(flag);
    if (paused) {
      clearTimer();
      releaseWakeLock();
    } else if (activeContext) {
      const cfg = getSettings();
      if (cfg.delaySec > 0) {
        nudgeCount = 0;
        scheduleNext(cfg.delaySec);
        requestWakeLock();
      }
    }
    return paused;
  }

  function notifyActivity() {
    const now = Date.now();
    if (now - lastActivityAt < 250) return;
    lastActivityAt = now;
    if (!activeContext || paused) return;
    const cfg = getSettings();
    if (cfg.delaySec <= 0) return;
    nudgeCount = 0;
    scheduleNext(cfg.delaySec);
    requestWakeLock();
  }

  function testNow() {
    const cfg = getSettings();
    playWarmWoodTone();
    const demoCtx = { promptText: 'podívej, čeká tu písmenko S' };
    const phrase = buildNudgePhrase(2, demoCtx);
    if (cfg.mode === 'voice' && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      setTimeout(() => {
        if (global.KlidnaAudio) global.KlidnaAudio.speak(phrase, { kind: 'phrase', rate: 0.94 });
      }, 360);
    }
    return { mode: cfg.mode, spoken: cfg.mode === 'voice' ? phrase : '' };
  }

  function getDebugState() {
    return {
      armed: Boolean(activeContext),
      paused,
      module: activeContext ? activeContext.module : '',
      nudgeCount,
      maxNudges: MAX_NUDGES,
      settings: getSettings()
    };
  }

  function init() {
    if (initialized || typeof document === 'undefined') return;
    initialized = true;
    const onAct = () => notifyActivity();
    document.addEventListener('pointerdown', onAct, { passive: true });
    document.addEventListener('keydown', onAct, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        releaseWakeLock();
      } else if (activeContext && getSettings().delaySec > 0 && nudgeCount < MAX_NUDGES) {
        requestWakeLock();
      }
    });
  }

  global.KlidnaNudge = {
    init,
    arm,
    disarm,
    setPaused,
    notifyActivity,
    getSettings,
    setSettings,
    buildNudgePhrase,
    playWarmWoodTone,
    testNow,
    fireNowForTest: fireNudge,
    getDebugState,
    ALLOWED_DELAYS,
    MAX_NUDGES
  };
})(window);
