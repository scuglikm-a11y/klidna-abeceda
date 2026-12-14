/* ==========================================================================
   BOX BALÍČKŮ SLOV (Katalog pro „Klidná slova a abeceda“)
   9 tématických sad (88 klidných pastelových SVG ikon v Haven stylu):
   1. Jádrová komunikace (10)     6. Vlaky a nádraží (10)
   2. Slovesa – co dělám (10)     7. Zvířata ze ZOO (10)
   3. Pocity a stavy (10)         8. Dinosauři (10)
   4. Rodina a lidé (8)           9. Čeho se bojíme — klidně a hravě (10)
   5. Tělo a oblečení (10)
   ========================================================================== */

(function () {
  'use strict';

  function wrapSvg(body) {
    return `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">${body}</svg>`;
  }

  /* Jednotná klidná barevná kartička (pro barvy jako Modrá, Červená, Zelená…) */
  function buildColorSwatchSvg(hex) {
    const clean = String(hex || '#5b9bd5');
    return wrapSvg(
      `<rect x="10" y="10" width="60" height="60" rx="16" fill="${clean}" stroke="#2c3e44" stroke-width="2.4"/>`
      + `<ellipse cx="29" cy="27" rx="10" ry="6" transform="rotate(-24 29 27)" fill="#ffffff" opacity="0.34"/>`
    );
  }

  const COLOR_SWATCHES = [
    { key: 'modra', label: 'Modrá', hex: '#5b9bd5' },
    { key: 'cervena', label: 'Červená', hex: '#d96b6b' },
    { key: 'zelena', label: 'Zelená', hex: '#6da86b' },
    { key: 'zluta', label: 'Žlutá', hex: '#efd063' },
    { key: 'oranzova', label: 'Oranžová', hex: '#e69b5c' },
    { key: 'fialova', label: 'Fialová', hex: '#9c7eb8' },
    { key: 'ruzova', label: 'Růžová', hex: '#e59fb5' },
    { key: 'hneda', label: 'Hnědá', hex: '#9e7454' },
    { key: 'seda', label: 'Šedá', hex: '#9aa4ab' },
    { key: 'cerna', label: 'Černá', hex: '#384147' },
    { key: 'bila', label: 'Bílá', hex: '#fbfaf8' }
  ];

  const WORD_PACKS = [
    /* 1. JÁDROVÁ KOMUNIKACE */
    {
      id: 'pack-core',
      name: 'Jádrová komunikace',
      category: 'Komunikace',
      icon: '💬',
      description: 'Nejdůležitější slova pro každodenní domluvu (Ano, Ne, Chci, Pomoc, Ještě…).',
      words: [
        {
          id: 'pk-core-ano',
          slovo: 'Ano',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.4"/><path d="M26 41 L36 51 L55 30" fill="none" stroke="#3c5a6e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-core-ne',
          slovo: 'Ne',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#efe2dc" stroke="#2c3e44" stroke-width="2.4"/><path d="M29 29 L51 51 M51 29 L29 51" fill="none" stroke="#6d524c" stroke-width="4.8" stroke-linecap="round"/>')
        },
        {
          id: 'pk-core-chci',
          slovo: 'Chci',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><path d="M24 44 C24 38 30 34 36 38 L46 38 C51 38 54 42 54 46 C54 51 50 54 44 54 L30 54 C26 54 24 50 24 44 Z" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 18 L40 31 M34 25 L40 31 L46 25" fill="none" stroke="#3c5a6e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-core-jeste',
          slovo: 'Ještě',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><circle cx="30" cy="40" r="9" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><circle cx="50" cy="40" r="9" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 24 L40 32 M36 28 L44 28" stroke="#3c5a6e" stroke-width="3" stroke-linecap="round"/>')
        },
        {
          id: 'pk-core-dost',
          slovo: 'Dost',
          svg: wrapSvg('<rect x="14" y="14" width="52" height="52" rx="14" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.2"/><path d="M30 52 L30 28 C30 25 34 25 34 28 L34 38 L34 24 C34 21 38 21 38 24 L38 38 L38 23 C38 20 42 20 42 23 L42 38 L42 26 C42 23 46 23 46 26 L46 42 L48 37 C50 34 54 36 52 40 L48 53 C46 58 30 58 30 52 Z" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.1" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-core-pomoc',
          slovo: 'Pomoc',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="40" r="14" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2"/><rect x="36" y="13" width="8" height="14" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><rect x="36" y="53" width="8" height="14" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><rect x="13" y="36" width="14" height="8" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><rect x="53" y="36" width="14" height="8" rx="2" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-core-prosim',
          slovo: 'Prosím',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 58 C27 49 21 41 21 33 C21 26 26 22 32 22 C36 22 39 24 40 27 C41 24 44 22 48 22 C54 22 59 26 59 33 C59 41 53 49 40 58 Z" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-core-dekuji',
          slovo: 'Děkuji',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="40" r="18" fill="#f6e7be" stroke="#2c3e44" stroke-width="2.2"/><circle cx="34" cy="36" r="2.2" fill="#2c3e44"/><circle cx="46" cy="36" r="2.2" fill="#2c3e44"/><path d="M32 45 Q40 52 48 45" fill="none" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/>')
        },
        {
          id: 'pk-core-pockej',
          slovo: 'Počkej',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.2"/><path d="M28 22 L52 22 L42 40 L52 58 L28 58 L38 40 Z" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><line x1="25" y1="22" x2="55" y2="22" stroke="#2c3e44" stroke-width="2.8" stroke-linecap="round"/><line x1="25" y1="58" x2="55" y2="58" stroke="#2c3e44" stroke-width="2.8" stroke-linecap="round"/>')
        },
        {
          id: 'pk-core-hotovo',
          slovo: 'Hotovo',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><polygon points="40,18 46,32 61,34 50,44 53,59 40,51 27,59 30,44 19,34 34,32" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/>')
        }
      ]
    },

    /* 2. SLOVESA – CO DĚLÁM */
    {
      id: 'pack-verbs',
      name: 'Slovesa (co dělám)',
      category: 'Slovesa',
      icon: '🏃',
      description: 'Nejčastější činnosti pro skládání prvních vět (Máma jí, Táta spí, Pes běží…).',
      words: [
        {
          id: 'pk-verb-jist',
          slovo: 'Jíst',
          svg: wrapSvg('<circle cx="40" cy="44" r="22" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="44" r="14" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/><line x1="15" y1="20" x2="15" y2="62" stroke="#3c5a6e" stroke-width="3" stroke-linecap="round"/><path d="M11 20 L11 32 M19 20 L19 32 M11 32 Q15 36 19 32" fill="none" stroke="#3c5a6e" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="66" cy="27" rx="4.5" ry="7" fill="#dceaf2" stroke="#3c5a6e" stroke-width="2"/><line x1="66" y1="34" x2="66" y2="62" stroke="#3c5a6e" stroke-width="3" stroke-linecap="round"/>')
        },
        {
          id: 'pk-verb-pit',
          slovo: 'Pít',
          svg: wrapSvg('<path d="M24 22 L56 22 L51 64 L29 64 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/><path d="M27 38 Q40 34 53 38 L50 62 L30 62 Z" fill="#9bc2da"/><line x1="48" y1="12" x2="40" y2="46" stroke="#c8846c" stroke-width="3.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-verb-spat',
          slovo: 'Spát',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><path d="M44 20 A18 18 0 1 0 58 48 A14 14 0 1 1 44 20 Z" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.1"/><text x="48" y="34" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#3c5a6e">z</text><text x="55" y="25" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#3c5a6e">Z</text>')
        },
        {
          id: 'pk-verb-jit',
          slovo: 'Jít',
          svg: wrapSvg('<circle cx="40" cy="18" r="8" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 26 L40 46 M40 31 L27 40 M40 31 L53 39 M40 46 L29 64 M40 46 L52 63" fill="none" stroke="#3c5a6e" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-verb-hrat',
          slovo: 'Hrát',
          svg: wrapSvg('<rect x="16" y="42" width="22" height="22" rx="4" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><rect x="42" y="42" width="22" height="22" rx="4" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><rect x="29" y="18" width="22" height="22" rx="4" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><text x="40" y="34" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#3c5a6e">A</text>')
        },
        {
          id: 'pk-verb-cist',
          slovo: 'Číst',
          svg: wrapSvg('<path d="M12 24 Q26 19 40 25 L40 60 Q26 54 12 58 Z" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><path d="M68 24 Q54 19 40 25 L40 60 Q54 54 68 58 Z" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><line x1="18" y1="34" x2="34" y2="36" stroke="#3c5a6e" stroke-width="2"/><line x1="18" y1="43" x2="34" y2="45" stroke="#3c5a6e" stroke-width="2"/><line x1="46" y1="36" x2="62" y2="34" stroke="#3c5a6e" stroke-width="2"/><line x1="46" y1="45" x2="62" y2="43" stroke="#3c5a6e" stroke-width="2"/>')
        },
        {
          id: 'pk-verb-malovat',
          slovo: 'Malovat',
          svg: wrapSvg('<path d="M18 56 L50 24 L58 32 L26 64 L16 66 Z" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><path d="M50 24 L56 18 C59 15 64 20 61 23 L58 32 Z" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2.2"/><circle cx="24" cy="24" r="6" fill="#dceaf2" stroke="#2c3e44" stroke-width="1.8"/><circle cx="38" cy="18" r="5" fill="#dbe8d9" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-verb-sedet',
          slovo: 'Sedět',
          svg: wrapSvg('<path d="M22 20 L22 64 M22 44 L52 44 L52 64" fill="none" stroke="#8a725c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="22" r="7" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M34 30 L34 42 L50 42 L50 58" fill="none" stroke="#3c5a6e" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-verb-bezet',
          slovo: 'Běžet',
          svg: wrapSvg('<circle cx="48" cy="18" r="7.5" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M44 26 L36 44 M42 31 L56 36 M40 32 L25 36 M36 44 L54 52 L60 62 M36 44 L22 55 L16 52" fill="none" stroke="#3c5a6e" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-verb-otevrit',
          slovo: 'Otevřít',
          svg: wrapSvg('<rect x="22" y="14" width="36" height="52" rx="3" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><polygon points="22,14 48,20 48,60 22,66" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="42" cy="40" r="2.6" fill="#2c3e44"/>')
        }
      ]
    },

    /* 3. POCITY A STAVY */
    {
      id: 'pack-feelings',
      name: 'Pocity a stavy',
      category: 'Pocity',
      icon: '😊',
      description: 'Pomáhá dítěti vyjádřit, jak se právě cítí (Veselý, Smutný, Bolí, Hlad, Klid…).',
      words: [
        {
          id: 'pk-feel-vesely',
          slovo: 'Veselý',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#f6e7be" stroke="#2c3e44" stroke-width="2.3"/><circle cx="31" cy="34" r="3" fill="#2c3e44"/><circle cx="49" cy="34" r="3" fill="#2c3e44"/><path d="M27 45 Q40 57 53 45" fill="none" stroke="#2c3e44" stroke-width="2.8" stroke-linecap="round"/>')
        },
        {
          id: 'pk-feel-smutny',
          slovo: 'Smutný',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.3"/><circle cx="31" cy="35" r="2.8" fill="#2c3e44"/><circle cx="49" cy="35" r="2.8" fill="#2c3e44"/><path d="M29 52 Q40 43 51 52" fill="none" stroke="#2c3e44" stroke-width="2.6" stroke-linecap="round"/><path d="M51 40 C51 44 55 46 55 43 C55 41 53 39 51 40 Z" fill="#7aa6c2"/>')
        },
        {
          id: 'pk-feel-unaveny',
          slovo: 'Unavený',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.3"/><path d="M26 36 Q31 40 36 36 M44 36 Q49 40 54 36" fill="none" stroke="#2c3e44" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="40" cy="49" rx="5" ry="6" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2"/>')
        },
        {
          id: 'pk-feel-boli',
          slovo: 'Bolí',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#efe2dc" stroke="#2c3e44" stroke-width="2.3"/><rect x="22" y="33" width="36" height="14" rx="7" transform="rotate(-25 40 40)" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.1"/><circle cx="36" cy="42" r="1.4" fill="#2c3e44"/><circle cx="44" cy="38" r="1.4" fill="#2c3e44"/><circle cx="40" cy="40" r="1.4" fill="#2c3e44"/>')
        },
        {
          id: 'pk-feel-zima',
          slovo: 'Zima',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 18 L40 62 M18 40 L62 40 M25 25 L55 55 M55 25 L25 55" stroke="#3c5a6e" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="40" r="5" fill="#fbfaf8" stroke="#3c5a6e" stroke-width="2"/>')
        },
        {
          id: 'pk-feel-teplo',
          slovo: 'Teplo',
          svg: wrapSvg('<circle cx="40" cy="40" r="15" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 13 L40 20 M40 60 L40 67 M13 40 L20 40 M60 40 L67 40 M21 21 L26 26 M54 54 L59 59 M59 21 L54 26 M26 54 L21 59" stroke="#c8846c" stroke-width="3.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-feel-hlad',
          slovo: 'Hlad',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><path d="M22 44 C22 55 58 55 58 44 Z" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><path d="M30 34 Q32 28 30 24 M40 34 Q42 28 40 24 M50 34 Q52 28 50 24" fill="none" stroke="#6d524c" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-feel-zizen',
          slovo: 'Žízeň',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 18 C40 18 55 36 55 46 A15 15 0 0 1 25 46 C25 36 40 18 40 18 Z" fill="#8fb8d4" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-feel-strach',
          slovo: 'Strach',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.3"/><circle cx="31" cy="34" r="4" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2"/><circle cx="31" cy="34" r="1.5" fill="#2c3e44"/><circle cx="49" cy="34" r="4" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2"/><circle cx="49" cy="34" r="1.5" fill="#2c3e44"/><path d="M30 49 Q35 45 40 49 Q45 53 50 49" fill="none" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/>')
        },
        {
          id: 'pk-feel-klid',
          slovo: 'Klid',
          svg: wrapSvg('<circle cx="40" cy="40" r="26" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.3"/><path d="M27 36 Q32 32 37 36 M43 36 Q48 32 53 36" fill="none" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/><path d="M32 47 Q40 52 48 47" fill="none" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/>')
        }
      ]
    },

    /* 4. RODINA A LIDÉ */
    {
      id: 'pack-family',
      name: 'Rodina a lidé',
      category: 'Rodina',
      icon: '👨‍👩‍👧',
      description: 'Nejbližší lidé v životě dítěte (Máma, Táta, Babička, Děda, Bratr, Sestra…).',
      words: [
        {
          id: 'pk-fam-mama',
          slovo: 'Máma',
          svg: wrapSvg('<path d="M22 36 C20 18 60 18 58 36 L60 54 C52 50 28 50 20 54 Z" fill="#c99c74" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="36" r="14" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><circle cx="35" cy="35" r="2" fill="#2c3e44"/><circle cx="45" cy="35" r="2" fill="#2c3e44"/><path d="M35 42 Q40 46 45 42" fill="none" stroke="#2c3e44" stroke-width="2.1" stroke-linecap="round"/><path d="M22 66 C24 55 56 55 58 66 Z" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-tata',
          slovo: 'Táta',
          svg: wrapSvg('<path d="M25 32 C26 18 54 18 55 32 Z" fill="#6f5a4b" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="36" r="14" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><circle cx="35" cy="35" r="2" fill="#2c3e44"/><circle cx="45" cy="35" r="2" fill="#2c3e44"/><path d="M35 42 Q40 46 45 42" fill="none" stroke="#2c3e44" stroke-width="2.1" stroke-linecap="round"/><path d="M20 66 C22 54 58 54 60 66 Z" fill="#a8c4d6" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-babicka',
          slovo: 'Babička',
          svg: wrapSvg('<circle cx="40" cy="18" r="7" fill="#d9dfe2" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="37" r="14" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M26 34 C27 20 53 20 54 34" fill="#d9dfe2" stroke="#2c3e44" stroke-width="2"/><circle cx="34" cy="37" r="4" fill="none" stroke="#3c5a6e" stroke-width="1.8"/><circle cx="46" cy="37" r="4" fill="none" stroke="#3c5a6e" stroke-width="1.8"/><line x1="38" y1="37" x2="42" y2="37" stroke="#3c5a6e" stroke-width="1.8"/><path d="M35 44 Q40 47 45 44" fill="none" stroke="#2c3e44" stroke-width="2" stroke-linecap="round"/><path d="M22 66 C24 55 56 55 58 66 Z" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-deda',
          slovo: 'Děda',
          svg: wrapSvg('<circle cx="40" cy="36" r="14" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M27 31 Q30 22 40 22 Q50 22 53 31" fill="none" stroke="#c5ccd0" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="35" r="2" fill="#2c3e44"/><circle cx="45" cy="35" r="2" fill="#2c3e44"/><path d="M33 42 Q40 40 47 42" fill="none" stroke="#b9c0c4" stroke-width="3.5" stroke-linecap="round"/><path d="M20 66 C22 54 58 54 60 66 Z" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-bratr',
          slovo: 'Bratr',
          svg: wrapSvg('<path d="M26 32 C28 19 52 19 54 32 Z" fill="#b48a5a" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="38" r="13" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><circle cx="35" cy="37" r="2" fill="#2c3e44"/><circle cx="45" cy="37" r="2" fill="#2c3e44"/><path d="M35 43 Q40 47 45 43" fill="none" stroke="#2c3e44" stroke-width="2" stroke-linecap="round"/><path d="M24 66 C26 56 54 56 56 66 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-sestra',
          slovo: 'Sestra',
          svg: wrapSvg('<circle cx="23" cy="34" r="6" fill="#c99c74" stroke="#2c3e44" stroke-width="2"/><circle cx="57" cy="34" r="6" fill="#c99c74" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="38" r="13" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M27 35 C29 22 51 22 53 35" fill="#c99c74" stroke="#2c3e44" stroke-width="2"/><circle cx="35" cy="38" r="2" fill="#2c3e44"/><circle cx="45" cy="38" r="2" fill="#2c3e44"/><path d="M35 44 Q40 48 45 44" fill="none" stroke="#2c3e44" stroke-width="2" stroke-linecap="round"/><path d="M24 66 C26 56 54 56 56 66 Z" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-fam-miminko',
          slovo: 'Miminko',
          svg: wrapSvg('<ellipse cx="40" cy="52" rx="18" ry="15" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="34" r="13" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 21 Q44 16 47 21" fill="none" stroke="#8a6c50" stroke-width="2.2" stroke-linecap="round"/><circle cx="35" cy="34" r="2" fill="#2c3e44"/><circle cx="45" cy="34" r="2" fill="#2c3e44"/><circle cx="40" cy="41" r="3.2" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-fam-kamarad',
          slovo: 'Kamarád',
          svg: wrapSvg('<circle cx="28" cy="30" r="10" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.1"/><circle cx="52" cy="30" r="10" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.1"/><path d="M16 62 C18 48 38 48 40 62 Z" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.1"/><path d="M40 62 C42 48 62 48 64 62 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.1"/>')
        }
      ]
    },

    /* 5. TĚLO A OBLEČENÍ */
    {
      id: 'pack-body-clothes',
      name: 'Tělo a oblečení',
      category: 'Tělo a oblečení',
      icon: '👕',
      description: 'Základní části těla a každodenní oblečení (Hlava, Ruka, Boty, Bunda, Čepice…).',
      words: [
        {
          id: 'pk-body-hlava',
          slovo: 'Hlava',
          svg: wrapSvg('<circle cx="40" cy="42" r="22" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.3"/><path d="M20 34 C22 17 58 17 60 34" fill="#a8805c" stroke="#2c3e44" stroke-width="2.2"/><circle cx="32" cy="42" r="2.4" fill="#2c3e44"/><circle cx="48" cy="42" r="2.4" fill="#2c3e44"/><path d="M33 52 Q40 57 47 52" fill="none" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-body-ruka',
          slovo: 'Ruka',
          svg: wrapSvg('<path d="M26 54 L26 30 C26 27 30 27 30 30 L30 40 L30 23 C30 20 35 20 35 23 L35 39 L35 21 C35 18 40 18 40 21 L40 39 L40 25 C40 22 45 22 45 25 L45 43 L49 36 C51 33 56 36 53 41 L47 56 C44 63 26 63 26 54 Z" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-body-noha',
          slovo: 'Noha',
          svg: wrapSvg('<path d="M30 16 L44 16 L46 48 L59 53 C63 55 62 62 56 62 L28 62 C25 62 24 58 25 53 L30 16 Z" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-body-oko',
          slovo: 'Oko',
          svg: wrapSvg('<path d="M12 40 Q40 18 68 40 Q40 62 12 40 Z" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.4"/><circle cx="40" cy="40" r="11" fill="#8fb8d4" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="40" r="5" fill="#2c3e44"/><circle cx="43" cy="36" r="2.2" fill="#fbfaf8"/>')
        },
        {
          id: 'pk-body-pusa',
          slovo: 'Pusa',
          svg: wrapSvg('<path d="M16 40 Q28 28 40 35 Q52 28 64 40 Q40 58 16 40 Z" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 40 Q40 46 58 40" fill="none" stroke="#2c3e44" stroke-width="2"/>')
        },
        {
          id: 'pk-cloth-tricko',
          slovo: 'Tričko',
          svg: wrapSvg('<path d="M26 18 L34 23 L46 23 L54 18 L68 30 L59 41 L54 36 L54 64 L26 64 L26 36 L21 41 L12 30 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-cloth-kalhoty',
          slovo: 'Kalhoty',
          svg: wrapSvg('<path d="M22 16 L58 16 L61 64 L45 64 L40 36 L35 64 L19 64 Z" fill="#9eb9cb" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><line x1="22" y1="23" x2="58" y2="23" stroke="#2c3e44" stroke-width="2"/>')
        },
        {
          id: 'pk-cloth-boty',
          slovo: 'Boty',
          svg: wrapSvg('<path d="M18 32 L38 32 L44 45 L61 48 C64 49 65 58 60 60 L18 60 Z" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/><line x1="18" y1="54" x2="62" y2="54" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-cloth-bunda',
          slovo: 'Bunda',
          svg: wrapSvg('<path d="M26 16 L54 16 L66 32 L58 44 L54 38 L54 64 L26 64 L26 38 L22 44 L14 32 Z" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><line x1="40" y1="20" x2="40" y2="64" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-cloth-cepice',
          slovo: 'Čepice',
          svg: wrapSvg('<circle cx="40" cy="18" r="6" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.1"/><path d="M18 52 C18 30 62 30 62 52 Z" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.2"/><rect x="15" y="50" width="50" height="11" rx="5" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/>')
        }
      ]
    },

    /* 6. VLAKY A NÁDRAŽÍ */
    {
      id: 'pack-trains',
      name: 'Vlaky a nádraží',
      category: 'Vlaky',
      icon: '🚂',
      description: 'Svět železnice: Lokomotiva, Vlak, Vagón, Koleje, Nádraží, Výhybka, Závory, Semafor, Tunel.',
      words: [
        {
          id: 'pk-trn-lokomotiva',
          slovo: 'Lokomotiva',
          svg: wrapSvg('<rect x="14" y="34" width="38" height="20" rx="4" fill="#5e7f96" stroke="#2c3e44" stroke-width="2.2"/><rect x="44" y="22" width="22" height="32" rx="3" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><rect x="50" y="27" width="11" height="11" rx="2" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/><rect x="20" y="20" width="9" height="14" rx="2" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2"/><circle cx="22" cy="14" r="4" fill="#e6e0ef"/><circle cx="29" cy="11" r="5" fill="#e6e0ef"/><circle cx="24" cy="58" r="6.5" fill="#d99a7e" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="58" r="6.5" fill="#d99a7e" stroke="#2c3e44" stroke-width="2.2"/><circle cx="56" cy="58" r="6.5" fill="#d99a7e" stroke="#2c3e44" stroke-width="2.2"/>')
        },
        {
          id: 'pk-trn-vlak',
          slovo: 'Vlak',
          svg: wrapSvg('<path d="M12 52 L12 32 C12 24 22 22 32 22 L68 22 L68 52 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/><rect x="12" y="42" width="56" height="6" fill="#5e7f96"/><rect x="20" y="27" width="12" height="11" rx="2" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/><rect x="37" y="27" width="12" height="11" rx="2" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/><rect x="53" y="27" width="10" height="11" rx="2" fill="#f3ebd3" stroke="#2c3e44" stroke-width="1.8"/><circle cx="24" cy="56" r="5" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2"/><circle cx="56" cy="56" r="5" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2"/><line x1="8" y1="62" x2="72" y2="62" stroke="#2c3e44" stroke-width="2.4"/>')
        },
        {
          id: 'pk-trn-vagon',
          slovo: 'Vagón',
          svg: wrapSvg('<rect x="14" y="24" width="52" height="28" rx="4" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><rect x="20" y="30" width="10" height="10" rx="2" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.8"/><rect x="35" y="30" width="10" height="10" rx="2" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.8"/><rect x="50" y="30" width="10" height="10" rx="2" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.8"/><line x1="8" y1="45" x2="14" y2="45" stroke="#2c3e44" stroke-width="3"/><line x1="66" y1="45" x2="72" y2="45" stroke="#2c3e44" stroke-width="3"/><circle cx="25" cy="57" r="5.5" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2"/><circle cx="55" cy="57" r="5.5" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2"/>')
        },
        {
          id: 'pk-trn-koleje',
          slovo: 'Koleje',
          svg: wrapSvg('<line x1="16" y1="64" x2="64" y2="64" stroke="#8a725c" stroke-width="4.5" stroke-linecap="round"/><line x1="20" y1="52" x2="60" y2="52" stroke="#8a725c" stroke-width="4" stroke-linecap="round"/><line x1="24" y1="41" x2="56" y2="41" stroke="#8a725c" stroke-width="3.5" stroke-linecap="round"/><line x1="28" y1="31" x2="52" y2="31" stroke="#8a725c" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="22" x2="48" y2="22" stroke="#8a725c" stroke-width="2.5" stroke-linecap="round"/><line x1="22" y1="68" x2="34" y2="14" stroke="#3c5a6e" stroke-width="3.2" stroke-linecap="round"/><line x1="58" y1="68" x2="46" y2="14" stroke="#3c5a6e" stroke-width="3.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-trn-nadrazi',
          slovo: 'Nádraží',
          svg: wrapSvg('<polygon points="10,32 40,14 70,32" fill="#d99a7e" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><rect x="15" y="32" width="50" height="32" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="25" r="5.5" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.8"/><path d="M40 22 L40 25 L43 26" fill="none" stroke="#2c3e44" stroke-width="1.5"/><rect x="33" y="44" width="14" height="20" rx="2" fill="#dceaf2" stroke="#2c3e44" stroke-width="2"/><rect x="20" y="40" width="8" height="10" rx="1.5" fill="#dceaf2" stroke="#2c3e44" stroke-width="1.8"/><rect x="52" y="40" width="8" height="10" rx="1.5" fill="#dceaf2" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-trn-vyhybka',
          slovo: 'Výhybka',
          svg: wrapSvg('<path d="M26 68 L26 14 M38 68 L38 14" stroke="#3c5a6e" stroke-width="3.2" stroke-linecap="round"/><path d="M26 56 Q34 38 52 16 M38 56 Q46 40 64 18" fill="none" stroke="#5e7f96" stroke-width="3.2" stroke-linecap="round"/><line x1="20" y1="60" x2="44" y2="60" stroke="#8a725c" stroke-width="3"/><line x1="20" y1="45" x2="50" y2="45" stroke="#8a725c" stroke-width="3"/><line x1="20" y1="30" x2="58" y2="30" stroke="#8a725c" stroke-width="3"/>')
        },
        {
          id: 'pk-trn-zavory',
          slovo: 'Závory',
          svg: wrapSvg('<rect x="14" y="44" width="10" height="22" rx="2" fill="#b7c3c9" stroke="#2c3e44" stroke-width="2.2"/><rect x="18" y="34" width="52" height="8" rx="3" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.1"/><rect x="26" y="34" width="10" height="8" fill="#d99a7e"/><rect x="46" y="34" width="10" height="8" fill="#d99a7e"/><path d="M16 14 L30 28 M30 14 L16 28" stroke="#c8846c" stroke-width="4" stroke-linecap="round"/>')
        },
        {
          id: 'pk-trn-semafor',
          slovo: 'Semafor',
          svg: wrapSvg('<line x1="40" y1="48" x2="40" y2="68" stroke="#2c3e44" stroke-width="4" stroke-linecap="round"/><rect x="28" y="12" width="24" height="40" rx="8" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="24" r="6" fill="#e4a296" stroke="#2c3e44" stroke-width="1.8"/><circle cx="40" cy="40" r="6" fill="#a8cca4" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-trn-tunel',
          slovo: 'Tunel',
          svg: wrapSvg('<path d="M10 64 Q40 8 70 64 Z" fill="#c7d9c4" stroke="#2c3e44" stroke-width="2.3"/><path d="M24 64 L24 44 A16 16 0 0 1 56 44 L56 64 Z" fill="#465864" stroke="#2c3e44" stroke-width="2.2"/><line x1="32" y1="64" x2="36" y2="48" stroke="#dceaf2" stroke-width="2.4"/><line x1="48" y1="64" x2="44" y2="48" stroke="#dceaf2" stroke-width="2.4"/>')
        },
        {
          id: 'pk-trn-strojvudce',
          slovo: 'Strojvůdce',
          svg: wrapSvg('<circle cx="40" cy="40" r="14" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M23 30 L57 30 L53 19 L27 19 Z" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><rect x="21" y="29" width="38" height="4.5" rx="2" fill="#2c3e44"/><circle cx="40" cy="24" r="2.2" fill="#f4df9e"/><circle cx="35" cy="40" r="2" fill="#2c3e44"/><circle cx="45" cy="40" r="2" fill="#2c3e44"/><path d="M35 46 Q40 50 45 46" fill="none" stroke="#2c3e44" stroke-width="2" stroke-linecap="round"/><path d="M22 66 C24 55 56 55 58 66 Z" fill="#5e7f96" stroke="#2c3e44" stroke-width="2.2"/>')
        }
      ]
    },

    /* 7. ZVÍŘATA ZE ZOO */
    {
      id: 'pack-zoo',
      name: 'Zvířata ze ZOO',
      category: 'ZOO',
      icon: '🦒',
      description: 'Oblíbená zvířata ze zoologické zahrady (Slon, Žirafa, Lev, Tygr, Tučňák, Krokodýl…).',
      words: [
        {
          id: 'pk-zoo-slon',
          slovo: 'Slon',
          svg: wrapSvg('<ellipse cx="22" cy="36" rx="11" ry="15" fill="#bfd0db" stroke="#2c3e44" stroke-width="2.2"/><ellipse cx="58" cy="36" rx="11" ry="15" fill="#bfd0db" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="36" r="16" fill="#cddce6" stroke="#2c3e44" stroke-width="2.2"/><path d="M36 42 C36 56 46 62 52 56" fill="none" stroke="#cddce6" stroke-width="8" stroke-linecap="round"/><path d="M36 42 C36 56 46 62 52 56" fill="none" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/><circle cx="34" cy="34" r="2.2" fill="#2c3e44"/><circle cx="46" cy="34" r="2.2" fill="#2c3e44"/>')
        },
        {
          id: 'pk-zoo-zirafa',
          slovo: 'Žirafa',
          svg: wrapSvg('<rect x="33" y="34" width="14" height="32" rx="6" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="26" r="12" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.2"/><line x1="35" y1="15" x2="33" y2="9" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/><line x1="45" y1="15" x2="47" y2="9" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="9" r="2.5" fill="#a87c4f"/><circle cx="47" cy="9" r="2.5" fill="#a87c4f"/><circle cx="38" cy="46" r="3" fill="#c99c68"/><circle cx="43" cy="56" r="2.8" fill="#c99c68"/><circle cx="35" cy="25" r="2" fill="#2c3e44"/><circle cx="45" cy="25" r="2" fill="#2c3e44"/>')
        },
        {
          id: 'pk-zoo-lev',
          slovo: 'Lev',
          svg: wrapSvg('<circle cx="40" cy="40" r="25" fill="#d4a46a" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="40" r="16" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.1"/><circle cx="34" cy="37" r="2.2" fill="#2c3e44"/><circle cx="46" cy="37" r="2.2" fill="#2c3e44"/><polygon points="37,42 43,42 40,46" fill="#6d524c"/><path d="M35 49 Q40 53 45 49" fill="none" stroke="#2c3e44" stroke-width="2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-zoo-tygr',
          slovo: 'Tygr',
          svg: wrapSvg('<circle cx="24" cy="23" r="6" fill="#e8b882" stroke="#2c3e44" stroke-width="2"/><circle cx="56" cy="23" r="6" fill="#e8b882" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="42" r="21" fill="#e8b882" stroke="#2c3e44" stroke-width="2.2"/><path d="M36 22 L38 29 M40 21 L40 29 M44 22 L42 29 M20 39 L27 40 M21 45 L28 45 M60 39 L53 40 M59 45 L52 45" stroke="#2c3e44" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="39" r="2.2" fill="#2c3e44"/><circle cx="47" cy="39" r="2.2" fill="#2c3e44"/><polygon points="37,45 43,45 40,49" fill="#6d524c"/>')
        },
        {
          id: 'pk-zoo-opice',
          slovo: 'Opice',
          svg: wrapSvg('<circle cx="19" cy="38" r="8" fill="#b48a64" stroke="#2c3e44" stroke-width="2.1"/><circle cx="61" cy="38" r="8" fill="#b48a64" stroke="#2c3e44" stroke-width="2.1"/><circle cx="40" cy="40" r="20" fill="#b48a64" stroke="#2c3e44" stroke-width="2.2"/><ellipse cx="40" cy="45" rx="14" ry="12" fill="#f5dfd0"/><circle cx="33" cy="36" r="2.3" fill="#2c3e44"/><circle cx="47" cy="36" r="2.3" fill="#2c3e44"/><path d="M33 48 Q40 53 47 48" fill="none" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-zoo-zebra',
          slovo: 'Zebra',
          svg: wrapSvg('<ellipse cx="40" cy="43" rx="18" ry="21" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2"/><path d="M26 32 L36 35 M54 32 L44 35 M23 42 L33 43 M57 42 L47 43 M26 52 L35 51 M54 52 L45 51" stroke="#2c3e44" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="40" cy="56" rx="11" ry="8" fill="#d9dfe2" stroke="#2c3e44" stroke-width="1.8"/><circle cx="34" cy="37" r="2.2" fill="#2c3e44"/><circle cx="46" cy="37" r="2.2" fill="#2c3e44"/>')
        },
        {
          id: 'pk-zoo-tucnak',
          slovo: 'Tučňák',
          svg: wrapSvg('<ellipse cx="40" cy="44" rx="20" ry="24" fill="#3c5a6e" stroke="#2c3e44" stroke-width="2.2"/><ellipse cx="40" cy="47" rx="13" ry="17" fill="#fbfaf8"/><circle cx="34" cy="32" r="2.2" fill="#2c3e44"/><circle cx="46" cy="32" r="2.2" fill="#2c3e44"/><polygon points="36,37 44,37 40,43" fill="#e0a96d" stroke="#2c3e44" stroke-width="1.6"/><ellipse cx="32" cy="67" rx="6" ry="3" fill="#e0a96d" stroke="#2c3e44" stroke-width="1.6"/><ellipse cx="48" cy="67" rx="6" ry="3" fill="#e0a96d" stroke="#2c3e44" stroke-width="1.6"/>')
        },
        {
          id: 'pk-zoo-medved',
          slovo: 'Medvěd',
          svg: wrapSvg('<circle cx="22" cy="23" r="8" fill="#b48a64" stroke="#2c3e44" stroke-width="2.1"/><circle cx="58" cy="23" r="8" fill="#b48a64" stroke="#2c3e44" stroke-width="2.1"/><circle cx="40" cy="42" r="21" fill="#b48a64" stroke="#2c3e44" stroke-width="2.2"/><ellipse cx="40" cy="48" rx="10" ry="8" fill="#e8d6c2" stroke="#2c3e44" stroke-width="1.8"/><circle cx="33" cy="37" r="2.2" fill="#2c3e44"/><circle cx="47" cy="37" r="2.2" fill="#2c3e44"/><ellipse cx="40" cy="45" rx="3.5" ry="2.5" fill="#2c3e44"/>')
        },
        {
          id: 'pk-zoo-krokodyl',
          slovo: 'Krokodýl',
          svg: wrapSvg('<path d="M12 46 C12 36 28 32 42 36 L66 39 C70 40 70 49 64 51 L16 51 Z" fill="#9bc29b" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="34" cy="32" r="4.5" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2"/><circle cx="35" cy="32" r="1.8" fill="#2c3e44"/><path d="M46 51 L49 46 L52 51 L55 46 L58 51" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.5"/>')
        },
        {
          id: 'pk-zoo-hroch',
          slovo: 'Hroch',
          svg: wrapSvg('<circle cx="24" cy="24" r="5.5" fill="#c7bdd4" stroke="#2c3e44" stroke-width="2"/><circle cx="56" cy="24" r="5.5" fill="#c7bdd4" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="36" r="16" fill="#c7bdd4" stroke="#2c3e44" stroke-width="2.2"/><ellipse cx="40" cy="50" rx="20" ry="13" fill="#d8cfe4" stroke="#2c3e44" stroke-width="2.2"/><circle cx="33" cy="32" r="2.2" fill="#2c3e44"/><circle cx="47" cy="32" r="2.2" fill="#2c3e44"/><circle cx="32" cy="48" r="2.5" fill="#5e526d"/><circle cx="48" cy="48" r="2.5" fill="#5e526d"/>')
        }
      ]
    },

    /* 8. DINOSAUŘI (NEJZNÁMĚJŠÍ) */
    {
      id: 'pack-dinos',
      name: 'Dinosauři',
      category: 'Dinosauři',
      icon: '🦕',
      description: 'Nejznámější dinosauři pro malé fanoušky (T-Rex, Triceratops, Stegosaurus, Brontosaurus, Sopka…).',
      words: [
        {
          id: 'pk-dino-trex',
          slovo: 'T-Rex',
          svg: wrapSvg('<path d="M12 52 Q24 52 28 42 L34 26 C35 18 58 16 62 24 C65 30 58 36 48 36 L44 48 L48 64 L39 64 L37 52 L28 64 L21 64 L26 52 Z" fill="#a7c4a0" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="47" cy="25" r="2.2" fill="#2c3e44"/><line x1="44" y1="38" x2="51" y2="41" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-dino-triceratops',
          slovo: 'Triceratops',
          svg: wrapSvg('<ellipse cx="32" cy="46" rx="18" ry="12" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 24 C50 20 56 30 54 44 L44 44 Z" fill="#c8b092" stroke="#2c3e44" stroke-width="2.1"/><ellipse cx="54" cy="42" rx="11" ry="8" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2.2"/><path d="M52 34 L64 26 M56 36 L67 31 M63 40 L69 38" stroke="#fbfaf8" stroke-width="3" stroke-linecap="round"/><path d="M52 34 L64 26 M56 36 L67 31" stroke="#2c3e44" stroke-width="1.4" stroke-linecap="round"/><rect x="22" y="54" width="6" height="10" rx="2" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2"/><rect x="40" y="54" width="6" height="10" rx="2" fill="#d9c6ab" stroke="#2c3e44" stroke-width="2"/><circle cx="53" cy="40" r="2" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-stegosaurus',
          slovo: 'Stegosaurus',
          svg: wrapSvg('<polygon points="26,34 31,20 36,34" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><polygon points="36,32 42,18 48,32" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><polygon points="46,35 52,23 57,36" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><path d="M12 52 Q24 32 46 34 Q60 36 66 44 Q60 52 54 52 L54 63 L46 63 L46 53 L32 53 L32 63 L24 63 L24 52 Z" fill="#9bc29b" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="60" cy="43" r="1.8" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-brontosaurus',
          slovo: 'Brontosaurus',
          svg: wrapSvg('<path d="M12 54 Q22 52 28 44 Q42 38 48 44 L54 20 C56 14 66 15 66 21 C66 25 60 26 57 26 L54 50 L54 64 L46 64 L46 54 L33 54 L33 64 L25 64 L25 54 Z" fill="#a8c4d6" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="61" cy="20" r="1.8" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-pterodaktyl',
          slovo: 'Pterodaktyl',
          svg: wrapSvg('<path d="M10 34 Q28 24 40 38 Q52 24 70 34 Q54 48 40 44 Q26 48 10 34 Z" fill="#c7bdd4" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><polygon points="34,36 44,26 54,40" fill="#b3a6c6" stroke="#2c3e44" stroke-width="2"/><circle cx="43" cy="34" r="1.8" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-ankylosaurus',
          slovo: 'Ankylosaurus',
          svg: wrapSvg('<path d="M14 52 L24 52 C24 34 56 34 58 52 L66 50 C68 54 62 58 56 58 L24 58 Z" fill="#d4b895" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="14" cy="52" r="5" fill="#b5946d" stroke="#2c3e44" stroke-width="2"/><path d="M30 38 L32 32 L36 37 M40 36 L43 30 L46 36 M50 39 L53 33 L56 40" fill="none" stroke="#2c3e44" stroke-width="2"/><circle cx="61" cy="51" r="1.7" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-spinosaurus',
          slovo: 'Spinosaurus',
          svg: wrapSvg('<path d="M26 40 C26 16 54 16 54 40 Z" fill="#e4a296" stroke="#2c3e44" stroke-width="2.1"/><line x1="34" y1="22" x2="34" y2="39" stroke="#2c3e44" stroke-width="1.5"/><line x1="40" y1="19" x2="40" y2="39" stroke="#2c3e44" stroke-width="1.5"/><line x1="46" y1="22" x2="46" y2="39" stroke="#2c3e44" stroke-width="1.5"/><path d="M10 52 L26 44 L54 42 L68 38 C70 43 65 48 56 49 L52 63 L44 63 L44 52 L32 63 L24 63 L28 52 Z" fill="#9bc29b" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="61" cy="42" r="1.7" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-velociraptor',
          slovo: 'Velociraptor',
          svg: wrapSvg('<path d="M10 40 L32 42 L48 28 C54 24 66 26 65 32 C64 36 56 37 50 37 L44 48 L50 64 L42 64 L38 52 L30 64 L23 64 L30 48 Z" fill="#e8c88c" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="55" cy="30" r="1.8" fill="#2c3e44"/>')
        },
        {
          id: 'pk-dino-vejce',
          slovo: 'Vejce',
          svg: wrapSvg('<ellipse cx="40" cy="43" rx="20" ry="25" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.3"/><path d="M22 42 L31 36 L39 45 L48 35 L58 43" fill="none" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/><circle cx="32" cy="54" r="3" fill="#a7c4a0"/><circle cx="48" cy="52" r="3.5" fill="#a7c4a0"/>')
        },
        {
          id: 'pk-dino-sopka',
          slovo: 'Sopka',
          svg: wrapSvg('<polygon points="10,64 30,28 50,28 70,64" fill="#9e8c80" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><path d="M30 28 Q36 37 40 31 Q44 38 50 28 Z" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><circle cx="36" cy="18" r="5" fill="#e6e0ef"/><circle cx="45" cy="14" r="6" fill="#e6e0ef"/>')
        }
      ]
    },

    /* 9. ČEHO SE BOJÍME (KLIDNĚ A HRAVĚ) */
    {
      id: 'pack-scary-calm',
      name: 'Čeho se bojíme (klidně)',
      category: 'Pohádkové bytosti',
      icon: '👻',
      description: 'Jemné, přátelské obrázky pro bezpečné pojmenování a zvládnutí dětských strachů (Čert, Duch, Bouřka, Tma…).',
      words: [
        {
          id: 'pk-fear-cert',
          slovo: 'Čert',
          svg: wrapSvg('<path d="M26 24 L20 12 L33 19 Z" fill="#d99a7e" stroke="#2c3e44" stroke-width="2"/><path d="M54 24 L60 12 L47 19 Z" fill="#d99a7e" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="42" r="20" fill="#e8b8a8" stroke="#2c3e44" stroke-width="2.2"/><circle cx="33" cy="39" r="2.4" fill="#2c3e44"/><circle cx="47" cy="39" r="2.4" fill="#2c3e44"/><path d="M33 49 Q40 54 47 49" fill="none" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-fear-duch',
          slovo: 'Duch',
          svg: wrapSvg('<path d="M20 62 L20 36 A20 20 0 0 1 60 36 L60 62 L52 56 L44 62 L36 56 L28 62 Z" fill="#f2f6f9" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="33" cy="36" r="2.8" fill="#2c3e44"/><circle cx="47" cy="36" r="2.8" fill="#2c3e44"/><ellipse cx="40" cy="45" rx="4" ry="3" fill="#dceaf2" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-fear-strasidlo',
          slovo: 'Strašidlo',
          svg: wrapSvg('<rect x="18" y="20" width="44" height="44" rx="18" fill="#d8cfe4" stroke="#2c3e44" stroke-width="2.2"/><circle cx="31" cy="37" r="5" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.9"/><circle cx="31" cy="37" r="2" fill="#2c3e44"/><circle cx="49" cy="37" r="5" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.9"/><circle cx="49" cy="37" r="2" fill="#2c3e44"/><path d="M31 51 Q40 56 49 51" fill="none" stroke="#2c3e44" stroke-width="2.2" stroke-linecap="round"/>')
        },
        {
          id: 'pk-fear-pavouk',
          slovo: 'Pavouk',
          svg: wrapSvg('<line x1="40" y1="8" x2="40" y2="30" stroke="#9eaab0" stroke-width="1.8"/><path d="M26 38 L12 30 M25 44 L10 44 M27 50 L13 58 M54 38 L68 30 M55 44 L70 44 M53 50 L67 58" stroke="#2c3e44" stroke-width="2.6" stroke-linecap="round"/><circle cx="40" cy="44" r="14" fill="#6b7a85" stroke="#2c3e44" stroke-width="2.2"/><circle cx="35" cy="42" r="2.4" fill="#fbfaf8"/><circle cx="45" cy="42" r="2.4" fill="#fbfaf8"/><circle cx="35" cy="42" r="1.1" fill="#2c3e44"/><circle cx="45" cy="42" r="1.1" fill="#2c3e44"/>')
        },
        {
          id: 'pk-fear-bourka',
          slovo: 'Bouřka',
          svg: wrapSvg('<path d="M22 44 C14 44 12 32 21 30 C23 20 38 18 44 26 C54 22 66 30 62 42 C60 44 56 44 52 44 Z" fill="#b7c3c9" stroke="#2c3e44" stroke-width="2.2"/><polygon points="42,44 33,57 41,57 36,68 50,53 42,53" fill="#f4df9e" stroke="#2c3e44" stroke-width="1.8" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-fear-tma',
          slovo: 'Tma',
          svg: wrapSvg('<circle cx="40" cy="40" r="28" fill="#465864" stroke="#2c3e44" stroke-width="2.2"/><path d="M44 22 A15 15 0 1 0 56 48 A11 11 0 1 1 44 22 Z" fill="#f4df9e"/><circle cx="26" cy="27" r="2" fill="#f4df9e"/><circle cx="56" cy="26" r="2.2" fill="#f4df9e"/><circle cx="52" cy="54" r="1.8" fill="#f4df9e"/>')
        },
        {
          id: 'pk-fear-vlk',
          slovo: 'Vlk',
          svg: wrapSvg('<polygon points="20,34 22,14 34,26" fill="#9fb0ba" stroke="#2c3e44" stroke-width="2.1" stroke-linejoin="round"/><polygon points="60,34 58,14 46,26" fill="#9fb0ba" stroke="#2c3e44" stroke-width="2.1" stroke-linejoin="round"/><path d="M20 34 C20 50 30 62 40 62 C50 62 60 50 60 34 Z" fill="#b7c3c9" stroke="#2c3e44" stroke-width="2.2"/><circle cx="33" cy="38" r="2.3" fill="#2c3e44"/><circle cx="47" cy="38" r="2.3" fill="#2c3e44"/><polygon points="36,48 44,48 40,53" fill="#2c3e44"/>')
        },
        {
          id: 'pk-fear-drak',
          slovo: 'Drak',
          svg: wrapSvg('<path d="M14 42 Q24 22 36 34 L48 26 C56 26 62 34 58 42 L66 44 L56 49 L46 58 L26 58 Z" fill="#9bc29b" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 30 L28 21 L34 29" fill="#d99a7e" stroke="#2c3e44" stroke-width="1.8"/><circle cx="50" cy="35" r="2.1" fill="#2c3e44"/>')
        },
        {
          id: 'pk-fear-kostra',
          slovo: 'Kostra',
          svg: wrapSvg('<circle cx="40" cy="35" r="19" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2"/><rect x="30" y="49" width="20" height="12" rx="4" fill="#fbfaf8" stroke="#2c3e44" stroke-width="2.2"/><circle cx="33" cy="36" r="4" fill="#465864"/><circle cx="47" cy="36" r="4" fill="#465864"/><line x1="36" y1="53" x2="36" y2="61" stroke="#2c3e44" stroke-width="1.8"/><line x1="40" y1="53" x2="40" y2="61" stroke="#2c3e44" stroke-width="1.8"/><line x1="44" y1="53" x2="44" y2="61" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-fear-netopyr',
          slovo: 'Netopýr',
          svg: wrapSvg('<path d="M10 38 Q22 24 34 36 L40 30 L46 36 Q58 24 70 38 Q58 50 48 44 L40 52 L32 44 Q22 50 10 38 Z" fill="#6b7a85" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/><circle cx="37" cy="39" r="1.8" fill="#fbfaf8"/><circle cx="43" cy="39" r="1.8" fill="#fbfaf8"/>')
        }
      ]
    },

    /* 10. BARVY */
    {
      id: 'pack-colors',
      name: 'Barvy',
      category: 'Barvy',
      icon: '🎨',
      description: 'Základní barvy v klidných, jasně rozlišitelných odstínech (Modrá, Červená, Zelená, Žlutá, Bílá, Černá…).',
      words: COLOR_SWATCHES.map((c) => ({
        id: `pk-col-${c.key}`,
        slovo: c.label,
        colorSwatchHex: c.hex,
        svg: buildColorSwatchSvg(c.hex)
      }))
    },

    /* 11. PŘÍRODA A ZÁJMENA (MOJE, TVOJE, JÁ, TY, SLUNCE, DUHA…) */
    {
      id: 'pack-nature-pronouns',
      name: 'Příroda a zájmena',
      category: 'Příroda a já',
      icon: '☀️',
      description: 'Základní zájmena a příroda pro každodenní věty (Moje, Tvoje, Já, Ty, Slunce, Měsíc, Hvězda, Duha, Strom, Květina).',
      words: [
        {
          id: 'pk-nat-moje',
          slovo: 'Moje',
          svg: wrapSvg('<circle cx="40" cy="24" r="11" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M22 62 C24 44 56 44 58 62 Z" fill="#dceaf2" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 55 C33 50 30 46 30 42 C30 39 33 37 36 37 C38 37 39 38 40 40 C41 38 42 37 44 37 C47 37 50 39 50 42 C50 46 47 50 40 55 Z" fill="#e9c8c4" stroke="#2c3e44" stroke-width="1.8"/>')
        },
        {
          id: 'pk-nat-tvoje',
          slovo: 'Tvoje',
          svg: wrapSvg('<circle cx="52" cy="24" r="10" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M36 62 C38 46 66 46 68 62 Z" fill="#dbe8d9" stroke="#2c3e44" stroke-width="2.2"/><path d="M12 42 L31 42 M24 35 L32 42 L24 49" fill="none" stroke="#c9795b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-nat-ja',
          slovo: 'Já',
          svg: wrapSvg('<circle cx="40" cy="24" r="11" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M22 64 C24 46 56 46 58 64 Z" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/><path d="M40 40 L40 55 M34 49 L40 56 L46 49" fill="none" stroke="#3c5a6e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-nat-ty',
          slovo: 'Ty',
          svg: wrapSvg('<circle cx="40" cy="24" r="11" fill="#f7dfd0" stroke="#2c3e44" stroke-width="2.2"/><path d="M22 64 C24 46 56 46 58 64 Z" fill="#e6e0ef" stroke="#2c3e44" stroke-width="2.2"/><path d="M14 28 L27 28 M21 23 L27 28 L21 33" fill="none" stroke="#3c5a6e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-nat-slunce',
          slovo: 'Slunce',
          svg: wrapSvg('<circle cx="40" cy="40" r="16" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.3"/><path d="M40 10 L40 18 M40 62 L40 70 M10 40 L18 40 M62 40 L70 40 M19 19 L25 25 M55 55 L61 61 M61 19 L55 25 M25 55 L19 61" stroke="#d9a441" stroke-width="3.4" stroke-linecap="round"/>')
        },
        {
          id: 'pk-nat-mesic',
          slovo: 'Měsíc',
          svg: wrapSvg('<path d="M46 16 A24 24 0 1 0 62 52 A18 18 0 1 1 46 16 Z" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-nat-hvezda',
          slovo: 'Hvězda',
          svg: wrapSvg('<polygon points="40,12 48,31 68,33 53,46 57,66 40,56 23,66 27,46 12,33 32,31" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.3" stroke-linejoin="round"/>')
        },
        {
          id: 'pk-nat-duha',
          slovo: 'Duha',
          svg: wrapSvg('<path d="M12 56 A28 28 0 0 1 68 56" fill="none" stroke="#e4a296" stroke-width="6" stroke-linecap="round"/><path d="M18 56 A22 22 0 0 1 62 56" fill="none" stroke="#f4df9e" stroke-width="6" stroke-linecap="round"/><path d="M24 56 A16 16 0 0 1 56 56" fill="none" stroke="#a7c4a0" stroke-width="6" stroke-linecap="round"/><path d="M30 56 A10 10 0 0 1 50 56" fill="none" stroke="#8fb8d4" stroke-width="6" stroke-linecap="round"/>')
        },
        {
          id: 'pk-nat-strom',
          slovo: 'Strom',
          svg: wrapSvg('<rect x="34" y="46" width="12" height="22" rx="3" fill="#a8805c" stroke="#2c3e44" stroke-width="2.2"/><circle cx="40" cy="30" r="18" fill="#9bc29b" stroke="#2c3e44" stroke-width="2.2"/><circle cx="28" cy="38" r="12" fill="#a7c4a0" stroke="#2c3e44" stroke-width="2"/><circle cx="52" cy="38" r="12" fill="#a7c4a0" stroke="#2c3e44" stroke-width="2"/>')
        },
        {
          id: 'pk-nat-kvetina',
          slovo: 'Květina',
          svg: wrapSvg('<line x1="40" y1="42" x2="40" y2="68" stroke="#6da86b" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="32" cy="56" rx="7" ry="4" transform="rotate(-25 32 56)" fill="#9bc29b" stroke="#2c3e44" stroke-width="1.8"/><circle cx="40" cy="22" r="8" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2"/><circle cx="52" cy="31" r="8" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2"/><circle cx="47" cy="44" r="8" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2"/><circle cx="33" cy="44" r="8" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2"/><circle cx="28" cy="31" r="8" fill="#e9c8c4" stroke="#2c3e44" stroke-width="2"/><circle cx="40" cy="33" r="7" fill="#f4df9e" stroke="#2c3e44" stroke-width="2"/>')
        }
      ]
    }
  ];

  const PACK_SVG_LOOKUP = new Map();
  WORD_PACKS.forEach((pack) => {
    pack.words.forEach((w) => {
      PACK_SVG_LOOKUP.set(w.id, w.svg);
    });
  });

  window.WORD_PACKS = WORD_PACKS;
  window.COLOR_SWATCHES = COLOR_SWATCHES;
  window.buildColorSwatchSvg = buildColorSwatchSvg;
  window.getPackWordSvg = function (packWordId) {
    return PACK_SVG_LOOKUP.get(packWordId) || '';
  };
})();
