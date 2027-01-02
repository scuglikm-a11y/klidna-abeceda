/* ==========================================================================
   MODUL: 🧩 Skládání slov a vět (Hlavní hvězda v2.0)
   - Jasné viditelné tlačítko „✏️ Upravit slabiky“ (spojování M + A → [MA])
   - Žádné neviditelné tajné dvojkliky
   - Kouzelný obrázek ze všech 160+ autorských SVG (WORDS_DATA, WORD_PACKS, AAC)
   - Opravené async čtení (Přečíst pomalu / Přečíst běžně / Po slabikách)
   ========================================================================== */

(function (global) {
  'use strict';

  const undoStack = [];
  let readingMode = null; // 'slow' | 'normal' | 'syllables' | null
  let wordLookupMap = null;
  let missionSession = null; // { prompt, goalCount, count, onComplete } (Etapa 3.5)
  let suppressClickUntil = 0;
  let sfumatoSwipe = null;   // { pointerId, blockIdx, startX, startY, visited: Set<number>, active: boolean }

  /* Sestavení vyhledávací mapy kouzelných obrázků ze všech autorských SVG dat */
  function getWordLookup() {
    if (wordLookupMap) return wordLookupMap;
    wordLookupMap = new Map();
    const { stripDiacritics } = global.KlidnaI18n;

    const addEntry = (word, svg, role) => {
      if (!word || !svg) return;
      const exact = String(word).trim().toLowerCase();
      const nodia = stripDiacritics(exact);
      if (exact && !wordLookupMap.has(exact)) wordLookupMap.set(exact, { label: word, svg, role: role || '' });
      if (nodia && !wordLookupMap.has(nodia)) wordLookupMap.set(nodia, { label: word, svg, role: role || '' });
    };

    if (Array.isArray(global.WORDS_DATA)) {
      global.WORDS_DATA.forEach((w) => addEntry(w.slovo, w.fallbackSvg, w.aacRole));
    }
    if (Array.isArray(global.WORD_PACKS) && typeof global.getPackWordSvg === 'function') {
      global.WORD_PACKS.forEach((pack) => {
        (pack.words || []).forEach((w) => {
          addEntry(w.slovo, global.getPackWordSvg(w.id), w.aacRole);
        });
      });
    }
    if (Array.isArray(global.AAC_PACKS)) {
      global.AAC_PACKS.forEach((pack) => {
        (pack.words || []).forEach((c) => {
          const svg = c.svg || (typeof global.buildAacCardSvg === 'function' ? global.buildAacCardSvg(c.aacTemplate, c.aacRole) : '');
          addEntry(c.slovo, svg, c.aacRole);
        });
      });
    }
    if (Array.isArray(global.ALPHABET_DATA) && typeof global.getAlphabetWordSvg === 'function') {
      global.ALPHABET_DATA.forEach((a) => {
        addEntry(a.word, global.getAlphabetWordSvg(a.id), 'noun');
      });
    }
    if (global.CALENDAR_DATA) {
      (global.CALENDAR_DATA.TIME_RELATIONS || []).forEach((tr) => addEntry(tr.slovo, tr.svg, 'place'));
      (global.CALENDAR_DATA.DAYS_OF_WEEK || []).forEach((d) => addEntry(d.name, d.svg, 'place'));
      (global.CALENDAR_DATA.SEASONS || []).forEach((s) => addEntry(s.name, s.svg, 'place'));
      (global.CALENDAR_DATA.MONTHS || []).forEach((m) => {
        const sea = global.CALENDAR_DATA.getSeasonById(m.seasonId);
        addEntry(m.name, sea ? sea.svg : '', 'place');
      });
    }

    return wordLookupMap;
  }

  function findPictureForWord(word) {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean) return null;
    const { stripDiacritics } = global.KlidnaI18n;

    // Personalizace (Etapa 5.25): pokud dítě poskládá vlastní jméno, ukáže se jeho fotka / portrét!
    if (global.KlidnaStorage && typeof global.KlidnaStorage.getChildLearningName === 'function') {
      const ln = global.KlidnaStorage.getChildLearningName();
      const rawChild = String((global.KlidnaStorage.getState() || {}).childName || '').trim().toLowerCase();
      const lnLow = ln ? ln.word.toLowerCase() : '';
      const cleanNoDia = stripDiacritics(clean);
      const matchesChild = (lnLow && (clean === lnLow || cleanNoDia === stripDiacritics(lnLow)))
        || (rawChild && rawChild.length >= 2 && (clean === rawChild || cleanNoDia === stripDiacritics(rawChild)));
      if (matchesChild) {
        const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
        const fallbackSvg = typeof global.KlidnaStorage.getChildAvatarFallbackSvg === 'function'
          ? global.KlidnaStorage.getChildAvatarFallbackSvg()
          : '';
        const visual = (global.KlidnaMedia && typeof global.KlidnaMedia.renderVisualHtml === 'function')
          ? global.KlidnaMedia.renderVisualHtml(avKey, fallbackSvg)
          : fallbackSvg;
        return {
          label: (ln && ln.displayWord) || word,
          svg: visual,
          rawSvg: fallbackSvg,
          role: 'person',
          mediaKey: avKey
        };
      }
    }

    const map = getWordLookup();
    const base = map.get(clean) || map.get(stripDiacritics(clean)) || null;
    const mediaKey = global.KlidnaMedia ? global.KlidnaMedia.makeWordKey(clean) : '';
    const hasCustomPhoto = Boolean(mediaKey && global.KlidnaMedia && global.KlidnaMedia.hasImage(mediaKey));

    if (base) {
      const visual = (global.KlidnaMedia && mediaKey)
        ? global.KlidnaMedia.renderVisualHtml(mediaKey, base.svg)
        : base.svg;
      return { ...base, svg: visual, rawSvg: base.svg, mediaKey };
    }
    if (hasCustomPhoto) {
      return {
        label: word,
        svg: global.KlidnaMedia.renderVisualHtml(mediaKey, ''),
        rawSvg: '',
        role: 'noun',
        mediaKey
      };
    }
    return null;
  }

  function getSentState() {
    const st = global.KlidnaStorage.getState();
    if (!st.sentences || !Array.isArray(st.sentences.blocks) || st.sentences.blocks.length === 0) {
      st.sentences.blocks = [{ id: 'blk-1', letters: [], groups: [], color: '', locked: false }];
      st.sentences.activeBlockIndex = 0;
    }
    return st.sentences;
  }

  function pushUndo() {
    const s = getSentState();
    undoStack.push(JSON.stringify({ blocks: s.blocks, activeBlockIndex: s.activeBlockIndex }));
    if (undoStack.length > 30) undoStack.shift();
  }

  function performUndo() {
    if (undoStack.length === 0) return;
    const prev = JSON.parse(undoStack.pop());
    const s = getSentState();
    s.blocks = prev.blocks;
    s.activeBlockIndex = Math.max(0, Math.min(s.blocks.length - 1, prev.activeBlockIndex || 0));
    global.KlidnaStorage.save();
    renderCanvas();
  }

  function formatLetterDisplay(tok) {
    const s = getSentState();
    return s.letterCase === 'lower' ? String(tok).toLowerCase() : String(tok).toUpperCase();
  }

  /* Sanitizace skupin (slabik) bloku — seřazené, bez překryvů */
  function normalizeGroups(block) {
    const len = block.letters.length;
    const used = new Set();
    const valid = [];
    (block.groups || []).forEach((g) => {
      const sorted = Array.from(new Set(g))
        .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < len && !used.has(idx))
        .sort((a, b) => a - b);
      // Musí tvořit souvislý úsek alespoň 2 písmen
      if (sorted.length >= 2) {
        let contiguous = true;
        for (let i = 1; i < sorted.length; i++) {
          if (sorted[i] !== sorted[i - 1] + 1) contiguous = false;
        }
        if (contiguous) {
          sorted.forEach((n) => used.add(n));
          valid.push(sorted);
        }
      }
    });
    valid.sort((a, b) => a[0] - b[0]);
    block.groups = valid;
    return valid;
  }

  /* Rozdělení bloku na vykreslovací segmenty (samostatné písmeno vs. spojená slabika [M A]) */
  function buildBlockSegments(block) {
    const groups = normalizeGroups(block);
    const startMap = new Map();
    groups.forEach((g, gIdx) => startMap.set(g[0], { group: g, hue: gIdx % 4, groupIdx: gIdx }));

    const segments = [];
    let i = 0;
    while (i < block.letters.length) {
      if (startMap.has(i)) {
        const entry = startMap.get(i);
        const indices = entry.group;
        segments.push({
          type: 'group',
          indices,
          hue: entry.hue,
          groupIdx: entry.groupIdx,
          text: indices.map((idx) => block.letters[idx]).join('')
        });
        i = indices[indices.length - 1] + 1;
      } else {
        segments.push({
          type: 'single',
          index: i,
          text: block.letters[i]
        });
        i += 1;
      }
    }
    return segments;
  }

  /* ---------- Akce úprav písmen a spojování slabik ---------- */

  function addLetterToActiveBlock(tok) {
    const s = getSentState();
    const block = s.blocks[s.activeBlockIndex] || s.blocks[0];
    if (!block || block.letters.length >= 20) return;
    pushUndo();
    block.letters.push(String(tok).toUpperCase());
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.speakLetter(tok);
  }

  function addQuickSyllableToActiveBlock(sylText) {
    const s = getSentState();
    const block = s.blocks[s.activeBlockIndex] || s.blocks[0];
    const pack = global.KlidnaI18n.getPack();
    const toks = pack.tokenizeWord(sylText);
    if (!block || toks.length === 0 || block.letters.length + toks.length > 20) return;
    pushUndo();
    const startIdx = block.letters.length;
    const indices = [];
    toks.forEach((t, offset) => {
      block.letters.push(t);
      indices.push(startIdx + offset);
    });
    if (indices.length >= 2) {
      block.groups.push(indices);
      normalizeGroups(block);
    }
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.speak(sylText.toLowerCase(), { kind: 'syllable' });
  }

  function addNewWordBlock() {
    const s = getSentState();
    if (s.blocks.length >= 12) return;
    const current = s.blocks[s.activeBlockIndex];
    if (current && current.letters.length === 0) return;
    pushUndo();
    s.blocks.push({ id: `blk-${Date.now()}`, letters: [], groups: [], color: '', locked: false });
    s.activeBlockIndex = s.blocks.length - 1;
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.playSoftTap();
  }

  function removeIndicesFromBlock(bIdx, indicesToRemove) {
    const s = getSentState();
    const block = s.blocks[bIdx];
    if (!block || !Array.isArray(indicesToRemove) || indicesToRemove.length === 0) return;
    const dropSet = new Set(indicesToRemove);
    pushUndo();

    const indexMap = new Map();
    const nextLetters = [];
    block.letters.forEach((ch, oldIdx) => {
      if (!dropSet.has(oldIdx)) {
        indexMap.set(oldIdx, nextLetters.length);
        nextLetters.push(ch);
      }
    });

    const nextGroups = [];
    (block.groups || []).forEach((g) => {
      if (g.some((i) => dropSet.has(i))) return;
      const mapped = g.map((i) => indexMap.get(i)).filter((i) => Number.isInteger(i));
      if (mapped.length >= 2) nextGroups.push(mapped);
    });

    block.letters = nextLetters;
    block.groups = nextGroups;
    normalizeGroups(block);

    if (block.letters.length === 0 && s.blocks.length > 1) {
      s.blocks.splice(bIdx, 1);
      s.activeBlockIndex = Math.max(0, Math.min(s.blocks.length - 1, bIdx - 1));
    }
    if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
    global.KlidnaStorage.save();
    renderCanvas();
  }

  function backspaceActiveBlock() {
    const s = getSentState();
    const block = s.blocks[s.activeBlockIndex];
    if (!block) return;
    pushUndo();
    if (block.letters.length > 0) {
      block.letters.pop();
      normalizeGroups(block);
    } else if (s.blocks.length > 1) {
      s.blocks.splice(s.activeBlockIndex, 1);
      s.activeBlockIndex = Math.max(0, s.activeBlockIndex - 1);
    }
    global.KlidnaStorage.save();
    renderCanvas();
  }

  function clearWholeSentence() {
    pushUndo();
    const s = getSentState();
    s.blocks = [{ id: `blk-${Date.now()}`, letters: [], groups: [], color: '', locked: false }];
    s.activeBlockIndex = 0;
    stopReading();
    global.KlidnaStorage.save();
    renderCanvas();
  }

  /* 1klikové spojení dvou sousedních písmen/slabik (klepnutím na magnet 🔗 mezi nimi) */
  function joinAdjacentSegments(blockIdx, leftEndIdx, rightStartIdx) {
    const s = getSentState();
    const block = s.blocks[blockIdx];
    if (!block) return;
    if (rightStartIdx !== leftEndIdx + 1) return;
    if (leftEndIdx < 0 || rightStartIdx >= block.letters.length) return;

    const groups = normalizeGroups(block);
    const leftGroup = groups.find((g) => g.includes(leftEndIdx));
    const rightGroup = groups.find((g) => g.includes(rightStartIdx));
    const leftIndices = leftGroup ? leftGroup : [leftEndIdx];
    const rightIndices = rightGroup ? rightGroup : [rightStartIdx];

    const merged = Array.from(new Set(leftIndices.concat(rightIndices))).sort((a, b) => a - b);
    if (merged.length < 2) return;

    pushUndo();
    const mergedSet = new Set(merged);
    block.groups = groups.filter((g) => !g.some((i) => mergedSet.has(i)));
    block.groups.push(merged);
    normalizeGroups(block);

    const preview = merged.map((i) => block.letters[i]).join('');
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.speak(preview.toLowerCase(), { kind: 'syllable' });
  }

  function ungroupSyllable(blockIdx, groupIdx) {
    const s = getSentState();
    const block = s.blocks[blockIdx];
    if (!block || !block.groups || !block.groups[groupIdx]) return;
    pushUndo();
    block.groups.splice(groupIdx, 1);
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.playSoftTap();
  }

  function autoSplitActiveBlockToSyllables() {
    const s = getSentState();
    const block = s.blocks[s.activeBlockIndex];
    if (!block || block.letters.length < 2) return;
    const pack = global.KlidnaI18n.getPack();
    const syls = pack.splitToSyllables(block.letters);
    pushUndo();
    block.groups = syls
      .map((sy) => {
        const arr = [];
        for (let i = sy.start; i < sy.end; i++) arr.push(i);
        return arr;
      })
      .filter((arr) => arr.length >= 2);
    normalizeGroups(block);
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.playGentleChime();
  }

  function clearGroupsInActiveBlock() {
    const s = getSentState();
    const block = s.blocks[s.activeBlockIndex];
    if (!block) return;
    pushUndo();
    block.groups = [];
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.playSoftTap();
  }

  /* ---------- Čtení věty (opravené, plynulé, bez 2,6s zabíjejícího timeoutu) ---------- */

  function clearReadingHighlights() {
    document.querySelectorAll('#sentence-canvas .is-reading, #sentence-canvas .is-speaking').forEach((el) => {
      el.classList.remove('is-reading', 'is-speaking');
    });
  }

  function updateReadingButtons() {
    const bSlow = document.getElementById('btn-read-slow');
    const bNorm = document.getElementById('btn-read-normal');
    const bSyl = document.getElementById('btn-read-syllables');
    const setBtn = (el, icon, lbl, fb) => {
      if (!el) return;
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(el, icon, lbl);
      else el.textContent = fb;
    };
    setBtn(bSlow, readingMode === 'slow' ? 'stop' : 'play', readingMode === 'slow' ? 'Zastavit' : 'Přečíst pomalu', readingMode === 'slow' ? '⏹ Zastavit' : '▶ Přečíst pomalu');
    setBtn(bNorm, readingMode === 'normal' ? 'stop' : 'fast-forward', readingMode === 'normal' ? 'Zastavit' : 'Přečíst běžně', readingMode === 'normal' ? '⏹ Zastavit' : '▶▶ Přečíst běžně');
    setBtn(bSyl, readingMode === 'syllables' ? 'stop' : 'speaker', readingMode === 'syllables' ? 'Zastavit' : 'Po slabikách', readingMode === 'syllables' ? '⏹ Zastavit' : 'Po slabikách');
  }

  function stopReading() {
    readingMode = null;
    global.KlidnaAudio.stopAll();
    clearReadingHighlights();
    updateReadingButtons();
  }

  async function readSentenceSlow() {
    if (readingMode === 'slow') { stopReading(); return; }
    const s = getSentState();
    const items = [];
    s.blocks.forEach((b, idx) => {
      if (b.letters.length > 0) {
        items.push({ blockIdx: idx, text: b.letters.join('').toLowerCase(), kind: 'word', rate: 0.84 });
      }
    });
    if (items.length === 0) return;

    readingMode = 'slow';
    updateReadingButtons();

    await global.KlidnaAudio.speakSequence(items, {
      pauseMs: 260,
      onStep: (item) => {
        clearReadingHighlights();
        const el = document.querySelector(`#sentence-canvas .word-block[data-block-idx="${item.blockIdx}"]`);
        if (el) el.classList.add('is-reading');
      },
      onDone: () => {
        readingMode = null;
        clearReadingHighlights();
        updateReadingButtons();
      }
    });
  }

  async function readSentenceNormal() {
    if (readingMode === 'normal') { stopReading(); return; }
    const s = getSentState();
    const words = s.blocks.filter((b) => b.letters.length > 0).map((b) => b.letters.join(''));
    if (words.length === 0) return;

    readingMode = 'normal';
    updateReadingButtons();
    clearReadingHighlights();
    document.querySelectorAll('#sentence-canvas .word-block').forEach((el) => el.classList.add('is-reading'));

    await global.KlidnaAudio.speak(words.join(' '), { kind: 'sentence' });
    if (readingMode === 'normal') {
      readingMode = null;
      clearReadingHighlights();
      updateReadingButtons();
    }
  }

  async function readSentenceBySyllables() {
    if (readingMode === 'syllables') { stopReading(); return; }
    const s = getSentState();
    const pack = global.KlidnaI18n.getPack();
    const items = [];

    s.blocks.forEach((b, bIdx) => {
      if (b.letters.length === 0) return;
      const groups = normalizeGroups(b);
      if (groups.length > 0) {
        const segs = buildBlockSegments(b);
        segs.forEach((seg, sIdx) => {
          const isLetter = seg.type !== 'group';
          const spoken = isLetter && global.KlidnaAudio && typeof global.KlidnaAudio.getSpokenLetter === 'function'
            ? global.KlidnaAudio.getSpokenLetter(seg.text)
            : seg.text.toLowerCase();
          items.push({
            blockIdx: bIdx,
            segIdx: sIdx,
            text: spoken,
            kind: isLetter ? 'letter' : 'syllable'
          });
        });
      } else {
        const syls = pack.splitToSyllables(b.letters);
        syls.forEach((sy) => {
          const isSingleLetter = sy.text.length === 1 || sy.text.toUpperCase() === 'CH';
          const spoken = isSingleLetter && global.KlidnaAudio && typeof global.KlidnaAudio.getSpokenLetter === 'function'
            ? global.KlidnaAudio.getSpokenLetter(sy.text)
            : sy.text.toLowerCase();
          items.push({
            blockIdx: bIdx,
            letterRange: [sy.start, sy.end],
            text: spoken,
            kind: isSingleLetter ? 'letter' : 'syllable'
          });
        });
      }
    });

    if (items.length === 0) return;
    readingMode = 'syllables';
    updateReadingButtons();

    await global.KlidnaAudio.speakSequence(items, {
      pauseMs: 280,
      onStep: (item) => {
        clearReadingHighlights();
        if (typeof item.segIdx === 'number') {
          const el = document.querySelector(`#sentence-canvas [data-block-idx="${item.blockIdx}"][data-seg-idx="${item.segIdx}"]`);
          if (el) el.classList.add('is-speaking');
        } else if (item.letterRange) {
          for (let i = item.letterRange[0]; i < item.letterRange[1]; i++) {
            const el = document.querySelector(`#sentence-canvas .letter-tile[data-block-idx="${item.blockIdx}"][data-letter-idx="${i}"]`);
            if (el) el.classList.add('is-speaking');
          }
        }
      },
      onDone: () => {
        readingMode = null;
        clearReadingHighlights();
        updateReadingButtons();
      }
    });
  }

  /* ---------- Ukládání vět ---------- */

  function saveCurrentSentence() {
    const s = getSentState();
    const nonEmpty = s.blocks.filter((b) => b.letters.length > 0);
    if (nonEmpty.length === 0) return;
    const copy = nonEmpty.map((b) => ({
      letters: b.letters.slice(),
      groups: normalizeGroups(b).map((g) => g.slice()),
      color: b.color || ''
    }));
    s.savedSentences.unshift({ id: `sv-${Date.now()}`, blocks: copy });
    if (s.savedSentences.length > 30) s.savedSentences.pop();
    global.KlidnaStorage.save();
    renderSavedSentences();
    global.KlidnaAudio.playGentleChime();
  }

  function loadSavedSentence(savedId) {
    const s = getSentState();
    const found = s.savedSentences.find((item) => item.id === savedId);
    if (!found) return;
    pushUndo();
    s.blocks = found.blocks.map((b, idx) => ({
      id: `blk-${Date.now()}-${idx}`,
      letters: b.letters.slice(),
      groups: (b.groups || []).map((g) => g.slice()),
      color: b.color || '',
      locked: false
    }));
    s.activeBlockIndex = s.blocks.length - 1;
    global.KlidnaStorage.save();
    renderCanvas();
    global.KlidnaAudio.playSoftTap();
  }

  /* ---------- Vykreslování ---------- */

  function getPictureMode(s) {
    if (s && ['always', 'peek', 'off'].includes(s.pictureMode)) return s.pictureMode;
    return (s && s.showPictures === false) ? 'off' : 'always';
  }

  const peekRevealedBlocks = new Set();
  const peekTimers = new Map();

  function revealBlockPeek(blockId) {
    if (!blockId) return;
    peekRevealedBlocks.add(blockId);
    if (peekTimers.has(blockId)) clearTimeout(peekTimers.get(blockId));
    peekTimers.set(blockId, setTimeout(() => {
      peekRevealedBlocks.delete(blockId);
      peekTimers.delete(blockId);
      renderCanvas();
    }, 3200));
    renderCanvas();
  }

  function renderCanvas() {
    const canvas = document.getElementById('sentence-canvas');
    if (!canvas) return;
    const s = getSentState();
    const pack = global.KlidnaI18n.getPack();
    const { escapeHtml } = global.KlidnaI18n;
    const isEdit = Boolean(s.editSyllablesMode);
    const picMode = getPictureMode(s);

    canvas.innerHTML = s.blocks.map((block, bIdx) => {
      const wordStr = block.letters.join('');
      const pic = (picMode !== 'off' && wordStr.length > 0) ? findPictureForWord(wordStr) : null;
      const role = block.color || (pic && pic.role) || '';
      const activeCls = bIdx === s.activeBlockIndex ? ' is-active' : '';
      const segments = buildBlockSegments(block);

      let lettersHtml = '';
      if (segments.length === 0) {
        lettersHtml = '<span class="word-empty-hint">Klepni na písmenka dole…</span>';
      } else {
        lettersHtml = segments.map((seg, segIdx) => {
          let segHtml = '';
          if (seg.type === 'group') {
            const inner = seg.indices.map((lIdx) => {
              const tok = block.letters[lIdx];
              const vowelCls = (s.colorVowels && pack.vowels.has(tok)) ? ' is-vowel' : '';
              return `<span class="letter-tile${vowelCls}" data-block-idx="${bIdx}" data-letter-idx="${lIdx}">${escapeHtml(formatLetterDisplay(tok))}</span>`;
            }).join('');
            const splitBadge = isEdit ? `<span class="syl-split-badge" aria-hidden="true">${global.KlidnaIcons ? global.KlidnaIcons.svg('scissors') : ''}</span>` : '';
            const title = isEdit
              ? `Klepnutím rozdělíš slabiku „${seg.text}“`
              : `Klepnutím přečteš slabiku „${seg.text}“ dohromady`;
            segHtml = `<button type="button" class="syllable-chunk${isEdit ? ' is-edit' : ''}" data-hue="${seg.hue}" data-action="click-group" data-block-idx="${bIdx}" data-group-idx="${seg.groupIdx}" data-seg-idx="${segIdx}" title="${escapeHtml(title)}">${inner}${splitBadge}</button>`;
          } else {
            const tok = seg.text;
            const vowelCls = (s.colorVowels && pack.vowels.has(tok)) ? ' is-vowel' : '';
            segHtml = `<button type="button" class="letter-tile${vowelCls}" data-action="click-letter" data-block-idx="${bIdx}" data-letter-idx="${seg.index}" data-seg-idx="${segIdx}">${escapeHtml(formatLetterDisplay(tok))}</button>`;
          }

          if (isEdit && segIdx < segments.length - 1) {
            const nextSeg = segments[segIdx + 1];
            const leftEnd = seg.type === 'group' ? seg.indices[seg.indices.length - 1] : seg.index;
            const rightStart = nextSeg.type === 'group' ? nextSeg.indices[0] : nextSeg.index;
            const linkIco = global.KlidnaIcons ? global.KlidnaIcons.svg('link') : '+';
            segHtml += `<button type="button" class="syl-join-btn" data-action="join-adjacent" data-block-idx="${bIdx}" data-left-end="${leftEnd}" data-right-start="${rightStart}" title="Spojit ${escapeHtml(seg.text)} + ${escapeHtml(nextSeg.text)} do jedné slabiky">${linkIco}</button>`;
          }
          return segHtml;
        }).join('');
      }

      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      const eyeIco = global.KlidnaIcons ? global.KlidnaIcons.svg('eye') : '';
      const spkIco = global.KlidnaIcons ? global.KlidnaIcons.svg('speaker') : '';
      const camBtnHtml = (picMode !== 'off' && wordStr.length >= 2 && global.KlidnaCardStudio)
        ? `<button type="button" class="word-block-cam-btn parent-only-ui" data-action="edit-word-photo" data-block-idx="${bIdx}" title="Přidat nebo upravit vlastní fotku ke slovu „${escapeHtml(wordStr)}“">${camIco}</button>`
        : '';

      const isPeekHidden = Boolean(pic && picMode === 'peek' && !peekRevealedBlocks.has(block.id));
      let picHtml = '';
      if (pic && isPeekHidden) {
        picHtml = `<div class="word-block-pic-wrap is-cam-only">
             <button type="button" class="word-block-peek-btn" data-action="peek-block" data-block-idx="${bIdx}" title="Ukázat obrázek ke slovu ${escapeHtml(pic.label)}">${eyeIco}<span class="ui-btn-lbl">Ukázat obrázek</span></button>
             ${camBtnHtml}
           </div>`;
      } else if (pic) {
        picHtml = `<div class="word-block-pic-wrap">
             <button type="button" class="word-block-pic" data-action="speak-block" data-block-idx="${bIdx}" title="Přečíst slovo ${escapeHtml(pic.label)}">${pic.svg}</button>
             ${camBtnHtml}
           </div>`;
      } else if (camBtnHtml) {
        picHtml = `<div class="word-block-pic-wrap is-cam-only">${camBtnHtml}</div>`;
      }

      const editBarHtml = (isEdit && block.letters.length > 0)
        ? `<div class="block-edit-bar">
            <button type="button" class="mini-btn" data-action="speak-block" data-block-idx="${bIdx}">${spkIco}<span class="ui-btn-lbl">Slovo</span></button>
            <button type="button" class="mini-btn" data-action="move-left" data-block-idx="${bIdx}" ${bIdx === 0 ? 'disabled' : ''}>←</button>
            <button type="button" class="mini-btn" data-action="move-right" data-block-idx="${bIdx}" ${bIdx === s.blocks.length - 1 ? 'disabled' : ''}>→</button>
            <button type="button" class="mini-btn" data-action="delete-block" data-block-idx="${bIdx}" title="Smazat slovo">×</button>
          </div>`
        : '';

      const showInlineEraser = Boolean(s.showChildEraser) && (bIdx === s.activeBlockIndex) && (block.letters.length > 0 || s.blocks.length > 1);
      const eraserSvg = (global.KlidnaIcons && global.KlidnaIcons.ERASER_CHILD_SVG) ? global.KlidnaIcons.ERASER_CHILD_SVG : SVG_ERASER;
      const inlineEraserHtml = showInlineEraser
        ? `<button type="button" class="word-inline-eraser" data-action="backspace-block" data-block-idx="${bIdx}" aria-label="Vygumovat poslední písmenko" title="Vygumovat poslední písmenko">${eraserSvg}</button>`
        : '';

      const showSfumatoRail = !isEdit && block.letters.length >= 2;
      const activeRiderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
        ? global.KlidnaIcons.getActiveRiderId()
        : 'dot';
      const riderCls = activeRiderId !== 'dot' ? ' is-illustrated' : '';
      const riderSvgHtml = (global.KlidnaIcons && typeof global.KlidnaIcons.riderSvg === 'function')
        ? global.KlidnaIcons.riderSvg(activeRiderId)
        : '●';
      const sfumatoRailHtml = showSfumatoRail
        ? `<div class="sfumato-rail" data-sfumato-rail="word" data-block-idx="${bIdx}" aria-label="Přejeď prstem zleva doprava pro plynulé přečtení slova" title="Přejeď prstem zleva doprava">
             <span class="sfumato-rail-track" aria-hidden="true">
               <span class="sfumato-rail-fill"></span>
               <span class="sfumato-rail-end">→</span>
             </span>
             <span class="sfumato-rail-rider${riderCls}" aria-hidden="true">${riderSvgHtml}</span>
           </div>`
        : '';

      return `
        <div class="word-block${activeCls}" data-block-idx="${bIdx}"${role ? ` data-role="${escapeHtml(role)}"` : ''}>
          ${picHtml}
          <div class="word-letters-row${showSfumatoRail ? ' is-sfumato-ready' : ''}" data-block-idx="${bIdx}">${lettersHtml}${inlineEraserHtml}</div>
          ${sfumatoRailHtml}
          ${editBarHtml}
        </div>
      `;
    }).join('');

    // Přímý přerušovaný slot [ ＋ ] za posledním slovem (klepni nebo sem rovnou přetáhni písmenko!)
    const lastBlock = s.blocks[s.blocks.length - 1];
    const canAddNewWord = Boolean(lastBlock && lastBlock.letters.length > 0 && s.blocks.length < 12);
    if (canAddNewWord) {
      canvas.innerHTML += `
        <button type="button" class="word-add-slot" id="btn-canvas-new-word" data-action="add-word-block" aria-label="Nové další slovo" title="Klepni nebo sem přetáhni písmenko pro nové slovo">
          <span class="word-add-slot-plus" aria-hidden="true">＋</span>
        </button>
      `;
    }

    renderSentenceSfumatoBar();
  }

  function renderSentenceSfumatoBar() {
    const bar = document.getElementById('sfumato-sentence-bar');
    if (!bar) return;
    const s = getSentState();
    const nonEmptyCount = s.blocks.filter((b) => Array.isArray(b.letters) && b.letters.length > 0).length;
    if (s.editSyllablesMode || nonEmptyCount < 2) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    const activeRiderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
      ? global.KlidnaIcons.getActiveRiderId()
      : 'dot';
    const riderCls = activeRiderId !== 'dot' ? ' is-illustrated' : '';
    const riderSvgHtml = (global.KlidnaIcons && typeof global.KlidnaIcons.riderSvg === 'function')
      ? global.KlidnaIcons.riderSvg(activeRiderId)
      : '●';
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <span class="sfumato-sentence-lbl">Celá věta:</span>
      <div class="sfumato-rail is-sentence-rail" data-sfumato-rail="sentence" aria-label="Přejeď prstem zleva doprava pro plynulé přečtení celé věty" title="Přejeď prstem zleva doprava přes celou větu">
        <span class="sfumato-rail-track" aria-hidden="true">
          <span class="sfumato-rail-fill"></span>
          <span class="sfumato-rail-end">→</span>
        </span>
        <span class="sfumato-rail-rider${riderCls}" aria-hidden="true">${riderSvgHtml}</span>
      </div>
    `;
  }

  function renderStarGoalBar() {
    const bar = document.getElementById('sentences-star-bar');
    if (!bar) return;
    const s = getSentState();
    const { escapeHtml } = global.KlidnaI18n;
    const inMission = Boolean(missionSession);
    const target = inMission
      ? missionSession.goalCount
      : ([0, 3, 5].includes(Number(s.starGoalTarget)) ? Number(s.starGoalTarget) : 0);

    if (target <= 0 || !global.KlidnaStarGoal) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    const rawCount = inMission ? missionSession.count : s.starGoalCount;
    const count = Math.min(target, global.KlidnaStarGoal.clampCount(rawCount));
    const isComplete = count >= target;
    bar.classList.remove('hidden');
    bar.classList.toggle('is-complete', isComplete);

    const starsHtml = global.KlidnaStarGoal.renderStarsHtml(count, target, {
      interactive: true,
      label: isComplete ? `${count}/${target} Hotovo!` : `${count}/${target}`
    });

    let promptHtml = '';
    if (inMission && missionSession.prompt) {
      const pic = findPictureForWord(missionSession.prompt);
      const miniPic = pic ? `<span class="mission-prompt-svg" aria-hidden="true">${pic.svg}</span>` : '';
      promptHtml = `<span class="mission-prompt-pill">${miniPic}Úkol: <strong>${escapeHtml(missionSession.prompt)}</strong></span>`;
    }

    const starIco = global.KlidnaIcons ? global.KlidnaIcons.svg('star') : '';
    const resetIco = global.KlidnaIcons ? global.KlidnaIcons.svg('reset') : '';
    const labelTxt = isComplete
      ? `${starIco} Výborně! Úkol splněn`
      : `Ještě ${target - count}× pro splnění`;

    const actionHtml = isComplete
      ? (inMission ? '' : `<button type="button" class="btn btn-sm btn-sage" data-sent-star-action="reset">${resetIco}<span class="ui-btn-lbl">Nová série</span></button>`)
      : `<div class="action-group">
           <button type="button" class="btn btn-sm btn-primary" data-sent-star-action="add">${starIco}<span class="ui-btn-lbl">+1 splněno</span></button>
           ${inMission ? '' : `<button type="button" class="btn btn-sm parent-only-ui" data-sent-star-action="reset" title="Vynulovat sérii">${resetIco}</button>`}
         </div>`;

    bar.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
        ${promptHtml}
        <span class="sentences-star-label">${labelTxt}</span>
      </div>
      ${starsHtml}
      ${actionHtml}
    `;
  }

  function renderQuickSyllables() {
    const bar = document.getElementById('quick-syllables-bar');
    const toggleBtn = document.getElementById('btn-toggle-quick-syl');
    const s = getSentState();
    const pack = global.KlidnaI18n.getPack();
    const { escapeHtml } = global.KlidnaI18n;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', s.showQuickSyllables ? 'true' : 'false');
      toggleBtn.textContent = s.showQuickSyllables ? 'Slabiky: Zap' : 'Slabiky: Vyp';
    }
    if (!bar) return;
    bar.classList.toggle('hidden', !s.showQuickSyllables);
    if (!s.showQuickSyllables) return;

    const syls = Array.isArray(s.customQuickSyllables) ? s.customQuickSyllables : (pack.quickSyllables || []);
    bar.innerHTML = syls.map((sy) => (
      `<button type="button" class="syl-chip" data-syl="${escapeHtml(sy)}">${escapeHtml(formatLetterDisplay(sy))}</button>`
    )).join('');
  }

  // Čistá autorská dětská SVG guma pro přímé vygumování v poli slova (bez nápisů!)
  const SVG_ERASER = `<svg class="kbd-child-svg" viewBox="0 0 54 34" width="36" height="24" aria-hidden="true">`
    + `<path d="M13 17 L5 17 M9 12 L4 17 L9 22" fill="none" stroke="#3c5a6e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<g transform="translate(17, 4) rotate(-14 16 12)">`
    + `<rect x="1" y="4" width="30" height="17" rx="5" fill="#f3c5c0" stroke="#2c3e44" stroke-width="2"/>`
    + `<path d="M17 4 L26 4 C28.8 4 31 6.2 31 9 L31 16 C31 18.8 28.8 21 26 21 L17 21 Z" fill="#8fb8d4" stroke="#2c3e44" stroke-width="2"/>`
    + `</g>`
    + `</svg>`;

  function renderKeyboard() {
    const card = document.getElementById('keyboard-card');
    if (!card) return;
    const st = global.KlidnaStorage.getState();
    const s = getSentState();
    const pack = global.KlidnaI18n.getPack();
    const { escapeHtml } = global.KlidnaI18n;

    const customActive = (st.learning && Array.isArray(st.learning.activeLetters) && st.learning.activeLetters.length > 0)
      ? st.learning.activeLetters
      : null;

    const makeKey = (tok) => {
      const vowelCls = (s.colorVowels && pack.vowels.has(tok)) ? ' is-vowel' : '';
      return `<button type="button" class="kbd-key${vowelCls}" data-key-letter="${escapeHtml(tok)}">${escapeHtml(formatLetterDisplay(tok))}</button>`;
    };

    // Při zúžené začátečnické sadě (< 42 písmen) vždy čistá mřížka bez děr (i pro QWERTY!)
    if (customActive) {
      const narrowCls = customActive.length <= 14 ? ' is-narrow' : '';
      card.innerHTML = `<div class="kbd-grid-az${narrowCls}">${customActive.map(makeKey).join('')}</div>`;
      return;
    }

    if (s.keyboardLayout === 'qwerty') {
      card.innerHTML = pack.alphabetQWERTY.map((row) => (
        `<div class="kbd-row">${row.map(makeKey).join('')}</div>`
      )).join('');
    } else {
      card.innerHTML = `<div class="kbd-grid-az">${pack.alphabetAZ.map(makeKey).join('')}</div>`;
    }
  }

  function buildBlockFromSyllables(syls, idSuffix) {
    const pack = global.KlidnaI18n.getPack();
    const letters = [];
    const groups = [];
    (syls || []).forEach((syl) => {
      const toks = pack && typeof pack.tokenizeWord === 'function'
        ? pack.tokenizeWord(syl)
        : Array.from(String(syl || '').toUpperCase());
      if (!toks || toks.length === 0) return;
      const start = letters.length;
      const idxs = [];
      toks.forEach((t, offset) => {
        letters.push(t);
        idxs.push(start + offset);
      });
      if (idxs.length >= 2) groups.push(idxs);
    });
    const blk = { id: `blk-${Date.now()}-${idSuffix || 0}`, letters, groups, color: '', locked: false };
    normalizeGroups(blk);
    return blk;
  }

  function getSentenceFramesList() {
    const ln = (global.KlidnaStorage && typeof global.KlidnaStorage.getChildLearningName === 'function')
      ? global.KlidnaStorage.getChildLearningName()
      : null;
    const frames = [];
    if (ln) {
      frames.push({
        id: 'frame-ahoj-child',
        label: `AHOJ ${ln.word}`,
        isPersonalized: true,
        words: [['A', 'HOJ'], ln.syllables],
        openSlot: false
      });
      frames.push({
        id: 'frame-ja-jsem-child',
        label: `JÁ JSEM ${ln.word}`,
        isPersonalized: true,
        words: [['JÁ'], ['JSEM'], ln.syllables],
        openSlot: false
      });
    } else {
      frames.push({
        id: 'frame-ahoj-open',
        label: 'AHOJ ___',
        words: [['A', 'HOJ']],
        openSlot: true
      });
    }
    frames.push(
      { id: 'frame-mam-open',   label: 'MÁM ___',   words: [['MÁM']],      openSlot: true },
      { id: 'frame-vidim-open', label: 'VIDÍM ___', words: [['VI', 'DÍM']], openSlot: true },
      { id: 'frame-chci-open',  label: 'CHCI ___',  words: [['CHCI']],     openSlot: true }
    );
    return frames;
  }

  function applySentenceFrame(frameId) {
    const frame = getSentenceFramesList().find((f) => f.id === frameId);
    if (!frame) return false;
    const s = getSentState();
    pushUndo();
    const blocks = frame.words.map((syls, idx) => buildBlockFromSyllables(syls, idx));
    if (frame.openSlot) {
      blocks.push({ id: `blk-${Date.now()}-open`, letters: [], groups: [], color: '', locked: false });
      s.activeBlockIndex = blocks.length - 1;
    } else {
      s.activeBlockIndex = blocks.length - 1;
    }
    s.blocks = blocks;
    s.editSyllablesMode = false;
    global.KlidnaStorage.save();
    renderAll();
    const speakText = frame.words.map((ws) => ws.join('')).join(' ').toLowerCase();
    if (global.KlidnaAudio) {
      global.KlidnaAudio.playSoftTap();
      if (speakText) global.KlidnaAudio.speak(`${speakText}.`, { kind: 'sentence' });
    }
    return true;
  }

  function renderSentenceFrames() {
    const bar = document.getElementById('sentence-frames-bar');
    if (!bar) return;
    const { escapeHtml } = global.KlidnaI18n;
    const frames = getSentenceFramesList();
    bar.innerHTML = frames.map((f) => (
      `<button type="button" class="btn btn-sm sentence-frame-chip${f.isPersonalized ? ' is-personal' : ''}" data-sentence-frame="${escapeHtml(f.id)}">${escapeHtml(formatLetterDisplay(f.label))}</button>`
    )).join('');
  }

  function renderSavedSentences() {
    renderSentenceFrames();
    const listEl = document.getElementById('saved-sentences-list');
    if (!listEl) return;
    const s = getSentState();
    const { escapeHtml } = global.KlidnaI18n;

    if (!s.savedSentences || s.savedSentences.length === 0) {
      listEl.innerHTML = '<span style="color: var(--text-muted); font-size: 0.9rem;">Zatím tu nejsou uložené věty — slož větu a klepni na „Uložit větu“.</span>';
      return;
    }

    listEl.innerHTML = s.savedSentences.map((entry) => {
      const txt = entry.blocks.map((b) => b.letters.join('')).join(' ');
      return `
        <div class="saved-sentence-pill">
          <button type="button" class="saved-sentence-open" data-open-saved="${escapeHtml(entry.id)}">${escapeHtml(txt)}</button>
          <button type="button" class="mini-btn" data-del-saved="${escapeHtml(entry.id)}" title="Smazat uloženou větu">×</button>
        </div>
      `;
    }).join('');
  }

  function syncEditModeUI() {
    const s = getSentState();
    const btn = document.getElementById('btn-toggle-edit-syllables');
    const banner = document.getElementById('edit-syllables-banner');
    const isEdit = Boolean(s.editSyllablesMode);
    if (btn) {
      btn.setAttribute('aria-pressed', isEdit ? 'true' : 'false');
      btn.classList.toggle('btn-active', isEdit);
      if (global.KlidnaIcons) {
        global.KlidnaIcons.setButton(btn, isEdit ? 'check' : 'edit', isEdit ? 'Ukončit úpravy slabik' : 'Upravit slabiky');
      } else {
        btn.textContent = isEdit ? 'Ukončit úpravy slabik' : 'Upravit slabiky';
      }
    }
    if (banner) banner.classList.toggle('hidden', !isEdit);
  }

  function renderAll() {
    syncEditModeUI();
    renderStarGoalBar();
    renderCanvas();
    renderQuickSyllables();
    renderKeyboard();
    renderSavedSentences();
    updateReadingButtons();
  }

  /* ---------- Sfumato: plynulé přejetí prstem přes celé slovo (Etapa 5.5) ---------- */

  function clearSfumatoVisuals() {
    document.querySelectorAll('#sentence-canvas .is-sfumato-lit').forEach((el) => el.classList.remove('is-sfumato-lit'));
    document.querySelectorAll('#sentence-canvas .is-sfumato-current').forEach((el) => el.classList.remove('is-sfumato-current'));
    document.querySelectorAll('#sentence-canvas .word-letters-row.is-sfumato-swiping').forEach((el) => {
      el.classList.remove('is-sfumato-swiping');
      if (el.style && typeof el.style.removeProperty === 'function') {
        el.style.removeProperty('--sfumato-pct');
      }
    });
    document.querySelectorAll('.sfumato-rail.is-dragging').forEach((el) => {
      el.classList.remove('is-dragging');
      if (el.style && typeof el.style.removeProperty === 'function') {
        el.style.removeProperty('--sfumato-pct');
        el.style.removeProperty('--sfumato-t');
      }
    });
  }

  function speakWholeSentenceSfumato() {
    const s = getSentState();
    const nonEmpty = s.blocks.filter((b) => Array.isArray(b.letters) && b.letters.length > 0);
    if (nonEmpty.length === 0) return '';
    const sentenceTxt = nonEmpty.map((b) => b.letters.join('')).join(' ');
    if (!sentenceTxt) return '';

    if (getPictureMode(s) === 'peek') {
      nonEmpty.forEach((b) => {
        const w = b.letters.join('').toLowerCase();
        if (findPictureForWord(w)) revealBlockPeek(b.id);
      });
    }

    document.querySelectorAll('#sentence-canvas .word-block').forEach((el) => {
      el.classList.add('is-sfumato-done');
      setTimeout(() => {
        try { el.classList.remove('is-sfumato-done'); } catch (_e) { /* ignore */ }
      }, 1100);
    });

    if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      global.KlidnaAudio.speak(sentenceTxt, { kind: 'sentence' });
    }
    return sentenceTxt;
  }

  function speakWholeBlockSfumato(bIdx) {
    const s = getSentState();
    const blk = s.blocks[bIdx];
    if (!blk || !Array.isArray(blk.letters) || blk.letters.length === 0) return '';
    const word = blk.letters.join('').toLowerCase();
    if (!word) return '';

    // Okamžité sémantické propojení (print-referencing): v režimu „Nahlédnout“ ihned ukážeme obrázek
    if (getPictureMode(s) === 'peek' && findPictureForWord(word)) {
      revealBlockPeek(blk.id);
    }

    const blockEl = document.querySelector(`#sentence-canvas .word-block[data-block-idx="${bIdx}"]`);
    if (blockEl && blockEl.classList) {
      blockEl.classList.add('is-sfumato-done');
      setTimeout(() => {
        try { blockEl.classList.remove('is-sfumato-done'); } catch (err) { /* ignore */ }
      }, 1000);
    }

    if (global.KlidnaMedia) {
      const mk = global.KlidnaMedia.makeWordKey(word);
      if (typeof global.KlidnaMedia.recordCardUsage === 'function') global.KlidnaMedia.recordCardUsage(mk, 1);
      global.KlidnaMedia.playCardVoice(mk, word, { kind: 'word' });
    } else if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      global.KlidnaAudio.speak(word, { kind: 'word' });
    }
    return word;
  }

  function findLetterTileAtPoint(canvas, blockIdx, clientX, clientY, fallbackTarget) {
    let hit = null;
    if (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function' && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      const elAt = document.elementFromPoint(clientX, clientY);
      if (elAt && elAt.closest) {
        hit = elAt.closest(`.letter-tile[data-block-idx="${blockIdx}"]`);
      }
    }
    if (!hit && fallbackTarget && fallbackTarget.closest) {
      hit = fallbackTarget.closest(`.letter-tile[data-block-idx="${blockIdx}"]`);
    }
    if (!hit && canvas && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      const tiles = canvas.querySelectorAll(`.letter-tile[data-block-idx="${blockIdx}"]`);
      for (let i = 0; i < tiles.length; i++) {
        if (typeof tiles[i].getBoundingClientRect !== 'function') continue;
        const r = tiles[i].getBoundingClientRect();
        if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 14 && clientY <= r.bottom + 14) {
          hit = tiles[i];
          break;
        }
      }
    }
    return hit;
  }

  function bindSfumatoSwipe(canvas) {
    if (!canvas) return;

    const markTileVisited = (tileEl, swipe) => {
      if (!tileEl || !tileEl.dataset) return;
      const lIdx = Number(tileEl.dataset.letterIdx);
      if (!Number.isInteger(lIdx)) return;
      swipe.visited.add(lIdx);
      if (swipe.visited.size >= 2) {
        swipe.active = true;
        const rowEl = canvas.querySelector(`.word-letters-row[data-block-idx="${swipe.blockIdx}"]`);
        if (rowEl && rowEl.classList) {
          rowEl.classList.add('is-sfumato-swiping');
          const s = getSentState();
          const total = (s.blocks[swipe.blockIdx] && s.blocks[swipe.blockIdx].letters.length) || 2;
          const pct = Math.min(100, Math.round((swipe.visited.size / total) * 100));
          if (rowEl.style && typeof rowEl.style.setProperty === 'function') {
            rowEl.style.setProperty('--sfumato-pct', `${pct}%`);
          }
        }
        swipe.visited.forEach((idx) => {
          const el = canvas.querySelector(`.letter-tile[data-block-idx="${swipe.blockIdx}"][data-letter-idx="${idx}"]`);
          if (el && el.classList) el.classList.add('is-sfumato-lit');
        });
      }
    };

    canvas.addEventListener('pointerdown', (ev) => {
      const s = getSentState();
      if (s.editSyllablesMode) return;
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
      const tile = ev.target && ev.target.closest ? ev.target.closest('.letter-tile[data-block-idx]') : null;
      if (!tile) return;
      const bIdx = Number(tile.dataset.blockIdx);
      const lIdx = Number(tile.dataset.letterIdx);
      if (!Number.isInteger(bIdx) || !Number.isInteger(lIdx)) return;
      const blk = s.blocks[bIdx];
      if (!blk || blk.letters.length < 2) return;

      sfumatoSwipe = {
        pointerId: ev.pointerId,
        blockIdx: bIdx,
        startX: ev.clientX || 0,
        startY: ev.clientY || 0,
        visited: new Set([lIdx]),
        active: false
      };
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!sfumatoSwipe) return;
      if (sfumatoSwipe.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== sfumatoSwipe.pointerId) return;
      const s = getSentState();
      const dx = (ev.clientX || 0) - sfumatoSwipe.startX;
      const dy = (ev.clientY || 0) - sfumatoSwipe.startY;
      // Pokud je zapnutá dětská guma a dítě táhne výrazně svisle dolů, přenecháme tah odlepení kartičky
      if (s.showChildEraser && !sfumatoSwipe.active && dy > 26 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        clearSfumatoVisuals();
        sfumatoSwipe = null;
        return;
      }
      const hit = findLetterTileAtPoint(canvas, sfumatoSwipe.blockIdx, ev.clientX, ev.clientY, ev.target);
      if (hit) markTileVisited(hit, sfumatoSwipe);
    });

    const finishSwipe = (ev, cancelled) => {
      if (!sfumatoSwipe) return;
      if (sfumatoSwipe.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== sfumatoSwipe.pointerId) return;
      const swipe = sfumatoSwipe;
      sfumatoSwipe = null;
      clearSfumatoVisuals();

      if (!cancelled && swipe.active && swipe.visited.size >= 2) {
        suppressClickUntil = Date.now() + 360;
        speakWholeBlockSfumato(swipe.blockIdx);
      }
    };

    canvas.addEventListener('pointerup', (ev) => finishSwipe(ev, false));
    canvas.addEventListener('pointercancel', (ev) => finishSwipe(ev, true));
  }

  /* ---------- Eventy ---------- */

  function bindSfumatoRailInteraction() {
    let railDrag = null; // { kind: 'word' | 'sentence', railEl, blockIdx, pointerId, maxPct, moved, spoken, spokenBlockIdxs }
    let sentenceQueue = [];
    let sentenceQueueRunning = false;
    let sentenceQueueGen = 0;

    const resetSentenceQueue = () => {
      sentenceQueueGen += 1;
      sentenceQueue = [];
      sentenceQueueRunning = false;
    };

    const enqueueSyllable = (sylText, clearPending) => {
      if (!sylText) return;
      if (clearPending) sentenceQueue = [];
      sentenceQueue.push({ isSyllable: true, word: sylText });
      if (sentenceQueueRunning) return;
      sentenceQueueRunning = true;
      const myGen = sentenceQueueGen;

      (async () => {
        try {
          while (sentenceQueue.length > 0 && myGen === sentenceQueueGen) {
            const item = sentenceQueue.shift();
            if (item.isSyllable) {
              if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
                await global.KlidnaAudio.speak(item.word, { kind: 'syllable' });
              }
              continue;
            }
            const blkEl = document.querySelector(`#sentence-canvas .word-block[data-block-idx="${item.bIdx}"]`);
            if (blkEl && blkEl.classList) blkEl.classList.add('is-sfumato-done');
            if (global.KlidnaMedia && typeof global.KlidnaMedia.playCardVoice === 'function') {
              const mk = global.KlidnaMedia.makeWordKey(item.word);
              await global.KlidnaMedia.playCardVoice(mk, item.word, { kind: 'word' });
            } else if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
              await global.KlidnaAudio.speak(item.word, { kind: 'word' });
            }
            if (blkEl && blkEl.classList) {
              setTimeout(() => {
                try { blkEl.classList.remove('is-sfumato-done'); } catch (_e) { /* ignore */ }
              }, 260);
            }
          }
        } finally {
          if (myGen === sentenceQueueGen) sentenceQueueRunning = false;
        }
      })();
    };

    const enqueueSentenceWord = (bIdx, clearPending) => {
      const s = getSentState();
      const blk = s.blocks[bIdx];
      if (!blk || !Array.isArray(blk.letters) || blk.letters.length === 0) return;
      const word = blk.letters.join('').toLowerCase();
      if (!word) return;

      // Okamžitě odkryjeme obrázek v režimu „Jen po ťuknutí“ u právě obarveného slova
      if (getPictureMode(s) === 'peek' && findPictureForWord(word)) {
        revealBlockPeek(blk.id);
      }

      if (clearPending) {
        sentenceQueue = [];
      }
      sentenceQueue.push({ isSyllable: false, bIdx, word });
      if (sentenceQueueRunning) return;
      sentenceQueueRunning = true;
      const myGen = sentenceQueueGen;

      (async () => {
        try {
          while (sentenceQueue.length > 0 && myGen === sentenceQueueGen) {
            const item = sentenceQueue.shift();
            if (item.isSyllable) {
              if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
                await global.KlidnaAudio.speak(item.word, { kind: 'syllable' });
              }
              continue;
            }
            const blkEl = document.querySelector(`#sentence-canvas .word-block[data-block-idx="${item.bIdx}"]`);
            if (blkEl && blkEl.classList) blkEl.classList.add('is-sfumato-done');
            if (global.KlidnaMedia && typeof global.KlidnaMedia.playCardVoice === 'function') {
              const mk = global.KlidnaMedia.makeWordKey(item.word);
              await global.KlidnaMedia.playCardVoice(mk, item.word, { kind: 'word' });
            } else if (global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
              await global.KlidnaAudio.speak(item.word, { kind: 'word' });
            }
            if (blkEl && blkEl.classList) {
              setTimeout(() => {
                try { blkEl.classList.remove('is-sfumato-done'); } catch (_e) { /* ignore */ }
              }, 260);
            }
          }
        } finally {
          if (myGen === sentenceQueueGen) sentenceQueueRunning = false;
        }
      })();
    };

    const computePct = (railEl, clientX) => {
      if (!railEl || typeof railEl.getBoundingClientRect !== 'function') return 0;
      const r = railEl.getBoundingClientRect();
      const pad = 18;
      const span = Math.max(24, r.width - pad * 2);
      const raw = ((clientX - (r.left + pad)) / span) * 100;
      return Math.max(0, Math.min(100, Math.round(raw)));
    };

    const applyRailProgress = (drag, pct) => {
      drag.maxPct = Math.max(drag.maxPct, pct);
      if (pct >= 8) drag.moved = true;
      const ratio = (pct / 100).toFixed(4);
      if (drag.railEl && drag.railEl.style && typeof drag.railEl.style.setProperty === 'function') {
        drag.railEl.style.setProperty('--sfumato-pct', `${pct}%`);
        drag.railEl.style.setProperty('--sfumato-t', ratio);
      }
      const canvas = document.getElementById('sentence-canvas');
      if (!canvas) return;
      if (drag.kind === 'word') {
        const s = getSentState();
        const blk = s.blocks[drag.blockIdx];
        const total = (blk && blk.letters.length) || 2;
        const rowEl = canvas.querySelector(`.word-letters-row[data-block-idx="${drag.blockIdx}"]`);
        if (rowEl && rowEl.classList) {
          rowEl.classList.add('is-sfumato-swiping');
          if (rowEl.style && typeof rowEl.style.setProperty === 'function') {
            rowEl.style.setProperty('--sfumato-pct', `${pct}%`);
          }
        }

        // Pokud má slovo aspoň 2 spojené slabiky (např. [MÁ][MA]), umožníme plynulé i zpětné přejíždění po slabikách!
        // Jednotlivá nespárovaná písmenka záměrně nerozsekáváme (ochrana proti dvojímu čtení).
        const groups = blk ? normalizeGroups(blk) : [];
        const hasSyllables = groups.length >= 2;
        const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());

        if (hasSyllables) {
          drag.hasSyllables = true;
          const sylCount = groups.length;
          const segW = 90 / sylCount;
          const hyst = Math.min(3.5, segW * 0.18);
          const clampedPct = Math.min(89.9, Math.max(0, pct));
          const rawSylPos = Math.max(0, Math.min(sylCount - 1, Math.floor(clampedPct / segW)));
          let nextSylPos = drag.currentSylPos;

          if (drag.moved && pct < 92) {
            if (nextSylPos < 0) {
              nextSylPos = rawSylPos;
              drag.currentSylPos = nextSylPos;
              drag.lastSpokenAt = Date.now();
              drag.sylSpoken = true;
              suppressClickUntil = Date.now() + 360;
              const txt = groups[nextSylPos].map((i) => blk.letters[i]).join('').toLowerCase();
              enqueueSyllable(txt, false);
            } else if (rawSylPos > nextSylPos && pct >= (nextSylPos + 1) * segW + hyst) {
              for (let p = nextSylPos + 1; p <= rawSylPos; p++) {
                const txt = groups[p].map((i) => blk.letters[i]).join('').toLowerCase();
                enqueueSyllable(txt, false);
              }
              nextSylPos = rawSylPos;
              drag.currentSylPos = nextSylPos;
              drag.lastSpokenAt = Date.now();
              drag.sylSpoken = true;
              suppressClickUntil = Date.now() + 360;
            } else if (allowReverse && rawSylPos < nextSylPos && (pct <= nextSylPos * segW - hyst || pct <= 1)) {
              const now = Date.now();
              if (now - (drag.lastSpokenAt || 0) >= 180 || rawSylPos !== drag.currentSylPos) {
                nextSylPos = rawSylPos;
                drag.currentSylPos = nextSylPos;
                drag.lastSpokenAt = now;
                drag.sylSpoken = true;
                suppressClickUntil = now + 360;
                const txt = groups[nextSylPos].map((i) => blk.letters[i]).join('').toLowerCase();
                enqueueSyllable(txt, true);
              }
            }
          }

          const activeSet = new Set(nextSylPos >= 0 ? groups[nextSylPos] : []);
          const litMaxIdx = nextSylPos >= 0 ? groups[nextSylPos][groups[nextSylPos].length - 1] : -1;
          for (let i = 0; i < total; i++) {
            const tile = canvas.querySelector(`.letter-tile[data-block-idx="${drag.blockIdx}"][data-letter-idx="${i}"]`);
            if (tile && tile.classList) {
              tile.classList.toggle('is-sfumato-lit', pct >= 92 || (litMaxIdx >= 0 && i <= litMaxIdx));
              tile.classList.toggle('is-sfumato-current', pct < 92 && activeSet.has(i));
            }
          }
        } else {
          const litCount = Math.max(1, Math.min(total, Math.ceil((pct / 100) * total)));
          for (let i = 0; i < total; i++) {
            const tile = canvas.querySelector(`.letter-tile[data-block-idx="${drag.blockIdx}"][data-letter-idx="${i}"]`);
            if (tile && tile.classList) tile.classList.toggle('is-sfumato-lit', i < litCount);
          }
        }
      } else {
        // Celá věta (obousměrné čtení s 3% hysterezí a volitelným vypínačem zpětného čtení)
        const s = getSentState();
        const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
        const nonEmptyIdxs = [];
        s.blocks.forEach((b, idx) => {
          if (Array.isArray(b.letters) && b.letters.length > 0) nonEmptyIdxs.push(idx);
        });
        const total = Math.max(1, nonEmptyIdxs.length);
        const segW = 100 / total;
        const hyst = Math.min(3.5, segW * 0.18);
        const rawPos = Math.max(0, Math.min(total - 1, Math.floor((pct / 100) * total)));
        let nextPos = drag.currentWordPos;

        if (drag.moved) {
          if (nextPos < 0) {
            nextPos = rawPos;
            const bIdx = nonEmptyIdxs[nextPos];
            drag.currentWordPos = nextPos;
            drag.lastSpokenAt = Date.now();
            drag.spoken = true;
            suppressClickUntil = Date.now() + 360;
            enqueueSentenceWord(bIdx, false);
          } else if (rawPos > nextPos && (pct >= (nextPos + 1) * segW + hyst || pct >= 99)) {
            for (let p = nextPos + 1; p <= rawPos; p++) {
              enqueueSentenceWord(nonEmptyIdxs[p], false);
            }
            nextPos = rawPos;
            drag.currentWordPos = nextPos;
            drag.lastSpokenAt = Date.now();
            drag.spoken = true;
            suppressClickUntil = Date.now() + 360;
          } else if (allowReverse && rawPos < nextPos && (pct <= nextPos * segW - hyst || pct <= 1)) {
            const now = Date.now();
            if (now - (drag.lastSpokenAt || 0) >= 180 || rawPos !== drag.currentWordPos) {
              nextPos = rawPos;
              drag.currentWordPos = nextPos;
              drag.lastSpokenAt = now;
              drag.spoken = true;
              suppressClickUntil = now + 360;
              enqueueSentenceWord(nonEmptyIdxs[nextPos], true);
            }
          }
        }

        const blocks = canvas.querySelectorAll('.word-block');
        blocks.forEach((el) => {
          if (!el || !el.classList) return;
          const bIdx = Number(el.dataset && el.dataset.blockIdx);
          const pos = nonEmptyIdxs.indexOf(bIdx);
          el.classList.toggle('is-sfumato-lit', nextPos >= 0 && pos >= 0 && pos <= nextPos);
          el.classList.toggle('is-sfumato-current', nextPos >= 0 && pos === nextPos);
        });
      }
    };

    const startRail = (ev) => {
      const s = getSentState();
      if (s.editSyllablesMode) return;
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
      const railEl = ev.target && ev.target.closest ? ev.target.closest('.sfumato-rail[data-sfumato-rail]') : null;
      if (!railEl) return;
      const kind = railEl.dataset.sfumatoRail;
      const bIdx = Number(railEl.dataset.blockIdx);
      if (kind === 'word' && !Number.isInteger(bIdx)) return;

      resetSentenceQueue();
      if (typeof railEl.setPointerCapture === 'function' && ev.pointerId !== undefined) {
        try { railEl.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
      }
      railEl.classList.add('is-dragging');
      railDrag = {
        kind,
        railEl,
        blockIdx: bIdx,
        pointerId: ev.pointerId,
        maxPct: 0,
        moved: false,
        spoken: false,
        sylSpoken: false,
        hasSyllables: false,
        currentWordPos: -1,
        currentSylPos: -1,
        lastSpokenAt: 0
      };
      applyRailProgress(railDrag, computePct(railEl, ev.clientX || 0));
    };

    const moveRail = (ev) => {
      if (!railDrag) return;
      if (railDrag.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== railDrag.pointerId) return;
      const pct = computePct(railDrag.railEl, ev.clientX || 0);
      applyRailProgress(railDrag, pct);
      if (railDrag.kind === 'word' && pct >= 92 && !railDrag.spoken) {
        railDrag.spoken = true;
        resetSentenceQueue();
        suppressClickUntil = Date.now() + 360;
        speakWholeBlockSfumato(railDrag.blockIdx);
      }
    };

    const endRail = (ev, cancelled) => {
      if (!railDrag) return;
      if (railDrag.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== railDrag.pointerId) return;
      const finished = railDrag;
      railDrag = null;

      const wordFinishThreshold = finished.hasSyllables ? 88 : 70;
      if (!cancelled && finished.kind === 'word' && !finished.spoken && finished.maxPct >= wordFinishThreshold) {
        finished.spoken = true;
        resetSentenceQueue();
        suppressClickUntil = Date.now() + 360;
        speakWholeBlockSfumato(finished.blockIdx);
      } else if (!cancelled && !finished.moved && finished.railEl && finished.railEl.classList) {
        // Bezchybová nápověda při prostém ťuknutí: jemně poskočí doprava a ukáže směr tahu
        finished.railEl.classList.remove('is-nudge-hint');
        finished.railEl.classList.add('is-nudge-hint');
        setTimeout(() => {
          try { finished.railEl.classList.remove('is-nudge-hint'); } catch (_e) { /* ignore */ }
        }, 500);
      }

      if (finished.spoken && finished.railEl) {
        const keepEl = finished.railEl;
        if (finished.kind === 'word' && keepEl.style && typeof keepEl.style.setProperty === 'function') {
          keepEl.style.setProperty('--sfumato-pct', '100%');
          keepEl.style.setProperty('--sfumato-t', '1');
        }
        setTimeout(() => {
          clearSfumatoVisuals();
        }, 620);
      } else {
        clearSfumatoVisuals();
      }
    };

    const canvas = document.getElementById('sentence-canvas');
    const sentBar = document.getElementById('sfumato-sentence-bar');
    if (canvas) canvas.addEventListener('pointerdown', startRail);
    if (sentBar) sentBar.addEventListener('pointerdown', startRail);
    document.addEventListener('pointermove', moveRail);
    document.addEventListener('pointerup', (ev) => endRail(ev, false));
    document.addEventListener('pointercancel', (ev) => endRail(ev, true));
  }

  function bindEvents() {
    const canvas = document.getElementById('sentence-canvas');
    if (canvas) {
      bindSfumatoSwipe(canvas);
      bindSfumatoRailInteraction();
      canvas.addEventListener('click', (ev) => {
        const s = getSentState();
        if (Date.now() < suppressClickUntil) return;
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const actEl = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
        if (actEl) {
          const action = actEl.dataset.action;
          const bIdx = Number(actEl.dataset.blockIdx);
          if (Number.isInteger(bIdx) && s.blocks[bIdx]) {
            s.activeBlockIndex = bIdx;
          }

          if (action === 'join-adjacent') {
            const leftEnd = Number(actEl.dataset.leftEnd);
            const rightStart = Number(actEl.dataset.rightStart);
            joinAdjacentSegments(bIdx, leftEnd, rightStart);
            return;
          }

          if (action === 'click-letter') {
            const lIdx = Number(actEl.dataset.letterIdx);
            const tok = s.blocks[bIdx] && s.blocks[bIdx].letters[lIdx];
            if (tok) {
              actEl.classList.add('is-speaking');
              global.KlidnaAudio.speakLetter(tok).then(() => actEl.classList.remove('is-speaking'));
            }
            renderCanvas();
            return;
          }

          if (action === 'click-group') {
            const gIdx = Number(actEl.dataset.groupIdx);
            if (s.editSyllablesMode) {
              ungroupSyllable(bIdx, gIdx);
            } else {
              const grp = s.blocks[bIdx] && s.blocks[bIdx].groups && s.blocks[bIdx].groups[gIdx];
              if (grp) {
                const syl = grp.map((i) => s.blocks[bIdx].letters[i]).join('');
                actEl.classList.add('is-speaking');
                global.KlidnaAudio.speak(syl.toLowerCase(), { kind: 'syllable' }).then(() => actEl.classList.remove('is-speaking'));
              }
            }
            return;
          }

          if (action === 'peek-block') {
            const blk = s.blocks[bIdx];
            const word = blk ? blk.letters.join('').toLowerCase() : '';
            if (blk) revealBlockPeek(blk.id);
            if (word) {
              if (global.KlidnaMedia) {
                const mk = global.KlidnaMedia.makeWordKey(word);
                if (typeof global.KlidnaMedia.recordCardUsage === 'function') global.KlidnaMedia.recordCardUsage(mk, 1);
                global.KlidnaMedia.playCardVoice(mk, word, { kind: 'word' });
              } else {
                global.KlidnaAudio.speak(word, { kind: 'word' });
              }
            }
            return;
          }

          if (action === 'speak-block') {
            const word = s.blocks[bIdx] ? s.blocks[bIdx].letters.join('').toLowerCase() : '';
            if (word) {
              if (global.KlidnaMedia) {
                const mk = global.KlidnaMedia.makeWordKey(word);
                if (typeof global.KlidnaMedia.recordCardUsage === 'function') global.KlidnaMedia.recordCardUsage(mk, 1);
                global.KlidnaMedia.playCardVoice(mk, word, { kind: 'word' });
              } else {
                global.KlidnaAudio.speak(word, { kind: 'word' });
              }
            }
            return;
          }

          if (action === 'edit-word-photo') {
            const word = s.blocks[bIdx] ? s.blocks[bIdx].letters.join('') : '';
            if (word && global.KlidnaCardStudio && global.KlidnaMedia) {
              const pretty = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
              const existingPic = findPictureForWord(word);
              global.KlidnaCardStudio.open({
                key: global.KlidnaMedia.makeWordKey(word),
                word: existingPic ? existingPic.label : pretty,
                fallbackSvg: existingPic ? (existingPic.rawSvg || '') : '',
                aacRole: (existingPic && existingPic.role) || 'noun',
                onSaved: () => renderCanvas()
              });
            }
            return;
          }

          if (action === 'move-left' && bIdx > 0) {
            pushUndo();
            const tmp = s.blocks[bIdx - 1];
            s.blocks[bIdx - 1] = s.blocks[bIdx];
            s.blocks[bIdx] = tmp;
            s.activeBlockIndex = bIdx - 1;
            global.KlidnaStorage.save();
            renderCanvas();
            return;
          }

          if (action === 'move-right' && bIdx < s.blocks.length - 1) {
            pushUndo();
            const tmp = s.blocks[bIdx + 1];
            s.blocks[bIdx + 1] = s.blocks[bIdx];
            s.blocks[bIdx] = tmp;
            s.activeBlockIndex = bIdx + 1;
            global.KlidnaStorage.save();
            renderCanvas();
            return;
          }

          if (action === 'add-word-block') {
            addNewWordBlock();
            return;
          }

          if (action === 'backspace-block') {
            s.activeBlockIndex = bIdx;
            backspaceActiveBlock();
            return;
          }

          if (action === 'delete-block') {
            pushUndo();
            if (s.blocks.length === 1) {
              s.blocks[0].letters = [];
              s.blocks[0].groups = [];
            } else {
              s.blocks.splice(bIdx, 1);
              s.activeBlockIndex = Math.max(0, Math.min(s.blocks.length - 1, bIdx));
            }
            global.KlidnaStorage.save();
            renderCanvas();
            return;
          }
        }

        const blockEl = ev.target && ev.target.closest ? ev.target.closest('.word-block[data-block-idx]') : null;
        if (blockEl) {
          const bIdx = Number(blockEl.dataset.blockIdx);
          if (Number.isInteger(bIdx) && s.blocks[bIdx] && s.activeBlockIndex !== bIdx) {
            s.activeBlockIndex = bIdx;
            renderCanvas();
          }
        }
      });
    }

    const kbd = document.getElementById('keyboard-card');
    if (kbd) {
      kbd.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const keyBtn = ev.target && ev.target.closest ? ev.target.closest('.kbd-key') : null;
        if (!keyBtn) return;
        if (keyBtn.dataset.keyLetter) {
          addLetterToActiveBlock(keyBtn.dataset.keyLetter);
        } else if (keyBtn.dataset.keyAction === 'space') {
          addNewWordBlock();
        } else if (keyBtn.dataset.keyAction === 'backspace') {
          backspaceActiveBlock();
        }
      });
    }

    const sylBar = document.getElementById('quick-syllables-bar');
    if (sylBar) {
      sylBar.addEventListener('click', (ev) => {
        if (global.KlidnaDrag && global.KlidnaDrag.wasJustDragging()) return;
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-syl]') : null;
        if (!btn) return;
        addQuickSyllableToActiveBlock(btn.dataset.syl);
      });
    }

    // Sdílené přetahování písmenek a rychlých slabik nahoru do větného plátna (vč. puštění přímo na slot [ ＋ ]!)
    // + odlepení písmenka/slabiky stažením dolů ven z plátna
    if (global.KlidnaDrag) {
      const targetCanvas = document.getElementById('sentence-canvas');
      const isOverNewWordSlot = (clientX, clientY) => {
        const slot = document.getElementById('btn-canvas-new-word');
        if (!slot || typeof slot.getBoundingClientRect !== 'function') return false;
        return global.KlidnaDrag.isPointInRect(clientX, clientY, slot.getBoundingClientRect(), 18);
      };
      const highlightNewWordSlot = (_el, meta) => {
        const slot = document.getElementById('btn-canvas-new-word');
        if (!slot) return;
        const hit = Boolean(meta && meta.isOver && isOverNewWordSlot(meta.clientX, meta.clientY));
        slot.classList.toggle('is-slot-hover', hit);
      };

      if (kbd) {
        global.KlidnaDrag.attach(kbd, {
          selector: '.kbd-key[data-key-letter]',
          holdMs: 0,
          getDropTarget: () => targetCanvas,
          onMove: highlightNewWordSlot,
          onDrop: (keyEl, meta) => {
            if (!keyEl || !keyEl.dataset || !keyEl.dataset.keyLetter) return;
            if (meta && isOverNewWordSlot(meta.clientX, meta.clientY)) {
              addNewWordBlock();
            }
            addLetterToActiveBlock(keyEl.dataset.keyLetter);
          }
        });
      }
      if (sylBar) {
        global.KlidnaDrag.attach(sylBar, {
          selector: '.syl-chip[data-syl]',
          holdMs: 0,
          getDropTarget: () => targetCanvas,
          onMove: highlightNewWordSlot,
          onDrop: (chipEl, meta) => {
            if (!chipEl || !chipEl.dataset || !chipEl.dataset.syl) return;
            if (meta && isOverNewWordSlot(meta.clientX, meta.clientY)) {
              addNewWordBlock();
            }
            addQuickSyllableToActiveBlock(chipEl.dataset.syl);
          }
        });
      }
      if (targetCanvas) {
        global.KlidnaDrag.attach(targetCanvas, {
          selector: '.letter-tile[data-action="click-letter"], .syllable-chunk[data-action="click-group"]',
          mode: 'drag-out',
          holdMs: 0,
          canDrag: () => Boolean(getSentState().showChildEraser) && !getSentState().editSyllablesMode,
          getDropTarget: () => targetCanvas,
          onDrop: (tileEl) => {
            if (!tileEl || !tileEl.dataset) return;
            const bIdx = Number(tileEl.dataset.blockIdx);
            if (!Number.isInteger(bIdx)) return;
            if (tileEl.dataset.action === 'click-letter') {
              const lIdx = Number(tileEl.dataset.letterIdx);
              if (Number.isInteger(lIdx)) removeIndicesFromBlock(bIdx, [lIdx]);
            } else if (tileEl.dataset.action === 'click-group') {
              const gIdx = Number(tileEl.dataset.groupIdx);
              const s = getSentState();
              const grp = s.blocks[bIdx] && s.blocks[bIdx].groups && s.blocks[bIdx].groups[gIdx];
              if (Array.isArray(grp) && grp.length > 0) removeIndicesFromBlock(bIdx, grp);
            }
          }
        });
      }
    }

    const framesBar = document.getElementById('sentence-frames-bar');
    if (framesBar) {
      framesBar.addEventListener('click', (ev) => {
        const fBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sentence-frame]') : null;
        if (fBtn) applySentenceFrame(fBtn.dataset.sentenceFrame);
      });
    }

    const savedList = document.getElementById('saved-sentences-list');
    if (savedList) {
      savedList.addEventListener('click', (ev) => {
        const openBtn = ev.target && ev.target.closest ? ev.target.closest('[data-open-saved]') : null;
        if (openBtn) { loadSavedSentence(openBtn.dataset.openSaved); return; }
        const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-del-saved]') : null;
        if (delBtn) {
          const s = getSentState();
          s.savedSentences = s.savedSentences.filter((x) => x.id !== delBtn.dataset.delSaved);
          global.KlidnaStorage.save();
          renderSavedSentences();
        }
      });
    }

    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    on('btn-toggle-edit-syllables', () => {
      const s = getSentState();
      s.editSyllablesMode = !s.editSyllablesMode;
      syncEditModeUI();
      renderCanvas();
    });

    on('btn-done-edit-syllables', () => {
      const s = getSentState();
      s.editSyllablesMode = false;
      syncEditModeUI();
      renderCanvas();
    });

    on('btn-auto-syllables', autoSplitActiveBlockToSyllables);
    on('btn-clear-groups', clearGroupsInActiveBlock);

    on('btn-toggle-quick-syl', () => {
      const s = getSentState();
      s.showQuickSyllables = !s.showQuickSyllables;
      global.KlidnaStorage.save();
      renderQuickSyllables();
    });

    on('btn-toggle-case', () => {
      const s = getSentState();
      s.letterCase = s.letterCase === 'upper' ? 'lower' : 'upper';
      global.KlidnaStorage.save();
      renderCanvas();
      renderQuickSyllables();
      renderKeyboard();
    });

    on('btn-sent-backspace', backspaceActiveBlock);
    on('btn-sent-undo', performUndo);
    on('btn-sent-save', saveCurrentSentence);
    on('btn-sent-clear', clearWholeSentence);
    on('btn-add-word-block', addNewWordBlock);

    on('btn-read-slow', readSentenceSlow);
    on('btn-read-normal', readSentenceNormal);
    on('btn-read-syllables', readSentenceBySyllables);

    const starBar = document.getElementById('sentences-star-bar');
    if (starBar) {
      starBar.addEventListener('click', (ev) => {
        const s = getSentState();
        const inMission = Boolean(missionSession);
        const target = inMission
          ? missionSession.goalCount
          : ([0, 3, 5].includes(Number(s.starGoalTarget)) ? Number(s.starGoalTarget) : 0);
        if (target <= 0) return;

        const addOneStar = () => {
          if (inMission) {
            if (missionSession.count >= target) return;
            missionSession.count += 1;
            const curCount = missionSession.count;
            renderStarGoalBar();
            if (global.KlidnaStarGoal) global.KlidnaStarGoal.playProgressSound(curCount, target);
            if (curCount >= target && global.KlidnaReward) {
              global.KlidnaReward.celebrate({ playChime: false, speak: false });
            }
            if (curCount >= target && typeof missionSession.onComplete === 'function') {
              const cb = missionSession.onComplete;
              missionSession.onComplete = null;
              setTimeout(() => cb({ count: curCount, target }), 1100);
            }
          } else {
            if ((s.starGoalCount || 0) >= target) return;
            s.starGoalCount = (s.starGoalCount || 0) + 1;
            global.KlidnaStorage.save();
            renderStarGoalBar();
            if (global.KlidnaStarGoal) global.KlidnaStarGoal.playProgressSound(s.starGoalCount, target);
            if (s.starGoalCount >= target && global.KlidnaReward) {
              global.KlidnaReward.celebrate({ playChime: false, speak: true, speakDelayMs: 280 });
            }
          }
        };

        const actBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sent-star-action]') : null;
        if (actBtn) {
          const action = actBtn.dataset.sentStarAction;
          if (action === 'add') {
            addOneStar();
          } else if (action === 'reset' && !inMission) {
            s.starGoalCount = 0;
            global.KlidnaStorage.save();
            renderStarGoalBar();
            global.KlidnaAudio.playSoftTap();
          }
          return;
        }

        const slotBtn = ev.target && ev.target.closest ? ev.target.closest('[data-star-slot]') : null;
        if (slotBtn) addOneStar();
      });
    }

    // Podpora fyzické klávesnice při práci v modulu Skládání
    document.addEventListener('keydown', (ev) => {
      if (global.KlidnaRouter.getCurrent() !== 'sentences') return;
      if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (ev.key === 'Backspace') {
        ev.preventDefault();
        backspaceActiveBlock();
      } else if (ev.key === ' ') {
        ev.preventDefault();
        addNewWordBlock();
      } else if (ev.key.length === 1) {
        const up = ev.key.toUpperCase();
        const pack = global.KlidnaI18n.getPack();
        if (pack.alphabetAZ.includes(up)) {
          ev.preventDefault();
          addLetterToActiveBlock(up);
        }
      }
    });
  }

  function syncSentenceNudge() {
    if (!global.KlidnaNudge) return;
    const s = getSentState();
    const hasGoal = Boolean(missionSession || (Number(s.starGoalTarget) > 0));
    if (!hasGoal) {
      global.KlidnaNudge.disarm();
      return;
    }
    global.KlidnaNudge.arm({
      module: 'sentences',
      getPrompt: () => {
        if (missionSession && missionSession.prompt) {
          return `složíme ještě slovo ${missionSession.prompt.toLowerCase()}`;
        }
        return 'složíme ještě další slovo';
      },
      highlightSelector: '#sentence-canvas'
    });
  }

  function registerModuleDrawer() {
    if (!global.KlidnaModuleDrawer) return;
    global.KlidnaModuleDrawer.register('sentences', {
      title: 'Nastavení: Skládání slov',
      getTitle: () => (getSentState().viewMode === 'magnet' ? 'Nastavení: Slabičný magnet' : 'Nastavení: Skládání slov a vět'),
      subtitle: 'Zobrazeny jsou jen volby pro právě otevřený režim.',
      getItems: () => {
        const s = getSentState();
        const curPic = ['always', 'peek', 'off'].includes(s.pictureMode)
          ? s.pictureMode
          : (s.showPictures === false ? 'off' : 'always');
        const curStars = [0, 3, 5].includes(Number(s.starGoalTarget)) ? Number(s.starGoalTarget) : 0;
        const curCase = s.letterCase === 'lower' ? 'lower' : 'upper';
        const curKbd = s.keyboardLayout === 'qwerty' ? 'qwerty' : 'az';
        const curVowels = s.colorVowels !== false;
        const curQuick = s.showQuickSyllables !== false;
        const curEraser = s.showChildEraser === true;

        return [
          {
            id: 'sent-magnet-star-goal',
            type: 'segmented',
            label: 'Hvězdičky v Slabičném magnetu',
            hint: 'Výchozí je volný trenažér bez tlaku; pro řízený trénink zapněte 3× nebo 5×.',
            visible: () => getSentState().viewMode === 'magnet',
            getValue: () => String([0, 3, 5].includes(Number(s.magnetStarTarget)) ? Number(s.magnetStarTarget) : 0),
            options: [
              { value: '0', label: 'Vypnuto (volně)' },
              { value: '3', label: '3×' },
              { value: '5', label: '5×' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.magnetStarTarget = Number(val) || 0;
              global.KlidnaStorage.save();
              if (global.KlidnaSyllableMagnet) global.KlidnaSyllableMagnet.resetCurrentItem(false);
            }
          },
          {
            id: 'sent-pic-mode',
            type: 'segmented',
            label: 'Obrázky nad slovy (cesta ke čtení)',
            hint: 'V režimu „Jen po ťuknutí“ dítě nejdřív přečte čisté slovo a pak si ťuknutím ověří obrázek.',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => curPic,
            options: [
              { value: 'always', label: 'Vždy' },
              { value: 'peek', label: 'Jen po ťuknutí' },
              { value: 'off', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.pictureMode = val;
              st.showPictures = val !== 'off';
              global.KlidnaStorage.save();
              renderCanvas();
            }
          },
          {
            id: 'sent-reverse-scrub',
            type: 'segmented',
            label: 'Opakování přejetím zpět (věty & slabiky)',
            hint: 'Dítě může couvnout jezdcem zpět a znovu slyšet slovo nebo spojenou slabiku.',
            getValue: () => String(!(global.KlidnaStorage.getState().reverseScrubEnabled === false)),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Jen dopředu' }
            ],
            onChange: (val) => {
              global.KlidnaStorage.getState().reverseScrubEnabled = (val !== 'false');
              global.KlidnaStorage.save();
            }
          },
          {
            id: 'sent-star-goal',
            type: 'segmented',
            label: 'Přesýpací hvězdičky (dril slabik a slov)',
            hint: 'Jasný začátek a konec cvičení (TEACCH) s klidnou pochvalou po dosypání.',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => String(curStars),
            options: [
              { value: '0', label: 'Vypnuto' },
              { value: '3', label: '3×' },
              { value: '5', label: '5×' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.starGoalTarget = Number(val) || 0;
              st.starGoalCount = 0;
              global.KlidnaStorage.save();
              renderStarGoalBar();
              syncSentenceNudge();
            }
          },
          {
            id: 'sent-case',
            type: 'segmented',
            label: 'Velikost písmen',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => curCase,
            options: [
              { value: 'upper', label: 'VELKÁ (A)' },
              { value: 'lower', label: 'malá (a)' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.letterCase = val === 'lower' ? 'lower' : 'upper';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'sent-quick-syl',
            type: 'segmented',
            label: 'Rychlé slabiky nad klávesnicí',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => String(curQuick),
            options: [
              { value: 'true', label: 'Zobrazit' },
              { value: 'false', label: 'Skrýt' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.showQuickSyllables = val === 'true';
              global.KlidnaStorage.save();
              renderQuickSyllables();
            }
          },
          {
            id: 'sent-custom-syls',
            type: 'custom',
            visible: () => getSentState().viewMode !== 'magnet' && getSentState().showQuickSyllables !== false,
            render: (sec, api) => {
              const pack = global.KlidnaI18n.getPack();
              const st = getSentState();
              const syls = Array.isArray(st.customQuickSyllables) ? st.customQuickSyllables : (pack.quickSyllables || []);
              const details = document.createElement('details');
              details.className = 'drawer-details';
              const summary = document.createElement('summary');
              summary.className = 'drawer-details-summary';
              summary.innerHTML = `<span>Upravit seznam rychlých slabik</span><span class="badge-ok">${syls.length}</span>`;
              details.appendChild(summary);

              const body = document.createElement('div');
              body.className = 'drawer-details-body';

              const list = document.createElement('div');
              list.className = 'parent-syl-list';
              syls.forEach((sy) => {
                const chip = document.createElement('span');
                chip.className = 'parent-syl-chip';
                chip.textContent = sy;
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'parent-syl-del';
                del.textContent = '×';
                del.title = `Odebrat ${sy}`;
                del.addEventListener('click', () => {
                  const cur = Array.isArray(st.customQuickSyllables) ? st.customQuickSyllables.slice() : (pack.quickSyllables || []).slice();
                  st.customQuickSyllables = cur.filter((x) => x !== sy);
                  global.KlidnaStorage.save();
                  renderQuickSyllables();
                  api.refresh();
                });
                chip.appendChild(del);
                list.appendChild(chip);
              });
              body.appendChild(list);

              const row = document.createElement('div');
              row.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;';
              const inp = document.createElement('input');
              inp.type = 'text';
              inp.className = 'input-text';
              inp.style.width = '130px';
              inp.maxLength = 6;
              inp.placeholder = 'Např. MÁ, BÁ…';
              const addBtn = document.createElement('button');
              addBtn.type = 'button';
              addBtn.className = 'btn btn-sm btn-primary';
              addBtn.textContent = '+ Přidat';
              addBtn.addEventListener('click', () => {
                const raw = String(inp.value || '').trim().toUpperCase().replace(/[^A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/g, '').slice(0, 6);
                if (!raw) return;
                const cur = Array.isArray(st.customQuickSyllables) ? st.customQuickSyllables.slice() : (pack.quickSyllables || []).slice();
                if (!cur.includes(raw)) {
                  cur.push(raw);
                  st.customQuickSyllables = cur;
                  global.KlidnaStorage.save();
                  renderQuickSyllables();
                }
                api.refresh();
              });
              const rstBtn = document.createElement('button');
              rstBtn.type = 'button';
              rstBtn.className = 'btn btn-sm';
              rstBtn.textContent = 'Výchozí';
              rstBtn.addEventListener('click', () => {
                st.customQuickSyllables = null;
                global.KlidnaStorage.save();
                renderQuickSyllables();
                api.refresh();
              });
              row.appendChild(inp);
              row.appendChild(addBtn);
              row.appendChild(rstBtn);
              body.appendChild(row);

              details.appendChild(body);
              sec.appendChild(details);
            }
          },
          {
            id: 'sent-kbd-layout',
            type: 'segmented',
            label: 'Rozložení klávesnice',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => curKbd,
            options: [
              { value: 'az', label: 'Abeceda A–Ž' },
              { value: 'qwerty', label: 'QWERTY' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.keyboardLayout = val === 'qwerty' ? 'qwerty' : 'az';
              global.KlidnaStorage.save();
              renderKeyboard();
            }
          },
          {
            id: 'sent-color-vowels',
            type: 'segmented',
            label: 'Barevné samohlásky na klávesnici',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => String(curVowels),
            options: [
              { value: 'true', label: 'Zapnuto' },
              { value: 'false', label: 'Vypnuto' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.colorVowels = val === 'true';
              global.KlidnaStorage.save();
              renderKeyboard();
            }
          },
          {
            id: 'sent-child-eraser',
            type: 'segmented',
            label: 'Guma a odlepení písmen pro dítě',
            hint: 'Vypnutá guma brání bezcílnému mazání složeného slova (Zero Temptation).',
            visible: () => getSentState().viewMode !== 'magnet',
            getValue: () => String(curEraser),
            options: [
              { value: 'false', label: 'Vypnuto (doporučeno)' },
              { value: 'true', label: 'Zapnuto' }
            ],
            onChange: (val) => {
              const st = getSentState();
              st.showChildEraser = val === 'true';
              global.KlidnaStorage.save();
              renderAll();
            }
          },
          {
            id: 'sent-rider-icon',
            type: 'segmented',
            label: 'Jezdec pro plynulé čtení (Sfumato)',
            hint: 'Sdílené pro čtecí linku i tečku v obtahování. Výchozí tečka je nejklidnější.',
            getValue: () => {
              const g = global.KlidnaStorage.getState();
              return ['dot', 'car', 'train', 'ladybug'].includes(g.riderIcon) ? g.riderIcon : 'dot';
            },
            options: [
              { value: 'dot', label: 'Tečka' },
              { value: 'car', label: 'Autíčko' },
              { value: 'train', label: 'Vláček' },
              { value: 'ladybug', label: 'Beruška' }
            ],
            onChange: (val) => {
              const g = global.KlidnaStorage.getState();
              g.riderIcon = ['dot', 'car', 'train', 'ladybug'].includes(val) ? val : 'dot';
              global.KlidnaStorage.save();
              renderCanvas();
              if (global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.render === 'function') {
                global.KlidnaSyllableMagnet.render();
              }
              if (global.KlidnaTracingModule && typeof global.KlidnaTracingModule.loadActiveLetter === 'function') {
                global.KlidnaTracingModule.loadActiveLetter();
              }
            }
          },
          {
            id: 'sent-active-letters',
            type: 'custom',
            visible: () => getSentState().viewMode !== 'magnet',
            render: (sec) => {
              global.KlidnaModuleDrawer.renderActiveLettersWidget(sec, () => renderAll(), false);
            }
          }
        ];
      }
    });
  }

  function syncViewModeUI() {
    const s = getSentState();
    const mode = s.viewMode === 'magnet' ? 'magnet' : 'builder';
    const isMag = mode === 'magnet';

    const seg = document.getElementById('sent-view-mode-seg');
    if (seg) {
      seg.querySelectorAll('[data-sent-mode]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.sentMode === mode ? 'true' : 'false');
      });
    }
    const tb = document.getElementById('sent-builder-toolbar');
    const magLvl = document.getElementById('magnet-level-seg');
    const bStage = document.getElementById('sent-builder-stage');
    const mStage = document.getElementById('syllable-magnet-stage');
    if (tb) tb.classList.toggle('hidden', isMag);
    if (magLvl) {
      magLvl.classList.toggle('hidden', !isMag);
      const curLvl = ['phonemes', 'words2', 'words3'].includes(s.magnetLevel) ? s.magnetLevel : 'words2';
      magLvl.querySelectorAll('[data-magnet-level]').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.magnetLevel === curLvl ? 'true' : 'false');
      });
    }
    if (bStage) bStage.classList.toggle('hidden', isMag);
    if (mStage) mStage.classList.toggle('hidden', !isMag);
    if (isMag && global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.render === 'function') {
      global.KlidnaSyllableMagnet.render();
    }
  }

  function setViewMode(mode) {
    const s = getSentState();
    s.viewMode = mode === 'magnet' ? 'magnet' : 'builder';
    if (s.viewMode === 'magnet') s.editSyllablesMode = false;
    global.KlidnaStorage.save();
    syncViewModeUI();
    if (global.KlidnaModuleDrawer && typeof global.KlidnaModuleDrawer.refresh === 'function') {
      global.KlidnaModuleDrawer.refresh();
    }
  }

  function init() {
    bindEvents();
    const viewModeSeg = document.getElementById('sent-view-mode-seg');
    if (viewModeSeg) {
      viewModeSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-sent-mode]') : null;
        if (!btn) return;
        stopReading();
        setViewMode(btn.dataset.sentMode);
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      });
    }
    const magLvlSeg = document.getElementById('magnet-level-seg');
    if (magLvlSeg) {
      magLvlSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-magnet-level]') : null;
        if (!btn) return;
        if (global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.setLevel === 'function') {
          global.KlidnaSyllableMagnet.setLevel(btn.dataset.magnetLevel);
        }
        syncViewModeUI();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
      });
    }
    if (global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.init === 'function') {
      global.KlidnaSyllableMagnet.init();
    }
    registerModuleDrawer();
    if (global.KlidnaMedia && typeof global.KlidnaMedia.onChange === 'function') {
      global.KlidnaMedia.onChange(() => {
        if (global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'sentences') {
          renderCanvas();
          if (getSentState().viewMode === 'magnet' && global.KlidnaSyllableMagnet) {
            global.KlidnaSyllableMagnet.render();
          }
        }
      });
    }
    global.KlidnaRouter.register('sentences', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.remove('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'blocks', global.KlidnaI18n.t('modSentencesTitle'));
          else titleEl.textContent = global.KlidnaI18n.t('modSentencesTitle');
        }
        renderAll();
        syncViewModeUI();
        syncSentenceNudge();
      },
      onLeave: () => {
        stopReading();
        endSession();
      }
    });
  }

  let sessionSavedSettings = null;

  function restoreSessionSettings() {
    if (!sessionSavedSettings) return;
    const s = getSentState();
    const snap = sessionSavedSettings;
    sessionSavedSettings = null;
    s.viewMode = snap.viewMode;
    s.blocks = snap.blocks;
    s.activeBlockIndex = snap.activeBlockIndex;
    s.editSyllablesMode = snap.editSyllablesMode;
  }

  function exitEditMode() {
    const s = getSentState();
    if (!s.editSyllablesMode) return;
    s.editSyllablesMode = false;
    syncEditModeUI();
    renderCanvas();
  }

  function startSession(opts) {
    const cfg = opts || {};
    const rawGoal = Math.round(Number(cfg.goalCount));
    const goal = (Number.isFinite(rawGoal) && rawGoal >= 1 && rawGoal <= 20) ? rawGoal : 3;
    const s = getSentState();
    if (!sessionSavedSettings) {
      sessionSavedSettings = {
        viewMode: s.viewMode,
        blocks: JSON.parse(JSON.stringify(s.blocks || [])),
        activeBlockIndex: s.activeBlockIndex || 0,
        editSyllablesMode: Boolean(s.editSyllablesMode)
      };
    }
    if (cfg.sentMode === 'magnet' && global.KlidnaSyllableMagnet) {
      missionSession = null;
      s.viewMode = 'magnet';
      s.editSyllablesMode = false;
      global.KlidnaSyllableMagnet.startSession({
        magnetLevel: cfg.magnetLevel,
        prompt: cfg.prompt,
        goalCount: goal,
        onComplete: cfg.onComplete
      });
      syncViewModeUI();
      return;
    }
    s.viewMode = 'builder';
    if (global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.endSession === 'function') {
      global.KlidnaSyllableMagnet.endSession();
    }
    missionSession = {
      prompt: typeof cfg.prompt === 'string' ? cfg.prompt.trim().slice(0, 24) : '',
      goalCount: goal,
      count: 0,
      onComplete: typeof cfg.onComplete === 'function' ? cfg.onComplete : null
    };
    s.editSyllablesMode = false;
    s.blocks = [{ id: `blk-${Date.now()}`, letters: [], groups: [], color: '', locked: false }];
    s.activeBlockIndex = 0;
    renderAll();
    syncViewModeUI();
    syncSentenceNudge();
  }

  function endSession() {
    missionSession = null;
    if (global.KlidnaSyllableMagnet && typeof global.KlidnaSyllableMagnet.endSession === 'function') {
      global.KlidnaSyllableMagnet.endSession();
    }
    restoreSessionSettings();
    renderStarGoalBar();
  }

  global.KlidnaSentencesModule = {
    init,
    renderAll,
    renderCanvas,
    exitEditMode,
    setViewMode,
    syncMagnetLevelUI: () => syncViewModeUI(),
    findPictureForWord,
    getSentenceFramesList,
    applySentenceFrame,
    startSession,
    endSession,
    speakWholeBlockSfumato,
    speakWholeSentenceSfumato
  };
})(window);
