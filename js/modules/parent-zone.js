/* ==========================================================================
   MODUL: ⚙ Rodičovská zóna (Hlasy, nastavení, záloha, Tovární reset)
   ========================================================================== */

(function (global) {
  'use strict';

  let pendingImportSlotId = null;
  let resetArmedTimer = null;
  let resetStarsArmedTimer = null;
  let missionAddModule = 'tracing';
  let editingMissionStepIdx = -1;
  let activeRoutineId = null;      // ID právě otevřené šablony pro 1klik přepsání (Etapa 5.12)
  let plannerUndoState = null;     // { kind: 'step' | 'routine', index, item }
  let plannerUndoTimer = null;
  let activeSettingsSection = 'child'; // 'child' | 'voice' | 'backup'

  const SETTINGS_SECTIONS = ['child', 'voice', 'backup'];

  // Chytré přesměrování odkazů z Průvodce přímo do šuplíku konkrétní karty (Etapa 5.8)
  const DRAWER_REDIRECTS = {
    'seg-kbd-layout': 'sentences',
    'seg-color-vowels': 'sentences',
    'seg-sentences-eraser': 'sentences',
    'seg-sentences-pic-mode': 'sentences',
    'seg-sentences-star-target': 'sentences',
    'parent-active-letters-grid': 'sentences',
    'parent-quick-syls-list': 'sentences',
    'seg-end-goal-cue': 'tracing',
    'seg-tracing-layout': 'tracing',
    'seg-tracing-target': 'tracing',
    'parent-reset-letter-select': 'tracing',
    'seg-math-choices': 'math',
    'seg-math-dots': 'math',
    'seg-math-custom-photos': 'math',
    'seg-math-goal': 'math',
    'seg-cal-choices': 'calendar',
    'seg-cal-banner': 'calendar'
  };

  function setSettingsSection(secId) {
    activeSettingsSection = SETTINGS_SECTIONS.includes(secId) ? secId : 'child';
    document.querySelectorAll('#settings-sections-bar [data-settings-sec]').forEach((b) => {
      b.setAttribute('aria-selected', b.dataset.settingsSec === activeSettingsSection ? 'true' : 'false');
    });
    SETTINGS_SECTIONS.forEach((id) => {
      const panel = document.getElementById(`settings-sec-${id}`);
      if (panel) panel.classList.toggle('hidden', id !== activeSettingsSection);
    });
  }

  function openSettingById(elId) {
    if (elId && DRAWER_REDIRECTS[elId] && global.KlidnaModuleDrawer) {
      global.KlidnaModuleDrawer.openForRoute(DRAWER_REDIRECTS[elId]);
      return;
    }
    const target = document.getElementById(elId);
    if (target && typeof target.closest === 'function') {
      const panel = target.closest('.settings-sec-panel');
      if (panel && panel.id && panel.id.startsWith('settings-sec-')) {
        setSettingsSection(panel.id.replace('settings-sec-', ''));
      }
    }
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const BEGINNER_LETTERS = ['M', 'A', 'Á', 'T', 'E', 'S', 'O', 'P'];

  async function renderVoiceSection() {
    const st = global.KlidnaStorage.getState();
    const selectEl = document.getElementById('parent-voice-select');
    const statusEl = document.getElementById('parent-voice-status');
    const slotsEl = document.getElementById('parent-voice-slots');
    const clipsEl = document.getElementById('parent-clips-count');
    const { escapeHtml } = global.KlidnaI18n;

    if (selectEl) selectEl.value = st.voiceId || 'kasandra';

    const sysRow = document.getElementById('parent-system-voice-row');
    const sysSel = document.getElementById('parent-system-voice-select');
    const sysHint = document.getElementById('parent-system-voice-hint');
    if (sysRow) {
      sysRow.classList.toggle('hidden', (st.voiceId || 'kasandra') !== 'system');
    }
    if (sysSel && typeof global.KlidnaAudio.listSystemCzechVoices === 'function') {
      const csVoices = global.KlidnaAudio.listSystemCzechVoices();
      const opts = ['<option value="">Automaticky nejlepší lokální čeština</option>'].concat(
        csVoices.map((v) => {
          const tag = v.localService ? 'Offline' : 'Online';
          return `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)} (${tag})</option>`;
        })
      );
      sysSel.innerHTML = opts.join('');
      sysSel.value = st.systemVoiceUri || '';
      if (sysHint) {
        const offlineCnt = csVoices.filter((v) => v.localService).length;
        if (csVoices.length === 0) {
          sysHint.textContent = 'Tablet zatím nehlásí český systémový hlas — v režimu letadlo bezpečně zaskočí offline Kasandra.';
        } else if (offlineCnt > 0) {
          sysHint.textContent = `Nalezeno ${offlineCnt} lokálních offline českých hlasů v zařízení (celkem ${csVoices.length}).`;
        } else {
          sysHint.textContent = `Nalezeny jen online hlasy (${csVoices.length}) — bez internetu automaticky zaskočí offline Kasandra.`;
        }
      }
    }

    const probe = await global.KlidnaAudio.probeRuntime(false);
    const lastErr = typeof global.KlidnaAudio.getLastError === 'function' ? global.KlidnaAudio.getLastError() : '';
    if (statusEl) {
      statusEl.textContent = probe.available
        ? (lastErr ? `${probe.message} (poslední poznámka: ${lastErr})` : probe.message)
        : probe.message;
    }

    if (slotsEl) {
      const slots = await global.KlidnaAudio.listVoiceSlotsStatus();
      const ic = global.KlidnaIcons;
      slotsEl.innerHTML = slots.map((slot) => {
        const badge = slot.installed
          ? `<span class="badge-ok">${slot.source === 'bundled' ? 'Připraven v balíčku' : 'Uložen v zařízení'} (${escapeHtml(slot.sizeLabel)})</span>`
          : '<span class="badge-muted">Nepřidán</span>';
        const delIcon = ic ? ic.svg('trash') : '×';
        const impIcon = ic ? ic.svg('folder') : '';
        const userIcon = ic ? ic.svg(slot.icon || 'user') : '';
        const delBtn = (slot.installed && slot.source === 'user')
          ? `<button type="button" class="btn btn-sm" data-slot-del="${escapeHtml(slot.id)}" title="Odebrat model" aria-label="Odebrat model">${delIcon}</button>`
          : '';
        return `
          <div class="voice-slot-row">
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
              <strong style="display:inline-flex; align-items:center; gap:6px;">${userIcon}${escapeHtml(slot.label)}</strong>
              ${badge}
            </div>
            <div style="display:inline-flex; gap:6px;">
              <button type="button" class="btn btn-sm" data-slot-import="${escapeHtml(slot.id)}">${impIcon}<span>${slot.installed ? 'Nahradit' : 'Přidat hlas'}</span></button>
              ${delBtn}
            </div>
          </div>
        `;
      }).join('');
    }

    if (clipsEl) {
      const count = await global.KlidnaAudio.countCachedClips(st.voiceId === 'system' ? null : st.voiceId);
      clipsEl.textContent = `Naučená offline paměť vět: ${count} uloženo`;
    }
  }

  const HOME_MODULES_META = {
    tracing:      { titleKey: 'modTracingTitle',      fallback: 'Abeceda a opisování', group: 'Jazyk' },
    sentences:    { titleKey: 'modSentencesTitle',    fallback: 'Skládání slov a vět', group: 'Jazyk' },
    math:         { titleKey: 'modMathTitle',         fallback: 'Počítání (+ a −)',    group: 'Matematika' },
    colorsShapes: { titleKey: 'modColorsShapesTitle', fallback: 'Barvy a tvary',       group: 'Logika' },
    calendar:     { titleKey: 'modCalendarTitle',     fallback: 'Dny a čas',           group: 'Svět' },
    wordsAac:     { titleKey: 'modWordsTitle',        fallback: 'Komunikátor (AAK)',   group: 'Komunikace' }
  };

  function getOrderedModuleIds(st) {
    if (global.KlidnaStorage && typeof global.KlidnaStorage.sanitizeModuleOrder === 'function') {
      return global.KlidnaStorage.sanitizeModuleOrder(st && st.moduleOrder);
    }
    return ['tracing', 'sentences', 'math', 'colorsShapes', 'calendar', 'wordsAac'];
  }

  function renderHomeModulesList() {
    const listEl = document.getElementById('parent-modules-list');
    if (!listEl) return;
    const st = global.KlidnaStorage.getState();
    const order = getOrderedModuleIds(st);
    const { t, escapeHtml } = global.KlidnaI18n;
    const vm = st.visibleModules || {};
    const visibleCount = order.filter((id) => vm[id] !== false).length;
    const ico = (name) => (global.KlidnaIcons && typeof global.KlidnaIcons.svg === 'function' ? global.KlidnaIcons.svg(name) : '');
    const tile = (id) => (global.KlidnaIcons && typeof global.KlidnaIcons.tileSvg === 'function' ? global.KlidnaIcons.tileSvg(id, 'parent-mod-tile-svg') : '');

    listEl.innerHTML = order.map((id, idx) => {
      const meta = HOME_MODULES_META[id] || { titleKey: '', fallback: id, group: '' };
      const title = (meta.titleKey && typeof t === 'function') ? (t(meta.titleKey) || meta.fallback) : meta.fallback;
      const isVis = vm[id] !== false;
      const lockLastOff = isVis && visibleCount <= 1;
      return `
        <div class="parent-mod-row${isVis ? '' : ' is-hidden-mod'}" data-mod-id="${escapeHtml(id)}" data-mod-idx="${idx}">
          <span class="parent-mod-drag" data-mod-drag="${escapeHtml(id)}" title="Přetáhni prstem pro změnu pořadí" aria-hidden="true">${ico('grip')}</span>
          <div class="parent-mod-arrows">
            <button type="button" class="btn btn-sm parent-mod-arrow-btn" data-mod-move="up" data-mod-target="${escapeHtml(id)}" aria-label="Posunout ${escapeHtml(title)} nahoru"${idx === 0 ? ' disabled' : ''}>${ico('arrow-up')}</button>
            <button type="button" class="btn btn-sm parent-mod-arrow-btn" data-mod-move="down" data-mod-target="${escapeHtml(id)}" aria-label="Posunout ${escapeHtml(title)} dolů"${idx === order.length - 1 ? ' disabled' : ''}>${ico('arrow-down')}</button>
          </div>
          <span class="parent-mod-icon" aria-hidden="true">${tile(id)}</span>
          <div class="parent-mod-info">
            <strong class="parent-mod-title">${escapeHtml(title)}</strong>
            <span class="parent-mod-group">${escapeHtml(meta.group)} · pozice ${idx + 1}</span>
          </div>
          <div class="parent-mod-actions">
            <button type="button" class="btn btn-sm parent-mod-drawer-btn" data-goto-drawer="${escapeHtml(id)}" title="Otevřít nastavení karty ${escapeHtml(title)}" aria-label="Nastavení karty ${escapeHtml(title)}">${ico('settings')}</button>
            <button type="button" class="btn btn-sm parent-mod-vis-btn${isVis ? ' is-on' : ''}" data-mod-vis="${escapeHtml(id)}" aria-pressed="${isVis ? 'true' : 'false'}"${lockLastOff ? ' title="Alespoň 1 karta musí zůstat viditelná"' : ''}>
              ${isVis ? 'Zobrazeno' : 'Skryto'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function syncSettingsUI() {
    const st = global.KlidnaStorage.getState();

    document.querySelectorAll('#seg-speech-rate [data-rate]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.rate === st.speechRate ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-letter-mode [data-letter-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.letterMode === st.letterPronunciation ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-kbd-layout [data-kbd]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.kbd === st.sentences.keyboardLayout ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-color-vowels [data-vowels]').forEach((b) => {
      b.setAttribute('aria-pressed', String(st.sentences.colorVowels) === b.dataset.vowels ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-theme [data-theme]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.theme === st.theme ? 'true' : 'false');
    });
    const endGoalOn = !(st.tracing && st.tracing.endGoalCue === false);
    document.querySelectorAll('#seg-end-goal-cue [data-end-goal]').forEach((b) => {
      b.setAttribute('aria-pressed', String(endGoalOn) === b.dataset.endGoal ? 'true' : 'false');
    });
    const traceLayout = (st.tracing && st.tracing.layoutMode === 'row') ? 'row' : 'single';
    document.querySelectorAll('#seg-tracing-layout [data-tracing-layout]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.tracingLayout === traceLayout ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-parent-gate [data-gate]').forEach((b) => {
      b.setAttribute('aria-pressed', String(st.parentGateEnabled) === b.dataset.gate ? 'true' : 'false');
    });
    renderHomeModulesList();
    const showCalBanner = !(st.calendar && st.calendar.showHomeBanner === false);
    document.querySelectorAll('#seg-cal-banner [data-cal-banner]').forEach((b) => {
      b.setAttribute('aria-pressed', String(showCalBanner) === b.dataset.calBanner ? 'true' : 'false');
    });

    const rewardStyle = (st.rewardStyle === 'calm' || st.rewardStyle === 'playful') ? st.rewardStyle : 'pas';
    document.querySelectorAll('#seg-reward-style [data-reward-style]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.rewardStyle === rewardStyle ? 'true' : 'false');
    });

    const riderIcon = ['dot', 'car', 'train', 'ladybug'].includes(st.riderIcon) ? st.riderIcon : 'dot';
    document.querySelectorAll('#seg-rider-icon [data-rider-icon]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.riderIcon === riderIcon ? 'true' : 'false');
    });

    const revScrub = st.reverseScrubEnabled !== false;
    document.querySelectorAll('#seg-reverse-scrub [data-reverse-scrub]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.reverseScrub === String(revScrub) ? 'true' : 'false');
    });

    const nudgeCfg = global.KlidnaNudge
      ? global.KlidnaNudge.getSettings()
      : { delaySec: Number(st.nudge && st.nudge.delaySec) || 0, mode: (st.nudge && st.nudge.mode === 'tone') ? 'tone' : 'voice' };
    document.querySelectorAll('#seg-nudge-delay [data-nudge-delay]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.nudgeDelay) === nudgeCfg.delaySec ? 'true' : 'false');
    });
    document.querySelectorAll('#seg-nudge-mode [data-nudge-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.nudgeMode === nudgeCfg.mode ? 'true' : 'false');
    });
    const plannerNudgeSel = document.getElementById('select-planner-nudge-delay');
    if (plannerNudgeSel) plannerNudgeSel.value = String(nudgeCfg.delaySec);

    const mathChoices = [2, 3, 4].includes(Number(st.math && st.math.choiceCount)) ? Number(st.math.choiceCount) : 4;
    document.querySelectorAll('#seg-math-choices [data-math-choices]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.mathChoices) === mathChoices ? 'true' : 'false');
    });

    const calChoices = [2, 3, 4].includes(Number(st.calendar && st.calendar.choiceCount)) ? Number(st.calendar.choiceCount) : 4;
    document.querySelectorAll('#seg-cal-choices [data-cal-choices]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.calChoices) === calChoices ? 'true' : 'false');
    });

    const mathPhotosOn = !(st.math && st.math.useCustomPhotos === false);
    document.querySelectorAll('#seg-math-custom-photos [data-math-photos]').forEach((b) => {
      b.setAttribute('aria-pressed', String(mathPhotosOn) === b.dataset.mathPhotos ? 'true' : 'false');
    });

    const sentPicMode = (st.sentences && ['always', 'peek', 'off'].includes(st.sentences.pictureMode))
      ? st.sentences.pictureMode
      : ((st.sentences && st.sentences.showPictures === false) ? 'off' : 'always');
    document.querySelectorAll('#seg-sentences-pic-mode [data-sent-pic]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.sentPic === sentPicMode ? 'true' : 'false');
    });

    const childInput = document.getElementById('input-child-name');
    if (childInput && childInput.value !== st.childName) {
      childInput.value = st.childName || '';
    }
    const childSpeechInput = document.getElementById('input-child-name-speech');
    if (childSpeechInput && childSpeechInput.value !== (st.childNameSpeech || '')) {
      childSpeechInput.value = st.childNameSpeech || '';
    }
    const childSylInput = document.getElementById('input-child-name-syllables');
    if (childSylInput && childSylInput.value !== (st.childNameSyllables || '')) {
      childSylInput.value = st.childNameSyllables || '';
    }
    const childAvatarStatus = document.getElementById('child-avatar-status');
    if (childAvatarStatus && global.KlidnaStorage) {
      const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
      const hasPhoto = Boolean(global.KlidnaMedia && typeof global.KlidnaMedia.hasImage === 'function' && global.KlidnaMedia.hasImage(avKey));
      const ln = typeof global.KlidnaStorage.getChildLearningName === 'function' ? global.KlidnaStorage.getChildLearningName() : null;
      const parts = [];
      if (ln) parts.push(`Aktivní: ${ln.formatted}`);
      if (hasPhoto) parts.push('Vlastní fotka uložena');
      childAvatarStatus.textContent = parts.join(' · ');
    }

    renderLearningCard();
    renderMissionBuilder();
    renderMediaSummary();
  }

  function buildWordCatalogMap() {
    const map = new Map();
    if (!global.KlidnaMedia) return map;
    const reg = (slovo, svg, role) => {
      const k = global.KlidnaMedia.makeWordKey(slovo);
      if (k && !map.has(k)) map.set(k, { key: k, label: slovo, svg: svg || '', role: role || 'noun' });
    };
    if (Array.isArray(global.AAC_CORE_WORDS)) {
      global.AAC_CORE_WORDS.forEach((c) => reg(c.slovo, c.svg, c.role));
    }
    if (Array.isArray(global.WORDS_DATABASE)) {
      global.WORDS_DATABASE.forEach((w) => reg(w.slovo, w.svg, w.aacRole || 'noun'));
    }
    if (Array.isArray(global.ALPHABET_DATA) && typeof global.getAlphabetWordSvg === 'function') {
      global.ALPHABET_DATA.forEach((a) => reg(a.word, global.getAlphabetWordSvg(a.id), 'noun'));
    }
    if (global.CALENDAR_DATA) {
      (global.CALENDAR_DATA.DAYS_OF_WEEK || []).forEach((d) => reg(d.name, d.svg, 'place'));
      (global.CALENDAR_DATA.SEASONS || []).forEach((s) => reg(s.name, s.svg, 'place'));
    }
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    if (st && Array.isArray(st.customWords)) {
      st.customWords.forEach((w) => {
        const k = w.mediaKey || global.KlidnaMedia.makeWordKey(w.slovo);
        if (k && !map.has(k)) map.set(k, { key: k, label: w.slovo, svg: '', role: w.aacRole || 'noun' });
      });
    }
    return map;
  }

  function formatModeShort(mode) {
    if (mode === 'photo') return 'Fotka';
    if (mode === 'bridge') return 'Můstek';
    if (mode === 'bridge_reverse') return 'Obrácený';
    return 'Symbol';
  }

  function renderPhotoLadder() {
    const listEl = document.getElementById('parent-photo-ladder-list');
    if (!listEl || !global.KlidnaMedia) return;
    const { escapeHtml } = global.KlidnaI18n;
    const ic = global.KlidnaIcons;
    const camSvg = ic ? ic.svg('camera') : '';
    const keys = typeof global.KlidnaMedia.getAllImageKeys === 'function'
      ? global.KlidnaMedia.getAllImageKeys()
      : [];

    if (keys.length === 0) {
      listEl.innerHTML = `
        <div class="photo-ladder-empty">
          <p style="margin: 0 0 8px;">Zatím nemáš vyfocenou žádnou vlastní věc. Začni 1–2 věcmi, které dítě dobře zná:</p>
          <div class="action-group">
            <button type="button" class="btn btn-sm btn-primary" data-ladder-quick-photo="hrnek">${camSvg}<span>Vyfotit Hrnek</span></button>
            <button type="button" class="btn btn-sm btn-primary" data-ladder-quick-photo="auto">${camSvg}<span>Vyfotit Auto</span></button>
            <button type="button" class="btn btn-sm" data-ladder-quick-photo="jablko">${camSvg}<span>Vyfotit Jablko</span></button>
          </div>
        </div>
      `;
      return;
    }

    const catalog = buildWordCatalogMap();
    const threshold = global.KlidnaMedia.PROMOTE_THRESHOLD || 15;
    const modes = ['photo', 'bridge', 'bridge_reverse', 'svg'];

    listEl.innerHTML = keys.map((key) => {
      const meta = catalog.get(key);
      let label = meta ? meta.label : key.replace(/^(word:|reward:|custom:)/, '').replace(/_/g, ' ');
      if (key.startsWith('reward:') && global.KlidnaMissionPlan) {
        const rMeta = global.KlidnaMissionPlan.getRewardMeta(key.slice(7), '');
        if (rMeta && rMeta.displayLabel) label = `Odměna: ${rMeta.displayLabel}`;
      }
      const fallbackSvg = meta ? meta.svg : '';
      const curMode = global.KlidnaMedia.getCardDisplayMode(key);
      const usage = typeof global.KlidnaMedia.getCardUsage === 'function' ? global.KlidnaMedia.getCardUsage(key) : 0;
      const nextMode = (fallbackSvg && typeof global.KlidnaMedia.getNextDisplayMode === 'function')
        ? global.KlidnaMedia.getNextDisplayMode(curMode)
        : null;
      const showPromote = Boolean(nextMode && usage >= threshold);
      const thumbHtml = global.KlidnaMedia.renderVisualHtml(key, fallbackSvg);

      const modeBtns = fallbackSvg
        ? modes.map((m) => `<button type="button" class="seg-btn" data-ladder-key="${escapeHtml(key)}" data-ladder-mode="${m}" aria-pressed="${curMode === m ? 'true' : 'false'}">${formatModeShort(m)}</button>`).join('')
        : `<span style="font-size:0.8rem; color:var(--text-muted);">Vlastní fotka bez piktogramu</span>`;

      const promoteHtml = showPromote
        ? `<div class="photo-ladder-promote"><span>Zvládá (${usage}×) — posunout na <strong>${formatModeShort(nextMode)}</strong>?</span><button type="button" class="btn btn-sm btn-sage" data-ladder-promote="${escapeHtml(key)}" data-ladder-next="${nextMode}">Posunout →</button></div>`
        : `<span class="photo-ladder-usage">Použito: ${usage}×</span>`;

      return `
        <div class="photo-ladder-row">
          <div class="photo-ladder-thumb">${thumbHtml}</div>
          <div class="photo-ladder-info">
            <div class="photo-ladder-head">
              <strong>${escapeHtml(label)}</strong>
              ${promoteHtml}
            </div>
            <div class="photo-ladder-controls">
              <div class="segmented">${modeBtns}</div>
              <button type="button" class="btn btn-sm" data-ladder-edit="${escapeHtml(key)}" title="Upravit fotku nebo hlas v CardStudiu" aria-label="Upravit fotku nebo hlas">${camSvg}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderMediaSummary() {
    const st = global.KlidnaStorage.getState();
    const defMode = (st.aac && st.aac.defaultDisplayMode) ? st.aac.defaultDisplayMode : 'bridge';
    document.querySelectorAll('#seg-aac-default-mode [data-aac-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.aacMode === defMode ? 'true' : 'false');
    });

    const statsEl = document.getElementById('parent-media-stats');
    if (statsEl && global.KlidnaMedia) {
      const stats = global.KlidnaMedia.getStats();
      const kb = Math.max(0, Math.round((stats.totalBytes || 0) / 1024));
      statsEl.textContent = `Vlastní fotky: ${stats.imageCount} · Hlasové nahrávky: ${stats.audioCount} (${kb} KB lokálně)`;
    }
    renderPhotoLadder();
  }

  function renderMissionBuilder() {
    const st = global.KlidnaStorage.getState();
    const { escapeHtml } = global.KlidnaI18n;
    const mp = global.KlidnaMissionPlan;
    if (!mp) return;
    if (!st.mission || typeof st.mission !== 'object') {
      st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
    }
    const ms = st.mission;
    const steps = Array.isArray(ms.steps) ? ms.steps : [];

    // 1) Naplnit select písmen i číslic 0–9 (jednou)
    const letterSel = document.getElementById('mission-add-letter');
    if (letterSel && letterSel.options.length === 0 && Array.isArray(global.ALPHABET_DATA)) {
      const alphaOpts = global.ALPHABET_DATA.map((it) => (
        `<option value="${escapeHtml(it.id)}">${escapeHtml(it.upper)} ${escapeHtml(it.lower)} (${escapeHtml(it.word)})</option>`
      )).join('');
      const digitsList = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
      const digitOpts = digitsList.map((d) => (
        `<option value="${escapeHtml(d.id)}">${escapeHtml(d.upper)} (${escapeHtml(d.word)})</option>`
      )).join('');
      letterSel.innerHTML = digitOpts
        ? `<optgroup label="Abeceda (A–Ž)">${alphaOpts}</optgroup><optgroup label="Číslice (0–9)">${digitOpts}</optgroup>`
        : alphaOpts;
      letterSel.value = 'a';
    }

    // 2) Seznam přidaných kroků (1–5 vagónků) s 1klikovou změnou počtu opakování i inline editací ✏️
    const listEl = document.getElementById('parent-mission-steps-list');
    if (listEl) {
      if (editingMissionStepIdx >= steps.length) editingMissionStepIdx = -1;
      if (steps.length === 0) {
        listEl.innerHTML = '<span style="font-size:0.88rem; color:var(--text-muted);">Zatím prázdný plán — přidej 1 až 5 úkolů níže.</span>';
      } else {
        const alphaList = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
        const buildCountOpts = (mod, cur, extraMode) => {
          const vals = (mod === 'tracing' || (mod === 'colorsShapes' && extraMode === 'trace'))
            ? [1, 2, 3, 5]
            : ((mod === 'math' || mod === 'colorsShapes') ? [3, 5, 10] : [3, 5]);
          return vals.map((v) => `<option value="${v}"${Number(cur) === v ? ' selected' : ''}>${v}×</option>`).join('');
        };

        listEl.innerHTML = steps.map((step, idx) => {
          if (idx === editingMissionStepIdx) {
            let fieldsHtml = '';
            if (step.module === 'tracing') {
              const digitsList = Array.isArray(global.DIGITS_DATA) ? global.DIGITS_DATA : [];
              const letterOpts = alphaList.map((it) => (
                `<option value="${escapeHtml(it.id)}"${it.id === step.letterId ? ' selected' : ''}>${escapeHtml(it.upper)} ${escapeHtml(it.lower)} (${escapeHtml(it.word)})</option>`
              )).join('');
              const digitOpts = digitsList.map((d) => (
                `<option value="${escapeHtml(d.id)}"${d.id === step.letterId ? ' selected' : ''}>${escapeHtml(d.upper)} (${escapeHtml(d.word)})</option>`
              )).join('');
              const allOpts = digitOpts
                ? `<optgroup label="Abeceda">${letterOpts}</optgroup><optgroup label="Číslice 0–9">${digitOpts}</optgroup>`
                : letterOpts;
              const curLay = step.layoutMode === 'row' ? 'row' : 'single';
              const isNum = String(step.letterId || '').startsWith('num-') || step.letterCase === 'digits';
              fieldsHtml = `
                <select class="select-field select-compact" data-m-edit-field="letterId" data-m-idx="${idx}" aria-label="Písmeno nebo číslo">${allOpts}</select>
                <select class="select-field select-compact" data-m-edit-field="letterCase" data-m-idx="${idx}" aria-label="Velikost nebo čísla">
                  <option value="upper"${!isNum && step.letterCase !== 'lower' ? ' selected' : ''}>Velké</option>
                  <option value="lower"${!isNum && step.letterCase === 'lower' ? ' selected' : ''}>Malé</option>
                  <option value="digits"${isNum ? ' selected' : ''}>Číslice (0–9)</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet opakování">${buildCountOpts('tracing', step.count)}</select>
                <select class="select-field select-compact" data-m-edit-field="layoutMode" data-m-idx="${idx}" aria-label="Rozložení">
                  <option value="single"${curLay === 'single' ? ' selected' : ''}>1 velké</option>
                  <option value="row"${curLay === 'row' ? ' selected' : ''}>▤ Vedle sebe</option>
                </select>
              `;
            } else if (step.module === 'math') {
              const curCh = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 4;
              const curVis = ['objects', 'dots', 'number'].includes(step.choiceVisual) ? step.choiceVisual : 'objects';
              const curTraceDepth = ['full', 'result', 'off'].includes(step.traceDepth)
                ? step.traceDepth
                : (step.traceResult === false ? 'off' : 'full');
              const curVisMode = ['objects', 'line', 'beads', 'numbers'].includes(step.visualMode) ? step.visualMode : 'objects';
              const curTierVal = step.level === 'hands'
                ? 'tier1_hands'
                : (step.level === 'count'
                  ? 'tier1_count'
                  : (curVisMode === 'beads' ? 'tier3_beads' : (curVisMode === 'line' ? 'tier4_line' : (curVisMode === 'numbers' || step.level === 'numbers' ? 'tier5_numbers' : 'tier2_objects'))));
              const hideOp = step.level === 'count' || step.level === 'hands';
              const hideHandsOp = step.level !== 'hands';
              const hideCh = step.level === 'hands';
              const curHandsOp = ['fill', 'add', 'sub'].includes(step.handsOp) ? step.handsOp : 'fill';
              fieldsHtml = `
                <select class="select-field select-compact" data-m-edit-field="mathTier" data-m-idx="${idx}" aria-label="Úroveň matematiky">
                  <option value="tier1_count"${curTierVal === 'tier1_count' ? ' selected' : ''}>1 · Čísla (Poznej číslo)</option>
                  <option value="tier1_hands"${curTierVal === 'tier1_hands' ? ' selected' : ''}>1 · Čísla (Na místa 1:1)</option>
                  <option value="tier2_objects"${curTierVal === 'tier2_objects' ? ' selected' : ''}>2 · Obrázky (+ / −)</option>
                  <option value="tier3_beads"${curTierVal === 'tier3_beads' ? ' selected' : ''}>3 · Korálky (+ / −)</option>
                  <option value="tier4_line"${curTierVal === 'tier4_line' ? ' selected' : ''}>4 · Dráha (+ / −)</option>
                  <option value="tier5_numbers"${curTierVal === 'tier5_numbers' ? ' selected' : ''}>5 · Z hlavy (+ / −)</option>
                </select>
                <select class="select-field select-compact${hideOp ? ' hidden' : ''}" data-m-edit-field="op" data-m-idx="${idx}" aria-label="Operace">
                  <option value="add"${step.op === 'add' ? ' selected' : ''}>jen +</option>
                  <option value="sub"${step.op === 'sub' ? ' selected' : ''}>jen −</option>
                  <option value="mix"${step.op === 'mix' ? ' selected' : ''}>+ i −</option>
                </select>
                <select class="select-field select-compact${hideHandsOp ? ' hidden' : ''}" data-m-edit-field="handsOp" data-m-idx="${idx}" aria-label="Podrežim Na místa">
                  <option value="fill"${curHandsOp === 'fill' ? ' selected' : ''}>Na místa (1:1)</option>
                  <option value="add"${curHandsOp === 'add' ? ' selected' : ''}>+ Přidej</option>
                  <option value="sub"${curHandsOp === 'sub' ? ' selected' : ''}>− Dej pryč</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="range" data-m-idx="${idx}" aria-label="Rozsah">
                  <option value="5"${Number(step.range) === 5 ? ' selected' : ''}>do 5</option>
                  <option value="10"${Number(step.range) === 10 ? ' selected' : ''}>do 10</option>
                  <option value="20"${Number(step.range) === 20 ? ' selected' : ''}>do 20</option>
                </select>
                <select class="select-field select-compact${hideCh ? ' hidden' : ''}" data-m-edit-field="choiceCount" data-m-idx="${idx}" aria-label="Počet možností">
                  <option value="2"${curCh === 2 ? ' selected' : ''}>2 volby</option>
                  <option value="3"${curCh === 3 ? ' selected' : ''}>3 volby</option>
                  <option value="4"${curCh === 4 ? ' selected' : ''}>4 volby</option>
                </select>
                <select class="select-field select-compact${hideCh ? ' hidden' : ''}" data-m-edit-field="choiceVisual" data-m-idx="${idx}" aria-label="Vzhled odpovědí">
                  <option value="objects"${curVis === 'objects' ? ' selected' : ''}>Obrázky + číslo</option>
                  <option value="dots"${curVis === 'dots' ? ' selected' : ''}>Tečky + číslo</option>
                  <option value="number"${curVis === 'number' ? ' selected' : ''}>Jen číslo</option>
                </select>
                <select class="select-field select-compact${hideCh ? ' hidden' : ''}" data-m-edit-field="traceDepth" data-m-idx="${idx}" aria-label="Obtahování číslic">
                  <option value="full"${curTraceDepth === 'full' ? ' selected' : ''}>Obtah: a, b i =</option>
                  <option value="result"${curTraceDepth === 'result' ? ' selected' : ''}>Obtah: jen výsledek</option>
                  <option value="off"${curTraceDepth === 'off' ? ' selected' : ''}>Bez obtahu</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet příkladů">${buildCountOpts('math', step.count)}</select>
              `;
            } else if (step.module === 'calendar') {
              const curCh = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 4;
              fieldsHtml = `
                <select class="select-field select-compact" data-m-edit-field="level" data-m-idx="${idx}" aria-label="Téma času">
                  <option value="days"${step.level === 'days' ? ' selected' : ''}>1 Dny v týdnu</option>
                  <option value="seasons"${step.level === 'seasons' ? ' selected' : ''}>2 Roční období</option>
                  <option value="months"${step.level === 'months' ? ' selected' : ''}>3 Měsíce</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="choiceCount" data-m-idx="${idx}" aria-label="Počet možností">
                  <option value="2"${curCh === 2 ? ' selected' : ''}>2 volby</option>
                  <option value="3"${curCh === 3 ? ' selected' : ''}>3 volby</option>
                  <option value="4"${curCh === 4 ? ' selected' : ''}>4 volby</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet otázek">${buildCountOpts('calendar', step.count)}</select>
              `;
            } else if (step.module === 'match') {
              const curCh = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 3;
              fieldsHtml = `
                <span style="font-weight:700; color:var(--primary);">Fotka → Symbol</span>
                <select class="select-field select-compact" data-m-edit-field="choiceCount" data-m-idx="${idx}" aria-label="Počet možností">
                  <option value="2"${curCh === 2 ? ' selected' : ''}>2 volby</option>
                  <option value="3"${curCh === 3 ? ' selected' : ''}>3 volby</option>
                  <option value="4"${curCh === 4 ? ' selected' : ''}>4 volby</option>
                </select>
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet párů">${buildCountOpts('match', step.count)}</select>
              `;
            } else if (step.module === 'colorsShapes') {
              const curMode = step.csMode === 'trace' ? 'trace' : 'find';
              const curFocus = ['colors', 'shapes', 'both'].includes(step.focus) ? step.focus : 'colors';
              const curCh = [2, 3, 4].includes(Number(step.choiceCount)) ? Number(step.choiceCount) : 3;
              const curShape = step.shapeId || 'circle';
              const trShapes = (global.COLORS_SHAPES_DATA && global.COLORS_SHAPES_DATA.TRACEABLE_SHAPES) || [];
              const shapeOpts = trShapes.map((s) => (
                `<option value="${escapeHtml(s.id)}"${s.id === curShape ? ' selected' : ''}>${escapeHtml(s.name)}</option>`
              )).join('');
              fieldsHtml = `
                <select class="select-field select-compact" data-m-edit-field="csMode" data-m-idx="${idx}" aria-label="Režim barev a tvarů">
                  <option value="find"${curMode === 'find' ? ' selected' : ''}>Najdi</option>
                  <option value="trace"${curMode === 'trace' ? ' selected' : ''}>Obtáhni tvar</option>
                </select>
                <select class="select-field select-compact${curMode === 'trace' ? ' hidden' : ''}" data-m-edit-field="focus" data-m-idx="${idx}" aria-label="Co hledat">
                  <option value="colors"${curFocus === 'colors' ? ' selected' : ''}>Barvy</option>
                  <option value="shapes"${curFocus === 'shapes' ? ' selected' : ''}>Tvary</option>
                  <option value="both"${curFocus === 'both' ? ' selected' : ''}>Barva + tvar</option>
                </select>
                <select class="select-field select-compact${curMode === 'trace' ? ' hidden' : ''}" data-m-edit-field="choiceCount" data-m-idx="${idx}" aria-label="Počet možností">
                  <option value="2"${curCh === 2 ? ' selected' : ''}>2 volby</option>
                  <option value="3"${curCh === 3 ? ' selected' : ''}>3 volby</option>
                  <option value="4"${curCh === 4 ? ' selected' : ''}>4 volby</option>
                </select>
                <select class="select-field select-compact${curMode !== 'trace' ? ' hidden' : ''}" data-m-edit-field="shapeId" data-m-idx="${idx}" aria-label="Tvar k obtahování">${shapeOpts}</select>
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet opakování">${buildCountOpts('colorsShapes', step.count, curMode)}</select>
              `;
            } else {
              const curSMode = step.sentMode === 'magnet' ? 'magnet' : 'builder';
              const curMLvl = ['phonemes', 'words2', 'words3'].includes(step.magnetLevel) ? step.magnetLevel : 'words2';
              fieldsHtml = `
                <select class="select-field select-compact" data-m-edit-field="sentMode" data-m-idx="${idx}" aria-label="Režim slov">
                  <option value="builder"${curSMode === 'builder' ? ' selected' : ''}>Skládání vět</option>
                  <option value="magnet"${curSMode === 'magnet' ? ' selected' : ''}>Slabičný magnet</option>
                </select>
                <select class="select-field select-compact${curSMode !== 'magnet' ? ' hidden' : ''}" data-m-edit-field="magnetLevel" data-m-idx="${idx}" aria-label="Úroveň magnetu">
                  <option value="phonemes"${curMLvl === 'phonemes' ? ' selected' : ''}>1 Hlásky</option>
                  <option value="words2"${curMLvl === 'words2' ? ' selected' : ''}>2 Slova</option>
                  <option value="words3"${curMLvl === 'words3' ? ' selected' : ''}>3 Delší</option>
                </select>
                <input type="text" class="input-text input-compact" data-m-edit-field="prompt" data-m-idx="${idx}" maxlength="24" value="${escapeHtml(step.prompt || '')}" placeholder="${curSMode === 'magnet' ? 'Volitelně slovo (MÁ-MA)' : 'Zadání (např. MÁMA)'}">
                <select class="select-field select-compact" data-m-edit-field="count" data-m-idx="${idx}" aria-label="Počet opakování">${buildCountOpts('sentences', step.count)}</select>
              `;
            }
            const modSelectHtml = `
              <select class="select-field select-compact" data-m-edit-field="module" data-m-idx="${idx}" aria-label="Typ úkolu">
                <option value="tracing"${step.module === 'tracing' ? ' selected' : ''}>Opisování</option>
                <option value="math"${step.module === 'math' ? ' selected' : ''}>Matematika</option>
                <option value="sentences"${step.module === 'sentences' ? ' selected' : ''}>Slova</option>
                <option value="calendar"${step.module === 'calendar' ? ' selected' : ''}>Čas</option>
                <option value="match"${step.module === 'match' ? ' selected' : ''}>Fotka → Symbol</option>
                <option value="colorsShapes"${step.module === 'colorsShapes' ? ' selected' : ''}>Barvy a tvary</option>
              </select>
            `;
            return `
              <div class="mission-builder-row is-editing">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; flex:1 1 auto;">
                  <span>${idx + 1}.</span>
                  ${modSelectHtml}
                  ${fieldsHtml}
                </div>
                <button type="button" class="btn btn-sm btn-sage" data-m-edit-done="${idx}">Hotovo</button>
              </div>
            `;
          }

          const editIcon = global.KlidnaIcons ? global.KlidnaIcons.svg('edit') : 'Upravit';
          return `
            <div class="mission-builder-row">
              <span>${idx + 1}. ${escapeHtml(mp.formatStepFull(step))}</span>
              <div style="display:inline-flex; flex-wrap:wrap; align-items:center; gap:4px;">
                <select class="select-field select-compact" data-m-quick-count="${idx}" title="Rychle změnit počet opakování" aria-label="Počet opakování kroku ${idx + 1}">${buildCountOpts(step.module, step.count, step.csMode)}</select>
                <button type="button" class="btn btn-sm" data-m-edit="${idx}" title="Upravit celý krok" aria-label="Upravit krok">${editIcon}</button>
                <button type="button" class="btn btn-sm" data-m-move="${idx}" data-m-dir="-1"${idx === 0 ? ' disabled' : ''} title="Posunout nahoru">↑</button>
                <button type="button" class="btn btn-sm" data-m-move="${idx}" data-m-dir="1"${idx === steps.length - 1 ? ' disabled' : ''} title="Posunout dolů">↓</button>
                <button type="button" class="btn btn-sm" data-m-del="${idx}" title="Odebrat krok">×</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    const startBtn = document.getElementById('btn-mission-start');
    if (startBtn) startBtn.disabled = steps.length === 0;
    const addBtn = document.getElementById('btn-mission-add-step');
    if (addBtn) addBtn.disabled = steps.length >= 5;

    // 3) Viditelnost polí podle zvoleného modulu k přidání
    document.querySelectorAll('#seg-mission-add-mod [data-m-mod]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.mMod === missionAddModule ? 'true' : 'false');
    });
    const fTr = document.getElementById('mission-add-tracing-fields');
    const fMa = document.getElementById('mission-add-math-fields');
    const fSe = document.getElementById('mission-add-sent-fields');
    const fCa = document.getElementById('mission-add-cal-fields');
    const fMt = document.getElementById('mission-add-match-fields');
    const fCs = document.getElementById('mission-add-cs-fields');
    if (fTr) fTr.classList.toggle('hidden', missionAddModule !== 'tracing');
    if (fMa) fMa.classList.toggle('hidden', missionAddModule !== 'math');
    if (fSe) fSe.classList.toggle('hidden', missionAddModule !== 'sentences');
    if (fCa) fCa.classList.toggle('hidden', missionAddModule !== 'calendar');
    if (fMt) fMt.classList.toggle('hidden', missionAddModule !== 'match');
    if (fCs) fCs.classList.toggle('hidden', missionAddModule !== 'colorsShapes');

    const csModeSel = document.getElementById('mission-add-cs-mode');
    const csFocusSel = document.getElementById('mission-add-cs-focus');
    const csChoicesSel = document.getElementById('mission-add-cs-choices');
    const csShapeSel = document.getElementById('mission-add-cs-shape');
    if (csModeSel) {
      const isTraceCs = csModeSel.value === 'trace';
      if (csFocusSel) csFocusSel.classList.toggle('hidden', isTraceCs);
      if (csChoicesSel) csChoicesSel.classList.toggle('hidden', isTraceCs);
      if (csShapeSel) csShapeSel.classList.toggle('hidden', !isTraceCs);
    }

    const sentModeSel = document.getElementById('mission-add-sent-mode');
    const sentMagLvlSel = document.getElementById('mission-add-sent-magnet-level');
    if (sentModeSel && sentMagLvlSel) {
      sentMagLvlSel.classList.toggle('hidden', sentModeSel.value !== 'magnet');
    }

    const matchHintEl = document.getElementById('mission-add-match-hint');
    if (matchHintEl && global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.getMatchableCards === 'function') {
      const cnt = global.KlidnaWordsAacModule.getMatchableCards().length;
      matchHintEl.textContent = cnt >= 2
        ? `✓ Připraveno ${cnt} vlastních fotek`
        : 'Vyfoť aspoň 2 známé věci v CardStudiu (např. hrnek, auto).';
    }

    const mathLvlSel = document.getElementById('mission-add-math-level');
    const mathOpSel = document.getElementById('mission-add-math-op');
    const mathHandsOpSel = document.getElementById('mission-add-math-hands-op');
    const mathChSel = document.getElementById('mission-add-math-choices');
    const mathVisSel = document.getElementById('mission-add-math-choice-visual');
    const mathTrSel = document.getElementById('mission-add-math-trace-result');
    const mTierVal = mathLvlSel ? mathLvlSel.value : 'tier2_objects';
    const isHandsTier = mTierVal === 'tier1_hands' || mTierVal === 'hands';
    const isCountTier = mTierVal === 'tier1_count' || mTierVal === 'count';
    if (mathLvlSel && mathOpSel) {
      mathOpSel.classList.toggle('hidden', isCountTier || isHandsTier);
    }
    if (mathLvlSel && mathHandsOpSel) {
      mathHandsOpSel.classList.toggle('hidden', !isHandsTier);
    }
    if (mathLvlSel && mathChSel) {
      mathChSel.classList.toggle('hidden', isHandsTier);
    }
    if (mathLvlSel && mathVisSel) {
      mathVisSel.classList.toggle('hidden', isHandsTier);
    }
    if (mathLvlSel && mathTrSel) {
      mathTrSel.classList.toggle('hidden', isHandsTier);
    }

    // 4) Karta odměny + uložené rutiny
    document.querySelectorAll('#seg-mission-reward [data-m-reward]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.mReward === (ms.rewardId || 'play') ? 'true' : 'false');
    });
    const rewardInp = document.getElementById('input-mission-reward-label');
    if (rewardInp && rewardInp.value !== (ms.rewardLabel || '')) {
      rewardInp.value = ms.rewardLabel || '';
    }
    const plannerNudgeSel = document.getElementById('select-planner-nudge-delay');
    if (plannerNudgeSel) {
      const curDelay = global.KlidnaNudge
        ? global.KlidnaNudge.getSettings().delaySec
        : (Number(st.nudge && st.nudge.delaySec) || 0);
      plannerNudgeSel.value = String(curDelay);
    }

    const routinesEl = document.getElementById('parent-mission-routines-list');
    const routines = Array.isArray(ms.savedRoutines) ? ms.savedRoutines : [];
    const activeExists = Boolean(activeRoutineId && routines.some((r) => r.id === activeRoutineId));
    if (!activeExists) activeRoutineId = null;

    const btnUpdateRoutine = document.getElementById('btn-mission-update-routine');
    if (btnUpdateRoutine) {
      btnUpdateRoutine.classList.toggle('hidden', !activeRoutineId);
      btnUpdateRoutine.disabled = steps.length === 0;
    }

    if (routinesEl) {
      routinesEl.innerHTML = routines.map((r, idx) => {
        const isAct = activeRoutineId && r.id === activeRoutineId;
        return `
          <span class="parent-syl-chip${isAct ? ' is-active-routine' : ''}">
            <button type="button" style="border:none;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:0;" data-m-load-routine="${idx}">${escapeHtml(r.name)} (${r.steps.length})</button>
            <button type="button" class="parent-syl-del" data-m-del-routine="${idx}" title="Smazat šablonu" aria-label="Smazat šablonu ${escapeHtml(r.name)}">×</button>
          </span>
        `;
      }).join('');
    }
  }

  function getActiveLettersList() {
    const st = global.KlidnaStorage.getState();
    const pack = global.KlidnaI18n.getPack();
    const all = pack.alphabetAZ || [];
    const custom = st.learning && Array.isArray(st.learning.activeLetters) ? st.learning.activeLetters : [];
    return custom.length > 0 ? custom : all;
  }

  function renderLearningCard() {
    const st = global.KlidnaStorage.getState();
    const pack = global.KlidnaI18n.getPack();
    const { escapeHtml } = global.KlidnaI18n;
    const allAz = pack.alphabetAZ || [];

    // 1) Aktivní písmena (mřížka 42 písmen)
    const activeList = getActiveLettersList();
    const activeSet = new Set(activeList);
    const countEl = document.getElementById('parent-active-letters-count');
    if (countEl) {
      countEl.textContent = `Aktivní: ${activeSet.size} / ${allAz.length}`;
    }

    const gridEl = document.getElementById('parent-active-letters-grid');
    if (gridEl) {
      gridEl.innerHTML = allAz.map((tok) => {
        const isSel = activeSet.has(tok);
        return `<button type="button" class="parent-letter-chip${isSel ? ' is-selected' : ''}" data-active-letter="${escapeHtml(tok)}" aria-pressed="${isSel ? 'true' : 'false'}">${escapeHtml(tok)}</button>`;
      }).join('');
    }

    // 2) Vlastní rychlé slabiky
    const syls = (st.sentences && Array.isArray(st.sentences.customQuickSyllables))
      ? st.sentences.customQuickSyllables
      : (pack.quickSyllables || []);
    const sylListEl = document.getElementById('parent-quick-syls-list');
    if (sylListEl) {
      if (syls.length === 0) {
        sylListEl.innerHTML = '<span style="font-size:0.86rem; color:var(--text-muted);">Zatím žádné rychlé slabiky — přidej vlastní níže nebo obnov výchozí.</span>';
      } else {
        sylListEl.innerHTML = syls.map((sy) => (
          `<span class="parent-syl-chip">${escapeHtml(sy)}<button type="button" class="parent-syl-del" data-del-syl="${escapeHtml(sy)}" title="Odebrat slabiku ${escapeHtml(sy)}" aria-label="Odebrat ${escapeHtml(sy)}">×</button></span>`
        )).join('');
      }
    }

    // 3) Přesýpací hvězdičky (cíl v Opisování i ve Skládání vět)
    const trTarget = (st.tracing && [1, 2, 3, 5].includes(Number(st.tracing.targetStars))) ? Number(st.tracing.targetStars) : 3;
    document.querySelectorAll('#seg-tracing-target [data-target-stars]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.targetStars) === trTarget ? 'true' : 'false');
    });

    const sentTarget = (st.sentences && [0, 3, 5].includes(Number(st.sentences.starGoalTarget))) ? Number(st.sentences.starGoalTarget) : 0;
    document.querySelectorAll('#seg-sentences-star-target [data-sent-stars]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.sentStars) === sentTarget ? 'true' : 'false');
    });

    const sentEraser = Boolean(st.sentences && st.sentences.showChildEraser === true);
    document.querySelectorAll('#seg-sentences-eraser [data-sent-eraser]').forEach((b) => {
      b.setAttribute('aria-pressed', String(sentEraser) === b.dataset.sentEraser ? 'true' : 'false');
    });

    const mathGoal = (st.math && [3, 5, 10].includes(Number(st.math.goalCount))) ? Number(st.math.goalCount) : 5;
    document.querySelectorAll('#seg-math-goal [data-math-goal]').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.mathGoal) === mathGoal ? 'true' : 'false');
    });
    const mathDots = !(st.math && st.math.showDotsHint === false);
    document.querySelectorAll('#seg-math-dots [data-math-dots]').forEach((b) => {
      b.setAttribute('aria-pressed', String(mathDots) === b.dataset.mathDots ? 'true' : 'false');
    });

    // 4) Select pro reset hvězdiček jednotlivého písmena
    const resetSelect = document.getElementById('parent-reset-letter-select');
    const resetOneBtn = document.getElementById('btn-reset-one-star');
    if (resetSelect) {
      const counts = (st.tracing && st.tracing.completedCounts) ? st.tracing.completedCounts : {};
      const alphaData = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
      const withStars = alphaData.filter((item) => (counts[item.id] || 0) > 0);
      if (withStars.length === 0) {
        resetSelect.innerHTML = '<option value="">Zatím žádná písmena s hvězdičkou</option>';
        resetSelect.disabled = true;
        if (resetOneBtn) resetOneBtn.disabled = true;
      } else {
        resetSelect.disabled = false;
        if (resetOneBtn) resetOneBtn.disabled = false;
        resetSelect.innerHTML = withStars.map((item) => {
          const c = counts[item.id] || 0;
          const starsTxt = '⭐'.repeat(Math.min(trTarget, c));
          return `<option value="${escapeHtml(item.id)}">${escapeHtml(item.upper)} (${starsTxt} ${c}/${trTarget})</option>`;
        }).join('');
      }
    }
  }

  function bindEvents() {
    const selectEl = document.getElementById('parent-voice-select');
    if (selectEl) {
      selectEl.addEventListener('change', async () => {
        const st = global.KlidnaStorage.getState();
        st.voiceId = selectEl.value;
        global.KlidnaStorage.save();
        await global.KlidnaAudio.warmupActiveVoice();
        renderVoiceSection();
      });
    }

    const testWordBtn = document.getElementById('btn-parent-test-word');
    if (testWordBtn) {
      testWordBtn.addEventListener('click', () => global.KlidnaAudio.speak('máma', { kind: 'word' }));
    }

    const testSentBtn = document.getElementById('btn-parent-test-sentence');
    if (testSentBtn) {
      testSentBtn.addEventListener('click', async () => {
        await global.KlidnaAudio.speak('Ahoj, já chci pít vodu.', { kind: 'sentence' });
        renderVoiceSection();
      });
    }

    const cmpOnnxBtn = document.getElementById('btn-compare-onnx');
    if (cmpOnnxBtn) {
      cmpOnnxBtn.addEventListener('click', async () => {
        if (typeof global.KlidnaAudio.speakPreview === 'function') {
          await global.KlidnaAudio.speakPreview('kasandra', 'Ahoj, dneska nám to půjde skvěle.');
          renderVoiceSection();
        }
      });
    }

    const cmpSysBtn = document.getElementById('btn-compare-system');
    if (cmpSysBtn) {
      cmpSysBtn.addEventListener('click', async () => {
        if (typeof global.KlidnaAudio.speakPreview === 'function') {
          const ok = await global.KlidnaAudio.speakPreview('system', 'Ahoj, dneska nám to půjde skvěle.');
          const statusEl = document.getElementById('parent-voice-status');
          if (!ok && statusEl) {
            statusEl.textContent = 'Systémový český hlas tabletu neodpověděl (zkontroluj v Androidu Převod textu na řeč, nebo nech zapnutou Kasandru).';
          }
        }
      });
    }

    const sysSel = document.getElementById('parent-system-voice-select');
    if (sysSel) {
      sysSel.addEventListener('change', () => {
        const st = global.KlidnaStorage.getState();
        st.systemVoiceUri = sysSel.value || '';
        global.KlidnaStorage.save();
        if (typeof global.KlidnaAudio.speakPreview === 'function') {
          global.KlidnaAudio.speakPreview('system', 'Ahoj, tohle je hlas tabletu.');
        }
      });
    }

    if (global.KlidnaAudio && typeof global.KlidnaAudio.onSystemVoicesChange === 'function') {
      global.KlidnaAudio.onSystemVoicesChange(() => renderVoiceSection());
    }

    const clearClipsBtn = document.getElementById('btn-parent-clear-clips');
    if (clearClipsBtn) {
      clearClipsBtn.addEventListener('click', async () => {
        await global.KlidnaAudio.clearClipCache();
        renderVoiceSection();
      });
    }

    const slotsEl = document.getElementById('parent-voice-slots');
    const fileInput = document.getElementById('parent-onnx-file-input');
    if (slotsEl && fileInput) {
      slotsEl.addEventListener('click', async (ev) => {
        const impBtn = ev.target && ev.target.closest ? ev.target.closest('[data-slot-import]') : null;
        if (impBtn) {
          pendingImportSlotId = impBtn.dataset.slotImport;
          fileInput.value = '';
          fileInput.click();
          return;
        }
        const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-slot-del]') : null;
        if (delBtn) {
          await global.KlidnaAudio.deleteUserModel(delBtn.dataset.slotDel);
          renderVoiceSection();
        }
      });

      fileInput.addEventListener('change', async () => {
        const files = fileInput.files;
        const slotId = pendingImportSlotId;
        fileInput.value = '';
        pendingImportSlotId = null;
        if (!slotId || !files || files.length === 0) return;

        const statusEl = document.getElementById('parent-voice-status');
        if (statusEl) statusEl.textContent = 'Ukládám hlasový model do paměti zařízení…';
        try {
          await global.KlidnaAudio.saveUploadedModel(slotId, files);
          const st = global.KlidnaStorage.getState();
          st.voiceId = slotId;
          global.KlidnaStorage.save();
          await global.KlidnaAudio.warmupActiveVoice();
          renderVoiceSection();
        } catch (err) {
          if (statusEl) statusEl.textContent = `Chyba: ${err && err.message ? err.message : err}`;
        }
      });
    }

    const bindSeg = (containerId, attr, onSelect) => {
      const box = document.getElementById(containerId);
      if (!box) return;
      box.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest(`[data-${attr}]`) : null;
        if (!btn) return;
        onSelect(btn.getAttribute(`data-${attr}`));
        global.KlidnaStorage.save();
        syncSettingsUI();
      });
    };

    bindSeg('seg-speech-rate', 'rate', (val) => {
      global.KlidnaStorage.getState().speechRate = val;
    });
    bindSeg('seg-letter-mode', 'letter-mode', (val) => {
      global.KlidnaStorage.getState().letterPronunciation = val;
    });
    bindSeg('seg-kbd-layout', 'kbd', (val) => {
      global.KlidnaStorage.getState().sentences.keyboardLayout = val;
    });
    bindSeg('seg-color-vowels', 'vowels', (val) => {
      global.KlidnaStorage.getState().sentences.colorVowels = (val === 'true');
    });
    bindSeg('seg-theme', 'theme', (val) => {
      global.KlidnaStorage.getState().theme = val;
      global.KlidnaStorage.applyTheme();
    });
    bindSeg('seg-end-goal-cue', 'end-goal', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.tracing || typeof st.tracing !== 'object') st.tracing = {};
      st.tracing.endGoalCue = (val === 'true');
    });
    bindSeg('seg-tracing-layout', 'tracing-layout', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.tracing || typeof st.tracing !== 'object') st.tracing = {};
      st.tracing.layoutMode = val === 'row' ? 'row' : 'single';
    });
    bindSeg('seg-parent-gate', 'gate', (val) => {
      global.KlidnaStorage.getState().parentGateEnabled = (val === 'true');
    });
    bindSeg('seg-rider-icon', 'rider-icon', (val) => {
      const clean = ['dot', 'car', 'train', 'ladybug'].includes(val) ? val : 'dot';
      global.KlidnaStorage.getState().riderIcon = clean;
      if (global.KlidnaSentencesModule && typeof global.KlidnaSentencesModule.renderCanvas === 'function') {
        global.KlidnaSentencesModule.renderCanvas();
      }
      if (global.KlidnaTracingModule && typeof global.KlidnaTracingModule.loadActiveLetter === 'function') {
        global.KlidnaTracingModule.loadActiveLetter();
      }
      if (global.KlidnaColorsShapesModule && typeof global.KlidnaColorsShapesModule.refreshFromExternal === 'function') {
        global.KlidnaColorsShapesModule.refreshFromExternal();
      }
    });
    bindSeg('seg-reverse-scrub', 'reverse-scrub', (val) => {
      global.KlidnaStorage.getState().reverseScrubEnabled = (val !== 'false');
    });
    // Pořadí, viditelnost & přetahování karet úvodní plochy (Etapa 5.21)
    const modListEl = document.getElementById('parent-modules-list');
    if (modListEl) {
      const refreshHomeAfterOrderChange = () => {
        global.KlidnaStorage.save();
        renderHomeModulesList();
        if (global.KlidnaHomeModule && typeof global.KlidnaHomeModule.render === 'function') {
          global.KlidnaHomeModule.render();
        }
      };

      modListEl.addEventListener('click', (ev) => {
        const moveBtn = ev.target && ev.target.closest ? ev.target.closest('[data-mod-move]') : null;
        if (moveBtn && !moveBtn.disabled) {
          const dir = moveBtn.dataset.modMove === 'up' ? -1 : 1;
          const modId = moveBtn.dataset.modTarget;
          const st = global.KlidnaStorage.getState();
          const order = getOrderedModuleIds(st);
          const idx = order.indexOf(modId);
          const nextIdx = idx + dir;
          if (idx >= 0 && nextIdx >= 0 && nextIdx < order.length) {
            const tmp = order[idx];
            order[idx] = order[nextIdx];
            order[nextIdx] = tmp;
            st.moduleOrder = order;
            if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
            refreshHomeAfterOrderChange();
          }
          return;
        }

        const visBtn = ev.target && ev.target.closest ? ev.target.closest('[data-mod-vis]') : null;
        if (visBtn) {
          const modId = visBtn.dataset.modVis;
          const st = global.KlidnaStorage.getState();
          const vm = st.visibleModules || (st.visibleModules = {});
          const nextVal = vm[modId] === false;
          const order = getOrderedModuleIds(st);
          const activeCount = order.filter((id) => vm[id] !== false).length;
          if (!nextVal && activeCount <= 1) return;
          vm[modId] = nextVal;
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
          refreshHomeAfterOrderChange();
        }
      });

      // Prstové i myšové přetahování řádku za úchyt ☰ (Pointer Events — 100 % funkční na tabletu i myši)
      let draggingRow = null;
      let dragPointerId = null;

      const finishModDrag = () => {
        if (!draggingRow) return;
        draggingRow.classList.remove('is-dragging');
        const rows = Array.from(modListEl.querySelectorAll('.parent-mod-row'));
        const newOrder = rows.map((r) => r.dataset.modId).filter(Boolean);
        draggingRow = null;
        dragPointerId = null;
        if (newOrder.length > 0) {
          const st = global.KlidnaStorage.getState();
          st.moduleOrder = (global.KlidnaStorage && typeof global.KlidnaStorage.sanitizeModuleOrder === 'function')
            ? global.KlidnaStorage.sanitizeModuleOrder(newOrder)
            : newOrder;
          refreshHomeAfterOrderChange();
        }
      };

      modListEl.addEventListener('pointerdown', (ev) => {
        const handle = ev.target && ev.target.closest ? ev.target.closest('[data-mod-drag]') : null;
        if (!handle) return;
        const row = handle.closest('.parent-mod-row');
        if (!row) return;
        ev.preventDefault();
        draggingRow = row;
        dragPointerId = ev.pointerId;
        row.classList.add('is-dragging');
        if (typeof handle.setPointerCapture === 'function' && ev.pointerId !== undefined) {
          try { handle.setPointerCapture(ev.pointerId); } catch (_e) { /* ignore */ }
        }
      });

      modListEl.addEventListener('pointermove', (ev) => {
        if (!draggingRow || (dragPointerId !== null && ev.pointerId !== dragPointerId)) return;
        ev.preventDefault();
        const siblings = Array.from(modListEl.querySelectorAll('.parent-mod-row')).filter((r) => r !== draggingRow);
        let inserted = false;
        for (let i = 0; i < siblings.length; i++) {
          const rect = siblings[i].getBoundingClientRect();
          if (ev.clientY < rect.top + rect.height / 2) {
            modListEl.insertBefore(draggingRow, siblings[i]);
            inserted = true;
            break;
          }
        }
        if (!inserted) {
          modListEl.appendChild(draggingRow);
        }
      });

      modListEl.addEventListener('pointerup', finishModDrag);
      modListEl.addEventListener('pointercancel', finishModDrag);
    }

    const btnResetModOrder = document.getElementById('btn-reset-module-order');
    if (btnResetModOrder) {
      btnResetModOrder.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        const defOrder = (global.KlidnaStorage && Array.isArray(global.KlidnaStorage.DEFAULT_MODULE_ORDER))
          ? global.KlidnaStorage.DEFAULT_MODULE_ORDER.slice()
          : ['tracing', 'sentences', 'math', 'colorsShapes', 'calendar', 'wordsAac'];
        st.moduleOrder = defOrder;
        global.KlidnaStorage.save();
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        renderHomeModulesList();
        if (global.KlidnaHomeModule && typeof global.KlidnaHomeModule.render === 'function') {
          global.KlidnaHomeModule.render();
        }
      });
    }

    const childInput = document.getElementById('input-child-name');
    if (childInput) {
      childInput.addEventListener('input', () => {
        const st = global.KlidnaStorage.getState();
        st.childName = childInput.value.trim().slice(0, 24);
        global.KlidnaStorage.save();
        const childAvatarStatus = document.getElementById('child-avatar-status');
        if (childAvatarStatus && typeof global.KlidnaStorage.getChildLearningName === 'function') {
          const ln = global.KlidnaStorage.getChildLearningName();
          const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
          const hasPhoto = Boolean(global.KlidnaMedia && global.KlidnaMedia.hasImage(avKey));
          const parts = [];
          if (ln) parts.push(`Aktivní: ${ln.formatted}`);
          if (hasPhoto) parts.push('Vlastní fotka uložena');
          childAvatarStatus.textContent = parts.join(' · ');
        }
      });
    }
    const childSpeechInput = document.getElementById('input-child-name-speech');
    if (childSpeechInput) {
      childSpeechInput.addEventListener('input', () => {
        global.KlidnaStorage.getState().childNameSpeech = childSpeechInput.value.trim().slice(0, 32);
        global.KlidnaStorage.save();
      });
    }
    const childSylInput = document.getElementById('input-child-name-syllables');
    if (childSylInput) {
      childSylInput.addEventListener('input', () => {
        const st = global.KlidnaStorage.getState();
        st.childNameSyllables = global.KlidnaStorage.sanitizeNameSyllables(childSylInput.value);
        global.KlidnaStorage.save();
        const childAvatarStatus = document.getElementById('child-avatar-status');
        if (childAvatarStatus) {
          const ln = global.KlidnaStorage.getChildLearningName();
          const avKey = global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar';
          const hasPhoto = Boolean(global.KlidnaMedia && global.KlidnaMedia.hasImage(avKey));
          const parts = [];
          if (ln) parts.push(`Aktivní: ${ln.formatted}`);
          if (hasPhoto) parts.push('Vlastní fotka uložena');
          childAvatarStatus.textContent = parts.join(' · ');
        }
      });
    }
    const btnAutoNameSyl = document.getElementById('btn-auto-name-syllables');
    if (btnAutoNameSyl) {
      btnAutoNameSyl.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        const src = String(st.childName || '').trim();
        const suggested = global.KlidnaStorage.suggestNameSyllables(src);
        if (suggested) {
          st.childNameSyllables = suggested;
          global.KlidnaStorage.save();
          if (childSylInput) childSylInput.value = suggested;
          syncSettingsUI();
          if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        }
      });
    }
    const btnChildAvatar = document.getElementById('btn-child-avatar-photo');
    if (btnChildAvatar) {
      btnChildAvatar.addEventListener('click', () => {
        if (!global.KlidnaCardStudio) return;
        const st = global.KlidnaStorage.getState();
        const ln = global.KlidnaStorage.getChildLearningName();
        const label = (ln && ln.displayWord) || String(st.childName || '').trim() || 'Moje jméno';
        global.KlidnaCardStudio.open({
          key: global.KlidnaStorage.CHILD_AVATAR_KEY || 'child:avatar',
          word: label,
          fallbackSvg: global.KlidnaStorage.getChildAvatarFallbackSvg(),
          aacRole: 'person',
          hideVoice: false,
          onSaved: () => {
            syncSettingsUI();
            renderMediaSummary();
          }
        });
      });
    }
    const btnTestChildName = document.getElementById('btn-test-child-name');
    if (btnTestChildName) {
      btnTestChildName.addEventListener('click', () => {
        const spokenName = (global.KlidnaStorage && typeof global.KlidnaStorage.getSpokenChildName === 'function')
          ? global.KlidnaStorage.getSpokenChildName()
          : String((global.KlidnaStorage.getState() || {}).childName || '').trim();
        const sample = spokenName ? `Výborně, ${spokenName}!` : 'Výborně!';
        if (global.KlidnaAudio) {
          global.KlidnaAudio.playSoftTap();
          global.KlidnaAudio.speak(sample, { kind: 'sentence', rate: 0.94 });
        }
      });
    }

    // --- Karta 0: 🧭 Denní plán úkolů / TEACCH vagónky (Etapa 3.5) ---
    const missionMsgEl = document.getElementById('parent-mission-msg');
    const setMissionMsg = (txt) => { if (missionMsgEl) missionMsgEl.textContent = txt; };

    const addModSeg = document.getElementById('seg-mission-add-mod');
    if (addModSeg) {
      addModSeg.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-m-mod]') : null;
        if (!btn) return;
        missionAddModule = btn.dataset.mMod;
        renderMissionBuilder();
      });
    }

    const mathLvlSel = document.getElementById('mission-add-math-level');
    if (mathLvlSel) mathLvlSel.addEventListener('change', renderMissionBuilder);

    const csModeSelAdd = document.getElementById('mission-add-cs-mode');
    if (csModeSelAdd) csModeSelAdd.addEventListener('change', renderMissionBuilder);

    const sentModeSelAdd = document.getElementById('mission-add-sent-mode');
    if (sentModeSelAdd) sentModeSelAdd.addEventListener('change', renderMissionBuilder);

    const traceLetterSel = document.getElementById('mission-add-letter');
    const traceCaseSel = document.getElementById('mission-add-case');
    if (traceLetterSel && traceCaseSel) {
      traceLetterSel.addEventListener('change', () => {
        const isNum = String(traceLetterSel.value || '').startsWith('num-');
        if (isNum) traceCaseSel.value = 'digits';
        else if (traceCaseSel.value === 'digits') traceCaseSel.value = 'upper';
      });
      traceCaseSel.addEventListener('change', () => {
        const isNum = String(traceLetterSel.value || '').startsWith('num-');
        if (traceCaseSel.value === 'digits' && !isNum) traceLetterSel.value = 'num-1';
        else if (traceCaseSel.value !== 'digits' && isNum) traceLetterSel.value = 'a';
      });
    }

    const btnAddStep = document.getElementById('btn-mission-add-step');
    if (btnAddStep) {
      btnAddStep.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        if (!st.mission) st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
        if (st.mission.steps.length >= 5) {
          setMissionMsg('Plán má maximálních 5 kroků (pro klid dětí s PAS).');
          return;
        }
        let step = null;
        const id = `ms-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        if (missionAddModule === 'tracing') {
          const letterId = (document.getElementById('mission-add-letter') || {}).value || 'a';
          const rawCase = (document.getElementById('mission-add-case') || {}).value || 'upper';
          const letterCase = String(letterId).startsWith('num-') ? 'digits' : (rawCase === 'lower' ? 'lower' : 'upper');
          const count = Number((document.getElementById('mission-add-trace-count') || {}).value) || 3;
          const layoutMode = (document.getElementById('mission-add-trace-layout') || {}).value === 'row' ? 'row' : 'single';
          step = { id, module: 'tracing', letterId, letterCase, count, layoutMode };
        } else if (missionAddModule === 'math') {
          const rawTier = (document.getElementById('mission-add-math-level') || {}).value || 'tier2_objects';
          let level = 'visual';
          let visualMode = 'objects';
          if (rawTier === 'tier1_hands' || rawTier === 'hands') level = 'hands';
          else if (rawTier === 'tier1_count' || rawTier === 'count') level = 'count';
          else if (rawTier === 'tier3_beads') visualMode = 'beads';
          else if (rawTier === 'tier4_line') visualMode = 'line';
          else if (rawTier === 'tier5_numbers' || rawTier === 'numbers') visualMode = 'numbers';
          const op = (document.getElementById('mission-add-math-op') || {}).value || 'add';
          const handsOp = (document.getElementById('mission-add-math-hands-op') || {}).value || 'fill';
          const rawRange = Number((document.getElementById('mission-add-math-range') || {}).value) || 5;
          const allow20 = level === 'visual' && visualMode !== 'objects';
          const range = (!allow20 && rawRange > 10) ? 10 : rawRange;
          const choiceCount = Number((document.getElementById('mission-add-math-choices') || {}).value) || 4;
          const choiceVisual = (document.getElementById('mission-add-math-choice-visual') || {}).value || 'objects';
          const rawTr = (document.getElementById('mission-add-math-trace-result') || {}).value || 'full';
          const traceDepth = ['full', 'result', 'off'].includes(rawTr) ? rawTr : (rawTr === 'false' ? 'off' : 'full');
          const traceResult = traceDepth !== 'off';
          const count = Number((document.getElementById('mission-add-math-count') || {}).value) || 3;
          step = { id, module: 'math', level, handsOp, range, op, choiceCount, choiceVisual, visualMode, traceDepth, traceResult, count };
        } else if (missionAddModule === 'calendar') {
          const level = (document.getElementById('mission-add-cal-level') || {}).value || 'days';
          const choiceCount = Number((document.getElementById('mission-add-cal-choices') || {}).value) || 4;
          const count = Number((document.getElementById('mission-add-cal-count') || {}).value) || 3;
          step = { id, module: 'calendar', level, choiceCount, count };
        } else if (missionAddModule === 'match') {
          const choiceCount = Number((document.getElementById('mission-add-match-choices') || {}).value) || 3;
          const count = Number((document.getElementById('mission-add-match-count') || {}).value) || 3;
          step = { id, module: 'match', choiceCount, count };
        } else if (missionAddModule === 'colorsShapes') {
          const csMode = (document.getElementById('mission-add-cs-mode') || {}).value === 'trace' ? 'trace' : 'find';
          const focus = (document.getElementById('mission-add-cs-focus') || {}).value || 'colors';
          const shapeId = (document.getElementById('mission-add-cs-shape') || {}).value || 'circle';
          const choiceCount = Number((document.getElementById('mission-add-cs-choices') || {}).value) || 3;
          const count = Number((document.getElementById('mission-add-cs-count') || {}).value) || 3;
          step = { id, module: 'colorsShapes', csMode, focus, shapeId, choiceCount, count };
        } else {
          const sentMode = (document.getElementById('mission-add-sent-mode') || {}).value === 'magnet' ? 'magnet' : 'builder';
          const magnetLevel = (document.getElementById('mission-add-sent-magnet-level') || {}).value || 'words2';
          const promptInp = document.getElementById('mission-add-sent-prompt');
          const prompt = promptInp ? String(promptInp.value || '').trim().slice(0, 24) : '';
          const count = Number((document.getElementById('mission-add-sent-count') || {}).value) || 3;
          step = { id, module: 'sentences', sentMode, magnetLevel, prompt, count };
          if (promptInp) promptInp.value = '';
        }
        if (step) {
          st.mission.steps.push(step);
          global.KlidnaStorage.save();
          setMissionMsg('');
          renderMissionBuilder();
        }
      });
    }

    const clearPlannerUndo = () => {
      if (plannerUndoTimer) { clearTimeout(plannerUndoTimer); plannerUndoTimer = null; }
      plannerUndoState = null;
      const toast = document.getElementById('planner-undo-toast');
      if (toast) toast.classList.add('hidden');
    };

    const showPlannerUndo = (label, snapshot) => {
      clearPlannerUndo();
      plannerUndoState = snapshot;
      const toast = document.getElementById('planner-undo-toast');
      const txtEl = document.getElementById('planner-undo-text');
      if (txtEl) txtEl.textContent = label;
      if (toast) toast.classList.remove('hidden');
      plannerUndoTimer = setTimeout(clearPlannerUndo, 4500);
    };

    const btnPlannerUndo = document.getElementById('btn-planner-undo');
    if (btnPlannerUndo) {
      btnPlannerUndo.addEventListener('click', () => {
        if (!plannerUndoState) return;
        const st = global.KlidnaStorage.getState();
        if (!st.mission) st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
        if (plannerUndoState.kind === 'step') {
          const steps = st.mission.steps || [];
          const idx = Math.max(0, Math.min(steps.length, plannerUndoState.index));
          steps.splice(idx, 0, plannerUndoState.item);
          setMissionMsg('Krok byl vrácen zpět do plánu.');
        } else if (plannerUndoState.kind === 'routine') {
          if (!Array.isArray(st.mission.savedRoutines)) st.mission.savedRoutines = [];
          const idx = Math.max(0, Math.min(st.mission.savedRoutines.length, plannerUndoState.index));
          st.mission.savedRoutines.splice(idx, 0, plannerUndoState.item);
          setMissionMsg(`Šablona „${plannerUndoState.item.name}“ byla vrácena zpět.`);
        }
        clearPlannerUndo();
        global.KlidnaStorage.save();
        renderMissionBuilder();
      });
    }

    const convertMissionStepModule = (step, nextMod) => {
      const keepId = step.id || `ms-${Date.now()}`;
      const prevCount = Number(step.count) || 3;
      if (nextMod === 'tracing') {
        const cnt = [1, 2, 3, 5].includes(prevCount) ? prevCount : 3;
        return { id: keepId, module: 'tracing', letterId: 'a', letterCase: 'upper', count: cnt, layoutMode: 'single' };
      }
      if (nextMod === 'math') {
        const cnt = [3, 5, 10].includes(prevCount) ? prevCount : 3;
        return { id: keepId, module: 'math', level: 'visual', handsOp: 'fill', range: 5, op: 'add', count: cnt, choiceCount: 4, choiceVisual: 'objects', visualMode: 'objects', traceResult: true };
      }
      if (nextMod === 'calendar') {
        const cnt = [3, 5].includes(prevCount) ? prevCount : 3;
        return { id: keepId, module: 'calendar', level: 'days', count: cnt, choiceCount: 4 };
      }
      if (nextMod === 'match') {
        const cnt = [3, 5].includes(prevCount) ? prevCount : 3;
        return { id: keepId, module: 'match', count: cnt, choiceCount: 3 };
      }
      if (nextMod === 'colorsShapes') {
        const cnt = [3, 5, 10].includes(prevCount) ? prevCount : 3;
        return { id: keepId, module: 'colorsShapes', csMode: 'find', focus: 'colors', shapeId: 'circle', choiceCount: 3, count: cnt };
      }
      const cnt = [3, 5].includes(prevCount) ? prevCount : 3;
      return { id: keepId, module: 'sentences', sentMode: 'builder', magnetLevel: 'words2', prompt: '', count: cnt };
    };

    const stepsListEl = document.getElementById('parent-mission-steps-list');
    if (stepsListEl) {
      stepsListEl.addEventListener('click', (ev) => {
        const st = global.KlidnaStorage.getState();
        const steps = (st.mission && st.mission.steps) ? st.mission.steps : [];

        const editBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-edit]') : null;
        if (editBtn) {
          editingMissionStepIdx = Number(editBtn.dataset.mEdit);
          renderMissionBuilder();
          return;
        }
        const doneBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-edit-done]') : null;
        if (doneBtn) {
          editingMissionStepIdx = -1;
          renderMissionBuilder();
          return;
        }
        const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-del]') : null;
        if (delBtn) {
          const idx = Number(delBtn.dataset.mDel);
          if (Number.isInteger(idx) && steps[idx]) {
            const removed = { ...steps[idx] };
            const mp = global.KlidnaMissionPlan;
            const shortLbl = mp && typeof mp.formatStepShort === 'function' ? mp.formatStepShort(removed) : 'Úkol';
            steps.splice(idx, 1);
            if (editingMissionStepIdx === idx) editingMissionStepIdx = -1;
            else if (editingMissionStepIdx > idx) editingMissionStepIdx -= 1;
            global.KlidnaStorage.save();
            renderMissionBuilder();
            showPlannerUndo(`Odebrán krok „${shortLbl}“.`, { kind: 'step', index: idx, item: removed });
          }
          return;
        }
        const movBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-move]') : null;
        if (movBtn) {
          const idx = Number(movBtn.dataset.mMove);
          const dir = Number(movBtn.dataset.mDir);
          const targetIdx = idx + dir;
          if (steps[idx] && steps[targetIdx]) {
            const tmp = steps[idx];
            steps[idx] = steps[targetIdx];
            steps[targetIdx] = tmp;
            editingMissionStepIdx = -1;
            global.KlidnaStorage.save();
            renderMissionBuilder();
          }
        }
      });

      const applyInlineFieldChange = (el, shouldRerender) => {
        const st = global.KlidnaStorage.getState();
        const steps = (st.mission && st.mission.steps) ? st.mission.steps : [];

        if (el.dataset.mQuickCount !== undefined) {
          const idx = Number(el.dataset.mQuickCount);
          const step = steps[idx];
          if (!step) return;
          const val = Number(el.value);
          if (Number.isFinite(val) && val > 0) {
            step.count = val;
            global.KlidnaStorage.save();
            renderMissionBuilder();
          }
          return;
        }

        const field = el.dataset.mEditField;
        const idx = Number(el.dataset.mIdx);
        const step = steps[idx];
        if (!field || !step) return;

        if (field === 'module') {
          const nextMod = el.value;
          if (['tracing', 'math', 'sentences', 'calendar', 'match', 'colorsShapes'].includes(nextMod) && nextMod !== step.module) {
            steps[idx] = convertMissionStepModule(step, nextMod);
            global.KlidnaStorage.save();
            renderMissionBuilder();
          }
          return;
        }

        if (field === 'count' || field === 'range' || field === 'choiceCount') {
          step[field] = Number(el.value) || step[field];
        } else if (field === 'mathTier') {
          const v = el.value;
          if (v === 'tier1_hands') { step.level = 'hands'; step.visualMode = 'objects'; }
          else if (v === 'tier1_count') { step.level = 'count'; step.visualMode = 'objects'; }
          else if (v === 'tier3_beads') { step.level = 'visual'; step.visualMode = 'beads'; }
          else if (v === 'tier4_line') { step.level = 'visual'; step.visualMode = 'line'; }
          else if (v === 'tier5_numbers') { step.level = 'visual'; step.visualMode = 'numbers'; }
          else { step.level = 'visual'; step.visualMode = 'objects'; }
        } else if (field === 'traceDepth') {
          step.traceDepth = ['full', 'result', 'off'].includes(el.value) ? el.value : 'full';
          step.traceResult = step.traceDepth !== 'off';
        } else if (field === 'traceResult') {
          step.traceResult = el.value !== 'false';
          step.traceDepth = step.traceResult ? 'full' : 'off';
        } else if (field === 'prompt') {
          step.prompt = String(el.value || '').trim().slice(0, 24);
        } else {
          step[field] = el.value;
        }
        if (step.module === 'tracing') {
          if (field === 'letterId') {
            if (String(step.letterId || '').startsWith('num-')) step.letterCase = 'digits';
            else if (step.letterCase === 'digits') step.letterCase = 'upper';
          } else if (field === 'letterCase') {
            if (step.letterCase === 'digits' && !String(step.letterId || '').startsWith('num-')) step.letterId = 'num-1';
            else if (step.letterCase !== 'digits' && String(step.letterId || '').startsWith('num-')) step.letterId = 'a';
          }
        }
        if (step.module === 'math') {
          const allow20 = step.level === 'visual' && step.visualMode !== 'objects';
          if (!allow20 && step.range > 10) step.range = 10;
        }
        global.KlidnaStorage.save();
        if (shouldRerender) renderMissionBuilder();
      };

      stepsListEl.addEventListener('change', (ev) => {
        const el = ev.target;
        if (!el || !el.dataset) return;
        applyInlineFieldChange(el, el.dataset.mEditField !== 'prompt');
      });

      stepsListEl.addEventListener('input', (ev) => {
        const el = ev.target;
        if (el && el.dataset && el.dataset.mEditField === 'prompt') {
          applyInlineFieldChange(el, false);
        }
      });
    }

    bindSeg('seg-mission-reward', 'm-reward', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.mission) st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
      st.mission.rewardId = val;
    });

    const rewardLabelInp = document.getElementById('input-mission-reward-label');
    if (rewardLabelInp) {
      rewardLabelInp.addEventListener('input', () => {
        const st = global.KlidnaStorage.getState();
        if (!st.mission) st.mission = { steps: [], rewardId: 'play', rewardLabel: '', savedRoutines: [] };
        st.mission.rewardLabel = rewardLabelInp.value.trim().slice(0, 28);
        global.KlidnaStorage.save();
      });
    }

    const buildDefaultRoutineName = (steps, existingCount) => {
      const mp = global.KlidnaMissionPlan;
      if (mp && typeof mp.formatStepShort === 'function' && Array.isArray(steps) && steps.length > 0) {
        const parts = steps.slice(0, 2).map((s) => mp.formatStepShort(s));
        const joined = parts.join(' + ').slice(0, 28);
        if (joined) return joined;
      }
      return `Šablona ${Math.min(6, existingCount + 1)}`;
    };

    const btnSaveRoutine = document.getElementById('btn-mission-save-routine');
    if (btnSaveRoutine) {
      btnSaveRoutine.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        const ms = st.mission;
        if (!ms || !Array.isArray(ms.steps) || ms.steps.length === 0) {
          setMissionMsg('Nejdřív přidej aspoň 1 krok do plánu.');
          return;
        }
        if (!Array.isArray(ms.savedRoutines)) ms.savedRoutines = [];
        const nameInp = document.getElementById('input-mission-routine-name');
        const customName = nameInp ? nameInp.value.trim().slice(0, 28) : '';
        const finalName = customName || buildDefaultRoutineName(ms.steps, ms.savedRoutines.length);
        const newId = `rt-${Date.now()}`;
        ms.savedRoutines.unshift({
          id: newId,
          name: finalName,
          steps: ms.steps.map((s) => ({ ...s })),
          rewardId: ms.rewardId || 'play',
          rewardLabel: ms.rewardLabel || ''
        });
        if (ms.savedRoutines.length > 6) ms.savedRoutines.pop();
        activeRoutineId = newId;
        if (nameInp) nameInp.value = finalName;
        global.KlidnaStorage.save();
        setMissionMsg(`Uložena šablona „${finalName}“ (na 1 klik).`);
        renderMissionBuilder();
      });
    }

    const btnUpdateRoutine = document.getElementById('btn-mission-update-routine');
    if (btnUpdateRoutine) {
      btnUpdateRoutine.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        const ms = st.mission;
        if (!ms || !Array.isArray(ms.savedRoutines) || !activeRoutineId) return;
        if (!Array.isArray(ms.steps) || ms.steps.length === 0) {
          setMissionMsg('Šablona musí mít aspoň 1 krok.');
          return;
        }
        const target = ms.savedRoutines.find((r) => r.id === activeRoutineId);
        if (!target) return;
        const nameInp = document.getElementById('input-mission-routine-name');
        const nextName = (nameInp && nameInp.value.trim()) ? nameInp.value.trim().slice(0, 28) : target.name;
        target.name = nextName;
        target.steps = ms.steps.map((s) => ({ ...s }));
        target.rewardId = ms.rewardId || 'play';
        target.rewardLabel = ms.rewardLabel || '';
        global.KlidnaStorage.save();
        setMissionMsg(`Změny uloženy do šablony „${target.name}“.`);
        renderMissionBuilder();
      });
    }

    const routinesListEl = document.getElementById('parent-mission-routines-list');
    if (routinesListEl) {
      routinesListEl.addEventListener('click', (ev) => {
        const st = global.KlidnaStorage.getState();
        const ms = st.mission;
        if (!ms || !Array.isArray(ms.savedRoutines)) return;
        const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-del-routine]') : null;
        if (delBtn) {
          const idx = Number(delBtn.dataset.mDelRoutine);
          if (ms.savedRoutines[idx]) {
            const removed = {
              ...ms.savedRoutines[idx],
              steps: (ms.savedRoutines[idx].steps || []).map((s) => ({ ...s }))
            };
            if (activeRoutineId === removed.id) activeRoutineId = null;
            ms.savedRoutines.splice(idx, 1);
            global.KlidnaStorage.save();
            renderMissionBuilder();
            showPlannerUndo(`Smazána šablona „${removed.name}“.`, { kind: 'routine', index: idx, item: removed });
          }
          return;
        }
        const loadBtn = ev.target && ev.target.closest ? ev.target.closest('[data-m-load-routine]') : null;
        if (loadBtn) {
          const idx = Number(loadBtn.dataset.mLoadRoutine);
          const r = ms.savedRoutines[idx];
          if (r) {
            ms.steps = r.steps.map((s) => ({ ...s }));
            ms.rewardId = r.rewardId || 'play';
            ms.rewardLabel = r.rewardLabel || '';
            activeRoutineId = r.id;
            const nameInp = document.getElementById('input-mission-routine-name');
            if (nameInp) nameInp.value = r.name || '';
            global.KlidnaStorage.save();
            setMissionMsg(`Načtena šablona „${r.name}“ (${r.steps.length} kroků).`);
            renderMissionBuilder();
          }
        }
      });
    }

    const btnRewardPhoto = document.getElementById('btn-mission-reward-photo');
    if (btnRewardPhoto) {
      btnRewardPhoto.addEventListener('click', () => {
        const st = global.KlidnaStorage.getState();
        const ms = st.mission || { rewardId: 'play', rewardLabel: '' };
        if (!global.KlidnaCardStudio || !global.KlidnaMedia || !global.KlidnaMissionPlan) return;
        const meta = global.KlidnaMissionPlan.getRewardMeta(ms.rewardId, ms.rewardLabel);
        const key = global.KlidnaMedia.makeRewardKey(meta.id);
        global.KlidnaCardStudio.open({
          key,
          word: meta.displayLabel,
          fallbackSvg: '',
          aacRole: 'social',
          hideVoice: true,
          onSaved: () => {
            setMissionMsg(`Fotka odměny „${meta.displayLabel}“ byla uložena.`);
            renderMediaSummary();
          }
        });
      });
    }

    bindSeg('seg-aac-default-mode', 'aac-mode', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.aac) st.aac = { density: 'classic', showSentenceBar: true, defaultDisplayMode: 'bridge', cardModes: {}, cardUsage: {} };
      st.aac.defaultDisplayMode = val;
      renderPhotoLadder();
    });

    const ladderListEl = document.getElementById('parent-photo-ladder-list');
    if (ladderListEl) {
      ladderListEl.addEventListener('click', (ev) => {
        if (!global.KlidnaMedia) return;
        const quickBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ladder-quick-photo]') : null;
        if (quickBtn && global.KlidnaCardStudio) {
          const word = quickBtn.dataset.ladderQuickPhoto;
          const catalog = buildWordCatalogMap();
          const k = global.KlidnaMedia.makeWordKey(word);
          const meta = catalog.get(k);
          global.KlidnaCardStudio.open({
            key: k,
            word: meta ? meta.label : word,
            fallbackSvg: meta ? meta.svg : '',
            aacRole: meta ? meta.role : 'noun',
            onSaved: () => renderMediaSummary()
          });
          return;
        }
        const modeBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ladder-mode]') : null;
        if (modeBtn) {
          const key = modeBtn.dataset.ladderKey;
          const mode = modeBtn.dataset.ladderMode;
          if (key && mode) {
            if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
            global.KlidnaMedia.setCardDisplayMode(key, mode);
            renderPhotoLadder();
          }
          return;
        }
        const promBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ladder-promote]') : null;
        if (promBtn) {
          const key = promBtn.dataset.ladderPromote;
          const nextMode = promBtn.dataset.ladderNext;
          if (key && nextMode) {
            if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
            global.KlidnaMedia.setCardDisplayMode(key, nextMode);
            if (typeof global.KlidnaMedia.resetCardUsage === 'function') global.KlidnaMedia.resetCardUsage(key);
            renderPhotoLadder();
          }
          return;
        }
        const editBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ladder-edit]') : null;
        if (editBtn && global.KlidnaCardStudio) {
          const key = editBtn.dataset.ladderEdit;
          const catalog = buildWordCatalogMap();
          const meta = catalog.get(key);
          global.KlidnaCardStudio.open({
            key,
            word: meta ? meta.label : key.replace(/^(word:|reward:|custom:)/, ''),
            fallbackSvg: meta ? meta.svg : '',
            aacRole: meta ? meta.role : 'noun',
            onSaved: () => renderMediaSummary()
          });
        }
      });
    }

    const btnLadderMatch = document.getElementById('btn-ladder-open-match');
    if (btnLadderMatch) {
      btnLadderMatch.addEventListener('click', () => {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (global.KlidnaRouter) global.KlidnaRouter.navigate('wordsAac');
        if (global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.setViewMode === 'function') {
          global.KlidnaWordsAacModule.setViewMode('match');
        }
      });
    }

    const btnLadderPrint = document.getElementById('btn-ladder-print-pairs');
    if (btnLadderPrint) {
      btnLadderPrint.addEventListener('click', () => {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (global.KlidnaGuidePrintModule && typeof global.KlidnaGuidePrintModule.openPrintPreset === 'function') {
          global.KlidnaGuidePrintModule.openPrintPreset('aac-pairs');
        }
      });
    }

    bindSeg('seg-cal-banner', 'cal-banner', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.calendar) st.calendar = { showHomeBanner: true, showMonths: false, level: 'days', goalCount: 5 };
      st.calendar.showHomeBanner = val === 'true';
    });

    const btnClearMedia = document.getElementById('btn-parent-clear-media');
    if (btnClearMedia) {
      btnClearMedia.addEventListener('click', async () => {
        if (!global.KlidnaMedia) return;
        if (btnClearMedia.dataset.armed !== 'true') {
          btnClearMedia.dataset.armed = 'true';
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(btnClearMedia, 'trash', 'Opravdu smazat fotky a nahrávky? Klepni znovu');
          else btnClearMedia.textContent = 'Opravdu smazat fotky a nahrávky? Klepni znovu';
          setTimeout(() => {
            btnClearMedia.dataset.armed = 'false';
            if (global.KlidnaIcons) global.KlidnaIcons.setButton(btnClearMedia, 'trash', 'Smazat jen vlastní fotky a hlasy');
            else btnClearMedia.textContent = 'Smazat jen vlastní fotky a hlasy';
          }, 5000);
          return;
        }
        btnClearMedia.dataset.armed = 'false';
        if (global.KlidnaIcons) global.KlidnaIcons.setButton(btnClearMedia, 'trash', 'Smazat jen vlastní fotky a hlasy');
        else btnClearMedia.textContent = 'Smazat jen vlastní fotky a hlasy';
        await global.KlidnaMedia.deleteAllMedia();
        renderMediaSummary();
        const msgEl = document.getElementById('parent-backup-msg');
        if (msgEl) msgEl.textContent = 'Vlastní fotky a nahrávky byly z tohoto zařízení čistě smazány.';
      });
    }

    const btnMissionStart = document.getElementById('btn-mission-start');
    if (btnMissionStart) {
      btnMissionStart.addEventListener('click', () => {
        if (global.KlidnaMissionPlan) {
          global.KlidnaMissionPlan.startPlan(null, true);
        }
      });
    }

    const btnPlannerPrint = document.getElementById('btn-planner-print');
    if (btnPlannerPrint) {
      btnPlannerPrint.addEventListener('click', () => {
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        if (global.KlidnaRouter) global.KlidnaRouter.navigate('parent');
        if (global.KlidnaGuidePrintModule) global.KlidnaGuidePrintModule.openPrintPreset('schedule-mission');
      });
    }

    const secBar = document.getElementById('settings-sections-bar');
    if (secBar) {
      secBar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-sec]') : null;
        if (!btn) return;
        if (global.KlidnaAudio) global.KlidnaAudio.playSoftTap();
        setSettingsSection(btn.dataset.settingsSec);
      });
    }

    bindSeg('seg-reward-style', 'reward-style', (val) => {
      const st = global.KlidnaStorage.getState();
      st.rewardStyle = (val === 'calm' || val === 'playful') ? val : 'pas';
    });

    const btnTestReward = document.getElementById('btn-test-reward');
    if (btnTestReward) {
      btnTestReward.addEventListener('click', () => {
        if (global.KlidnaReward) {
          global.KlidnaReward.celebrate({ playChime: true, speak: true, speakDelayMs: 220 });
        }
      });
    }

    bindSeg('seg-nudge-delay', 'nudge-delay', (val) => {
      const d = Number(val) || 0;
      if (global.KlidnaNudge) {
        global.KlidnaNudge.setSettings({ delaySec: d });
      } else {
        const st = global.KlidnaStorage.getState();
        if (!st.nudge) st.nudge = { delaySec: 0, mode: 'voice' };
        st.nudge.delaySec = d;
      }
    });

    bindSeg('seg-nudge-mode', 'nudge-mode', (val) => {
      const m = val === 'tone' ? 'tone' : 'voice';
      if (global.KlidnaNudge) {
        global.KlidnaNudge.setSettings({ mode: m });
      } else {
        const st = global.KlidnaStorage.getState();
        if (!st.nudge) st.nudge = { delaySec: 0, mode: 'voice' };
        st.nudge.mode = m;
      }
    });

    const plannerNudgeSel = document.getElementById('select-planner-nudge-delay');
    if (plannerNudgeSel) {
      plannerNudgeSel.addEventListener('change', () => {
        const d = Number(plannerNudgeSel.value) || 0;
        if (global.KlidnaNudge) {
          global.KlidnaNudge.setSettings({ delaySec: d });
        } else {
          const st = global.KlidnaStorage.getState();
          if (!st.nudge) st.nudge = { delaySec: 0, mode: 'voice' };
          st.nudge.delaySec = d;
          global.KlidnaStorage.save();
        }
        syncSettingsUI();
      });
    }

    const btnTestNudge = document.getElementById('btn-test-nudge');
    if (btnTestNudge) {
      btnTestNudge.addEventListener('click', () => {
        if (global.KlidnaNudge) {
          global.KlidnaNudge.testNow();
        }
      });
    }

    bindSeg('seg-math-choices', 'math-choices', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.math || typeof st.math !== 'object') st.math = {};
      st.math.choiceCount = [2, 3, 4].includes(Number(val)) ? Number(val) : 4;
    });

    bindSeg('seg-cal-choices', 'cal-choices', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.calendar || typeof st.calendar !== 'object') st.calendar = {};
      st.calendar.choiceCount = [2, 3, 4].includes(Number(val)) ? Number(val) : 4;
    });

    bindSeg('seg-math-custom-photos', 'math-photos', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.math || typeof st.math !== 'object') st.math = {};
      st.math.useCustomPhotos = val === 'true';
    });

    bindSeg('seg-sentences-pic-mode', 'sent-pic', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.sentences || typeof st.sentences !== 'object') st.sentences = {};
      const clean = ['always', 'peek', 'off'].includes(val) ? val : 'always';
      st.sentences.pictureMode = clean;
      st.sentences.showPictures = clean !== 'off';
    });

    // --- Karta 5: Aktivní písmena, vlastní slabiky & přesýpací hvězdičky (Etapa 2.5) ---
    const setActiveLetters = (list) => {
      const st = global.KlidnaStorage.getState();
      if (!st.learning || typeof st.learning !== 'object') st.learning = { activeLetters: [] };
      const allAz = global.KlidnaI18n.getPack().alphabetAZ || [];
      st.learning.activeLetters = (!list || list.length === 0 || list.length >= allAz.length) ? [] : list.slice();
      global.KlidnaStorage.save();
      renderLearningCard();
    };

    const btnPresetBeg = document.getElementById('btn-preset-beginner');
    if (btnPresetBeg) btnPresetBeg.addEventListener('click', () => setActiveLetters(BEGINNER_LETTERS));

    const btnPresetBasic = document.getElementById('btn-preset-basic');
    if (btnPresetBasic) {
      btnPresetBasic.addEventListener('click', () => {
        const alpha = Array.isArray(global.ALPHABET_DATA) ? global.ALPHABET_DATA : [];
        const basic = alpha.filter((it) => !it.diacritic).map((it) => it.upper);
        setActiveLetters(basic);
      });
    }

    const btnPresetAll = document.getElementById('btn-preset-all');
    if (btnPresetAll) btnPresetAll.addEventListener('click', () => setActiveLetters([]));

    const lettersGrid = document.getElementById('parent-active-letters-grid');
    if (lettersGrid) {
      lettersGrid.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-active-letter]') : null;
        if (!btn) return;
        const tok = btn.dataset.activeLetter;
        const allAz = global.KlidnaI18n.getPack().alphabetAZ || [];
        const curSet = new Set(getActiveLettersList());
        if (curSet.has(tok)) {
          if (curSet.size <= 1) return; // Pojistka: vždy min. 1 aktivní písmeno
          curSet.delete(tok);
        } else {
          curSet.add(tok);
        }
        const ordered = allAz.filter((x) => curSet.has(x));
        setActiveLetters(ordered);
      });
    }

    const getMutableSyllables = () => {
      const st = global.KlidnaStorage.getState();
      const pack = global.KlidnaI18n.getPack();
      if (!Array.isArray(st.sentences.customQuickSyllables)) {
        st.sentences.customQuickSyllables = (pack.quickSyllables || []).slice();
      }
      return st.sentences.customQuickSyllables;
    };

    const sylListEl = document.getElementById('parent-quick-syls-list');
    if (sylListEl) {
      sylListEl.addEventListener('click', (ev) => {
        const delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-del-syl]') : null;
        if (!delBtn) return;
        const targetSyl = delBtn.dataset.delSyl;
        const arr = getMutableSyllables();
        const st = global.KlidnaStorage.getState();
        st.sentences.customQuickSyllables = arr.filter((s) => s !== targetSyl);
        global.KlidnaStorage.save();
        renderLearningCard();
      });
    }

    const addNewSyllable = () => {
      const input = document.getElementById('input-new-syllable');
      if (!input) return;
      const clean = String(input.value || '').trim().toUpperCase().replace(/[^A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/g, '').slice(0, 6);
      if (!clean) return;
      const arr = getMutableSyllables();
      if (!arr.includes(clean) && arr.length < 36) {
        arr.push(clean);
        global.KlidnaStorage.save();
        renderLearningCard();
      }
      input.value = '';
    };

    const btnAddSyl = document.getElementById('btn-add-syllable');
    if (btnAddSyl) btnAddSyl.addEventListener('click', addNewSyllable);
    const inputNewSyl = document.getElementById('input-new-syllable');
    if (inputNewSyl) {
      inputNewSyl.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); addNewSyllable(); }
      });
    }

    const btnResetSyl = document.getElementById('btn-reset-syllables');
    if (btnResetSyl) {
      btnResetSyl.addEventListener('click', () => {
        global.KlidnaStorage.getState().sentences.customQuickSyllables = null;
        global.KlidnaStorage.save();
        renderLearningCard();
      });
    }

    bindSeg('seg-tracing-target', 'target-stars', (val) => {
      const st = global.KlidnaStorage.getState();
      const target = [1, 2, 3, 5].includes(Number(val)) ? Number(val) : 3;
      st.tracing.targetStars = target;
      const counts = st.tracing.completedCounts || {};
      st.tracing.completedIds = Object.keys(counts).filter((id) => counts[id] >= target);
    });

    bindSeg('seg-sentences-star-target', 'sent-stars', (val) => {
      const st = global.KlidnaStorage.getState();
      const target = [0, 3, 5].includes(Number(val)) ? Number(val) : 0;
      st.sentences.starGoalTarget = target;
      if (target === 0 || (st.sentences.starGoalCount || 0) > target) {
        st.sentences.starGoalCount = 0;
      }
    });

    bindSeg('seg-sentences-eraser', 'sent-eraser', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.sentences || typeof st.sentences !== 'object') st.sentences = {};
      st.sentences.showChildEraser = (val === 'true');
    });

    bindSeg('seg-math-goal', 'math-goal', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.math || typeof st.math !== 'object') st.math = {};
      st.math.goalCount = [3, 5, 10].includes(Number(val)) ? Number(val) : 5;
    });

    bindSeg('seg-math-dots', 'math-dots', (val) => {
      const st = global.KlidnaStorage.getState();
      if (!st.math || typeof st.math !== 'object') st.math = {};
      st.math.showDotsHint = (val === 'true');
    });

    const starsMsgEl = document.getElementById('parent-stars-msg');
    const btnResetOne = document.getElementById('btn-reset-one-star');
    if (btnResetOne) {
      btnResetOne.addEventListener('click', () => {
        const sel = document.getElementById('parent-reset-letter-select');
        const id = sel ? sel.value : '';
        if (!id) return;
        const st = global.KlidnaStorage.getState();
        if (st.tracing && st.tracing.completedCounts) delete st.tracing.completedCounts[id];
        if (st.tracing && Array.isArray(st.tracing.completedIds)) {
          st.tracing.completedIds = st.tracing.completedIds.filter((x) => x !== id);
        }
        global.KlidnaStorage.save();
        renderLearningCard();
        if (starsMsgEl) starsMsgEl.textContent = 'Hvězdičky u vybraného písmena byly vynulovány na opáčko.';
      });
    }

    const btnResetAllStars = document.getElementById('btn-reset-all-stars');
    if (btnResetAllStars) {
      btnResetAllStars.addEventListener('click', () => {
        if (btnResetAllStars.dataset.armed !== 'true') {
          btnResetAllStars.dataset.armed = 'true';
          btnResetAllStars.textContent = 'Opravdu vynulovat VŠECHNY hvězdičky? Klepni znovu';
          if (resetStarsArmedTimer) clearTimeout(resetStarsArmedTimer);
          resetStarsArmedTimer = setTimeout(() => {
            btnResetAllStars.dataset.armed = 'false';
            btnResetAllStars.textContent = '↺ Vynulovat všechny hvězdičky';
          }, 5000);
          return;
        }
        if (resetStarsArmedTimer) clearTimeout(resetStarsArmedTimer);
        btnResetAllStars.dataset.armed = 'false';
        btnResetAllStars.textContent = '↺ Vynulovat všechny hvězdičky';
        const st = global.KlidnaStorage.getState();
        st.tracing.completedCounts = {};
        st.tracing.completedIds = [];
        global.KlidnaStorage.save();
        renderLearningCard();
        if (starsMsgEl) starsMsgEl.textContent = 'Všechny hvězdičky v Opisování byly vynulovány (věty i hlasy zůstaly zachovány).';
      });
    }

    // Export / Import JSON zálohy
    const exportBtn = document.getElementById('btn-export-json');
    const importBtn = document.getElementById('btn-import-json');
    const importFile = document.getElementById('input-import-json');
    const msgEl = document.getElementById('parent-backup-msg');

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const json = global.KlidnaStorage.exportBackupJson();
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `klidna-abeceda-v2-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        if (msgEl) msgEl.textContent = 'Záloha byla stažena do složky Stažené soubory.';
      });
    }

    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => { importFile.value = ''; importFile.click(); });
      importFile.addEventListener('change', async () => {
        const f = importFile.files && importFile.files[0];
        if (!f) return;
        try {
          const text = await f.text();
          global.KlidnaStorage.importBackupJson(text);
          syncSettingsUI();
          renderVoiceSection();
          if (msgEl) msgEl.textContent = 'Záloha byla bezpečně obnovena.';
        } catch (err) {
          if (msgEl) msgEl.textContent = 'Soubor zálohy není platný JSON.';
        }
      });
    }

    // Tovární reset (dvojité potvrzení)
    const resetBtn = document.getElementById('btn-factory-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (resetBtn.dataset.armed !== 'true') {
          resetBtn.dataset.armed = 'true';
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(resetBtn, 'warn', 'Opravdu SMAZAT VŠE? Klepni znovu');
          else resetBtn.textContent = 'Opravdu SMAZAT VŠE? Klepni znovu';
          if (resetArmedTimer) clearTimeout(resetArmedTimer);
          resetArmedTimer = setTimeout(() => {
            resetBtn.dataset.armed = 'false';
            if (global.KlidnaIcons) global.KlidnaIcons.setButton(resetBtn, 'warn', 'Tovární reset (smazat všechna data ze zařízení)');
            else resetBtn.textContent = 'Tovární reset (smazat všechna data ze zařízení)';
          }, 5000);
          return;
        }
        resetBtn.disabled = true;
        resetBtn.textContent = 'Mažu všechna data…';
        await global.KlidnaStorage.factoryResetAll();
      });
    }
  }

  function init() {
    bindEvents();
    if (global.KlidnaMedia && typeof global.KlidnaMedia.onChange === 'function') {
      global.KlidnaMedia.onChange(() => {
        renderMediaSummary();
        renderMissionBuilder();
      });
    }
    global.KlidnaRouter.register('planner', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) {
          homeBtn.classList.remove('hidden');
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(homeBtn, 'home', 'Domů');
          else homeBtn.textContent = '← Domů';
        }
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'planner', 'Denní úkolník');
          else titleEl.textContent = 'Denní úkolník';
        }
        renderMissionBuilder();
      }
    });

    global.KlidnaRouter.register('parent', {
      onEnter: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        const titleEl = document.getElementById('topbar-title');
        if (homeBtn) {
          homeBtn.classList.remove('hidden');
          const prev = global.KlidnaRouter.getLastNonParentRoute();
          const lbl = prev && prev !== 'home' ? 'Zpět' : 'Domů';
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(homeBtn, 'home', lbl);
          else homeBtn.textContent = `← ${lbl}`;
        }
        if (titleEl) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(titleEl, 'settings', 'Rodičovská zóna');
          else titleEl.textContent = 'Rodičovská zóna';
        }
        setSettingsSection(activeSettingsSection);
        syncSettingsUI();
        renderVoiceSection();
        if (global.KlidnaGuidePrintModule) global.KlidnaGuidePrintModule.onEnterParentZone();
      },
      onLeave: () => {
        const homeBtn = document.getElementById('btn-nav-home');
        if (homeBtn) {
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(homeBtn, 'home', 'Domů');
          else homeBtn.textContent = '← Domů';
        }
      }
    });
  }

  global.KlidnaParentModule = {
    init,
    setSettingsSection,
    openSettingById,
    renderMissionBuilder
  };
})(window);
