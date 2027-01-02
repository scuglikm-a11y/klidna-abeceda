/* ==========================================================================
   HLAVNÍ START APLIKACE v2.0 (inicializace modulů, dětská pojistka, warm-up)
   ========================================================================== */

(function (global) {
  'use strict';

  function getParentHoldMs(explicitMs) {
    if (Number.isFinite(Number(explicitMs)) && Number(explicitMs) > 0) return Number(explicitMs);
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const ms = Number(st && st.parentHoldMs);
    return [600, 1000, 2000].includes(ms) ? ms : 1000;
  }

  function formatHoldSec(ms) {
    if (ms === 600) return '0,6 s';
    if (ms === 2000) return '2 s';
    return '1 s';
  }

  // Sdílená nastavitelná rodičovská pojistka (výchozí 1 s, volitelně 0,6 s / 1 s / 2 s)
  function attachHoldGate(btn, opts) {
    if (!btn || btn.dataset.holdGateBound === '1') return;
    const cfg = opts || {};
    btn.dataset.holdGateBound = '1';
    if (btn.classList) btn.classList.add('parent-gate-btn');

    let fill = (cfg.fillId ? document.getElementById(cfg.fillId) : null) || btn.querySelector('.parent-gate-fill');
    if (!fill && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      fill = document.createElement('span');
      fill.className = 'parent-gate-fill';
      fill.setAttribute('aria-hidden', 'true');
      btn.insertBefore(fill, btn.firstChild);
    }

    const customLbl = cfg.labelId ? document.getElementById(cfg.labelId) : null;
    const lblSpan = customLbl || btn.querySelector('.ui-btn-lbl');
    const origText = cfg.defaultLabel || (lblSpan ? lblSpan.textContent : '');
    const origIcon = cfg.defaultIcon || '';

    let holdTimer = null;
    let hintTimer = null;
    let rafId = null;
    let holdStart = 0;
    let holdActive = false;
    let activeHoldMs = getParentHoldMs(cfg.holdMs);

    const setGateLabel = (text, withOrigIcon) => {
      if (customLbl) {
        if (withOrigIcon && origIcon && global.KlidnaIcons) global.KlidnaIcons.setButton(customLbl, origIcon, text);
        else customLbl.textContent = text;
      } else if (lblSpan) {
        lblSpan.textContent = text;
      }
    };

    const resetVisual = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (hintTimer) { clearTimeout(hintTimer); hintTimer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      holdActive = false;
      if (fill) fill.style.width = '0%';
      if (btn.classList) btn.classList.remove('is-hold-hint');
      setGateLabel(origText, true);
    };

    const cancelHold = (ev) => {
      if (!holdActive) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = now - holdStart;
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      holdActive = false;
      if (fill) fill.style.width = '0%';

      // Jemná nápověda při krátkém ťuknutí na tabletu (bez zvuku a bez popupu — dítě neláká)
      if (ev && ev.type === 'pointerup' && elapsed < activeHoldMs) {
        if (btn.classList) btn.classList.add('is-hold-hint');
        setGateLabel(`Podrž ${formatHoldSec(activeHoldMs)}`, false);
        if (hintTimer) clearTimeout(hintTimer);
        hintTimer = setTimeout(() => {
          hintTimer = null;
          if (btn.classList) btn.classList.remove('is-hold-hint');
          setGateLabel(origText, true);
        }, 1600);
        return;
      }
      resetVisual();
    };

    const startHold = (ev) => {
      if (ev.type === 'pointerdown' && ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
      const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { parentGateEnabled: true };
      const bypass = Boolean(!st.parentGateEnabled || (typeof cfg.bypassIf === 'function' && cfg.bypassIf()));
      if (bypass) {
        resetVisual();
        if (typeof cfg.onUnlock === 'function') cfg.onUnlock();
        return;
      }

      activeHoldMs = getParentHoldMs(cfg.holdMs);
      if (hintTimer) { clearTimeout(hintTimer); hintTimer = null; }
      if (btn.classList) btn.classList.remove('is-hold-hint');
      holdActive = true;
      holdStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setGateLabel(`Drž ${formatHoldSec(activeHoldMs)}…`, false);

      const tick = (now) => {
        const curNow = typeof now === 'number' ? now : Date.now();
        const pct = Math.min(100, ((curNow - holdStart) / activeHoldMs) * 100);
        if (fill) fill.style.width = `${pct}%`;
        if (pct < 100 && holdActive && typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(tick);
      };
      if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(tick);

      holdTimer = setTimeout(() => {
        resetVisual();
        if (typeof cfg.onUnlock === 'function') cfg.onUnlock();
      }, activeHoldMs);
    };

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
  }

  function bindParentGateButtons() {
    const parentBtn = document.getElementById('btn-open-parent');
    if (parentBtn) {
      attachHoldGate(parentBtn, {
        fillId: 'parent-gate-fill',
        labelId: 'parent-gate-label',
        defaultIcon: 'settings',
        defaultLabel: 'Pro rodiče',
        bypassIf: () => global.KlidnaRouter.getCurrent() === 'parent',
        onUnlock: () => global.KlidnaRouter.navigate('parent')
      });
    }

    const plannerBtn = document.getElementById('btn-open-planner');
    if (plannerBtn) {
      attachHoldGate(plannerBtn, {
        defaultLabel: 'Úkolník',
        bypassIf: () => global.KlidnaRouter.getCurrent() === 'planner',
        onUnlock: () => {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          global.KlidnaRouter.navigate('planner');
        }
      });
    }

    document.querySelectorAll('[data-open-module-drawer]').forEach((btn) => {
      const modId = btn.dataset.openModuleDrawer;
      attachHoldGate(btn, {
        defaultLabel: 'Nastavení',
        bypassIf: () => Boolean(global.KlidnaModuleDrawer && global.KlidnaModuleDrawer.getActiveModuleId() === modId),
        onUnlock: () => {
          if (!global.KlidnaModuleDrawer) return;
          if (global.KlidnaModuleDrawer.getActiveModuleId() === modId) {
            global.KlidnaModuleDrawer.close();
          } else {
            global.KlidnaModuleDrawer.open(modId);
          }
        }
      });
    });
  }

  function registerPlaceholders() {
    // Všechny 4 hlavní moduly jsou odemčené (Etapa 1–4)
  }

  function bindGlobalControls() {
    const homeBtn = document.getElementById('btn-nav-home');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        global.KlidnaAudio.playSoftTap();
        if (global.KlidnaRouter.getCurrent() === 'parent') {
          global.KlidnaRouter.navigateBackFromParent();
        } else {
          global.KlidnaRouter.navigate('home');
        }
      });
    }

    // Tlačítko Úkolníku je napojené přes sdílenou 1,5s rodičovskou pojistku v bindParentGateButtons()

    const parentBackBtn = document.getElementById('btn-parent-back');
    if (parentBackBtn) {
      parentBackBtn.addEventListener('click', () => {
        global.KlidnaAudio.playSoftTap();
        global.KlidnaRouter.navigateBackFromParent();
      });
    }

    // Režim „🔒 Jen pro dítě“ — skryje rušivé lišty a ikony, odemčení 2s podržením
    const focusBtn = document.getElementById('btn-focus-mode');
    const exitFocusBtn = document.getElementById('btn-exit-focus');
    const exitFocusFill = document.getElementById('focus-exit-fill');
    const exitFocusLabel = document.getElementById('focus-exit-label');

    const toggleDeviceFullscreen = (enter) => {
      try {
        const docEl = document.documentElement;
        if (enter) {
          if (document.fullscreenElement || document.webkitFullscreenElement) return;
          if (docEl && typeof docEl.requestFullscreen === 'function') {
            const p = docEl.requestFullscreen({ navigationUI: 'hide' });
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } else if (docEl && typeof docEl.webkitRequestFullscreen === 'function') {
            docEl.webkitRequestFullscreen();
          }
        } else {
          if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
            const p = document.exitFullscreen();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } else if (document.webkitFullscreenElement && typeof document.webkitExitFullscreen === 'function') {
            document.webkitExitFullscreen();
          }
        }
      } catch (_e) { /* prohlížeč bez podpory Fullscreen API — tichý fallback */ }
    };

    const setChildFocus = (enabled) => {
      const on = Boolean(enabled);
      if (on && global.KlidnaRouter.getCurrent() === 'parent') {
        global.KlidnaRouter.navigateBackFromParent();
      } else if (on && global.KlidnaRouter.getCurrent() === 'planner') {
        global.KlidnaRouter.navigate('home');
      }
      if (on && global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.exitEditMode === 'function') {
        global.KlidnaSentencesModule.exitEditMode();
      }
      if (on && global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.exitEditMode === 'function') {
        global.KlidnaWordsAacModule.exitEditMode();
      }
      if (on && global.KlidnaCardStudio && typeof global.KlidnaCardStudio.close === 'function') {
        global.KlidnaCardStudio.close();
      }
      if (on && global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.close === 'function') {
        global.KlidnaModuleDrawer.close();
      }
      document.body.classList.toggle('is-child-focus', on);
      if (exitFocusBtn) exitFocusBtn.classList.toggle('hidden', !on);
      toggleDeviceFullscreen(on);
      if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    };

    global.KlidnaApp = { setChildFocus, attachHoldGate, getParentHoldMs, formatHoldSec };

    if (focusBtn) {
      focusBtn.addEventListener('click', () => setChildFocus(true));
    }

    if (exitFocusBtn) {
      let fTimer = null;
      let fHintTimer = null;
      let fRaf = null;
      let fStart = 0;
      let fActive = false;
      let fHoldMs = getParentHoldMs();

      const resetExitVisual = () => {
        if (fTimer) { clearTimeout(fTimer); fTimer = null; }
        if (fHintTimer) { clearTimeout(fHintTimer); fHintTimer = null; }
        if (fRaf) { cancelAnimationFrame(fRaf); fRaf = null; }
        fActive = false;
        if (exitFocusFill) exitFocusFill.style.width = '0%';
        if (exitFocusBtn.classList) exitFocusBtn.classList.remove('is-hold-hint');
        if (exitFocusLabel) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(exitFocusLabel, 'lock', 'Odemknout');
          else exitFocusLabel.textContent = 'Odemknout';
        }
      };

      const cancelExitHold = (ev) => {
        if (!fActive) return;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = now - fStart;
        if (fTimer) { clearTimeout(fTimer); fTimer = null; }
        if (fRaf) { cancelAnimationFrame(fRaf); fRaf = null; }
        fActive = false;
        if (exitFocusFill) exitFocusFill.style.width = '0%';
        if (ev && ev.type === 'pointerup' && elapsed < fHoldMs) {
          if (exitFocusBtn.classList) exitFocusBtn.classList.add('is-hold-hint');
          if (exitFocusLabel) exitFocusLabel.textContent = `Podrž ${formatHoldSec(fHoldMs)}`;
          if (fHintTimer) clearTimeout(fHintTimer);
          fHintTimer = setTimeout(() => {
            fHintTimer = null;
            resetExitVisual();
          }, 1600);
          return;
        }
        resetExitVisual();
      };

      const startExitHold = (ev) => {
        if (ev.type === 'pointerdown' && ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
        fHoldMs = getParentHoldMs();
        if (fHintTimer) { clearTimeout(fHintTimer); fHintTimer = null; }
        if (exitFocusBtn.classList) exitFocusBtn.classList.remove('is-hold-hint');
        fActive = true;
        fStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (exitFocusLabel) exitFocusLabel.textContent = `Drž ${formatHoldSec(fHoldMs)}…`;

        const tick = (now) => {
          const curNow = typeof now === 'number' ? now : Date.now();
          const pct = Math.min(100, ((curNow - fStart) / fHoldMs) * 100);
          if (exitFocusFill) exitFocusFill.style.width = `${pct}%`;
          if (pct < 100 && fActive && typeof requestAnimationFrame === 'function') fRaf = requestAnimationFrame(tick);
        };
        if (typeof requestAnimationFrame === 'function') fRaf = requestAnimationFrame(tick);

        fTimer = setTimeout(() => {
          resetExitVisual();
          setChildFocus(false);
        }, fHoldMs);
      };

      exitFocusBtn.addEventListener('pointerdown', startExitHold);
      exitFocusBtn.addEventListener('pointerup', cancelExitHold);
      exitFocusBtn.addEventListener('pointerleave', cancelExitHold);
      exitFocusBtn.addEventListener('pointercancel', cancelExitHold);
    }

    document.addEventListener('keydown', (ev) => {
      if (ev.ctrlKey && ev.shiftKey && ev.key.toLowerCase() === 'l') {
        ev.preventDefault();
        setChildFocus(!document.body.classList.contains('is-child-focus'));
      }
    });

    document.addEventListener('click', (ev) => {
      const gotoBtn = ev.target && ev.target.closest ? ev.target.closest('[data-goto]') : null;
      if (!gotoBtn) return;
      global.KlidnaRouter.navigate(gotoBtn.dataset.goto);
    });

    const soundBtn = document.getElementById('btn-toggle-sound');
    const syncSoundBtn = () => {
      const on = global.KlidnaStorage.getState().soundEnabled !== false;
      if (soundBtn) {
        soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (global.KlidnaIcons) {
          global.KlidnaIcons.setButton(soundBtn, on ? 'sound' : 'mute', on ? 'Zvuk' : 'Ticho');
        } else {
          soundBtn.textContent = on ? 'Zvuk' : 'Ticho';
        }
      }
    };
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        st.soundEnabled = !st.soundEnabled;
        if (!st.soundEnabled) global.KlidnaAudio.stopAll();
        global.KlidnaStorage.save();
        syncSoundBtn();
      });
    }
    syncSoundBtn();

    // Živý štítek stavu offline hlasu v horní liště
    const voicePill = document.getElementById('global-voice-pill');
    global.KlidnaAudio.onStatusChange((st) => {
      if (!voicePill) return;
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(voicePill, 'speaker', st.label);
      else voicePill.textContent = st.label;
      voicePill.classList.toggle('is-ready', st.state === 'ready');
      voicePill.classList.toggle('is-busy', st.state === 'loading' || st.state === 'synthesizing');
    });
  }

  let deferredInstallPrompt = null;

  function updatePwaInstallUI() {
    const btn = document.getElementById('btn-install-pwa');
    const statusEl = document.getElementById('parent-pwa-status');
    const isStandalone = Boolean(
      (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches))
      || window.navigator.standalone === true
    );
    if (isStandalone) {
      if (btn) btn.classList.add('hidden');
      if (statusEl) statusEl.textContent = '✓ Běží jako samostatná nainstalovaná aplikace na ploše (bez lišty prohlížeče).';
      return;
    }
    if (deferredInstallPrompt) {
      if (btn) btn.classList.remove('hidden');
      if (statusEl) statusEl.textContent = 'Připraveno k instalaci! Klepni na tlačítko vpravo a na ploše se vytvoří ikona bez lišty prohlížeče.';
    } else {
      if (btn) btn.classList.add('hidden');
      if (statusEl) statusEl.textContent = 'V Google Chrome na Androidu otevři menu ⋮ → „Nainstalovat aplikaci“ (na iPadu v Safari: Sdílet → Přidat na plochu).';
    }
  }

  function bindPwaInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      deferredInstallPrompt = ev;
      updatePwaInstallUI();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      updatePwaInstallUI();
    });

    const btn = document.getElementById('btn-install-pwa');
    if (btn) {
      btn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        try { await deferredInstallPrompt.userChoice; } catch (e) { /* ignore */ }
        deferredInstallPrompt = null;
        updatePwaInstallUI();
      });
    }
    updatePwaInstallUI();
  }

  const APP_VERSION = 'e5-26';
  let swRegistration = null;

  function registerServiceWorker() {
    const verEl = document.getElementById('parent-app-version');
    if (verEl) verEl.textContent = `Verze aplikace: ${APP_VERSION}`;

    const checkBtn = document.getElementById('btn-check-pwa-update');
    if (checkBtn) {
      checkBtn.addEventListener('click', async () => {
        const msgEl = document.getElementById('parent-backup-msg');
        if (!swRegistration) {
          if (msgEl) msgEl.textContent = `Běží lokální režim (${APP_VERSION}).`;
          return;
        }
        if (msgEl) msgEl.textContent = 'Kontroluji novou verzi…';
        try {
          await swRegistration.update();
          if (swRegistration.waiting) {
            if (msgEl) msgEl.textContent = 'Nová verze je připravená — obnovuji aplikaci…';
            window.location.reload();
          } else {
            if (msgEl) msgEl.textContent = `Máš nejnovější verzi (${APP_VERSION}) ✓`;
          }
        } catch (_e) {
          if (msgEl) msgEl.textContent = `Bez připojení — běží offline verze (${APP_VERSION}).`;
        }
      });
    }

    if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
      let swReloading = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        swRegistration = reg;
        if (reg && typeof reg.update === 'function') {
          reg.update().catch(() => {});
        }
      }).catch(() => {});
    }
  }

  function boot() {
    global.KlidnaI18n.setLang('cs');
    global.KlidnaStorage.load();
    if (global.KlidnaIcons && typeof global.KlidnaIcons.hydrate === 'function') {
      global.KlidnaIcons.hydrate();
    }

    global.KlidnaHomeModule.init();
    global.KlidnaSentencesModule.init();
    global.KlidnaTracingModule.init();
    global.KlidnaMathModule.init();
    if (global.KlidnaWordsAacModule) global.KlidnaWordsAacModule.init();
    if (global.KlidnaCalendarModule) global.KlidnaCalendarModule.init();
    if (global.KlidnaColorsShapesModule) global.KlidnaColorsShapesModule.init();
    if (global.KlidnaGuidePrintModule) global.KlidnaGuidePrintModule.init();
    global.KlidnaMissionPlan.init();
    global.KlidnaParentModule.init();
    registerPlaceholders();

    if (global.KlidnaMedia && typeof global.KlidnaMedia.init === 'function') {
      global.KlidnaMedia.init();
    }
    if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.init === 'function') {
      global.KlidnaModuleDrawer.init();
    }
    if (global.KlidnaNudge && typeof global.KlidnaNudge.init === 'function') {
      global.KlidnaNudge.init();
    }

    bindGlobalControls();
    bindParentGateButtons();
    bindPwaInstallPrompt();
    registerServiceWorker();

    global.KlidnaRouter.navigate('home');

    // Přednačtení (warm-up) aktivního ONNX hlasu na pozadí hned po startu!
    setTimeout(() => {
      global.KlidnaAudio.warmupActiveVoice();
    }, 350);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
