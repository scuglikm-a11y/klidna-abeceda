/* ==========================================================================
   DATA: 📅 Čas, dny v týdnu, 4 roční období a 12 měsíců (100 % autorské SVG)
   - Sdílený datový blok pro:
     1) 📅 Ranní kalendář & 3úrovňové procvičování (calendar.js)
     2) 🖼 AAK komunikátor (8. složka „📅 Čas“)
     3) 🧩 Skládání slov a vět (kouzelný slovník 26 časových slov)
     4) 🖨 A4 Tisk týdenního TEACCH rozvrhu na lednici (Etapa 5)
   ========================================================================== */

(function (global) {
  'use strict';

  function wrapSvg(body) {
    return `<svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">${body}</svg>`;
  }

  function makeDayBadgeSvg(num, shortTxt, bg, border, isWeekend) {
    const iconPart = isWeekend
      ? `<path d="M26 57 L40 46 L54 57 L54 66 L26 66 Z" fill="#ffffff" stroke="#2c3e44" stroke-width="2" stroke-linejoin="round"/><rect x="36" y="57" width="8" height="9" rx="1.5" fill="${border}"/>`
      : `<circle cx="40" cy="57" r="7" fill="#ffffff" opacity="0.82" stroke="${border}" stroke-width="1.8"/><text x="40" y="61" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#2c3e44">${num}</text>`;

    return wrapSvg(
      `<rect x="8" y="10" width="64" height="62" rx="14" fill="${bg}" stroke="${border}" stroke-width="2.4"/>`
      + `<path d="M10 24 C10 14 14 12 22 12 L58 12 C66 12 70 14 70 24 L70 26 L10 26 Z" fill="${border}"/>`
      + `<circle cx="24" cy="12" r="3.2" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.6"/>`
      + `<circle cx="56" cy="12" r="3.2" fill="#fbfaf8" stroke="#2c3e44" stroke-width="1.6"/>`
      + `<text x="40" y="44" text-anchor="middle" font-family="system-ui,sans-serif" font-size="19" font-weight="800" fill="#2c3e44">${shortTxt}</text>`
      + iconPart
    );
  }

  /* 7 dnů v týdnu (české pořadí 0 = Pondělí .. 6 = Neděle, stálé klidné barvy) */
  const DAYS_OF_WEEK = [
    {
      idx: 0, id: 'day-po', short: 'Po', name: 'Pondělí',
      pastVerb: 'bylo', isWeekend: false,
      color: '#dceaf2', border: '#6d98b5',
      spokenHint: 'Pondělí. Začíná nový týden.',
      svg: makeDayBadgeSvg(1, 'PO', '#e7f2f8', '#6d98b5', false)
    },
    {
      idx: 1, id: 'day-ut', short: 'Út', name: 'Úterý',
      pastVerb: 'bylo', isWeekend: false,
      color: '#e5f1e3', border: '#769f74',
      spokenHint: 'Úterý. Druhý den v týdnu.',
      svg: makeDayBadgeSvg(2, 'ÚT', '#eef6ec', '#769f74', false)
    },
    {
      idx: 2, id: 'day-st', short: 'St', name: 'Středa',
      pastVerb: 'byla', isWeekend: false,
      color: '#f7efd7', border: '#c9a653',
      spokenHint: 'Středa. Jsme v půlce týdne.',
      svg: makeDayBadgeSvg(3, 'ST', '#faf4e2', '#c9a653', false)
    },
    {
      idx: 3, id: 'day-ct', short: 'Čt', name: 'Čtvrtek',
      pastVerb: 'byl', isWeekend: false,
      color: '#f7e9dc', border: '#c98e5b',
      spokenHint: 'Čtvrtek. Zítra už bude pátek.',
      svg: makeDayBadgeSvg(4, 'ČT', '#fbf1e7', '#c98e5b', false)
    },
    {
      idx: 4, id: 'day-pa', short: 'Pá', name: 'Pátek',
      pastVerb: 'byl', isWeekend: false,
      color: '#eee7f6', border: '#9580b0',
      spokenHint: 'Pátek. Zítra začíná víkend.',
      svg: makeDayBadgeSvg(5, 'PÁ', '#f4effa', '#9580b0', false)
    },
    {
      idx: 5, id: 'day-so', short: 'So', name: 'Sobota',
      pastVerb: 'byla', isWeekend: true,
      color: '#f7e5df', border: '#c9886b',
      spokenHint: 'Sobota. Víkend, jsme doma.',
      svg: makeDayBadgeSvg(6, 'SO', '#fbf0ec', '#c9886b', true)
    },
    {
      idx: 6, id: 'day-ne', short: 'Ne', name: 'Neděle',
      pastVerb: 'byla', isWeekend: true,
      color: '#f5e2e6', border: '#bf7c8c',
      spokenHint: 'Neděle. Klidný víkendový den doma.',
      svg: makeDayBadgeSvg(7, 'NE', '#faf0f2', '#bf7c8c', true)
    }
  ];

  /* 3 základní časové pojmy pro AAK a orientaci */
  const TIME_RELATIONS = [
    {
      id: 'time-vcera',
      slovo: 'Včera',
      aacRole: 'place',
      svg: wrapSvg(
        '<rect x="8" y="14" width="64" height="52" rx="14" fill="#eef4f7" stroke="#6d98b5" stroke-width="2.3"/>'
        + '<path d="M52 40 L26 40 M35 30 L24 40 L35 50" fill="none" stroke="#3c5a6e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
      )
    },
    {
      id: 'time-dnes',
      slovo: 'Dnes',
      aacRole: 'place',
      svg: wrapSvg(
        '<rect x="8" y="14" width="64" height="52" rx="14" fill="#faf4e2" stroke="#c9a653" stroke-width="2.3"/>'
        + '<polygon points="40,21 45,34 59,35 48,44 51,57 40,50 29,57 32,44 21,35 35,34" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.1" stroke-linejoin="round"/>'
      )
    },
    {
      id: 'time-zitra',
      slovo: 'Zítra',
      aacRole: 'place',
      svg: wrapSvg(
        '<rect x="8" y="14" width="64" height="52" rx="14" fill="#eef6ec" stroke="#769f74" stroke-width="2.3"/>'
        + '<path d="M28 40 L54 40 M45 30 L56 40 L45 50" fill="none" stroke="#4f7c58" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
      )
    }
  ];

  /* 4 roční období (100 % původní Haven SVG) */
  const SEASONS = [
    {
      id: 'jaro',
      name: 'Jaro',
      icon: '🌸',
      bg: '#eef6ec',
      border: '#769f74',
      spokenHint: 'Jaro. Kvetou květiny a svítí sluníčko.',
      monthIndices: [2, 3, 4], // březen, duben, květen
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#eef6ec" stroke="#769f74" stroke-width="2.3"/>'
        + '<line x1="40" y1="42" x2="40" y2="66" stroke="#5c845a" stroke-width="3.6" stroke-linecap="round"/>'
        + '<ellipse cx="32" cy="56" rx="7" ry="4" transform="rotate(-24 32 56)" fill="#9bc29b" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<circle cx="40" cy="24" r="7.5" fill="#f0c8cf" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="51" cy="32" r="7.5" fill="#f0c8cf" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="47" cy="44" r="7.5" fill="#f0c8cf" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="33" cy="44" r="7.5" fill="#f0c8cf" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="29" cy="32" r="7.5" fill="#f0c8cf" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="40" cy="34" r="6.5" fill="#f4df9e" stroke="#2c3e44" stroke-width="1.9"/>'
      )
    },
    {
      id: 'leto',
      name: 'Léto',
      icon: '☀️',
      bg: '#faf4e2',
      border: '#d9a441',
      spokenHint: 'Léto. Je teplo, svítí sluníčko a koupeme se.',
      monthIndices: [5, 6, 7], // červen, červenec, srpen
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#faf4e2" stroke="#d9a441" stroke-width="2.3"/>'
        + '<circle cx="40" cy="40" r="15" fill="#f4df9e" stroke="#2c3e44" stroke-width="2.2"/>'
        + '<path d="M40 13 L40 20 M40 60 L40 67 M13 40 L20 40 M60 40 L67 40 M21 21 L26 26 M54 54 L59 59 M59 21 L54 26 M26 54 L21 59" stroke="#d9a441" stroke-width="3.4" stroke-linecap="round"/>'
      )
    },
    {
      id: 'podzim',
      name: 'Podzim',
      icon: '🍂',
      bg: '#fbf1e7',
      border: '#c9885b',
      spokenHint: 'Podzim. Padá barevné listí a pouštíme draka.',
      monthIndices: [8, 9, 10], // září, říjen, listopad
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#fbf1e7" stroke="#c9885b" stroke-width="2.3"/>'
        + '<path d="M40 16 C56 26 60 46 40 58 C20 46 24 26 40 16 Z" fill="#e6a66e" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<line x1="40" y1="22" x2="40" y2="66" stroke="#6d4b34" stroke-width="2.8" stroke-linecap="round"/>'
        + '<path d="M40 36 L49 31 M40 45 L31 40 M40 50 L48 46" stroke="#6d4b34" stroke-width="2" stroke-linecap="round"/>'
      )
    },
    {
      id: 'zima',
      name: 'Zima',
      icon: '❄️',
      bg: '#eaf3f9',
      border: '#6d98b5',
      spokenHint: 'Zima. Padá sníh a nosíme teplou čepici.',
      monthIndices: [11, 0, 1], // prosinec, leden, únor
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#eaf3f9" stroke="#6d98b5" stroke-width="2.3"/>'
        + '<path d="M40 16 L40 64 M18 40 L62 40 M24 24 L56 56 M56 24 L24 56" stroke="#4d82a3" stroke-width="3.2" stroke-linecap="round"/>'
        + '<circle cx="40" cy="40" r="6" fill="#fbfaf8" stroke="#4d82a3" stroke-width="2.4"/>'
      )
    }
  ];

  /* 8 sezónních piktogramů pro Úroveň 2 procvičování („Do kterého období to patří?“) */
  const SEASON_CLUES = [
    {
      id: 'clue-tulipan',
      label: 'Rozkvetlá kytička',
      seasonId: 'jaro',
      svg: SEASONS[0].svg
    },
    {
      id: 'clue-duha',
      label: 'Jarní duha a déšť',
      seasonId: 'jaro',
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#f3f8fc" stroke="#6d98b5" stroke-width="2.1"/>'
        + '<path d="M16 54 A24 24 0 0 1 64 54" fill="none" stroke="#e4a296" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M22 54 A18 18 0 0 1 58 54" fill="none" stroke="#f4df9e" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M28 54 A12 12 0 0 1 52 54" fill="none" stroke="#9bc29b" stroke-width="5" stroke-linecap="round"/>'
        + '<circle cx="26" cy="24" r="2.6" fill="#6d98b5"/><circle cx="40" cy="20" r="2.6" fill="#6d98b5"/><circle cx="54" cy="24" r="2.6" fill="#6d98b5"/>'
      )
    },
    {
      id: 'clue-zmrzlina',
      label: 'Zmrzlina',
      seasonId: 'leto',
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#faf4e2" stroke="#d9a441" stroke-width="2.1"/>'
        + '<polygon points="29,40 51,40 40,66" fill="#e2be8a" stroke="#2c3e44" stroke-width="2.1" stroke-linejoin="round"/>'
        + '<circle cx="34" cy="35" r="9" fill="#f0c8cf" stroke="#2c3e44" stroke-width="2"/>'
        + '<circle cx="46" cy="35" r="9" fill="#f6e7be" stroke="#2c3e44" stroke-width="2"/>'
        + '<circle cx="40" cy="25" r="9" fill="#cfe2cf" stroke="#2c3e44" stroke-width="2"/>'
      )
    },
    {
      id: 'clue-slunce',
      label: 'Horké sluníčko',
      seasonId: 'leto',
      svg: SEASONS[1].svg
    },
    {
      id: 'clue-drak',
      label: 'Pouštění draka',
      seasonId: 'podzim',
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#fbf1e7" stroke="#c9885b" stroke-width="2.1"/>'
        + '<polygon points="40,14 57,33 40,52 23,33" fill="#e6a66e" stroke="#2c3e44" stroke-width="2.2" stroke-linejoin="round"/>'
        + '<line x1="40" y1="14" x2="40" y2="52" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<line x1="23" y1="33" x2="57" y2="33" stroke="#2c3e44" stroke-width="1.8"/>'
        + '<path d="M40 52 Q46 58 38 64 Q33 67 42 70" fill="none" stroke="#c9795b" stroke-width="2.4" stroke-linecap="round"/>'
      )
    },
    {
      id: 'clue-listi',
      label: 'Barevné listí',
      seasonId: 'podzim',
      svg: SEASONS[2].svg
    },
    {
      id: 'clue-snehulak',
      label: 'Sněhulák',
      seasonId: 'zima',
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#eaf3f9" stroke="#6d98b5" stroke-width="2.1"/>'
        + '<circle cx="40" cy="54" r="14" fill="#ffffff" stroke="#2c3e44" stroke-width="2.1"/>'
        + '<circle cx="40" cy="34" r="10" fill="#ffffff" stroke="#2c3e44" stroke-width="2.1"/>'
        + '<rect x="31" y="18" width="18" height="7" rx="2" fill="#5a8ea8" stroke="#2c3e44" stroke-width="1.9"/>'
        + '<circle cx="37" cy="32" r="1.6" fill="#2c3e44"/><circle cx="43" cy="32" r="1.6" fill="#2c3e44"/>'
        + '<polygon points="40,35 48,37 40,38" fill="#e09052"/>'
      )
    },
    {
      id: 'clue-cepice',
      label: 'Zimní čepice',
      seasonId: 'zima',
      svg: wrapSvg(
        '<rect x="6" y="6" width="68" height="68" rx="16" fill="#eaf3f9" stroke="#6d98b5" stroke-width="2.1"/>'
        + '<circle cx="40" cy="20" r="6" fill="#f4df9e" stroke="#2c3e44" stroke-width="2"/>'
        + '<path d="M18 52 C18 32 62 32 62 52 Z" fill="#7ba6c4" stroke="#2c3e44" stroke-width="2.2"/>'
        + '<rect x="15" y="48" width="50" height="12" rx="6" fill="#f3ebd3" stroke="#2c3e44" stroke-width="2.2"/>'
      )
    }
  ];

  /* 12 českých měsíců (0 = Leden .. 11 = Prosinec) s vazbou na roční období */
  const MONTHS = [
    { idx: 0,  name: 'Leden',    seasonId: 'zima' },
    { idx: 1,  name: 'Únor',     seasonId: 'zima' },
    { idx: 2,  name: 'Březen',   seasonId: 'jaro' },
    { idx: 3,  name: 'Duben',    seasonId: 'jaro' },
    { idx: 4,  name: 'Květen',   seasonId: 'jaro' },
    { idx: 5,  name: 'Červen',   seasonId: 'leto' },
    { idx: 6,  name: 'Červenec', seasonId: 'leto' },
    { idx: 7,  name: 'Srpen',    seasonId: 'leto' },
    { idx: 8,  name: 'Září',     seasonId: 'podzim' },
    { idx: 9,  name: 'Říjen',    seasonId: 'podzim' },
    { idx: 10, name: 'Listopad', seasonId: 'podzim' },
    { idx: 11, name: 'Prosinec', seasonId: 'zima' }
  ];

  function getSeasonById(id) {
    return SEASONS.find((s) => s.id === id) || SEASONS[0];
  }

  function getTodayInfo(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const dayIdx = (d.getDay() + 6) % 7; // 0 = Pondělí .. 6 = Neděle
    const yesterdayIdx = (dayIdx + 6) % 7;
    const tomorrowIdx = (dayIdx + 1) % 7;
    const monthIdx = d.getMonth(); // 0..11
    const month = MONTHS[monthIdx] || MONTHS[0];
    const season = getSeasonById(month.seasonId);
    const day = DAYS_OF_WEEK[dayIdx] || DAYS_OF_WEEK[0];
    const yesterday = DAYS_OF_WEEK[yesterdayIdx];
    const tomorrow = DAYS_OF_WEEK[tomorrowIdx];

    return {
      dayNum: d.getDate(),
      year: d.getFullYear(),
      dayIdx,
      day,
      yesterday,
      tomorrow,
      monthIdx,
      month,
      season,
      morningSentence: `Dnes je ${day.name.toLowerCase()}. Včera ${yesterday.pastVerb} ${yesterday.name.toLowerCase()}, zítra bude ${tomorrow.name.toLowerCase()}. Je ${season.name.toLowerCase()}.`
    };
  }

  global.CALENDAR_DATA = {
    DAYS_OF_WEEK,
    TIME_RELATIONS,
    SEASONS,
    SEASON_CLUES,
    MONTHS,
    getSeasonById,
    getTodayInfo
  };
})(window);
