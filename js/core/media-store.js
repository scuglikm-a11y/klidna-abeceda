/* ==========================================================================
   JÁDRO: Sdílené lokální úložiště médií (IndexedDB + RAM cache + Web Audio)
   - Ukládá vlastní zmenšené fotky (~30 KB) a hlasové nahrávky rodiče (WAV)
     výhradně lokálně v prohlížeči/tabletu (100 % offline, 0 síťových volání).
   - RAM cache po init() zajišťuje okamžité synchronní vykreslení napříč
     všemi moduly (AAK komunikátor, Skládání vět, Opisování, Odměny plánu).
   - Obsahuje Web Audio API normalizaci hlasitosti nahrávek rodiče + tiché
     oříznutí začátku/konce a univerzální 16-bit mono WAV kodér.
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_NAME = 'klidna_v2_media_db';
  const DB_VERSION = 1;
  const IMG_STORE = 'images';
  const AUD_STORE = 'audio';

  let dbPromise = null;
  let initialized = false;
  let activeVoiceAudio = null;

  // Rychlá RAM cache pro synchronní vykreslování bez blikání
  const imageCache = new Map(); // key -> { dataUrl, bytes, updatedAt }
  const audioCache = new Map(); // key -> { blob, url, bytes, durationMs, updatedAt }
  const changeListeners = new Set();

  /* ---------- Normalizace klíčů (sjednocení napříč všemi moduly) ---------- */

  function stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function makeWordKey(word) {
    const slug = stripDiacritics(word);
    return slug ? `word:${slug}` : '';
  }

  function makeRewardKey(rewardId) {
    const slug = stripDiacritics(rewardId);
    return slug ? `reward:${slug}` : '';
  }

  function normalizeKey(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('word:') || s.startsWith('reward:') || s.startsWith('custom:')) {
      const idx = s.indexOf(':');
      const prefix = s.slice(0, idx + 1);
      const rest = stripDiacritics(s.slice(idx + 1));
      return rest ? `${prefix}${rest}` : '';
    }
    return makeWordKey(s);
  }

  function notifyChange(detail) {
    changeListeners.forEach((fn) => {
      try { fn(detail || {}); } catch (err) { /* ignore */ }
    });
  }

  function onChange(fn) {
    if (typeof fn === 'function') changeListeners.add(fn);
    return () => changeListeners.delete(fn);
  }

  /* ---------- IndexedDB vrstva (s bezpečným fallbackem bez IDB) ---------- */

  function openDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(IMG_STORE)) {
            db.createObjectStore(IMG_STORE, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(AUD_STORE)) {
            db.createObjectStore(AUD_STORE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function readAllFromStore(db, storeName) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch (err) {
        resolve([]);
      }
    });
  }

  function putInStore(db, storeName, record) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  }

  function deleteFromStore(db, storeName, key) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  }

  async function init() {
    if (initialized) return getStats();
    initialized = true;
    const db = await openDb();
    if (!db) return getStats();

    const [imgs, auds] = await Promise.all([
      readAllFromStore(db, IMG_STORE),
      readAllFromStore(db, AUD_STORE)
    ]);

    imgs.forEach((rec) => {
      if (rec && rec.key && typeof rec.dataUrl === 'string' && rec.dataUrl.startsWith('data:image/')) {
        imageCache.set(rec.key, {
          dataUrl: rec.dataUrl,
          bytes: Number(rec.bytes) || rec.dataUrl.length,
          updatedAt: rec.updatedAt || Date.now()
        });
      }
    });

    auds.forEach((rec) => {
      if (rec && rec.key && rec.blob) {
        const url = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
          ? URL.createObjectURL(rec.blob)
          : '';
        audioCache.set(rec.key, {
          blob: rec.blob,
          url,
          bytes: Number(rec.bytes) || rec.blob.size || 0,
          durationMs: Number(rec.durationMs) || 0,
          updatedAt: rec.updatedAt || Date.now()
        });
      }
    });

    notifyChange({ type: 'init' });
    return getStats();
  }

  /* ---------- Operace nad fotkami ---------- */

  function sanitizeDataUrl(val) {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  async function saveImage(rawKey, dataUrl) {
    const key = normalizeKey(rawKey);
    const cleanUrl = sanitizeDataUrl(dataUrl);
    if (!key || !cleanUrl) return false;

    const bytes = Math.round((cleanUrl.length * 3) / 4);
    const rec = { key, dataUrl: cleanUrl, bytes, updatedAt: Date.now() };
    imageCache.set(key, { dataUrl: cleanUrl, bytes, updatedAt: rec.updatedAt });

    const db = await openDb();
    if (db) await putInStore(db, IMG_STORE, rec);
    notifyChange({ type: 'image-saved', key });
    return true;
  }

  async function deleteImage(rawKey) {
    const key = normalizeKey(rawKey);
    if (!key) return false;
    imageCache.delete(key);
    const db = await openDb();
    if (db) await deleteFromStore(db, IMG_STORE, key);
    notifyChange({ type: 'image-deleted', key });
    return true;
  }

  function hasImage(rawKey) {
    const key = normalizeKey(rawKey);
    return Boolean(key && imageCache.has(key));
  }

  function getImageUrl(rawKey) {
    const key = normalizeKey(rawKey);
    const entry = key ? imageCache.get(key) : null;
    return entry ? entry.dataUrl : '';
  }

  function getAllImageKeys() {
    return Array.from(imageCache.keys());
  }

  /* ---------- Režim zobrazení (4stupňový žebřík: 📸 → 📸+🎨 → 🎨+📸 → 🎨) ---------- */

  const DISPLAY_MODES = ['photo', 'bridge', 'bridge_reverse', 'svg'];
  const PROMOTE_THRESHOLD = 15; // Tiché doporučení rodiči po 15 použitích (nikdy nemění samo!)

  function getCardDisplayMode(rawKey) {
    const key = normalizeKey(rawKey);
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    const modes = (st && st.aac && st.aac.cardModes) ? st.aac.cardModes : {};
    const specific = key ? modes[key] : '';
    if (DISPLAY_MODES.includes(specific)) return specific;
    const defMode = (st && st.aac && DISPLAY_MODES.includes(st.aac.defaultDisplayMode))
      ? st.aac.defaultDisplayMode
      : 'bridge';
    return defMode;
  }

  function setCardDisplayMode(rawKey, mode) {
    const key = normalizeKey(rawKey);
    if (!key || !DISPLAY_MODES.includes(mode)) return;
    if (!global.KlidnaStorage) return;
    const st = global.KlidnaStorage.getState();
    if (!st.aac || typeof st.aac !== 'object') {
      st.aac = { density: 'classic', showSentenceBar: true, defaultDisplayMode: 'bridge', cardModes: {}, cardUsage: {} };
    }
    if (!st.aac.cardModes || typeof st.aac.cardModes !== 'object') st.aac.cardModes = {};
    st.aac.cardModes[key] = mode;
    global.KlidnaStorage.save();
    notifyChange({ type: 'mode-changed', key, mode });
  }

  function getNextDisplayMode(mode) {
    const idx = DISPLAY_MODES.indexOf(mode);
    if (idx < 0 || idx >= DISPLAY_MODES.length - 1) return null;
    return DISPLAY_MODES[idx + 1];
  }

  function getCardUsage(rawKey) {
    const key = normalizeKey(rawKey);
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    if (!key || !st || !st.aac || !st.aac.cardUsage) return 0;
    return Math.max(0, Math.floor(Number(st.aac.cardUsage[key]) || 0));
  }

  function recordCardUsage(rawKey, delta) {
    const key = normalizeKey(rawKey);
    if (!key || !global.KlidnaStorage) return 0;
    // Zaznamenáváme jen u karet, které mají vlastní fotku (pro Žebřík abstrakce)
    if (!hasImage(key)) return 0;
    const st = global.KlidnaStorage.getState();
    if (!st.aac || typeof st.aac !== 'object') {
      st.aac = { density: 'classic', showSentenceBar: true, defaultDisplayMode: 'bridge', cardModes: {}, cardUsage: {} };
    }
    if (!st.aac.cardUsage || typeof st.aac.cardUsage !== 'object') st.aac.cardUsage = {};
    const step = Number.isFinite(Number(delta)) ? Math.max(1, Math.floor(Number(delta))) : 1;
    const nextVal = Math.min(9999, (Math.floor(Number(st.aac.cardUsage[key]) || 0)) + step);
    st.aac.cardUsage[key] = nextVal;
    global.KlidnaStorage.save();
    return nextVal;
  }

  function resetCardUsage(rawKey) {
    const key = normalizeKey(rawKey);
    if (!key || !global.KlidnaStorage) return;
    const st = global.KlidnaStorage.getState();
    if (st && st.aac && st.aac.cardUsage && key in st.aac.cardUsage) {
      delete st.aac.cardUsage[key];
      global.KlidnaStorage.save();
    }
  }

  /**
   * Synchronní vykreslení vizuálu karty napříč všemi moduly:
   * - bez vlastní fotky -> vrátí fallbackSvg
   * - s fotkou + 'photo' -> jen fotka
   * - s fotkou + 'bridge' -> velká fotka + malý kulatý odznak fallbackSvg
   * - s fotkou + 'bridge_reverse' -> velký fallbackSvg + malá kulatá fotka v rohu (Obrácený můstek!)
   * - režim 'svg' -> vrátí fallbackSvg (pokud existuje), jinak fotku
   */
  function renderVisualHtml(rawKey, fallbackSvg, opts) {
    const options = opts || {};
    const imgUrl = getImageUrl(rawKey);
    const safeSvg = typeof fallbackSvg === 'string' ? fallbackSvg : '';
    const mode = options.forceMode || getCardDisplayMode(rawKey);

    if (!imgUrl) {
      return safeSvg;
    }

    if (mode === 'svg' && safeSvg) {
      return safeSvg;
    }

    const imgClass = options.imgClass ? `card-custom-photo ${options.imgClass}` : 'card-custom-photo';
    const imgHtml = `<img class="${imgClass}" src="${imgUrl}" alt="" draggable="false">`;

    if (mode === 'bridge_reverse' && safeSvg) {
      if (options.noBridgeBadge) return safeSvg;
      return `<span class="card-visual-bridge card-visual-bridge-rev"><span class="card-bridge-svg-main" aria-hidden="true">${safeSvg}</span><span class="card-bridge-photo-badge" aria-hidden="true"><img src="${imgUrl}" alt="" draggable="false"></span></span>`;
    }

    if (mode === 'bridge' && safeSvg && !options.noBridgeBadge) {
      return `<span class="card-visual-bridge">${imgHtml}<span class="card-bridge-badge" aria-hidden="true">${safeSvg}</span></span>`;
    }
    return `<span class="card-visual-photo-wrap">${imgHtml}</span>`;
  }

  /* ---------- Studiová normalizace hlasu rodiče (Web Audio API → 16-bit WAV) ---------- */

  /**
   * Ořízne úvodní a koncové ticho, normalizuje hlasitost na konzistentní úroveň
   * (aby hlas rodiče nebyl tišší než Kasandra) a zakóduje čistý 16-bit mono WAV.
   * Čistě výpočetní funkce — funguje v prohlížeči i v Node.js testech.
   */
  function normalizeAndEncodeWav(inputSamples, sampleRate, opts) {
    const options = opts || {};
    const sr = Math.max(8000, Math.min(48000, Number(sampleRate) || 22050));
    const maxSec = Number(options.maxSeconds) || 4.0;
    const targetPeak = Number(options.targetPeak) || 0.88;
    const targetRms = Number(options.targetRms) || 0.22;
    const silenceThresh = Number(options.silenceThreshold) || 0.014;

    if (!inputSamples || inputSamples.length === 0) {
      return { wavBytes: new Uint8Array(44), durationMs: 0, gainApplied: 1 };
    }

    // 1. Oříznutí úvodního a koncového ticha (s rezervou 60 ms)
    const padSamples = Math.round(sr * 0.06);
    let startIdx = 0;
    let endIdx = inputSamples.length - 1;
    while (startIdx < endIdx && Math.abs(inputSamples[startIdx]) < silenceThresh) startIdx += 1;
    while (endIdx > startIdx && Math.abs(inputSamples[endIdx]) < silenceThresh) endIdx -= 1;

    if (endIdx <= startIdx + Math.round(sr * 0.05)) {
      // Pokud byla nahrávka skoro celá tichá, ponecháme původní (max 3 s)
      startIdx = 0;
      endIdx = Math.min(inputSamples.length - 1, Math.round(sr * 3));
    } else {
      startIdx = Math.max(0, startIdx - padSamples);
      endIdx = Math.min(inputSamples.length - 1, endIdx + padSamples);
    }

    const maxLen = Math.round(sr * maxSec);
    const trimmedLen = Math.min(maxLen, Math.max(1, endIdx - startIdx + 1));

    // 2. Výpočet RMS + peaku (pro vyrovnání tichého i hlasitého mikrofonu)
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < trimmedLen; i++) {
      const v = inputSamples[startIdx + i];
      const av = Math.abs(v);
      if (av > peak) peak = av;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / trimmedLen);

    let gain = 1;
    if (peak > 0.002) {
      const rmsGain = rms > 0.001 ? (targetRms / rms) : 1;
      const peakCapGain = targetPeak / peak;
      // Nikdy nepřebudit (max 8× zesílení) a hlídat soft-clipping kolem peaku
      gain = Math.min(8.0, Math.max(0.25, Math.min(rmsGain, peakCapGain * 1.18)));
    }

    // 3. Krátký fade-in / fade-out (10 ms) + soft limiter + doběh 80 ms ticha
    const fadeLen = Math.min(Math.round(sr * 0.01), Math.floor(trimmedLen / 4));
    const tailPad = Math.round(sr * 0.08);
    const totalSamples = trimmedLen + tailPad;
    const dataByteLen = totalSamples * 2;
    const buf = new ArrayBuffer(44 + dataByteLen);
    const view = new DataView(buf);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataByteLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataByteLen, true);

    let offset = 44;
    for (let i = 0; i < trimmedLen; i++) {
      let s = inputSamples[startIdx + i] * gain;
      // Jemný tanh soft-limiter proti praskání špiček
      if (Math.abs(s) > 0.85) {
        s = Math.tanh(s * 1.1) * 0.94;
      }
      if (i < fadeLen) s *= (i / fadeLen);
      else if (i >= trimmedLen - fadeLen) s *= ((trimmedLen - 1 - i) / fadeLen);

      const clamped = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767), true);
      offset += 2;
    }
    // Zbytek (tailPad) zůstává 0 = čisté ticho

    const durationMs = Math.round((totalSamples / sr) * 1000);
    return { wavBytes: new Uint8Array(buf), durationMs, gainApplied: Number(gain.toFixed(2)) };
  }

  /**
   * Zpracuje nahraný Blob z MediaRecorderu -> dekóduje -> převzorkuje na 22 050 Hz mono -> normalizuje -> vrátí WAV Blob.
   */
  async function normalizeRecordedBlob(rawBlob) {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) {
      return { blob: rawBlob, durationMs: 1200, normalized: false };
    }
    const ctx = new AudioCtx();
    try {
      const arrayBuf = await rawBlob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      const ch0 = decoded.getChannelData(0);

      // Jednoduché převzorkování na 22 050 Hz (šetří 50 % místa při 100 % srozumitelnosti hlasu)
      const targetSr = 22050;
      const ratio = decoded.sampleRate / targetSr;
      const outLen = Math.max(1, Math.round(ch0.length / ratio));
      const mono = new Float32Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const srcPos = i * ratio;
        const idx0 = Math.floor(srcPos);
        const idx1 = Math.min(ch0.length - 1, idx0 + 1);
        const frac = srcPos - idx0;
        mono[i] = ch0[idx0] * (1 - frac) + ch0[idx1] * frac;
      }

      const { wavBytes, durationMs, gainApplied } = normalizeAndEncodeWav(mono, targetSr);
      const wavBlob = new Blob([wavBytes], { type: 'audio/wav' });
      return { blob: wavBlob, durationMs, gainApplied, normalized: true };
    } finally {
      try { await ctx.close(); } catch (err) { /* ignore */ }
    }
  }

  /* ---------- Operace nad vlastním hlasem karty ---------- */

  async function saveAudio(rawKey, blob, durationMs) {
    const key = normalizeKey(rawKey);
    if (!key || !blob) return false;

    const prev = audioCache.get(key);
    if (prev && prev.url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try { URL.revokeObjectURL(prev.url); } catch (err) { /* ignore */ }
    }

    const url = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
      ? URL.createObjectURL(blob)
      : '';
    const bytes = blob.size || 0;
    const rec = { key, blob, bytes, durationMs: Number(durationMs) || 0, updatedAt: Date.now() };
    audioCache.set(key, { blob, url, bytes, durationMs: rec.durationMs, updatedAt: rec.updatedAt });

    const db = await openDb();
    if (db) await putInStore(db, AUD_STORE, rec);
    notifyChange({ type: 'audio-saved', key });
    return true;
  }

  async function deleteAudio(rawKey) {
    const key = normalizeKey(rawKey);
    if (!key) return false;
    const prev = audioCache.get(key);
    if (prev && prev.url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try { URL.revokeObjectURL(prev.url); } catch (err) { /* ignore */ }
    }
    audioCache.delete(key);
    const db = await openDb();
    if (db) await deleteFromStore(db, AUD_STORE, key);
    notifyChange({ type: 'audio-deleted', key });
    return true;
  }

  function hasAudio(rawKey) {
    const key = normalizeKey(rawKey);
    return Boolean(key && audioCache.has(key));
  }

  /**
   * Přesune uloženou fotku, hlas i metadata ze starého klíče na nový
   * (např. při přejmenování vlastní karty v CardStudiu — nenechává sirotky v IDB).
   */
  async function migrateKey(oldRawKey, newRawKey) {
    const oldKey = normalizeKey(oldRawKey);
    const newKey = normalizeKey(newRawKey);
    if (!oldKey || !newKey || oldKey === newKey) return false;

    const oldImg = imageCache.get(oldKey);
    if (oldImg && oldImg.dataUrl) {
      if (!imageCache.has(newKey)) {
        await saveImage(newKey, oldImg.dataUrl);
      }
      await deleteImage(oldKey);
    }

    const oldAud = audioCache.get(oldKey);
    if (oldAud && oldAud.blob) {
      if (!audioCache.has(newKey)) {
        await saveAudio(newKey, oldAud.blob, oldAud.durationMs || 0);
      }
      await deleteAudio(oldKey);
    }

    if (global.KlidnaStorage) {
      const st = global.KlidnaStorage.getState();
      if (st && st.aac && typeof st.aac === 'object') {
        let touched = false;
        if (st.aac.cardModes && oldKey in st.aac.cardModes) {
          if (!(newKey in st.aac.cardModes)) st.aac.cardModes[newKey] = st.aac.cardModes[oldKey];
          delete st.aac.cardModes[oldKey];
          touched = true;
        }
        if (st.aac.cardUsage && oldKey in st.aac.cardUsage) {
          if (!(newKey in st.aac.cardUsage)) st.aac.cardUsage[newKey] = st.aac.cardUsage[oldKey];
          delete st.aac.cardUsage[oldKey];
          touched = true;
        }
        if (st.aac.spokenOverrides && oldKey in st.aac.spokenOverrides) {
          if (!(newKey in st.aac.spokenOverrides)) st.aac.spokenOverrides[newKey] = st.aac.spokenOverrides[oldKey];
          delete st.aac.spokenOverrides[oldKey];
          touched = true;
        }
        if (Array.isArray(st.aac.hiddenIds) && st.aac.hiddenIds.includes(oldKey)) {
          st.aac.hiddenIds = Array.from(new Set(st.aac.hiddenIds.map((k) => (k === oldKey ? newKey : k))));
          touched = true;
        }
        if (touched) global.KlidnaStorage.save();
      }
    }
    return true;
  }

  function stopVoicePlayback() {
    if (activeVoiceAudio) {
      try {
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
      } catch (err) { /* ignore */ }
      activeVoiceAudio = null;
    }
  }

  function playCustomAudioOnly(rawKey) {
    const key = normalizeKey(rawKey);
    const entry = key ? audioCache.get(key) : null;
    if (!entry || !entry.url || typeof Audio === 'undefined') {
      return Promise.resolve(false);
    }
    stopVoicePlayback();
    return new Promise((resolve) => {
      try {
        const audio = new Audio(entry.url);
        activeVoiceAudio = audio;
        const finish = (ok) => {
          if (activeVoiceAudio === audio) activeVoiceAudio = null;
          resolve(ok);
        };
        audio.onended = () => finish(true);
        audio.onerror = () => finish(false);
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => finish(false));
      } catch (err) {
        resolve(false);
      }
    });
  }

  /**
   * Přehraje hlas karty: přednostně vlastní normalizovaný hlas rodiče,
   * jinak plynule offline ONNX hlas (Kasandra/Jirka/Dětský).
   */
  async function playCardVoice(rawKey, fallbackText, speakOpts) {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : null;
    if (st && st.soundEnabled === false) return false;

    if (hasAudio(rawKey)) {
      if (global.KlidnaAudio && typeof global.KlidnaAudio.stopAll === 'function') {
        global.KlidnaAudio.stopAll();
      }
      const ok = await playCustomAudioOnly(rawKey);
      if (ok) return true;
    }
    if (fallbackText && global.KlidnaAudio && typeof global.KlidnaAudio.speak === 'function') {
      return global.KlidnaAudio.speak(fallbackText, speakOpts || { kind: 'word' });
    }
    return false;
  }

  /* ---------- Export & Import kompletních médií do přenosné zálohy (Etapa 5.27) ---------- */

  function uint8ToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    if (typeof btoa === 'function') return btoa(bin);
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    return '';
  }

  function base64ToUint8(b64) {
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    return null;
  }

  async function blobToDataUrl(blob) {
    if (!blob) return '';
    if (typeof blob.arrayBuffer === 'function') {
      try {
        const buf = await blob.arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));
        if (!b64) return '';
        const mime = /^audio\/(wav|x-wav|webm|ogg|mp4|mpeg)$/i.test(blob.type || '')
          ? blob.type.toLowerCase()
          : 'audio/wav';
        return `data:${mime};base64,${b64}`;
      } catch (_e) { /* fallback na FileReader */ }
    }
    if (typeof FileReader !== 'undefined') {
      return new Promise((resolve) => {
        try {
          const r = new FileReader();
          r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
          r.onerror = () => resolve('');
          r.readAsDataURL(blob);
        } catch (_e) {
          resolve('');
        }
      });
    }
    return '';
  }

  function dataUrlToAudioBlob(dataUrl) {
    if (typeof dataUrl !== 'string') return null;
    const m = dataUrl.trim().match(/^data:(audio\/(?:wav|x-wav|webm|ogg|mp4|mpeg));base64,([A-Za-z0-9+/=]+)$/i);
    if (!m) return null;
    try {
      const bytes = base64ToUint8(m[2]);
      if (!bytes || bytes.length === 0) return null;
      return new Blob([bytes], { type: m[1].toLowerCase() });
    } catch (_e) {
      return null;
    }
  }

  async function exportAllMedia() {
    const images = [];
    imageCache.forEach((entry, key) => {
      if (entry && typeof entry.dataUrl === 'string' && sanitizeDataUrl(entry.dataUrl)) {
        images.push({ key, dataUrl: entry.dataUrl });
      }
    });

    const audio = [];
    const audKeys = Array.from(audioCache.keys());
    for (let i = 0; i < audKeys.length; i++) {
      const key = audKeys[i];
      const entry = audioCache.get(key);
      if (entry && entry.blob) {
        const dataUrl = await blobToDataUrl(entry.blob);
        if (dataUrl) {
          audio.push({ key, dataUrl, durationMs: Number(entry.durationMs) || 0 });
        }
      }
    }
    return { version: 1, images, audio };
  }

  async function importAllMedia(bundle) {
    const res = { imagesImported: 0, audioImported: 0 };
    if (!bundle || typeof bundle !== 'object') return res;

    if (Array.isArray(bundle.images)) {
      const list = bundle.images.slice(0, 300);
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || typeof item.key !== 'string' || typeof item.dataUrl !== 'string') continue;
        const ok = await saveImage(item.key, item.dataUrl);
        if (ok) res.imagesImported += 1;
      }
    }

    if (Array.isArray(bundle.audio)) {
      const list = bundle.audio.slice(0, 300);
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || typeof item.key !== 'string' || typeof item.dataUrl !== 'string') continue;
        const blob = dataUrlToAudioBlob(item.dataUrl);
        if (!blob) continue;
        const ok = await saveAudio(item.key, blob, Number(item.durationMs) || 0);
        if (ok) res.audioImported += 1;
      }
    }
    return res;
  }

  /* ---------- Statistiky a čistý reset ---------- */

  function getStats() {
    let totalBytes = 0;
    imageCache.forEach((v) => { totalBytes += (v.bytes || 0); });
    audioCache.forEach((v) => { totalBytes += (v.bytes || 0); });
    return {
      imageCount: imageCache.size,
      audioCount: audioCache.size,
      totalBytes
    };
  }

  async function deleteAllMedia() {
    stopVoicePlayback();
    audioCache.forEach((v) => {
      if (v && v.url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(v.url); } catch (err) { /* ignore */ }
      }
    });
    imageCache.clear();
    audioCache.clear();

    if (dbPromise) {
      try {
        const db = await dbPromise;
        if (db) db.close();
      } catch (err) { /* ignore */ }
      dbPromise = null;
    }
    if (typeof indexedDB !== 'undefined') {
      await new Promise((resolve) => {
        try {
          const req = indexedDB.deleteDatabase(DB_NAME);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        } catch (err) {
          resolve();
        }
      });
    }
    notifyChange({ type: 'cleared-all' });
    return true;
  }

  global.KlidnaMedia = {
    init,
    makeWordKey,
    makeRewardKey,
    normalizeKey,
    saveImage,
    deleteImage,
    hasImage,
    getImageUrl,
    getAllImageKeys,
    DISPLAY_MODES,
    PROMOTE_THRESHOLD,
    getCardDisplayMode,
    setCardDisplayMode,
    getNextDisplayMode,
    getCardUsage,
    recordCardUsage,
    resetCardUsage,
    renderVisualHtml,
    normalizeAndEncodeWav,
    normalizeRecordedBlob,
    saveAudio,
    deleteAudio,
    hasAudio,
    migrateKey,
    playCustomAudioOnly,
    playCardVoice,
    stopVoicePlayback,
    exportAllMedia,
    importAllMedia,
    getStats,
    deleteAllMedia,
    onChange
  };
})(window);
