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
  { id: 'kids',   url: '../kids/',   lang: 'machine',  land: '#ffb84d', deep: '#e07a00', note: 0, area: 'workshop' },
  { id: 'bridge', url: '../bridge/', lang: 'mountain', land: '#b9a6ff', deep: '#6d55d6', note: 5, area: 'workshop' },
  { id: 'polish', url: '../polish/', lang: 'city',     land: '#ff9ec7', deep: '#d4508e', note: 9, area: 'workshop' },
  { id: 'worlds', url: '../worlds/', lang: 'ocean',    land: '#5fe0d6', deep: '#1a9fb0', note: 2, area: 'sea' },
  { id: 'atlas',  url: '../atlas/',  lang: 'space',    land: '#3b2a7a', deep: '#1b1145', note: 11, area: 'sea' },
  { id: 'music',  url: '../music/',  lang: 'music',    land: '#9be36b', deep: '#4fae3a', note: 4, area: 'garden' },
  { id: 'story',  url: '../story/',  lang: 'story',    land: '#ffe3a8', deep: '#d79b3c', note: 7, area: 'garden' },
  { id: 'forest', url: null,         lang: 'forest',   land: '#5cc46b', deep: '#2e8a45', note: 12, area: 'garden' },
];
const AREAS = {
  workshop: { c: '#ffa040', sky: ['#4a2a12', '#140a04'], fx: 'spark', notes: [0, 7, 12] },
  sea:      { c: '#40c8ff', sky: ['#0f3d78', '#03102a'], fx: 'bubble', notes: [2, 9, 14] },
  garden:   { c: '#7be08a', sky: ['#1d5530', '#061a0c'], fx: 'petal', notes: [4, 7, 11] },
};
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
  if (skip) { phaseT = 1.1; if (!restoreCam()) { cam.s = FIT * 1.6; tweenTo(0, 0, FIT, 1.1, () => { phase = 'world'; }); } } else { cam.s = FIT * 3.4; cam.x = cam.y = 0; }
}
function doBurst() {
  phase = 'burst'; phaseT = 0; buzz([15, 30, 25]);
  [0, 4, 7, 12, 16].forEach((k, i) => chime(k, .35, i * .08));
  for (let i = 0; i < 70; i++) { const a = rnd() * TAU, v = 80 + rnd() * 380; burst.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: ['#ffe38a', '#ff9ec7', '#7ad7ff', '#9be36b', '#fff'][i % 5], r: 2 + rnd() * 4 }); }
}
// camera: approach / return restores the exact prior camera
let approached = null, preCam = null, spinTo = null;
const camSnap = () => ({ x: cam.x, y: cam.y, s: cam.s / FIT, spin });
function approach(s) {
  if (!approached) preCam = camSnap();
  approached = s; spinV = 0; tweenTo(s.x, s.y, FIT * 2.6, .85); buzz(10); tone(hz(s.note) / 2, .6, 'sine', .25, hz(s.note));
}
function returnCam() {
  const c = preCam || { x: 0, y: 0, s: 1, spin }; approached = null; preCam = null; spinTo = c.spin; spinV = 0;
  tweenTo(c.x, c.y, c.s * FIT, .85, () => { spinTo = null; }); tone(hz(7), .5, 'sine', .2, hz(0));
}
function restoreCam() {
  let c = null; try { c = JSON.parse(sessionStorage.getItem('gp-cam') || 'null'); sessionStorage.removeItem('gp-cam'); } catch (e) {}
  if (!c) return false;
  spin = c.spin; const s = ISL.find(i => i.id === c.from);
  if (s) { const a = s.base + spin; cam.x = Math.cos(a) * RING; cam.y = Math.sin(a) * RING; cam.s = FIT * 6; s.pop = 1; }
  approached = null; preCam = null; phaseT = 4;
  tweenTo(c.x, c.y, c.s * FIT, 1.2, () => { phase = 'world'; }); tone(880, .8, 'sine', .2, 330); return true;
}
function home() {
  audio(); buzz(12); chime(0, .3); chime(7, .25, .1);
  fly = null; if (approached) returnCam(); else tweenTo(0, 0, FIT, .9);
}
function enter(s) {
  if (fly) return;
  if (!s.awake) { s.wig = 1; snore(); buzz(8); return; }
  const back = preCam || { x: 0, y: 0, s: 1, spin }; back.from = s.id; try { sessionStorage.setItem('gp-cam', JSON.stringify(back)); } catch (e) {}
  saveVisit(s.id); langSound(s); buzz([20, 40, 60]);
  tone(220, 1, 'sine', .25, 880, .1);
  fly = { s, t: 0 }; tweenTo(s.x, s.y, cam.s * 14, 1.05, () => { location.href = s.url; });
}
$home.onclick = home;
$sound.onclick = () => { muted = !muted; localStorage.setItem('gp-muted', muted ? '1' : '0'); audio(); if (master) master.gain.value = muted ? 0 : .32; $sound.classList.toggle('off', muted); if (!muted) chime(4); };
addEventListener('pageshow', e => { if (e.persisted) { fly = null; tween = null; phase = 'world'; try { visited = JSON.parse(localStorage.getItem('gp-visited') || '[]'); } catch (_) {} if (!restoreCam()) { cam.x = cam.y = 0; cam.s = FIT; } } });

// ---------- life (creatures, weather, day/night) ----------
const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const toW = (fx, fy) => rot(fx, fy, spin), toF = (wx, wy) => rot(wx, wy, -spin);
const BOATS = ['#ff5d5d', '#ffd166', '#ffffff'].map((c, i) => { const a = i * TAU / 3, r = .3 + i * .045; return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, free: 0, drag: false, c, sp: .16 + i * .05, r, h: 0 }; });
const WHALES = [{ a: 0, r: .945, sp: .07, spout: 2, c: '#4f63d8', s: 1 }, { a: 2.6, r: .945, sp: .055, spout: 4.5, c: '#7b5bd6', s: .8 }, { a: 4.4, r: .36, sp: -.09, spout: 6, c: '#3f8bd6', s: .65 }];
const BIRDS = Array.from({ length: 5 }, (_, i) => ({ from: i, to: (i + 3) % 8, t: i * .19, dur: 4 + i * .6, flap: i, scat: 0, sx: 0, sy: 0 }));
const CLOUDS = Array.from({ length: 4 }, (_, i) => ({ a: i * TAU / 4 + .4, r: .5 + .45 * (i % 2), sp: .025 + .008 * i, s: .15 + .04 * (i % 3), rain: 0, sx: 0, sy: 0, rp: 0 }));
const FLIES = Array.from({ length: 22 }, () => ({ a: rnd() * TAU, r: .2 + rnd() * .75, p: rnd() * TAU }));
let jumps = [], whirls = [], drops = [], hearts = [], dayAng = 0, dayTarget = null, night = 0, wave = 0, wakeT = -9;
function noise(dur = .6, vol = .2, freq = 1200, q = .7, delay = 0) {
  if (!AC || muted) return; const t = AC.currentTime + delay, n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
const chirp = () => { tone(2600, .07, 'sine', .18, 3400); tone(2900, .08, 'sine', .15, 3800, .1); };
const splash = (v = .25) => noise(.5, v, 900, .6);
function whaleJump(fx, fy) { jumps.push({ fx, fy, t: 0 }); buzz([20, 60, 30]); tone(160, .9, 'sine', .4, 80); tone(320, .6, 'triangle', .12, 200, .1); splash(.2); }
function whirlpool(fx, fy) { whirls.push({ fx, fy, t: 0 }); buzz([10, 20, 10, 20, 30]); tone(900, 1.6, 'sine', .25, 120); noise(1.4, .12, 500, 2); }
function spray(x, y, n = 10, c = '#e8f7ff') { for (let i = 0; i < n; i++) burst.push({ x, y, vx: (rnd() - .5) * 120, vy: -150 - rnd() * 160, life: .9, c, r: 1.5 + rnd() * 2.5, g: 1 }); }
function toggleDay() { const tgt = night > .5 ? Math.round(dayAng / TAU) * TAU : Math.round((dayAng - Math.PI) / TAU) * TAU + Math.PI; dayTarget = tgt; buzz(12); night > .5 ? [0, 4, 7, 12].forEach((k, i) => chime(k, .25, i * .1)) : [12, 7, 4, 0].forEach((k, i) => tone(hz(k) / 2, .8, 'sine', .25, 0, i * .15)); }
function sunMoonPos() { const [cx, cy] = w2s(0, 0), a = -2.2 + dayAng, r = cam.s * 1.3; return [[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx - Math.cos(a) * r, cy - Math.sin(a) * r]]; }

// ---------- input ----------
const P = new Map(); let mode = 'none', pinch = null, lastAng = 0, downT = 0, downX = 0, downY = 0, lastTap = { t: -9, x: 0, y: 0 };
let downIsl = null, pullIsl = null, lpTimer = 0, path = [], grabBoat = null, rub = { lx: 0, dir: 0, n: 0, t: 0 };
['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
const pang = (x, y) => { const [cx, cy] = w2s(0, 0); return Math.atan2(y - cy, x - cx); };
const live = () => phase === 'world' || phase === 'reveal';
function hitBoat(x, y) { for (const b of BOATS) { const [wx, wy] = toW(b.x, b.y), [sx, sy] = w2s(wx, wy); if (Math.hypot(x - sx, y - sy) < Math.max(26, cam.s * .07)) return b; } return null; }
function hitBird(x, y) { return BIRDS.find(b => Math.hypot(x - b.sx, y - b.sy) < Math.max(24, cam.s * .06)); }
function onOcean(x, y) { const [cx, cy] = w2s(0, 0), d = Math.hypot(x - cx, y - cy); return d < cam.s * .99 && d > cam.s * .2 && !hitIsland(x, y, 1.05); }
cv.addEventListener('pointerdown', e => {
  audio(); cv.setPointerCapture(e.pointerId); idle = 0;
  P.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fly) return; clearTimeout(lpTimer);
  if (P.size === 2) {
    const [a, b] = [...P.values()]; tween = null; if (grabBoat) { grabBoat.drag = false; grabBoat.free = 1; grabBoat = null; }
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cam.s, w: s2w((a.x + b.x) / 2, (a.y + b.y) / 2), ang: Math.atan2(b.y - a.y, b.x - a.x), tw: 0, twisting: false }; mode = 'pinch';
  } else if (P.size === 1) {
    const x = e.clientX, y = e.clientY; downT = now; downX = x; downY = y; spinV = 0; path = [[x, y]];
    if (!live()) { mode = 'tap'; return; }
    const bird = hitBird(x, y); if (bird) { bird.scat = 1; chirp(); buzz(6); mode = 'none'; return; }
    const boat = hitBoat(x, y); if (boat) { grabBoat = boat; boat.drag = true; boat.vx = boat.vy = 0; mode = 'boat'; tone(500, .1, 'triangle', .2); buzz(8); return; }
    const [sun, moon] = sunMoonPos(); if (Math.hypot(x - sun[0], y - sun[1]) < Math.max(34, cam.s * .13) || Math.hypot(x - moon[0], y - moon[1]) < Math.max(34, cam.s * .11)) { toggleDay(); mode = 'none'; return; }
    const [cx, cy] = w2s(0, 0); if (Math.hypot(x - cx, y - cy) < cam.s * .2) { mode = 'core'; rub = { lx: x, dir: 0, n: 0, t: now }; return; }
    mode = 'tap'; lastAng = pang(x, y);
    const gi = hitIsland(x, y); downIsl = gi; if (gi && groupOf(gi.id)) lpTimer = setTimeout(() => { if (mode === 'tap' && P.size === 1) { mode = 'pull'; pullIsl = gi; buzz(25); gi.wig = 1; tone(300, .4, 'triangle', .2, 500); } }, 420);
    if (onOcean(x, y)) lpTimer = setTimeout(() => { if (mode === 'tap' && P.size === 1) { mode = 'none'; const w = s2w(downX, downY); whaleJump(...toF(w[0], w[1])); } }, 480);
  }
});
let boatVel = [0, 0], boatLast = [0, 0, 0];
cv.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (fly || phase === 'seed' || phase === 'burst') return;
  if (mode === 'pinch' && P.size >= 2) {
    const [a, b] = [...P.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x); let da = ang - pinch.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); pinch.ang = ang; pinch.tw += da;
    if (Math.abs(pinch.tw) > .25) { if (!pinch.twisting) { pinch.twisting = true; buzz(10); } dayAng += da * 1.4; dayTarget = null; }
    if (pinch.twisting && Math.abs(d / pinch.d - 1) < .25) return;
    const ns = clamp(pinch.s * d / pinch.d, FIT * .55, FIT * 6); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    pinch.mx = mx; pinch.my = my; cam.s = ns; cam.x = pinch.w[0] - (mx - W / 2) / ns; cam.y = pinch.w[1] - (my - H / 2) / ns; clampCam();
  } else if (mode === 'boat' && grabBoat) {
    const w = s2w(e.clientX, e.clientY), [fx, fy] = toF(w[0], w[1]); const l = Math.hypot(fx, fy), k = l > .95 ? .95 / l : 1;
    const dt = Math.max(.008, now - boatLast[2]); boatVel = [(fx * k - grabBoat.x) / dt, (fy * k - grabBoat.y) / dt]; boatLast[2] = now;
    grabBoat.x = fx * k; grabBoat.y = fy * k;
  } else if (mode === 'pull' && pullIsl) {
    pullIsl.wig = Math.min(1, Math.hypot(e.clientX - downX, e.clientY - downY) / 70);
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 70) { splitGroup(pullIsl); pullIsl = null; mode = 'none'; }
  } else if (mode === 'core') {
    const dx = e.clientX - rub.lx; if (Math.abs(dx) > 5) { const dir = Math.sign(dx); if (dir !== rub.dir) { rub.n++; rub.dir = dir; } rub.lx = e.clientX; }
    if (rub.n >= 4) { rub.n = 0; giggle(); wakeT = now; for (let i = 0; i < 6; i++) hearts.push({ x: e.clientX, y: e.clientY, vx: (rnd() - .5) * 120, vy: -80 - rnd() * 120, t: 0 }); }
  } else if (mode === 'tap' || mode === 'spin' || mode === 'lasso') {
    if (mode === 'tap' && Math.hypot(e.clientX - downX, e.clientY - downY) > 10) { clearTimeout(lpTimer); mode = downIsl && visited.includes(downIsl.id) && visited.length > 1 ? 'lasso' : 'spin'; if (mode === 'lasso') tone(hz(12), .2, 'sine', .15); }
    if (mode === 'lasso') { path.push([e.clientX, e.clientY]); if (path.length % 6 === 0) buzz(2); return; }
    if (mode === 'spin') {
      path.push([e.clientX, e.clientY]);
      const a = pang(e.clientX, e.clientY); let d = a - lastAng; d = Math.atan2(Math.sin(d), Math.cos(d)); lastAng = a;
      spin += d; spinV = d * 60; spun = true; if (Math.abs(d) > .02) buzz(2);
    }
  }
});
function clampCam() { const r = 1.05; const l = Math.hypot(cam.x, cam.y); if (l > r) { cam.x *= r / l; cam.y *= r / l; } }
function circleGesture() {
  if (path.length < 12) return null; let turn = 0, len = 0, sx = 0, sy = 0;
  for (let i = 2; i < path.length; i++) { const a1 = Math.atan2(path[i - 1][1] - path[i - 2][1], path[i - 1][0] - path[i - 2][0]), a2 = Math.atan2(path[i][1] - path[i - 1][1], path[i][0] - path[i - 1][0]); let d = a2 - a1; d = Math.atan2(Math.sin(d), Math.cos(d)); turn += d; len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); }
  path.forEach(q => { sx += q[0]; sy += q[1]; }); sx /= path.length; sy /= path.length;
  const [cx, cy] = w2s(0, 0); if (Math.abs(turn) > 4.6 && len > 120 && Math.hypot(sx - cx, sy - cy) > cam.s * .15) return [sx, sy];
  return null;
}
function up(e) {
  if (!P.has(e.pointerId)) return; P.delete(e.pointerId); clearTimeout(lpTimer);
  if (fly) return;
  if (mode === 'pinch') {
    if (P.size < 2) {
      const tw = pinch.twisting; mode = 'none';
      if (!tw && cam.s > FIT * 2.3) { const s = hitIsland(W / 2, H / 2, 1.6) || (pinch.mx != null && hitIsland(pinch.mx, pinch.my, 1.8)); if (s) return enter(s); }
      if (approached && cam.s < FIT * 2.6 * .8) returnCam();
      else if (!approached && cam.s < FIT * 1.25) tweenTo(0, 0, FIT, .6);
      if (phase === 'reveal') phase = 'world';
    }
    return;
  }
  if (mode === 'boat' && grabBoat) {
    const sp = Math.hypot(...boatVel), k = sp > 3 ? 3 / sp : 1; grabBoat.vx = boatVel[0] * k; grabBoat.vy = boatVel[1] * k; grabBoat.drag = false; grabBoat.free = 3; grabBoat = null;
    if (sp > .4) { noise(.35, .18, 1800, 1); buzz(12); } mode = 'none'; return;
  }
  if (mode === 'core') { if (now - downT < .4 && rub.n < 2) { giggle(); wakeT = now; } mode = 'none'; return; }
  if (mode === 'lasso') { tryLasso(); mode = 'none'; path = []; return; }
  if (mode === 'spin') { const c = circleGesture(); if (c) { spinV = 0; const w = s2w(c[0], c[1]); whirlpool(...toF(w[0], w[1])); } }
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
function hitCloud(x, y) { return CLOUDS.find(c => Math.abs(x - c.sx) < c.rp * 1.3 && Math.abs(y - c.sy) < c.rp * .7); }
function tap(x, y) {
  if (phase === 'seed') { const d = Math.hypot(x - W / 2, y - H / 2); if (d < 140) doBurst(); else { ripples.push({ x, y, t: 0 }); tone(hz(0), .3, 'sine', .2); } return; }
  if (phase === 'burst') return;
  const dbl = now - lastTap.t < .42 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40; lastTap = { t: now, x, y };
  const s = hitIsland(x, y), cl = hitCloud(x, y);
  if (cl && (!s || Math.hypot(x - cl.sx, y - cl.sy) / cl.rp < Math.hypot(x - s.sx, y - s.sy) / s.rp)) { cl.rain = 3.2; noise(2.6, .1, 3000, .4); buzz([5, 30, 5, 30, 5]); return; }
  ripples.push({ x, y, t: 0, c: s ? s.land : '#fff' });
  if (s) {
    buzz(10); s.hi = 1.5;
    if (!s.awake) { s.wig = 1; snore(); approach(s); return; }
    if (dbl || approached === s) { enter(s); return; }
    s.tapT = now; s.wig = 1; langSound(s); groupSing(s); approach(s); return;
  }
  if (onOcean(x, y)) { spray(x, y, 6); tone(hz(SCALE[(Math.random() * 5) | 0] + 12), .4, 'sine', .2); splash(.08); return; }
  if (dbl) { const w = s2w(x, y); tweenTo(w[0] * .6, w[1] * .6, cam.s * 1.8, .5); return; }
  tone(hz(SCALE[(Math.random() * 5) | 0] + 12), .4, 'sine', .2);
}
let giggleT = -9; function giggle() { giggleT = now; buzz([10, 30, 10]); [12, 16, 19, 16, 12].forEach((k, i) => tone(hz(k), .12, 'triangle', .3, 0, i * .07)); }

// ---------- life update + draw ----------
function updateLife(dt) {
  if (dayTarget != null) { dayAng = lerp(dayAng, dayTarget, Math.min(1, dt * 3)); if (Math.abs(dayAng - dayTarget) < .01) dayTarget = null; }
  night = lerp(night, (1 - Math.cos(dayAng)) / 2, Math.min(1, dt * 4));
  wave = lerp(wave, clamp(Math.abs(spinV) / 1.2, 0, 1), Math.min(1, dt * 3));
  BOATS.forEach(b => {
    if (b.drag) return;
    const l = Math.hypot(b.x, b.y) || 1;
    if (b.free > 0) { b.free -= dt; b.vx *= Math.pow(.35, dt); b.vy *= Math.pow(.35, dt); }
    else { const tx = -b.y / l * b.sp + b.x / l * (b.r - l) * 2.5, ty = b.x / l * b.sp + b.y / l * (b.r - l) * 2.5; b.vx = lerp(b.vx, tx, Math.min(1, dt * 1.5)); b.vy = lerp(b.vy, ty, Math.min(1, dt * 1.5)); }
    whirls.forEach(w => { const dx = w.fx - b.x, dy = w.fy - b.y, d = Math.hypot(dx, dy); if (d < .4 && w.t < 4.5) { const f = (1 - d / .4) * 2.2; b.vx += (dx / d * .6 - dy / d * 1.4) * f * dt; b.vy += (dy / d * .6 + dx / d * 1.4) * f * dt; } });
    b.x += b.vx * dt; b.y += b.vy * dt;
    const l2 = Math.hypot(b.x, b.y); if (l2 > .96) { const nx = b.x / l2, ny = b.y / l2, dot = b.vx * nx + b.vy * ny; b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.x = nx * .96; b.y = ny * .96; if (Math.abs(dot) > .3) { splash(.1); buzz(6); } }
    if (l2 < .2) { b.x *= .2 / l2; b.y *= .2 / l2; }
    if (Math.hypot(b.vx, b.vy) > .02) b.h = Math.atan2(b.vy, b.vx);
  });
  WHALES.forEach(w => { w.a += w.sp * dt / w.r; w.spout -= dt; if (w.spout < 0) { w.spout = 4 + rnd() * 4; const [x, y] = w2s(...toW(Math.cos(w.a) * w.r, Math.sin(w.a) * w.r)); if (x > 0 && x < W && y > 0 && y < H) spray(x, y - 4, 9); } });
  BIRDS.forEach(b => { b.t += dt / b.dur * (1 + b.scat * 2); b.flap += dt * (9 + b.scat * 14); b.scat = Math.max(0, b.scat - dt * .5); if (b.t >= 1) { b.t = 0; b.from = b.to; b.to = (b.to + 2 + ((rnd() * 5) | 0)) % 8; ISL[b.from].hi = 1.2; } });
  CLOUDS.forEach(c => { c.a += c.sp * dt; if (c.rain > 0) { c.rain -= dt; if (rnd() < dt * 40) drops.push({ x: c.sx + (rnd() - .5) * c.rp * 1.8, y: c.sy + c.rp * .2, vy: 260 + rnd() * 120, ty: c.sy + c.rp * (1.2 + rnd() * .8) });
      ISL.forEach(s => { if (Math.hypot(s.sx - c.sx, s.sy - c.sy - c.rp) < s.rp * 1.3) { s.wet = 1; s.hi = Math.max(s.hi || 0, .6); } }); } });
  ISL.forEach(s => { s.hi = Math.max(0, (s.hi || 0) - dt); s.wet = Math.max(0, (s.wet || 0) - dt * .25); });
  jumps = jumps.filter(j => (j.t += dt) < 1.5); whirls = whirls.filter(w => (w.t += dt) < 5.5);
  drops = drops.filter(d => (d.y += d.vy * dt) < d.ty); hearts = hearts.filter(h => { h.t += dt; h.x += h.vx * dt; h.y += h.vy * dt; return h.t < 1.2; });
}
function drawBoat(b) {
  const [wx, wy] = toW(b.x, b.y), [x, y] = w2s(wx, wy), u = cam.s * .045;
  if (x < -50 || x > W + 50 || y < -50 || y > H + 50) return;
  ctx.save(); ctx.translate(x, y); const bob = Math.sin(now * 4 + b.r * 20) * .08;
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1.5, u * .15); const sp = Math.hypot(b.vx, b.vy);
  if (sp > .05) { ctx.beginPath(); const ha = b.h + spin; ctx.moveTo(-Math.cos(ha) * u * 1.2, -Math.sin(ha) * u * 1.2); ctx.lineTo(-Math.cos(ha) * u * (1.5 + sp * 3), -Math.sin(ha) * u * (1.5 + sp * 3)); ctx.stroke(); }
  ctx.rotate(bob + (b.drag ? Math.sin(now * 20) * .15 : 0));
  ctx.fillStyle = '#8a4b22'; ctx.beginPath(); ctx.moveTo(-u * 1.1, 0); ctx.lineTo(u * 1.1, 0); ctx.lineTo(u * .7, u * .55); ctx.lineTo(-u * .7, u * .55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3018'; ctx.fillRect(-u * .06, -u * 1.3, u * .12, u * 1.3);
  ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(u * .08, -u * 1.25); ctx.lineTo(u * .9, -u * .15); ctx.lineTo(u * .08, -u * .15); ctx.fill();
  ctx.restore();
}
function drawWhale(x, y, ang, u, c, k) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, u * 1.2, u * .62, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-u * 1, 0); ctx.lineTo(-u * 1.8, -u * .5 + Math.sin(now * 5) * u * .15); ctx.lineTo(-u * 1.75, u * .45 + Math.sin(now * 5) * u * .15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(u * .2, u * .3, u * .7, u * .2, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(u * .65, -u * .12, u * .16, 0, TAU); ctx.fill(); ctx.fillStyle = '#1b1145'; ctx.beginPath(); ctx.arc(u * .69, -u * .12, u * .08 * k, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawSea() {
  whirls.forEach(w => {
    const [x, y] = w2s(...toW(w.fx, w.fy)), a = Math.min(1, w.t * 2) * Math.min(1, (5.5 - w.t)), R = cam.s * .22;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-w.t * 4); ctx.globalAlpha = a; ctx.strokeStyle = '#d8f3ff'; ctx.lineWidth = Math.max(2, cam.s * .012);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i < 30; i++) { const t = i / 30, r = R * (1 - t), an = k * TAU / 3 + t * 5; i ? ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r) : ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.stroke(); }
    ctx.fillStyle = 'rgba(10,40,120,.5)'; ctx.beginPath(); ctx.arc(0, 0, R * .18, 0, TAU); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  });
  WHALES.forEach(w => { const fx = Math.cos(w.a) * w.r, fy = Math.sin(w.a) * w.r, [x, y] = w2s(...toW(fx, fy)); if (x < -60 || x > W + 60 || y < -60 || y > H + 60) return; drawWhale(x, y, w.a + spin + Math.PI / 2 * Math.sign(w.sp), cam.s * .035 * w.s, w.c, 1); });
  BOATS.forEach(drawBoat);
}
function drawAir() {
  jumps.forEach(j => {
    const [x, y] = w2s(...toW(j.fx, j.fy)), k = j.t / 1.5, h = Math.sin(Math.PI * k) * cam.s * .35;
    if (j.t < .05 || (k > .97 && !j.sp)) { spray(x, y, 14); if (k > .97) { j.sp = 1; splash(.25); buzz(20); } }
    ctx.globalAlpha = .4; ctx.fillStyle = '#123a8a'; ctx.beginPath(); ctx.ellipse(x, y, cam.s * .06, cam.s * .025, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    drawWhale(x + (k - .5) * cam.s * .2, y - h, -1 + k * 2, cam.s * .06, '#4f63d8', 1);
  });
  // clouds
  CLOUDS.forEach(c => {
    const wx = Math.cos(c.a) * c.r, wy = Math.sin(c.a) * c.r; [c.sx, c.sy] = w2s(wx, wy - .05); c.rp = c.s * cam.s;
    if (c.sx < -c.rp * 2 || c.sx > W + c.rp * 2 || c.sy < -c.rp * 2 || c.sy > H + c.rp * 2) return;
    const u = c.rp, dark = c.rain > 0 ? .35 : 0; ctx.fillStyle = 'rgba(0,20,60,.12)'; ctx.beginPath(); ctx.ellipse(c.sx, c.sy + u * 1.1, u * 1.1, u * .3, 0, 0, TAU); ctx.fill();
    const sq = c.rain > 0 ? Math.sin(now * 12) * .04 : 0;
    ctx.fillStyle = `rgba(${255 - dark * 120},${255 - dark * 100},${255 - dark * 60},${.92 - night * .3})`;
    ctx.beginPath(); [[-.6, .1, .45], [0, -.15, .6], [.6, .1, .45], [0, .2, .5]].forEach(([dx, dy, r]) => { ctx.moveTo(c.sx + dx * u + r * u * (1 + sq), c.sy + dy * u); ctx.arc(c.sx + dx * u, c.sy + dy * u, r * u * (1 + sq), 0, TAU); }); ctx.fill();
    ctx.fillStyle = 'rgba(60,60,110,.7)'; const ey = c.sy - u * .05; ctx.beginPath(); ctx.arc(c.sx - u * .2, ey, u * .06, 0, TAU); ctx.arc(c.sx + u * .2, ey, u * .06, 0, TAU); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(170,215,255,.9)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); drops.forEach(d => { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + 8); }); ctx.stroke();
  // birds
  BIRDS.forEach(b => {
    const A = ISL[b.from], B = ISL[b.to], t = ease(b.t), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, px = -(B.y - A.y) * .35, py = (B.x - A.x) * .35;
    const x = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * (mx + px) + t * t * B.x, y = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * (my + py) + t * t * B.y;
    let [sx, sy] = w2s(x, y); sy -= Math.sin(Math.PI * b.t) * cam.s * .12 + (b.scat ? Math.sin(now * 30) * 6 : 0); b.sx = sx; b.sy = sy;
    const u = Math.max(6, cam.s * .03), f = Math.sin(b.flap) * .7;
    ctx.strokeStyle = night > .5 ? '#ffe9a8' : '#fff'; ctx.lineWidth = Math.max(2, u * .28);
    ctx.beginPath(); ctx.moveTo(sx - u, sy - u * f); ctx.quadraticCurveTo(sx - u * .4, sy - u * .3, sx, sy); ctx.quadraticCurveTo(sx + u * .4, sy - u * .3, sx + u, sy - u * f); ctx.stroke();
  });
  hearts.forEach(h => { ctx.globalAlpha = 1 - h.t / 1.2; drawHeart(h.x, h.y, 8 + h.t * 6); }); ctx.globalAlpha = 1;
}
function drawHeart(x, y, r) { ctx.fillStyle = '#ff6fa5'; ctx.beginPath(); ctx.moveTo(x, y + r * .9); ctx.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.3, x, y - r * .4); ctx.bezierCurveTo(x + r * .6, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); ctx.fill(); }
function drawNight() {
  const [cx, cy] = w2s(0, 0), R = cam.s;
  if (night > .02) {
    ctx.fillStyle = `rgba(8,6,40,${night * .55})`; ctx.beginPath(); ctx.arc(cx, cy, R * 1.01, 0, TAU); ctx.fill();
    FLIES.forEach(f => { const a = f.a + spin + Math.sin(now * .5 + f.p) * .1, r = f.r, x = cx + Math.cos(a) * r * R, y = cy + Math.sin(a) * r * R; ctx.globalAlpha = night * (.4 + .6 * Math.abs(Math.sin(now * 2 + f.p))); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, R * .008), 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
  }
}
function drawSunMoon() {
  const [[sx, sy], [mx, my]] = sunMoonPos(), r = Math.max(16, cam.s * .09);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(now * .4); ctx.fillStyle = '#ffd76b';
  for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(-r * .2, -r * 1.05); ctx.lineTo(0, -r * 1.5); ctx.lineTo(r * .2, -r * 1.05); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#f4f1ff'; ctx.beginPath(); ctx.arc(mx, my, r * .8, 0, TAU); ctx.fill(); ctx.fillStyle = '#c9c3ef'; ctx.beginPath(); ctx.arc(mx - r * .25, my - r * .15, r * .18, 0, TAU); ctx.arc(mx + r * .25, my + r * .25, r * .12, 0, TAU); ctx.fill();
}
function drawCritter(s, u) {
  const x = u * .62, y = u * .62, r = u * .17, wv = Math.max(wave, Math.min(1, s.hi || 0)), sleepy = !s.awake || (night > .6 && wv < .3);
  ctx.save(); ctx.translate(x, y + (wv > .1 ? -Math.abs(Math.sin(now * 10)) * r * .5 * wv : 0));
  ctx.fillStyle = '#fff'; ctx.strokeStyle = s.deep; ctx.lineWidth = Math.max(1.5, r * .18);
  const arm = sleepy ? .3 : -0.6 - wv * (1 + Math.sin(now * 14) * .8);
  ctx.beginPath(); ctx.moveTo(r * .7, -r * .1); ctx.lineTo(r * .7 + Math.cos(arm) * r * 1.1, -r * .1 + Math.sin(arm) * r * 1.1); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; if (sleepy) { ctx.lineWidth = Math.max(1, r * .12); ctx.strokeStyle = '#222'; ctx.beginPath(); ctx.moveTo(-r * .5, -r * .1); ctx.lineTo(-r * .2, -r * .1); ctx.moveTo(r * .2, -r * .1); ctx.lineTo(r * .5, -r * .1); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(-r * .33, -r * .12, r * .13, 0, TAU); ctx.arc(r * .33, -r * .12, r * .13, 0, TAU); ctx.fill(); ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1, r * .1); ctx.beginPath(); ctx.arc(0, r * .15, r * .35 * (.6 + wv * .6), .3, Math.PI - .3); ctx.stroke(); }
  ctx.restore();
  if (s.wet > 0) for (let i = 0; i < 3; i++) { const a = now * 3 + i * 2.1; ctx.globalAlpha = s.wet; star5(Math.cos(a) * u * .7, Math.sin(a) * u * .7, u * .08, '#bff0ff'); ctx.globalAlpha = 1; }
}

// ---------- areas + grouping ----------
let areaNow = null, areaMix = 0, amb = [], groups = [];
try { groups = JSON.parse(localStorage.getItem('gp-groups') || '[]'); } catch (e) {}
const saveGroups = () => { try { localStorage.setItem('gp-groups', JSON.stringify(groups)); } catch (e) {} };
const groupOf = id => groups.find(g => g.includes(id));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };
function groupSing(s) { const g = groupOf(s.id); if (!g) return; g.forEach((id, i) => { const m = ISL.find(q => q.id === id); if (m && m !== s) { m.wig = 1; m.hi = 1.5; chime(m.note, .22, .12 * (i + 1)); } }); }
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function tryLasso() {
  if (path.length < 10) return false;
  const [x0, y0] = path[0], [x1, y1] = path[path.length - 1]; let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  if (Math.hypot(x1 - x0, y1 - y0) > Math.max(90, len * .3)) { noise(.2, .08, 1500); return false; }
  const inside = ISL.filter(s => visited.includes(s.id) && (s === downIsl || inPoly(s.sx, s.sy, path)));
  if (inside.length < 2) return false;
  const ids = inside.map(s => s.id); groups = groups.map(g => g.filter(id => !ids.includes(id))).filter(g => g.length > 1); groups.push(ids); saveGroups();
  inside.forEach((s, i) => { s.wig = 1; s.hi = 2; chime(s.note, .3, i * .12); }); buzz([15, 40, 15, 40, 40]);
  inside.forEach(s => { for (let i = 0; i < 10; i++) { const a = rnd() * TAU; burst.push({ x: s.sx, y: s.sy, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: .9, c: '#ffd76b', r: 2 + rnd() * 2 }); } });
  spinV = 0; return true;
}
function splitGroup(s) {
  const g = groupOf(s.id); if (!g) return; groups = groups.filter(x => x !== g); saveGroups();
  buzz([30, 20, 30]); noise(.25, .25, 2500, 3); tone(700, .3, 'square', .1, 200);
  g.forEach(id => { const m = ISL.find(q => q.id === id); if (m) { m.wig = 1; for (let i = 0; i < 8; i++) { const a = rnd() * TAU; burst.push({ x: m.sx, y: m.sy, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: .7, c: '#fff3b0', r: 2 }); } } });
}
// group dance: members orbit their shared center together
function groupOffsets() {
  groups.forEach((g, gi) => {
    const ms = g.map(id => ISL.find(q => q.id === id)).filter(Boolean); if (ms.length < 2) return;
    const cx = ms.reduce((a, m) => a + m.x, 0) / ms.length, cy = ms.reduce((a, m) => a + m.y, 0) / ms.length, a = Math.sin(now * .9 + gi) * .16;
    ms.forEach(m => { const [dx, dy] = rot(m.x - cx, m.y - cy, a); m.x = cx + dx * (1 - .04 * Math.sin(now * 1.8)); m.y = cy + dy * (1 - .04 * Math.sin(now * 1.8)); });
  });
}
function drawGroups() {
  groups.forEach(g => {
    const ms = g.map(id => ISL.find(q => q.id === id)).filter(Boolean).sort((a, b) => a.base - b.base); if (ms.length < 2) return;
    ctx.save(); ctx.strokeStyle = 'rgba(255,215,107,.85)'; ctx.lineWidth = Math.max(3, cam.s * .016); ctx.shadowColor = '#ffd76b'; ctx.shadowBlur = 14; ctx.setLineDash([cam.s * .03, cam.s * .025]); ctx.lineDashOffset = -now * 30;
    ctx.beginPath(); ms.forEach((m, i) => i ? ctx.lineTo(m.sx, m.sy) : ctx.moveTo(m.sx, m.sy)); if (ms.length > 2) ctx.closePath(); ctx.stroke(); ctx.restore();
    for (let i = 0; i < ms.length - (ms.length > 2 ? 0 : 1); i++) { const A = ms[i], B = ms[(i + 1) % ms.length], k = (now * .5 + i * .3) % 1; star5(lerp(A.sx, B.sx, k), lerp(A.sy, B.sy, k), Math.max(5, cam.s * .025), '#fff6c8'); }
  });
}
function drawPads() {
  const [cx, cy] = w2s(0, 0), R = cam.s, step = TAU / ISL.length;
  Object.entries(AREAS).forEach(([k, A]) => {
    const ms = ISL.filter(s => s.area === k), a0 = Math.min(...ms.map(s => s.base)) - step / 2 + spin + .03, a1 = Math.max(...ms.map(s => s.base)) + step / 2 + spin - .03;
    ctx.fillStyle = A.c; ctx.globalAlpha = .16 + .1 * (areaNow === k ? areaMix : 0);
    ctx.beginPath(); ctx.arc(cx, cy, R * .985, a0, a1); ctx.arc(cx, cy, R * .27, a1, a0, true); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = .9; ctx.strokeStyle = A.c; ctx.lineWidth = Math.max(3, R * .018); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R * .975, a0 + .05, a1 - .05); ctx.stroke(); ctx.globalAlpha = 1;
  });
}
function updateArea(dt) {
  let tgt = null;
  if (cam.s > FIT * 1.5) { const s = approached || ISL.reduce((b, q) => Math.hypot(q.x - cam.x, q.y - cam.y) < Math.hypot(b.x - cam.x, b.y - cam.y) ? q : b); tgt = s.area; }
  if (tgt !== areaNow) { if (areaMix < .05 || !tgt) { if (tgt && tgt !== areaNow && AREAS[tgt]) AREAS[tgt].notes.forEach((n, i) => tone(hz(n) / 2, 1.2, 'sine', .14, 0, i * .18)); areaNow = tgt || areaNow; } }
  areaMix = lerp(areaMix, tgt && tgt === areaNow ? 1 : 0, Math.min(1, dt * 2.5));
  if (areaNow && areaMix > .1 && rnd() < dt * 22 * areaMix) {
    const fx = AREAS[areaNow].fx;
    if (fx === 'bubble') amb.push({ fx, x: rnd() * W, y: H + 10, vx: 0, vy: -40 - rnd() * 50, r: 3 + rnd() * 7, t: 0, life: 6 });
    else if (fx === 'petal') amb.push({ fx, x: rnd() * W, y: -10, vx: 20 + rnd() * 30, vy: 40 + rnd() * 40, r: 5 + rnd() * 5, t: 0, life: 7, a: rnd() * TAU });
    else amb.push({ fx, x: rnd() * W, y: H * (.3 + rnd() * .7), vx: (rnd() - .5) * 60, vy: -60 - rnd() * 80, r: 1.5 + rnd() * 2, t: 0, life: 1.4 });
  }
  amb = amb.filter(p => { p.t += dt; p.x += (p.vx + (p.fx === 'bubble' ? Math.sin(p.t * 3 + p.r) * 20 : p.fx === 'petal' ? Math.sin(p.t * 2) * 30 : 0)) * dt; p.y += p.vy * dt; return p.t < p.life && p.y > -30 && p.y < H + 30; });
}
function drawAmb() {
  const cur = areaNow && AREAS[areaNow].fx;
  amb.forEach(p => {
    if (p.fx !== cur) p.t += .03;
    const al = Math.min(1, p.t * 2, (p.life - p.t)) * (p.fx === cur ? areaMix : .5);
    ctx.globalAlpha = Math.max(0, al);
    if (p.fx === 'bubble') { ctx.strokeStyle = 'rgba(220,245,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke(); }
    else if (p.fx === 'petal') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + p.t * 2); ctx.fillStyle = '#ffb3d1'; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    else { ctx.fillStyle = '#ffcf6b'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
  });
  ctx.globalAlpha = 1;
}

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
  const sel = approached === s && s.awake;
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
  drawCritter(s, u);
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
  if (mode !== 'spin') { spin += spinV * dt; spinV *= Math.pow(.12, dt); if (phase === 'world' && !approached && spinTo == null && Math.abs(spinV) < .02) spin += dt * .03; }
  if (fly) fly.t += dt;
  if (phase !== 'seed') { updateLife(dt); updateArea(dt); }
  if (spinTo != null) { spin = lerp(spin, spinTo, Math.min(1, dt * 5)); spinV = 0; }
  if (approached && !tween && !fly && mode !== 'pinch') { const k = 1 - Math.exp(-dt * 4); cam.x = lerp(cam.x, approached.x, k); cam.y = lerp(cam.y, approached.y, k); }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // sky
  const g = ctx.createRadialGradient(W / 2, H * .45, 0, W / 2, H / 2, Math.max(W, H) * .8); const A = areaNow && AREAS[areaNow]; g.addColorStop(0, A ? mixHex('#2a1f6e', A.sky[0], areaMix * (1 - night * .6)) : '#2a1f6e'); g.addColorStop(1, A ? mixHex('#07061c', A.sky[1], areaMix * .8) : '#07061c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const par = phase === 'seed' ? 0 : Math.log(cam.s / FIT) * 20;
  STARS.forEach(s => { ctx.globalAlpha = Math.min(1, (.4 + .6 * Math.abs(Math.sin(now * s.d * 2 + s.p))) * (.7 + night * .6)); ctx.fillStyle = '#fff'; const x = ((s.x * W - cam.x * 30 * s.d + spin * 20 * s.d) % W + W) % W, y = ((s.y * H - cam.y * 30 * s.d - par * s.d) % H + H) % H; ctx.fillRect(x, y, s.r, s.r); });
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
    drawSunMoon();
    drawPlanet();
    if (phase !== 'burst') { drawPads(); drawSea(); }
    // islands
    const revealT = phase === 'burst' ? -1 : (phase === 'reveal' ? phaseT - 1.1 : 99);
    ISL.forEach((s, i) => {
      s.pop = clamp((revealT - i * .16) / .5, 0, 1.2); if (s.pop > 0 && s.pop < .06 && !s.popped) { s.popped = 1; chime(s.note, .25); buzz(4); }
      const a = s.base + spin; s.x = Math.cos(a) * RING; s.y = Math.sin(a) * RING;
    });
    groupOffsets();
    ISL.forEach(s => { [s.sx, s.sy] = w2s(s.x, s.y); s.rp = IR * cam.s; });
    drawGroups();
    ISL.forEach(s => { if (s.sx > -s.rp * 2 && s.sx < W + s.rp * 2 && s.sy > -s.rp * 2 && s.sy < H + s.rp * 2) drawIsland(s, now); });
    if (phase !== 'burst') { drawNight(); drawAir(); drawAmb(); }
    if (mode === 'lasso' && path.length > 1) { ctx.save(); ctx.strokeStyle = '#ffd76b'; ctx.shadowColor = '#ffd76b'; ctx.shadowBlur = 12; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); path.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.restore(); star5(path[path.length - 1][0], path[path.length - 1][1], 12, '#fff6c8'); }
    // collected stars row
    const got = ISL.filter(s => visited.includes(s.id)).length;
    if (phase === 'world' && !fly) for (let i = 0; i < ISL.length - 1; i++) star5(W / 2 + (i - (ISL.length - 2) / 2) * 26, Math.max(30, 26 + (window.visualViewport ? 0 : 0)), 9, i < got ? '#ffd76b' : 'rgba(255,255,255,.16)');
    // hints
    if (phase === 'world' && !fly && !spun && idle > 2.5) (H / 2 + FIT * 1.15 < H - 110 ? drawHand(W / 2, H / 2 + FIT * 1.15, now, 'spin') : drawHand(Math.min(W - 110, W / 2 + FIT * 1.45), H / 2 - 20, now, 'spin'));
    else if (phase === 'world' && !fly && idle > 7) { const aw = ISL.filter(s => s.awake); if (aw.length) { const s = aw[Math.floor(now / 6) % aw.length]; drawHand(s.sx + s.rp * .3, s.sy + s.rp * .3, now, 'tap'); } }
  }
  // burst particles
  burst = burst.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += 520 * dt; else { p.vx *= .96; p.vy *= .96; } p.life -= dt * .8; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); return p.life > 0; });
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
  const asleep = night > .6 && now - wakeT > 3, blink = asleep ? .12 : (now % 4) < .12 ? .15 : 1;
  ctx.fillStyle = '#5a3200'; ctx.beginPath(); ctx.ellipse(-cr * .32, -cr * .15, cr * .1, cr * .14 * blink, 0, 0, TAU); ctx.ellipse(cr * .32, -cr * .15, cr * .1, cr * .14 * blink, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a3200'; ctx.lineWidth = Math.max(2, cr * .09); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, cr * .1, cr * .38, .25, Math.PI - .25); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,.5)'; ctx.beginPath(); ctx.arc(-cr * .55, cr * .2, cr * .13, 0, TAU); ctx.arc(cr * .55, cr * .2, cr * .13, 0, TAU); ctx.fill();
  ctx.restore();
  if (asleep) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const q = (now * .4 + i / 3) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.font = `800 ${Math.round(cr * (.3 + q * .3))}px system-ui,sans-serif`; ctx.fillText('z', cx + cr * (.7 + q * .6), cy - cr * (.8 + q * 1.1)); } ctx.globalAlpha = 1; }
}
window.__gpDebug = () => ({ mode, phase, visited, spin, downIsl: downIsl && downIsl.id, isl: ISL.map(s => [s.id, s.sx | 0, s.sy | 0, s.rp | 0]), groups, path: path.length });
requestAnimationFrame(frame);
})();
