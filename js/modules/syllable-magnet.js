/* ==========================================================================
   MODUL: 🧲 Slabičný magnet — „Délka dráhy = délka hlásky“ (Etapa 5.16)
   - Oddělený klidný trenažér hlásek a slabik v kartě 🧩 Skládání slov a vět
   - Řeší mechanické „m-á-ma“: krátká samohláska = 1× šířka, dlouhá (Á/É/Í/Ó/Ú/Ů/Ý)
     = 1,75× šířka s táhlou vlnkou; přejetím přes spoj vagónky magneticky cvaknou
     v 1 celek, zazní plynulé slovo a rozsvítí se obrázek / vlastní fotka.
   - 100 % offline, sdílený jezdec (●/🚗/🚂/🐞), 3 % hystereze, volné couvání
     i 1klik „Rozpojit znovu“, volitelné hvězdičky a napojení na Denní úkolník.
   ========================================================================== */

(function (global) {
  'use strict';

  const LONG_VOWEL_RE = /[ÁÉÍÓÚŮÝ]/i;
  const DIPHTHONG_RE = /(AU|OU|EU)/i;

  // 3 předpřipravené české úrovně (100 % ověřené obrázky v katalogu + vlastní fotky z CardStudia)
  const PRESET_DECKS = {
    phonemes: [
      { id: 'ph-ma',  pieces: ['M', 'A'],  word: 'MA',  pairHint: 'krátké a' },
      { id: 'ph-maa', pieces: ['M', 'Á'],  word: 'MÁ',  pairHint: 'dlouhé á' },
      { id: 'ph-ta',  pieces: ['T', 'A'],  word: 'TA',  pairHint: 'krátké a' },
      { id: 'ph-taa', pieces: ['T', 'Á'],  word: 'TÁ',  pairHint: 'dlouhé á' },
      { id: 'ph-pa',  pieces: ['P', 'A'],  word: 'PA',  pairHint: 'krátké a' },
      { id: 'ph-paa', pieces: ['P', 'Á'],  word: 'PÁ',  pairHint: 'dlouhé á' },
      { id: 'ph-la',  pieces: ['L', 'A'],  word: 'LA',  pairHint: 'krátké a' },
      { id: 'ph-laa', pieces: ['L', 'Á'],  word: 'LÁ',  pairHint: 'dlouhé á' },
      { id: 'ph-sa',  pieces: ['S', 'A'],  word: 'SA',  pairHint: 'krátké a' },
      { id: 'ph-saa', pieces: ['S', 'Á'],  word: 'SÁ',  pairHint: 'dlouhé á' },
      { id: 'ph-ba',  pieces: ['B', 'A'],  word: 'BA',  pairHint: 'krátké a' },
      { id: 'ph-baa', pieces: ['B', 'Á'],  word: 'BÁ',  pairHint: 'dlouhé á' }
    ],
    words2: [
      { id: 'w2-mama',   pieces: ['MÁ', 'MA'],  word: 'MÁMA' },
      { id: 'w2-tata',   pieces: ['TÁ', 'TA'],  word: 'TÁTA' },
      { id: 'w2-deda',   pieces: ['DĚ', 'DA'],  word: 'DĚDA' },
      { id: 'w2-auto',   pieces: ['AU', 'TO'],  word: 'AUTO' },
      { id: 'w2-ryba',   pieces: ['RY', 'BA'],  word: 'RYBA' },
      { id: 'w2-zaba',   pieces: ['ŽÁ', 'BA'],  word: 'ŽÁBA' },
      { id: 'w2-krava',  pieces: ['KRÁ', 'VA'], word: 'KRÁVA' },
      { id: 'w2-kocka',  pieces: ['KOČ', 'KA'], word: 'KOČKA' },
      { id: 'w2-balon',  pieces: ['BA', 'LÓN'], word: 'BALÓN' },
      { id: 'w2-banan',  pieces: ['BA', 'NÁN'], word: 'BANÁN' },
      { id: 'w2-mesic',  pieces: ['MĚ', 'SÍC'], word: 'MĚSÍC' },
      { id: 'w2-kniha',  pieces: ['KNI', 'HA'], word: 'KNIHA' }
    ],
    words3: [
      { id: 'w3-babicka',  pieces: ['BA', 'BIČ', 'KA'],  word: 'BABIČKA' },
      { id: 'w3-cepice',   pieces: ['ČE', 'PI', 'CE'],   word: 'ČEPICE' },
      { id: 'w3-fialka',   pieces: ['FI', 'AL', 'KA'],   word: 'FIALKA' },
      { id: 'w3-tulipan',  pieces: ['TU', 'LI', 'PÁN'],  word: 'TULIPÁN' },
      { id: 'w3-ulita',    pieces: ['U', 'LI', 'TA'],    word: 'ULITA' },
      { id: 'w3-medvidek', pieces: ['MED', 'VÍ', 'DEK'], word: 'MEDVÍDEK' },
      { id: 'w3-xylofon',  pieces: ['XY', 'LO', 'FON'],  word: 'XYLOFON' },
      { id: 'w3-chobot',   pieces: ['CHO', 'BOT', 'NI', 'CE'], word: 'CHOBOTNICE' }
    ]
  };

  let curIdx = 0;
  let isMerged = false;
  let activePieceIdx = -1;
  let currentPct = 0;
  let starCount = 0;
  let countedThisRound = false;
  let missionSession = null; // { level, prompt, goalCount, count, onComplete }
  let activeDrag = null;     // { pointerId, railEl, moved, lastPieceIdx, lastSpokenAt, hadStart }
  let customFocusItem = null; // dočasný konkrétní cíl z Úkolníku (např. „MÁ-MA“)

  function getSentState() {
    const st = global.KlidnaStorage.getState();
    if (!st.sentences || typeof st.sentences !== 'object') st.sentences = {};
    if (!['phonemes', 'words2', 'words3'].includes(st.sentences.magnetLevel)) {
      st.sentences.magnetLevel = 'words2';
    }
    if (![0, 3, 5].includes(Number(st.sentences.magnetStarTarget))) {
      st.sentences.magnetStarTarget = 0;
    }
    if (!Array.isArray(st.sentences.magnetCustomWords)) {
      st.sentences.magnetCustomWords = [];
    }
    return st.sentences;
  }

  /* ---------- Čistá logika délky hlásek, segmentů a vlastních slov ---------- */

  function isPieceLong(piece) {
    const s = String(piece || '');
    return LONG_VOWEL_RE.test(s) || DIPHTHONG_RE.test(s);
  }

  function computePieceWeight(piece) {
    return isPieceLong(piece) ? 1.75 : 1.0;
  }

  // Rozdělí kolejnici (0..88 %) přesně podle vah hlásek/slabik; 88..100 % je cílová magnetická zóna!
  function computeSegments(pieces) {
    const list = Array.isArray(pieces) && pieces.length > 0 ? pieces : ['MÁ', 'MA'];
    const weights = list.map((p) => computePieceWeight(p));
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    const activeSpan = 88;
    let cursor = 0;
    return list.map((piece, idx) => {
      const share = (weights[idx] / totalW) * activeSpan;
      const startPct = cursor;
      const endPct = cursor + share;
      cursor = endPct;
      return {
        idx,
        piece,
        weight: weights[idx],
        isLong: isPieceLong(piece),
        startPct,
        endPct,
        midPct: (startPct + endPct) / 2
      };
    });
  }

  function parseCustomWord(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ\-\s]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 28);
    if (!cleaned) return null;
    let pieces = cleaned.split('-').filter((x) => x.length > 0);
    if (pieces.length === 1) {
      // Pokud rodič zapomněl pomlčku u krátkého slova (2–3 písmena), rozdělíme po písmenech
      const w = pieces[0];
      if (w.length < 2) return null;
      if (w.length <= 3) pieces = Array.from(w);
      else {
        const half = Math.ceil(w.length / 2);
        pieces = [w.slice(0, half), w.slice(half)];
      }
    }
    pieces = pieces.slice(0, 5);
    const word = pieces.join('');
    if (word.length < 2) return null;
    return {
      id: `custom-${word.toLowerCase()}`,
      pieces,
      word,
      isCustom: true
    };
  }

  function buildChildNameCard() {
    if (!global.KlidnaStorage || typeof global.KlidnaStorage.getChildLearningName !== 'function') return null;
    const ln = global.KlidnaStorage.getChildLearningName();
    if (!ln || !Array.isArray(ln.pieces) || ln.pieces.length < 2) return null;
    const targetLevel = ln.syllables.length >= 3
      ? 'words3'
      : (ln.syllables.length === 2 ? 'words2' : 'phonemes');
    return {
      id: 'child-name',
      pieces: ln.pieces.slice(),
      word: ln.word,
      isChildName: true,
      isCustom: true,
      targetLevel,
      pairHint: 'Moje jméno'
    };
  }

  function getActiveDeck() {
    if (customFocusItem) return [customFocusItem];
    const s = getSentState();
    const lvl = s.magnetLevel || 'words2';
    const base = (PRESET_DECKS[lvl] || PRESET_DECKS.words2).slice();
    // Vlastní slova rodiče zařadíme dopředu v Úrovni 2 (2 slabiky) nebo 3 (3+ slabik) nebo Úrovni 1 (hlásky)
    const customs = (s.magnetCustomWords || [])
      .map((raw) => parseCustomWord(raw))
      .filter(Boolean);
    customs.forEach((item) => {
      const fits = (lvl === 'phonemes' && item.pieces.every((p) => p.length === 1))
        || (lvl === 'words2' && item.pieces.length === 2 && item.pieces.some((p) => p.length > 1))
        || (lvl === 'words3' && item.pieces.length >= 3);
      if (fits && !base.some((b) => b.word === item.word)) {
        base.unshift(item);
      }
    });
    // Personalizovaná 1. karta: vlastní jméno dítěte (Etapa 5.25)
    const childCard = buildChildNameCard();
    if (childCard && childCard.targetLevel === lvl && !base.some((b) => b.word === childCard.word)) {
      base.unshift(childCard);
    }
    return base;
  }

  function getCurrentItem() {
    const deck = getActiveDeck();
    if (deck.length === 0) return PRESET_DECKS.words2[0];
    const safeIdx = ((curIdx % deck.length) + deck.length) % deck.length;
    curIdx = safeIdx;
    return deck[safeIdx];
  }

  function findVisualForItem(item) {
    if (!item || !item.word) return null;
    if (item.isChildName && global.KlidnaStorage) {
      const fallbackSvg = typeof global.KlidnaStorage.getChildAvatarFallbackSvg === 'function'
        ? global.KlidnaStorage.getChildAvatarFallbackSvg()
        : '';
      const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
      const svg = (global.KlidnaMedia && typeof global.KlidnaMedia.renderVisualHtml === 'function')
        ? global.KlidnaMedia.renderVisualHtml(avKey, fallbackSvg)
        : fallbackSvg;
      return { label: item.word, svg, rawSvg: fallbackSvg, mediaKey: avKey };
    }
    const s = getSentState();
    if (s.magnetLevel === 'phonemes' && !item.isCustom) return null;
    if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.findPictureForWord === 'function') {
      return global.KlidnaSentencesModule.findPictureForWord(item.word);
    }
    return null;
  }

  /* ---------- Hlasové čtení (čistá čeština bez sekání) ---------- */

  function speakPiece(piece, level) {
    if (!global.KlidnaAudio || !piece) return Promise.resolve(false);
    const txt = String(piece).trim();
    if (!txt) return Promise.resolve(false);
    const upper = txt.toUpperCase();
    if (level === 'phonemes' && (txt.length === 1 || upper === 'CH') && typeof global.KlidnaAudio.speakLetter === 'function') {
      return global.KlidnaAudio.speakLetter(upper);
    }
    // Slabika: krátká koncová tečka zabrání VITS polykání souhlásek (ověřená pojistka z Cesty B)
    const lower = txt.toLowerCase();
    const spoken = lower.length >= 2 ? `${lower}.` : lower;
    return global.KlidnaAudio.speak(spoken, { kind: 'syllable' });
  }

  function speakMergedWord(item) {
    if (!global.KlidnaAudio || !item || !item.word) return Promise.resolve(false);
    if (item.isChildName && global.KlidnaMedia && global.KlidnaStorage) {
      const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
      if (typeof global.KlidnaMedia.hasAudio === 'function' && global.KlidnaMedia.hasAudio(avKey)) {
        return Promise.resolve(global.KlidnaMedia.playAudio(avKey)).catch(() => false);
      }
    }
    const w = String(item.word).trim().toLowerCase();
    if (!w) return Promise.resolve(false);
    return global.KlidnaAudio.speak(`${w}.`, { kind: 'sentence' });
  }

  /* ---------- Vykreslování ---------- */

  function render() {
    const stage = document.getElementById('syllable-magnet-stage');
    if (!stage) return;
    const s = getSentState();
    const deck = getActiveDeck();
    const item = getCurrentItem();
    const segments = computeSegments(item.pieces);
    const { escapeHtml } = global.KlidnaI18n;

    const riderId = (global.KlidnaIcons && typeof global.KlidnaIcons.getActiveRiderId === 'function')
      ? global.KlidnaIcons.getActiveRiderId()
      : 'dot';
    const riderHtml = (global.KlidnaIcons && typeof global.KlidnaIcons.riderSvg === 'function')
      ? global.KlidnaIcons.riderSvg(riderId)
      : '●';
    const ico = (name, fb) => (global.KlidnaIcons ? global.KlidnaIcons.svg(name) : fb);

    // Přesýpací hvězdičky (volitelné — výchozí Vyp nebo z Úkolníku)
    const goalTarget = missionSession ? missionSession.goalCount : (Number(s.magnetStarTarget) || 0);
    const curStars = missionSession ? missionSession.count : starCount;
    let starHtml = '';
    if (goalTarget > 0 && global.KlidnaStarGoal) {
      starHtml = `<div class="magnet-stars-wrap">${global.KlidnaStarGoal.renderStarsHtml(curStars, goalTarget, { interactive: false, compact: false })}</div>`;
    } else if (item.pairHint) {
      starHtml = `<span class="magnet-hint-pill">${escapeHtml(item.pairHint)}</span>`;
    } else {
      starHtml = '<span class="magnet-hint-pill">Přejeď jezdcem a spoj magnety</span>';
    }

    // Magnetické vagónky se šířkou odpovídající délce hlásky (1× krátká, 1.75× dlouhá!)
    const wagonsHtml = segments.map((seg, idx) => {
      const isAct = activePieceIdx === idx && !isMerged;
      const isLit = isMerged || (activePieceIdx >= 0 && idx <= activePieceIdx);
      const longBar = seg.isLong ? '<span class="magnet-long-bar" aria-hidden="true"></span>' : '';
      const cls = `magnet-wagon${seg.isLong ? ' is-long-vowel' : ''}${isAct ? ' is-active' : ''}${isLit ? ' is-lit' : ''}${isMerged ? ' is-merged' : ''}`;
      const gapHtml = idx < segments.length - 1
        ? `<span class="magnet-gap${isMerged ? ' is-closed' : ''}" aria-hidden="true"><span class="magnet-icon">${ico('magnet', '')}</span></span>`
        : '';
      return `
        <button type="button" class="${cls}" data-magnet-piece="${idx}"
                style="flex-grow: ${seg.weight};"
                aria-label="${escapeHtml(seg.piece)}${seg.isLong ? ' (dlouhá)' : ''}">
          <span class="magnet-wagon-txt">${escapeHtml(seg.piece)}</span>
          ${longBar}
        </button>${gapHtml}
      `;
    }).join('');

    // Obrázek / vlastní fotka z CardStudia (před scvaknutím jemný stín, po scvaknutí se rozsvítí!)
    const pic = findVisualForItem(item);
    const picHtml = pic
      ? `<button type="button" class="magnet-pic-box${isMerged ? ' is-revealed' : ' is-shadow-hint'}" data-magnet-action="speak-word" aria-label="Přečíst slovo ${escapeHtml(item.word)}">
           <div class="magnet-pic-inner">${pic.svg}</div>
           <span class="magnet-pic-cap">${isMerged ? escapeHtml(item.word) : '···'}</span>
         </button>`
      : '';

    const ratio = (currentPct / 100).toFixed(4);
    const showNav = deck.length > 1;
    const childCard = buildChildNameCard();
    const childQuickBtn = (childCard && !missionSession && !item.isChildName)
      ? `<button type="button" class="btn btn-sm" data-magnet-action="open-child-name" title="Otevřít moje jméno">${ico('user', '')}<span class="ui-btn-lbl">Moje jméno</span></button>`
      : '';
    const customChips = (s.magnetCustomWords || []).map((raw, i) => (
      `<span class="magnet-custom-chip">${escapeHtml(raw)} <button type="button" class="magnet-custom-del" data-magnet-del-custom="${i}" aria-label="Odebrat ${escapeHtml(raw)}">×</button></span>`
    )).join('');

    stage.innerHTML = `
      <div class="panel-card magnet-card${isMerged ? ' is-merged-done' : ''}${item.isChildName ? ' is-child-name-card' : ''}">
        <div class="magnet-top-row">
          <div class="magnet-nav-group">
            ${showNav ? `<button type="button" class="btn btn-sm" data-magnet-action="prev" aria-label="Předchozí">${ico('prev', '◀')}</button>` : ''}
            <span class="magnet-counter">${curIdx + 1} / ${deck.length}</span>
            ${showNav ? `<button type="button" class="btn btn-sm" data-magnet-action="next" aria-label="Další">${ico('next', '▶')}</button>` : ''}
          </div>
          ${starHtml}
          <div style="display:inline-flex; flex-wrap:wrap; gap:6px; align-items:center;">
            ${childQuickBtn}
            <button type="button" class="btn btn-sm btn-sage" data-magnet-action="speak-word">
              ${ico('speaker', '')}<span class="ui-btn-lbl">Přečíst</span>
            </button>
          </div>
        </div>

        <div class="magnet-arena${pic ? ' has-picture' : ''}">
          <div class="magnet-main-col">
            <div class="magnet-wagons-row${isMerged ? ' is-merged' : ''}" id="magnet-wagons-row">
              ${wagonsHtml}
            </div>

            <div class="magnet-rail${isMerged ? ' is-merged' : ''}" id="magnet-rail"
                 style="--magnet-pct: ${currentPct}%; --magnet-t: ${ratio};"
                 role="slider" aria-label="Přejeď prstem přes slabičný magnet"
                 aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(currentPct)}">
              <div class="magnet-rail-track">
                <div class="magnet-rail-fill"></div>
              </div>
              <div class="magnet-rail-rider is-rider-${riderId}" id="magnet-rail-rider" aria-hidden="true">${riderHtml}</div>
            </div>
          </div>
          ${picHtml}
        </div>

        <div class="magnet-bottom-bar">
          <button type="button" class="btn btn-sm${isMerged ? ' btn-sage' : ''}" data-magnet-action="split" ${!isMerged && currentPct === 0 ? 'disabled' : ''}>
            ${ico('magnet', '')}<span class="ui-btn-lbl">Rozpojit znovu</span>
          </button>
          <span class="magnet-status-txt" id="magnet-status-txt">
            ${isMerged
              ? `Spojeno: <strong>${escapeHtml(item.word)}</strong> — můžeš jezdit tam i zpět nebo rozpojit.`
              : 'Táhni jezdce zleva doprava — u dlouhé samohlásky je dráha delší.'}
          </span>
          ${showNav ? `<button type="button" class="btn btn-sm btn-primary" data-magnet-action="next"><span class="ui-btn-lbl">Další</span>${ico('next', '')}</button>` : ''}
        </div>

        <div class="magnet-custom-row parent-only-ui">
          <label for="input-magnet-custom" class="magnet-custom-lbl">${ico('edit', '')} Vlastní slovo (s pomlčkou):</label>
          <input type="text" id="input-magnet-custom" class="input-text input-compact" maxlength="28" placeholder="Např. MÁ-MA, DĚ-DA…" autocomplete="off">
          <button type="button" class="btn btn-sm btn-primary" data-magnet-action="add-custom">+ Přidat</button>
          ${customChips ? `<div class="magnet-custom-chips">${customChips}</div>` : ''}
        </div>
      </div>
    `;
  }

  function syncRailDomOnly(pct) {
    const rail = document.getElementById('magnet-rail');
    if (rail) {
      const clamped = Math.max(0, Math.min(100, pct));
      rail.style.setProperty('--magnet-pct', `${clamped}%`);
      rail.style.setProperty('--magnet-t', (clamped / 100).toFixed(4));
      rail.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }
    const row = document.getElementById('magnet-wagons-row');
    if (row) {
      row.querySelectorAll('[data-magnet-piece]').forEach((el) => {
        const idx = Number(el.dataset.magnetPiece);
        el.classList.toggle('is-active', !isMerged && idx === activePieceIdx);
        el.classList.toggle('is-lit', isMerged || (activePieceIdx >= 0 && idx <= activePieceIdx));
      });
    }
  }

  /* ---------- Interakce a magnetické scvaknutí ---------- */

  function resetCurrentItem(keepStars) {
    isMerged = false;
    activePieceIdx = -1;
    currentPct = 0;
    countedThisRound = false;
    if (!keepStars) starCount = 0;
    render();
  }

  function triggerMagneticMerge() {
    if (isMerged) return false;
    const item = getCurrentItem();
    const s = getSentState();
    isMerged = true;
    currentPct = 100;
    activePieceIdx = item.pieces.length - 1;

    if (global.KlidnaAudio && typeof global.KlidnaAudio.playGentleChime === 'function') {
      global.KlidnaAudio.playGentleChime();
    }
    const mergedDone = Promise.resolve(speakMergedWord(item)).catch(() => false);

    // Volitelné přesýpací hvězdičky / Denní úkolník
    if (!countedThisRound) {
      countedThisRound = true;
      if (global.KlidnaStorage && typeof global.KlidnaStorage.recordDailyActivity === 'function') {
        global.KlidnaStorage.recordDailyActivity('sentences', 1);
      }
      if (missionSession) {
        missionSession.count = Math.min(missionSession.goalCount, missionSession.count + 1);
        if (global.KlidnaStarGoal) {
          global.KlidnaStarGoal.playProgressSound(missionSession.count, missionSession.goalCount);
        }
        if (missionSession.count >= missionSession.goalCount) {
          const cb = missionSession.onComplete;
          const doneCount = missionSession.count;
          const doneGoal = missionSession.goalCount;
          missionSession.onComplete = null;
          if (global.KlidnaReward) {
            global.KlidnaReward.celebrate({ playChime: false, speak: false });
          }
          if (typeof cb === 'function') {
            Promise.race([mergedDone, new Promise((r) => setTimeout(r, 3200))]).then(() => {
              setTimeout(() => cb({ count: doneCount, goal: doneGoal }), 350);
            });
          }
        }
      } else {
        const target = Number(s.magnetStarTarget) || 0;
        if (target > 0) {
          starCount = Math.min(target, starCount + 1);
          if (global.KlidnaStarGoal) {
            global.KlidnaStarGoal.playProgressSound(starCount, target);
          }
          if (starCount >= target && global.KlidnaReward) {
            global.KlidnaReward.celebrate({
              playChime: false,
              speak: true,
              speakDelayMs: 220,
              afterPromise: mergedDone,
              shouldStillSpeak: () => global.KlidnaRouter && global.KlidnaRouter.getCurrent() === 'sentences'
            });
          }
        }
      }
    }

    render();
    return true;
  }

  function scrubToPct(pct, opts) {
    const o = opts || {};
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const item = getCurrentItem();
    const s = getSentState();
    const segments = computeSegments(item.pieces);
    const allowReverse = !(global.KlidnaStorage && typeof global.KlidnaStorage.isReverseScrubEnabled === 'function' && !global.KlidnaStorage.isReverseScrubEnabled());
    const hyst = 3.0; // 3 % mrtvá zóna proti chvění ruky

    currentPct = clamped;

    // 1) Dosažení magnetického cíle na konci kolejnice (>= 88 %)
    if (clamped >= 88) {
      if (!isMerged) {
        triggerMagneticMerge();
      } else if (o.fromDrag && activePieceIdx !== item.pieces.length) {
        activePieceIdx = item.pieces.length;
        speakMergedWord(item);
        syncRailDomOnly(clamped);
      } else {
        syncRailDomOnly(clamped);
      }
      return { merged: isMerged, activePieceIdx };
    }

    // 2) Určení aktivního vagónku podle vážených úseků
    let rawIdx = segments.length - 1;
    for (let i = 0; i < segments.length; i++) {
      if (clamped < segments[i].endPct) {
        rawIdx = i;
        break;
      }
    }

    const prevIdx = activePieceIdx;
    let shouldSpeak = false;

    if (prevIdx < 0) {
      activePieceIdx = rawIdx;
      shouldSpeak = true;
    } else if (rawIdx > prevIdx) {
      const boundary = segments[prevIdx] ? segments[prevIdx].endPct : 0;
      if (clamped >= boundary + hyst || !o.fromDrag) {
        activePieceIdx = rawIdx;
        shouldSpeak = true;
      }
    } else if (rawIdx < prevIdx && (allowReverse || !o.fromDrag)) {
      const boundary = segments[Math.min(prevIdx, segments.length - 1)].startPct;
      if (clamped <= boundary - hyst || clamped <= 2 || !o.fromDrag) {
        activePieceIdx = rawIdx;
        shouldSpeak = true;
      }
    }

    if (shouldSpeak && activePieceIdx >= 0 && activePieceIdx < item.pieces.length) {
      speakPiece(item.pieces[activePieceIdx], s.magnetLevel);
    }
    syncRailDomOnly(clamped);
    return { merged: isMerged, activePieceIdx };
  }

  function stepDeck(delta) {
    const deck = getActiveDeck();
    if (deck.length === 0) return;
    curIdx = ((curIdx + delta) % deck.length + deck.length) % deck.length;
    const s = getSentState();
    const target = Number(s.magnetStarTarget) || 0;
    if (!missionSession && target > 0 && starCount >= target) {
      starCount = 0;
    }
    resetCurrentItem(true);
  }

  function setLevel(lvl) {
    if (!['phonemes', 'words2', 'words3'].includes(lvl)) return;
    const s = getSentState();
    s.magnetLevel = lvl;
    customFocusItem = null;
    curIdx = 0;
    global.KlidnaStorage.save();
    resetCurrentItem(true);
  }

  function addCustomWord(rawText) {
    const parsed = parseCustomWord(rawText);
    if (!parsed) return null;
    const s = getSentState();
    const formatted = parsed.pieces.join('-');
    if (!s.magnetCustomWords.includes(formatted)) {
      s.magnetCustomWords.unshift(formatted);
      if (s.magnetCustomWords.length > 20) s.magnetCustomWords.length = 20;
    }
    // Přepneme na odpovídající úroveň, aby ho rodič hned viděl na prvním místě
    if (parsed.pieces.every((p) => p.length === 1)) s.magnetLevel = 'phonemes';
    else if (parsed.pieces.length === 2) s.magnetLevel = 'words2';
    else s.magnetLevel = 'words3';
    customFocusItem = null;
    curIdx = 0;
    global.KlidnaStorage.save();
    resetCurrentItem(true);
    return parsed;
  }

  let sessionSavedLevel = null;

  function startSession(opts) {
    const cfg = opts || {};
    const rawGoal = Math.round(Number(cfg.goalCount));
    const goal = (Number.isFinite(rawGoal) && rawGoal >= 1 && rawGoal <= 20) ? rawGoal : 3;
    const s = getSentState();
    if (sessionSavedLevel === null) {
      sessionSavedLevel = s.magnetLevel || 'words2';
    }
    if (['phonemes', 'words2', 'words3'].includes(cfg.magnetLevel)) {
      s.magnetLevel = cfg.magnetLevel;
    }
    const parsedPrompt = cfg.prompt ? parseCustomWord(cfg.prompt) : null;
    customFocusItem = parsedPrompt || null;
    curIdx = 0;
    missionSession = {
      level: s.magnetLevel,
      prompt: cfg.prompt || '',
      goalCount: goal,
      count: 0,
      onComplete: typeof cfg.onComplete === 'function' ? cfg.onComplete : null
    };
    resetCurrentItem(false);
  }

  function endSession() {
    missionSession = null;
    customFocusItem = null;
    if (sessionSavedLevel !== null) {
      const s = getSentState();
      s.magnetLevel = sessionSavedLevel;
      sessionSavedLevel = null;
    }
    render();
  }

  /* ---------- Eventy ---------- */

  function bindEvents() {
    const stage = document.getElementById('syllable-magnet-stage');
    if (!stage) return;

    const calcPctFromClientX = (railEl, clientX) => {
      if (!railEl || typeof railEl.getBoundingClientRect !== 'function') return 0;
      const rect = railEl.getBoundingClientRect();
      const pad = 22;
      const span = Math.max(30, rect.width - pad * 2);
      return Math.max(0, Math.min(100, ((clientX - (rect.left + pad)) / span) * 100));
    };

    stage.addEventListener('pointerdown', (ev) => {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
      const rail = ev.target && ev.target.closest ? ev.target.closest('#magnet-rail') : null;
      if (!rail) return;
      activeDrag = { pointerId: ev.pointerId, railEl: rail, moved: true };
      if (typeof rail.setPointerCapture === 'function' && ev.pointerId !== undefined) {
        try { rail.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
      }
      const pct = calcPctFromClientX(rail, ev.clientX || 0);
      scrubToPct(pct, { fromDrag: true });
    });

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('pointermove', (ev) => {
        if (!activeDrag) return;
        if (activeDrag.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== activeDrag.pointerId) return;
        const pct = calcPctFromClientX(activeDrag.railEl, ev.clientX || 0);
        scrubToPct(pct, { fromDrag: true });
      });
      const finishDrag = (ev) => {
        if (!activeDrag) return;
        if (activeDrag.pointerId !== undefined && ev && ev.pointerId !== undefined && ev.pointerId !== activeDrag.pointerId) return;
        activeDrag = null;
      };
      document.addEventListener('pointerup', finishDrag);
      document.addEventListener('pointercancel', finishDrag);
    }

    stage.addEventListener('click', (ev) => {
      const pieceBtn = ev.target && ev.target.closest ? ev.target.closest('[data-magnet-piece]') : null;
      if (pieceBtn) {
        const idx = Number(pieceBtn.dataset.magnetPiece);
        const item = getCurrentItem();
        const segs = computeSegments(item.pieces);
        if (segs[idx]) {
          if (isMerged) {
            speakMergedWord(item);
          } else {
            activePieceIdx = idx;
            currentPct = Math.round(segs[idx].midPct);
            speakPiece(item.pieces[idx], getSentState().magnetLevel);
            syncRailDomOnly(currentPct);
          }
        }
        return;
      }

      const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-magnet-del-custom]') : null;
      if (delBtn) {
        const idx = Number(delBtn.dataset.magnetDelCustom);
        const s = getSentState();
        if (Number.isInteger(idx) && s.magnetCustomWords[idx] !== undefined) {
          s.magnetCustomWords.splice(idx, 1);
          global.KlidnaStorage.save();
          curIdx = 0;
          resetCurrentItem(true);
        }
        return;
      }

      const actBtn = ev.target && ev.target.closest ? ev.target.closest('[data-magnet-action]') : null;
      if (!actBtn) return;
      const act = actBtn.dataset.magnetAction;
      if (act === 'prev') {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        stepDeck(-1);
      } else if (act === 'next') {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        stepDeck(1);
      } else if (act === 'split') {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        resetCurrentItem(true);
      } else if (act === 'open-child-name') {
        const card = buildChildNameCard();
        if (card) {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          setLevel(card.targetLevel);
          if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.syncMagnetLevelUI === 'function') {
            global.KlidnaSentencesModule.syncMagnetLevelUI();
          }
        }
      } else if (act === 'speak-word') {
        speakMergedWord(getCurrentItem());
      } else if (act === 'add-custom') {
        const inp = document.getElementById('input-magnet-custom');
        if (inp && inp.value.trim()) {
          const added = addCustomWord(inp.value);
          if (added && global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        }
      }
    });
  }

  function init() {
    bindEvents();
  }

  global.KlidnaSyllableMagnet = {
    init,
    render,
    setLevel,
    stepDeck,
    resetCurrentItem,
    scrubToPct,
    triggerMagneticMerge,
    addCustomWord,
    parseCustomWord,
    computePieceWeight,
    computeSegments,
    isPieceLong,
    getActiveDeck,
    getCurrentItem,
    getStateSnapshot: () => ({ curIdx, isMerged, activePieceIdx, currentPct, starCount }),
    startSession,
    endSession,
    PRESET_DECKS
  };
})(window);
