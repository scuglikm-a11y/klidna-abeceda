/* ==========================================================================
   DATA: 🎨 Barvy a tvary (Etapa 5.13 — 100 % offline, Haven PAS paleta)
   - 6 základních + 4 volitelné barvy s přirozeným českým skloňováním
   - 7 čistých autorských tvarů (6 kolejnicových pro KlidnaRailCanvas + hvězda)
   - Automatické napojení příkladů barev na autorská SVG slovníku a CardStudio
   ========================================================================== */

(function (global) {
  'use strict';

  const COLORS = [
    {
      id: 'red',
      core: true,
      name: 'Červená',
      accF: 'červenou',
      adjM: 'červený',
      adjF: 'červená',
      adjN: 'červené',
      adjAccM: 'červený',
      adjAccF: 'červenou',
      adjAccN: 'červené',
      hex: '#cf524a',
      soft: '#fceeed',
      border: '#b5433c',
      isLight: false,
      exampleLabel: 'jablko',
      wordMatch: 'jablko',
      alphaId: 'j'
    },
    {
      id: 'blue',
      core: true,
      name: 'Modrá',
      accF: 'modrou',
      adjM: 'modrý',
      adjF: 'modrá',
      adjN: 'modré',
      adjAccM: 'modrý',
      adjAccF: 'modrou',
      adjAccN: 'modré',
      hex: '#3f7eb8',
      soft: '#edf4fc',
      border: '#2f689c',
      isLight: false,
      exampleLabel: 'ryba',
      wordMatch: 'ryba',
      alphaId: 'r'
    },
    {
      id: 'yellow',
      core: true,
      name: 'Žlutá',
      accF: 'žlutou',
      adjM: 'žlutý',
      adjF: 'žlutá',
      adjN: 'žluté',
      adjAccM: 'žlutý',
      adjAccF: 'žlutou',
      adjAccN: 'žluté',
      hex: '#e0b532',
      soft: '#fdf7e2',
      border: '#c2981e',
      isLight: false,
      exampleLabel: 'banán',
      wordMatch: 'banán',
      alphaId: 's'
    },
    {
      id: 'green',
      core: true,
      name: 'Zelená',
      accF: 'zelenou',
      adjM: 'zelený',
      adjF: 'zelená',
      adjN: 'zelené',
      adjAccM: 'zelený',
      adjAccF: 'zelenou',
      adjAccN: 'zelené',
      hex: '#519a66',
      soft: '#eef7f0',
      border: '#3f8153',
      isLight: false,
      exampleLabel: 'žába',
      wordMatch: 'žába',
      alphaId: 'zz'
    },
    {
      id: 'orange',
      core: true,
      name: 'Oranžová',
      accF: 'oranžovou',
      adjM: 'oranžový',
      adjF: 'oranžová',
      adjN: 'oranžové',
      adjAccM: 'oranžový',
      adjAccF: 'oranžovou',
      adjAccN: 'oranžové',
      hex: '#db833b',
      soft: '#fcf2e8',
      border: '#be6b28',
      isLight: false,
      exampleLabel: 'slunce',
      wordMatch: 'slunce',
      alphaId: 's'
    },
    {
      id: 'purple',
      core: true,
      name: 'Fialová',
      accF: 'fialovou',
      adjM: 'fialový',
      adjF: 'fialová',
      adjN: 'fialové',
      adjAccM: 'fialový',
      adjAccF: 'fialovou',
      adjAccN: 'fialové',
      hex: '#8565a8',
      soft: '#f3eef9',
      border: '#6c4e8e',
      isLight: false,
      exampleLabel: 'fialka',
      wordMatch: 'fialka',
      alphaId: 'f'
    },
    // 4 volitelné barvy (rodič zapíná v šuplíku ⚙ Nastavení)
    {
      id: 'pink',
      core: false,
      name: 'Růžová',
      accF: 'růžovou',
      adjM: 'růžový',
      adjF: 'růžová',
      adjN: 'růžové',
      adjAccM: 'růžový',
      adjAccF: 'růžovou',
      adjAccN: 'růžové',
      hex: '#d67e9a',
      soft: '#fbf0f4',
      border: '#b8617d',
      isLight: false,
      exampleLabel: 'tulipán',
      wordMatch: 'tulipán',
      alphaId: 't'
    },
    {
      id: 'brown',
      core: false,
      name: 'Hnědá',
      accF: 'hnědou',
      adjM: 'hnědý',
      adjF: 'hnědá',
      adjN: 'hnědé',
      adjAccM: 'hnědý',
      adjAccF: 'hnědou',
      adjAccN: 'hnědé',
      hex: '#8e6244',
      soft: '#f5eee9',
      border: '#724c32',
      isLight: false,
      exampleLabel: 'medvídek',
      wordMatch: 'medvídek',
      alphaId: 'nn'
    },
    {
      id: 'black',
      core: false,
      name: 'Černá',
      accF: 'černou',
      adjM: 'černý',
      adjF: 'černá',
      adjN: 'černé',
      adjAccM: 'černý',
      adjAccF: 'černou',
      adjAccN: 'černé',
      hex: '#363e45',
      soft: '#eef1f4',
      border: '#22282d',
      isLight: false,
      exampleLabel: 'kočka',
      wordMatch: 'kočka',
      alphaId: 'k'
    },
    {
      id: 'white',
      core: false,
      name: 'Bílá',
      accF: 'bílou',
      adjM: 'bílý',
      adjF: 'bílá',
      adjN: 'bílé',
      adjAccM: 'bílý',
      adjAccF: 'bílou',
      adjAccN: 'bílé',
      hex: '#ffffff',
      soft: '#f7f9fa',
      border: '#8fa3b0',
      isLight: true,
      exampleLabel: 'ovce',
      wordMatch: 'ovce',
      alphaId: 'o'
    }
  ];

  const DEFAULT_COLOR_IDS = COLORS.filter((c) => c.core).map((c) => c.id);

  const SHAPES = [
    { id: 'circle',    name: 'Kruh',         acc: 'kruh',         gender: 'm', symbol: '○', traceable: true,  core: true },
    { id: 'square',    name: 'Čtverec',      acc: 'čtverec',      gender: 'm', symbol: '□', traceable: true,  core: true },
    { id: 'triangle',  name: 'Trojúhelník',  acc: 'trojúhelník',  gender: 'm', symbol: '△', traceable: true,  core: true },
    { id: 'rectangle', name: 'Obdélník',     acc: 'obdélník',     gender: 'm', symbol: '▭', traceable: true,  core: true },
    { id: 'diamond',   name: 'Kosočtverec',  acc: 'kosočtverec',  gender: 'm', symbol: '◇', traceable: true,  core: true },
    { id: 'heart',     name: 'Srdce',        acc: 'srdce',        gender: 'n', symbol: '♡', traceable: true,  core: true },
    { id: 'star',      name: 'Hvězda',       acc: 'hvězdu',       gender: 'f', symbol: '★', traceable: false, core: true }
  ];

  const DEFAULT_SHAPE_IDS = SHAPES.map((s) => s.id);
  const TRACEABLE_SHAPES = SHAPES.filter((s) => s.traceable);

  /* ---------- Generování autorského SVG tvaru (100 % offline) ---------- */

  function renderShapeSvg(shapeId, fillHex, strokeHex) {
    const fill = fillHex || '#3c5a6e';
    const isWhite = String(fill).toLowerCase() === '#ffffff' || String(fill).toLowerCase() === '#fff';
    const stroke = strokeHex || (isWhite ? '#7c92a0' : '#2a4150');
    const sw = isWhite ? 4.5 : 3.5;

    let body = '';
    if (shapeId === 'circle') {
      body = `<circle cx="50" cy="50" r="34" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    } else if (shapeId === 'square') {
      body = `<rect x="18" y="18" width="64" height="64" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (shapeId === 'triangle') {
      body = `<polygon points="50,15 86,81 14,81" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (shapeId === 'rectangle') {
      body = `<rect x="10" y="25" width="80" height="50" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (shapeId === 'diamond') {
      body = `<polygon points="50,12 84,50 50,88 16,50" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (shapeId === 'heart') {
      body = `<path d="M50 84 C26 67 14 52 14 36 C14 23 24 15 35 15 C42 15 47 19 50 25 C53 19 58 15 65 15 C76 15 86 23 86 36 C86 52 74 67 50 84 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (shapeId === 'star') {
      body = `<polygon points="50,11 61,36 88,39 68,57 73,84 50,70 27,84 32,57 12,39 39,36" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else {
      body = `<circle cx="50" cy="50" r="34" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    }

    return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${body}</svg>`;
  }

  /* ---------- Generování vzorové vizuální ukázky barvy (s automatickým CardStudiem) ---------- */

  function getColorExampleVisualHtml(colorObj, useCustomPhotos) {
    if (!colorObj) return '';
    let fallbackSvg = '';
    if (colorObj.wordMatch && Array.isArray(global.WORDS_DATA)) {
      const found = global.WORDS_DATA.find((w) => String(w.slovo || '').toLowerCase() === colorObj.wordMatch);
      if (found && found.fallbackSvg) fallbackSvg = found.fallbackSvg;
    }
    if (!fallbackSvg && colorObj.alphaId && typeof global.getAlphabetWordSvg === 'function') {
      fallbackSvg = global.getAlphabetWordSvg(colorObj.alphaId);
    }
    if (!fallbackSvg) {
      fallbackSvg = renderShapeSvg('circle', colorObj.hex, colorObj.border);
    }

    if (useCustomPhotos !== false && global.KlidnaMedia && colorObj.wordMatch) {
      const key = global.KlidnaMedia.makeWordKey(colorObj.wordMatch);
      if (global.KlidnaMedia.hasImage(key)) {
        return global.KlidnaMedia.renderVisualHtml(key, fallbackSvg);
      }
    }
    return fallbackSvg;
  }

  /* ---------- Vektorové kolejnicové tahy 6 tvarů pro KlidnaRailCanvas ---------- */

  function sampleLine(x0, y0, x1, y1, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
    return pts;
  }

  function samplePoly(vertices, stepsPerSeg) {
    const out = [];
    for (let s = 0; s < vertices.length - 1; s++) {
      const a = vertices[s];
      const b = vertices[s + 1];
      const seg = sampleLine(a[0], a[1], b[0], b[1], stepsPerSeg);
      if (s > 0) seg.shift();
      for (let i = 0; i < seg.length; i++) out.push(seg[i]);
    }
    return out;
  }

  function sampleArc(cx, cy, rx, ry, startDeg, endDeg, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const deg = startDeg + ((endDeg - startDeg) * i) / steps;
      const rad = (deg * Math.PI) / 180;
      pts.push([cx + rx * Math.cos(rad), cy + ry * Math.sin(rad)]);
    }
    return pts;
  }

  function sampleCubic(p0, p1, p2, p3, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      pts.push([x, y]);
    }
    return pts;
  }

  function getShapeNormalizedStrokes(shapeId) {
    if (shapeId === 'circle') {
      return [sampleArc(50, 50, 31, 31, -90, 270, 44)];
    }
    if (shapeId === 'square') {
      return [samplePoly([[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]], 12)];
    }
    if (shapeId === 'triangle') {
      return [samplePoly([[50, 18], [82, 80], [18, 80], [50, 18]], 14)];
    }
    if (shapeId === 'rectangle') {
      return [samplePoly([[13, 29], [87, 29], [87, 71], [13, 71], [13, 29]], 13)];
    }
    if (shapeId === 'diamond') {
      return [samplePoly([[50, 16], [82, 50], [50, 84], [18, 50], [50, 16]], 12)];
    }
    if (shapeId === 'heart') {
      // Dva čisté symetrické plynulé tahy od horního zářezu (50, 31) ke spodní špičce (50, 84)
      const leftHalf = [
        ...sampleCubic([50, 31], [44, 15], [16, 16], [16, 39], 16),
        ...sampleCubic([16, 39], [16, 59], [34, 71], [50, 84], 16).slice(1)
      ];
      const rightHalf = [
        ...sampleCubic([50, 31], [56, 15], [84, 16], [84, 39], 16),
        ...sampleCubic([84, 39], [84, 59], [66, 71], [50, 84], 16).slice(1)
      ];
      return [leftHalf, rightHalf];
    }
    return [sampleArc(50, 50, 31, 31, -90, 270, 44)];
  }

  function getShapeStrokes(shapeId, canvasW, canvasH) {
    const raw = getShapeNormalizedStrokes(shapeId);
    const boxSize = Math.min(canvasW - 52, canvasH - 22);
    const padX = (canvasW - boxSize) / 2;
    const padY = (canvasH - boxSize) / 2;
    return raw.map((stroke) => stroke.map((pt) => ({
      x: padX + (pt[0] / 100) * boxSize,
      y: padY + (pt[1] / 100) * boxSize
    })));
  }

  /* ---------- Přirozené české fráze pro TTS ---------- */

  function formatColorShapeNom(colorObj, shapeObj) {
    if (!colorObj || !shapeObj) return '';
    const adj = shapeObj.gender === 'f' ? colorObj.adjF : (shapeObj.gender === 'n' ? colorObj.adjN : colorObj.adjM);
    const cap = adj.charAt(0).toUpperCase() + adj.slice(1);
    return `${cap} ${shapeObj.name.toLowerCase()}`;
  }

  function formatColorShapeAcc(colorObj, shapeObj) {
    if (!colorObj || !shapeObj) return '';
    const adj = shapeObj.gender === 'f' ? colorObj.adjAccF : (shapeObj.gender === 'n' ? colorObj.adjAccN : colorObj.adjAccM);
    return `${adj} ${shapeObj.acc}`;
  }

  function getColorById(id) {
    return COLORS.find((c) => c.id === id) || COLORS[0];
  }

  function getShapeById(id) {
    return SHAPES.find((s) => s.id === id) || SHAPES[0];
  }

  global.COLORS_SHAPES_DATA = {
    COLORS,
    SHAPES,
    DEFAULT_COLOR_IDS,
    DEFAULT_SHAPE_IDS,
    TRACEABLE_SHAPES,
    renderShapeSvg,
    getColorExampleVisualHtml,
    getShapeNormalizedStrokes,
    getShapeStrokes,
    formatColorShapeNom,
    formatColorShapeAcc,
    getColorById,
    getShapeById
  };
})(window);
