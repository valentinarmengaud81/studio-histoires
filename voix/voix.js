// Voix françaises calculées dans le navigateur, avec Piper.
// - Phonémisation : espeak-ng en WebAssembly (piper_phonemize.*, fichiers de ce dossier).
// - Synthèse : ONNX Runtime Web (ort.*, fichiers de ce dossier).
// - Modèles de voix : téléchargés depuis Hugging Face (rhasspy/piper-voices) au premier usage,
//   puis gardés dans le cache du navigateur.
const ici = new URL('./', import.meta.url).href;
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/';
export const VOIX = {
  tom:   { nom: 'Tom (homme)',    url: HF + 'tom/medium/fr_FR-tom-medium.onnx',     taille: 63153773 },
  siwis: { nom: 'Siwis (femme)',  url: HF + 'siwis/medium/fr_FR-siwis-medium.onnx', taille: 63149190 },
  // Modèle à deux locuteurs : jessica (sid 0) et pierre (sid 1).
  upmc:  { nom: 'Jessica et Pierre', url: HF + 'upmc/medium/fr_FR-upmc-medium.onnx', taille: 76682529 },
};
// Pour les tests : permet de remplacer l'adresse des modèles.
export function setModelUrl(v, url) { if (VOIX[v]) VOIX[v].url = url; }

const COMMUN = 18077249 + 635212 + 10595041 + 142930 + 120714;
const CACHE = 'studio-histoires-voix-v1';
const prets = {};      // voix -> { cfg, session }
const enCours = {};
let commun = null;     // Promise<{ phonData, phonWasm }>

function script(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error('Impossible de charger ' + src));
    document.head.appendChild(s);
  });
}

async function octets(url, onBytes, garder) {
  let cache = null, r = null;
  if (garder && 'caches' in self) {
    try { cache = await caches.open(CACHE); r = await cache.match(url); } catch (e) { cache = null; }
  }
  const depuisCache = !!r;
  if (!r) r = await fetch(url);
  if (!r.ok) throw new Error(url + ' : erreur ' + r.status);
  const lecteur = r.clone().body.getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    parts.push(value); n += value.length; onBytes && onBytes(value.length);
  }
  if (cache && !depuisCache) { try { await cache.put(url, r); } catch (e) {} }
  const out = new Uint8Array(n); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function chargerCommun(tick) {
  if (!commun) {
    commun = (async () => {
      await Promise.all([script(ici + 'ort.wasm.min.js'), script(ici + 'piper_phonemize.js')]);
      tick(142930 + 120714);
      const [phonData, phonWasm, ortWasm] = await Promise.all([
        octets(ici + 'piper_phonemize.data', tick),
        octets(ici + 'piper_phonemize.wasm', tick),
        octets(ici + 'ort-wasm-simd.wasm', tick),
      ]);
      const ort = window.ort;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = ici;
      try { ort.env.wasm.wasmBinary = ortWasm; } catch (e) {}
      return { phonData, phonWasm };
    })();
    commun.catch(() => { commun = null; });
  } else tick(COMMUN);
  return commun;
}

export function prete(v) { return !!prets[v]; }

// onProgress(fraction de 0 à 1)
export function charger(v, onProgress) {
  if (!VOIX[v]) v = 'tom';
  if (prets[v]) return Promise.resolve();
  if (enCours[v]) return enCours[v];
  const total = COMMUN + VOIX[v].taille;
  let recu = 0;
  const tick = b => { recu += b; onProgress && onProgress(Math.min(1, recu / total)); };
  enCours[v] = (async () => {
    const [, cfg, modele] = await Promise.all([
      chargerCommun(tick),
      octets(VOIX[v].url + '.json', null, true).then(b => JSON.parse(new TextDecoder().decode(b))),
      octets(VOIX[v].url, tick, true),
    ]);
    const session = await window.ort.InferenceSession.create(modele, { executionProviders: ['wasm'] });
    prets[v] = { cfg, session };
  })();
  enCours[v].catch(() => {}).finally(() => { delete enCours[v]; });
  return enCours[v];
}

async function phonemes(texte, langue) {
  const { phonData, phonWasm } = await commun;
  return new Promise(async (ok, ko) => {
    const ids = [];
    let minuteur = null;
    const fini = () => { clearTimeout(minuteur); minuteur = setTimeout(() => ok(ids), 30); };
    const dataUrl = URL.createObjectURL(new Blob([phonData]));
    try {
      const mod = await window.createPiperPhonemize({
        wasmBinary: phonWasm,
        locateFile: f => f.endsWith('.data') ? dataUrl : ici + f,
        print: ligne => {
          try { const v = JSON.parse(ligne); if (v.phoneme_ids) { ids.push(...v.phoneme_ids); fini(); } } catch (e) {}
        },
        printErr: () => {},
      });
      mod.callMain(['-l', langue, '--input', JSON.stringify([{ text: texte }]), '--espeak_data', '/espeak-ng-data']);
      if (!minuteur) minuteur = setTimeout(() => ids.length ? ok(ids) : ko(new Error('phonémisation vide')), 3000);
    } catch (e) { ko(e); }
    finally { setTimeout(() => URL.revokeObjectURL(dataUrl), 5000); }
  });
}

// Renvoie { samples: Float32Array, sampleRate }
export async function parler(texte, { voix = 'tom', vitesse = 1, sid = 0 } = {}) {
  if (!VOIX[voix]) voix = 'tom';
  await charger(voix);
  const { cfg, session } = prets[voix];
  const ort = window.ort;
  const max = cfg.num_symbols || 256;
  const ids = (await phonemes(texte.replace(/\s+/g, ' ').trim(), cfg.espeak.voice)).filter(i => i < max);
  const inf = cfg.inference;
  const entrees = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale, inf.length_scale / vitesse, inf.noise_w]), [3]),
  };
  if ((cfg.num_speakers || 1) > 1) entrees.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(sid)]), [1]);
  const sortie = await session.run(entrees);
  return { samples: sortie.output.data, sampleRate: cfg.audio.sample_rate };
}
