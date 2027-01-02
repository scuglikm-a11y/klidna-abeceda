/* ==========================================================================
   JÁDRO: Opravený přednačtený offline hlasový motor v2.0
   - Přednačítá aktivní ONNX model na pozadí hned po startu (žádné hluché čekání)
   - Čte sekvence slov (Přečíst pomalu / Po slabikách) přes skutečné async await
     bez 2,6s zabíjejícího časovače
   - Kombinuje 0 ms MP3 kartičky + IndexedDB cache + 100 % offline ONNX Worker
   - Živý indikátor stavu hlasu („Připravuji hlas…“ / „Hlas připraven ✓“)
   ========================================================================== */

(function (global) {
  'use strict';

  const MODELS_DB = 'klidna_v2_models_db';
  const MODELS_STORE = 'models';
  const CLIPS_DB = 'klidna_v2_clips_db';
  const CLIPS_STORE = 'clips';

  const VOICE_SLOTS = [
    {
      id: 'kasandra',
      label: 'Kasandra (ženský)',
      icon: 'user',
      gender: 'female',
      license: 'CC BY 4.0 (Ondřej Šimek)',
      legacyMp3Dir: 'vlasta'
    },
    {
      id: 'jirka',
      label: 'Jirka (mužský)',
      icon: 'user',
      gender: 'male',
      license: 'CC0 / MIT (OHF-Voice)',
      legacyMp3Dir: 'antonin'
    },
    {
      id: 'detsky',
      label: 'Dětský (vlastní model)',
      icon: 'user',
      gender: 'child',
      license: 'Vlastní autorská nahrávka',
      legacyMp3Dir: ''
    }
  ];

  const SPEECH_RATES = { slow: 0.84, calm: 0.92, normal: 1.02 };

  const CLIP_CACHE_VERSION = 'v2';

  // Centrální český čistič textu (čistá čeština pro ONNX i Web Speech API — Etapa 5.30):
  // odstraní emoji/symboly, přeloží +, −, = na přirozenou češtinu a doplní tečku pro klesající intonaci
  function normalizeCzechSpeech(text, kind) {
    let s = String(text || '');
    // Odstranit emoji, piktogramy a variační selektory
    s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0E\uFE0F\u200D]/gu, ' ');
    // Operátory v rovnicích -> přirozená čeština
    s = s.replace(/\s*\+\s*/g, ' plus ');
    s = s.replace(/\s*[−–]\s*/g, ' mínus ');
    s = s.replace(/\s*=\s*/g, ' je ');
    // Změkčit ostrý vykřičník a násobnou interpunkci (Piper/espeak jinak láme intonaci)
    s = s.replace(/\?+/g, '?');
    s = s.replace(/!+/g, '.');
    s = s.replace(/\.{2,}/g, '.');
    s = s.replace(/\s+([.,?])/g, '$1');
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) return '';

    if (kind === 'sentence' || kind === 'phrase') {
      const endsWithQ = s.endsWith('?');
      const body = s.replace(/[.!?]+$/g, '').trim();
      if (!body) return '';
      const first = body.charAt(0).toUpperCase();
      const rest = body.slice(1);
      // Pokud je celý řetězec VELKÝMI PÍSMENY (např. složená věta „MÁMA MÁ MÍČ“), znormalizujeme na přirozenou větu
      const hasLower = /[a-záčďéěíňóřšťúůýž]/.test(body);
      const normBody = hasLower ? `${first}${rest}` : `${first}${rest.toLowerCase()}`;
      return `${normBody}${endsWithQ ? '?' : '.'}`;
    }
    if ((kind === 'word' || kind === 'syllable') && s.length >= 2 && !/[.!?]$/.test(s)) {
      // Tečka u izolovaných 2+písmenných slov a slabik (Na., Do., MI., PO., Trojúhelník.)
      // zabrání nepřízvučnému zašeptání na Jirkovi i polykání koncových souhlásek na Kasandře
      return `${s}.`;
    }
    return s;
  }

  // Fonetické úpravy výhradně pro offline Piper ONNX (nikdy se neposílají systémovému Web Speech API!)
  function prepareTextForPiper(cleanText, kind) {
    let s = String(cleanText || '').trim();
    if (!s) return '';
    // Izolované 1znakové AAK předložky („V“, „Z“) — espeak-ng by je jinak hláskoval jako „vé“ / „zet“
    if (kind === 'word') {
      if (/^v\.?$/i.test(s)) return 'Ve.';
      if (/^z\.?$/i.test(s)) return 'Ze.';
    }
    // Přirozená česká výslovnost pro Piper ONNX (koncové slabičné -dm/-sm jinak protahuje jako „sedmmm“/„osmmm“)
    s = s.replace(/(^|[^\p{L}])(s)edm(?=$|[^\p{L}])/giu, '$1$2edum');
    s = s.replace(/(^|[^\p{L}])(o)sm(?=$|[^\p{L}])/giu, '$1$2sum');
    // Slova komolená českým espeak-ng („dvojvé-cé“, „ieti“, „té-reks“)
    s = s.replace(/(^|[^\p{L}])wc(?=$|[^\p{L}])/giu, '$1Vécé');
    s = s.replace(/(^|[^\p{L}])yeti(?=$|[^\p{L}])/giu, '$1Jeti');
    s = s.replace(/(^|[^\p{L}])t-rex(?=$|[^\p{L}])/giu, '$1Tyreks');
    return s;
  }

  function makeClipId(voiceId, speed, text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    const rateKey = String(Math.round((Number(speed) || 0.92) * 100));
    return `${CLIP_CACHE_VERSION}|${voiceId}|${rateKey}|${clean.toLowerCase()}`;
  }

  let modelsDbPromise = null;
  let clipsDbPromise = null;
  let worker = null;
  let workerReqId = 0;
  const workerPending = new Map();
  let loadedWorkerVoiceId = null;
  let loadingVoiceId = null;
  let loadingModelPromise = null;
  let warmupPromise = null;
  let runtimeProbe = null;
  let lastEngineError = '';
  const voiceDirMp3Probe = new Map();

  const clipObjectUrls = new Map();
  const inFlightClips = new Map();
  const statusListeners = new Set();
  let cacheGeneration = 0;

  let currentStatus = { state: 'idle', label: 'Hlas: kontroluji…' };
  let playbackToken = 0;
  let liveSpeakDepth = 0;
  let lastLiveSpeakAt = 0;
  let corePrewarmedVoiceId = null;
  let activeAudioEl = null;
  let activeUtterance = null;
  let audioCtx = null;
  const systemVoicesListeners = new Set();
  let systemVoicesBound = false;

  // Normalizované mapy pro 332 MP3 manifest
  const nodiaWords = {};
  const nodiaSyllables = {};
  const normPhrases = {};

  function stripNodia(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function normPhraseKey(s) {
    return stripNodia(s).replace(/[?!.,;:¡¿]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function buildManifestLookup() {
    const m = global.OFFLINE_AUDIO_MANIFEST;
    if (!m) return;
    if (m.words) {
      Object.keys(m.words).forEach((k) => {
        const nd = stripNodia(k);
        if (nd && !nodiaWords[nd]) nodiaWords[nd] = m.words[k];
      });
    }
    if (m.syllables) {
      Object.keys(m.syllables).forEach((k) => {
        const nd = stripNodia(k);
        if (nd && !nodiaSyllables[nd]) nodiaSyllables[nd] = m.syllables[k];
      });
    }
    if (m.phrases) {
      Object.keys(m.phrases).forEach((k) => {
        const nk = normPhraseKey(k);
        if (nk && !normPhrases[nk]) normPhrases[nk] = m.phrases[k];
      });
    }
  }

  function setStatus(state, label) {
    currentStatus = { state, label };
    statusListeners.forEach((fn) => {
      try { fn(currentStatus); } catch (e) { /* ignore */ }
    });
  }

  function onStatusChange(fn) {
    if (typeof fn === 'function') {
      statusListeners.add(fn);
      try { fn(currentStatus); } catch (e) { /* ignore */ }
    }
    return () => statusListeners.delete(fn);
  }

  function isHttpContext() {
    return typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol);
  }

  function formatMB(bytes) {
    const n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return '0 MB';
    const mb = n / (1024 * 1024);
    return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
  }

  /* ---------- IndexedDB: Modely & Naučené věty ---------- */

  function openDb(name, storeName) {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(name, 1);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  }

  function getModelsDb() {
    if (!modelsDbPromise) modelsDbPromise = openDb(MODELS_DB, MODELS_STORE);
    return modelsDbPromise;
  }

  function getClipsDb() {
    if (!clipsDbPromise) clipsDbPromise = openDb(CLIPS_DB, CLIPS_STORE);
    return clipsDbPromise;
  }

  async function dbGet(dbPromise, storeName, id) {
    const db = await dbPromise;
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  async function dbPut(dbPromise, storeName, record) {
    const db = await dbPromise;
    if (!db) return;
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Chyba zápisu do IndexedDB'));
      } catch (e) { reject(e); }
    });
  }

  async function dbDelete(dbPromise, storeName, id) {
    const db = await dbPromise;
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) { resolve(); }
    });
  }

  async function dbGetAll(dbPromise, storeName) {
    const db = await dbPromise;
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch (e) { resolve([]); }
    });
  }

  async function clearClipCache() {
    cacheGeneration += 1;
    inFlightClips.clear();
    clipObjectUrls.forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    });
    clipObjectUrls.clear();
    const db = await getClipsDb();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(CLIPS_STORE, 'readwrite');
        tx.objectStore(CLIPS_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) { resolve(); }
    });
  }

  async function deleteAllDatabases() {
    cacheGeneration += 1;
    inFlightClips.clear();
    stopAll();
    resetWorker();
    clipObjectUrls.forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    });
    clipObjectUrls.clear();

    for (const pair of [[modelsDbPromise, MODELS_DB], [clipsDbPromise, CLIPS_DB]]) {
      if (pair[0]) {
        try {
          const db = await pair[0];
          if (db && typeof db.close === 'function') db.close();
        } catch (e) { /* ignore */ }
      }
      if (typeof indexedDB !== 'undefined' && typeof indexedDB.deleteDatabase === 'function') {
        await new Promise((resolve) => {
          try {
            const req = indexedDB.deleteDatabase(pair[1]);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
          } catch (e) { resolve(); }
        });
      }
    }
    modelsDbPromise = null;
    clipsDbPromise = null;
  }

  /* ---------- WASM Runtime & Worker ---------- */

  async function probeRuntime(force) {
    if (runtimeProbe && !force) return runtimeProbe;
    if (!isHttpContext()) {
      runtimeProbe = {
        available: false,
        reason: 'file_protocol',
        message: 'Otevřeno přes file:// — pro živou ONNX syntézu spusťte přes Spustit-Abecedu.cmd.'
      };
      return runtimeProbe;
    }
    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      runtimeProbe = { available: false, reason: 'unsupported', message: 'Prohlížeč nepodporuje WASM Worker.' };
      return runtimeProbe;
    }
    try {
      const [a, b, c] = await Promise.all([
        fetch('./lib/tts/ort.min.js', { method: 'HEAD', cache: 'no-cache' }),
        fetch('./lib/tts/piper_phonemize.js', { method: 'HEAD', cache: 'no-cache' }),
        fetch('./lib/tts/piper_phonemize.wasm', { method: 'HEAD', cache: 'no-cache' })
      ]);
      runtimeProbe = (a.ok && b.ok && c.ok)
        ? { available: true, reason: 'ready', message: 'Lokální offline ONNX motor připraven.' }
        : { available: false, reason: 'missing', message: 'Chybí soubory v lib/tts/.' };
    } catch (e) {
      runtimeProbe = { available: false, reason: 'missing', message: 'Chybí soubory v lib/tts/.' };
    }
    return runtimeProbe;
  }

  function resetWorker() {
    if (worker) {
      try { worker.terminate(); } catch (e) { /* ignore */ }
      worker = null;
    }
    loadedWorkerVoiceId = null;
    loadingVoiceId = null;
    loadingModelPromise = null;
    warmupPromise = null;
    workerPending.forEach(({ reject }) => {
      try { reject(new Error('Worker restartován')); } catch (e) { /* ignore */ }
    });
    workerPending.clear();
  }

  async function hasDirectMp3Pack(voiceId) {
    if (!voiceId || !isHttpContext()) return false;
    if (voiceDirMp3Probe.has(voiceId)) return voiceDirMp3Probe.get(voiceId);
    try {
      const res = await fetch(`./audio/voices/${voiceId}/w_auto.mp3`, { method: 'HEAD', cache: 'no-cache' });
      // Service Worker vrací pro chybějící custom/voice soubory HTTP 204 (kde res.ok === true!),
      // proto vyžadujeme striktně HTTP 200
      const ok = Boolean(res && res.status === 200);
      voiceDirMp3Probe.set(voiceId, ok);
      return ok;
    } catch (e) {
      voiceDirMp3Probe.set(voiceId, false);
      return false;
    }
  }

  function getWorker() {
    if (worker) return worker;
    worker = new Worker('./js/core/audio-worker.js');
    worker.onmessage = (ev) => {
      const msg = ev.data || {};
      const entry = workerPending.get(msg.reqId);
      if (!entry) return;
      workerPending.delete(msg.reqId);
      if (msg.ok) entry.resolve(msg);
      else entry.reject(new Error(msg.error || 'Chyba syntézy'));
    };
    worker.onerror = () => resetWorker();
    return worker;
  }

  function callWorker(type, payload, transferList, timeoutMs) {
    return new Promise((resolve, reject) => {
      const reqId = ++workerReqId;
      const w = getWorker();
      const timer = setTimeout(() => {
        workerPending.delete(reqId);
        reject(new Error('Vypršel limit syntézy hlasu'));
      }, timeoutMs || 35000);

      workerPending.set(reqId, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });

      try {
        w.postMessage({ reqId, type, ...payload }, transferList || []);
      } catch (err) {
        clearTimeout(timer);
        workerPending.delete(reqId);
        reject(err);
      }
    });
  }

  async function loadBundledModelIfAvailable(voiceId) {
    if (!isHttpContext()) return null;
    try {
      const onnxUrl = `./audio/models/${voiceId}.onnx`;
      const jsonUrl = `./audio/models/${voiceId}.onnx.json`;
      const head = await fetch(onnxUrl, { method: 'HEAD', cache: 'no-cache' });
      if (!head.ok) return null;
      const [onnxRes, jsonRes] = await Promise.all([
        fetch(onnxUrl),
        fetch(jsonUrl).catch(() => null)
      ]);
      if (!onnxRes.ok) return null;
      const onnxBlob = await onnxRes.blob();
      const configText = (jsonRes && jsonRes.ok) ? await jsonRes.text() : '';
      const rec = {
        id: voiceId,
        fileName: `${voiceId}.onnx`,
        onnxBlob,
        configText,
        sizeBytes: onnxBlob.size,
        source: 'bundled',
        updatedAt: Date.now()
      };
      await dbPut(getModelsDb(), MODELS_STORE, rec).catch(() => {});
      return rec;
    } catch (e) {
      return null;
    }
  }

  async function saveUploadedModel(voiceId, files) {
    const list = Array.from(files || []);
    let onnxFile = null;
    let jsonFile = null;
    list.forEach((f) => {
      const n = String(f.name || '').toLowerCase();
      if (n.endsWith('.onnx')) onnxFile = f;
      else if (n.endsWith('.json')) jsonFile = f;
    });
    const existing = await dbGet(getModelsDb(), MODELS_STORE, voiceId);
    if (!onnxFile && existing && existing.onnxBlob && jsonFile) onnxFile = existing.onnxBlob;
    if (!onnxFile) throw new Error('Vyberte soubor modelu .onnx (ideálně spolu s .onnx.json).');

    let configText = existing ? (existing.configText || '') : '';
    if (jsonFile) {
      configText = await jsonFile.text();
      JSON.parse(configText); // validace JSON
    }

    const rec = {
      id: voiceId,
      fileName: onnxFile.name || `${voiceId}.onnx`,
      onnxBlob: onnxFile,
      configText,
      sizeBytes: onnxFile.size,
      source: 'user',
      updatedAt: Date.now()
    };
    await dbPut(getModelsDb(), MODELS_STORE, rec);
    if (loadedWorkerVoiceId === voiceId) resetWorker();
    return rec;
  }

  async function deleteUserModel(voiceId) {
    if (loadedWorkerVoiceId === voiceId) resetWorker();
    await dbDelete(getModelsDb(), MODELS_STORE, voiceId);
  }

  async function listVoiceSlotsStatus() {
    const savedRows = await dbGetAll(getModelsDb(), MODELS_STORE);
    const savedMap = {};
    savedRows.forEach((r) => { if (r && r.id) savedMap[r.id] = r; });

    const bundledMap = {};
    if (isHttpContext()) {
      await Promise.all(VOICE_SLOTS.map(async (slot) => {
        if (savedMap[slot.id]) return;
        try {
          const head = await fetch(`./audio/models/${slot.id}.onnx`, { method: 'HEAD', cache: 'no-cache' });
          if (head.ok) {
            bundledMap[slot.id] = Number(head.headers.get('content-length') || 0);
          }
        } catch (e) { /* ignore */ }
      }));
    }

    return VOICE_SLOTS.map((slot) => {
      const saved = savedMap[slot.id];
      const bundledSize = bundledMap[slot.id];
      const installed = Boolean(saved || bundledSize !== undefined);
      const sizeBytes = saved ? saved.sizeBytes : (bundledSize || 0);
      return {
        ...slot,
        installed,
        source: saved ? (saved.source || 'user') : (bundledSize !== undefined ? 'bundled' : 'none'),
        sizeBytes,
        sizeLabel: sizeBytes > 0 ? formatMB(sizeBytes) : ''
      };
    });
  }

  async function ensureModelLoaded(voiceId) {
    if (!voiceId || voiceId === 'system') return false;
    const probe = await probeRuntime(false);
    if (!probe.available) return false;
    if (loadedWorkerVoiceId === voiceId) return true;

    // Zámek souběžného načítání: druhé volání si počká na probíhající init, nikdy neshodí Worker!
    if (loadingModelPromise && loadingVoiceId === voiceId) {
      return loadingModelPromise;
    }
    if (loadingModelPromise && loadingVoiceId !== voiceId) {
      try { await loadingModelPromise; } catch (e) { /* ignore */ }
      if (loadedWorkerVoiceId === voiceId) return true;
    }

    const slot = VOICE_SLOTS.find((s) => s.id === voiceId);
    const shortName = slot ? slot.label.split(' ')[0] : voiceId;
    setStatus('loading', `Připravuji hlas ${shortName}…`);
    loadingVoiceId = voiceId;

    loadingModelPromise = (async () => {
      try {
        let rec = await dbGet(getModelsDb(), MODELS_STORE, voiceId);
        if (!rec) rec = await loadBundledModelIfAvailable(voiceId);
        if (!rec || !rec.onnxBlob) {
          lastEngineError = `Model ${voiceId}.onnx není přidaný.`;
          setStatus('fallback', 'Hlas: systémový (model nepřidán)');
          return false;
        }

        const buf = await rec.onnxBlob.arrayBuffer();
        await callWorker('init', {
          voiceId,
          onnxBuffer: buf,
          configText: rec.configText || ''
        }, [buf], 60000);
        loadedWorkerVoiceId = voiceId;
        lastEngineError = '';
        setStatus('ready', `Hlas ${shortName} připraven ✓`);
        return true;
      } catch (err) {
        lastEngineError = (err && err.message) ? err.message : String(err || 'Chyba načtení modelu');
        resetWorker();
        setStatus('fallback', `Hlas: záložní (${lastEngineError.slice(0, 32)})`);
        return false;
      } finally {
        if (loadingVoiceId === voiceId) {
          loadingVoiceId = null;
          loadingModelPromise = null;
        }
      }
    })();

    return loadingModelPromise;
  }

  const CORE_PREWARM_NUMBERS = [
    'Nula.', 'Jedna.', 'Dva.', 'Tři.', 'Čtyři.', 'Pět.',
    'Šest.', 'Sedm.', 'Osm.', 'Devět.', 'Deset.'
  ];
  const CORE_PREWARM_WORDS = [
    'Já', 'Chci', 'Nechci', 'Ano', 'Ne', 'Ještě',
    'Pomoc', 'Pauza', 'Pití', 'Jídlo', 'Záchod', 'Hotovo',
    'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'
  ];
  const CORE_PREWARM_PRAISE = ['Výborně.', 'Skvěle.', 'Hotovo.'];

  function scheduleCorePrewarm(voiceId) {
    if (!voiceId || voiceId === 'system' || corePrewarmedVoiceId === voiceId) return;
    corePrewarmedVoiceId = voiceId;
    setTimeout(() => {
      const curSt = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true, voiceId: 'kasandra' };
      if (!curSt.soundEnabled || curSt.voiceId !== voiceId) return;
      prewarmTexts(CORE_PREWARM_NUMBERS, { kind: 'sentence' });
      prewarmTexts(CORE_PREWARM_WORDS, { kind: 'word' });
      prewarmTexts(CORE_PREWARM_PRAISE, { kind: 'sentence' });
    }, 900);
  }

  /* Zahřátí (warm-up) aktivního ONNX hlasu hned po startu aplikace */
  function warmupActiveVoice() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { voiceId: 'kasandra' };
    const voiceId = st.voiceId || 'kasandra';
    if (voiceId === 'system') {
      ensureSystemVoicesListener();
      setStatus('ready', 'Hlas: systémový ✓');
      return Promise.resolve(false);
    }
    if (warmupPromise && loadedWorkerVoiceId === voiceId) return warmupPromise;
    warmupPromise = ensureModelLoaded(voiceId).then((ok) => {
      if (ok) scheduleCorePrewarm(voiceId);
      return ok;
    }).catch(() => false);
    return warmupPromise;
  }

  async function synthesizeAndCacheUrl(voiceId, text, speed, opts) {
    const o = opts || {};
    const kind = o.kind || 'word';
    const clean = o.alreadyNormalized ? String(text || '').trim() : normalizeCzechSpeech(text, kind);
    const piperText = prepareTextForPiper(clean, kind);
    if (!piperText || !voiceId || voiceId === 'system') return null;

    const effSpeed = Number(speed) || 0.92;
    const clipId = makeClipId(voiceId, effSpeed, piperText);
    const myGen = cacheGeneration;

    if (clipObjectUrls.has(clipId)) return clipObjectUrls.get(clipId);

    const cached = await dbGet(getClipsDb(), CLIPS_STORE, clipId);
    if (myGen !== cacheGeneration) return null;
    if (cached && cached.blob && cached.blob.size > 400) {
      const url = URL.createObjectURL(cached.blob);
      clipObjectUrls.set(clipId, url);
      return url;
    }

    if (inFlightClips.has(clipId)) return inFlightClips.get(clipId);

    const job = (async () => {
      try {
        const ready = await ensureModelLoaded(voiceId);
        if (!ready || myGen !== cacheGeneration) return null;
        if (!o.silent) setStatus('synthesizing', 'Připravuji větu…');
        const res = await callWorker('synthesize', { text: piperText, speed: effSpeed }, [], 30000);
        if (!o.silent) {
          const slot = VOICE_SLOTS.find((s) => s.id === voiceId);
          setStatus('ready', `Hlas ${slot ? slot.label.split(' ')[0] : voiceId} připraven ✓`);
        }

        if (!res || !res.wavBuffer || myGen !== cacheGeneration) return null;
        const blob = new Blob([res.wavBuffer], { type: 'audio/wav' });
        await dbPut(getClipsDb(), CLIPS_STORE, {
          id: clipId,
          voiceId,
          text: piperText,
          blob,
          createdAt: Date.now()
        }).catch(() => {});
        if (myGen !== cacheGeneration) return null;
        const url = URL.createObjectURL(blob);
        clipObjectUrls.set(clipId, url);
        return url;
      } catch (err) {
        return null;
      } finally {
        if (inFlightClips.get(clipId) === job) inFlightClips.delete(clipId);
      }
    })();

    inFlightClips.set(clipId, job);
    return job;
  }

  /* ---------- Přehrávání: MP3 → ONNX/Cache → Web Speech API ---------- */

  function resolveMp3Url(voiceId, text, preferKind, dirOverride) {
    const m = global.OFFLINE_AUDIO_MANIFEST;
    if (!m) return null;
    const dir = dirOverride || voiceId;
    if (!dir) return null;

    const raw = String(text || '').trim().toLowerCase();
    const clean = raw.replace(/[?!.,;:]+$/g, '').trim();
    if (!clean) return null;
    const nd = stripNodia(clean);
    const base = `./audio/voices/${dir}/`;

    if (preferKind === 'letter' && m.letters && m.letters[clean]) return base + m.letters[clean];
    if (preferKind === 'syllable') {
      if (m.syllables && m.syllables[clean]) return base + m.syllables[clean];
      if (nodiaSyllables[nd]) return base + nodiaSyllables[nd];
    }
    const np = normPhraseKey(raw);
    if (m.phrases && m.phrases[raw]) return base + m.phrases[raw];
    if (normPhrases[np]) return base + normPhrases[np];
    if (m.words && m.words[clean]) return base + m.words[clean];
    if (nodiaWords[nd]) return base + nodiaWords[nd];
    if (m.syllables && m.syllables[clean]) return base + m.syllables[clean];
    if (nodiaSyllables[nd]) return base + nodiaSyllables[nd];
    if (m.letters && m.letters[clean]) return base + m.letters[clean];
    return null;
  }

  function playHtmlAudioUrl(url, playbackRate, token) {
    return new Promise((resolve) => {
      if (token !== playbackToken) { resolve(false); return; }
      try {
        const audio = new Audio(url);
        audio.playbackRate = playbackRate || 1.0;
        audio.volume = 1.0;
        activeAudioEl = audio;

        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          audio.onended = null;
          audio.onerror = null;
          if (activeAudioEl === audio) activeAudioEl = null;
          resolve(ok);
        };

        audio.onended = () => done(true);
        audio.onerror = () => done(false);
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => done(false));
      } catch (e) {
        resolve(false);
      }
    });
  }

  function ensureSystemVoicesListener() {
    if (systemVoicesBound || typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return;
    systemVoicesBound = true;
    const notify = () => {
      const list = listSystemCzechVoices();
      systemVoicesListeners.forEach((fn) => {
        try { fn(list); } catch (_e) { /* ignore */ }
      });
    };
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', notify);
    } else {
      window.speechSynthesis.onvoiceschanged = notify;
    }
  }

  function onSystemVoicesChange(fn) {
    if (typeof fn !== 'function') return () => {};
    ensureSystemVoicesListener();
    systemVoicesListeners.add(fn);
    return () => systemVoicesListeners.delete(fn);
  }

  function scoreSystemVoice(v) {
    let score = 0;
    if (v && v.localService) score += 100;
    if (v && /google|natural|neural|vlasta|zuzana|jakub/i.test(v.name || '')) score += 25;
    if (v && /^cs[-_]cz$/i.test(v.lang || '')) score += 10;
    return score;
  }

  function listSystemCzechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return [];
    ensureSystemVoicesListener();
    const all = (typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : []) || [];
    return all
      .filter((v) => v && /^cs/i.test(v.lang || ''))
      .sort((a, b) => scoreSystemVoice(b) - scoreSystemVoice(a))
      .map((v) => ({
        voiceURI: String(v.voiceURI || v.name || ''),
        name: String(v.name || 'Český hlas'),
        lang: String(v.lang || 'cs-CZ'),
        localService: Boolean(v.localService)
      }));
  }

  function pickSystemCzechVoice(preferredUri) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return null;
    const all = (typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : []) || [];
    const cs = all.filter((v) => v && /^cs/i.test(v.lang || '')).sort((a, b) => scoreSystemVoice(b) - scoreSystemVoice(a));
    if (cs.length === 0) return null;
    if (preferredUri) {
      const exact = cs.find((v) => v.voiceURI === preferredUri || v.name === preferredUri);
      if (exact) return exact;
    }
    return cs[0];
  }

  function speakWebSpeech(text, rate, token, opts) {
    const o = opts || {};
    const clean = o.alreadyNormalized ? String(text || '').trim() : normalizeCzechSpeech(text, o.kind || 'word');
    return new Promise((resolve) => {
      if (!clean || token !== playbackToken || typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
        resolve(false);
        return;
      }
      try {
        ensureSystemVoicesListener();
        const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : {};
        const preferredUri = o.systemVoiceUri !== undefined ? o.systemVoiceUri : (st.systemVoiceUri || '');
        const csVoice = pickSystemCzechVoice(preferredUri);
        // Pokud prohlížeč v režimu letadlo nehlásí žádný český hlas a jsme v přísném offline režimu, dovolíme fallback na ONNX
        if (o.requireCzechVoice && !csVoice) {
          resolve(false);
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = (csVoice && csVoice.lang) ? csVoice.lang : 'cs-CZ';
        utter.pitch = 1.0;
        utter.volume = 1.0;
        utter.rate = Number(rate) || 0.90;
        if (csVoice) utter.voice = csVoice;

        activeUtterance = utter;
        let settled = false;
        let safetyTimer = null;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          if (activeUtterance === utter) activeUtterance = null;
          resolve(Boolean(ok));
        };
        utter.onend = () => finish(true);
        utter.onerror = () => finish(false);
        window.speechSynthesis.speak(utter);
        // Pojistka jen pro zablokovaný prohlížeč až po rozumné době (min 5 s)
        safetyTimer = setTimeout(() => finish(true), Math.max(5000, clean.length * 220));
      } catch (e) {
        resolve(false);
      }
    });
  }

  function stopAll() {
    playbackToken += 1;
    if (activeAudioEl) {
      try { activeAudioEl.pause(); activeAudioEl.currentTime = 0; } catch (e) { /* ignore */ }
      activeAudioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    }
    activeUtterance = null;
  }

  function formatSentence(text) {
    return normalizeCzechSpeech(text, 'sentence');
  }

  async function speakItemInternal(text, opts, token) {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true, voiceId: 'kasandra', speechRate: 'calm' };
    if (!st.soundEnabled || !text) return true;
    if (token !== playbackToken) return false;

    const voiceId = (opts && opts.voiceIdOverride) || st.voiceId || 'kasandra';
    const rate = (opts && opts.rate) ? opts.rate : (SPEECH_RATES[st.speechRate] || 0.92);
    const kind = (opts && opts.kind) || 'word';
    const cleanedText = normalizeCzechSpeech(text, kind);
    if (!cleanedText) return true;
    const slot = VOICE_SLOTS.find((s) => s.id === voiceId);

    if (voiceId !== 'system') {
      // 1) Přímé čisté MP3 přesně pro zvolený hlas (0 ms), jen pokud složka existuje
      if (kind !== 'sentence' && await hasDirectMp3Pack(voiceId)) {
        const directMp3 = resolveMp3Url(voiceId, cleanedText, kind);
        if (directMp3) {
          const ok = await playHtmlAudioUrl(directMp3, st.speechRate === 'slow' ? 0.90 : 1.0, token);
          if (ok || token !== playbackToken) return ok;
        }
      }

      // 2) 100 % jednotný offline ONNX hlas (všechna slova, slabiky, věty i písmenka jedním hlasem!)
      const wavUrl = await synthesizeAndCacheUrl(voiceId, cleanedText, rate, { kind, alreadyNormalized: true });
      if (token !== playbackToken) return false;
      if (wavUrl) {
        const ok = await playHtmlAudioUrl(wavUrl, 1.0, token);
        if (ok || token !== playbackToken) return ok;
      }

      // 3) Starší záložní MP3 (vlasta/antonin) JEN když ONNX motor není vůbec dostupný (např. otevřeno přes file://)
      const probe = await probeRuntime(false);
      if (!probe.available && kind !== 'sentence' && slot && slot.legacyMp3Dir) {
        const legacyMp3 = resolveMp3Url(voiceId, cleanedText, kind, slot.legacyMp3Dir);
        if (legacyMp3) {
          const ok = await playHtmlAudioUrl(legacyMp3, st.speechRate === 'slow' ? 0.90 : 1.0, token);
          if (ok || token !== playbackToken) return ok;
        }
      }
      return speakWebSpeech(cleanedText, rate, token, { kind, alreadyNormalized: true });
    }

    // Režim „Systémový hlas tabletu“: zkusí lokální/zvolený český Web Speech, při selhání v režimu letadlo tichý fallback na ONNX Kasandru!
    const sysOk = await speakWebSpeech(cleanedText, rate, token, {
      kind,
      alreadyNormalized: true,
      requireCzechVoice: !(opts && opts.noFallback)
    });
    if (sysOk || token !== playbackToken || (opts && opts.noFallback)) return sysOk;

    const probe = await probeRuntime(false);
    if (probe && probe.available) {
      const fbUrl = await synthesizeAndCacheUrl('kasandra', cleanedText, rate, { kind, silent: true, alreadyNormalized: true });
      if (token !== playbackToken) return false;
      if (fbUrl) return playHtmlAudioUrl(fbUrl, 1.0, token);
    }
    return false;
  }

  async function speak(text, opts) {
    stopAll();
    const myToken = playbackToken;
    liveSpeakDepth += 1;
    lastLiveSpeakAt = Date.now();
    try {
      return await speakItemInternal(text, opts || {}, myToken);
    } finally {
      liveSpeakDepth = Math.max(0, liveSpeakDepth - 1);
      lastLiveSpeakAt = Date.now();
    }
  }

  /* 1klik srovnávací ukázka v ⚙ Hlas & fotky bez přepnutí aktivního hlasu */
  async function speakPreview(voiceId, text) {
    stopAll();
    const myToken = playbackToken;
    liveSpeakDepth += 1;
    lastLiveSpeakAt = Date.now();
    try {
      const sample = text || 'Ahoj, dneska nám to půjde skvěle.';
      return await speakItemInternal(sample, {
        kind: 'sentence',
        voiceIdOverride: voiceId || 'kasandra',
        noFallback: voiceId === 'system'
      }, myToken);
    } finally {
      liveSpeakDepth = Math.max(0, liveSpeakDepth - 1);
      lastLiveSpeakAt = Date.now();
    }
  }

  function getSpokenLetter(letterToken, modeOverride) {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { letterPronunciation: 'phonetic' };
    const mode = modeOverride || st.letterPronunciation || 'phonetic';
    const upper = String(letterToken || '').toUpperCase().trim();
    if (!upper) return '';
    const pack = global.KlidnaI18n ? global.KlidnaI18n.getPack() : {};
    const map = mode === 'name' ? (pack.letterNames || {}) : (pack.phoneticLetters || {});
    return map[upper] || `${upper.toLowerCase()}.`;
  }

  async function speakLetter(letterToken) {
    const spoken = getSpokenLetter(letterToken);
    return speak(spoken, { kind: 'letter' });
  }

  /* Tiché předehřátí častých slov/čísel na pozadí s prioritní frontou (živý klik má vždy přednost!) */
  let prewarmRunning = false;
  const prewarmQueue = [];

  async function waitForLiveIdle() {
    while (liveSpeakDepth > 0 || (Date.now() - lastLiveSpeakAt) < 1400) {
      await new Promise((r) => setTimeout(r, 180));
    }
  }

  async function drainPrewarmQueue() {
    if (prewarmRunning) return;
    prewarmRunning = true;
    try {
      while (prewarmQueue.length > 0) {
        const job = prewarmQueue.shift();
        const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true, voiceId: 'kasandra', speechRate: 'calm' };
        if (!st.soundEnabled || !st.voiceId || st.voiceId === 'system') continue;
        const probe = await probeRuntime(false);
        if (!probe || !probe.available) break;

        const voiceId = st.voiceId;
        const rate = (job.opts && job.opts.rate) ? job.opts.rate : (SPEECH_RATES[st.speechRate] || 0.92);
        const kind = (job.opts && job.opts.kind) || 'sentence';

        for (let i = 0; i < job.texts.length; i++) {
          // Pokud uživatel mezitím změnil hlas nebo ztišil zvuk, ukončíme starou dávku
          const curSt = global.KlidnaStorage ? global.KlidnaStorage.getState() : st;
          if (!curSt.soundEnabled || curSt.voiceId !== voiceId) break;

          await waitForLiveIdle();
          const raw = job.texts[i];
          if (!raw) continue;
          const spokenText = normalizeCzechSpeech(raw, kind);
          if (!spokenText) continue;
          const piperText = prepareTextForPiper(spokenText, kind);
          const clipId = makeClipId(voiceId, rate, piperText);
          if (clipObjectUrls.has(clipId)) continue;
          await synthesizeAndCacheUrl(voiceId, spokenText, rate, { kind, silent: true, alreadyNormalized: true });
          await new Promise((r) => setTimeout(r, 90));
        }
      }
    } catch (_e) { /* tichý background warm-up */ } finally {
      prewarmRunning = false;
    }
  }

  async function prewarmTexts(texts, opts) {
    if (!Array.isArray(texts) || texts.length === 0) return;
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true, voiceId: 'kasandra' };
    if (!st.soundEnabled || !st.voiceId || st.voiceId === 'system') return;
    prewarmQueue.push({ texts: texts.slice(), opts: opts || {} });
    return drainPrewarmQueue();
  }

  /* Sekvenční čtení (Přečíst pomalu / Po slabikách / Matematika):
     Etapa 5.32: lookahead pipelining — během přehrávání kroku i už na pozadí připravuje krok i+1! */
  async function speakSequence(items, callbacks) {
    stopAll();
    const myToken = playbackToken;
    const pauseMs = (callbacks && typeof callbacks.pauseMs === 'number') ? callbacks.pauseMs : 220;
    liveSpeakDepth += 1;
    lastLiveSpeakAt = Date.now();
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true, voiceId: 'kasandra', speechRate: 'calm' };
    const voiceId = st.voiceId || 'kasandra';
    const defRate = SPEECH_RATES[st.speechRate] || 0.92;
    const prefetchStep = (idx) => {
      if (!st.soundEnabled || !voiceId || voiceId === 'system' || idx >= items.length) return;
      const nxt = items[idx];
      if (!nxt || !nxt.text) return;
      const kind = nxt.kind || 'word';
      const rate = nxt.rate || defRate;
      synthesizeAndCacheUrl(voiceId, nxt.text, rate, { kind, silent: true }).catch(() => {});
    };
    try {
      for (let i = 0; i < items.length; i++) {
        if (myToken !== playbackToken) break;
        const item = items[i];
        if (callbacks && typeof callbacks.onStep === 'function') {
          callbacks.onStep(item, i);
        }
        // Během přehrávání aktuálního kroku tiše předpřipravíme následující krok v RAM
        prefetchStep(i + 1);
        await speakItemInternal(item.text, { kind: item.kind || 'word', rate: item.rate }, myToken);
        if (myToken !== playbackToken) break;
        if (i < items.length - 1 && pauseMs > 0) {
          await new Promise((r) => setTimeout(r, pauseMs));
        }
      }

      if (myToken === playbackToken && callbacks && typeof callbacks.onDone === 'function') {
        callbacks.onDone();
      }
    } finally {
      liveSpeakDepth = Math.max(0, liveSpeakDepth - 1);
      lastLiveSpeakAt = Date.now();
    }
  }

  /* ---------- Jemné PAS zvukové tóny (Web Audio API) ---------- */

  function getAudioCtx() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { audioCtx = new Ctx(); } catch (e) { return null; }
    return audioCtx;
  }

  function playSoftTap() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true };
    if (!st.soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) { /* ignore */ }
  }

  /* Teplý měkký dřevěný ťuk pro PAS bezchybovou zpětnou vazbu (žádný bzučák, žádný stres) */
  function playSoftNudge() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true };
    if (!st.soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, t0);
      osc.frequency.exponentialRampToValueAtTime(145, t0 + 0.11);
      gain.gain.setValueAtTime(0.065, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    } catch (e) { /* ignore */ }
  }

  function playGentleChime() {
    const st = global.KlidnaStorage ? global.KlidnaStorage.getState() : { soundEnabled: true };
    if (!st.soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      [523.25, 659.25].forEach((freq, idx) => {
        const t0 = ctx.currentTime + idx * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.06, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.25);
      });
    } catch (e) { /* ignore */ }
  }

  async function countCachedClips(voiceId) {
    const all = await dbGetAll(getClipsDb(), CLIPS_STORE);
    return all.filter((c) => !voiceId || c.voiceId === voiceId).length;
  }

  function getLastError() {
    return lastEngineError;
  }

  buildManifestLookup();

  global.KlidnaAudio = {
    VOICE_SLOTS,
    SPEECH_RATES,
    formatMB,
    normalizeCzechSpeech,
    prepareTextForPiper,
    makeClipId,
    onStatusChange,
    onSystemVoicesChange,
    listSystemCzechVoices,
    probeRuntime,
    getLastError,
    warmupActiveVoice,
    listVoiceSlotsStatus,
    saveUploadedModel,
    deleteUserModel,
    clearClipCache,
    countCachedClips,
    deleteAllDatabases,
    speak,
    speakPreview,
    getSpokenLetter,
    speakLetter,
    speakSequence,
    prewarmTexts,
    stopAll,
    playSoftTap,
    playSoftNudge,
    playGentleChime
  };
})(window);
