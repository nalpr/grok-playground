/* Floating "home planet" button for Grok Playground kids pages.
   Include with: <script src="../start/home-button.js" defer></script>
   Also records the visit so the island gets a star on /start/. */
(function () {
  if (window.__gpHomeButton) return; window.__gpHomeButton = 1;
  var src = (document.currentScript && document.currentScript.src) || location.href;
  var startUrl = new URL('./', src).href;
  try {
    var seg = location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '').split('/').pop();
    if (seg && seg !== 'start') {
      var v = JSON.parse(localStorage.getItem('gp-visited') || '[]');
      if (v.indexOf(seg) < 0) { v.push(seg); localStorage.setItem('gp-visited', JSON.stringify(v)); }
    }
  } catch (e) {}
  var css = '#gp-home-planet{position:fixed;z-index:2147483000;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));width:60px;height:60px;border-radius:50%;' +
    'background:radial-gradient(circle at 34% 30%,#9fe0ff,#3aa0ff 55%,#1d4fb8);box-shadow:0 0 0 4px rgba(255,255,255,.55),0 6px 18px rgba(0,0,0,.35);display:block;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .15s;animation:gpBob 3s ease-in-out infinite}' +
    '#gp-home-planet:active{transform:scale(.88)}#gp-home-planet i{position:absolute;border-radius:50%}' +
    '#gp-home-planet .a{left:12px;top:14px;width:16px;height:13px;background:#7be08a}#gp-home-planet .b{right:11px;bottom:13px;width:19px;height:15px;background:#ffd76b}' +
    '#gp-home-planet .r{left:-7px;top:24px;width:74px;height:12px;border:3px solid rgba(255,236,150,.9);border-radius:50%;transform:rotate(-18deg);box-sizing:border-box}' +
    '@keyframes gpBob{50%{transform:translateY(-4px)}}@media (prefers-reduced-motion:reduce){#gp-home-planet{animation:none}}';
  function mount() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var a = document.createElement('a'); a.id = 'gp-home-planet'; a.href = startUrl; a.setAttribute('aria-label', 'Home planet');
    a.innerHTML = '<i class="a"></i><i class="b"></i><i class="r"></i>';
    a.addEventListener('click', function () { try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} });
    document.body.appendChild(a);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
