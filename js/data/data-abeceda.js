/* ==========================================================================
   KLIDNÁ ABECEDA — Kompletní data 42 českých písmen a jejich SVG ilustrace
   Převzato z předlohy „Klidná abeceda“ v klidném pastelovém stylu Haven.
   ========================================================================== */

(function (global) {
  'use strict';

  const ALPHABET = [
    { id: 'a',  upper: 'A',  lower: 'a',  word: 'Auto',       matchType: 'start',    diacritic: false, speak: 'A.' },
    { id: 'aa', upper: 'Á',  lower: 'á',  word: 'Kráva',      matchType: 'contains', diacritic: true,  speak: 'Dlouhé a.' },
    { id: 'b',  upper: 'B',  lower: 'b',  word: 'Buben',      matchType: 'start',    diacritic: false, speak: 'Bé.' },
    { id: 'c',  upper: 'C',  lower: 'c',  word: 'Citron',     matchType: 'start',    diacritic: false, speak: 'Cé.' },
    { id: 'cc', upper: 'Č',  lower: 'č',  word: 'Čepice',     matchType: 'start',    diacritic: true,  speak: 'Čé.' },
    { id: 'd',  upper: 'D',  lower: 'd',  word: 'Dort',       matchType: 'start',    diacritic: false, speak: 'Dé.' },
    { id: 'dd', upper: 'Ď',  lower: 'ď',  word: 'Loď',        matchType: 'contains', diacritic: true,  speak: 'Ďé.' },
    { id: 'e',  upper: 'E',  lower: 'e',  word: 'Emu',        matchType: 'start',    diacritic: false, speak: 'Éčko.' },
    { id: 'ee', upper: 'É',  lower: 'é',  word: 'Chléb',      matchType: 'contains', diacritic: true,  speak: 'Dlouhé e.' },
    { id: 'ec', upper: 'Ě',  lower: 'ě',  word: 'Měsíc',      matchType: 'contains', diacritic: true,  speak: 'E s háčkem.' },
    { id: 'f',  upper: 'F',  lower: 'f',  word: 'Fialka',     matchType: 'start',    diacritic: false, speak: 'Ef.' },
    { id: 'g',  upper: 'G',  lower: 'g',  word: 'Glóbus',     matchType: 'start',    diacritic: false, speak: 'Géčko.' },
    { id: 'h',  upper: 'H',  lower: 'h',  word: 'Hvězda',     matchType: 'start',    diacritic: false, speak: 'Háčko.' },
    { id: 'ch', upper: 'CH', lower: 'ch', word: 'Chobotnice', matchType: 'start',    diacritic: false, speak: 'Chá.' },
    { id: 'i',  upper: 'I',  lower: 'i',  word: 'Iglú',       matchType: 'start',    diacritic: false, speak: 'I.' },
    { id: 'ii', upper: 'Í',  lower: 'í',  word: 'Míč',        matchType: 'contains', diacritic: true,  speak: 'Dlouhé i.' },
    { id: 'j',  upper: 'J',  lower: 'j',  word: 'Jablko',     matchType: 'start',    diacritic: false, speak: 'Jé.' },
    { id: 'k',  upper: 'K',  lower: 'k',  word: 'Kočka',      matchType: 'start',    diacritic: false, speak: 'Ká.' },
    { id: 'l',  upper: 'L',  lower: 'l',  word: 'List',       matchType: 'start',    diacritic: false, speak: 'El.' },
    { id: 'm',  upper: 'M',  lower: 'm',  word: 'Mrak',       matchType: 'start',    diacritic: false, speak: 'Em.' },
    { id: 'n',  upper: 'N',  lower: 'n',  word: 'Nůžky',      matchType: 'start',    diacritic: false, speak: 'Enko.' },
    { id: 'nn', upper: 'Ň',  lower: 'ň',  word: 'Kůň',        matchType: 'contains', diacritic: true,  speak: 'Eň.' },
    { id: 'o',  upper: 'O',  lower: 'o',  word: 'Ovce',       matchType: 'start',    diacritic: false, speak: 'O.' },
    { id: 'oo', upper: 'Ó',  lower: 'ó',  word: 'Balón',      matchType: 'contains', diacritic: true,  speak: 'Dlouhé o.' },
    { id: 'p',  upper: 'P',  lower: 'p',  word: 'Pes',        matchType: 'start',    diacritic: false, speak: 'Pé.' },
    { id: 'q',  upper: 'Q',  lower: 'q',  word: 'Aquapark',   matchType: 'contains', diacritic: false, speak: 'Kvé.' },
    { id: 'r',  upper: 'R',  lower: 'r',  word: 'Ryba',       matchType: 'start',    diacritic: false, speak: 'Er.' },
    { id: 'rr', upper: 'Ř',  lower: 'ř',  word: 'Řepa',       matchType: 'start',    diacritic: true,  speak: 'Eř.' },
    { id: 's',  upper: 'S',  lower: 's',  word: 'Slunce',     matchType: 'start',    diacritic: false, speak: 'Es.' },
    { id: 'ss', upper: 'Š',  lower: 'š',  word: 'Šnek',       matchType: 'start',    diacritic: true,  speak: 'Eš.' },
    { id: 't',  upper: 'T',  lower: 't',  word: 'Tulipán',    matchType: 'start',    diacritic: false, speak: 'Té.' },
    { id: 'tt', upper: 'Ť',  lower: 'ť',  word: 'Ťapka',      matchType: 'start',    diacritic: true,  speak: 'Ťé.' },
    { id: 'u',  upper: 'U',  lower: 'u',  word: 'Ulita',      matchType: 'start',    diacritic: false, speak: 'U.' },
    { id: 'uu', upper: 'Ú',  lower: 'ú',  word: 'Úl',         matchType: 'start',    diacritic: true,  speak: 'Dlouhé u.' },
    { id: 'uk', upper: 'Ů',  lower: 'ů',  word: 'Dům',        matchType: 'contains', diacritic: true,  speak: 'U s kroužkem.' },
    { id: 'v',  upper: 'V',  lower: 'v',  word: 'Vlak',       matchType: 'start',    diacritic: false, speak: 'Véčko.' },
    { id: 'w',  upper: 'W',  lower: 'w',  word: 'Kiwi',       matchType: 'contains', diacritic: false, speak: 'Dvojité vé.' },
    { id: 'x',  upper: 'X',  lower: 'x',  word: 'Xylofon',    matchType: 'start',    diacritic: false, speak: 'Iks.' },
    { id: 'y',  upper: 'Y',  lower: 'y',  word: 'Yeti',       matchType: 'start',    diacritic: false, speak: 'Ypsilon.' },
    { id: 'yy', upper: 'Ý',  lower: 'ý',  word: 'Sýr',        matchType: 'contains', diacritic: true,  speak: 'Dlouhé ypsilon.' },
    { id: 'z',  upper: 'Z',  lower: 'z',  word: 'Zebra',      matchType: 'start',    diacritic: false, speak: 'Zet.' },
    { id: 'zz', upper: 'Ž',  lower: 'ž',  word: 'Žába',       matchType: 'start',    diacritic: true,  speak: 'Žet.' }
  ];

  function getAlphabetWordSvg(id) {
    const s = 'stroke="var(--on-surface)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    switch (id) {
      case 'a':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M14 48 L18 34 Q22 28 32 28 L48 28 Q56 28 60 36 L66 40 L66 52 L14 52 Z" fill="var(--illus-sky)" ${s}/><rect x="26" y="32" width="12" height="10" rx="2" fill="var(--illus-cream)" ${s}/><rect x="42" y="32" width="12" height="10" rx="2" fill="var(--illus-cream)" ${s}/><circle cx="25" cy="54" r="7" fill="var(--illus-brown)" ${s}/><circle cx="55" cy="54" r="7" fill="var(--illus-brown)" ${s}/></svg>`;
      case 'aa':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="18" y="32" width="44" height="28" rx="10" fill="var(--illus-cream)" ${s}/><circle cx="30" cy="44" r="5" fill="var(--illus-brown)"/><circle cx="48" cy="50" r="4" fill="var(--illus-brown)"/><circle cx="24" cy="30" r="12" fill="var(--illus-cream)" ${s}/><path d="M14 24 Q10 18 16 18" fill="none" ${s}/><path d="M34 24 Q38 18 32 18" fill="none" ${s}/><ellipse cx="24" cy="34" rx="7" ry="5" fill="var(--illus-coral)" ${s}/><circle cx="20" cy="27" r="1.5" fill="var(--on-surface)"/><circle cx="28" cy="27" r="1.5" fill="var(--on-surface)"/></svg>`;
      case 'b':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="16" y="32" width="48" height="30" rx="6" fill="var(--illus-coral)" ${s}/><ellipse cx="40" cy="32" rx="24" ry="7" fill="var(--illus-cream)" ${s}/><path d="M22 38 L30 58 L40 39 L50 58 L58 38" fill="none" ${s}/><line x1="20" y1="16" x2="36" y2="30" ${s}/><line x1="60" y1="16" x2="44" y2="30" ${s}/></svg>`;
      case 'c':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="40" cy="42" rx="24" ry="17" fill="var(--illus-amber)" ${s}/><circle cx="15" cy="42" r="3" fill="var(--illus-amber)" ${s}/><circle cx="65" cy="42" r="3" fill="var(--illus-amber)" ${s}/><path d="M40 25 Q46 16 54 20 Q48 27 40 25 Z" fill="var(--illus-leaf)" ${s}/></svg>`;
      case 'cc':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="18" r="6" fill="var(--illus-amber)" ${s}/><path d="M18 52 C18 30 62 30 62 52 Z" fill="var(--illus-sky)" ${s}/><rect x="15" y="50" width="50" height="11" rx="5" fill="var(--illus-cream)" ${s}/></svg>`;
      case 'd':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="18" y="36" width="44" height="24" rx="4" fill="var(--illus-coral)" ${s}/><path d="M18 40 Q26 48 34 40 Q42 48 50 40 Q58 48 62 40 L62 36 L18 36 Z" fill="var(--illus-cream)" ${s}/><rect x="37" y="20" width="6" height="16" rx="1" fill="var(--illus-sky)" ${s}/><path d="M40 12 Q44 16 40 20 Q36 16 40 12 Z" fill="var(--illus-amber)" ${s}/></svg>`;
      case 'dd':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><polygon points="40,16 40,46 58,46" fill="var(--illus-cream)" ${s}/><polygon points="38,22 38,46 22,46" fill="var(--illus-sky)" ${s}/><path d="M14 48 L66 48 L58 62 L22 62 Z" fill="var(--illus-brown)" ${s}/><path d="M12 65 Q26 60 40 65 Q54 70 68 65" fill="none" stroke="var(--illus-sky)" stroke-width="2.5" stroke-linecap="round"/></svg>`;
      case 'e':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="42" cy="48" rx="17" ry="13" fill="var(--illus-brown)" ${s}/><path d="M32 42 Q32 22 36 18" fill="none" stroke="var(--illus-brown)" stroke-width="6" stroke-linecap="round"/><circle cx="38" cy="18" r="6" fill="var(--illus-brown)" ${s}/><polygon points="43,17 51,19 43,21" fill="var(--illus-amber)" ${s}/><line x1="37" y1="61" x2="35" y2="70" ${s}/><line x1="47" y1="61" x2="49" y2="70" ${s}/></svg>`;
      case 'ee':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M16 54 C16 32 64 32 64 54 Z" fill="var(--illus-sand)" ${s}/><rect x="16" y="52" width="48" height="8" rx="3" fill="var(--illus-brown)" ${s}/><line x1="30" y1="36" x2="34" y2="42" ${s}/><line x1="40" y1="34" x2="44" y2="40" ${s}/><line x1="50" y1="36" x2="54" y2="42" ${s}/></svg>`;
      case 'ec':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M46 18 A22 22 0 1 0 60 56 A17 17 0 1 1 46 18 Z" fill="var(--illus-amber)" ${s}/><polygon points="56,22 58,27 63,27 59,30 60,35 56,32 52,35 53,30 49,27 54,27" fill="var(--illus-amber)" ${s}/></svg>`;
      case 'f':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><line x1="40" y1="38" x2="40" y2="66" stroke="var(--illus-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M40 54 Q52 46 54 56 Q46 60 40 54 Z" fill="var(--illus-leaf)" ${s}/><circle cx="40" cy="24" r="8" fill="var(--illus-plum)" ${s}/><circle cx="30" cy="30" r="8" fill="var(--illus-plum)" ${s}/><circle cx="50" cy="30" r="8" fill="var(--illus-plum)" ${s}/><circle cx="34" cy="40" r="8" fill="var(--illus-plum)" ${s}/><circle cx="46" cy="40" r="8" fill="var(--illus-plum)" ${s}/><circle cx="40" cy="32" r="5" fill="var(--illus-amber)" ${s}/></svg>`;
      case 'g':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="36" r="20" fill="var(--illus-sky)" ${s}/><path d="M30 26 Q38 30 34 38 Q28 40 28 32 Z" fill="var(--illus-leaf)" ${s}/><path d="M46 28 Q54 32 50 44 Q42 46 44 34 Z" fill="var(--illus-leaf)" ${s}/><path d="M20 56 Q40 64 60 56" fill="none" ${s}/><line x1="40" y1="59" x2="40" y2="66" ${s}/><line x1="28" y1="66" x2="52" y2="66" ${s}/></svg>`;
      case 'h':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><polygon points="40,14 47,30 65,32 51,44 55,62 40,53 25,62 29,44 15,32 33,30" fill="var(--illus-amber)" ${s}/></svg>`;
      case 'ch':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="32" r="16" fill="var(--illus-coral)" ${s}/><circle cx="34" cy="31" r="2.2" fill="var(--on-surface)"/><circle cx="46" cy="31" r="2.2" fill="var(--on-surface)"/><path d="M36 37 Q40 40 44 37" fill="none" ${s}/><path d="M28 45 Q20 56 24 62" fill="none" stroke="var(--illus-coral)" stroke-width="5" stroke-linecap="round"/><path d="M36 47 Q34 58 36 64" fill="none" stroke="var(--illus-coral)" stroke-width="5" stroke-linecap="round"/><path d="M44 47 Q46 58 44 64" fill="none" stroke="var(--illus-coral)" stroke-width="5" stroke-linecap="round"/><path d="M52 45 Q60 56 56 62" fill="none" stroke="var(--illus-coral)" stroke-width="5" stroke-linecap="round"/></svg>`;
      case 'i':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M16 56 C16 28 64 28 64 56 Z" fill="var(--illus-cream)" ${s}/><path d="M32 56 L32 44 Q40 38 48 44 L48 56 Z" fill="var(--illus-sky)" ${s}/><line x1="24" y1="38" x2="56" y2="38" ${s}/><line x1="18" y1="47" x2="32" y2="47" ${s}/><line x1="48" y1="47" x2="62" y2="47" ${s}/></svg>`;
      case 'ii':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="40" r="22" fill="var(--illus-cream)" ${s}/><path d="M24 25 Q40 38 56 25" fill="none" stroke="var(--illus-coral)" stroke-width="4"/><path d="M20 44 Q40 34 60 44" fill="none" stroke="var(--illus-sky)" stroke-width="4"/><circle cx="40" cy="40" r="22" fill="none" ${s}/></svg>`;
      case 'j':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M40 28 C26 24 18 36 22 50 C25 60 35 64 40 60 C45 64 55 60 58 50 C62 36 54 24 40 28 Z" fill="var(--illus-coral)" ${s}/><line x1="40" y1="28" x2="40" y2="18" ${s}/><path d="M40 20 Q50 14 54 20 Q48 26 40 20 Z" fill="var(--illus-leaf)" ${s}/></svg>`;
      case 'k':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><polygon points="22,34 24,18 35,28" fill="var(--illus-sand)" ${s}/><polygon points="58,34 56,18 45,28" fill="var(--illus-sand)" ${s}/><circle cx="40" cy="44" r="18" fill="var(--illus-sand)" ${s}/><circle cx="34" cy="41" r="2" fill="var(--on-surface)"/><circle cx="46" cy="41" r="2" fill="var(--on-surface)"/><polygon points="38,46 42,46 40,49" fill="var(--illus-coral)"/><line x1="16" y1="45" x2="28" y2="46" ${s}/><line x1="52" y1="46" x2="64" y2="45" ${s}/></svg>`;
      case 'l':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M22 58 C20 32 40 18 60 20 C60 44 46 60 22 58 Z" fill="var(--illus-leaf)" ${s}/><path d="M16 64 Q36 44 52 28" fill="none" ${s}/></svg>`;
      case 'm':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M22 54 H58 A10 10 0 0 0 58 34 A14 14 0 0 0 32 28 A12 12 0 0 0 22 54 Z" fill="var(--illus-cream)" ${s}/></svg>`;
      case 'n':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><line x1="28" y1="44" x2="58" y2="22" stroke="var(--illus-slate)" stroke-width="4" stroke-linecap="round"/><line x1="28" y1="36" x2="58" y2="58" stroke="var(--illus-slate)" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="28" r="8" fill="none" stroke="var(--illus-coral)" stroke-width="3.5"/><circle cx="22" cy="52" r="8" fill="none" stroke="var(--illus-coral)" stroke-width="3.5"/></svg>`;
      case 'nn':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="24" y="38" width="32" height="18" rx="6" fill="var(--illus-brown)" ${s}/><path d="M24 44 L18 24 L28 20 L34 38" fill="var(--illus-brown)" ${s}/><polygon points="20,16 24,22 18,22" fill="var(--illus-brown)" ${s}/><line x1="28" y1="56" x2="28" y2="66" ${s}/><line x1="52" y1="56" x2="52" y2="66" ${s}/><circle cx="22" cy="25" r="1.5" fill="var(--on-surface)"/></svg>`;
      case 'o':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="34" cy="40" r="11" fill="var(--illus-cream)" ${s}/><circle cx="48" cy="40" r="11" fill="var(--illus-cream)" ${s}/><circle cx="40" cy="48" r="11" fill="var(--illus-cream)" ${s}/><circle cx="26" cy="42" r="9" fill="var(--illus-brown)" ${s}/><circle cx="24" cy="40" r="1.5" fill="var(--illus-cream)"/><line x1="34" y1="58" x2="34" y2="66" ${s}/><line x1="48" y1="58" x2="48" y2="66" ${s}/></svg>`;
      case 'oo':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="40" cy="32" rx="18" ry="21" fill="var(--illus-coral)" ${s}/><path d="M33 24 Q36 18 42 18" fill="none" stroke="var(--illus-cream)" stroke-width="2.5" stroke-linecap="round"/><path d="M40 53 Q36 62 42 70" fill="none" ${s}/></svg>`;
      case 'p':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="22" cy="40" rx="6" ry="12" fill="var(--illus-brown)" ${s}/><ellipse cx="58" cy="40" rx="6" ry="12" fill="var(--illus-brown)" ${s}/><circle cx="40" cy="40" r="17" fill="var(--illus-sand)" ${s}/><circle cx="34" cy="36" r="2.2" fill="var(--on-surface)"/><circle cx="46" cy="36" r="2.2" fill="var(--on-surface)"/><ellipse cx="40" cy="43" rx="4" ry="3" fill="var(--on-surface)"/><path d="M36 48 Q40 52 44 48" fill="none" ${s}/></svg>`;
      case 'q':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M22 48 C22 24 44 20 50 48" fill="none" stroke="var(--illus-sky)" stroke-width="8" stroke-linecap="round"/><rect x="14" y="48" width="52" height="14" rx="4" fill="var(--illus-sky)" ${s}/><path d="M18 55 Q30 51 40 55 Q50 59 62 55" fill="none" stroke="var(--illus-cream)" stroke-width="2"/></svg>`;
      case 'r':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="36" cy="42" rx="20" ry="13" fill="var(--illus-sky)" ${s}/><polygon points="54,42 66,32 66,52" fill="var(--illus-sky)" ${s}/><circle cx="26" cy="39" r="2" fill="var(--on-surface)"/></svg>`;
      case 'rr':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M40 30 Q34 18 28 22" fill="none" stroke="var(--illus-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M40 30 Q40 16 44 18" fill="none" stroke="var(--illus-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M40 30 Q48 20 52 24" fill="none" stroke="var(--illus-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M40 30 C24 30 22 48 40 62 C58 48 56 30 40 30 Z" fill="var(--illus-coral)" ${s}/></svg>`;
      case 's':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="40" r="15" fill="var(--illus-amber)" ${s}/><line x1="40" y1="14" x2="40" y2="20" ${s}/><line x1="40" y1="60" x2="40" y2="66" ${s}/><line x1="14" y1="40" x2="20" y2="40" ${s}/><line x1="60" y1="40" x2="66" y2="40" ${s}/><line x1="22" y1="22" x2="26" y2="26" ${s}/><line x1="54" y1="54" x2="58" y2="58" ${s}/><line x1="58" y1="22" x2="54" y2="26" ${s}/><line x1="26" y1="54" x2="22" y2="58" ${s}/></svg>`;
      case 'ss':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M18 56 L58 56 Q62 50 56 46 Q50 44 46 50 L22 50 Z" fill="var(--illus-sand)" ${s}/><circle cx="35" cy="40" r="14" fill="var(--illus-coral)" ${s}/><path d="M35 40 A5 5 0 1 1 30 35" fill="none" ${s}/><line x1="56" y1="46" x2="59" y2="38" ${s}/><line x1="53" y1="46" x2="53" y2="38" ${s}/></svg>`;
      case 't':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><line x1="40" y1="40" x2="40" y2="66" stroke="var(--illus-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M40 58 Q28 48 26 56 Q34 62 40 58 Z" fill="var(--illus-leaf)" ${s}/><path d="M26 20 L34 28 L40 18 L46 28 L54 20 L54 34 C54 44 26 44 26 34 Z" fill="var(--illus-coral)" ${s}/></svg>`;
      case 'tt':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="40" cy="48" rx="13" ry="11" fill="var(--illus-brown)" ${s}/><circle cx="24" cy="34" r="5" fill="var(--illus-brown)" ${s}/><circle cx="34" cy="26" r="5" fill="var(--illus-brown)" ${s}/><circle cx="46" cy="26" r="5" fill="var(--illus-brown)" ${s}/><circle cx="56" cy="34" r="5" fill="var(--illus-brown)" ${s}/></svg>`;
      case 'u':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M22 54 C20 30 56 22 60 44 C62 56 48 62 34 60 Z" fill="var(--illus-sand)" ${s}/><path d="M38 44 Q46 38 48 46 Q42 52 38 44 Z" fill="none" ${s}/></svg>`;
      case 'uu':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="M24 60 L24 34 C24 20 56 20 56 34 L56 60 Z" fill="var(--illus-amber)" ${s}/><line x1="24" y1="36" x2="56" y2="36" ${s}/><line x1="24" y1="46" x2="56" y2="46" ${s}/><circle cx="40" cy="53" r="4" fill="var(--illus-brown)" ${s}/></svg>`;
      case 'uk':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><polygon points="16,38 40,18 64,38" fill="var(--illus-coral)" ${s}/><rect x="22" y="38" width="36" height="24" fill="var(--illus-cream)" ${s}/><rect x="35" y="46" width="10" height="16" fill="var(--illus-brown)" ${s}/><rect x="26" y="43" width="6" height="6" fill="var(--illus-sky)" ${s}/></svg>`;
      case 'v':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="16" y="30" width="44" height="22" rx="4" fill="var(--illus-sky)" ${s}/><rect x="22" y="35" width="10" height="8" rx="1" fill="var(--illus-cream)" ${s}/><rect x="36" y="35" width="10" height="8" rx="1" fill="var(--illus-cream)" ${s}/><rect x="52" y="22" width="6" height="8" fill="var(--illus-coral)" ${s}/><circle cx="26" cy="56" r="5" fill="var(--illus-brown)" ${s}/><circle cx="50" cy="56" r="5" fill="var(--illus-brown)" ${s}/></svg>`;
      case 'w':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="40" r="21" fill="var(--illus-brown)" ${s}/><circle cx="40" cy="40" r="16" fill="var(--illus-leaf)" ${s}/><circle cx="40" cy="40" r="6" fill="var(--illus-cream)"/><circle cx="32" cy="34" r="1.3" fill="var(--on-surface)"/><circle cx="48" cy="34" r="1.3" fill="var(--on-surface)"/><circle cx="32" cy="46" r="1.3" fill="var(--on-surface)"/><circle cx="48" cy="46" r="1.3" fill="var(--on-surface)"/></svg>`;
      case 'x':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="16" y="24" width="10" height="36" rx="3" fill="var(--illus-coral)" ${s}/><rect x="29" y="27" width="10" height="30" rx="3" fill="var(--illus-amber)" ${s}/><rect x="42" y="30" width="10" height="24" rx="3" fill="var(--illus-leaf)" ${s}/><rect x="55" y="33" width="10" height="18" rx="3" fill="var(--illus-sky)" ${s}/></svg>`;
      case 'y':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="40" cy="44" rx="20" ry="22" fill="var(--illus-cream)" ${s}/><circle cx="40" cy="36" r="11" fill="var(--illus-sky)" ${s}/><circle cx="36" cy="35" r="2" fill="var(--on-surface)"/><circle cx="44" cy="35" r="2" fill="var(--on-surface)"/><path d="M36 41 Q40 44 44 41" fill="none" ${s}/></svg>`;
      case 'yy':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><polygon points="16,54 62,54 58,28 16,44" fill="var(--illus-amber)" ${s}/><circle cx="32" cy="45" r="3.5" fill="var(--illus-cream)" ${s}/><circle cx="47" cy="42" r="4.5" fill="var(--illus-cream)" ${s}/></svg>`;
      case 'z':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><rect x="24" y="38" width="32" height="18" rx="6" fill="var(--illus-cream)" ${s}/><path d="M24 44 L18 24 L28 20 L34 38" fill="var(--illus-cream)" ${s}/><line x1="34" y1="38" x2="34" y2="56" ${s}/><line x1="42" y1="38" x2="42" y2="56" ${s}/><line x1="50" y1="38" x2="50" y2="56" ${s}/><line x1="28" y1="56" x2="28" y2="66" ${s}/><line x1="52" y1="56" x2="52" y2="66" ${s}/></svg>`;
      case 'zz':
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><ellipse cx="40" cy="46" rx="20" ry="15" fill="var(--illus-leaf)" ${s}/><circle cx="31" cy="32" r="7" fill="var(--illus-leaf)" ${s}/><circle cx="49" cy="32" r="7" fill="var(--illus-leaf)" ${s}/><circle cx="31" cy="32" r="2" fill="var(--on-surface)"/><circle cx="49" cy="32" r="2" fill="var(--on-surface)"/><path d="M32 47 Q40 53 48 47" fill="none" ${s}/></svg>`;
      default:
        return `<svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><circle cx="40" cy="40" r="20" fill="var(--illus-sky)" ${s}/></svg>`;
    }
  }

  global.ALPHABET_DATA = ALPHABET;
  global.getAlphabetWordSvg = getAlphabetWordSvg;
})(window);
