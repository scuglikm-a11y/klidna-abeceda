/* ==========================================================================
   JAZYKOVÝ BALÍČEK: Čeština (cs) — texty, abeceda, hlásky, slabiky
   Odděleno od logiky aplikace pro snadné budoucí přidání SK / EN / DE.
   ========================================================================== */

(function (global) {
  'use strict';

  const PACKS = global.KLIDNA_LANG_PACKS || (global.KLIDNA_LANG_PACKS = {});

  const VOWELS = new Set(['A', 'Á', 'E', 'É', 'Ě', 'I', 'Í', 'O', 'Ó', 'U', 'Ú', 'Ů', 'Y', 'Ý']);

  const ALPHABET_AZ = [
    'A', 'Á', 'B', 'C', 'Č', 'D', 'Ď', 'E', 'É', 'Ě', 'F', 'G', 'H', 'CH',
    'I', 'Í', 'J', 'K', 'L', 'M', 'N', 'Ň', 'O', 'Ó', 'P', 'Q', 'R', 'Ř',
    'S', 'Š', 'T', 'Ť', 'U', 'Ú', 'Ů', 'V', 'W', 'X', 'Y', 'Ý', 'Z', 'Ž'
  ];

  const ALPHABET_QWERTY = [
    ['Á', 'Č', 'Ď', 'É', 'Ě', 'Í', 'Ň', 'Ó', 'Ř', 'Š', 'Ť', 'Ú', 'Ů', 'Ý', 'Ž'],
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'CH', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

  const QUICK_SYLLABLES = [
    'MA', 'MÁ', 'ME', 'MI', 'MO', 'MU',
    'PA', 'PÁ', 'PE', 'PO',
    'TA', 'TÁ', 'TE', 'TO',
    'LA', 'LE', 'SA', 'SE', 'NA', 'NE', 'BA', 'BE', 'DA', 'JA'
  ];

  // 100 % ověřeno přes piper_phonemize.wasm (Etapa 5.30): bez „dlouhé dlouhé“, „s kroužkem s kroužkem“ ani „ká-vé“
  const PHONETIC_LETTERS = {
    A: 'a.', Á: 'dlouhé a.', B: 'b.', C: 'c.', Č: 'č.', D: 'd.', Ď: 'ď.',
    E: 'e.', É: 'dlouhé e.', Ě: 'je.', F: 'f.', G: 'g.', H: 'h.', CH: 'ch.',
    I: 'i.', Í: 'dlouhé i.', J: 'j.', K: 'k.', L: 'l.', M: 'm.', N: 'n.', Ň: 'ň.',
    O: 'o.', Ó: 'dlouhé o.', P: 'p.', Q: 'kvé.', R: 'r.', Ř: 'eř.', S: 's.', Š: 'š.',
    T: 't.', Ť: 'ť.', U: 'u.', Ú: 'dlouhé u.', Ů: 'u s kroužkem.', V: 'vé.', W: 'vé.', X: 'iks.',
    Y: 'ypsilon.', Ý: 'dlouhé ypsilon.', Z: 'z.', Ž: 'ž.'
  };

  const LETTER_NAMES = {
    A: 'A.', Á: 'Dlouhé a.', B: 'Bé.', C: 'Cé.', Č: 'Čé.', D: 'Dé.', Ď: 'Ďé.',
    E: 'Éčko.', É: 'Dlouhé e.', Ě: 'E s háčkem.', F: 'Ef.', G: 'Géčko.', H: 'Háčko.', CH: 'Chá.',
    I: 'I.', Í: 'Dlouhé i.', J: 'Jé.', K: 'Ká.', L: 'El.', M: 'Em.', N: 'Enko.', Ň: 'Eň.',
    O: 'O.', Ó: 'Dlouhé o.', P: 'Pé.', Q: 'Kvé.', R: 'Er.', Ř: 'Eř.', S: 'Es.', Š: 'Eš.',
    T: 'Té.', Ť: 'Ťé.', U: 'U.', Ú: 'Dlouhé u.', Ů: 'U s kroužkem.', V: 'Véčko.',
    W: 'Dvojité vé.', X: 'Iks.', Y: 'Ypsilon.', Ý: 'Dlouhé ypsilon.', Z: 'Zet.', Ž: 'Žet.'
  };

  const SYLLABLE_DICT = {
    mama: ['má', 'ma'],
    máma: ['má', 'ma'],
    tata: ['tá', 'ta'],
    táta: ['tá', 'ta'],
    baba: ['bá', 'ba'],
    bába: ['bá', 'ba'],
    deda: ['dě', 'da'],
    děda: ['dě', 'da'],
    auto: ['au', 'to'],
    letadlo: ['le', 'ta', 'dlo'],
    jablko: ['jab', 'lko'],
    banán: ['ba', 'nán'],
    kráva: ['krá', 'va'],
    kočka: ['koč', 'ka'],
    pejsek: ['pej', 'sek'],
    slunce: ['slun', 'ce'],
    měsíc: ['mě', 'síc'],
    hvězda: ['hvěz', 'da'],
    postel: ['pos', 'tel'],
    židle: ['žid', 'le'],
    hrnek: ['hr', 'nek'],
    kniha: ['kni', 'ha'],
    medvídek: ['med', 'ví', 'dek'],
    lokomotiva: ['lo', 'ko', 'mo', 'ti', 'va'],
    chobotnice: ['cho', 'bot', 'ni', 'ce']
  };

  function tokenizeWord(word) {
    const up = String(word || '').toUpperCase().trim();
    const out = [];
    for (let i = 0; i < up.length; i++) {
      if (up[i] === 'C' && up[i + 1] === 'H') {
        out.push('CH');
        i += 1;
      } else if (up[i].trim()) {
        out.push(up[i]);
      }
    }
    return out;
  }

  /* Jednoduché a spolehlivé dělení českého slova na slabiky (včetně výjimek) */
  function splitToSyllables(tokens) {
    if (!Array.isArray(tokens) || tokens.length === 0) return [];
    const wordLower = tokens.join('').toLowerCase();
    if (SYLLABLE_DICT[wordLower]) {
      const parts = SYLLABLE_DICT[wordLower];
      const res = [];
      let cursor = 0;
      for (const p of parts) {
        const pToks = tokenizeWord(p);
        res.push({ start: cursor, end: cursor + pToks.length, text: tokens.slice(cursor, cursor + pToks.length).join('') });
        cursor += pToks.length;
      }
      if (cursor === tokens.length) return res;
    }

    const vowelIndices = [];
    tokens.forEach((tok, idx) => {
      if (VOWELS.has(tok.toUpperCase())) vowelIndices.push(idx);
    });
    if (vowelIndices.length <= 1) {
      return [{ start: 0, end: tokens.length, text: tokens.join('') }];
    }

    const chunks = [];
    let start = 0;
    for (let v = 0; v < vowelIndices.length - 1; v++) {
      const vCur = vowelIndices[v];
      const vNext = vowelIndices[v + 1];
      const gap = vNext - vCur - 1;
      let splitAt = vCur + 1;
      if (gap === 1) splitAt = vCur + 1;
      else if (gap >= 2) splitAt = vCur + 2;
      chunks.push({ start, end: splitAt, text: tokens.slice(start, splitAt).join('') });
      start = splitAt;
    }
    if (start < tokens.length) {
      chunks.push({ start, end: tokens.length, text: tokens.slice(start).join('') });
    }
    return chunks;
  }

  PACKS.cs = {
    code: 'cs',
    name: 'Čeština',
    vowels: VOWELS,
    alphabetAZ: ALPHABET_AZ,
    alphabetQWERTY: ALPHABET_QWERTY,
    quickSyllables: QUICK_SYLLABLES,
    phoneticLetters: PHONETIC_LETTERS,
    letterNames: LETTER_NAMES,
    tokenizeWord,
    splitToSyllables,
    strings: {
      appTitle: 'Klidná slova a abeceda',
      parentBtn: 'Pro rodiče',
      homeBtn: 'Domů',
      modTracingTitle: 'Abeceda a opisování',
      modTracingDesc: '42 písmen, číslice 0–9 a vedený tah prstem',
      modSentencesTitle: 'Skládání slov a vět',
      modSentencesDesc: 'Slabiky, slabičný magnet a plynulé čtení',
      modMathTitle: 'Počítání (+ a −)',
      modMathDesc: 'Obrázky, korálky, číselná dráha a z hlavy',
      modColorsShapesTitle: 'Barvy a tvary',
      modColorsShapesDesc: 'Objevování, hledání a obtahování tvarů',
      modCalendarTitle: 'Dny a čas',
      modCalendarDesc: 'Dny v týdnu, roční období a procvičování',
      modWordsTitle: 'Komunikátor (AAK)',
      modWordsDesc: 'Komunikační kartičky a vlastní fotky'
    }
  };
})(window);
