/*!
 * Fill me, if you can — mini jogo web autocontido para portfólio.
 * HTML + CSS + JavaScript puro, Shadow DOM, Canvas 2D.
 *
 * Inclusão:  <script src="fill-me/fill-me.js" defer></script>
 * Opções no próprio <script> (todas opcionais):
 *   data-assets="fill-me/assets/"   pasta dos assets (padrão: pasta do script + "assets/")
 *   data-theme-target="html"        seletor do elemento que guarda o tema
 *   data-theme-attr="data-theme"    atributo lido nesse elemento
 *   data-dark-value="dark"          valor do atributo que significa tema escuro
 *   data-dark-class="dark"          classe alternativa que significa tema escuro
 *   data-autostart="false"          não montar sozinho (use <fill-me-if-you-can> manualmente)
 *
 * Módulos (nesta ordem): CONFIG · textos · utilidades/easing/springs · assets e cache de sprites ·
 * placeholders vetoriais · tema · áudio · cenário · entidades (copinho, jarra, fio, poças, partículas) ·
 * jogo (loop e regras) · UI (DOM, modais, botões flutuantes) · custom element.
 */
(() => {
  'use strict';
  if (customElements.get('fill-me-if-you-can')) return;

  const SCRIPT = document.currentScript;

  /* =====================================================================
   * CONFIG — tudo que é ajustável no jogo
   * ===================================================================== */
  const CONFIG = {
    stage: { width: 1280, height: 720, maxDpr: 2 },

    // Fase única: o copinho acorda e acelera conforme o café enche.
    // Os números abaixo são interpolados suavemente entre as âncoras (0%, 50%, 100% de café).
    difficulty: {
      anchors: [
        { fill: 0,   fleeSpeed: 100, reaction: 0.70, detectRadius: 200, dodgeDistance: 130, cooldown: 1.00 },
        { fill: 50,  fleeSpeed: 190, reaction: 0.42, detectRadius: 245, dodgeDistance: 170, cooldown: 0.75 },
        { fill: 100, fleeSpeed: 280, reaction: 0.26, detectRadius: 285, dodgeDistance: 205, cooldown: 0.55 },
      ],
      spillCapacity: 100,
      spillMultiplier: 1.0,
    },
    // Estados de humor por % de café (inspirados no behavior_map.json do pacote de expressões)
    stages: [
      { from: 0,  id: 'sleepy',    name: 'Sonolento',   style: 'walk',  eyes: 'eyes_sleepy',  eyesAlert: 'eyes_waking',  mouth: 'mouth_neutral',    mouthMove: 'mouth_open', nap: { duration: 1.6, every: 7 },  yawns: true,  tokenColor: '--salvia' },
      { from: 25, id: 'waking',    name: 'Despertando', style: 'walk',  eyes: 'eyes_half',    eyesAlert: 'eyes_alert',   mouth: 'mouth_neutral',    mouthMove: 'mouth_open', nap: { duration: 1.0, every: 10 }, yawns: true,  tokenColor: '--salvia', announce: 'Ele está acordando...' },
      { from: 50, id: 'alert',     name: 'Alerta',      style: 'hop',   eyes: 'eyes_open',    eyesAlert: 'eyes_alert',   mouth: 'mouth_smirk',      mouthMove: 'mouth_open', nap: { duration: 0.6, every: 14 }, yawns: false, tokenColor: '--lima',   announce: 'Agora ele está alerta!' },
      { from: 75, id: 'focused',   name: 'Focado',      style: 'ninja', eyes: 'eyes_focused', eyesAlert: 'eyes_focused', mouth: 'mouth_determined', mouthMove: 'mouth_grin', nap: null, yawns: false, tokenColor: '--lima',   announce: 'Foco ninja!' },
      { from: 90, id: 'overdrive', name: 'Turbo',       style: 'ninja', eyes: 'eyes_intense', eyesAlert: 'eyes_intense', mouth: 'mouth_grin',       mouthMove: 'mouth_grin', nap: null, yawns: false, tokenColor: '--flower', announce: 'Modo turbo!', teleport: true },
    ],

    fill: {
      ratePerSecond: 14,      // % por segundo com o fio na boca do copo
      minimumToFinish: 35,    // % para aparecer "Estou satisfeito"
      mouthTolerance: 30,     // px (palco) de cada lado do centro da boca
    },
    spill: {
      unitsPerSecond: 10,     // × difficulty.spillMultiplier
      hotThreshold: 0.70,     // barra vira --flower e pulsa
    },
    cup: {
      scale: 0.42,            // escala do rig (canvas de 512)
      codeEyes: true,         // olhos brancos + pupila em código (segue a jarra); false = usa os SVGs
      hitSlowAfter: 0.4,      // s sendo atingido até ficar mais lento
      hitSlowFactor: 0.70,    // 30% mais lento
      teleportChance: 0.25,   // só no estado Turbo
      teleportDistance: 200,
      spinChance: 0.5,        // estados Focado e Turbo
      tauntChancePerSecond: 0.18,
      feintChance: 0.5,       // a partir de Alerta
      jitterDepth: 0.35,      // variação de profundidade no trajeto
    },
    table: { xMin: 120, xMax: 1160, yFar: 618, yNear: 682, depthScale: 0.08 },  // ±8%
    pitcher: {
      scale: 0.5, followStiffness: 95, followDamping: 15,
      pourAngle: -35, anticipationAngle: 7, anticipationTime: 0.09,
      tiltPerVelocity: 0.010, maxTilt: 14,
      minY: 70, maxY: 400, touchOffset: 80,  // px de tela acima do dedo
      keyboardSpeed: 520,
    },
    stream: { emitRate: 60, gravity: 1900, startAngle: -20, width: 7, maxPoints: 72 },
    puddles: { max: 40, mergeDistance: 14, growth: 0.45, maxRadius: 64, opacity: 0.7 },
    particles: { max: 110, reducedMotionFactor: 0.35, dustMotes: 14 },
    parallax: { wall: 2, window: 2.5, counter: 3.5, lamps: 4.5, foreground: 6 },
    scene: { backgroundDim: 0.10, themeCrossfadeMs: 400, lampSwayDeg: 1.4 },
    timing: { winModalDelay: 1.5, loseModalDelay: 1.8, satisfiedModalDelay: 0.7, startDelay: 0.85, toastMs: 2400 },
    audio: { masterVolume: 0.45, musicVolume: 0.5, musicFadeMs: 450 },
    storage: { bestKey: 'fillme.best', sessionKey: 'fillme.session' },
    zIndex: 2147483000,
  };

  /* =====================================================================
   * Textos (pt-BR e en). O idioma segue o atributo lang do <html>:
   * pt* → português, qualquer outro → inglês. Troca ao vivo via MutationObserver.
   * ===================================================================== */
  const TEXTS = {
    pt: {
      coverAria: 'Jogar Fill me, if you can', play: 'Jogar',
    fab: 'Quer um café?', fabStrong: 'Pegue um aqui.',
    fabAria: 'Quer um café? Abrir o mini jogo Fill me, if you can',
    hook: 'Achou que seria fácil assim?',
    title1: 'Fill me', title2: ', if you can',
    introHint: 'Segure o clique (ou o dedo) para servir. Quanto mais café, mais acordado ele fica.',
    start: 'Iniciar', satisfied: 'Estou satisfeito', takeAway: 'Levar o café comigo',
    another: 'Jogar outra rodada', retry: 'Tentar de novo', close: 'Fechar',
    spilled: 'Café derramado', inCup: 'No copo', level: 'Humor',
    full: 'Cheio!', satisfiedTitle: 'Satisfeito!', lose: 'Derramou demais!',
    fullSub: 'Até a tampa. Ele não teve chance.', satisfiedSub: 'Um café honesto, bem servido.',
    loseSub: 'A mesa bebeu mais que ele.',
    best: 'Melhor resultado',
    tauntLines: ['Vem pegar!', 'Hehe!', 'Quase!'],
    closeAria: 'Fechar o jogo', muteOn: 'Ligar o som', muteOff: 'Desligar o som',
    stageAria: 'Área do jogo. Mova a jarra com o ponteiro ou com as setas e segure o clique ou a barra de espaço para servir.',
    takeAria: 'Seu café para viagem. Abrir o jogo',
    takeDismiss: 'Dispensar o café para viagem',
    minReached: 'Mínimo atingido. Você já pode dizer que está satisfeito.',
    summary: (f, s, l) => `Café: ${f}% · Derramado: ${s}% · Humor: ${l}`,
    inCupLong: 'Café no copo',
      bestLine: (f, s) => `Melhor resultado: ${f}% de café · ${s}% derramado`,
      startToast: (n) => `Ele está ${n.toLowerCase()}. Encha!`,
      stageNames: ['Sonolento', 'Despertando', 'Alerta', 'Focado', 'Turbo'],
      stageAnnounce: [null, 'Ele está acordando...', 'Agora ele está alerta!', 'Foco ninja!', 'Modo turbo!'],
    },
    en: {
      coverAria: 'Play Fill me, if you can', play: 'Play',
      fab: 'Want some coffee?', fabStrong: 'Grab one here.',
      fabAria: 'Want some coffee? Open the mini game Fill me, if you can',
      hook: 'Thought it would be that easy?',
      title1: 'Fill me', title2: ', if you can',
      introHint: 'Hold the click (or your finger) to pour. The more coffee, the more awake he gets.',
      start: 'Start', satisfied: "I'm satisfied", takeAway: 'Take the coffee with me',
      another: 'Play another round', retry: 'Try again', close: 'Close',
      spilled: 'Coffee spilled', inCup: 'In the cup', level: 'Mood',
      full: 'Full!', satisfiedTitle: 'Satisfied!', lose: 'Spilled too much!',
      fullSub: "Right to the lid. He didn't stand a chance.", satisfiedSub: 'An honest coffee, well poured.',
      loseSub: 'The table drank more than he did.',
      best: 'Best result',
      tauntLines: ['Catch me!', 'Hehe!', 'Almost!'],
      closeAria: 'Close the game', muteOn: 'Turn sound on', muteOff: 'Turn sound off',
      stageAria: 'Game area. Move the pot with the pointer or the arrow keys, and hold the click or the space bar to pour.',
      takeAria: 'Your coffee to go. Open the game',
      takeDismiss: 'Dismiss the coffee to go',
      minReached: 'Minimum reached. You can now say you are satisfied.',
      summary: (f, s, l) => `Coffee: ${f}% · Spilled: ${s}% · Mood: ${l}`,
      inCupLong: 'Coffee in the cup',
      bestLine: (f, s) => `Best result: ${f}% coffee · ${s}% spilled`,
      startToast: (n) => `He is ${n.toLowerCase()}. Fill him up!`,
      stageNames: ['Sleepy', 'Waking up', 'Alert', 'Focused', 'Turbo'],
      stageAnnounce: [null, 'He is waking up...', 'Now he is alert!', 'Ninja focus!', 'Turbo mode!'],
    },
  };
  const T = {};
  const pageLang = () => (/^pt/i.test(document.documentElement.lang || '') ? 'pt' : 'en');
  function applyLang(lang) {
    Object.assign(T, TEXTS[lang]);
    CONFIG.stages.forEach((st, i) => {
      if (T.stageNames[i]) st.name = T.stageNames[i];
      if (T.stageAnnounce[i]) st.announce = T.stageAnnounce[i]; else delete st.announce;
    });
  }
  applyLang(pageLang());

  /* =====================================================================
   * Utilidades, easing e springs
   * ===================================================================== */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const DEG = Math.PI / 180;
  const Ease = {
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  };
  /** Spring amortecida (semi-implícito). x = valor, t = alvo. */
  class Spring {
    constructor(value, stiffness = 120, damping = 14) { this.x = value; this.v = 0; this.t = value; this.k = stiffness; this.d = damping; }
    step(dt) {
      const n = dt > 1 / 60 ? Math.ceil(dt * 120) : 1, h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (this.k * (this.t - this.x) - this.d * this.v) * h; this.x += this.v * h; }
      return this.x;
    }
    snap(v) { this.x = this.t = v; this.v = 0; }
  }

  /* =====================================================================
   * Assets: manifest, imagens e cache de sprites rasterizados (com recorte)
   * ===================================================================== */
  // Ids conhecidos e tamanho/âncora padrão (usados quando o manifest não traz o id → placeholder)
  const SCENE_IDS = ['bg_wall', 'bg_window', 'bg_counter', 'bg_lamps', 'table_top'];
  const DEFAULT_SPRITES = (() => {
    const d = {};
    const c = (id, ax = 0.5, ay = 0.5) => (d[id] = { w: 512, h: 512, ax, ay });
    ['cup_back', 'cup_front', 'cup_sleeve', 'cup_lid', 'headband', 'headband_tail_L', 'headband_tail_R',
      'eyes_sleepy', 'eyes_half', 'eyes_open', 'eyes_intense', 'eyes_closed', 'eyes_happy', 'eyes_dizzy',
      'eyes_waking', 'eyes_alert', 'eyes_focused', 'mouth_neutral', 'mouth_yawn', 'mouth_smirk', 'mouth_open',
      'mouth_grin', 'mouth_determined', 'mouth_gasp', 'cheeks_warm', 'arm_L', 'arm_R', 'leg_L', 'leg_R'].forEach((id) => c(id));
    ['pitcher', 'pitcher_handle', 'pitcher_coffee', 'pitcher_lid'].forEach((id) => c(id, 0.5, 145 / 512));
    for (let i = 1; i <= 5; i++) c('smoke_puff_0' + i, 0.5, 330 / 512);
    for (let i = 1; i <= 3; i++) { c('steam_0' + i, 0.5, 390 / 512); c('splash_0' + i, 0.5, 350 / 512); }
    ['sweat_drop', 'zzz', 'sparkle', 'sparkles_small', 'bean', 'bean_02', 'exclamation', 'impact_star', 'speed_lines',
      'ninja_swirl', 'energy_spark', 'coffee_droplet', 'ui_fab_coffee', 'ui_close', 'ui_puddle'].forEach((id) => c(id));
    SCENE_IDS.forEach((n) => ['light', 'dark'].forEach((v) => (d[`${n}_${v}`] = { w: 1920, h: 1080, ax: 0, ay: 0 })));
    return d;
  })();
  const OPTIONAL_IDS = new Set(['coffee_bean_jar', 'sugar_bowl', 'potted_succulent']); // decoração: sem placeholder

  class Assets {
    constructor(painters) {
      this.sprites = new Map(); // id → {img, w, h, ax, ay, placeholder}
      this.cache = new Map();   // chave → {cv, ox, oy, b}
      this.painters = painters;
      this.tokens = {};
    }
    async load(baseUrl) {
      let manifest = null;
      const inline = window.FILLME_INLINE;
      try {
        if (inline && inline.manifest) manifest = inline.manifest;
        else {
          const r = await fetch(baseUrl + 'manifest.json', { cache: 'force-cache' });
          if (r.ok) manifest = await r.json();
        }
      } catch (e) { /* sem manifest → tudo placeholder */ }
      const list = (manifest && manifest.sprites) || [];
      const jobs = list.map((s) => new Promise((resolve) => {
        const def = DEFAULT_SPRITES[s.id] || { w: 512, h: 512, ax: 0.5, ay: 0.5 };
        const size = s.size || [def.w, def.h];
        const entry = { img: null, w: size[0], h: size[1], ax: s.anchor ? s.anchor[0] : def.ax, ay: s.anchor ? s.anchor[1] : def.ay, layer: s.layer, placeholder: true };
        this.sprites.set(s.id, entry);
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { entry.img = img; entry.placeholder = false; resolve(); };
        img.onerror = () => resolve();
        img.src = inline && inline.files && inline.files[s.src] ? inline.files[s.src] : baseUrl + s.src;
      }));
      await Promise.all(jobs);
      // Garante entrada (placeholder) para todo id conhecido
      for (const id in DEFAULT_SPRITES) {
        if (!this.sprites.has(id)) { const d = DEFAULT_SPRITES[id]; this.sprites.set(id, { img: null, w: d.w, h: d.h, ax: d.ax, ay: d.ay, placeholder: true }); }
      }
    }
    has(id) { const s = this.sprites.get(id); return !!s && (!!s.img || (!OPTIONAL_IDS.has(id))); }
    /** Limpa o cache (resize) ou só placeholders/tingidos (troca de tema). */
    purge(filter) {
      if (!filter) { this.cache.clear(); return; }
      for (const k of this.cache.keys()) if (filter(k)) this.cache.delete(k);
    }
    /** Retorna o sprite rasterizado e recortado na escala de dispositivo pedida (bucket de 1/4 de oitava). */
    get(id, devScale, tint) {
      const s = this.sprites.get(id);
      if (!s) return null;
      const b = Math.min(2, Math.pow(2, Math.ceil(Math.log2(Math.max(0.05, devScale)) * 4) / 4));
      const key = id + '@' + b + (s.placeholder ? '#ph' : '') + (tint ? '#t' : '');
      let c = this.cache.get(key);
      if (c) return c;
      const W = Math.max(1, Math.ceil(s.w * b)), H = Math.max(1, Math.ceil(s.h * b));
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d');
      x.save(); x.scale(b, b);
      if (s.img) x.drawImage(s.img, 0, 0, s.w, s.h);
      else if (!OPTIONAL_IDS.has(id)) this.painters.draw(x, id, this.tokens);
      x.restore();
      if (tint) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = tint.alpha; x.fillStyle = tint.color; x.fillRect(0, 0, W, H); }
      c = trim(cv, b);
      this.cache.set(key, c);
      return c;
    }
  }
  /** Recorta pixels transparentes para economizar memória e fill-rate. */
  function trim(cv, b) {
    try {
      const x = cv.getContext('2d'), { width: W, height: H } = cv;
      const d = x.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) {
        const row = y * W * 4;
        for (let i = 0; i < W; i++) if (d[row + i * 4 + 3] > 2) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; y1 = y; }
      }
      if (x1 < 0) return { cv: null, ox: 0, oy: 0, b };
      x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
      if (x0 === 0 && y0 === 0 && x1 === W - 1 && y1 === H - 1) return { cv, ox: 0, oy: 0, b };
      const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
      out.getContext('2d').drawImage(cv, -x0, -y0);
      return { cv: out, ox: x0, oy: y0, b };
    } catch (e) { return { cv, ox: 0, oy: 0, b }; }
  }

  /* =====================================================================
   * Placeholders vetoriais (usados quando um asset não existe).
   * Desenham no espaço local do sprite (512×512 ou 1920×1080) com os tokens de cor.
   * ===================================================================== */
  const Placeholders = {
    draw(x, id, K) {
      const fn = this.byId[id] || this.byPrefix(id);
      x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = K['--text'] || '#14261A'; x.lineWidth = 4;
      fn(x, K, id);
    },
    byPrefix(id) {
      if (id.startsWith('eyes_')) return this.eyes;
      if (id.startsWith('mouth_')) return this.mouth;
      if (id.startsWith('smoke_')) return this.smoke;
      if (id.startsWith('steam_')) return this.steam;
      if (id.startsWith('splash_')) return this.splash;
      if (id.startsWith('bean')) return this.bean;
      for (const n of SCENE_IDS) if (id.startsWith(n)) return this.scene[n];
      return (x, K) => { x.fillStyle = K['--flower']; x.beginPath(); x.arc(256, 256, 40, 0, 7); x.fill(); x.stroke(); };
    },
    eyes(x, K, id) {
      x.fillStyle = K['--text']; x.strokeStyle = K['--text']; x.lineWidth = 6;
      for (const cx of [214, 298]) {
        x.beginPath();
        if (id === 'eyes_closed' || id === 'eyes_happy') { x.arc(cx, 240, 14, id === 'eyes_happy' ? Math.PI : 0.1, id === 'eyes_happy' ? 0 : Math.PI - 0.1, id === 'eyes_happy' ? false : false); x.stroke(); continue; }
        if (id === 'eyes_dizzy') { x.moveTo(cx - 12, 228); x.lineTo(cx + 12, 252); x.moveTo(cx + 12, 228); x.lineTo(cx - 12, 252); x.stroke(); continue; }
        const r = id === 'eyes_intense' || id === 'eyes_alert' || id === 'eyes_focused' ? 15 : 12;
        const squash = id === 'eyes_sleepy' || id === 'eyes_half' || id === 'eyes_waking' ? 0.45 : 1;
        x.ellipse(cx, 238, r, r * squash, 0, 0, 7); x.fill();
        x.fillStyle = K['--surface']; x.beginPath(); x.arc(cx + 4, 234, 3.5, 0, 7); x.fill(); x.fillStyle = K['--text'];
      }
    },
    mouth(x, K, id) {
      x.strokeStyle = K['--text']; x.fillStyle = K['--coffee-dark']; x.lineWidth = 5; x.beginPath();
      if (id === 'mouth_yawn' || id === 'mouth_gasp' || id === 'mouth_open') { x.ellipse(256, 290, 9, id === 'mouth_yawn' ? 13 : 9, 0, 0, 7); x.fill(); }
      else if (id === 'mouth_grin') { x.arc(256, 284, 14, 0.15, Math.PI - 0.15); x.closePath(); x.fillStyle = K['--surface']; x.fill(); x.stroke(); }
      else if (id === 'mouth_smirk') { x.moveTo(244, 288); x.quadraticCurveTo(258, 296, 270, 284); x.stroke(); }
      else { x.moveTo(246, 289); x.lineTo(266, 289); x.stroke(); }
    },
    smoke(x, K) { x.fillStyle = K['--crema']; for (const [cx, cy, r] of [[220, 320, 40], [270, 300, 52], [310, 330, 38]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.stroke(); } },
    steam(x, K) { x.strokeStyle = K['--crema']; x.lineWidth = 9; x.beginPath(); x.moveTo(256, 390); x.bezierCurveTo(220, 330, 290, 300, 250, 230); x.stroke(); },
    splash(x, K) { x.fillStyle = K['--coffee-mid']; x.beginPath(); x.ellipse(256, 340, 60, 16, 0, 0, 7); x.fill(); for (const dx of [-40, 0, 40]) { x.beginPath(); x.ellipse(256 + dx, 310, 7, 22, dx / 100, 0, 7); x.fill(); } },
    bean(x, K) { x.fillStyle = K['--coffee-dark']; x.beginPath(); x.ellipse(256, 256, 30, 20, 0.4, 0, 7); x.fill(); x.strokeStyle = K['--coffee-mid']; x.beginPath(); x.moveTo(236, 248); x.quadraticCurveTo(256, 262, 276, 262); x.stroke(); },
    scene: {
      bg_wall: (x, K, id) => { x.fillStyle = id.endsWith('dark') ? K['--bg-page'] : K['--primary']; x.fillRect(0, 0, 1920, 1080);
        x.fillStyle = K['--accent']; x.globalAlpha = 0.5; x.fillRect(90, 270, 470, 16); x.fillRect(1360, 270, 470, 16); x.globalAlpha = 1; },
      bg_window: (x, K) => { x.fillStyle = K['--lima']; x.strokeStyle = K['--accent']; x.lineWidth = 22; x.beginPath(); x.rect(645, 125, 630, 460); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(960, 125); x.lineTo(960, 585); x.moveTo(645, 365); x.lineTo(1275, 365); x.stroke(); },
      bg_counter: (x, K) => { x.fillStyle = K['--areia']; x.fillRect(0, 600, 1920, 260); x.fillStyle = K['--coffee-mid']; x.fillRect(0, 600, 1920, 14); },
      bg_lamps: (x, K) => { for (const cx of [410, 960, 1510]) { x.lineWidth = 9; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, 215); x.stroke(); x.fillStyle = K['--flower']; x.beginPath(); x.moveTo(cx - 48, 250); x.quadraticCurveTo(cx, 220, cx + 48, 250); x.lineTo(cx + 30, 276); x.lineTo(cx - 30, 276); x.closePath(); x.lineWidth = 8; x.fill(); x.stroke(); } },
      table_top: (x, K, id) => { x.fillStyle = id.endsWith('dark') ? K['--coffee-dark'] : K['--argila']; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 850); x.quadraticCurveTo(960, 825, 1920, 850); x.lineTo(1920, 1080); x.lineTo(0, 1080); x.closePath(); x.fill(); x.stroke(); },
    },
    byId: {
      cup_back: (x, K) => { x.fillStyle = K['--card']; x.beginPath(); x.moveTo(153, 130); x.quadraticCurveTo(256, 111, 359, 130); x.lineTo(337, 406); x.quadraticCurveTo(333, 438, 309, 438); x.lineTo(203, 438); x.quadraticCurveTo(179, 438, 175, 406); x.closePath(); x.fill(); x.stroke(); },
      cup_front: (x, K) => { x.fillStyle = K['--surface']; x.beginPath(); x.moveTo(151, 132); x.quadraticCurveTo(256, 111, 361, 132); x.lineTo(337, 409); x.quadraticCurveTo(334, 440, 309, 440); x.lineTo(203, 440); x.quadraticCurveTo(178, 440, 175, 409); x.closePath();
        x.moveTo(180, 171); x.quadraticCurveTo(256, 157, 332, 171); x.lineTo(320, 299); x.quadraticCurveTo(256, 311, 192, 299); x.closePath(); x.fill('evenodd'); x.stroke(); },
      cup_sleeve: (x, K) => { x.fillStyle = K['--argila']; x.beginPath(); x.moveTo(168, 315); x.quadraticCurveTo(256, 330, 344, 315); x.lineTo(336, 405); x.quadraticCurveTo(256, 420, 176, 405); x.closePath(); x.fill(); x.stroke(); },
      cup_lid: (x, K) => { x.fillStyle = K['--salvia']; x.beginPath(); x.moveTo(145, 132); x.quadraticCurveTo(151, 91, 184, 84); x.quadraticCurveTo(256, 67, 328, 84); x.quadraticCurveTo(361, 91, 367, 132); x.lineTo(354, 157); x.quadraticCurveTo(256, 174, 158, 157); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = K['--text']; x.beginPath(); x.ellipse(256, 102, 43, 10, 0, 0, 7); x.fill(); },
      headband: (x, K) => { x.fillStyle = K['--flower']; x.beginPath(); x.moveTo(150, 160); x.quadraticCurveTo(256, 145, 362, 160); x.lineTo(358, 192); x.quadraticCurveTo(256, 178, 154, 192); x.closePath(); x.fill(); x.stroke(); },
      headband_tail_L: (x, K) => { x.fillStyle = K['--flower']; x.beginPath(); x.moveTo(365, 177); x.lineTo(440, 140); x.lineTo(430, 175); x.closePath(); x.fill(); x.stroke(); },
      headband_tail_R: (x, K) => { x.fillStyle = K['--flower']; x.beginPath(); x.moveTo(365, 190); x.lineTo(430, 215); x.lineTo(412, 232); x.closePath(); x.fill(); x.stroke(); },
      arm_L: (x, K) => { x.fillStyle = K['--surface']; x.lineWidth = 4; x.beginPath(); x.moveTo(166, 316); x.quadraticCurveTo(135, 340, 128, 380); x.lineTo(146, 384); x.quadraticCurveTo(152, 352, 170, 336); x.closePath(); x.fill(); x.stroke(); x.fillStyle = K['--primary']; x.beginPath(); x.arc(134, 392, 14, 0, 7); x.fill(); x.stroke(); },
      arm_R: (x, K) => { x.fillStyle = K['--surface']; x.beginPath(); x.moveTo(346, 316); x.quadraticCurveTo(377, 340, 384, 380); x.lineTo(366, 384); x.quadraticCurveTo(360, 352, 342, 336); x.closePath(); x.fill(); x.stroke(); x.fillStyle = K['--primary']; x.beginPath(); x.arc(378, 392, 14, 0, 7); x.fill(); x.stroke(); },
      leg_L: (x, K) => { x.fillStyle = K['--surface']; x.fillRect(208, 431, 18, 36); x.strokeRect(208, 431, 18, 36); x.fillStyle = K['--coffee-dark']; x.beginPath(); x.ellipse(214, 472, 24, 9, 0, 0, 7); x.fill(); x.stroke(); },
      leg_R: (x, K) => { x.fillStyle = K['--surface']; x.fillRect(286, 431, 18, 36); x.strokeRect(286, 431, 18, 36); x.fillStyle = K['--coffee-dark']; x.beginPath(); x.ellipse(298, 472, 24, 9, 0, 0, 7); x.fill(); x.stroke(); },
      cheeks_warm: (x, K) => { x.fillStyle = K['--flower']; x.globalAlpha = 0.35; for (const cx of [196, 316]) { x.beginPath(); x.ellipse(cx, 270, 14, 8, 0, 0, 7); x.fill(); } x.globalAlpha = 1; },
      pitcher: (x, K) => { x.fillStyle = K['--surface']; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(115, 145); x.lineTo(62, 104); x.lineTo(128, 89); x.quadraticCurveTo(256, 70, 392, 139); x.quadraticCurveTo(450, 300, 393, 410); x.quadraticCurveTo(256, 470, 118, 410); x.quadraticCurveTo(70, 300, 115, 145); x.closePath(); x.fill(); x.globalAlpha = 1; x.lineWidth = 5; x.stroke(); },
      pitcher_handle: (x, K) => { x.strokeStyle = K['--salvia']; x.lineWidth = 22; x.beginPath(); x.moveTo(380, 150); x.quadraticCurveTo(470, 200, 400, 330); x.stroke(); },
      pitcher_coffee: (x, K) => { x.fillStyle = K['--coffee-dark']; x.beginPath(); x.moveTo(90, 258); x.quadraticCurveTo(256, 225, 422, 258); x.quadraticCurveTo(430, 400, 256, 432); x.quadraticCurveTo(82, 400, 90, 258); x.fill(); },
      pitcher_lid: (x, K) => { x.fillStyle = K['--primary']; x.beginPath(); x.ellipse(256, 100, 70, 22, 0, 0, 7); x.fill(); x.stroke(); },
      coffee_droplet: (x, K) => { x.fillStyle = K['--coffee-dark']; x.beginPath(); x.moveTo(256, 30); x.quadraticCurveTo(300, 100, 256, 120); x.quadraticCurveTo(212, 100, 256, 30); x.fill(); x.stroke(); },
      sweat_drop: (x, K) => { x.fillStyle = K['--crema']; x.beginPath(); x.moveTo(256, 170); x.quadraticCurveTo(320, 280, 256, 320); x.quadraticCurveTo(192, 280, 256, 170); x.fill(); x.stroke(); },
      zzz: (x, K) => { x.lineWidth = 14; x.beginPath(); for (const [cx, cy, s] of [[200, 300, 70], [300, 210, 50]]) { x.moveTo(cx - s / 2, cy - s / 2); x.lineTo(cx + s / 2, cy - s / 2); x.lineTo(cx - s / 2, cy + s / 2); x.lineTo(cx + s / 2, cy + s / 2); } x.stroke(); },
      sparkle: (x, K) => { x.fillStyle = K['--crema']; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 26 : 110; x.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); },
      exclamation: (x, K) => { x.fillStyle = K['--flower']; for (const dx of [-60, 0, 60]) { x.beginPath(); x.rect(256 + dx - 14, 150, 28, 120); x.fill(); x.stroke(); x.beginPath(); x.arc(256 + dx, 310, 15, 0, 7); x.fill(); x.stroke(); } },
      impact_star: (x, K) => { x.fillStyle = K['--flower']; x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 60 : 130; x.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); },
      speed_lines: (x, K) => { x.strokeStyle = K['--flower']; x.lineWidth = 10; x.beginPath(); for (const [y, a, b] of [[200, 120, 300], [250, 80, 260], [300, 140, 320]]) { x.moveTo(a, y); x.lineTo(b, y); } x.stroke(); },
      ui_close: (x, K) => { x.fillStyle = K['--salvia']; x.beginPath(); x.arc(256, 256, 120, 0, 7); x.fill(); x.stroke(); x.lineWidth = 26; x.beginPath(); x.moveTo(206, 206); x.lineTo(306, 306); x.moveTo(306, 206); x.lineTo(206, 306); x.stroke(); },
      ui_puddle: (x, K) => { x.fillStyle = K['--coffee-mid']; x.beginPath(); x.ellipse(256, 300, 150, 50, 0, 0, 7); x.fill(); x.stroke(); },
      ui_fab_coffee: (x, K) => { x.fillStyle = K['--surface']; x.beginPath(); x.moveTo(160, 130); x.lineTo(352, 130); x.lineTo(330, 420); x.lineTo(182, 420); x.closePath(); x.fill(); x.stroke(); x.fillStyle = K['--salvia']; x.fillRect(150, 110, 212, 30); x.strokeRect(150, 110, 212, 30); },
    },
  };

  /* =====================================================================
   * Áudio — Web Audio sintetizado, ligado por padrão (o jogador pode silenciar)
   * ===================================================================== */
  class Synth {
    constructor() { this.enabled = false; this.ctx = null; this.master = null; this.pourNode = null; this.noise = null; }
    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = CONFIG.audio.masterVolume; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      return true;
    }
    setEnabled(on) { this.enabled = on; if (on) { this.ensure(); this.ctx && this.ctx.resume(); } else { this.stopPour(); this.ctx && this.ctx.suspend(); } }
    suspend() { this.stopPour(); if (this.ctx && this.enabled) this.ctx.suspend(); }
    resume() { if (this.ctx && this.enabled) this.ctx.resume(); }
    tone(freq, dur, type = 'sine', vol = 0.3, slideTo = 0, delay = 0) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    }
    burst(dur, f0, f1, vol = 0.25, q = 1.2) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
    }
    startPour() {
      if (!this.enabled || !this.ctx || this.pourNode) return;
      const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.9;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.12);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
      this.pourNode = { s, g, f };
    }
    stopPour() {
      if (!this.pourNode || !this.ctx) { this.pourNode = null; return; }
      const t = this.ctx.currentTime, p = this.pourNode; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0.0001, t, 0.04); p.s.stop(t + 0.2);
      this.pourNode = null;
    }
    pourPitch(fill) { if (this.pourNode && this.ctx) this.pourNode.f.frequency.setTargetAtTime(600 + fill * 9, this.ctx.currentTime, 0.1); }
    plop() { this.tone(rand(380, 460), 0.12, 'sine', 0.18, 120); }
    whoosh() { this.burst(0.25, 300, 2200, 0.2, 0.8); }
    poof() { this.burst(0.35, 1200, 200, 0.3, 0.6); }
    click() { this.tone(900, 0.05, 'triangle', 0.12); }
    startle() { this.tone(500, 0.18, 'square', 0.12, 1100); }
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.22, 0, i * 0.11)); }
    lose() { [392, 370, 349, 311].forEach((f, i) => this.tone(f, i === 3 ? 0.6 : 0.28, 'sawtooth', 0.08, i === 3 ? 250 : 0, i * 0.3)); }
  }

  /* =====================================================================
   * Partículas (pool fixo, sem alocação no loop)
   * ===================================================================== */
  class Particles {
    constructor(max) {
      this.p = [];
      for (let i = 0; i < max; i++) this.p.push({ on: false, kind: '', id: '', x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 0, vr: 0, s: 1, s1: 1, life: 0, max: 1, a: 1, color: '', top: false, drag: 0 });
      this.cap = max;
    }
    spawn(kind, id, x, y, o) {
      let n = 0; for (const q of this.p) if (q.on) n++;
      if (n >= this.cap) return null;
      const q = this.p.find((e) => !e.on);
      if (!q) return null;
      q.on = true; q.kind = kind; q.id = id; q.x = x; q.y = y;
      q.vx = o.vx || 0; q.vy = o.vy || 0; q.g = o.g || 0; q.r = o.r || 0; q.vr = o.vr || 0; q.s = o.s || 1; q.s1 = o.s1 == null ? q.s : o.s1;
      q.life = 0; q.max = o.life || 1; q.a = o.a == null ? 1 : o.a; q.color = o.color || ''; q.top = !!o.top; q.drag = o.drag || 0;
      return q;
    }
    clear() { for (const q of this.p) q.on = false; }
    update(dt) {
      for (const q of this.p) {
        if (!q.on) continue;
        q.life += dt; if (q.life >= q.max) { q.on = false; continue; }
        q.vy += q.g * dt; if (q.drag) { q.vx *= 1 - q.drag * dt; q.vy *= 1 - q.drag * dt; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
      }
    }
  }

  /* =====================================================================
   * Jogo
   * ===================================================================== */
  const WINDOW_CLIP = 'M180 171 Q256 157 332 171 L320 299 Q256 311 192 299 Z';
  /* Olhos brancos com pupila preta, desenhados em código para a pupila seguir a jarra.
   * Formas iguais às dos SVGs de olhos (espaço 512). e = elipse [cx, cy, rx, ry]; d = contorno (pálpebra).
   * p = centro da pupila [x, y], r = raio da pupila, mx/my = quanto a pupila pode andar, brow = sobrancelhas. */
  const EYE_SHAPES = {
    eyes_open:    { L: { e: [204, 237, 27, 35] }, R: { e: [308, 237, 27, 35] }, r: 12, mx: 10, my: 13 },
    eyes_alert:   { L: { e: [204, 237, 25, 32] }, R: { e: [308, 237, 25, 32] }, r: 10.5, mx: 10, my: 12 },
    eyes_focused: { L: { e: [204, 239, 25, 31] }, R: { e: [308, 239, 25, 31] }, r: 9.5, mx: 10, my: 11,
      brow: 'M174 201 L228 218 M338 201 L284 218', browW: 7 },
    eyes_intense: { L: { e: [204, 239, 29, 37] }, R: { e: [308, 239, 29, 37] }, r: 8, mx: 14, my: 16,
      brow: 'M174 199 L226 213 M338 199 L286 213', browW: 6 },
    eyes_waking:  { L: { d: 'M174 231 Q201 211 231 231 L229 254 Q201 263 177 251 Z', p: [203, 243] },
                    R: { d: 'M281 231 Q311 211 338 231 L335 251 Q311 263 283 254 Z', p: [309, 243] }, r: 9, mx: 11, my: 3 },
    eyes_half:    { L: { d: 'M174 218 Q202 199 231 220 L227 247 Q202 258 178 244 Z', p: [203, 236] },
                    R: { d: 'M281 220 Q310 199 338 218 L334 244 Q310 258 285 247 Z', p: [309, 236] }, r: 10, mx: 11, my: 4 },
    eyes_sleepy:  { L: { d: 'M176 226 Q202 202 229 225 L229 246 Q202 255 176 242 Z', p: [203, 240] },
                    R: { d: 'M283 225 Q310 202 336 226 L336 242 Q310 255 283 246 Z', p: [309, 240] }, r: 8, mx: 10, my: 2,
      lid: 'M176 226 Q202 202 229 225 M283 225 Q310 202 336 226' },
  };
  for (const k in EYE_SHAPES) {
    const E = EYE_SHAPES[k];
    for (const side of ['L', 'R']) {
      const o = E[side], path = new Path2D();
      if (o.e) { path.ellipse(o.e[0], o.e[1], o.e[2], o.e[3], 0, 0, Math.PI * 2); o.p = [o.e[0], o.e[1]]; }
      else path.addPath(new Path2D(o.d));
      o.path = path;
    }
    if (E.brow) E.browPath = new Path2D(E.brow);
    if (E.lid) E.lidPath = new Path2D(E.lid);
  }
  const FEET_Y = 478, MOUTH_Y = 102, SPOUT = { x: 62, y: 104 }, PITCHER_PIVOT = { x: 256, y: 145 };

  class Game {
    constructor(ui) {
      this.ui = ui; this.assets = ui.assets; this.audio = ui.audio;
      this.particles = new Particles(CONFIG.particles.max);
      this.windowPath = new Path2D(WINDOW_CLIP);
      this.screen = 'closed'; this.time = 0; this.rs = 1;
      this.D = { fleeSpeed: 0, reaction: 0, detectRadius: 0, dodgeDistance: 0, cooldown: 0, spillCapacity: 0, spillMultiplier: 0, stage: CONFIG.stages[0], stageIndex: 0 };
      this.reduced = false;
      this.pointer = { x: 640, y: 200, has: false, touch: false, down: false, nx: 0, ny: 0 };
      this.keys = { left: false, right: false, up: false, down: false, pour: false };
      this.par = { x: 0, y: 0 };
      this.themeMix = 0; this.themeTarget = 0;
      // Poças
      this.puddles = []; for (let i = 0; i < CONFIG.puddles.max; i++) this.puddles.push({ on: false, x: 0, y: 0, r: 0, tr: 0, seed: 0 });
      // Fio de café (ring buffer)
      this.stream = []; for (let i = 0; i < CONFIG.stream.maxPoints; i++) this.stream.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, seq: 0, py: 0 });
      this.streamSeq = 0; this.emitAcc = 0; this.emitting = false;
      // Poeira na luz da janela
      this.dust = []; for (let i = 0; i < CONFIG.particles.dustMotes; i++) this.dust.push({ x: rand(440, 840), y: rand(90, 380), vx: rand(-4, 4), vy: rand(-6, -1), ph: rand(0, 6), r: rand(1, 2.4) });
      this.lastSplash = 0;
      this.fill = 0; this.spill = 0; this.fgOff = { x: 0, y: 0 }; this.touchOffsetStage = 0;
      this.makeCup(); this.makePitcher(); this.updateDifficulty();
    }

    /** Parâmetros atuais (contínuos pelo café) + estado de humor. Sem alocação. */
    get L() { return this.D; }
    updateDifficulty() {
      const A = CONFIG.difficulty.anchors, f = clamp(this.fill, 0, 100), D = this.D;
      let i = 0; while (i < A.length - 2 && f > A[i + 1].fill) i++;
      const a = A[i], b = A[i + 1], t = Ease.inOutSine(clamp((f - a.fill) / (b.fill - a.fill), 0, 1));
      D.fleeSpeed = lerp(a.fleeSpeed, b.fleeSpeed, t); D.reaction = lerp(a.reaction, b.reaction, t);
      D.detectRadius = lerp(a.detectRadius, b.detectRadius, t); D.dodgeDistance = lerp(a.dodgeDistance, b.dodgeDistance, t);
      D.cooldown = lerp(a.cooldown, b.cooldown, t);
      D.spillCapacity = CONFIG.difficulty.spillCapacity; D.spillMultiplier = CONFIG.difficulty.spillMultiplier;
      let si = 0; for (let k = 0; k < CONFIG.stages.length; k++) if (f >= CONFIG.stages[k].from) si = k;
      const st = CONFIG.stages[si];
      D.style = st.style; D.nap = st.nap; D.name = st.name; D.tokenColor = st.tokenColor;
      if (si !== D.stageIndex) { const up = si > D.stageIndex; D.stageIndex = si; D.stage = st; if (up && this.screen === 'playing') this.onStageUp(st); }
      D.stage = st;
    }
    /** Reação visível quando ele sobe de humor: susto, pulinho e aviso. */
    onStageUp(st) {
      const c = this.cup;
      c.exclaim = 1; c.squash.v -= 4; c.tailL.v -= 10; c.tailR.v -= 8;
      if (!c.dodge && !c.air && c.state !== 'notice') { c.air = true; c.vh = 340; }
      if (c.state === 'sleeping') { this.setState('idle'); c.cooldown = 0.3; }
      if (!c.dodge) c.napTimer = st.nap ? st.nap.every * rand(0.75, 1.25) : 0;
      if (st.id === 'overdrive') { const m = this.cupMouth(); this.spawnBurst('energy_spark', c.x, m.y - 20, 0.2); }
      this.audio.startle();
      this.ui.onStage(st);
    }

    /* ---------- Entidades ---------- */
    makeCup() {
      this.cup = {
        x: 640, z: 0.55, h: 0, vh: 0, air: false, vx: 0, lastX: 640,
        state: 'idle', stateT: 0, cooldown: 1, napTimer: 0, napLeft: 0, hitT: 0, slowed: false, hitRecent: 0,
        dodge: null, intro: false, endT: 0,
        squash: new Spring(1, 340, 13), lean: new Spring(0, 120, 12), facing: new Spring(1, 260, 22),
        armL: new Spring(0, 90, 8), armR: new Spring(0, 90, 8), tailL: new Spring(0, 60, 5), tailR: new Spring(0, 55, 4.5),
        legPh: 0, blinkT: 2, blinking: 0, yawnT: 5, yawning: 0, eyeDX: 0, eyeDY: 0,
        slosh: new Spring(0, 70, 4), ripple: 0, visible: 1, tauntLine: '', winkT: 0, feint: 0, startle: 0,
        exclaim: 0, zzzT: 0, sweatT: 0, steamT: 0,
      };
    }
    makePitcher() {
      this.pitcher = {
        x: new Spring(300, CONFIG.pitcher.followStiffness, CONFIG.pitcher.followDamping),
        y: new Spring(180, CONFIG.pitcher.followStiffness, CONFIG.pitcher.followDamping),
        ang: new Spring(0, 140, 16), alpha: new Spring(0, 60, 14), pourT: 0, pouring: false, steamT: 0,
        spoutX: 0, spoutY: 0, pvx: 0,
      };
    }
    groundY(z) { return lerp(CONFIG.table.yFar, CONFIG.table.yNear, z); }
    depthScale(z) { return 1 + (z - 0.5) * 2 * CONFIG.table.depthScale; }
    cupScale() { return CONFIG.cup.scale * this.depthScale(this.cup.z); }
    cupMouth() {
      const c = this.cup, s = this.cupScale() * c.squash.x;
      return { x: c.x, y: this.groundY(c.z) - c.h - (FEET_Y - MOUTH_Y) * s };
    }

    /* ---------- Fluxo de rodada ---------- */
    resetRound() {
      this.fill = 0; this.spill = 0; this.minAnnounced = false; this.endResult = null; this.endT = 0;
      this.puddles.forEach((p) => (p.on = false)); this.stream.forEach((p) => (p.on = false));
      this.particles.clear(); this.emitting = false; this.audio.stopPour();
      const c = this.cup;
      c.x = 640; c.z = 0.55; c.h = 0; c.vh = 0; c.air = false; c.state = 'idle'; c.stateT = 0; c.cooldown = 0.9; c.dodge = null;
      c.hitT = 0; c.slowed = false; c.visible = 1; c.squash.snap(1); c.lean.snap(0); c.facing.snap(1); c.exclaim = 0;
      this.D.stageIndex = 0; this.updateDifficulty();
      c.napTimer = this.L.nap ? this.L.nap.every * rand(0.7, 1.3) : 0; c.napLeft = 0; c.intro = false;
      const p = this.pitcher; p.x.snap(this.pointer.has ? clamp(this.pointer.x, 80, 1200) : 300); p.y.snap(180); p.ang.snap(0); p.pouring = false;
    }
    setIntro() {
      this.screen = 'intro'; this.resetRound();
      const c = this.cup; c.state = 'sleeping'; c.intro = true; c.napLeft = 1e9; this.pitcher.alpha.t = 0; this.pitcher.alpha.snap(0);
    }
    beginStart() { // "Iniciar": acorda de susto
      this.screen = 'starting'; this.startT = 0;
      const c = this.cup; c.intro = false; c.napLeft = 0; c.state = 'recover'; c.stateT = 0;
      c.air = true; c.vh = 760; c.squash.v -= 6; c.startle = 0.9; c.exclaim = 1;
      c.tailL.v -= 14; c.tailR.v -= 12; c.armL.v += 12; c.armR.v -= 12;
      this.spawnBurst('impact_star', c.x, this.cupMouth().y - 30, 0.18);
      this.audio.startle();
    }
    beginPlay() { this.screen = 'playing'; this.pitcher.alpha.t = 1; this.cup.cooldown = 0.6; }
    endRound(result) {
      if (this.endResult) return;
      this.endResult = result; this.screen = 'ending'; this.endT = 0;
      this.pitcher.pouring = false; this.audio.stopPour(); this.pitcher.alpha.t = 0; this.ui.el.satisfied.hidden = true;
      const c = this.cup; c.state = result === 'lose' ? 'lose' : 'win'; c.stateT = 0; c.dodge = null; c.visible = 1;
      if (c.h > 0) c.air = true;
      if (result === 'full') { this.confetti(); this.audio.win(); this.ui.bubble(T.full, 1.6); }
      else if (result === 'satisfied') { c.air = true; c.vh = 380; this.audio.win(); }
      else { this.audio.lose(); this.ui.bubble(T.lose, 1.8); }
    }

    /* ---------- Input ---------- */
    setPointer(sx, sy, touch) {
      const p = this.pointer;
      p.x = sx - this.fgOff.x; p.y = sy - this.fgOff.y - (touch ? this.touchOffsetStage : 0);
      p.has = true; p.touch = touch;
      p.nx = clamp(sx / 640 - 1, -1, 1); p.ny = clamp(sy / 360 - 1, -1, 1);
    }

    /* ---------- Loop ---------- */
    update(dt) {
      this.time += dt;
      const red = this.reduced;
      // parallax suavizado
      const k = red ? 0 : 1;
      this.par.x += (this.pointer.nx * k - this.par.x) * Math.min(1, dt * 4);
      this.par.y += (this.pointer.ny * k - this.par.y) * Math.min(1, dt * 4);
      this.fgOff = { x: -this.par.x * CONFIG.parallax.foreground, y: -this.par.y * CONFIG.parallax.foreground * 0.5 };
      // crossfade de tema
      const step = dt / (CONFIG.scene.themeCrossfadeMs / 1000);
      if (this.themeMix < this.themeTarget) this.themeMix = Math.min(this.themeTarget, this.themeMix + step);
      else if (this.themeMix > this.themeTarget) this.themeMix = Math.max(this.themeTarget, this.themeMix - step);

      if (this.screen === 'starting') { this.startT += dt; if (this.startT >= CONFIG.timing.startDelay) { this.beginPlay(); this.ui.onPlayStart(); } }
      this.updateDifficulty();
      this.updatePitcher(dt);
      this.updateStream(dt);
      this.updateCup(dt);
      this.updatePuddles(dt);
      this.particles.update(dt);
      this.updateAmbient(dt);

      if (this.screen === 'playing') {
        if (this.fill >= CONFIG.fill.minimumToFinish && !this.minAnnounced) { this.minAnnounced = true; this.ui.showSatisfied(); }
        if (this.fill >= 100) { this.fill = 100; this.endRound('full'); }
        else if (this.spill >= this.L.spillCapacity) { this.spill = this.L.spillCapacity; this.endRound('lose'); }
      }
      if (this.screen === 'ending') {
        this.endT += dt;
        const delay = this.endResult === 'full' ? CONFIG.timing.winModalDelay : this.endResult === 'lose' ? CONFIG.timing.loseModalDelay : CONFIG.timing.satisfiedModalDelay;
        if (this.endT >= delay) { this.screen = 'end'; this.ui.showEnd(this.endResult); }
      }
    }

    updatePitcher(dt) {
      const P = this.pitcher, C = CONFIG.pitcher, pt = this.pointer, playing = this.screen === 'playing';
      // teclado
      if (playing) {
        const kx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0), ky = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
        if (kx || ky) { pt.x = clamp(pt.x + kx * C.keyboardSpeed * dt, 40, 1240); pt.y = clamp(pt.y + ky * C.keyboardSpeed * dt, C.minY, C.maxY); pt.has = true; }
      }
      const tx = clamp(pt.x, 40, 1240), ty = clamp(pt.y, C.minY, C.maxY);
      // posição seguida pelo bico (spring = atraso suave e arcos naturais)
      const ox = P.x.x; P.x.t = tx; P.y.t = ty; P.x.step(dt); P.y.step(dt);
      P.pvx = (P.x.x - ox) / Math.max(dt, 1e-4);
      P.alpha.step(dt);
      const wantPour = playing && (pt.down || this.keys.pour);
      if (wantPour && !P.pouring) { P.pouring = true; P.pourT = 0; }
      if (!wantPour && P.pouring) { // corta o fio com uma gota final
        P.pouring = false;
        if (this.emitting) this.particles.spawn('drop', 'coffee_droplet', P.spoutX, P.spoutY + 6, { vx: P.pvx * 0.2, vy: 120, g: CONFIG.stream.gravity, s: 0.055, life: 1.2 });
      }
      if (P.pouring) P.pourT += dt;
      // ângulo: antecipação (inclina para trás) → servir (~35°) + inclinação pela velocidade
      let target = 0;
      if (P.pouring) target = P.pourT < C.anticipationTime ? C.anticipationAngle : C.pourAngle;
      target += clamp(-P.pvx * C.tiltPerVelocity, -C.maxTilt, C.maxTilt);
      P.ang.t = target * DEG; P.ang.step(dt);
      // posição do bico no mundo (o bico fica no ponto seguido)
      P.spoutX = P.x.x; P.spoutY = P.y.x;
      // vapor da jarra
      P.steamT -= dt;
      if (P.alpha.x > 0.5 && P.steamT <= 0) {
        P.steamT = this.reduced ? 1.6 : 0.7;
        const top = this.pitcherWorld(256, 90);
        this.particles.spawn('steam', 'steam_0' + (1 + ((Math.random() * 3) | 0)), top.x + rand(-10, 10), top.y, { vy: -30, vx: rand(-6, 6), s: 0.16, s1: 0.22, life: 1.6, a: 0.55 });
      }
      const nowEmit = P.pouring && P.ang.x < CONFIG.stream.startAngle * DEG && P.alpha.x > 0.3;
      if (nowEmit && !this.emitting) this.audio.startPour();
      if (!nowEmit && this.emitting) this.audio.stopPour();
      this.emitting = nowEmit;
      if (this.emitting) this.audio.pourPitch(this.fill);
    }
    /** Converte um ponto local da jarra (512) para o mundo. O bico é a origem seguida. */
    pitcherWorld(lx, ly) {
      const P = this.pitcher, s = CONFIG.pitcher.scale, a = P.ang.x, ca = Math.cos(a), sa = Math.sin(a);
      // pivô no mundo de forma que o bico rotacionado caia em (spoutX, spoutY)
      const sx = (SPOUT.x - PITCHER_PIVOT.x) * s, sy = (SPOUT.y - PITCHER_PIVOT.y) * s;
      const px = P.spoutX - (sx * ca - sy * sa), py = P.spoutY - (sx * sa + sy * ca);
      const dx = (lx - PITCHER_PIVOT.x) * s, dy = (ly - PITCHER_PIVOT.y) * s;
      return { x: px + dx * ca - dy * sa, y: py + dx * sa + dy * ca, px, py };
    }

    updateStream(dt) {
      const S = CONFIG.stream, P = this.pitcher;
      if (this.emitting) {
        this.emitAcc += dt * S.emitRate;
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          const q = this.stream.find((e) => !e.on) || this.stream.reduce((a, b) => (a.seq < b.seq ? a : b));
          q.on = true; q.x = P.spoutX - 2; q.y = P.spoutY + 2; q.py = q.y; q.vx = P.pvx * 0.25 - 26; q.vy = 40 + Math.abs(P.ang.x) * 40; q.seq = ++this.streamSeq;
        }
      } else this.emitAcc = 0;
      const playing = this.screen === 'playing';
      const c = this.cup, m = this.cupMouth(), s = this.cupScale(), gy = this.groundY(c.z);
      const tol = CONFIG.fill.mouthTolerance * this.depthScale(c.z);
      const bodyHalf = 98 * s, bodyTop = m.y + 25 * s;
      let hitCup = false;
      for (const q of this.stream) {
        if (!q.on) continue;
        q.py = q.y; q.vy += S.gravity * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 0.8 * dt;
        const vol = 1 / S.emitRate;
        // boca do copo
        if (c.visible > 0.5 && q.py < m.y && q.y >= m.y && Math.abs(q.x - m.x) <= tol) {
          q.on = false; hitCup = true;
          if (playing) this.fill = Math.min(100, this.fill + CONFIG.fill.ratePerSecond * vol);
          continue;
        }
        // corpo do copo (escorre e conta como derramado)
        if (c.visible > 0.5 && q.y > bodyTop && q.y < gy - c.h && Math.abs(q.x - c.x) < bodyHalf) {
          q.on = false; hitCup = true;
          if (playing) this.spill += CONFIG.spill.unitsPerSecond * this.L.spillMultiplier * vol;
          this.land(q.x + Math.sign(q.x - c.x) * bodyHalf, gy, true);
          continue;
        }
        // mesa
        if (q.y >= gy) {
          q.on = false;
          if (playing) this.spill += CONFIG.spill.unitsPerSecond * this.L.spillMultiplier * vol;
          this.land(q.x, gy, false);
        }
      }
      // gota final também conta
      for (const q of this.particles.p) {
        if (!q.on || q.kind !== 'drop') continue;
        if (Math.abs(q.x - m.x) <= tol && q.y >= m.y && q.y - q.vy * dt < m.y) { q.on = false; if (playing) this.fill = Math.min(100, this.fill + 0.4); this.audio.plop(); }
        else if (q.y >= gy) { q.on = false; this.land(q.x, gy, false); this.audio.plop(); }
      }
      if (hitCup) { c.hitT += dt; c.hitRecent = 0.12; c.ripple = Math.min(1, c.ripple + dt * 4); }
      else { c.hitRecent -= dt; if (c.hitRecent <= 0) c.hitT = Math.max(0, c.hitT - dt * 2); }
      if (c.hitT > CONFIG.cup.hitSlowAfter) c.slowed = true;
    }
    land(x, y, fromCup) {
      // poça: cresce a mais próxima ou cria uma nova
      const P = CONFIG.puddles; let best = null, bd = 1e9;
      for (const p of this.puddles) { if (!p.on) continue; const d = Math.abs(p.x - x) + Math.abs(p.y - y) * 2; if (d < p.r * 0.8 + P.mergeDistance && d < bd) { bd = d; best = p; } }
      if (best) best.tr = Math.min(P.maxRadius, best.tr + P.growth * (1 - best.tr / (P.maxRadius * 1.3)));
      else {
        const p = this.puddles.find((e) => !e.on) || this.puddles.reduce((a, b) => (a.r < b.r ? a : b));
        p.on = true; p.x = x; p.y = y + rand(-2, 4); p.r = 2; p.tr = 9; p.seed = Math.random() * 10;
      }
      if (this.time - this.lastSplash > 0.11) {
        this.lastSplash = this.time;
        this.particles.spawn('splash', 'splash_01', x, y, { s: 0.09, life: 0.3 });
        if (!this.reduced) for (let i = 0; i < 2; i++) this.particles.spawn('drop', 'coffee_droplet', x, y - 4, { vx: rand(-90, 90), vy: rand(-260, -140), g: 1400, s: 0.03, life: 0.45, a: 0.9 });
        if (Math.random() < 0.35) this.audio.plop();
      }
    }
    updatePuddles(dt) { for (const p of this.puddles) if (p.on) p.r += (p.tr - p.r) * Math.min(1, dt * 5); }

    /* ---------- Copinho: máquina de estados ---------- */
    setState(s) { const c = this.cup; c.state = s; c.stateT = 0; }
    updateCup(dt) {
      const c = this.cup, L = this.L, P = this.pitcher, playing = this.screen === 'playing';
      const heavy = this.fill / 100;
      const exag = 1 + heavy * 0.8;
      c.stateT += dt; c.cooldown -= dt;
      const m = this.cupMouth();
      const dist = Math.hypot(P.spoutX - m.x, (P.spoutY - m.y) * 0.6);
      const danger = playing && P.alpha.x > 0.5 && dist < L.detectRadius;
      const away = Math.sign(c.x - P.spoutX) || (Math.random() < 0.5 ? -1 : 1);
      let leanT = 0, squashT = 1, armLT = 0.08, armRT = -0.08;

      // olhos seguem o ponteiro / a jarra
      const lookX = P.alpha.x > 0.3 ? P.spoutX : this.pointer.x, lookY = P.alpha.x > 0.3 ? P.spoutY : this.pointer.y;
      c.eyeDX += (clamp((lookX - c.x) / 260, -1, 1) * 7 - c.eyeDX) * Math.min(1, dt * 8);
      c.eyeDY += (clamp((lookY - m.y) / 260, -1, 1) * 4 - c.eyeDY) * Math.min(1, dt * 8);

      // cochilo aleatório (humores com nap)
      if (playing && L.nap && (c.state === 'idle' || c.state === 'taunt')) {
        c.napTimer -= dt;
        if (c.napTimer <= 0) { this.setState('sleeping'); c.napLeft = L.nap.duration; c.napTimer = L.nap.every * rand(0.75, 1.25); }
      }

      switch (c.state) {
        case 'sleeping': {
          c.napLeft -= dt;
          squashT = 1 + Math.sin(this.time * 2) * 0.025; leanT = 0.07 + Math.sin(this.time * 1.1) * 0.02;
          armLT = 0.02; armRT = -0.02;
          c.zzzT -= dt;
          if (c.zzzT <= 0) { c.zzzT = 1.1; this.particles.spawn('float', 'zzz', c.x + 30, m.y - 10, { vx: 14, vy: -28, s: 0.08, s1: 0.13, life: 1.6, a: 0.9 }); }
          if (c.napLeft <= 0 && !c.intro) { this.setState('idle'); c.squash.v += 3; c.cooldown = 0.15; }
          break;
        }
        case 'idle': case 'taunt': case 'being_filled': {
          if (c.state === 'idle' && c.hitRecent > 0 && playing) this.setState('being_filled');
          if (c.state === 'being_filled') {
            squashT = 0.94; armLT = 0.6; armRT = -0.6;
            if (c.hitRecent <= 0) this.setState('idle');
          }
          // respiração e postura por nível
          const breath = Math.sin(this.time * (L.style === 'walk' ? 1.6 : 2.4)) * 0.018;
          squashT *= 1 + breath;
          if (L.style === 'walk') leanT = Math.sin(this.time * 0.9) * 0.05 + 0.03; // cabeça pendendo
          if (L.style === 'ninja') { armLT = 0.85; armRT = -0.85; squashT *= 0.96; }
          if (L.style === 'hop') { armLT = 0.25; armRT = -0.25; }
          // provocação
          if (c.state === 'idle' && playing && c.stateT > 1.2 && dist > L.detectRadius * 1.15 && Math.random() < CONFIG.cup.tauntChancePerSecond * dt) {
            this.setState('taunt'); c.feint = L.style !== 'walk' && Math.random() < CONFIG.cup.feintChance ? (Math.random() < 0.5 ? -1 : 1) : 0;
            c.tauntLine = T.tauntLines[(Math.random() * T.tauntLines.length) | 0];
            this.ui.bubble(c.tauntLine, 1.1);
          }
          if (c.state === 'taunt') {
            armRT = -1.9 + Math.sin(this.time * 14) * 0.35; // aceno
            if (c.feint) { const f = Math.sin(Math.min(1, c.stateT / 0.5) * Math.PI); leanT = c.feint * 0.22 * f; squashT = 1 - 0.12 * f; }
            if (c.stateT > 1.2) this.setState('idle');
          }
          if (danger && c.cooldown <= 0) { this.setState('notice'); c.exclaim = 1; c.tailL.v += 10 * -away; c.tailR.v += 8 * -away; this.audio.click(); }
          break;
        }
        case 'notice': { // antecipação: agacha e inclina para o lado da jarra
          const t = clamp(c.stateT / Math.max(0.08, L.reaction), 0, 1);
          squashT = 1 - 0.2 * Ease.outCubic(t) * exag; leanT = -away * 0.14 * Ease.outCubic(t);
          armLT = 1.1; armRT = -1.1;
          if (c.stateT >= L.reaction) this.startDodge(away);
          break;
        }
        case 'dodge': {
          this.stepDodge(dt);
          leanT = clamp(c.vx * 0.0007, -0.3, 0.3);
          armLT = 0.5 + clamp(-c.vx * 0.002, -0.6, 0.9); armRT = -0.5 + clamp(-c.vx * 0.002, -0.9, 0.6);
          if (L.style === 'ninja') { armLT = 1.3; armRT = -1.3; }
          break;
        }
        case 'recover': {
          const dur = L.style === 'walk' ? 0.45 : L.style === 'hop' ? 0.32 : 0.2;
          squashT = 1; armLT = 0.3; armRT = -0.3;
          if (c.stateT >= dur && !c.air) { this.setState('idle'); c.cooldown = L.cooldown; c.slowed = c.hitT > CONFIG.cup.hitSlowAfter; }
          break;
        }
        case 'win': {
          armLT = 2.3 + Math.sin(this.time * 10) * 0.2; armRT = -2.3 - Math.sin(this.time * 10) * 0.2;
          if (!c.air && this.endResult === 'full' && c.stateT % 0.7 < dt) { c.air = true; c.vh = 420; }
          if (c.stateT % 0.5 < dt) this.particles.spawn('float', 'sparkle', c.x + rand(-60, 60), m.y + rand(-30, 30), { vy: -20, s: 0.02, s1: 0.09, life: 0.7, vr: 2 });
          break;
        }
        case 'lose': { // dancinha de deboche
          const beat = this.time * 7;
          leanT = Math.sin(beat) * 0.28; armLT = 1.4 + Math.sin(beat) * 0.8; armRT = -1.4 + Math.sin(beat) * 0.8;
          if (!c.air && c.stateT % 0.43 < dt) { c.air = true; c.vh = 260; }
          break;
        }
      }

      // física vertical (pulos fora da esquiva)
      if (c.air) {
        c.vh -= 2200 * dt; c.h += c.vh * dt;
        if (c.h <= 0) { c.h = 0; c.air = false; c.squash.v -= Math.min(9, Math.abs(c.vh) * 0.009) * exag; this.landingDust(); c.vh = 0; }
      }
      // estica no ar, mantendo o volume (sx = 1/sy)
      const airStretch = c.air || (c.dodge && c.h > 2) ? 1 + clamp(Math.abs(c.vh) / 2600, 0, 0.14) : 1;
      c.squash.t = squashT * airStretch; c.squash.step(dt);
      c.lean.t = leanT; c.lean.step(dt);
      c.armL.t = armLT; c.armR.t = armRT; c.armL.step(dt); c.armR.step(dt);
      // faixa: follow-through com a velocidade + balanço (forte no estilo ninja)
      const sway = (L.style === 'ninja' ? 0.22 : L.style === 'hop' ? 0.12 : 0.06) * Math.sin(this.time * (L.style === 'ninja' ? 9 : 4));
      c.tailL.t = clamp(-c.vx * 0.0016, -0.7, 0.7) * c.facing.x + sway; c.tailR.t = clamp(-c.vx * 0.0014, -0.6, 0.6) * c.facing.x + sway * 0.8;
      c.tailL.step(dt); c.tailR.step(dt);
      // virar para o lado do movimento
      if (Math.abs(c.vx) > 40) c.facing.t = c.vx > 0 ? -1 : 1;
      c.facing.step(dt);
      // líquido: continua o movimento (slosh) depois que o corpo para
      const acc = (c.vx - (c.prevVx || 0)) / Math.max(dt, 1e-4); c.prevVx = c.vx;
      c.slosh.t = clamp(-acc * 0.00006, -0.12, 0.12); c.slosh.step(dt);
      c.ripple = Math.max(0, c.ripple - dt * 1.5);
      // olhos: piscar e bocejo
      c.blinkT -= dt; if (c.blinkT <= 0) { c.blinking = 0.12; c.blinkT = rand(2.2, 5); }
      c.blinking = Math.max(0, c.blinking - dt);
      if (L.stage.yawns && (c.state === 'idle') && playing) { c.yawnT -= dt; if (c.yawnT <= 0) { c.yawning = 1.3; c.yawnT = rand(5, 8); } }
      c.yawning = Math.max(0, c.yawning - dt);
      c.startle = Math.max(0, c.startle - dt); c.exclaim = Math.max(0, c.exclaim - dt * 1.6);
      // pernas
      const moving = Math.abs(c.vx) > 10 && !c.air && c.h < 3;
      c.legPh += dt * (moving ? Math.min(22, 6 + Math.abs(c.vx) * 0.04) : 0);
      // suor no estilo ninja/sendo servido, vapor do café
      c.sweatT -= dt;
      if ((c.state === 'being_filled' || (c.state === 'dodge' && L.style === 'ninja')) && c.sweatT <= 0) { c.sweatT = 0.5; this.particles.spawn('float', 'sweat_drop', c.x - 40 * c.facing.x, m.y + 20, { vx: -30 * c.facing.x, vy: -40, g: 300, s: 0.05, life: 0.6 }); }
      c.steamT -= dt;
      if (this.fill > 15 && c.steamT <= 0) { c.steamT = this.reduced ? 2 : 1.1; this.particles.spawn('steam', 'steam_0' + (1 + ((Math.random() * 3) | 0)), m.x + rand(-12, 12), m.y - 4, { vy: -26, s: 0.12, s1: 0.18, life: 1.5, a: 0.5 }); }
      if (c.state !== 'dodge') c.vx *= Math.max(0, 1 - dt * 10);
    }
    startDodge(away) {
      const c = this.cup, L = this.L, T0 = CONFIG.table, P = this.pitcher;
      let dir = away, dist = L.dodgeDistance * rand(0.85, 1.15);
      const room = dir > 0 ? T0.xMax - c.x : c.x - T0.xMin;
      let teleport = !!L.stage.teleport && Math.random() < CONFIG.cup.teleportChance;
      if (room < dist * 0.45) { // encurralado: passa por baixo da jarra para o outro lado
        dir = -dir; dist = Math.max(dist, Math.abs(c.x - P.spoutX) + L.dodgeDistance * 0.6);
        if (L.stage.teleport) teleport = true;
      }
      if (teleport) dist = CONFIG.cup.teleportDistance * rand(0.9, 1.1);
      const tx = clamp(c.x + dir * dist, T0.xMin, T0.xMax);
      const tz = clamp(c.z + rand(-CONFIG.cup.jitterDepth, CONFIG.cup.jitterDepth), 0, 1);
      const d = Math.abs(tx - c.x);
      c.dodge = { x0: c.x, z0: c.z, x1: tx, z1: tz, t: 0, dist: d, style: teleport ? 'teleport' : L.style,
        spin: L.style === 'ninja' && !teleport && Math.random() < CONFIG.cup.spinChance ? (dir > 0 ? 1 : -1) : 0,
        wob: rand(-1, 1), hops: Math.max(1, Math.round(d / 95)), vanished: false };
      c.dodgeSpeedFactor = c.slowed ? CONFIG.cup.hitSlowFactor : 1;
      this.setState('dodge');
      c.squash.v += 5; // impulso de saída (estica)
      if (teleport) { this.smoke(c.x, this.groundY(c.z)); this.audio.poof(); }
      else this.audio.whoosh();
    }
    stepDodge(dt) {
      const c = this.cup, D = c.dodge, L = this.L;
      if (!D) { this.setState('recover'); return; }
      const speed = L.fleeSpeed * c.dodgeSpeedFactor;
      const dur = D.style === 'teleport' ? 0.34 : Math.max(0.22, D.dist / speed);
      const ox = c.x;
      D.t = Math.min(1, D.t + dt / dur);
      const p = D.t, e = Ease.inOutCubic(p);
      if (D.style === 'teleport') {
        // some na fumaça e reaparece
        c.visible = p < 0.45 ? 1 - p / 0.15 : p < 0.55 ? 0 : 1;
        c.visible = clamp(c.visible, 0, 1);
        if (p >= 0.5 && !D.vanished) { D.vanished = true; c.x = D.x1; c.z = D.z1; this.smoke(c.x, this.groundY(c.z)); c.squash.snap(0.7); c.squash.v = 6; }
        c.h = 0;
        if (p >= 1) { c.visible = 1; c.dodge = null; c.vx = 0; this.setState('recover'); }
        return;
      }
      // trajetória curva e nunca reta: profundidade oscila e há pequena variação lateral
      c.x = lerp(D.x0, D.x1, e) + Math.sin(p * Math.PI * 3) * 5 * D.wob;
      c.z = clamp(lerp(D.z0, D.z1, e) + Math.sin(p * Math.PI) * 0.22 * D.wob, 0, 1);
      const prevH = c.h;
      if (D.style === 'walk') c.h = Math.abs(Math.sin(p * Math.PI * Math.max(2, D.hops * 2))) * 5;
      else if (D.style === 'hop') {
        const hp = (p * D.hops) % 1; c.h = Math.sin(hp * Math.PI) * 34 * (0.8 + 0.2 * (1 - this.fill / 100));
        if (prevH > 4 && c.h < prevH && c.h < 3) c.squash.v -= 3.5 * (1 + this.fill / 100);
      } else { // ninja: salto em arco, giro opcional
        c.h = Math.sin(p * Math.PI) * Math.min(150, 50 + D.dist * 0.35);
        c.spin = D.spin ? Ease.inOutCubic(p) * Math.PI * 2 * D.spin : 0;
      }
      c.vh = (c.h - prevH) / Math.max(dt, 1e-4);
      c.vx = (c.x - ox) / Math.max(dt, 1e-4);
      if (D.style === 'ninja' && !this.reduced && Math.random() < dt * 14) this.particles.spawn('float', 'speed_lines', c.x - Math.sign(c.vx) * 50, this.groundY(c.z) - c.h - 70, { s: 0.14 * Math.sign(c.vx || 1), life: 0.22, a: 0.7 });
      if (p >= 1) {
        c.dodge = null; c.spin = 0; c.h = 0;
        c.squash.v -= (D.style === 'ninja' ? 8 : D.style === 'hop' ? 4 : 1.5) * (1 + this.fill / 100 * 0.8);
        if (D.style !== 'walk') this.landingDust();
        this.setState('recover');
      }
    }

    /* ---------- VFX ---------- */
    smoke(x, gy) {
      const n = this.reduced ? 2 : 5;
      for (let i = 0; i < n; i++) this.particles.spawn('smoke', 'smoke_puff_01', x + rand(-40, 40), gy - rand(10, 120), { vx: rand(-30, 30), vy: rand(-50, -10), s: rand(0.18, 0.28), s1: 0.34, life: 0.5, r: rand(-0.4, 0.4), drag: 2 });
    }
    landingDust() { if (this.reduced) return; const gy = this.groundY(this.cup.z); for (const d of [-1, 1]) this.particles.spawn('smoke', 'smoke_puff_05', this.cup.x + d * 40, gy, { vx: d * 70, vy: -12, s: 0.07, s1: 0.11, life: 0.35, a: 0.6, drag: 4 }); }
    spawnBurst(id, x, y, s) { this.particles.spawn('pop', id, x, y, { s: s * 0.4, s1: s, life: 0.35, vr: 1.5 }); }
    confetti() {
      const n = this.reduced ? 14 : 46, cols = ['--flower', '--lima', '--salvia'];
      for (let i = 0; i < n; i++) {
        const bean = i % 3 === 0;
        this.particles.spawn(bean ? 'conf' : 'flower', bean ? (i % 2 ? 'bean' : 'bean_02') : '', rand(200, 1080), rand(-60, -10),
          { vx: rand(-60, 60), vy: rand(80, 220), g: 240, s: bean ? rand(0.07, 0.1) : rand(10, 16), r: rand(0, 6), vr: this.reduced ? 0 : rand(-5, 5), life: rand(2.4, 3.4), color: cols[i % 3], top: true, drag: 0.4 });
      }
    }
    updateAmbient(dt) {
      for (const d of this.dust) {
        d.ph += dt; d.x += (d.vx + Math.sin(d.ph * 0.7) * 3) * dt * (this.reduced ? 0.3 : 1); d.y += d.vy * dt * (this.reduced ? 0.3 : 1);
        if (d.y < 90) { d.y = 380; d.x = rand(440, 840); } if (d.x < 430) d.x = 850; if (d.x > 850) d.x = 430;
      }
    }

    /* =====================================================================
     * Renderização
     * ===================================================================== */
    renderBg(ctx) {
      const K = this.ui.tokens, m = this.themeMix, A = this.assets, rs = this.rs;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.setTransform(rs, 0, 0, rs, 0, 0);
      const S = 1280 / 1920, over = 1.014, PX = CONFIG.parallax;
      const layer = (n, amp, alphaL, alphaD, lamps) => {
        const ox = -this.par.x * amp, oy = -this.par.y * amp * 0.5;
        for (const v of ['light', 'dark']) {
          const a = v === 'light' ? alphaL : alphaD; if (a <= 0.001) continue;
          const c = A.get(`${n}_${v}`, S * over * rs);
          if (!c || !c.cv) continue;
          ctx.save(); ctx.globalAlpha = a;
          ctx.translate(640 + ox, 360 + oy); ctx.scale(S * over, S * over); ctx.translate(-960, -540);
          const k = 1 / c.b;
          if (lamps) {
            // três lâmpadas pendentes balançando, cada uma no seu pivô
            const pivots = [410, 960, 1510], edges = [0, 685, 1235, 1920];
            for (let i = 0; i < 3; i++) {
              ctx.save(); ctx.beginPath(); ctx.rect(edges[i], 0, edges[i + 1] - edges[i], 1080); ctx.clip();
              const ang = this.reduced ? 0 : Math.sin(this.time * 0.9 + i * 1.7) * CONFIG.scene.lampSwayDeg * DEG;
              ctx.translate(pivots[i], 0); ctx.rotate(ang); ctx.translate(-pivots[i], 0);
              ctx.drawImage(c.cv, c.ox * k, c.oy * k, c.cv.width * k, c.cv.height * k); ctx.restore();
            }
          } else ctx.drawImage(c.cv, c.ox * k, c.oy * k, c.cv.width * k, c.cv.height * k);
          ctx.restore();
        }
      };
      layer('bg_wall', PX.wall, 1, m);
      layer('bg_window', PX.window, 1 - m, m);
      // poeira na luz da janela
      ctx.fillStyle = K['--crema'];
      const dustA = lerp(0.45, 0.12, m) * (this.reduced ? 0.6 : 1);
      for (const d of this.dust) { ctx.globalAlpha = dustA * (0.5 + 0.5 * Math.sin(d.ph * 1.3)); ctx.beginPath(); ctx.arc(d.x - this.par.x * PX.window, d.y, d.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      layer('bg_counter', PX.counter, 1 - m, m);
      this.renderDecor(ctx, -this.par.x * PX.counter, -this.par.y * PX.counter * 0.5);
      layer('bg_lamps', PX.lamps, 1 - m, m, true);
      // encenação: fundo um pouco menos contrastado
      ctx.globalAlpha = CONFIG.scene.backgroundDim; ctx.fillStyle = K['--bg-page']; ctx.fillRect(-10, -10, 1300, 740); ctx.globalAlpha = 1;
      layer('table_top', PX.foreground, 1 - m, m);
    }
    renderDecor(ctx, ox, oy) {
      const A = this.assets, K = this.ui.tokens, S = 1280 / 1920;
      const items = [['coffee_bean_jar', 1150, 612, 0.26], ['sugar_bowl', 1262, 612, 0.2]];
      const tint = this.themeMix > 0.5 ? { color: K['--bg-page'], alpha: 0.5 } : null;
      for (const [id, x, y, s] of items) {
        const sp = A.sprites.get(id); if (!sp || !sp.img) continue;
        this.drawAt(ctx, id, x * S + ox, y * S + oy, s * S * 1.5, 0, 1, tint);
      }
    }
    /** Desenha um sprite com a âncora em (x,y), na escala dada (unidades do sprite → palco). */
    drawAt(ctx, id, x, y, scale, rot = 0, alpha = 1, tint = null, sx = 1, sy = 1) {
      const sp = this.assets.sprites.get(id); if (!sp) return;
      const c = this.assets.get(id, Math.abs(scale) * this.rs * Math.max(Math.abs(sx), Math.abs(sy)), tint);
      if (!c || !c.cv) return;
      const k = 1 / c.b;
      ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(scale * sx, scale * sy);
      ctx.translate(-sp.ax * sp.w, -sp.ay * sp.h);
      ctx.drawImage(c.cv, c.ox * k, c.oy * k, c.cv.width * k, c.cv.height * k);
      ctx.restore();
    }
    /** Desenha um sprite que já está no espaço local de 512 (rig). */
    drawLocal(ctx, id, dev) {
      const c = this.assets.get(id, dev); if (!c || !c.cv) return;
      const k = 1 / c.b; ctx.drawImage(c.cv, c.ox * k, c.oy * k, c.cv.width * k, c.cv.height * k);
    }
    /** Um olho: branco com contorno, pupila preta que segue a jarra (presa dentro do olho) e brilho. */
    drawEye(ctx, id, side, dx, dy) {
      const E = EYE_SHAPES[id], o = E[side], K = this.ui.tokens;
      const px = o.p[0] + clamp(dx * 1.6, -E.mx, E.mx), py = o.p[1] + clamp(dy * 3, -E.my, E.my);
      ctx.fillStyle = K['--eye-white']; ctx.fill(o.path);
      ctx.save(); ctx.clip(o.path);
      ctx.fillStyle = K['--eye-ink']; ctx.beginPath(); ctx.arc(px, py, E.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = K['--eye-white']; ctx.beginPath(); ctx.arc(px + E.r * 0.38, py - E.r * 0.38, Math.max(2, E.r * 0.32), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = K['--eye-ink']; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(o.path);
      if (E.lidPath) { ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke(E.lidPath); }
    }
    /** Contorno claro (--crema) para o rosto continuar legível sobre o café. */
    halo(ctx, id, dev, a) {
      const c = this.assets.get(id, dev, this._haloTint || (this._haloTint = { color: this.ui.tokens['--crema'], alpha: 1 }));
      if (!c || !c.cv) return;
      const k = 1 / c.b, w = c.cv.width * k, h = c.cv.height * k, x = c.ox * k, y = c.oy * k;
      ctx.save(); ctx.globalAlpha *= a * 0.9;
      for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; ctx.drawImage(c.cv, x + Math.cos(an) * 3.5, y + Math.sin(an) * 3.5, w, h); }
      ctx.restore();
    }
    rotPart(ctx, id, px, py, ang, dev) {
      if (!ang) { this.drawLocal(ctx, id, dev); return; }
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.translate(-px, -py); this.drawLocal(ctx, id, dev); ctx.restore();
    }

    /** Expressão atual: olhos, boca e extras conforme estado, nível e café. */
    expression() {
      const c = this.cup, L = this.L;
      const st = L.stage;
      let eyes = st.eyes, mouth = st.mouth;
      let wink = false;
      switch (c.state) {
        case 'sleeping': eyes = 'eyes_closed'; mouth = c.intro ? 'mouth_neutral' : 'mouth_yawn'; break;
        case 'notice': eyes = st.eyesAlert; mouth = 'mouth_gasp'; break;
        case 'dodge': eyes = st.eyesAlert; mouth = st.mouthMove; break;
        case 'being_filled': eyes = 'eyes_alert'; mouth = 'mouth_gasp'; break;
        case 'taunt': wink = true; mouth = 'mouth_smirk'; break;
        case 'win': eyes = 'eyes_happy'; mouth = 'mouth_grin'; break;
        case 'lose': eyes = 'eyes_happy'; mouth = 'mouth_smirk'; wink = Math.sin(this.time * 3.5) > 0.3; break;
      }
      if (c.startle > 0) { eyes = 'eyes_intense'; mouth = 'mouth_gasp'; }
      if (c.yawning > 0 && c.state === 'idle') { eyes = 'eyes_closed'; mouth = 'mouth_yawn'; }
      if (c.blinking > 0 && eyes !== 'eyes_closed' && eyes !== 'eyes_happy') eyes = 'eyes_closed';
      return { eyes, mouth, wink };
    }

    renderFg(ctx) {
      const K = this.ui.tokens, rs = this.rs, c = this.cup;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.setTransform(rs, 0, 0, rs, this.fgOff.x * rs, this.fgOff.y * rs);
      // poças
      ctx.fillStyle = K['--coffee-dark'];
      for (const p of this.puddles) {
        if (!p.on) continue;
        ctx.globalAlpha = CONFIG.puddles.opacity;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.3, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x + Math.sin(p.seed) * p.r * 0.5, p.y + 1, p.r * 0.55, p.r * 0.22, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x - Math.cos(p.seed) * p.r * 0.6, p.y - 1, p.r * 0.45, p.r * 0.18, 0, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // sombra do copinho: menor e mais clara no ar (desenho sólido)
      const gy = this.groundY(c.z), ds = this.depthScale(c.z), s = CONFIG.cup.scale * ds;
      const hk = clamp(1 - c.h / 220, 0.35, 1);
      ctx.fillStyle = K['--coffee-dark']; ctx.globalAlpha = 0.22 * hk * c.visible;
      ctx.beginPath(); ctx.ellipse(c.x, gy + 2, 88 * s * hk * (1 / Math.max(0.6, c.squash.x)), 16 * s * hk, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      // sombra da jarra (bem sutil)
      const P = this.pitcher;
      if (P.alpha.x > 0.05) { const hp = clamp(1 - (gy - P.spoutY) / 700, 0.2, 0.6); ctx.globalAlpha = 0.12 * P.alpha.x * hp; ctx.beginPath(); ctx.ellipse(P.spoutX + 90, gy + 4, 80 * hp, 10 * hp, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      // partículas atrás (vapor, respingo, fumaça)
      this.renderParticles(ctx, false);
      // copinho
      if (c.visible > 0.01) this.renderCup(ctx);
      // fio de café
      this.renderStream(ctx);
      // jarra
      if (P.alpha.x > 0.02) this.renderPitcher(ctx);
      // emotes e confete
      this.renderParticles(ctx, true);
      if (c.exclaim > 0 && c.visible > 0.5) { const m = this.cupMouth(), e = Ease.outBack(clamp((1 - c.exclaim) * 3, 0, 1)); this.drawAt(ctx, 'exclamation', m.x + 10, m.y - 50, 0.12 * e, 0, Math.min(1, c.exclaim * 2)); }
    }
    pose() {
      const c = this.cup, ex = this.expression();
      const walk = Math.sin(c.legPh), air = c.h > 6 || c.air;
      return {
        fill: this.fill, slosh: c.slosh.x, ripple: c.ripple, t: this.time,
        legL: air ? -0.45 : walk * 0.42, legR: air ? 0.45 : -walk * 0.42,
        armL: c.armL.x, armR: c.armR.x, tailL: c.tailL.x, tailR: c.tailR.x,
        eyes: ex.eyes, mouth: ex.mouth, wink: ex.wink, eyeDX: c.eyeDX * c.facing.x, eyeDY: c.eyeDY, cheeks: this.fill >= 25,
      };
    }
    renderCup(ctx) {
      const c = this.cup, gy = this.groundY(c.z), s = this.cupScale();
      const sy = c.squash.x, sx = 1 / Math.max(0.55, sy);
      ctx.save(); ctx.globalAlpha = c.visible;
      ctx.translate(c.x, gy - c.h);
      // giro ninja em torno do centro do corpo; inclinação em torno dos pés
      if (c.spin) { ctx.translate(0, -200 * s); ctx.rotate(c.spin); ctx.translate(0, 200 * s); }
      ctx.rotate(c.lean.x);
      const f = c.facing.x, fs = Math.abs(f) < 0.12 ? 0.12 * (Math.sign(f) || 1) : f;
      ctx.scale(s * sx * fs, s * sy);
      ctx.translate(-256, -FEET_Y);
      this.drawRig(ctx, this.pose(), s * Math.max(sx, sy) * this.rs);
      ctx.restore();
    }
    /** Rig 2D hierárquico do copinho, no espaço 512 (pivôs do pivots.json). */
    drawRig(ctx, P, dev) {
      const K = this.ui.tokens;
      this.rotPart(ctx, 'leg_L', 218, 431, P.legL, dev);
      this.rotPart(ctx, 'leg_R', 294, 431, P.legR, dev);
      this.drawLocal(ctx, 'cup_back', dev);
      // café desenhado por código, recortado pela janela do copo
      if (P.fill > 0.2) {
        const surf = lerp(299, 172, P.fill / 100);
        ctx.save(); ctx.clip(this.windowPath);
        const amp = 1.2 + P.ripple * 3.5, tilt = P.slosh * 60;
        ctx.beginPath(); ctx.moveTo(166, 330);
        for (let i = 0; i <= 12; i++) { const xn = i / 12 * 2 - 1, x = 256 + xn * 90; ctx.lineTo(x, surf + tilt * xn + Math.sin(P.t * 6 + xn * 5) * amp); }
        ctx.lineTo(346, 330); ctx.closePath();
        ctx.fillStyle = K['--coffee-dark']; ctx.fill();
        // volume (tom médio logo abaixo da superfície)
        ctx.save(); ctx.clip(); ctx.fillStyle = K['--coffee-mid']; ctx.globalAlpha = 0.9; ctx.fillRect(160, surf - 20, 200, 16 + Math.abs(tilt) * 0.5); ctx.restore();
        // brilho de crema
        ctx.strokeStyle = K['--crema']; ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(212, surf - tilt * 0.48 + 3); ctx.quadraticCurveTo(232, surf - tilt * 0.3 - 2, 250, surf - tilt * 0.1 + 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.restore();
      }
      // o rosto inteiro anda pouco; quem acompanha a jarra é a pupila
      const fx = P.eyeDX * 0.3, fy = P.eyeDY * 0.3;
      ctx.save(); ctx.translate(fx, fy);
      const eyeA = clamp((P.fill - 33) / 14, 0, 1), mouthA = clamp((P.fill - 2) / 8, 0, 1);
      const openId = EYE_SHAPES[P.eyes] ? P.eyes : 'eyes_open';
      if (P.wink) { // piscadinha: olho esquerdo aberto, direito fechado
        if (P.eyes === 'eyes_happy') { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 256, 512); ctx.clip(); if (eyeA > 0) this.halo(ctx, 'eyes_happy', dev, eyeA); this.drawLocal(ctx, 'eyes_happy', dev); ctx.restore(); }
        else this.drawEye(ctx, openId, 'L', P.eyeDX, P.eyeDY);
        ctx.save(); ctx.beginPath(); ctx.rect(256, 0, 256, 512); ctx.clip(); if (eyeA > 0) this.halo(ctx, 'eyes_closed', dev, eyeA); this.drawLocal(ctx, 'eyes_closed', dev); ctx.restore();
      } else if (EYE_SHAPES[P.eyes] && CONFIG.cup.codeEyes) {
        this.drawEye(ctx, P.eyes, 'L', P.eyeDX, P.eyeDY); this.drawEye(ctx, P.eyes, 'R', P.eyeDX, P.eyeDY);
        const E = EYE_SHAPES[P.eyes];
        if (E.browPath) { ctx.strokeStyle = this.ui.tokens['--eye-ink']; ctx.lineWidth = E.browW; ctx.lineCap = 'round'; ctx.stroke(E.browPath); }
      } else { if (eyeA > 0) this.halo(ctx, P.eyes, dev, eyeA); this.drawLocal(ctx, P.eyes, dev); }
      ctx.translate(-fx * 0.6, -fy * 0.6);
      if (mouthA > 0) this.halo(ctx, P.mouth, dev, mouthA);
      this.drawLocal(ctx, P.mouth, dev);
      if (P.cheeks) this.drawLocal(ctx, 'cheeks_warm', dev);
      ctx.restore();
      this.drawLocal(ctx, 'cup_front', dev);
      this.rotPart(ctx, 'arm_L', 166, 316, P.armL, dev);
      this.rotPart(ctx, 'arm_R', 346, 316, P.armR, dev);
      this.drawLocal(ctx, 'cup_sleeve', dev);
      this.drawLocal(ctx, 'headband', dev);
      this.rotPart(ctx, 'headband_tail_L', 365, 177, P.tailL, dev);
      this.rotPart(ctx, 'headband_tail_R', 365, 190, P.tailR, dev);
      this.drawLocal(ctx, 'cup_lid', dev);
    }
    renderStream(ctx) {
      const K = this.ui.tokens, P = this.pitcher, W = CONFIG.stream.width;
      // pontos vivos em ordem de emissão (mais novo primeiro)
      const pts = this._pts || (this._pts = []); pts.length = 0;
      for (const q of this.stream) if (q.on) pts.push(q);
      if (!pts.length) return;
      pts.sort((a, b) => b.seq - a.seq);
      const drawPath = () => {
        ctx.beginPath();
        let started = false, lx = 0, ly = 0;
        if (this.emitting) { ctx.moveTo(P.spoutX, P.spoutY); lx = P.spoutX; ly = P.spoutY; started = true; }
        for (let i = 0; i < pts.length; i++) {
          const q = pts[i];
          if (!started || Math.hypot(q.x - lx, q.y - ly) > 60) { ctx.moveTo(q.x, q.y); started = true; }
          else { const mx = (lx + q.x) / 2, my = (ly + q.y) / 2; ctx.quadraticCurveTo(lx, ly, mx, my); }
          lx = q.x; ly = q.y;
        }
        ctx.lineTo(lx, ly);
      };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      drawPath(); ctx.strokeStyle = K['--coffee-dark']; ctx.lineWidth = W; ctx.stroke();
      ctx.strokeStyle = K['--coffee-mid']; ctx.lineWidth = W * 0.45; ctx.stroke();
      ctx.save(); ctx.translate(-1.2, 0); drawPath(); ctx.strokeStyle = K['--crema']; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore();
    }
    renderPitcher(ctx) {
      const P = this.pitcher, s = CONFIG.pitcher.scale, w = this.pitcherWorld(256, 145);
      ctx.save(); ctx.globalAlpha = P.alpha.x;
      ctx.translate(w.px, w.py); ctx.rotate(P.ang.x); ctx.scale(s, s); ctx.translate(-256, -145);
      const dev = s * this.rs;
      this.drawLocal(ctx, 'pitcher_handle', dev); this.drawLocal(ctx, 'pitcher', dev);
      this.drawLocal(ctx, 'pitcher_coffee', dev); this.drawLocal(ctx, 'pitcher_lid', dev);
      ctx.restore();
    }
    renderParticles(ctx, top) {
      const K = this.ui.tokens;
      for (const q of this.particles.p) {
        if (!q.on) continue;
        const isTop = q.top || q.kind === 'float' || q.kind === 'pop' || q.kind === 'flower' || q.kind === 'conf';
        if (isTop !== top) continue;
        const f = q.life / q.max, sc = lerp(q.s, q.s1, Ease.outCubic(f));
        let a = q.a;
        if (q.kind === 'steam' || q.kind === 'smoke' || q.kind === 'float' || q.kind === 'pop') a *= f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8;
        if (q.kind === 'conf' || q.kind === 'flower') a *= f > 0.8 ? (1 - f) / 0.2 : 1;
        let id = q.id;
        if (q.kind === 'smoke' && id.startsWith('smoke_puff_0')) id = 'smoke_puff_0' + Math.min(5, 1 + Math.floor(f * 5));
        if (q.kind === 'splash') id = 'splash_0' + Math.min(3, 1 + Math.floor(f * 3));
        if (q.kind === 'flower') { // flor de 5 pétalas em código
          ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = K[q.color];
          for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * 0.4); ctx.beginPath(); ctx.ellipse(0, -sc * 0.55, sc * 0.32, sc * 0.55, 0, 0, 7); ctx.fill(); }
          ctx.fillStyle = K['--coffee-dark']; ctx.beginPath(); ctx.arc(0, 0, sc * 0.22, 0, 7); ctx.fill(); ctx.restore();
          continue;
        }
        this.drawAt(ctx, id, q.x, q.y, Math.abs(sc), q.r, a, null, Math.sign(sc) || 1, 1);
      }
    }

    /** Copinho em miniatura (botões flutuantes): mesma arte do rig. */
    drawMini(ctx, size, fill, wink) {
      const dev = size / 420;
      ctx.save(); ctx.scale(dev, dev); ctx.translate(-46, -70);
      this.drawRig(ctx, { fill, slosh: 0, ripple: 0, t: 0, legL: 0, legR: 0, armL: 0, armR: 0, tailL: 0, tailR: 0, eyes: 'eyes_open', mouth: 'mouth_smirk', wink, eyeDX: 0, eyeDY: 0, cheeks: fill >= 25 }, dev);
      ctx.restore();
    }
  }

  /* =====================================================================
   * UI — Shadow DOM, estilos (tokens), modais e botões flutuantes
   * ===================================================================== */
  const CSS = `
:host {
  /* ===== TEMA CLARO ===== */
  --bg-page: #F8F3E6;        --surface: #FDFAF1;       --card: #F1F0DF;
  --primary: #1E3624;        --on-primary: #F8F3E6;
  --text: #14261A;           --text-2: #5B6350;
  --accent: #3E5F2A;         --badge-bg: #E2E7C3;      --badge-text: #2E4420;
  --line: #DDD7C8;           --line-strong: #8A8C78;   --hover: #E2E4CC;
  --flower: #E8A33A;
  --scrim: rgb(14 24 15 / .72);
  /* ===== Portfólio: botão de contorno e fonte dos títulos ===== */
  --btn2-line: #1E3624;      --btn2-text: #1E3624;
  --font-display: 'Plus Jakarta Sans', 'Roboto Flex', system-ui, sans-serif;
  /* ===== Café (igual nos dois temas) ===== */
  --coffee-dark: #4D3A2A;    --coffee-mid: #7A5A3B;    --crema: #E8DDB5;
  /* ===== Olhos do copinho (iguais nos dois temas, como o resto do personagem) ===== */
  --eye-white: #FDFAF1;      --eye-ink: #14261A;
  /* ===== Tons de apoio (claro) ===== */
  --lima: #D8D58A; --salvia: #CDDAAF; --areia: #E8DDB5;
  --musgo: #BCD1A1; --argila: #EBCFAE; --menta: #C9DDC6;
  font-family: inherit; color: var(--text);
}
:host([data-theme="dark"]) {
  --bg-page: #10170F;        --surface: #172117;       --card: #172117;
  --primary: #C9D88E;        --on-primary: #14261A;
  --text: #E9EAD9;           --text-2: #B3B9A3;
  --accent: #C9D88E;         --badge-bg: #34472A;      --badge-text: #DDE8B8;
  --btn2-line: #9DAE86;      --btn2-text: #D4E3A0;
  --scrim: rgb(4 8 4 / .8);
  --line: #2F3A2D;           --line-strong: #7E8A75;   --hover: #2B3A26;
  --lima: #4A4A26; --salvia: #34452C; --areia: #4A4330;
  --musgo: #2E4428; --argila: #4D3A2A; --menta: #2D4239;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button { font: inherit; color: inherit; cursor: pointer; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* ---------- Botões flutuantes (estilo do portfólio: FAB estendido M3, canto inferior direito) ---------- */
.fab { position: fixed; bottom: calc(20px + env(safe-area-inset-bottom, 0px)); z-index: ${CONFIG.zIndex - 1}; display: inline-flex; align-items: center; gap: 10px;
  min-height: 56px; background: var(--badge-bg); color: var(--badge-text); border: 0; border-radius: 999px; font-size: 14px; font-weight: 500; letter-spacing: .01em;
  box-shadow: 0 1px 3px rgb(0 0 0 / .3), 0 4px 8px 3px rgb(0 0 0 / .15); transition: transform .2s, box-shadow .2s; }
.fab:hover { transform: translateY(-2px); box-shadow: 0 2px 3px rgb(0 0 0 / .3), 0 6px 10px 4px rgb(0 0 0 / .15); }
.fab-start { right: calc(20px + env(safe-area-inset-right, 0px)); padding: 6px 24px; max-width: calc(100vw - 40px); text-align: left; line-height: 1.25; }
.fab-start .txt strong { font-weight: 600; margin-left: .3em; }
.take { position: fixed; right: calc(20px + env(safe-area-inset-right, 0px)); bottom: calc(20px + env(safe-area-inset-bottom, 0px)); z-index: ${CONFIG.zIndex - 1}; animation: popin .5s cubic-bezier(.34,1.56,.64,1) both; }
.take .fab { position: static; width: 64px; height: 64px; min-height: 0; padding: 0; justify-content: center; border-radius: 50%; }
.take .cup { width: 46px; height: 46px; margin-top: 4px; overflow: visible; }
.take .steam path { stroke: var(--accent); opacity: 0; animation: steam 2.8s ease-in-out infinite; }
.take .steam path:nth-child(2) { animation-delay: 1.3s; }
@keyframes steam { 0% { transform: translateY(14px); opacity: 0; } 40% { opacity: .85; } 100% { transform: translateY(-16px); opacity: 0; } }
.take .x { position: absolute; top: -8px; right: -8px; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
  background: var(--surface); color: var(--text); border: 1px solid var(--line); font-size: 15px; line-height: 1; padding: 0; }
.take .x:hover { background: var(--hover); }
@keyframes popin { from { transform: scale(.4) translateY(20px); opacity: 0; } to { transform: none; opacity: 1; } }

/* ---------- Overlay e palco 16:9 ---------- */
.overlay { font-size: max(12px, calc(var(--u, 1) * 18px)); position: fixed; inset: 0; z-index: ${CONFIG.zIndex}; background: var(--scrim); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); display: grid; place-items: center; overflow: hidden;
  animation: fadein .25s ease-out both; }
@keyframes fadein { from { opacity: 0; } to { opacity: 1; } }
.stage { position: relative; overflow: hidden; border-radius: 28px; background: var(--bg-page); box-shadow: 0 24px 64px rgb(0 0 0 / .35); touch-action: none; user-select: none; -webkit-user-select: none; outline: none; }
.stage:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
.stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
canvas.bg { transition: filter .5s ease; }
.stage.blur canvas.bg { filter: blur(7px) saturate(.9); }
.veil { position: absolute; inset: 0; background: var(--bg-page); opacity: 0; transition: opacity .5s ease; pointer-events: none; }
.stage.blur .veil { opacity: .55; }
.stage.dim .veil { opacity: .3; }

/* ---------- HUD ---------- */
.hud { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: .7em; padding: .7em .9em; pointer-events: none; }
.hud > * { pointer-events: auto; }
.spill { display: flex; align-items: center; gap: .5em; background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 12px; padding: .35em .7em; flex: 1 1 auto; max-width: 30em; }
.spill img, .spill .pi { width: 1.8em; height: 1.2em; object-fit: contain; flex: none; }
.spill .pi:empty { width: 1.4em; height: .55em; border-radius: 50%; background: var(--coffee-mid); }
.spill .label { font-size: .8em; font-weight: 500; white-space: nowrap; }
.bar { position: relative; flex: 1; height: .7em; min-width: 4em; background: var(--line); border-radius: 99px; overflow: hidden; border: 1px solid var(--line-strong); }
.bar i { position: absolute; inset: 0 auto 0 0; width: 0%; background: var(--coffee-dark); border-radius: 99px; transition: width .15s linear, background-color .3s; }
.bar.hot i { background: var(--flower); animation: pulse .7s ease-in-out infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .55; } }
.chip { background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 8px; padding: .35em .7em; font-size: .8em; font-weight: 500; white-space: nowrap; }
.badge { display: inline-flex; align-items: center; gap: .4em; background: var(--badge-bg); color: var(--badge-text); border-radius: 8px; padding: .3em .8em; font-size: .8em; font-weight: 500; white-space: nowrap; border: 0; }
.badge .dot { width: .7em; height: .7em; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--level-color, var(--salvia)); }
.icon-btn { width: 2.4em; height: 2.4em; min-width: 40px; min-height: 40px; border-radius: 50%; display: grid; place-items: center; padding: 0;
  background: var(--surface); color: var(--text); border: 1px solid var(--line-strong); }
.icon-btn:hover { background: var(--hover); }
.icon-btn svg { width: 55%; height: 55%; }
.spacer { flex: 1; }
.corner { position: absolute; top: .7em; right: .9em; z-index: 6; }
/* ---------- Capa ---------- */
.cover { position: absolute; inset: 0; z-index: 5; background: var(--bg-page); cursor: pointer; overflow: hidden; transition: opacity .35s ease; }
.cover img { display: block; width: 100%; height: 100%; object-fit: cover; user-select: none; -webkit-user-drag: none; }
.cover-float { position: absolute; left: 50%; top: 86%; transform: translate(-50%, -50%); animation: coverfloat 2.6s ease-in-out infinite; }
@keyframes coverfloat { 0%,100% { transform: translate(-50%, -50%); } 50% { transform: translate(-50%, calc(-50% - .35em)); } }
.cover-play { gap: .5em; font-size: 1.15em; padding: .6em 1.7em .6em 1.4em; box-shadow: 0 .5em 1.4em rgb(0 0 0 / .35), 0 0 0 .18em rgb(253 250 241 / .85); }
.cover-play svg { width: 1.2em; height: 1.2em; }
.cover.out { opacity: 0; pointer-events: none; }

/* ---------- Botões (estilo do portfólio) ---------- */
.btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 100px; padding: .5em 1.5em; font-weight: 500; letter-spacing: .007em;
  min-height: 44px; border: 1px solid transparent; transition: background-color .2s, color .2s, transform .15s; }
.btn:active { transform: scale(.97); }
.btn.primary { background: var(--primary); color: var(--on-primary); }
.btn.primary:hover { background: color-mix(in srgb, var(--primary) 88%, var(--on-primary)); }
.btn.secondary { background: transparent; color: var(--btn2-text); border-color: var(--btn2-line); }
.btn.secondary:hover { background: color-mix(in srgb, var(--btn2-text) 8%, transparent); }
.satisfied { position: absolute; left: 50%; bottom: 1.2em; transform: translateX(-50%); animation: rise .55s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes rise { from { transform: translate(-50%, 140%) scale(.6); opacity: 0; } to { transform: translate(-50%, 0) scale(1); opacity: 1; } }

/* ---------- Modais ---------- */
.mlayer { position: absolute; inset: 0; pointer-events: none; }
.mlayer .modal { pointer-events: auto; }
.modal { position: absolute; left: 50%; top: 7%; max-height: calc(100% - 16px); overflow: auto; transform: translateX(-50%); width: min(30em, 88%); background: var(--surface); color: var(--text);
  border: 1px solid var(--line); border-radius: 28px; padding: 1.4em 1.6em 1.5em; text-align: center; box-shadow: 0 8px 28px rgb(20 38 26 / .18);
  animation: modalin .45s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes modalin { from { transform: translate(-50%, -14px) scale(.94); opacity: 0; } to { transform: translate(-50%, 0) scale(1); opacity: 1; } }
.modal.out { animation: modalout .35s ease-in both; }
@keyframes modalout { to { transform: translate(-50%, -16px) scale(.96); opacity: 0; } }
.hook { margin: 0 0 .2em; color: var(--text-2); font-size: .95em; font-weight: 500; }
.title { margin: 0; font-family: var(--font-display); font-size: 2.3em; line-height: 1.1; font-weight: 600; letter-spacing: -.02em; color: var(--text); }
.title .sw { position: relative; white-space: nowrap; }
.title .sw::after { content: ""; position: absolute; left: 2%; right: 2%; bottom: -.08em; height: .14em; border-radius: 99px; background: var(--flower); transform: rotate(-1.5deg); }
.sub { color: var(--text-2); margin: .7em 0 1em; font-size: .9em; }
.row { display: flex; flex-wrap: wrap; gap: .6em; justify-content: center; }
.meta { display: flex; justify-content: center; gap: .5em; margin-bottom: .9em; flex-wrap: wrap; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5em; margin: .9em 0; }
.stat { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: .5em .3em; }
.stat b { display: block; font-family: var(--font-display); font-size: 1.35em; font-weight: 600; }
.stat span { font-size: .75em; color: var(--text-2); }
.best { font-size: .8em; color: var(--text-2); margin: 0 0 1em; }
.end-title { margin: 0 0 .1em; font-family: var(--font-display); font-size: 2em; font-weight: 600; letter-spacing: -.02em; }
.end-title::after { content: ""; display: block; width: 2.2em; height: .16em; margin: .25em auto 0; border-radius: 99px; background: var(--flower); }

/* ---------- Balão e aviso ---------- */
.bubble { position: absolute; transform: translate(-50%, -100%); background: var(--surface); color: var(--text); border: 1.5px solid var(--line-strong);
  border-radius: 1em; padding: .35em .8em; font-weight: 600; white-space: nowrap; pointer-events: none; animation: bub .35s cubic-bezier(.34,1.56,.64,1) both; }
.bubble::after { content: ""; position: absolute; left: 50%; bottom: -.45em; width: .8em; height: .8em; background: var(--surface); border-right: 1.5px solid var(--line-strong); border-bottom: 1.5px solid var(--line-strong); transform: translateX(-50%) rotate(45deg); }
@keyframes bub { from { transform: translate(-50%, -80%) scale(.5); opacity: 0; } to { transform: translate(-50%, -100%) scale(1); opacity: 1; } }
.toast { position: absolute; left: 50%; top: 4.2em; transform: translateX(-50%); background: var(--badge-bg); color: var(--badge-text); border: 1px solid var(--line-strong);
  border-radius: 99px; padding: .45em 1.1em; font-weight: 600; animation: toast 2.4s ease both; pointer-events: none; white-space: nowrap; }
@keyframes toast { 0% { opacity: 0; transform: translate(-50%, -10px) scale(.9); } 12%, 82% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -6px); } }

@media (max-width: 560px) { .fab-start { font-size: 13px; padding-right: 16px; } .spill .label { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .cover { transition: none; }
  .cover-float { animation: none; }
  .bar.hot i, .take .steam path { animation: none; }
  .take .steam path { opacity: .6; }
  .modal, .satisfied, .bubble, .take, .toast, .overlay { animation-duration: .01s; }
}
`;

  const ICONS = {
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  const TOKEN_NAMES = ['--bg-page', '--surface', '--card', '--primary', '--on-primary', '--text', '--text-2', '--accent', '--badge-bg', '--badge-text',
    '--line', '--line-strong', '--hover', '--flower', '--coffee-dark', '--coffee-mid', '--crema', '--eye-white', '--eye-ink', '--lima', '--salvia', '--areia', '--musgo', '--argila', '--menta'];

  class FillMeWidget extends HTMLElement {
    constructor() {
      super();
      this.root = this.attachShadow({ mode: 'open' });
      this.assets = new Assets(Placeholders);
      this.audio = new Synth();
      this.tokens = this.assets.tokens;
      this.ready = false; this.open = false; this.raf = 0; this.last = 0;
      this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    }
    connectedCallback() {
      if (this._init) return; this._init = true;
      const opt = this.options();
      this.root.innerHTML = `<style>${CSS}</style>
<button class="fab fab-start" type="button" aria-label="${T.fabAria}"><span class="txt"><span class="t-fab">${T.fab}</span><strong class="t-fabstrong">${T.fabStrong}</strong></span></button>
<div class="take" hidden><button class="fab take-open" type="button"><svg class="cup" viewBox="110 -70 292 520" aria-hidden="true"><g class="steam" fill="none" stroke-width="12" stroke-linecap="round"><path d="M222 40 q-22 -30 0 -62 q22 -30 0 -60"/><path d="M290 40 q-22 -30 0 -62 q22 -30 0 -60"/></g><path d="M151 132 Q256 111 361 132 L337 409 Q334 434 309 440 L203 440 Q178 434 175 409 Z" fill="#FDFAF1" stroke="#14261A" stroke-width="10" stroke-linejoin="round"/><path d="M166 302 Q256 322 346 302 L329 421 Q326 438 307 442 L205 442 Q186 438 183 421 Z" fill="#EBCFAE" stroke="#14261A" stroke-width="10" stroke-linejoin="round"/><path d="M170 312 Q256 331 342 312 L339 331 Q256 350 173 331 Z" fill="#E8DDB5"/><path d="M145 132 Q151 91 184 84 Q256 67 328 84 Q361 91 367 132 L354 157 Q256 174 158 157 Z" fill="#CDDAAF" stroke="#14261A" stroke-width="10" stroke-linejoin="round"/><ellipse cx="256" cy="100" rx="43" ry="11" fill="#14261A"/><path d="M190 94 Q256 79 322 94" fill="none" stroke="#E8DDB5" stroke-width="9" stroke-linecap="round"/></svg></button><button class="x" type="button" aria-label="${T.takeDismiss}">×</button></div>
<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="fm-title" hidden>
  <div class="stage" tabindex="0" role="application" aria-label="${T.stageAria}">
    <canvas class="bg" aria-hidden="true"></canvas><div class="veil"></div><canvas class="fg" aria-hidden="true"></canvas>
    <div class="hud" hidden>
      <div class="spill"><span class="pi" aria-hidden="true"></span><span class="label" id="fm-spill-label">${T.spilled}</span>
        <div class="bar" role="progressbar" aria-labelledby="fm-spill-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div>
      <span class="chip fillchip">${T.inCup}: 0%</span>
      <span class="badge"><i class="dot" aria-hidden="true"></i><span class="lvl">${CONFIG.stages[0].name}</span></span>
      <span class="spacer"></span>
      <button class="icon-btn mute" type="button" aria-pressed="false" aria-label="${T.muteOn}">${ICONS.soundOff}</button>
      <span class="closeslot" style="width:2.4em;min-width:40px"></span>
    </div>
    <button class="icon-btn corner closebtn" type="button" aria-label="${T.closeAria}">${ICONS.close}</button>
    <button class="btn primary satisfied" type="button" hidden>${T.satisfied}</button>
    <div class="bubble" hidden aria-hidden="true"></div>
    <div class="toastslot"></div>
    <div class="cover" hidden><img alt="" draggable="false"><span class="cover-float"><button class="cover-play btn primary" type="button" aria-label="${T.coverAria}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span class="t-play">${T.play}</span></button></span></div>
  </div>
  <div class="mlayer">
    <section class="modal intro" hidden>
      <p class="hook t-hook">${T.hook}</p>
      <h2 class="title" id="fm-title">${T.title1}<span class="sw">${T.title2}</span></h2>
      <p class="sub t-intro">${T.introHint}</p>
      <div class="meta"><span class="badge"><i class="dot" aria-hidden="true"></i><span class="lvl">${CONFIG.stages[0].name}</span></span></div>
      <p class="best introbest" hidden></p>
      <div class="row"><button class="btn primary start" type="button"><span class="t-start">${T.start}</span></button></div>
    </section>
    <section class="modal end" hidden aria-labelledby="fm-end-title">
      <h2 class="end-title" id="fm-end-title"></h2>
      <p class="sub endsub"></p>
      <div class="stats"><div class="stat"><b class="s-fill">0%</b><span class="t-incup">${T.inCupLong}</span></div><div class="stat"><b class="s-spill">0%</b><span class="t-spilled">${T.spilled}</span></div><div class="stat"><b class="s-lvl">${CONFIG.stages[0].name}</b><span class="t-level">${T.level}</span></div></div>
      <p class="best endbest"></p>
      <div class="row endrow"></div>
    </section>
  </div>
  <div class="sr" aria-live="polite"></div>
</div>`;
      const $ = (s) => this.root.querySelector(s);
      this.el = {
        fab: $('.fab-start'), cover: $('.cover'), coverPlay: $('.cover-play'), take: $('.take'), takeOpen: $('.take-open'), takeX: $('.take .x'),
        overlay: $('.overlay'), stage: $('.stage'), bg: $('canvas.bg'), fg: $('canvas.fg'), hud: $('.hud'), bar: $('.bar'), barFill: $('.bar i'), pi: $('.spill .pi'),
        fillChip: $('.fillchip'), lvls: this.root.querySelectorAll('.lvl'), badges: this.root.querySelectorAll('.badge'), mute: $('.mute'), close: $('.closebtn'),
        satisfied: $('.satisfied'), bubble: $('.bubble'), toastSlot: $('.toastslot'), intro: $('.modal.intro'), end: $('.modal.end'), start: $('.start'),
        introBest: $('.introbest'), endTitle: $('.end-title'), endSub: $('.endsub'), sFill: $('.s-fill'), sSpill: $('.s-spill'), sLvl: $('.s-lvl'),
        endBest: $('.endbest'), endRow: $('.endrow'), sr: $('.sr'),
      };
      this.el.cover.querySelector('img').src = opt.assets + 'ui/cover-v2.webp';
      this.musicSrc = opt.assets + 'audio/cover-music.mp3';
      this.bctx = this.el.bg.getContext('2d'); this.fctx = this.el.fg.getContext('2d');
      this.game = new Game(this);
      this.game.reduced = this.mq.matches;
      this.mq.addEventListener && this.mq.addEventListener('change', () => (this.game.reduced = this.mq.matches));
      this.session = this.readSession();
      this.bindTheme(opt);
      this.bindUi();
      // Follow the page language (pt*/en) and relabel the static UI when it changes.
      this.lang = pageLang();
      this.langObs = new MutationObserver(() => {
        const l = pageLang();
        if (l === this.lang) return;
        this.lang = l; applyLang(l); this.relabel();
      });
      this.langObs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      this.assets.load(opt.assets).then(() => {
        this.ready = true;
        const puddle = this.assets.sprites.get('ui_puddle');
        if (puddle && puddle.img) this.el.pi.innerHTML = `<img src="${puddle.img.src}" alt="">`;
        this.drawFabs(); this.scheduleWink();
        if (this.session.take) this.showTake(this.session.take.fill);
      });
    }
    disconnectedCallback() { cancelAnimationFrame(this.raf); this.themeObs && this.themeObs.disconnect(); this.langObs && this.langObs.disconnect(); this.audio.stopPour(); }

    /* ---------- Idioma: atualiza os textos fixos ---------- */
    relabel() {
      const R = this.root, E = this.el;
      const text = (sel, v) => R.querySelectorAll(sel).forEach((n) => (n.textContent = v));
      text('.t-fab', T.fab); text('.t-fabstrong', T.fabStrong); text('.t-hook', T.hook); text('.t-intro', T.introHint);
      text('.t-start', T.start); text('.t-incup', T.inCupLong); text('.t-spilled', T.spilled); text('.t-level', T.level);
      text('#fm-spill-label', T.spilled);
      E.satisfied.textContent = T.satisfied;
      E.fab.setAttribute('aria-label', T.fabAria);
      E.takeX.setAttribute('aria-label', T.takeDismiss);
      E.stage.setAttribute('aria-label', T.stageAria);
      E.close.setAttribute('aria-label', T.closeAria);
      E.coverPlay.setAttribute('aria-label', T.coverAria);
      R.querySelectorAll('.t-play').forEach((n) => (n.textContent = T.play));
      E.mute.setAttribute('aria-label', E.mute.getAttribute('aria-pressed') === 'true' ? T.muteOff : T.muteOn);
      E.takeOpen.setAttribute('aria-label', T.takeAria);
      const L = this.game && this.game.L;
      const st = this.open && L && CONFIG.stages[L.stageIndex] ? CONFIG.stages[L.stageIndex] : CONFIG.stages[0];
      if (L && this.open) L.name = st.name;
      E.lvls.forEach((e) => (e.textContent = st.name));
    }

    options() {
      const s = SCRIPT, g = (k, d) => (s && s.dataset && s.dataset[k] != null ? s.dataset[k] : this.getAttribute('data-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())) || d);
      let base = g('assets', null);
      if (!base) { const src = s && s.src ? s.src : location.href; base = src.slice(0, src.lastIndexOf('/') + 1) + 'assets/'; }
      if (!base.endsWith('/')) base += '/';
      return { assets: base, target: g('themeTarget', 'html'), attr: g('themeAttr', 'data-theme'), darkValue: g('darkValue', 'dark'), darkClass: g('darkClass', 'dark') };
    }

    /* ---------- Tema ---------- */
    bindTheme(o) {
      const target = document.querySelector(o.target) || document.documentElement;
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const detect = () => {
        const v = target.getAttribute(o.attr);
        if (v) return v === o.darkValue;
        if (target.classList.contains(o.darkClass)) return true;
        if (target.classList.contains('light')) return false;
        return media.matches;
      };
      const apply = (instant) => {
        const dark = detect();
        this.setAttribute('data-theme', dark ? 'dark' : 'light');
        const cs = getComputedStyle(this);
        for (const n of TOKEN_NAMES) this.tokens[n] = cs.getPropertyValue(n).trim();
        this.assets.purge((k) => k.includes('#ph') || k.includes('#t'));
        this.game.themeTarget = dark ? 1 : 0;
        if (instant || !this.open || this.game.reduced) this.game.themeMix = this.game.themeTarget;
        clearTimeout(this._purgeT);
        this._purgeT = setTimeout(() => this.assets.purge((k) => k.includes(dark ? '_light@' : '_dark@')), CONFIG.scene.themeCrossfadeMs + 100);
        if (this.ready) this.drawFabs();
      };
      apply(true);
      this.themeObs = new MutationObserver(() => apply(false));
      this.themeObs.observe(target, { attributes: true, attributeFilter: [o.attr, 'class'] });
      media.addEventListener && media.addEventListener('change', () => apply(false));
    }

    /* ---------- Eventos ---------- */
    bindUi() {
      const E = this.el, G = this.game;
      E.fab.addEventListener('click', () => this.openGame());
      E.takeOpen.addEventListener('click', () => this.openGame());
      E.takeX.addEventListener('click', () => { this.session.take = null; this.writeSession(); E.take.hidden = true; E.fab.hidden = false; E.fab.focus(); });
      E.close.addEventListener('click', () => this.closeGame());
      E.start.addEventListener('click', () => this.startFromIntro());
      E.cover.addEventListener('click', () => this.leaveCover());
      let downOnBackdrop = false;
      E.overlay.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === E.overlay; });
      E.overlay.addEventListener('click', (e) => { if (e.target === E.overlay && downOnBackdrop) this.closeGame(); downOnBackdrop = false; });
      E.satisfied.addEventListener('click', () => { if (G.screen === 'playing') { E.satisfied.hidden = true; G.endRound('satisfied'); } });
      E.mute.addEventListener('click', () => this.setSound(!this.audio.enabled));
      // ponteiro (mouse e touch)
      const st = E.stage;
      const toStage = (e) => { const r = st.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720, k: 1280 / r.width }; };
      st.addEventListener('pointermove', (e) => { const p = toStage(e); G.touchOffsetStage = CONFIG.pitcher.touchOffset * p.k; G.setPointer(p.x, p.y, e.pointerType !== 'mouse'); });
      st.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const p = toStage(e); G.touchOffsetStage = CONFIG.pitcher.touchOffset * p.k; G.setPointer(p.x, p.y, e.pointerType !== 'mouse');
        if (e.pointerType !== 'mouse') G.pitcher.x.snap(clamp(G.pointer.x, 40, 1240));
        G.pointer.down = true; try { st.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
        e.preventDefault();
      });
      const up = () => (G.pointer.down = false);
      st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('lostpointercapture', up);
      st.addEventListener('contextmenu', (e) => e.preventDefault());
      // teclado: ESC fecha, setas movem a jarra, espaço serve, Tab preso no diálogo
      E.overlay.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); this.closeGame(); return; }
        if (e.key === 'Tab') { this.trapFocus(e); return; }
        const onStage = this.root.activeElement === st;
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (map[e.key] && G.screen === 'playing') { G.keys[map[e.key]] = true; e.preventDefault(); }
        if ((e.key === ' ' || e.key === 'Spacebar') && onStage && G.screen === 'playing') { G.keys.pour = true; e.preventDefault(); }
      });
      E.overlay.addEventListener('keyup', (e) => {
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (map[e.key]) G.keys[map[e.key]] = false;
        if (e.key === ' ' || e.key === 'Spacebar') G.keys.pour = false;
      });
      // pausa com a aba oculta
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; this.audio.suspend(); if (this.music) this.music.pause(); G.pointer.down = false; G.keys.pour = false; }
        else if (this.open) { this.audio.resume(); this.loop(); if (this.musicOn && this.audio.enabled) this.playMusic(); }
      });
      document.addEventListener('keydown', (e) => { if (this.open && e.key === 'Escape') { e.preventDefault(); this.closeGame(); } });
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(E.overlay);
    }
    trapFocus(e) {
      const f = [...this.root.querySelectorAll('.overlay button:not([hidden]), .overlay .stage')].filter((b) => b.getClientRects().length > 0 && !b.closest('[hidden]'));
      if (!f.length) return;
      const i = f.indexOf(this.root.activeElement);
      const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
      e.preventDefault(); f[n].focus();
    }

    /* ---------- Abrir / fechar ---------- */
    openGame() {
      if (this.open) return;
      this.open = true; this.lastFocus = this.root.activeElement || this.el.fab;
      const E = this.el, G = this.game;
      E.overlay.hidden = false; E.hud.hidden = true; E.end.hidden = true; E.satisfied.hidden = true; E.bubble.hidden = true;
      E.stage.classList.add('blur'); E.stage.classList.remove('dim');
      G.themeMix = G.themeTarget;
      this.layout();
      G.setIntro();
      this.updateLevelUi();
      const best = this.readBest();
      E.introBest.hidden = !best; if (best) E.introBest.textContent = T.bestLine(best.fill, best.spill);
      E.intro.hidden = true; E.intro.classList.remove('out');
      E.cover.hidden = false; E.cover.classList.remove('out');
      document.documentElement.style.setProperty('overflow', 'hidden');
      setTimeout(() => E.coverPlay.focus(), 50);
      this.last = 0; this.loop();
      // Som ligado por padrão; vale a escolha do jogador na sessão. Feito aqui,
      // no clique que abre o jogo, para o navegador liberar o áudio.
      this.setSound(this.session.sound !== false);
      this.startMusic();
    }
    closeGame() {
      if (!this.open) return;
      this.open = false; cancelAnimationFrame(this.raf); this.raf = 0;
      this.audio.stopPour(); this.game.screen = 'closed'; this.game.pointer.down = false;
      this.stopMusic();
      this.el.overlay.hidden = true;
      document.documentElement.style.removeProperty('overflow');
      const back = this.session.take && !this.el.take.hidden ? this.el.takeOpen : this.el.fab;
      back.focus();
    }
    /* Música da capa: toca em loop enquanto a capa está aberta (o clique que
       abre o jogo libera o autoplay) e para com fade ao ir para as instruções
       ou ao fechar. Segue o botão de som. Carregada só na primeira abertura. */
    startMusic() {
      if (!this.musicSrc) return;
      if (!this.music) { this.music = new Audio(this.musicSrc); this.music.loop = true; this.music.preload = 'auto'; }
      clearInterval(this.musicFade); this.musicOn = true;
      this.music.currentTime = 0; this.music.volume = CONFIG.audio.musicVolume;
      if (this.audio.enabled) this.playMusic();
    }
    playMusic() { const p = this.music && this.music.play(); if (p && p.catch) p.catch(() => {}); }
    stopMusic() {
      const m = this.music; this.musicOn = false;
      if (!m || m.paused) return;
      clearInterval(this.musicFade);
      const v0 = m.volume, steps = 15, dt = CONFIG.audio.musicFadeMs / steps; let i = 0;
      this.musicFade = setInterval(() => {
        i++; m.volume = Math.max(0, v0 * (1 - i / steps));
        if (i >= steps) { clearInterval(this.musicFade); m.pause(); m.volume = CONFIG.audio.musicVolume; }
      }, dt);
    }
    /* Capa: o primeiro clique leva à abertura com as instruções e o "Iniciar". */
    leaveCover() {
      const E = this.el;
      if (E.cover.hidden || E.cover.classList.contains('out')) return;
      this.audio.click();
      this.stopMusic();
      E.cover.classList.add('out'); setTimeout(() => (E.cover.hidden = true), 350);
      E.intro.hidden = false; E.intro.classList.remove('out'); this.positionModals();
      setTimeout(() => E.start.focus(), 60);
    }
    startFromIntro() {
      const E = this.el, G = this.game;
      if (G.screen !== 'intro') return;
      this.audio.click();
      E.intro.classList.add('out'); setTimeout(() => (E.intro.hidden = true), 330);
      E.stage.classList.remove('blur');
      G.beginStart();
      E.stage.focus({ preventScroll: true });
    }
    onPlayStart() {
      const E = this.el;
      E.hud.hidden = false; this.updateHud(true);
      this.toast(T.startToast(this.game.L.name));
      this.say(T.introHint);
    }
    onStage(st) {
      this.updateLevelUi();
      this.toast(st.announce || st.name);
      this.say(`${st.announce || ''} ${T.level}: ${st.name}.`);
    }
    newRound() {
      const E = this.el, G = this.game;
      E.end.hidden = true; E.stage.classList.remove('dim'); E.satisfied.hidden = true; E.bubble.hidden = true;
      G.resetRound(); this.updateLevelUi();
      G.screen = 'starting'; G.startT = CONFIG.timing.startDelay * 0.5; G.cup.squash.v -= 4; G.cup.exclaim = 0;
      E.stage.focus({ preventScroll: true });
    }
    showSatisfied() { const b = this.el.satisfied; b.hidden = false; this.say(T.minReached); }
    showEnd(result) {
      const E = this.el, G = this.game, fill = Math.round(G.fill), spillPct = Math.round((G.spill / G.L.spillCapacity) * 100);
      E.hud.hidden = true; E.satisfied.hidden = true; E.stage.classList.add('dim');
      E.endTitle.textContent = result === 'full' ? T.full : result === 'lose' ? T.lose : T.satisfiedTitle;
      E.endSub.textContent = result === 'full' ? T.fullSub : result === 'lose' ? T.loseSub : T.satisfiedSub;
      E.sFill.textContent = fill + '%'; E.sSpill.textContent = spillPct + '%'; E.sLvl.textContent = G.L.name;
      let best = this.readBest();
      if (result !== 'lose' && (!best || fill > best.fill || (fill === best.fill && spillPct < best.spill))) { best = { fill, spill: spillPct }; this.writeBest(best); }
      E.endBest.textContent = best ? T.bestLine(best.fill, best.spill) : '';
      E.endRow.innerHTML = '';
      const mk = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label; b.addEventListener('click', fn); E.endRow.appendChild(b); return b; };
      let first;
      if (result === 'lose') {
        first = mk(T.retry, 'primary', () => { this.audio.click(); this.newRound(); });
        mk(T.close, 'secondary', () => this.closeGame());
      } else {
        // "Levar o café" (ação principal) fica à direita.
        mk(T.another, 'secondary', () => { this.audio.click(); this.newRound(); });
        first = mk(T.takeAway, 'primary', () => { this.audio.click(); this.takeAway(fill); });
      }
      E.end.hidden = false; E.end.classList.remove('out'); this.positionModals();
      this.say(`${E.endTitle.textContent} ${T.summary(fill, spillPct, G.L.name)}`);
      setTimeout(() => first.focus(), 60);
    }
    takeAway(fill) {
      this.session.take = { fill }; this.writeSession();
      this.closeGame(); this.showTake(fill); this.el.takeOpen.focus();
    }
    showTake(fill) {
      const E = this.el; E.take.hidden = false; E.fab.hidden = true;
      E.takeOpen.setAttribute('aria-label', T.takeAria);
    }

    /* ---------- HUD ---------- */
    updateLevelUi() {
      const L = this.game.L;
      this.el.lvls.forEach((e) => (e.textContent = L.name));
      this.el.badges.forEach((b) => b.style.setProperty('--level-color', `var(${L.tokenColor})`));
    }
    updateHud(force) {
      const G = this.game, E = this.el;
      const sp = Math.round((G.spill / G.L.spillCapacity) * 100), fl = Math.floor(G.fill);
      if (force || sp !== this._sp) { this._sp = sp; E.barFill.style.width = sp + '%'; E.bar.setAttribute('aria-valuenow', sp); E.bar.classList.toggle('hot', sp / 100 > CONFIG.spill.hotThreshold); }
      if (force || fl !== this._fl) { this._fl = fl; E.fillChip.textContent = `${T.inCup}: ${fl}%`; }
    }
    bubble(text, secs) {
      const b = this.el.bubble; b.textContent = text; b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
      this._bubbleT = secs;
    }
    positionBubble(dt) {
      if (this.el.bubble.hidden) return;
      this._bubbleT -= dt; if (this._bubbleT <= 0) { this.el.bubble.hidden = true; return; }
      const G = this.game, m = G.cupMouth(), k = this._cssScale;
      this.el.bubble.style.left = (m.x + G.fgOff.x) * k + 'px'; this.el.bubble.style.top = (m.y + G.fgOff.y - 34) * k + 'px';
    }
    toast(text) {
      const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; t.setAttribute('aria-hidden', 'true');
      this.el.toastSlot.replaceChildren(t); setTimeout(() => t.remove(), CONFIG.timing.toastMs);
    }
    say(text) { this.el.sr.textContent = ''; setTimeout(() => (this.el.sr.textContent = text), 30); }
    setSound(on) {
      this.audio.setEnabled(on);
      const b = this.el.mute; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? T.muteOff : T.muteOn);
      b.innerHTML = on ? ICONS.soundOn : ICONS.soundOff;
      this.session.sound = on; this.writeSession();
      // O mute vale também para a música da capa.
      if (this.music) { if (!on) { clearInterval(this.musicFade); this.music.pause(); this.music.volume = CONFIG.audio.musicVolume; } else if (this.musicOn) this.playMusic(); }
    }

    /* ---------- Layout 16:9 com letterbox ---------- */
    layout() {
      if (!this.open) return;
      const o = this.el.overlay, vw0 = o.clientWidth, vh0 = o.clientHeight;
      const pad = Math.round(Math.min(48, Math.max(12, Math.min(vw0, vh0) * 0.05)));
      const vw = vw0 - pad * 2, vh = vh0 - pad * 2;
      const w = Math.floor(Math.min(vw, vh * 16 / 9)), h = Math.floor(w * 9 / 16);
      const st = this.el.stage; st.style.width = w + 'px'; st.style.height = h + 'px'; o.style.setProperty('--u', Math.max(w / 1280, Math.min(1, Math.min(vw, vh) / 900)).toFixed(4));
      const dpr = Math.min(CONFIG.stage.maxDpr, window.devicePixelRatio || 1);
      const W = Math.round(w * dpr), H = Math.round(h * dpr);
      for (const c of [this.el.bg, this.el.fg]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const rs = W / 1280;
      if (Math.abs(rs - this.game.rs) > 0.01) { this.game.rs = rs; this.assets.purge(); }
      this._cssScale = w / 1280;
      this.positionModals();
    }
    /** Modal fica no letterbox acima do palco quando cabe (retrato), senão no topo do palco. */
    positionModals() {
      const o = this.el.overlay, vh = o.clientHeight, st = this.el.stage, top0 = st.offsetTop, sh = st.offsetHeight;
      for (const m of [this.el.intro, this.el.end]) {
        if (m.hidden) continue;
        const h = m.offsetHeight;
        let top = top0 >= h + 24 ? top0 - h - 12 : top0 + sh * 0.07;
        if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
        m.style.top = top + 'px';
      }
    }

    /* ---------- Loop principal ---------- */
    loop() {
      if (this.raf) return;
      const tick = (now) => {
        this.raf = requestAnimationFrame(tick);
        const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60; this.last = now;
        if (!this.ready) return;
        const G = this.game;
        G.update(dt);
        G.renderBg(this.bctx); G.renderFg(this.fctx);
        if (G.screen === 'playing') this.updateHud(false);
        this.positionBubble(dt);
      };
      this.last = 0; this.raf = requestAnimationFrame(tick);
    }

    /* ---------- Botões flutuantes: sem personagem (FAB só com texto, copo para viagem em SVG) ---------- */
    drawFabs() {}
    scheduleWink() {}

    /* ---------- Persistência ---------- */
    readSession() { try { return JSON.parse(sessionStorage.getItem(CONFIG.storage.sessionKey)) || {}; } catch (e) { return {}; } }
    writeSession() { try { sessionStorage.setItem(CONFIG.storage.sessionKey, JSON.stringify(this.session)); } catch (e) { /* ok */ } }
    readBest() { try { return JSON.parse(localStorage.getItem(CONFIG.storage.bestKey)); } catch (e) { return null; } }
    writeBest(b) { try { localStorage.setItem(CONFIG.storage.bestKey, JSON.stringify(b)); } catch (e) { /* ok */ } }
  }

  customElements.define('fill-me-if-you-can', FillMeWidget);
  // expõe para ajustes finos e testes
  window.FillMe = { CONFIG, TEXT: T };

  const auto = !SCRIPT || SCRIPT.dataset.autostart !== 'false';
  const mount = () => { if (auto && !document.querySelector('fill-me-if-you-can')) document.body.appendChild(document.createElement('fill-me-if-you-can')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
