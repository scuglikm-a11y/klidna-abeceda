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
    planner: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5h6a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 4.5z"/><path d="M8.5 10l1.6 1.6 3.2-3.2"/><path d="M8.5 15.5h7"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    settings: '<path d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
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
    'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 10.6a2.7 2.7 0 0 0 3.8 3.8"/><path d="M9.9 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a16.4 16.4 0 0 1-3.3 4.3"/><path d="M6.2 6.2C3.9 7.9 2.5 12 2.5 12s3.5 7 9.5 7c1.6 0 3-.4 4.3-1"/>',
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
    numbers: '<path d="M9.5 4.5L7.5 19.5M16.5 4.5L14.5 19.5M4.5 9.5h15M4 14.5h15"/>',
    blocks: '<rect x="3.5" y="6" width="7.5" height="12" rx="2"/><rect x="13" y="6" width="7.5" height="12" rx="2"/><path d="M11 12h2"/>',
    magnet: '<path d="M6 5v7a6 6 0 0 0 12 0V5"/><path d="M6 9h3.5M14.5 9H18"/><path d="M6 5h3.5v4M14.5 5H18v4"/>',
    rail: '<circle cx="6" cy="17" r="2.6" fill="currentColor"/><path d="M8.5 15.5C11 12 13 9 18 7" stroke-dasharray="3 3"/><circle cx="18.5" cy="7" r="2"/>',
    chat: '<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6l-4.5 3.5V16H7a2.5 2.5 0 0 1-2.5-2.5v-7z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/>',
    link: '<path d="M10 13a4 4 0 0 1 0-5.6l2-2a4 4 0 0 1 5.6 5.6l-1 1"/><path d="M14 11a4 4 0 0 1 0 5.6l-2 2a4 4 0 0 1-5.6-5.6l1-1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17h1.4a2.2 2.2 0 0 0 1.6-3.7 1.8 1.8 0 0 1 1.3-3h1.2A3.5 3.5 0 0 0 21 10.3C21 6.5 17 3.5 12 3.5z"/><circle cx="8" cy="10.5" r="1.2" fill="currentColor"/><circle cx="11.5" cy="7.8" r="1.2" fill="currentColor"/><circle cx="15.5" cy="9.2" r="1.2" fill="currentColor"/>',
    shapes: '<circle cx="8.2" cy="15.5" r="3.6"/><path d="M13 6l4.2 7.2H8.8L13 6z"/><rect x="14.5" y="13.5" width="5.5" height="5.5" rx="1"/>',
    sparkles: '<path d="M12 4l1.5 4.2L18 9.8l-4.5 1.6L12 16l-1.5-4.6L6 9.8l4.5-1.6L12 4z"/><path d="M18.5 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"/>',
    'arrow-up': '<path d="M12 18V6"/><path d="M7 11l5-5 5 5"/>',
    'arrow-down': '<path d="M12 6v12"/><path d="M7 13l5 5 5-5"/>',
    grip: '<circle cx="9" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="17" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="1.3" fill="currentColor" stroke="none"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3z"/>',
    shield: '<path d="M12 3.5l7 3v5.5c0 4.5-3 7.5-7 8.8-4-1.3-7-4.3-7-8.8V6.5l7-3z"/><path d="M9.2 12.2l2 2 3.8-4"/>',
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 19.5c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-2.8 2.6-4.2 5.5-4.2s4.9 1.4 5.5 4.2"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M16.5 14.8c2 0 3.6 1 4.2 3.2"/>',
    bell: '<path d="M6.5 15.5h11l-1.2-2V10a4.3 4.3 0 0 0-8.6 0v3.5l-1.2 2z"/><path d="M10 18.5a2.2 2.2 0 0 0 4 0"/>',
    trophy: '<path d="M7 4.5h10v4.5a5 5 0 0 1-10 0V4.5z"/><path d="M7 6.5H4.5a2 2 0 0 0 2 3.5h.7M17 6.5h2.5a2 2 0 0 1-2 3.5h-.7"/><path d="M12 14v4M8.5 19.5h7"/>',
    book: '<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h11.5v15H7a2.5 2.5 0 0 0-2.5 2V6.5z"/><path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h11.5"/>',
    apple: '<path d="M12 7c2.8-1.5 6 .5 6 4.2 0 4.2-2.6 8.3-5.2 8.3-.7 0-1.2-.3-1.8-.3s-1.1.3-1.8.3C6.6 19.5 4 15.4 4 11.2 4 7.5 7.2 5.5 10 7"/><path d="M12 7c0-2 1.2-3.5 3-4"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6.3 6.3c2.5 2 2.5 9.4 0 11.4M17.7 6.3c-2.5 2-2.5 9.4 0 11.4"/>',
    couch: '<path d="M4.5 12V9a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4H3v-4z"/><path d="M5 17v2.5M19 17v2.5"/>',
    leaf: '<path d="M19 5c-7 0-13 3.5-13 11 0 1.4.4 2.5 1 3 5.5 0 12-4 12-14z"/><path d="M6 19l6.5-6.5"/>',
    mic: '<rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 11.5a6 6 0 0 0 12 0"/><path d="M12 17.5V21M9 21h6"/>',
    download: '<path d="M12 4.5v10"/><path d="M8 11l4 4 4-4"/><path d="M5 19h14"/>',
    upload: '<path d="M12 15.5v-10"/><path d="M8 9l4-4 4 4"/><path d="M5 19h14"/>',
    folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10z"/>',
    house: '<path d="M4 11.5L12 4.5l8 7"/><path d="M6.5 10v9h11v-9"/>',
    paw: '<circle cx="8" cy="8.5" r="1.6"/><circle cx="12" cy="7" r="1.6"/><circle cx="16" cy="8.5" r="1.6"/><path d="M7.5 15.5c0-2.4 2-4 4.5-4s4.5 1.6 4.5 4c0 1.8-1.4 3-3 3h-3c-1.6 0-3-1.2-3-3z"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>',
    'car-line': '<path d="M4.5 15v-2.5l2.2-4.5h10.6l2.2 4.5V15a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 15z"/><circle cx="7.8" cy="17.2" r="1.8"/><circle cx="16.2" cy="17.2" r="1.8"/>',
    warn: '<path d="M12 4L3.5 19h17L12 4z"/><path d="M12 10v4.5"/><circle cx="12" cy="16.8" r="1" fill="currentColor" stroke="none"/>',
    smartphone: '<rect x="6.5" y="3.5" width="11" height="17" rx="2.5"/><path d="M10.5 17.5h3"/>',
    layers: '<path d="M12 4.5L3.5 9 12 13.5 20.5 9 12 4.5z"/><path d="M3.5 13.5L12 18l8.5-4.5"/>',
    scale: '<path d="M12 4.5v15M6 7.5h12M7.5 19.5h9"/><path d="M6 7.5l-2.5 5h5L6 7.5zM18 7.5l-2.5 5h5L18 7.5z"/>'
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
    { id: 'dot',     label: 'Tečka' },
    { id: 'car',     label: 'Autíčko' },
    { id: 'train',   label: 'Vláček' },
    { id: 'ladybug', label: 'Beruška' }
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

  // 6 jednotných pastelových autorských SVG medailonů pro dlaždice rozcestníku (Haven PAS, Etapa 5.21)
  const TILE_SVGS = {
    // 1. Abeceda a opisování: školní list s linkami, velké čisté A, vodicí tečka a tužka
    tracing: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#edf4f8" stroke="#c3d5e0" stroke-width="1.6"/>'
      + '<rect x="13" y="12" width="34" height="40" rx="5" fill="#ffffff" stroke="#3c5a6e" stroke-width="2"/>'
      + '<path d="M17 24h26M17 34h26M17 43h26" stroke="#d9e4ea" stroke-width="1.4" stroke-dasharray="3 3"/>'
      + '<path d="M21 43L30 20L39 43M24.2 35.5h11.6" fill="none" stroke="#3c5a6e" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<circle cx="30" cy="20" r="3.4" fill="#4e7a5d" stroke="#ffffff" stroke-width="1.5"/>'
      + '<g transform="translate(36 33) rotate(-32)">'
      + '<rect x="0" y="3" width="16" height="6.5" rx="2" fill="#e5b36b" stroke="#2c3e44" stroke-width="1.7"/>'
      + '<path d="M0 3L-5 6.25L0 9.5Z" fill="#f3dfc1" stroke="#2c3e44" stroke-width="1.6" stroke-linejoin="round"/>'
      + '<path d="M-3.5 5.3L-5 6.25L-3.5 7.2Z" fill="#2c3e44"/>'
      + '</g></svg>',

    // 2. Skládání slov a vět: dvě magneticky spojené kostky slabik nad vodicí kolejnicí čtení
    sentences: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#eef5f0" stroke="#c4d9cb" stroke-width="1.6"/>'
      + '<rect x="10" y="15" width="21" height="23" rx="6" fill="#dcebf4" stroke="#3c5a6e" stroke-width="2"/>'
      + '<rect x="33" y="15" width="21" height="23" rx="6" fill="#f5e7d2" stroke="#9e632b" stroke-width="2"/>'
      + '<path d="M29.5 26.5h5" stroke="#4e7a5d" stroke-width="3.4" stroke-linecap="round"/>'
      + '<circle cx="32" cy="26.5" r="2.6" fill="#4e7a5d"/>'
      + '<path d="M15.5 32.5V20.5L20.5 27.5L25.5 20.5V32.5" fill="none" stroke="#2c4454" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="M38.5 32.5L43.5 20.5L48.5 32.5M40.2 28.8h6.6" fill="none" stroke="#7d4a1b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<rect x="13" y="45" width="38" height="6" rx="3" fill="#d3e3d8" stroke="#4e7a5d" stroke-width="1.5"/>'
      + '<rect x="13" y="45" width="23" height="6" rx="3" fill="#6fa080"/>'
      + '<circle cx="36" cy="48" r="4.6" fill="#4e7a5d" stroke="#ffffff" stroke-width="1.8"/>'
      + '</svg>',

    // 3. Počítání (+ a −): čistá sémantická rovnice 1 + 2 nad řadou korálků (modrá + jantarová)
    math: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#f7f1e6" stroke="#dfd0b8" stroke-width="1.6"/>'
      + '<rect x="11" y="13" width="42" height="22" rx="7" fill="#ffffff" stroke="#c8b89f" stroke-width="1.6"/>'
      + '<path d="M19 19.5L21.5 17.5V30.5" fill="none" stroke="#325e78" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="M32 19.5v9M27.5 24h9" fill="none" stroke="#4e7a5d" stroke-width="2.8" stroke-linecap="round"/>'
      + '<path d="M40.5 20.5c0-2 1.7-3 3.6-3 2 0 3.4 1.1 3.4 2.8 0 1.6-1 2.7-3.2 4.4l-3.8 3.2v2.1h7.4" fill="none" stroke="#a66224" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="M13 46.5h38" stroke="#9aaab4" stroke-width="2.6" stroke-linecap="round"/>'
      + '<circle cx="20" cy="46.5" r="5.6" fill="#4e7a94" stroke="#2c3e44" stroke-width="1.8"/>'
      + '<circle cx="35" cy="46.5" r="5.6" fill="#c98642" stroke="#2c3e44" stroke-width="1.8"/>'
      + '<circle cx="46.5" cy="46.5" r="5.6" fill="#c98642" stroke="#2c3e44" stroke-width="1.8"/>'
      + '</svg>',

    // 4. Barvy a tvary: 3 harmonické pastelové geometrické tvary (kruh, trojúhelník, čtverec)
    colorsShapes: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#f7eff0" stroke="#dfc6c9" stroke-width="1.6"/>'
      + '<circle cx="22.5" cy="23.5" r="10" fill="#d97b73" stroke="#2c3e44" stroke-width="2"/>'
      + '<path d="M43 13.5L53 31.5H33Z" fill="#e8c266" stroke="#2c3e44" stroke-width="2" stroke-linejoin="round"/>'
      + '<rect x="23" y="34" width="18" height="18" rx="4" fill="#6fa3c2" stroke="#2c3e44" stroke-width="2"/>'
      + '</svg>',

    // 5. Dny a čas: čistý trhací kalendář s kroužky a klidným sluníčkem uprostřed
    calendar: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#f2f4ec" stroke="#ced6be" stroke-width="1.6"/>'
      + '<rect x="13" y="15" width="38" height="37" rx="7" fill="#ffffff" stroke="#3c5a6e" stroke-width="2"/>'
      + '<path d="M13 22a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7v4H13v-4z" fill="#6d92a8" stroke="#3c5a6e" stroke-width="2"/>'
      + '<path d="M23 11.5v7M41 11.5v7" stroke="#2c3e44" stroke-width="3" stroke-linecap="round"/>'
      + '<circle cx="32" cy="39" r="6.2" fill="#f0c869" stroke="#a66e22" stroke-width="1.8"/>'
      + '<path d="M32 29.2v2M32 46.8v2M22.2 39h2M39.8 39h2M25.2 32.2l1.4 1.4M37.4 44.4l1.4 1.4M38.8 32.2l-1.4 1.4M26.6 44.4l-1.4 1.4" stroke="#b87c24" stroke-width="1.8" stroke-linecap="round"/>'
      + '</svg>',

    // 6. Komunikátor (AAK): 2×2 mřížka komunikačních kartiček (barevné AAK role) + řečová bublina se zvukem
    wordsAac: '<svg class="home-tile-svg" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">'
      + '<rect x="5" y="5" width="54" height="54" rx="16" fill="#eef3f7" stroke="#c3d3df" stroke-width="1.6"/>'
      + '<rect x="11" y="20" width="16" height="15" rx="4" fill="#f5e6b3" stroke="#947422" stroke-width="1.8"/>'
      + '<circle cx="19" cy="25.5" r="2.6" fill="#7a5e18"/>'
      + '<path d="M14.5 32.5c.8-2.4 2.4-3.4 4.5-3.4s3.7 1 4.5 3.4" fill="none" stroke="#7a5e18" stroke-width="1.8" stroke-linecap="round"/>'
      + '<rect x="30" y="20" width="16" height="15" rx="4" fill="#d5e8d9" stroke="#437052" stroke-width="1.8"/>'
      + '<path d="M34.5 27.5l2.5 2.5 5-5" fill="none" stroke="#2f593d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<rect x="11" y="38" width="16" height="15" rx="4" fill="#f5dcd3" stroke="#9e5540" stroke-width="1.8"/>'
      + '<circle cx="19" cy="45.5" r="3.6" fill="#cf765d" stroke="#7c3e2c" stroke-width="1.4"/>'
      + '<rect x="30" y="38" width="16" height="15" rx="4" fill="#dceaf4" stroke="#3c627a" stroke-width="1.8"/>'
      + '<path d="M34.5 48.5l3.5-6 3.5 6h-7z" fill="#6a9cb8" stroke="#2e4f63" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<path d="M38 10h14a4.5 4.5 0 0 1 4.5 4.5v5.5a4.5 4.5 0 0 1-4.5 4.5h-4.5l-4.5 4v-4H38a4.5 4.5 0 0 1-4.5-4.5v-5.5A4.5 4.5 0 0 1 38 10z" fill="#ffffff" stroke="#3c5a6e" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M40.5 16.5h4.5M47.8 14.8a3.2 3.2 0 0 1 0 3.8M50.5 13.4a5.4 5.4 0 0 1 0 6.6" fill="none" stroke="#4e7a5d" stroke-width="1.9" stroke-linecap="round"/>'
      + '</svg>'
  };

  // Pastelové vizuální ilustrace pro 2stupňovou pomoc v Úrovni 5 (Z hlavy) — čitelné i bez čtení textu!
  const HELPER_CARD_SVGS = {
    dice: '<svg class="math-helper-mini-svg" viewBox="0 0 44 44" width="38" height="38" aria-hidden="true">'
      + '<rect x="4" y="4" width="36" height="36" rx="9" fill="#ffffff" stroke="#3c5a6e" stroke-width="2.2"/>'
      + '<circle cx="14" cy="14" r="3" fill="#4e7a94"/>'
      + '<circle cx="30" cy="14" r="3" fill="#4e7a94"/>'
      + '<circle cx="22" cy="22" r="3" fill="#c98642"/>'
      + '<circle cx="14" cy="30" r="3" fill="#4e7a94"/>'
      + '<circle cx="30" cy="30" r="3" fill="#4e7a94"/>'
      + '</svg>',
    beads: '<svg class="math-helper-card-svg" viewBox="0 0 92 44" width="84" height="40" aria-hidden="true">'
      + '<rect x="3" y="4" width="86" height="36" rx="10" fill="#fbf7ef" stroke="#c8b89f" stroke-width="1.8"/>'
      + '<path d="M10 15.5h72M10 28.5h72" stroke="#8ea0ac" stroke-width="2.2" stroke-linecap="round"/>'
      + '<circle cx="20" cy="15.5" r="5" fill="#4e7a94" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="32" cy="15.5" r="5" fill="#4e7a94" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="44" cy="15.5" r="5" fill="#4e7a94" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="68" cy="15.5" r="5" fill="#e6edf1" stroke="#7d95a3" stroke-width="1.4"/>'
      + '<circle cx="20" cy="28.5" r="5" fill="#c98642" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="32" cy="28.5" r="5" fill="#c98642" stroke="#2c3e44" stroke-width="1.6"/>'
      + '<circle cx="56" cy="28.5" r="5" fill="#f3e6d6" stroke="#b08b63" stroke-width="1.4"/>'
      + '<circle cx="68" cy="28.5" r="5" fill="#f3e6d6" stroke="#b08b63" stroke-width="1.4"/>'
      + '</svg>',
    line: '<svg class="math-helper-card-svg" viewBox="0 0 92 44" width="84" height="40" aria-hidden="true">'
      + '<rect x="3" y="4" width="86" height="36" rx="10" fill="#f2f7fa" stroke="#b9cfdc" stroke-width="1.8"/>'
      + '<path d="M12 29h68" stroke="#7b93a3" stroke-width="2.6" stroke-linecap="round"/>'
      + '<path d="M18 24v10M38 24v10M58 24v10M74 24v10" stroke="#7b93a3" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="M18 24Q38 8 58 24" fill="none" stroke="#c98642" stroke-width="2.4" stroke-linecap="round"/>'
      + '<path d="M53 23.5l5 .5-1.5-4.8" fill="none" stroke="#c98642" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<circle cx="18" cy="29" r="4.5" fill="#4e7a94" stroke="#ffffff" stroke-width="1.5"/>'
      + '<circle cx="58" cy="29" r="5" fill="#4e7a5d" stroke="#ffffff" stroke-width="1.6"/>'
      + '</svg>'
  };

  function helperCardSvg(kind) {
    return HELPER_CARD_SVGS[kind] || '';
  }

  function tileSvg(modId, extraClass) {
    const raw = TILE_SVGS[modId];
    if (!raw) return '';
    if (!extraClass) return raw;
    return raw.replace('class="home-tile-svg"', `class="home-tile-svg ${extraClass}"`);
  }

  global.KlidnaIcons = {
    svg,
    setButton,
    hydrate,
    tileSvg,
    helperCardSvg,
    riderSvg,
    drawRiderGlyph,
    getActiveRiderId,
    RIDER_OPTIONS,
    ERASER_CHILD_SVG,
    NAMES: Object.keys(PATHS)
  };
})(window);
