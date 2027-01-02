/* ==========================================================================
   MODUL: 🖼 Slova & AAK komunikátor (Etapa 4)
   - Pevný jádrový panel (Core Vocabulary) na neměnných pozicích (motorické plánování)
   - Proužek věty s nedokončeným Zeigarnik slotem [JÁ][CHCI][___] (max. 8 karet)
   - Anti-spam pojistka 350 ms proti nechtěnému opakovanému ťukání
   - 7 přehledných složek ze všech 160+ autorských SVG + ⭐ Moje karty (bez jump-backu!)
   - Přímé 1klik napojení na sdílené 📷 CardStudio (fotka, Můstek, hlas rodiče)
   - 0 hvězdiček a 0 kvízů — skutečná komunikace není test!
   ========================================================================== */

(function (global) {
  'use strict';

  const MAX_SENTENCE_CARDS = 8;
  const ANTI_SPAM_MS = 350;

  // 12 jádrových slov na pevných pozicích (v režimu „Start“ prvních 6)
  const CORE_SPECS = [
    { slovo: 'Já',      role: 'who',    start: true },
    { slovo: 'Chci',    role: 'action', start: true },
    { slovo: 'Nechci',  role: 'social', start: true },
    { slovo: 'Ještě',   role: 'social', start: true },
    { slovo: 'Pomoct',  role: 'action', start: true },
    { slovo: 'Stop',    role: 'social', start: true },
    { slovo: 'Ty',      role: 'who',    start: false },
    { slovo: 'Ano',     role: 'social', start: false },
    { slovo: 'Jít',     role: 'action', start: false },
    { slovo: 'Pít',     role: 'action', start: false },
    { slovo: 'Jíst',    role: 'action', start: false },
    { slovo: 'Hotovo',  role: 'social', start: false }
  ];

  // 3 klíčové rychlé potřeby — vždy dostupné i při skrytých složkách, bez posunu Jádra
  const NEEDS_SPECS = [
    { slovo: 'Záchod',  role: 'noun',   defaultSpoken: 'Chci na záchod' },
    { slovo: 'Pauza',   role: 'social', defaultSpoken: 'Potřebuji pauzu' },
    { slovo: 'Bolí mě', role: 'social', defaultSpoken: 'Bolí mě to' }
  ];

  const FOLDERS = [
    { id: 'Moje karty',    icon: 'star',     label: 'Moje' },
    { id: 'Jídlo',         icon: 'apple',    label: 'Jídlo' },
    { id: 'Hračky',        icon: 'car-line', label: 'Hračky' },
    { id: 'Doma',          icon: 'house',    label: 'Doma & Režim' },
    { id: 'Lidé a pocity', icon: 'users',    label: 'Lidé & Pocity' },
    { id: 'Zvířata',       icon: 'paw',      label: 'Zvířata' },
    { id: 'Kde a jaký',    icon: 'compass',  label: 'Kde & Jaký' },
    { id: 'Čas',           icon: 'calendar', label: 'Čas' }
  ];

  let activeFolder = 'Jídlo';
  let editMode = false;
  let aacViewMode = 'comm'; // 'comm' (🗣 Komunikátor) | 'match' (🔗 Fotka → Symbol)
  let sentenceItems = []; // [{ key, slovo, role, svg }]
  let lastTapKey = '';
  let lastTapTime = 0;
  let lastObserveHintTime = 0;
  let isSpeakingSentence = false;
  let catalogCache = null; // { coreCards, byFolder, svgByKey }

  // Stav tréninku 🔗 Fotka → Symbol (Matching-to-Sample, Etapa 5.3)
  let matchState = {
    goalCount: 3,
    solved: 0,
    choiceCount: 3,
    currentQ: null, // { target, choices: [], wrongKeys: Set, solved: false }
    lastKey: '',
    onComplete: null,
    advanceTimer: null
  };

  function getAacState() {
    const st = global.KlidnaStorage.getState();
    if (!st.aac || typeof st.aac !== 'object') {
      st.aac = {
        density: 'classic',       // 'start' (6 jádro) | 'classic' (12 jádro)
        showSentenceBar: true,    // true = proužek věty, false = 1 klik jen mluví
        showNeedsRow: true,       // true = pruh Rychlých potřeb (Záchod, Pauza, Bolí mě)
        defaultDisplayMode: 'bridge',
        cardModes: {},
        hiddenIds: [],
        spokenOverrides: {}
      };
    }
    if (!Array.isArray(st.aac.hiddenIds)) st.aac.hiddenIds = [];
    if (!st.aac.spokenOverrides || typeof st.aac.spokenOverrides !== 'object') st.aac.spokenOverrides = {};
    return st.aac;
  }

  function isCardHidden(cardKey) {
    if (!cardKey) return false;
    const st = getAacState();
    return st.hiddenIds.includes(cardKey);
  }

  function toggleCardHidden(cardKey) {
    if (!cardKey) return false;
    const st = getAacState();
    const idx = st.hiddenIds.indexOf(cardKey);
    let nowHidden = false;
    if (idx >= 0) {
      st.hiddenIds.splice(idx, 1);
      nowHidden = false;
    } else {
      st.hiddenIds.push(cardKey);
      nowHidden = true;
    }
    global.KlidnaStorage.save();
    return nowHidden;
  }

  function getSpokenTextForCard(card) {
    if (!card) return '';
    if (card.spokenText && String(card.spokenText).trim()) {
      return String(card.spokenText).trim();
    }
    const st = getAacState();
    const ov = st.spokenOverrides && card.key ? st.spokenOverrides[card.key] : '';
    if (ov && String(ov).trim()) return String(ov).trim();
    return card.slovo || '';
  }

  /* ---------- Sestavení sjednoceného katalogu ze všech 160+ autorských SVG ---------- */

  function buildSvgDictionary() {
    const map = new Map();
    const put = (word, svg, role) => {
      if (!word || !svg) return;
      const key = global.KlidnaMedia.makeWordKey(word);
      if (key && !map.has(key)) {
        map.set(key, { slovo: word, svg, role: role || 'noun' });
      }
    };

    if (Array.isArray(global.WORDS_DATA)) {
      global.WORDS_DATA.forEach((w) => put(w.slovo, w.fallbackSvg, w.aacRole));
    }
    if (Array.isArray(global.AAC_PACKS)) {
      global.AAC_PACKS.forEach((pack) => {
        (pack.words || []).forEach((w) => put(w.slovo, w.svg, w.aacRole));
      });
    }
    if (Array.isArray(global.WORD_PACKS)) {
      global.WORD_PACKS.forEach((pack) => {
        (pack.words || []).forEach((w) => put(w.slovo, w.svg, w.aacRole));
      });
    }
    if (Array.isArray(global.ALPHABET_DATA) && typeof global.getAlphabetWordSvg === 'function') {
      global.ALPHABET_DATA.forEach((a) => put(a.word, global.getAlphabetWordSvg(a.id), 'noun'));
    }
    return map;
  }

  function makeFallbackLetterSvg(word, role) {
    const first = String(word || '?').trim().charAt(0).toUpperCase() || '?';
    const bgMap = {
      who: '#faf5e6', action: '#eff6ee', noun: '#fbf3ec',
      place: '#eef5f9', desc: '#f3eff8', social: '#faf0eb'
    };
    const bg = bgMap[role] || '#eef5f9';
    return `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">`
      + `<rect x="8" y="8" width="64" height="64" rx="16" fill="${bg}" stroke="#3c5a6e" stroke-width="2.2"/>`
      + `<text x="40" y="51" text-anchor="middle" font-family="system-ui,sans-serif" font-size="32" font-weight="700" fill="#2c3e44">${first}</text>`
      + `</svg>`;
  }

  function getCatalog() {
    if (catalogCache) return catalogCache;

    const svgByKey = buildSvgDictionary();
    const byFolder = {};
    FOLDERS.forEach((f) => { byFolder[f.id] = []; });

    const seenInFolder = {};
    FOLDERS.forEach((f) => { seenInFolder[f.id] = new Set(); });

    const pushToFolder = (folderId, item) => {
      if (!byFolder[folderId] || !item || !item.slovo) return;
      const key = item.key || global.KlidnaMedia.makeWordKey(item.slovo);
      if (!key || seenInFolder[folderId].has(key)) return;
      seenInFolder[folderId].add(key);
      const dict = svgByKey.get(key);
      byFolder[folderId].push({
        id: item.id || key,
        key,
        slovo: item.slovo,
        role: item.role || (dict && dict.role) || 'noun',
        svg: item.svg || (dict && dict.svg) || makeFallbackLetterSvg(item.slovo, item.role),
        folder: folderId,
        isCustom: false
      });
    };

    // 1. Pevné jádro (12 slov)
    const coreCards = CORE_SPECS.map((spec) => {
      const key = global.KlidnaMedia.makeWordKey(spec.slovo);
      const dict = svgByKey.get(key);
      return {
        id: `core-${key}`,
        key,
        slovo: spec.slovo,
        role: spec.role,
        start: spec.start,
        svg: (dict && dict.svg) || makeFallbackLetterSvg(spec.slovo, spec.role),
        folder: 'Jádrová komunikace',
        isCustom: false
      };
    });

    // 1b. Rychlé potřeby (Záchod, Pauza, Bolí mě — stálé 3 karty mimo Jádro)
    const needsCards = NEEDS_SPECS.map((spec) => {
      const key = global.KlidnaMedia.makeWordKey(spec.slovo);
      const dict = svgByKey.get(key);
      return {
        id: `need-${key}`,
        key,
        slovo: spec.slovo,
        role: spec.role,
        defaultSpoken: spec.defaultSpoken || '',
        svg: (dict && dict.svg) || makeFallbackLetterSvg(spec.slovo, spec.role),
        folder: 'Rychlé potřeby',
        isCustom: false
      };
    });

    // 2. WORDS_DATA podle kategorií
    if (Array.isArray(global.WORDS_DATA)) {
      global.WORDS_DATA.forEach((w) => {
        if (w.kategorie === 'Jídlo') pushToFolder('Jídlo', { id: w.id, slovo: w.slovo, role: w.aacRole || 'noun', svg: w.fallbackSvg });
        else if (w.kategorie === 'Hračky') pushToFolder('Hračky', { id: w.id, slovo: w.slovo, role: w.aacRole || 'noun', svg: w.fallbackSvg });
        else if (w.kategorie === 'Doma') pushToFolder('Doma', { id: w.id, slovo: w.slovo, role: w.aacRole || 'noun', svg: w.fallbackSvg });
        else if (w.kategorie === 'Zvířata') pushToFolder('Zvířata', { id: w.id, slovo: w.slovo, role: w.aacRole || 'noun', svg: w.fallbackSvg });
      });
    }

    // 3. Doplnění Jídla z ALPHABET_DATA (oblíbené dětské potraviny)
    const extraFoodIds = ['b', 'c', 'h', 'm', 'o', 'r', 't', 'z'];
    if (Array.isArray(global.ALPHABET_DATA) && typeof global.getAlphabetWordSvg === 'function') {
      const foodWords = new Set(['banán', 'citrón', 'hruška', 'mrkev', 'okurka', 'rohlík', 'třešně', 'zmrzlina', 'dort', 'jahoda', 'koláč']);
      global.ALPHABET_DATA.forEach((a) => {
        if (foodWords.has(String(a.word || '').toLowerCase()) || extraFoodIds.includes(a.id) && foodWords.has(String(a.word || '').toLowerCase())) {
          pushToFolder('Jídlo', { id: `al-${a.id}`, slovo: a.word, role: 'noun', svg: global.getAlphabetWordSvg(a.id) });
        }
      });
    }

    // 4. WORD_PACKS do tématických složek
    if (Array.isArray(global.WORD_PACKS)) {
      global.WORD_PACKS.forEach((pack) => {
        let target = null;
        let defaultRole = 'noun';
        if (pack.id === 'pack-family') { target = 'Lidé a pocity'; defaultRole = 'who'; }
        else if (pack.id === 'pack-feelings') { target = 'Lidé a pocity'; defaultRole = 'desc'; }
        else if (pack.id === 'pack-verbs') { target = 'Lidé a pocity'; defaultRole = 'action'; }
        else if (pack.id === 'pack-trains') { target = 'Hračky'; defaultRole = 'noun'; }
        else if (pack.id === 'pack-zoo' || pack.id === 'pack-dinos') { target = 'Zvířata'; defaultRole = 'noun'; }
        else if (pack.id === 'pack-body') { target = 'Doma'; defaultRole = 'noun'; }
        if (!target) return;

        (pack.words || []).forEach((w) => {
          pushToFolder(target, { id: w.id, slovo: w.slovo, role: w.aacRole || defaultRole, svg: w.svg });
        });
      });
    }

    // 5. AAC_PACKS (režimové do Doma, předložky + protiklady do Kde & Jaký)
    if (Array.isArray(global.AAC_PACKS)) {
      global.AAC_PACKS.forEach((pack) => {
        const target = pack.id === 'pack-aac-comm' ? 'Doma' : 'Kde a jaký';
        (pack.words || []).forEach((w) => {
          pushToFolder(target, { id: w.id, slovo: w.slovo, role: w.aacRole, svg: w.svg });
        });
      });
    }

    // 6. Barvy do Kde & Jaký
    if (Array.isArray(global.COLOR_SWATCHES) && typeof global.buildColorSwatchSvg === 'function') {
      global.COLOR_SWATCHES.forEach((sw) => {
        pushToFolder('Kde a jaký', {
          id: `col-${sw.key}`,
          slovo: sw.label,
          role: 'desc',
          svg: global.buildColorSwatchSvg(sw.hex)
        });
      });
    }

    // 7. Sdílený balíček 📅 Čas (Včera, Dnes, Zítra + 7 dní + 4 roční období z data-cas.js)
    if (global.CALENDAR_DATA) {
      (global.CALENDAR_DATA.TIME_RELATIONS || []).forEach((tr) => {
        pushToFolder('Čas', { id: tr.id, slovo: tr.slovo, role: tr.aacRole || 'place', svg: tr.svg });
      });
      (global.CALENDAR_DATA.DAYS_OF_WEEK || []).forEach((d) => {
        pushToFolder('Čas', { id: d.id, slovo: d.name, role: 'place', svg: d.svg });
      });
      (global.CALENDAR_DATA.SEASONS || []).forEach((s) => {
        pushToFolder('Čas', { id: `sea-${s.id}`, slovo: s.name, role: 'place', svg: s.svg });
      });
    }

    catalogCache = { coreCards, needsCards, byFolder, svgByKey };
    return catalogCache;
  }

  function resolveSymbolSvg(symbolKey, role) {
    if (!symbolKey) return '';
    const { svgByKey } = getCatalog();
    if (svgByKey.has(symbolKey)) return svgByKey.get(symbolKey).svg || '';
    if (symbolKey.startsWith('tpl:') && typeof global.buildAacCardSvg === 'function') {
      const tplId = symbolKey.slice(4);
      if (global.AAC_TEMPLATES && global.AAC_TEMPLATES[tplId]) {
        return global.buildAacCardSvg(tplId, role || global.AAC_TEMPLATES[tplId].defaultRole);
      }
    }
    return '';
  }

  function getSymbolCatalog() {
    const { svgByKey, byFolder, coreCards, needsCards } = getCatalog();
    const folderByKey = new Map();
    coreCards.forEach((c) => folderByKey.set(c.key, 'Jádro'));
    needsCards.forEach((c) => { if (!folderByKey.has(c.key)) folderByKey.set(c.key, 'Doma'); });
    Object.keys(byFolder).forEach((fid) => {
      (byFolder[fid] || []).forEach((c) => {
        if (!folderByKey.has(c.key)) folderByKey.set(c.key, fid);
      });
    });

    const items = [];
    svgByKey.forEach((entry, key) => {
      if (!entry || !entry.svg) return;
      items.push({
        key,
        slovo: entry.slovo,
        role: entry.role || 'noun',
        group: folderByKey.get(key) || 'Ostatní',
        svg: entry.svg
      });
    });
    items.sort((a, b) => String(a.slovo || '').localeCompare(String(b.slovo || ''), 'cs'));
    return items;
  }

  function getCustomWordCards() {
    const st = global.KlidnaStorage.getState();
    const list = Array.isArray(st.customWords) ? st.customWords : [];
    const { svgByKey } = getCatalog();
    return list.map((w) => {
      const key = w.mediaKey || global.KlidnaMedia.makeWordKey(w.slovo);
      const role = w.aacRole || 'noun';
      const chosenSvg = w.symbolKey ? resolveSymbolSvg(w.symbolKey, role) : '';
      const dict = svgByKey.get(key);
      const realSvg = chosenSvg || (dict && dict.svg) || '';
      return {
        id: w.id,
        customId: w.id,
        key,
        slovo: w.slovo,
        spokenText: w.spokenText || '',
        symbolKey: w.symbolKey || '',
        role,
        svg: realSvg || makeFallbackLetterSvg(w.slovo, role),
        hasRealSvg: Boolean(realSvg),
        folder: w.kategorie || 'Moje karty',
        isCustom: true
      };
    });
  }

  function getCardsForFolder(folderId) {
    const { coreCards, byFolder } = getCatalog();
    const customCards = getCustomWordCards();

    if (folderId === 'Moje karty') {
      // Vlastní karty rodiče + všechny vestavěné karty, kterým rodič přidal vlastní fotku nebo hlas
      const result = [];
      const seen = new Set();
      customCards.forEach((c) => {
        if (!seen.has(c.key)) { seen.add(c.key); result.push(c); }
      });

      const scanBuiltIn = (list) => {
        list.forEach((c) => {
          if (seen.has(c.key)) return;
          if (global.KlidnaMedia.hasImage(c.key) || global.KlidnaMedia.hasAudio(c.key)) {
            seen.add(c.key);
            result.push(c);
          }
        });
      };
      scanBuiltIn(coreCards);
      Object.keys(byFolder).forEach((fid) => scanBuiltIn(byFolder[fid]));
      return result;
    }

    // V běžné složce dáme vlastní karty z té složky na začátek (rodič je hned vidí)
    const folderCustom = customCards.filter((c) => c.folder === folderId);
    const seen = new Set(folderCustom.map((c) => c.key));
    const builtIn = (byFolder[folderId] || []).filter((c) => !seen.has(c.key));
    return folderCustom.concat(builtIn);
  }

  function findCardByKey(cardKey, folderHint) {
    const { coreCards, needsCards, byFolder } = getCatalog();
    const custom = getCustomWordCards();
    const customHit = custom.find((c) => c.key === cardKey);
    if (customHit) return customHit;
    const coreHit = coreCards.find((c) => c.key === cardKey);
    if (coreHit) return coreHit;
    const needHit = (needsCards || []).find((c) => c.key === cardKey);
    if (needHit) return needHit;
    if (folderHint && byFolder[folderHint]) {
      const fHit = byFolder[folderHint].find((c) => c.key === cardKey);
      if (fHit) return fHit;
    }
    const keys = Object.keys(byFolder);
    for (let i = 0; i < keys.length; i++) {
      const hit = byFolder[keys[i]].find((c) => c.key === cardKey);
      if (hit) return hit;
    }
    return null;
  }

  /* ---------- Vykreslování obrazovky AAK komunikátoru ---------- */

  function renderCardHtml(card, extraClass) {
    const { escapeHtml } = global.KlidnaI18n;
    const hidden = isCardHidden(card.key);

    // Maskování karet (Motor Planning): v dětském pohledu zůstane prázdný klidný slot bez posunu ostatních karet!
    if (hidden && !editMode) {
      return `<div class="aac-tile aac-tile-masked${extraClass ? ` ${extraClass}` : ''}" data-aac-masked="${escapeHtml(card.key)}" aria-hidden="true"></div>`;
    }

    const visual = global.KlidnaMedia.renderVisualHtml(card.key, card.svg);
    const hasVoice = global.KlidnaMedia.hasAudio(card.key);
    const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
    const micIco = global.KlidnaIcons ? global.KlidnaIcons.svg('mic') : '';
    const eyeIco = global.KlidnaIcons ? global.KlidnaIcons.svg(hidden ? 'eye' : 'eye-off') : '';
    const editBadge = editMode
      ? `<span class="aac-card-edit-badge" aria-hidden="true">${camIco}${hasVoice ? micIco : ''}</span>`
        + `<span class="aac-card-hide-btn${hidden ? ' is-unhide' : ''}" role="button" tabindex="0" data-aac-toggle-hide="${escapeHtml(card.key)}" title="${hidden ? 'Zobrazit kartu dítěti' : 'Skrýt kartu (místo zůstane volné)'}" aria-label="${hidden ? 'Zobrazit kartu' : 'Skrýt kartu'} ${escapeHtml(card.slovo)}">${eyeIco}</span>`
      : '';
    const hiddenPill = (editMode && hidden)
      ? '<span class="aac-hidden-pill">Skryto</span>'
      : '';
    return `
      <button type="button"
        class="aac-tile${extraClass ? ` ${extraClass}` : ''}${editMode ? ' is-editing' : ''}${hidden ? ' is-hidden-card' : ''}"
        data-aac-key="${escapeHtml(card.key)}"
        data-aac-folder="${escapeHtml(card.folder || '')}"
        data-role="${escapeHtml(card.role || 'noun')}">
        ${editBadge}
        ${hiddenPill}
        <span class="aac-tile-visual" aria-hidden="true">${visual}</span>
        <span class="aac-tile-label">${escapeHtml(card.slovo)}</span>
      </button>
    `;
  }

  function renderTopToolbar() {
    const st = getAacState();
    const editBtn = document.getElementById('btn-aac-edit-mode');
    if (editBtn) {
      editBtn.setAttribute('aria-pressed', editMode ? 'true' : 'false');
      if (global.KlidnaIcons) {
        global.KlidnaIcons.setButton(editBtn, editMode ? 'check' : 'camera', editMode ? 'Hotovo (ukončit úpravy)' : 'Upravit karty');
      } else {
        editBtn.textContent = editMode ? 'Hotovo (ukončit úpravy)' : 'Upravit karty';
      }
    }
    const densSeg = document.getElementById('aac-density-seg');
    if (densSeg) {
      densSeg.querySelectorAll('[data-aac-density]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.aacDensity === st.density ? 'true' : 'false');
      });
    }
    const barToggle = document.getElementById('btn-aac-toggle-strip');
    if (barToggle) {
      barToggle.setAttribute('aria-pressed', st.showSentenceBar ? 'true' : 'false');
      barToggle.textContent = st.showSentenceBar ? 'Proužek věty: Zap' : 'Proužek věty: Vyp';
    }
    const fringeToggle = document.getElementById('btn-aac-toggle-fringe');
    if (fringeToggle) {
      const hidden = Boolean(st.hideFringeFolders);
      fringeToggle.setAttribute('aria-pressed', hidden ? 'false' : 'true');
      fringeToggle.textContent = hidden ? 'Složky: Vyp (jen jádro)' : 'Složky: Zap';
    }
  }

  function renderSentenceStrip() {
    const wrap = document.getElementById('aac-sentence-bar');
    const track = document.getElementById('aac-sentence-track');
    const st = getAacState();
    if (!wrap || !track) return;

    wrap.classList.toggle('hidden', !st.showSentenceBar);
    if (!st.showSentenceBar) return;

    const { escapeHtml } = global.KlidnaI18n;
    const chipsHtml = sentenceItems.map((it, idx) => {
      const vis = global.KlidnaMedia.renderVisualHtml(it.key, it.svg, { noBridgeBadge: true });
      return `
        <div class="aac-strip-chip" data-strip-idx="${idx}" data-role="${escapeHtml(it.role)}" role="button" tabindex="0" title="Klepnutím přečteš „${escapeHtml(it.slovo)}“, stažením dolů odlepíš">
          <button type="button" class="aac-strip-remove-btn" data-strip-remove="${idx}" aria-label="Odebrat ${escapeHtml(it.slovo)}" title="Odebrat kartičku">×</button>
          <span class="aac-strip-pic" aria-hidden="true">${vis}</span>
          <span class="aac-strip-word">${escapeHtml(it.slovo)}</span>
        </div>
      `;
    }).join('');

    const slotHtml = sentenceItems.length < MAX_SENTENCE_CARDS
      ? `<span class="aac-zeigarnik-slot" aria-hidden="true">${sentenceItems.length === 0 ? 'Klepni nebo přetáhni kartičku…' : '+ další slovo'}</span>`
      : '';

    track.innerHTML = chipsHtml + slotHtml;

    const speakBtn = document.getElementById('btn-aac-speak-sentence');
    const backBtn = document.getElementById('btn-aac-backspace');
    const clearBtn = document.getElementById('btn-aac-clear');
    const empty = sentenceItems.length === 0;
    if (speakBtn) speakBtn.disabled = empty;
    if (backBtn) backBtn.disabled = empty;
    if (clearBtn) clearBtn.disabled = empty;
  }

  function renderCoreGrid() {
    const grid = document.getElementById('aac-core-grid');
    if (!grid) return;
    const st = getAacState();
    const { coreCards } = getCatalog();
    const list = st.density === 'start' ? coreCards.filter((c) => c.start) : coreCards;
    grid.classList.toggle('is-start-grid', st.density === 'start');
    grid.innerHTML = list.map((c) => renderCardHtml(c, 'is-core')).join('');
  }

  function renderNeedsRow() {
    const panel = document.getElementById('aac-needs-panel');
    const grid = document.getElementById('aac-needs-grid');
    if (!panel || !grid) return;
    const st = getAacState();
    const show = st.showNeedsRow !== false;
    panel.classList.toggle('hidden', !show);
    if (!show) return;
    const { needsCards } = getCatalog();
    grid.innerHTML = (needsCards || []).map((c) => renderCardHtml(c, 'is-need')).join('');
  }

  function renderFolderTabs() {
    const bar = document.getElementById('aac-folder-tabs');
    if (!bar) return;
    const { escapeHtml } = global.KlidnaI18n;
    bar.innerHTML = FOLDERS.map((f) => {
      const active = f.id === activeFolder;
      const icoHtml = global.KlidnaIcons ? global.KlidnaIcons.svg(f.icon) : '';
      return `
        <button type="button" class="aac-folder-tab${active ? ' is-active' : ''}" data-aac-tab="${escapeHtml(f.id)}" aria-pressed="${active ? 'true' : 'false'}">
          ${icoHtml}<span class="ui-btn-lbl">${escapeHtml(f.label)}</span>
        </button>
      `;
    }).join('');
  }

  function renderFringeGrid() {
    const grid = document.getElementById('aac-fringe-grid');
    if (!grid) return;
    const cards = getCardsForFolder(activeFolder);
    const cardsHtml = cards.map((c) => renderCardHtml(c, '')).join('');

    let emptyHint = '';
    if (cards.length === 0 && activeFolder === 'Moje karty') {
      emptyHint = `
        <div class="aac-empty-folder">
          Zatím tu nemáš žádné vlastní fotky ani karty.
          Klepni nahoře na <strong>„Upravit / přidat karty“</strong> a vyfoť první oblíbenou věc (třeba hrníček nebo babičku).
        </div>
      `;
    }

    const addTileHtml = editMode
      ? `<button type="button" class="aac-tile aac-tile-add parent-only-ui" id="btn-aac-add-custom" data-aac-add="1">
           <span class="aac-add-plus" aria-hidden="true">＋</span>
           <span class="aac-tile-label">Nová karta</span>
         </button>`
      : '';

    grid.innerHTML = emptyHint + cardsHtml + addTileHtml;
  }

  function renderAll() {
    renderTopToolbar();
    const isMatch = aacViewMode === 'match';
    document.querySelectorAll('#aac-mode-seg [data-aac-view-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.aacViewMode === aacViewMode ? 'true' : 'false');
    });
    const commStage = document.getElementById('aac-comm-stage');
    const matchStage = document.getElementById('aac-match-stage');
    if (commStage) commStage.classList.toggle('hidden', isMatch);
    if (matchStage) matchStage.classList.toggle('hidden', !isMatch);

    // Tlačítka specifická jen pro komunikátor schováme v režimu tréninku (čistý prostor)
    const newCardBtn = document.getElementById('btn-aac-new-card');
    const editBtn = document.getElementById('btn-aac-edit-mode');
    const stripBtn = document.getElementById('btn-aac-toggle-strip');
    const fringeBtn = document.getElementById('btn-aac-toggle-fringe');
    const densSeg = document.getElementById('aac-density-seg');
    if (newCardBtn) newCardBtn.classList.toggle('hidden', isMatch);
    if (editBtn) editBtn.classList.toggle('hidden', isMatch);
    if (stripBtn) stripBtn.classList.toggle('hidden', isMatch);
    if (fringeBtn) fringeBtn.classList.toggle('hidden', isMatch);
    if (densSeg) densSeg.classList.toggle('hidden', isMatch);

    if (isMatch) {
      renderMatchStage();
      if (global.KlidnaNudge) {
        if (getMatchableCards().length >= 2) {
          global.KlidnaNudge.arm({
            module: 'match',
            getPrompt: () => 'spojíme fotku se správným obrázkem?',
            highlightSelector: '#aac-match-target-slot'
          });
        } else {
          global.KlidnaNudge.disarm();
        }
      }
      return;
    }

    // Tvrdé PAS pravidlo: v AAK komunikátoru NIKDY nepřipomínat ani nezkoušet!
    if (global.KlidnaNudge) global.KlidnaNudge.disarm();

    renderSentenceStrip();
    renderCoreGrid();
    renderNeedsRow();
    const st = getAacState();
    const fringePanel = document.getElementById('aac-fringe-panel');
    const hideFringe = Boolean(st.hideFringeFolders);
    if (fringePanel) fringePanel.classList.toggle('hidden', hideFringe);
    if (!hideFringe) {
      renderFolderTabs();
      renderFringeGrid();
    }
  }

  /* ---------- Trénink 🔗 Fotka → Symbol (Matching-to-Sample, Etapa 5.3) ---------- */

  function getMatchableCards() {
    if (!global.KlidnaMedia) return [];
    const cat = getCatalog();
    const out = [];
    const seen = new Set();
    cat.svgByKey.forEach((entry, key) => {
      if (entry && entry.svg && global.KlidnaMedia.hasImage(key)) {
        seen.add(key);
        out.push({ key, slovo: entry.slovo, svg: entry.svg, role: entry.role || 'noun' });
      }
    });
    // Zahrneme i vlastní karty rodiče, pokud mají vlastní fotku + vybraný skutečný piktogram
    getCustomWordCards().forEach((c) => {
      if (!seen.has(c.key) && c.hasRealSvg && c.svg && global.KlidnaMedia.hasImage(c.key)) {
        seen.add(c.key);
        out.push({ key: c.key, slovo: c.slovo, svg: c.svg, role: c.role || 'noun' });
      }
    });
    return out;
  }

  function shuffleArr(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function generateMatchQuestion() {
    const matchable = getMatchableCards();
    if (matchable.length < 2) {
      matchState.currentQ = null;
      return null;
    }
    const candidates = matchable.length > 1
      ? matchable.filter((c) => c.key !== matchState.lastKey)
      : matchable;
    const target = candidates[Math.floor(Math.random() * candidates.length)] || matchable[0];
    matchState.lastKey = target.key;

    const st = getAacState();
    const desired = [2, 3, 4].includes(Number(matchState.choiceCount))
      ? Number(matchState.choiceCount)
      : ([2, 3, 4].includes(Number(st.matchChoiceCount)) ? Number(st.matchChoiceCount) : 3);

    const choices = [target];
    const usedKeys = new Set([target.key]);

    // Přednostně ostatní vyfocené karty, zbytek bezpečně doplníme ze známých SVG slov
    const otherMatchable = shuffleArr(matchable.filter((c) => !usedKeys.has(c.key)));
    for (let i = 0; i < otherMatchable.length && choices.length < desired; i++) {
      choices.push(otherMatchable[i]);
      usedKeys.add(otherMatchable[i].key);
    }

    if (choices.length < desired) {
      const cat = getCatalog();
      const pool = [];
      cat.svgByKey.forEach((entry, key) => {
        if (!usedKeys.has(key) && entry && entry.svg) {
          pool.push({ key, slovo: entry.slovo, svg: entry.svg, role: entry.role || 'noun' });
        }
      });
      const extra = shuffleArr(pool);
      for (let i = 0; i < extra.length && choices.length < desired; i++) {
        choices.push(extra[i]);
        usedKeys.add(extra[i].key);
      }
    }

    const requireTap = st.matchRequireTapPhoto !== false;
    matchState.currentQ = {
      target,
      choices: shuffleArr(choices),
      wrongKeys: new Set(),
      observed: !requireTap,
      solved: false
    };
    return matchState.currentQ;
  }

  function speakMatchPrompt() {
    if (!matchState.currentQ || !matchState.currentQ.target) return Promise.resolve(false);
    const t = matchState.currentQ.target;
    if (global.KlidnaMedia) {
      return Promise.resolve(global.KlidnaMedia.playCardVoice(t.key, t.slovo, { kind: 'word' })).catch(() => false);
    }
    return Promise.resolve(false);
  }

  function renderMatchStage() {
    const bodyEl = document.getElementById('aac-match-body');
    const starEl = document.getElementById('aac-match-star-bar');
    const statusEl = document.getElementById('aac-match-status-bar');
    if (!bodyEl) return;

    const { escapeHtml } = global.KlidnaI18n;
    const st = getAacState();
    const curCh = [2, 3, 4].includes(Number(matchState.choiceCount))
      ? Number(matchState.choiceCount)
      : ([2, 3, 4].includes(Number(st.matchChoiceCount)) ? Number(st.matchChoiceCount) : 3);
    matchState.choiceCount = curCh;

    document.querySelectorAll('#aac-match-choices-seg [data-match-ch]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.matchCh) === curCh ? 'true' : 'false');
    });
    const obsBtn = document.getElementById('btn-aac-match-observe');
    if (obsBtn) {
      const req = st.matchRequireTapPhoto !== false;
      obsBtn.setAttribute('aria-pressed', req ? 'true' : 'false');
      const obsLbl = req ? 'Nejdřív fotka: Zap' : 'Nejdřív fotka: Vyp';
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(obsBtn, 'eye', obsLbl);
      else obsBtn.textContent = obsLbl;
    }

    const matchable = getMatchableCards();
    if (matchable.length < 2) {
      if (starEl) starEl.innerHTML = '';
      if (statusEl) statusEl.textContent = '';
      const suggestions = ['hrnek', 'auto', 'jablko', 'kočka']
        .filter((w) => !global.KlidnaMedia || !global.KlidnaMedia.hasImage(global.KlidnaMedia.makeWordKey(w)))
        .slice(0, 2);
      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      const palIco = global.KlidnaIcons ? global.KlidnaIcons.svg('palette') : '';
      const btnsHtml = suggestions.map((w) => {
        const label = w.charAt(0).toUpperCase() + w.slice(1);
        return `<button type="button" class="btn btn-primary" data-match-quick-photo="${escapeHtml(w)}">${camIco}<span class="ui-btn-lbl">Vyfotit ${escapeHtml(label)}</span></button>`;
      }).join('');
      const hasOne = matchable.length === 1
        ? `Už máš 1 vyfocenou věc (<strong>${escapeHtml(matchable[0].slovo)}</strong>) — vyfoť ještě 1 další a hra se hned spustí.`
        : 'Vyfoť aspoň 2 známé věci z domova (třeba hrnek a auto) — aplikace z nich hned vytvoří klidnou párovací hru.';
      bodyEl.innerHTML = `
        <div class="aac-match-empty">
          <div style="display:inline-flex;align-items:center;gap:10px;color:var(--primary);" aria-hidden="true">${camIco}<span>→</span>${palIco}</div>
          <h3 style="margin: 0; color: var(--primary);">Trénink „Fotka → Symbol“</h3>
          <p>${hasOne}</p>
          <div class="action-group">${btnsHtml}</div>
        </div>
      `;
      return;
    }

    if (!matchState.currentQ || !global.KlidnaMedia.hasImage(matchState.currentQ.target.key)) {
      generateMatchQuestion();
    }

    if (starEl && global.KlidnaStarGoal) {
      starEl.innerHTML = global.KlidnaStarGoal.renderStarsHtml(matchState.solved, matchState.goalCount);
    }

    const q = matchState.currentQ;
    if (!q) return;

    const photoUrl = global.KlidnaMedia.getImageUrl(q.target.key);
    const needsObserve = !q.observed && !q.solved;
    const slotInner = q.solved
      ? `${q.target.svg}<span style="font-size:0.9rem;">${escapeHtml(q.target.slovo)}</span>`
      : '?';

    const choicesHtml = q.choices.map((ch) => {
      const isWrong = q.wrongKeys.has(ch.key);
      const isRight = q.solved && ch.key === q.target.key;
      const cls = `aac-match-choice-card${isWrong ? ' is-wrong' : ''}${isRight ? ' is-correct' : ''}`;
      return `
        <button type="button" class="${cls}" data-match-choice="${escapeHtml(ch.key)}" ${q.solved ? 'disabled' : ''}>
          ${ch.svg}
          <span>${escapeHtml(ch.slovo)}</span>
        </button>
      `;
    }).join('');

    const observeBadge = needsObserve
      ? '<span class="aac-match-observe-pill">Klepni nejdřív sem</span>'
      : '';

    bodyEl.innerHTML = `
      <div class="aac-match-prompt-row">
        <button type="button" class="aac-match-source-card${needsObserve ? ' is-awaiting-tap' : ''}" id="btn-aac-match-source" title="Klepnutím přečteš a odemkneš výběr">
          ${observeBadge}
          <img src="${photoUrl}" alt="${escapeHtml(q.target.slovo)}" draggable="false">
          <span class="aac-match-source-label">${escapeHtml(q.target.slovo)}</span>
        </button>
        <span class="aac-match-arrow" aria-hidden="true">→</span>
        <div class="aac-match-target-slot${q.solved ? ' is-solved' : ''}" id="aac-match-target-slot" aria-label="Cílový symbol">
          ${slotInner}
        </div>
      </div>
      <div class="aac-match-choices${needsObserve ? ' is-locked-observe' : ''}" data-count="${q.choices.length}" aria-label="Vyber stejný obrázek">
        ${choicesHtml}
      </div>
    `;

    if (statusEl) {
      const ico = (n) => (global.KlidnaIcons ? global.KlidnaIcons.svg(n) : '');
      const isDoneSeries = q.solved && matchState.solved >= matchState.goalCount;
      const isNudge = !q.solved && (needsObserve || q.wrongKeys.size > 0);
      statusEl.classList.add('pas-cue');
      statusEl.classList.toggle('is-celebrate', isDoneSeries);
      statusEl.classList.toggle('is-success', q.solved && !isDoneSeries);
      statusEl.classList.toggle('is-nudge', isNudge);
      statusEl.classList.toggle('is-action', !q.solved && !isNudge);
      statusEl.innerHTML = q.solved
        ? `${ico(isDoneSeries ? 'trophy' : 'check')} <span>Správně! ${escapeHtml(q.target.slovo)} — fotka i symbol patří k sobě.</span>`
        : (needsObserve
          ? `${ico('eye')} <span>Nejdřív klepni na fotku nahoře, pak vyber stejný obrázek.</span>`
          : `${ico('play')} <span>Který kreslený obrázek je stejný jako fotka?</span>`);
    }
  }

  function handleMatchObserveTap() {
    const q = matchState.currentQ;
    if (!q) return false;
    const wasObserved = Boolean(q.observed);
    q.observed = true;
    speakMatchPrompt();
    if (!wasObserved) renderMatchStage();
    return true;
  }

  function handleMatchChoice(chosenKey) {
    const q = matchState.currentQ;
    if (!q || q.solved) return null;

    // Differential Observing Response (Etapa 5.5): brání slepému klikání bez podívání na fotku
    if (!q.observed) {
      const srcEl = document.getElementById('btn-aac-match-source');
      if (srcEl && srcEl.classList) {
        srcEl.classList.remove('klidna-nudge-pulse');
        srcEl.classList.add('klidna-nudge-pulse');
        setTimeout(() => {
          try { srcEl.classList.remove('klidna-nudge-pulse'); } catch (err) { /* ignore */ }
        }, 1600);
      }
      const now = Date.now();
      if (now - lastObserveHintTime > 1500) {
        lastObserveHintTime = now;
        if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
          global.KlidnaAudio.speak('Nejdřív klepni na fotku nahoře.', { kind: 'phrase' });
        }
      }
      return { blocked: 'observe' };
    }

    if (chosenKey !== q.target.key) {
      // Klidná PAS zpětná vazba: teplý dřevěný ťuk + 1× jemné zavrtění + pulz fotky nahoře (0 červených X)
      q.wrongKeys.add(chosenKey);
      if (global.KlidnaAudio) {
        if (typeof global.KlidnaAudio.playSoftNudge === 'function') global.KlidnaAudio.playSoftNudge();
        else global.KlidnaAudio.playSoftTap();
      }
      renderMatchStage();
      const stage = document.getElementById('aac-match-stage');
      if (stage && typeof stage.querySelector === 'function') {
        const wrongBtn = stage.querySelector(`[data-match-choice="${chosenKey}"]`);
        if (wrongBtn && wrongBtn.classList) {
          wrongBtn.classList.add('is-gentle-nope');
          setTimeout(() => {
            try { wrongBtn.classList.remove('is-gentle-nope'); } catch (_e) { /* ignore */ }
          }, 320);
        }
      }
      const srcEl = document.getElementById('btn-aac-match-source');
      if (srcEl && srcEl.classList) {
        srcEl.classList.remove('is-guide-highlight');
        srcEl.classList.add('is-guide-highlight');
        setTimeout(() => {
          try { srcEl.classList.remove('is-guide-highlight'); } catch (_e) { /* ignore */ }
        }, 1500);
      }
      if (q.wrongKeys.size === 2 && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
        global.KlidnaAudio.speak('Podívej se ještě na fotku nahoře.', { kind: 'sentence' });
      }
      return;
    }

    // Správná shoda!
    q.solved = true;
    matchState.solved += 1;
    if (global.KlidnaMedia && typeof global.KlidnaMedia.recordCardUsage === 'function') {
      global.KlidnaMedia.recordCardUsage(q.target.key, 1);
    }
    if (global.KlidnaAudio) global.KlidnaAudio.playGentleChime();
    const wordDone = speakMatchPrompt();
    renderMatchStage();

    if (matchState.advanceTimer) clearTimeout(matchState.advanceTimer);
    const doneSeries = matchState.solved >= matchState.goalCount;
    const solvedRef = q;

    Promise.race([wordDone, new Promise((r) => setTimeout(r, 3200))]).then(() => {
      if (matchState.currentQ !== solvedRef) return;
      matchState.advanceTimer = setTimeout(() => {
        matchState.advanceTimer = null;
        if (matchState.currentQ !== solvedRef) return;
        if (doneSeries) {
          const cb = matchState.onComplete;
          if (typeof cb === 'function') {
            matchState.onComplete = null;
            cb();
            return;
          }
          if (global.KlidnaReward) {
            global.KlidnaReward.celebrate({
              playChime: false,
              speak: true,
              speakDelayMs: 180,
              shouldStillSpeak: () => global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'wordsAac'
            });
          }
          matchState.solved = 0;
          generateMatchQuestion();
          renderMatchStage();
        } else {
          generateMatchQuestion();
          renderMatchStage();
        }
      }, 360);
    });
  }

  function setViewMode(mode) {
    aacViewMode = mode === 'match' ? 'match' : 'comm';
    if (aacViewMode === 'match') {
      editMode = false;
      const st = getAacState();
      matchState.choiceCount = [2, 3, 4].includes(Number(st.matchChoiceCount)) ? Number(st.matchChoiceCount) : 3;
      matchState.goalCount = [3, 5].includes(Number(st.matchGoalCount)) ? Number(st.matchGoalCount) : 3;
      if (!matchState.currentQ) generateMatchQuestion();
    }
    renderAll();
  }

  let sessionPrevViewMode = null;

  function startMatchingSession(opts) {
    const o = opts || {};
    if (matchState.advanceTimer) {
      clearTimeout(matchState.advanceTimer);
      matchState.advanceTimer = null;
    }
    if (sessionPrevViewMode === null) sessionPrevViewMode = aacViewMode;
    aacViewMode = 'match';
    editMode = false;
    const rawGoal = Math.round(Number(o.goalCount));
    matchState.goalCount = (Number.isFinite(rawGoal) && rawGoal >= 1 && rawGoal <= 20) ? rawGoal : 3;
    matchState.choiceCount = [2, 3, 4].includes(Number(o.choiceCount)) ? Number(o.choiceCount) : 3;
    matchState.solved = 0;
    matchState.currentQ = null;
    matchState.onComplete = typeof o.onComplete === 'function' ? o.onComplete : null;
    generateMatchQuestion();
    renderAll();
    if (o.speak && matchState.currentQ) {
      speakMatchPrompt();
    }
  }

  function endMatchingSession() {
    if (matchState.advanceTimer) {
      clearTimeout(matchState.advanceTimer);
      matchState.advanceTimer = null;
    }
    matchState.onComplete = null;
    if (sessionPrevViewMode !== null) {
      aacViewMode = sessionPrevViewMode;
      sessionPrevViewMode = null;
    }
  }

  function getMatchStateSnapshot() {
    return {
      viewMode: aacViewMode,
      solved: matchState.solved,
      goalCount: matchState.goalCount,
      choiceCount: matchState.choiceCount,
      currentQ: matchState.currentQ
    };
  }

  /* ---------- Interakce dítěte a rodiče ---------- */

  function handleCardTap(cardKey, folderHint) {
    const card = findCardByKey(cardKey, folderHint);
    if (!card) return;

    // V režimu úprav otevřeme rovnou sdílené CardStudio
    if (editMode) {
      openEditorForCard(card);
      return;
    }

    // Anti-spam pojistka proti zasekání při rychlém ťukání na stejnou kartu
    const now = Date.now();
    if (lastTapKey === card.key && (now - lastTapTime) < ANTI_SPAM_MS) {
      return;
    }
    lastTapKey = card.key;
    lastTapTime = now;

    // 1. Přidat do proužku věty (pokud je zapnutý)
    const spoken = getSpokenTextForCard(card);
    const st = getAacState();
    if (st.showSentenceBar && sentenceItems.length < MAX_SENTENCE_CARDS) {
      sentenceItems.push({
        key: card.key,
        slovo: card.slovo,
        spokenText: spoken,
        role: card.role,
        svg: card.svg
      });
      renderSentenceStrip();
    }

    // 2. Okamžitě přečíst (vlastní hlas rodiče -> jinak Kasandra/Jirka) + tiché počítadlo pro Žebřík fotek
    if (global.KlidnaMedia && typeof global.KlidnaMedia.recordCardUsage === 'function') {
      global.KlidnaMedia.recordCardUsage(card.key, 1);
    }
    global.KlidnaMedia.playCardVoice(card.key, spoken, { kind: 'word' });
  }

  function setSpeakingChipHighlight(activeIdx) {
    const track = document.getElementById('aac-sentence-track');
    if (!track || typeof track.querySelectorAll !== 'function') return;
    track.querySelectorAll('.aac-strip-chip').forEach((el) => {
      const idx = Number(el.dataset.stripIdx);
      el.classList.toggle('is-speaking-chip', activeIdx >= 0 && idx === activeIdx);
    });
  }

  async function speakWholeSentence() {
    if (sentenceItems.length === 0 || isSpeakingSentence) return;
    isSpeakingSentence = true;
    const highlightTimers = [];
    try {
      const items = sentenceItems.slice();
      const anyCustomAudio = items.some((it) => global.KlidnaMedia.hasAudio(it.key));
      if (!anyCustomAudio) {
        const spokenParts = items.map((it) => it.spokenText || it.slovo);
        const joined = `${spokenParts.join(' ')}.`;
        // Plynulý vizuální doprovod po čipech při zachování přirozené české větné intonace
        if (items.length === 1) {
          setSpeakingChipHighlight(0);
        } else {
          let accMs = 0;
          spokenParts.forEach((part, idx) => {
            const tId = setTimeout(() => {
              if (isSpeakingSentence) setSpeakingChipHighlight(idx);
            }, accMs);
            highlightTimers.push(tId);
            accMs += Math.max(360, Math.min(950, String(part || '').length * 85 + 180));
          });
        }
        if (global.KlidnaAudio) {
          await global.KlidnaAudio.speak(joined, { kind: 'sentence' });
        }
      } else {
        for (let i = 0; i < items.length; i++) {
          if (!isSpeakingSentence) break;
          const it = items[i];
          setSpeakingChipHighlight(i);
          await global.KlidnaMedia.playCardVoice(it.key, it.spokenText || it.slovo, { kind: 'word' });
          if (i < items.length - 1) {
            await new Promise((r) => setTimeout(r, 90));
          }
        }
      }
    } finally {
      highlightTimers.forEach((id) => clearTimeout(id));
      setSpeakingChipHighlight(-1);
      isSpeakingSentence = false;
    }
  }

  function openEditorForCard(card) {
    if (!global.KlidnaCardStudio) return;
    const st = getAacState();
    const spoken = card.spokenText || (st.spokenOverrides && st.spokenOverrides[card.key]) || '';
    const isBuiltInSpecialFolder = card.folder === 'Jádrová komunikace' || card.folder === 'Rychlé potřeby';
    global.KlidnaCardStudio.open({
      key: card.key,
      word: card.slovo,
      spokenText: spoken,
      symbolKey: card.symbolKey || '',
      fallbackSvg: card.svg,
      aacRole: card.role,
      category: isBuiltInSpecialFolder ? 'Moje karty' : card.folder,
      isNew: false,
      isCustom: Boolean(card.isCustom),
      customId: card.customId || '',
      onSaved: () => {
        renderAll();
      }
    });
  }

  function openNewCardCreator() {
    if (!global.KlidnaCardStudio) return;
    const defaultCat = FOLDERS.some((f) => f.id === activeFolder) ? activeFolder : 'Moje karty';
    global.KlidnaCardStudio.open({
      isNew: true,
      isCustom: true,
      word: '',
      spokenText: '',
      symbolKey: '',
      category: defaultCat,
      aacRole: 'noun',
      onSaved: (res) => {
        if (res && res.category && FOLDERS.some((f) => f.id === res.category)) {
          activeFolder = res.category;
        }
        renderAll();
      }
    });
  }

  function removeSentenceItemAt(idx) {
    const i = Number(idx);
    if (!Number.isInteger(i) || i < 0 || i >= sentenceItems.length) return false;
    sentenceItems.splice(i, 1);
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    renderSentenceStrip();
    return true;
  }

  function exitEditMode() {
    if (!editMode) return;
    editMode = false;
    renderAll();
  }

  /* ---------- Inicializace a navázání událostí ---------- */

  function bindEvents() {
    const view = document.getElementById('view-wordsAac');
    if (!view) return;

    const newCardBtn = document.getElementById('btn-aac-new-card');
    if (newCardBtn) {
      newCardBtn.addEventListener('click', () => {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        openNewCardCreator();
      });
    }

    const editBtn = document.getElementById('btn-aac-edit-mode');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        editMode = !editMode;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderAll();
      });
    }

    const modeSeg = document.getElementById('aac-mode-seg');
    if (modeSeg) {
      modeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-aac-view-mode]') : null;
        if (!btn) return;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        endMatchingSession();
        setViewMode(btn.dataset.aacViewMode);
      });
    }

    const matchChSeg = document.getElementById('aac-match-choices-seg');
    if (matchChSeg) {
      matchChSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-match-ch]') : null;
        if (!btn) return;
        const val = Number(btn.dataset.matchCh);
        if (![2, 3, 4].includes(val)) return;
        const st = getAacState();
        st.matchChoiceCount = val;
        matchState.choiceCount = val;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        generateMatchQuestion();
        renderMatchStage();
      });
    }

    const matchObserveBtn = document.getElementById('btn-aac-match-observe');
    if (matchObserveBtn) {
      matchObserveBtn.addEventListener('click', () => {
        const st = getAacState();
        st.matchRequireTapPhoto = !(st.matchRequireTapPhoto !== false);
        global.KlidnaStorage.save();
        if (matchState.currentQ && !st.matchRequireTapPhoto) {
          matchState.currentQ.observed = true;
        }
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderMatchStage();
      });
    }

    const matchSpeakBtn = document.getElementById('btn-aac-match-speak');
    if (matchSpeakBtn) {
      matchSpeakBtn.addEventListener('click', handleMatchObserveTap);
    }

    const matchBody = document.getElementById('aac-match-body');
    if (matchBody) {
      matchBody.addEventListener('click', (ev) => {
        const quickBtn = ev.target && ev.target.closest ? ev.target.closest('[data-match-quick-photo]') : null;
        if (quickBtn && global.KlidnaCardStudio && global.KlidnaMedia) {
          const word = quickBtn.dataset.matchQuickPhoto;
          const key = global.KlidnaMedia.makeWordKey(word);
          const cat = getCatalog();
          const entry = cat.svgByKey.get(key);
          global.KlidnaCardStudio.open({
            key,
            word: entry ? entry.slovo : word,
            fallbackSvg: entry ? entry.svg : '',
            aacRole: entry ? entry.role : 'noun',
            onSaved: () => {
              matchState.currentQ = null;
              renderMatchStage();
            }
          });
          return;
        }
        const srcBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-aac-match-source') : null;
        if (srcBtn) {
          handleMatchObserveTap();
          return;
        }
        const chBtn = ev.target && ev.target.closest ? ev.target.closest('[data-match-choice]') : null;
        if (chBtn) {
          handleMatchChoice(chBtn.dataset.matchChoice);
        }
      });
    }

    const densSeg = document.getElementById('aac-density-seg');
    if (densSeg) {
      densSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-aac-density]') : null;
        if (!btn) return;
        const st = getAacState();
        st.density = btn.dataset.aacDensity === 'start' ? 'start' : 'classic';
        global.KlidnaStorage.save();
        renderAll();
      });
    }

    const stripToggle = document.getElementById('btn-aac-toggle-strip');
    if (stripToggle) {
      stripToggle.addEventListener('click', () => {
        const st = getAacState();
        st.showSentenceBar = !st.showSentenceBar;
        global.KlidnaStorage.save();
        renderAll();
      });
    }

    const fringeToggle = document.getElementById('btn-aac-toggle-fringe');
    if (fringeToggle) {
      fringeToggle.addEventListener('click', () => {
        const st = getAacState();
        st.hideFringeFolders = !st.hideFringeFolders;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderAll();
      });
    }

    const speakBtn = document.getElementById('btn-aac-speak-sentence');
    if (speakBtn) speakBtn.addEventListener('click', speakWholeSentence);

    const backBtn = document.getElementById('btn-aac-backspace');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (sentenceItems.length === 0) return;
        sentenceItems.pop();
        renderSentenceStrip();
      });
    }

    const clearBtn = document.getElementById('btn-aac-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        isSpeakingSentence = false;
        sentenceItems = [];
        if (global.KlidnaAudio) global.KlidnaAudio.stopAll();
        if (global.KlidnaMedia) global.KlidnaMedia.stopVoicePlayback();
        renderSentenceStrip();
      });
    }

    const track = document.getElementById('aac-sentence-track');
    if (track) {
      track.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const rmBtn = ev.target && ev.target.closest ? ev.target.closest('[data-strip-remove]') : null;
        if (rmBtn) {
          ev.stopPropagation();
          removeSentenceItemAt(rmBtn.dataset.stripRemove);
          return;
        }
        const chip = ev.target && ev.target.closest ? ev.target.closest('[data-strip-idx]') : null;
        if (chip) {
          const idx = Number(chip.dataset.stripIdx);
          const item = sentenceItems[idx];
          if (item) global.KlidnaMedia.playCardVoice(item.key, item.spokenText || item.slovo, { kind: 'word' });
          return;
        }
        if (sentenceItems.length > 0) speakWholeSentence();
      });
    }

    const tabs = document.getElementById('aac-folder-tabs');
    if (tabs) {
      tabs.addEventListener('click', (ev) => {
        const tab = ev.target && ev.target.closest ? ev.target.closest('[data-aac-tab]') : null;
        if (!tab) return;
        activeFolder = tab.dataset.aacTab;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderFolderTabs();
        renderFringeGrid();
      });
    }

    // Delegovaný klik na Jádro, Rychlé potřeby i Složku
    const handleGridClick = (ev) => {
      if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
      const hideBtn = ev.target && ev.target.closest ? ev.target.closest('[data-aac-toggle-hide]') : null;
      if (hideBtn && editMode) {
        ev.stopPropagation();
        ev.preventDefault();
        toggleCardHidden(hideBtn.dataset.aacToggleHide);
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderAll();
        return;
      }
      const addBtn = ev.target && ev.target.closest ? ev.target.closest('[data-aac-add]') : null;
      if (addBtn) {
        openNewCardCreator();
        return;
      }
      const tile = ev.target && ev.target.closest ? ev.target.closest('[data-aac-key]') : null;
      if (!tile) return;
      handleCardTap(tile.dataset.aacKey, tile.dataset.aacFolder);
    };

    const coreGrid = document.getElementById('aac-core-grid');
    const needsGrid = document.getElementById('aac-needs-grid');
    const fringeGrid = document.getElementById('aac-fringe-grid');
    if (coreGrid) coreGrid.addEventListener('click', handleGridClick);
    if (needsGrid) needsGrid.addEventListener('click', handleGridClick);
    if (fringeGrid) fringeGrid.addEventListener('click', handleGridClick);

    // Sdílené přetahování „Suchý zip“ (přilepit do proužku + odlepit ven dolů)
    if (global.KlidnaDrag) {
      const sentenceBar = document.getElementById('aac-sentence-bar');
      const canDragTile = () => !editMode && getAacState().showSentenceBar;
      const onDropTile = (tileEl) => {
        if (!tileEl || !tileEl.dataset) return;
        handleCardTap(tileEl.dataset.aacKey, tileEl.dataset.aacFolder);
      };

      if (coreGrid) {
        global.KlidnaDrag.attach(coreGrid, {
          selector: '.aac-tile[data-aac-key]',
          holdMs: 0,
          canDrag: canDragTile,
          getDropTarget: () => sentenceBar,
          onDrop: onDropTile
        });
      }
      if (needsGrid) {
        global.KlidnaDrag.attach(needsGrid, {
          selector: '.aac-tile[data-aac-key]',
          holdMs: 0,
          canDrag: canDragTile,
          getDropTarget: () => sentenceBar,
          onDrop: onDropTile
        });
      }
      if (fringeGrid) {
        global.KlidnaDrag.attach(fringeGrid, {
          selector: '.aac-tile[data-aac-key]',
          holdMs: 140,
          canDrag: canDragTile,
          getDropTarget: () => sentenceBar,
          onDrop: onDropTile
        });
      }
      if (track) {
        global.KlidnaDrag.attach(track, {
          selector: '.aac-strip-chip[data-strip-idx]',
          mode: 'drag-out',
          holdMs: 0,
          canDrag: (el, ev) => !(ev.target && ev.target.closest && ev.target.closest('[data-strip-remove]')),
          getDropTarget: () => sentenceBar,
          onDrop: (chipEl) => {
            if (chipEl && chipEl.dataset) removeSentenceItemAt(chipEl.dataset.stripIdx);
          }
        });
      }
    }
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('wordsAac', {
      title: 'Nastavení: Slova & AAK',
      getTitle: () => (aacViewMode === 'match' ? 'Nastavení: Fotka → Symbol' : 'Nastavení: Komunikátor (AAK)'),
      subtitle: 'Zobrazeny jsou jen volby pro aktuální režim. Pozice karet zůstávají pevné.',
      getItems: () => {
        const aac = getAacState();
        const curDensity = aac.density === 'start' ? 'start' : 'classic';
        const curFringeVisible = aac.hideFringeFolders !== true;
        const curNeedsRow = aac.showNeedsRow !== false;
        const curStrip = aac.showSentenceBar !== false;
        const hiddenCount = Array.isArray(aac.hiddenIds) ? aac.hiddenIds.length : 0;
        const curDefMode = ['photo', 'bridge', 'bridge_reverse', 'svg'].includes(aac.defaultDisplayMode)
          ? aac.defaultDisplayMode
          : 'bridge';
        const curMatchCh = [2, 3, 4].includes(Number(aac.matchChoiceCount)) ? Number(aac.matchChoiceCount) : 3;
        const curObserve = aac.matchRequireTapPhoto !== false;

        return [
          {
            id: 'aac-density',
            type: 'segmented',
            label: 'Pevné jádro komunikátoru',
            hint: 'Pro začátečníka stačí 6 klíčových slov na stálých pozicích.',
            visible: () => aacViewMode !== 'match',
            getValue: () => curDensity,
            options: [
              { value: 'start', label: 'Start (6 karet)' },
              { value: 'classic', label: 'Klasika (12 karet)' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.density = val === 'start' ? 'start' : 'classic';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'aac-fringe',
            type: 'segmented',
            label: 'Spodní složky slov (maskování)',
            hint: 'Dočasné skrytí spodních složek nezamíchá horní jádro — dítě si udrží motorický plán.',
            visible: () => aacViewMode !== 'match',
            getValue: () => String(curFringeVisible),
            options: [
              { value: 'true', label: 'Zobrazit složky' },
              { value: 'false', label: 'Skrýt (jen jádro)' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.hideFringeFolders = val !== 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'aac-needs-row',
            type: 'segmented',
            label: 'Rychlé potřeby (Záchod, Pauza, Bolí mě)',
            hint: 'Stálý 3kartičkový pruh dostupný i při skrytých složkách — neposouvá Jádro.',
            visible: () => aacViewMode !== 'match',
            getValue: () => String(curNeedsRow),
            options: [
              { value: 'true', label: 'Zobrazit' },
              { value: 'false', label: 'Skrýt' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.showNeedsRow = val === 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          ...(hiddenCount > 0 ? [{
            id: 'aac-unhide-all',
            type: 'segmented',
            label: `Skryté karty v mřížce (${hiddenCount})`,
            hint: 'V režimu „Upravit karty“ můžeš skrývat jednotlivé karty; prázdné místo drží motorický plán.',
            visible: () => aacViewMode !== 'match',
            getValue: () => 'keep',
            options: [
              { value: 'keep', label: `Ponechat (${hiddenCount})` },
              { value: 'reset', label: 'Zobrazit všechny' }
            ],
            onChange: (val) => {
              if (val === 'reset') {
                const st = getAacState();
                st.hiddenIds = [];
                global.KlidnaStorage.save();
                renderAll();
              }
            }
          }] : []),
          {
            id: 'aac-strip',
            type: 'segmented',
            label: 'Proužek věty nahoře',
            visible: () => aacViewMode !== 'match',
            getValue: () => String(curStrip),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.showSentenceBar = val === 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'aac-default-mode',
            type: 'segmented',
            label: 'Výchozí zobrazení fotek na kartách',
            hint: 'Osa abstrakce od skutečné fotky přes Můstek až k obecnému symbolu.',
            visible: () => aacViewMode !== 'match',
            getValue: () => curDefMode,
            options: [
              { value: 'photo', label: 'Fotka' },
              { value: 'bridge', label: 'Můstek' },
              { value: 'bridge_reverse', label: 'Obrácený' },
              { value: 'svg', label: 'Symbol' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.defaultDisplayMode = val;
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'aac-match-choices',
            type: 'segmented',
            label: 'Počet karet na výběr',
            visible: () => aacViewMode === 'match',
            getValue: () => String(curMatchCh),
            options: [
              { value: '2', label: '2 karty' },
              { value: '3', label: '3 karty' },
              { value: '4', label: '4 karty' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.matchChoiceCount = Number(val) || 3;
              global.KlidnaStorage.save();
              if (aacViewMode === 'match') {
                generateMatchQuestion();
                renderMatchStage();
              }
              renderAll();
            }
          },
          {
            id: 'aac-match-observe',
            type: 'segmented',
            label: 'Nejdřív ťuknout na fotku nahoře',
            hint: 'Pozorovací reakce (Observing Response) učí dítě nejprve se podívat na vzor nahoře.',
            visible: () => aacViewMode === 'match',
            getValue: () => String(curObserve),
            options: [
              { value: 'true', label: 'Zapnuto (doporučeno)' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getAacState();
              st.matchRequireTapPhoto = val === 'true';
              global.KlidnaStorage.save();
              if (matchState && matchState.currentQ) {
                matchState.currentQ.observed = !st.matchRequireTapPhoto;
                renderMatchStage();
              }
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
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'wordsAac') {
          renderAll();
        }
      });
    }

    global.KlidnaRouter.register('wordsAac', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'chat', 'Komunikátor (AAK)');
          else titleEl.textContent = 'Komunikátor (AAK)';
        }
        renderAll();
      },
      onLeave: () => {
        isSpeakingSentence = false;
        editMode = false;
        endMatchingSession();
      }
    });
  }

  global.KlidnaWordsAacModule = {
    init,
    renderAll,
    exitEditMode,
    setViewMode,
    getMatchableCards,
    startMatchingSession,
    endMatchingSession,
    handleMatchObserveTap,
    handleMatchChoice,
    getMatchState: getMatchStateSnapshot,
    getCatalog,
    getSymbolCatalog,
    getNeedsCards: () => (getCatalog().needsCards || []).slice(),
    getCardsForFolder,
    isCardHidden,
    toggleCardHidden,
    getSpokenTextForCard,
    getSentenceItems: () => sentenceItems.slice(),
    handleCardTap,
    removeSentenceItemAt,
    clearSentence: () => { sentenceItems = []; renderSentenceStrip(); }
  };
})(window);
