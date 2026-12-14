/* ==========================================================================
   JÁDRO: Sdílený dotykový motor přetahování „Suchý zip“ (Pointer Events)
   - Funguje nativně na iPadu, Android tabletu, stylusu i myši (0 HTML5 D&D!)
   - Používá se ve 3 modulech najednou:
     1) 🖼 AAK komunikátor (přilepit kartu do proužku + odlepit ven dolů)
     2) 🧩 Skládání slov a vět (přetáhnout písmenko / slabiku do slova)
     3) ➕ Matematika (přetáhnout kartu čísla přímo do okénka [ ? ])
   - Výkon: pouze transform: translate3d(), 0 backdrop-filter, 60 fps.
   - Pravák i levák: duch karty je zvednutý 28 px nad špičkou prstu.
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_THRESHOLD_PX = 14;
  const GHOST_LIFT_Y = 28;

  let activeDrag = null;
  let lastDragEndTs = 0;

  function wasJustDragging() {
    return (Date.now() - lastDragEndTs) < 160;
  }

  function isPointInRect(x, y, rect, pad) {
    if (!rect) return false;
    const p = Number(pad) || 0;
    return x >= (rect.left - p) && x <= (rect.right + p)
      && y >= (rect.top - p) && y <= (rect.bottom + p);
  }

  function createGhostElement(sourceEl, customHtml) {
    const ghost = document.createElement('div');
    ghost.className = 'klidna-drag-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    if (typeof customHtml === 'string' && customHtml) {
      ghost.innerHTML = customHtml;
    } else {
      const clone = sourceEl.cloneNode(true);
      clone.removeAttribute('id');
      clone.classList.remove('is-editing');
      ghost.appendChild(clone);
    }
    const rect = sourceEl.getBoundingClientRect();
    ghost.style.width = `${Math.max(52, Math.min(132, Math.round(rect.width)))}px`;
    document.body.appendChild(ghost);
    return ghost;
  }

  function positionGhost(ghost, clientX, clientY) {
    if (!ghost) return;
    const w = ghost.offsetWidth || 84;
    const h = ghost.offsetHeight || 84;
    const tx = Math.round(clientX - w / 2);
    const ty = Math.round(clientY - h / 2 - GHOST_LIFT_Y);
    ghost.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.06)`;
  }

  function clearDropHighlights() {
    document.querySelectorAll('.is-drag-target-ready, .is-drag-target-hover, .is-drag-remove-hover').forEach((el) => {
      el.classList.remove('is-drag-target-ready', 'is-drag-target-hover', 'is-drag-remove-hover');
    });
  }

  function attach(containerEl, config) {
    if (!containerEl || !config || !config.selector) return () => {};

    const cfg = {
      selector: config.selector,
      mode: config.mode === 'drag-out' ? 'drag-out' : 'drop-in',
      thresholdPx: Number(config.thresholdPx) || DEFAULT_THRESHOLD_PX,
      holdMs: Number(config.holdMs) || 0,
      dropPadding: Number(config.dropPadding) || 26,
      canDrag: typeof config.canDrag === 'function' ? config.canDrag : () => true,
      getDropTarget: typeof config.getDropTarget === 'function' ? config.getDropTarget : () => null,
      createGhostHtml: typeof config.createGhostHtml === 'function' ? config.createGhostHtml : null,
      onDragStart: typeof config.onDragStart === 'function' ? config.onDragStart : null,
      onMove: typeof config.onMove === 'function' ? config.onMove : null,
      onDrop: typeof config.onDrop === 'function' ? config.onDrop : () => {}
    };

    let pending = null;

    const cancelPending = () => {
      if (!pending) return;
      if (pending.holdTimer) clearTimeout(pending.holdTimer);
      pending = null;
    };

    const startVisualDrag = (state, clientX, clientY) => {
      const targetEl = cfg.getDropTarget(state.el);
      if (!targetEl) {
        cancelPending();
        return;
      }

      const customHtml = cfg.createGhostHtml ? cfg.createGhostHtml(state.el) : '';
      const ghost = createGhostElement(state.el, customHtml);
      positionGhost(ghost, clientX, clientY);
      state.el.classList.add('is-drag-source');
      document.body.classList.add('is-dragging-card');

      if (cfg.mode === 'drop-in') {
        targetEl.classList.add('is-drag-target-ready');
      } else {
        targetEl.classList.add('is-drag-target-ready');
      }

      if (cfg.onDragStart) cfg.onDragStart(state.el);

      activeDrag = {
        cfg,
        el: state.el,
        pointerId: state.pointerId,
        targetEl,
        ghost,
        isOver: false,
        lastX: clientX,
        lastY: clientY
      };
      pending = null;
    };

    const updateActiveHover = (clientX, clientY) => {
      if (!activeDrag) return;
      activeDrag.lastX = clientX;
      activeDrag.lastY = clientY;
      positionGhost(activeDrag.ghost, clientX, clientY);
      const rect = activeDrag.targetEl ? activeDrag.targetEl.getBoundingClientRect() : null;

      if (activeDrag.cfg.mode === 'drop-in') {
        const inside = isPointInRect(clientX, clientY, rect, activeDrag.cfg.dropPadding);
        activeDrag.isOver = inside;
        if (activeDrag.targetEl) {
          activeDrag.targetEl.classList.toggle('is-drag-target-hover', inside);
        }
        activeDrag.ghost.classList.toggle('is-ready-drop', inside);
      } else {
        // 'drag-out': úspěšné odlepení jakmile prst vyjede dostatečně ven z proužku
        const stillInside = isPointInRect(clientX, clientY, rect, 20);
        const outside = !stillInside;
        activeDrag.isOver = outside;
        if (activeDrag.targetEl) {
          activeDrag.targetEl.classList.toggle('is-drag-remove-hover', outside);
        }
        activeDrag.ghost.classList.toggle('is-ready-remove', outside);
      }
      if (activeDrag.cfg.onMove) {
        activeDrag.cfg.onMove(activeDrag.el, { clientX, clientY, isOver: activeDrag.isOver });
      }
    };

    const finishActiveDrag = (commit) => {
      if (!activeDrag) return;
      const drag = activeDrag;
      activeDrag = null;
      lastDragEndTs = Date.now();

      if (drag.el) drag.el.classList.remove('is-drag-source');
      if (drag.ghost && drag.ghost.parentNode) drag.ghost.parentNode.removeChild(drag.ghost);
      document.body.classList.remove('is-dragging-card');
      clearDropHighlights();

      if (commit && drag.isOver) {
        drag.cfg.onDrop(drag.el, {
          mode: drag.cfg.mode,
          clientX: drag.lastX,
          clientY: drag.lastY
        });
      } else if (drag.cfg.onMove) {
        drag.cfg.onMove(drag.el, { clientX: -9999, clientY: -9999, isOver: false });
      }
    };

    const onPointerDown = (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (activeDrag) return;
      const el = ev.target && ev.target.closest ? ev.target.closest(cfg.selector) : null;
      if (!el || !containerEl.contains(el)) return;
      if (!cfg.canDrag(el, ev)) return;

      cancelPending();
      const state = {
        el,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        lastX: ev.clientX,
        lastY: ev.clientY,
        holdReady: cfg.holdMs <= 0 || ev.pointerType === 'mouse',
        holdTimer: null
      };

      if (!state.holdReady) {
        state.holdTimer = setTimeout(() => {
          if (pending === state) {
            state.holdReady = true;
            // Jemná odezva po krátkém podržení: karta je připravena k tažení
            startVisualDrag(state, state.lastX, state.lastY);
          }
        }, cfg.holdMs);
      }
      pending = state;
    };

    const onPointerMove = (ev) => {
      if (activeDrag && ev.pointerId === activeDrag.pointerId) {
        ev.preventDefault();
        updateActiveHover(ev.clientX, ev.clientY);
        return;
      }
      if (!pending || ev.pointerId !== pending.pointerId) return;

      pending.lastX = ev.clientX;
      pending.lastY = ev.clientY;
      const dx = ev.clientX - pending.startX;
      const dy = ev.clientY - pending.startY;
      const dist = Math.hypot(dx, dy);

      if (!pending.holdReady) {
        // Uživatel skroluje posuvnou složku -> zrušíme čekání na drag!
        if (dist > 10) cancelPending();
        return;
      }

      if (dist >= cfg.thresholdPx) {
        ev.preventDefault();
        startVisualDrag(pending, ev.clientX, ev.clientY);
        updateActiveHover(ev.clientX, ev.clientY);
      }
    };

    const onPointerUp = (ev) => {
      if (activeDrag && ev.pointerId === activeDrag.pointerId) {
        updateActiveHover(ev.clientX, ev.clientY);
        finishActiveDrag(true);
        return;
      }
      if (pending && ev.pointerId === pending.pointerId) {
        cancelPending();
      }
    };

    const onPointerCancel = (ev) => {
      if (activeDrag && ev.pointerId === activeDrag.pointerId) {
        finishActiveDrag(false);
        return;
      }
      if (pending && ev.pointerId === pending.pointerId) {
        cancelPending();
      }
    };

    containerEl.addEventListener('pointerdown', onPointerDown);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);
    }

    return () => {
      cancelPending();
      containerEl.removeEventListener('pointerdown', onPointerDown);
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
      }
    };
  }

  global.KlidnaDrag = {
    attach,
    wasJustDragging,
    isPointInRect
  };
})(window);
