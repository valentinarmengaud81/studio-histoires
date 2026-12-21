// Décors dessinés au canvas, dans un monde de 720×1280 dont le sol est à y = SOL.
export const SOL = 1060;
const W = 720, H = 1280;

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const ell = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); };
const lin = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function stars(g, n, h, seed) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; g.fillRect(r() * W, r() * h, 1 + r() * 2.2, 1 + r() * 2.2); }
}
function moon(g, x, y, r) {
  const gl = g.createRadialGradient(x, y, r * .5, x, y, r * 4); gl.addColorStop(0, 'rgba(255,240,200,.35)'); gl.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = gl; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  g.fillStyle = '#fbefc8'; ell(g, x, y, r, r); g.fill();
  g.fillStyle = 'rgba(200,185,150,.5)'; ell(g, x - r * .3, y - r * .2, r * .18, r * .18); g.fill(); ell(g, x + r * .25, y + r * .3, r * .12, r * .12); g.fill();
}
function floorBand(g, top, c1, c2, lines) {
  g.fillStyle = lin(g, top, H, [c1, c2]); g.fillRect(0, top, W, H - top);
  if (lines) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(360 + i * 40, top); g.lineTo(360 + i * 140, H); g.stroke(); } }
}

const DECORS = {
  chambre: { label: 'Chambre (nuit)', nuit: true, draw(g, t) {
    g.fillStyle = '#2d3658'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < W; x += 60) g.fillRect(x, 0, 28, 900);
    // fenêtre
    g.fillStyle = '#0d1633'; rr(g, 410, 260, 240, 300, 10); g.fill(); g.save(); g.clip(); stars(g, 40, 600, 7); moon(g, 560, 340, 38); g.restore();
    g.strokeStyle = '#c9b99a'; g.lineWidth = 12; rr(g, 410, 260, 240, 300, 10); g.stroke(); g.beginPath(); g.moveTo(530, 260); g.lineTo(530, 560); g.moveTo(410, 410); g.lineTo(650, 410); g.stroke();
    g.fillStyle = '#7d3f5c'; rr(g, 380, 240, 50, 360, 8); g.fill(); rr(g, 630, 240, 50, 360, 8); g.fill();
    // poster
    g.fillStyle = '#e9c46a'; rr(g, 70, 300, 150, 200, 6); g.fill(); g.fillStyle = '#e76f51'; ell(g, 145, 380, 45, 45); g.fill();
    floorBand(g, 900, '#6b4a33', '#3e2a1d', true);
    // lit
    g.fillStyle = '#4a3326'; rr(g, -20, 760, 300, 40, 8); g.fill();
    g.fillStyle = '#e8e2d6'; rr(g, -20, 790, 290, 90, 20); g.fill();
    g.fillStyle = '#3d6fb3'; rr(g, -20, 820, 300, 120, 24); g.fill();
    g.fillStyle = '#4a3326'; g.fillRect(250, 760, 26, 240);
    // lampe de chevet
    g.fillStyle = '#5a4030'; rr(g, 590, 840, 110, 90, 6); g.fill();
    const gl = g.createRadialGradient(645, 770, 10, 645, 770, 180); gl.addColorStop(0, 'rgba(255,214,140,.55)'); gl.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = gl; g.fillRect(465, 590, 360, 360);
    g.fillStyle = '#f4d58d'; g.beginPath(); g.moveTo(615, 800); g.lineTo(675, 800); g.lineTo(660, 750); g.lineTo(630, 750); g.fill();
    g.fillStyle = '#3a2a20'; g.fillRect(641, 800, 8, 40);
  } },
  salon: { label: 'Salon (jour)', nuit: false, draw(g, t) {
    g.fillStyle = '#f2e3c6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e4d0ab'; g.fillRect(0, 700, W, 30);
    // fenêtre
    g.fillStyle = lin(g, 200, 520, ['#8fd0ff', '#d8f0ff']); rr(g, 60, 200, 260, 320, 8); g.fill();
    g.fillStyle = '#fff'; ell(g, 140 + Math.sin(t * .1) * 20, 290, 50, 20); g.fill(); ell(g, 230, 360, 40, 16); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 12; rr(g, 60, 200, 260, 320, 8); g.stroke(); g.beginPath(); g.moveTo(190, 200); g.lineTo(190, 520); g.stroke();
    // tableau
    g.fillStyle = '#5b8e7d'; rr(g, 420, 250, 220, 160, 6); g.fill(); g.fillStyle = '#f4a259'; ell(g, 530, 330, 40, 40); g.fill();
    g.strokeStyle = '#8c6a43'; g.lineWidth = 10; rr(g, 420, 250, 220, 160, 6); g.stroke();
    floorBand(g, 900, '#b98a5e', '#8a6240', true);
    // canapé
    g.fillStyle = '#c0504d'; rr(g, 120, 690, 480, 130, 30); g.fill(); g.fillStyle = '#a63f3c'; rr(g, 100, 770, 520, 120, 26); g.fill();
    g.fillStyle = '#3a2a20'; g.fillRect(130, 880, 16, 40); g.fillRect(574, 880, 16, 40);
    // plante
    g.fillStyle = '#c96b3c'; rr(g, 640, 820, 60, 80, 8); g.fill();
    g.fillStyle = '#3f8f4f'; for (let i = 0; i < 6; i++) { g.save(); g.translate(670, 820); g.rotate(-1.2 + i * .48 + Math.sin(t + i) * .03); ell(g, 0, -70, 18, 70); g.fill(); g.restore(); }
  } },
  rue: { label: 'Rue (nuit)', nuit: true, draw(g, t) {
    g.fillStyle = lin(g, 0, 900, ['#0a1230', '#25366b']); g.fillRect(0, 0, W, H);
    stars(g, 70, 500, 3); moon(g, 580, 180, 44);
    const r = rnd(11);
    const blds = [[0, 380, 170], [160, 300, 150], [300, 420, 140], [430, 260, 160], [580, 350, 150]];
    for (const [x, y, w] of blds) {
      g.fillStyle = '#141b36'; g.fillRect(x, y, w, 900 - y);
      for (let wy = y + 30; wy < 860; wy += 60) for (let wx = x + 20; wx < x + w - 30; wx += 44) { g.fillStyle = r() > .55 ? 'rgba(255,210,120,.85)' : 'rgba(255,255,255,.06)'; g.fillRect(wx, wy, 22, 32); }
    }
    g.fillStyle = '#3c4258'; g.fillRect(0, 880, W, 40);
    floorBand(g, 920, '#2b2f3d', '#15171f', false);
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 0; x < W; x += 120) g.fillRect(x, 1180, 60, 10);
    // réverbère
    g.fillStyle = '#20232e'; g.fillRect(96, 520, 12, 400); rr(g, 70, 500, 64, 26, 8); g.fill();
    const gl = g.createRadialGradient(102, 530, 10, 102, 760, 300); gl.addColorStop(0, 'rgba(255,220,150,.45)'); gl.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = gl; g.beginPath(); g.moveTo(80, 525); g.lineTo(124, 525); g.lineTo(300, 1060); g.lineTo(-90, 1060); g.fill();
  } },
  foret: { label: 'Forêt (nuit)', nuit: true, draw(g, t) {
    g.fillStyle = lin(g, 0, 900, ['#071a1f', '#1d3b3a']); g.fillRect(0, 0, W, H);
    stars(g, 50, 400, 5); moon(g, 200, 200, 50);
    const r = rnd(21);
    for (let L = 0; L < 3; L++) {
      g.fillStyle = ['#0f2a2a', '#0b2020', '#071616'][L];
      for (let i = 0; i < 7; i++) {
        const x = r() * W, w = 30 + L * 18, top = 250 + L * 90 + r() * 120;
        g.fillRect(x - w / 2, top, w, 1000 - top);
        g.beginPath(); g.moveTo(x, top - 200); g.lineTo(x - 110 - L * 20, top + 120); g.lineTo(x + 110 + L * 20, top + 120); g.fill();
      }
    }
    floorBand(g, 920, '#1b3326', '#0c1a12', false);
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(200,230,230,.07)'; g.fillRect(((t * 8 + i * 300) % (W + 400)) - 400, 820 + i * 60, 520, 50); }
  } },
  metro: { label: 'Métro', nuit: true, draw(g, t) {
    g.fillStyle = '#c8d0d4'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9aa5ab'; g.fillRect(0, 120, W, 40);
    // fenêtres et tunnel qui défile
    for (let i = 0; i < 3; i++) {
      const x = 30 + i * 235;
      g.fillStyle = '#0b0f17'; rr(g, x, 230, 190, 250, 20); g.fill();
      g.save(); rr(g, x, 230, 190, 250, 20); g.clip();
      for (let k = 0; k < 6; k++) { const lx = x + 190 - ((t * 900 + k * 260 + i * 120) % 1400) + 600; g.fillStyle = 'rgba(255,200,120,.8)'; g.fillRect(lx, 330, 60, 8); }
      g.restore();
      g.strokeStyle = '#7e8a91'; g.lineWidth = 10; rr(g, x, 230, 190, 250, 20); g.stroke();
    }
    // sièges
    g.fillStyle = '#2f5aa8'; rr(g, 0, 640, W, 90, 16); g.fill(); g.fillStyle = '#244a8c'; rr(g, 0, 720, W, 120, 16); g.fill();
    g.fillStyle = '#e0b43a'; for (const x of [120, 600]) g.fillRect(x - 7, 0, 14, 1000);
    floorBand(g, 930, '#6d767b', '#4b5256', false);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, W, 90);
  } },
  parc: { label: 'Parc (jour)', nuit: false, draw(g, t) {
    g.fillStyle = lin(g, 0, 900, ['#6ec6ff', '#c9ecff']); g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffe27a'; ell(g, 590, 170, 60, 60); g.fill();
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const x = ((t * 12 + i * 280) % (W + 300)) - 150; ell(g, x, 260 + i * 70, 80, 26); g.fill(); ell(g, x + 40, 245 + i * 70, 50, 26); g.fill(); }
    g.fillStyle = '#7cc36b'; g.beginPath(); g.moveTo(0, 820); g.quadraticCurveTo(360, 700, W, 820); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    // arbre
    g.fillStyle = '#7a5033'; g.fillRect(70, 520, 40, 380);
    g.fillStyle = '#3f9a4a'; ell(g, 90, 470, 120, 110); g.fill(); ell(g, 30, 540, 80, 70); g.fill(); ell(g, 160, 540, 80, 70); g.fill();
    // banc
    g.fillStyle = '#9a6a3c'; rr(g, 440, 820, 230, 22, 6); g.fill(); rr(g, 440, 770, 230, 18, 6); g.fill();
    g.fillStyle = '#3d3d3d'; g.fillRect(455, 840, 12, 60); g.fillRect(643, 840, 12, 60);
    floorBand(g, 950, '#5fae55', '#3f8a3c', false);
    g.fillStyle = 'rgba(230,210,160,.6)'; g.beginPath(); g.moveTo(260, 950); g.lineTo(460, 950); g.lineTo(620, H); g.lineTo(100, H); g.fill();
  } },
};

export const DECOR_IDS = Object.keys(DECORS);
export const decorLabel = id => (DECORS[id] || DECORS.chambre).label;
export const isNight = id => (DECORS[id] || DECORS.chambre).nuit;

// Trouve un décor à partir d'un mot libre (« [décor : forêt] »).
export function findDecor(word) {
  const w = String(word).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const map = { chambre: 'chambre', lit: 'chambre', salon: 'salon', maison: 'salon', cuisine: 'salon', rue: 'rue', ville: 'rue', foret: 'foret', bois: 'foret', metro: 'metro', train: 'metro', parc: 'parc', jardin: 'parc', dehors: 'parc' };
  for (const k in map) if (w.includes(k)) return map[k];
  return null;
}

export function drawDecor(g, id, t) { (DECORS[id] || DECORS.chambre).draw(g, t); }
