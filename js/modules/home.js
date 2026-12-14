/* ==========================================================================
   MODUL: Dětský rozcestník (4 velké klidné karty pro tablet)
   ========================================================================== */

(function (global) {
  'use strict';

  const CARDS = [
    {
      id: 'sentences',
      route: 'sentences',
      icon: '🧩',
      titleKey: 'modSentencesTitle',
      descKey: 'modSentencesDesc',
      badge: 'Hlavní modul',
      primary: true,
      planned: false
    },
    {
      id: 'tracing',
      route: 'tracing',
      icon: '✏️',
      titleKey: 'modTracingTitle',
      descKey: 'modTracingDesc',
      badge: '42 písmen',
      primary: false,
      planned: false
    },
    {
      id: 'wordsAac',
      route: 'wordsAac',
      icon: '🖼',
      titleKey: 'modWordsTitle',
      descKey: 'modWordsDesc',
      badge: 'AAK + Fotky',
      primary: false,
      planned: false
    },
    {
      id: 'math',
      route: 'math',
      icon: '➕',
      titleKey: 'modMathTitle',
      descKey: 'modMathDesc',
      badge: '3 úrovně',
      primary: false,
      planned: false
    }
  ];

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
        bannerEl.innerHTML = `
          <button type="button" class="home-morning-open" data-open-calendar="1">
            <span class="home-morning-badge" style="background:${info.day.color};border-color:${info.day.border};">📅 ${escapeHtml(info.day.name)}</span>
            <span class="home-morning-meta">
              <strong>Dnes je ${escapeHtml(info.day.name.toLowerCase())}</strong>
              <span>${info.season.icon} ${escapeHtml(info.season.name)} · ${info.day.isWeekend ? '🏠 Víkend' : '🎒 Týden'}</span>
            </span>
          </button>
          <div class="home-morning-actions">
            <button type="button" class="btn btn-sm btn-sage" data-speak-morning="1" title="Přečíst dnešní den">🔊</button>
            <button type="button" class="btn btn-sm btn-primary" data-open-calendar="1">Otevřít ▶</button>
          </div>
        `;
      }
    }

    if (!grid) return;
    const visible = CARDS.filter((c) => st.visibleModules[c.id] !== false);
    const list = visible.length > 0 ? visible : [CARDS[0]];

    grid.innerHTML = list.map((card) => {
      const cls = `home-card${card.primary ? ' is-primary-star' : ''}${card.planned ? ' is-planned' : ''}`;
      return `
        <button type="button" class="${cls}" data-open-route="${escapeHtml(card.route)}">
          <span class="home-card-icon" aria-hidden="true">${card.icon}</span>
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
        if (titleEl) titleEl.textContent = `☀ ${global.KlidnaI18n.t('appTitle')}`;
        render();
      }
    });
  }

  global.KlidnaHomeModule = { init, render };
})(window);
