/* ==========================================================================
   MODUL 1 & AAK KOMUNIKÁTOR — Výchozí sada českých slov (28 položek / 5 kategorií)
   Prioritně zahrnuje Jádrovou komunikaci (Core Vocabulary) + 4 základní témata.
   100 % původní autorská SVG grafika generovaná kódem (bez externích licencí).

   Struktura každé položky:
   { id, slovo, kategorie, aacRole, klicova_slova, imageUrl, audioUrl, fallbackSvg }
   ========================================================================== */

(function (global) {
  'use strict';

  const S = 'stroke="var(--on-surface)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';

  const WORD_CATEGORIES = ['Jádrová komunikace', 'Zvířata', 'Jídlo', 'Hračky', 'Doma'];

  const WORDS_DATA = [
    /* --- KATEGORIE: JÁDROVÁ KOMUNIKACE / CORE VOCABULARY (12) --- */
    {
      id: 'core-ja',
      slovo: 'Já',
      kategorie: 'Jádrová komunikace',
      aacRole: 'who',
      klicova_slova: ['já', 'mně', 'mě', 'osoba', 'moje'],
      imageUrl: 'img/ja.jpg',
      audioUrl: 'audio/ja.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="26" r="11" fill="var(--illus-cream)" ${S}/><path d="M22 62 C22 46 58 46 58 62 Z" fill="var(--illus-amber)" ${S}/><path d="M52 50 L42 50 M46 46 L42 50 L46 54" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 'core-ty',
      slovo: 'Ty',
      kategorie: 'Jádrová komunikace',
      aacRole: 'who',
      klicova_slova: ['ty', 'tobě', 'tebe', 'osoba', 'tvoje'],
      imageUrl: 'img/ty.jpg',
      audioUrl: 'audio/ty.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="48" cy="26" r="11" fill="var(--illus-cream)" ${S}/><path d="M30 62 C30 46 66 46 66 62 Z" fill="var(--illus-sky)" ${S}/><path d="M12 46 L26 46 M21 41 L26 46 L21 51" fill="none" stroke="var(--primary)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 'core-chci',
      slovo: 'Chci',
      kategorie: 'Jádrová komunikace',
      aacRole: 'action',
      klicova_slova: ['potřebuji', 'prosím', 'dej', 'přání', 'chtít'],
      imageUrl: 'img/chci.jpg',
      audioUrl: 'audio/chci.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="54" cy="28" r="11" fill="var(--illus-amber)" ${S}/><path d="M16 54 C24 44 36 46 44 50 L54 44" fill="none" stroke="var(--primary)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 30 L42 30 M39 27 L42 30 L39 33" fill="none" stroke="var(--illus-leaf)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 58 L46 58" fill="none" ${S}/></svg>`
    },
    {
      id: 'core-nechci',
      slovo: 'Nechci',
      kategorie: 'Jádrová komunikace',
      aacRole: 'social',
      klicova_slova: ['ne', 'odmítnutí', 'nelíbí', 'pryč'],
      imageUrl: 'img/nechci.jpg',
      audioUrl: 'audio/nechci.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="40" r="22" fill="var(--pastel-butter)" ${S}/><path d="M28 28 L52 52 M52 28 L28 52" fill="none" stroke="var(--illus-coral)" stroke-width="4" stroke-linecap="round"/></svg>`
    },
    {
      id: 'core-stop',
      slovo: 'Stop',
      kategorie: 'Jádrová komunikace',
      aacRole: 'social',
      klicova_slova: ['stůj', 'dost', 'konec', 'přestaň', 'zastavit'],
      imageUrl: 'img/stop.jpg',
      audioUrl: 'audio/stop.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><polygon points="28,16 52,16 64,28 64,52 52,64 28,64 16,52 16,28" fill="var(--illus-coral)" ${S}/><path d="M32 48 L32 31 M38 48 L38 27 M44 48 L44 29 M50 48 L50 34 M32 48 C32 54 50 54 50 48" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 'core-jeste',
      slovo: 'Ještě',
      kategorie: 'Jádrová komunikace',
      aacRole: 'social',
      klicova_slova: ['více', 'znovu', 'další', 'přidat', 'opakovat'],
      imageUrl: 'img/jeste.jpg',
      audioUrl: 'audio/jeste.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="40" r="22" fill="var(--pastel-sage)" ${S}/><path d="M40 27 L40 53 M27 40 L53 40" fill="none" stroke="var(--primary)" stroke-width="4.4" stroke-linecap="round"/></svg>`
    },
    {
      id: 'core-pomoct',
      slovo: 'Pomoct',
      kategorie: 'Jádrová komunikace',
      aacRole: 'action',
      klicova_slova: ['pomoc', 'neumím', 'těžké', 'asistent', 'prosím'],
      imageUrl: 'img/pomoct.jpg',
      audioUrl: 'audio/pomoct.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M16 44 L34 44 L44 36 L60 36" fill="none" stroke="var(--illus-leaf)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 54 L46 54 C54 54 62 48 64 42" fill="none" stroke="var(--primary)" stroke-width="3.4" stroke-linecap="round"/><circle cx="40" cy="24" r="7" fill="var(--illus-amber)" ${S}/></svg>`
    },
    {
      id: 'core-jit',
      slovo: 'Jít',
      kategorie: 'Jádrová komunikace',
      aacRole: 'action',
      klicova_slova: ['ven', 'chůze', 'procházka', 'odchod', 'přesun'],
      imageUrl: 'img/jit.jpg',
      audioUrl: 'audio/jit.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="42" cy="20" r="7" fill="var(--illus-cream)" ${S}/><path d="M40 28 L36 46 L26 62 M36 46 L48 60 M28 38 L40 34 L52 40" fill="none" stroke="var(--primary)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 52 L66 52 M61 47 L66 52 L61 57" fill="none" stroke="var(--illus-leaf)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 'core-pit',
      slovo: 'Pít',
      kategorie: 'Jádrová komunikace',
      aacRole: 'action',
      klicova_slova: ['voda', 'žízeň', 'pití', 'napít', 'čaj'],
      imageUrl: 'img/pit.jpg',
      audioUrl: 'audio/pit.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><polygon points="24,22 56,22 51,62 29,62" fill="var(--illus-cream)" ${S}/><polygon points="26,38 54,38 51,60 29,60" fill="var(--illus-sky)"/><path d="M26 38 Q34 34 40 38 Q46 42 54 38" fill="none" ${S}/><path d="M46 14 L42 36" fill="none" stroke="var(--illus-coral)" stroke-width="3" stroke-linecap="round"/></svg>`
    },
    {
      id: 'core-jist',
      slovo: 'Jíst',
      kategorie: 'Jádrová komunikace',
      aacRole: 'action',
      klicova_slova: ['hlad', 'jídlo', 'svačina', 'oběd', 'večeře'],
      imageUrl: 'img/jist.jpg',
      audioUrl: 'audio/jist.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="44" r="18" fill="var(--illus-cream)" ${S}/><circle cx="40" cy="44" r="11" fill="var(--pastel-butter)" stroke="var(--outline)" stroke-width="1.6"/><path d="M16 24 L16 58 M13 24 L13 34 M19 24 L19 34" fill="none" ${S}/><path d="M64 24 L64 58 M64 24 C69 24 69 36 64 38" fill="none" ${S}/></svg>`
    },
    {
      id: 'core-wc',
      slovo: 'WC',
      kategorie: 'Jádrová komunikace',
      aacRole: 'noun',
      klicova_slova: ['záchod', 'toaleta', 'čůrat', 'koupelna', 'potřeba'],
      imageUrl: 'img/wc.jpg',
      audioUrl: 'audio/wc.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="22" y="18" width="12" height="24" rx="3" fill="var(--illus-cream)" ${S}/><path d="M22 42 L58 42 C58 53 49 58 40 58 L31 58 L29 66 L48 66" fill="var(--illus-cream)" ${S}/><rect x="35" y="38" width="23" height="4.5" rx="2" fill="var(--illus-sky)" ${S}/></svg>`
    },
    {
      id: 'core-pauza',
      slovo: 'Pauza',
      kategorie: 'Jádrová komunikace',
      aacRole: 'social',
      klicova_slova: ['odpočinek', 'klid', 'přestávka', 'ticho', 'únava'],
      imageUrl: 'img/pauza.jpg',
      audioUrl: 'audio/pauza.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="40" r="22" fill="var(--pastel-sky)" ${S}/><rect x="30" y="29" width="7" height="22" rx="3" fill="var(--primary)"/><rect x="43" y="29" width="7" height="22" rx="3" fill="var(--primary)"/></svg>`
    },

    /* --- KATEGORIE: ZVÍŘATA (4) --- */
    {
      id: 'pes',
      slovo: 'Pes',
      kategorie: 'Zvířata',
      aacRole: 'noun',
      klicova_slova: ['pejsek', 'štěně', 'haf', 'zvíře'],
      imageUrl: 'img/pes.jpg',
      audioUrl: 'audio/pes.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><ellipse cx="22" cy="40" rx="6" ry="12" fill="var(--illus-brown)" ${S}/><ellipse cx="58" cy="40" rx="6" ry="12" fill="var(--illus-brown)" ${S}/><circle cx="40" cy="40" r="17" fill="var(--illus-sand)" ${S}/><circle cx="34" cy="36" r="2.2" fill="var(--on-surface)"/><circle cx="46" cy="36" r="2.2" fill="var(--on-surface)"/><ellipse cx="40" cy="43" rx="4" ry="3" fill="var(--on-surface)"/><path d="M36 48 Q40 52 44 48" fill="none" ${S}/></svg>`
    },
    {
      id: 'kocka',
      slovo: 'Kočka',
      kategorie: 'Zvířata',
      aacRole: 'noun',
      klicova_slova: ['kočička', 'kotě', 'mňau', 'zvíře'],
      imageUrl: 'img/kocka.jpg',
      audioUrl: 'audio/kocka.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><polygon points="22,34 24,18 35,28" fill="var(--illus-sand)" ${S}/><polygon points="58,34 56,18 45,28" fill="var(--illus-sand)" ${S}/><circle cx="40" cy="44" r="18" fill="var(--illus-sand)" ${S}/><circle cx="34" cy="41" r="2" fill="var(--on-surface)"/><circle cx="46" cy="41" r="2" fill="var(--on-surface)"/><polygon points="38,46 42,46 40,49" fill="var(--illus-coral)"/><line x1="16" y1="45" x2="28" y2="46" ${S}/><line x1="52" y1="46" x2="64" y2="45" ${S}/></svg>`
    },
    {
      id: 'krava',
      slovo: 'Kráva',
      kategorie: 'Zvířata',
      aacRole: 'noun',
      klicova_slova: ['kravička', 'bů', 'mléko', 'farma'],
      imageUrl: 'img/krava.jpg',
      audioUrl: 'audio/krava.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="18" y="32" width="44" height="28" rx="10" fill="var(--illus-cream)" ${S}/><circle cx="30" cy="44" r="5" fill="var(--illus-brown)"/><circle cx="48" cy="50" r="4" fill="var(--illus-brown)"/><circle cx="24" cy="30" r="12" fill="var(--illus-cream)" ${S}/><path d="M14 24 Q10 18 16 18" fill="none" ${S}/><path d="M34 24 Q38 18 32 18" fill="none" ${S}/><ellipse cx="24" cy="34" rx="7" ry="5" fill="var(--illus-coral)" ${S}/><circle cx="20" cy="27" r="1.5" fill="var(--on-surface)"/><circle cx="28" cy="27" r="1.5" fill="var(--on-surface)"/></svg>`
    },
    {
      id: 'ryba',
      slovo: 'Ryba',
      kategorie: 'Zvířata',
      aacRole: 'noun',
      klicova_slova: ['rybička', 'voda', 'plavat'],
      imageUrl: 'img/ryba.jpg',
      audioUrl: 'audio/ryba.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><ellipse cx="36" cy="42" rx="20" ry="13" fill="var(--illus-sky)" ${S}/><polygon points="54,42 66,32 66,52" fill="var(--illus-sky)" ${S}/><circle cx="26" cy="39" r="2" fill="var(--on-surface)"/><path d="M32 45 Q38 48 44 44" fill="none" ${S}/></svg>`
    },

    /* --- KATEGORIE: JÍDLO (4) --- */
    {
      id: 'jablko',
      slovo: 'Jablko',
      kategorie: 'Jídlo',
      aacRole: 'noun',
      klicova_slova: ['jablíčko', 'ovoce', 'svačina'],
      imageUrl: 'img/jablko.jpg',
      audioUrl: 'audio/jablko.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M40 28 C26 24 18 36 22 50 C25 60 35 64 40 60 C45 64 55 60 58 50 C62 36 54 24 40 28 Z" fill="var(--illus-coral)" ${S}/><line x1="40" y1="28" x2="40" y2="18" ${S}/><path d="M40 20 Q50 14 54 20 Q48 26 40 20 Z" fill="var(--illus-leaf)" ${S}/></svg>`
    },
    {
      id: 'banan',
      slovo: 'Banán',
      kategorie: 'Jídlo',
      aacRole: 'noun',
      klicova_slova: ['ovoce', 'žlutý', 'svačina'],
      imageUrl: 'img/banan.jpg',
      audioUrl: 'audio/banan.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M22 54 C30 58 52 52 58 24 C60 22 63 23 62 27 C58 54 36 66 20 58 C18 57 19 53 22 54 Z" fill="var(--illus-amber)" ${S}/><path d="M58 24 L61 18" ${S}/></svg>`
    },
    {
      id: 'chleb',
      slovo: 'Chléb',
      kategorie: 'Jídlo',
      aacRole: 'noun',
      klicova_slova: ['chleba', 'pečivo', 'rohlík', 'svačina'],
      imageUrl: 'img/chleb.jpg',
      audioUrl: 'audio/chleb.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M16 54 C16 32 64 32 64 54 Z" fill="var(--illus-sand)" ${S}/><rect x="16" y="52" width="48" height="8" rx="3" fill="var(--illus-brown)" ${S}/><line x1="30" y1="36" x2="34" y2="42" ${S}/><line x1="40" y1="34" x2="44" y2="40" ${S}/><line x1="50" y1="36" x2="54" y2="42" ${S}/></svg>`
    },
    {
      id: 'syr',
      slovo: 'Sýr',
      kategorie: 'Jídlo',
      aacRole: 'noun',
      klicova_slova: ['sýrek', 'mléčné', 'svačina'],
      imageUrl: 'img/syr.jpg',
      audioUrl: 'audio/syr.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><polygon points="16,54 62,54 58,28 16,44" fill="var(--illus-amber)" ${S}/><circle cx="32" cy="45" r="3.5" fill="var(--illus-cream)" ${S}/><circle cx="47" cy="42" r="4.5" fill="var(--illus-cream)" ${S}/></svg>`
    },

    /* --- KATEGORIE: HRAČKY (4) --- */
    {
      id: 'mic',
      slovo: 'Míč',
      kategorie: 'Hračky',
      aacRole: 'noun',
      klicova_slova: ['míček', 'balon', 'hrát', 'kopat'],
      imageUrl: 'img/mic.jpg',
      audioUrl: 'audio/mic.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="40" cy="40" r="22" fill="var(--illus-cream)" ${S}/><path d="M24 25 Q40 38 56 25" fill="none" stroke="var(--illus-coral)" stroke-width="4" stroke-linecap="round"/><path d="M20 44 Q40 34 60 44" fill="none" stroke="var(--illus-sky)" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="40" r="22" fill="none" ${S}/></svg>`
    },
    {
      id: 'auto',
      slovo: 'Auto',
      kategorie: 'Hračky',
      aacRole: 'noun',
      klicova_slova: ['autíčko', 'jet', 'doprava'],
      imageUrl: 'img/auto.jpg',
      audioUrl: 'audio/auto.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M14 48 L18 34 Q22 28 32 28 L48 28 Q56 28 60 36 L66 40 L66 52 L14 52 Z" fill="var(--illus-sky)" ${S}/><rect x="26" y="32" width="12" height="10" rx="2" fill="var(--illus-cream)" ${S}/><rect x="42" y="32" width="12" height="10" rx="2" fill="var(--illus-cream)" ${S}/><circle cx="25" cy="54" r="7" fill="var(--illus-brown)" ${S}/><circle cx="55" cy="54" r="7" fill="var(--illus-brown)" ${S}/></svg>`
    },
    {
      id: 'vlak',
      slovo: 'Vlak',
      kategorie: 'Hračky',
      aacRole: 'noun',
      klicova_slova: ['vláček', 'lokomotiva', 'koleje', 'nádraží'],
      imageUrl: 'img/vlak.jpg',
      audioUrl: 'audio/vlak.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="16" y="30" width="44" height="22" rx="4" fill="var(--illus-sky)" ${S}/><rect x="22" y="35" width="10" height="8" rx="1" fill="var(--illus-cream)" ${S}/><rect x="36" y="35" width="10" height="8" rx="1" fill="var(--illus-cream)" ${S}/><rect x="52" y="22" width="6" height="8" fill="var(--illus-coral)" ${S}/><circle cx="26" cy="56" r="5" fill="var(--illus-brown)" ${S}/><circle cx="50" cy="56" r="5" fill="var(--illus-brown)" ${S}/></svg>`
    },
    {
      id: 'medvidek',
      slovo: 'Medvídek',
      kategorie: 'Hračky',
      aacRole: 'noun',
      klicova_slova: ['méďa', 'plyšák', 'hračka', 'mazlíček'],
      imageUrl: 'img/medvidek.jpg',
      audioUrl: 'audio/medvidek.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><circle cx="24" cy="24" r="7" fill="var(--illus-brown)" ${S}/><circle cx="56" cy="24" r="7" fill="var(--illus-brown)" ${S}/><circle cx="40" cy="34" r="14" fill="var(--illus-brown)" ${S}/><ellipse cx="40" cy="55" rx="15" ry="12" fill="var(--illus-brown)" ${S}/><ellipse cx="40" cy="55" rx="8" ry="7" fill="var(--illus-sand)"/><ellipse cx="40" cy="37" rx="6" ry="4.5" fill="var(--illus-sand)" ${S}/><circle cx="35" cy="31" r="1.8" fill="var(--on-surface)"/><circle cx="45" cy="31" r="1.8" fill="var(--on-surface)"/><circle cx="40" cy="35.5" r="2" fill="var(--on-surface)"/></svg>`
    },

    /* --- KATEGORIE: DOMA (4) --- */
    {
      id: 'postel',
      slovo: 'Postel',
      kategorie: 'Doma',
      aacRole: 'noun',
      klicova_slova: ['spát', 'spaní', 'peřina', 'unavený'],
      imageUrl: 'img/postel.jpg',
      audioUrl: 'audio/postel.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="14" y="26" width="8" height="36" rx="2" fill="var(--illus-brown)" ${S}/><rect x="58" y="38" width="8" height="24" rx="2" fill="var(--illus-brown)" ${S}/><rect x="22" y="42" width="36" height="12" rx="2" fill="var(--illus-sky)" ${S}/><rect x="24" y="34" width="14" height="8" rx="3" fill="var(--illus-cream)" ${S}/><line x1="14" y1="54" x2="66" y2="54" ${S}/></svg>`
    },
    {
      id: 'zidle',
      slovo: 'Židle',
      kategorie: 'Doma',
      aacRole: 'noun',
      klicova_slova: ['sedět', 'sezení', 'nábytek'],
      imageUrl: 'img/zidle.jpg',
      audioUrl: 'audio/zidle.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="26" y="18" width="28" height="22" rx="3" fill="var(--illus-sand)" ${S}/><rect x="22" y="40" width="36" height="8" rx="2" fill="var(--illus-brown)" ${S}/><line x1="27" y1="48" x2="27" y2="66" ${S}/><line x1="53" y1="48" x2="53" y2="66" ${S}/><line x1="27" y1="57" x2="53" y2="57" ${S}/></svg>`
    },
    {
      id: 'hrnek',
      slovo: 'Hrnek',
      kategorie: 'Doma',
      aacRole: 'noun',
      klicova_slova: ['hrníček', 'pít', 'čaj', 'voda', 'kakao'],
      imageUrl: 'img/hrnek.jpg',
      audioUrl: 'audio/hrnek.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><path d="M52 34 C62 34 64 48 52 50" fill="none" stroke="var(--illus-sky)" stroke-width="5" stroke-linecap="round"/><path d="M52 34 C62 34 64 48 52 50" fill="none" ${S}/><rect x="22" y="28" width="30" height="32" rx="6" fill="var(--illus-sky)" ${S}/><ellipse cx="37" cy="28" rx="15" ry="4" fill="var(--illus-cream)" ${S}/><path d="M32 20 Q34 16 32 13" fill="none" stroke="var(--illus-slate)" stroke-width="2" stroke-linecap="round"/><path d="M42 20 Q44 16 42 13" fill="none" stroke="var(--illus-slate)" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    {
      id: 'kniha',
      slovo: 'Kniha',
      kategorie: 'Doma',
      aacRole: 'noun',
      klicova_slova: ['knížka', 'číst', 'pohádka', 'obrázky'],
      imageUrl: 'img/kniha.jpg',
      audioUrl: 'audio/kniha.mp3',
      fallbackSvg: `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true"><rect x="18" y="20" width="44" height="42" rx="4" fill="var(--illus-leaf)" ${S}/><rect x="24" y="20" width="38" height="42" rx="3" fill="var(--illus-leaf)" ${S}/><rect x="30" y="29" width="24" height="10" rx="2" fill="var(--illus-cream)" ${S}/><line x1="24" y1="20" x2="24" y2="62" ${S}/></svg>`
    }
  ];

  global.WORD_CATEGORIES = WORD_CATEGORIES;
  global.WORDS_DATA = WORDS_DATA;
})(window);
