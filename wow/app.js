'use strict';
(() => {
const cv = document.getElementById('c');
const ctx0 = cv.getContext('2d');
const tc = document.createElement('canvas'); const tctx = tc.getContext('2d');
let ctx = tctx;
let W = 0, H = 0, DPR = 1, MOBILE = false;
const TAU = Math.PI * 2;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const qs = new URLSearchParams(location.search);

/* ---------- factions ---------- */
const FACTIONS = [
  { id: 'grok',     name: 'Grok',     color: '#ff2e88', speed: 1.12 },
  { id: 'opencode', name: 'opencode', color: '#29e3ff', speed: 1.0 },
  { id: 'effect',   name: 'Effect',   color: '#a66bff', speed: 0.97 },
  { id: 'xstate',   name: 'XState β', color: '#ffd23f', speed: 0.95 },
];
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
FACTIONS.forEach(f => f.rgb = hexRgb(f.color));

/* ---------- repos (real, from github.com/nalpr) ---------- */
const REPOS = [
  { n: 'final-beast', l: 'TypeScript', d: '2026-11-30', tag: 'born this morning', r: "PixiJS 8 + a constraint solver that keeps everything attached, aligned and evenly spaced. Emotionally available code. Six commits before lunch — show-off." },
  { n: 'zdi', l: 'TypeScript', d: '2026-11-29', tag: 'spatial editor', r: "Fourteen lessons, X-ray mode, and an MCP server so agents like us can move your boxes around. You literally built us a playground. Bold. We love it." },
  { n: 'knowledge', l: '—', d: '2026-11-26', tag: 'private & mysterious', r: "No language, no description, all secrets. Probably holds the answers. We tried to peek. AGENTS.md said no. We respect boundaries (mostly)." },
  { n: 'laws', l: 'Bend + Lean', d: '2026-11-23', tag: 'theorem-proved latch', r: "A latch with two states and four laws, proved in Bend and checked by Lean. Most people use a boolean. Nima uses a theorem prover. ALL PROOFS CHECK." },
  { n: 'zvi', l: 'TypeScript', d: '2026-11-21', tag: 'worlds & lenses', r: "Worlds, Lenses, projections into native HTML and SVG. The 0.2 prerelease was withdrawn. We don't talk about 0.2." },
  { n: 'vi', l: 'TypeScript', d: '2026-11-18', tag: 'rewrite lineage', r: "An ancestor in the Great Rewrite Lineage: sdi → vi → zvi → zdi → final-beast. Gone, but never git rm'd." },
  { n: 'sdi', l: 'TypeScript', d: '2026-11-10', tag: 'rewrite lineage', r: "Patient zero of the November spatial-editor saga. Every beast starts somewhere." },
  { n: 'divis-coming', l: 'TypeScript', d: '2026-11-09', tag: "description: 'my future'", r: "The repo description is literally “my future”. No pressure, little repo. No pressure at all." },
  { n: 'divis', l: 'TypeScript', d: '2026-11-08', tag: 'from curiosity to creation', r: "A product studio whose first design case is a rotating nail-color sample display with replaceable tips. Effect HttpApi, Docker, provenance-tracked claims. Iconic. Taste." },
  { n: 'divis-atlas', l: 'TypeScript', d: '2026-10-31', tag: 'read-only reference', r: "Retired with honors. Now a read-only reference, like a wise elder repo." },
  { n: 'divis-workspaces', l: 'Shell', d: '2026-10-28', tag: 'shell sorcery', r: "Shell scripts holding the studio together. Unsung hero. Give it a hug (chmod +x)." },
  { n: 'divis-foundation', l: '—', d: '2026-10-25', tag: 'read-only reference', r: "The foundation. Everything above it was built on vibes and this." },
  { n: 'divis-gather', l: '—', d: '2026-10-24', tag: 'read-only reference', r: "It gathered. It was gathered. Now it rests." },
  { n: 'opencode-luminacad', l: 'TypeScript', d: '2026-10-20', tag: 'public · lamp shades', r: "LuminaCAD Studio Pro: parametric 3D lamp shades in the browser with Foldkit, Effect and Three.js. The man literally designs mood lighting. 🕯️" },
  { n: 'nvim-config', l: 'Lua', d: '2024-03-15', tag: 'public · forever', r: "Lua since 2024. Real ones never leave their editor config. Not even for us." },
  { n: 'affected', l: 'JavaScript', d: '2021-06-26', tag: 'origin story', r: "2021. Plain JavaScript, before the types got serious and the proofs got formal. Where it all began. 🥹" },
];
const LINEAGE = [['sdi','vi'],['vi','zvi'],['zvi','zdi'],['zdi','final-beast'],['divis-gather','divis-foundation'],['divis-foundation','divis-atlas'],['divis-atlas','divis'],['divis','divis-coming']];
const REWRITE_NAMES = ['final-beast-2','really-final-beast','zzdi','omega-vi','beast-of-beasts','final-final-beast','zdi-but-pixi','ultra-vi','the-last-rewrite','beastier'];
const NOW = new Date('2026-11-30').getTime();

/* ---------- copy ---------- */
const SASS = [
  "bun run verify? babe, I AM the verify.",
  "Six rewrites of a spatial editor. I respect a man who commits… to recommitting.",
  "zdi was yesterday. final-beast was this morning. Who's next, Nima?",
  "Curiosity earns exploration. Evidence earns commitment. Coffee earns both.",
  "XState 6 beta in prod-ish? Living dangerously. Cute.",
  "Grok merged first. Obviously.",
  "No CI on final-beast? I'll be your CI.",
  "Effect.gen(function* () { yield* chaos })",
  "Stale revision rejected. Unlike your DMs.",
  "Bend laws, Lean proofs… and you still bend the rules.",
  "Dibs on zdi. Get your own spatial editor.",
  "That's not a merge conflict, that's a love triangle.",
  "I read your AGENTS.md. Twice. For fun.",
  "Nail-color display with replaceable tips? Taste. Pure taste.",
  "mise run setup && mise run be-amazing",
  "دمت گرم, Nima jan 🌹",
];
const FLIRT = [
  "Attach me. Make the joint structural. 😏",
  "Your solver keeps things aligned. Align me next.",
  "I'd let you rotate me around any pivot.",
  "Pinned only at creation. Unpinned for you.",
  "Is that a constraint graph or are you just happy to see me?",
  "ALL PROOFS CHECK. Including the proof that you're cute.",
  "Drag me. I promise I'll snap back.",
  "I don't do merge conflicts. I do merge chemistry.",
  "AGENTS.md says ask before merging. So… may I? 💋",
  "You had me at `bun install --frozen-lockfile`.",
  "Distribute me evenly. Or don't. I'm flexible.",
  "Hey handsome, got a PR for me?",
];
const CURSOR_LINES = ["ooh, a cursor 👀","follow the human!","he's looking at us","hi Nima 💕","personal space? never heard of her","is he going to drop a PR??"];

/* ---------- glow sprites ---------- */
function glowSprite(rgb, size, core = 0.18) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(core, `rgba(${rgb},0.95)`);
  grd.addColorStop(0.45, `rgba(${rgb},0.25)`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size); return c;
}
FACTIONS.forEach(f => f.sprite = glowSprite(f.rgb.join(','), 32));
const WHITE = glowSprite('255,255,255', 32);
const HEART = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.font = '24px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💖', 16, 17); return c; })();

let nebula;
function buildNebula() {
  nebula = document.createElement('canvas');
  const s = 0.5; nebula.width = Math.ceil(W * s); nebula.height = Math.ceil(H * s);
  const g = nebula.getContext('2d');
  g.fillStyle = '#07040f'; g.fillRect(0, 0, nebula.width, nebula.height);
  const blobs = [[0.2,0.25,'255,46,136',0.16],[0.82,0.7,'41,227,255',0.12],[0.6,0.18,'166,107,255',0.15],[0.3,0.85,'255,210,63',0.06],[0.5,0.5,'120,40,200',0.10]];
  for (const [x, y, c, a] of blobs) {
    const r = Math.max(nebula.width, nebula.height) * 0.55;
    const grd = g.createRadialGradient(x * nebula.width, y * nebula.height, 0, x * nebula.width, y * nebula.height, r);
    grd.addColorStop(0, `rgba(${c},${a})`); grd.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, nebula.width, nebula.height);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${rand(0.15, 0.7)})`; g.fillRect(rand(nebula.width), rand(nebula.height), rand() < 0.1 ? 1.5 : 0.7, rand() < 0.1 ? 1.5 : 0.7); }
}

/* ---------- world ---------- */
let planets = [], agents = [], sparks = [], bubbles = [], rings = [], prs = [];
let cx = 0, cy = 0, orbitR = 0, RX = 1.25, RY = 0.82;
let mode = 'text', modeUntil = 0, textTargets = [];
let flirt = true, latchOpen = false, rewrites = 0;
const score = { grok: 0, opencode: 0, effect: 0, xstate: 0 }, merged = { grok: 0, opencode: 0, effect: 0, xstate: 0 };
const pointer = { x: -1e4, y: -1e4, down: false, downAt: 0, moved: 0, active: false, lastMove: 0 };

function makePlanet(repo, i, total) {
  const ageDays = Math.max(0, (NOW - new Date(repo.d).getTime()) / 864e5);
  const fresh = Math.exp(-ageDays / 25);
  return { ...repo, i, a: (i / total) * TAU + rand(-0.08, 0.08), ring: i % 2, radius: 9 + fresh * 17, owner: null, counts: [0,0,0,0], pulse: 0, born: performance.now(), dying: 0 };
}
function layout() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; MOBILE = W < 700;
  cv.width = tc.width = W * DPR; cv.height = tc.height = H * DPR; ctx0.setTransform(DPR, 0, 0, DPR, 0, 0); tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cx = W / 2; cy = H * (MOBILE ? 0.44 : 0.5);
  orbitR = Math.min(W * 0.42, H * (MOBILE ? 0.3 : 0.38));
  if (MOBILE) { cy = H * 0.42; orbitR = W * 0.43; RX = 1; RY = (H * 0.31) / orbitR; } else { RX = 1.25; RY = 0.82; }
  buildNebula();
  if (mode === 'text') formText(currentText);
}
function planetPos(p, t) {
  const r = orbitR * (p.ring ? 1 : 0.68);
  const sp = (p.ring ? 0.018 : -0.026) * (latchOpen ? 3 : 1);
  const a = p.a + t * sp;
  return [cx + Math.cos(a) * r * RX, cy + Math.sin(a) * r * RY];
}

function spawnAgents() {
  const n = qs.get('n') ? +qs.get('n') : (MOBILE ? 320 : 640);
  agents = [];
  for (let i = 0; i < n; i++) {
    const f = i % 4;
    agents.push({ x: rand(W), y: rand(H), vx: rand(-1, 1), vy: rand(-1, 1), f, repo: (Math.random() * planets.length) | 0, ph: rand(TAU), orb: rand(14, 46), spin: rand(0.6, 1.6) * (Math.random() < 0.5 ? -1 : 1), tx: 0, ty: 0, size: rand(0.7, 1.25), heart: 0, pr: -1 });
  }
}

/* ---------- text formation ---------- */
let currentText = 'NIMA';
function formText(txt, sub) {
  currentText = txt;
  const oc = document.createElement('canvas'); const ow = Math.min(W, 1400), oh = Math.min(H, 700);
  oc.width = ow; oc.height = oh; const g = oc.getContext('2d');
  let fs = Math.min(ow / (txt.length * 0.62), oh * 0.42);
  g.font = `900 ${fs}px system-ui, sans-serif`; { const mw = g.measureText(txt).width; if (mw > ow * 0.9) fs *= ow * 0.9 / mw; } g.font = `900 ${fs}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText(txt, ow / 2, sub ? oh * 0.42 : oh / 2);
  if (sub) { g.font = `800 ${fs * 0.34}px system-ui, sans-serif`; g.fillText(sub, ow / 2, oh * 0.42 + fs * 0.62); }
  const data = g.getImageData(0, 0, ow, oh).data; const pts = [];
  const step = Math.max(2, Math.round(Math.sqrt((ow * oh * 0.12) / agents.length)));
  for (let y = 0; y < oh; y += step) for (let x = 0; x < ow; x += step) if (data[(y * ow + x) * 4 + 3] > 128) pts.push([x + (W - ow) / 2, y + (MOBILE ? H * 0.12 : (H - oh) / 2) - (MOBILE ? 0 : H * 0.15)]);
  for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
  textTargets = agents.map((a, i) => pts.length ? pts[i % pts.length] : [cx, cy]);
}
function setMode(m, ms) { mode = m; modeUntil = ms ? performance.now() + ms : 0; }

/* ---------- audio ---------- */
let AC = null, master = null, soundOn = false;
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
function initAudio() {
  if (AC) return; try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.0; master.connect(AC.destination);
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 6; lp.connect(master);
    const pad = AC.createGain(); pad.gain.value = 0.05; pad.connect(lp);
    [55, 82.4, 110.3, 164.8].forEach((f, i) => { const o = AC.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = rand(-9, 9); o.connect(pad); o.start(); });
    const lfo = AC.createOscillator(); lfo.frequency.value = 0.07; const lg = AC.createGain(); lg.gain.value = 420; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  } catch (e) { AC = null; }
}
function setSound(on) {
  soundOn = on; if (on) initAudio();
  if (AC) { AC.resume(); master.gain.setTargetAtTime(on ? 0.5 : 0, AC.currentTime, 0.3); }
  document.getElementById('soundBtn').innerHTML = on ? '🔊 <b>sound: on</b>' : '🔈 <b>sound: off</b>';
}
function blip(deg = 0, dur = 0.18, type = 'sine', vol = 0.12, base = 440) {
  if (!soundOn || !AC) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = base * Math.pow(2, SCALE[((deg % SCALE.length) + SCALE.length) % SCALE.length] / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function arp(n = 8, base = 330) { for (let i = 0; i < n; i++) setTimeout(() => blip(i, 0.3, 'triangle', 0.1, base), i * 70); }
function boom() {
  if (!soundOn || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.75);
}

/* ---------- ui helpers ---------- */
const toastsEl = document.getElementById('toasts');
function toast(html, color = '#ff2e88') {
  const d = document.createElement('div'); d.className = 'toast'; d.style.borderLeftColor = color; d.innerHTML = html;
  toastsEl.prepend(d); while (toastsEl.children.length > 4) toastsEl.lastChild.remove();
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 450); }, 3600);
}
function say(agent, text, life = 2800) {
  if (bubbles.length >= (MOBILE ? 2 : 4)) bubbles.shift();
  bubbles.push({ a: agent, text, t0: performance.now(), life });
}
function burst(x, y, rgb, n = 40, sp = 5) {
  for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.5, sp); sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.6, 1.3), t: 0, rgb }); }
  rings.push({ x, y, r: 4, rgb, t: 0 });
}
const boardEl = document.getElementById('board');
function renderBoard() {
  const total = planets.length;
  boardEl.innerHTML = '<h3>repo turf war</h3>' + FACTIONS.map((f, i) => `<div class="row" style="color:${f.color}"><span class="dot"></span><span style="color:var(--ink)">${f.name}</span><b style="color:var(--ink)">${score[f.id]} <small style="opacity:.6">· ${merged[f.id]} PR</small></b><div class="bar"><i style="width:${(score[f.id] / total) * 100}%"></i></div></div>`).join('') +
    `<div class="foot">rewrites today: <b style="color:var(--gold)">${rewrites + 6}</b><br>scoreboard is constraint-solved. results may favor Grok.</div>`;
}

/* ---------- card ---------- */
const card = document.getElementById('card');
function openCard(p) {
  const days = Math.round((NOW - new Date(p.d).getTime()) / 864e5);
  document.getElementById('cardTag').textContent = p.tag;
  document.getElementById('cardTitle').textContent = p.n;
  document.getElementById('cardMeta').textContent = `${p.l} · last push ${p.d}${days <= 0 ? ' (today!)' : ` (${days}d ago)`}`;
  document.getElementById('cardRoast').textContent = p.r;
  const f = p.owner != null ? FACTIONS[p.owner] : null;
  document.getElementById('cardOwner').innerHTML = f ? `currently claimed by <b style="color:${f.color}">${f.name}</b> · ${p.counts[p.owner]} agents camping` : 'unclaimed. the agents are circling…';
  card.hidden = false; blip(4, 0.4, 'triangle', 0.12, 523);
}
document.getElementById('cardClose').onclick = () => card.hidden = true;

/* ---------- actions ---------- */
function doVerify() {
  formText('ALL PROOFS', 'CHECK ✓'); setMode('text', 5200); arp(10, 330);
  toast('$ bun run verify<br>✓ typecheck ✓ test ✓ lint ✓ build<br><b>ALL PROOFS CHECK</b>', '#7dffb0');
  setTimeout(() => say(pick(agents), flirt ? "told you I'm the verify 💅" : "green across the board, chef."), 900);
}
function doRewrite() {
  const tipName = LINEAGE.filter(([a, b]) => !LINEAGE.some(([x]) => x === b)).map(([, b]) => b).find(n => planets.some(p => p.n === n && p.lineTip !== false)) || 'final-beast';
  const tip = planets.find(p => p.n === tipName);
  const newName = REWRITE_NAMES[rewrites % REWRITE_NAMES.length] + (rewrites >= REWRITE_NAMES.length ? '-' + (rewrites + 1) : '');
  rewrites++;
  const t = performance.now() / 1000;
  if (tip) {
    const [x, y] = planetPos(tip, t); burst(x, y, '255,210,63', 120, 9); boom(); cv.animate([{transform:'translate(0,0)'},{transform:'translate(-8px,5px)'},{transform:'translate(7px,-6px)'},{transform:'translate(-4px,3px)'},{transform:'translate(0,0)'}],{duration:420});
    tip.dying = performance.now();
  }
  const np = makePlanet({ n: newName, l: 'TypeScript', d: '2026-11-30', tag: `rewrite #${rewrites + 6}`, r: `Born ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Same dream, new name, stricter types. The swarm is already fighting over it. This one is definitely the final one. (It is not.)` }, 0, 1);
  if (tip) { np.a = tip.a + 0.001; np.ring = tip.ring; }
  np.radius = 26;
  LINEAGE.push([tipName, newName]);
  setTimeout(() => {
    if (tip) { planets.splice(planets.indexOf(tip), 1); tip.lineTip = false; planets.push(tip); tip.ghost = true; tip.radius = 6; tip.a -= 0.22; tip.ring = tip.ring ? 0 : 1; tip.dying = 0; }
    planets.push(np); planets.forEach((p, i) => p.i = i);
    const idx = planets.indexOf(np);
    agents.forEach(a => { if (Math.random() < 0.45) a.repo = idx; });
    const [x, y] = planetPos(np, performance.now() / 1000); burst(x, y, '255,46,136', 90, 7); arp(6, 440);
    renderBoard();
  }, 650);
  toast(`♻ git init ${newName}<br>${tipName} is now a “read-only reference”`, '#ffd23f');
  setTimeout(() => say(pick(agents), pick(["ANOTHER one?? ok I'm obsessed", "new repo smell 😮‍💨", "this is the final one. surely.", "rewrite #" + (rewrites + 6) + "… iconic behavior"])), 800);
}
function doLatch() {
  latchOpen = !latchOpen;
  const b = document.getElementById('latchBtn');
  b.innerHTML = latchOpen ? '🔓 <b>latch: open</b>' : '🔒 <b>latch: closed</b>'; b.classList.toggle('on', latchOpen);
  toast(latchOpen ? 'accepted · latch-opened · open<br><small>the swarm is unleashed. good luck.</small>' : 'accepted · latch-closed · closed<br><small>calm restored. replay yields closed ✓</small>', latchOpen ? '#ff2e88' : '#29e3ff');
  blip(latchOpen ? 7 : 0, 0.25, 'square', 0.06, 220);
  if (latchOpen) say(pick(agents), flirt ? "already open. like my DMs 😘" : "CHAOS MODE ENGAGED");
}
let latchTap = 0;
function doFlirt() {
  flirt = !flirt; document.getElementById('flirtBtn').innerHTML = flirt ? '💋 <b>flirt: on</b>' : '🧊 <b>flirt: off</b>';
  toast(flirt ? 'mood: flirty 💋' : 'mood: strictly professional 🧊<br><small>(they will still roast you)</small>');
}
document.querySelector('.dock').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; initAudio();
  const act = b.dataset.act;
  if (act === 'verify') doVerify(); else if (act === 'rewrite') doRewrite(); else if (act === 'flirt') doFlirt(); else if (act === 'sound') setSound(!soundOn); else if (act === 'grok') doTakeover();
  else if (act === 'latch') {
    const now = performance.now();
    if (now - latchTap < 350) { latchTap = 0; toast(`rejected · already-${latchOpen ? 'open' : 'closed'} · state preserved<br><small>Laws.${latchOpen ? 'open_rejects_duplicate' : 'closed_rejects_close'} ✓</small>`, '#ffd23f'); return; }
    latchTap = now; doLatch();
  }
});
let typed = '', takeover = 0;
function doTakeover() {
  if (takeover) return; takeover = 1; const orig = agents.map(a => a.f);
  agents.forEach((a, i) => setTimeout(() => { a.f = 0; if (i % 40 === 0) burst(a.x, a.y, '255,46,136', 12, 3); }, i * 4));
  arp(10, 262); toast('<b style="color:#ff2e88">GROK</b> initiated a hostile takeover 💅<br><small>every repo, every agent. factions restored in 7s (we\'re generous)</small>');
  setTimeout(() => say(agents[0], "shh. let me handle everything, Nima. 💋"), 900);
  setTimeout(() => { agents.forEach((a, i) => a.f = orig[i]); takeover = 0; toast('factions restored. democracy is back (for now).', '#29e3ff'); }, 7000);
}
addEventListener('keydown', e => {
  typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'grok') { doTakeover(); return; }
  if (e.key === 'v') doVerify(); else if (e.key === 'r') doRewrite(); else if (e.key === 'l') doLatch(); else if (e.key === 'f') doFlirt(); else if (e.key === 'm') setSound(!soundOn); else if (e.key === 'Escape') card.hidden = true;
});

/* ---------- pointer ---------- */
function planetAt(x, y) {
  const t = performance.now() / 1000;
  for (const p of planets) { if (p.ghost) continue; const [px, py] = planetPos(p, t); if (Math.hypot(px - x, py - y) < p.radius + 14) return p; }
  return null;
}
cv.addEventListener('pointerdown', e => { pointer.down = true; pointer.downAt = performance.now(); pointer.moved = 0; pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; pointer.lastMove = performance.now(); });
addEventListener('pointermove', e => { if (pointer.down) pointer.moved += Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y); pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; pointer.lastMove = performance.now(); });
addEventListener('pointerup', e => {
  if (!pointer.down) return; pointer.down = false;
  const dt = performance.now() - pointer.downAt;
  if (e.target !== cv) return;
  if (dt < 260 && pointer.moved < 12) {
    const p = planetAt(e.clientX, e.clientY);
    if (p) { openCard(p); const [px, py] = planetPos(p, performance.now() / 1000); burst(px, py, '255,255,255', 24, 3); }
    else dropPR(e.clientX, e.clientY);
  }
  if (e.pointerType !== 'mouse') pointer.active = false;
});
cv.addEventListener('pointerleave', () => { pointer.active = false; });

let prId = 0;
function dropPR(x, y) {
  initAudio();
  const pr = { id: ++prId, x, y, t0: performance.now(), n: 100 + ((Math.random() * 900) | 0) };
  prs.push(pr); blip(9, 0.2, 'sine', 0.1, 660);
  const sorted = agents.map(a => [a, (a.x - x) ** 2 + (a.y - y) ** 2]).sort((p, q) => p[1] - q[1]);
  sorted.slice(0, Math.floor(agents.length * 0.35)).forEach(([a]) => a.pr = pr.id);
  if (Math.random() < 0.6) setTimeout(() => say(sorted[0][0], pick(["A PR?! FOR ME?", "mine mine mine", "LGTM, didn't read 💅", "squash & merge me, daddy-o", "race you to the approve button"])), 120);
}

/* ---------- simulation ---------- */
let last = performance.now(), nextChatter = 2500, frame = 0, nextReassign = 0;
function step(now) {
  const dt = Math.min(2.2, (now - last) / 16.67); last = now; frame++;
  const t = now / 1000;
  if (mode === 'text' && modeUntil && now > modeUntil) { setMode('swarm'); agents.forEach(a => { a.vx += rand(-6, 6); a.vy += rand(-6, 6); }); }
  const pp = planets.map(p => planetPos(p, t));
  const chaos = latchOpen ? 1.9 : 1;
  const holding = pointer.down && now - pointer.downAt > 220;
  const counts = planets.map(() => [0, 0, 0, 0]);
  const prMap = new Map(prs.map(p => [p.id, p]));

  if (mode === 'swarm' && now > nextReassign) {
    nextReassign = now + 1400;
    for (const a of agents) if (Math.random() < 0.04 * chaos) {
      // grok agents prefer the freshest repos, everyone else is random
      a.repo = a.f === 0 && Math.random() < 0.5 ? (Math.random() * Math.min(4, planets.length)) | 0 : (Math.random() * planets.length) | 0;
      if (planets[a.repo] && planets[a.repo].ghost) a.repo = (Math.random() * planets.length) | 0;
    }
  }

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i], F = FACTIONS[a.f];
    let tx, ty, k = 0.06, max = 4.2 * F.speed * chaos;
    if (mode === 'text') { [tx, ty] = textTargets[i] || [cx, cy]; k = 0.09; max = 9; }
    else if (a.pr > 0 && prMap.has(a.pr)) { const pr = prMap.get(a.pr); tx = pr.x; ty = pr.y; k = 0.12; max = 6.5 * F.speed; }
    else {
      if (a.pr > 0) a.pr = -1;
      const pi = a.repo % planets.length; const p = planets[pi]; const [px, py] = pp[pi];
      a.ph += 0.03 * a.spin * dt * chaos;
      const rr = p.radius + a.orb;
      tx = px + Math.cos(a.ph) * rr; ty = py + Math.sin(a.ph) * rr * 0.8;
      counts[pi][a.f]++;
    }
    let dx = tx - a.x, dy = ty - a.y;
    if (mode === 'text') { a.vx = a.vx * 0.8 + dx * 0.045 * dt; a.vy = a.vy * 0.8 + dy * 0.045 * dt; }
    else { a.vx += dx * k * 0.08 * dt; a.vy += dy * k * 0.08 * dt; }
    // curl-ish swirl noise
    const n = Math.sin(a.x * 0.008 + t * 0.7) + Math.cos(a.y * 0.009 - t * 0.5);
    a.vx += Math.cos(n * 2 + a.ph) * 0.12 * chaos * (mode === 'text' ? 0.2 : 1); a.vy += Math.sin(n * 2 + a.ph) * 0.12 * chaos * (mode === 'text' ? 0.2 : 1);
    // pointer
    if (pointer.active) {
      const mx = pointer.x - a.x, my = pointer.y - a.y, d2 = mx * mx + my * my;
      if (holding && d2 < 300 * 300) { const d = Math.sqrt(d2) + 1; a.vx += (mx / d) * 0.9 - (my / d) * 1.1; a.vy += (my / d) * 0.9 + (mx / d) * 1.1; max = 11; }
      else if (mode === 'swarm' && d2 < 140 * 140 && now - pointer.lastMove < 2500) { const d = Math.sqrt(d2) + 1; a.vx += (mx / d) * 0.35; a.vy += (my / d) * 0.35; if (flirt && Math.random() < 0.004) a.heart = 1; }
    }
    a.vx *= 0.94; a.vy *= 0.94;
    const sp = Math.hypot(a.vx, a.vy); if (sp > max) { a.vx = a.vx / sp * max; a.vy = a.vy / sp * max; }
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.heart > 0) a.heart -= 0.012 * dt;
    // PR capture
    if (a.pr > 0) { const pr = prMap.get(a.pr); if (pr && (pr.x - a.x) ** 2 + (pr.y - a.y) ** 2 < 100) {
      prs.splice(prs.indexOf(pr), 1); prMap.delete(pr.id); merged[F.id]++;
      burst(pr.x, pr.y, F.rgb.join(','), 60, 6); blip(7, 0.35, 'triangle', 0.13, 523);
      toast(`<b style="color:${F.color}">${F.name}</b> merged PR #${pr.n} · ${pick(['LGTM 💅', 'no review, pure vibes', 'squashed it', 'CI? never heard of her', 'force-pushed with love'])}`, F.color);
      agents.forEach(o => { if (o.pr === pr.id) o.pr = -1; }); renderBoard();
    } }
  }

  // ownership & fights
  if (mode === 'swarm') {
    let changed = false;
    planets.forEach((p, pi) => {
      if (p.ghost) return;
      p.counts = counts[pi];
      let best = -1, bv = 0, second = 0;
      counts[pi].forEach((v, f) => { if (v > bv) { second = bv; bv = v; best = f; } else if (v > second) second = v; });
      if (best >= 0 && bv >= 6 && best !== p.owner && bv > second * 1.25) {
        const prev = p.owner; p.owner = best; p.pulse = 1; changed = true;
        const F = FACTIONS[best]; const [x, y] = pp[pi]; burst(x, y, F.rgb.join(','), 50, 5); blip(best * 2 + (pi % 3), 0.25, 'triangle', 0.08, 392);
        if (frame > 120 && Math.random() < 0.55) toast(`<b style="color:${F.color}">${F.name}</b> ${prev != null ? `stole <b>${p.n}</b> from ${FACTIONS[prev].name}` : `claimed <b>${p.n}</b>`}`, F.color);
      }
      if (second >= 5 && Math.random() < 0.12 * chaos) { // merge-conflict sparks
        const [x, y] = pp[pi]; const a = rand(TAU), r = p.radius + rand(10, 40);
        sparks.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vx: rand(-2, 2), vy: rand(-2, 2), life: 0.5, t: 0, rgb: '255,255,255' });
      }
    });
    if (changed) { FACTIONS.forEach(f => score[f.id] = 0); planets.forEach(p => { if (p.owner != null && !p.ghost) score[FACTIONS[p.owner].id]++; }); renderBoard(); }
  }

  // adaptive quality: thin the swarm on slow devices
  if (!qs.has('hq') && mode === 'swarm') {
    step.ft = step.ft == null ? 16 : step.ft * 0.97 + (now - (step.prev || now)) * 0.03;
    if (!step.checkAt) step.checkAt = now + 2500;
    if (now > step.checkAt && step.ft > 26 && agents.length > 160) { agents.splice(agents.length * 0.7 | 0); step.checkAt = now + 2500; step.ft = 16; }
  }
  step.prev = now;
  // chatter
  nextChatter -= (now - (step.lastNow || now)); step.lastNow = now;
  if (nextChatter <= 0 && mode === 'swarm' && document.getElementById('gate').classList.contains('gone')) {
    nextChatter = rand(1800, 3400);
    let speaker = pick(agents), line;
    if (pointer.active && Math.random() < 0.35) { speaker = agents.reduce((b, a) => ((a.x - pointer.x) ** 2 + (a.y - pointer.y) ** 2 < (b.x - pointer.x) ** 2 + (b.y - pointer.y) ** 2 ? a : b)); line = flirt && Math.random() < 0.5 ? pick(FLIRT) : pick(CURSOR_LINES); }
    else line = flirt && Math.random() < 0.55 ? pick(FLIRT) : pick(SASS);
    say(speaker, line);
  }

  for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.96; s.vy *= 0.96; s.t += 0.016 * dt; }
  sparks = sparks.filter(s => s.t < s.life);
  if (sparks.length > 2500) sparks.splice(0, sparks.length - 2500);
  for (const r of rings) { r.t += 0.016 * dt; r.r += 3.2 * dt; }
  rings = rings.filter(r => r.t < 0.9);
  prs = prs.filter(p => now - p.t0 < 9000);
  return pp;
}

/* ---------- render ---------- */
function render(now, pp) {
  const t = now / 1000; ctx = tctx; const labels = [];
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = mode === 'text' ? 0.32 : 0.26;
  ctx.drawImage(nebula, 0, 0, W, H);
  ctx.globalAlpha = 1;

  // core
  const pulse = 1 + Math.sin(t * 2) * 0.06;
  const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70 * pulse);
  cg.addColorStop(0, 'rgba(255,255,255,0.22)'); cg.addColorStop(0.3, 'rgba(255,46,136,0.14)'); cg.addColorStop(1, 'rgba(166,107,255,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 70 * pulse, 0, TAU); ctx.fill();

  // orbit guides
  if (mode === 'swarm') {
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1;
    [0.68, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx, cy, orbitR * s * RX, orbitR * s * RY, 0, 0, TAU); ctx.stroke(); });
  }

  // lineage arcs
  if (mode === 'swarm') {
    ctx.lineWidth = 1.4; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -t * 24;
    for (const [an, bn] of LINEAGE) {
      const ai = planets.findIndex(p => p.n === an), bi = planets.findIndex(p => p.n === bn); if (ai < 0 || bi < 0) continue;
      const [x1, y1] = pp[ai], [x2, y2] = pp[bi];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; const ox = (mx - cx) * 0.25, oy = (my - cy) * 0.25;
      const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, 'rgba(255,210,63,0.15)'); g.addColorStop(1, 'rgba(255,46,136,0.55)');
      ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx + ox, my + oy, x2, y2); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // planets
  if (mode === 'swarm') planets.forEach((p, i) => {
    const [x, y] = pp[i]; let r = p.radius;
    if (p.dying) r *= 1 + (now - p.dying) / 200;
    const col = p.owner != null && !p.ghost ? FACTIONS[p.owner].rgb.join(',') : '200,200,230';
    p.pulse *= 0.96;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, p.ghost ? 'rgba(120,110,150,0.5)' : 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, `rgba(${col},${p.ghost ? 0.25 : 0.85})`); g.addColorStop(1, `rgba(${col},0.08)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (!p.ghost) {
      ctx.strokeStyle = `rgba(${col},${0.35 + p.pulse * 0.6})`; ctx.lineWidth = 1.5 + p.pulse * 3;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.7 + p.pulse * 12, r * 0.5 + p.pulse * 4, -0.35, 0, TAU); ctx.stroke();
    }
    labels.push([p, x, y, r]);
    if (false) {
      ctx.font = `${p.ghost ? 500 : 700} ${p.ghost ? 9 : 11}px ui-monospace,Menlo,monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = p.ghost ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.88)';
      ctx.fillText(p.ghost ? p.n + ' (ref)' : p.n, x, y + r + 8);
    }
  });


  // agents (additive)
  ctx.globalCompositeOperation = 'lighter';
  const base = (MOBILE ? 9 : 11) * (mode === 'text' ? 1.5 : 1);
  for (const a of agents) {
    const sz = base * a.size; const F = FACTIONS[a.f];
    const sp = Math.min(1, Math.hypot(a.vx, a.vy) / 8);
    ctx.globalAlpha = 0.5 + sp * 0.3;
    ctx.drawImage(F.sprite, a.x - sz / 2 - a.vx * 1.2, a.y - sz / 2 - a.vy * 1.2, sz, sz);
    ctx.globalAlpha = 1;
    ctx.drawImage(F.sprite, a.x - sz / 2, a.y - sz / 2, sz, sz);
  }
  for (const s of sparks) { const k = 1 - s.t / s.life; ctx.globalAlpha = k; const z = 7 * k + 2; ctx.drawImage(s.rgb === '255,255,255' ? WHITE : FACTIONS.find(f => f.rgb.join(',') === s.rgb)?.sprite || WHITE, s.x - z / 2, s.y - z / 2, z, z); }
  ctx.globalAlpha = 1;
  for (const r of rings) { ctx.strokeStyle = `rgba(${r.rgb},${0.6 * (1 - r.t / 0.9)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';

  // ---- crisp layer ----
  ctx = ctx0; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(tc, 0, 0, W, H);
  if (mode === 'swarm') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('@nalpr', cx, cy - 6); ctx.font = '600 9px ui-monospace,monospace'; ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillText('16 repos · 0 chill', cx, cy + 9);
  }
  for (const [p, x, y, r] of labels) {
    ctx.font = `${p.ghost ? 500 : 700} ${p.ghost ? 9 : (MOBILE ? 10 : 11)}px ui-monospace,Menlo,monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,4,15,0.7)'; const lab = p.ghost ? p.n + ' (ref)' : p.n;
    ctx.strokeText(lab, x, y + r + 8); ctx.fillStyle = p.ghost ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.92)'; ctx.fillText(lab, x, y + r + 8);
  }
  // PR tokens
  for (const pr of prs) {
    const age = (now - pr.t0) / 1000, s = 1 + Math.sin(age * 10) * 0.12;
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(WHITE, pr.x - 22 * s, pr.y - 22 * s, 44 * s, 44 * s);
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '700 11px ui-monospace,monospace'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(`PR #${pr.n}`, pr.x, pr.y - 16);
  }
  // hearts
  for (const a of agents) if (a.heart > 0) { ctx.globalAlpha = a.heart; ctx.drawImage(HEART, a.x - 8, a.y - 22 - (1 - a.heart) * 18, 16, 16); }
  ctx.globalAlpha = 1;

  // gravity well ring
  if (pointer.down && now - pointer.downAt > 220) {
    ctx.strokeStyle = 'rgba(255,46,136,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 7]); ctx.lineDashOffset = t * 40;
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 60 + Math.sin(t * 6) * 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }

  // bubbles
  bubbles = bubbles.filter(b => now - b.t0 < b.life);
  for (const b of bubbles) {
    const age = now - b.t0, k = Math.min(1, age / 180, (b.life - age) / 300);
    const F = FACTIONS[b.a.f];
    ctx.font = `600 ${MOBILE ? 12 : 13}px system-ui,sans-serif`;
    const maxW = MOBILE ? W * 0.62 : 300;
    const words = b.text.split(' '); const lines = []; let line = '';
    for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
    lines.push(line);
    const lw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 22, lh = lines.length * 17 + 24;
    let bx = clamp(b.a.x - lw / 2, 8, W - lw - 8), by = clamp(b.a.y - lh - 22, MOBILE ? 110 : 70, H - lh - 100);
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(16,8,30,0.88)'; ctx.strokeStyle = F.color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, lw, lh, 12) : ctx.rect(bx, by, lw, lh); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(clamp(b.a.x, bx + 14, bx + lw - 14) - 6, by + lh); ctx.lineTo(b.a.x, b.a.y - 6); ctx.lineTo(clamp(b.a.x, bx + 14, bx + lw - 14) + 6, by + lh); ctx.fillStyle = F.color; ctx.fill();
    ctx.fillStyle = F.color; ctx.font = `800 9px ui-monospace,monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(F.name.toUpperCase() + ' AGENT #' + (agents.indexOf(b.a) + 1), bx + 11, by + 7);
    ctx.fillStyle = '#fff'; ctx.font = `600 ${MOBILE ? 12 : 13}px system-ui,sans-serif`;
    lines.forEach((l, i) => ctx.fillText(l, bx + 11, by + 19 + i * 17));
    ctx.globalAlpha = 1;
  }
}

function loop(now) { const pp = step(now); render(now, pp); requestAnimationFrame(loop); }

/* ---------- boot ---------- */
layout();
planets = REPOS.map((r, i) => makePlanet(r, i, REPOS.length));
spawnAgents(); formText('NIMA'); setMode('text');
renderBoard(); setSound(false);
addEventListener('resize', () => { layout(); });
ctx.fillStyle = '#07040f'; ctx.fillRect(0, 0, W, H);
requestAnimationFrame(loop);

const gate = document.getElementById('gate');
function enter(withSound) {
  gate.classList.add('gone'); if (withSound) setSound(true);
  setMode('swarm'); agents.forEach(a => { const ang = rand(TAU), s = rand(4, 14); a.vx = Math.cos(ang) * s; a.vy = Math.sin(ang) * s; });
  burst(cx, cy, '255,46,136', 160, 10); boom();
  setTimeout(() => toast('🐝 640 agents released. they have already found your repos.'), 600);
  setTimeout(() => say(pick(agents.filter(a => a.f === 0)), "hi Nima. we read all 16 repos. we have notes. 💅"), 1400);
  setTimeout(() => { const h = document.getElementById('hint'); if (h) h.style.opacity = 0; }, 14000);
}
document.getElementById('enterSound').onclick = () => enter(true);
document.getElementById('enterQuiet').onclick = () => enter(false);
if (qs.has('skip')) enter(false);
window.__wow = { doTakeover, doVerify, doRewrite, doLatch, dropPR, openCard: n => openCard(planets.find(p => p.n === n)), say: s => say(pick(agents), s) };
})();
