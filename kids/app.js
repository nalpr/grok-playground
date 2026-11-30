/* Wonder Island — a physics playground for kids. Matter.js does the dynamics. */
(() => {
'use strict';
const { Engine, Bodies, Body, Composite, Constraint, Mouse, MouseConstraint, Events, Query, Vertices } = Matter;
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('wonder-' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('wonder-' + k, JSON.stringify(v)); } catch {} },
};
const prefs = { voice: store.get('voice', true), sound: store.get('sound', true) };
let stickers = store.get('stickers', {});

/* ---------- voice + sound ---------- */
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu;
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  const pref = ['Samantha', 'Google US English', 'Karen', 'Moira', 'Tessa', 'Zira', 'Aria', 'Jenny', 'Female'];
  voice = pref.map((n) => vs.find((v) => v.name.includes(n))).find(Boolean) || vs.find((v) => /en-US/i.test(v.lang)) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!prefs.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(EMOJI, '').replace(/\s+/g, ' ').trim());
    u.lang = 'en-US'; u.rate = 0.92; u.pitch = 1.25; if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch {}
}
let lastSaid = '';
function say(text, quiet) { if (!quiet && text !== lastSaid) speak(text); lastSaid = text; const c = $('caption'); c.classList.remove('talk'); void c.offsetWidth; c.classList.add('talk'); }

let actx = null;
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function blip(freq = 440, dur = 0.12, type = 'sine', vol = 0.15, slide = 0) {
  if (!prefs.sound) return; const a = audio(); if (!a) return;
  const o = a.createOscillator(), gn = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const chime = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'triangle', 0.14), i * 110));
const boop = () => blip(330, 0.18, 'sine', 0.14, 0.6);

function syncToggles() {
  document.querySelectorAll('[data-toggle]').forEach((b) => b.classList.toggle('off', !prefs[b.dataset.toggle]));
}
document.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.toggle; prefs[k] = !prefs[k]; store.set(k, prefs[k]); syncToggles();
  if (k === 'voice') { if (prefs.voice) speak('Hi! I will talk to you.'); else if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  if (k === 'sound' && prefs.sound) chime();
}));
syncToggles();

/* ---------- helpers ---------- */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, r + amt)); g = Math.max(0, Math.min(255, g + amt)); b = Math.max(0, Math.min(255, b + amt));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const PALETTE = ['#ff8fab', '#ffb86b', '#ffe066', '#8fdc7a', '#6cc7f5', '#b79cff', '#ff9e7d', '#5fd6c3'];
let palI = 0; const nextColor = () => PALETTE[palI++ % PALETTE.length];
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- canvas + world ---------- */
const cv = $('cv'), g = cv.getContext('2d');
let W = 800, H = 600, S = 1, DPR = 1, GT = 560; // GT = ground top
const cam = { y: 0 }; let lasso = null, pinchOut = null, famId = 0;
let engine = null, mc = null, scene = null, raf = 0, acc = 0, last = 0, frameN = 0;
const mouse = Mouse.create(cv);
// Matter's mouse blocks page wheel scrolling; we don't need wheel at all.
cv.removeEventListener('wheel', mouse.mousewheel); cv.removeEventListener('mousewheel', mouse.mousewheel); cv.removeEventListener('DOMMouseScroll', mouse.mousewheel);

function sizeCanvas() {
  const r = $('stage').getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1); W = Math.max(280, r.width); H = Math.max(240, r.height);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.max(0.42, Math.min(W / 1000, H / 620, 1.4)); GT = H - Math.max(34, 54 * S);
}
const add = (...b) => Composite.add(engine.world, b);
function ground(fill = '#8fdc7a') {
  const b = Bodies.rectangle(W / 2, GT + 150, W * 4, 300, { isStatic: true, friction: 0.9, frictionStatic: 1, label: 'ground', plugin: { hidden: true } });
  b.plugin.groundFill = fill; add(b); return b;
}
function walls() {
  add(Bodies.rectangle(-60, H / 2, 120, H * 6, { isStatic: true, label: 'wall', plugin: { hidden: true } }),
      Bodies.rectangle(W + 60, H / 2, 120, H * 6, { isStatic: true, label: 'wall', plugin: { hidden: true } }));
}
function ball(x, y, r, o = {}) { return Bodies.circle(x, y, r, { friction: 0.05, restitution: 0.4, ...o, plugin: { fill: nextColor(), face: true, ...(o.plugin || {}) } }); }
function box(x, y, w, h, o = {}) { return Bodies.rectangle(x, y, w, h, { chamfer: { radius: Math.min(w, h) * 0.22 }, friction: 0.7, ...o, plugin: { fill: nextColor(), face: true, ...(o.plugin || {}) } }); }
function tri(x, y, r, o = {}) { return Bodies.polygon(x, y, 3, r, { chamfer: { radius: r * 0.18 }, friction: 0.7, ...o, plugin: { fill: nextColor(), face: true, ...(o.plugin || {}) } }); }

/* ---------- drawing ---------- */
function roundRect(x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function drawSky(top = '#bfeaff', bot = '#eaf9ff') {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function drawGround(fill) {
  g.fillStyle = fill; g.fillRect(0, GT, W, H - GT);
  g.fillStyle = shade(fill, -28); g.fillRect(0, GT, W, 6 * S + 2);
  g.fillStyle = shade(fill, 18);
  for (let x = 12; x < W; x += 46 * S + 10) { g.beginPath(); g.arc(x, GT + 18 * S + 6, 5 * S + 2, 0, 7); g.fill(); }
}
function drawFace(b, r) {
  const v = b.velocity, sp = Math.hypot(v.x, v.y), p = b.plugin;
  g.save(); g.translate(b.position.x, b.position.y + (p.faceDy || 0) * r); g.rotate(b.angle);
  const e = r * 0.28, er = Math.max(2.5, r * 0.17), blink = (frameN + (b.id * 37)) % 220 < 7;
  const lx = Math.max(-1, Math.min(1, v.x / 6)) * er * 0.4, ly = Math.max(-1, Math.min(1, v.y / 6)) * er * 0.4;
  for (const sx of [-1, 1]) {
    g.fillStyle = '#fff'; g.beginPath();
    if (blink) g.ellipse(sx * e, -r * 0.12, er, er * 0.18, 0, 0, 7); else g.arc(sx * e, -r * 0.12, er, 0, 7); g.fill();
    if (!blink) { g.fillStyle = '#2b3a55'; g.beginPath(); g.arc(sx * e + lx, -r * 0.12 + ly, er * 0.55, 0, 7); g.fill(); }
  }
  g.strokeStyle = '#2b3a55'; g.lineWidth = Math.max(2, r * 0.07); g.lineCap = 'round'; g.beginPath();
  if (sp > 7 || p.wow > 0) { g.fillStyle = '#2b3a55'; g.ellipse(0, r * 0.28, r * 0.12, r * 0.15, 0, 0, 7); g.fill(); }
  else { g.arc(0, r * 0.12, r * 0.22, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  g.fillStyle = '#ff6b8a55'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * r * 0.48, r * 0.15, r * 0.12, 0, 7); g.fill(); }
  g.restore();
}
function bodyRadius(b) { return b.circleRadius || Math.min(b.bounds.max.x - b.bounds.min.x, b.bounds.max.y - b.bounds.min.y) / 2; }
function drawBody(b) {
  const p = b.plugin || {}; if (p.hidden) return;
  if (p.draw) { p.draw(b); return; }
  const fill = p.fill || '#ccc', r = bodyRadius(b);
  // personality: breathing idle wobble, stretch along fast motion, puff up when lifted
  const sp0 = b.speed, lift = p.lift || 0;
  if (lift > 0.02) { g.fillStyle = '#2b3a5522'; g.beginPath(); g.ellipse(b.position.x, GT + 4, r * (1.1 - lift * 0.3), 6 + 4 * (1 - lift), 0, 0, 7); g.fill(); }
  g.save(); g.translate(b.position.x, b.position.y);
  if (sp0 > 5 && !b.isStatic) { const va = Math.atan2(b.velocity.y, b.velocity.x), k = Math.min(0.22, (sp0 - 5) * 0.025); g.rotate(va); g.scale(1 + k, 1 - k * 0.8); g.rotate(-va); }
  else if (!b.isStatic && p.face) { const w = Math.sin(frameN * 0.07 + b.id) * 0.03; g.scale(1 + w, 1 - w); }
  if (lift > 0.02) g.scale(1 + lift * 0.14, 1 + lift * 0.14);
  g.translate(-b.position.x, -b.position.y);
  g.lineWidth = Math.max(2, 3 * S); g.strokeStyle = shade(fill, -45); g.fillStyle = fill; g.lineJoin = 'round';
  if (b.circleRadius) {
    const sq = p.squash || 0; g.save(); g.translate(b.position.x, b.position.y + r * sq * 0.35);
    g.beginPath(); g.ellipse(0, 0, r * (1 + sq * 0.38), r * (1 - sq * 0.35), 0, 0, 7); g.fill(); g.stroke();
    if (p.stripes) { g.save(); g.clip(); g.rotate(b.angle); g.fillStyle = p.stripes; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * 2.09, i * 2.09 + 0.7); g.fill(); } g.restore(); }
    g.restore();
  } else {
    const vs = b.vertices; g.beginPath(); g.moveTo(vs[0].x, vs[0].y); for (let i = 1; i < vs.length; i++) g.lineTo(vs[i].x, vs[i].y); g.closePath(); g.fill(); g.stroke();
    if (p.speckle) { g.fillStyle = shade(fill, -22); for (let i = 0; i < 4; i++) { const a = b.angle + i * 1.7, d = r * 0.5; g.beginPath(); g.arc(b.position.x + Math.cos(a) * d, b.position.y + Math.sin(a) * d, r * 0.09, 0, 7); g.fill(); } }
  }
  if (p.emoji) { g.save(); g.translate(b.position.x, b.position.y); g.rotate(b.angle); g.font = `${Math.round(r * (p.emojiScale || 1.5))}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.emoji, 0, r * 0.08); g.restore(); }
  if (p.face && !p.emoji) drawFace(b, b.circleRadius ? r * (1 - (p.squash || 0) * 0.3) : r);
  g.restore();
  if (p.selected) { g.strokeStyle = '#ffcc00'; g.lineWidth = 5 * S + 2; g.setLineDash([10, 8]); g.beginPath(); g.arc(b.position.x, b.position.y, r + 10 * S + 4, 0, 7); g.stroke(); g.setLineDash([]); }
}
function emojiAt(e, x, y, size, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${Math.round(size)}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 0, 0); g.restore();
}
function label(t, x, y, size, color = '#2b3a55') {
  g.font = `800 ${Math.round(size)}px "Baloo 2","Nunito",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.22; g.strokeStyle = '#fff'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
}
function drawConstraints() {
  for (const c of Composite.allConstraints(engine.world)) {
    const k = c.plugin && c.plugin.kind; if (!k) continue;
    const a = Constraint.pointAWorld(c), b = Constraint.pointBWorld(c);
    if (k === 'spring') {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = 12, amp = 9 * S + 3;
      g.strokeStyle = '#ff6fa0'; g.lineWidth = 4 * S + 1; g.lineJoin = 'round'; g.beginPath(); g.moveTo(a.x, a.y);
      for (let i = 1; i < n; i++) { const t = i / n, s = i % 2 ? 1 : -1; g.lineTo(a.x + dx * t + nx * amp * s, a.y + dy * t + ny * amp * s); }
      g.lineTo(b.x, b.y); g.stroke();
    } else if (k === 'rope') {
      g.strokeStyle = '#8a6a4a'; g.lineWidth = 3 * S + 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    if (k === 'join' || k === 'pin' || k === 'pivot') {
      g.fillStyle = k === 'pin' ? '#ff4f6d' : '#5b6b88'; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); g.arc(b.x, b.y, 8 * S + 3, 0, 7); g.fill(); g.stroke();
    }
  }
}
function drawTrails(b) {
  const v = b.velocity, sp = Math.hypot(v.x, v.y); if (sp < 6 || b.isStatic) return;
  const r = bodyRadius(b), ux = v.x / sp, uy = v.y / sp; g.strokeStyle = '#ffffffcc'; g.lineWidth = 4 * S + 1; g.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { const ox = -uy * i * r * 0.5, oy = ux * i * r * 0.5, sx = b.position.x - ux * (r + 8) + ox, sy = b.position.y - uy * (r + 8) + oy; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - ux * Math.min(60, sp * 4) * S, sy - uy * Math.min(60, sp * 4) * S); g.stroke(); }
}
function draw() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  scene.bg ? scene.bg() : drawSky();
  g.translate(0, -cam.y); // camera: world below follows the action
  const gb = Composite.allBodies(engine.world).find((b) => b.label === 'ground'); if (gb) drawGround(gb.plugin.groundFill);
  scene.under && scene.under();
  const bodies = Composite.allBodies(engine.world);
  for (const b of bodies) if (b.plugin && b.plugin.trails !== false && !b.plugin.hidden) drawTrails(b);
  drawConstraints();
  for (const b of bodies) drawBody(b);
  scene.over && scene.over();
  drawFx();
  drawRipples(); drawHint(); drawFamilies();
  if (lasso && lasso.length > 1) { g.strokeStyle = '#ff8fab'; g.lineWidth = 6; g.setLineDash([2, 12]); g.lineCap = 'round'; g.beginPath(); g.moveTo(lasso[0].x, lasso[0].y); for (const q of lasso) g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]); emojiAt('🪢', lasso[lasso.length - 1].x, lasso[lasso.length - 1].y - 30, 30 * S + 12); }
  if (mc && mc.body) { const m = mouse.position; g.fillStyle = '#ffffff99'; g.beginPath(); g.arc(m.x, m.y, 16 * S + 6, 0, 7); g.fill(); emojiAt('✊', m.x, m.y, 30 * S + 12); }
}

/* ---------- loop + scene api ---------- */
function frame(t) {
  raf = requestAnimationFrame(frame); frameN++;
  const dt = Math.min(50, last ? t - last : 16.7); last = t; acc += dt; let n = 0;
  while (acc >= 16.66 && n < 3) { scene.update && scene.update(); Engine.update(engine, 16.66); acc -= 16.66; n++; }
  if (n === 3) acc = 0;
  for (const b of Composite.allBodies(engine.world)) {
    const p = b.plugin; if (p.squash) p.squash *= p.squashDecay || 0.86; if (p.wow > 0) p.wow--;
    if (!b.isStatic && b.position.y > H + 400) { if (scene.lost) scene.lost(b); else Composite.remove(engine.world, b); }
  }
  if (mc && mc.body) { const b = mc.body, held = performance.now() - (b.plugin.grabT || 0); if (held > 380 && !b.plugin.lifted) { b.plugin.lifted = true; blip(700, 0.25, 'sine', 0.08, 1.6); } }
  for (const b of Composite.allBodies(engine.world)) { const p = b.plugin; const tgt = p.lifted && mc.body === b ? 1 : 0; if (p.lift || tgt) p.lift = (p.lift || 0) + (tgt - (p.lift || 0)) * 0.2; }
  critterStep(); familyStep();
  // camera: softly follow the tallest thing / the thing in your hand so towers stay in frame
  let top = Infinity; for (const b of Composite.allBodies(engine.world)) if (!b.isStatic && b.label !== 'critter' && !b.plugin.balloon && (b === mc.body || b.speed < 1.5)) top = Math.min(top, b.bounds.min.y);
  const ty = Math.max(-H * 1.2, Math.min(0, top - 110 * S - 40)); cam.y += (ty - cam.y) * (mc.body ? 0.08 : 0.04);
  Mouse.setOffset(mouse, { x: 0, y: cam.y });
  draw();
}
let progress = new Set(), noticeShown = false, popTimer = 0;
const api = {
  bump(key) {
    progress.add(key ?? progress.size);
    if (!noticeShown && progress.size >= (scene.need || 2) && scene.quiz) { noticeShown = true; setTimeout(() => { $('noticeBtn').hidden = false; speak('You are doing great! Tap the pink button. What did you notice?'); }, 1600); }
  },
  pop(text, color) { critterReact('cheer'); const el = $('pop'); el.textContent = text; el.style.color = color || '#fff'; el.classList.add('show'); clearTimeout(popTimer); popTimer = setTimeout(() => el.classList.remove('show'), 1600); },
};
function setTools(list) {
  const t = $('tools'); t.innerHTML = ''; t.classList.toggle('compact', list.length > 6 && window.innerWidth < 760);
  for (const it of list) {
    const b = document.createElement('button'); b.className = 'tool' + (it.go ? ' go' : '') + (it.sel ? ' sel' : ''); b.setAttribute('aria-label', it.label || it.t);
    b.innerHTML = `<span class="e">${it.e}</span>${it.t ? `<span class="t">${it.t}</span>` : ''}`;
    b.addEventListener('click', () => { audio(); blip(600, 0.06, 'triangle', 0.08); if (it.group) { t.querySelectorAll('.tool').forEach((x) => x.dataset.group === it.group && x.classList.remove('sel')); b.classList.add('sel'); } it.on(b); });
    if (it.group) b.dataset.group = it.group; t.appendChild(b);
  }
}

/* ---------- direct gestures: tap, swipe/fling, hold-drag (Matter), pinch to resize ---------- */
let down = null; const ptrs = new Map(); let pinch = null; const ripples = []; let lastTouch = 0;
const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top + cam.y }; };
const visibleBodies = () => Composite.allBodies(engine.world).filter((b) => !b.plugin.hidden && b.label !== 'ground' && b.label !== 'wall');
cv.addEventListener('pointerdown', (e) => {
  audio(); askMotion(); if (!scene) return; const q = local(e); ptrs.set(e.pointerId, q); lastTouch = performance.now(); scene.touched = true;
  ripples.push({ x: q.x, y: q.y, t: 0 });
  if (ptrs.size === 1) { down = { ...q, t: performance.now(), hit: Query.point(visibleBodies(), q)[0] }; }
  if (ptrs.size === 2 && scene.pinch !== false) {
    const [p1, p2] = [...ptrs.values()], mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    const target = mc.body || (down && down.hit) || Query.point(visibleBodies(), mid)[0] || Query.point(visibleBodies(), p1)[0];
    if (!(target && !target.isStatic)) { pinchOut = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y) }; lasso = null; down = null; }
    if (target && !target.isStatic) { pinch = { b: target, d: Math.hypot(p1.x - p2.x, p1.y - p2.y), a: Math.atan2(p2.y - p1.y, p2.x - p1.x), s: 1 }; mc.constraint.bodyB = null; mc.body = null; down = null; }
  }
});
cv.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, local(e));
  if (pinchOut && ptrs.size >= 2) { const [p1, p2] = [...ptrs.values()]; if (Math.hypot(p1.x - p2.x, p1.y - p2.y) / (pinchOut.d || 1) < 0.6) { pinchOut = null; ptrs.clear(); goHome(); } return; }
  if (down && !down.hit && ptrs.size === 1 && scene.lasso && !mc.body) { const q = local(e); if (!lasso) { lasso = [{ x: down.x, y: down.y }]; lasso.mask = mc.collisionFilter.mask; mc.collisionFilter.mask = 0; } const l = lasso[lasso.length - 1]; if (Math.hypot(q.x - l.x, q.y - l.y) > 8) lasso.push(q); }
  if (pinch && ptrs.size >= 2) {
    const [p1, p2] = [...ptrs.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y), k = d / (pinch.d || 1);
    const ns = Math.max(0.4, Math.min(3, pinch.s * k)), f = ns / pinch.s;
    const an = Math.atan2(p2.y - p1.y, p2.x - p1.x); let da = an - pinch.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    if (Math.abs(da) > 0.01) { Body.rotate(pinch.b, da); Body.setAngularVelocity(pinch.b, 0); pinch.a = an; }
    if (Math.abs(f - 1) > 0.02) { Body.scale(pinch.b, f, f); if (pinch.b.circleRadius) pinch.b.circleRadius *= 1; pinch.s = ns; pinch.d = d; blip(300 + ns * 200, 0.04, 'sine', 0.05); }
  }
});
const endPtr = (e) => {
  const had = ptrs.delete(e.pointerId); if (!had || !scene) return;
  if (pinchOut) { if (ptrs.size < 2) pinchOut = null; down = null; return; }
  if (pinch) { if (ptrs.size < 2) { pinch = null; down = null; } return; }
  if (lasso) { const L = lasso; lasso = null; down = null; mc.collisionFilter.mask = L.mask; closeLasso(L); return; }
  if (!down) return; const q = local(e), dx = q.x - down.x, dy = q.y - down.y, dt = performance.now() - down.t, dist = Math.hypot(dx, dy);
  const th = Query.point(visibleBodies(), q)[0];
  if (dist < 14 && dt < 450 && th && th.label === 'critter') { const k = th.plugin.critter; k.mood = 'happy'; k.moodT = 80; Body.setVelocity(th, { x: 0, y: -7 * Math.sqrt(S + 0.3) }); fx.push({ e: '💖', x: th.position.x, y: th.position.y - 20, vy: -1.4, life: 60 }); [880, 1100, 1320].forEach((f, i) => setTimeout(() => blip(f, 0.08, 'sine', 0.08), i * 70)); }
  else if (dist < 14 && dt < 450 && scene.tap) scene.tap(q.x, q.y, th);
  else if (dist >= 40 && !down.hit && scene.swipe) scene.swipe(dx, dy, Math.max(60, dt));
  down = null;
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);

/* animated hand hints: a ghost hand shows the gesture until the child tries it */
function drawHint() {
  const h = scene.hint; if (!h) return;
  if (scene.touched && performance.now() - lastTouch < 9000) return;
  const T = 1700, t = (performance.now() % T) / T, from = h.from(), to = h.to ? h.to() : from;
  let x = from.x, y = from.y, press = false;
  if (h.kind === 'tap') { press = t > 0.35 && t < 0.55; y += press ? 6 : 0; }
  else if (h.kind === 'pinch') { const o = (0.5 + 0.5 * Math.sin(t * Math.PI * 2)) * 40 * S + 10; emojiAt('👆', x - o, y + 30, 46 * S + 18, -0.5); emojiAt('👆', x + o, y + 30, 46 * S + 18, 0.5); return; }
  else { const e2 = t < 0.15 ? 0 : t > 0.75 ? 1 : (t - 0.15) / 0.6, k = e2 * e2 * (3 - 2 * e2); x = from.x + (to.x - from.x) * k; y = from.y + (to.y - from.y) * k; press = t > 0.1 && t < 0.8;
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 6; g.setLineDash([4, 12]); g.lineCap = 'round'; g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
  if (press) { g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(x, y, 22 * S + 8, 0, 7); g.fill(); }
  g.globalAlpha = 0.95; emojiAt('👆', x + 8 * S, y + 30 * S + 10, 54 * S + 20, -0.2); g.globalAlpha = 1;
}
function drawRipples() {
  for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t++; if (r.t > 24) { ripples.splice(i, 1); continue; }
    g.strokeStyle = `rgba(255,255,255,${1 - r.t / 24})`; g.lineWidth = 5; g.beginPath(); g.arc(r.x, r.y, 10 + r.t * 3 * (S + 0.4), 0, 7); g.stroke(); }
}

function collisions(e) {
  for (const p of e.pairs) {
    const a = p.bodyA, b = p.bodyB, rv = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
    if (rv > 2.2) {
      const m = Math.min(a.isStatic ? 1e9 : a.mass, b.isStatic ? 1e9 : b.mass);
      if (frameN - (collisions.lf || 0) > 3) { collisions.lf = frameN; blip(Math.max(140, 700 - Math.sqrt(m) * 90), 0.09, 'sine', Math.min(0.18, rv * 0.015)); }
      for (const o of [a, b]) if (!o.isStatic && o.circleRadius) o.plugin.squash = Math.min(1, Math.max(o.plugin.squash || 0, rv / 16));
    }
    if (rv > 6 && (a.label === 'ground' || b.label === 'ground') && a.label !== 'critter' && b.label !== 'critter' && frameN - (collisions.lc || 0) > 40) { collisions.lc = frameN; critterReact('cheer', a.label === 'ground' ? b : a); }
    scene.hit && scene.hit(a, b, rv);
  }
}

function startStation(id) {
  const st = STATIONS.find((s) => s.id === id); if (!st) return;
  stopStation();
  $('hub').classList.remove('active'); $('play').classList.add('active'); $('noticeBtn').hidden = true;
  $('play').style.setProperty('--accent', st.bg);
  history.replaceState(null, '', '#' + id);
  const build = (pass) => {
    sizeCanvas(); palI = 0; progress = new Set(); noticeShown = false; fx = [];
    engine = Engine.create({ enableSleeping: false });
    mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.25, damping: 0.1, render: { visible: false } } });
    mc.collisionFilter.mask = 0x0001;
    Composite.add(engine.world, mc);
    Events.on(engine, 'collisionStart', collisions);
    Events.on(mc, 'startdrag', (e) => { blip(520, 0.08, 'triangle', 0.1); if (e.body) { e.body.plugin.wow = 20; e.body.plugin.grabT = performance.now(); } scene.grab && scene.grab(e.body); });
    Events.on(mc, 'enddrag', (e) => { const b = e.body; if (!b) return; b.plugin.lifted = false;
      const v = b.velocity, sp = Math.hypot(v.x, v.y); // flick: a quick fling throws a bit harder
      if (sp > 3) { const k = Math.min(1.8, 1 + sp * 0.05); Body.setVelocity(b, { x: v.x * k, y: v.y * k }); blip(400 + sp * 20, 0.15, 'triangle', 0.08, 1.8); critterReact('wow', b); } });
    scene = st.make(api); scene.station = st;
    setTools(scene.tools || []);
    // the tool bar changes the stage height: rebuild once at the real size
    if (pass === 0 && Math.abs($('stage').getBoundingClientRect().height - H) > 2) { Events.off(engine); Engine.clear(engine); Composite.clear(engine.world, false); return build(1); }
    $('caption').textContent = scene.icons || st.icon; say(scene.intro || st.name);
    last = 0; acc = 0; raf = requestAnimationFrame(frame);
  };
  requestAnimationFrame(() => build(0));
}
function stopStation() {
  cancelAnimationFrame(raf); raf = 0;
  if (engine) { Events.off(engine); Engine.clear(engine); Composite.clear(engine.world, false); }
  engine = null; scene = null;
}
function goHome() {
  stopStation(); cam.y = 0; lasso = null; pinchOut = null;
  if (typeof isl !== 'undefined') { const back = savedView || { s: 1, x: 0, y: 0 }; view.s = back.s * 2.6; applyView(false); requestAnimationFrame(() => { Object.assign(view, back); applyView(true); }); } $('play').classList.remove('active'); $('hub').classList.add('active', 'again'); history.replaceState(null, '', location.pathname); renderHub();
  const n = Object.keys(stickers).length;
  const msg = n === 0 ? "Hi! I'm Hoot. Tap a place to play!" : n >= STATIONS.length ? 'WOW! You found every sticker! You are a real scientist!' : `You have ${n} sticker${n > 1 ? 's' : ''}! Where next?`;
  $('hubBubble').textContent = n === 0 ? '👆 🏝️' : '⭐'.repeat(n); speak(msg);
}
$('homeBtn').addEventListener('click', goHome);
let rz = 0, lastW = 0;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (scene && Math.abs(window.innerWidth - lastW) > 80) { startStation(scene.station.id); } lastW = window.innerWidth; }, 350); });
lastW = window.innerWidth;

/* ---------- notice moment + stickers ---------- */
$('noticeBtn').addEventListener('click', () => openQuiz(scene.station, scene.quiz));
function openQuiz(st, quiz) {
  const m = $('modal'); m.hidden = false; $('feedback').textContent = ''; $('sticker').hidden = true; $('modalClose').hidden = true;
  $('q').textContent = quiz.icon || '🤔'; speak(quiz.q);
  const ch = $('choices'); ch.innerHTML = '';
  if (!quiz.choices) { award(st, quiz.yes); return; }
  quiz.choices.forEach((c) => {
    const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = `<span class="pic">${c.pic}</span>`; b.setAttribute('aria-label', c.t);
    b.addEventListener('click', () => {
      if (c.right) { b.classList.add('right'); ch.querySelectorAll('button').forEach((x) => (x.disabled = true)); award(st, quiz.yes); }
      else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); boop(); $('feedback').textContent = '👀🔁'; speak(quiz.no); }
    });
    ch.appendChild(b);
  });
}
function award(st, text) {
  $('feedback').textContent = '🎉'; speak(text + ' You got a sticker!');
  const s = $('sticker'); s.textContent = st.sticker; s.hidden = false; chime(); confetti();
  stickers[st.id] = 1; store.set('stickers', stickers); $('modalClose').hidden = false; $('noticeBtn').hidden = true;
}
$('modalClose').addEventListener('click', () => { $('modal').hidden = true; goHome(); });
$('modal').addEventListener('click', (e) => { if (e.target === $('modal') && !$('modalClose').hidden) { $('modal').hidden = true; goHome(); } else if (e.target === $('modal')) $('modal').hidden = true; });

const cf = $('confetti'), cg = cf.getContext('2d'); let parts = [], cfRaf = 0;
function confetti() {
  cf.width = innerWidth; cf.height = innerHeight;
  for (let i = 0; i < 140; i++) parts.push({ x: innerWidth / 2, y: innerHeight * 0.45, vx: rand(-9, 9), vy: rand(-16, -4), c: PALETTE[i % 8], r: rand(5, 10), a: rand(0, 6), life: 120 });
  if (!cfRaf) cfStep();
}
function cfStep() {
  cg.clearRect(0, 0, cf.width, cf.height); parts = parts.filter((p) => p.life-- > 0);
  for (const p of parts) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += 0.2; cg.save(); cg.translate(p.x, p.y); cg.rotate(p.a); cg.fillStyle = p.c; cg.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cg.restore(); }
  cfRaf = parts.length ? requestAnimationFrame(cfStep) : 0; if (!cfRaf) cg.clearRect(0, 0, cf.width, cf.height);
}

/* =================================================================
   STATIONS
   ================================================================= */
function mkC(o) { const pl = o.plugin; const c = Constraint.create(o); c.plugin = Object.assign({}, c.plugin, pl); return c; }
const hold = (b, x, y, a = 0) => { Body.setPosition(b, { x, y }); Body.setVelocity(b, { x: 0, y: 0 }); Body.setAngle(b, a); Body.setAngularVelocity(b, 0); };

/* 1) Push & Pull ------------------------------------------------- */
function makePush(api) {
  ground('#8fdc7a'); walls();
  const shelfY = GT - Math.max(150, H * 0.42);
  const shelf = Bodies.rectangle(W / 2, shelfY + 12 * S, W * 2, 24 * S + 8, { isStatic: true, friction: 0.4, plugin: { fill: '#c98b52', draw: (b) => { g.fillStyle = '#c98b52'; g.fillRect(0, b.bounds.min.y, W, b.bounds.max.y - b.bounds.min.y); g.fillStyle = '#a86f3c'; g.fillRect(0, b.bounds.max.y - 6, W, 6); } } });
  const r = 46 * S + 8;
  const bb = ball(W * 0.2, shelfY - r, r, { restitution: 0.55, friction: 0.02, frictionAir: 0.006, plugin: { fill: '#ff6b6b', stripes: '#fff3', face: true } });
  Body.setMass(bb, 1);
  const rock = Bodies.polygon(W * 0.2, GT - 64 * S, 7, 66 * S + 10, { chamfer: { radius: 16 * S + 3 }, friction: 0.35, frictionStatic: 0.4, plugin: { fill: '#9aa3b2', face: true, speckle: true } });
  Body.setMass(rock, 9); add(shelf, bb, rock); addCritters(1, () => ({ x: W * 0.7, y: shelfY - 30 })); addCritters(2);
  let hands = 0, dir = 1, pushes = 0;
  function push(d, k = 1) {
    dir = d; hands = 26; const J = (15 * S + 4) * k;
    for (const b of [bb, rock]) { Body.setVelocity(b, { x: b.velocity.x + (J * d) / b.mass, y: b.velocity.y - 0.5 }); b.plugin.wow = 30; }
    blip(d > 0 ? 300 : 260, 0.25, 'sawtooth', 0.06, 2.2);
    pushes++; api.bump();
    say(pushes === 1 ? 'Whoosh! The SAME push for both. The light ball zooms! The heavy rock just scoots.' : pushes === 2 ? 'Heavy things are hard to move. Light things move easily!' : ['Push again!', 'Try pulling them back!', 'You can grab them and throw them too!'][pushes % 3]);
  }
  return {
    intro: 'Swipe to push! The light ball and the heavy rock get the same push. Who goes farther?', need: 3,
    icons: '🔴 🪨  👆↔️', tools: [],
    hint: { kind: 'drag', from: () => ({ x: W * 0.12, y: (shelfY + GT) / 2 }), to: () => ({ x: W * 0.5, y: (shelfY + GT) / 2 }) },
    swipe(dx, dy, dt) { push(Math.sign(dx) || 1, Math.max(0.5, Math.min(2.2, (Math.abs(dx) / dt) * 1.2))); },
    tap(x) { push(x > W / 2 ? -1 : 1, 0.8); },
    over() {
      emojiAt('🪶', 26 * S + 12, shelfY - 70 * S - 30, 30 * S + 12); emojiAt('🏋️', 26 * S + 12, GT - 150 * S - 20, 30 * S + 12);
      if (hands > 0) { hands--; for (const b of [bb, rock]) emojiAt(dir > 0 ? '🫸' : '🫷', b.position.x - dir * (bodyRadius(b) + 34 * S + 8), b.position.y, 54 * S + 14); }
    },
    quiz: { q: 'Same push for both. Which one moved more?', choices: [{ pic: '🔴', t: 'Light ball', right: true }, { pic: '🪨', t: 'Heavy rock' }], yes: 'Yes! Light things are easy to move. Heavy things need a much bigger push!', no: 'Hmm, look again! Which one zoomed far away?' },
  };
}

/* 2) Gravity & Falling ------------------------------------------- */
function makeGravity(api) {
  const gb = ground('#8fdc7a'); walls();
  let air = true, held = true, landed = {}, t0 = 0, t = 0, stars = Array.from({ length: 50 }, () => [Math.random(), Math.random() * 0.8, rand(1, 3)]);
  const topY = Math.max(70, H * 0.16);
  const stone = Bodies.polygon(W * 0.35, topY, 6, 34 * S + 8, { chamfer: { radius: 10 * S }, frictionAir: 0.002, restitution: 0.1, friction: 0.8, plugin: { fill: '#9aa3b2', face: true, speckle: true } });
  Body.setMass(stone, 5);
  const fw = 110 * S + 20, fh = 26 * S + 6;
  const feather = Bodies.rectangle(W * 0.65, topY, fw, fh, { chamfer: { radius: fh * 0.48 }, frictionAir: 0.1, restitution: 0, friction: 0.8, plugin: { draw: drawFeather } });
  Body.setMass(feather, 0.2); add(stone, feather); addCritters(2, (i) => ({ x: W * (i ? 0.62 : 0.38), y: GT - 30 }));
  function drawFeather(b) {
    g.save(); g.translate(b.position.x, b.position.y); g.rotate(b.angle);
    g.fillStyle = '#fff'; g.strokeStyle = '#a7b6d6'; g.lineWidth = 3 * S + 1;
    g.beginPath(); g.ellipse(0, 0, fw / 2, fh * 0.75, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#7f8fb5'; g.beginPath(); g.moveTo(-fw / 2 - 10 * S, 0); g.lineTo(fw / 2, 0); g.stroke();
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * fw * 0.12, 0); g.lineTo(i * fw * 0.12 + fw * 0.08, -fh * 0.6); g.moveTo(i * fw * 0.12, 0); g.lineTo(i * fw * 0.12 + fw * 0.08, fh * 0.6); g.stroke(); }
    g.restore();
  }
  function setAir(on) { air = on; feather.frictionAir = on ? 0.1 : 0; stone.frictionAir = on ? 0.002 : 0; }
  function reset() { held = true; landed = {}; hold(stone, W * 0.35, topY); hold(feather, W * 0.65, topY); }
  function drop() { if (!held) { reset(); setTimeout(drop, 350); return; } held = false; t0 = t; blip(700, 0.4, 'sine', 0.08, 0.4); say(air ? 'Drop! Watch them fall...' : 'No air! Drop! Watch closely...'); }
  return {
    intro: 'Which falls faster, a feather or a stone? Tap to drop them! Then press the wind button for no air.', need: 2,
    icons: '🪶 🪨  👆⬇️', tools: [{ e: '🌬️', t: 'Air', label: 'Air on or off', on: (b) => { setAir(!air); reset(); b.querySelector('.e').textContent = air ? '🌬️' : '🌙'; say(air ? 'Air is back! Air pushes up on the soft feather.' : 'Now there is NO air. Like on the Moon! Tap to drop them again.'); } }],
    hint: { kind: 'tap', from: () => ({ x: W / 2, y: H * 0.45 }) },
    tap() { drop(); }, swipe(dx, dy) { if (dy > 0) drop(); },
    update() {
      t++;
      if (held) { hold(stone, W * 0.35, topY); hold(feather, W * 0.65, topY, Math.sin(t * 0.05) * 0.1); return; }
      if (air && !landed.f) { const s = Math.sin((t - t0) * 0.06); Body.setVelocity(feather, { x: s * 1.6 * S, y: feather.velocity.y }); Body.setAngle(feather, s * 0.35); Body.setAngularVelocity(feather, 0); }
    },
    hit(a, b) {
      if (held) return; const other = a === gb ? b : b === gb ? a : null; if (!other) return;
      const k = other === stone ? 's' : other === feather ? 'f' : null; if (!k || landed[k]) return; landed[k] = t;
      if (landed.s && landed.f) {
        const d = landed.s - landed.f;
        if (Math.abs(d) < 8) { api.pop('🤝🎉'); say('They landed TOGETHER! Without air, heavy and light fall the same.'); api.bump('noair'); }
        else if (d < 0) { api.pop('🪨 1️⃣'); say(air ? 'The stone wins! The air slowed the feather down. Now try no air!' : 'Stone first.'); if (air) api.bump('air'); }
        else { api.pop('🪶 1️⃣'); }
      }
    },
    bg() {
      if (air) { drawSky('#9fdcff', '#e6f7ff'); g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const y = (i * 0.17 + 0.1) * GT, x = ((t * 1.2 + i * 230) % (W + 200)) - 100; g.beginPath(); g.arc(x, y, 16, 0.2, 4.8); g.stroke(); g.beginPath(); g.moveTo(x - 60, y + 16); g.lineTo(x, y + 16); g.stroke(); } }
      else { drawSky('#1b1f4a', '#3a3f7a'); g.fillStyle = '#fff'; for (const [x, y, r] of stars) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.05 + x * 9); g.beginPath(); g.arc(x * W, y * GT, r, 0, 7); g.fill(); } g.globalAlpha = 1; emojiAt('🌕', W - 50 * S - 20, 50 * S + 20, 56 * S + 16); }
    },
    over() {
      for (const [k, b] of [['s', stone], ['f', feather]]) if (landed[k]) { const first = !landed.s || !landed.f || landed[k] <= Math.min(landed.s, landed.f) + 7; label(first ? '1' : '2', b.position.x, b.position.y - 60 * S - 10, 44 * S + 10, first ? '#ff6b8a' : '#6b7a99'); }
      label(air ? '🌬️' : '', 0, 0, 1);
    },
    quiz: { q: 'With NO air, which one lands first?', choices: [{ pic: '🪶', t: 'Feather' }, { pic: '🪨', t: 'Stone' }, { pic: '🤝', t: 'Together!', right: true }], yes: 'Yes! Without air, heavy and light things fall together. Air slows the feather down!', no: 'Try it with no air and watch closely!' },
  };
}

/* 3) Ramps & Friction -------------------------------------------- */
const rampState = { slope: 24 };
function makeRamps(api) {
  walls();
  const SURF = [
    { k: 'ice', e: '🧊', fill: '#cdf3ff', mu: 0.02, friction: 0.001, fs: 0, line: '#9fe0f7' },
    { k: 'grass', e: '🌱', fill: '#8fdc7a', mu: 0.4, friction: 0.001, fs: 0, line: '#6fbf5b' },
    { k: 'sand', e: '🏖️', fill: '#f3cf86', mu: 0.75, friction: 0.001, fs: 0, line: '#d9ad5c' },
  ];
  const laneH = H / 3, lanes = [];
  const ang = (rampState.slope * Math.PI) / 180;
  SURF.forEach((s, i) => {
    const top = i * laneH, x0 = Math.max(54, W * 0.08);
    let drop = laneH * 0.52, run = drop / Math.tan(ang);
    if (run > W * 0.42) { run = W * 0.42; drop = run * Math.tan(ang); }
    const P0 = { x: x0, y: top + laneH * 0.84 - drop }, P1 = { x: x0 + run, y: top + laneH * 0.84 };
    const th = 18 * S + 6, len = Math.hypot(run, drop), nx = Math.sin(ang), ny = -Math.cos(ang);
    const ramp = Bodies.rectangle((P0.x + P1.x) / 2 - nx * th / 2, (P0.y + P1.y) / 2 - ny * th / 2, len + 4, th, { isStatic: true, angle: ang, friction: s.friction, frictionStatic: s.fs, plugin: { hidden: true } });
    const floor = Bodies.rectangle((P1.x - 3 + W) / 2, P1.y + th / 2, W - P1.x + 6, th, { isStatic: true, friction: s.friction, frictionStatic: s.fs, plugin: { hidden: true } });
    const bs = Math.min(46 * S + 10, laneH * 0.26), d = bs * 0.9;
    const start = { x: P0.x + Math.cos(ang) * d + nx * (bs / 2 + 12), y: P0.y + Math.sin(ang) * d + ny * (bs / 2 + 12) };
    const blk = Bodies.rectangle(start.x, start.y, bs, bs, { angle: ang, chamfer: { radius: bs * 0.2 }, friction: 0.001, frictionStatic: 0, frictionAir: 0.0, restitution: 0.1, plugin: { fill: ['#ff8fab', '#ffb86b', '#b79cff'][i], face: true } });
    ramp.friction = floor.friction = s.friction; ramp.frictionStatic = floor.frictionStatic = s.fs; add(ramp, floor, blk); lanes.push({ s, P0, P1, top, th, blk, start, ramp, floor });
  });
  let held = true, still = 0, runs = 0, medals = null, tick = 0;
  function reset() { held = true; medals = null; for (const L of lanes) { L.stuck = null; } for (const L of lanes) hold(L.blk, L.start.x, L.start.y, ang); }
  function go() {
    if (!held) { reset(); setTimeout(go, 300); return; }
    held = false; still = 0; tick = 0; const v0 = 5 * S + 3; for (const L of lanes) Body.setVelocity(L.blk, { x: Math.cos(ang) * v0, y: Math.sin(ang) * v0 }); blip(400, 0.5, 'triangle', 0.08, 2); say('Wheee! Ready, set, slide!');
  }
  function reslope(d) { rampState.slope = Math.max(12, Math.min(40, rampState.slope + d)); startStation('ramps'); }
  return {
    intro: 'Three slides: ice, grass and sand. Tap to let go! Which block slides the farthest?', need: 2,
    icons: '🧊 🌱 🏖️  👆', tools: [{ e: '🛝', t: 'Flatter', on: () => reslope(-6) }, { e: '⛰️', t: 'Steeper', on: () => reslope(6) }],
    hint: { kind: 'tap', from: () => ({ x: W * 0.6, y: H * 0.5 }) }, tap() { go(); }, swipe(dx) { if (dx > 0) go(); },
    update() {
      tick++;
      if (held) { for (const L of lanes) hold(L.blk, L.start.x, L.start.y, ang); return; }
      // Matter's friction is not Coulomb-like, so surface grip is applied by hand (kinetic + static).
      for (const L of lanes) {
        const b = L.blk, onRamp = b.position.x < L.P1.x, th = onRamp ? ang : 0, sp = b.speed;
        const touching = Query.collides(b, [L.ramp, L.floor]).length > 0;
        if (!touching) { L.stuck = null; continue; }
        const dec = L.s.mu * 0.277 * Math.cos(th);
        if (L.stuck) { Body.setPosition(b, L.stuck); Body.setVelocity(b, { x: 0, y: 0 }); Body.setAngularVelocity(b, 0); continue; }
        if (sp <= dec * 1.2 && (!onRamp || L.s.mu > Math.tan(th))) { L.stuck = { x: b.position.x, y: b.position.y }; Body.setVelocity(b, { x: 0, y: 0 }); continue; }
        const k = Math.max(0, sp - dec) / (sp || 1); Body.setVelocity(b, { x: b.velocity.x * k, y: b.velocity.y * k });
      }
      const moving = lanes.some((L) => Math.hypot(L.blk.velocity.x, L.blk.velocity.y) > 0.08);
      still = moving ? 0 : still + 1;
      if (!medals && (still > 40 || tick > 600) && tick > 40) {
        const order = [...lanes].sort((a, b) => b.blk.position.x - a.blk.position.x); medals = new Map(order.map((L, i) => [L, ['🥇', '🥈', '🥉'][i]]));
        runs++; api.bump();
        const win = order[0].s.k;
        say(win === 'ice' ? (runs === 1 ? 'Ice wins! Ice is smooth and slippery. Sand is rough and grabby!' : 'Slippery ice slides far. Grabby sand stops fast. Try a steeper hill!') : 'Look where they stopped!');
        api.pop(order[0].s.e + '🏆'); chime();
      }
    },
    bg() {
      drawSky('#bfeaff', '#effaff');
      for (const L of lanes) {
        const { s, P0, P1, th, top } = L;
        g.fillStyle = '#ffffff55'; g.fillRect(0, top + 2, W, laneH - 4);
        g.fillStyle = s.fill; g.strokeStyle = s.line; g.lineWidth = 3;
        g.beginPath(); g.moveTo(P0.x - 4, P0.y); g.lineTo(P1.x, P1.y); g.lineTo(W, P1.y); g.lineTo(W, P1.y + th); g.lineTo(P1.x, P1.y + th); g.lineTo(P0.x - 4, P0.y + th * 1.6); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#ffffff22'; g.beginPath(); g.moveTo(P0.x - 4, P0.y + th * 1.6); g.lineTo(P1.x, P1.y + th); g.lineTo(P1.x, top + laneH - 4); g.lineTo(P0.x - 4, top + laneH - 4); g.fill();
        // texture
        g.strokeStyle = shade(s.fill, -30); g.fillStyle = shade(s.fill, -35); g.lineWidth = 2;
        for (let x = P0.x; x < W; x += 16) {
          const y = x < P1.x ? P0.y + (x - P0.x) * Math.tan(ang) : P1.y;
          if (s.k === 'grass') { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x - 3, y - 7); g.moveTo(x + 4, y + 1); g.lineTo(x + 6, y - 6); g.stroke(); }
          else if (s.k === 'sand') { g.beginPath(); g.arc(x + (x % 7), y + 6, 2, 0, 7); g.fill(); }
          else if ((x / 16) % 5 < 1) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + 22, y + 5); g.stroke(); g.strokeStyle = shade(s.fill, -30); }
        }
        emojiAt(s.e, W - 34 * S - 14, top + laneH * 0.3, 40 * S + 14);
      }
    },
    over() { if (medals) for (const [L, m] of medals) emojiAt(m, L.blk.position.x, L.blk.position.y - 44 * S - 16, 34 * S + 12); },
    lost(b) { reset(); },
    quiz: { q: 'Which block slid the farthest?', choices: [{ pic: '🧊', t: 'Ice', right: true }, { pic: '🌱', t: 'Grass' }, { pic: '🏖️', t: 'Sand' }], yes: 'Yes! Ice is smooth and slippery. Rough sand grabs and slows things down. That grabbing is called friction!', no: 'Hmm! Tap Go again and look for the gold medal.' },
  };
}

/* 4) Build & Balance --------------------------------------------- */
function makeBuild(api) {
  const gb = ground('#9be07f'); walls();
  const goalY = Math.max(60, GT - Math.min(H * 0.58, 380 * S + 120));
  let shape = 'square', shake = 0, tallT = 0, done = false, wobbleSaid = 0, tick = 0, gx = W / 2;
  const u = 62 * S + 14;
  function spawn(x, y) {
    x = Math.max(u, Math.min(W - u, x)); y = Math.min(y, goalY - 30);
    const y0 = Math.max(u, Math.min(y, 90 * S + 40));
    let b;
    if (shape === 'square') b = box(x, y0, u, u, { friction: 0.9, frictionStatic: 1.2, restitution: 0 });
    else if (shape === 'plank') b = box(x, y0, u * 2.6, u * 0.5, { friction: 0.9, frictionStatic: 1.2, restitution: 0 });
    else if (shape === 'tri') b = tri(x, y0, u * 0.72, { friction: 0.9, frictionStatic: 1.2, restitution: 0 });
    else b = ball(x, y0, u * 0.45, { friction: 0.6, restitution: 0.2 });
    add(b); blip(500, 0.1, 'triangle', 0.1, 1.5); api.bump('spawn');
  }
  const blocks = () => Composite.allBodies(engine.world).filter((b) => !b.isStatic && b.label !== 'critter');
  const pick = (s, t) => ({ e: { square: '🟧', plank: '➖', tri: '🔺', ball: '⚪' }[s], t, group: 'shape', sel: s === 'square', on: () => { shape = s; spawn(W / 2 + rand(-20, 20), 60); } });
  addCritters(2, (i) => ({ x: W * (0.55 + i * 0.25), y: GT - 30 }));
  for (let i = 0; i < 3; i++) { shape = 'square'; const b = box(W * 0.25 + i * 4, GT - u / 2 - i * u, u, u, { friction: 0.9, frictionStatic: 1.2, restitution: 0 }); add(b); }
  shape = 'square';
  return {
    intro: 'Tap the sky to drop blocks. Build a tower up to the star! Pinch a block with two fingers to make it bigger or smaller. Draw a circle around blocks to make them a family.', need: 2, icons: '🧱⬆️⭐  👆',
    hint: { kind: 'tap', from: () => ({ x: W * 0.55, y: goalY + 40 }) },
    tools: [pick('square', 'Block'), pick('plank', 'Plank'), pick('tri', 'Roof'), pick('ball', 'Ball'),
      { e: '🫨', t: 'Shake', on: () => scene.shake() },
      { e: '🧹', t: 'Clear', on: () => { blocks().forEach((b) => Composite.remove(engine.world, b)); done = false; boop(); } }],
    lasso: true,
    shake() { shake = 100; gx = gb.position.x; say('Earthquake! Wide towers stay standing!'); blip(80, 1.2, 'sawtooth', 0.08); api.bump('shake'); critterReact('wow'); },
    tap(x, y, hit) { if (!hit) spawn(x, y); },
    update() {
      tick++;
      if (shake > 0) { shake--; const nx = gx + Math.sin(shake * 0.55) * 9 * S * Math.min(1, shake / 30); Body.setPosition(gb, { x: nx, y: gb.position.y }, true); if (!shake) Body.setPosition(gb, { x: gx, y: gb.position.y }); }
      const bs = blocks(); if (!bs.length) return;
      const top = Math.min(...bs.filter((b) => !(mc.body === b) && Math.hypot(b.velocity.x, b.velocity.y) < 0.25).map((b) => b.bounds.min.y), Infinity);
      if (top <= goalY + 4 && !mc.body) { tallT++; if (tallT === 70 && !done) { done = true; api.pop('⭐🎉'); chime(); confetti(); say('You reached the star! What a strong tower!'); api.bump('star'); } } else { tallT = 0; if (top > goalY + 60) done = false; }
    },
    bg() { drawSky('#c8efff', '#f2fbff'); },
    over() {
      g.setLineDash([14, 12]); g.strokeStyle = '#ffcc33'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, goalY); g.lineTo(W, goalY); g.stroke(); g.setLineDash([]);
      emojiAt('⭐', W - 40 * S - 14, goalY - 4, 48 * S + 16, Math.sin(tick * 0.05) * 0.2);
      // centre-of-mass plumb line
      const bs = blocks().filter((b) => b !== mc.body); if (bs.length < 2) return;
      let m = 0, cx = 0, cy = 0; for (const b of bs) { m += b.mass; cx += b.mass * b.position.x; cy += b.mass * b.position.y; } cx /= m; cy /= m;
      const base = bs.filter((b) => b.bounds.max.y > GT - 4); if (!base.length) return;
      let lo = Infinity, hi = -Infinity; for (const b of base) for (const v of b.vertices) if (v.y > GT - 6) { lo = Math.min(lo, v.x); hi = Math.max(hi, v.x); }
      const ok = cx >= lo && cx <= hi, col = ok ? '#2fbf71' : '#ff4f6d';
      g.fillStyle = col + '44'; roundRect(lo - 4, GT - 4, Math.max(8, hi - lo + 8), 12, 6); g.fill();
      g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, GT); g.stroke(); g.setLineDash([]);
      g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 10 * S + 5, 0, 7); g.fill(); g.stroke();
      if (!ok && tick - wobbleSaid > 500 && !mc.body) { wobbleSaid = tick; say('Uh oh, wobbly! The middle dot is not over the bottom.'); }
    },
    quiz: { q: 'Which tower stays standing?', choices: [
      { pic: '<div class="mini"><b style="width:18px;height:18px"></b></div><div class="mini" style="height:auto"><b style="width:40px;height:18px"></b></div><div class="mini" style="height:auto"><b style="width:64px;height:18px"></b></div>', t: 'Wide bottom', right: true },
      { pic: '<div class="mini" style="transform:rotate(12deg)"><b style="width:16px;height:64px"></b></div>', t: 'Thin & leaning' }],
      yes: 'Yes! A wide bottom keeps the middle balanced over it. Strong towers are wide at the base!', no: 'Hmm! Which one has its middle right over a big, wide bottom?' },
  };
}

/* 5) Levers & Seesaw --------------------------------------------- */
function makeSeesaw(api) {
  ground('#8fdc7a'); walls();
  const px = W / 2, ph = 64 * S + 20, L = Math.min(W * 0.86, 820 * S + 60), pt = 22 * S + 6, py = GT - ph;
  const pivot = Bodies.polygon(px, GT - ph / 2 + 4, 3, ph * 0.66, { isStatic: true, angle: Math.PI / 2, plugin: { fill: '#ffb86b' } });
  const plank = Bodies.rectangle(px, py - pt / 2, L, pt, { chamfer: { radius: pt * 0.4 }, friction: 1, frictionStatic: 2, plugin: { fill: '#c98b52' }, collisionFilter: { group: -9, category: 1, mask: 0xffff } });
  Body.setMass(plank, 3); Body.setInertia(plank, plank.inertia * 1.2);
  pivot.collisionFilter = { group: -9, category: 2, mask: 0xffff };
  const tie = mkC({ pointA: { x: px, y: py - pt / 2 }, bodyB: plank, pointB: { x: 0, y: 0 }, length: 0, stiffness: 1, plugin: { kind: 'pivot' } });
  add(pivot, plank, tie);
  const cloudY = Math.max(90, H * 0.24), cw = Math.min(W * 0.3, 280 * S + 40);
  const clouds = [W * 0.04 + cw / 2, W * 0.96 - cw / 2].map((x) => Bodies.rectangle(x, cloudY, cw, 22 * S + 6, { isStatic: true, friction: 1, plugin: { draw: (b) => { g.fillStyle = '#fff'; const x0 = b.position.x, y0 = b.position.y; for (const [dx, dy, r] of [[-0.32, 0, 0.2], [-0.08, -0.12, 0.26], [0.2, -0.05, 0.22], [0.38, 0.04, 0.14]]) { g.beginPath(); g.arc(x0 + dx * cw, y0 + dy * cw, r * cw * 0.7, 0, 7); g.fill(); } roundRect(x0 - cw / 2, y0 - 6, cw, 24 * S + 8, 14); g.fill(); } } }));
  add(...clouds);
  const A = [['🐘', 4, 1.25], ['🐶', 2, 0.95], ['🐱', 2, 0.92], ['🐭', 1, 0.72]];
  const animals = A.map(([e, m, sz], i) => {
    const s = (64 * S + 22) * sz, c = clouds[i % 2], x = c.position.x + (i < 2 ? -cw * 0.18 : cw * 0.18);
    const b = Bodies.rectangle(x, cloudY - s / 2 - 20, s, s * 0.86, { chamfer: { radius: s * 0.3 }, friction: 1, frictionStatic: 3, restitution: 0, plugin: { fill: '#fff7e6', emoji: e, emojiScale: 1.25, w: m } });
    Body.setMass(b, m); Body.setInertia(b, b.inertia * 3); add(b); return b;
  });
  addCritters(2, (i) => ({ x: px + (i ? 1 : -1) * L * 0.3, y: py - 40 }));
  let balT = 0, wasBalanced = true, lastKey = '', tick = 0;
  const onPlank = () => animals.filter((a) => a !== mc.body && Math.abs(a.position.x - plank.position.x) < L / 2 + 10 && a.position.y < plank.position.y && a.position.y > plank.position.y - 200 * S - 60 && a.bounds.max.y < GT - 2);
  return {
    intro: 'Drag the animals onto the seesaw. Can you make it balance?', need: 2, icons: '🐘 ⚖️ 🐭',
    hint: { kind: 'drag', from: () => animals[0].position, to: () => ({ x: px - L * 0.12, y: py - 30 }) },
    tools: [{ e: '🔄', t: 'Again', on: () => startStation('seesaw') }], pinch: false,
    update() {
      tick++;
      const on = onPlank();
      if (!on.length) Body.setAngularVelocity(plank, plank.angularVelocity * 0.8 - plank.angle * 0.04); // empty seesaw rests level; critters just ride it
      // kid-friendly tolerance: when the turning pushes on both sides are nearly equal, settle the plank level
      if (on.length >= 2) { let tq = 0, mm = 0; for (const o of on) { const t1 = o.mass * (o.position.x - plank.position.x); tq += t1; mm += Math.abs(t1); } if (mm > 1 && Math.abs(tq) / mm < 0.08) Body.setAngularVelocity(plank, plank.angularVelocity * 0.5 - plank.angle * 0.06); }
      const a = Math.abs(plank.angle), calm = Math.abs(plank.angularVelocity) < 0.004;
      if (on.length >= 2 && a < 0.035 && calm) {
        if (++balT === 70) {
          const key = on.map((o) => o.plugin.emoji + Math.round((o.position.x - px) / (L / 8))).sort().join();
          if (key !== lastKey || !wasBalanced) { lastKey = key; api.pop('⚖️😄'); chime(); api.bump(key); say(on.some((o) => o.plugin.w === 4) && on.some((o) => o.plugin.w === 1) ? 'Wow! The tiny mouse far away balances the big elephant close to the middle!' : 'Balanced! Same push on both sides.'); }
          wasBalanced = true;
        }
      } else { if (a > 0.08) wasBalanced = false; balT = 0; }
      if (tick % 900 === 450 && progress.size < 1) say('Tip: put the elephant close to the middle and the mouse far at the end.');
    },
    bg() { drawSky('#ffe9f2', '#eaf8ff'); },
    over() {
      const bal = Math.abs(plank.angle) < 0.035 && onPlank().length >= 2;
      emojiAt(bal ? '😄' : Math.abs(plank.angle) < 0.1 ? '🙂' : '😮', px, GT - ph * 0.35, ph * 0.5);
      // little arrows showing which side is heavy
      if (!bal && Math.abs(plank.angle) > 0.05) { const side = plank.angle > 0 ? 1 : -1; emojiAt('⬇️', px + side * L * 0.3, py - 120 * S - 30, 36 * S + 10); }
    },
    lost(b) { if (animals.includes(b)) { const c = clouds[animals.indexOf(b) % 2]; hold(b, c.position.x, cloudY - 80 * S - 20); } else Composite.remove(engine.world, b); },
    quiz: { q: 'The big elephant sits near the middle. Where should the little mouse sit to balance?', choices: [
      { pic: '<span style="font-size:30px">🐘🔺🐭</span>', t: 'Close to the middle' },
      { pic: '<span style="font-size:30px">🐘🔺➖➖🐭</span>', t: 'Far at the end', right: true }],
      yes: 'Yes! A little one far from the middle can balance a big one close to the middle. That is how levers work!', no: 'Try it! Put the mouse at the very end and see.' },
  };
}

/* 6) Bounce & Energy --------------------------------------------- */
function makeBounce(api) {
  const gb = ground('#a8b7d6'); walls();
  const r = 34 * S + 10, topY = Math.max(r + 30, H * 0.14);
  const kinds = [
    { e: '🟣', fill: '#b46bff', rest: 0.93, decay: 0.8, x: 0.25, k: 'springy' },
    { e: '🔵', fill: '#4fb3ff', rest: 0.6, decay: 0.85, x: 0.5, k: 'rubber' },
    { e: '🟤', fill: '#b07a52', rest: 0.02, decay: 0.997, x: 0.75, k: 'clay' },
  ];
  const balls = kinds.map((k) => { const b = ball(W * k.x, topY, r, { restitution: k.rest, friction: 0.2, frictionAir: 0.0005, plugin: { fill: k.fill, face: true, squashDecay: k.decay, kind: k } }); add(b); return b; });
  addCritters(2, (i) => ({ x: W * (i ? 0.88 : 0.12), y: GT - 30 }));
  let held = true, peaks = [], tick = 0, drops = 0;
  function reset() { held = true; peaks = []; balls.forEach((b, i) => { hold(b, W * kinds[i].x, topY); b.plugin.squash = 0; b.plugin.prevVy = 0; }); }
  function drop() { if (!held) { reset(); setTimeout(drop, 350); return; } held = false; drops++; blip(800, 0.5, 'sine', 0.08, 0.3); say(drops === 1 ? 'Drop! Watch how high each one bounces.' : 'Look at the dots. They show how high each ball got.'); setTimeout(() => { api.bump(); if (drops === 1) say('The springy ball keeps its bounce energy! Squishy clay goes splat and stops.'); }, 2800); }
  return {
    intro: 'Springy, rubber and squishy clay. Tap to drop them! You can also grab a ball and throw it.', need: 2,
    icons: '🟣 🔵 🟤  👆', tools: [], hint: { kind: 'tap', from: () => ({ x: W / 2, y: H * 0.45 }) },
    tap(x, y, hit) { if (!hit) drop(); }, swipe(dx, dy) { if (dy > 0) drop(); },
    update() {
      tick++;
      if (held) { balls.forEach((b, i) => hold(b, W * kinds[i].x, topY + Math.sin(tick * 0.06 + i) * 4)); return; }
      for (const b of balls) { const vy = b.velocity.y; if (b.plugin.prevVy < -0.3 && vy >= -0.3 && b.position.y < GT - r * 1.6) peaks.push({ x: b.position.x, y: b.position.y, c: b.plugin.fill, t: tick }); b.plugin.prevVy = vy; }
    },
    hit(a, b, rv) { const o = a === gb ? b : b === gb ? a : null; if (o && rv > 3) { const k = o.plugin.kind; if (k) blip(k.k === 'springy' ? 900 : k.k === 'rubber' ? 520 : 120, k.k === 'clay' ? 0.25 : 0.15, k.k === 'clay' ? 'square' : 'sine', 0.1, k.k === 'clay' ? 0.5 : 1.6); } },
    bg() { drawSky('#fff1d9', '#eaf8ff'); g.strokeStyle = '#2b3a5522'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { const y = GT - (GT - topY) * i / 5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } },
    over() {
      peaks = peaks.filter((p) => tick - p.t < 900);
      for (const p of peaks) { g.globalAlpha = Math.max(0.15, 1 - (tick - p.t) / 900); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 7 * S + 3, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      kinds.forEach((k, i) => emojiAt(['🦘', '🏀', '🫠'][i], W * k.x, GT + (H - GT) / 2, Math.min(H - GT - 4, 30 * S + 10)));
    },
    quiz: { q: 'Which ball bounced the highest?', choices: [{ pic: '🟣', t: 'Springy', right: true }, { pic: '🔵', t: 'Rubber' }, { pic: '🟤', t: 'Clay' }], yes: 'Yes! The springy ball keeps its energy and bounces back up. The clay uses up its energy going splat!', no: 'Drop them again and look at the dots!' },
  };
}

/* 7) Creation mode ----------------------------------------------- */
function makeCreate(api) {
  ground('#9be07f'); walls();
  let tool = 'move', sel = null, gid = 0, made = false, moon = false;
  const u = 50 * S + 14;
  const grabbable = (on) => { mc.collisionFilter.mask = on ? 0x0001 : 0; };
  function groupOf(a, b) { const gg = (a.collisionFilter.group < 0 && a.collisionFilter.group) || (b.collisionFilter.group < 0 && b.collisionFilter.group) || -(100 + ++gid); a.collisionFilter.group = gg; b.collisionFilter.group = gg; }
  function connect(kind, a, b, pa, pb) {
    let c;
    if (kind === 'join') { groupOf(a, b); c = mkC({ bodyA: a, bodyB: b, pointA: { x: pa.x - a.position.x, y: pa.y - a.position.y }, pointB: { x: pa.x - b.position.x, y: pa.y - b.position.y }, length: 0, stiffness: 0.9, damping: 0.1, plugin: { kind: 'join' } }); }
    else { const L = Math.hypot(pb.x - pa.x, pb.y - pa.y); c = mkC({ bodyA: a, bodyB: b, pointA: { x: pa.x - a.position.x, y: pa.y - a.position.y }, pointB: { x: pb.x - b.position.x, y: pb.y - b.position.y }, length: Math.max(20, L * 0.85), stiffness: 0.012, damping: 0.03, plugin: { kind: 'spring' } }); }
    add(c); blip(kind === 'join' ? 300 : 700, 0.2, 'triangle', 0.12, kind === 'join' ? 0.8 : 2);
    if (!made) { made = true; setTimeout(() => openQuiz(scene.station, { q: 'You made a machine!', yes: 'You connected things together. You are an inventor!' }), 900); }
  }
  function spawn(kind, x, y) {
    let b;
    if (kind === 'ball') b = ball(x, y, u * 0.55, { restitution: 0.5 });
    else if (kind === 'box') b = box(x, y, u, u);
    else if (kind === 'tri') b = tri(x, y, u * 0.7);
    else if (kind === 'plank') b = box(x, y, u * 3, u * 0.4, { plugin: { fill: '#c98b52', face: false } });
    else if (kind === 'wheel') b = ball(x, y, u * 0.6, { friction: 0.9, plugin: { fill: '#3d4a66', face: false, draw: drawWheel } });
    else if (kind === 'balloon') b = ball(x, y, u * 0.5, { frictionAir: 0.03, restitution: 0.3, plugin: { fill: ['#ff6b8a', '#ffd166', '#6cc7f5'][gid++ % 3], balloon: true, draw: drawBalloon } });
    if (kind === 'balloon') Body.setMass(b, 0.4);
    add(b); blip(520, 0.1, 'triangle', 0.1, 1.6); return b;
  }
  function drawWheel(b) {
    const r = b.circleRadius; g.save(); g.translate(b.position.x, b.position.y); g.rotate(b.angle);
    g.fillStyle = '#3d4a66'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#e8eef8'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, 7); g.fill();
    g.strokeStyle = '#3d4a66'; g.lineWidth = r * 0.14; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.256) * r * 0.6, Math.sin(i * 1.256) * r * 0.6); g.stroke(); }
    if (b.plugin.motor) { emojiAt('⚡', 0, 0, r * 0.7); }
    g.restore(); if (b.plugin.selected) { b.plugin.draw = null; drawBody(b); b.plugin.draw = drawWheel; }
  }
  function drawBalloon(b) {
    const r = b.circleRadius, x = b.position.x, y = b.position.y;
    g.strokeStyle = '#8a8a9a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + r * 1.1); g.quadraticCurveTo(x + Math.sin(frameN * 0.05) * 8, y + r * 1.8, x, y + r * 2.4); g.stroke();
    g.fillStyle = b.plugin.fill; g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - 6, y + r * 1.2); g.lineTo(x + 6, y + r * 1.2); g.lineTo(x, y + r * 1.05); g.fill();
    g.fillStyle = '#ffffff88'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.18, r * 0.3, -0.5, 0, 7); g.fill();
    if (b.plugin.selected) { g.strokeStyle = '#ffcc00'; g.lineWidth = 5; g.setLineDash([10, 8]); g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  // a starter car + balloon so the world isn't empty
  const cy = GT - u * 1.1, cx = W * 0.3;
  const body = box(cx, cy - u * 0.3, u * 2.4, u * 0.8, { plugin: { fill: '#ff8fab', face: true } });
  const w1 = spawn('wheel', cx - u * 0.8, cy + u * 0.25), w2 = spawn('wheel', cx + u * 0.8, cy + u * 0.25);
  add(body);
  const gg = -(100 + ++gid); [body, w1, w2].forEach((b) => (b.collisionFilter.group = gg));
  for (const w of [w1, w2]) add(mkC({ bodyA: w, bodyB: body, pointA: { x: 0, y: 0 }, pointB: { x: w.position.x - body.position.x, y: w.position.y - body.position.y }, length: 0, stiffness: 0.9, damping: 0.1, plugin: { kind: 'join' } }));
  const bl = spawn('balloon', W * 0.7, GT - u * 4), bx = box(W * 0.7, GT - u * 0.6, u * 0.9, u * 0.9); add(bx);
  add(mkC({ bodyA: bl, bodyB: bx, pointA: { x: 0, y: bl.circleRadius * 1.1 }, pointB: { x: 0, y: -u * 0.4 }, length: u * 1.6, stiffness: 0.05, damping: 0.05, plugin: { kind: 'rope' } }));
  const ramp = Bodies.rectangle(W * 0.62, GT - u * 0.5, u * 4, u * 0.35, { isStatic: true, angle: -0.2, friction: 0.8, plugin: { fill: '#c98b52' } }); add(ramp); addCritters(2, (i) => ({ x: W * (i ? 0.9 : 0.1), y: GT - 30 }));
  const TOOLS = {
    move: 'Drag things around! Pick a shape and tap to make it.',
    ball: 'Tap anywhere to make balls!', box: 'Tap to make boxes!', tri: 'Tap to make triangles!', plank: 'Tap to make planks!', wheel: 'Tap to make wheels!',
    balloon: 'Balloons float up! Tie them to things with a spring.',
    join: 'Join: tap a wheel, then tap the thing to stick it on.', spring: 'Spring: tap one thing, then another thing.',
    pin: 'Pin: tap something to nail it to the sky. It can spin!', motor: 'Motor: tap a wheel to make it spin!', erase: 'Eraser: tap things to make them go poof!',
  };
  const T = (k, e, t) => ({ e, t, group: 't', sel: k === 'move', on: () => { tool = k; if (sel) { sel.plugin.selected = false; sel = null; } grabbable(k === 'move' || ['ball', 'box', 'tri', 'plank', 'wheel', 'balloon'].includes(k)); say(TOOLS[k]); } });
  return {
    lasso: true,
    intro: 'Make anything! Pick a shape and tap. Draw a circle around things to make them a family. Pinch to make it big or small. Tap the lightning, then a wheel, to make the car go!', need: 99, icons: '🛠️ ✨',
    hint: { kind: 'tap', from: () => ({ x: W * 0.5, y: H * 0.35 }) },
    tools: [T('move', '✋', 'Move'), T('ball', '⚪', 'Ball'), T('box', '🟦', 'Box'), T('tri', '🔺', 'Triangle'), T('plank', '➖', 'Plank'), T('wheel', '🛞', 'Wheel'), T('balloon', '🎈', 'Balloon'),
      T('join', '🔩', 'Join'), T('spring', '〰️', 'Spring'), T('pin', '📌', 'Pin'), T('motor', '⚡', 'Motor'), T('erase', '💨', 'Erase'),
      { e: '🌍', t: 'Gravity', on: (b) => { moon = !moon; engine.gravity.y = moon ? 0.18 : 1; b.querySelector('.e').textContent = moon ? '🌙' : '🌍'; say(moon ? 'Moon gravity! Everything is floaty.' : 'Earth gravity. Things fall fast again.'); } },
      { e: '🧹', t: 'Clear', on: () => { for (const c of Composite.allConstraints(engine.world)) if (c !== mc.constraint) Composite.remove(engine.world, c); for (const b of Composite.allBodies(engine.world)) if (!b.isStatic || b === ramp) Composite.remove(engine.world, b); sel = null; boop(); } }],
    tap(x, y, hit) {
      if (['ball', 'box', 'tri', 'plank', 'wheel', 'balloon'].includes(tool)) { if (!hit || hit.isStatic) spawn(tool, x, Math.min(y, GT - u)); return; }
      if (!hit || hit.label === 'ground' || hit.label === 'wall') { if (sel) { sel.plugin.selected = false; sel = null; } return; }
      if (tool === 'erase') { if (hit.label !== 'ground') { for (const c of Composite.allConstraints(engine.world)) if (c.bodyA === hit || c.bodyB === hit) Composite.remove(engine.world, c); Composite.remove(engine.world, hit); blip(900, 0.2, 'sine', 0.1, 0.3); } return; }
      if (tool === 'pin') { if (hit.isStatic) return; add(mkC({ pointA: { x, y }, bodyB: hit, pointB: { x: x - hit.position.x, y: y - hit.position.y }, length: 0, stiffness: 0.9, plugin: { kind: 'pin' } })); blip(250, 0.15, 'square', 0.08); if (!made) { made = true; setTimeout(() => openQuiz(scene.station, { q: 'You made a machine!', yes: 'You pinned it so it can spin. You are an inventor!' }), 1200); } return; }
      if (tool === 'motor') { if (hit.isStatic) return; hit.plugin.motor = hit.plugin.motor ? 0 : (hit.position.x < W / 2 ? 0.18 : -0.18); blip(hit.plugin.motor ? 200 : 120, 0.3, 'sawtooth', 0.06, 2); say(hit.plugin.motor ? 'Vroom! It spins!' : 'Motor off.'); return; }
      if (tool === 'join' || tool === 'spring') {
        if (!sel) { sel = hit; sel.plugin.selected = true; sel.plugin.tapAt = { x, y }; blip(600, 0.08, 'triangle', 0.1); return; }
        if (sel === hit) { sel.plugin.selected = false; sel = null; return; }
        const a = sel; a.plugin.selected = false; sel = null;
        connect(tool, a, hit, tool === 'join' ? a.plugin.tapAt : a.plugin.tapAt, { x, y });
      }
    },
    update() {
      for (const b of Composite.allBodies(engine.world)) {
        if (!b.isStatic && b.label !== 'critter') { // areas: each zone has its own rules
          const z = b.position.x < W / 3 ? 'ice' : b.position.x > (W * 2) / 3 ? 'moon' : 'grass';
          if (b.plugin.zone !== z) { const first = !b.plugin.zone; b.plugin.zone = z;
            b.friction = z === 'ice' ? 0.002 : 0.7; b.frictionAir = z === 'moon' ? 0.02 : 0.01;
            if (!first) { ripples.push({ x: b.position.x, y: b.position.y, t: 0 }); fx.push({ e: z === 'ice' ? '❄️' : z === 'moon' ? '🌙' : '🌱', x: b.position.x, y: b.position.y - 26, vy: -1, life: 40 }); blip(z === 'ice' ? 1200 : z === 'moon' ? 300 : 600, 0.18, 'sine', 0.08, z === 'moon' ? 2 : 0.7); } }
          if (z === 'moon' && !b.plugin.balloon) Body.applyForce(b, b.position, { x: 0, y: -b.mass * engine.gravity.y * engine.gravity.scale * 0.8 });
        }
        if (b.plugin.balloon) Body.applyForce(b, b.position, { x: 0, y: -b.mass * engine.gravity.y * engine.gravity.scale * 2.6 });
        if (b.plugin.motor) Body.setAngularVelocity(b, b.plugin.motor);
      }
    },
    lost(b) { for (const c of Composite.allConstraints(engine.world)) if (c.bodyA === b || c.bodyB === b) Composite.remove(engine.world, c); Composite.remove(engine.world, b); },
    bg() { drawSky(moon ? '#20244f' : '#d6f1ff', moon ? '#4a4f8a' : '#f6fcff'); g.fillStyle = '#bfefff66'; g.fillRect(0, 0, W / 3, H); g.fillStyle = '#2a2f6acc'; g.fillRect((W * 2) / 3, 0, W / 3, H); g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(frameN * 0.03 + i)); g.beginPath(); g.arc((W * 2) / 3 + ((i * 97) % (W / 3)), (i * 53) % (H * 0.7), 1.8, 0, 7); g.fill(); } g.globalAlpha = 1; },
    under() { g.fillStyle = '#d8f6ff'; g.fillRect(0, GT, W / 3, H - GT + 400); g.fillStyle = '#ffffffaa'; for (let x = 10; x < W / 3; x += 40) g.fillRect(x, GT + 8, 22, 4); g.fillStyle = '#c9c9d9'; g.fillRect((W * 2) / 3, GT, W / 3, H - GT + 400); g.fillStyle = '#a9a9bd'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((W * 2) / 3 + 20 + i * (W / 18), GT + 18, 7, 0, 7); g.fill(); } emojiAt('❄️', W / 6, GT - 0 + (H - GT) / 2, 22 * S + 10); emojiAt('🌙', (W * 5) / 6, GT + (H - GT) / 2, 22 * S + 10); },
    over() { for (const b of Composite.allBodies(engine.world)) if (b.plugin.balloon && b.position.y < -50) { Composite.remove(engine.world, b); } },
    quiz: null,
  };
}


/* =================================================================
   CRITTERS: little island creatures with simple behaviours
   wander · hop-walk · watch the finger · flee falling things · cheer at landings · ride things · love being tapped
   ================================================================= */
const CRIT_COLORS = ['#ffb3c7', '#9fe3b5', '#ffd27a', '#a9c8ff', '#d4b5ff'];
let fx = [];
function addCritters(n, where) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = 15 * S + 7, pos = where ? where(i) : { x: W * (0.15 + 0.7 * Math.random()), y: GT - r - 2 };
    const c = Bodies.circle(pos.x, pos.y, r, { label: 'critter', friction: 0.6, frictionAir: 0.01, restitution: 0.2,
      plugin: { draw: drawCritter, trails: false, critter: { dir: Math.random() < 0.5 ? -1 : 1, t: rand(0, 120), mood: 'calm', moodT: 0, col: CRIT_COLORS[(i + palI) % 5], kind: i % 3, home: pos } } });
    Body.setMass(c, 0.25); Body.setInertia(c, Infinity); add(c); out.push(c);
  }
  return out;
}
const critters = () => (engine ? Composite.allBodies(engine.world).filter((b) => b.label === 'critter') : []);
function critterReact(kind, at) {
  const ax = at && at.position ? at.position.x : at ? at.x : W / 2;
  for (const c of critters()) {
    const k = c.plugin.critter, near = Math.abs(c.position.x - ax) < W * 0.45;
    if (!near && kind !== 'cheer') continue;
    if (kind === 'cheer' || kind === 'wow') { k.mood = 'happy'; k.moodT = 70; if (Math.abs(c.velocity.y) < 1) Body.setVelocity(c, { x: c.velocity.x * 0.3, y: -(5 + Math.random() * 2) * Math.sqrt(S + 0.3) }); if (Math.random() < 0.6) fx.push({ e: Math.random() < 0.5 ? '✨' : '💛', x: c.position.x, y: c.position.y - 20, vy: -1.2, life: 50 }); }
  }
}
function critterStep() {
  if (!engine) return; const m = ptrs.size ? [...ptrs.values()][0] : null;
  const dyn = Composite.allBodies(engine.world).filter((b) => !b.isStatic && b.label !== 'critter' && !b.plugin.hidden);
  for (const c of critters()) {
    const k = c.plugin.critter, r = c.circleRadius; k.t++; if (k.moodT > 0 && --k.moodT === 0) k.mood = 'calm';
    if (mc.body === c) { k.mood = 'held'; k.moodT = 30; continue; }
    const grounded = Math.abs(c.velocity.y) < 0.6;
    // danger: something falling toward me -> run!
    let danger = null;
    for (const b of dyn) { if (b.velocity.y > 2.2 && b.position.y < c.position.y - r && Math.abs(b.position.x - c.position.x) < bodyRadius(b) + r * 3) { danger = b; break; } }
    if (danger) { k.mood = 'scared'; k.moodT = 50; k.dir = c.position.x < danger.position.x ? -1 : 1; if (c.position.x < r * 3) k.dir = 1; if (c.position.x > W - r * 3) k.dir = -1; }
    let vx = 0;
    if (k.mood === 'scared') vx = k.dir * (3.2 * S + 1.6);
    else if (m && Math.abs(m.x - c.position.x) < W * 0.5) { k.look = m; const d = m.x - c.position.x; vx = Math.abs(d) > r * 4 ? Math.sign(d) * (1.1 * S + 0.5) : 0; k.dir = Math.sign(d) || k.dir; } // curious: comes to watch the finger
    else { k.look = null; if (k.t % 160 === 0) k.dir = Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? -1 : 1; vx = k.dir * (0.9 * S + 0.4); }
    if (c.position.x < r * 2 && vx < 0) k.dir = 1; if (c.position.x > W - r * 2 && vx > 0) k.dir = -1;
    if (grounded) {
      Body.setVelocity(c, { x: c.velocity.x * 0.7 + vx * 0.3, y: c.velocity.y });
      if (vx && k.t % (k.mood === 'scared' ? 12 : 22) === 0) Body.setVelocity(c, { x: c.velocity.x, y: -(2.2 + (k.mood === 'scared' ? 1.5 : 0)) * Math.sqrt(S + 0.3) }); // hop-walk
      if (k.mood === 'calm' && !vx && Math.random() < 0.004) Body.setVelocity(c, { x: 0, y: -4 * Math.sqrt(S + 0.3) }); // happy little jump
    }
    // riding: standing on something that moves -> wheee
    if (Math.abs(c.angularVelocity) < 1 && k.mood === 'calm' && c.speed > 4) { k.mood = 'happy'; k.moodT = 40; }
    if (c.position.y > H + 100 || c.position.y < -400) { Body.setPosition(c, { x: k.home.x, y: Math.min(k.home.y, H * 0.3) }); Body.setVelocity(c, { x: 0, y: 0 }); }
  }
  fx = fx.filter((f) => f.life-- > 0); for (const f of fx) { f.y += f.vy; f.x += Math.sin(f.life * 0.2) * 0.6; }
}
function drawCritter(c) {
  const k = c.plugin.critter, r = c.circleRadius, x = c.position.x, y = c.position.y, t = frameN + c.id * 13;
  const walk = Math.abs(c.velocity.x) > 0.3, sq = Math.min(0.25, Math.abs(c.velocity.y) * 0.04), face = c.velocity.x >= 0 ? 1 : -1;
  g.save(); g.translate(x, y);
  g.fillStyle = '#2b3a5522'; g.beginPath(); g.ellipse(0, r * 0.95, r * 0.8, r * 0.18, 0, 0, 7); g.fill();
  const sy = 1 + (c.velocity.y < -0.5 ? sq : -sq * 0.6) + Math.sin(t * 0.12) * 0.03, sx = 2 - sy;
  g.scale(sx, sy);
  // feet
  g.fillStyle = shade(k.col, -40); for (const s2 of [-1, 1]) { const ph = walk ? Math.sin(t * 0.4 + (s2 > 0 ? 3 : 0)) * r * 0.25 : 0; g.beginPath(); g.ellipse(s2 * r * 0.45 + ph, r * 0.85, r * 0.28, r * 0.17, 0, 0, 7); g.fill(); }
  // ears / antenna by kind
  g.fillStyle = k.col; g.strokeStyle = shade(k.col, -50); g.lineWidth = 2.5;
  if (k.kind === 0) { for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * r * 0.45, -r * 0.95, r * 0.22, r * 0.45, s2 * 0.3, 0, 7); g.fill(); g.stroke(); } }
  else if (k.kind === 1) { g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.3 * Math.sin(t * 0.1), -r * 1.6, r * 0.2, -r * 1.7); g.stroke(); g.fillStyle = '#ffd25e'; g.beginPath(); g.arc(r * 0.2, -r * 1.7, r * 0.18, 0, 7); g.fill(); g.fillStyle = k.col; }
  else { for (const s2 of [-1, 1]) { g.beginPath(); g.arc(s2 * r * 0.6, -r * 0.75, r * 0.28, 0, 7); g.fill(); g.stroke(); } }
  // arms up when happy / held
  if (k.mood === 'happy' || k.mood === 'held') { g.strokeStyle = shade(k.col, -40); g.lineWidth = r * 0.18; g.lineCap = 'round'; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(s2 * r * 0.8, -r * 0.1); g.lineTo(s2 * r * 1.25, -r * 0.7 + Math.sin(t * 0.5) * r * 0.15); g.stroke(); } }
  g.fillStyle = k.col; g.strokeStyle = shade(k.col, -50); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.25, r * 0.15, -0.5, 0, 7); g.fill();
  // eyes: watch the finger (or the danger), blink
  const blink = t % 190 < 6, L = k.look ? Math.atan2(k.look.y - y, k.look.x - x) : face > 0 ? 0 : Math.PI;
  for (const s2 of [-1, 1]) {
    const ex = s2 * r * 0.33 + face * r * 0.08, ey = -r * 0.12, er = r * 0.24;
    g.fillStyle = '#fff'; g.beginPath(); if (blink && k.mood !== 'scared') g.ellipse(ex, ey, er, er * 0.2, 0, 0, 7); else g.arc(ex, ey, er * (k.mood === 'scared' ? 1.25 : 1), 0, 7); g.fill();
    if (!(blink && k.mood !== 'scared')) { g.fillStyle = '#2b3a55'; g.beginPath(); g.arc(ex + Math.cos(L) * er * 0.45, ey + Math.sin(L) * er * 0.45, er * 0.55, 0, 7); g.fill(); }
  }
  g.strokeStyle = '#2b3a55'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath();
  if (k.mood === 'scared' || k.mood === 'held') { g.fillStyle = '#2b3a55'; g.ellipse(0, r * 0.38, r * 0.13, r * 0.17, 0, 0, 7); g.fill(); }
  else if (k.mood === 'happy') { g.fillStyle = '#ff6b8a'; g.arc(0, r * 0.22, r * 0.24, 0, Math.PI); g.fill(); }
  else { g.arc(0, r * 0.2, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  g.fillStyle = '#ff6b8a55'; for (const s2 of [-1, 1]) { g.beginPath(); g.arc(s2 * r * 0.62, r * 0.18, r * 0.13, 0, 7); g.fill(); }
  g.restore();
  if (k.mood === 'scared' && t % 30 < 15) emojiAt('💦', x + face * -r, y - r * 1.2, r * 0.9);
}
function drawFx() { for (const f of fx) { g.globalAlpha = Math.min(1, f.life / 20); emojiAt(f.e, f.x, f.y, 22 * S + 12); } g.globalAlpha = 1; }

/* shake the phone: wind (or the station's own shake) */
let lastShake = 0, motionAsked = false;
function askMotion() { if (motionAsked) return; motionAsked = true; try { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch {} }
window.addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity || e.acceleration; if (!a || !scene || !engine) return;
  const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0); const now = performance.now();
  if (mag > 22 && now - lastShake > 900) { lastShake = now; shakeWorld(Math.sign(a.x || 1)); }
});
function shakeWorld(dir = 1) {
  if (scene.shake) { scene.shake(); return; }
  for (const b of Composite.allBodies(engine.world)) if (!b.isStatic) Body.setVelocity(b, { x: b.velocity.x + dir * rand(3, 6) * (S + 0.3) / Math.sqrt(Math.max(0.3, b.mass)), y: b.velocity.y - rand(1, 3) });
  blip(160, 0.6, 'sawtooth', 0.05, 0.5); critterReact('wow', { x: W / 2, y: 0 });
  for (let i = 0; i < 6; i++) fx.push({ e: '🍃', x: rand(0, W), y: rand(H * 0.2, H * 0.7), vy: rand(-0.5, 0.5), life: 60 });
}


/* ---------- grouping: lasso makes a family (moves as one); a long pull splits one off; touching is not family ---------- */
function inPoly(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; }
function weld(A, B, id) {
  const rB = bodyRadius(B) * 0.6, mk = (pa, pb) => { const wa = { x: A.position.x + pa.x, y: A.position.y + pa.y }, wb = { x: B.position.x + pb.x, y: B.position.y + pb.y };
    add(mkC({ bodyA: A, bodyB: B, pointA: pa, pointB: pb, length: Math.hypot(wa.x - wb.x, wa.y - wb.y), stiffness: 0.9, damping: 0.1, plugin: { kind: 'family', fam: id } })); };
  mk({ x: 0, y: 0 }, { x: 0, y: 0 }); mk({ x: rB, y: 0 }, { x: 0, y: 0 }); mk({ x: 0, y: 0 }, { x: rB, y: 0 });
}
function makeFamily(members) {
  const id = ++famId, grp = -(500 + id);
  for (const b of members) { b.plugin.fam = id; b.collisionFilter.group = grp; }
  for (let i = 1; i < members.length; i++) weld(members[0], members[i], id);
}
function closeLasso(L) {
  if (L.length < 6) return;
  const len = L.reduce((s2, q, i) => s2 + (i ? Math.hypot(q.x - L[i - 1].x, q.y - L[i - 1].y) : 0), 0);
  const gap = Math.hypot(L[0].x - L[L.length - 1].x, L[0].y - L[L.length - 1].y);
  if (len < 160 || gap > Math.max(120, len * 0.35)) return;
  const inside = Composite.allBodies(engine.world).filter((b) => !b.isStatic && b.label !== 'critter' && !b.plugin.hidden && inPoly(b.position, L));
  if (inside.length < 2) { boop(); return; }
  // re-family: leave old families first
  for (const b of inside) unfamily(b, true);
  makeFamily(inside); chime(); critterReact('cheer');
  for (const b of inside) { b.plugin.wow = 30; fx.push({ e: '💞', x: b.position.x, y: b.position.y - 20, vy: -1, life: 50 }); }
  api.bump && api.bump('family');
}
function unfamily(b, quiet) {
  const id = b.plugin.fam; if (!id) return;
  for (const c of Composite.allConstraints(engine.world)) if (c.plugin && c.plugin.fam === id) Composite.remove(engine.world, c);
  const rest = Composite.allBodies(engine.world).filter((o) => o !== b && o.plugin.fam === id);
  b.plugin.fam = 0; b.collisionFilter.group = 0;
  for (const o of rest) { o.plugin.fam = 0; o.collisionFilter.group = 0; }
  if (rest.length >= 2) makeFamily(rest); // the others keep their pose together
  if (!quiet) { blip(900, 0.15, 'triangle', 0.1, 0.5); fx.push({ e: '✂️', x: b.position.x, y: b.position.y - 30, vy: -1, life: 45 }); }
}
let pullT = 0;
function familyStep() {
  const b = mc && mc.body; if (!b || !b.plugin.fam) { pullT = 0; return; }
  let strain = 0; for (const c of Composite.allConstraints(engine.world)) if (c.plugin && c.plugin.fam === b.plugin.fam && (c.bodyA === b || c.bodyB === b)) { const a = Constraint.pointAWorld(c), q = Constraint.pointBWorld(c); strain = Math.max(strain, Math.abs(Math.hypot(a.x - q.x, a.y - q.y) - c.length)); }
  const m = mouse.position, far = Math.hypot(m.x - b.position.x, m.y - b.position.y);
  if (far > 70 * S + 40 || strain > 30 * S + 10) { if (++pullT > 30) { unfamily(b); pullT = 0; } } else pullT = Math.max(0, pullT - 2);
}
function drawFamilies() {
  const fams = new Map(); for (const b of Composite.allBodies(engine.world)) if (b.plugin.fam) { if (!fams.has(b.plugin.fam)) fams.set(b.plugin.fam, []); fams.get(b.plugin.fam).push(b); }
  for (const [, ms] of fams) {
    g.strokeStyle = '#ff8fab99'; g.lineWidth = 5; g.setLineDash([3, 10]); g.lineCap = 'round';
    for (let i = 1; i < ms.length; i++) { g.beginPath(); g.moveTo(ms[0].position.x, ms[0].position.y); g.lineTo(ms[i].position.x, ms[i].position.y); g.stroke(); }
    g.setLineDash([]); for (const b of ms) emojiAt('💗', b.position.x, b.position.y, 14 * S + 8);
  }
  if (mc && mc.body && mc.body.plugin.fam && pullT > 4) { const b = mc.body; g.strokeStyle = '#ff4f6d'; g.lineWidth = 4; g.beginPath(); g.arc(b.position.x, b.position.y, bodyRadius(b) + 14, -Math.PI / 2, -Math.PI / 2 + (pullT / 30) * Math.PI * 2); g.stroke(); }
}

const STATIONS = [
  { id: 'push', name: 'Push & Pull', icon: '🫸', bg: '#ffe1e1', sh: '#f4b6b6', sticker: '🚀', make: makePush },
  { id: 'gravity', name: 'Drop It!', icon: '🪶', bg: '#e1f0ff', sh: '#b4d3f2', sticker: '🍎', make: makeGravity },
  { id: 'ramps', name: 'Slides', icon: '🛝', bg: '#e3fbff', sh: '#a9e3ee', sticker: '⛸️', make: makeRamps },
  { id: 'build', name: 'Build a Tower', icon: '🧱', bg: '#fff0d9', sh: '#f1cf9b', sticker: '🏰', make: makeBuild },
  { id: 'seesaw', name: 'Seesaw', icon: '🐘', bg: '#f1e8ff', sh: '#d2bff2', sticker: '⚖️', make: makeSeesaw },
  { id: 'bounce', name: 'Bounce!', icon: '🏀', bg: '#ffeedd', sh: '#f2c9a0', sticker: '🦘', make: makeBounce },
  { id: 'create', name: 'Make Anything', icon: '🛠️', bg: '#ffe6f2', sh: '#f2b8d4', sticker: '💡', make: makeCreate },
];


/* ---------- island hub: wordless zoom-in intro, pinch-zoom + pan, tap/zoom into a station ---------- */
const isl = document.querySelector('.island'), hubEl = $('hub');
const view = { s: 1, x: 0, y: 0 }; let hp = new Map(), hpinch = null, hpan = null, moved = false, entering = false;
function applyView(anim) { isl.style.transition = anim ? 'transform .55s cubic-bezier(.3,1.2,.4,1)' : 'none'; isl.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`; }
function clampView() { view.s = Math.max(1, Math.min(3, view.s)); const r = isl.getBoundingClientRect(), lim = (view.s - 1) * 0.5; const mx = r.width / view.s * lim + 40, my = r.height / view.s * lim + 120; view.x = Math.max(-mx, Math.min(mx, view.x)); view.y = Math.max(-my, Math.min(my, view.y)); }
let savedView = null, pinchRest = null;
function zoomInto(el, then) {
  entering = true; savedView = pinchRest ? { ...pinchRest } : { ...view }; pinchRest = null; const r = el.getBoundingClientRect(), ir = isl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, k = 3.2 / view.s;
  const ox = ir.left + ir.width / 2, oy = ir.top + ir.height / 2; // transform origin is centre
  view.x = view.x + (innerWidth / 2 - cx) * 1 - (cx - ox) * (k - 1); view.y = view.y + (innerHeight / 2 - cy) - (cy - oy) * (k - 1); view.s *= k;
  applyView(true); blip(500, 0.4, 'sine', 0.08, 2);
  setTimeout(() => { then(); entering = false; }, 520);
}
hubEl.addEventListener('pointerdown', (e) => { hp.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
  if (hp.size === 2) { pinchRest = { ...view }; const [a, b] = [...hp.values()]; hpinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s, x: view.x, y: view.y, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; hpan = null; }
  else if (hp.size === 1) hpan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
});
hubEl.addEventListener('pointermove', (e) => { if (!hp.has(e.pointerId)) return; hp.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (hpinch && hp.size >= 2) { const [a, b] = [...hp.values()], d = Math.hypot(a.x - b.x, a.y - b.y); view.s = hpinch.s * d / (hpinch.d || 1); view.x = hpinch.x + ((a.x + b.x) / 2 - hpinch.mx); view.y = hpinch.y + ((a.y + b.y) / 2 - hpinch.my); moved = true; clampView(); applyView(false);
    if (view.s > 2.6 && !entering) { const c = document.elementFromPoint(innerWidth / 2, innerHeight / 2); const st = c && c.closest('.st'); if (st) { hp.clear(); hpinch = null; zoomInto(st, () => startStation(st.dataset.id)); } } }
  else if (hpan) { const dx = e.clientX - hpan.x, dy = e.clientY - hpan.y; if (Math.hypot(dx, dy) > 10) moved = true; if (moved) { view.x = hpan.vx + dx; view.y = hpan.vy + dy; clampView(); applyView(false); } }
});
const hubUp = (e) => { hp.delete(e.pointerId); if (hp.size < 2) hpinch = null; if (!hp.size) { hpan = null; if (view.s < 1.05) { view.x = 0; view.y = 0; applyView(true); } } };
hubEl.addEventListener('pointerup', hubUp); hubEl.addEventListener('pointercancel', hubUp);
hubEl.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
// no page zoom anywhere: the island and the play canvas own pinch
['gesturestart', 'gesturechange'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
let lastTap = 0; document.addEventListener('touchend', (e) => { const t = Date.now(); if (t - lastTap < 300) e.preventDefault(); lastTap = t; }, { passive: false });
$('caption').closest('.cap').addEventListener('click', () => { lastSaid = ''; if (scene) say(scene.intro || ''); });

function renderHub() {
  const nav = $('stations'); nav.innerHTML = '';
  for (const st of STATIONS) {
    const b = document.createElement('button'); b.className = 'st' + (st.id === 'create' ? ' create' : '');
    b.style.setProperty('--bg', st.bg); b.style.setProperty('--sh', st.sh); b.setAttribute('aria-label', st.name);
    b.innerHTML = `<span class="ic">${st.icon}</span><span class="nm">${st.name}</span>${stickers[st.id] ? `<span class="got">${st.sticker}</span>` : ''}`;
    b.dataset.id = st.id; b.addEventListener('click', () => { audio(); blip(660, 0.08, 'triangle', 0.1); if (!entering) zoomInto(b, () => startStation(st.id)); });
    nav.appendChild(b);
  }
  const slots = $('slots'); slots.innerHTML = '';
  for (const st of STATIONS) { const s = document.createElement('div'); s.className = 'slot' + (stickers[st.id] ? ' on' : ''); s.textContent = stickers[st.id] ? st.sticker : ''; slots.appendChild(s); }
}
renderHub();
$('hubBubble').addEventListener('click', () => speak($('hubBubble').textContent));
const start = location.hash.slice(1); if (STATIONS.some((s) => s.id === start)) startStation(start);
window.__wonder = { startStation, stickers: () => stickers, engine: () => engine, get scene() { return scene; } };
})();
