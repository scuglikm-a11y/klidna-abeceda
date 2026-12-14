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

  const FOLDERS = [
    { id: 'Moje karty',   icon: '⭐', label: 'Moje' },
    { id: 'Jídlo',        icon: '🍎', label: 'Jídlo' },
    { id: 'Hračky',       icon: '🚗', label: 'Hračky' },
    { id: 'Doma',         icon: '🏠', label: 'Doma & Režim' },
    { id: 'Lidé a pocity', icon: '👨‍👩‍👧', label: 'Lidé & Pocity' },
    { id: 'Zvířata',      icon: '🐾', label: 'Zvířata' },
    { id: 'Kde a jaký',   icon: '🧭', label: 'Kde & Jaký' },
    { id: 'Čas',          icon: '📅', label: 'Čas' }
  ];

  let activeFolder = 'Jídlo';
  let editMode = false;
  let sentenceItems = []; // [{ key, slovo, role, svg }]
  let lastTapKey = '';
  let lastTapTime = 0;
  let isSpeakingSentence = false;
  let catalogCache = null; // { coreCards, byFolder, svgByKey }

  function getAacState() {
    const st = global.KlidnaStorage.getState();
    if (!st.aac || typeof st.aac !== 'object') {
      st.aac = {
        density: 'classic',       // 'start' (6 jádro) | 'classic' (12 jádro)
        showSentenceBar: true,    // true = proužek věty, false = 1 klik jen mluví
        defaultDisplayMode: 'bridge',
        cardModes: {},
        hiddenIds: []
      };
    }
    return st.aac;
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

    catalogCache = { coreCards, byFolder, svgByKey };
    return catalogCache;
  }

  function getCustomWordCards() {
    const st = global.KlidnaStorage.getState();
    const list = Array.isArray(st.customWords) ? st.customWords : [];
    const { svgByKey } = getCatalog();
    return list.map((w) => {
      const key = w.mediaKey || global.KlidnaMedia.makeWordKey(w.slovo);
      const dict = svgByKey.get(key);
      return {
        id: w.id,
        customId: w.id,
        key,
        slovo: w.slovo,
        role: w.aacRole || 'noun',
        svg: (dict && dict.svg) || makeFallbackLetterSvg(w.slovo, w.aacRole || 'noun'),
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
    const { coreCards, byFolder } = getCatalog();
    const custom = getCustomWordCards();
    const customHit = custom.find((c) => c.key === cardKey);
    if (customHit) return customHit;
    const coreHit = coreCards.find((c) => c.key === cardKey);
    if (coreHit) return coreHit;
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
    const visual = global.KlidnaMedia.renderVisualHtml(card.key, card.svg);
    const hasVoice = global.KlidnaMedia.hasAudio(card.key);
    const editBadge = editMode
      ? `<span class="aac-card-edit-badge" aria-hidden="true">📷${hasVoice ? ' 🎙' : ''}</span>`
      : '';
    return `
      <button type="button"
        class="aac-tile${extraClass ? ` ${extraClass}` : ''}${editMode ? ' is-editing' : ''}"
        data-aac-key="${escapeHtml(card.key)}"
        data-aac-folder="${escapeHtml(card.folder || '')}"
        data-role="${escapeHtml(card.role || 'noun')}">
        ${editBadge}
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
      editBtn.textContent = editMode ? '✓ Hotovo (ukončit úpravy)' : '📷 Upravit / přidat karty';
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

  function renderFolderTabs() {
    const bar = document.getElementById('aac-folder-tabs');
    if (!bar) return;
    const { escapeHtml } = global.KlidnaI18n;
    bar.innerHTML = FOLDERS.map((f) => {
      const active = f.id === activeFolder;
      return `
        <button type="button" class="aac-folder-tab${active ? ' is-active' : ''}" data-aac-tab="${escapeHtml(f.id)}" aria-pressed="${active ? 'true' : 'false'}">
          <span aria-hidden="true">${f.icon}</span> ${escapeHtml(f.label)}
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
          Klepni nahoře na <strong>„📷 Upravit / přidat karty“</strong> a vyfoť první oblíbenou věc (třeba hrníček nebo babičku).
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
    renderSentenceStrip();
    renderCoreGrid();
    renderFolderTabs();
    renderFringeGrid();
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
    const st = getAacState();
    if (st.showSentenceBar && sentenceItems.length < MAX_SENTENCE_CARDS) {
      sentenceItems.push({
        key: card.key,
        slovo: card.slovo,
        role: card.role,
        svg: card.svg
      });
      renderSentenceStrip();
    }

    // 2. Okamžitě přečíst (vlastní hlas rodiče -> jinak Kasandra/Jirka)
    global.KlidnaMedia.playCardVoice(card.key, card.slovo, { kind: 'word' });
  }

  async function speakWholeSentence() {
    if (sentenceItems.length === 0 || isSpeakingSentence) return;
    isSpeakingSentence = true;
    try {
      const anyCustomAudio = sentenceItems.some((it) => global.KlidnaMedia.hasAudio(it.key));
      if (!anyCustomAudio) {
        const joined = `${sentenceItems.map((it) => it.slovo).join(' ')}.`;
        if (global.KlidnaAudio) {
          await global.KlidnaAudio.speak(joined, { kind: 'sentence' });
        }
      } else {
        for (let i = 0; i < sentenceItems.length; i++) {
          if (!isSpeakingSentence) break;
          const it = sentenceItems[i];
          await global.KlidnaMedia.playCardVoice(it.key, it.slovo, { kind: 'word' });
          if (i < sentenceItems.length - 1) {
            await new Promise((r) => setTimeout(r, 90));
          }
        }
      }
    } finally {
      isSpeakingSentence = false;
    }
  }

  function openEditorForCard(card) {
    if (!global.KlidnaCardStudio) return;
    global.KlidnaCardStudio.open({
      key: card.key,
      word: card.slovo,
      fallbackSvg: card.svg,
      aacRole: card.role,
      category: card.folder === 'Jádrová komunikace' ? 'Moje karty' : card.folder,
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
    const defaultCat = activeFolder === 'Kde a jaký' ? 'Moje karty' : activeFolder;
    global.KlidnaCardStudio.open({
      isNew: true,
      isCustom: true,
      word: '',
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

    const editBtn = document.getElementById('btn-aac-edit-mode');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        editMode = !editMode;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderAll();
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
          if (item) global.KlidnaMedia.playCardVoice(item.key, item.slovo, { kind: 'word' });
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

    // Delegovaný klik na Jádro i Složku
    const handleGridClick = (ev) => {
      if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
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
    const fringeGrid = document.getElementById('aac-fringe-grid');
    if (coreGrid) coreGrid.addEventListener('click', handleGridClick);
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

  function init() {
    bindEvents();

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
        if (titleEl) titleEl.textContent = '🖼 Slova a komunikátor';
        renderAll();
      },
      onLeave: () => {
        isSpeakingSentence = false;
        editMode = false;
      }
    });
  }

  global.KlidnaWordsAacModule = {
    init,
    renderAll,
    exitEditMode,
    getCatalog,
    getCardsForFolder,
    getSentenceItems: () => sentenceItems.slice(),
    handleCardTap,
    removeSentenceItemAt,
    clearSentence: () => { sentenceItems = []; renderSentenceStrip(); }
  };
})(window);
