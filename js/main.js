/* ==========================================================================
   HLAVNÍ START APLIKACE v2.0 (inicializace modulů, dětská pojistka, warm-up)
   ========================================================================== */

(function (global) {
  'use strict';

  function bindParentGateButton() {
    const btn = document.getElementById('btn-open-parent');
    const fill = document.getElementById('parent-gate-fill');
    const lbl = document.getElementById('parent-gate-label');
    if (!btn) return;

    let holdTimer = null;
    let rafId = null;
    let holdStart = 0;
    const HOLD_MS = 1500;

    const resetVisual = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (fill) fill.style.width = '0%';
      if (lbl) {
        if (global.KlidnaIcons) global.KlidnaIcons.setButton(lbl, 'settings', 'Pro rodiče');
        else lbl.textContent = '⚙ Pro rodiče';
      }
    };

    const startHold = (ev) => {
      if (ev.type === 'pointerdown' && ev.button !== 0) return;
      const st = global.KlidnaStorage.getState();
      if (!st.parentGateEnabled || global.KlidnaRouter.getCurrent() === 'parent') {
        global.KlidnaRouter.navigate('parent');
        return;
      }

      holdStart = performance.now();
      if (lbl) lbl.textContent = 'Drž 1,5 s…';

      const tick = (now) => {
        const pct = Math.min(100, ((now - holdStart) / HOLD_MS) * 100);
        if (fill) fill.style.width = `${pct}%`;
        if (pct < 100) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      holdTimer = setTimeout(() => {
        resetVisual();
        global.KlidnaRouter.navigate('parent');
      }, HOLD_MS);
    };

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', resetVisual);
    btn.addEventListener('pointerleave', resetVisual);
    btn.addEventListener('pointercancel', resetVisual);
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

    const plannerBtn = document.getElementById('btn-open-planner');
    if (plannerBtn) {
      plannerBtn.addEventListener('click', () => {
        global.KlidnaAudio.playSoftTap();
        global.KlidnaRouter.navigate('planner');
      });
    }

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

    global.KlidnaApp = { setChildFocus };

    if (focusBtn) {
      focusBtn.addEventListener('click', () => setChildFocus(true));
    }

    if (exitFocusBtn) {
      let fTimer = null;
      let fRaf = null;
      let fStart = 0;
      const EXIT_HOLD_MS = 2000;

      const resetExitVisual = () => {
        if (fTimer) { clearTimeout(fTimer); fTimer = null; }
        if (fRaf) { cancelAnimationFrame(fRaf); fRaf = null; }
        if (exitFocusFill) exitFocusFill.style.width = '0%';
        if (exitFocusLabel) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(exitFocusLabel, 'lock', '');
          else exitFocusLabel.textContent = '🔒';
        }
      };

      const startExitHold = (ev) => {
        if (ev.type === 'pointerdown' && ev.button !== 0) return;
        fStart = performance.now();
        if (exitFocusLabel) exitFocusLabel.textContent = 'Drž 2 s…';

        const tick = (now) => {
          const pct = Math.min(100, ((now - fStart) / EXIT_HOLD_MS) * 100);
          if (exitFocusFill) exitFocusFill.style.width = `${pct}%`;
          if (pct < 100) fRaf = requestAnimationFrame(tick);
        };
        fRaf = requestAnimationFrame(tick);

        fTimer = setTimeout(() => {
          resetExitVisual();
          setChildFocus(false);
        }, EXIT_HOLD_MS);
      };

      exitFocusBtn.addEventListener('pointerdown', startExitHold);
      exitFocusBtn.addEventListener('pointerup', resetExitVisual);
      exitFocusBtn.addEventListener('pointerleave', resetExitVisual);
      exitFocusBtn.addEventListener('pointercancel', resetExitVisual);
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
          soundBtn.textContent = on ? '🔊 Zvuk' : '🔇 Ticho';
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
      voicePill.textContent = `🔊 ${st.label}`;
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

  const APP_VERSION = 'e5-13';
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
    bindParentGateButton();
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
