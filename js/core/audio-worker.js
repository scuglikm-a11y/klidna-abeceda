/* ==========================================================================
   WEB WORKER: 100 % offline syntéza (ONNX Runtime Web + Piper Phonemize)
   Běží mimo hlavní vlákno — dotykové ovládání na tabletu nikdy nezamrzne.
   Cesta z js/core/audio-worker.js k lib/tts/ je ../../lib/tts/
   Etapa 5.30:
   - Rozdělení víceslovných vět do 1 dávky fonetizátoru + řízená 220 ms pauza
   - Podpora sloučených dvojhlásek (vowel_clusters) pro jirka.onnx (aʊ/oʊ/eɪ…)
   - Bezpečný energetický ořez přebytečného ticha modelu (chrání plozivy -t/-k/-p)
   - Jednotný tichý náběh 50 ms + doběh 180 ms (žádné useknuté sykavky ani 1s díry)
   - Čistá IPA výjimka pro slabičné l v českém slově „vlk“ (vˈl̩k)
   ========================================================================== */

'use strict';

const LIB_TTS_BASE = new URL('../../lib/tts/', self.location.href).href;

let ortLoaded = false;
let phonemizerLoaded = false;
let currentSession = null;
let currentConfig = null;
let loadedVoiceId = null;

// Etapa 5.11: 1× přednačtený a předkompilovaný fonetizátor v RAM workeru
let phonemizeAssetsPromise = null;
let compiledPhonemizeWasm = null;
let cachedPhonemizeWasmBytes = null;
let cachedEspeakDataBuffer = null;
const phonemeCache = new Map();
const MAX_PHONEME_CACHE = 500;

/* Rozdělí text na samostatné věty podle . / ? / ! (aby se mezi větami dala vložit čistá pauza) */
function splitSentencesForPiper(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Rozdělí za . ? ! následovaným mezerou (nebo těsně dalším písmenem)
  const parts = clean.split(/(?<=[.?!])\s+(?=\S)/).map((s) => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts : [clean];
}

/* Zkontroluje, zda v config.phoneme_id_map existují 2znakové shluky (např. Jirka: aʊ, oʊ, eɪ, aɪ, ɔɪ) */
function hasMultiCharPhonemes(idMap) {
  if (!idMap || typeof idMap !== 'object') return false;
  const keys = Object.keys(idMap);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].length > 1) return true;
  }
  return false;
}

/* Přesná IPA oprava slabičného l v „vlk“ (espeak-ng ho jinak hláskuje jako vˈeːˌelkˌaː = „vé-el-ká“) */
function patchCzechIpaPhonemes(phonemes, sourceText) {
  if (!Array.isArray(phonemes) || phonemes.length === 0) return phonemes;
  if (!/(^|[^\p{L}])vlk(?=$|[^\p{L}])/iu.test(String(sourceText || ''))) return phonemes;
  const out = [];
  const bad = ['v', 'ˈ', 'e', 'ː', 'ˌ', 'e', 'l', 'k', 'ˌ', 'a', 'ː'];
  const good = ['v', 'ˈ', 'l', '̩', 'k'];
  let i = 0;
  while (i < phonemes.length) {
    let matched = true;
    if (i + bad.length <= phonemes.length) {
      for (let j = 0; j < bad.length; j++) {
        if (phonemes[i + j] !== bad[j]) { matched = false; break; }
      }
    } else {
      matched = false;
    }
    if (matched) {
      for (let k = 0; k < good.length; k++) out.push(good[k]);
      i += bad.length;
    } else {
      out.push(phonemes[i]);
      i += 1;
    }
  }
  return out;
}

function mapPhonemesToIds(phonemes, config) {
  const idMap = config && config.phoneme_id_map;
  if (!idMap || !Array.isArray(phonemes) || phonemes.length === 0) return null;
  const bos = Array.isArray(idMap['^']) ? idMap['^'] : [1];
  const pad = Array.isArray(idMap['_']) ? idMap['_'] : [0];
  const eos = Array.isArray(idMap['$']) ? idMap['$'] : [2];
  const useMulti = hasMultiCharPhonemes(idMap);

  const ids = [];
  for (let b = 0; b < bos.length; b++) ids.push(bos[b]);

  for (let i = 0; i < phonemes.length; i++) {
    let mapped = null;
    if (useMulti && i + 1 < phonemes.length) {
      const pair = phonemes[i] + phonemes[i + 1];
      if (Array.isArray(idMap[pair]) && idMap[pair].length > 0) {
        mapped = idMap[pair];
        i += 1;
      }
    }
    if (!mapped) {
      const single = idMap[phonemes[i]];
      if (Array.isArray(single) && single.length > 0) mapped = single;
    }
    if (mapped) {
      for (let p = 0; p < pad.length; p++) ids.push(pad[p]);
      for (let m = 0; m < mapped.length; m++) ids.push(mapped[m]);
    }
  }

  for (let p = 0; p < pad.length; p++) ids.push(pad[p]);
  for (let e = 0; e < eos.length; e++) ids.push(eos[e]);
  return ids.length > 3 ? ids : null;
}

/* Bezpečný energetický ořez přebytečného ticha modelu (chrání začátek i tiché koncové souhlásky -t/-k/-p/-s) */
function trimModelSilence(samples, sampleRate) {
  if (!samples || samples.length === 0) return new Float32Array(0);
  const thr = 0.008;
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i] < 0 ? -samples[i] : samples[i];
    if (a > thr) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1 || last <= first) return samples;
  const keepPre = Math.round(sampleRate * 0.020);  // 20 ms ochrana náběhu (sykavky/plozivy)
  const keepPost = Math.round(sampleRate * 0.040); // 40 ms ochrana doznění (tiché -t/-k/-p)
  const start = Math.max(0, first - keepPre);
  const end = Math.min(samples.length, last + keepPost + 1);
  return samples.subarray(start, end);
}

/* Spojí více vět s řízenou přirozenou pauzou (výchozí 220 ms) a lehkým 4 ms fade-in/out proti lupnutí */
function joinSentenceChunks(chunks, sampleRate, pauseMs) {
  const valid = chunks.filter((c) => c && c.length > 0);
  if (valid.length === 0) return new Float32Array(0);
  if (valid.length === 1) return valid[0];

  const gapSamples = Math.max(0, Math.round(sampleRate * ((pauseMs || 220) / 1000)));
  let totalLen = 0;
  for (let i = 0; i < valid.length; i++) {
    totalLen += valid[i].length;
    if (i < valid.length - 1) totalLen += gapSamples;
  }

  const out = new Float32Array(totalLen);
  const fadeLen = Math.min(Math.round(sampleRate * 0.004), 100);
  let pos = 0;
  for (let i = 0; i < valid.length; i++) {
    const chunk = valid[i];
    out.set(chunk, pos);
    const fl = Math.min(fadeLen, Math.floor(chunk.length / 4));
    for (let f = 0; f < fl; f++) {
      const k = f / fl;
      out[pos + f] *= k;
      out[pos + chunk.length - 1 - f] *= k;
    }
    pos += chunk.length + (i < valid.length - 1 ? gapSamples : 0);
  }
  return out;
}

function encodeWav16BitMono(samples, sampleRate) {
  // Jednotný tichý náběh (50 ms — budí reproduktor tabletu bez useknutí s-/š-)
  // + doběh (180 ms — prohlížeč nikdy neusekne koncové souhlásky)
  const leadPad = Math.round(sampleRate * 0.05);
  const tailPad = Math.round(sampleRate * 0.18);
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

async function runPiperPhonemizeBatch(sentences, voice, useRamCache) {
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

  const payload = sentences.map((s) => ({ text: String(s || '') }));
  const mod = await self.createPiperPhonemize(modOpts);
  mod.callMain([
    '-l', voice,
    '--input', JSON.stringify(payload),
    '--espeak_data', '/espeak-ng-data'
  ]);
  return lines;
}

async function phonemizeSentences(text, config) {
  const voice = (config && config.espeak && config.espeak.voice) ? config.espeak.voice : 'cs';
  const cleanStr = String(text || '').trim();
  const cacheKey = `v2|${voice}|${loadedVoiceId || ''}|${cleanStr}`;
  if (phonemeCache.has(cacheKey)) {
    return phonemeCache.get(cacheKey);
  }

  const sentences = splitSentencesForPiper(cleanStr);
  if (sentences.length === 0) throw new Error('Prázdný text k syntéze.');

  await preloadPhonemizeAssets();

  let lines;
  const hasRamAssets = Boolean(compiledPhonemizeWasm || cachedPhonemizeWasmBytes || cachedEspeakDataBuffer);
  if (hasRamAssets) {
    try {
      lines = await runPiperPhonemizeBatch(sentences, voice, true);
    } catch (_e) {
      compiledPhonemizeWasm = null;
      cachedPhonemizeWasmBytes = null;
      cachedEspeakDataBuffer = null;
      lines = await runPiperPhonemizeBatch(sentences, voice, false);
    }
  } else {
    lines = await runPiperPhonemizeBatch(sentences, voice, false);
  }

  const parsedList = [];
  for (let i = 0; i < lines.length; i++) {
    try {
      const obj = JSON.parse(lines[i]);
      if (obj && (Array.isArray(obj.phoneme_ids) || Array.isArray(obj.phonemes))) {
        parsedList.push(obj);
      }
    } catch (e) { /* ignore */ }
  }
  if (parsedList.length === 0) throw new Error('Fonetizátor nevrátil data.');

  const resultSequences = [];
  for (let i = 0; i < parsedList.length; i++) {
    const parsed = parsedList[i];
    const srcSentence = sentences[i] || cleanStr;
    let seqIds = null;
    if (Array.isArray(parsed.phonemes) && parsed.phonemes.length > 0) {
      const patched = patchCzechIpaPhonemes(parsed.phonemes, srcSentence);
      seqIds = mapPhonemesToIds(patched, config);
    }
    if (!seqIds && Array.isArray(parsed.phoneme_ids) && parsed.phoneme_ids.length > 0) {
      seqIds = parsed.phoneme_ids;
    }
    if (seqIds && seqIds.length > 0) {
      resultSequences.push(seqIds);
    }
  }

  if (resultSequences.length === 0) throw new Error('Prázdná sekvence fonémů.');

  if (phonemeCache.size >= MAX_PHONEME_CACHE) {
    const oldestKey = phonemeCache.keys().next().value;
    if (oldestKey !== undefined) phonemeCache.delete(oldestKey);
  }
  phonemeCache.set(cacheKey, resultSequences);
  return resultSequences;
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

async function runSingleSequence(phonemeIds, speed) {
  const inputData = BigInt64Array.from(phonemeIds.map((id) => BigInt(id)));
  const inputTensor = new self.ort.Tensor('int64', inputData, [1, phonemeIds.length]);
  const lengthsTensor = new self.ort.Tensor('int64', BigInt64Array.from([BigInt(phonemeIds.length)]), [1]);

  const inf = currentConfig.inference || {};
  const noiseScale = Number.isFinite(Number(inf.noise_scale)) ? Number(inf.noise_scale) : 0.667;
  const baseLengthScale = Number.isFinite(Number(inf.length_scale)) ? Number(inf.length_scale) : 1.0;
  const noiseW = Number.isFinite(Number(inf.noise_w)) ? Number(inf.noise_w) : 0.8;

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
  return outputTensor.data;
}

async function synthesizeText(msg) {
  if (!currentSession || !currentConfig) {
    throw new Error('Hlasový model není inicializován.');
  }

  const speed = (typeof msg.speed === 'number' && Number.isFinite(msg.speed) && msg.speed > 0.4)
    ? msg.speed
    : 0.92;
  const sampleRate = (currentConfig.audio && Number.isFinite(Number(currentConfig.audio.sample_rate)))
    ? Number(currentConfig.audio.sample_rate)
    : 22050;

  const sequences = await phonemizeSentences(msg.text, currentConfig);
  const chunks = [];
  for (let i = 0; i < sequences.length; i++) {
    const rawSamples = await runSingleSequence(sequences[i], speed);
    chunks.push(trimModelSilence(rawSamples, sampleRate));
  }

  const pauseMs = speed < 0.88 ? 250 : 220;
  const merged = joinSentenceChunks(chunks, sampleRate, pauseMs);
  return encodeWav16BitMono(merged, sampleRate);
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
