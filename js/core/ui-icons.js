/* ==========================================================================
   JÁDRO: 🎨 Jednotná knihovna čistých 2px SVG UI ikon (Etapa 5.7)
   - Nahrazuje nejednotné systémové Unicode znaky (⌫ ↶ ↺ ▶▶ 🗑 ⚙ ✕) jedním
     klidným, zaobleným vektorovým rukopisem v barvách Haven PAS.
   - 100 % offline, 0 externích fontů/ikon, pointer-events: none.
   ========================================================================== */

(function (global) {
  'use strict';

  const BASE_ATTRS = 'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const PATHS = {
    home: '<path d="M19 12H6"/><path d="M11 7l-5 5 5 5"/>',
    sound: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/>',
    speaker: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/>',
    planner: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 14l2 2 4-4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    eraser: '<path d="M20 20H9"/><path d="M7.2 18.8l-3.6-3.6a2 2 0 0 1 0-2.8l8.8-8.8a2 2 0 0 1 2.8 0l5.2 5.2a2 2 0 0 1 0 2.8L13.2 18.8a2 2 0 0 1-1.4.6H8.6a2 2 0 0 1-1.4-.6z"/><path d="M10.5 6.5l7 7"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 1 1 0 10h-2"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    star: '<path d="M12 3.5l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9L12 3.5z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/><path d="M6.5 7l1 12a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l1-12"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4L16.5 4.5z"/>',
    scissors: '<circle cx="6.5" cy="7.5" r="2.5"/><circle cx="6.5" cy="16.5" r="2.5"/><path d="M8.6 9.1L19 17.5M8.6 14.9L19 6.5"/>',
    play: '<path d="M7 5.5v13l11-6.5-11-6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.6"/>',
    'fast-forward': '<path d="M4.5 6v12l8-6-8-6z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M12.5 6v12l8-6-8-6z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" stroke="none"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" stroke="none"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    prev: '<path d="M15 6l-6 6 6 6"/>',
    next: '<path d="M9 6l6 6-6 6"/>',
    camera: '<rect x="3.5" y="7" width="17" height="12.5" rx="3"/><path d="M8.5 7l1.2-2.2h4.6L15.5 7"/><circle cx="12" cy="13.2" r="3.2"/>',
    print: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="2.5"/><rect x="7" y="13.5" width="10" height="6.5" rx="1" fill="var(--surface, #fff)"/>',
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.7"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A5.5 5.5 0 1 1 15.5 14.5c-.9.8-1.5 1.7-1.5 2.5h-4c0-.8-.6-1.7-1.5-2.5z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>'
  };

  // Pastelová dětská ilustrační guma (sdílená pro Skládání slov i AAK — 0 duplicit!)
  const ERASER_CHILD_SVG = '<svg class="ui-svg-icon kbd-child-svg" viewBox="0 0 44 28" width="32" height="22" aria-hidden="true">'
    + '<path d="M12 14 L5 14 M9 10 L5 14 L9 18" fill="none" stroke="#3c5a6e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<g transform="translate(15, 4) rotate(-14 12 10)">'
    + '<rect x="1" y="3" width="24" height="14" rx="4" fill="#f3c5c0" stroke="#2c3e44" stroke-width="1.9"/>'
    + '<path d="M14 3 L21 3 C23.2 3 25 4.8 25 7 L25 13 C25 15.2 23.2 17 21 17 L14 17 Z" fill="#8fb8d4" stroke="#2c3e44" stroke-width="1.9"/>'
    + '</g></svg>';

  function escapeText(str) {
    if (global.KlidnaI18n && typeof global.KlidnaI18n.escapeHtml === 'function') {
      return global.KlidnaI18n.escapeHtml(str);
    }
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function svg(name, extraClass) {
    if (name === 'eraser-child') return ERASER_CHILD_SVG;
    const inner = PATHS[name];
    if (!inner) return '';
    const cls = extraClass ? `ui-svg-icon ${extraClass}` : 'ui-svg-icon';
    return `<svg class="${cls}" ${BASE_ATTRS}>${inner}</svg>`;
  }

  function setButton(el, iconName, labelText) {
    if (!el) return;
    const ico = iconName ? svg(iconName) : '';
    const lbl = labelText !== undefined && labelText !== null && String(labelText).length > 0
      ? `<span class="ui-btn-lbl">${escapeText(labelText)}</span>`
      : '';
    el.innerHTML = `${ico}${lbl}`;
  }

  function hydrate(root) {
    const scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
    const nodes = scope.querySelectorAll('[data-ui-icon]');
    let count = 0;
    nodes.forEach((node) => {
      const name = node.dataset && node.dataset.uiIcon;
      const markup = svg(name);
      if (markup) {
        node.innerHTML = markup;
        count += 1;
      }
    });
    return count;
  }

  global.KlidnaIcons = {
    svg,
    setButton,
    hydrate,
    ERASER_CHILD_SVG,
    NAMES: Object.keys(PATHS)
  };
})(window);
