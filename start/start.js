(() => {
'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const $home = document.getElementById('home'), $sound = document.getElementById('sound'), $grown = document.getElementById('grown');
let W = 0, H = 0, DPR = 1, FIT = 1;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- islands ----------
const ISL = [
  { id: 'kids',   url: '../kids/',   lang: 'machine',  land: '#ffb84d', deep: '#e07a00', note: 0 },
  { id: 'worlds', url: '../worlds/', lang: 'ocean',    land: '#5fe0d6', deep: '#1a9fb0', note: 2 },
  { id: 'music',  url: '../music/',  lang: 'music',    land: '#9be36b', deep: '#4fae3a', note: 4 },
  { id: 'bridge', url: '../bridge/', lang: 'mountain', land: '#b9a6ff', deep: '#6d55d6', note: 5 },
  { id: 'story',  url: '../story/',  lang: 'story',    land: '#ffe3a8', deep: '#d79b3c', note: 7 },
  { id: 'polish', url: '../polish/', lang: 'city',     land: '#ff9ec7', deep: '#d4508e', note: 9 },
  { id: 'atlas',  url: '../atlas/',  lang: 'space',    land: '#3b2a7a', deep: '#1b1145', note: 11 },
  { id: 'forest', url: null,         lang: 'forest',   land: '#5cc46b', deep: '#2e8a45', note: 12 },
];
const RING = 0.655, IR = 0.235;
ISL.forEach((s, i) => { s.base = -Math.PI / 2 + i * TAU / ISL.length; s.awake = false; s.pop = 0; s.wig = 0; s.tapT = -9; s.x = 0; s.y = 0; s.sx = 0; s.sy = 0; s.rp = 0; });
let visited = []; try { visited = JSON.parse(localStorage.getItem('gp-visited') || '[]'); } catch (e) {}
const saveVisit = id => { if (!visited.includes(id)) visited.push(id); try { localStorage.setItem('gp-visited', JSON.stringify(visited)); } catch (e) {} };

function checkAwake() {
  ISL.forEach(s => {
    if (!s.url) return;
    fetch(s.url, { method: 'HEAD', cache: 'no-store' }).then(r => {
      const ok = r.ok; if (ok && !s.awake && phase === 'world') { s.wig = 1; chime(s.note, .5); }
      s.awake = ok;
    }).catch(() => {});
  });
}
checkAwake(); setInterval(checkAwake, 45000);

// forest tree precompute
function tree(d, len, ang) { if (!d) return null; return { len, ang, kids: [tree(d - 1, len * .72, ang - .45 - rnd() * .2), tree(d - 1, len * .72, ang + .4 + rnd() * .2)] }; }
const TREES = [[-.42, .25, .42], [.42, .28, .38], [0, .2, .55]].map(([x, y, l]) => ({ x, y, t: tree(4, l * .42, 0) }));
const STARS = Array.from({ length: 160 }, () => ({ x: rnd(), y: rnd(), r: rnd() * 1.6 + .3, p: rnd() * TAU, d: rnd() * .5 + .2 }));
const CITY = Array.from({ length: 12 }, (_, i) => ({ h: .25 + rnd() * .45, c: ['#ff5d8f', '#ffd166', '#7ad7ff', '#b28dff', '#6ef0a7'][i % 5], w: rnd() }));

// ---------- audio ----------
let AC = null, master = null, muted = localStorage.getItem('gp-muted') === '1';
const SCALE = [0, 2, 4, 7, 9];
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : .32; master.connect(AC.destination); } catch (e) {}
}
function tone(f, dur = .4, type = 'sine', vol = .5, f2 = 0, delay = 0) {
  if (!AC || muted) return; const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
const hz = n => 392 * Math.pow(2, n / 12);
function chime(n, v = .4, d = 0) { tone(hz(n), .9, 'sine', v, 0, d); tone(hz(n) * 2, .5, 'triangle', v * .25, 0, d); }
function langSound(s) {
  const f = hz(s.note);
  switch (s.lang) {
    case 'ocean': tone(f * .5, .9, 'sine', .5, f, 0); break;
    case 'mountain': [0, 4, 7].forEach((k, i) => tone(f * Math.pow(2, k / 12), .35, 'triangle', .35, 0, i * .07)); break;
    case 'city': [0, 0, 7].forEach((k, i) => tone(f * Math.pow(2, k / 12), .12, 'square', .12, 0, i * .09)); break;
    case 'space': tone(f * 2, 1.2, 'sine', .3, f * 2.02); tone(f * 3, 1.2, 'sine', .15, f * 2.97, .1); break;
    case 'machine': [0, 1, 2].forEach(i => tone(1600 - i * 300, .05, 'square', .12, 0, i * .08)); tone(f, .4, 'triangle', .3, 0, .25); break;
    case 'music': [0, 4, 7, 12].forEach((k, i) => tone(f * Math.pow(2, k / 12), .5, 'sine', .35, 0, i * .09)); break;
    case 'story': tone(300, .35, 'sawtooth', .06, 1200); tone(f, .6, 'sine', .35, 0, .2); break;
    default: tone(f, .5, 'sine', .4);
  }
}
function snore() { tone(140, .6, 'sawtooth', .05, 90); tone(160, .7, 'sine', .2, 110, .65); }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// ---------- camera / state ----------
const cam = { x: 0, y: 0, s: 1 };
let phase = 'seed', phaseT = 0, now = 0, spin = 0, spinV = 0, tween = null, fly = null, burst = [], ripples = [], idle = 0, spun = false;
let seeded = false; try { seeded = sessionStorage.getItem('gp-seeded') === '1'; } catch (e) {}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const oldFit = FIT; FIT = Math.min(W * .49, H * .42); if (phase !== 'seed') cam.s *= FIT / oldFit;
}
addEventListener('resize', resize); resize(); cam.s = FIT;
function tweenTo(x, y, s, dur, done) { tween = { x0: cam.x, y0: cam.y, s0: cam.s, x, y, s, t: 0, dur, done }; }
const w2s = (x, y) => [(x - cam.x) * cam.s + W / 2, (y - cam.y) * cam.s + H / 2];
const s2w = (x, y) => [(x - W / 2) / cam.s + cam.x, (y - H / 2) / cam.s + cam.y];

function showUI() { [$home, $sound, $grown].forEach(b => b.classList.remove('hide')); $sound.classList.toggle('off', muted); }
function startWorld(skip) {
  phase = 'reveal'; phaseT = 0; showUI();
  try { sessionStorage.setItem('gp-seeded', '1'); } catch (e) {}
  if (skip) { cam.s = FIT * 1.6; tweenTo(0, 0, FIT, 1.1, () => { phase = 'world'; }); phaseT = 1.1; } else { cam.s = FIT * 3.4; cam.x = cam.y = 0; }
}
function doBurst() {
  phase = 'burst'; phaseT = 0; buzz([15, 30, 25]);
  [0, 4, 7, 12, 16].forEach((k, i) => chime(k, .35, i * .08));
  for (let i = 0; i < 70; i++) { const a = rnd() * TAU, v = 80 + rnd() * 380; burst.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: ['#ffe38a', '#ff9ec7', '#7ad7ff', '#9be36b', '#fff'][i % 5], r: 2 + rnd() * 4 }); }
}
function home() {
  audio(); buzz(12); chime(0, .3); chime(7, .25, .1);
  fly = null; tweenTo(0, 0, FIT, .9);
}
function enter(s) {
  if (fly) return;
  if (!s.awake) { s.wig = 1; snore(); buzz(8); return; }
  saveVisit(s.id); langSound(s); buzz([20, 40, 60]);
  tone(220, 1, 'sine', .25, 880, .1);
  fly = { s, t: 0 }; tweenTo(s.x, s.y, cam.s * 14, 1.05, () => { location.href = s.url; });
}
$home.onclick = home;
$sound.onclick = () => { muted = !muted; localStorage.setItem('gp-muted', muted ? '1' : '0'); audio(); if (master) master.gain.value = muted ? 0 : .32; $sound.classList.toggle('off', muted); if (!muted) chime(4); };
addEventListener('pageshow', e => { if (e.persisted) { fly = null; tween = null; cam.x = cam.y = 0; cam.s = FIT; phase = 'world'; try { visited = JSON.parse(localStorage.getItem('gp-visited') || '[]'); } catch (_) {} } });

// ---------- input ----------
const P = new Map(); let mode = 'none', pinch = null, lastAng = 0, downT = 0, downX = 0, downY = 0, lastTap = { t: -9, x: 0, y: 0 };
['gesturestart', 'gesturechange', 'dblclick'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
const pang = (x, y) => { const [cx, cy] = w2s(0, 0); return Math.atan2(y - cy, x - cx); };
cv.addEventListener('pointerdown', e => {
  audio(); cv.setPointerCapture(e.pointerId); idle = 0;
  P.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fly) return;
  if (P.size === 2) {
    const [a, b] = [...P.values()]; tween = null;
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cam.s, w: s2w((a.x + b.x) / 2, (a.y + b.y) / 2) }; mode = 'pinch';
  } else if (P.size === 1) { mode = 'tap'; downT = now; downX = e.clientX; downY = e.clientY; lastAng = pang(e.clientX, e.clientY); spinV = 0; }
});
cv.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (fly || phase === 'seed' || phase === 'burst') return;
  if (mode === 'pinch' && P.size >= 2) {
    const [a, b] = [...P.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    const ns = clamp(pinch.s * d / pinch.d, FIT * .55, FIT * 6); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    pinch.mx = mx; pinch.my = my; cam.s = ns; cam.x = pinch.w[0] - (mx - W / 2) / ns; cam.y = pinch.w[1] - (my - H / 2) / ns; clampCam();
  } else if (mode === 'tap' || mode === 'spin') {
    if (mode === 'tap' && Math.hypot(e.clientX - downX, e.clientY - downY) > 10) mode = 'spin';
    if (mode === 'spin') {
      const a = pang(e.clientX, e.clientY); let d = a - lastAng; d = Math.atan2(Math.sin(d), Math.cos(d)); lastAng = a;
      spin += d; spinV = d * 60; if (!spun) { spun = true; } if (Math.abs(d) > .02) buzz(2);
    }
  }
});
function clampCam() { const r = 1.05; const l = Math.hypot(cam.x, cam.y); if (l > r) { cam.x *= r / l; cam.y *= r / l; } }
function up(e) {
  if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
  if (fly) return;
  if (mode === 'pinch') {
    if (P.size < 2) {
      mode = 'none';
      if (cam.s > FIT * 2.3) { const s = hitIsland(W / 2, H / 2, 1.6) || (pinch.mx != null && hitIsland(pinch.mx, pinch.my, 1.8)); if (s) return enter(s); }
      if (cam.s < FIT * 1.25) tweenTo(0, 0, FIT, .6);
      if (phase === 'reveal') { phase = 'world'; }
    }
    return;
  }
  if (mode === 'tap' && now - downT < .5) tap(e.clientX, e.clientY);
  mode = 'none';
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (fly || phase === 'seed') return; tween = null;
  const w = s2w(e.clientX, e.clientY); const ns = clamp(cam.s * Math.exp(-e.deltaY * .002), FIT * .55, FIT * 6);
  cam.s = ns; cam.x = w[0] - (e.clientX - W / 2) / ns; cam.y = w[1] - (e.clientY - H / 2) / ns; clampCam();
  clearTimeout(wheelT); wheelT = setTimeout(() => { if (cam.s > FIT * 2.3) { const s = hitIsland(W / 2, H / 2, 1.6); if (s) return enter(s); } if (cam.s < FIT * 1.25) tweenTo(0, 0, FIT, .6); }, 260);
}, { passive: false });
let wheelT = 0;
function hitIsland(x, y, k = 1.15) { let best = null, bd = 1e9; ISL.forEach(s => { const d = Math.hypot(x - s.sx, y - s.sy); if (d < s.rp * k && d < bd && s.pop > .5) { bd = d; best = s; } }); return best; }
function tap(x, y) {
  if (phase === 'seed') { const d = Math.hypot(x - W / 2, y - H / 2); if (d < 140) doBurst(); else { ripples.push({ x, y, t: 0 }); tone(hz(0), .3, 'sine', .2); } return; }
  if (phase === 'burst') return;
  const dbl = now - lastTap.t < .42 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40; lastTap = { t: now, x, y };
  const s = hitIsland(x, y);
  ripples.push({ x, y, t: 0, c: s ? s.land : '#fff' });
  if (s) {
    buzz(10);
    if (!s.awake) { s.wig = 1; snore(); return; }
    if (dbl || now - s.tapT < 2.6) { enter(s); return; }
    s.tapT = now; s.wig = 1; langSound(s); return;
  }
  const [cx, cy] = w2s(0, 0);
  if (Math.hypot(x - cx, y - cy) < .2 * cam.s) { giggle(); return; }
  if (dbl) { const w = s2w(x, y); tweenTo(w[0] * .6, w[1] * .6, cam.s * 1.8, .5); return; }
  tone(hz(SCALE[(Math.random() * 5) | 0] + 12), .4, 'sine', .2);
}
let giggleT = -9; function giggle() { giggleT = now; buzz([10, 30, 10]); [12, 16, 19, 16, 12].forEach((k, i) => tone(hz(k), .12, 'triangle', .3, 0, i * .07)); }

// ---------- drawing helpers ----------
function blob(r, wob, t) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; const rr = r * (1 + wob * Math.sin(a * 3 + t) + wob * .6 * Math.sin(a * 5 - t * .7)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
function star5(x, y, r, c) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
function gear(x, y, r, n, a, c) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a0 = i / (n * 2) * TAU, a1 = (i + 1) / (n * 2) * TAU, rr = i % 2 ? r : r * 1.22; ctx.arc(0, 0, rr, a0, a1); }
  ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r * .35, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill(); ctx.restore();
}
function drawTree(n, len, t, depth) {
  if (!n) return; ctx.save(); ctx.rotate(n.ang + Math.sin(t * 1.3 + depth) * .05 * depth);
  ctx.lineWidth = Math.max(1.2, len * .07 / (depth + 1)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -n.len * len); ctx.stroke();
  ctx.translate(0, -n.len * len);
  if (!n.kids[0]) { ctx.fillStyle = depth % 2 ? '#b6ff8a' : '#e9ff9a'; ctx.beginPath(); ctx.arc(0, 0, len * .09, 0, TAU); ctx.fill(); }
  n.kids.forEach(k => drawTree(k, len, t, depth + 1)); ctx.restore();
}

function drawLang(s, u, t) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (s.lang) {
    case 'ocean':
      for (let k = 0; k < 5; k++) { const rr = u * ((k * .2 + t * .12) % 1); ctx.strokeStyle = `rgba(255,255,255,${.7 * (1 - rr / u)})`; ctx.lineWidth = u * .06; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke(); }
      for (let k = 0; k < 3; k++) { ctx.strokeStyle = '#1a7fd0'; ctx.lineWidth = u * .07; ctx.beginPath(); const y = (k - 1) * u * .38; for (let i = 0; i <= 20; i++) { const x = -u + i * u * .1; ctx.lineTo(x, y + Math.sin(i * .9 + t * 3 + k) * u * .07); } ctx.stroke(); }
      break;
    case 'mountain': {
      const m = [[-.45, .55, .7], [.15, .6, .95], [.6, .5, .6]];
      m.forEach(([x, b, h], i) => { ctx.fillStyle = ['#8b74e8', '#6d55d6', '#9b88f0'][i]; ctx.beginPath(); ctx.moveTo((x - .42) * u, b * u); ctx.lineTo(x * u, (b - h * 1.1) * u); ctx.lineTo((x + .42) * u, b * u); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo((x - .13) * u, (b - h * 1.1 + .35) * u); ctx.lineTo(x * u, (b - h * 1.1) * u); ctx.lineTo((x + .13) * u, (b - h * 1.1 + .35) * u); ctx.lineTo(x * u, (b - h * 1.1 + .28) * u); ctx.fill(); });
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = u * .05; ctx.beginPath(); ctx.moveTo(-.2 * u, .05 * u); ctx.quadraticCurveTo(0, (.2 + Math.sin(t * 2) * .03) * u, .2 * u, .05 * u); ctx.stroke(); break; }
    case 'city': {
      const n = 4, cw = u * .36;
      for (let i = 0; i < 12; i++) { const c = CITY[i], gx = (i % n - 1.5) * cw, gy = (((i / n) | 0) - 1) * cw * 1.2, h = cw * (.6 + c.h * .5 + Math.sin(t * 2 + i) * .04);
        ctx.fillStyle = c.c; ctx.fillRect(gx - cw * .36, gy + cw * .5 - h, cw * .72, h);
        ctx.fillStyle = (Math.sin(t * 1.5 + i * 2.3) > .2) ? '#fff8c4' : 'rgba(255,255,255,.35)'; ctx.fillRect(gx - cw * .2, gy + cw * .5 - h * .75, cw * .4, cw * .3); }
      break; }
    case 'space':
      ctx.fillStyle = '#ffd76b'; ctx.beginPath(); ctx.arc(0, 0, u * .16, 0, TAU); ctx.fill();
      [[.42, .9, '#7ad7ff', .09], [.72, .55, '#ff9ec7', .12]].forEach(([r, sp, c, pr], i) => { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = u * .025; ctx.beginPath(); ctx.ellipse(0, 0, r * u, r * u * .62, 0, 0, TAU); ctx.stroke();
        const a = t * sp + i * 2; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(Math.cos(a) * r * u, Math.sin(a) * r * u * .62, pr * u, 0, TAU); ctx.fill(); });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .3 + (i * .37) % .6; ctx.fillStyle = `rgba(255,255,255,${.4 + .6 * Math.abs(Math.sin(t * 2 + i))})`; ctx.fillRect(Math.cos(a) * r * u, Math.sin(a) * r * u, u * .03, u * .03); }
      break;
    case 'machine':
      gear(-.28 * u, -.1 * u, u * .3, 9, t * .8, '#fff2c4'); gear(.27 * u, .14 * u, u * .22, 7, -t * .8 * 9 / 7 + .2, '#ff8a3d'); gear(.05 * u, -.48 * u, u * .14, 6, -t * 1.6, '#6d4cff'); break;
    case 'music':
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * u * .42, y = Math.sin(i * 1.7) * u * .2 + u * .12, beat = Math.max(0, Math.sin(t * 3.2 - i * 1.2)), pr = u * (.11 + beat * .05);
        ctx.strokeStyle = '#2f8a2f'; ctx.lineWidth = u * .04; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + u * .3); ctx.stroke();
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t * .3; ctx.fillStyle = ['#ff5d8f', '#ffd166', '#b28dff', '#7ad7ff'][i]; ctx.beginPath(); ctx.arc(x + Math.cos(a) * pr, y + Math.sin(a) * pr, pr * .62, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(x, y, pr * .55, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 2; i++) { const p = (t * .4 + i * .5) % 1, x = (i ? .35 : -.3) * u, y = (-.2 - p * .6) * u; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#20402a'; ctx.beginPath(); ctx.ellipse(x, y, u * .07, u * .05, -.4, 0, TAU); ctx.fill(); ctx.fillRect(x + u * .05, y - u * .22, u * .025, u * .22); ctx.globalAlpha = 1; }
      break;
    case 'story': {
      const flip = Math.sin(t * 1.4);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(-.66 * u, -.36 * u, 1.32 * u, .78 * u);
      ctx.fillStyle = '#fffdf3'; ctx.beginPath(); ctx.moveTo(0, -.3 * u); ctx.quadraticCurveTo(-.3 * u, -.4 * u, -.6 * u, -.3 * u); ctx.lineTo(-.6 * u, .36 * u); ctx.quadraticCurveTo(-.3 * u, .28 * u, 0, .36 * u); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -.3 * u); ctx.quadraticCurveTo(.3 * u, -.4 * u, .6 * u, -.3 * u); ctx.lineTo(.6 * u, .36 * u); ctx.quadraticCurveTo(.3 * u, .28 * u, 0, .36 * u); ctx.fill();
      ctx.fillStyle = '#f3e6c4'; ctx.beginPath(); ctx.moveTo(0, -.3 * u); ctx.lineTo(.58 * u * flip, -.34 * u); ctx.lineTo(.58 * u * flip, .32 * u); ctx.lineTo(0, .36 * u); ctx.fill();
      ctx.strokeStyle = '#d6c08a'; ctx.lineWidth = u * .03; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-.5 * u, (-.12 + k * .14) * u); ctx.lineTo(-.12 * u, (-.12 + k * .14) * u); ctx.stroke(); }
      for (let i = 0; i < 3; i++) { const p = (t * .5 + i / 3) % 1; star5(Math.sin(i * 2 + t) * .3 * u, (-.4 - p * .45) * u, u * .07 * (1 - p), '#ffd76b'); }
      break; }
    case 'forest':
      ctx.strokeStyle = '#8a5a34'; TREES.forEach(tr => { ctx.save(); ctx.translate(tr.x * u, (tr.y + .45) * u); drawTree(tr.t, u, t, 0); ctx.restore(); }); break;
  }
}

function drawIsland(s, t) {
  const p = back(clamp(s.pop, 0, 1)); if (p <= 0) return;
  const u = s.rp * p; s.wig = Math.max(0, s.wig - .016);
  const sel = now - s.tapT < 2.6 && s.awake;
  ctx.save(); ctx.translate(s.sx, s.sy);
  const wob = Math.sin(now * 22) * s.wig * .25; ctx.rotate(wob);
  const bob = Math.sin(now * 1.6 + s.base * 3) * u * .04; ctx.translate(0, bob);
  // glow
  if (sel) { ctx.fillStyle = 'rgba(255,240,170,.35)'; ctx.beginPath(); ctx.arc(0, 0, u * (1.35 + .08 * Math.sin(now * 8)), 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,30,80,.35)'; blob(u * 1.08, .04, s.base); ctx.fill();
  blob(u, .05, s.base * 2 + now * .3); ctx.fillStyle = s.deep; ctx.fill();
  ctx.save(); blob(u * .93, .05, s.base * 2 + now * .3); ctx.fillStyle = s.land; ctx.fill(); ctx.clip();
  if (!s.awake) ctx.globalAlpha = .45;
  drawLang(s, u * .93, s.awake ? now : now * .15);
  ctx.restore();
  if (!s.awake) { // sleeping: dim + zZz
    ctx.fillStyle = 'rgba(20,20,60,.35)'; blob(u, .05, s.base * 2 + now * .3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const q = (now * .35 + i / 3) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.font = `800 ${Math.round(u * (.22 + q * .25))}px system-ui,sans-serif`; ctx.fillText('z', u * (.45 + q * .5), -u * (.4 + q * .8)); }
    ctx.globalAlpha = 1;
  }
  if (visited.includes(s.id)) { const sb = Math.sin(now * 3 + s.base) * u * .06; ctx.shadowColor = '#ffd76b'; ctx.shadowBlur = 12; star5(0, -u * 1.12 + sb, u * .28, '#ffd76b'); ctx.shadowBlur = 0; }
  ctx.restore();
}

function drawHand(x, y, t, kind) {
  ctx.save(); ctx.translate(x, y);
  const r = 26;
  if (kind === 'tap') { const k = (t * 1.2) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 14 + k * 40, 0, TAU); ctx.stroke(); ctx.translate(0, Math.abs(Math.sin(t * Math.PI * 1.2)) * 12); }
  if (kind === 'spin') { const a = Math.sin(t * 1.6) * .9; ctx.translate(Math.sin(a) * 70, (1 - Math.cos(a)) * 25); }
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(60,40,120,.6)'; ctx.lineWidth = 3;
  // simple pointing hand: finger + palm
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-8, -4, 16, 42, 8) : ctx.rect(-8, -4, 16, 42); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-20, 22, 44, 40, 16) : ctx.rect(-20, 22, 44, 40); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- loop ----------
let last = performance.now();
function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000); last = ms; now += dt; phaseT += dt; idle += dt;
  if (tween) { tween.t += dt / tween.dur; const k = ease(Math.min(1, tween.t)); cam.x = lerp(tween.x0, tween.x, k); cam.y = lerp(tween.y0, tween.y, k); cam.s = Math.exp(lerp(Math.log(tween.s0), Math.log(tween.s), k)); if (tween.t >= 1) { const d = tween.done; tween = null; d && d(); } }
  if (mode !== 'spin') { spin += spinV * dt; spinV *= Math.pow(.12, dt); if (phase === 'world' && Math.abs(spinV) < .02) spin += dt * .03; }
  if (fly) fly.t += dt;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // sky
  const g = ctx.createRadialGradient(W / 2, H * .45, 0, W / 2, H / 2, Math.max(W, H) * .8); g.addColorStop(0, '#2a1f6e'); g.addColorStop(1, '#07061c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const par = phase === 'seed' ? 0 : Math.log(cam.s / FIT) * 20;
  STARS.forEach(s => { ctx.globalAlpha = .4 + .6 * Math.abs(Math.sin(now * s.d * 2 + s.p)); ctx.fillStyle = '#fff'; const x = ((s.x * W - cam.x * 30 * s.d + spin * 20 * s.d) % W + W) % W, y = ((s.y * H - cam.y * 30 * s.d - par * s.d) % H + H) % H; ctx.fillRect(x, y, s.r, s.r); });
  ctx.globalAlpha = 1;

  if (phase === 'seed') {
    if (seeded && phaseT > .05) { startWorld(true); }
    const pr = 10 + Math.sin(now * 3) * 2.5;
    const gl = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, pr * 7); gl.addColorStop(0, 'rgba(255,230,140,.9)'); gl.addColorStop(.3, 'rgba(255,170,90,.35)'); gl.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(W / 2, H / 2, pr * 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, pr * .8, pr, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#9be36b'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2, H / 2 - pr); ctx.quadraticCurveTo(W / 2 + 6, H / 2 - pr - 10 - Math.sin(now * 2) * 3, W / 2 + 10, H / 2 - pr - 8); ctx.stroke();
    if (phaseT > .8) drawHand(W / 2 + 18, H / 2 + 34, now, 'tap');
  } else {
    if (phase === 'burst') {
      const k = ease(clamp(phaseT / 1.1, 0, 1)); cam.x = cam.y = 0; cam.s = lerp(FIT * .02, FIT * 3.4, k);
      if (phaseT > 1.1) startWorld(false);
    } else if (phase === 'reveal') {
      if (phaseT > .9 && phaseT < 1 && !tween && cam.s > FIT * 1.5) tweenTo(0, 0, FIT, 2.2, () => { phase = 'world'; });
      if (phaseT > 6) phase = 'world';
    }
    drawPlanet();
    // islands
    const revealT = phase === 'burst' ? -1 : (phase === 'reveal' ? phaseT - 1.1 : 99);
    ISL.forEach((s, i) => {
      s.pop = clamp((revealT - i * .16) / .5, 0, 1.2); if (s.pop > 0 && s.pop < .06 && !s.popped) { s.popped = 1; chime(s.note, .25); buzz(4); }
      const a = s.base + spin; s.x = Math.cos(a) * RING; s.y = Math.sin(a) * RING;
      [s.sx, s.sy] = w2s(s.x, s.y); s.rp = IR * cam.s;
    });
    ISL.forEach(s => { if (s.sx > -s.rp * 2 && s.sx < W + s.rp * 2 && s.sy > -s.rp * 2 && s.sy < H + s.rp * 2) drawIsland(s, now); });
    // collected stars row
    const got = ISL.filter(s => visited.includes(s.id)).length;
    if (phase === 'world' && !fly) for (let i = 0; i < ISL.length - 1; i++) star5(W / 2 + (i - (ISL.length - 2) / 2) * 26, Math.max(30, 26 + (window.visualViewport ? 0 : 0)), 9, i < got ? '#ffd76b' : 'rgba(255,255,255,.16)');
    // hints
    if (phase === 'world' && !fly && !spun && idle > 2.5) (H / 2 + FIT * 1.15 < H - 110 ? drawHand(W / 2, H / 2 + FIT * 1.15, now, 'spin') : drawHand(Math.min(W - 110, W / 2 + FIT * 1.45), H / 2 - 20, now, 'spin'));
    else if (phase === 'world' && !fly && idle > 7) { const aw = ISL.filter(s => s.awake); if (aw.length) { const s = aw[Math.floor(now / 6) % aw.length]; drawHand(s.sx + s.rp * .3, s.sy + s.rp * .3, now, 'tap'); } }
  }
  // burst particles
  burst = burst.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.life -= dt * .8; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); return p.life > 0; });
  ctx.globalAlpha = 1;
  ripples = ripples.filter(r => { r.t += dt * 1.8; ctx.strokeStyle = r.c || '#fff'; ctx.globalAlpha = 1 - r.t; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, 10 + r.t * 50, 0, TAU); ctx.stroke(); return r.t < 1; });
  ctx.globalAlpha = 1;
  if (fly) { const k = clamp((fly.t - .55) / .5, 0, 1); if (k > 0) { ctx.globalAlpha = k; ctx.fillStyle = fly.s.land; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } }
  if (phase === 'burst') { const k = 1 - clamp(phaseT / .5, 0, 1); if (k > 0) { ctx.fillStyle = `rgba(255,250,220,${k * .8})`; ctx.fillRect(0, 0, W, H); } }
  requestAnimationFrame(frame);
}
function drawPlanet() {
  const [cx, cy] = w2s(0, 0), R = cam.s;
  const at = ctx.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.25); at.addColorStop(0, 'rgba(120,200,255,.45)'); at.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = at; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, TAU); ctx.fill();
  const oc = ctx.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); oc.addColorStop(0, '#5cc8ff'); oc.addColorStop(.7, '#2a7de0'); oc.addColorStop(1, '#1b4fb0');
  ctx.fillStyle = oc; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = Math.max(2, R * .012);
  for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * (k / 7 + .03 * Math.sin(now + k)), spin + k, spin + k + 2.2); ctx.stroke(); }
  ctx.restore();
  // core: little glowing smiling sun
  const cr = R * .17 * (1 + .04 * Math.sin(now * 2)), gg = now - giggleT < .7 ? Math.sin((now - giggleT) * 30) * .08 : 0;
  const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr * 2.2); cg.addColorStop(0, 'rgba(255,240,160,.9)'); cg.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr * 2.2, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(gg);
  ctx.fillStyle = '#ffd76b'; ctx.beginPath(); ctx.arc(0, 0, cr, 0, TAU); ctx.fill();
  const blink = (now % 4) < .12 ? .15 : 1;
  ctx.fillStyle = '#5a3200'; ctx.beginPath(); ctx.ellipse(-cr * .32, -cr * .15, cr * .1, cr * .14 * blink, 0, 0, TAU); ctx.ellipse(cr * .32, -cr * .15, cr * .1, cr * .14 * blink, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a3200'; ctx.lineWidth = Math.max(2, cr * .09); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, cr * .1, cr * .38, .25, Math.PI - .25); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,.5)'; ctx.beginPath(); ctx.arc(-cr * .55, cr * .2, cr * .13, 0, TAU); ctx.arc(cr * .55, cr * .2, cr * .13, 0, TAU); ctx.fill();
  ctx.restore();
}
requestAnimationFrame(frame);
})();
