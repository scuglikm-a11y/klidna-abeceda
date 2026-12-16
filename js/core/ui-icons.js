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
    minus: '<path d="M5 12h14"/>',
    objects: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    dots: '<circle cx="6.5" cy="9" r="2.1"/><circle cx="12" cy="9" r="2.1"/><circle cx="17.5" cy="9" r="2.1"/><circle cx="9.2" cy="15.5" r="2.1"/><circle cx="14.8" cy="15.5" r="2.1"/>',
    line: '<path d="M3 17h18"/><path d="M5 14v6M12 14v6M19 14v6"/><path d="M5 13Q12 4 19 13"/><path d="M16 12.5l3 .5-.8-3"/>',
    beads: '<path d="M3 8.5h18M3 15.5h18"/><circle cx="7" cy="8.5" r="2.4" fill="currentColor"/><circle cx="12" cy="8.5" r="2.4" fill="currentColor"/><circle cx="17.5" cy="15.5" r="2.4"/><circle cx="7" cy="15.5" r="2.4" fill="currentColor"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    explore: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    numbers: '<path d="M9.5 4.5L7.5 19.5M16.5 4.5L14.5 19.5M4.5 9.5h15M4 14.5h15"/>'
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

  // Sdílené klidné pastelové autorské SVG motivy jezdce (Haven PAS rukopis — 1 zdroj pravdy pro Sfumato i <canvas>)
  const RIDER_OPTIONS = [
    { id: 'dot',     label: '● Tečka' },
    { id: 'car',     label: '🚗 Autíčko' },
    { id: 'train',   label: '🚂 Vláček' },
    { id: 'ladybug', label: '🐞 Beruška' }
  ];

  const RIDER_SVGS = {
    dot: '<svg xmlns="http://www.w3.org/2000/svg" class="ui-svg-icon sfumato-rider-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">'
      + '<circle cx="12" cy="12" r="6" fill="currentColor"/>'
      + '</svg>',
    car: '<svg xmlns="http://www.w3.org/2000/svg" class="ui-svg-icon sfumato-rider-svg" viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">'
      + '<path d="M5 22v-3.4c0-1.4 1-2.6 2.4-2.8l2.5-.5 3.1-4.8c.7-1.1 1.9-1.7 3.2-1.7h5.2c1.4 0 2.7.7 3.4 1.9l2.4 3.8 2.4.7c1.4.4 2.4 1.7 2.4 3.2V22c0 1.3-1 2.3-2.3 2.3H7.3C6 24.3 5 23.3 5 22z" fill="#7db0ce" stroke="#2c3e44" stroke-width="1.9" stroke-linejoin="round"/>'
      + '<path d="M12.2 15.2l2.3-3.6c.4-.6 1-.9 1.7-.9h2.2v4.5h-6.2z" fill="#eef6fb" stroke="#2c3e44" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<path d="M20.2 10.7h1.4c.7 0 1.4.4 1.8 1l2.1 3.5h-5.3v-4.5z" fill="#eef6fb" stroke="#2c3e44" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<circle cx="29.8" cy="19.6" r="1.5" fill="#f4d06f" stroke="#2c3e44" stroke-width="1.1"/>'
      + '<circle cx="11.6" cy="24.5" r="3.9" fill="#3c505c" stroke="#2c3e44" stroke-width="1.7"/>'
      + '<circle cx="11.6" cy="24.5" r="1.5" fill="#e6eef2"/>'
      + '<circle cx="25.2" cy="24.5" r="3.9" fill="#3c505c" stroke="#2c3e44" stroke-width="1.7"/>'
      + '<circle cx="25.2" cy="24.5" r="1.5" fill="#e6eef2"/>'
      + '</svg>',
    train: '<svg xmlns="http://www.w3.org/2000/svg" class="ui-svg-icon sfumato-rider-svg" viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">'
      + '<circle cx="25.5" cy="7.2" r="2.2" fill="#dce7ee" stroke="#7d95a3" stroke-width="1.1"/>'
      + '<circle cx="22" cy="6.2" r="1.6" fill="#e8f0f4" stroke="#7d95a3" stroke-width="1"/>'
      + '<rect x="22.8" y="9.4" width="4.4" height="5.6" rx="1.2" fill="#3c505c" stroke="#2c3e44" stroke-width="1.5"/>'
      + '<rect x="5.5" y="10.2" width="10.2" height="13.6" rx="2.4" fill="#c9884c" stroke="#2c3e44" stroke-width="1.8"/>'
      + '<path d="M4.2 10.6h12.6" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/>'
      + '<rect x="7.8" y="12.8" width="5.4" height="4.8" rx="1.2" fill="#eef6fb" stroke="#2c3e44" stroke-width="1.3"/>'
      + '<path d="M15.7 14.5h11.6c1.9 0 3.3 1.4 3.3 3.3v4.4c0 1-.8 1.6-1.8 1.6H15.7v-9.3z" fill="#6ca07e" stroke="#2c3e44" stroke-width="1.8" stroke-linejoin="round"/>'
      + '<path d="M29.4 20.8l3 3.2h-3.6v-3.2z" fill="#d67c72" stroke="#2c3e44" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<circle cx="10.6" cy="25" r="3.7" fill="#3c505c" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="10.6" cy="25" r="1.4" fill="#f4d06f"/>'
      + '<circle cx="19.8" cy="25.4" r="3.2" fill="#3c505c" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="19.8" cy="25.4" r="1.2" fill="#e6eef2"/>'
      + '<circle cx="27" cy="25.4" r="3.2" fill="#3c505c" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="27" cy="25.4" r="1.2" fill="#e6eef2"/>'
      + '</svg>',
    ladybug: '<svg xmlns="http://www.w3.org/2000/svg" class="ui-svg-icon sfumato-rider-svg" viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">'
      + '<path d="M27.5 14.2c1.8-1.4 3.1-1.9 4.2-1.7M27.5 21.8c1.8 1.4 3.1 1.9 4.2 1.7" fill="none" stroke="#2c3e44" stroke-width="1.8" stroke-linecap="round"/>'
      + '<circle cx="26.4" cy="18" r="5" fill="#2c3e44"/>'
      + '<circle cx="28.3" cy="16.3" r="1.15" fill="#ffffff"/>'
      + '<circle cx="28.3" cy="19.7" r="1.15" fill="#ffffff"/>'
      + '<ellipse cx="15.8" cy="18" rx="10.2" ry="9.4" fill="#d86f66" stroke="#2c3e44" stroke-width="1.9"/>'
      + '<path d="M5.8 18h19.6" stroke="#2c3e44" stroke-width="1.8" stroke-linecap="round"/>'
      + '<circle cx="11.5" cy="13.4" r="1.9" fill="#2c3e44"/>'
      + '<circle cx="18.6" cy="13.8" r="2" fill="#2c3e44"/>'
      + '<circle cx="11.5" cy="22.6" r="1.9" fill="#2c3e44"/>'
      + '<circle cx="18.6" cy="22.2" r="2" fill="#2c3e44"/>'
      + '<circle cx="14.9" cy="10.6" r="1.35" fill="#2c3e44"/>'
      + '<circle cx="14.9" cy="25.4" r="1.35" fill="#2c3e44"/>'
      + '</svg>'
  };

  const riderImageCache = new Map();

  function getActiveRiderId() {
    const st = global.KlidnaStorage && typeof global.KlidnaStorage.getState === 'function'
      ? global.KlidnaStorage.getState()
      : null;
    const id = st && st.riderIcon;
    return RIDER_SVGS[id] ? id : 'dot';
  }

  function riderSvg(iconId) {
    const id = RIDER_SVGS[iconId] ? iconId : getActiveRiderId();
    return RIDER_SVGS[id] || RIDER_SVGS.dot;
  }

  function getRiderCanvasImage(iconId) {
    const id = RIDER_SVGS[iconId] ? iconId : getActiveRiderId();
    if (id === 'dot' || typeof Image === 'undefined') return null;
    if (riderImageCache.has(id)) return riderImageCache.get(id);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(RIDER_SVGS[id])}`;
    riderImageCache.set(id, img);
    return img;
  }

  // Přednačtení 3 malých SVG medailonků do RAM prohlížeče (100 % offline data URI, 0 ms při kreslení!)
  if (typeof Image !== 'undefined') {
    ['car', 'train', 'ladybug'].forEach((id) => getRiderCanvasImage(id));
  }

  // Vykreslení stejného pastelového SVG doprostřed bílého medailonu na 2D <canvas> (0 duplicitního kódu)
  function drawRiderGlyph(ctx, x, y, radius, iconId) {
    if (!ctx || typeof ctx.drawImage !== 'function') return false;
    const id = RIDER_SVGS[iconId] ? iconId : getActiveRiderId();
    if (id === 'dot') return false;
    const img = getRiderCanvasImage(id);
    if (!img || !img.complete || !(img.naturalWidth > 0)) return false;
    const size = Math.max(16, (Number(radius) || 14) * 1.72);
    ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    return true;
  }

  global.KlidnaIcons = {
    svg,
    setButton,
    hydrate,
    riderSvg,
    drawRiderGlyph,
    getActiveRiderId,
    RIDER_OPTIONS,
    ERASER_CHILD_SVG,
    NAMES: Object.keys(PATHS)
  };
})(window);
