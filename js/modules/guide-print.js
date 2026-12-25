/* ==========================================================================
   MODUL: 🧭 Průvodce první pomoci pro rodiče & 🖨 A4 Tiskové studio (Etapa 5)
   - Správa 3 záložek Rodičovské zóny (Nastavení & Plán | Průvodce | A4 Tisk)
   - 15s „Karty porozumění“ + vypínatelný „💡 Tip dne“ + tiché 💡 vysvětlivky
   - A4 Tiskové studio (4 šablony s živým náhledem + 100 % offline window.print):
     1) ✂️ Suchozipové AAK kartičky A4 (vč. fotek z CardStudia & Můstku)
     2) ✏️ Pracovní list písmenka A4 (generovaný přímo z 84 tahů TRACING_SHAPES)
     3) 📅 Týdenní rozvrh Po–Ne na lednici & aktuální Denní plán úkolů A4
     4) 👵 1 list A4 pro babičku / školku / asistenta
   ========================================================================== */

(function (global) {
  'use strict';

  let activeParentTab = 'settings'; // 'settings' | 'guide' | 'print'
  let activeGuideCat = 'start';
  let tipIndex = 0;

  const printOpts = {
    template: 'aac',      // 'aac' | 'letter' | 'schedule' | 'grandma'
    aacSource: 'start6',  // 'start6' | 'core12' | 'needs' | 'pairs' | 'Moje karty' | název složky
    aacSize: 'lg',        // 'lg' (6×6 cm) | 'md' (4,5×4,5 cm)
    aacRoleColors: true,
    aacCutMarks: true,
    aacPickerOpen: false,
    aacSelectedKeys: null,// null = tiskne vše v sadě | Set<string> = jen ručně vybrané karty
    letterId: 'a',
    letterCase: 'both',   // 'both' | 'upper' | 'lower'
    scheduleMode: 'week'  // 'week' | 'mission'
  };

  function esc(str) {
    if (global.KlidnaI18n && typeof global.KlidnaI18n.escapeHtml === 'function') {
      return global.KlidnaI18n.escapeHtml(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getRoleColors(role) {
    const roles = global.AAC_ROLES || {};
    const r = roles[role];
    if (r) {
      return {
        border: r.borderColor || '#3c5a6e',
        bg: r.bgTint || '#ffffff'
      };
    }
    return { border: '#3c5a6e', bg: '#ffffff' };
  }

  /* ==========================================================================
     1. ZÁLOŽKY RODIČOVSKÉ ZÓNY + TIP DNE + TICHÉ 💡 VYSVĚTLIVKY
     ========================================================================== */

  function syncParentTipsVisibility() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const enabled = !(st && st.showParentTips === false);
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.toggle('hide-parent-tips', !enabled);
    }
    document.querySelectorAll('#seg-parent-tips [data-parent-tips]').forEach((b) => {
      b.setAttribute('aria-pressed', String(enabled) === b.dataset.parentTips ? 'true' : 'false');
    });
  }

  function renderTipOfDay() {
    const box = document.getElementById('parent-tip-of-day');
    const data = global.PARENT_GUIDE_DATA;
    if (!box || !data || !Array.isArray(data.CARDS) || data.CARDS.length === 0) return;

    const card = data.CARDS[tipIndex % data.CARDS.length];
    const bulbIco = global.KlidnaIcons ? global.KlidnaIcons.svg('bulb') : '';
    const compIco = global.KlidnaIcons ? global.KlidnaIcons.svg('compass') : '';
    const resetIco = global.KlidnaIcons ? global.KlidnaIcons.svg('reset') : '';
    const closeIco = global.KlidnaIcons ? global.KlidnaIcons.svg('close') : '×';
    box.innerHTML = `
      <div class="parent-tip-body">
        <strong>${bulbIco} Tip dne — ${esc(card.title)}:</strong> ${esc(card.why)}
      </div>
      <div class="action-group">
        <button type="button" class="btn btn-sm" data-tip-action="next">${resetIco}<span class="ui-btn-lbl">Další tip</span></button>
        <button type="button" class="btn btn-sm btn-sage" data-tip-action="open-guide">${compIco}<span class="ui-btn-lbl">Celý průvodce</span></button>
        <button type="button" class="btn btn-sm" data-tip-action="hide" title="Skrýt tipy a vysvětlivky pro rodiče" aria-label="Skrýt tipy">${closeIco}</button>
      </div>
    `;
  }

  function setParentTab(tabId) {
    const valid = ['settings', 'guide', 'print'];
    activeParentTab = valid.includes(tabId) ? tabId : 'settings';

    document.querySelectorAll('#parent-tabs-bar [data-parent-tab]').forEach((btn) => {
      const active = btn.dataset.parentTab === activeParentTab;
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const pSettings = document.getElementById('parent-panel-settings');
    const pGuide = document.getElementById('parent-panel-guide');
    const pPrint = document.getElementById('parent-panel-print');
    if (pSettings) pSettings.classList.toggle('hidden', activeParentTab !== 'settings');
    if (pGuide) pGuide.classList.toggle('hidden', activeParentTab !== 'guide');
    if (pPrint) pPrint.classList.toggle('hidden', activeParentTab !== 'print');

    if (activeParentTab === 'guide') renderGuideView();
    if (activeParentTab === 'print') renderPrintStudio();
  }

  function openPrintPreset(preset) {
    if (preset === 'aac-start') {
      printOpts.template = 'aac';
      printOpts.aacSource = 'start6';
    } else if (preset === 'aac-pairs') {
      printOpts.template = 'aac';
      printOpts.aacSource = 'pairs';
    } else if (preset === 'letter-sheet') {
      printOpts.template = 'letter';
    } else if (preset === 'schedule-week') {
      printOpts.template = 'schedule';
      printOpts.scheduleMode = 'week';
    } else if (preset === 'schedule-mission') {
      printOpts.template = 'schedule';
      printOpts.scheduleMode = 'mission';
    } else if (preset === 'grandma') {
      printOpts.template = 'grandma';
    }
    setParentTab('print');
  }

  /* ==========================================================================
     2. PRŮVODCE PRO RODIČE (15s KARTY POROZUMĚNÍ)
     ========================================================================== */

  const GUIDE_CAT_ICONS = {
    start: 'compass',
    calm: 'bulb',
    routine: 'calendar',
    paper: 'print'
  };

  function renderGuideView() {
    const data = global.PARENT_GUIDE_DATA;
    if (!data) return;
    const ic = global.KlidnaIcons;

    const catBar = document.getElementById('guide-categories-bar');
    if (catBar) {
      catBar.innerHTML = data.CATEGORIES.map((c) => {
        const active = c.id === activeGuideCat;
        const iconHtml = ic ? ic.svg(GUIDE_CAT_ICONS[c.id] || 'book') : '';
        return `<button type="button" class="guide-cat-btn" data-guide-cat="${esc(c.id)}" aria-pressed="${active ? 'true' : 'false'}">${iconHtml}<span>${esc(c.label)}</span></button>`;
      }).join('');
    }

    const grid = document.getElementById('guide-cards-grid');
    if (grid) {
      const cards = data.CARDS.filter((c) => c.category === activeGuideCat);
      const cardIconHtml = ic ? ic.svg(GUIDE_CAT_ICONS[activeGuideCat] || 'book') : '';
      grid.innerHTML = cards.map((card) => `
        <article class="guide-card">
          <div class="guide-card-head">
            <span aria-hidden="true">${cardIconHtml}</span>
            <span>${esc(card.title)}</span>
          </div>
          <p class="guide-card-sit">„${esc(card.situation)}“</p>
          <p class="guide-card-why">${esc(card.why)}</p>
          <div>
            <button type="button" class="btn btn-sm btn-sage" data-guide-act-type="${esc(card.actionType)}" data-guide-act-target="${esc(card.actionTarget)}">
              → ${esc(card.actionLabel)}
            </button>
          </div>
        </article>
      `).join('');
    }

    const discEl = document.getElementById('guide-disclaimer-text');
    if (discEl) discEl.textContent = data.DISCLAIMER;

    syncParentTipsVisibility();
  }

  /* ==========================================================================
     3. GENERÁTORY LISTŮ A4 (ČISTÉ FUNKCE — 100 % SHODA S TABLETEM)
     ========================================================================== */

  function getAacCardsForSource(source) {
    const mod = global.KlidnaWordsAacModule;
    if (!mod || typeof mod.getCatalog !== 'function') return [];
    const cat = mod.getCatalog();
    if (source === 'start6') {
      return (cat.coreCards || []).filter((c) => c.start).slice(0, 6);
    }
    if (source === 'core12') {
      return (cat.coreCards || []).slice(0, 12);
    }
    if (source === 'needs') {
      return typeof mod.getNeedsCards === 'function' ? mod.getNeedsCards() : (cat.needsCards || []).slice();
    }
    if (source === 'pairs') {
      const matchable = typeof mod.getMatchableCards === 'function' ? mod.getMatchableCards() : [];
      const out = [];
      matchable.forEach((c) => {
        out.push({ ...c, _forceMode: 'photo', _pairTag: 'Fotka' });
        out.push({ ...c, _forceMode: 'svg', _pairTag: 'Symbol' });
      });
      return out;
    }
    if (typeof mod.getCardsForFolder === 'function') {
      return mod.getCardsForFolder(source) || [];
    }
    return [];
  }

  function renderCardVisual(key, fallbackSvg, extraOpts) {
    if (global.KlidnaMedia && typeof global.KlidnaMedia.renderVisualHtml === 'function') {
      const opts = Object.assign({ imgClass: 'card-custom-photo' }, extraOpts || {});
      return global.KlidnaMedia.renderVisualHtml(key, fallbackSvg || '', opts);
    }
    return fallbackSvg || '';
  }

  function buildAacCardsSheetHtml(opts) {
    const o = Object.assign({}, printOpts, opts || {});
    const allCards = getAacCardsForSource(o.aacSource);
    const hasFilter = o.aacSelectedKeys instanceof Set;
    const cards = hasFilter
      ? allCards.filter((c) => o.aacSelectedKeys.has(c.key))
      : allCards;
    const sourceLabels = {
      start6: 'Start balíček (prvních 6 jádrových slov)',
      core12: 'Jádrová komunikace (12 pevných slov)',
      needs: 'Rychlé potřeby (Záchod, Pauza, Bolí mě)',
      pairs: 'Párovací dvojice (Fotka + Symbol vedle sebe)',
      'Moje karty': 'Moje vlastní karty'
    };
    const titleLabel = sourceLabels[o.aacSource] || `Složka: ${o.aacSource}`;
    const sizeCls = o.aacSize === 'md' ? 'size-md' : 'size-lg';
    const sizeTxt = o.aacSize === 'md' ? '4,5 × 4,5 cm' : '6 × 6 cm';
    const cutCls = o.aacCutMarks ? ' has-cut-marks' : '';

    if (cards.length === 0) {
      const emptyMsg = hasFilter && allCards.length > 0
        ? 'Není vybraná žádná kartička k tisku — zaškrtni aspoň jednu ve výběru karet nahoře.'
        : (o.aacSource === 'pairs'
          ? 'Zatím nemáš vyfocené vlastní věci se symbolem. Vyfoť v CardStudiu aspoň 1 věc (např. hrnek nebo auto) a hned se tu vytvoří dvojice fotka + piktogram.'
          : 'V této složce zatím nejsou žádné karty. Přidejte vlastní fotku v modulu Slova & AAK nebo zvolte jinou složku.');
      return `
        <div class="ps-sheet">
          <div class="ps-sheet-header">
            <div>
              <h3 class="ps-sheet-title">AAK komunikační kartičky — ${esc(titleLabel)}</h3>
              <p class="ps-sheet-sub">${esc(emptyMsg)}</p>
            </div>
          </div>
        </div>
      `;
    }

    const cardsHtml = cards.map((card) => {
      const col = getRoleColors(card.role);
      const styleAttr = o.aacRoleColors
        ? ` style="border-color: ${esc(col.border)}; background: ${esc(col.bg)};"`
        : '';
      const noColCls = o.aacRoleColors ? '' : ' no-role-border';
      const visHtml = renderCardVisual(card.key, card.svg, card._forceMode ? { forceMode: card._forceMode } : null);
      const pairTagHtml = card._pairTag ? `<span class="ps-aac-pair-tag" aria-hidden="true">${card._pairTag}</span>` : '';
      return `
        <div class="ps-aac-cut-wrap${cutCls}">
          <div class="ps-aac-card ${sizeCls}${noColCls}"${styleAttr}>
            ${pairTagHtml}
            <div class="ps-aac-visual">${visHtml}</div>
            <div class="ps-aac-label">${esc(card.slovo)}</div>
          </div>
        </div>
      `;
    }).join('');

    const footerTip = o.aacSource === 'pairs'
      ? 'Tip pro trénink u stolu: Rozstříhejte dvojice a nechte dítě přikládat fotku své skutečné věci k nakreslenému symbolu (nebo na suchý zip).'
      : 'Tip: Po vystřižení zalaminujte (nebo přelepte širokou průhlednou páskou) a na zadní stranu nalepte kolečko suchého zipu.';

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Suchozipové AAK kartičky — ${esc(titleLabel)}</h3>
            <p class="ps-sheet-sub">Velikost ${sizeTxt} · Počet karet: ${cards.length}${o.aacCutMarks ? ' · Přerušovaná linka = okraj na stříhání a laminaci' : ''}</p>
          </div>
          <span class="ps-sheet-badge">A4 · Klidná slova v2</span>
        </div>
        <div class="ps-aac-grid">${cardsHtml}</div>
        <div class="ps-sheet-footer">${footerTip}</div>
      </div>
    `;
  }

  /* Převod přesných normalizovaných tahů (0..100) na ostré SVG k obtahování pastelkou (písmena, číslice 0–9 i tvary) */
  function buildStrokesSvg(strokes, opts) {
    const o = opts || {};
    const list = Array.isArray(strokes) ? strokes : [];
    const strokeW = o.isHero ? 7.5 : 6.2;
    const dashAttr = o.dashed ? ' stroke-dasharray="4.5 4"' : '';
    const strokeCol = o.isHero ? '#aebec7' : '#c6d3da';

    const guidesHtml = o.showGuides === false
      ? ''
      : `
      <line x1="6" y1="20" x2="94" y2="20" stroke="#dce5ea" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="6" y1="48" x2="94" y2="48" stroke="#dce5ea" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="6" y1="82" x2="94" y2="82" stroke="#b5c6cf" stroke-width="1.2"/>
    `;

    const pathsHtml = list.map((pts, idx) => {
      if (!Array.isArray(pts) || pts.length === 0) return '';
      if (pts.isDot || pts.length === 1) {
        const [cx, cy] = pts[0];
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(strokeW * 0.55).toFixed(1)}" fill="${strokeCol}"/>`;
      }
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      let out = `<path d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`;
      if (o.showStartDots) {
        const [sx, sy] = pts[0];
        out += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${o.isHero ? '4.2' : '3.2'}" fill="#4f8058"/>`;
        if (o.isHero) {
          out += `<text x="${sx.toFixed(1)}" y="${(sy + 1.8).toFixed(1)}" text-anchor="middle" font-size="5.2" font-weight="800" fill="#ffffff">${idx + 1}</text>`;
        }
      }
      return out;
    }).join('');

    return `<svg viewBox="0 0 100 100" aria-hidden="true">${guidesHtml}${pathsHtml}</svg>`;
  }

  function buildLetterSvgFromStrokes(charStr, opts) {
    const api = global.LETTER_STROKES_API;
    const strokes = (api && typeof api.getNormalizedStrokes === 'function')
      ? api.getNormalizedStrokes(charStr)
      : [];
    return buildStrokesSvg(strokes, opts);
  }

  function buildDigitDotsSvg(num) {
    const n = Math.max(0, Math.min(9, Number(num) || 0));
    if (n === 0) {
      return '<svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">'
        + '<rect x="10" y="16" width="60" height="48" rx="12" fill="#f5f8fa" stroke="#b9c8d1" stroke-width="2.2" stroke-dasharray="4 3"/>'
        + '<text x="40" y="45" text-anchor="middle" font-size="14" font-weight="700" fill="#6f8592">nic</text></svg>';
    }
    const cols = n <= 5 ? n : 5;
    const rows = n <= 5 ? 1 : 2;
    const dots = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const inThisRow = r === 0 ? Math.min(5, n) : (n - 5);
      const stepX = 14;
      const startX = 40 - ((inThisRow - 1) * stepX) / 2;
      const cy = rows === 1 ? 40 : (r === 0 ? 30 : 50);
      const cx = startX + c * stepX;
      const fill = i < 5 ? '#5a8ea8' : '#c9884c';
      dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.2" fill="${fill}" stroke="#2c3e44" stroke-width="1.6"/>`);
    }
    return `<svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true"><rect x="4" y="10" width="72" height="60" rx="12" fill="#f7fafc" stroke="#c5d4dc" stroke-width="1.8"/>${dots.join('')}</svg>`;
  }

  function buildDigitWorksheetHtml(digitItem) {
    const numVal = Number(digitItem.upper);
    const heroPicHtml = buildDigitDotsSvg(numVal);
    const rowsHtml = [0, 1, 2].map((rIdx) => {
      const cells = [];
      for (let i = 0; i < 5; i++) {
        const svg = buildLetterSvgFromStrokes(digitItem.upper, {
          isHero: false,
          dashed: i >= 1,
          showStartDots: i <= 1
        });
        cells.push(`<div class="ps-letter-cell">${svg}</div>`);
      }
      return `<div class="ps-letter-practice-row" data-row="${rIdx}">${cells.join('')}</div>`;
    }).join('');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Pracovní list: číslice ${esc(digitItem.upper)} (${esc(digitItem.word)})</h3>
            <p class="ps-sheet-sub">Stejný školní tvar jako v aplikaci — spočítej tečky, začni u zelené tečky a obtáhni</p>
          </div>
          <span class="ps-sheet-badge">A4 · Číslice 0–9</span>
        </div>

        <div class="ps-letter-hero">
          <div class="ps-letter-hero-pic">${heroPicHtml}</div>
          <div>
            <div class="ps-letter-hero-big">${esc(digitItem.upper)}</div>
            <div class="ps-letter-hero-word"><strong>${esc(digitItem.word)}</strong></div>
          </div>
        </div>

        <div class="ps-letter-big-row">
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">Velký vzor „${esc(digitItem.upper)}“ — obtáhni podle čísel</div>
            ${buildLetterSvgFromStrokes(digitItem.upper, { isHero: true, dashed: false, showStartDots: true })}
          </div>
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">Zkus znovu pastelkou</div>
            ${buildLetterSvgFromStrokes(digitItem.upper, { isHero: true, dashed: true, showStartDots: true })}
          </div>
        </div>

        <div class="ps-letter-rows">${rowsHtml}</div>

        <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Bez stresu a bez červených škrtů — každý pokus se počítá.</div>
      </div>
    `;
  }

  function buildShapeWorksheetHtml(shapeItem) {
    const csData = global.COLORS_SHAPES_DATA;
    const strokes = (csData && typeof csData.getShapeNormalizedStrokes === 'function')
      ? csData.getShapeNormalizedStrokes(shapeItem.id)
      : [];
    const heroPicHtml = (csData && typeof csData.renderShapeSvg === 'function')
      ? csData.renderShapeSvg(shapeItem.id, '#6d98b5', '#2c3e44')
      : '';

    const rowsHtml = [0, 1, 2].map((rIdx) => {
      const cells = [];
      for (let i = 0; i < 4; i++) {
        const svg = buildStrokesSvg(strokes, {
          isHero: false,
          dashed: i >= 1,
          showStartDots: i <= 1,
          showGuides: false
        });
        cells.push(`<div class="ps-letter-cell">${svg}</div>`);
      }
      return `<div class="ps-letter-practice-row" data-row="${rIdx}" style="grid-template-columns: repeat(4, minmax(0, 1fr));">${cells.join('')}</div>`;
    }).join('');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Pracovní list: tvar ${esc(shapeItem.name)}</h3>
            <p class="ps-sheet-sub">Stejná dráha jako na tabletu — začni u zelené tečky a klidně obtahuj pastelkou</p>
          </div>
          <span class="ps-sheet-badge">A4 · Tvary</span>
        </div>

        <div class="ps-letter-hero">
          <div class="ps-letter-hero-pic">${heroPicHtml}</div>
          <div>
            <div class="ps-letter-hero-big">${esc(shapeItem.name)}</div>
            <div class="ps-letter-hero-word">Zkus tvar po obtáhnutí i vybarvit oblíbenou barvou</div>
          </div>
        </div>

        <div class="ps-letter-big-row">
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">Velký ${esc(shapeItem.name.toLowerCase())} — obtáhni podle startu</div>
            ${buildStrokesSvg(strokes, { isHero: true, dashed: false, showStartDots: true, showGuides: false })}
          </div>
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">Zkus ještě jednou přerušovaně</div>
            ${buildStrokesSvg(strokes, { isHero: true, dashed: true, showStartDots: true, showGuides: false })}
          </div>
        </div>

        <div class="ps-letter-rows">${rowsHtml}</div>

        <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Grafomotorika v klidu a bez spěchu.</div>
      </div>
    `;
  }

  function highlightLetterInWord(word, letterChar) {
    const raw = String(word || '');
    const target = String(letterChar || '').toLowerCase();
    if (!raw || !target) return esc(raw);
    const low = raw.toLowerCase();
    const idx = low.indexOf(target);
    if (idx < 0) return esc(raw);
    return esc(raw.slice(0, idx))
      + `<strong>${esc(raw.slice(idx, idx + target.length))}</strong>`
      + esc(raw.slice(idx + target.length));
  }

  function formatTokenForNameCase(tok, idx, mode) {
    const up = String(tok || '').toUpperCase();
    if (mode === 'upper') return up;
    if (mode === 'lower') {
      if (idx === 0) return up === 'CH' ? 'Ch' : up;
      return up.toLowerCase();
    }
    return up;
  }

  function splitNameChunksForA4(tokens, syllables) {
    if (tokens.length <= 7) return [tokens];
    // Rozdělit delší jméno (>7 znaků) na 2 přirozené půlky ideálně na hranici slabiky
    const tokenize = (global.KlidnaStorage && typeof global.KlidnaStorage.tokenizeCzechUpper === 'function')
      ? global.KlidnaStorage.tokenizeCzechUpper
      : (s) => Array.from(String(s || '').toUpperCase());
    if (Array.isArray(syllables) && syllables.length >= 2) {
      let acc = [];
      let bestSplit = Math.ceil(tokens.length / 2);
      let bestDiff = 99;
      syllables.forEach((syl, idx) => {
        if (idx === syllables.length - 1) return;
        acc = acc.concat(tokenize(syl));
        const diff = Math.abs(acc.length - tokens.length / 2);
        if (acc.length >= 2 && tokens.length - acc.length >= 2 && diff < bestDiff) {
          bestDiff = diff;
          bestSplit = acc.length;
        }
      });
      return [tokens.slice(0, bestSplit), tokens.slice(bestSplit)];
    }
    const mid = Math.ceil(tokens.length / 2);
    return [tokens.slice(0, mid), tokens.slice(mid)];
  }

  function buildChildNameWorksheetHtml(opts) {
    const o = Object.assign({}, printOpts, opts || {});
    const ln = (global.KlidnaStorage && typeof global.KlidnaStorage.getChildLearningName === 'function')
      ? global.KlidnaStorage.getChildLearningName()
      : null;
    if (!ln || !Array.isArray(ln.tokens) || ln.tokens.length === 0) {
      return buildLetterWorksheetHtml(Object.assign({}, o, { letterId: 'a' }));
    }

    const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
    const fallbackSvg = typeof global.KlidnaStorage.getChildAvatarFallbackSvg === 'function'
      ? global.KlidnaStorage.getChildAvatarFallbackSvg()
      : '';
    const heroPicHtml = renderCardVisual(avKey, fallbackSvg);
    const caseMode = o.letterCase || 'both';
    const chunks = splitNameChunksForA4(ln.tokens, ln.syllables);

    const makeRowModes = () => {
      if (chunks.length === 1) {
        if (caseMode === 'upper') return ['upper', 'upper', 'upper'];
        if (caseMode === 'lower') return ['lower', 'lower', 'lower'];
        return ['upper', 'lower', 'lower'];
      }
      if (caseMode === 'upper') return ['upper', 'upper'];
      if (caseMode === 'lower') return ['lower', 'lower'];
      return ['upper', 'lower'];
    };

    const rowModes = makeRowModes();
    let globalRowIdx = 0;
    const rowsHtml = rowModes.map((rMode, setIdx) => {
      let charOffset = 0;
      const chunkHtml = chunks.map((chunk) => {
        const isFirstSet = setIdx === 0;
        const cells = chunk.map((tok, cIdx) => {
          const ch = formatTokenForNameCase(tok, charOffset + cIdx, rMode);
          const svgChar = ch === 'Ch' ? 'CH' : ch;
          const svg = buildLetterSvgFromStrokes(svgChar, {
            isHero: false,
            dashed: !isFirstSet,
            showStartDots: setIdx <= 1
          });
          return `<div class="ps-letter-cell">${svg}</div>`;
        }).join('');
        charOffset += chunk.length;
        const rNum = globalRowIdx++;
        return `<div class="ps-letter-practice-row ps-name-practice-row" data-row="${rNum}" style="grid-template-columns: repeat(${chunk.length}, minmax(0, 1fr));">${cells}</div>`;
      }).join('');
      return `<div class="ps-name-set">${chunkHtml}</div>`;
    }).join('');

    const sylDisplay = ln.syllables.join(' · ');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Pracovní list: píšu svoje jméno (${esc(ln.displayWord)})</h3>
            <p class="ps-sheet-sub">Stejné školní tahy jako v aplikaci — začni u zelené tečky a obtahuj pastelkou nebo tužkou</p>
          </div>
          <span class="ps-sheet-badge">A4 · Moje jméno</span>
        </div>

        <div class="ps-letter-hero">
          <div class="ps-letter-hero-pic">${heroPicHtml}</div>
          <div>
            <div class="ps-letter-hero-big">${esc(ln.word)}</div>
            <div class="ps-letter-hero-word">Slabiky: <strong>${esc(sylDisplay)}</strong></div>
          </div>
        </div>

        <div class="ps-letter-rows ps-name-rows">${rowsHtml}</div>

        <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Vlastní jméno motivuje ke čtení i psaní — každý pokus se počítá.</div>
      </div>
    `;
  }

  function buildLetterWorksheetHtml(opts) {
    const o = Object.assign({}, printOpts, opts || {});
    if (o.letterId === '__child_name__') {
      return buildChildNameWorksheetHtml(o);
    }
    if (String(o.letterId || '').startsWith('num-')) {
      const digits = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
      const dItem = digits.find((d) => d.id === o.letterId);
      if (dItem) return buildDigitWorksheetHtml(dItem);
    }
    if (String(o.letterId || '').startsWith('shape:')) {
      const sId = String(o.letterId).slice(6);
      const shapes = (global.COLORS_SHAPES_DATA && Array.isArray(global.COLORS_SHAPES_DATA.TRACEABLE_SHAPES))
        ? global.COLORS_SHAPES_DATA.TRACEABLE_SHAPES
        : [];
      const sItem = shapes.find((s) => s.id === sId);
      if (sItem) return buildShapeWorksheetHtml(sItem);
    }
    const alpha = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
    const item = alpha.find((x) => x.id === o.letterId) || alpha[0];
    if (!item) return '<div class="ps-sheet"><p>Katalog písmen není dostupný.</p></div>';

    const rawSvg = typeof global.getAlphabetWordSvg === 'function' ? global.getAlphabetWordSvg(item.id) : '';
    const wordKey = global.KlidnaMedia ? global.KlidnaMedia.makeWordKey(item.word) : '';
    const heroPicHtml = renderCardVisual(wordKey, rawSvg);

    const caseMode = o.letterCase || 'both';
    const leftChar = caseMode === 'lower' ? item.lower : item.upper;
    const rightChar = caseMode === 'upper' ? item.upper : item.lower;
    const leftCaption = caseMode === 'lower' ? `Malé „${item.lower}“ — obtáhni podle čísel` : `Velké „${item.upper}“ — obtáhni podle čísel`;
    const rightCaption = caseMode === 'upper' ? `Velké „${item.upper}“ — zkus znovu pastelkou` : `Malé „${item.lower}“ — obtáhni podle čísel`;

    const rowChars = caseMode === 'upper'
      ? [item.upper, item.upper, item.upper]
      : (caseMode === 'lower' ? [item.lower, item.lower, item.lower] : [item.upper, item.lower, item.upper]);

    const rowsHtml = rowChars.map((ch, rIdx) => {
      const cells = [];
      for (let i = 0; i < 5; i++) {
        // První políčko má zelenou tečku startu, další 3 přerušované, 5. velmi jemné k samostatnému psaní
        const svg = buildLetterSvgFromStrokes(ch, {
          isHero: false,
          dashed: i >= 1,
          showStartDots: i <= 1
        });
        cells.push(`<div class="ps-letter-cell">${svg}</div>`);
      }
      return `<div class="ps-letter-practice-row" data-row="${rIdx}">${cells.join('')}</div>`;
    }).join('');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Pracovní list: písmenko ${esc(item.upper)} ${esc(item.lower)}</h3>
            <p class="ps-sheet-sub">Stejný tvar jako v aplikaci — začni u zelené tečky a obtahuj pastelkou nebo tužkou</p>
          </div>
          <span class="ps-sheet-badge">A4 · Přenos na papír</span>
        </div>

        <div class="ps-letter-hero">
          <div class="ps-letter-hero-pic">${heroPicHtml}</div>
          <div>
            <div class="ps-letter-hero-big">${esc(item.upper)} ${esc(item.lower)}</div>
            <div class="ps-letter-hero-word">${highlightLetterInWord(item.word, item.lower)}</div>
          </div>
        </div>

        <div class="ps-letter-big-row">
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">${esc(leftCaption)}</div>
            ${buildLetterSvgFromStrokes(leftChar, { isHero: true, dashed: false, showStartDots: true })}
          </div>
          <div class="ps-letter-big-box">
            <div class="ps-letter-big-caption">${esc(rightCaption)}</div>
            ${buildLetterSvgFromStrokes(rightChar, { isHero: true, dashed: caseMode === 'upper', showStartDots: true })}
          </div>
        </div>

        <div class="ps-letter-rows">${rowsHtml}</div>

        <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Bez stresu a bez červených škrtů — každý pokus se počítá.</div>
      </div>
    `;
  }

  function buildScheduleSheetHtml(opts) {
    const o = Object.assign({}, printOpts, opts || {});
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
    const childName = String(st.childName || '').trim();

    if (o.scheduleMode === 'mission') {
      const mp = global.KlidnaMissionPlan;
      const mission = st.mission || { steps: [], rewardId: 'play', rewardLabel: '' };
      const steps = Array.isArray(mission.steps) ? mission.steps : [];
      const rewMeta = mp ? mp.getRewardMeta(mission.rewardId) : { label: 'Odměna', icon: 'trophy' };
      const rewTitle = String(mission.rewardLabel || '').trim() || rewMeta.label;
      const rewPic = mp ? mp.getRewardSvg(mission.rewardId) : '';

      const stepsHtml = steps.length === 0
        ? '<p class="ps-sheet-sub">V Denním plánu zatím nejsou přidané žádné úkoly. Přidejte 1–5 kroků v záložce Nastavení & Plán.</p>'
        : steps.map((step, idx) => {
            const label = mp ? mp.formatStepFull(step) : `Krok ${idx + 1}`;
            const starsCount = Math.max(1, Math.min(10, Number(step.count) || 3));
            const stars = '☆'.repeat(starsCount);
            return `
              <div class="ps-mission-row">
                <span class="ps-mission-num">${idx + 1}</span>
                <span class="ps-mission-txt">${esc(label)}</span>
                <span class="ps-mission-stars" aria-label="${starsCount} hvězdiček k vybarvení">${stars}</span>
              </div>
            `;
          }).join('');

      return `
        <div class="ps-sheet">
          <div class="ps-sheet-header">
            <div>
              <h3 class="ps-sheet-title">Denní plán úkolů${childName ? ` — ${esc(childName)}` : ''}</h3>
              <p class="ps-sheet-sub">Po každém splněném kole vybarvi jednu hvězdičku ☆ — na konci čeká odměna!</p>
            </div>
            <span class="ps-sheet-badge">A4 · TEACCH plán</span>
          </div>

          <div class="ps-mission-steps">${stepsHtml}</div>

          <div class="ps-mission-reward-box">
            <div class="ps-mission-reward-pic">${rewPic}</div>
            <div>
              <div style="font-size: 9.5pt; font-weight: 800; color: #3c6a43;">POTOM (ODMĚNA PO SPLNĚNÍ):</div>
              <div style="font-size: 18pt; font-weight: 900; color: #1f2d34;">${esc(rewTitle)}</div>
            </div>
          </div>

          <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Nejdřív úkol, potom odměna — jasný začátek i konec.</div>
        </div>
      `;
    }

    // Výchozí režim: Týdenní TEACCH rozvrh Po–Ne na lednici
    const cal = global.CALENDAR_DATA;
    const days = (cal && Array.isArray(cal.DAYS_OF_WEEK)) ? cal.DAYS_OF_WEEK : [];
    const rowsHtml = days.map((day) => {
      const key = global.KlidnaMedia ? global.KlidnaMedia.makeWordKey(day.name) : `word:${day.id}`;
      const picHtml = renderCardVisual(key, day.svg);
      const tag = day.isWeekend ? 'Víkend (doma)' : 'Všední den';
      const rowBg = day.color || day.bg || '#f7fafb';
      return `
        <div class="ps-week-row" style="border-color: ${esc(day.border)}; background: ${esc(rowBg)};">
          <div class="ps-week-day-head">
            <div class="ps-week-day-pic">${picHtml}</div>
            <div>
              <div class="ps-week-day-name">${esc(day.name)}</div>
              <div class="ps-week-day-tag">${tag}</div>
            </div>
          </div>
          <div class="ps-week-slot">Ráno</div>
          <div class="ps-week-slot">Odpoledne</div>
          <div class="ps-week-slot">Večer</div>
        </div>
      `;
    }).join('');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">Týdenní přehled Po–Ne na lednici${childName ? ` — ${esc(childName)}` : ''}</h3>
            <p class="ps-sheet-sub">Stejné barvy dnů jako v aplikaci · Do okének nalepte suchý zip pro kartičky nebo napište fixou na fólii</p>
          </div>
          <span class="ps-sheet-badge">A4 · Týdenní pás</span>
        </div>
        <div class="ps-week-list">${rowsHtml}</div>
        <div class="ps-sheet-footer">Klidná slova a abeceda v2 · Tip: Vložte list do euroobalu nebo zalaminujte — můžete pak denně psát stíratelným fixem.</div>
      </div>
    `;
  }

  function buildGrandmaSheetHtml() {
    const data = global.PARENT_GUIDE_DATA && global.PARENT_GUIDE_DATA.GRANDMA_SHEET;
    if (!data) return '<div class="ps-sheet"><p>Data listu nejsou dostupná.</p></div>';

    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
    const childName = String(st.childName || '').trim();
    const title = childName ? data.titleWithName(childName) : data.titleDefault;

    const rulesHtml = data.rules.map((r) => `
      <div class="ps-grandma-rule">
        <span class="ps-grandma-num">${esc(r.num)}</span>
        <div>
          <h4>${esc(r.title)}</h4>
          <p>${esc(r.text)}</p>
        </div>
      </div>
    `).join('');

    return `
      <div class="ps-sheet">
        <div class="ps-sheet-header">
          <div>
            <h3 class="ps-sheet-title">${esc(title)}</h3>
            <p class="ps-sheet-sub">${esc(data.subtitle)}</p>
          </div>
          <span class="ps-sheet-badge">${esc(data.badge)}</span>
        </div>

        <div class="ps-grandma-rules">${rulesHtml}</div>

        <div class="ps-grandma-notes">
          <p class="ps-grandma-notes-title">${esc(data.notesTitle)}</p>
          <div class="ps-grandma-line"></div>
          <div class="ps-grandma-line"></div>
          <div class="ps-grandma-line"></div>
        </div>

        <div class="ps-sheet-footer">${esc(data.footerDisclaimer)}</div>
      </div>
    `;
  }

  function buildCurrentSheetHtml() {
    if (printOpts.template === 'letter') return buildLetterWorksheetHtml(printOpts);
    if (printOpts.template === 'schedule') return buildScheduleSheetHtml(printOpts);
    if (printOpts.template === 'grandma') return buildGrandmaSheetHtml();
    return buildAacCardsSheetHtml(printOpts);
  }

  function populateLetterSelect() {
    const sel = document.getElementById('print-letter-select');
    if (!sel) return;
    const alpha = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
    const digits = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
    const shapes = (global.COLORS_SHAPES_DATA && Array.isArray(global.COLORS_SHAPES_DATA.TRACEABLE_SHAPES))
      ? global.COLORS_SHAPES_DATA.TRACEABLE_SHAPES
      : [];
    const ln = (global.KlidnaStorage && typeof global.KlidnaStorage.getChildLearningName === 'function')
      ? global.KlidnaStorage.getChildLearningName()
      : null;
    const childOpt = ln
      ? `<optgroup label="Osobní"><option value="__child_name__">Moje jméno — ${esc(ln.formatted)}</option></optgroup>`
      : '';
    if (!ln && printOpts.letterId === '__child_name__') {
      printOpts.letterId = (alpha[0] && alpha[0].id) || 'a';
    }
    const alphaOpts = `<optgroup label="Abeceda (A–Ž)">${alpha.map((it) => (
      `<option value="${esc(it.id)}">${esc(it.upper)} ${esc(it.lower)} — ${esc(it.word)}</option>`
    )).join('')}</optgroup>`;
    const digitOpts = digits.length > 0
      ? `<optgroup label="Číslice (0–9)">${digits.map((d) => (
          `<option value="${esc(d.id)}">Číslice ${esc(d.upper)} — ${esc(d.word)}</option>`
        )).join('')}</optgroup>`
      : '';
    const shapeOpts = shapes.length > 0
      ? `<optgroup label="Tvary k obtahování">${shapes.map((s) => (
          `<option value="shape:${esc(s.id)}">Tvar: ${esc(s.name)}</option>`
        )).join('')}</optgroup>`
      : '';
    sel.innerHTML = childOpt + alphaOpts + digitOpts + shapeOpts;
    sel.value = printOpts.letterId;
  }

  function getUniqueCardsForPicker() {
    const raw = getAacCardsForSource(printOpts.aacSource);
    const seen = new Set();
    const out = [];
    raw.forEach((c) => {
      if (!c || !c.key || seen.has(c.key)) return;
      seen.add(c.key);
      out.push(c);
    });
    return out;
  }

  function renderAacPickerUi() {
    const wrap = document.getElementById('print-aac-picker-wrap');
    const toggleBtn = document.getElementById('btn-print-aac-pick-toggle');
    const countEl = document.getElementById('print-aac-picker-count');
    const listEl = document.getElementById('print-aac-picker-list');
    if (!wrap || !listEl) return;

    const showWrap = printOpts.template === 'aac' && printOpts.aacPickerOpen;
    wrap.classList.toggle('hidden', !showWrap);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', showWrap ? 'true' : 'false');
    if (!showWrap) return;

    const unique = getUniqueCardsForPicker();
    const selectedSet = printOpts.aacSelectedKeys instanceof Set
      ? printOpts.aacSelectedKeys
      : new Set(unique.map((c) => c.key));

    const selectedCount = unique.filter((c) => selectedSet.has(c.key)).length;
    if (countEl) {
      countEl.textContent = `Vybráno ${selectedCount} z ${unique.length} karet`;
    }
    if (unique.length === 0) {
      listEl.innerHTML = '<span style="font-size:0.85rem;color:var(--text-muted);">V této sadě zatím nejsou žádné karty.</span>';
      return;
    }

    listEl.innerHTML = unique.map((c) => {
      const checked = selectedSet.has(c.key);
      const hasPhoto = Boolean(global.KlidnaMedia && global.KlidnaMedia.hasImage(c.key));
      return `
        <button type="button" class="print-aac-pick-chip${checked ? ' is-picked' : ''}" data-print-pick-key="${esc(c.key)}" aria-pressed="${checked ? 'true' : 'false'}">
          <span>${esc(c.slovo)}</span>${hasPhoto ? '<span class="print-aac-pick-dot" title="Má vlastní fotku" aria-hidden="true"></span>' : ''}
        </button>
      `;
    }).join('');
  }

  function renderPrintStudio() {
    populateLetterSelect();

    document.querySelectorAll('#seg-print-template [data-print-tpl]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.printTpl === printOpts.template ? 'true' : 'false');
    });

    const optAac = document.getElementById('print-opts-aac');
    const optLetter = document.getElementById('print-opts-letter');
    const optSched = document.getElementById('print-opts-schedule');
    if (optAac) optAac.classList.toggle('hidden', printOpts.template !== 'aac');
    if (optLetter) optLetter.classList.toggle('hidden', printOpts.template !== 'letter');
    if (optSched) optSched.classList.toggle('hidden', printOpts.template !== 'schedule');

    const aacSrcSel = document.getElementById('print-aac-source');
    if (aacSrcSel) aacSrcSel.value = printOpts.aacSource;
    document.querySelectorAll('#seg-print-aac-size [data-aac-size]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.aacSize === printOpts.aacSize ? 'true' : 'false');
    });
    const chkColors = document.getElementById('chk-print-role-colors');
    if (chkColors) chkColors.checked = Boolean(printOpts.aacRoleColors);
    const chkCuts = document.getElementById('chk-print-cut-marks');
    if (chkCuts) chkCuts.checked = Boolean(printOpts.aacCutMarks);

    renderAacPickerUi();

    const letSel = document.getElementById('print-letter-select');
    if (letSel) letSel.value = printOpts.letterId;
    const caseSeg = document.getElementById('seg-print-letter-case');
    const isDigitOrShape = String(printOpts.letterId || '').startsWith('num-') || String(printOpts.letterId || '').startsWith('shape:');
    if (caseSeg) caseSeg.classList.toggle('hidden', isDigitOrShape);
    document.querySelectorAll('#seg-print-letter-case [data-letter-case]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.letterCase === printOpts.letterCase ? 'true' : 'false');
    });

    document.querySelectorAll('#seg-print-schedule-mode [data-sched-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.schedMode === printOpts.scheduleMode ? 'true' : 'false');
    });

    const previewEl = document.getElementById('print-preview-paper');
    if (previewEl) {
      previewEl.innerHTML = buildCurrentSheetHtml();
    }
  }

  function triggerPrint() {
    if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.close === 'function') {
      global.KlidnaModuleDrawer.close();
    }
    const html = buildCurrentSheetHtml();
    const root = document.getElementById('print-sheet-root');
    if (root) {
      root.innerHTML = html;
    }
    if (typeof global.print === 'function') {
      global.print();
    }
  }

  /* ==========================================================================
     4. UDÁLOSTI & INICIALIZACE
     ========================================================================== */

  function bindEvents() {
    const tabsBar = document.getElementById('parent-tabs-bar');
    if (tabsBar) {
      tabsBar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-parent-tab]') : null;
        if (!btn) return;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        setParentTab(btn.dataset.parentTab);
      });
    }

    const tipBox = document.getElementById('parent-tip-of-day');
    if (tipBox) {
      tipBox.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-tip-action]') : null;
        if (!btn) return;
        const act = btn.dataset.tipAction;
        if (act === 'next') {
          tipIndex += 1;
          renderTipOfDay();
        } else if (act === 'open-guide') {
          setParentTab('guide');
        } else if (act === 'hide') {
          const st = global.KlidnaStorage.getState();
          st.showParentTips = false;
          global.KlidnaStorage.save();
          syncParentTipsVisibility();
        }
      });
    }

    const catBar = document.getElementById('guide-categories-bar');
    if (catBar) {
      catBar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-guide-cat]') : null;
        if (!btn) return;
        activeGuideCat = btn.dataset.guideCat;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderGuideView();
      });
    }

    const cardsGrid = document.getElementById('guide-cards-grid');
    if (cardsGrid) {
      cardsGrid.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-guide-act-type]') : null;
        if (!btn) return;
        const type = btn.dataset.guideActType;
        const target = btn.dataset.guideActTarget;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (type === 'route' && global.KlidnaRouter) {
          global.KlidnaRouter.navigate(target);
        } else if (type === 'print') {
          openPrintPreset(target);
        } else if (type === 'parent-focus') {
          if (target === 'parent-mission-card' && global.KlidnaRouter) {
            global.KlidnaRouter.navigate('planner');
            return;
          }
          setParentTab('settings');
          if (global.KlidnaParentModule && typeof global.KlidnaParentModule.openSettingById === 'function') {
            global.KlidnaParentModule.openSettingById(target);
          } else {
            const el = document.getElementById(target);
            if (el && typeof el.scrollIntoView === 'function') {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }
      });
    }

    const btnGuideGrandma = document.getElementById('btn-guide-print-grandma');
    if (btnGuideGrandma) {
      btnGuideGrandma.addEventListener('click', () => openPrintPreset('grandma'));
    }

    const segTips = document.getElementById('seg-parent-tips');
    if (segTips) {
      segTips.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-parent-tips]') : null;
        if (!btn) return;
        const st = global.KlidnaStorage.getState();
        st.showParentTips = (btn.dataset.parentTips === 'true');
        global.KlidnaStorage.save();
        syncParentTipsVisibility();
      });
    }

    // Ovládací prvky Tiskového studia
    const tplSeg = document.getElementById('seg-print-template');
    if (tplSeg) {
      tplSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-print-tpl]') : null;
        if (!btn) return;
        printOpts.template = btn.dataset.printTpl;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderPrintStudio();
      });
    }

    const aacSrcSel = document.getElementById('print-aac-source');
    if (aacSrcSel) {
      aacSrcSel.addEventListener('change', () => {
        printOpts.aacSource = aacSrcSel.value;
        printOpts.aacSelectedKeys = null;
        renderPrintStudio();
      });
    }

    const pickToggle = document.getElementById('btn-print-aac-pick-toggle');
    if (pickToggle) {
      pickToggle.addEventListener('click', () => {
        printOpts.aacPickerOpen = !printOpts.aacPickerOpen;
        renderPrintStudio();
      });
    }

    const pickAll = document.getElementById('btn-print-aac-pick-all');
    if (pickAll) {
      pickAll.addEventListener('click', () => {
        printOpts.aacSelectedKeys = null;
        renderPrintStudio();
      });
    }

    const pickNone = document.getElementById('btn-print-aac-pick-none');
    if (pickNone) {
      pickNone.addEventListener('click', () => {
        printOpts.aacSelectedKeys = new Set();
        renderPrintStudio();
      });
    }

    const pickPhotos = document.getElementById('btn-print-aac-pick-photos');
    if (pickPhotos) {
      pickPhotos.addEventListener('click', () => {
        const unique = getUniqueCardsForPicker();
        const photoKeys = unique
          .filter((c) => global.KlidnaMedia && global.KlidnaMedia.hasImage(c.key))
          .map((c) => c.key);
        printOpts.aacSelectedKeys = new Set(photoKeys);
        renderPrintStudio();
      });
    }

    const pickList = document.getElementById('print-aac-picker-list');
    if (pickList) {
      pickList.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-print-pick-key]') : null;
        if (!btn) return;
        const key = btn.dataset.printPickKey;
        const unique = getUniqueCardsForPicker();
        if (!(printOpts.aacSelectedKeys instanceof Set)) {
          printOpts.aacSelectedKeys = new Set(unique.map((c) => c.key));
        }
        if (printOpts.aacSelectedKeys.has(key)) printOpts.aacSelectedKeys.delete(key);
        else printOpts.aacSelectedKeys.add(key);
        renderPrintStudio();
      });
    }

    const aacSizeSeg = document.getElementById('seg-print-aac-size');
    if (aacSizeSeg) {
      aacSizeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-aac-size]') : null;
        if (!btn) return;
        printOpts.aacSize = btn.dataset.aacSize;
        renderPrintStudio();
      });
    }

    const chkColors = document.getElementById('chk-print-role-colors');
    if (chkColors) {
      chkColors.addEventListener('change', () => {
        printOpts.aacRoleColors = chkColors.checked;
        renderPrintStudio();
      });
    }

    const chkCuts = document.getElementById('chk-print-cut-marks');
    if (chkCuts) {
      chkCuts.addEventListener('change', () => {
        printOpts.aacCutMarks = chkCuts.checked;
        renderPrintStudio();
      });
    }

    const letSel = document.getElementById('print-letter-select');
    if (letSel) {
      letSel.addEventListener('change', () => {
        printOpts.letterId = letSel.value;
        renderPrintStudio();
      });
    }

    const letCaseSeg = document.getElementById('seg-print-letter-case');
    if (letCaseSeg) {
      letCaseSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-letter-case]') : null;
        if (!btn) return;
        printOpts.letterCase = btn.dataset.letterCase;
        renderPrintStudio();
      });
    }

    const schedModeSeg = document.getElementById('seg-print-schedule-mode');
    if (schedModeSeg) {
      schedModeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-sched-mode]') : null;
        if (!btn) return;
        printOpts.scheduleMode = btn.dataset.schedMode;
        renderPrintStudio();
      });
    }

    const btnDoPrint = document.getElementById('btn-print-execute');
    if (btnDoPrint) {
      btnDoPrint.addEventListener('click', triggerPrint);
    }
  }

  function onEnterParentZone() {
    // Denní výběr Tipu dne podle data (stabilní celý den, lze přepnout tlačítkem Další)
    const data = global.PARENT_GUIDE_DATA;
    if (data && Array.isArray(data.CARDS) && data.CARDS.length > 0 && tipIndex === 0) {
      tipIndex = new Date().getDate() % data.CARDS.length;
    }
    syncParentTipsVisibility();
    renderTipOfDay();
    setParentTab(activeParentTab);
  }

  function init() {
    bindEvents();
    syncParentTipsVisibility();
  }

  global.KlidnaGuidePrintModule = {
    init,
    onEnterParentZone,
    setParentTab,
    openPrintPreset,
    syncParentTipsVisibility,
    buildAacCardsSheetHtml,
    buildLetterSvgFromStrokes,
    buildLetterWorksheetHtml,
    buildScheduleSheetHtml,
    buildGrandmaSheetHtml,
    triggerPrint
  };
})(window);
