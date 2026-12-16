/* ==========================================================================
   WEB WORKER: 100 % offline syntéza (ONNX Runtime Web + Piper Phonemize)
   Běží mimo hlavní vlákno — dotykové ovládání na tabletu nikdy nezamrzne.
   Cesta z js/core/audio-worker.js k lib/tts/ je ../../lib/tts/
   ========================================================================== */

'use strict';

const LIB_TTS_BASE = new URL('../../lib/tts/', self.location.href).href;

let ortLoaded = false;
let phonemizerLoaded = false;
let currentSession = null;
let currentConfig = null;
let loadedVoiceId = null;

// Etapa 5.11: 1× přednačtený a předkompilovaný fonetizátor v RAM workeru (konec opakovaného načítání 2–3 MB u každého slova!)
let phonemizeAssetsPromise = null;
let compiledPhonemizeWasm = null;
let cachedPhonemizeWasmBytes = null;
let cachedEspeakDataBuffer = null;
const phonemeCache = new Map();
const MAX_PHONEME_CACHE = 500;

function encodeWav16BitMono(samples, sampleRate) {
  // Krátký tichý náběh (20 ms) + doběh (120 ms), aby prohlížeč nikdy neusekl
  // konec krátkých slov a 1slabičných písmen (např. „Zet.“, „Té.“, „Kvé.“)
  const leadPad = Math.round(sampleRate * 0.02);
  const tailPad = Math.round(sampleRate * 0.16);
  const numSamples = leadPad + samples.length + tailPad;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  function writeStr(offset, str) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44 + leadPad * 2;
  for (let i = 0; i < samples.length; i++) {
    let s = samples[i];
    if (s > 1) s = 1;
    else if (s < -1) s = -1;
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

function ensureRuntimeLoaded() {
  if (!ortLoaded) {
    importScripts(LIB_TTS_BASE + 'ort.min.js');
    if (!self.ort) {
      throw new Error('Chybí lib/tts/ort.min.js');
    }
    self.ort.env.wasm.wasmPaths = LIB_TTS_BASE;
    self.ort.env.wasm.numThreads = 1;
    self.ort.env.wasm.simd = true;
    self.ort.env.wasm.proxy = false;
    ortLoaded = true;
  }
  if (!phonemizerLoaded) {
    importScripts(LIB_TTS_BASE + 'piper_phonemize.js');
    if (typeof self.createPiperPhonemize !== 'function') {
      throw new Error('Chybí lib/tts/piper_phonemize.js');
    }
    phonemizerLoaded = true;
  }
}

function preloadPhonemizeAssets() {
  if (phonemizeAssetsPromise) return phonemizeAssetsPromise;
  phonemizeAssetsPromise = (async () => {
    try {
      const [wasmRes, dataRes] = await Promise.all([
        fetch(LIB_TTS_BASE + 'piper_phonemize.wasm', { cache: 'force-cache' }).catch(() => null),
        fetch(LIB_TTS_BASE + 'piper_phonemize.data', { cache: 'force-cache' }).catch(() => null)
      ]);
      if (wasmRes && wasmRes.ok) {
        const wasmBuf = await wasmRes.arrayBuffer();
        if (wasmBuf && wasmBuf.byteLength > 10000) {
          cachedPhonemizeWasmBytes = new Uint8Array(wasmBuf);
          if (typeof WebAssembly !== 'undefined' && typeof WebAssembly.compile === 'function') {
            try {
              compiledPhonemizeWasm = await WebAssembly.compile(wasmBuf);
            } catch (_e) {
              compiledPhonemizeWasm = null;
            }
          }
        }
      }
      if (dataRes && dataRes.ok) {
        const dataBuf = await dataRes.arrayBuffer();
        if (dataBuf && dataBuf.byteLength > 10000) {
          cachedEspeakDataBuffer = dataBuf;
        }
      }
    } catch (_e) {
      // Bezpečný tichý fallback — Emscripten si načte soubory standardně přes locateFile
    }
  })();
  return phonemizeAssetsPromise;
}

async function runPiperPhonemize(text, voice, useRamCache) {
  const lines = [];
  const modOpts = {
    locateFile: (p) => LIB_TTS_BASE + p,
    print: (line) => { if (line) lines.push(String(line)); },
    printErr: () => {}
  };

  if (useRamCache) {
    if (compiledPhonemizeWasm) {
      modOpts.instantiateWasm = (imports, receiveInstance) => {
        WebAssembly.instantiate(compiledPhonemizeWasm, imports)
          .then((instance) => receiveInstance(instance, compiledPhonemizeWasm));
        return {};
      };
    } else if (cachedPhonemizeWasmBytes) {
      modOpts.wasmBinary = cachedPhonemizeWasmBytes;
    }
    if (cachedEspeakDataBuffer) {
      modOpts.getPreloadedPackage = (remoteName) => {
        if (String(remoteName || '').includes('piper_phonemize.data') && cachedEspeakDataBuffer) {
          return cachedEspeakDataBuffer.slice(0);
        }
        return null;
      };
    }
  }

  const mod = await self.createPiperPhonemize(modOpts);
  mod.callMain([
    '-l', voice,
    '--input', JSON.stringify([{ text: String(text || '') }]),
    '--espeak_data', '/espeak-ng-data'
  ]);
  return lines;
}

async function phonemizeText(text, config) {
  const voice = (config && config.espeak && config.espeak.voice) ? config.espeak.voice : 'cs';
  const cleanStr = String(text || '').trim();
  const cacheKey = `${voice}|${loadedVoiceId || ''}|${cleanStr}`;
  if (phonemeCache.has(cacheKey)) {
    return phonemeCache.get(cacheKey);
  }

  await preloadPhonemizeAssets();

  let lines;
  const hasRamAssets = Boolean(compiledPhonemizeWasm || cachedPhonemizeWasmBytes || cachedEspeakDataBuffer);
  if (hasRamAssets) {
    try {
      lines = await runPiperPhonemize(cleanStr, voice, true);
    } catch (_e) {
      // Kdyby jakýkoli prohlížeč odmítl preloaded hook, přepneme jednou provždy na standardní cestu
      compiledPhonemizeWasm = null;
      cachedPhonemizeWasmBytes = null;
      cachedEspeakDataBuffer = null;
      lines = await runPiperPhonemize(cleanStr, voice, false);
    }
  } else {
    lines = await runPiperPhonemize(cleanStr, voice, false);
  }

  let parsed = null;
  for (let i = 0; i < lines.length; i++) {
    try {
      const obj = JSON.parse(lines[i]);
      if (obj && (Array.isArray(obj.phoneme_ids) || Array.isArray(obj.phonemes))) {
        parsed = obj;
        break;
      }
    } catch (e) { /* ignore */ }
  }
  if (!parsed) throw new Error('Fonetizátor nevrátil data.');

  let resultIds = null;
  const idMap = config && config.phoneme_id_map;
  if (idMap && Array.isArray(parsed.phonemes) && parsed.phonemes.length > 0) {
    const bos = Array.isArray(idMap['^']) ? idMap['^'] : [1];
    const pad = Array.isArray(idMap['_']) ? idMap['_'] : [0];
    const eos = Array.isArray(idMap['$']) ? idMap['$'] : [2];
    const ids = [];
    bos.forEach((n) => ids.push(n));
    for (let i = 0; i < parsed.phonemes.length; i++) {
      const mapped = idMap[parsed.phonemes[i]];
      if (Array.isArray(mapped) && mapped.length > 0) {
        pad.forEach((n) => ids.push(n));
        mapped.forEach((n) => ids.push(n));
      }
    }
    pad.forEach((n) => ids.push(n));
    eos.forEach((n) => ids.push(n));
    if (ids.length > 3) resultIds = ids;
  }

  if (!resultIds && Array.isArray(parsed.phoneme_ids) && parsed.phoneme_ids.length > 0) {
    resultIds = parsed.phoneme_ids;
  }
  if (!resultIds) throw new Error('Prázdná sekvence fonémů.');

  if (phonemeCache.size >= MAX_PHONEME_CACHE) {
    const oldestKey = phonemeCache.keys().next().value;
    if (oldestKey !== undefined) phonemeCache.delete(oldestKey);
  }
  phonemeCache.set(cacheKey, resultIds);
  return resultIds;
}

async function initModel(msg) {
  ensureRuntimeLoaded();

  if (currentSession && typeof currentSession.release === 'function') {
    try { await currentSession.release(); } catch (e) { /* ignore */ }
  }
  currentSession = null;
  currentConfig = null;
  loadedVoiceId = null;

  let cfg = {};
  if (msg.configText) {
    try { cfg = JSON.parse(msg.configText); } catch (e) { cfg = {}; }
  }

  // Paralelně zkompilujeme WASM fonetizátor + načteme espeak-ng-data do RAM hned s modelem
  const [session] = await Promise.all([
    self.ort.InferenceSession.create(new Uint8Array(msg.onnxBuffer), {
      executionProviders: ['wasm']
    }),
    preloadPhonemizeAssets()
  ]);
  currentSession = session;
  currentConfig = cfg;
  loadedVoiceId = msg.voiceId;
}

async function synthesizeText(msg) {
  if (!currentSession || !currentConfig) {
    throw new Error('Hlasový model není inicializován.');
  }

  const phonemeIds = await phonemizeText(msg.text, currentConfig);
  const inputData = BigInt64Array.from(phonemeIds.map((id) => BigInt(id)));
  const inputTensor = new self.ort.Tensor('int64', inputData, [1, phonemeIds.length]);
  const lengthsTensor = new self.ort.Tensor('int64', BigInt64Array.from([BigInt(phonemeIds.length)]), [1]);

  const inf = currentConfig.inference || {};
  const noiseScale = Number.isFinite(Number(inf.noise_scale)) ? Number(inf.noise_scale) : 0.667;
  const baseLengthScale = Number.isFinite(Number(inf.length_scale)) ? Number(inf.length_scale) : 1.0;
  const noiseW = Number.isFinite(Number(inf.noise_w)) ? Number(inf.noise_w) : 0.8;

  const speed = (typeof msg.speed === 'number' && Number.isFinite(msg.speed) && msg.speed > 0.4)
    ? msg.speed
    : 0.92;
  const lengthScale = Math.max(0.7, Math.min(1.8, baseLengthScale / speed));

  const scalesTensor = new self.ort.Tensor('float32', new Float32Array([noiseScale, lengthScale, noiseW]), [3]);
  const feeds = { input: inputTensor, input_lengths: lengthsTensor, scales: scalesTensor };
  if (currentConfig.num_speakers && currentConfig.num_speakers > 1) {
    feeds.sid = new self.ort.Tensor('int64', BigInt64Array.from([BigInt(0)]), [1]);
  }

  const results = await currentSession.run(feeds);
  const outputTensor = results.output || results[Object.keys(results)[0]];
  if (!outputTensor || !outputTensor.data || outputTensor.data.length === 0) {
    throw new Error('ONNX model nevrátil zvuková data.');
  }

  const sampleRate = (currentConfig.audio && Number.isFinite(Number(currentConfig.audio.sample_rate)))
    ? Number(currentConfig.audio.sample_rate)
    : 22050;

  return encodeWav16BitMono(outputTensor.data, sampleRate);
}

self.onmessage = async (ev) => {
  const msg = ev.data || {};
  const reqId = msg.reqId;
  try {
    if (msg.type === 'init') {
      await initModel(msg);
      self.postMessage({ reqId, ok: true, voiceId: loadedVoiceId });
      return;
    }
    if (msg.type === 'synthesize') {
      const wavBuffer = await synthesizeText(msg);
      self.postMessage({ reqId, ok: true, wavBuffer }, [wavBuffer]);
      return;
    }
    self.postMessage({ reqId, ok: false, error: `Neznámý příkaz: ${msg.type}` });
  } catch (err) {
    self.postMessage({ reqId, ok: false, error: err && err.message ? err.message : String(err) });
  }
};
