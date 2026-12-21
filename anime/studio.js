// Studio de dialogues animés : texte en dialogue → personnages 2D qui parlent → vidéo verticale.
import { LOOKS, SKINS, SKIN_NAMES, drawPerso, headY } from './persos.js';
import { SOL, DECOR_IDS, decorLabel, isNight, findDecor, drawDecor } from './decors.js';

const W = 720, H = 1280, WS = .85;           // monde 720×1280, échelle des personnages
const LEAD = .8, GAP = .35, TAIL = 1;
const $ = id => document.getElementById(id);
const cv = $('cv'), cx = cv.getContext('2d');

// ---------- voix ----------
export const VOICES = {
  tom:     { label: 'Tom (homme)',      m: 'tom' },
  pierre:  { label: 'Pierre (homme)',   m: 'upmc', sid: 1 },
  siwis:   { label: 'Siwis (femme)',    m: 'siwis' },
  jessica: { label: 'Jessica (femme)',  m: 'upmc', sid: 0 },
  fille:   { label: 'Petite fille',     m: 'siwis', p: 1.38 },
  garcon:  { label: 'Petit garçon',     m: 'upmc', sid: 0, p: 1.22 },
  papi:    { label: 'Vieil homme',      m: 'tom', p: .86, v: .9 },
  mamie:   { label: 'Vieille dame',     m: 'upmc', sid: 0, p: .9, v: .88 },
  monstre: { label: 'Monstre',          m: 'upmc', sid: 1, p: .68 },
  robot:   { label: 'Robot',            m: 'tom', p: .92, robot: true },
};
const LOOK_VOICE = { homme: ['tom', 'pierre'], femme: ['siwis', 'jessica'], garcon: ['garcon'], fille: ['fille'], papi: ['papi'], mamie: ['mamie'], monstre: ['monstre'], robot: ['robot'] };
const COLORS = ['#2f6fb0', '#d8456b', '#f2a531', '#7fc8a9', '#9b6bb5', '#e76f51', '#3a9d5d', '#c0504d'];
const HINTS = { 'LÉO': 'garcon', 'INÈS': 'fille', 'PAPI': 'papi', 'CHLOÉ': 'femme' };
const NARR = /^(narrat(eur|rice|ion)|voix off|conteur|conteuse)$/i;

// ---------- exemples ----------
const EXEMPLES = {
  'Le monstre sous le lit': `Titre : Le monstre sous le lit
[décor : chambre]
NARRATEUR : Il est trois heures du matin. Léo n'arrive pas à dormir.
LÉO (effrayé) : Maman ? Il y a quelque chose sous mon lit…
MAMAN : Mon chéri, il n'y a rien sous ton lit. Rendors-toi.
LÉO : Je te jure, je l'ai entendu respirer !
MAMAN (en colère) : Bon. Je regarde, et après, au lit.
NARRATEUR : Elle se penche… et soulève la couverture.
MONSTRE (content) : Enfin ! Quelqu'un qui me croit.
LÉO (crie) : MAMAN !`,
  'Le robot amoureux': `Titre : Le robot amoureux
[décor : parc]
ROBOT (content) : Bonjour. Je suis le modèle X-12. Je vous ai remarquée.
CHLOÉ (surprise) : Euh… bonjour ? Tu parles à moi ?
ROBOT : Affirmatif. Votre sourire augmente ma batterie de quarante pour cent.
CHLOÉ (contente) : C'est la chose la plus bizarre et la plus mignonne qu'on m'ait dite.
ROBOT (s'approche) : Voulez-vous partager un pique-nique ? J'apporte les boulons.
NARRATEUR : Et c'est ainsi que commença la plus étrange histoire d'amour du parc.`,
  'Le dernier métro': `Titre : Le dernier métro
[décor : métro]
NARRATEUR : Une heure du matin. Le dernier métro s'arrête entre deux stations.
INÈS (effrayée) : Pourquoi on ne bouge plus ?
PAPI : Ne t'inquiète pas, petite. Ça arrive souvent.
INÈS : Monsieur… il n'y avait personne à côté de vous il y a une seconde.
PAPI (triste) : Je sais. Je prends ce métro depuis 1974.
NARRATEUR : Les lumières s'éteignent. Quand elles se rallument, la place est vide.`,
};

// ---------- analyse du texte ----------
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EMOS = [[/effray|peur|terrifi|panique|tremble/, 'peur'], [/colere|enerv|furieu|fache|agace/, 'colere'], [/content|heureu|joie|rit|sourit|ravi|amuse/, 'content'],
  [/triste|pleur|deprim|desole/, 'triste'], [/surpri|etonn|choqu|stupef/, 'surpris'], [/crie|hurle/, 'peur']];
function directions(dirs) {
  const d = norm(dirs.join(' '));
  let emo = null; for (const [re, e] of EMOS) if (re.test(d)) { emo = e; break; }
  return {
    emo, shout: /crie|hurle/.test(d), whisper: /murmure|chuchote/.test(d),
    act: /approche|avance/.test(d) ? 1 : /recule/.test(d) ? -1 : 0,
    exit: /\b(part|sort|s'en va|disparait)\b/.test(d), enter: /arrive|entre|apparait/.test(d),
  };
}
export function parse(text) {
  const out = { title: '', items: [] };
  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const line = raw.trim(); if (!line) continue;
    let m;
    if ((m = line.match(/^\[\s*d[ée]cor\s*:?\s*([^\]]+)\]$/i))) { const id = findDecor(m[1]); if (id) out.items.push({ decor: id }); continue; }
    if ((m = line.match(/^titre\s*:\s*(.+)$/i))) { out.title = m[1].trim(); continue; }
    m = line.match(/^([A-Za-zÀ-ÖØ-öø-ÿ0-9'’.\- ]{1,26}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
    if (m && m[1].trim().split(/\s+/).length <= 3 && /^[A-ZÀ-ÖØ-Þ0-9]/.test(m[1].trim())) {
      const dirs = m[2] ? [m[2]] : [];
      const txt = m[3].replace(/\(([^)]*)\)/g, (_, d) => { dirs.push(d); return ''; }).replace(/\s+/g, ' ').trim();
      let who = m[1].trim().toUpperCase(); if (NARR.test(who)) who = 'NARRATEUR';
      if (txt) out.items.push({ who, text: txt, ...directions(dirs) });
      continue;
    }
    const last = out.items[out.items.length - 1];
    const txt = line.replace(/\(([^)]*)\)/g, '').trim();
    if (!txt) continue;
    if (last && last.who) last.text += ' ' + txt; else out.items.push({ who: 'NARRATEUR', text: txt, ...directions([]) });
  }
  return out;
}

// ---------- distribution ----------
const MALE_E = /(pierre|andre|alexandre|philippe|maxime|antoine|baptiste|jerome|guillaume|theophile|eugene|achille|hercule|george|jorge|mike|steve|jake|luke|dave|paul|rene|stephane)$/;
function guessLook(name) {
  const n = norm(name);
  if (/monstre|creature|bete|ogre|demon|fantome|dragon|alien|zombie|vampire/.test(n)) return 'monstre';
  if (/robot|android|machine|\bia\b|x-?\d/.test(n)) return 'robot';
  if (/mamie|mamy|grand.?mere|meme|vieille|grand-mere/.test(n)) return 'mamie';
  if (/papi|papy|grand.?pere|vieux|pepe|vieil/.test(n)) return 'papi';
  if (/fille|petite|soeur|fillette/.test(n)) return 'fille';
  if (/garcon|petit|frere|enfant|bebe/.test(n)) return 'garcon';
  if (/maman|mere|femme|madame|reine|princesse|tante|mme|dame|prof(esseure)?$/.test(n)) return 'femme';
  if (/papa|pere|homme|monsieur|roi|prince|oncle|policier|docteur/.test(n)) return 'homme';
  const first = n.split(/\s+/)[0];
  return /(a|e|ie|ine|elle|ette|y)$/.test(first) && !MALE_E.test(first) ? 'femme' : 'homme';
}
let cast = {};       // NOM -> { look, skin, color, voice }
let exampleLoaded = true;
let narrVoice = '';
function buildCast(parsed, saved = {}) {
  const names = [...new Set(parsed.items.filter(i => i.who && i.who !== 'NARRATEUR').map(i => i.who))];
  const next = {}, usedVoice = {};
  names.forEach((n, i) => {
    const prev = cast[n] || saved[n];
    if (prev) { next[n] = prev; usedVoice[prev.voice] = 1; return; }
  });
  names.forEach((n, i) => {
    if (next[n]) return;
    const look = HINTS[n] && exampleLoaded ? HINTS[n] : guessLook(n);
    const opts = LOOK_VOICE[look]; const voice = opts.find(v => !usedVoice[v]) || opts[0]; usedVoice[voice] = 1;
    next[n] = { look, skin: i % 4 === 3 ? 2 : i % 2, color: COLORS[i % COLORS.length], voice };
  });
  cast = next;
  if (!narrVoice || !VOICES[narrVoice]) narrVoice = ['tom', 'pierre', 'siwis', 'jessica'].find(v => !usedVoice[v]) || 'tom';
}

// ---------- synthèse ----------
let audio = [];   // par réplique : { key, samples, sr, p, dur, env, vol }
const voiceOf = it => it.who === 'NARRATEUR' ? narrVoice : (cast[it.who] || {}).voice || 'tom';
const lineSpeed = it => +$('speed').value * (it.shout ? 1.08 : 1) * (it.emo === 'peur' ? 1.06 : it.emo === 'triste' ? .9 : 1);
const lineKey = it => [voiceOf(it), lineSpeed(it), it.text].join('|');
function envelope(samples, sr) {
  const hop = Math.round(sr / 100), env = new Float32Array(Math.ceil(samples.length / hop));
  for (let i = 0; i < env.length; i++) { let s = 0; const a = i * hop, b = Math.min(samples.length, a + hop); for (let k = a; k < b; k++) s += samples[k] * samples[k]; env[i] = Math.sqrt(s / Math.max(1, b - a)); }
  const sorted = Array.from(env).sort((x, y) => x - y), ref = sorted[Math.floor(sorted.length * .95)] || 1;
  for (let i = 0; i < env.length; i++) env[i] = Math.min(1, env[i] / ref);
  return env;
}
async function synthAll(lines, onStatus) {
  const V = await import('../voix/voix.js');
  const models = [...new Set(lines.map(it => VOICES[voiceOf(it)].m))];
  for (const m of models) if (!V.prete(m)) await V.charger(m, f => onStatus(`Chargement des voix (${models.indexOf(m) + 1}/${models.length})… ${Math.round(f * 100)} %`));
  for (let i = 0; i < lines.length; i++) {
    const it = lines[i], key = lineKey(it);
    if (audio[i] && audio[i].key === key) continue;
    onStatus(`Voix… réplique ${i + 1}/${lines.length}`);
    const vc = VOICES[voiceOf(it)], p = vc.p || 1;
    const o = await V.parler(it.text, { voix: vc.m, sid: vc.sid || 0, vitesse: lineSpeed(it) * (vc.v || 1) / p });
    let samples = o.samples;
    if (vc.robot) { samples = Float32Array.from(samples, (x, k) => x * (.55 + .45 * Math.sin(k / o.sampleRate * 2 * Math.PI * 55))); }
    audio[i] = { key, samples, sr: o.sampleRate, p, dur: samples.length / o.sampleRate / p, env: envelope(samples, o.sampleRate), vol: it.whisper ? .6 : 1 };
    await new Promise(r => setTimeout(r, 0));
  }
}

// ---------- chronologie ----------
let parsed = { title: '', items: [] }, tl = null;
const estDur = it => Math.max(1.2, it.text.split(/\s+/).length * .36 + .4);
function buildTimeline() {
  const lines = parsed.items.filter(i => i.who);
  let t = LEAD, decor = $('decor').value;
  const decors = [{ t: 0, id: decor }], L = [];
  let li = 0;
  for (const it of parsed.items) {
    if (it.decor) { if (!L.length) decors[0].id = it.decor; else decors.push({ t: Math.max(0, t - .2), id: it.decor }); continue; }
    const a = audio[li] && audio[li].key === lineKey(it) ? audio[li] : null;
    const dur = a ? a.dur : estDur(it);
    L.push({ ...it, i: li, start: t, dur, end: t + dur, a });
    t += dur + GAP; li++;
  }
  // présence des personnages
  const names = Object.keys(cast), chars = {};
  names.forEach((n, k) => {
    const mine = L.filter(l => l.who === n), first = mine[0];
    const firstIdx = first ? L.indexOf(first) : 0;
    const enterAt = first && (first.enter || firstIdx > 2) ? first.start - .5 : 0;
    const ex = mine.find(l => l.exit);
    chars[n] = { name: n, order: k, enterAt, exitAt: ex ? ex.end + .1 : Infinity, seed: k * 1.37 + 1 };
  });
  // déplacements (s'approche / recule)
  for (const l of L) if (l.act && chars[l.who]) (chars[l.who].moves = chars[l.who].moves || []).push({ t: l.start, d: l.act * 70 });
  // événements de placement
  const evTimes = [...new Set([0, ...Object.values(chars).flatMap(c => [c.enterAt, c.exitAt]).filter(x => isFinite(x))])].sort((a, b) => a - b);
  tl = { lines: L, decors, chars, evTimes, total: t + TAIL - GAP, title: parsed.title };
  return tl;
}
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
function slots(n) { return [[360], [220, 500], [140, 360, 580], [110, 270, 450, 610], [90, 225, 360, 495, 630]][Math.min(n, 5) - 1] || []; }
function arrangement(t) {
  const present = Object.values(tl.chars).filter(c => c.enterAt <= t + 1e-6 && c.exitAt > t).sort((a, b) => a.order - b.order);
  const xs = slots(present.length), pos = {};
  present.forEach((c, i) => pos[c.name] = xs[i]);
  return pos;
}
function positions(t) {
  const te = [...tl.evTimes].reverse().find(x => x <= t) ?? 0;
  const before = arrangement(te - .001), after = arrangement(te), k = ease((t - te) / .6);
  const out = {};
  for (const n of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const c = tl.chars[n];
    const off = n in before ? before[n] : (c.order % 2 ? W + 160 : -160);
    const on = n in after ? after[n] : (before[n] > 360 ? W + 160 : -160);
    let x = off + (on - off) * k;
    for (const mv of c.moves || []) x += mv.d * ease((t - mv.t) / .5) * (x < 360 ? 1 : -1);
    out[n] = x;
  }
  return out;
}

// ---------- caméra ----------
function shotFor(l, pos) {
  const wide = { cx: 360, cy: 622, z: 1.12 };
  if (!l || l.who === 'NARRATEUR' || !(l.who in pos)) return wide;
  const c = cast[l.who], L = LOOKS[c.look], hy = SOL + headY({ id: c.look }) * WS * (L.scale || 1);
  const idx = tl.lines.indexOf(l), sameAsPrev = idx > 0 && tl.lines[idx - 1].who === l.who;
  const others = Object.keys(pos).filter(n => n !== l.who);
  let z, x;
  if (idx % 4 === 3 && others.length && !sameAsPrev) { z = 1.28; x = (pos[l.who] + pos[others[0]]) / 2; }
  else { z = 1.65; x = pos[l.who]; }
  let cy = hy + (640 - 470) / z;
  cy = Math.min(cy, H - 640 / z); x = Math.max(360 / z, Math.min(W - 360 / z, x));
  return { cx: x, cy, z };
}
function camera(t, pos) {
  const L = tl.lines; let i = -1;
  for (let k = 0; k < L.length; k++) if (L[k].start <= t) i = k;
  const cur = shotFor(L[i], pos), prev = shotFor(L[i - 1], pos);
  const k = i >= 0 ? ease((t - L[i].start) / .45) : 1;
  const c = { cx: prev.cx + (cur.cx - prev.cx) * k, cy: prev.cy + (cur.cy - prev.cy) * k, z: prev.z + (cur.z - prev.z) * k };
  if (i >= 0 && L[i].shout) { const s = Math.max(0, 1 - (t - L[i].start) / .7) * 12; c.cx += Math.sin(t * 61) * s; c.cy += Math.cos(t * 53) * s; }
  return { cam: c, line: L[i], idx: i };
}

// ---------- rendu d'une image ----------
const wordsOf = s => String(s).trim().split(/\s+/).filter(Boolean).reduce((o, w) => { if (o.length && /^[:;!?»…]+$/.test(w)) o[o.length - 1] += ' ' + w; else o.push(w); return o; }, []);
function wordAt(text, frac) { const w = wordsOf(text), tot = w.reduce((a, x) => a + x.length + 1, 0); let acc = 0; for (let i = 0; i < w.length; i++) { acc += w[i].length + 1; if (acc >= frac * tot) return i; } return w.length - 1; }
function wrap(ws, max) { const lines = []; let cur = []; for (const w of ws) { if (cx.measureText([...cur, w].join(' ')).width > max && cur.length) { lines.push(cur); cur = [w]; } else cur.push(w); } if (cur.length) lines.push(cur); return lines; }

export function render(t) {
  if (!tl) return;
  const pos = positions(t), { cam, line, idx } = camera(t, pos);
  const decor = [...tl.decors].reverse().find(d => d.t <= t).id;
  cx.save();
  cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  cx.translate(360, 640); cx.scale(cam.z, cam.z); cx.translate(-cam.cx, -cam.cy);
  drawDecor(cx, decor, t);
  const speaking = line && line.who !== 'NARRATEUR' && t <= line.end + .05 ? line.who : null;
  const order = Object.keys(pos).sort((a, b) => (a === speaking) - (b === speaking));
  for (const n of order) {
    const c = cast[n], ch = tl.chars[n]; if (!c) continue;
    const x = pos[n];
    // dernière émotion de ce personnage
    let emo = null, myLine = null;
    for (const l of tl.lines) if (l.who === n && l.start <= t) { emo = l.emo; myLine = l; }
    const talking = speaking === n;
    let amp = 0;
    if (talking) {
      const lt = t - line.start;
      if (line.a) { const e = line.a.env, k = Math.floor(lt * line.a.p * 100); amp = k >= 0 && k < e.length ? e[k] : 0; }
      else amp = lt < line.dur ? .35 + .35 * Math.sin(lt * 18) : 0;
    }
    const target = speaking && speaking !== n ? pos[speaking] : (Object.entries(pos).find(([m]) => m !== n) || [, 360])[1];
    const look = Math.max(-1, Math.min(1, (target - x) / 150));
    const ph = (t + ch.seed * 1.7) % 3.7, blink = ph < .14 ? 1 - Math.abs(ph - .07) / .07 : 0;
    let jump = 0; if (myLine && (myLine.emo === 'surpris' || myLine.shout) && t - myLine.start < .45) jump = Math.sin((t - myLine.start) / .45 * Math.PI) * 28;
    cx.save(); cx.translate(x, SOL); cx.scale(WS, WS);
    drawPerso(cx, { id: c.look }, { t, amp, blink, look, emo, talking, seed: ch.seed, color: c.color, skin: SKINS[c.skin] || SKINS[0], jump });
    cx.restore();
  }
  cx.restore();
  if (isNight(decor)) { cx.fillStyle = 'rgba(15,20,60,.16)'; cx.fillRect(0, 0, W, H); }
  const vg = cx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
  // titre
  if (tl.title && t < 2.6) {
    cx.globalAlpha = Math.min(1, (2.6 - t) / .4); cx.font = '50px Anton, Impact, sans-serif';
    const ls = wrap(tl.title.toUpperCase().split(/\s+/), 600); let y = 110;
    for (const l of ls) { const s = l.join(' '), tw = cx.measureText(s).width; cx.fillStyle = '#ff2d55'; cx.fillRect(W / 2 - tw / 2 - 18, y - 8, tw + 36, 68); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.fillText(s, W / 2, y); y += 74; }
    cx.globalAlpha = 1;
  }
  // sous-titres
  if (line && t <= line.end + GAP) {
    const lt = t - line.start, w = wordsOf(line.text), wi = wordAt(line.text, Math.min(1, Math.max(0, lt) / line.dur));
    const c0 = Math.floor(wi / 4) * 4, chunk = w.slice(c0, c0 + 4);
    cx.font = '62px Anton, Impact, sans-serif'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    const ls = wrap(chunk.map(x => x.toUpperCase()), 620); let y = H * .79 - (ls.length - 1) * 38, k = c0;
    if (line.who !== 'NARRATEUR') {
      const c = cast[line.who]; cx.font = '30px Inter, sans-serif'; cx.textAlign = 'center';
      const nm = line.who, nw = cx.measureText(nm).width + 32;
      cx.fillStyle = c ? c.color : '#333'; cx.beginPath(); cx.roundRect(W / 2 - nw / 2, y - 98, nw, 46, 23); cx.fill();
      cx.fillStyle = '#fff'; cx.fillText(nm, W / 2, y - 74);
      cx.font = '62px Anton, Impact, sans-serif';
    }
    cx.textAlign = 'left';
    for (const l of ls) {
      let x = W / 2 - (cx.measureText(l.join(' ')).width + l.length * 4) / 2;
      for (const wd of l) {
        const on = k === wi;
        cx.lineWidth = 13; cx.strokeStyle = '#000'; cx.strokeText(wd, x, y);
        cx.fillStyle = on ? '#ffe14d' : line.who === 'NARRATEUR' ? '#dfe8ff' : '#fff'; cx.fillText(wd, x, y);
        x += cx.measureText(wd).width + 20; k++;
      }
      y += 76;
    }
  }
}

// ---------- musique ----------
const CH = { minor: [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]], major: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]] };
function music(ac, out, len, level) {
  const kind = $('music').value; if (kind === 'none') return { stop() {} };
  const prog = CH[kind === 'joyeuse' ? 'major' : 'minor'], master = ac.createGain(), t0 = ac.currentTime, nodes = [];
  master.gain.value = 0; master.connect(out); master.gain.linearRampToValueAtTime(level, t0 + 2);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(master);
  for (let k = 0; k * 4 < len + 4; k++) {
    const ch = prog[k % 4], st = t0 + k * 4;
    for (const f of [ch[0] / 2, ...ch]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.06, st + 1.2); g.gain.linearRampToValueAtTime(0, st + 4.6); o.connect(g).connect(lp); o.start(st); o.stop(st + 4.7); nodes.push(o); }
    for (let j = 0; j < 8; j++) { const o = ac.createOscillator(), g = ac.createGain(), s = st + j * .5; o.type = 'sine'; o.frequency.value = ch[j % 3] * 2; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.03, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .45); o.connect(g).connect(master); o.start(s); o.stop(s + .5); nodes.push(o); }
  }
  return { stop() { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(() => nodes.forEach(o => { try { o.stop(); } catch (e) {} }), 1200); } };
}
function scheduleVoices(ac, out, at) {
  const srcs = [];
  for (const l of tl.lines) {
    if (!l.a) continue;
    const b = ac.createBuffer(1, l.a.samples.length, l.a.sr); b.copyToChannel(l.a.samples, 0);
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = l.a.p;
    const g = ac.createGain(); g.gain.value = 1.15 * l.a.vol; s.connect(g).connect(out); s.start(at + l.start); srcs.push(s);
  }
  return () => srcs.forEach(s => { try { s.stop(); } catch (e) {} });
}

// ---------- lecture, export ----------
let busy = false, player = null, lastBlob = null, lastExt = 'webm';
const setStatus = s => $('status').textContent = s;
const lock = on => { busy = on; for (const id of ['make', 'play', 'exp']) $(id).disabled = on; };
function stopAll() { if (player) { player.stop(); player = null; } $('play').textContent = '▶ Lire'; }
function loop(clock, total, onEnd) {
  let raf; const tick = () => { const t = clock(); if (t >= total) { onEnd(); return; } render(t); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
}
async function prepare() {
  parsed = parse($('script').value); buildCast(parsed, loadSaved().cast || {}); drawCast();
  const lines = parsed.items.filter(i => i.who);
  if (!lines.length) throw new Error('écris au moins une réplique, par exemple « LÉA : Bonjour ! »');
  try { await synthAll(lines, setStatus); } catch (e) { setStatus('Voix indisponibles (' + (e.message || e) + '), la vidéo sera muette.'); await new Promise(r => setTimeout(r, 1500)); }
  buildTimeline(); save();
}
async function play() {
  if (player) { stopAll(); render(LEAD); return; }
  if (busy) return;
  $('out').hidden = true; lock(true);
  const ac = new AudioContext(); await ac.resume().catch(() => {});
  try { await prepare(); } catch (e) { setStatus(e.message || String(e)); lock(false); ac.close(); return; }
  lock(false);
  const t0 = ac.currentTime + .15, m = music(ac, ac.destination, tl.total, .06), stopV = scheduleVoices(ac, ac.destination, t0);
  let done = false, stopLoop = null;
  const fin = () => { if (done) return; done = true; stopLoop && stopLoop(); stopV(); m.stop(); setTimeout(() => ac.close(), 1500); player = null; $('play').textContent = '▶ Lire'; };
  player = { stop: fin }; $('play').textContent = '■ Arrêter'; setStatus('Lecture…');
  stopLoop = loop(() => Math.max(0, ac.currentTime - t0), tl.total, fin);
}
async function exportVideo() {
  if (busy) return; stopAll(); lock(true); $('dl').hidden = true; $('out').hidden = true;
  try {
    await prepare();
    const ac = new AudioContext(); await ac.resume().catch(() => {});
    const dest = ac.createMediaStreamDestination(), stream = cv.captureStream(30);
    const t0 = ac.currentTime + .1, m = music(ac, dest, tl.total, .06), stopV = scheduleVoices(ac, dest, t0);
    stream.addTrack(dest.stream.getAudioTracks()[0]);
    const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
    const mime = types.find(x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';
    lastExt = mime.includes('mp4') ? 'mp4' : 'webm';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6e6 } : {}), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const stopped = new Promise(r => rec.onstop = r); rec.start(500);
    const clock = () => Math.max(0, ac.currentTime - t0);
    const iv = setInterval(() => setStatus(`Enregistrement… ${Math.min(100, Math.round(clock() / tl.total * 100))} %`), 400);
    await new Promise(r => { player = { stop: r }; loop(clock, tl.total, r); }); player = null;
    clearInterval(iv); rec.stop(); m.stop(); stopV(); await stopped; stream.getTracks().forEach(x => x.stop()); setTimeout(() => ac.close(), 1500);
    lastBlob = new Blob(chunks, { type: mime || 'video/webm' });
    const v = $('out'); v.src = URL.createObjectURL(lastBlob); v.hidden = false; $('dl').hidden = false;
    setStatus(`Vidéo prête (${lastExt.toUpperCase()}, ${(lastBlob.size / 1e6).toFixed(1)} Mo, ${Math.round(tl.total)} s).`);
  } catch (e) { setStatus("La vidéo n'a pas pu être créée : " + (e.message || e)); }
  lock(false);
}

// ---------- interface ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opt = (obj, sel, lab = x => x.label) => Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(lab(v))}</option>`).join('');
function drawCast() {
  const names = Object.keys(cast);
  $('cast').innerHTML = names.map((n, i) => {
    const c = cast[n], human = !LOOKS[c.look].kind;
    return `<div class="pc" data-n="${esc(n)}"><canvas width="160" height="220" aria-hidden="true"></canvas><div class="pf">
      <b style="color:${esc(c.color)}">${esc(n)}</b>
      <label>Apparence<select data-k="look">${opt(LOOKS, c.look)}</select></label>
      <label>Voix<select data-k="voice">${opt(VOICES, c.voice)}</select></label>
      <label${human ? '' : ' hidden'}>Peau<select data-k="skin">${SKIN_NAMES.map((s, k) => `<option value="${k}"${k === c.skin ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Couleur<input type="color" data-k="color" value="${esc(c.color)}"></label>
    </div></div>`;
  }).join('') + `<div class="pc narr"><div class="pf"><b>NARRATEUR</b><label>Voix<select id="narr">${opt(VOICES, narrVoice)}</select></label></div></div>`;
  $('cast').querySelectorAll('.pc[data-n]').forEach(el => {
    const c = cast[el.dataset.n], g = el.querySelector('canvas').getContext('2d');
    g.clearRect(0, 0, 160, 220); g.save(); g.translate(80, 212); const k = .34 / (LOOKS[c.look].scale || 1); g.scale(k, k);
    drawPerso(g, { id: c.look }, { t: 1, amp: 0, blink: 0, look: 0, emo: 'content', talking: false, seed: 1, color: c.color, skin: SKINS[c.skin] }); g.restore();
  });
  $('ncast').textContent = names.length ? `${names.length} personnage${names.length > 1 ? 's' : ''}` : 'Aucun personnage : écris des répliques « NOM : texte ».';
}
$('cast').addEventListener('change', e => {
  if (e.target.id === 'narr') { narrVoice = e.target.value; save(); return; }
  const el = e.target.closest('.pc'), k = e.target.dataset.k; if (!el || !k) return;
  const c = cast[el.dataset.n]; c[k] = k === 'skin' ? +e.target.value : e.target.value;
  if (k === 'look') c.voice = LOOK_VOICE[c.look][0];
  drawCast(); refresh(); save();
});
function refresh() { parsed = parse($('script').value); buildCast(parsed, loadSaved().cast || {}); buildTimeline(); if (!player) render(Math.min(tl.total - .1, (tl.lines[0] ? tl.lines[0].start : 0) + .3)); }
let deb = null;
$('script').addEventListener('input', () => { exampleLoaded = false; clearTimeout(deb); deb = setTimeout(() => { refresh(); drawCast(); save(); }, 350); });
for (const id of ['decor', 'music', 'speed']) $(id).addEventListener('change', () => { refresh(); save(); });
$('decor').innerHTML = DECOR_IDS.map(d => `<option value="${d}">${esc(decorLabel(d))}</option>`).join('');
$('ex').innerHTML = Object.keys(EXEMPLES).map(k => `<button data-ex="${esc(k)}">${esc(k)}</button>`).join('');
$('ex').addEventListener('click', e => { const k = e.target.dataset.ex; if (!k) return; $('script').value = EXEMPLES[k]; exampleLoaded = true; cast = {}; narrVoice = ''; audio = []; refresh(); drawCast(); save(); });
$('make').onclick = exportVideo; $('play').onclick = play; $('exp').onclick = exportVideo;
$('dl').onclick = () => { if (!lastBlob) return; const a = document.createElement('a'); a.href = $('out').src; a.download = (tl.title || 'dialogue').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.' + lastExt; document.body.appendChild(a); a.click(); a.remove(); };

// ---------- sauvegarde ----------
const KEY = 'studio-anime.v1';
function loadSaved() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
function save() { try { const old = loadSaved(); localStorage.setItem(KEY, JSON.stringify({ script: $('script').value, cast: { ...(old.cast || {}), ...cast }, narr: narrVoice, decor: $('decor').value, music: $('music').value, speed: $('speed').value })); } catch (e) {} }

(async () => {
  const s = loadSaved();
  $('script').value = s.script || EXEMPLES['Le monstre sous le lit'];
  for (const k of ['decor', 'music', 'speed']) if (s[k]) { $(k).value = s[k]; if (!$(k).value) $(k).selectedIndex = 0; }
  narrVoice = s.narr || '';
  try { await document.fonts.load('62px Anton'); } catch (e) {}
  refresh(); drawCast();
  setStatus('Écris ou modifie le dialogue, puis « Créer la vidéo ».');
})();
