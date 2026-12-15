/* ==========================================================================
   JÁDRO: Router obrazovek (Dětský rozcestník ↔ Moduly ↔ Rodičovská zóna)
   ========================================================================== */

(function (global) {
  'use strict';

  const views = new Map();
  let currentRoute = 'home';
  let lastNonParentRoute = 'home';

  function register(routeId, handler) {
    views.set(routeId, handler);
  }

  function navigate(routeId) {
    if (global.KlidnaAudio) global.KlidnaAudio.stopAll();
    if (global.KlidnaNudge) global.KlidnaNudge.disarm();
    if (global.KlidnaModuleDrawer) global.KlidnaModuleDrawer.close();
    const targetRoute = views.has(routeId) ? routeId : 'home';

    // Zapamatujeme si poslední dětskou obrazovku před vstupem do Rodičovské zóny
    if (targetRoute === 'parent' && currentRoute !== 'parent') {
      lastNonParentRoute = currentRoute || 'home';
    } else if (targetRoute !== 'parent') {
      lastNonParentRoute = targetRoute;
    }

    const prev = views.get(currentRoute);
    if (prev && typeof prev.onLeave === 'function') {
      try { prev.onLeave(); } catch (e) { /* ignore */ }
    }

    currentRoute = targetRoute;

    document.querySelectorAll('[data-view]').forEach((el) => {
      const active = el.dataset.view === currentRoute;
      el.classList.toggle('hidden', !active);
    });

    const next = views.get(currentRoute);
    if (next && typeof next.onEnter === 'function') {
      try { next.onEnter(); } catch (e) { /* ignore */ }
    }
  }

  function navigateBackFromParent() {
    navigate(lastNonParentRoute || 'home');
  }

  function getCurrent() {
    return currentRoute;
  }

  function getLastNonParentRoute() {
    return lastNonParentRoute;
  }

  global.KlidnaRouter = {
    register,
    navigate,
    navigateBackFromParent,
    getCurrent,
    getLastNonParentRoute
  };
})(window);
