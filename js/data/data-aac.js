/* ==========================================================================
   VÝUKOVÉ A KOMUNIKAČNÍ AAK KARTIČKY (100 % původní autorské SVG, Haven klíč)
   Pro děti s vývojovou dysfázií, narušenou komunikační schopností a PAS:
   1. Předložky a prostorové vztahy (POD, NAD, NA, V, ZA, PŘED, VEDLE, MEZI, DO, Z, NAHORU, DOLŮ)
   2. Protiklady a vlastnosti (VELKÝ, MALÝ, PLNÝ, PRÁZDNÝ, OTEVŘENÝ, ZAVŘENÝ, STEJNÝ, JINÝ, RYCHLÝ, POMALÝ)
   3. Komunikační a režimové kartičky (CHCI TOTO, NECHCI, PAUZA, ZÁCHOD, UMÝT RUCE, TICHO, POSLOUCHEJ…)
   ========================================================================== */

(function () {
  'use strict';

  /* 6 barevných rolí dle klidné Haven varianty Fitzgeraldova klíče */
  const AAC_ROLES = {
    who: {
      key: 'who',
      label: 'Kdo? / Osoba',
      stripColor: '#d9b562',
      bgTint: '#faf5e6',
      borderColor: '#b59242',
      blockColor: 'butter'
    },
    action: {
      key: 'action',
      label: 'Dělá / Sloveso',
      stripColor: '#769f74',
      bgTint: '#eff6ee',
      borderColor: '#5c845a',
      blockColor: 'sage'
    },
    noun: {
      key: 'noun',
      label: 'Co? / Podstatné jméno',
      stripColor: '#d49a6a',
      bgTint: '#fbf3ec',
      borderColor: '#b07b50',
      blockColor: 'butter'
    },
    place: {
      key: 'place',
      label: 'Kde? / Předložka',
      stripColor: '#6d98b5',
      bgTint: '#eef5f9',
      borderColor: '#5b84a0',
      blockColor: 'sky'
    },
    desc: {
      key: 'desc',
      label: 'Jaký? / Vlastnost',
      stripColor: '#9886b2',
      bgTint: '#f3eff8',
      borderColor: '#7a6894',
      blockColor: 'lavender'
    },
    social: {
      key: 'social',
      label: 'Komunikace / Režim',
      stripColor: '#c9886b',
      bgTint: '#faf0eb',
      borderColor: '#a66b50',
      blockColor: 'butter'
    }
  };

  /* Referenční objekty pro prostorové šablony (krabička + jasný míček + šipka) */
  const BOX_FILL = '#e3d5be';
  const BOX_TOP = '#efe4d2';
  const BOX_STROKE = '#2c3e44';
  const BALL_FILL = '#5a8ea8';
  const BALL_HIGHLIGHT = '#a9cde0';
  const ARROW_COLOR = '#c9795b';

  function refCube(x, y, w, h) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${BOX_FILL}" stroke="${BOX_STROKE}" stroke-width="2.1"/>`
      + `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="6" rx="2" fill="${BOX_TOP}"/>`;
  }

  function refBall(cx, cy, r) {
    const rad = r || 8.5;
    return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${BALL_FILL}" stroke="${BOX_STROKE}" stroke-width="2"/>`
      + `<circle cx="${cx - rad * 0.3}" cy="${cy - rad * 0.3}" r="${Math.max(1.8, rad * 0.26)}" fill="${BALL_HIGHLIGHT}"/>`;
  }

  /* Katalog znovupoužitelných šablon piktogramů (pro balíčky i vlastní tvorbu rodičem) */
  const AAC_TEMPLATES = {
    /* --- PROSTOROVÉ VZTAHY A PŘEDLOŽKY --- */
    na: {
      label: 'NA (na krabičce)',
      defaultRole: 'place',
      inner: refCube(22, 43, 36, 22) + refBall(40, 34, 9)
    },
    pod: {
      label: 'POD (pod stolem/krabičkou)',
      defaultRole: 'place',
      inner: '<rect x="14" y="23" width="52" height="10" rx="3" fill="' + BOX_FILL + '" stroke="' + BOX_STROKE + '" stroke-width="2.1"/>'
        + '<line x1="20" y1="33" x2="20" y2="66" stroke="' + BOX_STROKE + '" stroke-width="3" stroke-linecap="round"/>'
        + '<line x1="60" y1="33" x2="60" y2="66" stroke="' + BOX_STROKE + '" stroke-width="3" stroke-linecap="round"/>'
        + refBall(40, 54, 9.5)
        + '<path d="M40 37 L40 43 M36 40 L40 43 L44 40" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    nad: {
      label: 'NAD (vznáší se nad)',
      defaultRole: 'place',
      inner: refCube(22, 48, 36, 18)
        + '<line x1="40" y1="44" x2="40" y2="35" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-dasharray="2.5 2.5" stroke-linecap="round"/>'
        + '<path d="M36 38 L40 33 L44 38" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
        + refBall(40, 24, 8.5)
    },
    v: {
      label: 'V / UVNITŘ (uvnitř krabičky)',
      defaultRole: 'place',
      inner: '<path d="M18 32 L25 24 L55 24 L62 32" fill="none" stroke="' + BOX_STROKE + '" stroke-width="2" stroke-linejoin="round"/>'
        + '<rect x="18" y="32" width="44" height="33" rx="4" fill="#f7f2e8" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + refBall(40, 49, 10)
        + '<path d="M18 47 L62 47" stroke="' + BOX_STROKE + '" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.5"/>'
    },
    za: {
      label: 'ZA (schovaný za krabičkou)',
      defaultRole: 'place',
      inner: refBall(51, 35, 9.5)
        + refCube(18, 34, 34, 30)
        + '<path d="M58 24 Q63 29 59 34" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-linecap="round"/>'
    },
    pred: {
      label: 'PŘED (vpředu před krabičkou)',
      defaultRole: 'place',
      inner: '<rect x="28" y="23" width="34" height="30" rx="4" fill="' + BOX_FILL + '" stroke="' + BOX_STROKE + '" stroke-width="2" opacity="0.85"/>'
        + refBall(30, 53, 10.5)
    },
    vedle: {
      label: 'VEDLE (hned vedle)',
      defaultRole: 'place',
      inner: refCube(14, 34, 28, 30)
        + refBall(57, 54, 9.5)
        + '<path d="M44 54 L47 54" stroke="' + ARROW_COLOR + '" stroke-width="2.5" stroke-linecap="round"/>'
    },
    mezi: {
      label: 'MEZI (uprostřed mezi dvěma)',
      defaultRole: 'place',
      inner: refCube(11, 35, 18, 29)
        + refCube(51, 35, 18, 29)
        + refBall(40, 50, 8.5)
    },
    do: {
      label: 'DO (pohyb dovnitř)',
      defaultRole: 'place',
      inner: '<path d="M22 40 L22 64 L58 64 L58 40" fill="#f7f2e8" stroke="' + BOX_STROKE + '" stroke-width="2.4" stroke-linejoin="round"/>'
        + refBall(40, 23, 7.5)
        + '<path d="M40 32 L40 53 M33 46 L40 54 L47 46" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    z: {
      label: 'Z / VEN (pohyb ven)',
      defaultRole: 'place',
      inner: '<path d="M22 40 L22 64 L58 64 L58 40" fill="#f7f2e8" stroke="' + BOX_STROKE + '" stroke-width="2.4" stroke-linejoin="round"/>'
        + refBall(40, 53, 7.5)
        + '<path d="M40 43 L40 22 M33 29 L40 21 L47 29" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    nahoru: {
      label: 'NAHORU (směr vzhůru)',
      defaultRole: 'place',
      inner: '<path d="M16 62 L30 62 L30 50 L44 50 L44 38 L62 38" fill="none" stroke="' + BOX_STROKE + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M24 44 L48 22 M39 22 L48 22 L48 31" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        + refBall(56, 26, 7.5)
    },
    dolu: {
      label: 'DOLŮ (směr dolů)',
      defaultRole: 'place',
      inner: '<path d="M16 34 L34 34 L34 46 L48 46 L48 58 L64 58" fill="none" stroke="' + BOX_STROKE + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M36 22 L58 44 M49 44 L58 44 L58 35" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        + refBall(56, 51, 7.5)
    },

    /* --- PROTIKLADY A VLASTNOSTI --- */
    velky: {
      label: 'VELKÝ (velký vs. malý)',
      defaultRole: 'desc',
      inner: '<circle cx="32" cy="44" r="18" fill="#8fb8d4" stroke="' + BOX_STROKE + '" stroke-width="2.3"/>'
        + '<circle cx="60" cy="54" r="6" fill="#dceaf2" stroke="' + BOX_STROKE + '" stroke-width="1.8" opacity="0.7"/>'
        + '<path d="M32 21 L32 25 M29 23 L35 23" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-linecap="round"/>'
    },
    maly: {
      label: 'MALÝ (malý vs. velký)',
      defaultRole: 'desc',
      inner: '<circle cx="29" cy="44" r="17" fill="#e6ecf0" stroke="' + BOX_STROKE + '" stroke-width="1.8" stroke-dasharray="3 2" opacity="0.65"/>'
        + '<circle cx="57" cy="53" r="7.5" fill="#9886b2" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<path d="M57 36 L57 43 M54 40 L57 43 L60 40" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="2.2" stroke-linecap="round"/>'
    },
    plny: {
      label: 'PLNÝ (plná nádoba)',
      defaultRole: 'desc',
      inner: '<path d="M24 24 L56 24 L51 64 L29 64 Z" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<path d="M25 28 L55 28 L50 62 L30 62 Z" fill="#8fb8d4"/>'
        + '<path d="M26 28 Q40 24 54 28" fill="none" stroke="#3c5a6e" stroke-width="2"/>'
    },
    prazdny: {
      label: 'PRÁZDNÝ (prázdná nádoba)',
      defaultRole: 'desc',
      inner: '<path d="M24 24 L56 24 L51 64 L29 64 Z" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<line x1="30" y1="36" x2="50" y2="54" stroke="#b9c3c9" stroke-width="2.4" stroke-linecap="round"/>'
        + '<line x1="50" y1="36" x2="30" y2="54" stroke="#b9c3c9" stroke-width="2.4" stroke-linecap="round"/>'
    },
    otevreny: {
      label: 'OTEVŘENÝ (otevřená krabice)',
      defaultRole: 'desc',
      inner: '<rect x="22" y="38" width="36" height="26" rx="3" fill="' + BOX_FILL + '" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<polygon points="22,38 14,24 38,24 40,38" fill="' + BOX_TOP + '" stroke="' + BOX_STROKE + '" stroke-width="2"/>'
        + '<polygon points="58,38 66,24 42,24 40,38" fill="' + BOX_TOP + '" stroke="' + BOX_STROKE + '" stroke-width="2"/>'
    },
    zavreny: {
      label: 'ZAVŘENÝ (zavřená krabice)',
      defaultRole: 'desc',
      inner: '<rect x="20" y="32" width="40" height="32" rx="4" fill="' + BOX_FILL + '" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<rect x="17" y="28" width="46" height="9" rx="3" fill="' + BOX_TOP + '" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<circle cx="40" cy="48" r="3.5" fill="' + BOX_STROKE + '"/>'
    },
    stejny: {
      label: 'STEJNÝ (dva stejné tvary)',
      defaultRole: 'desc',
      inner: '<circle cx="26" cy="44" r="12" fill="#9bc29b" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<circle cx="54" cy="44" r="12" fill="#9bc29b" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<line x1="36" y1="41" x2="44" y2="41" stroke="' + BOX_STROKE + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<line x1="36" y1="47" x2="44" y2="47" stroke="' + BOX_STROKE + '" stroke-width="2.6" stroke-linecap="round"/>'
    },
    jiny: {
      label: 'JINÝ (odlišné tvary)',
      defaultRole: 'desc',
      inner: '<circle cx="25" cy="44" r="11" fill="#8fb8d4" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<polygon points="55,32 66,55 44,55" fill="#e4a296" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linejoin="round"/>'
    },
    rychly: {
      label: 'RYCHLÝ (šipky rychlosti)',
      defaultRole: 'desc',
      inner: '<path d="M16 32 L34 32 M12 44 L34 44 M18 56 L34 56" stroke="' + ARROW_COLOR + '" stroke-width="2.6" stroke-linecap="round"/>'
        + '<polygon points="36,28 66,44 36,60 44,44" fill="#8fb8d4" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linejoin="round"/>'
    },
    pomaly: {
      label: 'POMALÝ (šnek)',
      defaultRole: 'desc',
      inner: '<path d="M16 56 L62 56 C65 56 66 50 61 48 L50 48" fill="#e3d5be" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linecap="round"/>'
        + '<circle cx="38" cy="44" r="13" fill="#c7bdd4" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<path d="M38 44 m-6 0 a6 6 0 1 0 12 0 a4 4 0 1 0 -8 0" fill="none" stroke="' + BOX_STROKE + '" stroke-width="1.8"/>'
        + '<line x1="58" y1="48" x2="62" y2="39" stroke="' + BOX_STROKE + '" stroke-width="2" stroke-linecap="round"/>'
        + '<line x1="62" y1="48" x2="67" y2="41" stroke="' + BOX_STROKE + '" stroke-width="2" stroke-linecap="round"/>'
    },

    /* --- KOMUNIKAČNÍ A REŽIMOVÉ KARTIČKY (AAK) --- */
    chci: {
      label: 'CHCI TOTO (ruka směrem k sobě)',
      defaultRole: 'social',
      inner: '<circle cx="40" cy="28" r="8" fill="#f4df9e" stroke="' + BOX_STROKE + '" stroke-width="2"/>'
        + '<path d="M40 37 L40 46 M35 42 L40 47 L45 42" fill="none" stroke="' + ARROW_COLOR + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M22 52 C24 47 32 48 38 51 L54 51 C58 51 59 57 54 59 L28 59 C23 59 20 56 22 52 Z" fill="#f7dfd0" stroke="' + BOX_STROKE + '" stroke-width="2.1"/>'
    },
    nechci: {
      label: 'NECHCI (odmítnutí / stop)',
      defaultRole: 'social',
      inner: '<circle cx="40" cy="44" r="20" fill="#efe2dc" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<path d="M29 33 L51 55 M51 33 L29 55" stroke="#8a5a50" stroke-width="4.2" stroke-linecap="round"/>'
    },
    jeste: {
      label: 'JEŠTĚ PROSÍM (přidat víc)',
      defaultRole: 'social',
      inner: '<circle cx="29" cy="46" r="10" fill="#dbe8d9" stroke="' + BOX_STROKE + '" stroke-width="2.1"/>'
        + '<circle cx="51" cy="46" r="10" fill="#dceaf2" stroke="' + BOX_STROKE + '" stroke-width="2.1"/>'
        + '<path d="M40 22 L40 34 M34 28 L46 28" stroke="' + ARROW_COLOR + '" stroke-width="3.2" stroke-linecap="round"/>'
    },
    hotovo: {
      label: 'HOTOVO / KONEC (fajfka)',
      defaultRole: 'social',
      inner: '<circle cx="40" cy="44" r="20" fill="#dbe8d9" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<path d="M29 45 L37 53 L52 35" fill="none" stroke="#3c5a6e" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    pauza: {
      label: 'PAUZA / ODPOČINEK',
      defaultRole: 'social',
      inner: '<circle cx="40" cy="44" r="20" fill="#dceaf2" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<rect x="31" y="34" width="6" height="20" rx="2.5" fill="#3c5a6e"/>'
        + '<rect x="43" y="34" width="6" height="20" rx="2.5" fill="#3c5a6e"/>'
    },
    zachod: {
      label: 'ZÁCHOD (WC)',
      defaultRole: 'social',
      inner: '<rect x="24" y="22" width="12" height="22" rx="3" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="2.1"/>'
        + '<path d="M24 44 L56 44 C56 54 48 58 40 58 L32 58 L30 65 L48 65" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<rect x="36" y="40" width="21" height="4" rx="2" fill="#dceaf2" stroke="' + BOX_STROKE + '" stroke-width="1.8"/>'
    },
    umyt: {
      label: 'UMÝT RUCE (voda a bublinky)',
      defaultRole: 'social',
      inner: '<path d="M18 28 L38 28 C44 28 46 31 46 35" fill="none" stroke="#5e7f96" stroke-width="4.5" stroke-linecap="round"/>'
        + '<path d="M46 40 C46 40 51 47 51 51 A5 5 0 0 1 41 51 C41 47 46 40 46 40 Z" fill="#8fb8d4" stroke="' + BOX_STROKE + '" stroke-width="1.8"/>'
        + '<circle cx="28" cy="54" r="6" fill="#dceaf2" stroke="' + BOX_STROKE + '" stroke-width="1.8"/>'
        + '<circle cx="36" cy="60" r="4.5" fill="#dbe8d9" stroke="' + BOX_STROKE + '" stroke-width="1.6"/>'
    },
    ticho: {
      label: 'TICHO (klidný zvuk)',
      defaultRole: 'social',
      inner: '<circle cx="40" cy="44" r="19" fill="#f7dfd0" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<circle cx="33" cy="39" r="2.2" fill="' + BOX_STROKE + '"/>'
        + '<circle cx="47" cy="39" r="2.2" fill="' + BOX_STROKE + '"/>'
        + '<rect x="37" y="44" width="6" height="20" rx="3" fill="#f3ebd3" stroke="' + BOX_STROKE + '" stroke-width="2"/>'
    },
    poslouchej: {
      label: 'POSLOUCHEJ (ucho + vlny)',
      defaultRole: 'social',
      inner: '<path d="M35 28 C25 28 22 40 28 49 C31 54 32 61 38 61 C44 61 44 55 41 52" fill="#f7dfd0" stroke="' + BOX_STROKE + '" stroke-width="2.4" stroke-linecap="round"/>'
        + '<path d="M49 36 A10 10 0 0 1 49 52" fill="none" stroke="#3c5a6e" stroke-width="2.4" stroke-linecap="round"/>'
        + '<path d="M55 31 A16 16 0 0 1 55 57" fill="none" stroke="#6d98b5" stroke-width="2.4" stroke-linecap="round"/>'
    },
    podivej: {
      label: 'PODÍVEJ SE (oko + šipka)',
      defaultRole: 'social',
      inner: '<path d="M14 44 Q40 24 66 44 Q40 64 14 44 Z" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="2.3"/>'
        + '<circle cx="40" cy="44" r="10" fill="#8fb8d4" stroke="' + BOX_STROKE + '" stroke-width="2"/>'
        + '<circle cx="40" cy="44" r="4.5" fill="' + BOX_STROKE + '"/>'
        + '<circle cx="43" cy="41" r="2" fill="#fbfaf8"/>'
    },
    boli: {
      label: 'BOLÍ MĚ (náplast)',
      defaultRole: 'social',
      inner: '<g transform="rotate(-32 40 44)">'
        + '<rect x="17" y="34" width="46" height="20" rx="10" fill="#f3d6c4" stroke="' + BOX_STROKE + '" stroke-width="2.2"/>'
        + '<rect x="31" y="35" width="18" height="18" rx="3" fill="#fbfaf8" stroke="' + BOX_STROKE + '" stroke-width="1.6"/>'
        + '<path d="M40 39 L40 49 M35 44 L45 44" stroke="#c9795b" stroke-width="2.8" stroke-linecap="round"/>'
        + '<circle cx="24" cy="41" r="1.3" fill="' + BOX_STROKE + '" opacity="0.45"/>'
        + '<circle cx="24" cy="47" r="1.3" fill="' + BOX_STROKE + '" opacity="0.45"/>'
        + '<circle cx="56" cy="41" r="1.3" fill="' + BOX_STROKE + '" opacity="0.45"/>'
        + '<circle cx="56" cy="47" r="1.3" fill="' + BOX_STROKE + '" opacity="0.45"/>'
        + '</g>'
    }
  };

  /* Jednotná šablona AAK kartičky: klidný pastelový podklad + zaoblené vektorové linie + horní barevný pásek */
  function buildAacCardSvg(templateKey, roleKey) {
    const tpl = AAC_TEMPLATES[templateKey];
    const resolvedRoleKey = (roleKey && AAC_ROLES[roleKey])
      ? roleKey
      : (tpl && tpl.defaultRole ? tpl.defaultRole : 'place');
    const role = AAC_ROLES[resolvedRoleKey] || AAC_ROLES.place;
    const inner = tpl
      ? tpl.inner
      : '<circle cx="40" cy="44" r="15" fill="' + role.stripColor + '" opacity="0.35" stroke="' + BOX_STROKE + '" stroke-width="2"/>';

    return '<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">'
      + '<rect x="4" y="4" width="72" height="72" rx="12" fill="' + role.bgTint + '" stroke="' + role.borderColor + '" stroke-width="2.4"/>'
      + '<path d="M6 16 C6 9 9 6 16 6 L64 6 C71 6 74 9 74 16 L74 16 L6 16 Z" fill="' + role.stripColor + '"/>'
      + '<g transform="translate(0, 4)" stroke-linecap="round" stroke-linejoin="round">' + inner + '</g>'
      + '</svg>';
  }

  /* 3 hotové odborné AAK balíčky připravené do Boxu balíčků */
  const AAC_PACKS = [
    {
      id: 'pack-aac-spatial',
      name: 'AAK: Předložky a prostor',
      category: 'Předložky',
      icon: '🧭',
      isAacPack: true,
      description: 'Výukové a komunikační AAK kartičky pro prostorové vztahy (Pod, Nad, Na, V, Za, Před, Vedle, Mezi, Do, Z…).',
      words: [
        { id: 'aac-sp-na', slovo: 'Na', aacRole: 'place', aacTemplate: 'na', klicova_slova: ['nahoře', 'položit', 'vrch'] },
        { id: 'aac-sp-pod', slovo: 'Pod', aacRole: 'place', aacTemplate: 'pod', klicova_slova: ['dole', 'vespod', 'spodek'] },
        { id: 'aac-sp-nad', slovo: 'Nad', aacRole: 'place', aacTemplate: 'nad', klicova_slova: ['výš', 'nahoře', 'vznášet'] },
        { id: 'aac-sp-v', slovo: 'V', aacRole: 'place', aacTemplate: 'v', klicova_slova: ['uvnitř', 'vevnitř', 'krabice'] },
        { id: 'aac-sp-za', slovo: 'Za', aacRole: 'place', aacTemplate: 'za', klicova_slova: ['vzadu', 'schovaný'] },
        { id: 'aac-sp-pred', slovo: 'Před', aacRole: 'place', aacTemplate: 'pred', klicova_slova: ['vpředu', 'přední'] },
        { id: 'aac-sp-vedle', slovo: 'Vedle', aacRole: 'place', aacTemplate: 'vedle', klicova_slova: ['u', 'blízko', 'strana'] },
        { id: 'aac-sp-mezi', slovo: 'Mezi', aacRole: 'place', aacTemplate: 'mezi', klicova_slova: ['uprostřed', 'střed'] },
        { id: 'aac-sp-do', slovo: 'Do', aacRole: 'place', aacTemplate: 'do', klicova_slova: ['dovnitř', 'vložit'] },
        { id: 'aac-sp-z', slovo: 'Z', aacRole: 'place', aacTemplate: 'z', klicova_slova: ['ven', 'vyndat', 'pryč'] },
        { id: 'aac-sp-nahoru', slovo: 'Nahoru', aacRole: 'place', aacTemplate: 'nahoru', klicova_slova: ['výš', 'šipka', 'stoupat'] },
        { id: 'aac-sp-dolu', slovo: 'Dolů', aacRole: 'place', aacTemplate: 'dolu', klicova_slova: ['níž', 'sestup', 'šipka'] }
      ].map((w) => ({ ...w, svg: buildAacCardSvg(w.aacTemplate, w.aacRole) }))
    },
    {
      id: 'pack-aac-opposites',
      name: 'AAK: Protiklady a vlastnosti',
      category: 'Protiklady',
      icon: '📏',
      isAacPack: true,
      description: 'Porovnávací komunikační kartičky (Velký, Malý, Plný, Prázdný, Otevřený, Zavřený, Stejný, Jiný, Rychlý, Pomalý).',
      words: [
        { id: 'aac-op-velky', slovo: 'Velký', aacRole: 'desc', aacTemplate: 'velky', klicova_slova: ['obrovský', 'hodně', 'velikost'] },
        { id: 'aac-op-maly', slovo: 'Malý', aacRole: 'desc', aacTemplate: 'maly', klicova_slova: ['drobný', 'málo', 'velikost'] },
        { id: 'aac-op-plny', slovo: 'Plný', aacRole: 'desc', aacTemplate: 'plny', klicova_slova: ['hodně', 'sklenice', 'celý'] },
        { id: 'aac-op-prazdny', slovo: 'Prázdný', aacRole: 'desc', aacTemplate: 'prazdny', klicova_slova: ['nic', 'došlo', 'sklenice'] },
        { id: 'aac-op-otevreny', slovo: 'Otevřený', aacRole: 'desc', aacTemplate: 'otevreny', klicova_slova: ['otevřít', 'dveře', 'vstup'] },
        { id: 'aac-op-zavreny', slovo: 'Zavřený', aacRole: 'desc', aacTemplate: 'zavreny', klicova_slova: ['zavřít', 'dveře', 'zamčeno'] },
        { id: 'aac-op-stejny', slovo: 'Stejný', aacRole: 'desc', aacTemplate: 'stejny', klicova_slova: ['shodný', 'pár', 'rovná se'] },
        { id: 'aac-op-jiny', slovo: 'Jiný', aacRole: 'desc', aacTemplate: 'jiny', klicova_slova: ['odlišný', 'různý', 'změna'] },
        { id: 'aac-op-rychly', slovo: 'Rychlý', aacRole: 'desc', aacTemplate: 'rychly', klicova_slova: ['rychle', 'spěch', 'běh'] },
        { id: 'aac-op-pomaly', slovo: 'Pomalý', aacRole: 'desc', aacTemplate: 'pomaly', klicova_slova: ['pomalu', 'klid', 'šnek'] }
      ].map((w) => ({ ...w, svg: buildAacCardSvg(w.aacTemplate, w.aacRole) }))
    },
    {
      id: 'pack-aac-comm',
      name: 'AAK: Komunikační a režimové kartičky',
      category: 'AAK komunikace',
      icon: '✋',
      isAacPack: true,
      description: 'Obrázkové AAK kartičky pro běžný denní režim a domluvu (Chci toto, Nechci, Pauza, Záchod, Umýt ruce, Ticho, Poslouchej…).',
      words: [
        { id: 'aac-cm-chci', slovo: 'Chci toto', aacRole: 'social', aacTemplate: 'chci', klicova_slova: ['chci', 'prosím', 'ukázat'] },
        { id: 'aac-cm-nechci', slovo: 'Nechci', aacRole: 'social', aacTemplate: 'nechci', klicova_slova: ['ne', 'odmítnutí', 'stop'] },
        { id: 'aac-cm-jeste', slovo: 'Ještě prosím', aacRole: 'social', aacTemplate: 'jeste', klicova_slova: ['ještě', 'více', 'znovu'] },
        { id: 'aac-cm-hotovo', slovo: 'Konec', aacRole: 'social', aacTemplate: 'hotovo', klicova_slova: ['hotovo', 'konec', 'dost'] },
        { id: 'aac-cm-pauza', slovo: 'Pauza', aacRole: 'social', aacTemplate: 'pauza', klicova_slova: ['odpočinek', 'klid', 'přestávka'] },
        { id: 'aac-cm-zachod', slovo: 'Záchod', aacRole: 'noun', aacTemplate: 'zachod', klicova_slova: ['wc', 'toaleta', 'čůrat'] },
        { id: 'aac-cm-boli', slovo: 'Bolí mě', aacRole: 'social', aacTemplate: 'boli', klicova_slova: ['bolest', 'au', 'náplast', 'hlava', 'bříško'] },
        { id: 'aac-cm-umyt', slovo: 'Umýt ruce', aacRole: 'action', aacTemplate: 'umyt', klicova_slova: ['voda', 'mýdlo', 'koupelna', 'hygiena'] },
        { id: 'aac-cm-ticho', slovo: 'Ticho', aacRole: 'social', aacTemplate: 'ticho', klicova_slova: ['tiše', 'hluk', 'klid', 'pšt'] },
        { id: 'aac-cm-poslouchej', slovo: 'Poslouchej', aacRole: 'action', aacTemplate: 'poslouchej', klicova_slova: ['ucho', 'slyšet', 'zvuk'] },
        { id: 'aac-cm-podivej', slovo: 'Podívej se', aacRole: 'action', aacTemplate: 'podivej', klicova_slova: ['oko', 'koukej', 'vidět'] }
      ].map((w) => ({ ...w, svg: buildAacCardSvg(w.aacTemplate, w.aacRole) }))
    }
  ];

  window.AAC_ROLES = AAC_ROLES;
  window.AAC_TEMPLATES = AAC_TEMPLATES;
  window.AAC_PACKS = AAC_PACKS;
  window.buildAacCardSvg = buildAacCardSvg;
})();
