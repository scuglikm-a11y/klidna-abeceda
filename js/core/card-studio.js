/* ==========================================================================
   JÁDRO: Sdílené 📷 CardStudio (úprava fotky, ořezu, Můstku a hlasu rodiče)
   - Otevírá se přímo z libovolné karty (AAK, Skládání vět, Opisování, Odměna)
   - Foťák tabletu / výběr souboru / Drag & Drop
   - Prstový čtvercový ořez + Zoom + 1klik zesvětlení + zmenšení ~30 KB
   - Přechodový režim (Fading): 📸 Fotka → 📸+🎨 Můstek → 🎨 Piktogram
   - 1klik nahrání hlasu rodiče (3·2·1) s Web Audio API normalizací
   - Tvorba & mazání vlastních karet s barvou Fitzgeraldova klíče
   ========================================================================== */

(function (global) {
  'use strict';

  const CROP_SIZE = 220;
  const EXPORT_SIZE = 320;
  const MAX_RECORD_MS = 3500;

  const ROLE_OPTIONS = [
    { key: 'who',    label: 'Kdo (žlutá)' },
    { key: 'action', label: 'Dělá (zelená)' },
    { key: 'noun',   label: 'Co (oranžová)' },
    { key: 'place',  label: 'Kde (modrá)' },
    { key: 'desc',   label: 'Jaký (fialová)' },
    { key: 'social', label: 'Režim (cihlová)' }
  ];

  const CATEGORY_OPTIONS = [
    'Moje karty',
    'Jídlo',
    'Hračky',
    'Doma',
    'Zvířata',
    'Lidé a pocity',
    'Kde a jaký',
    'Čas'
  ];

  const SYMBOL_GROUPS = ['Vše', 'Jádro', 'Jídlo', 'Hračky', 'Doma', 'Lidé a pocity', 'Zvířata', 'Kde a jaký', 'Čas'];

  let modalEl = null;
  let session = null;
  let selectedSymbolKey = '';
  let symbolPickerOpen = false;
  let symbolPickerGroup = 'Vše';
  let symbolPickerQuery = '';
  let symbolSearchTimer = null;
  let deleteArmed = false;
  let deleteArmTimer = null;

  // Stav rozpracované fotky v ořezovém plátně
  let cropImg = null;
  let cropZoom = 1;
  let cropOffX = 0;
  let cropOffY = 0;
  let cropBrighten = false;
  let cropDragging = false;
  let dragLastX = 0;
  let dragLastY = 0;
  let cropDirty = false;
  let cropCleared = false;

  // Stav rozpracované hlasové nahrávky
  let pendingAudioBlob = null;
  let pendingAudioUrl = '';
  let pendingAudioDurationMs = 0;
  let audioCleared = false;
  let mediaRecorder = null;
  let activeStream = null;
  let recordCountdownTimer = null;
  let recordStopTimer = null;
  let isRecording = false;

  function ensureModal() {
    if (modalEl) return modalEl;
    if (typeof document === 'undefined') return null;

    const wrap = document.createElement('div');
    wrap.id = 'card-studio-modal';
    wrap.className = 'cs-modal-backdrop hidden';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'cs-modal-title');

    const ico = (n) => (global.KlidnaIcons ? global.KlidnaIcons.svg(n) : '');
    wrap.innerHTML = `
      <div class="cs-modal-card">
        <div class="cs-modal-header">
          <h3 id="cs-modal-title" class="cs-modal-title">${ico('camera')} Upravit kartu</h3>
          <button type="button" class="btn btn-sm" id="cs-btn-close" aria-label="Zavřít">${ico('close')}</button>
        </div>

        <div class="cs-modal-body">
          <!-- Pole názvu, kategorie a role (při nové nebo vlastní kartě) -->
          <div class="cs-meta-row hidden" id="cs-meta-row">
            <label class="cs-field">
              <span class="cs-label">Slovo na kartě</span>
              <input type="text" id="cs-input-word" class="input-text" maxlength="28" placeholder="Např. Babička, Hrníček, Lego…" autocomplete="off">
            </label>
            <label class="cs-field" id="cs-cat-wrap">
              <span class="cs-label">Složka</span>
              <select id="cs-select-cat" class="select-field"></select>
            </label>
            <label class="cs-field" id="cs-role-wrap">
              <span class="cs-label">Barva role (Fitzgerald)</span>
              <select id="cs-select-role" class="select-field"></select>
            </label>
          </div>

          <!-- Volitelný odlišný mluvený text karty (např. karta „Pauza“ → řekne „Potřebuji pauzu“) -->
          <div class="cs-spoken-row" id="cs-spoken-row">
            <label class="cs-field">
              <span class="cs-label">Co má karta říct nahlas (nepovinné — když necháš prázdné, čte se slovo na kartě)</span>
              <input type="text" id="cs-input-spoken" class="input-text" maxlength="80" placeholder="Např. Potřebuji pauzu, Chci pít vodu…" autocomplete="off">
            </label>
          </div>

          <!-- Hlavní dvousloupcový blok: Náhled ořezu vlevo + Ovládání vpravo -->
          <div class="cs-editor-grid">
            <div class="cs-preview-col">
              <div class="cs-crop-box" id="cs-crop-box" title="Přetáhni fotku nebo ji posuň prstem">
                <canvas id="cs-crop-canvas" width="${CROP_SIZE}" height="${CROP_SIZE}" class="cs-crop-canvas"></canvas>
                <div class="cs-svg-fallback" id="cs-svg-fallback"></div>
                <span class="cs-bridge-preview hidden" id="cs-bridge-preview" aria-hidden="true"></span>
              </div>
              <p class="cs-hint" id="cs-crop-hint">Přetáhni fotku sem nebo ji vyber vpravo.</p>
            </div>

            <div class="cs-controls-col">
              <div class="cs-section">
                <span class="cs-label">1. Obrázek karty (zmenší se automaticky na ~30 KB)</span>
                <div class="cs-btn-row">
                  <button type="button" class="btn btn-sm btn-primary" id="cs-btn-camera">${ico('camera')}<span class="ui-btn-lbl">Vyfotit</span></button>
                  <button type="button" class="btn btn-sm" id="cs-btn-gallery">${ico('folder')}<span class="ui-btn-lbl">Z galerie</span></button>
                  <button type="button" class="btn btn-sm btn-sage hidden" id="cs-btn-pick-symbol" aria-expanded="false">${ico('palette')}<span class="ui-btn-lbl">Vybrat symbol</span></button>
                  <button type="button" class="btn btn-sm" id="cs-btn-brighten" aria-pressed="false">${ico('sun')}<span class="ui-btn-lbl">Zesvětlit</span></button>
                  <button type="button" class="btn btn-sm" id="cs-btn-reset-img">${ico('reset')}<span class="ui-btn-lbl">Původní</span></button>
                </div>
                <input type="file" id="cs-file-camera" accept="image/*" capture="environment" class="hidden">
                <input type="file" id="cs-file-gallery" accept="image/*" class="hidden">

                <!-- Galerie 160+ autorských SVG piktogramů pro vlastní karty -->
                <div class="cs-symbol-picker hidden" id="cs-symbol-picker">
                  <div class="cs-symbol-top">
                    <input type="search" id="cs-symbol-search" class="input-text input-compact" placeholder="Hledat piktogram (např. auto, jablko, pauza)…" autocomplete="off" aria-label="Hledat piktogram">
                    <button type="button" class="btn btn-sm" id="cs-symbol-clear" title="Zrušit vybraný piktogram">Bez symbolu</button>
                  </div>
                  <div class="cs-symbol-cats" id="cs-symbol-cats" role="tablist" aria-label="Kategorie symbolů"></div>
                  <div class="cs-symbol-grid" id="cs-symbol-grid" aria-label="Výběr piktogramu"></div>
                </div>

                <div class="cs-zoom-row hidden" id="cs-zoom-row">
                  <span class="cs-label" style="margin:0;">Přiblížení:</span>
                  <input type="range" id="cs-zoom-range" min="1" max="2.6" step="0.05" value="1">
                </div>
              </div>

              <div class="cs-section" id="cs-mode-section">
                <span class="cs-label">2. Přechod od fotky k symbolu (4stupňový žebřík)</span>
                <div class="segmented" id="cs-seg-mode">
                  <button type="button" class="seg-btn" data-cs-mode="photo">Fotka</button>
                  <button type="button" class="seg-btn" data-cs-mode="bridge">Můstek</button>
                  <button type="button" class="seg-btn" data-cs-mode="bridge_reverse">Obrácený</button>
                  <button type="button" class="seg-btn" data-cs-mode="svg">Symbol</button>
                </div>
              </div>

              <div class="cs-section" id="cs-voice-section">
                <span class="cs-label">3. Vlastní hlas rodiče (srovná hlasitost automaticky)</span>
                <div class="cs-btn-row">
                  <button type="button" class="btn btn-sm btn-sage" id="cs-btn-record">${ico('mic')}<span class="ui-btn-lbl">Nahrát (3·2·1)</span></button>
                  <button type="button" class="btn btn-sm" id="cs-btn-play-voice">${ico('play')}<span class="ui-btn-lbl">Přehrát</span></button>
                  <button type="button" class="btn btn-sm" id="cs-btn-clear-voice">${ico('reset')}<span class="ui-btn-lbl">Hlas aplikace</span></button>
                </div>
                <p class="cs-voice-status" id="cs-voice-status" aria-live="polite"></p>
              </div>
            </div>
          </div>
        </div>

        <div class="cs-modal-footer">
          <button type="button" class="btn btn-sm btn-accent hidden" id="cs-btn-delete-card">${ico('trash')}<span class="ui-btn-lbl">Smazat kartu</span></button>
          <span class="cs-status-msg" id="cs-status-msg" aria-live="polite"></span>
          <div class="action-group">
            <button type="button" class="btn btn-sm" id="cs-btn-cancel">Zrušit</button>
            <button type="button" class="btn btn-primary" id="cs-btn-save">${ico('check')}<span class="ui-btn-lbl">Uložit kartu</span></button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);
    modalEl = wrap;
    bindModalEvents();
    return modalEl;
  }

  function populateSelects() {
    const catSel = document.getElementById('cs-select-cat');
    const roleSel = document.getElementById('cs-select-role');
    if (catSel && catSel.options.length !== CATEGORY_OPTIONS.length) {
      catSel.innerHTML = CATEGORY_OPTIONS.map((c) => `<option value="${c}">${c}</option>`).join('');
    }
    if (roleSel && roleSel.options.length === 0) {
      roleSel.innerHTML = ROLE_OPTIONS.map((r) => `<option value="${r.key}">${r.label}</option>`).join('');
    }
  }

  /* ---------- Galerie 160+ autorských SVG piktogramů ---------- */

  function getAvailableSymbols() {
    if (global.KlidnaWordsAacModule && typeof global.KlidnaWordsAacModule.getSymbolCatalog === 'function') {
      return global.KlidnaWordsAacModule.getSymbolCatalog();
    }
    return [];
  }

  function normSearchText(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function renderSymbolPicker() {
    const wrap = document.getElementById('cs-symbol-picker');
    const catsEl = document.getElementById('cs-symbol-cats');
    const gridEl = document.getElementById('cs-symbol-grid');
    const toggleBtn = document.getElementById('cs-btn-pick-symbol');
    if (!wrap || !catsEl || !gridEl) return;

    wrap.classList.toggle('hidden', !symbolPickerOpen);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', symbolPickerOpen ? 'true' : 'false');
    if (!symbolPickerOpen) return;

    const esc = (v) => (global.KlidnaI18n ? global.KlidnaI18n.escapeHtml(v) : String(v || ''));
    catsEl.innerHTML = SYMBOL_GROUPS.map((g) => (
      `<button type="button" class="cs-symbol-cat-btn${g === symbolPickerGroup ? ' is-active' : ''}" data-cs-sym-cat="${esc(g)}">${esc(g)}</button>`
    )).join('');

    const all = getAvailableSymbols();
    const q = normSearchText(symbolPickerQuery);
    const filtered = all.filter((item) => {
      if (symbolPickerGroup !== 'Vše' && item.group !== symbolPickerGroup) return false;
      if (q && !normSearchText(item.slovo).includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML = '<div class="cs-symbol-empty">Žádný piktogram neodpovídá hledání.</div>';
      return;
    }

    gridEl.innerHTML = filtered.map((item) => (
      `<button type="button" class="cs-symbol-item${item.key === selectedSymbolKey ? ' is-selected' : ''}" data-cs-sym-key="${esc(item.key)}" title="${esc(item.slovo)}">`
      + `<span class="cs-symbol-item-svg" aria-hidden="true">${item.svg}</span>`
      + `<span class="cs-symbol-item-lbl">${esc(item.slovo)}</span>`
      + `</button>`
    )).join('');
  }

  function applyChosenSymbol(symKey) {
    const all = getAvailableSymbols();
    const hit = symKey ? all.find((x) => x.key === symKey) : null;
    selectedSymbolKey = hit ? hit.key : '';
    if (session) {
      session.fallbackSvg = hit ? hit.svg : '';
    }
    const fallbackEl = document.getElementById('cs-svg-fallback');
    if (fallbackEl) {
      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      fallbackEl.innerHTML = (session && session.fallbackSvg) || `<span class="cs-empty-pic">${camIco}</span>`;
    }
    syncModeButtons();
    drawCropCanvas();
    renderSymbolPicker();
    if (hit) {
      setStatusMsg(`Vybrán piktogram „${hit.slovo}“ — funguje samostatně i v Můstku s fotkou.`);
    } else {
      setStatusMsg('Piktogram zrušen (použije se jen fotka nebo počáteční písmeno).');
    }
  }

  function resetDeleteArm() {
    deleteArmed = false;
    if (deleteArmTimer) {
      clearTimeout(deleteArmTimer);
      deleteArmTimer = null;
    }
    const btnDel = document.getElementById('cs-btn-delete-card');
    if (btnDel) {
      btnDel.classList.remove('is-delete-armed');
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(btnDel, 'trash', 'Smazat kartu');
      else btnDel.textContent = 'Smazat kartu';
    }
  }

  /* ---------- Ořezové plátno (prst + myš + zoom + zesvětlení) ---------- */

  function drawCropCanvas() {
    const canvas = document.getElementById('cs-crop-canvas');
    const fallbackEl = document.getElementById('cs-svg-fallback');
    const bridgeEl = document.getElementById('cs-bridge-preview');
    const zoomRow = document.getElementById('cs-zoom-row');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CROP_SIZE, CROP_SIZE);

    const hasPhoto = Boolean(cropImg);
    const hasSvg = Boolean(session && session.fallbackSvg);
    const mode = getSelectedDisplayMode();
    if (zoomRow) zoomRow.classList.toggle('hidden', !hasPhoto);

    if (!hasPhoto) {
      if (fallbackEl) fallbackEl.classList.toggle('hidden', false);
      if (bridgeEl) {
        bridgeEl.classList.add('hidden');
        bridgeEl.classList.remove('is-photo-badge');
      }
      return;
    }

    const iw = cropImg.naturalWidth || cropImg.width || 1;
    const ih = cropImg.naturalHeight || cropImg.height || 1;
    const baseScale = Math.max(CROP_SIZE / iw, CROP_SIZE / ih);
    const scale = baseScale * cropZoom;
    const drawW = iw * scale;
    const drawH = ih * scale;

    const maxOffX = Math.max(0, (drawW - CROP_SIZE) / 2);
    const maxOffY = Math.max(0, (drawH - CROP_SIZE) / 2);
    cropOffX = Math.max(-maxOffX, Math.min(maxOffX, cropOffX));
    cropOffY = Math.max(-maxOffY, Math.min(maxOffY, cropOffY));

    const dx = (CROP_SIZE - drawW) / 2 + cropOffX;
    const dy = (CROP_SIZE - drawH) / 2 + cropOffY;

    ctx.save();
    if (cropBrighten) {
      ctx.filter = 'brightness(1.15) contrast(1.06)';
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
    ctx.drawImage(cropImg, dx, dy, drawW, drawH);
    ctx.restore();

    if (mode === 'bridge_reverse' && hasSvg) {
      let thumbUrl = '';
      try { thumbUrl = canvas.toDataURL('image/jpeg', 0.72); } catch (err) { thumbUrl = ''; }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
      if (fallbackEl) fallbackEl.classList.remove('hidden');
      if (bridgeEl) {
        bridgeEl.classList.remove('hidden');
        bridgeEl.classList.add('is-photo-badge');
        bridgeEl.innerHTML = thumbUrl ? `<img src="${thumbUrl}" alt="" draggable="false">` : '';
      }
    } else if (mode === 'svg' && hasSvg) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
      if (fallbackEl) fallbackEl.classList.remove('hidden');
      if (bridgeEl) {
        bridgeEl.classList.add('hidden');
        bridgeEl.classList.remove('is-photo-badge');
      }
    } else {
      if (fallbackEl) fallbackEl.classList.add('hidden');
      if (bridgeEl) {
        const showBridge = mode === 'bridge' && hasSvg;
        bridgeEl.classList.toggle('hidden', !showBridge);
        bridgeEl.classList.remove('is-photo-badge');
        if (showBridge) bridgeEl.innerHTML = session.fallbackSvg;
      }
    }
  }

  function exportCroppedDataUrl() {
    if (!cropImg) return '';
    const out = document.createElement('canvas');
    out.width = EXPORT_SIZE;
    out.height = EXPORT_SIZE;
    const ctx = out.getContext('2d');
    const ratio = EXPORT_SIZE / CROP_SIZE;

    const iw = cropImg.naturalWidth || cropImg.width || 1;
    const ih = cropImg.naturalHeight || cropImg.height || 1;
    const baseScale = Math.max(CROP_SIZE / iw, CROP_SIZE / ih);
    const scale = baseScale * cropZoom * ratio;
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (EXPORT_SIZE - drawW) / 2 + cropOffX * ratio;
    const dy = (EXPORT_SIZE - drawH) / 2 + cropOffY * ratio;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    if (cropBrighten) {
      ctx.filter = 'brightness(1.15) contrast(1.06)';
    }
    ctx.drawImage(cropImg, dx, dy, drawW, drawH);
    ctx.filter = 'none';

    return out.toDataURL('image/jpeg', 0.82);
  }

  function loadImageFromSrc(src, markDirty) {
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      cropImg = img;
      cropZoom = 1;
      cropOffX = 0;
      cropOffY = 0;
      cropCleared = false;
      if (markDirty) cropDirty = true;
      const zr = document.getElementById('cs-zoom-range');
      if (zr) zr.value = '1';
      const hint = document.getElementById('cs-crop-hint');
      if (hint) hint.textContent = 'Posuň fotku prstem do středu a doladit můžeš přiblížením.';
      syncModeButtons();
      drawCropCanvas();
    };
    img.src = src;
  }

  function handleSelectedFile(file) {
    if (!file || !/^image\//i.test(file.type || '')) {
      setStatusMsg('Vyber prosím obrázek (JPG, PNG nebo WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadImageFromSrc(reader.result, true);
        setStatusMsg('Fotka načtena — posuň si výřez a klikni na „✓ Uložit kartu“.');
      }
    };
    reader.readAsDataURL(file);
  }

  /* ---------- Režim zobrazení (Fading) ---------- */

  function getSelectedDisplayMode() {
    const seg = document.getElementById('cs-seg-mode');
    if (!seg) return 'bridge';
    const active = seg.querySelector('.seg-btn[aria-pressed="true"]');
    return active ? active.dataset.csMode : 'bridge';
  }

  function setSelectedDisplayMode(mode) {
    const seg = document.getElementById('cs-seg-mode');
    if (!seg) return;
    seg.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.csMode === mode ? 'true' : 'false');
    });
    drawCropCanvas();
  }

  function syncModeButtons() {
    const sec = document.getElementById('cs-mode-section');
    if (!sec) return;
    const hasSvg = Boolean(session && session.fallbackSvg);
    const hasPhoto = Boolean(cropImg);
    sec.classList.toggle('hidden', !hasPhoto || !hasSvg);
  }

  /* ---------- Vlastní hlas rodiče (3·2·1 + Web Audio API normalizace) ---------- */

  function setVoiceStatus(msg) {
    const el = document.getElementById('cs-voice-status');
    if (el) el.textContent = msg || '';
  }

  function setStatusMsg(msg) {
    const el = document.getElementById('cs-status-msg');
    if (el) el.textContent = msg || '';
  }

  function stopRecordingPipeline() {
    if (recordCountdownTimer) { clearTimeout(recordCountdownTimer); recordCountdownTimer = null; }
    if (recordStopTimer) { clearTimeout(recordStopTimer); recordStopTimer = null; }
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      try { mediaRecorder.stop(); } catch (err) { /* ignore */ }
    }
    if (activeStream) {
      try { activeStream.getTracks().forEach((t) => t.stop()); } catch (err) { /* ignore */ }
      activeStream = null;
    }
    isRecording = false;
    const recBtn = document.getElementById('cs-btn-record');
    if (recBtn) {
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(recBtn, 'mic', 'Nahrát (3·2·1)');
      else recBtn.textContent = 'Nahrát (3·2·1)';
      recBtn.classList.remove('is-recording');
    }
  }

  function startCountdownAndRecord() {
    if (isRecording) {
      stopRecordingPipeline();
      return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof MediaRecorder === 'undefined') {
      setVoiceStatus('Mikrofon tu není dostupný — karta použije offline hlas aplikace.');
      return;
    }

    const recBtn = document.getElementById('cs-btn-record');
    isRecording = true;
    if (recBtn) recBtn.classList.add('is-recording');

    // Nejprve si vyžádáme mikrofon, ať se dialog prohlížeče neobjeví uprostřed odpočtu
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      if (!isRecording) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      activeStream = stream;
      let count = 3;
      const step = () => {
        if (!isRecording) return;
        if (count > 0) {
          setVoiceStatus(`Připrav se… ${count}`);
          if (recBtn) recBtn.textContent = `${count}…`;
          count -= 1;
          recordCountdownTimer = setTimeout(step, 550);
          return;
        }
        beginActualRecording(stream);
      };
      step();
    }).catch(() => {
      stopRecordingPipeline();
      setVoiceStatus('Mikrofon nebyl povolen — karta klidně použije hlas aplikace.');
    });
  }

  function beginActualRecording(stream) {
    const recBtn = document.getElementById('cs-btn-record');
    const chunks = [];
    try {
      mediaRecorder = new MediaRecorder(stream);
    } catch (err) {
      stopRecordingPipeline();
      setVoiceStatus('Tento prohlížeč nepodporuje nahrávání — použije se hlas aplikace.');
      return;
    }

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    mediaRecorder.onstop = async () => {
      const streamToStop = activeStream;
      activeStream = null;
      if (streamToStop) {
        try { streamToStop.getTracks().forEach((t) => t.stop()); } catch (err) { /* ignore */ }
      }
      isRecording = false;
      if (recBtn) {
        if (global.KlidnaIcons) global.KlidnaIcons.setButton(recBtn, 'mic', 'Nahrát (3·2·1)');
        else recBtn.textContent = 'Nahrát (3·2·1)';
        recBtn.classList.remove('is-recording');
      }
      if (chunks.length === 0) return;

      const rawBlob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
      setVoiceStatus('Vyrovnávám hlasitost nahrávky…');
      try {
        const res = await global.KlidnaMedia.normalizeRecordedBlob(rawBlob);
        if (pendingAudioUrl) {
          try { URL.revokeObjectURL(pendingAudioUrl); } catch (err) { /* ignore */ }
        }
        pendingAudioBlob = res.blob;
        pendingAudioDurationMs = res.durationMs || 1000;
        pendingAudioUrl = URL.createObjectURL(res.blob);
        audioCleared = false;
        const sec = (pendingAudioDurationMs / 1000).toFixed(1).replace('.', ',');
        setVoiceStatus(`✓ Hlas nahraný a vyrovnaný (${sec} s). Můžeš si ho přehrát.`);
      } catch (err) {
        setVoiceStatus('Nahrávku se nepodařilo zpracovat — zkus to znovu.');
      }
    };

    mediaRecorder.start();
    if (recBtn) {
      if (global.KlidnaIcons) global.KlidnaIcons.setButton(recBtn, 'stop', 'Hotovo (mluv!)');
      else recBtn.textContent = 'Hotovo (mluv!)';
    }
    setVoiceStatus('Nahrávám — řekni slovo zřetelně (max. 3,5 s)…');
    recordStopTimer = setTimeout(() => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
      }
    }, MAX_RECORD_MS);
  }

  function playCurrentVoicePreview() {
    if (pendingAudioUrl) {
      const a = new Audio(pendingAudioUrl);
      a.play().catch(() => {});
      return;
    }
    if (!audioCleared && session && session.key && global.KlidnaMedia.hasAudio(session.key)) {
      global.KlidnaMedia.playCustomAudioOnly(session.key);
      return;
    }
    const spokenInp = document.getElementById('cs-input-spoken');
    const wordInp = document.getElementById('cs-input-word');
    const customSpoken = spokenInp ? spokenInp.value.trim() : '';
    const txt = customSpoken
      || ((session && (session.isNew || session.isCustom) && wordInp && wordInp.value.trim())
        ? wordInp.value.trim()
        : (session ? session.word : ''));
    if (txt && global.KlidnaAudio) {
      global.KlidnaAudio.speak(txt, { kind: customSpoken ? 'phrase' : 'word' });
    }
  }

  /* ---------- Události modalu ---------- */

  function bindModalEvents() {
    const closeBtn = document.getElementById('cs-btn-close');
    const cancelBtn = document.getElementById('cs-btn-cancel');
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (cancelBtn) cancelBtn.addEventListener('click', close);

    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });

    const btnCam = document.getElementById('cs-btn-camera');
    const btnGal = document.getElementById('cs-btn-gallery');
    const fileCam = document.getElementById('cs-file-camera');
    const fileGal = document.getElementById('cs-file-gallery');

    if (btnCam && fileCam) btnCam.addEventListener('click', () => { fileCam.value = ''; fileCam.click(); });
    if (btnGal && fileGal) btnGal.addEventListener('click', () => { fileGal.value = ''; fileGal.click(); });
    if (fileCam) fileCam.addEventListener('change', () => { if (fileCam.files && fileCam.files[0]) handleSelectedFile(fileCam.files[0]); });
    if (fileGal) fileGal.addEventListener('change', () => { if (fileGal.files && fileGal.files[0]) handleSelectedFile(fileGal.files[0]); });

    const cropBox = document.getElementById('cs-crop-box');
    const cropCanvas = document.getElementById('cs-crop-canvas');

    if (cropBox) {
      cropBox.addEventListener('dragover', (ev) => { ev.preventDefault(); cropBox.classList.add('is-dragover'); });
      cropBox.addEventListener('dragleave', () => cropBox.classList.remove('is-dragover'));
      cropBox.addEventListener('drop', (ev) => {
        ev.preventDefault();
        cropBox.classList.remove('is-dragover');
        if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
          handleSelectedFile(ev.dataTransfer.files[0]);
        }
      });
    }

    if (cropCanvas) {
      cropCanvas.addEventListener('pointerdown', (ev) => {
        if (!cropImg) return;
        cropDragging = true;
        dragLastX = ev.clientX;
        dragLastY = ev.clientY;
        if (cropCanvas.setPointerCapture) {
          try { cropCanvas.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        }
      });
      cropCanvas.addEventListener('pointermove', (ev) => {
        if (!cropDragging || !cropImg) return;
        cropOffX += (ev.clientX - dragLastX);
        cropOffY += (ev.clientY - dragLastY);
        dragLastX = ev.clientX;
        dragLastY = ev.clientY;
        cropDirty = true;
        drawCropCanvas();
      });
      const stopDrag = () => { cropDragging = false; };
      cropCanvas.addEventListener('pointerup', stopDrag);
      cropCanvas.addEventListener('pointercancel', stopDrag);
    }

    const zoomRange = document.getElementById('cs-zoom-range');
    if (zoomRange) {
      zoomRange.addEventListener('input', () => {
        cropZoom = Number(zoomRange.value) || 1;
        cropDirty = true;
        drawCropCanvas();
      });
    }

    const btnPickSym = document.getElementById('cs-btn-pick-symbol');
    if (btnPickSym) {
      btnPickSym.addEventListener('click', () => {
        symbolPickerOpen = !symbolPickerOpen;
        renderSymbolPicker();
      });
    }

    const symSearch = document.getElementById('cs-symbol-search');
    if (symSearch) {
      symSearch.addEventListener('input', () => {
        if (symbolSearchTimer) clearTimeout(symbolSearchTimer);
        symbolSearchTimer = setTimeout(() => {
          symbolPickerQuery = symSearch.value || '';
          renderSymbolPicker();
        }, 100);
      });
    }

    const symClear = document.getElementById('cs-symbol-clear');
    if (symClear) {
      symClear.addEventListener('click', () => applyChosenSymbol(''));
    }

    const symCats = document.getElementById('cs-symbol-cats');
    if (symCats) {
      symCats.addEventListener('click', (ev) => {
        const b = ev.target && ev.target.closest ? ev.target.closest('[data-cs-sym-cat]') : null;
        if (!b) return;
        symbolPickerGroup = b.dataset.csSymCat || 'Vše';
        renderSymbolPicker();
      });
    }

    const symGrid = document.getElementById('cs-symbol-grid');
    if (symGrid) {
      symGrid.addEventListener('click', (ev) => {
        const b = ev.target && ev.target.closest ? ev.target.closest('[data-cs-sym-key]') : null;
        if (!b) return;
        applyChosenSymbol(b.dataset.csSymKey || '');
      });
    }

    const btnBrighten = document.getElementById('cs-btn-brighten');
    if (btnBrighten) {
      btnBrighten.addEventListener('click', () => {
        cropBrighten = !cropBrighten;
        cropDirty = true;
        btnBrighten.setAttribute('aria-pressed', cropBrighten ? 'true' : 'false');
        drawCropCanvas();
      });
    }

    const btnResetImg = document.getElementById('cs-btn-reset-img');
    if (btnResetImg) {
      btnResetImg.addEventListener('click', () => {
        cropImg = null;
        cropDirty = false;
        cropCleared = true;
        cropBrighten = false;
        if (btnBrighten) btnBrighten.setAttribute('aria-pressed', 'false');
        syncModeButtons();
        drawCropCanvas();
        setStatusMsg('Vrácen původní piktogram (pro potvrzení klikni na Uložit).');
      });
    }

    const segMode = document.getElementById('cs-seg-mode');
    if (segMode) {
      segMode.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-cs-mode]') : null;
        if (!btn) return;
        setSelectedDisplayMode(btn.dataset.csMode);
      });
    }

    const btnRec = document.getElementById('cs-btn-record');
    if (btnRec) btnRec.addEventListener('click', startCountdownAndRecord);

    const btnPlay = document.getElementById('cs-btn-play-voice');
    if (btnPlay) btnPlay.addEventListener('click', playCurrentVoicePreview);

    const btnClearVoice = document.getElementById('cs-btn-clear-voice');
    if (btnClearVoice) {
      btnClearVoice.addEventListener('click', () => {
        if (pendingAudioUrl) {
          try { URL.revokeObjectURL(pendingAudioUrl); } catch (err) { /* ignore */ }
        }
        pendingAudioBlob = null;
        pendingAudioUrl = '';
        audioCleared = true;
        setVoiceStatus('Karta použije offline hlas aplikace (Kasandra / Jirka).');
      });
    }

    const btnSave = document.getElementById('cs-btn-save');
    if (btnSave) btnSave.addEventListener('click', saveAndClose);

    const btnDel = document.getElementById('cs-btn-delete-card');
    if (btnDel) {
      btnDel.addEventListener('click', async () => {
        if (!session || !session.isCustom || !session.customId) return;
        // 2klik pojistka proti nechtěnému smazání vlastní karty i s fotkou a hlasem
        if (!deleteArmed) {
          deleteArmed = true;
          btnDel.classList.add('is-delete-armed');
          if (global.KlidnaIcons) global.KlidnaIcons.setButton(btnDel, 'warn', 'Opravdu smazat?');
          else btnDel.textContent = 'Opravdu smazat?';
          setStatusMsg('Klikni ještě jednou pro trvalé smazání karty.');
          if (deleteArmTimer) clearTimeout(deleteArmTimer);
          deleteArmTimer = setTimeout(() => resetDeleteArm(), 3500);
          return;
        }
        resetDeleteArm();
        const st = global.KlidnaStorage.getState();
        st.customWords = (st.customWords || []).filter((w) => w.id !== session.customId);
        if (session.key && st.aac) {
          if (st.aac.spokenOverrides && session.key in st.aac.spokenOverrides) {
            delete st.aac.spokenOverrides[session.key];
          }
          if (Array.isArray(st.aac.hiddenIds)) {
            st.aac.hiddenIds = st.aac.hiddenIds.filter((k) => k !== session.key);
          }
        }
        global.KlidnaStorage.save();
        if (session.key) {
          await global.KlidnaMedia.deleteImage(session.key);
          await global.KlidnaMedia.deleteAudio(session.key);
        }
        const cb = session.onSaved;
        close();
        if (typeof cb === 'function') cb({ deleted: true });
      });
    }
  }

  /* ---------- Otevření, uložení a zavření ---------- */

  function open(opts) {
    ensureModal();
    populateSelects();
    stopRecordingPipeline();

    const o = opts || {};
    const wordText = String(o.word || '').trim();
    const key = o.key ? global.KlidnaMedia.normalizeKey(o.key) : global.KlidnaMedia.makeWordKey(wordText);

    session = {
      key,
      word: wordText,
      spokenText: String(o.spokenText || '').trim(),
      symbolKey: String(o.symbolKey || '').trim(),
      fallbackSvg: o.fallbackSvg || '',
      aacRole: o.aacRole || 'noun',
      category: o.category || 'Moje karty',
      isNew: Boolean(o.isNew),
      isCustom: Boolean(o.isCustom),
      customId: o.customId || '',
      hideVoice: Boolean(o.hideVoice),
      onSaved: typeof o.onSaved === 'function' ? o.onSaved : null
    };

    // Reset dočasného stavu
    resetDeleteArm();
    selectedSymbolKey = session.symbolKey;
    symbolPickerOpen = false;
    symbolPickerGroup = 'Vše';
    symbolPickerQuery = '';
    const symSearchEl = document.getElementById('cs-symbol-search');
    if (symSearchEl) symSearchEl.value = '';
    cropImg = null;
    cropZoom = 1;
    cropOffX = 0;
    cropOffY = 0;
    cropBrighten = false;
    cropDirty = false;
    cropCleared = false;
    if (pendingAudioUrl) {
      try { URL.revokeObjectURL(pendingAudioUrl); } catch (err) { /* ignore */ }
    }
    pendingAudioBlob = null;
    pendingAudioUrl = '';
    pendingAudioDurationMs = 0;
    audioCleared = false;

    const titleEl = document.getElementById('cs-modal-title');
    if (titleEl) {
      if (global.KlidnaIcons) {
        global.KlidnaIcons.setButton(titleEl, session.isNew ? 'plus' : 'camera', session.isNew ? 'Nová vlastní karta' : `Upravit kartu: „${session.word || 'Karta'}“`);
      } else {
        titleEl.textContent = session.isNew ? 'Nová vlastní karta' : `Upravit kartu: „${session.word || 'Karta'}“`;
      }
    }

    const metaRow = document.getElementById('cs-meta-row');
    const showMeta = session.isNew || session.isCustom;
    if (metaRow) metaRow.classList.toggle('hidden', !showMeta);

    const wordInp = document.getElementById('cs-input-word');
    const spokenInp = document.getElementById('cs-input-spoken');
    const spokenRow = document.getElementById('cs-spoken-row');
    const catSel = document.getElementById('cs-select-cat');
    const roleSel = document.getElementById('cs-select-role');
    if (wordInp) wordInp.value = session.word;
    if (spokenRow) spokenRow.classList.toggle('hidden', session.hideVoice);
    if (spokenInp) spokenInp.value = session.spokenText || '';
    if (catSel) catSel.value = CATEGORY_OPTIONS.includes(session.category) ? session.category : 'Moje karty';
    if (roleSel) roleSel.value = ROLE_OPTIONS.some((r) => r.key === session.aacRole) ? session.aacRole : 'noun';

    const btnPickSym = document.getElementById('cs-btn-pick-symbol');
    if (btnPickSym) btnPickSym.classList.toggle('hidden', !showMeta);
    renderSymbolPicker();

    const voiceSec = document.getElementById('cs-voice-section');
    if (voiceSec) voiceSec.classList.toggle('hidden', session.hideVoice);

    const delBtn = document.getElementById('cs-btn-delete-card');
    if (delBtn) delBtn.classList.toggle('hidden', !session.isCustom || session.isNew);

    const btnBrighten = document.getElementById('cs-btn-brighten');
    if (btnBrighten) btnBrighten.setAttribute('aria-pressed', 'false');

    const fallbackEl = document.getElementById('cs-svg-fallback');
    if (fallbackEl) {
      const camIco = global.KlidnaIcons ? global.KlidnaIcons.svg('camera') : '';
      fallbackEl.innerHTML = session.fallbackSvg || `<span class="cs-empty-pic">${camIco}</span>`;
    }

    const curMode = session.key ? global.KlidnaMedia.getCardDisplayMode(session.key) : 'bridge';
    setSelectedDisplayMode(curMode);

    // Načtení případné existující fotky
    const existingUrl = session.key ? global.KlidnaMedia.getImageUrl(session.key) : '';
    if (existingUrl) {
      loadImageFromSrc(existingUrl, false);
    } else {
      const hint = document.getElementById('cs-crop-hint');
      if (hint) hint.textContent = 'Přetáhni fotku sem, nebo klikni na „Vyfotit“ / „Z galerie“.';
      syncModeButtons();
      drawCropCanvas();
    }

    // Stav hlasu
    if (session.key && global.KlidnaMedia.hasAudio(session.key)) {
      setVoiceStatus('✓ Uložena vlastní nahrávka rodiče (klikni na ▶ Přehrát).');
    } else {
      setVoiceStatus('Používá se offline hlas aplikace (Kasandra / Jirka).');
    }
    setStatusMsg('');

    modalEl.classList.remove('hidden');
    if (showMeta && wordInp && session.isNew) {
      setTimeout(() => wordInp.focus(), 50);
    }
  }

  async function saveAndClose() {
    if (!session) return;
    stopRecordingPipeline();

    const oldKey = session.key;
    let finalWord = session.word;
    let finalKey = session.key;
    let finalCategory = session.category;
    let finalRole = session.aacRole;
    const spokenInp = document.getElementById('cs-input-spoken');
    const finalSpoken = (!session.hideVoice && spokenInp) ? spokenInp.value.trim().slice(0, 80) : '';

    if (session.isNew || session.isCustom) {
      const wordInp = document.getElementById('cs-input-word');
      const catSel = document.getElementById('cs-select-cat');
      const roleSel = document.getElementById('cs-select-role');
      finalWord = wordInp ? wordInp.value.trim().slice(0, 28) : '';
      if (!finalWord) {
        setStatusMsg('Napiš prosím slovo na kartu (např. Babička).');
        if (wordInp) wordInp.focus();
        return;
      }
      finalCategory = catSel ? catSel.value : 'Moje karty';
      finalRole = roleSel ? roleSel.value : 'noun';
      finalKey = global.KlidnaMedia.makeWordKey(finalWord);

      // Při přejmenování vlastní karty čistě přemigrujeme fotku, hlas i metadata na nový klíč (0 sirotků v IDB)
      if (!session.isNew && oldKey && finalKey && oldKey !== finalKey && typeof global.KlidnaMedia.migrateKey === 'function') {
        await global.KlidnaMedia.migrateKey(oldKey, finalKey);
      }

      const st = global.KlidnaStorage.getState();
      if (!Array.isArray(st.customWords)) st.customWords = [];
      if (session.isNew) {
        const newId = `cw-${Date.now()}`;
        st.customWords.push({
          id: newId,
          slovo: finalWord,
          kategorie: finalCategory,
          aacRole: finalRole,
          mediaKey: finalKey,
          spokenText: finalSpoken,
          symbolKey: selectedSymbolKey
        });
      } else {
        const existing = st.customWords.find((w) => w.id === session.customId);
        if (existing) {
          existing.slovo = finalWord;
          existing.kategorie = finalCategory;
          existing.aacRole = finalRole;
          existing.mediaKey = finalKey;
          existing.spokenText = finalSpoken;
          existing.symbolKey = selectedSymbolKey;
        }
      }
      global.KlidnaStorage.save();
    }

    if (!finalKey) {
      close();
      return;
    }

    // 0. Uložení volitelného mluveného textu (funguje pro vlastní i vestavěné karty!)
    if (!session.hideVoice && global.KlidnaStorage) {
      const st = global.KlidnaStorage.getState();
      if (!st.aac || typeof st.aac !== 'object') st.aac = {};
      if (!st.aac.spokenOverrides || typeof st.aac.spokenOverrides !== 'object') st.aac.spokenOverrides = {};
      if (finalSpoken) {
        st.aac.spokenOverrides[finalKey] = finalSpoken;
      } else if (finalKey in st.aac.spokenOverrides) {
        delete st.aac.spokenOverrides[finalKey];
      }
      global.KlidnaStorage.save();
    }

    // 1. Uložení nebo smazání fotky
    if (cropCleared) {
      await global.KlidnaMedia.deleteImage(finalKey);
    } else if (cropImg && (cropDirty || session.isNew || !global.KlidnaMedia.hasImage(finalKey))) {
      const dataUrl = exportCroppedDataUrl();
      if (dataUrl) await global.KlidnaMedia.saveImage(finalKey, dataUrl);
    }

    // 2. Režim zobrazení (Fading)
    if (cropImg && session.fallbackSvg) {
      global.KlidnaMedia.setCardDisplayMode(finalKey, getSelectedDisplayMode());
    } else if (cropImg && !session.fallbackSvg) {
      global.KlidnaMedia.setCardDisplayMode(finalKey, 'photo');
    }

    // 3. Uložení nebo smazání hlasu rodiče
    if (audioCleared) {
      await global.KlidnaMedia.deleteAudio(finalKey);
    } else if (pendingAudioBlob) {
      await global.KlidnaMedia.saveAudio(finalKey, pendingAudioBlob, pendingAudioDurationMs);
    }

    const cb = session.onSaved;
    const result = {
      saved: true,
      key: finalKey,
      word: finalWord,
      spokenText: finalSpoken,
      symbolKey: selectedSymbolKey,
      category: finalCategory,
      aacRole: finalRole
    };
    close();
    if (typeof cb === 'function') cb(result);
  }

  function close() {
    stopRecordingPipeline();
    resetDeleteArm();
    if (symbolSearchTimer) {
      clearTimeout(symbolSearchTimer);
      symbolSearchTimer = null;
    }
    symbolPickerOpen = false;
    if (pendingAudioUrl) {
      try { URL.revokeObjectURL(pendingAudioUrl); } catch (err) { /* ignore */ }
      pendingAudioUrl = '';
    }
    pendingAudioBlob = null;
    if (modalEl) modalEl.classList.add('hidden');
    session = null;
  }

  global.KlidnaCardStudio = {
    open,
    close
  };
})(window);
