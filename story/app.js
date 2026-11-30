"use strict";
(() => {
const $ = s => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
// ---------- data ----------
const CATS = [
  {k:"who",  icon:"🙂", c:"#ff8fa3", items:[["cat","🐱"],["robot","🤖"],["dragon","🐲"],["girl","👧"],["boy","👦"],["bird","🐦"]]},
  {k:"where",icon:"🗺️", c:"#6cc5ff", items:[["ocean","🌊"],["mountain","⛰️"],["city","🏙️"],["forest","🌲"],["space","🪐"],["factory","🏭"]]},
  {k:"what", icon:"🎁", c:"#ffc94d", items:[["ball","⚽"],["key","🔑"],["kite","🪁"],["cake","🎂"],["lantern","🏮"]]},
  {k:"feel", icon:"💗", c:"#b08cff", items:[["happy","😊"],["brave","💪"],["curious","🤔"],["sleepy","😴"]]},
];
const EMO = {}; CATS.forEach(c=>c.items.forEach(([k,e])=>EMO[k]=e));
const NAMES = {cat:["Mimi","Tofu","Biscuit"],robot:["Beep","Bolt","Zippy"],dragon:["Puff","Mango","Sparky"],girl:["Lila","Rosa","Nia"],boy:["Sam","Leo","Kai"],bird:["Pip","Tweety","Sunny"]};
const PLACE = {
  ocean:{at:"by the big blue ocean",sound:"The waves went swish, swish.",friends:["fish","crab"]},
  mountain:{at:"on a tall, tall mountain",sound:"The wind went whoosh!",friends:["goat","rabbit"]},
  city:{at:"in the busy city",sound:"The cars went beep, beep!",friends:["pigeon","dog"]},
  forest:{at:"in the green forest",sound:"The leaves went rustle, rustle.",friends:["rabbit","owl"]},
  space:{at:"far up in space",sound:"The stars went twinkle, twinkle.",friends:["alien","alien"]},
  factory:{at:"in the machine factory",sound:"The gears went clink, clank!",friends:["mouse","robo"]},
};
const FRIEND = {fish:"a little fish",crab:"a red crab",goat:"a fluffy goat",rabbit:"a little rabbit",pigeon:"a friendly pigeon",dog:"a puppy",owl:"a wise owl",alien:"a tiny green alien",mouse:"a wind-up mouse",robo:"a helper robot"};
const THING = {
  ball:{a:"a bouncy ball",prob:["The ball rolled far away!","Boing! The ball bounced too high!"],fix:"they played catch. Bounce, bounce, bounce!"},
  key:{a:"a shiny golden key",prob:["What door does it open?","It was a magic key!"],fix:"they found a tiny door. Click! Inside was a garden of light."},
  kite:{a:"a bright red kite",prob:["But there was no wind!","The kite wanted to fly!"],fix:"they ran and ran, and the kite flew up, up, up!"},
  cake:{a:"a big yummy cake",prob:["It was too big to eat alone!","Who should share it?"],fix:"they shared the cake. Yum, yum, yum!"},
  lantern:{a:"a little glowing lantern",prob:["It was getting dark!","The light went flicker, flicker."],fix:"the lantern glowed, and the dark was warm and bright."},
};
const FEEL = {
  happy:{line:["{N} felt so happy and did a little dance.","{N} smiled a big, big smile."],end:["Everyone laughed and danced. What a happy day!","And they were happy all day long."]},
  brave:{line:["{N} stood tall and said, \"I can do it!\"","{N} was a little scared, but very brave."],end:["{N} felt proud. \"I can do hard things!\"","Brave {N} gave everyone a big hug."]},
  curious:{line:["{N} wondered, \"What is that?\"","{N} looked very closely. Hmm!"],end:["{N} wondered what tomorrow would bring.","There were so many more things to find!"]},
  sleepy:{line:["{N} gave a big yawn. Yaaawn!","{N} rubbed sleepy eyes."],end:["Then {N} curled up and fell fast asleep. Good night!","The moon came out. Sleep tight, {N}."]},
};
// ---------- rng ----------
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const cap=s=>s[0].toUpperCase()+s.slice(1);
function makeStory(p,seed){
  const r=rng(seed), N=pick(r,NAMES[p.who]), P=PLACE[p.where], T=THING[p.what], F=FEEL[p.feel];
  const friend=pick(r,P.friends), sky=pick(r,["day","morning","sunset"]);
  const f=s=>s.replace(/\{N\}/g,N);
  const s1=pick(r,[`Once upon a time, ${N} the ${p.who} lived ${P.at}.`,`This is ${N}, a little ${p.who} ${P.at}.`,`One sunny day, ${N} the ${p.who} went out ${P.at}.`])+" "+P.sound;
  const s2=pick(r,[`Look! ${N} found ${T.a}!`,`What is this? It's ${T.a}!`])+" "+pick(r,T.prob);
  const s3=f(pick(r,F.line))+" Then "+FRIEND[friend]+" came to help, and "+T.fix;
  const s4=f(pick(r,F.end))+" The End.";
  return {p,seed,N,friend,sky,texts:[s1,s2,s3,s4]};
}
// ---------- audio ----------
let AC=null;
function ac(){ if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}} if(AC&&AC.state==="suspended")AC.resume(); return AC;}
function tone(f,d=.15,type="sine",v=.12,when=0,f2){const a=ac();if(!a)return;const t=a.currentTime+when,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.05)}
const sfx={
  pop(){tone(500,.12,"sine",.15,0,900);tone(900,.1,"triangle",.08,.08)},
  boop(){tone(300,.15,"sine",.1,0,200)},
  ding(){[784,988,1175,1568].forEach((f,i)=>tone(f,.4,"triangle",.1,i*.09))},
  whir(){for(let i=0;i<14;i++)tone(140+i*25,.18,"square",.025,i*.12,200+i*30);tone(200,1.7,"sawtooth",.02,0,800)},
  yawn(){tone(420,1,"sine",.08,0,160)},
  hello(){tone(523,.15,"triangle",.1);tone(659,.2,"triangle",.1,.16)},
  page(){tone(660,.1,"sine",.06,0,990)},
};
const SCALES={happy:[523,587,659,784,880],brave:[392,494,587,784,988],curious:[523,622,698,784,932],sleepy:[392,440,494,587,659]};
function melody(feel,scene){const sc=SCALES[feel],r=rng(scene*99+feel.length);const slow=feel==="sleepy"?.42:.26;for(let i=0;i<6;i++)tone(sc[Math.floor(r()*sc.length)]*(scene===3&&i===5?.5:1),slow*1.6,"triangle",.07,.3+i*slow)}
// ---------- svg helpers ----------
const sk="#f6c9a0";
function face(feel,y,dx=12,cx=0){
  let e;
  if(feel==="sleepy") e=`<path d="M${cx-dx-5} ${y} q5 4 10 0 M${cx+dx-5} ${y} q5 4 10 0" stroke="#2b2b2b" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  else e=`<circle cx="${cx-dx}" cy="${y}" r="${feel==="curious"?6.5:5}" fill="#2b2b2b"/><circle cx="${cx+dx}" cy="${y}" r="5" fill="#2b2b2b"/><circle cx="${cx-dx+2}" cy="${y-2}" r="1.8" fill="#fff"/><circle cx="${cx+dx+2}" cy="${y-2}" r="1.8" fill="#fff"/>`;
  const m={happy:`<path d="M${cx-9} ${y+11} q9 10 18 0" stroke="#2b2b2b" stroke-width="3" fill="#ff7a8a"/>`,brave:`<path d="M${cx-8} ${y+12} q8 6 16 0" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,curious:`<circle cx="${cx}" cy="${y+13}" r="4" fill="#2b2b2b"/>`,sleepy:`<path d="M${cx-5} ${y+12} q5 4 10 0" stroke="#2b2b2b" stroke-width="3" fill="none"/>`}[feel];
  return e+m+`<circle cx="${cx-dx-8}" cy="${y+8}" r="5" fill="#ff9fb0" opacity=".6"/><circle cx="${cx+dx+8}" cy="${y+8}" r="5" fill="#ff9fb0" opacity=".6"/>`;
}
const CHAR={
  cat:f=>`<path d="M30 -40 q40 -10 30 -60" stroke="#f4a259" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cy="-42" rx="36" ry="32" fill="#f4a259"/><ellipse cy="-34" rx="20" ry="18" fill="#ffe0bd"/><polygon points="-30,-118 -26,-150 -6,-128" fill="#f4a259"/><polygon points="30,-118 26,-150 6,-128" fill="#f4a259"/><circle cy="-104" r="34" fill="#f4a259"/><polygon points="-4,-96 4,-96 0,-91" fill="#ff7a8a"/><path d="M-14 -92 l-20 -3 M-14 -89 l-20 4 M14 -92 l20 -3 M14 -89 l20 4" stroke="#7a4a20" stroke-width="1.5"/>${face(f,-108)}`,
  robot:f=>`<rect x="-26" y="-22" width="16" height="22" rx="4" fill="#7d8fa1"/><rect x="10" y="-22" width="16" height="22" rx="4" fill="#7d8fa1"/><rect x="-38" y="-88" width="76" height="68" rx="14" fill="#a9c0d4"/><circle cx="-14" cy="-60" r="6" fill="#ff6f91" class="glow"/><circle cx="4" cy="-60" r="6" fill="#ffd34d"/><circle cx="22" cy="-60" r="6" fill="#7ddc6f" class="glow"/><line y1="-150" y2="-170" stroke="#7d8fa1" stroke-width="4"/><circle cy="-172" r="7" fill="#ff6f91" class="glow"/><rect x="-34" y="-150" width="68" height="58" rx="16" fill="#c9dbe9"/><rect x="-26" y="-140" width="52" height="38" rx="10" fill="#eaf6ff"/>${face(f,-127,11)}`,
  dragon:f=>`<path d="M-30 -60 q-60 -50 -40 -80 q20 20 30 40z" fill="#b28cf0"/><path d="M30 -40 q50 0 50 30 q-20 -10 -40 0z" fill="#5fbf6f"/><ellipse cy="-46" rx="40" ry="36" fill="#6fcf7f"/><ellipse cy="-38" rx="24" ry="24" fill="#d9f7c0"/><polygon points="-14,-140 -8,-160 -2,-138" fill="#ffd34d"/><polygon points="14,-140 8,-160 2,-138" fill="#ffd34d"/><circle cy="-108" r="34" fill="#6fcf7f"/><ellipse cy="-92" rx="16" ry="10" fill="#8fe09b"/>${face(f,-114)}`,
  girl:f=>`<rect x="-14" y="-30" width="9" height="30" fill="${sk}"/><rect x="5" y="-30" width="9" height="30" fill="${sk}"/><polygon points="0,-96 -36,-26 36,-26" fill="#ff8fb8"/><line x1="-14" y1="-80" x2="-36" y2="-56" stroke="${sk}" stroke-width="8" stroke-linecap="round"/><line x1="14" y1="-80" x2="36" y2="-56" stroke="${sk}" stroke-width="8" stroke-linecap="round"/><circle cx="-32" cy="-120" r="13" fill="#7a4a2a"/><circle cx="32" cy="-120" r="13" fill="#7a4a2a"/><circle cy="-118" r="30" fill="${sk}"/><path d="M-30 -122 q30 -40 60 0 q-10 -14 -30 -14 q-20 0 -30 14z" fill="#7a4a2a"/>${face(f,-116,11)}`,
  boy:f=>`<rect x="-15" y="-34" width="11" height="34" fill="#4a6fa5"/><rect x="4" y="-34" width="11" height="34" fill="#4a6fa5"/><rect x="-26" y="-90" width="52" height="60" rx="14" fill="#5ec2f0"/><line x1="-22" y1="-80" x2="-38" y2="-52" stroke="${sk}" stroke-width="8" stroke-linecap="round"/><line x1="22" y1="-80" x2="38" y2="-52" stroke="${sk}" stroke-width="8" stroke-linecap="round"/><circle cy="-118" r="30" fill="${sk}"/><path d="M-31 -122 q2 -32 31 -32 q30 0 31 30 q-14 -14 -30 -12 q-18 -4 -32 14z" fill="#3b2a20"/>${face(f,-114,11)}`,
  bird:f=>`<line x1="-10" y1="-14" x2="-12" y2="0" stroke="#f08a2c" stroke-width="4"/><line x1="10" y1="-14" x2="12" y2="0" stroke="#f08a2c" stroke-width="4"/><circle cy="-60" r="48" fill="#ffd34d"/><ellipse cx="-36" cy="-54" rx="18" ry="26" fill="#ffb52e" class="sway"/><ellipse cy="-40" rx="26" ry="20" fill="#fff1b8"/><path d="M-6 -114 q6 -18 12 0" fill="#ffb52e"/><polygon points="-8,-62 8,-62 0,-50" fill="#f08a2c"/>${face(f,-74,14)}`,
};
const FRIENDS={
  fish:`<g class="bobS"><polygon points="30,-60 56,-78 56,-42" fill="#ff9f43"/><ellipse cy="-60" rx="36" ry="24" fill="#ffb86b"/><circle cx="-16" cy="-64" r="5" fill="#222"/></g>`,
  crab:`<g><ellipse cy="-30" rx="40" ry="24" fill="#ff6b6b"/><circle cx="-46" cy="-56" r="14" fill="#ff6b6b"/><circle cx="46" cy="-56" r="14" fill="#ff6b6b"/><circle cx="-10" cy="-50" r="5" fill="#222"/><circle cx="10" cy="-50" r="5" fill="#222"/><path d="M-10 -26 q10 8 20 0" stroke="#222" stroke-width="3" fill="none"/></g>`,
  goat:`<g><rect x="-26" y="-30" width="8" height="30" fill="#ccc"/><rect x="18" y="-30" width="8" height="30" fill="#ccc"/><ellipse cy="-46" rx="40" ry="26" fill="#fff"/><circle cx="-38" cy="-80" r="20" fill="#fff"/><path d="M-46 -98 q-10 -16 4 -18 M-30 -98 q10 -16 -4 -18" stroke="#b0a080" stroke-width="5" fill="none"/><circle cx="-42" cy="-82" r="3" fill="#222"/></g>`,
  rabbit:`<g><ellipse cx="-12" cy="-104" rx="8" ry="26" fill="#fff"/><ellipse cx="12" cy="-104" rx="8" ry="26" fill="#fff"/><ellipse cy="-36" rx="30" ry="32" fill="#fff"/><circle cy="-76" r="22" fill="#fff"/><circle cx="-8" cy="-78" r="3.5" fill="#222"/><circle cx="8" cy="-78" r="3.5" fill="#222"/><circle cy="-70" r="3" fill="#ff8fa3"/></g>`,
  pigeon:`<g><ellipse cy="-40" rx="34" ry="28" fill="#a7b3c4"/><circle cx="-26" cy="-70" r="18" fill="#8f9bb0"/><polygon points="-44,-70 -56,-66 -44,-62" fill="#f0a040"/><circle cx="-30" cy="-74" r="3.5" fill="#222"/></g>`,
  dog:`<g><ellipse cy="-36" rx="38" ry="26" fill="#d9a066"/><circle cx="-34" cy="-70" r="24" fill="#d9a066"/><ellipse cx="-52" cy="-66" rx="9" ry="18" fill="#8a5a2a"/><circle cx="-40" cy="-74" r="3.5" fill="#222"/><circle cx="-54" cy="-66" r="4" fill="#222"/><path d="M36 -46 q20 -20 10 -30" stroke="#d9a066" stroke-width="8" fill="none" class="sway"/></g>`,
  owl:`<g><ellipse cy="-50" rx="34" ry="44" fill="#a67c52"/><ellipse cy="-36" rx="22" ry="26" fill="#e8d3b0"/><circle cx="-14" cy="-72" r="12" fill="#fff"/><circle cx="14" cy="-72" r="12" fill="#fff"/><circle cx="-14" cy="-72" r="5" fill="#222"/><circle cx="14" cy="-72" r="5" fill="#222"/><polygon points="-5,-62 5,-62 0,-54" fill="#f0a040"/></g>`,
  alien:`<g><ellipse cy="-36" rx="30" ry="34" fill="#8ee67a"/><line x1="0" y1="-70" x2="0" y2="-96" stroke="#8ee67a" stroke-width="4"/><circle cy="-98" r="7" fill="#ffd34d" class="glow"/><circle cy="-44" r="14" fill="#fff"/><circle cy="-44" r="7" fill="#222"/><path d="M-10 -20 q10 8 20 0" stroke="#222" stroke-width="3" fill="none"/></g>`,
  mouse:`<g><ellipse cy="-28" rx="34" ry="24" fill="#b8b8c8"/><circle cx="-24" cy="-56" r="14" fill="#b8b8c8"/><circle cx="2" cy="-56" r="14" fill="#b8b8c8"/><circle cx="-34" cy="-34" r="3.5" fill="#222"/><rect x="26" y="-56" width="8" height="20" fill="#ffc94d" class="spin"/></g>`,
  robo:`<g><rect x="-30" y="-70" width="60" height="70" rx="12" fill="#ffc94d"/><rect x="-22" y="-60" width="44" height="26" rx="8" fill="#fff6d0"/><circle cx="-9" cy="-47" r="4.5" fill="#222"/><circle cx="9" cy="-47" r="4.5" fill="#222"/><circle cy="-80" r="8" fill="#ff6f91" class="glow"/></g>`,
};
const THINGSVG={
  ball:`<circle r="28" fill="#ff6f91"/><path d="M-28 0 h56 M0 -28 q20 28 0 56" stroke="#fff" stroke-width="6" fill="none"/>`,
  key:`<circle cx="-22" r="16" fill="none" stroke="#ffc94d" stroke-width="9"/><rect x="-8" y="-5" width="46" height="10" rx="4" fill="#ffc94d"/><rect x="26" y="4" width="7" height="13" fill="#ffc94d"/><rect x="14" y="4" width="7" height="10" fill="#ffc94d"/>`,
  kite:`<polygon points="0,-42 30,0 0,42 -30,0" fill="#ff5e5e"/><path d="M0 -42 V42 M-30 0 H30" stroke="#fff" stroke-width="3"/><path d="M0 42 q12 20 -6 36 q-14 16 4 34" stroke="#555" stroke-width="2" fill="none"/><polygon points="-6,58 6,58 0,66" fill="#ffc94d"/><polygon points="-6,86 6,86 0,94" fill="#6cc5ff"/>`,
  cake:`<rect x="-40" y="-10" width="80" height="40" rx="8" fill="#f7a8c4"/><rect x="-40" y="-14" width="80" height="12" rx="6" fill="#fff"/><rect x="-30" y="-40" width="60" height="28" rx="8" fill="#ffd8e6"/><rect x="-3" y="-62" width="6" height="22" fill="#6cc5ff"/><ellipse cy="-68" rx="5" ry="8" fill="#ffb52e" class="glow"/><circle cx="-24" cy="10" r="4" fill="#ff6f91"/><circle cx="0" cy="14" r="4" fill="#7ddc6f"/><circle cx="24" cy="10" r="4" fill="#ffc94d"/>`,
  lantern:`<circle r="60" fill="#ffe27a" opacity=".35" class="glow"/><path d="M-14 -44 q14 -16 28 0" stroke="#8a5a2a" stroke-width="4" fill="none"/><rect x="-24" y="-40" width="48" height="10" rx="3" fill="#c0392b"/><ellipse rx="28" ry="32" fill="#ff7043"/><rect x="-24" y="30" width="48" height="10" rx="3" fill="#c0392b"/><ellipse rx="14" ry="20" fill="#ffe27a" class="glow"/>`,
};
function stars(n,r,h=450){let s="";for(let i=0;i<n;i++)s+=`<circle cx="${Math.floor(r()*800)}" cy="${Math.floor(r()*h)}" r="${1+r()*2.5}" fill="#fff" class="twinkle" style="animation-delay:${(r()*2).toFixed(2)}s"/>`;return s}
const SKY={day:["#8fd3ff","#d8f1ff"],morning:["#ffd6a5","#fff3d6"],sunset:["#ff9a8b","#ffd3a5"],night:["#1c2350","#3b3f87"]};
function bg(place,sky,r){
  const [a,b]=SKY[place==="space"?"night":sky];
  let s=`<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="450" fill="url(#sky)"/>`;
  const sun=place==="space"?"":`<g class="bobS"><circle cx="680" cy="80" r="40" fill="${sky==="sunset"?"#ff7a59":"#ffd34d"}"/><circle cx="680" cy="80" r="56" fill="#ffd34d" opacity=".25" class="glow"/></g>`;
  const cloud=y=>`<g class="drift" style="animation-delay:-${Math.floor(r()*30)}s"><ellipse cx="0" cy="${y}" rx="50" ry="18" fill="#fff" opacity=".9"/><ellipse cx="30" cy="${y-12}" rx="30" ry="18" fill="#fff" opacity=".9"/></g>`;
  if(place==="ocean") s+=sun+cloud(70)+cloud(130)+`<rect y="250" width="800" height="200" fill="#3aa0e0"/><g class="waveA"><path d="M-60 260 q30 -16 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 v20 h-960z" fill="#6cc5ff"/></g><g class="waveA" style="animation-delay:-2s"><path d="M-60 310 q30 -14 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 v14 h-960z" fill="#9adcff" opacity=".7"/></g><path d="M0 370 q400 -40 800 0 v80 h-800z" fill="#ffe2a8"/><g class="bobS"><polygon points="140,240 200,240 190,256 150,256" fill="#c0392b"/><polygon points="170,200 170,238 196,238" fill="#fff"/></g>`;
  if(place==="mountain") s+=sun+cloud(90)+`<polygon points="-50,380 180,110 400,380" fill="#8a9bb8"/><polygon points="180,110 215,150 195,145 180,160 160,148 148,150" fill="#fff"/><polygon points="250,380 520,70 800,380" fill="#7183a6"/><polygon points="520,70 560,118 535,110 518,126 495,112 480,116" fill="#fff"/><polygon points="560,380 760,180 900,380" fill="#94a7c4"/><path d="M0 360 q400 -40 800 0 v90 h-800z" fill="#7ccf6a"/>`;
  if(place==="city"){s+=sun+cloud(60);const cols=["#f4a6a6","#a6c8f4","#f4d6a6","#c6a6f4","#a6f4c8"];let x=0;while(x<800){const w=70+Math.floor(r()*50),h=120+Math.floor(r()*170);s+=`<rect x="${x}" y="${380-h}" width="${w-6}" height="${h}" rx="6" fill="${pick(r,cols)}"/>`;for(let yy=380-h+14;yy<360;yy+=28)for(let xx=x+10;xx<x+w-20;xx+=22)s+=`<rect x="${xx}" y="${yy}" width="12" height="14" rx="2" fill="#fff6c8" ${r()<.3?'class="twinkle"':''}/>`;x+=w}s+=`<rect y="370" width="800" height="80" fill="#6b6f7a"/><path d="M0 410 H800" stroke="#fff" stroke-width="6" stroke-dasharray="40 30"/><g class="drift" style="animation-duration:12s"><rect x="0" y="384" width="80" height="26" rx="10" fill="#ff6f91"/><circle cx="18" cy="412" r="9" fill="#333"/><circle cx="62" cy="412" r="9" fill="#333"/></g>`}
  if(place==="forest"){s+=sun+cloud(70)+`<path d="M0 350 q400 -40 800 0 v100 h-800z" fill="#6cc25c"/>`;for(let i=0;i<9;i++){const x=i*95+Math.floor(r()*30),h=1+r()*.4;s+=`<g class="sway" style="animation-delay:-${(r()*3).toFixed(1)}s" transform="translate(${x} 360) scale(${h.toFixed(2)})"><rect x="-8" y="-60" width="16" height="60" fill="#8a5a2a"/>${r()<.5?`<circle cy="-90" r="42" fill="#3f9f4f"/><circle cx="-24" cy="-70" r="28" fill="#4fb85f"/><circle cx="24" cy="-72" r="28" fill="#4fb85f"/>`:`<polygon points="0,-170 -46,-50 46,-50" fill="#2f8f5f"/><polygon points="0,-200 -34,-110 34,-110" fill="#3fa96f"/>`}</g>`}}
  if(place==="space") s+=stars(70,r)+`<g class="spinR" style="transform-origin:620px 110px;transform-box:view-box"><circle cx="620" cy="110" r="46" fill="#ff9f7a"/><ellipse cx="620" cy="110" rx="80" ry="16" fill="none" stroke="#ffd34d" stroke-width="6"/></g><circle cx="120" cy="80" r="20" fill="#b08cff"/><ellipse cx="400" cy="470" rx="560" ry="120" fill="#b8b8c8"/><ellipse cx="200" cy="400" rx="30" ry="10" fill="#9a9aae"/><ellipse cx="560" cy="420" rx="40" ry="12" fill="#9a9aae"/><g class="drift" style="animation-duration:18s"><polygon points="0,180 40,170 40,190" fill="#fff"/><rect x="-30" y="176" width="30" height="8" fill="#ff6f91"/></g>`;
  if(place==="factory"){s=`<rect width="800" height="450" fill="#f2dcc8"/>`+[[120,120,70,"#c99a6a"],[260,80,44,"#b07a4a"],[640,130,80,"#c99a6a"],[520,60,40,"#d9b080"]].map(([x,y,R,c],i)=>`<g class="${i%2?'spinR':'spin'}"><circle cx="${x}" cy="${y}" r="${R}" fill="${c}" stroke="${c}" stroke-width="18" stroke-dasharray="14 12"/><circle cx="${x}" cy="${y}" r="${R*.35}" fill="#f2dcc8"/></g>`).join("")+`<path d="M0 230 H300 V200 H800" stroke="#7fa3c0" stroke-width="18" fill="none"/><circle cx="300" cy="215" r="14" fill="#5f83a0"/><g class="rise"><circle cx="740" cy="190" r="16" fill="#fff" opacity=".8"/></g><rect y="360" width="800" height="90" fill="#8a7a9a"/><rect y="350" width="800" height="22" fill="#555"/><path d="M0 361 H800" stroke="#ffc94d" stroke-width="6" stroke-dasharray="20 20" class="waveA"/>`}
  return s;
}
const night=r=>`<rect width="800" height="450" fill="#101850" opacity=".6" class="fadeIn"/><g class="fadeIn">${stars(30,r,250)}<circle cx="660" cy="80" r="34" fill="#fff6c8"/><circle cx="676" cy="70" r="30" fill="#2a3070" opacity=".9"/></g>`;
const G=(x,y,inner,cls="",sc=1)=>`<g transform="translate(${x} ${y}) scale(${sc})"><g class="${cls}">${inner}</g></g>`;
function sparkles(r,cx,cy,n=6,col="#fff36b"){let s="";for(let i=0;i<n;i++){const x=cx+(r()-.5)*220,y=cy+(r()-.5)*160;s+=`<polygon transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" points="0,-12 3,-3 12,0 3,3 0,12 -3,3 -12,0 -3,-3" fill="${col}" class="twinkle" style="animation-delay:${(r()*2).toFixed(2)}s"/>`}return s}
function confetti(r){let s="";const c=["#ff6f91","#ffc94d","#6cc5ff","#7ddc6f","#b08cff"];for(let i=0;i<40;i++)s+=`<g class="fall" style="animation-delay:-${(r()*3).toFixed(2)}s;animation-duration:${(2.5+r()*2).toFixed(1)}s"><rect x="${Math.floor(r()*800)}" y="0" width="10" height="16" rx="3" fill="${pick(r,c)}" transform="rotate(${Math.floor(r()*90)})"/></g>`;return s}
const hearts=(r,x,y)=>Array.from({length:4},(_,i)=>`<g class="rise" style="animation-delay:${i*.7}s"><path transform="translate(${x+(r()-.5)*80} ${y})" d="M0 8 C-14 -4 -8 -16 0 -8 C8 -16 14 -4 0 8z" fill="#ff6f91"/></g>`).join("");
const bubble=(x,y,t)=>`<g class="pop" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="30" fill="#fff"/><circle cx="${x-24}" cy="${y+30}" r="8" fill="#fff"/><text x="${x}" y="${y+14}" font-size="40" text-anchor="middle" font-weight="bold" fill="#6b4ce6">${t}</text></g>`;
function sceneSVG(st,i){
  const {p,friend,sky}=st, r=rng(st.seed*7+i), ground=p.where==="factory"?355:p.where==="space"?400:395;
  const feel=(i===3&&p.feel==="sleepy")?"sleepy":(i===0&&p.feel==="sleepy")?"happy":p.feel;
  const ch=CHAR[p.who](feel);
  let s=bg(p.where,sky,r);
  if(i===0){s+=G(330,ground,`<g class="enterL"><g class="bob">${ch}</g></g>`,"",1.25)+sparkles(r,400,120,4);}
  if(i===1){s+=G(250,ground,`<g class="bobS">${ch}</g>`,"",1.2)+bubble(320,170,"!")+G(540,ground-60,THINGSVG[p.what],"pop",1.4)+G(540,ground-60,`<g class="bob">${sparkles(r,0,-20,6)}</g>`);}
  if(i===2){
    const act={ball:"bounce",kite:"flyK",key:"bob",cake:"bobS",lantern:"bobS"}[p.what];
    const ty={ball:ground-30,kite:150,key:ground-150,cake:ground-30,lantern:ground-170}[p.what];
    if(p.what==="key")s+=`<g class="pop"><rect x="370" y="${ground-120}" width="60" height="120" rx="30" fill="#8a5a2a"/><circle cx="415" cy="${ground-60}" r="5" fill="#ffc94d"/><rect x="370" y="${ground-120}" width="60" height="120" rx="30" fill="#fff36b" opacity=".4" class="glow"/></g>`;
    s+=G(230,ground,`<g class="${p.feel==="brave"?"hop":"bob"}">${ch}</g>`,"",1.15)+G(600,ground,`<g class="enterR"><g class="bob">${FRIENDS[friend]}</g></g>`,"",1.1)+G(p.what==="key"?470:410,ty,THINGSVG[p.what],act,1.2);
    if(p.feel==="happy")s+=hearts(r,230,ground-190);
    if(p.feel==="curious")s+=bubble(300,ground-230,"?");
    if(p.feel==="sleepy")s+=`<text x="270" y="${ground-200}" font-size="36" fill="#fff" class="zz">z</text>`;
    if(p.feel==="brave")s+=sparkles(r,230,ground-150,5,"#ffd34d");
  }
  if(i===3){
    if(p.feel==="sleepy"||p.where==="space")s+=night(r);
    s+=G(330,ground,`<g class="${p.feel==="sleepy"?"bobS":"hop"}">${ch}</g>`,"",1.2)+G(500,ground,`<g class="${p.feel==="sleepy"?"bobS":"hop"}" style="animation-delay:.3s">${FRIENDS[friend]}</g>`,"",1.05)+G(420,ground-30,THINGSVG[p.what],"bobS",.9);
    if(p.feel==="sleepy")s+=[0,.8,1.6].map(d=>`<text x="370" y="${ground-170}" font-size="40" fill="#fff" class="zz" style="animation-delay:${d}s">z</text>`).join("");
    else if(p.feel==="happy")s+=confetti(r)+hearts(r,400,ground-200);
    else if(p.feel==="brave")s+=`<path d="M120 ${ground} A280 280 0 0 1 680 ${ground}" stroke="#ff6f91" stroke-width="14" fill="none" opacity=".7" class="fadeIn"/><path d="M140 ${ground} A260 260 0 0 1 660 ${ground}" stroke="#ffc94d" stroke-width="14" fill="none" opacity=".7" class="fadeIn"/><path d="M160 ${ground} A240 240 0 0 1 640 ${ground}" stroke="#6cc5ff" stroke-width="14" fill="none" opacity=".7" class="fadeIn"/>`+G(330,ground-230,`<polygon points="0,-24 7,-7 24,-7 10,4 15,22 0,11 -15,22 -10,4 -24,-7 -7,-7" fill="#ffd34d"/>`,"pop",1.4);
    else s+=sparkles(r,400,160,12)+bubble(260,ground-240,"✨");
  }
  return s;
}
// ---------- state ----------
const picks={who:null,where:null,what:null,feel:null};
let curCat=0;
const machine=$("#machine");
const LS="storyMachine.v1";
const loadShelf=()=>{try{return JSON.parse(localStorage.getItem(LS))||[]}catch(e){return[]}};
const saveShelf=a=>{try{localStorage.setItem(LS,JSON.stringify(a.slice(0,30)))}catch(e){}};
const prefs=(()=>{try{return JSON.parse(localStorage.getItem(LS+".prefs"))||{}}catch(e){return{}}})();
const savePrefs=()=>{try{localStorage.setItem(LS+".prefs",JSON.stringify(prefs))}catch(e){}};
// ---------- machine ----------
function drawMachine(){
  const slots=CATS.map((c,i)=>{const x=92+i*62,v=picks[c.k];return `<g class="slot" data-i="${i}"><rect x="${x}" y="176" width="54" height="54" rx="14" fill="${v?"#fff":"#ffffff66"}" stroke="${c.c}" stroke-width="${curCat===i&&!v?6:4}" ${curCat===i&&!v?'class="glow"':''}/><text x="${x+27}" y="213" font-size="${v?32:24}" text-anchor="middle" opacity="${v?1:.45}">${v?EMO[v]:c.icon}</text></g>`}).join("");
  machine.innerHTML=`
  <g id="mAll">
  <g class="spinR" id="g1"><circle cx="58" cy="210" r="34" fill="#ffc94d" stroke="#ffc94d" stroke-width="12" stroke-dasharray="10 9"/><circle cx="58" cy="210" r="12" fill="#ffe9b8"/></g>
  <g class="spin" id="g2"><circle cx="366" cy="120" r="28" fill="#ff8fa3" stroke="#ff8fa3" stroke-width="12" stroke-dasharray="10 9"/><circle cx="366" cy="120" r="10" fill="#ffe9b8"/></g>
  <rect x="150" y="6" width="34" height="40" rx="6" fill="#b08cff"/><g id="puffs"></g>
  <path d="M170 60 L190 28 H250 L270 60z" fill="#6cc5ff" stroke="#3d93c9" stroke-width="4"/>
  <g id="armR"><path d="M362 190 q40 -10 40 -50" stroke="#5aa9dc" stroke-width="14" fill="none" stroke-linecap="round"/><circle cx="402" cy="134" r="16" fill="#ffe0bd"/></g>
  <rect x="60" y="56" width="300" height="200" rx="40" fill="#8fd3ff" stroke="#3d93c9" stroke-width="5"/>
  <rect x="80" y="70" width="260" height="96" rx="30" fill="#eaf8ff"/>
  <g id="eyes"></g><g id="mouth"></g>
  <circle cx="118" cy="132" r="9" fill="#ff9fb0" opacity=".6"/><circle cx="302" cy="132" r="9" fill="#ff9fb0" opacity=".6"/>
  ${slots}
  <rect x="120" y="250" width="40" height="34" rx="8" fill="#3d93c9"/><rect x="260" y="250" width="40" height="34" rx="8" fill="#3d93c9"/>
  <circle cx="110" cy="250" r="8" fill="#7ddc6f" class="glow"/><circle cx="310" cy="250" r="8" fill="#ff6f91" class="glow" style="animation-delay:.5s"/>
  </g>`;
  setFace(mood);
  machine.querySelectorAll(".slot").forEach(g=>g.addEventListener("pointerdown",e=>{e.stopPropagation();const i=+g.dataset.i;if(picks[CATS[i].k]){picks[CATS[i].k]=null;sfx.boop();}setCat(i)}));
}
let mood="sleep";
function setFace(m){mood=m;const E=$("#eyes"),M=$("#mouth");if(!E)return;
  if(m==="sleep"){E.innerHTML=`<path d="M150 110 q16 10 32 0 M238 110 q16 10 32 0" stroke="#2b2b2b" stroke-width="5" fill="none" stroke-linecap="round"/>`;M.innerHTML=`<ellipse cx="210" cy="140" rx="8" ry="5" fill="#2b2b2b"/>`;}
  else if(m==="yawn"){E.innerHTML=`<path d="M150 106 q16 -6 32 0 M238 106 q16 -6 32 0" stroke="#2b2b2b" stroke-width="5" fill="none" stroke-linecap="round"/>`;M.innerHTML=`<ellipse cx="210" cy="140" rx="22" ry="22" fill="#7a2f3a"/><ellipse cx="210" cy="152" rx="12" ry="7" fill="#ff7a8a"/>`;}
  else if(m==="whir"){E.innerHTML=`<g class="spinF"><circle cx="166" cy="108" r="14" fill="none" stroke="#2b2b2b" stroke-width="5" stroke-dasharray="12 6"/></g><g class="spinF"><circle cx="254" cy="108" r="14" fill="none" stroke="#2b2b2b" stroke-width="5" stroke-dasharray="12 6"/></g>`;M.innerHTML=`<ellipse cx="210" cy="142" rx="14" ry="10" fill="#7a2f3a"/>`;}
  else {E.innerHTML=`<circle cx="166" cy="108" r="14" fill="#2b2b2b"/><circle cx="254" cy="108" r="14" fill="#2b2b2b"/><circle cx="171" cy="102" r="5" fill="#fff"/><circle cx="259" cy="102" r="5" fill="#fff"/>`;M.innerHTML=m==="yum"?`<ellipse cx="210" cy="140" rx="20" ry="14" fill="#7a2f3a"/><ellipse cx="210" cy="146" rx="10" ry="5" fill="#ff7a8a"/>`:`<path d="M186 132 q24 26 48 0" stroke="#2b2b2b" stroke-width="5" fill="#ff7a8a" stroke-linejoin="round"/>`;}
}
function animEl(el,kf,o){if(el&&el.animate)return el.animate(kf,o)}
function wave(times=3){animEl($("#armR"),[{transform:"rotate(0)"},{transform:"rotate(-22deg)"},{transform:"rotate(8deg)"},{transform:"rotate(0)"}],{duration:500,iterations:times,transformOrigin:"362px 190px"});const a=$("#armR");if(a){a.style.transformBox="view-box";a.style.transformOrigin="362px 190px"}}
function puff(){const P=$("#puffs");if(!P)return;const c=document.createElementNS(NS,"circle");c.setAttribute("cx",167);c.setAttribute("cy",6);c.setAttribute("r",10);c.setAttribute("fill","#fff");P.appendChild(c);animEl(c,[{transform:"translate(0,0) scale(.6)",opacity:1},{transform:"translate(-30px,-60px) scale(2)",opacity:0}],{duration:1200,easing:"ease-out"}).onfinish=()=>c.remove()}
function chomp(){setFace("yum");sfx.pop();animEl($("#mAll"),[{transform:"scale(1)"},{transform:"scale(1.06,.94)"},{transform:"scale(.97,1.04)"},{transform:"scale(1)"}],{duration:420});puff();setTimeout(()=>mood==="yum"&&setFace("awake"),450)}
// ---------- trays ----------
function setCat(i){curCat=i;renderTray();drawMachine()}
function renderTray(){
  $("#tabs").innerHTML=CATS.map((c,i)=>`<button class="tab ${i===curCat?"cur":""} ${picks[c.k]?"done":""}" style="--c:${c.c}" data-i="${i}" aria-label="${c.k}">${c.icon}</button>`).join("");
  $("#tabs").querySelectorAll(".tab").forEach(b=>b.onclick=()=>{sfx.boop();setCat(+b.dataset.i)});
  const c=CATS[curCat];
  $("#chips").innerHTML=c.items.map(([k,e])=>`<div class="chip ${picks[c.k]===k?"on":""}" style="--c:${c.c}" data-k="${k}" role="button" aria-label="${k}">${e}</div>`).join("");
  $("#chips").querySelectorAll(".chip").forEach(el=>el.addEventListener("pointerdown",startDrag));
  const all=CATS.every(c=>picks[c.k]);$("#goBtn").classList.toggle("ready",all);
}
function feed(cat,k,fromX,fromY){
  const i=CATS.findIndex(c=>c.k===cat),slot=machine.querySelectorAll(".slot rect")[i],R=slot.getBoundingClientRect();
  const g=document.createElement("div");g.className="ghost";g.textContent=EMO[k];g.style.left=fromX+"px";g.style.top=fromY+"px";document.body.appendChild(g);
  requestAnimationFrame(()=>{g.classList.add("fly");g.style.left=(R.left+R.width/2)+"px";g.style.top=(R.top+R.height/2)+"px";g.style.transform="scale(.45) rotate(360deg)";});
  setTimeout(()=>{g.remove();picks[cat]=k;chomp();const next=CATS.findIndex(c=>!picks[c.k]);curCat=next<0?i:next;renderTray();drawMachine();if(next<0)setTimeout(run,700)},460);
}
let drag=null;
function startDrag(e){
  e.preventDefault();ac();const el=e.currentTarget,k=el.dataset.k,cat=CATS[curCat].k;
  const g=document.createElement("div");g.className="ghost";g.textContent=EMO[k];g.style.left=e.clientX+"px";g.style.top=e.clientY+"px";document.body.appendChild(g);
  el.style.opacity=.3;sfx.boop();hideHand();
  drag={el,k,cat,g,x0:e.clientX,y0:e.clientY,pts:[[e.clientX,e.clientY,performance.now()]],id:e.pointerId};
  window.addEventListener("pointermove",moveDrag);window.addEventListener("pointerup",endDrag);window.addEventListener("pointercancel",endDrag);
}
function moveDrag(e){if(!drag||e.pointerId!==drag.id)return;drag.g.style.left=e.clientX+"px";drag.g.style.top=e.clientY+"px";drag.pts.push([e.clientX,e.clientY,performance.now()]);if(drag.pts.length>6)drag.pts.shift();
  const R=machine.getBoundingClientRect(),over=e.clientX>R.left&&e.clientX<R.right&&e.clientY>R.top&&e.clientY<R.bottom;if(over!==drag.over){drag.over=over;if(over)setFace("yawn");else setFace("awake")}}
function endDrag(e){if(!drag||e.pointerId!==drag.id)return;window.removeEventListener("pointermove",moveDrag);window.removeEventListener("pointerup",endDrag);window.removeEventListener("pointercancel",endDrag);
  const d=drag;drag=null;d.el.style.opacity="";d.g.remove();
  const moved=Math.hypot(e.clientX-d.x0,e.clientY-d.y0);const a=d.pts[0],b=d.pts[d.pts.length-1],dt=Math.max(1,b[2]-a[2]);const vx=(b[0]-a[0])/dt,vy=(b[1]-a[1])/dt;
  const R=machine.getBoundingClientRect(),over=e.clientX>R.left&&e.clientX<R.right&&e.clientY>R.top&&e.clientY<R.bottom;
  const mx=R.left+R.width/2,my=R.top+R.height/2,toward=((mx-e.clientX)*vx+(my-e.clientY)*vy)>0&&Math.hypot(vx,vy)>.35;
  if(moved<12||over||toward)feed(d.cat,d.k,e.clientX,e.clientY);
  else{d.el.classList.remove("wiggle");void d.el.offsetWidth;d.el.classList.add("wiggle");setFace("awake")}
}
// ---------- hand hint ----------
let handTimer=null;
function showHand(){const H=$("#hand"),c=$("#chips .chip:not(.on)")||$("#chips .chip");if(!c||!$("#story").hidden)return;const a=c.getBoundingClientRect(),b=machine.getBoundingClientRect();
  H.style.left=(a.left+a.width/2-20)+"px";H.style.top=(a.top+a.height/2)+"px";
  animEl(H,[{left:(a.left+a.width/2-20)+"px",top:(a.top+a.height/2)+"px",opacity:0,transform:"scale(1)"},{opacity:1,transform:"scale(.85)",offset:.2},{left:(b.left+b.width/2-20)+"px",top:(b.top+b.height*.6)+"px",opacity:1,transform:"scale(.85)",offset:.75},{left:(b.left+b.width/2-20)+"px",top:(b.top+b.height*.6)+"px",opacity:0,transform:"scale(1.1)"}],{duration:1800,easing:"ease-in-out"});}
function idleHand(){clearTimeout(handTimer);handTimer=setTimeout(()=>{showHand();idleHand()},6000)}
function hideHand(){idleHand()}
// ---------- run ----------
let running=false;
function run(){
  if(running)return;ac();
  CATS.forEach(c=>{if(!picks[c.k])picks[c.k]=c.items[Math.floor(Math.random()*c.items.length)][0]});
  running=true;renderTray();setCurCatAll();drawMachine();setFace("whir");sfx.whir();
  const m=$("#mAll");m.classList.add("shake");$("#g1").style.animationDuration=".5s";$("#g2").style.animationDuration=".4s";
  const pi=setInterval(puff,220);
  setTimeout(()=>{clearInterval(pi);m.classList.remove("shake");setFace("awake");sfx.ding();running=false;
    const st=makeStory({...picks},Math.floor(Math.random()*1e9));addToShelf(st);openStory(st)},1900);
}
function setCurCatAll(){curCat=3}
// ---------- story player ----------
let story=null,scene=0,playing=true,timer=null;
function openStory(st){story=st;scene=0;playing=true;$("#story").hidden=false;$("#dots").innerHTML=st.texts.map(()=>"<i></i>").join("");syncToggles();showScene()}
function showScene(){
  const svg=$("#scene");frame(svg);svg.innerHTML=`<g class="sceneT">${sceneSVG(story,scene)}</g>`;
  [...$("#dots").children].forEach((d,i)=>d.classList.toggle("on",i===scene));
  const cp=$("#caption");cp.textContent=story.texts[scene];cp.hidden=!prefs.cap;
  sfx.page();melody(story.p.feel,scene);
  speak(story.texts[scene]);
  clearTimeout(timer);if(playing&&scene<3)timer=setTimeout(()=>{scene++;showScene()},prefs.talk?8000:5200);
  $("#playS").textContent=scene===3?"🔁":(playing?"⏸":"▶");
}
function speak(t){try{speechSynthesis.cancel();if(!prefs.talk)return;const u=new SpeechSynthesisUtterance(t);u.rate=.85;u.pitch=1.15;u.lang="en-US";speechSynthesis.speak(u)}catch(e){}}
function syncToggles(){$("#capBtn").classList.toggle("lit",!!prefs.cap);$("#talkBtn").textContent=prefs.talk?"🔊":"🔇";$("#talkBtn").classList.toggle("lit",!!prefs.talk)}
function closeStory(){clearTimeout(timer);try{speechSynthesis.cancel()}catch(e){}$("#story").hidden=true;Object.keys(picks).forEach(k=>picks[k]=null);curCat=0;renderTray();drawMachine();setFace("awake");wave(2);idleHand()}
$("#closeStory").onclick=closeStory;
$("#prevS").onclick=()=>{if(scene>0){scene--;showScene()}};
$("#nextS").onclick=()=>{if(scene<3){scene++;showScene()}};
$("#playS").onclick=()=>{if(scene===3){scene=0;playing=true}else playing=!playing;showScene()};
$("#capBtn").onclick=()=>{prefs.cap=!prefs.cap;savePrefs();syncToggles();$("#caption").hidden=!prefs.cap};
$("#talkBtn").onclick=()=>{prefs.talk=!prefs.talk;savePrefs();syncToggles();speak(story.texts[scene])};
$("#againBtn").onclick=()=>{const st=makeStory(story.p,Math.floor(Math.random()*1e9));addToShelf(st);openStory(st)};
const GROUND={ocean:"#ffe2a8",mountain:"#7ccf6a",city:"#6b6f7a",forest:"#6cc25c",space:"#b8b8c8",factory:"#8a7a9a"};
function frame(svg){const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,portrait=H>W*1.1;
  if(portrait){svg.setAttribute("viewBox","150 30 500 420");svg.setAttribute("preserveAspectRatio","xMidYMax meet");svg.style.height=Math.max(200,H-165)+"px";
    const ov=scene===3&&(story.p.feel==="sleepy"||story.p.where==="space");const top=ov?"#151c4f":story.p.where==="factory"?"#f2dcc8":SKY[story.p.where==="space"?"night":story.sky][0];const gc=ov?"#3b4070":GROUND[story.p.where];
    const h=W*420/500,t=Math.max(200,H-165)-h;$("#story").style.background=`linear-gradient(${top} ${Math.round(t+h*.5)}px, ${gc} ${Math.round(t+h*.5)}px)`;}
  else{svg.style.height="";svg.setAttribute("viewBox","0 0 800 450");svg.setAttribute("preserveAspectRatio","xMidYMid slice");$("#story").style.background="#000"}}
addEventListener("resize",()=>{if(story&&!$("#story").hidden)frame($("#scene"))});
// swipe
(()=>{let sx=null;const s=$("#scene");s.addEventListener("pointerdown",e=>{sx=e.clientX});s.addEventListener("pointerup",e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(dx<-50&&scene<3){scene++;showScene()}else if(dx>50&&scene>0){scene--;showScene()}else if(Math.abs(dx)<10){playing=!playing;if(scene<3)showScene()}})})();
// ---------- shelf ----------
function addToShelf(st){const a=loadShelf();a.unshift({p:st.p,seed:st.seed,t:Date.now()});saveShelf(a);countShelf()}
function countShelf(){const n=loadShelf().length;$("#shelfCount").textContent=n?n:""}
function openShelf(){const a=loadShelf(),L=$("#shelfList");$("#shelf").hidden=false;
  L.innerHTML=a.length?a.map((s,i)=>`<div class="book" style="--c:${CATS[i%4].c}" data-i="${i}">${EMO[s.p.who]}${EMO[s.p.where]}<br>${EMO[s.p.what]}${EMO[s.p.feel]}<small>${new Date(s.t).toLocaleDateString()}</small><button class="del" data-d="${i}" aria-label="Remove">✖</button></div>`).join(""):`<div class="empty">📖 ➜ ⚙️</div>`;
  L.querySelectorAll(".book").forEach(b=>b.onclick=e=>{if(e.target.dataset.d!=null){const arr=loadShelf();arr.splice(+e.target.dataset.d,1);saveShelf(arr);countShelf();sfx.boop();openShelf();return}const s=loadShelf()[+b.dataset.i];$("#shelf").hidden=true;sfx.pop();openStory(makeStory(s.p,s.seed))});}
$("#shelfBtn").onclick=()=>{ac();sfx.pop();openShelf()};
$("#closeShelf").onclick=()=>{$("#shelf").hidden=true};
// ---------- buttons ----------
$("#goBtn").onclick=()=>{ac();run()};
$("#diceBtn").onclick=()=>{ac();const empty=CATS.filter(c=>!picks[c.k]);const list=empty.length?empty:CATS;let d=0;list.forEach(c=>{const k=c.items[Math.floor(Math.random()*c.items.length)][0];setTimeout(()=>{curCat=CATS.indexOf(c);renderTray();const ch=$(`#chips .chip[data-k="${k}"]`),R=ch.getBoundingClientRect();picks[c.k]=null;feed(c.k,k,R.left+R.width/2,R.top+R.height/2)},d);d+=550})};
$("#clearBtn").onclick=()=>{Object.keys(picks).forEach(k=>picks[k]=null);curCat=0;sfx.boop();renderTray();drawMachine();setFace("awake")};
document.addEventListener("gesturestart",e=>e.preventDefault());
document.addEventListener("dblclick",e=>e.preventDefault());
// ---------- intro ----------
drawMachine();renderTray();countShelf();setFace("sleep");
const zz=setInterval(()=>{const P=$("#puffs");if(!P||mood!=="sleep")return;const t=document.createElementNS(NS,"text");t.setAttribute("x",300);t.setAttribute("y",80);t.setAttribute("font-size",30);t.setAttribute("fill","#6b4ce6");t.textContent="z";P.appendChild(t);animEl(t,[{transform:"translate(0,0)",opacity:0},{opacity:1,offset:.3},{transform:"translate(40px,-70px)",opacity:0}],{duration:1800}).onfinish=()=>t.remove()},700);
let woke=false;
function wake(){if(woke)return;woke=true;clearInterval(zz);$("#intro").remove();
  setFace("yawn");sfx.yawn();animEl($("#mAll"),[{transform:"scale(1)"},{transform:"scale(1.04,1.08)"},{transform:"scale(1)"}],{duration:1000});
  setTimeout(()=>{setFace("awake");sfx.hello();wave(3)},1100);
  setTimeout(()=>{showHand();idleHand()},2600);}
$("#intro").addEventListener("pointerdown",()=>{ac();wake()});
setTimeout(wake,2600);
// optional shared home button
// debug hook for tests
if(location.hash==="#demo"){Object.assign(picks,{who:"dragon",where:"forest",what:"kite",feel:"happy"});setTimeout(run,300)}
window.__story={picks,run,makeStory,openStory};
})();
