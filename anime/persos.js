// Personnages 2D dessinés au canvas, animés image par image.
// drawPerso(g, look, s) dessine le personnage les pieds à l'origine (0,0), vers le haut en y négatif.
// s = { t, amp (bouche 0..1), blink (0..1), look (-1..1, direction du regard), emo, talking, seed, color }

export const LOOKS = {
  homme:   { label: 'Homme',       skin: 1, hair: '#3b2a20', style: 'court',    top: '#2f6fb0', bottom: '#2b2f3a', scale: 1,    head: 1 },
  femme:   { label: 'Femme',       skin: 0, hair: '#7a3b1e', style: 'long',     top: '#d8456b', bottom: '#3a2f4a', scale: .95,  head: 1, lashes: true },
  garcon:  { label: 'Garçon',      skin: 1, hair: '#2a1d14', style: 'meche',    top: '#f2a531', bottom: '#2e5d8c', scale: .66,  head: 1.25, cheeks: true },
  fille:   { label: 'Fille',       skin: 0, hair: '#e0a23a', style: 'couettes', top: '#7fc8a9', bottom: '#d65a7d', scale: .64,  head: 1.25, cheeks: true, lashes: true },
  papi:    { label: 'Grand-père',  skin: 0, hair: '#dedede', style: 'chauve',   top: '#7a6a55', bottom: '#4a4a4a', scale: .95,  head: 1, beard: true, glasses: true, hunch: true },
  mamie:   { label: 'Grand-mère',  skin: 0, hair: '#e6e6e6', style: 'chignon',  top: '#9b6bb5', bottom: '#5a4a6a', scale: .9,   head: 1, glasses: true, lashes: true },
  monstre: { label: 'Monstre',     kind: 'monstre', top: '#7b4fd6', scale: 1.1 },
  robot:   { label: 'Robot',       kind: 'robot',   top: '#9aa7b8', scale: 1 },
};
export const SKINS = ['#f3cda9', '#e2aa82', '#c27f55', '#8a5638'];
export const SKIN_NAMES = ['Claire', 'Mate', 'Hâlée', 'Foncée'];

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const ell = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); };
function shade(hex, f) {
  let n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255;
  const m = f < 0 ? 0 : 255, a = Math.abs(f);
  return `rgb(${Math.round(r + (m - r) * a)},${Math.round(gg + (m - gg) * a)},${Math.round(b + (m - b) * a)})`;
}

// Hauteur approximative de la tête (au-dessus des pieds), pour cadrer la caméra.
export function headY(look) {
  const L = LOOKS[look.id] || LOOKS.homme;
  if (L.kind === 'monstre') return -300 * L.scale;
  if (L.kind === 'robot') return -440 * L.scale;
  return -470 * L.scale;
}

// Angles des bras selon l'émotion et la parole. a = bras (0 = vers le bas, + = vers l'extérieur), e = coude.
function armPose(s, side) {
  const t = s.t, w = Math.sin(t * 1.3 + s.seed + side) * .04;
  const talk = s.talking ? 1 : 0;
  switch (s.emo) {
    case 'peur': return { a: .55 + Math.sin(t * 20) * .03, e: -3.05 };
    case 'colere': return side > 0 && talk ? { a: 1.1 + Math.sin(t * 7) * .35, e: -1.6 } : { a: .75, e: -1.45 };
    case 'content': return side > 0 ? { a: 2.5 + Math.sin(t * 7) * .25, e: -.3 } : { a: .15 + w, e: .1 };
    case 'triste': return { a: .04 + w * .5, e: .05 };
    case 'surpris': return { a: 1.05 + w, e: -.35 };
  }
  if (talk && side > 0) return { a: .45 + Math.sin(t * 3.1 + s.seed) * .3, e: -1.15 + Math.sin(t * 4.3) * .35 };
  if (talk) return { a: .2 + Math.sin(t * 2.3 + 1) * .12, e: -.3 + Math.sin(t * 3.7) * .2 };
  return { a: .13 + w, e: .12 };
}

function arm(g, sx, sy, side, pose, L1, L2, wid, sleeve, skin) {
  const t1 = pose.a, t2 = pose.a + pose.e;
  const ex = sx + Math.sin(t1) * L1 * side, ey = sy + Math.cos(t1) * L1;
  const hx = ex + Math.sin(t2) * L2 * side, hy = ey + Math.cos(t2) * L2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = shade(sleeve, -.25); g.lineWidth = wid + 6;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
  g.strokeStyle = sleeve; g.lineWidth = wid;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
  g.fillStyle = skin; ell(g, hx, hy, wid * .62, wid * .62); g.fill();
}

function eyes(g, s, ex, ey, r, lashes) {
  const open = 1 - s.blink;
  const big = s.emo === 'peur' || s.emo === 'surpris' ? 1.25 : 1;
  const squint = s.emo === 'content' && !s.talking ? .6 : 1;
  for (const side of [-1, 1]) {
    const x = side * ex;
    g.fillStyle = '#fff'; ell(g, x, ey, r * big, r * 1.15 * big * open * squint); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2.5; g.stroke();
    if (open > .2) {
      g.fillStyle = '#1d1420'; ell(g, x + s.look * r * .45, ey + 1, r * .52, r * .58 * Math.min(1, open * squint * 1.4)); g.fill();
      g.fillStyle = '#fff'; ell(g, x + s.look * r * .45 + r * .18, ey - r * .2, r * .15, r * .15); g.fill();
    }
    if (lashes && open > .2) { g.strokeStyle = '#1d1420'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + side * r * .9, ey - r * .6); g.lineTo(x + side * r * 1.35, ey - r * 1.0); g.stroke(); }
  }
}

function brows(g, s, ex, ey, r, color) {
  g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round';
  const lift = s.emo === 'surpris' || s.emo === 'peur' ? -8 : 0;
  for (const side of [-1, 1]) {
    let inner = 0, outer = 0;
    if (s.emo === 'colere') { inner = 9; outer = -4; }
    if (s.emo === 'triste' || s.emo === 'peur') { inner = -9; outer = 4; }
    const talkLift = s.talking ? Math.sin(s.t * 5 + side) * 1.5 : 0;
    g.beginPath();
    g.moveTo(side * (ex - r * .9), ey - r * 1.7 + inner + lift + talkLift);
    g.lineTo(side * (ex + r * .9), ey - r * 1.7 + outer + lift + talkLift);
    g.stroke();
  }
}

function mouth(g, s, y, w) {
  const a = s.amp;
  if (a > .06) {
    const open = 4 + a * 24, wide = w * (.75 + a * .25 + Math.sin(s.t * 17) * .05);
    g.fillStyle = '#5b1620'; ell(g, 0, y + open * .3, wide, open); g.fill();
    g.fillStyle = '#e46b7b'; ell(g, 0, y + open * .85, wide * .55, open * .35); g.fill();
    if (open > 12) { g.fillStyle = '#fff'; rr(g, -wide * .55, y + open * .3 - open + 2, wide * 1.1, 5, 2); g.fill(); }
    return;
  }
  g.strokeStyle = '#5b1620'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
  switch (s.emo) {
    case 'content': g.moveTo(-w, y - 4); g.quadraticCurveTo(0, y + 16, w, y - 4); break;
    case 'triste': g.moveTo(-w * .8, y + 6); g.quadraticCurveTo(0, y - 8, w * .8, y + 6); break;
    case 'colere': g.moveTo(-w * .8, y + 2); g.lineTo(w * .8, y - 1); break;
    case 'peur': case 'surpris': g.stroke(); g.fillStyle = '#5b1620'; ell(g, 0, y + 2, w * .35, w * .45); g.fill(); return;
    default: g.moveTo(-w * .7, y); g.quadraticCurveTo(0, y + 7, w * .7, y);
  }
  g.stroke();
}

function human(g, L, s) {
  const t = s.t, br = Math.sin(t * 2.2 + s.seed) * 3;
  const skin = s.skin || SKINS[L.skin || 0], top = s.color || L.top;
  const hunch = L.hunch ? 10 : 0;
  // jambes et chaussures
  g.fillStyle = L.bottom;
  rr(g, -50, -200, 38, 196, 16); g.fill(); rr(g, 12, -200, 38, 196, 16); g.fill();
  g.fillStyle = '#231b22'; ell(g, -32, -6, 30, 14); g.fill(); ell(g, 32, -6, 30, 14); g.fill();
  // buste
  const ty = -395 + br + hunch;
  g.fillStyle = top;
  g.beginPath(); g.moveTo(-66, ty + 18); g.quadraticCurveTo(-66, ty, -46, ty);
  g.lineTo(46, ty); g.quadraticCurveTo(66, ty, 66, ty + 18); g.lineTo(58, -186); g.lineTo(-58, -186); g.closePath(); g.fill();
  if (L.style === 'long' || L.style === 'couettes' || L.style === 'chignon') { // jupe / robe
    g.beginPath(); g.moveTo(-58, -215); g.lineTo(58, -215); g.lineTo(78, -120); g.lineTo(-78, -120); g.closePath(); g.fill();
  }
  g.fillStyle = shade(top, -.18); rr(g, -58, -205, 116, 18, 6); g.fill();
  // bras
  const pr = armPose(s, 1), pl = armPose(s, -1);
  arm(g, -60, ty + 24, -1, pl, 100, 88, 26, top, skin);
  arm(g, 60, ty + 24, 1, pr, 100, 88, 26, top, skin);
  // cou et tête
  g.fillStyle = shade(skin, -.12); rr(g, -16, ty - 26, 32, 34, 8); g.fill();
  const tilt = (s.talking ? Math.sin(t * 3.3 + s.seed) * .05 : Math.sin(t * .9 + s.seed) * .02) + (s.emo === 'triste' ? .08 : 0) + s.look * .04;
  g.save(); g.translate(0, ty - 20); g.rotate(tilt); g.scale(L.head, L.head); g.translate(0, -62 - (s.talking ? Math.abs(Math.sin(t * 6)) * 3 : 0));
  // cheveux arrière
  g.fillStyle = L.hair;
  if (L.style === 'long') { rr(g, -74, -40, 148, 96, 50); g.fill(); ell(g, -62, 60, 22, 62); g.fill(); ell(g, 62, 60, 22, 62); g.fill(); }
  if (L.style === 'couettes') { ell(g, -78, 20, 26, 42); g.fill(); ell(g, 78, 20, 26, 42); g.fill(); }
  if (L.style === 'chignon') { ell(g, 0, -78, 34, 28); g.fill(); }
  // oreilles + visage
  g.fillStyle = skin; ell(g, -62, 6, 13, 18); g.fill(); ell(g, 62, 6, 13, 18); g.fill();
  ell(g, 0, 0, 62, 72); g.fill();
  // cheveux avant
  g.fillStyle = L.hair;
  g.beginPath();
  switch (L.style) {
    case 'court': g.ellipse(0, -36, 64, 42, 0, Math.PI, 0); g.lineTo(64, -20); g.quadraticCurveTo(20, -50, -64, -20); break;
    case 'meche': g.ellipse(0, -38, 64, 40, 0, Math.PI, 0); g.lineTo(60, -14); g.quadraticCurveTo(10, -30, -20, -22); g.quadraticCurveTo(-40, -10, -64, -18); break;
    case 'long': case 'couettes': g.ellipse(0, -30, 66, 48, 0, Math.PI, 0); g.lineTo(66, 10); g.quadraticCurveTo(50, -40, 0, -34); g.quadraticCurveTo(-50, -40, -66, 10); break;
    case 'chignon': g.ellipse(0, -34, 64, 44, 0, Math.PI, 0); g.quadraticCurveTo(0, -46, -64, -34); break;
    case 'chauve': g.moveTo(-64, 0); g.quadraticCurveTo(-70, -30, -50, -30); g.lineTo(-44, 10); g.moveTo(64, 0); g.quadraticCurveTo(70, -30, 50, -30); g.lineTo(44, 10); break;
  }
  g.fill();
  if (L.cheeks) { g.fillStyle = 'rgba(240,110,120,.35)'; ell(g, -36, 26, 12, 8); g.fill(); ell(g, 36, 26, 12, 8); g.fill(); }
  eyes(g, s, 24, -2, 11, L.lashes);
  brows(g, s, 24, -2, 11, shade(L.hair, -.3));
  g.fillStyle = shade(skin, -.15); ell(g, 0, 16, 7, 6); g.fill();
  if (L.beard) { g.fillStyle = L.hair; g.beginPath(); g.moveTo(-50, 18); g.quadraticCurveTo(-46, 80, 0, 82); g.quadraticCurveTo(46, 80, 50, 18); g.quadraticCurveTo(0, 50, -50, 18); g.fill(); }
  mouth(g, s, 38, 16);
  if (L.glasses) { g.strokeStyle = '#2a2a2a'; g.lineWidth = 3.5; ell(g, -24, -2, 17, 15); g.stroke(); ell(g, 24, -2, 17, 15); g.stroke(); g.beginPath(); g.moveTo(-7, -2); g.lineTo(7, -2); g.stroke(); }
  g.restore();
}

function monster(g, L, s) {
  const t = s.t, c = s.color || L.top, br = Math.sin(t * 2 + s.seed) * 5;
  g.fillStyle = shade(c, -.3); ell(g, -50, -10, 40, 18); g.fill(); ell(g, 50, -10, 40, 18); g.fill();
  // bras courts
  const wave = s.talking ? Math.sin(t * 6) * .5 : Math.sin(t * 1.5) * .1;
  g.fillStyle = shade(c, -.1);
  for (const side of [-1, 1]) { g.save(); g.translate(side * 120, -190); g.rotate(side * (.6 + (side > 0 ? wave : -wave * .5) + (s.emo === 'colere' ? .8 : 0))); ell(g, 0, 45, 24, 55); g.fill(); g.restore(); }
  // corps
  g.fillStyle = c; ell(g, 0, -170 + br * .3, 140, 170 + br); g.fill();
  g.fillStyle = shade(c, .25); ell(g, 0, -120, 85, 95); g.fill();
  // cornes
  g.fillStyle = '#f2e6c9';
  for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * 60, -310); g.quadraticCurveTo(side * 110, -380, side * 120, -410); g.quadraticCurveTo(side * 80, -350, side * 30, -320); g.fill(); }
  // œil unique
  const sy = -255 + br * .3;
  g.fillStyle = '#fff'; ell(g, 0, sy, 46, 46 * (1 - s.blink * .95)); g.fill(); g.strokeStyle = shade(c, -.45); g.lineWidth = 5; g.stroke();
  if (s.blink < .8) { g.fillStyle = '#22c55e'; ell(g, s.look * 14, sy, 22, 22); g.fill(); g.fillStyle = '#111'; ell(g, s.look * 16, sy, 10, 12); g.fill(); }
  g.strokeStyle = shade(c, -.45); g.lineWidth = 8; g.lineCap = 'round';
  const ang = s.emo === 'colere' ? .25 : s.emo === 'triste' ? -.25 : 0;
  g.beginPath(); g.moveTo(-46, sy - 58 + ang * 40); g.lineTo(46, sy - 58 - ang * 40); g.stroke();
  // bouche dentée
  const open = 8 + s.amp * 60 + (s.emo === 'peur' || s.emo === 'surpris' ? 20 : 0);
  const my = -165;
  g.fillStyle = '#3a0f1e'; ell(g, 0, my, 70, open); g.fill();
  g.fillStyle = '#fff';
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 18 - 8, my - open + 4); g.lineTo(i * 18 + 8, my - open + 4); g.lineTo(i * 18, my - open + 22); g.fill(); }
  if (s.emo === 'content' && s.amp < .06) { g.strokeStyle = '#3a0f1e'; g.lineWidth = 6; g.beginPath(); g.moveTo(-70, my - 6); g.quadraticCurveTo(0, my + 40, 70, my - 6); g.stroke(); }
}

function robot(g, L, s) {
  const t = s.t, c = s.color || L.top, br = Math.sin(t * 2 + s.seed) * 2;
  g.fillStyle = shade(c, -.35);
  rr(g, -48, -190, 34, 186, 8); g.fill(); rr(g, 14, -190, 34, 186, 8); g.fill();
  g.fillStyle = '#2b2f36'; rr(g, -62, -22, 52, 22, 6); g.fill(); rr(g, 10, -22, 52, 22, 6); g.fill();
  // bras
  const pr = armPose(s, 1), pl = armPose(s, -1);
  arm(g, -78, -360 + br, -1, pl, 95, 85, 24, shade(c, -.2), '#555c66');
  arm(g, 78, -360 + br, 1, pr, 95, 85, 24, shade(c, -.2), '#555c66');
  // corps
  g.fillStyle = c; rr(g, -82, -385 + br, 164, 205, 22); g.fill();
  g.fillStyle = shade(c, -.25); rr(g, -50, -340 + br, 100, 70, 10); g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5d5d', '#ffd24a', '#4ade80'][i]; ell(g, -26 + i * 26, -305 + br, 8, 8); g.globalAlpha = .5 + .5 * Math.sin(t * 4 + i); g.fill(); g.globalAlpha = 1; }
  // tête
  const hy = -480 + br;
  g.fillStyle = shade(c, -.15); rr(g, -14, hy + 70, 28, 30, 4); g.fill();
  g.fillStyle = c; rr(g, -78, hy - 60, 156, 132, 26); g.fill();
  g.strokeStyle = shade(c, -.4); g.lineWidth = 5; g.beginPath(); g.moveTo(0, hy - 60); g.lineTo(0, hy - 104); g.stroke();
  g.fillStyle = s.talking ? (Math.sin(t * 12) > 0 ? '#ff4d6d' : '#ffd1d9') : '#ff4d6d'; ell(g, 0, hy - 112, 12, 12); g.fill();
  g.fillStyle = '#1b2430'; rr(g, -64, hy - 44, 128, 100, 18); g.fill();
  const open = 1 - s.blink;
  g.fillStyle = s.emo === 'colere' ? '#ff4d4d' : '#5ff2ff';
  rr(g, -46 + s.look * 6, hy - 26, 30, 26 * open + 2, 6); g.fill(); rr(g, 16 + s.look * 6, hy - 26, 30, 26 * open + 2, 6); g.fill();
  for (let i = 0; i < 6; i++) {
    const h = 4 + (s.amp > .05 ? s.amp * 30 * (.5 + .5 * Math.abs(Math.sin(t * 20 + i * 1.7))) : 0);
    rr(g, -39 + i * 14, hy + 28 - h / 2, 9, h, 3); g.fill();
  }
}

export function drawPerso(g, look, s) {
  const L = LOOKS[look.id] || LOOKS.homme;
  g.save();
  g.scale(L.scale, L.scale);
  // ombre au sol
  g.fillStyle = 'rgba(0,0,0,.28)'; ell(g, 0, 2, L.kind === 'monstre' ? 150 : 95, 16); g.fill();
  const jump = s.jump || 0;
  g.translate(0, -jump);
  if (L.kind === 'monstre') monster(g, L, s);
  else if (L.kind === 'robot') robot(g, L, s);
  else human(g, L, s);
  g.restore();
}
