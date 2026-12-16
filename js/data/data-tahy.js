/* ==========================================================================
   VEKTOROVÉ ŠKOLNÍ TAHY PRO VŠECH 42 VELKÝCH A 42 MALÝCH ČESKÝCH PÍSMEN
   Normalizovaný prostor 0..100 (X: 0..100, Y: 0..100):
   - Diakritika velká: y = 4..14  |  Horní linka (velká): y = 20
   - Střední linka (malá): y = 48 |  Základní linka: y = 82  |  Dolní: y = 97
   Obsahuje české školní jedno-bříškové „a“, „á“, „g“, diakritiku i „CH / ch“.
   ========================================================================== */

(function (global) {
  'use strict';

  /* Pomocné geometrické tvůrce hladkých tahů */
  function line(x1, y1, x2, y2, steps) {
    const n = steps || 18;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
    }
    return pts;
  }

  function poly(vertices, stepsPerSeg) {
    const n = stepsPerSeg || 12;
    const pts = [];
    for (let s = 0; s < vertices.length - 1; s++) {
      const [x1, y1] = vertices[s];
      const [x2, y2] = vertices[s + 1];
      const start = s === 0 ? 0 : 1;
      for (let i = start; i <= n; i++) {
        const t = i / n;
        pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
      }
    }
    return pts;
  }

  function arc(cx, cy, rx, ry, degStart, degEnd, steps) {
    const n = steps || 28;
    const a0 = (degStart * Math.PI) / 180;
    const a1 = (degEnd * Math.PI) / 180;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function quad(x0, y0, cx, cy, x1, y1, steps) {
    const n = steps || 18;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const mt = 1 - t;
      pts.push([
        mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
        mt * mt * y0 + 2 * mt * t * cy + t * t * y1
      ]);
    }
    return pts;
  }

  function cubic(x0, y0, c1x, c1y, c2x, c2y, x1, y1, steps) {
    const n = steps || 24;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const mt = 1 - t;
      pts.push([
        mt * mt * mt * x0 + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * x1,
        mt * mt * mt * y0 + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * y1
      ]);
    }
    return pts;
  }

  function joinPaths() {
    const out = [];
    for (let a = 0; a < arguments.length; a++) {
      const seg = arguments[a];
      for (let i = 0; i < seg.length; i++) {
        if (out.length > 0 && i === 0) {
          const prev = out[out.length - 1];
          if (Math.hypot(prev[0] - seg[0][0], prev[1] - seg[0][1]) < 0.8) continue;
        }
        out.push(seg[i]);
      }
    }
    return out;
  }

  function dot(x, y) {
    // Tečka nad i / j (krátký hmatatelný kroužek, aby šla snadno ťuknout i obkreslit)
    return arc(x, y, 2.2, 2.2, 0, 360, 10);
  }

  /* ---------- ZÁKLADNÍ VELKÁ PÍSMENA (A–Z) ---------- */
  const UPPER_BASE = {
    A: () => [
      line(50, 20, 22, 82),
      line(50, 20, 78, 82),
      line(34, 61, 66, 61)
    ],
    B: () => [
      line(28, 20, 28, 82),
      joinPaths(
        line(28, 20, 52, 20, 8),
        arc(52, 35, 20, 15, -90, 90, 20),
        line(52, 50, 28, 50, 8)
      ),
      joinPaths(
        line(28, 50, 54, 50, 8),
        arc(54, 66, 22, 16, -90, 90, 20),
        line(54, 82, 28, 82, 8)
      )
    ],
    C: () => [
      arc(54, 51, 28, 31, -48, -312, 34)
    ],
    D: () => [
      line(28, 20, 28, 82),
      joinPaths(
        line(28, 20, 46, 20, 8),
        arc(46, 51, 30, 31, -90, 90, 28),
        line(46, 82, 28, 82, 8)
      )
    ],
    E: () => [
      line(30, 20, 30, 82),
      line(30, 20, 72, 20),
      line(30, 50, 66, 50),
      line(30, 82, 72, 82)
    ],
    F: () => [
      line(30, 20, 30, 82),
      line(30, 20, 72, 20),
      line(30, 51, 66, 51)
    ],
    G: () => [
      arc(52, 51, 28, 31, -42, -352, 36),
      line(54, 54, 80, 54, 12)
    ],
    H: () => [
      line(27, 20, 27, 82),
      line(73, 20, 73, 82),
      line(27, 51, 73, 51)
    ],
    I: () => [
      line(50, 20, 50, 82)
    ],
    J: () => [
      joinPaths(
        line(64, 20, 64, 64, 14),
        arc(46, 64, 18, 18, 0, 175, 22)
      )
    ],
    K: () => [
      line(28, 20, 28, 82),
      line(28, 51, 74, 20),
      line(28, 51, 74, 82)
    ],
    L: () => [
      poly([[31, 20], [31, 82], [73, 82]], 18)
    ],
    M: () => [
      poly([[22, 82], [22, 20], [50, 58], [78, 20], [78, 82]], 16)
    ],
    N: () => [
      poly([[26, 82], [26, 20], [74, 82], [74, 20]], 18)
    ],
    O: () => [
      arc(50, 51, 28, 31, -90, -450, 38)
    ],
    P: () => [
      line(29, 20, 29, 82),
      joinPaths(
        line(29, 20, 52, 20, 8),
        arc(52, 37, 22, 17, -90, 90, 22),
        line(52, 54, 29, 54, 8)
      )
    ],
    Q: () => [
      arc(50, 50, 27, 30, -90, -450, 38),
      line(58, 64, 80, 86, 12)
    ],
    R: () => [
      line(29, 20, 29, 82),
      joinPaths(
        line(29, 20, 52, 20, 8),
        arc(52, 36, 21, 16, -90, 90, 22),
        line(52, 52, 29, 52, 8)
      ),
      line(48, 52, 74, 82)
    ],
    S: () => [
      joinPaths(
        arc(50, 35, 22, 15, -25, -265, 22),
        arc(50, 66, 23, 16, -95, 165, 24)
      )
    ],
    T: () => [
      line(22, 20, 78, 20),
      line(50, 20, 50, 82)
    ],
    U: () => [
      joinPaths(
        line(26, 20, 26, 58, 12),
        arc(50, 58, 24, 24, 180, 0, 22),
        line(74, 58, 74, 20, 12)
      )
    ],
    V: () => [
      poly([[24, 20], [50, 82], [76, 20]], 18)
    ],
    W: () => [
      poly([[16, 20], [33, 82], [50, 40], [67, 82], [84, 20]], 14)
    ],
    X: () => [
      line(26, 20, 74, 82),
      line(74, 20, 26, 82)
    ],
    Y: () => [
      line(24, 20, 50, 52),
      line(76, 20, 50, 52),
      line(50, 52, 50, 82)
    ],
    Z: () => [
      poly([[24, 20], [76, 20], [24, 82], [76, 82]], 18)
    ]
  };

  /* ---------- ZÁKLADNÍ MALÁ PÍSMENA (a–z, české školní tvary!) ---------- */
  const LOWER_BASE = {
    a: () => [
      // České školní jedno-bříškové „a“: kroužek + rovná nožička vpravo
      arc(47, 65, 19, 17, -40, -400, 32),
      line(66, 48, 66, 82)
    ],
    b: () => [
      line(34, 20, 34, 82),
      arc(53, 65, 19, 17, 180, -180, 30)
    ],
    c: () => [
      arc(52, 65, 20, 17, -45, -315, 28)
    ],
    d: () => [
      arc(47, 65, 19, 17, -40, -400, 30),
      line(66, 20, 66, 82)
    ],
    e: () => [
      joinPaths(
        line(31, 64, 69, 64, 12),
        arc(50, 65, 19, 17, 0, -320, 30)
      )
    ],
    f: () => [
      joinPaths(
        arc(57, 31, 13, 11, -35, -180, 14),
        line(44, 31, 44, 82, 16)
      ),
      line(31, 48, 62, 48, 12)
    ],
    g: () => [
      // České školní jedno-bříškové „g“
      arc(47, 64, 18, 16, -40, -400, 30),
      joinPaths(
        line(65, 48, 65, 84, 12),
        arc(48, 84, 17, 13, 0, 165, 18)
      )
    ],
    h: () => [
      line(34, 20, 34, 82),
      joinPaths(
        arc(50, 60, 16, 12, 180, 360, 16),
        line(66, 60, 66, 82, 10)
      )
    ],
    i: () => [
      line(50, 48, 50, 82),
      markDot(dot(50, 32))
    ],
    j: () => [
      joinPaths(
        line(54, 48, 54, 84, 12),
        arc(40, 84, 14, 12, 0, 165, 16)
      ),
      markDot(dot(54, 32))
    ],
    k: () => [
      line(34, 20, 34, 82),
      line(34, 65, 66, 48),
      line(34, 65, 66, 82)
    ],
    l: () => [
      line(50, 20, 50, 82)
    ],
    m: () => [
      line(22, 48, 22, 82),
      joinPaths(
        arc(36, 60, 14, 12, 180, 360, 14),
        line(50, 60, 50, 82, 10)
      ),
      joinPaths(
        arc(64, 60, 14, 12, 180, 360, 14),
        line(78, 60, 78, 82, 10)
      )
    ],
    n: () => [
      line(34, 48, 34, 82),
      joinPaths(
        arc(50, 60, 16, 12, 180, 360, 16),
        line(66, 60, 66, 82, 10)
      )
    ],
    o: () => [
      arc(50, 65, 20, 17, -90, -450, 32)
    ],
    p: () => [
      line(34, 48, 34, 96),
      arc(53, 65, 19, 17, 180, -180, 30)
    ],
    q: () => [
      arc(47, 65, 19, 17, -40, -400, 30),
      line(66, 48, 66, 96)
    ],
    r: () => [
      line(38, 48, 38, 82),
      arc(53, 60, 15, 12, 180, 320, 16)
    ],
    s: () => [
      joinPaths(
        arc(50, 56, 15, 8.5, -25, -265, 18),
        arc(50, 73, 16, 9, -95, 165, 18)
      )
    ],
    t: () => [
      joinPaths(
        line(46, 26, 46, 72, 14),
        arc(56, 72, 10, 10, 180, 70, 12)
      ),
      line(33, 46, 63, 46, 12)
    ],
    u: () => [
      joinPaths(
        line(34, 48, 34, 68, 10),
        arc(50, 68, 16, 14, 180, 0, 18)
      ),
      line(66, 48, 66, 82)
    ],
    v: () => [
      poly([[32, 48], [50, 82], [68, 48]], 14)
    ],
    w: () => [
      poly([[20, 48], [35, 82], [50, 56], [65, 82], [80, 48]], 12)
    ],
    x: () => [
      line(33, 48, 67, 82),
      line(67, 48, 33, 82)
    ],
    y: () => [
      line(33, 48, 50, 80),
      line(67, 48, 42, 96)
    ],
    z: () => [
      poly([[33, 48], [67, 48], [33, 82], [67, 82]], 14)
    ]
  };

  function markDot(pts) {
    pts.isDot = true;
    return pts;
  }

  function markDiacritic(pts) {
    pts.isDiacritic = true;
    return pts;
  }

  /* ---------- ČESKÁ DIAKRITIKA (čárka, háček, kroužek, klička u ď/ť) ---------- */
  function acuteStroke(cx, topY) {
    return markDiacritic(line(cx + 7, topY, cx - 5, topY + 9, 10));
  }

  function caronStroke(cx, topY) {
    return markDiacritic(poly([[cx - 10, topY], [cx, topY + 8], [cx + 10, topY]], 8));
  }

  function ringStroke(cx, cy) {
    return markDiacritic(arc(cx, cy, 4.8, 4.8, -90, -450, 18));
  }

  function sideCaronStroke(x, y) {
    // Český háček / klička vpravo vedle dříku u malého ď a ť
    return markDiacritic(quad(x, y, x + 5, y + 6, x - 1, y + 12, 12));
  }

  /* Přemapování bodů pro složené spřežky (CH, ch) a prostor nad velkou diakritikou */
  function transformStrokes(strokes, scaleX, offsetX) {
    return strokes.map((pts) => {
      const mapped = pts.map(([x, y]) => [x * scaleX + offsetX, y]);
      if (pts.isDiacritic) mapped.isDiacritic = true;
      if (pts.isDot) mapped.isDot = true;
      return mapped;
    });
  }

  function shiftUpperForDiacritic(strokes) {
    // Jemně kompaktnější horní hrana (y: 20 → 26, základna 82 zůstává pevná),
    // aby mezi tělem velkého písmene a čárkou/háčkem/kroužkem byla vždy čistá bílá mezera!
    return strokes.map((pts) => {
      const mapped = pts.map(([x, y]) => [x, 82 - (82 - y) * 0.903]);
      if (pts.isDiacritic) mapped.isDiacritic = true;
      if (pts.isDot) mapped.isDot = true;
      return mapped;
    });
  }

  /* Mapa diakritických českých písmen na [základ, typ diakritiky] */
  const DIACRITIC_MAP = {
    'Á': ['A', 'acute-upper'],
    'Č': ['C', 'caron-upper'],
    'Ď': ['D', 'caron-upper'],
    'É': ['E', 'acute-upper'],
    'Ě': ['E', 'caron-upper'],
    'Í': ['I', 'acute-upper'],
    'Ň': ['N', 'caron-upper'],
    'Ó': ['O', 'acute-upper'],
    'Ř': ['R', 'caron-upper'],
    'Š': ['S', 'caron-upper'],
    'Ť': ['T', 'caron-upper'],
    'Ú': ['U', 'acute-upper'],
    'Ů': ['U', 'ring-upper'],
    'Ý': ['Y', 'acute-upper'],
    'Ž': ['Z', 'caron-upper'],

    'á': ['a', 'acute-lower'],
    'č': ['c', 'caron-lower'],
    'ď': ['d', 'side-caron-d'],
    'é': ['e', 'acute-lower'],
    'ě': ['e', 'caron-lower'],
    'í': ['i-nodot', 'acute-lower'],
    'ň': ['n', 'caron-lower'],
    'ó': ['o', 'acute-lower'],
    'ř': ['r', 'caron-lower'],
    'š': ['s', 'caron-lower'],
    'ť': ['t', 'side-caron-t'],
    'ú': ['u', 'acute-lower'],
    'ů': ['u', 'ring-lower'],
    'ý': ['y', 'acute-lower'],
    'ž': ['z', 'caron-lower']
  };

  /* ---------- ŠKOLNÍ ČESKÉ ČÍSLICE (0–9) ----------
     4 = školní otevřená dvoutahová | 7 = jednotahová bez přeškrtnutí */
  const DIGITS_BASE = {
    '0': () => [
      arc(50, 51, 22, 31, -90, 270, 40)
    ],
    '1': () => [
      poly([[33, 35], [53, 20], [53, 82]], 14)
    ],
    '2': () => [
      joinPaths(
        arc(50, 36, 22, 16, 200, 360, 18),
        quad(72, 36, 70, 55, 28, 82, 20),
        line(28, 82, 74, 82, 16)
      )
    ],
    '3': () => [
      joinPaths(
        arc(48, 35, 21, 15, 205, 450, 22),
        arc(48, 66, 23, 16, 270, 515, 24)
      )
    ],
    '4': () => [
      poly([[36, 20], [26, 58], [74, 58]], 14),
      line(60, 24, 60, 82, 18)
    ],
    '5': () => [
      joinPaths(
        line(35, 20, 33.2, 52.0, 12),
        arc(48, 65, 23, 17, 230, 515, 28)
      ),
      line(35, 20, 69, 20, 14)
    ],
    '6': () => [
      // Plynulý 1 školní tah: shora zprava obloukem doleva dolů a hladce proti směru hodinových ručiček kolem bříška
      joinPaths(
        quad(66, 22, 34, 24, 28.1, 62.4, 20),
        arc(50, 64, 22, 18, 185, -175, 34)
      )
    ],
    '7': () => [
      poly([[28, 20], [72, 20], [40, 82]], 16)
    ],
    '8': () => [
      joinPaths(
        arc(50, 35, 19, 15, -90, -270, 16),
        arc(50, 66, 23, 16, -90, 90, 18),
        arc(50, 66, 23, 16, 90, 270, 18),
        arc(50, 35, 19, 15, 90, -90, 16)
      )
    ],
    '9': () => [
      joinPaths(
        arc(50, 38, 22, 18, 0, -360, 34),
        quad(72, 38, 70, 74, 34, 82, 20)
      )
    ]
  };

  const DIGITS_DATA = [
    { id: 'num-0', upper: '0', lower: '0', word: 'Nula',  value: 0, isDigit: true },
    { id: 'num-1', upper: '1', lower: '1', word: 'Jedna', value: 1, isDigit: true },
    { id: 'num-2', upper: '2', lower: '2', word: 'Dva',   value: 2, isDigit: true },
    { id: 'num-3', upper: '3', lower: '3', word: 'Tři',   value: 3, isDigit: true },
    { id: 'num-4', upper: '4', lower: '4', word: 'Čtyři', value: 4, isDigit: true },
    { id: 'num-5', upper: '5', lower: '5', word: 'Pět',   value: 5, isDigit: true },
    { id: 'num-6', upper: '6', lower: '6', word: 'Šest',  value: 6, isDigit: true },
    { id: 'num-7', upper: '7', lower: '7', word: 'Sedm',  value: 7, isDigit: true },
    { id: 'num-8', upper: '8', lower: '8', word: 'Osm',   value: 8, isDigit: true },
    { id: 'num-9', upper: '9', lower: '9', word: 'Devět', value: 9, isDigit: true }
  ];

  function getNormalizedStrokes(charStr) {
    const key = String(charStr || 'A').trim();

    if (DIGITS_BASE[key]) return DIGITS_BASE[key]();

    if (key === 'CH') {
      const cStrokes = transformStrokes(UPPER_BASE.C(), 0.56, 2);
      const hStrokes = transformStrokes(UPPER_BASE.H(), 0.56, 44);
      return cStrokes.concat(hStrokes);
    }
    if (key === 'ch') {
      const cStrokes = transformStrokes(LOWER_BASE.c(), 0.62, 2);
      const hStrokes = transformStrokes(LOWER_BASE.h(), 0.62, 38);
      return cStrokes.concat(hStrokes);
    }

    if (UPPER_BASE[key]) return UPPER_BASE[key]();
    if (LOWER_BASE[key]) return LOWER_BASE[key]();

    const dia = DIACRITIC_MAP[key];
    if (dia) {
      const [baseKey, diaKind] = dia;
      let strokes;
      if (baseKey === 'i-nodot') {
        strokes = [line(50, 48, 50, 82)];
      } else if (UPPER_BASE[baseKey]) {
        strokes = UPPER_BASE[baseKey]();
      } else if (LOWER_BASE[baseKey]) {
        strokes = LOWER_BASE[baseKey]();
      } else {
        strokes = UPPER_BASE.A();
      }

      if (diaKind === 'acute-upper') {
        strokes = shiftUpperForDiacritic(strokes);
        strokes.push(acuteStroke(50, 2));
      } else if (diaKind === 'caron-upper') {
        strokes = shiftUpperForDiacritic(strokes);
        strokes.push(caronStroke(50, 3));
      } else if (diaKind === 'ring-upper') {
        strokes = shiftUpperForDiacritic(strokes);
        strokes.push(ringStroke(50, 7));
      } else if (diaKind === 'acute-lower') {
        strokes.push(acuteStroke(50, 23));
      } else if (diaKind === 'caron-lower') {
        strokes.push(caronStroke(50, 24));
      } else if (diaKind === 'ring-lower') {
        strokes.push(ringStroke(50, 27.5));
      } else if (diaKind === 'side-caron-d') {
        strokes.push(sideCaronStroke(79, 20));
      } else if (diaKind === 'side-caron-t') {
        strokes.push(sideCaronStroke(64, 20));
      }
      return strokes;
    }

    return UPPER_BASE.A();
  }

  /* Převod normalizovaných tahů na souřadnice plátna (460×340) s rovnoměrným vzorkováním */
  function resampleStroke(pts, spacingPx) {
    if (!pts || pts.length === 0) return [];
    if (pts.length === 1) return [{ x: pts[0][0], y: pts[0][1] }];

    const out = [{ x: pts[0][0], y: pts[0][1] }];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0];
      const ay = pts[i - 1][1];
      const bx = pts[i][0];
      const by = pts[i][1];
      const segLen = Math.hypot(bx - ax, by - ay);
      if (segLen < 0.001) continue;

      let d = spacingPx - acc;
      while (d <= segLen) {
        const t = d / segLen;
        out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t });
        d += spacingPx;
      }
      acc = segLen - (d - spacingPx);
    }
    const last = pts[pts.length - 1];
    const tail = out[out.length - 1];
    if (Math.hypot(tail.x - last[0], tail.y - last[1]) > 1.5) {
      out.push({ x: last[0], y: last[1] });
    }
    return out;
  }

  function getLetterStrokes(charStr, canvasW, canvasH) {
    const w = canvasW || 460;
    const h = canvasH || 340;
    const boxSize = Math.min(w - 52, h - 22);
    const padX = (w - boxSize) / 2;
    const padY = (h - boxSize) / 2;

    const norm = getNormalizedStrokes(charStr);
    return norm.map((rawPts) => {
      const scaled = rawPts.map(([nx, ny]) => [
        padX + (nx / 100) * boxSize,
        padY + (ny / 100) * boxSize
      ]);
      const resampled = resampleStroke(scaled, 7);
      if (rawPts.isDiacritic) resampled.isDiacritic = true;
      if (rawPts.isDot) resampled.isDot = true;
      return resampled;
    });
  }

  global.DIGITS_DATA = DIGITS_DATA;
  global.LETTER_STROKES_API = {
    getLetterStrokes,
    getNormalizedStrokes
  };
})(window);
