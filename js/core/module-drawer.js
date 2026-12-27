/* ==========================================================================
   SDÍLENÝ KONTEXTOVÝ ŠUPLÍK NASTAVENÍ KARTY (KlidnaModuleDrawer — Etapa 5.8)
   - Jediný lehký boční panel (Drawer) pro všech 5 dětských modulů
   - 0 backdrop-filter: blur(), dotykové zóny >= 48 px, 1 zdroj pravdy
   - Okamžité živé překreslení cvičení vedle šuplíku po každé volbě
   - Automatické zavření při 🔒 Jen pro dítě, Escape i změně obrazovky
   ========================================================================== */

(function (global) {
  'use strict';

  const BEGINNER_LETTERS = ['M', 'A', 'Á', 'T', 'E', 'S', 'O', 'P'];
  const registry = new Map();
  let activeModuleId = null;
  let initialized = false;
  let savedFlashTimer = null;
  let backdropPointerDownTarget = null;

  function esc(str) {
    if (global.KlidnaI18n && typeof global.KlidnaI18n.escapeHtml === 'function') {
      return global.KlidnaI18n.escapeHtml(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getEls() {
    return {
      backdrop: document.getElementById('module-drawer-backdrop'),
      title: document.getElementById('module-drawer-title'),
      subtitle: document.getElementById('module-drawer-subtitle'),
      body: document.getElementById('module-drawer-body'),
      savedMsg: document.getElementById('module-drawer-saved-msg'),
      closeBtn: document.getElementById('btn-module-drawer-close'),
      doneBtn: document.getElementById('btn-module-drawer-done')
    };
  }

  function flashSavedBadge() {
    const { savedMsg } = getEls();
    if (!savedMsg) return;
    if (savedFlashTimer) clearTimeout(savedFlashTimer);
    savedMsg.textContent = '✓ Uloženo natrvalo';
    if (savedMsg.classList) savedMsg.classList.add('is-saved-flash');
    savedFlashTimer = setTimeout(() => {
      savedFlashTimer = null;
      if (savedMsg.classList) savedMsg.classList.remove('is-saved-flash');
      savedMsg.textContent = 'Ukládá se automaticky';
    }, 1800);
  }

  function getVisibleItemIds(moduleId) {
    const cfg = registry.get(moduleId);
    if (!cfg) return [];
    const items = typeof cfg.getItems === 'function' ? cfg.getItems() : (cfg.items || []);
    return items
      .filter((item) => item && (typeof item.visible !== 'function' || item.visible()))
      .map((item) => item.id)
      .filter(Boolean);
  }

  function register(moduleId, config) {
    if (!moduleId || !config) return;
    registry.set(moduleId, config);
  }

  function getRegisteredIds() {
    return Array.from(registry.keys());
  }

  function isOpen() {
    return activeModuleId !== null;
  }

  function getActiveModuleId() {
    return activeModuleId;
  }

  function syncTriggerAria() {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('[data-open-module-drawer]').forEach((btn) => {
      const isThisOpen = Boolean(activeModuleId && btn.dataset.openModuleDrawer === activeModuleId);
      btn.setAttribute('aria-expanded', isThisOpen ? 'true' : 'false');
    });
  }

  function close() {
    const { backdrop } = getEls();
    activeModuleId = null;
    if (savedFlashTimer) {
      clearTimeout(savedFlashTimer);
      savedFlashTimer = null;
    }
    if (backdrop) {
      backdrop.classList.add('hidden');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.remove('is-drawer-open');
    }
    syncTriggerAria();
  }

  function renderBody() {
    const { title, subtitle, body } = getEls();
    if (!activeModuleId || !body) return;
    const cfg = registry.get(activeModuleId);
    if (!cfg) return;

    const resolvedTitle = typeof cfg.getTitle === 'function' ? cfg.getTitle() : (cfg.title || 'Nastavení karty');
    const resolvedSubtitle = typeof cfg.getSubtitle === 'function' ? cfg.getSubtitle() : (cfg.subtitle || '');
    if (title) title.textContent = resolvedTitle;
    if (subtitle) {
      subtitle.textContent = resolvedSubtitle;
      subtitle.classList.toggle('hidden', !resolvedSubtitle);
    }

    const items = typeof cfg.getItems === 'function' ? cfg.getItems() : (cfg.items || []);
    body.innerHTML = '';

    items.forEach((item, idx) => {
      if (!item) return;
      if (typeof item.visible === 'function' && !item.visible()) return;

      const sec = document.createElement('div');
      sec.className = item.type === 'custom' ? 'drawer-setting-block is-full-span' : 'drawer-setting-block';
      if (item.id) sec.dataset.drawerItem = item.id;

      if (item.type === 'segmented') {
        const curVal = String(typeof item.getValue === 'function' ? item.getValue() : '');
        const opts = (typeof item.getOptions === 'function' ? item.getOptions() : (item.options || []))
          .filter((o) => !o.hidden);

        const lbl = document.createElement('div');
        lbl.className = 'drawer-setting-label';
        lbl.textContent = item.label || '';
        sec.appendChild(lbl);

        const seg = document.createElement('div');
        seg.className = 'segmented drawer-segmented';
        if (item.ariaLabel) seg.setAttribute('aria-label', item.ariaLabel);

        opts.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'seg-btn';
          btn.dataset.drawerOpt = String(opt.value);
          btn.setAttribute('aria-pressed', String(opt.value) === curVal ? 'true' : 'false');
          btn.textContent = opt.label;
          btn.addEventListener('click', () => {
            if (typeof item.onChange === 'function') item.onChange(opt.value);
            if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
            flashSavedBadge();
            renderBody();
          });
          seg.appendChild(btn);
        });
        sec.appendChild(seg);

        if (item.hint) {
          const p = document.createElement('p');
          p.className = 'drawer-setting-hint';
          p.textContent = item.hint;
          sec.appendChild(p);
        }
      } else if (item.type === 'action') {
        if (item.label) {
          const lbl = document.createElement('div');
          lbl.className = 'drawer-setting-label';
          lbl.textContent = item.label;
          sec.appendChild(lbl);
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm ${item.btnClass || 'btn-sage'}`;
        btn.textContent = item.buttonLabel || 'Otevřít';
        btn.addEventListener('click', () => {
          if (item.closeOnClick) close();
          if (typeof item.onClick === 'function') item.onClick();
        });
        sec.appendChild(btn);
        if (item.hint) {
          const p = document.createElement('p');
          p.className = 'drawer-setting-hint';
          p.textContent = item.hint;
          sec.appendChild(p);
        }
      } else if (item.type === 'custom' && typeof item.render === 'function') {
        item.render(sec, { refresh: renderBody, close, idx });
      }

      body.appendChild(sec);
    });
  }

  function open(moduleId) {
    if (!registry.has(moduleId)) return false;
    activeModuleId = moduleId;
    const { backdrop, savedMsg } = getEls();
    if (savedMsg) {
      savedMsg.textContent = 'Ukládá se automaticky';
      if (savedMsg.classList) savedMsg.classList.remove('is-saved-flash');
    }
    renderBody();
    if (backdrop) {
      backdrop.classList.remove('hidden');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.add('is-drawer-open');
    }
    syncTriggerAria();
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    return true;
  }

  function openForRoute(moduleId) {
    if (!moduleId) return false;
    if (global.KlidnaRouter && typeof global.KlidnaRouter.navigate === 'function') {
      if (global.KlidnaRouter.getCurrent() !== moduleId) {
        global.KlidnaRouter.navigate(moduleId);
      }
    }
    return open(moduleId);
  }

  function refresh() {
    if (activeModuleId) renderBody();
  }

  /* ---------- Sdílený widget: Aktivní písmenka (pro Věty i Opisování) ---------- */

  function getActiveLettersList() {
    const st = global.KlidnaStorage.getState();
    const pack = global.KlidnaI18n.getPack();
    const all = pack.alphabetAZ || [];
    const custom = st.learning && Array.isArray(st.learning.activeLetters) ? st.learning.activeLetters : [];
    return custom.length > 0 ? custom : all;
  }

  function applyActiveLetters(nextList, onAfterChange) {
    const st = global.KlidnaStorage.getState();
    const pack = global.KlidnaI18n.getPack();
    const all = pack.alphabetAZ || [];
    if (!st.learning) st.learning = { activeLetters: [] };
    if (!Array.isArray(nextList) || nextList.length === 0 || nextList.length >= all.length) {
      st.learning.activeLetters = [];
    } else {
      const set = new Set(nextList);
      st.learning.activeLetters = all.filter((t) => set.has(t));
    }
    global.KlidnaStorage.save();
    if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.renderAll === 'function') {
      global.KlidnaSentencesModule.renderAll();
    }
    if (global.KlidnaTracingModule && typeof global.KlidnaTracingModule.loadActiveLetter === 'function') {
      global.KlidnaTracingModule.loadActiveLetter();
    }
    if (typeof onAfterChange === 'function') onAfterChange();
  }

  function renderActiveLettersWidget(container, onAfterChange, keepOpen) {
    const pack = global.KlidnaI18n.getPack();
    const allAz = pack.alphabetAZ || [];
    const activeSet = new Set(getActiveLettersList());

    const details = document.createElement('details');
    details.className = 'drawer-details';
    if (keepOpen) details.open = true;

    const summary = document.createElement('summary');
    summary.className = 'drawer-details-summary';
    summary.innerHTML = `<span>Aktivní písmenka (klávesnice i opisování)</span><span class="badge-ok">${activeSet.size} / ${allAz.length}</span>`;
    details.appendChild(summary);

    const inner = document.createElement('div');
    inner.className = 'drawer-details-body';

    const presets = document.createElement('div');
    presets.className = 'action-group';
    presets.style.marginBottom = '8px';

    const makePresetBtn = (lbl, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn-sm ${cls || ''}`.trim();
      b.textContent = lbl;
      b.addEventListener('click', () => {
        fn();
        container.innerHTML = '';
        renderActiveLettersWidget(container, onAfterChange, true);
      });
      return b;
    };

    presets.appendChild(makePresetBtn('Začátečník (8)', 'btn-sage', () => applyActiveLetters(BEGINNER_LETTERS, onAfterChange)));
    presets.appendChild(makePresetBtn('Bez háčků (26)', '', () => {
      const basic = (global.ALPHABET_DATA || []).filter((it) => it.basic).map((it) => it.upper);
      applyActiveLetters(basic, onAfterChange);
    }));
    presets.appendChild(makePresetBtn('Všechna (42)', '', () => applyActiveLetters([], onAfterChange)));
    inner.appendChild(presets);

    const grid = document.createElement('div');
    grid.className = 'parent-letters-grid';
    allAz.forEach((tok) => {
      const isSel = activeSet.has(tok);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `parent-letter-chip${isSel ? ' is-selected' : ''}`;
      chip.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      chip.textContent = tok;
      chip.addEventListener('click', () => {
        const cur = new Set(getActiveLettersList());
        if (cur.has(tok)) {
          if (cur.size <= 1) return;
          cur.delete(tok);
        } else {
          cur.add(tok);
        }
        applyActiveLetters(Array.from(cur), onAfterChange);
        container.innerHTML = '';
        renderActiveLettersWidget(container, onAfterChange, true);
      });
      grid.appendChild(chip);
    });
    inner.appendChild(grid);

    const hint = document.createElement('p');
    hint.className = 'drawer-setting-hint';
    hint.textContent = 'Sdílené pro Skládání slov i Opisování. Pro začátečníka stačí 8 písmen.';
    inner.appendChild(hint);

    details.appendChild(inner);
    container.appendChild(details);
  }

  function init() {
    if (initialized) return;
    initialized = true;
    const { backdrop, closeBtn, doneBtn } = getEls();

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (doneBtn) doneBtn.addEventListener('click', close);
    if (backdrop) {
      backdrop.addEventListener('mousedown', (ev) => {
        backdropPointerDownTarget = ev.target;
      });
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop && backdropPointerDownTarget === backdrop) {
          close();
        }
        backdropPointerDownTarget = null;
      });
    }
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && activeModuleId) close();
    });
    document.addEventListener('click', (ev) => {
      const t = ev.target && ev.target.closest ? ev.target.closest('[data-open-module-drawer], [data-goto-drawer]') : null;
      if (!t) return;
      if (t.dataset.gotoDrawer) {
        openForRoute(t.dataset.gotoDrawer);
        return;
      }
      if (t.dataset.openModuleDrawer) {
        const modId = t.dataset.openModuleDrawer;
        // Pokud už je živý inspektor pro tuto kartu otevřený, 1 klik ho čistě zavře
        if (activeModuleId === modId) {
          close();
          return;
        }
        // Pokud je zapnutá rodičovská 1,5s pojistka a tlačítko má hold-gate, prostý 1 klik neotevře
        const st = global.KlidnaStorage && typeof global.KlidnaStorage.getState === 'function'
          ? global.KlidnaStorage.getState()
          : null;
        if (st && st.parentGateEnabled && t.dataset.holdGateBound === '1') {
          return;
        }
        open(modId);
      }
    });
  }

  global.KlidnaModuleDrawer = {
    init,
    register,
    getRegisteredIds,
    getVisibleItemIds,
    open,
    openForRoute,
    close,
    refresh,
    isOpen,
    getActiveModuleId,
    renderActiveLettersWidget,
    getActiveLettersList,
    applyActiveLetters,
    BEGINNER_LETTERS
  };
})(window);
