/* ==========================================================================
   JÁDRO: Sdílený kolejnicový motor pro obtahování znaků (Etapa 5.10)
   - Znovupoužitelná instance nad libovolným <canvas> (Matematika, budoucí Etapa 6)
   - Smart Rail Locking: 100 % volný směr i pořadí tahů, křižovatky s 8px
     odloženým určením směru, otáčení uzavřených smyček (0, 8, O), zvednutí
     prstu uprostřed tahu nic nesmaže, neprůhledná šablona bez tmavých přesahů.
   ========================================================================== */

(function (global) {
  'use strict';

  function create(canvasEl, options) {
    const cfg = options || {};
    const canvasW = Number(cfg.width) || (canvasEl && canvasEl.width) || 300;
    const canvasH = Number(cfg.height) || (canvasEl && canvasEl.height) || 220;
    let penColor = cfg.penColor || '#3c5a6e';
    let endGoalCue = cfg.endGoalCue !== false;
    const showLines = cfg.showLines !== false;
    const strokesProvider = typeof cfg.strokesProvider === 'function' ? cfg.strokesProvider : null;
    let customStrokesOverride = Array.isArray(cfg.customStrokes) ? cfg.customStrokes : null;
    let currentChar = String(cfg.char || '0');

    let activeStrokes = [];
    let isDrawing = false;
    let lastPt = null;
    let lockedStrokeIdx = -1;
    let pendingCandidates = null;
    let pendingOrigin = null;
    let waitingLiftAfterDone = false;
    let charDone = false;
    let destroyed = false;

    let hintPulse = null;
    let hintPulseRaf = null;
    let demoRafId = null;
    let demoState = null;

    const scaleRatio = Math.min(canvasW / 460, canvasH / 340);
    const guideStrokeW = Math.max(18, Math.round(28 * scaleRatio));
    const inkStrokeW = Math.max(16, Math.round(24 * scaleRatio));
    const grabDist = Math.max(38, Math.round(54 * scaleRatio));
    const bodyGrabDist = Math.max(32, Math.round(44 * scaleRatio));
    const corridorDist = Math.max(46, Math.round(62 * scaleRatio));
    const riderRadius = Math.max(10, Math.round(14 * scaleRatio));

    function getRailPoint(st, stepIdx) {
      const n = st.points.length;
      if (n === 0) return null;
      const clamped = Math.max(0, Math.min(n - 1, stepIdx));
      return st.railDir === -1 ? st.points[n - 1 - clamped] : st.points[clamped];
    }

    function getRailHead(st) {
      return getRailPoint(st, st.railProgress);
    }

    function getRailTracedSlice(st) {
      const n = st.points.length;
      if (n === 0 || st.railDir === 0) return [];
      const endStep = Math.min(n - 1, st.railProgress);
      if (st.railDir === 1) return st.points.slice(0, endStep + 1);
      return st.points.slice(n - 1 - endStep).reverse();
    }

    function getRailRemainingSlice(st) {
      const n = st.points.length;
      if (n === 0 || st.railDir === 0) return st.points;
      const startStep = Math.min(n - 1, st.railProgress);
      if (st.railDir === 1) return st.points.slice(startStep);
      return st.points.slice(0, n - startStep).reverse();
    }

    function rotateClosedPoints(pts, startIdx) {
      if (!pts || pts.length < 4) return pts;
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

    function stopHintPulse() {
      if (hintPulseRaf) {
        cancelAnimationFrame(hintPulseRaf);
        hintPulseRaf = null;
      }
      hintPulse = null;
    }

    function stopDemo() {
      if (demoRafId) {
        cancelAnimationFrame(demoRafId);
        demoRafId = null;
      }
      demoState = null;
    }

    function triggerHintPulse(x, y) {
      stopHintPulse();
      if (typeof requestAnimationFrame !== 'function') return;
      hintPulse = { x, y, started: (typeof performance !== 'undefined' ? performance.now() : Date.now()), duration: 500 };
      const step = (now) => {
        if (destroyed || !hintPulse || now - hintPulse.started >= hintPulse.duration) {
          hintPulse = null;
          hintPulseRaf = null;
          render();
          return;
        }
        render();
        hintPulseRaf = requestAnimationFrame(step);
      };
      hintPulseRaf = requestAnimationFrame(step);
    }

    function buildStrokes(charStr, overrideStrokes) {
      currentChar = String(charStr || '0');
      if (Array.isArray(overrideStrokes)) {
        customStrokesOverride = overrideStrokes;
      } else if (overrideStrokes === null) {
        customStrokesOverride = null;
      }
      let raw = [];
      if (Array.isArray(customStrokesOverride) && customStrokesOverride.length > 0) {
        raw = customStrokesOverride;
      } else if (strokesProvider) {
        raw = strokesProvider(currentChar, canvasW, canvasH) || [];
      } else {
        const api = global.LETTER_STROKES_API;
        raw = (api && typeof api.getLetterStrokes === 'function')
          ? api.getLetterStrokes(currentChar, canvasW, canvasH)
          : [];
      }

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
        const isDot = Boolean(pts.isDot) || span <= 16;
        const endDist = pts.length > 3
          ? Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y)
          : 999;
        const isClosed = !isDot && pts.length >= 8 && endDist < 16;

        return {
          points: pts,
          pathLen,
          isDot,
          isClosed,
          railDir: 0,
          railProgress: 0,
          done: false
        };
      });

      isDrawing = false;
      lastPt = null;
      lockedStrokeIdx = -1;
      pendingCandidates = null;
      pendingOrigin = null;
      waitingLiftAfterDone = false;
      charDone = false;
      stopHintPulse();
      stopDemo();
      render();
      notifyProgress();
    }

    function drawPolyline(ctx, pts) {
      if (!pts || pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.5, pts[0].y + 0.5);
      } else {
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }

    function drawRiderDot(ctx, pt, fillColor, radius, auraColor) {
      if (!pt) return;
      const riderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
        ? global.KlidnaIcons.getActiveRiderId()
        : 'dot';
      const isIllustrated = riderId !== 'dot';
      const r = isIllustrated ? (radius + 3) : radius;

      ctx.save();
      if (auraColor) {
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isIllustrated ? '#ffffff' : fillColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isIllustrated ? fillColor : '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      if (isIllustrated && global.KlidnaIcons && typeof global.KlidnaIcons.drawRiderGlyph === 'function') {
        global.KlidnaIcons.drawRiderGlyph(ctx, pt.x, pt.y, r, riderId);
      }
      ctx.restore();
    }

    function render() {
      if (!canvasEl || typeof canvasEl.getContext !== 'function') return;
      const ctx = canvasEl.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.fillStyle = '#fcfbfa';
      ctx.fillRect(0, 0, canvasW, canvasH);

      if (showLines) {
        // Jemné školní linky sešitu (horní 20 %, základní 82 %)
        const boxSize = Math.min(canvasW - 52, canvasH - 22);
        const padY = (canvasH - boxSize) / 2;
        const yTop = padY + 0.20 * boxSize;
        const yBase = padY + 0.82 * boxSize;
        ctx.save();
        ctx.strokeStyle = '#e7edf1';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(18, yTop);
        ctx.lineTo(canvasW - 18, yTop);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#d3dfe7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(18, yBase);
        ctx.lineTo(canvasW - 18, yBase);
        ctx.stroke();
        ctx.restore();
      }

      // 1) Neprůhledná šablona všech tahů (žádné tmavé překryvy!)
      ctx.save();
      ctx.strokeStyle = '#e4eaee';
      ctx.lineWidth = guideStrokeW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      activeStrokes.forEach((st) => drawPolyline(ctx, st.points));
      ctx.restore();

      // 2) Jemná tečkovaná středová vodící linka
      ctx.save();
      ctx.strokeStyle = '#bccad3';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.setLineDash([4, 8]);
      activeStrokes.forEach((st) => {
        if (!st.done) drawPolyline(ctx, getRailRemainingSlice(st));
      });
      ctx.restore();

      // 3) Zeigarnik jemný 8% náběh na nezačatém tahu (přátelské pozvání prstu)
      activeStrokes.forEach((st) => {
        if (st.done || st.railDir !== 0 || st.isDot || st.points.length < 8) return;
        const nPts = Math.max(2, Math.min(4, Math.floor(st.points.length * 0.08)));
        ctx.save();
        ctx.strokeStyle = penColor;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = inkStrokeW;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        drawPolyline(ctx, st.points.slice(0, nPts));
        ctx.restore();
      });

      // 4) Hotové tahy a rozpracovaný inkoust
      ctx.save();
      ctx.strokeStyle = penColor;
      ctx.lineWidth = inkStrokeW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      activeStrokes.forEach((st) => {
        if (st.done) {
          drawPolyline(ctx, st.points);
        } else if (st.railDir !== 0) {
          drawPolyline(ctx, getRailTracedSlice(st));
        }
      });
      ctx.restore();

      // 5) Jezdec a cílová kotva na konci rozdělaného tahu (vždy max. 1 aktivní tah na obrazovce)
      const hasPartial = activeStrokes.some((s) => !s.done && s.railDir !== 0 && s.railProgress > 0);
      const firstOpenIdx = activeStrokes.findIndex((s) => !s.done);
      activeStrokes.forEach((st, idx) => {
        if (st.done) return;
        if (st.railDir !== 0) {
          const head = getRailHead(st);
          const endPt = getRailPoint(st, st.points.length - 1);
          if (endGoalCue && !st.isClosed && endPt) {
            ctx.save();
            ctx.strokeStyle = '#c9884c';
            ctx.lineWidth = 3;
            ctx.fillStyle = '#fff5ea';
            ctx.beginPath();
            ctx.arc(endPt.x, endPt.y, riderRadius - 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          drawRiderDot(ctx, head, '#4e7a5d', riderRadius, 'rgba(78, 122, 93, 0.20)');
        } else if (!hasPartial && idx === firstOpenIdx && st.points.length > 0) {
          drawRiderDot(ctx, st.points[0], '#4e7a5d', riderRadius, 'rgba(78, 122, 93, 0.18)');
        }
      });

      // 6) Jemný pulz startu při klepnutí mimo tah
      if (hintPulse) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const t = Math.min(1, (now - hintPulse.started) / hintPulse.duration);
        ctx.save();
        ctx.strokeStyle = '#4e7a5d';
        ctx.globalAlpha = Math.max(0, 0.65 * (1 - t));
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(hintPulse.x, hintPulse.y, riderRadius + t * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7) Demo animace (Ukázat tah)
      if (demoState && activeStrokes[demoState.strokeIdx]) {
        const st = activeStrokes[demoState.strokeIdx];
        const pt = st.points[Math.min(st.points.length - 1, Math.floor(demoState.pointIdx))];
        if (pt) drawRiderDot(ctx, pt, '#c9884c', riderRadius + 1, 'rgba(201, 136, 76, 0.24)');
      }
    }

    function notifyProgress() {
      const total = activeStrokes.length || 1;
      let sum = 0;
      let doneCount = 0;
      activeStrokes.forEach((st) => {
        if (st.done) {
          sum += 1;
          doneCount += 1;
        } else if (st.railDir !== 0 && st.points.length > 1) {
          sum += Math.min(1, st.railProgress / (st.points.length - 1));
        }
      });
      const pct = Math.min(100, Math.round((sum / total) * 100));
      if (typeof cfg.onProgress === 'function') cfg.onProgress(pct, doneCount, total);

      if (!charDone && activeStrokes.length > 0 && doneCount === activeStrokes.length) {
        charDone = true;
        isDrawing = false;
        lockedStrokeIdx = -1;
        render();
        if (typeof cfg.onComplete === 'function') cfg.onComplete();
      }
    }

    function markStrokeDone(st) {
      st.done = true;
      st.railProgress = Math.max(0, st.points.length - 1);
      if (st.railDir === 0) st.railDir = 1;
      waitingLiftAfterDone = true;
      lockedStrokeIdx = -1;
      if (typeof cfg.onStrokeDone === 'function') cfg.onStrokeDone();
    }

    function acquireStroke(pt) {
      if (charDone) return;

      // 1) Active Stroke Lock (PAS): pokud už je jeden tah rozdělaný, nejprve ho dokončíme do cíle
      const activePartialIdx = activeStrokes.findIndex((st) => !st.done && st.railDir !== 0 && st.railProgress > 0);
      if (activePartialIdx >= 0) {
        const st = activeStrokes[activePartialIdx];
        const head = getRailHead(st);
        if (head && Math.hypot(pt.x - head.x, pt.y - head.y) <= grabDist + 6) {
          lockedStrokeIdx = activePartialIdx;
          return;
        }
        if (head) triggerHintPulse(head.x, head.y);
        return;
      }

      // 2) Kandidáti ze startu / konce / uzavřené smyčky nezačatých tahů
      const cands = [];
      for (let i = 0; i < activeStrokes.length; i++) {
        const st = activeStrokes[i];
        if (st.done || st.railDir !== 0 || st.points.length === 0) continue;
        if (st.isDot) {
          const d = Math.hypot(pt.x - st.points[0].x, pt.y - st.points[0].y);
          if (d <= grabDist) {
            markStrokeDone(st);
            return;
          }
          continue;
        }
        if (st.isClosed) {
          let bestIdx = 0;
          let bestD = Infinity;
          for (let k = 0; k < st.points.length; k++) {
            const d = Math.hypot(pt.x - st.points[k].x, pt.y - st.points[k].y);
            if (d < bestD) { bestD = d; bestIdx = k; }
          }
          if (bestD <= bodyGrabDist) {
            cands.push({ idx: i, dir: 0, dist: bestD, closedStartIdx: bestIdx });
          }
          continue;
        }
        const dStart = Math.hypot(pt.x - st.points[0].x, pt.y - st.points[0].y);
        const dEnd = Math.hypot(pt.x - st.points[st.points.length - 1].x, pt.y - st.points[st.points.length - 1].y);
        if (dStart <= grabDist) cands.push({ idx: i, dir: 1, dist: dStart });
        if (dEnd <= grabDist) cands.push({ idx: i, dir: -1, dist: dEnd });
      }

      if (cands.length === 0) {
        const firstOpen = activeStrokes.find((s) => !s.done && s.points.length > 0);
        if (firstOpen) {
          const hintPt = firstOpen.railDir !== 0 ? getRailHead(firstOpen) : firstOpen.points[0];
          if (hintPt) triggerHintPulse(hintPt.x, hintPt.y);
        }
        return;
      }

      cands.sort((a, b) => a.dist - b.dist);
      const closest = cands[0];
      const nearShared = cands.filter((c) => c.dist <= closest.dist + 18);

      if (nearShared.length > 1 || closest.closedStartIdx !== undefined) {
        pendingCandidates = nearShared;
        pendingOrigin = { x: pt.x, y: pt.y };
        return;
      }

      const st = activeStrokes[closest.idx];
      st.railDir = closest.dir;
      st.railProgress = 0;
      lockedStrokeIdx = closest.idx;
    }

    function resolvePendingCandidates(pt) {
      if (!pendingCandidates || !pendingOrigin) return false;
      const dx = pt.x - pendingOrigin.x;
      const dy = pt.y - pendingOrigin.y;
      const moveLen = Math.hypot(dx, dy);
      if (moveLen < 7) return false;

      const ux = dx / moveLen;
      const uy = dy / moveLen;
      let best = null;
      let bestScore = -Infinity;

      pendingCandidates.forEach((cand) => {
        const st = activeStrokes[cand.idx];
        if (!st || st.done) return;

        if (cand.closedStartIdx !== undefined) {
          const rot = rotateClosedPoints(st.points, cand.closedStartIdx);
          const aheadFwd = rot[Math.min(rot.length - 1, 3)];
          const aheadRev = rot[Math.max(0, rot.length - 4)];
          const fLen = Math.hypot(aheadFwd.x - rot[0].x, aheadFwd.y - rot[0].y) || 1;
          const rLen = Math.hypot(aheadRev.x - rot[0].x, aheadRev.y - rot[0].y) || 1;
          const dotF = ((aheadFwd.x - rot[0].x) / fLen) * ux + ((aheadFwd.y - rot[0].y) / fLen) * uy;
          const dotR = ((aheadRev.x - rot[0].x) / rLen) * ux + ((aheadRev.y - rot[0].y) / rLen) * uy;
          const chosenDir = dotF >= dotR ? 1 : -1;
          const score = Math.max(dotF, dotR);
          if (score > bestScore) {
            bestScore = score;
            best = { idx: cand.idx, dir: chosenDir, rotatedPts: rot };
          }
          return;
        }

        const n = st.points.length;
        const p0 = cand.dir === 1 ? st.points[0] : st.points[n - 1];
        const p1 = cand.dir === 1 ? st.points[Math.min(n - 1, 4)] : st.points[Math.max(0, n - 5)];
        const vLen = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
        const score = ((p1.x - p0.x) / vLen) * ux + ((p1.y - p0.y) / vLen) * uy;
        if (score > bestScore) {
          bestScore = score;
          best = { idx: cand.idx, dir: cand.dir };
        }
      });

      pendingCandidates = null;
      pendingOrigin = null;
      if (!best) return false;

      const st = activeStrokes[best.idx];
      if (best.rotatedPts) st.points = best.rotatedPts;
      st.railDir = best.dir;
      st.railProgress = 0;
      lockedStrokeIdx = best.idx;
      return true;
    }

    function advanceRail(fromPt, toPt) {
      if (waitingLiftAfterDone || charDone) return;
      if (pendingCandidates) {
        if (!resolvePendingCandidates(toPt)) return;
      }
      if (lockedStrokeIdx < 0 || !activeStrokes[lockedStrokeIdx]) return;

      const st = activeStrokes[lockedStrokeIdx];
      if (st.done || st.railDir === 0) return;

      const n = st.points.length;
      const cur = st.railProgress;
      const maxLook = Math.min(n - 1, cur + 5);
      const curPt = getRailPoint(st, cur);
      const curDist = curPt ? Math.hypot(toPt.x - curPt.x, toPt.y - curPt.y) : Infinity;

      let bestStep = cur;
      let bestDist = curDist;

      for (let step = cur + 1; step <= maxLook; step++) {
        const rp = getRailPoint(st, step);
        const d = Math.hypot(toPt.x - rp.x, toPt.y - rp.y);
        if (d <= corridorDist && d + 0.5 < bestDist) {
          bestDist = d;
          bestStep = step;
        } else if (d > bestDist + 4) {
          break;
        }
      }

      if (bestStep > cur) {
        st.railProgress = bestStep;
        if (st.railProgress >= n - 2) {
          markStrokeDone(st);
        }
      }
    }

    function getCanvasPoint(ev) {
      if (!canvasEl || typeof canvasEl.getBoundingClientRect !== 'function') return null;
      const rect = canvasEl.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: ((ev.clientX - rect.left) / rect.width) * canvasW,
        y: ((ev.clientY - rect.top) / rect.height) * canvasH
      };
    }

    function onPointerDown(ev) {
      if (destroyed || charDone) return;
      if (ev.button && ev.button !== 0) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      stopDemo();
      const pt = getCanvasPoint(ev);
      if (!pt) return;
      isDrawing = true;
      waitingLiftAfterDone = false;
      lastPt = pt;
      try { if (typeof canvasEl.setPointerCapture === 'function') canvasEl.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
      acquireStroke(pt);
      notifyProgress();
      render();
    }

    function onPointerMove(ev) {
      if (destroyed || !isDrawing || charDone) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      const pt = getCanvasPoint(ev);
      if (!pt || !lastPt) return;
      const dx = pt.x - lastPt.x;
      const dy = pt.y - lastPt.y;
      if (dx * dx + dy * dy < 4) return;
      advanceRail(lastPt, pt);
      lastPt = pt;
      notifyProgress();
      render();
    }

    function onPointerUp(ev) {
      if (destroyed || !isDrawing) return;
      // Pojistka proti letmému ťuknutí: nepatrný posun (<= 1 krok) nic nezamkne
      if (lockedStrokeIdx >= 0 && activeStrokes[lockedStrokeIdx]) {
        const st = activeStrokes[lockedStrokeIdx];
        if (!st.done && st.railProgress <= 1) {
          st.railDir = 0;
          st.railProgress = 0;
        }
      }
      isDrawing = false;
      lastPt = null;
      lockedStrokeIdx = -1;
      pendingCandidates = null;
      pendingOrigin = null;
      waitingLiftAfterDone = false;
      try {
        if (ev && ev.pointerId !== undefined && typeof canvasEl.releasePointerCapture === 'function') {
          canvasEl.releasePointerCapture(ev.pointerId);
        }
      } catch (_e) { /* ignore */ }
      notifyProgress();
      render();
    }

    function playDemo() {
      if (destroyed || activeStrokes.length === 0) return;
      stopDemo();
      if (typeof requestAnimationFrame !== 'function') return;
      const startStroke = Math.max(0, activeStrokes.findIndex((s) => !s.done));
      demoState = { strokeIdx: startStroke, pointIdx: 0 };
      const tick = () => {
        if (destroyed || !demoState) return;
        const st = activeStrokes[demoState.strokeIdx];
        if (!st) {
          stopDemo();
          render();
          return;
        }
        demoState.pointIdx += 0.55;
        if (demoState.pointIdx >= st.points.length) {
          let nextIdx = demoState.strokeIdx + 1;
          while (nextIdx < activeStrokes.length && activeStrokes[nextIdx].done) nextIdx++;
          if (nextIdx >= activeStrokes.length) {
            stopDemo();
            render();
            return;
          }
          demoState = { strokeIdx: nextIdx, pointIdx: 0 };
        }
        render();
        demoRafId = requestAnimationFrame(tick);
      };
      demoRafId = requestAnimationFrame(tick);
    }

    function simulateComplete(reverse) {
      for (let s = 0; s < activeStrokes.length; s++) {
        const st = activeStrokes[s];
        if (st.done) continue;
        const pts = reverse ? st.points.slice().reverse() : st.points.slice();
        if (pts.length === 0) continue;
        isDrawing = true;
        waitingLiftAfterDone = false;
        lastPt = pts[0];
        acquireStroke(pts[0]);
        for (let k = 1; k < pts.length; k++) {
          advanceRail(lastPt, pts[k]);
          lastPt = pts[k];
          if (st.done) break;
        }
        isDrawing = false;
        lockedStrokeIdx = -1;
        pendingCandidates = null;
        pendingOrigin = null;
        waitingLiftAfterDone = false;
        notifyProgress();
      }
      render();
      return charDone;
    }

    function destroy() {
      destroyed = true;
      stopDemo();
      stopHintPulse();
      if (canvasEl && typeof canvasEl.removeEventListener === 'function') {
        canvasEl.removeEventListener('pointerdown', onPointerDown);
        canvasEl.removeEventListener('pointermove', onPointerMove);
        canvasEl.removeEventListener('pointerup', onPointerUp);
        canvasEl.removeEventListener('pointercancel', onPointerUp);
      }
    }

    if (canvasEl && typeof canvasEl.addEventListener === 'function') {
      canvasEl.width = canvasW;
      canvasEl.height = canvasH;
      canvasEl.addEventListener('pointerdown', onPointerDown);
      canvasEl.addEventListener('pointermove', onPointerMove);
      canvasEl.addEventListener('pointerup', onPointerUp);
      canvasEl.addEventListener('pointercancel', onPointerUp);
    }

    buildStrokes(currentChar);

    return {
      setChar: (ch) => buildStrokes(ch, null),
      setCustomStrokes: (id, strokes) => buildStrokes(id, strokes),
      setPenColor: (hex) => { penColor = hex || '#3c5a6e'; render(); },
      setEndGoalCue: (on) => { endGoalCue = Boolean(on); render(); },
      redraw: () => render(),
      reset: () => buildStrokes(currentChar),
      playDemo,
      stopDemo,
      isDone: () => charDone,
      getChar: () => currentChar,
      getStrokeCount: () => activeStrokes.length,
      simulateComplete,
      destroy
    };
  }

  global.KlidnaRailCanvas = { create };
})(window);
