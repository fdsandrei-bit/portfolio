/*
 * <coffee-game>: floating "want some coffee?" mini-game (pour into a moving cup).
 * Self-contained web component with its own shadow DOM; reads the site tokens
 * (--badge-bg, --btn-bg, --dialog-bg…) and follows <html lang>.
 */
(function(){
if (customElements.get('coffee-game')) return;
var STR = {
  en: { fab: 'Want some coffee? Grab one here.', dlg: 'Coffee game', title: 'Hit the cup', start: 'Move the pot over the cup and hold to pour.', close: 'Close the coffee', closeGame: 'Close game',
    canvas: 'Coffee pot and a cup that moves from side to side', meter: 'Purple mark: the minimum to take your coffee', empty: 'Empty', take: 'Take the coffee with me', mug: 'Back to the coffee game',
    spilled: 'Spilled! The robot vacuum is on its way.', cleanTake: 'All clean. Keep going or take your coffee.', cleanRetry: 'All clean. Try again.', full: 'Full! Time to take your coffee.', canTake: 'You can take it now. Or keep filling.',
    first: [['Leave it to me!', 0]], second: [['Again?', 1]], rest: [['What a letdown.', 2], ['Again?', 1], ['Leave it to me...', 1], ['Born for this.', 0]] },
  pt: { fab: 'Quer um café? Pegue um aqui.', dlg: 'Jogo do café', title: 'Acerte o café', start: 'Posicione a jarra sobre a xícara e segure para servir.', close: 'Fechar o café', closeGame: 'Fechar jogo',
    canvas: 'Jarra de café e uma xícara que anda de um lado para o outro', meter: 'Marca roxa: o mínimo para levar o café', empty: 'Esvaziar', take: 'Levar o café comigo', mug: 'Voltar ao jogo do café',
    spilled: 'Derramou! O robô aspirador já está a caminho.', cleanTake: 'Limpinho. Continue ou leve o café.', cleanRetry: 'Limpinho. Tente de novo.', full: 'Cheia! Hora de levar o café com você.', canTake: 'Já dá para levar o café. Ou continue enchendo.',
    first: [['Pode deixar comigo!', 0]], second: [['Outra vez?', 1]], rest: [['Que decepção.', 2], ['Outra vez?', 1], ['Pode deixar comigo...', 1], ['Eu nasci pra isso.', 0]] }
};
var CSS = ':host{all:initial;font-family:var(--font,system-ui,sans-serif);color:var(--ink,#1d1b20)}*{box-sizing:border-box}button{font:inherit;color:inherit;cursor:pointer}' +
'#fab{position:fixed;z-index:80;right:calc(20px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;min-height:56px;padding:0 20px 0 14px;border:0;border-radius:16px;background:var(--badge-bg,#EADDFF);color:var(--badge-fg,#21005D);font-size:14px;font-weight:500;letter-spacing:.01em;box-shadow:0 1px 3px rgba(0,0,0,.3),0 4px 8px 3px rgba(0,0,0,.15);transition:transform .2s,box-shadow .2s,opacity .3s}' +
'#fab:hover{transform:translateY(-2px);box-shadow:0 2px 3px rgba(0,0,0,.3),0 6px 10px 4px rgba(0,0,0,.15)}#fab svg{flex:none}' +
'#back{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(20,18,24,.5);transition:opacity .45s}' +
'#panel{width:min(100%,860px);max-height:100%;overflow:auto;background:var(--dialog-bg,var(--surface,#fff));color:var(--ink);border-radius:28px;padding:clamp(14px,2.5vw,24px);transform-origin:50% 50%;transition:transform .55s cubic-bezier(.6,0,.3,1)}' +
'#back.off{opacity:0;pointer-events:none}#back.off #panel{transform:translate(calc(50vw - 60px),calc(50vh - 60px)) scale(.08)}' +
'.top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}h2{font-size:clamp(22px,3.5vw,28px);font-weight:400;letter-spacing:-.01em;margin:0}' +
'#hint{margin:4px 0 0;color:var(--muted,#49454F);font-size:15px;min-height:1.4em}.x{border:1px solid var(--line,#CAC4D0);background:transparent;border-radius:50%;width:44px;height:44px;font-size:20px;line-height:1;flex:none}' +
'canvas{display:block;width:min(100%,calc((100vh - 250px) * 1.6),calc((100dvh - 250px) * 1.6));min-width:260px;margin:0 auto;aspect-ratio:8/5;border-radius:18px;touch-action:none;cursor:crosshair}' +
'.hud{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-top:14px}.meter{position:relative;flex:1 1 140px;height:10px;border-radius:5px;background:var(--line,#CAC4D0)}' +
'.meter i{position:absolute;inset:0 auto 0 0;width:0;border-radius:5px;background:#7d4a2b}.meter::after{content:"";position:absolute;left:30%;top:-4px;bottom:-4px;width:2px;background:var(--accent,#6750A4)}' +
'#pct{font-variant-numeric:tabular-nums;min-width:4ch;color:var(--muted,#49454F);font-size:14px}' +
'.btn{min-height:44px;border-radius:var(--r-btn,999px);padding:0 20px;border:var(--btn2-border,1px solid #79747E);background:transparent;color:var(--btn2-fg,inherit);font-size:14px;font-weight:500}' +
'.go{background:var(--btn-bg,#6750A4);border-color:transparent;color:var(--btn-fg,#fff)}.btn:disabled{opacity:.38;cursor:not-allowed}' +
'button:focus-visible{outline:3px solid var(--focus,#6750A4);outline-offset:3px}' +
'#mugwrap{position:fixed;z-index:80;right:calc(20px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));transition:opacity .3s .35s,transform .3s .35s}' +
'#mug{width:72px;height:72px;border-radius:50%;border:0;background:var(--badge-bg,#EADDFF);box-shadow:0 1px 3px rgba(0,0,0,.3),0 4px 8px 3px rgba(0,0,0,.15);padding:0;display:flex;align-items:center;justify-content:center;transition:transform .2s}#mug:hover{transform:translateY(-2px)}' +
'.mx{position:absolute;top:-8px;right:-8px;width:28px;height:28px;border-radius:50%;border:1px solid var(--line,#CAC4D0);background:var(--surface,#fff);color:var(--ink);font-size:15px;line-height:1;padding:0}' +
'.hide{opacity:0;transform:scale(.6);pointer-events:none;transition:none!important}[hidden]{display:none!important}' +
'.st path{fill:none;stroke:var(--accent,#6750A4);stroke-width:2.5;stroke-linecap:round;animation:rise 2.8s ease-in-out infinite}.st path:nth-child(2){animation-delay:1.2s}' +
'@keyframes rise{0%{transform:translateY(6px);opacity:0}40%{opacity:.8}100%{transform:translateY(-8px);opacity:0}}' +
'@media (max-width:600px){#fab{padding:0 16px 0 12px;font-size:13px}}' +
'@media (prefers-reduced-motion: reduce){#panel,#back,#mugwrap,#fab,#mug{transition:none}.st path{animation:none;opacity:.6}}';
var MUG = function(id, s){ return '<svg viewBox="0 0 78 78" width="' + s + '" height="' + s + '" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="#fff8f0"/><stop offset=".55" stop-color="#ffe8d0"/><stop offset="1" stop-color="#dcbfa6"/></linearGradient></defs>' +
'<g class="st"><path d="M31 24 q-5 -6 0 -12"/><path d="M42 24 q-5 -6 0 -12"/></g>' +
'<path d="M54 36 Q68 36 66 47 Q64 57 52 56" fill="none" stroke="#3a2330" stroke-width="7" stroke-linecap="round"/><path d="M54 36 Q68 36 66 47 Q64 57 52 56" fill="none" stroke="#ffe8d0" stroke-width="3.5" stroke-linecap="round"/>' +
'<path d="M17 32 Q18 62 32 66 L44 66 Q58 62 59 32 Z" fill="url(#' + id + ')" stroke="#3a2330" stroke-width="2"/>' +
'<ellipse cx="38" cy="32" rx="21" ry="6.5" fill="#ffd9b8" stroke="#3a2330" stroke-width="2"/><ellipse cx="38" cy="32.5" rx="17" ry="4.6" fill="#5a321c"/>' +
'<path d="M23 40 Q24 54 29 59" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></svg>'; };
var EMPTY_CUP = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5v2M12 3.5v2"/></svg>';

class CoffeeGame extends HTMLElement {
  connectedCallback() {
    if (this._init) return; this._init = true;
    var root = this.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style>' +
      '<button id="fab" type="button">' + EMPTY_CUP + '<span id="fabt"></span></button>' +
      '<div id="back" class="off"><section id="panel" role="dialog" aria-modal="true" aria-labelledby="ttl">' +
      '<div class="top"><div><h2 id="ttl"></h2><p id="hint" aria-live="polite"></p></div><button class="x" id="close" type="button">×</button></div>' +
      '<canvas id="cv" role="img"></canvas>' +
      '<div class="hud"><div class="meter" id="meter"><i id="fill"></i></div><span id="pct">0%</span><button class="btn" id="empty" type="button"></button><button class="btn go" id="take" type="button" disabled></button></div>' +
      '</section></div>' +
      '<div id="mugwrap" class="hide"><button id="mug" type="button">' + MUG('cg-mg', 64) + '</button><button class="mx" id="mugx" type="button">×</button></div>';
    var $ = function(i){ return root.getElementById(i); }; this.$ = $;
    this.lang = 'en'; this.applyLang();
    this.mo = new MutationObserver(() => this.applyLang()); this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    this.setupGame();
    var saved = null; try { saved = localStorage.getItem('al.coffee'); } catch (e) {}
    if (saved) { var lv = parseFloat(saved); if (lv > 0) this.S.level = lv; this.set('mug', true); } else this.set('fab', true);
    $('fab').addEventListener('click', () => { this.reset(); this.set('game'); });
    $('take').addEventListener('click', () => { try { localStorage.setItem('al.coffee', String(this.S.level)); } catch (e) {} this.set('mug'); });
    $('mug').addEventListener('click', () => this.set('game'));
    $('empty').addEventListener('click', () => this.reset());
    $('close').addEventListener('click', () => this.set(this.hasMug() ? 'mug' : 'fab'));
    $('mugx').addEventListener('click', () => { try { localStorage.removeItem('al.coffee'); } catch (e) {} this.reset(); this.set('fab'); });
    this.onKey = e => { if (e.key === 'Escape' && this.state === 'game') { e.preventDefault(); this.set(this.hasMug() ? 'mug' : 'fab'); } };
    document.addEventListener('keydown', this.onKey);
  }
  disconnectedCallback() { if (this.mo) this.mo.disconnect(); document.removeEventListener('keydown', this.onKey); this.state = 'gone'; }
  hasMug() { try { return !!localStorage.getItem('al.coffee'); } catch (e) { return false; } }
  applyLang() {
    var l = (document.documentElement.lang || 'en').slice(0, 2) === 'pt' ? 'pt' : 'en', t = STR[l], $ = this.$;
    this.lang = l; this.t = t;
    $('fabt').textContent = t.fab; $('panel').setAttribute('aria-label', t.dlg); $('ttl').textContent = t.title;
    $('close').setAttribute('aria-label', t.closeGame); $('cv').setAttribute('aria-label', t.canvas); $('meter').title = t.meter;
    $('empty').textContent = t.empty; $('take').textContent = t.take;
    $('mug').setAttribute('aria-label', t.mug); $('mug').title = t.mug; $('mugx').setAttribute('aria-label', t.close);
    if (this.hintKey) { var k = this.hintKey; this.hintKey = null; this.hint(k); }
  }
  hint(k) { if (k !== this.hintKey) { this.hintKey = k; this.$('hint').textContent = this.t[k]; } }
  set(s, instant) {
    var $ = this.$, prev = this.state; this.state = s;
    $('back').classList.toggle('off', s !== 'game');
    $('fab').classList.toggle('hide', s !== 'fab');
    $('mugwrap').classList.toggle('hide', s !== 'mug');
    if (s === 'game') { this.S.pour = false; this.last = performance.now(); this.shown = -1; requestAnimationFrame(this.loop); this.retFocus = this.shadowRoot.activeElement; setTimeout(() => $('close').focus(), 50); }
    else if (prev === 'game' && !instant) setTimeout(() => { (s === 'mug' ? $('mug') : $('fab')).focus({ preventScroll: true }); }, 600);
  }
  reset() { var S = this.S; S.level = 0; S.drops = []; S.stains = []; S.robot = null; S.runs = 0; S.spillN = 0; this.shown = -1; this.hint('start'); this.step(.016); }
  setupGame() {
    var self = this, $ = this.$;
    var W = 800, H = 500, FLOOR = 432, CUPY = 350, RIM = 50, BODY = 55, CUPB = 414, TAKE = .3;
    var cv = $('cv'), ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    var S = this.S = { level: 0, pour: false, tilt: 0, px: 400, py: 130, tx: 400, ty: 130, cx: 300, dir: 1, base: 120, pause: 0, drops: [], acc: 0, stains: [], idle: 0, spillN: 0, robot: null, runs: 0, t: 0 };
    this.shown = -1; this.hint('start');
    function ell(x, y, rx, ry){ ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
    function leg(){ S.base = 100 + Math.random() * 80; if (Math.random() < .3) S.pause = .35 + Math.random() * .4; }
    function spill(x){ S.spillN++; var s = S.stains.filter(function(q){ return Math.abs(q.x - x) < 22; })[0];
      if (s) { s.r = Math.min(46, s.r + .45); s.a = 1; } else S.stains.push({ x: x, y: FLOOR + 8 + Math.random() * 12, r: 6, a: 1 }); }
    function callRobot(){ var t = self.t, side = Math.random() < .5 ? -1 : 1, P = S.runs === 0 ? t.first : S.runs === 1 ? t.second : t.rest;
      var ph = P[(Math.random() * P.length) | 0]; S.runs++; S.spillN = 0; S.robot = { x: side < 0 ? -70 : 870, dir: -side, ph: ph, t: 0 };
      self.hint('spilled'); }
    this.step = function(dt){
      S.t += dt; var k = Math.min(1, dt * 14); S.px += (S.tx - S.px) * k; S.py += (S.ty - S.py) * k;
      S.tilt += ((S.pour ? 54 : 0) - S.tilt) * Math.min(1, dt * 7);
      if (S.pause > 0) S.pause -= dt; else { S.cx += S.dir * S.base * (1 + S.level * .7) * dt;
        if (S.cx < 170) { S.cx = 170; S.dir = 1; leg(); } else if (S.cx > 630) { S.cx = 630; S.dir = -1; leg(); } else if (Math.random() < dt * .18) { S.dir *= -1; leg(); } }
      var flow = S.tilt > 24 ? Math.min(1, (S.tilt - 24) / 24) : 0;
      if (flow > 0) { S.acc += dt * 110 * flow; while (S.acc >= 1) { S.acc--; S.drops.push({ x: S.px, y: S.py + 2, vx: -45 - Math.random() * 20, vy: 60 }); } }
      S.idle = S.pour ? 0 : S.idle + dt;
      for (var i = S.drops.length - 1; i >= 0; i--) { var d = S.drops[i], py = d.y; d.vy += 1100 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if (py < CUPY && d.y >= CUPY) { var dx = Math.abs(d.x - S.cx);
          if (dx < RIM - 4 && S.level < 1) { S.level = Math.min(1, S.level + .0032); S.drops.splice(i, 1); continue; }
          if (dx < BODY + 2) { spill(d.x + (d.x > S.cx ? 8 : -8)); S.drops.splice(i, 1); continue; } }
        if (d.y >= FLOOR) { spill(d.x); S.drops.splice(i, 1); } }
      var r = S.robot;
      if (!r && S.stains.length && (S.idle > .7 || S.spillN > 70)) callRobot();
      if (r) { r.t += dt; var near = S.stains.some(function(q){ return Math.abs(q.x - r.x) < 70; }); r.x += r.dir * (near ? 85 : 170) * dt;
        S.stains.forEach(function(q){ if (Math.abs(q.x - r.x) < 44) q.a -= dt * 2.6; }); S.stains = S.stains.filter(function(q){ return q.a > 0; });
        if (r.x > 880 || r.x < -80) { S.robot = null; if (!S.stains.length) self.hint(S.level >= TAKE ? 'cleanTake' : 'cleanRetry'); } }
      else if (S.level >= 1) self.hint('full');
      else if (S.level >= TAKE && S.pour === false && S.idle > .5) self.hint('canTake');
      var p = Math.round(S.level * 100); if (p !== self.shown) { self.shown = p; $('fill').style.width = p + '%'; $('pct').textContent = p + '%'; $('take').disabled = S.level < TAKE; }
    };
    function scene(){
      var g = ctx.createLinearGradient(0, 0, 0, 392); g.addColorStop(0, '#e6e0f5'); g.addColorStop(1, '#fdf5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(249,209,227,.7)'; ell(130, 120, 110, 110); ctx.fillStyle = 'rgba(249,215,189,.8)'; ell(690, 150, 150, 150);
      g = ctx.createLinearGradient(0, 392, 0, H); g.addColorStop(0, '#f9d7bd'); g.addColorStop(1, '#e8b894'); ctx.fillStyle = g; ctx.fillRect(0, 392, W, H - 392);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 392, W, 3);
      S.stains.forEach(function(q){ ctx.fillStyle = 'rgba(90,50,28,' + (Math.min(1, q.a) * .6) + ')'; ell(q.x, q.y, q.r * 1.7, q.r * .5); });
    }
    function cup(){ var x = S.cx;
      ctx.fillStyle = 'rgba(60,30,60,.22)'; ell(x + 6, CUPB + 12, 64, 11);
      ctx.lineCap = 'round'; ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x + 50, CUPY + 14); ctx.bezierCurveTo(x + 94, CUPY + 8, x + 90, CUPY + 58, x + 40, CUPY + 52); ctx.stroke();
      ctx.strokeStyle = '#ffe8d0'; ctx.lineWidth = 7; ctx.stroke();
      var g = ctx.createLinearGradient(x - BODY, 0, x + BODY, 0); g.addColorStop(0, '#fff8f0'); g.addColorStop(.5, '#ffe8d0'); g.addColorStop(1, '#dcbfa6');
      ctx.beginPath(); ctx.moveTo(x - BODY, CUPY); ctx.bezierCurveTo(x - BODY, CUPY + 52, x - 40, CUPB, x, CUPB + 6); ctx.bezierCurveTo(x + 40, CUPB, x + BODY, CUPY + 52, x + BODY, CUPY); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, CUPY, BODY, 13, 0, 0, 7); ctx.fillStyle = '#ffd9b8'; ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, CUPY + 1, RIM, 10, 0, 0, 7); ctx.clip();
      ctx.fillStyle = '#c9ab92'; ctx.fillRect(x - 60, CUPY - 14, 120, 28);
      if (S.level > .01) { ctx.fillStyle = '#5a321c'; ctx.beginPath(); ctx.ellipse(x, CUPY + 1 + (1 - S.level) * 12, RIM - 2, 10, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.ellipse(x - 14, CUPY + (1 - S.level) * 12 - 3, 16, 3, 0, 0, 7); ctx.fill(); }
      ctx.restore(); ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, CUPY + 1, RIM, 10, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 42, CUPY + 20); ctx.quadraticCurveTo(x - 40, CUPY + 44, x - 28, CUPY + 54); ctx.stroke();
      if (S.level >= 1) { ctx.strokeStyle = 'rgba(107,79,163,.9)'; ctx.lineWidth = 3; for (var i = 0; i < 3; i++) { var o = (S.t * 14 + i * 10) % 30; ctx.globalAlpha = 1 - o / 30; ctx.beginPath(); ctx.arc(x + (i - 1) * 22, CUPY - 22 - o, 3, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
    function drops(){ ctx.strokeStyle = '#4a2c1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      S.drops.forEach(function(d){ ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * .025, d.y - d.vy * .025); ctx.stroke(); }); }
    function pot(){
      ctx.fillStyle = 'rgba(60,30,60,.14)'; ell(S.px + 70, FLOOR + 10, 56, 9); ctx.fillStyle = 'rgba(60,30,60,.3)'; ell(S.px, FLOOR + 10, 7, 2.5);
      ctx.save(); ctx.translate(S.px, S.py); ctx.rotate(-S.tilt * Math.PI / 180);
      ctx.lineCap = 'round'; ctx.strokeStyle = '#241a2b'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(134, 36); ctx.bezierCurveTo(182, 40, 178, 100, 134, 102); ctx.stroke();
      var g = ctx.createLinearGradient(24, 0, 136, 0); g.addColorStop(0, '#42334f'); g.addColorStop(.5, '#1d1625'); g.addColorStop(1, '#120d18'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, 12); ctx.lineTo(30, 46); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.roundRect(24, 14, 112, 104, 16); ctx.fill();
      ctx.fillStyle = '#5a321c'; ctx.beginPath(); ctx.roundRect(32, 52, 96, 58, 9); ctx.fill(); ctx.fillStyle = '#7d4a2b'; ctx.fillRect(34, 52, 92, 5);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.roundRect(30, 22, 7, 34, 3); ctx.fill();
      ctx.fillStyle = '#6b4fa3'; ctx.beginPath(); ctx.roundRect(26, 6, 108, 11, 5); ctx.fill(); ctx.beginPath(); ctx.arc(80, 4, 8, 0, 7); ctx.fill();
      ctx.restore(); }
    function robot(){ var r = S.robot, x = r.x, y = FLOOR + 30, say = r.ph[0], mood = r.ph[1];
      ctx.fillStyle = 'rgba(60,30,60,.25)'; ell(x, y + 18, 52, 9);
      ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 2.5; ctx.fillStyle = '#b3a6d0'; ctx.beginPath(); ctx.ellipse(x, y + 7, 46, 17, 0, 0, 7); ctx.fill(); ctx.stroke();
      var g = ctx.createLinearGradient(0, y - 17, 0, y + 12); g.addColorStop(0, '#fdf5ff'); g.addColorStop(1, '#d8cfea'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 46, 17, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6b4fa3'; ell(x, y - 1, 31, 11); ctx.fillStyle = '#1d1530'; ctx.beginPath(); ctx.roundRect(x - 19, y - 7, 38, 13, 6); ctx.fill();
      ctx.fillStyle = '#9fffe0'; ell(x - 7, y - 3, 2.4, 2.8); ell(x + 7, y - 3, 2.4, 2.8);
      ctx.strokeStyle = '#9fffe0'; ctx.lineWidth = 1.6; ctx.beginPath(); if (mood === 0) ctx.arc(x, y, 4, .15, 3); else if (mood === 1) { ctx.moveTo(x - 4, y + 3); ctx.lineTo(x + 4, y + 3); } else ctx.arc(x, y + 6, 4, 3.3, 6.1); ctx.stroke();
      ctx.fillStyle = '#ff7a1f'; ell(x + 34, y - 9, 3, 2);
      if (r.t < 3 && x > 20 && x < 780) { ctx.font = '600 15px Roboto,Helvetica,Arial,sans-serif'; var w = ctx.measureText(say).width + 26, bx = Math.max(8, Math.min(W - w - 8, x - w / 2)), by = y - 78;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx, by, w, 32, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 7, by + 31); ctx.lineTo(x, by + 44); ctx.lineTo(x + 7, by + 31); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillRect(x - 6, by + 29, 12, 4);
        ctx.fillStyle = '#1a1530'; ctx.textBaseline = 'middle'; ctx.fillText(say, bx + 13, by + 17); } }
    function draw(){ scene(); cup(); drops(); pot(); if (S.robot) robot(); }
    this.loop = function(now){ if (self.state !== 'game') return; var dt = Math.min(.033, (now - self.last) / 1000 || .016); self.last = now; self.step(dt); draw(); requestAnimationFrame(self.loop); };
    function pos(e){ var r = cv.getBoundingClientRect(); S.tx = Math.max(20, Math.min(W - 170, (e.clientX - r.left) / r.width * W)); S.ty = Math.max(70, Math.min(210, (e.clientY - r.top) / r.height * H)); }
    cv.addEventListener('pointermove', pos);
    cv.addEventListener('pointerdown', function(e){ pos(e); S.pour = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    cv.addEventListener('pointerup', function(){ S.pour = false; }); cv.addEventListener('pointercancel', function(){ S.pour = false; });
    this.step(.016); draw();
  }
}
customElements.define('coffee-game', CoffeeGame);
})();
