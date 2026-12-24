/* ==========================================================================
   MODUL: Dětský rozcestník (4 velké klidné karty pro tablet)
   ========================================================================== */

(function (global) {
  'use strict';

  const CARDS = [
    {
      id: 'tracing',
      route: 'tracing',
      titleKey: 'modTracingTitle',
      descKey: 'modTracingDesc',
      badge: '42 písmen · 0–9'
    },
    {
      id: 'sentences',
      route: 'sentences',
      titleKey: 'modSentencesTitle',
      descKey: 'modSentencesDesc',
      badge: 'Věty · Magnet'
    },
    {
      id: 'math',
      route: 'math',
      titleKey: 'modMathTitle',
      descKey: 'modMathDesc',
      badge: 'Obrázky · Korálky · Dráha'
    },
    {
      id: 'colorsShapes',
      route: 'colorsShapes',
      titleKey: 'modColorsShapesTitle',
      descKey: 'modColorsShapesDesc',
      badge: 'Objevuj · Najdi · Obtáhni'
    },
    {
      id: 'calendar',
      route: 'calendar',
      titleKey: 'modCalendarTitle',
      descKey: 'modCalendarDesc',
      badge: 'Ráno · Týden · Rok'
    },
    {
      id: 'wordsAac',
      route: 'wordsAac',
      titleKey: 'modWordsTitle',
      descKey: 'modWordsDesc',
      badge: 'Kartičky AAK · Fotky'
    }
  ];

  const CARDS_BY_ID = Object.create(null);
  CARDS.forEach((c) => { CARDS_BY_ID[c.id] = c; });

  function getOrderedCards(st) {
    const rawOrder = st && Array.isArray(st.moduleOrder) ? st.moduleOrder : null;
    const order = (global.KlidnaStorage && typeof global.KlidnaStorage.sanitizeModuleOrder === 'function')
      ? global.KlidnaStorage.sanitizeModuleOrder(rawOrder)
      : CARDS.map((c) => c.id);
    return order.map((id) => CARDS_BY_ID[id]).filter(Boolean);
  }

  function render() {
    const grid = document.getElementById('home-cards-grid');
    const greetingEl = document.getElementById('home-greeting');
    const st = global.KlidnaStorage.getState();
    const { t, escapeHtml } = global.KlidnaI18n;

    if (greetingEl) {
      greetingEl.textContent = st.childName
        ? `Ahoj, ${st.childName}! Co budeme dnes dělat?`
        : 'Co budeme dnes dělat?';
    }

    const bannerEl = document.getElementById('home-morning-banner');
    if (bannerEl) {
      const showCal = !(st.calendar && st.calendar.showHomeBanner === false) && Boolean(global.CALENDAR_DATA);
      bannerEl.classList.toggle('hidden', !showCal);
      if (showCal) {
        const info = global.CALENDAR_DATA.getTodayInfo();
        const mp = global.KlidnaMissionPlan;
        const steps = (st.mission && Array.isArray(st.mission.steps)) ? st.mission.steps : [];
        let planHtml = '';
        if (mp && steps.length > 0 && typeof mp.formatStepShort === 'function') {
          const rewardMeta = typeof mp.getRewardMeta === 'function'
            ? mp.getRewardMeta(st.mission.rewardId, st.mission.rewardLabel)
            : { displayLabel: 'Odměna' };
          const chips = steps.map((s, idx) => (
            `<span class="home-morning-wagon-chip">${idx + 1}. ${escapeHtml(mp.formatStepShort(s))}</span>`
          ));
          const trophyIco = (global.KlidnaIcons && typeof global.KlidnaIcons.svg === 'function')
            ? global.KlidnaIcons.svg('trophy')
            : '';
          chips.push(`<span class="home-morning-wagon-chip is-reward">${trophyIco}${escapeHtml(rewardMeta.displayLabel)}</span>`);
          planHtml = `
            <div class="home-morning-plan" aria-label="Dnešní připravený plán úkolů">
              <div class="home-morning-wagons">${chips.join('<span class="home-morning-wagon-arr" aria-hidden="true">→</span>')}</div>
              <button type="button" class="btn btn-sm btn-primary" data-start-morning-plan="1">▶ Začít plán</button>
            </div>
          `;
        }
        const speakerIco = (global.KlidnaIcons && typeof global.KlidnaIcons.svg === 'function')
          ? global.KlidnaIcons.svg('speaker')
          : '';
        const playIco = (global.KlidnaIcons && typeof global.KlidnaIcons.svg === 'function')
          ? global.KlidnaIcons.svg('play')
          : '▶';
        const plannerIco = (global.KlidnaIcons && typeof global.KlidnaIcons.svg === 'function')
          ? global.KlidnaIcons.svg('planner')
          : '';
        if (planHtml) {
          planHtml = planHtml.replace('▶ Začít plán', `${playIco}<span class="ui-btn-lbl">Začít plán</span>`);
        }
        bannerEl.innerHTML = `
          <button type="button" class="home-morning-open" data-open-calendar="1">
            <span class="home-morning-badge" style="background:${info.day.color};border-color:${info.day.border};">${plannerIco}<span>${escapeHtml(info.day.name)}</span></span>
            <span class="home-morning-meta">
              <strong>Dnes je ${escapeHtml(info.day.name.toLowerCase())}</strong>
              <span>${escapeHtml(info.season.name)} · ${info.day.isWeekend ? 'Víkend' : 'Týden'}</span>
            </span>
          </button>
          ${planHtml}
          <div class="home-morning-actions">
            <button type="button" class="btn btn-sm btn-sage" data-speak-morning="1" title="Přečíst dnešní den" aria-label="Přečíst dnešní den">${speakerIco}</button>
            ${planHtml ? '' : `<button type="button" class="btn btn-sm btn-primary" data-open-calendar="1"><span class="ui-btn-lbl">Otevřít</span>${playIco}</button>`}
          </div>
        `;
      }
    }

    if (!grid) return;
    const ordered = getOrderedCards(st);
    const visible = ordered.filter((c) => st.visibleModules[c.id] !== false);
    const list = visible.length > 0 ? visible : [ordered[0] || CARDS[0]];
    grid.dataset.cardCount = String(list.length);
    grid.classList.toggle('is-six-grid', list.length >= 5);

    grid.innerHTML = list.map((card) => {
      const iconMarkup = (global.KlidnaIcons && typeof global.KlidnaIcons.tileSvg === 'function')
        ? global.KlidnaIcons.tileSvg(card.id)
        : '';
      return `
        <button type="button" class="home-card" data-open-route="${escapeHtml(card.route)}" data-module-id="${escapeHtml(card.id)}">
          <span class="home-card-icon" aria-hidden="true">${iconMarkup}</span>
          <span class="home-card-title">${escapeHtml(t(card.titleKey))}</span>
          <span class="home-card-desc">${escapeHtml(t(card.descKey))}</span>
          <span class="home-card-badge">${escapeHtml(card.badge)}</span>
        </button>
      `;
    }).join('');
  }

  function init() {
    const grid = document.getElementById('home-cards-grid');
    if (grid) {
      grid.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-open-route]') : null;
        if (!btn) return;
        global.KlidnaAudio.playSoftTap();
        global.KlidnaRouter.navigate(btn.dataset.openRoute);
      });
    }

    const bannerEl = document.getElementById('home-morning-banner');
    if (bannerEl) {
      bannerEl.addEventListener('click', (ev) => {
        const startPlanBtn = ev.target && ev.target.closest ? ev.target.closest('[data-start-morning-plan]') : null;
        if (startPlanBtn) {
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          if (global.KlidnaMissionPlan && typeof global.KlidnaMissionPlan.startPlan === 'function') {
            global.KlidnaMissionPlan.startPlan();
          }
          return;
        }
        const speakBtn = ev.target && ev.target.closest ? ev.target.closest('[data-speak-morning]') : null;
        if (speakBtn) {
          if (global.CALENDAR_DATA && global.KlidnaAudio) {
            global.KlidnaAudio.speak(global.CALENDAR_DATA.getTodayInfo().morningSentence, { kind: 'sentence' });
          }
          return;
        }
        const openBtn = ev.target && ev.target.closest ? ev.target.closest('[data-open-calendar]') : null;
        if (openBtn) {
          global.KlidnaAudio.playSoftTap();
          global.KlidnaRouter.navigate('calendar');
        }
      });
    }

    global.KlidnaRouter.register('home', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) homeBtn.classList.add('hidden');
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'sun', global.KlidnaI18n.t('appTitle'));
          else titleEl.textContent = global.KlidnaI18n.t('appTitle');
        }
        render();
      }
    });
  }

  global.KlidnaHomeModule = { init, render };
})(window);
