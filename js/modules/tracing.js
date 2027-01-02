/* ==========================================================================
   MODUL: ✏️ Abeceda a opisování písmenek (Etapa 2.4 — kolejnicové tahy + čistý hlas)
   - Přesné vektorové tahy všech 42 velkých i 42 malých českých písmen
   - Kolejnicové uzamčení 1 tahu (Smart Rail Locking) v Úrovni 1:
     * 100 % volný výběr tahu i směru (shora/zdola, zleva/zprava, kruh O oběma směry)
     * Po chycení konce tahu se ostatní tahy (vč. čárky/háčku) 100 % zamknou
     * Živý jezdec (tečka) jede jen vpřed po kolejnici → konec čmárání i přelivu
     * Zvednutí prstu uprostřed tahu nic nesmaže — jezdec počká na navázání
     * Jemný 8% vizuální náběh (Zeigarnik) na kraji delších tahů bez ubírání trasy
   - Čisté čtení dlouhých písmen s pauzou („Dlouhé, áá.“, „Úú, s kroužkem.“)
   ========================================================================== */

(function (global) {
  'use strict';

  const CANVAS_W = 460;
  const CANVAS_H = 340;

  const PEN_COLORS = [
    { id: 'slate',  label: 'Modrá',    hex: '#3c5a6e' },
    { id: 'sage',   label: 'Zelená',   hex: '#4e7a5d' },
    { id: 'warm',   label: 'Oranžová', hex: '#c87d55' },
    { id: 'plum',   label: 'Fialová',  hex: '#7e6394' }
  ];

  // Pojistka čitelnosti vlastní barvy na světlém papíře (#fcfbfa) a šabloně (#e4eaee):
  // příliš světlou barvu (např. bílou nebo svítivě žlutou) jemně ztmaví se zachováním odstínu.
  function ensureReadablePenColor(hex) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#b85662';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (lum <= 0.72) return hex.toLowerCase();
    const factor = 0.70 / lum;
    const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function buildCueStarsDots(done, total) {
    const t = Math.max(1, Math.min(10, Number(total) || 1));
    const d = Math.max(0, Math.min(t, Number(done) || 0));
    const parts = [];
    for (let i = 0; i < t; i++) {
      parts.push(`<span class="pas-cue-dot${i < d ? ' is-filled' : ''}" aria-hidden="true"></span>`);
    }
    return `<span class="pas-cue-dots" aria-hidden="true">${parts.join('')}</span>`;
  }

  function setStatusBannerVisible(show, tone, htmlContent) {
    const progRow = document.getElementById('tracing-progress-row');
    const banner = document.getElementById('tracing-success-banner');
    if (progRow) progRow.classList.toggle('hidden', Boolean(show));
    if (banner) {
      banner.classList.toggle('hidden', !show);
      banner.classList.add('pas-cue');
      banner.classList.remove('is-action', 'is-nudge', 'is-success', 'is-celebrate');
      if (show && tone) banner.classList.add(`is-${tone}`);
      else if (show) banner.classList.add('is-success');
    }
    if (htmlContent !== undefined) {
      const bannerTxt = document.getElementById('tracing-success-text');
      if (bannerTxt) bannerTxt.innerHTML = htmlContent;
    }
  }

  // Výslovnost písmen sjednocena přes KlidnaAudio.speakLetter() + js/lang/cs.js (Etapa 5.30)

  // Stav aktuálního písmene na plátně
  let activeStrokes = [];
  let freeInkPaths = [];     // pro Úroveň 2: pole skutečných tahů ruky [[{x,y}, ...], ...]
  let currentFreePath = null;
  let freeSamplesIn = 0;
  let freeSamplesOut = 0;

  let isDrawing = false;
  let lastPt = null;
  let lockedStrokeIdx = -1;         // aktivně uzamčený tah v Úrovni 1
  let pendingCandidates = null;     // kandidáti na sdílené křižovatce (např. vrchol A, střed Y)
  let pendingOrigin = null;         // bod dotyku pro určení směru na křižovatce
  let waitingLiftAfterDone = false; // pojistka: po dokončení tahu nutno zvednout prst pro další tah
  let letterDone = false;
  let readyForRepeat = false;       // 2A okamžité zopakování po 1,2 s ochraně radosti
  let repeatReadyTimer = null;
  let hadPreviousCompletion = false;// jemný 16% stín předchozího úspěšného kola během 2A opakování
  let missionSession = null;        // { letterId, letterCase, targetStars, layoutMode, count, onComplete } (Etapa 3.5 + 5.2)
  let rowSlots = [];                // [{ char, done, penColor }] pro režim „2–3 písmenka vedle sebe“ (Etapa 5.2)
  let activeRowSlotIdx = 0;         // index políčka, ve kterém právě sedí živé <canvas> (-1 když vše hotovo)
  let rowAdvanceTimer = null;

  // Jemné pulzující upozornění na startovací tečku při klepnutí mimo konce (0 červených chyb)
  let hintPulse = null;           // { x, y, until }
  let hintPulseRaf = null;

  let demoRafId = null;
  let demoState = null;           // { strokeIdx, pointIdx }
  let lastAlphaId = 'a';
  let lastDigitId = 'num-1';
  let digitsPrewarmed = false;

  function isDigitMode() {
    if (missionSession) {
      return missionSession.letterCase === 'digits' || String(missionSession.letterId || '').startsWith('num-');
    }
    return getTracingState().letterCase === 'digits';
  }

  function prewarmDigitWords() {
    if (digitsPrewarmed || !global.KlidnaAudio || typeof global.KlidnaAudio.prewarmTexts !== 'function') return;
    const digits = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
    if (digits.length === 0) return;
    digitsPrewarmed = true;
    global.KlidnaAudio.prewarmTexts(digits.map((d) => `${d.word}.`), { kind: 'sentence' });
  }

  function renderDigitQuantityHtml(val) {
    const n = Math.max(0, Math.min(9, Number(val) || 0));
    if (n === 0) {
      return '<div class="tracing-digit-qty is-zero" aria-hidden="true"><span>0</span></div>';
    }
    const appleSvg = typeof global.getAlphabetWordSvg === 'function' ? global.getAlphabetWordSvg('j') : '●';
    const items = [];
    for (let i = 0; i < n; i++) {
      items.push(`<span class="tracing-digit-dot">${appleSvg}</span>`);
    }
    const cls = n <= 5 ? 'tracing-digit-qty is-single-row' : 'tracing-digit-qty is-two-rows';
    return `<div class="${cls}" aria-hidden="true">${items.join('')}</div>`;
  }

  function getTracingState() {
    const st = global.KlidnaStorage.getState();
    if (!st.tracing || typeof st.tracing !== 'object') {
      st.tracing = {
        currentId: 'a',
        letterCase: 'upper',      // 'upper' | 'lower'
        level: 'guided',          // 'guided' | 'free'
        filter: 'all',            // 'all' | 'basic'
        penColor: '#3c5a6e',
        customPenColor: '#b85662',
        endGoalCue: true,
        layoutMode: 'single',     // 'single' | 'row' (Etapa 5.2)
        targetStars: 3,
        completedCounts: {},
        completedIds: []
      };
    }
    if (typeof st.tracing.customPenColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(st.tracing.customPenColor)) {
      st.tracing.customPenColor = '#b85662';
    }
    if (typeof st.tracing.endGoalCue !== 'boolean') st.tracing.endGoalCue = true;
    if (st.tracing.layoutMode !== 'row' && st.tracing.layoutMode !== 'single') st.tracing.layoutMode = 'single';
    if (![1, 2, 3, 5].includes(Number(st.tracing.targetStars))) st.tracing.targetStars = 3;
    if (!st.tracing.completedCounts || typeof st.tracing.completedCounts !== 'object') {
      st.tracing.completedCounts = {};
    }
    if (!Array.isArray(st.tracing.completedIds)) st.tracing.completedIds = [];
    return st.tracing;
  }

  function getTargetStars() {
    if (missionSession) return missionSession.targetStars;
    const ts = getTracingState();
    return [1, 2, 3, 5].includes(Number(ts.targetStars)) ? Number(ts.targetStars) : 3;
  }

  function getLetterStarCount(id) {
    if (missionSession && id === missionSession.letterId) {
      return missionSession.count;
    }
    const ts = getTracingState();
    return Math.max(0, Number(ts.completedCounts[id]) || 0);
  }

  function getCustomActiveLetters() {
    const st = global.KlidnaStorage.getState();
    return (st.learning && Array.isArray(st.learning.activeLetters) && st.learning.activeLetters.length > 0)
      ? st.learning.activeLetters
      : null;
  }

  function getAlphabetList() {
    if (isDigitMode()) {
      return Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
    }
    const all = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
    const custom = getCustomActiveLetters();
    if (custom) {
      const set = new Set(custom);
      const filtered = all.filter((item) => set.has(item.upper));
      if (filtered.length > 0) return filtered;
    }
    const ts = getTracingState();
    return ts.filter === 'basic' ? all.filter((item) => !item.diacritic) : all;
  }

  function getCurrentLetterItem() {
    if (missionSession) {
      const digits = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
      if (String(missionSession.letterId || '').startsWith('num-') || missionSession.letterCase === 'digits') {
        const exactD = digits.find((it) => it.id === missionSession.letterId);
        if (exactD) return exactD;
      }
      if (Array.isArray(global.ALPHABET_DATA)) {
        const exact = global.ALPHABET_DATA.find((it) => it.id === missionSession.letterId);
        if (exact) return exact;
      }
    }
    const list = getAlphabetList();
    if (list.length === 0) return null;
    const ts = getTracingState();
    const found = list.find((it) => it.id === ts.currentId);
    if (found) return found;
    ts.currentId = list[0].id;
    return list[0];
  }

  function getDisplayChar(item) {
    if (!item) return 'A';
    if (item.isDigit) return item.upper;
    if (missionSession) return missionSession.letterCase === 'lower' ? item.lower : item.upper;
    const ts = getTracingState();
    return ts.letterCase === 'lower' ? item.lower : item.upper;
  }

  /* ---------- Pomocné funkce pro kolejnicový stav tahu ---------- */

  function getRailPoint(st, stepIdx) {
    const n = st.points.length;
    if (n === 0) return null;
    const clamped = Math.max(0, Math.min(n - 1, stepIdx));
    if (st.railDir === -1) return st.points[n - 1 - clamped];
    return st.points[clamped];
  }

  function getRailHead(st) {
    return getRailPoint(st, st.railProgress);
  }

  function getRailTracedSlice(st) {
    const n = st.points.length;
    if (n === 0 || st.railDir === 0) return [];
    const endStep = Math.min(n - 1, st.railProgress);
    if (st.railDir === 1) {
      return st.points.slice(0, endStep + 1);
    }
    return st.points.slice(n - 1 - endStep).reverse();
  }

  function getRailRemainingSlice(st) {
    const n = st.points.length;
    if (n === 0 || st.railDir === 0) return st.points;
    const startStep = Math.min(n - 1, st.railProgress);
    if (st.railDir === 1) {
      return st.points.slice(startStep);
    }
    return st.points.slice(0, n - startStep).reverse();
  }

  function rotateClosedPoints(pts, startIdx) {
    if (!pts || pts.length < 4) return pts;
    // Poslední bod uzavřené křivky se kryje s prvním — vyjmeme duplicitu a otočíme
    const hasDupEnd = Math.hypot(
      pts[0].x - pts[pts.length - 1].x,
      pts[0].y - pts[pts.length - 1].y
    ) < 5;
    const ring = hasDupEnd ? pts.slice(0, pts.length - 1) : pts.slice();
    const len = ring.length;
    const idx = ((startIdx % len) + len) % len;
    const rotated = [];
    for (let i = 0; i < len; i++) {
      rotated.push(ring[(idx + i) % len]);
    }
    rotated.push({ x: rotated[0].x, y: rotated[0].y });
    return rotated;
  }

  /* ---------- Příprava vektorových tahů aktuálního písmene ---------- */

  function buildStrokesForChar(charStr) {
    const api = global.LETTER_STROKES_API;
    const raw = (api && typeof api.getLetterStrokes === 'function')
      ? api.getLetterStrokes(charStr, CANVAS_W, CANVAS_H)
      : [];

    activeStrokes = raw.map((pts) => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, pathLen = 0;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].x < minX) minX = pts[i].x;
        if (pts[i].x > maxX) maxX = pts[i].x;
        if (pts[i].y < minY) minY = pts[i].y;
        if (pts[i].y > maxY) maxY = pts[i].y;
        if (i > 0) pathLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      }
      const span = Math.max(maxX - minX, maxY - minY);
      const isDot = Boolean(pts.isDot) || span <= 20;
      const isDiacritic = Boolean(pts.isDiacritic);
      const endDist = pts.length > 3
        ? Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y)
        : 999;
      const isClosed = !isDot && pts.length >= 8 && endDist < 16;

      return {
        points: pts,
        pathLen,
        isDot,
        isDiacritic,
        isClosed,
        // Stav kolejnice (Úroveň 1)
        railDir: 0,       // 0 = nezačato, +1 = od 0→N-1, -1 = od N-1→0
        railProgress: 0,  // aktuální index jezdce v aktivním směru
        done: false,
        // Stav volného opisování (Úroveň 2)
        freeHits: new Array(pts.length).fill(false)
      };
    });

    freeInkPaths = [];
    currentFreePath = null;
    freeSamplesIn = 0;
    freeSamplesOut = 0;
    lockedStrokeIdx = -1;
    pendingCandidates = null;
    pendingOrigin = null;
    waitingLiftAfterDone = false;
    letterDone = false;
    readyForRepeat = false;
    hadPreviousCompletion = false;
    if (repeatReadyTimer) {
      clearTimeout(repeatReadyTimer);
      repeatReadyTimer = null;
    }
    stopHintPulse();
    stopDemoAnimation();
  }

  /* ---------- Jemné upozornění na startovací tečku (bez červených chyb) ---------- */

  function stopHintPulse() {
    if (hintPulseRaf) {
      cancelAnimationFrame(hintPulseRaf);
      hintPulseRaf = null;
    }
    hintPulse = null;
  }

  function triggerHintPulse(x, y) {
    stopHintPulse();
    hintPulse = { x, y, started: performance.now(), duration: 520 };
    const step = (now) => {
      if (!hintPulse || now - hintPulse.started >= hintPulse.duration) {
        hintPulse = null;
        hintPulseRaf = null;
        renderDisplayCanvas();
        return;
      }
      renderDisplayCanvas();
      hintPulseRaf = requestAnimationFrame(step);
    };
    hintPulseRaf = requestAnimationFrame(step);
  }

  /* ---------- Vykreslení plátna ---------- */

  function drawPolyline(ctx, pts) {
    if (!pts || pts.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + 0.5, pts[0].y + 0.5);
    } else {
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    }
    ctx.stroke();
  }

  function drawDirectionArrow(ctx, pts, color) {
    if (!pts || pts.length < 4) return;
    const idx = Math.min(pts.length - 1, Math.max(2, Math.min(7, Math.floor(pts.length * 0.30))));
    const pPrev = pts[Math.max(0, idx - 2)];
    const pCur = pts[idx];
    const angle = Math.atan2(pCur.y - pPrev.y, pCur.x - pPrev.x);
    const len = 12;

    ctx.save();
    ctx.translate(pCur.x, pCur.y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-len, -6.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-len, 6.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawRiderDot(ctx, pt, fillColor, radius, auraColor) {
    if (!pt) return;
    const riderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
      ? global.KlidnaIcons.getActiveRiderId()
      : 'dot';
    const isIllustrated = riderId !== 'dot';
    const r = isIllustrated ? (radius + 3.5) : radius;

    ctx.save();
    if (auraColor) {
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r + 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isIllustrated ? '#ffffff' : fillColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isIllustrated ? fillColor : '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (isIllustrated && global.KlidnaIcons && typeof global.KlidnaIcons.drawRiderGlyph === 'function') {
      global.KlidnaIcons.drawRiderGlyph(ctx, pt.x, pt.y, r, riderId);
    }
    ctx.restore();
  }

  function drawNotebookLines(ctx) {
    const boxSize = Math.min(CANVAS_W - 52, CANVAS_H - 22);
    const padY = (CANVAS_H - boxSize) / 2;
    const capY = padY + 0.20 * boxSize;
    const midY = padY + 0.48 * boxSize;
    const baseY = padY + 0.82 * boxSize;

    ctx.save();
    ctx.strokeStyle = 'rgba(60, 90, 110, 0.14)';
    ctx.lineWidth = 1.5;
    [capY, midY, baseY].forEach((ly, idx) => {
      ctx.beginPath();
      ctx.setLineDash(idx === 1 ? [7, 7] : []);
      ctx.moveTo(18, ly);
      ctx.lineTo(CANVAS_W - 18, ly);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  function renderDisplayCanvas() {
    const canvas = document.getElementById('tracing-canvas');
    if (!canvas) return;
    const ts = getTracingState();
    const isGuided = ts.level === 'guided';
    const penColor = ts.penColor || '#3c5a6e';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1) Klidný podklad školního sešitu
    ctx.fillStyle = '#fcfbfa';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawNotebookLines(ctx);

    // 2) Jednolitá neprůhledná šablona všech tahů písmene
    //    Pevná barva #e4eaee (místo průhledné rgba) odstraní 100 % tmavých „přesahů“ na spojích!
    //    Diakritika (čárka, háček, kroužek) je jemnější (22 px), aby vždy měla čistý odstup od písmena.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const guideStrokeWidth = isGuided ? 32 : 24;
    const diaGuideWidth = isGuided ? 22 : 18;

    ctx.strokeStyle = isGuided ? '#e4eaee' : '#e8edf0';
    activeStrokes.forEach((st) => {
      ctx.lineWidth = st.isDiacritic ? diaGuideWidth : guideStrokeWidth;
      drawPolyline(ctx, st.points);
    });

    // Jemný 16% stín předchozího splněného kola (při 2A zopakování), aby dítě vidělo, že úspěch nezmizel
    if (hadPreviousCompletion && !letterDone && !demoState) {
      ctx.save();
      ctx.strokeStyle = penColor;
      ctx.globalAlpha = 0.16;
      activeStrokes.forEach((st) => {
        ctx.lineWidth = st.isDiacritic ? 17 : 26;
        drawPolyline(ctx, st.points);
      });
      ctx.restore();
    }

    // Tenká přerušovaná středová osa jen na nedokončených tazích
    activeStrokes.forEach((st, idx) => {
      if (st.done) return;
      const isLockedNow = isGuided && lockedStrokeIdx === idx;
      ctx.save();
      ctx.strokeStyle = isLockedNow
        ? 'rgba(60, 90, 110, 0.44)'
        : 'rgba(60, 90, 110, 0.28)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 8]);
      drawPolyline(ctx, st.points);
      ctx.restore();
    });

    // 3) Sekvenční Cílový kousek (maják / magnet) na OPAČNÉM KONCI aktuálního tahu (Úroveň 1)
    //    Přirozeně vede oko „dojeď až sem a spoj barvy“ — funguje i pro příčky A, Á, CH, E, F!
    if (isGuided && ts.endGoalCue !== false && !letterDone && !demoState) {
      let goalStroke = null;
      if (lockedStrokeIdx >= 0 && activeStrokes[lockedStrokeIdx]) {
        goalStroke = activeStrokes[lockedStrokeIdx];
      } else {
        goalStroke = activeStrokes.find((st) => !st.done && st.railDir !== 0 && st.railProgress > 0)
          || activeStrokes.find((st) => !st.done);
      }

      if (goalStroke && !goalStroke.done && !goalStroke.isDot && !goalStroke.isDiacritic && !goalStroke.isClosed) {
        const n = goalStroke.points.length;
        if (n >= 8) {
          const cueCount = Math.min(5, Math.max(3, Math.round(n * 0.14)));
          const cueSlice = goalStroke.railDir === -1
            ? goalStroke.points.slice(0, cueCount)
            : goalStroke.points.slice(n - cueCount);
          ctx.save();
          ctx.strokeStyle = penColor;
          ctx.lineWidth = 26;
          drawPolyline(ctx, cueSlice);
          ctx.restore();
        }
      }
    }

    // 4) Nakreslená stopa dítěte
    if (isGuided) {
      ctx.strokeStyle = penColor;
      activeStrokes.forEach((st) => {
        ctx.lineWidth = st.isDiacritic ? 17 : 26;
        if (st.done) {
          drawPolyline(ctx, st.points);
          return;
        }
        if (st.railDir !== 0 && st.railProgress > 0) {
          drawPolyline(ctx, getRailTracedSlice(st));
        }
      });
    } else {
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 18;
      freeInkPaths.forEach((path) => drawPolyline(ctx, path));
    }

    // 5) Živý jezdec (tečka na kolejnici) nebo tichá zelená nápověda v Úrovni 1
    if (isGuided && !letterDone && !demoState) {
      if (lockedStrokeIdx >= 0 && activeStrokes[lockedStrokeIdx]) {
        // Během tažení je vidět JEN živý jezdec na aktivně uzamčeném tahu
        const lockedSt = activeStrokes[lockedStrokeIdx];
        const head = getRailHead(lockedSt);
        if (lockedSt.railDir !== 0) {
          const rem = getRailRemainingSlice(lockedSt);
          if (rem.length >= 4) {
            drawDirectionArrow(ctx, rem, penColor);
          }
        }
        drawRiderDot(ctx, head, penColor, 12, 'rgba(60, 90, 110, 0.22)');
      } else if (pendingCandidates && pendingOrigin) {
        drawRiderDot(ctx, pendingOrigin, penColor, 12, 'rgba(60, 90, 110, 0.22)');
      } else {
        // Kreslení je v klidu: ukážeme rozdělané jezdce (pokud dítě zvedlo prst),
        // nebo tichou zelenou nápovědu na prvním dalším tahu
        let hasPartial = false;
        activeStrokes.forEach((st) => {
          if (!st.done && st.railDir !== 0 && st.railProgress > 0) {
            hasPartial = true;
            const head = getRailHead(st);
            const rem = getRailRemainingSlice(st);
            if (rem.length >= 4) drawDirectionArrow(ctx, rem, penColor);
            drawRiderDot(ctx, head, penColor, 11, 'rgba(60, 90, 110, 0.16)');
          }
        });

        if (!hasPartial) {
          const nextStroke = activeStrokes.find((st) => !st.done);
          if (nextStroke && nextStroke.points.length > 0) {
            const sp = nextStroke.points[0];
            if (!nextStroke.isDot && nextStroke.points.length >= 4) {
              drawDirectionArrow(ctx, nextStroke.points, '#4e7a5d');
            }
            drawRiderDot(ctx, sp, '#4e7a5d', 11, null);
          }
        }
      }

      // Jemné „dýchnutí“ nejbližší startovací tečky, pokud dítě kleplo doprostřed tahu
      if (hintPulse) {
        const t = Math.min(1, (performance.now() - hintPulse.started) / hintPulse.duration);
        const wave = Math.sin(t * Math.PI);
        ctx.save();
        ctx.strokeStyle = `rgba(78, 122, 93, ${(0.55 * wave).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hintPulse.x, hintPulse.y, 14 + wave * 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5b) Okamžité zopakování (2A): po 1,2 s od dokončení ukážeme klidnou 🟢 tečku na vybarveném písmě
    if (isGuided && letterDone && readyForRepeat && !demoState && activeStrokes.length > 0) {
      const firstPt = activeStrokes[0].points[0];
      if (firstPt) {
        drawRiderDot(ctx, firstPt, '#4e7a5d', 11, 'rgba(78, 122, 93, 0.22)');
      }
      if (hintPulse) {
        const t = Math.min(1, (performance.now() - hintPulse.started) / hintPulse.duration);
        const wave = Math.sin(t * Math.PI);
        ctx.save();
        ctx.strokeStyle = `rgba(78, 122, 93, ${(0.55 * wave).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hintPulse.x, hintPulse.y, 14 + wave * 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6) Klidná animace „▶ Ukázat tah“ (Tah 1 → pauza → Tah 2 → …)
    if (demoState) {
      ctx.save();
      ctx.strokeStyle = 'rgba(78, 122, 93, 0.72)';
      ctx.lineWidth = 20;
      for (let s = 0; s < demoState.strokeIdx; s++) {
        if (activeStrokes[s]) drawPolyline(ctx, activeStrokes[s].points);
      }
      const curSt = activeStrokes[demoState.strokeIdx];
      if (curSt && curSt.points.length > 0) {
        const endI = Math.min(curSt.points.length - 1, demoState.pointIdx);
        drawPolyline(ctx, curSt.points.slice(0, endI + 1));
        drawRiderDot(ctx, curSt.points[endI], '#4e7a5d', 10, 'rgba(78, 122, 93, 0.25)');
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- Kolejnicové vyhodnocení Úrovně 1 (Smart Rail Locking) ---------- */

  function getCanvasPoint(ev) {
    const canvas = document.getElementById('tracing-canvas');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((ev.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((ev.clientY - rect.top) / rect.height) * CANVAS_H
    };
  }

  function distToSegmentSq(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 0.0001) {
      const dx = px - ax;
      const dy = py - ay;
      return dx * dx + dy * dy;
    }
    let t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = ax + t * abx;
    const cy = ay + t * aby;
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy;
  }

  function finishSingleStroke(st) {
    st.done = true;
    if (st.railDir === 0) st.railDir = 1;
    st.railProgress = Math.max(0, st.points.length - 1);
    st.freeHits.fill(true);
    lockedStrokeIdx = -1;
    waitingLiftAfterDone = true;
    if (!activeStrokes.every((s) => s.done)) {
      global.KlidnaAudio.playSoftTap();
    }
  }

  function lockCandidate(cand) {
    const chosen = activeStrokes[cand.strokeIdx];
    if (!chosen) return false;
    if (cand.kind === 'dot') {
      finishSingleStroke(chosen);
      return true;
    }
    if (cand.kind === 'open') {
      chosen.railDir = cand.dir;
      chosen.railProgress = 0;
    } else if (cand.kind === 'closed') {
      chosen.points = rotateClosedPoints(chosen.points, cand.pointIdx);
      chosen.railDir = 0; // směr (+1 nebo -1) se zamkne hned po prvním krátkém pohybu po obvodu
      chosen.railProgress = 0;
    }
    // u cand.kind === 'resume' ponecháme uložený railDir i railProgress beze změny
    lockedStrokeIdx = cand.strokeIdx;
    return true;
  }

  function acquireGuidedStroke(pt) {
    lockedStrokeIdx = -1;
    pendingCandidates = null;
    pendingOrigin = null;

    // Active Stroke Lock (PAS): jakmile je jeden tah rozdělaný, nejprve ho dokončíme do cíle
    // (žádná 2–3 rozdělaná kolečka najednou; po jeho dokončení jsou zbývající tahy zas 100 % volné!)
    const activePartialIdx = activeStrokes.findIndex((st) => !st.done && st.railDir !== 0 && st.railProgress > 0);
    if (activePartialIdx >= 0) {
      const st = activeStrokes[activePartialIdx];
      const head = getRailHead(st);
      const resumeR = st.isDiacritic ? 34 : 46;
      if (head && Math.hypot(pt.x - head.x, pt.y - head.y) <= resumeR) {
        lockedStrokeIdx = activePartialIdx;
        return true;
      }
      if (head) triggerHintPulse(head.x, head.y);
      return false;
    }

    const candidates = [];
    let nearestHint = null;

    for (let idx = 0; idx < activeStrokes.length; idx++) {
      const st = activeStrokes[idx];
      if (st.done || st.points.length === 0) continue;

      // 1) Tečka nad i / j — jednoduché ťuknutí
      if (st.isDot) {
        const c = st.points[0];
        const d = Math.hypot(pt.x - c.x, pt.y - c.y);
        if (!nearestHint || d < nearestHint.dist) nearestHint = { x: c.x, y: c.y, dist: d };
        if (d <= 26) {
          candidates.push({ strokeIdx: idx, kind: 'dot', score: d - 2, dist: d });
        }
        continue;
      }

      const grabR = st.isDiacritic ? 26 : 38;

      // 2) Už rozdělaný tah — navazujeme přesně od místa, kde dítě zvedlo prst
      if (st.railDir !== 0 && st.railProgress > 0) {
        const head = getRailHead(st);
        const d = Math.hypot(pt.x - head.x, pt.y - head.y);
        if (!nearestHint || d < nearestHint.dist) nearestHint = { x: head.x, y: head.y, dist: d };
        if (d <= grabR + 6) {
          candidates.push({ strokeIdx: idx, kind: 'resume', dir: st.railDir, score: d - 7, dist: d });
        }
        continue;
      }

      // 3) Nezačatý uzavřený kruh (O, Ó, bříško a/b/d/g/p/q, kroužek ů) — vstup v libovolném bodě obvodu
      if (st.isClosed) {
        const ringGrabR = st.isDiacritic ? 22 : 32;
        let minIdx = 0;
        let minD = Infinity;
        for (let i = 0; i < st.points.length; i++) {
          const d = Math.hypot(pt.x - st.points[i].x, pt.y - st.points[i].y);
          if (d < minD) {
            minD = d;
            minIdx = i;
          }
        }
        if (!nearestHint || minD < nearestHint.dist) {
          nearestHint = { x: st.points[minIdx].x, y: st.points[minIdx].y, dist: minD };
        }
        if (minD <= ringGrabR) {
          candidates.push({ strokeIdx: idx, kind: 'closed', pointIdx: minIdx, score: minD + 2, dist: minD });
        }
        continue;
      }

      // 4) Nezačatý otevřený tah — 100 % volnost: lze chytit začátek (dir +1) i konec (dir -1)
      const pStart = st.points[0];
      const pEnd = st.points[st.points.length - 1];
      const dStart = Math.hypot(pt.x - pStart.x, pt.y - pStart.y);
      const dEnd = Math.hypot(pt.x - pEnd.x, pt.y - pEnd.y);

      if (!nearestHint || dStart < nearestHint.dist) nearestHint = { x: pStart.x, y: pStart.y, dist: dStart };
      if (!nearestHint || dEnd < nearestHint.dist) nearestHint = { x: pEnd.x, y: pEnd.y, dist: dEnd };

      if (dStart <= grabR) {
        candidates.push({ strokeIdx: idx, kind: 'open', dir: 1, score: dStart - 1, dist: dStart });
      }
      if (dEnd <= grabR) {
        candidates.push({ strokeIdx: idx, kind: 'open', dir: -1, score: dEnd, dist: dEnd });
      }
    }

    if (candidates.length === 0) {
      if (nearestHint) {
        triggerHintPulse(nearestHint.x, nearestHint.y);
      }
      return false;
    }

    candidates.sort((a, b) => a.score - b.score);
    const best = candidates[0];

    // Tečka nebo jednoznačně nejbližší tah (žádný jiný tah není na stejné křižovatce do +12 px)
    if (best.kind === 'dot') {
      return lockCandidate(best);
    }

    const tied = candidates.filter((c) => c.kind !== 'dot' && (c.score - best.score) <= 12);
    if (tied.length === 1) {
      return lockCandidate(best);
    }

    // Sdílená křižovatka (např. vrchol A, střed Y, rohy E/M/V/W):
    // Počkáme na prvních ~9 px pohybu prstu a zamkneme tah, po kterém dítě skutečně vyrazilo!
    pendingCandidates = tied;
    pendingOrigin = { x: pt.x, y: pt.y };
    return true;
  }

  function resolvePendingJunction(toPt) {
    if (!pendingCandidates || !pendingOrigin) return false;
    const moveX = toPt.x - pendingOrigin.x;
    const moveY = toPt.y - pendingOrigin.y;
    const moveLen = Math.hypot(moveX, moveY);
    if (moveLen < 8) return false;

    let winner = pendingCandidates[0];
    let bestAlign = -2;

    for (let i = 0; i < pendingCandidates.length; i++) {
      const cand = pendingCandidates[i];
      const st = activeStrokes[cand.strokeIdx];
      if (!st || st.points.length < 2) continue;

      let align = -1;
      if (cand.kind === 'closed') {
        // Porovnáme oba směry po obvodu kruhu z bodu pointIdx
        const pts = rotateClosedPoints(st.points, cand.pointIdx);
        const step = Math.min(pts.length - 2, 2);
        const fX = pts[step].x - pts[0].x;
        const fY = pts[step].y - pts[0].y;
        const bX = pts[pts.length - 1 - step].x - pts[0].x;
        const bY = pts[pts.length - 1 - step].y - pts[0].y;
        const fDot = (moveX * fX + moveY * fY) / (moveLen * (Math.hypot(fX, fY) || 1));
        const bDot = (moveX * bX + moveY * bY) / (moveLen * (Math.hypot(bX, bY) || 1));
        align = Math.max(fDot, bDot);
      } else {
        const startStep = cand.kind === 'resume' ? st.railProgress : 0;
        const dir = cand.kind === 'resume' ? st.railDir : cand.dir;
        const n = st.points.length;
        const p0 = dir === -1 ? st.points[n - 1 - startStep] : st.points[startStep];
        const nextStep = Math.min(n - 1, startStep + Math.min(3, n - 1 - startStep));
        const p1 = dir === -1 ? st.points[n - 1 - nextStep] : st.points[nextStep];
        const vx = p1.x - p0.x;
        const vy = p1.y - p0.y;
        const vLen = Math.hypot(vx, vy) || 1;
        align = (moveX * vx + moveY * vy) / (moveLen * vLen);
      }

      if (align > bestAlign) {
        bestAlign = align;
        winner = cand;
      }
    }

    pendingCandidates = null;
    pendingOrigin = null;
    return lockCandidate(winner);
  }

  function advanceGuidedRail(fromPt, toPt) {
    if (waitingLiftAfterDone) return;
    if (lockedStrokeIdx < 0 && pendingCandidates) {
      if (!resolvePendingJunction(toPt)) return;
    }
    if (lockedStrokeIdx < 0) return;
    const st = activeStrokes[lockedStrokeIdx];
    if (!st || st.done) {
      lockedStrokeIdx = -1;
      return;
    }

    const n = st.points.length;
    if (n < 2) {
      finishSingleStroke(st);
      return;
    }

    // U uzavřeného kruhu nejdřív podle prvního pohybu prstu zamkneme směr (+1 vs -1)
    if (st.isClosed && st.railDir === 0) {
      const origin = st.points[0];
      const moveX = toPt.x - origin.x;
      const moveY = toPt.y - origin.y;
      const moveLen = Math.hypot(moveX, moveY);
      const minDetect = st.isDiacritic ? 5 : 9;
      if (moveLen < minDetect) return;

      const fwdIdx = Math.min(n - 2, 2);
      const bwdIdx = Math.max(1, n - 1 - fwdIdx);
      const fwdX = st.points[fwdIdx].x - origin.x;
      const fwdY = st.points[fwdIdx].y - origin.y;
      const bwdX = st.points[bwdIdx].x - origin.x;
      const bwdY = st.points[bwdIdx].y - origin.y;

      const fwdLen = Math.hypot(fwdX, fwdY) || 1;
      const bwdLen = Math.hypot(bwdX, bwdY) || 1;
      const dotFwd = (moveX * fwdX + moveY * fwdY) / (moveLen * fwdLen);
      const dotBwd = (moveX * bwdX + moveY * bwdY) / (moveLen * bwdLen);

      st.railDir = dotFwd >= dotBwd ? 1 : -1;
      st.railProgress = 0;
    }

    if (st.railDir === 0) return;

    // Postupujeme výhradně VPŘED k nejbližšímu bodu pod špičkou prstu (0 px předbíhání, žádné uskakování přes rohy M/N/V/W/Z!)
    const corridorR = st.isDiacritic ? 22 : 38;
    const maxJump = st.isDiacritic ? 2 : 5;
    const cur = st.railProgress;
    const maxStep = Math.min(n - 1, cur + maxJump);

    const curPt = getRailPoint(st, cur);
    const curDist = Math.hypot(toPt.x - curPt.x, toPt.y - curPt.y);

    let bestStep = cur;
    let bestDist = curDist;

    for (let k = cur + 1; k <= maxStep; k++) {
      const targetPt = getRailPoint(st, k);
      const d = Math.hypot(toPt.x - targetPt.x, toPt.y - targetPt.y);
      if (d <= corridorR && d + 0.5 < bestDist) {
        bestDist = d;
        bestStep = k;
      } else if (d > bestDist + 4) {
        // Prošli jsme nejbližší bod na aktuálním rameni — nedíváme se přes ostrý roh na další čáru
        break;
      }
    }

    if (bestStep > cur) {
      st.railProgress = bestStep;
      // Dokončení až po projetí téměř celé kolejnice (u dlouhých tahů docvakne posledních ~10 px)
      const finishMargin = st.isDiacritic ? 1 : (n > 14 ? 2 : 1);
      if (st.railProgress >= Math.max(1, n - 1 - finishMargin)) {
        finishSingleStroke(st);
      }
    }
  }

  /* ---------- Vyhodnocení Úrovně 2 (Volné opisování skutečnou rukou) ---------- */

  function registerFreeSegment(fromPt, toPt) {
    let touchedAnyStroke = false;
    let newlyFinishedStroke = false;

    activeStrokes.forEach((st) => {
      if (st.done) return;
      // Užší poloměry v Úrovni 2, aby tělo písmene nechytalo čárku nad ním
      const r = st.isDiacritic ? 12 : (st.isDot ? 22 : 22);
      const rSq = r * r;
      let strokeHitNow = false;

      for (let i = 0; i < st.points.length; i++) {
        const pt = st.points[i];
        const dSq = distToSegmentSq(pt.x, pt.y, fromPt.x, fromPt.y, toPt.x, toPt.y);
        if (dSq <= rSq) {
          strokeHitNow = true;
          if (!st.freeHits[i]) st.freeHits[i] = true;
        }
      }

      if (strokeHitNow) {
        touchedAnyStroke = true;
        const hitCount = st.freeHits.filter(Boolean).length;
        const needRatio = st.isDot ? 0.50 : (st.isDiacritic ? 0.82 : 0.80);
        if (hitCount / st.points.length >= needRatio) {
          st.done = true;
          st.freeHits.fill(true);
          newlyFinishedStroke = true;
        }
      }
    });

    if (touchedAnyStroke) freeSamplesIn += 1;
    else freeSamplesOut += 1;

    if (newlyFinishedStroke && !activeStrokes.every((s) => s.done)) {
      global.KlidnaAudio.playSoftTap();
    }
  }

  /* ---------- Pokrok & vítězství ---------- */

  function updateProgressAndCheckWin(finalCheck) {
    if (letterDone || activeStrokes.length === 0) return;
    const ts = getTracingState();
    const isGuided = ts.level === 'guided';

    let totalPts = 0;
    let hitPts = 0;
    activeStrokes.forEach((st) => {
      const len = Math.max(1, st.points.length);
      totalPts += len;
      if (st.done) {
        hitPts += len;
      } else if (isGuided) {
        hitPts += st.railDir !== 0 ? Math.min(len, st.railProgress + 1) : 0;
      } else {
        hitPts += st.freeHits.filter(Boolean).length;
      }
    });

    const pct = totalPts > 0 ? Math.min(99, Math.round((hitPts / totalPts) * 100)) : 0;
    const allDone = activeStrokes.every((st) => st.done);

    if (allDone) {
      const totalFree = freeSamplesIn + freeSamplesOut;
      const accuracyOk = isGuided || totalFree === 0 || (freeSamplesIn / totalFree) >= 0.36;
      if (accuracyOk) {
        completeCurrentLetter();
        return;
      }
      if (finalCheck) {
        const fb = document.getElementById('tracing-feedback-msg');
        if (fb) fb.textContent = 'Zkus klidně znovu po světlé čáře písmene.';
      }
    }

    const doneCount = activeStrokes.filter((st) => st.done).length;
    updateProgressUI(pct, doneCount, activeStrokes.length);
  }

  function completeCurrentLetter() {
    if (letterDone) return;
    letterDone = true;
    readyForRepeat = false;
    isDrawing = false;
    lastPt = null;
    lockedStrokeIdx = -1;
    pendingCandidates = null;
    pendingOrigin = null;
    waitingLiftAfterDone = false;
    stopHintPulse();

    const item = getCurrentLetterItem();
    const ts = getTracingState();
    const target = getTargetStars();
    const inRowMode = isRowModeActive() && rowSlots.length > 0;
    let newCount = 1;

    if (inRowMode && activeRowSlotIdx >= 0 && rowSlots[activeRowSlotIdx]) {
      rowSlots[activeRowSlotIdx].done = true;
      rowSlots[activeRowSlotIdx].penColor = ts.penColor || '#3c5a6e';
    }

    if (item) {
      const lifetimeTarget = [1, 2, 3, 5].includes(Number(ts.targetStars)) ? Number(ts.targetStars) : 3;
      const lifetimeNext = Math.min(99, (Number(ts.completedCounts[item.id]) || 0) + 1);
      ts.completedCounts[item.id] = lifetimeNext;
      ts.completedIds = Object.keys(ts.completedCounts).filter((id) => ts.completedCounts[id] >= lifetimeTarget);
      global.KlidnaStorage.save();
      if (typeof global.KlidnaStorage.recordDailyActivity === 'function') {
        global.KlidnaStorage.recordDailyActivity('tracing', 1);
      }

      if (inRowMode) {
        const doneInRow = rowSlots.filter((s) => s.done).length;
        if (missionSession && item.id === missionSession.letterId) {
          missionSession.count = doneInRow;
        }
        newCount = doneInRow;
      } else if (missionSession && item.id === missionSession.letterId) {
        missionSession.count += 1;
        newCount = missionSession.count;
      } else {
        newCount = lifetimeNext;
      }
    }

    const nextRowIdx = inRowMode ? rowSlots.findIndex((s) => !s.done) : -1;
    const isFullComplete = inRowMode ? (nextRowIdx === -1) : (newCount >= target);

    if (inRowMode && isFullComplete) {
      activeRowSlotIdx = -1;
      renderRowLayout();
    }

    updateProgressUI(100, activeStrokes.length, activeStrokes.length);
    renderDisplayCanvas();
    renderAlphabetStrip();
    renderControlsUI();
    renderMasteryHeader();

    const bannerTxt = document.getElementById('tracing-success-text');
    if (item) {
      const icoCheck = global.KlidnaIcons ? global.KlidnaIcons.svg('check') : '';
      const icoTrophy = global.KlidnaIcons ? global.KlidnaIcons.svg('trophy') : '';
      const dotsHtml = buildCueStarsDots(newCount, inRowMode ? rowSlots.length : target);
      if (!isFullComplete) {
        const msg = inRowMode
          ? `${icoCheck} <span>Skvělé! Jdeme na další políčko</span> ${dotsHtml}`
          : `${icoCheck} <span>Skvělé! (${newCount}/${target})</span> ${dotsHtml}`;
        setStatusBannerVisible(true, 'success', msg);
      } else {
        const msg = `${icoTrophy} <span>Hotovo! ${getDisplayChar(item)} zvládnuto</span> ${dotsHtml}`;
        setStatusBannerVisible(true, 'celebrate', msg);
      }
      if (bannerTxt && !bannerTxt.innerHTML) {
        bannerTxt.textContent = `Hotovo (${newCount}/${target})`;
      }
    }

    if (global.KlidnaStarGoal) {
      global.KlidnaStarGoal.playProgressSound(newCount, target);
    } else {
      global.KlidnaAudio.playGentleChime();
    }

    const speechDone = item
      ? new Promise((resolve) => {
        setTimeout(() => {
          if (global.KlidnaRouter.getCurrent() === 'tracing') {
            Promise.resolve(speakLetterAndWord(item)).then(resolve, () => resolve(false));
          } else {
            resolve(false);
          }
        }, 280);
      })
      : Promise.resolve(false);

    let rewardPromise = Promise.resolve(false);
    if (isFullComplete && global.KlidnaReward) {
      const cel = global.KlidnaReward.celebrate({
        playChime: false,
        speak: !missionSession,
        speakDelayMs: 220,
        afterPromise: speechDone,
        shouldStillSpeak: () => global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'tracing'
      });
      if (cel && cel.speechPromise) rewardPromise = cel.speechPromise;
    }

    // Režim „Vedle sebe“: automatický klidný posun na další nedokončené políčko
    if (rowAdvanceTimer) { clearTimeout(rowAdvanceTimer); rowAdvanceTimer = null; }
    if (repeatReadyTimer) clearTimeout(repeatReadyTimer);

    if (inRowMode && !isFullComplete && nextRowIdx >= 0) {
      Promise.race([speechDone, new Promise((r) => setTimeout(r, 2500))]).then(() => {
        rowAdvanceTimer = setTimeout(() => {
          rowAdvanceTimer = null;
          if (global.KlidnaRouter.getCurrent() === 'tracing') {
            selectRowSlot(nextRowIdx);
          }
        }, 260);
      });
    } else if (missionSession && isFullComplete) {
      const cb = missionSession.onComplete;
      const doneSession = missionSession;
      Promise.race([speechDone, new Promise((r) => setTimeout(r, 3200))]).then(() => {
        repeatReadyTimer = setTimeout(() => {
          repeatReadyTimer = null;
          if (missionSession === doneSession && typeof cb === 'function') cb({ count: newCount, target });
        }, 360);
      });
    } else if (!inRowMode && !isFullComplete) {
      // Etapa 5.32: Po krátké radosti písmenko/číslici SAMO ODVYPLNÍME a ukážeme modrou výzvu od puntíku!
      Promise.race([speechDone, new Promise((r) => setTimeout(r, 2600))]).then(() => {
        repeatReadyTimer = setTimeout(() => {
          repeatReadyTimer = null;
          if (letterDone && global.KlidnaRouter.getCurrent() === 'tracing') {
            autoPrepareNextRepeatRound(newCount, target);
          }
        }, 650);
      });
    } else if (!inRowMode) {
      Promise.race([rewardPromise, new Promise((r) => setTimeout(r, 4000))]).then(() => {
        repeatReadyTimer = setTimeout(() => {
          repeatReadyTimer = null;
          if (letterDone && global.KlidnaRouter.getCurrent() === 'tracing') {
            readyForRepeat = true;
            renderDisplayCanvas();
          }
        }, 420);
      });
    }
  }

  /* Etapa 5.32: Plynulé automatické odvyplnění pro další kolo (1/3 -> 2/3), aby nečtoucí dítě hned vidělo prázdnou kolejnici + puntík */
  function autoPrepareNextRepeatRound(doneCount, totalCount) {
    hadPreviousCompletion = true;
    letterDone = false;
    readyForRepeat = false;
    activeStrokes.forEach((st) => {
      st.railDir = 0;
      st.railProgress = 0;
      st.done = false;
      st.freeHits.fill(false);
    });
    freeInkPaths = [];
    currentFreePath = null;
    freeSamplesIn = 0;
    freeSamplesOut = 0;
    lockedStrokeIdx = -1;
    pendingCandidates = null;
    pendingOrigin = null;

    const icoPlay = global.KlidnaIcons ? global.KlidnaIcons.svg('play') : '';
    const rem = Math.max(1, (Number(totalCount) || 3) - (Number(doneCount) || 0));
    const dotsHtml = buildCueStarsDots(doneCount, totalCount);
    setStatusBannerVisible(true, 'action', `${icoPlay} <span>Jedeme znova od puntíku (zbývá ${rem}×)</span> ${dotsHtml}`);
    updateProgressUI(0, 0, activeStrokes.length);
    renderDisplayCanvas();
    if (activeStrokes[0] && activeStrokes[0].points && activeStrokes[0].points[0]) {
      triggerHintPulse(activeStrokes[0].points[0].x, activeStrokes[0].points[0].y);
    }
  }

  /* 2A: Tiché zahájení dalšího cvičného kola přímo dotykem na hotové písmeno */
  function startRepeatRoundFromPoint(pt) {
    const ts = getTracingState();
    const isGuided = ts.level === 'guided';

    // V Úrovni 1 dovolíme tichý restart jen pokud prst chytil platný start některého tahu (vč. opačného konce)
    if (isGuided) {
      let nearAnyStart = false;
      for (let i = 0; i < activeStrokes.length; i++) {
        const st = activeStrokes[i];
        if (!st.points || st.points.length === 0) continue;
        if (st.isDot) {
          if (Math.hypot(pt.x - st.points[0].x, pt.y - st.points[0].y) <= 28) { nearAnyStart = true; break; }
          continue;
        }
        if (st.isClosed) {
          const r = st.isDiacritic ? 24 : 34;
          if (st.points.some((p) => Math.hypot(pt.x - p.x, pt.y - p.y) <= r)) { nearAnyStart = true; break; }
          continue;
        }
        const grabR = st.isDiacritic ? 28 : 40;
        const p0 = st.points[0];
        const p1 = st.points[st.points.length - 1];
        if (Math.hypot(pt.x - p0.x, pt.y - p0.y) <= grabR || Math.hypot(pt.x - p1.x, pt.y - p1.y) <= grabR) {
          nearAnyStart = true;
          break;
        }
      }
      if (!nearAnyStart) {
        if (activeStrokes[0] && activeStrokes[0].points[0]) {
          triggerHintPulse(activeStrokes[0].points[0].x, activeStrokes[0].points[0].y);
        }
        return false;
      }
    }

    // Přepneme tiše do nového kola se zachováním jemného 16% stínu splněného úspěchu
    hadPreviousCompletion = true;
    letterDone = false;
    readyForRepeat = false;
    activeStrokes.forEach((st) => {
      st.railDir = 0;
      st.railProgress = 0;
      st.done = false;
      st.freeHits.fill(false);
    });
    freeInkPaths = [];
    currentFreePath = null;
    freeSamplesIn = 0;
    freeSamplesOut = 0;
    lockedStrokeIdx = -1;
    pendingCandidates = null;
    pendingOrigin = null;

    setStatusBannerVisible(false);
    updateProgressUI(0, 0, activeStrokes.length);
    return true;
  }

  /* ---------- Klidná animace „▶ Ukázat tah“ (Tah 1 → pauza → Tah 2 → …) ---------- */

  function stopDemoAnimation() {
    if (demoRafId) {
      cancelAnimationFrame(demoRafId);
      demoRafId = null;
    }
    demoState = null;
  }

  function playDemoAnimation() {
    stopDemoAnimation();
    if (activeStrokes.length === 0) return;

    const PAUSE_MS = 260;
    const MS_PER_POINT = 32;
    const timeline = [];
    let tCursor = 0;

    activeStrokes.forEach((st, idx) => {
      const dur = Math.max(420, st.points.length * MS_PER_POINT);
      timeline.push({ strokeIdx: idx, start: tCursor, end: tCursor + dur, count: st.points.length });
      tCursor += dur + PAUSE_MS;
    });

    const totalMs = tCursor;
    const t0 = performance.now();

    const tick = (now) => {
      const elapsed = now - t0;
      if (elapsed >= totalMs) {
        stopDemoAnimation();
        renderDisplayCanvas();
        return;
      }

      let activeSeg = timeline[timeline.length - 1];
      for (let i = 0; i < timeline.length; i++) {
        if (elapsed <= timeline[i].end) {
          activeSeg = timeline[i];
          break;
        }
        if (i < timeline.length - 1 && elapsed < timeline[i + 1].start) {
          activeSeg = {
            strokeIdx: timeline[i].strokeIdx,
            start: timeline[i].start,
            end: timeline[i].end,
            count: timeline[i].count,
            holdEnd: true
          };
          break;
        }
      }

      const frac = activeSeg.holdEnd
        ? 1
        : Math.max(0, Math.min(1, (elapsed - activeSeg.start) / Math.max(1, activeSeg.end - activeSeg.start)));
      demoState = {
        strokeIdx: activeSeg.strokeIdx,
        pointIdx: Math.round(frac * Math.max(0, activeSeg.count - 1))
      };
      renderDisplayCanvas();
      demoRafId = requestAnimationFrame(tick);
    };

    demoRafId = requestAnimationFrame(tick);
  }

  /* ---------- Zvýraznění písmene ve slově & zřetelný pomalý hlas ---------- */

  function buildHighlightedWordHtml(item) {
    const { escapeHtml } = global.KlidnaI18n;
    if (!item || !item.word) return '';
    const word = String(item.word);
    const targetLower = String(item.lower || '').toLowerCase();
    const wordLower = word.toLowerCase();
    const idx = targetLower ? wordLower.indexOf(targetLower) : -1;

    if (idx === -1) return escapeHtml(word);
    const before = word.slice(0, idx);
    const match = word.slice(idx, idx + targetLower.length);
    const after = word.slice(idx + targetLower.length);
    return `${escapeHtml(before)}<mark class="word-hl">${escapeHtml(match)}</mark>${escapeHtml(after)}`;
  }

  function speakLetterAndWord(item) {
    if (!item || !global.KlidnaAudio) return Promise.resolve(false);
    if (item.isDigit) {
      const spokenNum = `${item.word || item.upper}.`;
      return global.KlidnaAudio.speak(spokenNum, { kind: 'sentence' });
    }
    const upper = String(item.upper || '').toUpperCase();
    if (typeof global.KlidnaAudio.speakLetter === 'function') {
      return global.KlidnaAudio.speakLetter(upper);
    }
    return global.KlidnaAudio.speak(`${upper}.`, { kind: 'sentence' });
  }

  function selectLetter(id, shouldSpeak) {
    const ts = getTracingState();
    ts.currentId = id;
    if (String(id || '').startsWith('num-')) lastDigitId = id;
    else lastAlphaId = id;
    global.KlidnaStorage.save();
    loadActiveLetter(Boolean(shouldSpeak));
  }

  function stepLetter(delta) {
    const list = getAlphabetList();
    if (list.length === 0) return;
    const cur = getCurrentLetterItem();
    const idx = Math.max(0, list.findIndex((it) => it.id === (cur && cur.id)));
    const nextIdx = (idx + delta + list.length) % list.length;
    selectLetter(list[nextIdx].id, true);
  }

  /* ---------- Režim „2–3 písmenka vedle sebe“ (Single Active Canvas — Etapa 5.2) ---------- */

  function getEffectiveLayoutMode() {
    if (missionSession && missionSession.layoutMode) {
      return missionSession.layoutMode === 'row' ? 'row' : 'single';
    }
    return getTracingState().layoutMode === 'row' ? 'row' : 'single';
  }

  function isRowModeActive() {
    return getEffectiveLayoutMode() === 'row' && getTargetStars() > 1;
  }

  function initRowSlots(charStr, count) {
    const n = Math.max(2, Math.min(5, Number(count) || 3));
    rowSlots = [];
    for (let i = 0; i < n; i++) {
      rowSlots.push({ char: charStr, done: false, penColor: '' });
    }
    activeRowSlotIdx = 0;
  }

  function buildRowSlotSvg(charStr, done, penColor) {
    const api = global.LETTER_STROKES_API;
    const strokes = (api && typeof api.getNormalizedStrokes === 'function')
      ? api.getNormalizedStrokes(charStr)
      : [];
    const col = done ? (penColor || '#3c5a6e') : '#d5dfe5';
    const guides = `
      <line x1="8" y1="20" x2="92" y2="20" stroke="#e4ecef" stroke-width="1" stroke-dasharray="3 3"/>
      <line x1="8" y1="48" x2="92" y2="48" stroke="#e4ecef" stroke-width="1" stroke-dasharray="3 3"/>
      <line x1="8" y1="82" x2="92" y2="82" stroke="#c8d6de" stroke-width="1.3"/>
    `;
    const paths = strokes.map((pts, idx) => {
      if (!Array.isArray(pts) || pts.length === 0) return '';
      if (pts.isDot || pts.length === 1) {
        const [cx, cy] = pts[0];
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.8" fill="${col}"/>`;
      }
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      let out = `<path d="${d}" fill="none" stroke="${col}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (!done && idx === 0) {
        out += `<circle cx="${pts[0][0].toFixed(1)}" cy="${pts[0][1].toFixed(1)}" r="4.6" fill="#4f8058"/>`;
      }
      return out;
    }).join('');
    return `<svg viewBox="0 0 100 100" class="tracing-row-svg" aria-hidden="true">${guides}${paths}</svg>`;
  }

  function renderRowLayout() {
    const wrap = document.getElementById('tracing-canvas-wrap');
    const canvas = document.getElementById('tracing-canvas');
    if (!wrap || !canvas) return;

    if (!isRowModeActive() || rowSlots.length < 2) {
      if (wrap.classList) wrap.classList.remove('is-row-mode');
      if (wrap.dataset) delete wrap.dataset.rowCount;
      if (canvas.classList) canvas.classList.remove('hidden');
      if (typeof wrap.querySelector === 'function' && wrap.querySelector('.tracing-row-slot')) {
        if (canvas.parentNode && typeof canvas.parentNode.removeChild === 'function') {
          canvas.parentNode.removeChild(canvas);
        }
        wrap.innerHTML = '';
        if (typeof wrap.appendChild === 'function') wrap.appendChild(canvas);
      }
      return;
    }

    if (wrap.classList) wrap.classList.add('is-row-mode');
    if (wrap.dataset) wrap.dataset.rowCount = String(rowSlots.length);

    if (typeof document.createElement !== 'function' || typeof wrap.appendChild !== 'function') return;

    if (canvas.parentNode && typeof canvas.parentNode.removeChild === 'function') {
      canvas.parentNode.removeChild(canvas);
    }
    wrap.innerHTML = '';

    let canvasPlaced = false;
    rowSlots.forEach((slot, idx) => {
      const box = document.createElement('div');
      const isAct = (idx === activeRowSlotIdx && !slot.done);
      box.className = `tracing-row-slot${isAct ? ' is-active' : ''}${slot.done ? ' is-done' : ''}${!isAct && !slot.done ? ' is-waiting' : ''}`;

      if (isAct) {
        const badge = document.createElement('span');
        badge.className = 'tracing-row-badge is-active-badge';
        badge.textContent = `${idx + 1}.`;
        box.appendChild(badge);
        if (canvas.classList) canvas.classList.remove('hidden');
        box.appendChild(canvas);
        canvasPlaced = true;
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tracing-row-card-btn';
        if (btn.dataset) btn.dataset.rowSlotIdx = String(idx);
        btn.setAttribute('aria-label', slot.done ? `Políčko ${idx + 1} splněno` : `Začít obtahovat políčko ${idx + 1}`);
        const badgeTxt = slot.done ? '⭐' : String(idx + 1);
        btn.innerHTML = `<span class="tracing-row-badge${slot.done ? ' is-done-badge' : ''}">${badgeTxt}</span>${buildRowSlotSvg(slot.char, slot.done, slot.penColor)}`;
        box.appendChild(btn);
      }
      wrap.appendChild(box);
    });

    if (!canvasPlaced) {
      if (canvas.classList) canvas.classList.add('hidden');
      wrap.appendChild(canvas);
    }
  }

  function selectRowSlot(idx) {
    if (!isRowModeActive() || !rowSlots[idx]) return;
    if (rowAdvanceTimer) { clearTimeout(rowAdvanceTimer); rowAdvanceTimer = null; }
    stopDemoAnimation();

    const allDone = rowSlots.every((s) => s.done);
    if (allDone) {
      rowSlots.forEach((s) => { s.done = false; s.penColor = ''; });
    } else if (rowSlots[idx].done) {
      return;
    }

    activeRowSlotIdx = idx;
    buildStrokesForChar(rowSlots[idx].char);
    setStatusBannerVisible(false);
    const fb = document.getElementById('tracing-feedback-msg');
    if (fb) fb.textContent = '';
    updateProgressUI(0, 0, activeStrokes.length);
    renderMasteryHeader();
    renderRowLayout();
    renderDisplayCanvas();
  }

  function resetCurrentCanvas() {
    const item = getCurrentLetterItem();
    if (!item) return;
    if (rowAdvanceTimer) { clearTimeout(rowAdvanceTimer); rowAdvanceTimer = null; }
    if (isRowModeActive()) {
      const allDone = rowSlots.length > 0 && rowSlots.every((s) => s.done);
      const isCurrentPristine = activeStrokes.every((st) => !st.done && st.railProgress === 0) && freeInkPaths.length === 0;
      if (allDone || isCurrentPristine || activeRowSlotIdx < 0) {
        initRowSlots(getDisplayChar(item), getTargetStars());
      }
      buildStrokesForChar(rowSlots[activeRowSlotIdx].char);
      setStatusBannerVisible(false);
      const fb = document.getElementById('tracing-feedback-msg');
      if (fb) fb.textContent = '';
      updateProgressUI(0, 0, activeStrokes.length);
      renderMasteryHeader();
      renderRowLayout();
      renderDisplayCanvas();
      return;
    }
    buildStrokesForChar(getDisplayChar(item));
    setStatusBannerVisible(false);
    const fb = document.getElementById('tracing-feedback-msg');
    if (fb) fb.textContent = '';
    updateProgressUI(0, 0, activeStrokes.length);
    renderDisplayCanvas();
  }

  function renderMasteryHeader() {
    const item = getCurrentLetterItem();
    if (!item) return;
    const count = isRowModeActive()
      ? rowSlots.filter((s) => s.done).length
      : getLetterStarCount(item.id);
    const target = getTargetStars();

    const starsBox = document.getElementById('tracing-mastery-stars');
    if (starsBox && global.KlidnaStarGoal) {
      starsBox.innerHTML = global.KlidnaStarGoal.renderStarsHtml(count, target, {
        interactive: false,
        compact: true
      });
    }

    const picEl = document.getElementById('tracing-word-pic');
    if (picEl && global.KlidnaStarGoal) {
      picEl.setAttribute('style', global.KlidnaStarGoal.getRevealStyle(count, target));
    }
  }

  function loadActiveLetter(shouldSpeak) {
    const item = getCurrentLetterItem();
    if (!item) return;
    if (rowAdvanceTimer) { clearTimeout(rowAdvanceTimer); rowAdvanceTimer = null; }
    const charStr = getDisplayChar(item);

    if (isRowModeActive()) {
      initRowSlots(charStr, getTargetStars());
    } else {
      rowSlots = [];
      activeRowSlotIdx = 0;
    }

    buildStrokesForChar(charStr);

    const picEl = document.getElementById('tracing-word-pic');
    const titleEl = document.getElementById('tracing-letter-label');
    const wordEl = document.getElementById('tracing-word-label');
    const photoBtn = document.getElementById('btn-tracing-edit-photo');
    const fb = document.getElementById('tracing-feedback-msg');

    if (item.isDigit) {
      prewarmDigitWords();
      if (picEl) picEl.innerHTML = renderDigitQuantityHtml(item.value);
      if (titleEl) titleEl.textContent = item.upper;
      if (wordEl) wordEl.textContent = item.word || '';
      if (photoBtn) photoBtn.classList.add('hidden');
    } else {
      if (picEl && typeof global.getAlphabetWordSvg === 'function') {
        const baseSvg = global.getAlphabetWordSvg(item.id);
        if (global.KlidnaMedia && item.word) {
          picEl.innerHTML = global.KlidnaMedia.renderVisualHtml(global.KlidnaMedia.makeWordKey(item.word), baseSvg);
        } else {
          picEl.innerHTML = baseSvg;
        }
      }
      if (titleEl) titleEl.textContent = `${item.upper} ${item.lower}`;
      if (wordEl) wordEl.innerHTML = buildHighlightedWordHtml(item);
      if (photoBtn) photoBtn.classList.remove('hidden');
    }
    setStatusBannerVisible(false);
    if (fb) fb.textContent = '';

    updateProgressUI(0, 0, activeStrokes.length);
    renderControlsUI();
    renderMasteryHeader();
    renderRowLayout();
    renderDisplayCanvas();
    renderAlphabetStrip();

    if (shouldSpeak) {
      speakLetterAndWord(item);
    }
  }

  /* ---------- Vykreslování ovládacích prvků ---------- */

  function updateProgressUI(pct, doneStrokes, totalStrokes) {
    const bar = document.getElementById('tracing-progress-fill');
    const txt = document.getElementById('tracing-progress-text');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) {
      if (pct >= 100) txt.textContent = '⭐ Hotovo!';
      else if (totalStrokes > 1) txt.textContent = `${doneStrokes}/${totalStrokes} tahů`;
      else txt.textContent = `${pct} %`;
    }
  }

  function renderControlsUI() {
    const ts = getTracingState();
    const list = getAlphabetList();
    const customActive = getCustomActiveLetters();
    const target = getTargetStars();

    document.querySelectorAll('#tracing-level-seg [data-level]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.level === ts.level ? 'true' : 'false');
    });
    document.querySelectorAll('#tracing-filter-seg [data-filter]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.filter === ts.filter ? 'true' : 'false');
    });
    const effLayout = getEffectiveLayoutMode();
    document.querySelectorAll('#tracing-layout-seg [data-trace-layout]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.traceLayout === effLayout ? 'true' : 'false');
    });

    const inDigits = isDigitMode();
    const filterSeg = document.getElementById('tracing-filter-seg');
    const activeBadge = document.getElementById('tracing-active-set-badge');
    if (filterSeg) filterSeg.classList.toggle('hidden', inDigits || Boolean(customActive));
    if (activeBadge) {
      activeBadge.classList.toggle('hidden', inDigits || !customActive);
      if (!inDigits && customActive) {
        activeBadge.textContent = `Aktivních ${list.length} písmen`;
      }
    }

    const effCase = missionSession ? missionSession.letterCase : ts.letterCase;
    document.querySelectorAll('#tracing-case-seg [data-trace-case]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.traceCase === effCase ? 'true' : 'false');
    });
    const caseBtn = document.getElementById('btn-tracing-case');
    if (caseBtn) {
      caseBtn.textContent = effCase === 'digits' ? 'Čísla (0–9)' : (effCase === 'lower' ? 'Malá (a)' : 'Velká (A)');
    }
    const starsEl = document.getElementById('tracing-stars-count');
    if (starsEl) {
      const masteredInList = list.filter((it) => getLetterStarCount(it.id) >= target).length;
      const unitLbl = inDigits ? 'čísel' : 'písmen';
      starsEl.textContent = `Zvládnuto: ${masteredInList} / ${list.length} ${unitLbl}`;
    }

    const penBox = document.getElementById('tracing-pen-colors');
    if (penBox) {
      const customHex = ensureReadablePenColor(ts.customPenColor || '#b85662');
      const curHex = String(ts.penColor || '#3c5a6e').toLowerCase();
      const baseBtns = PEN_COLORS.map((c) => {
        const active = c.hex.toLowerCase() === curHex ? ' is-selected' : '';
        return `<button type="button" class="pen-dot${active}" data-pen-color="${c.hex}" style="background:${c.hex};" aria-label="Barva tužky ${c.label}" title="${c.label}"></button>`;
      }).join('');
      const isCustomActive = customHex === curHex && !PEN_COLORS.some((c) => c.hex.toLowerCase() === curHex);
      const customBtn = `<button type="button" class="pen-dot${isCustomActive ? ' is-selected' : ''}" data-pen-color="${customHex}" style="background:${customHex};" aria-label="Vlastní oblíbená barva" title="Vlastní oblíbená barva"></button>`;
      const palIco = global.KlidnaIcons ? global.KlidnaIcons.svg('palette') : '';
      const pickerBtn = `<label class="pen-picker-btn" title="Vybrat jinou oblíbenou barvu tužky" aria-label="Vybrat vlastní barvu tužky">${palIco}<input type="color" class="pen-picker-input" id="tracing-custom-color-input" value="${customHex}" aria-label="Výběr vlastní barvy"></label>`;
      penBox.innerHTML = `${baseBtns}${customBtn}${pickerBtn}`;
    }
  }

  function renderAlphabetStrip() {
    const strip = document.getElementById('tracing-alphabet-strip');
    if (!strip) return;
    const list = getAlphabetList();
    const ts = getTracingState();
    const cur = getCurrentLetterItem();
    const target = getTargetStars();
    const { escapeHtml } = global.KlidnaI18n;

    strip.innerHTML = list.map((item) => {
      const ch = ts.letterCase === 'lower' ? item.lower : item.upper;
      const isCur = cur && cur.id === item.id;
      const cnt = getLetterStarCount(item.id);
      const isDone = cnt >= target;
      const isPartial = !isDone && cnt > 0;
      const cls = `trace-alpha-btn${isCur ? ' is-active' : ''}${isDone ? ' is-done' : ''}${isPartial ? ' is-partial' : ''}`;
      const badge = isDone
        ? '<span class="trace-done-star" aria-hidden="true">★</span>'
        : (isPartial ? '<span class="trace-done-star is-partial-star" aria-hidden="true">☆</span>' : '');
      return `<button type="button" class="${cls}" data-trace-id="${escapeHtml(item.id)}">${escapeHtml(ch)}${badge}</button>`;
    }).join('');
  }

  /* ---------- Eventy ---------- */

  function bindEvents() {
    const canvas = document.getElementById('tracing-canvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', (ev) => {
        if (ev.button && ev.button !== 0) return;
        ev.preventDefault();
        stopDemoAnimation();

        const pt = getCanvasPoint(ev);
        if (!pt) return;

        if (letterDone) {
          if (!readyForRepeat) return;
          if (!startRepeatRoundFromPoint(pt)) {
            renderDisplayCanvas();
            return;
          }
        } else {
          // Pokud svítila modrá výzva „Jedeme znova od puntíku“, při startu tahu ji tiše přepneme zpět na % průběh
          setStatusBannerVisible(false);
        }

        isDrawing = true;
        waitingLiftAfterDone = false;
        lastPt = pt;

        const ts = getTracingState();
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }

        if (ts.level === 'guided') {
          acquireGuidedStroke(pt);
        } else {
          currentFreePath = [pt];
          freeInkPaths.push(currentFreePath);
          registerFreeSegment(pt, pt);
        }

        updateProgressAndCheckWin(false);
        renderDisplayCanvas();
      });

      canvas.addEventListener('pointermove', (ev) => {
        if (!isDrawing || letterDone) return;
        ev.preventDefault();
        const pt = getCanvasPoint(ev);
        if (!pt || !lastPt) return;

        const dx = pt.x - lastPt.x;
        const dy = pt.y - lastPt.y;
        if (dx * dx + dy * dy < 4) return;

        const ts = getTracingState();
        if (ts.level === 'guided') {
          advanceGuidedRail(lastPt, pt);
        } else {
          if (currentFreePath) currentFreePath.push(pt);
          registerFreeSegment(lastPt, pt);
        }

        lastPt = pt;
        updateProgressAndCheckWin(false);
        renderDisplayCanvas();
      });

      const finishPointer = (ev) => {
        if (!isDrawing) return;
        // Pojistka proti letmému ťuknutí: nepatrný posun (<= 1 krok / ~7 px) nic nezamkne, tah se tiše uvolní
        if (lockedStrokeIdx >= 0 && activeStrokes[lockedStrokeIdx]) {
          const st = activeStrokes[lockedStrokeIdx];
          if (!st.done && st.railProgress <= 1) {
            st.railDir = 0;
            st.railProgress = 0;
          }
        }
        isDrawing = false;
        lastPt = null;
        currentFreePath = null;
        lockedStrokeIdx = -1;
        pendingCandidates = null;
        pendingOrigin = null;
        waitingLiftAfterDone = false;
        try {
          if (ev && ev.pointerId !== undefined) canvas.releasePointerCapture(ev.pointerId);
        } catch (e) { /* ignore */ }
        updateProgressAndCheckWin(true);
        renderDisplayCanvas();
      };

      canvas.addEventListener('pointerup', finishPointer);
      canvas.addEventListener('pointercancel', finishPointer);
    }

    const strip = document.getElementById('tracing-alphabet-strip');
    if (strip) {
      strip.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-trace-id]') : null;
        if (!btn) return;
        selectLetter(btn.dataset.traceId, true);
      });
    }

    const levelSeg = document.getElementById('tracing-level-seg');
    if (levelSeg) {
      levelSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-level]') : null;
        if (!btn) return;
        const ts = getTracingState();
        ts.level = btn.dataset.level === 'free' ? 'free' : 'guided';
        global.KlidnaStorage.save();
        loadActiveLetter(false);
      });
    }

    const filterSeg = document.getElementById('tracing-filter-seg');
    if (filterSeg) {
      filterSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-filter]') : null;
        if (!btn) return;
        const ts = getTracingState();
        ts.filter = btn.dataset.filter === 'basic' ? 'basic' : 'all';
        global.KlidnaStorage.save();
        loadActiveLetter(false);
      });
    }

    const layoutSeg = document.getElementById('tracing-layout-seg');
    if (layoutSeg) {
      layoutSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-trace-layout]') : null;
        if (!btn) return;
        const ts = getTracingState();
        ts.layoutMode = btn.dataset.traceLayout === 'row' ? 'row' : 'single';
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        loadActiveLetter(false);
      });
    }

    const canvasWrap = document.getElementById('tracing-canvas-wrap');
    if (canvasWrap) {
      canvasWrap.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-row-slot-idx]') : null;
        if (!btn) return;
        const idx = Number(btn.dataset.rowSlotIdx);
        if (Number.isInteger(idx)) {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          selectRowSlot(idx);
        }
      });
    }

    const penBox = document.getElementById('tracing-pen-colors');
    if (penBox) {
      penBox.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-pen-color]') : null;
        if (!btn) return;
        const ts = getTracingState();
        ts.penColor = ensureReadablePenColor(btn.dataset.penColor);
        global.KlidnaStorage.save();
        renderControlsUI();
        renderDisplayCanvas();
      });
      penBox.addEventListener('input', (ev) => {
        const inp = ev.target && ev.target.id === 'tracing-custom-color-input' ? ev.target : null;
        if (!inp) return;
        const ts = getTracingState();
        const safe = ensureReadablePenColor(inp.value);
        ts.customPenColor = safe;
        ts.penColor = safe;
        renderDisplayCanvas();
      });
      penBox.addEventListener('change', (ev) => {
        const inp = ev.target && ev.target.id === 'tracing-custom-color-input' ? ev.target : null;
        if (!inp) return;
        const ts = getTracingState();
        const safe = ensureReadablePenColor(inp.value);
        ts.customPenColor = safe;
        ts.penColor = safe;
        global.KlidnaStorage.save();
        renderControlsUI();
        renderDisplayCanvas();
      });
    }

    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    const caseSeg = document.getElementById('tracing-case-seg');
    if (caseSeg) {
      caseSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-trace-case]') : null;
        if (!btn) return;
        const nextCase = ['upper', 'lower', 'digits'].includes(btn.dataset.traceCase) ? btn.dataset.traceCase : 'upper';
        const ts = getTracingState();
        if (ts.letterCase === 'digits' && nextCase !== 'digits') {
          if (String(ts.currentId || '').startsWith('num-')) lastDigitId = ts.currentId;
          ts.currentId = lastAlphaId || 'a';
        } else if (ts.letterCase !== 'digits' && nextCase === 'digits') {
          if (ts.currentId && !String(ts.currentId).startsWith('num-')) lastAlphaId = ts.currentId;
          ts.currentId = lastDigitId || 'num-1';
        }
        ts.letterCase = nextCase;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        loadActiveLetter(false);
      });
    }

    on('btn-tracing-case', () => {
      const ts = getTracingState();
      const nextCase = ts.letterCase === 'upper' ? 'lower' : (ts.letterCase === 'lower' ? 'digits' : 'upper');
      if (ts.letterCase === 'digits' && nextCase !== 'digits') {
        if (String(ts.currentId || '').startsWith('num-')) lastDigitId = ts.currentId;
        ts.currentId = lastAlphaId || 'a';
      } else if (ts.letterCase !== 'digits' && nextCase === 'digits') {
        if (ts.currentId && !String(ts.currentId).startsWith('num-')) lastAlphaId = ts.currentId;
        ts.currentId = lastDigitId || 'num-1';
      }
      ts.letterCase = nextCase;
      global.KlidnaStorage.save();
      loadActiveLetter(false);
    });
    on('btn-tracing-prev', () => stepLetter(-1));
    on('btn-tracing-next', () => stepLetter(1));
    on('btn-tracing-speak', () => speakLetterAndWord(getCurrentLetterItem()));
    on('tracing-word-card', () => speakLetterAndWord(getCurrentLetterItem()));
    on('btn-tracing-edit-photo', () => {
      const item = getCurrentLetterItem();
      if (!item || !item.word || !global.KlidnaCardStudio || !global.KlidnaMedia) return;
      const baseSvg = typeof global.getAlphabetWordSvg === 'function' ? global.getAlphabetWordSvg(item.id) : '';
      global.KlidnaCardStudio.open({
        key: global.KlidnaMedia.makeWordKey(item.word),
        word: item.word,
        fallbackSvg: baseSvg,
        aacRole: 'noun',
        onSaved: () => loadActiveLetter(false)
      });
    });
    on('btn-tracing-demo', () => playDemoAnimation());
    on('btn-tracing-reset', () => {
      global.KlidnaAudio.playSoftTap();
      resetCurrentCanvas();
    });
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('tracing', {
      title: 'Nastavení: Opisování písmenek',
      getTitle: () => (getTracingState().letterCase === 'digits' ? 'Nastavení: Opisování číslic (0–9)' : 'Nastavení: Opisování písmenek'),
      subtitle: 'Zobrazeny jsou jen volby pro aktuální režim.',
      getItems: () => {
        const ts = getTracingState();
        const curLayout = ts.layoutMode === 'row' ? 'row' : 'single';
        const curStars = [1, 2, 3, 5].includes(Number(ts.targetStars)) ? Number(ts.targetStars) : 3;
        const curEndGoal = ts.endGoalCue !== false;
        const curFilter = ts.filter === 'basic' ? 'basic' : 'all';

        return [
          {
            id: 'tracing-layout',
            type: 'segmented',
            label: 'Zobrazení na ploše',
            hint: 'V režimu „Vedle sebe“ vidí dítě všechna opakování najednou jako na pracovním listu.',
            visible: () => Number(getTracingState().targetStars) > 1,
            getValue: () => curLayout,
            options: [
              { value: 'single', label: '1 velké (hvězdičky)' },
              { value: 'row', label: '2–3 vedle sebe' }
            ],
            onChange: (val) => {
              const t = getTracingState();
              t.layoutMode = val === 'row' ? 'row' : 'single';
              global.KlidnaStorage.save();
              loadActiveLetter(false);
            }
          },
          {
            id: 'tracing-target-stars',
            type: 'segmented',
            label: 'Počet opakování do splnění',
            hint: 'Kolikrát má dítě znak obtáhnout, než se dosypou hvězdičky.',
            getValue: () => String(curStars),
            options: [
              { value: '1', label: '1×' },
              { value: '2', label: '2×' },
              { value: '3', label: '3× (doporučeno)' },
              { value: '5', label: '5×' }
            ],
            onChange: (val) => {
              const t = getTracingState();
              t.targetStars = Number(val) || 3;
              global.KlidnaStorage.save();
              loadActiveLetter(false);
            }
          },
          {
            id: 'tracing-end-goal',
            type: 'segmented',
            label: 'Barevný cíl na konci tahu',
            hint: 'Pomáhá dotáhnout tah až na konec — časem ho můžete vypnout (Fading).',
            getValue: () => String(curEndGoal),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const t = getTracingState();
              t.endGoalCue = val === 'true';
              global.KlidnaStorage.save();
              loadActiveLetter(false);
            }
          },
          {
            id: 'tracing-filter',
            type: 'segmented',
            label: 'Rozsah abecedy',
            visible: () => getTracingState().letterCase !== 'digits',
            getValue: () => curFilter,
            options: [
              { value: 'all', label: 'Všechna (42)' },
              { value: 'basic', label: 'Bez háčků (26)' }
            ],
            onChange: (val) => {
              const t = getTracingState();
              t.filter = val === 'basic' ? 'basic' : 'all';
              global.KlidnaStorage.save();
              loadActiveLetter(false);
            }
          },
          {
            id: 'tracing-active-letters',
            type: 'custom',
            visible: () => getTracingState().letterCase !== 'digits',
            render: (sec) => {
              global.KlidnaModuleDrawer.renderActiveLettersWidget(sec, () => loadActiveLetter(false), false);
            }
          },
          {
            id: 'tracing-reset-stars',
            type: 'custom',
            render: (sec, api) => {
              const t = getTracingState();
              const item = getCurrentLetterItem();
              const curCount = item && t.completedCounts ? (t.completedCounts[item.id] || 0) : 0;
              const dispChar = item ? (t.letterCase === 'lower' ? item.lower : item.upper) : '';
              const lbl = document.createElement('div');
              lbl.className = 'drawer-setting-label';
              lbl.textContent = 'Reset hvězdiček (opáčko)';
              sec.appendChild(lbl);

              const row = document.createElement('div');
              row.className = 'action-group';

              const oneBtn = document.createElement('button');
              oneBtn.type = 'button';
              oneBtn.className = 'btn btn-sm';
              oneBtn.disabled = !item || curCount === 0;
              oneBtn.textContent = item ? `Vynulovat „${dispChar}“ (${curCount}×)` : 'Vynulovat aktuální';
              oneBtn.addEventListener('click', () => {
                if (!item || !t.completedCounts) return;
                delete t.completedCounts[item.id];
                if (Array.isArray(t.completedIds)) t.completedIds = t.completedIds.filter((id) => id !== item.id);
                global.KlidnaStorage.save();
                loadActiveLetter(false);
                api.refresh();
              });

              const allBtn = document.createElement('button');
              allBtn.type = 'button';
              allBtn.className = 'btn btn-sm btn-accent';
              allBtn.textContent = 'Vynulovat všechna písmena';
              allBtn.addEventListener('click', () => {
                if (allBtn.dataset.armed !== 'true') {
                  allBtn.dataset.armed = 'true';
                  allBtn.textContent = 'Opravdu vynulovat vše? Klepni znovu';
                  return;
                }
                t.completedCounts = {};
                t.completedIds = [];
                global.KlidnaStorage.save();
                loadActiveLetter(false);
                api.refresh();
              });

              row.appendChild(oneBtn);
              row.appendChild(allBtn);
              sec.appendChild(row);
            }
          }
        ];
      }
    });
  }

  function init() {
    bindEvents();
    registerModuleDrawer();
    if (global.KlidnaMedia && typeof global.KlidnaMedia.onChange === 'function') {
      global.KlidnaMedia.onChange(() => {
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'tracing') {
          loadActiveLetter(false);
        }
      });
    }
    global.KlidnaRouter.register('tracing', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'edit', global.KlidnaI18n.t('modTracingTitle'));
          else titleEl.textContent = global.KlidnaI18n.t('modTracingTitle');
        }
        loadActiveLetter(false);
        if (global.KlidnaNudge) {
          global.KlidnaNudge.arm({
            module: 'tracing',
            getPrompt: () => {
              const it = getCurrentLetterItem();
              if (!it) return 'podívej, čeká tu písmenko';
              return it.isDigit ? `podívej, čeká tu číslo ${it.word}` : `podívej, čeká tu písmenko ${it.upper}`;
            },
            highlightSelector: '#tracing-canvas'
          });
        }
      },
      onLeave: () => {
        stopDemoAnimation();
        stopHintPulse();
        missionSession = null;
        if (rowAdvanceTimer) {
          clearTimeout(rowAdvanceTimer);
          rowAdvanceTimer = null;
        }
        if (repeatReadyTimer) {
          clearTimeout(repeatReadyTimer);
          repeatReadyTimer = null;
        }
      }
    });
  }

  function startSession(opts) {
    const cfg = opts || {};
    const rawTarget = Math.round(Number(cfg.targetStars));
    const target = (Number.isFinite(rawTarget) && rawTarget >= 1 && rawTarget <= 20) ? rawTarget : 3;
    const isNum = String(cfg.letterId || '').startsWith('num-') || cfg.letterCase === 'digits';
    missionSession = {
      letterId: cfg.letterId || (isNum ? 'num-1' : 'a'),
      letterCase: isNum ? 'digits' : (cfg.letterCase === 'lower' ? 'lower' : 'upper'),
      targetStars: target,
      layoutMode: cfg.layoutMode === 'row' ? 'row' : 'single',
      count: 0,
      onComplete: typeof cfg.onComplete === 'function' ? cfg.onComplete : null
    };
    loadActiveLetter(true);
    if (global.KlidnaNudge) {
      global.KlidnaNudge.arm({
        module: 'tracing',
        getPrompt: () => {
          const it = getCurrentLetterItem();
          if (!it) return 'čeká tu písmenko';
          return it.isDigit ? `čeká tu číslo ${it.word}` : `čeká tu písmenko ${it.upper}`;
        },
        highlightSelector: '#tracing-canvas'
      });
    }
  }

  function endSession() {
    missionSession = null;
    if (rowAdvanceTimer) {
      clearTimeout(rowAdvanceTimer);
      rowAdvanceTimer = null;
    }
    if (repeatReadyTimer) {
      clearTimeout(repeatReadyTimer);
      repeatReadyTimer = null;
    }
  }

  global.KlidnaTracingModule = {
    init,
    loadActiveLetter,
    startSession,
    endSession,
    selectRowSlot,
    autoPrepareNextRepeatRound,
    getRowSlots: () => rowSlots.map((s) => ({ ...s })),
    isRowModeActive
  };
})(window);
