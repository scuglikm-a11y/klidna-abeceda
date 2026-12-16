/* ==========================================================================
   DATA: 🧭 Průvodce první pomoci pro rodiče (15s Karty porozumění + A4 Babička)
   Oddělená česká textová data (připraveno na překlad SK / EN / DE).
   100 % lidský jazyk bez žargonu, bez strašení, s jasným disclaimerem.
   ========================================================================== */

(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'start',   icon: '🌱', label: 'Začínáme s komunikací' },
    { id: 'calm',    icon: '💛', label: 'Jak učit bez slz' },
    { id: 'routine', icon: '📅', label: 'Rituály, dny a změny' },
    { id: 'paper',   icon: '🏫', label: 'Papír, babička a školka' }
  ];

  // 12 krátkých 15s „Karet porozumění“: Situace → Přirovnání → 1klik akce v aplikaci
  const CARDS = [
    // --- 1. ZAČÍNÁME S KOMUNIKACÍ ---
    {
      id: 'start-less-is-more',
      category: 'start',
      icon: '🌱',
      title: 'Nezačínejte se 160 kartami najednou',
      situation: 'Máte pocit, že musíte hned vytisknout nebo nastavit celý svět kolem sebe.',
      why: 'Jako když se učíte cizí jazyk — začněte 3 až 6 věcmi, které dítě opravdu miluje (oblíbené pití, hračka, „Ještě“, „Stop“). Zbytek přidáte, až se chytne.',
      actionLabel: 'Otevřít AAK komunikátor',
      actionType: 'route',
      actionTarget: 'wordsAac'
    },
    {
      id: 'start-real-photos',
      category: 'start',
      icon: '🪜',
      title: '4 schůdky od fotky k piktogramu (Můstek)',
      situation: 'Dítě nereaguje na kreslený piktogram hrnku, ale svůj modrý hrnek pozná hned.',
      why: 'Kresba je pro mozek zkratka. Vyfoťte skutečnou věc v CardStudiu a postupujte po 4 schůdcích: 📸 Fotka → 📸+🎨 Můstek (malý symbol v rohu) → 🎨+📸 Obrácený můstek (velký symbol + fotka v rohu) → 🎨 čistý symbol.',
      actionLabel: 'Otevřít Žebřík mých fotek',
      actionType: 'parent-focus',
      actionTarget: 'parent-photo-ladder-card'
    },
    {
      id: 'start-photo-match',
      category: 'start',
      icon: '🔗',
      title: 'Hra „Fotka → Symbol“ a párování na papíře',
      situation: 'Dítě se pořád dívá jen na velkou fotku a malý piktogram v rohu ignoruje.',
      why: 'Samotné koukání někdy nestačí. Krátký bezchybový trénink „Fotka → Symbol“ (2–3 karty) nebo vytištěné párovací dvojice na stole pomůžou mozku aktivně spojit skutečnou věc s kresbou.',
      actionLabel: 'Vytisknout párovací dvojice A4',
      actionType: 'print',
      actionTarget: 'aac-pairs'
    },
    {
      id: 'start-motor-plan',
      category: 'start',
      icon: '🧭',
      title: 'Proč se jádrová slova nikdy nestěhují',
      situation: 'V AAK komunikátoru jsou slova „Já, Chci, Nechci, Ještě“ vždy na stejném místě.',
      why: 'Funguje to jako písmenka na klávesnici — prsty si pamatují polohu bez hledání očima. Když místo neměníme, dítě dokáže říct „Stop“ nebo „Chci“ i ve stresu.',
      actionLabel: 'Vytisknout Start balíček (6 karet)',
      actionType: 'print',
      actionTarget: 'aac-start'
    },

    // --- 2. JAK UČIT BEZ SLZ ---
    {
      id: 'calm-no-red-x',
      category: 'calm',
      icon: '💛',
      title: 'Proč v aplikaci nejsou červené křížky',
      situation: 'Dítě s PAS klepne vedle a čekáte, že ho aplikace „opraví“ bzučákem.',
      why: 'Hlasitá chyba a červený křížek dokážou citlivý mozek okamžitě zablokovat. Tady špatná volba jen tiše zesvětlá — dítě bez stresu zkusí druhou a zažije úspěch. V Matematice navíc vedou oko společné barvy (první číslo modře, přidání/ubrání jantarově, výsledek zeleně) napříč obrázky, dráhou i korálky — a pro pokročilejší je snadno vypnete v Nastavení.',
      actionLabel: 'Vyzkoušet klidnou Matematiku',
      actionType: 'route',
      actionTarget: 'math'
    },
    {
      id: 'calm-zero-temptation',
      category: 'calm',
      icon: '🧹',
      title: 'Když dítě všechno hned maže gumou',
      situation: 'Složí slovo a pak s radostí mačká gumu, dokud celé slovo nezmizí.',
      why: 'Barevná guma s okamžitým efektem láká jako hračka. Proto je ve výchozím nastavení schovaná a mazat může jen rodič nahoře — až dítě dozraje, jedním klikem ji zapnete.',
      actionLabel: 'Nastavit gumu ve Skládání slov',
      actionType: 'parent-focus',
      actionTarget: 'seg-sentences-eraser'
    },
    {
      id: 'calm-fading-cue',
      category: 'calm',
      icon: '🧲',
      title: 'Kousek na konci tahu táhne prst do cíle',
      situation: 'Dítě přestane obtahovat v půlce písmene nebo nedotáhne příčku u A.',
      why: 'Mozek má přirozenou potřebu dokončit rozdělaný tvar (jako zapnout poslední knoflík). Proto ukazujeme drobnou kotvu v cíli — a jakmile ji nepotřebuje, snadno ji vypnete.',
      actionLabel: 'Přepínač cílové kotvy',
      actionType: 'parent-focus',
      actionTarget: 'seg-end-goal-cue'
    },
    {
      id: 'calm-field-size',
      category: 'calm',
      icon: '🎯',
      title: 'Proč začínat jen ze 2 možností (ne hned ze 4)',
      situation: 'Čtyři karty odpovědí v matematice nebo v kalendáři jsou na dítě moc — jen bezcílně ťuká.',
      why: 'Snížení na 2 možnosti funguje jako užší jízdní pruh — oči nejsou zahlcené a dítě zažije rychlý úspěch. Až si bude jisté, v Nastavení nebo přímo v Úkolníku přidejte 3. a 4. kartu.',
      actionLabel: 'Nastavit počet možností (2 / 3 / 4)',
      actionType: 'parent-focus',
      actionTarget: 'seg-math-choices'
    },
    {
      id: 'calm-gentle-nudge',
      category: 'calm',
      icon: '🔔',
      title: 'Když dítě odbíhá — klidný návrat místo napomínání',
      situation: 'Musíte dítě pořád dokola vracet k úkolu a po páté už zníte unaveně nebo přísně.',
      why: 'Neutrální hlas tabletu bez emocí připomene po 30–60 s ticha jen 1 malý krok a slíbenou odměnu. Zazní max. 2× a pak ztichne — respektuje čas na přemýšlení i potřebu pauzy.',
      actionLabel: 'Zapnout Klidný návrat k úkolu',
      actionType: 'parent-focus',
      actionTarget: 'seg-nudge-delay'
    },

    // --- 3. RITUÁLY, DNY A ZMĚNY ---
    {
      id: 'routine-hourglass',
      category: 'routine',
      icon: '⭐',
      title: 'Přesýpací hvězdičky: jasný začátek a konec',
      situation: 'Dítě protestuje, protože netuší, jak dlouho ještě bude muset pracovat.',
      why: '„Ještě chvíli“ je pro mozek s PAS nekonečno. Tři prázdné hvězdičky nahoře fungují jako přesýpací hodiny — dítě přesně vidí, kdy úkol skončí a co přijde potom.',
      actionLabel: 'Nastavit Denní plán úkolů',
      actionType: 'parent-focus',
      actionTarget: 'parent-mission-card'
    },
    {
      id: 'routine-first-then',
      category: 'routine',
      icon: '🏆',
      title: 'Pravidlo „Nejdřív úkol, potom odměna“',
      situation: 'Přechod z hraní k učení končí slzami nebo útěkem od stolu.',
      why: 'Když dítě předem vidí 2 malé vagónky a na konci fotku své oblíbené aktivity („Potom: Lego“), nejde do neznáma. Plán zamkne obrazovku a po splnění sám ukáže odměnu.',
      actionLabel: 'Vytisknout Denní plán na papír',
      actionType: 'print',
      actionTarget: 'schedule-mission'
    },
    {
      id: 'routine-calendar',
      category: 'routine',
      icon: '📅',
      title: 'Ranní rituál „Dnes je…“ snižuje úzkost',
      situation: 'Dítě se pořád dokola ptá, jestli se jde do školky, nebo kdy bude sobota.',
      why: 'Stálá barva každého dne (a vlastní fotka toho, co se v ten den děje — třeba babička v neděli) dává týdnu pevnou mapu. Stejný pruh si vytisknete i na lednici.',
      actionLabel: 'Vytisknout týdenní pás na lednici',
      actionType: 'print',
      actionTarget: 'schedule-week'
    },

    // --- 4. PAPÍR, BABIČKA A ŠKOLKA ---
    {
      id: 'paper-glass-to-pencil',
      category: 'paper',
      icon: '✏️',
      title: 'Z tabletu na papír bez zmatku',
      situation: 'Na tabletu už písmenko obtáhne krásně, ale s tužkou na papíře se ztrácí.',
      why: 'Náš tisk písmenek používá úplně stejný tvar i startovní tečku jako na displeji. Ruka přenáší přesně ten pohyb, který už zná, jen vymění prst za pastelku.',
      actionLabel: 'Vytisknout pracovní list písmenka',
      actionType: 'print',
      actionTarget: 'letter-sheet'
    },
    {
      id: 'paper-laminate-hack',
      category: 'paper',
      icon: '✂️',
      title: 'Jak si ušetřit noční laminování',
      situation: 'Tisknutí, stříhání, laminování a lepení suchého zipu zabere celý večer.',
      why: 'Nemusíte být perfektní. Na rychlý test stačí obyčejný papír přelepený širokou průhlednou páskou nebo euroobal. Do tvrdé laminace dejte až těch 6–12 karet, které se osvědčí.',
      actionLabel: 'Otevřít tisk AAK kartiček',
      actionType: 'print',
      actionTarget: 'aac-start'
    },
    {
      id: 'calm-tablet-pinning',
      category: 'calm',
      icon: '📌',
      title: 'Jak zamknout tablet jen do této aplikace (15 s)',
      situation: 'Dítě během učení sjede z obrazovky a vyskočí do YouTube nebo her, takže musíte pořád hlídat displej.',
      why: 'Android má vestavěné „Připnutí aplikace“ (Nastavení → Zabezpečení → Připnutí aplikací → v Přehledu otevřených oken klepněte na ikonu aplikace → Připnout). Na iPadu stejně funguje „Asistovaný přístup“ (Nastavení → Zpřístupnění → trojklik bočního tlačítka). Během našeho Denního úkolníku má dítě i tak pořád dostupné klidné tlačítko „✋ Pauza“.',
      actionLabel: 'Otevřít 🧭 Denní úkolník',
      actionType: 'route',
      actionTarget: 'planner'
    },
    {
      id: 'paper-grandma-school',
      category: 'paper',
      icon: '👵',
      title: 'Když musíte pořád vysvětlovat okolí',
      situation: 'Babička říká „přece umí mluvit, proč ty kartičky?“ nebo ve školce nevědí, jak reagovat.',
      why: 'Kartičky řeč nebrzdí — naopak snižují stres a řeči pomáhají. Připravili jsme klidný 1 list A4 bez odborných slov, který můžete bez dlouhého vysvětlování předat do ruky.',
      actionLabel: 'Vytisknout 1 list pro babičku / školku',
      actionType: 'print',
      actionTarget: 'grandma'
    }
  ];

  // Tiché 1věté 💡 vysvětlivky pro klíčové přepínače v Rodičovské zóně (lze hromadně vypnout)
  const SETTING_HINTS = {
    endGoalCue: '💡 Proč: Malý barevný cíl na konci tahu pomáhá mozku dotáhnout písmenko do konce; časem ho můžete ubrat (Fading).',
    aacDisplayMode: '💡 Proč: Postupné ubírání opory (Fading) — od reálné fotky přes Můstek (fotka + piktogram) až k obecnému obrázku.',
    childEraser: '💡 Proč: Skrytá guma brání bezcílnému mazání právě složeného slova (princip Zero Temptation).',
    mathDots: '💡 Proč: Pomocné tečky u čísel jsou opěrná kolečka — až dítě počítá z hlavy, jedním klikem je vypnete.',
    calBanner: '💡 Proč: Ranní orientace „Dnes je…“ dává dítěti předvídatelnost, bez přidání další rušivé karty na plochu.'
  };

  // Obsah pro 1stránkový A4 tahák „Pro babičku / školku / asistenta“
  const GRANDMA_SHEET = {
    badge: '1 STRÁNKA PRO KLIDNÉ POROZUMĚNÍ',
    titleDefault: 'Jak mluvit a být v klidu s naším dítětem',
    titleWithName: (name) => `Jak mluvit a být v klidu s ${name}`,
    subtitle: 'Krátký praktický tahák od rodičů — 6 jednoduchých zásad, které nám doma opravdu fungují.',
    rules: [
      {
        num: '1',
        title: 'Obrázky a tablet mluvení nebrzdí — naopak pomáhají',
        text: 'Komunikační kartičky jsou jako berlička nebo překladač. Když dítě ví, že se domluví bez pláče, klesá stres a otevírá se prostor pro skutečná slova.'
      },
      {
        num: '2',
        title: 'Méně slov, klidný hlas a chvilka ticha (5–10 sekund)',
        text: 'Místo dlouhého vysvětlování použijte krátkou jasnou větu („Obujeme boty“). Pak počkejte několik vteřin bez opakování — mozek potřebuje čas větu zpracovat.'
      },
      {
        num: '3',
        title: 'Nejdřív co teď, potom co bude za chvíli',
        text: 'Náhlé ukončení hry bývá nejtěžší. Pomáhá jednoduché „Nejdřív uklidíme kostky, potom bude svačina“ — ideálně ukázané na dvou obrázcích nebo na prstech.'
      },
      {
        num: '4',
        title: 'Chybu netrestáme — tiše ukážeme správnou cestu',
        text: 'Ostré „Ne! Špatně!“ dítě často zablokuje nebo rozpláče. Mnohem lépe funguje klidné ukázání správné možnosti a krátká pochvala za každý malý pokus.'
      },
      {
        num: '5',
        title: 'Respektujte kartičku „Stop“ nebo „Pauza“',
        text: 'Když je v místnosti moc hluku, světla nebo lidí, může přijít přetížení. Krátká klidná pauza stranou není „zlobení“, ale záchranná brzda, která předejde křiku.'
      },
      {
        num: '6',
        title: 'Děkujeme za vaši trpělivost a laskavost',
        text: 'Nikdo nemusí být dokonalý. Stačí klidná přítomnost, předvídatelnost a stejná slova, která používáme doma. Když si nevíte rady, klidně se nás kdykoli zeptejte.'
      }
    ],
    notesTitle: 'Co má dítě rádo / co pomáhá při přetížení (pro dopsání tužkou):',
    footerDisclaimer: 'Domácí informační list vytvořený offline v aplikaci Klidná slova a abeceda v2. Nenahrazuje doporučení klinického logopeda, psychologa ani SPC.'
  };

  const DISCLAIMER = 'Tato sekce slouží jako klidná praktická podpora pro každodenní život doma. Nenahrazuje odbornou diagnostiku ani péči klinického logopeda, psychologa či speciálně pedagogického centra (SPC).';

  global.PARENT_GUIDE_DATA = {
    CATEGORIES,
    CARDS,
    SETTING_HINTS,
    GRANDMA_SHEET,
    DISCLAIMER
  };
})(window);
