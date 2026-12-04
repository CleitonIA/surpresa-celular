'use strict';
/* ============================================================
 * ANIMAÇÃO DE ENTRADA (quando o jogo abre)
 *
 *  1. Homenagem: céu estrelado, "UMA HOMENAGEM AO MURILO" digitado e os
 *     amigos (Chara, DG, Angolano e Francisco) aparecendo um por um
 *  2. Perseguição: a cidade passa rápido no pôr do sol; os carros dos rivais
 *     cruzam a tela e o Chevette branco chega derrapando até parar
 *  3. O título "MURILO" despenca letra por letra (tremor, clarão, raios de sol)
 *     e a faixa vermelha "A JORNADA PELO CHEVETTE" desliza
 *  4. Murilo pula comemorando, confete e "APERTE QUALQUER TECLA" -> menu
 *
 * Antes de tudo, uma tela "CLIQUE PARA COMEÇAR": o navegador só libera o som
 * depois de um clique/tecla, então a animação só começa (com som) após esse gesto.
 * A animação NÃO pode ser pulada; só no fim ("APERTE QUALQUER TECLA") dá para seguir.
 * ============================================================ */
const Intro = (() => {
  const DUR = 11;                       // duração total antes de ir sozinho para o menu
  const T = {
    scene: 2.9,                         // fim da homenagem / começa a perseguição
    rivals: [3.15, 3.55, 3.95],         // cada rival cruza a tela
    carIn: 4.0, carStop: 5.5,           // o Chevette entra freando e para
    title: 5.7, slam: 6.55, sub: 6.9, hero: 7.3, press: 7.9,
  };
  const RIVAL_KEYS = ['chara', 'dg', 'angolano'];
  const FRIENDS = ['chara', 'dg', 'angolano', 'boss'];
  let t = 0, active = false, done = null, exitT = null, waiting = false, gateT = 0;
  let spr = null, dust = [], sparks = [], confetti = [], skids = [], stars = [], fired = {};
  let bgX = 0, shake = 0;
  const once = (k, fn) => { if (!fired[k]) { fired[k] = true; fn(); } };
  const prog = (a, b) => U.limit((t - a) / (b - a), 0, 1);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  function bounce(x) {                                         // queda com quique
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  }

  /* ---------- Entrada / saída ---------- */
  const EVS = ['keydown', 'pointerdown', 'touchstart', 'pointerup', 'touchend'];
  function onInput(e) {
    if (!active) return;
    e.preventDefault(); e.stopPropagation();
    AudioFX.init();                                            // aproveita o gesto para liberar o som
    const up = e.type === 'pointerup' || e.type === 'touchend';
    if (waiting) {                                             // 1º gesto: som liberado, começa a animação
      // no celular só "soltar o dedo" conta como gesto para liberar som e tela cheia
      if (e.repeat || !(e.type === 'keydown' || up)) return;
      waiting = false; t = 0;
      AudioFX.tone(660, 0.12, 'square', 0.08, 1.5);
      if (U.isTouch()) Mobile.goFullscreen();                  // celular: tela cheia e deitado
      return;
    }
    if (!up && t >= T.press && exitT === null && !e.repeat) exitT = t; // não dá para pular: só no fim
  }
  function start(onDone) {
    active = true; t = 0; exitT = null; done = onDone; fired = {}; waiting = true; gateT = 0;
    dust = []; sparks = []; confetti = []; skids = []; bgX = 0; shake = 0;
    const fig = (cfg, pose) => Sprites.figure(cfg, pose);
    spr = {
      car: Sprites.carSide(RIVALS.boss.color, RIVALS.boss.carOpt || {}),
      rivals: RIVAL_KEYS.map((k) => Sprites.carSide(RIVALS[k].color, RIVALS[k].carOpt || {})),
      friends: FRIENDS.map((k) => fig(RIVALS[k].portrait, 'idle')),
      hero: fig(PLAYER_INFO.portrait, 'up'),
      heroIdle: fig(PLAYER_INFO.portrait, 'idle'),
    };
    stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6, s: Math.random() < 0.15 ? 2 : 1 }));
    AudioFX.init();                                            // alguns navegadores já deixam tocar
    for (const ev of EVS) window.addEventListener(ev, onInput, { capture: true, passive: false });
  }
  function finish() {
    active = false;
    for (const ev of EVS) window.removeEventListener(ev, onInput, { capture: true });
    AudioFX.engine(0, false);
    if (done) done();
  }
  const isActive = () => active;

  /* ---------- Movimento ---------- */
  /** Velocidade da "câmera" (cidade passando): rápida na perseguição, para junto com o Chevette */
  const camSpeed = () => (t < T.scene ? 0 : t < T.carIn ? 360 : 360 * (1 - easeOut(prog(T.carIn, T.carStop))));
  /** Chevette: entra pela esquerda freando até o centro */
  const carX = () => Math.round(-140 + (W / 2 - 64 + 140) * easeOut(prog(T.carIn, T.carStop)));
  /** Rivais: cruzam a tela da esquerda para a direita, mais rápidos que a câmera */
  const rivalX = (i) => Math.round(-140 + (t - T.rivals[i]) * 520);

  /* ---------- Atualização ---------- */
  function update(dt) {
    if (waiting) { gateT += dt; return; }                     // esperando o clique para começar
    t += dt;
    bgX += camSpeed() * dt;
    shake = Math.max(0, shake - dt * 2.2);
    // sons
    if (t > T.scene && t < T.carStop + 0.2) AudioFX.engine(t < T.carIn ? 0.9 : 0.95 - 0.7 * prog(T.carIn, T.carStop), true);
    else AudioFX.engine(0, false);
    T.rivals.forEach((r, i) => { if (t > r + 0.15) once('whoosh' + i, () => { AudioFX.noise(0.35, 0.22, 900 + i * 300); AudioFX.tone(220 + i * 40, 0.25, 'sawtooth', 0.05, 1.8); }); });
    if (t > T.carStop - 0.55) once('skid', () => AudioFX.skid());
    for (let i = 0; i < 6; i++) if (t > T.title + i * 0.13 + 0.22) once('l' + i, () => { AudioFX.tone(260 + i * 70, 0.08, 'square', 0.1); shake = Math.max(shake, 0.25); });
    if (t > T.slam) once('slam', () => { AudioFX.noise(0.6, 0.35, 400); AudioFX.tone(90, 0.5, 'sawtooth', 0.18, 0.5); shake = 1; });
    if (t > T.sub) once('sub', () => AudioFX.tone(500, 0.3, 'square', 0.09, 2));
    if (t > T.hero) once('fan', () => {
      AudioFX.finish();
      for (let i = 0; i < 90; i++) confetti.push(newConfetti(true));
    });
    // poeira e marcas de pneu enquanto o Chevette freia
    const cx = carX();
    if (t > T.carIn && t < T.carStop + 0.1) {
      if (Math.random() < 0.85) dust.push({ x: cx + 10, y: 204 + Math.random() * 6, vx: -30 - Math.random() * 50, vy: -10 - Math.random() * 18, life: 0.7 });
      if (t > T.carStop - 0.6) skids.push({ wx: cx + bgX + 18 }, { wx: cx + bgX + 100 });
    }
    // fumaça dos rivais passando
    T.rivals.forEach((r, i) => {
      const rx = rivalX(i);
      if (t > r && rx < W + 20 && Math.random() < 0.5) dust.push({ x: rx + 4, y: 196 + Math.random() * 4, vx: -60, vy: -6, life: 0.4 });
    });
    for (const p of dust) { p.x += p.vx * dt - camSpeed() * dt * 0.3; p.y += p.vy * dt; p.life -= dt; }
    dust = dust.filter((p) => p.life > 0);
    // brilhos em volta do título e confete
    if (t > T.sub + 0.3 && Math.random() < 0.2) sparks.push({ x: 60 + Math.random() * 200, y: 14 + Math.random() * 70, life: 0.5 });
    for (const s of sparks) s.life -= dt;
    sparks = sparks.filter((s) => s.life > 0);
    if (t > T.hero && Math.random() < 0.5) confetti.push(newConfetti(false));
    for (const c of confetti) { c.vy += 60 * dt; c.x += (c.vx + Math.sin(t * 4 + c.p) * 12) * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
    confetti = confetti.filter((c) => c.y < H + 6);
    if (exitT === null && t >= DUR) exitT = t;
    if (exitT !== null && t - exitT > 0.55) finish();
  }
  const CONF_COLORS = ['#ffd23a', '#ff4a4a', '#3ab0ff', '#3aff8a', '#ff8ad8', '#ffffff'];
  function newConfetti(burst) {
    return burst
      ? { x: W / 2 + (Math.random() - 0.5) * 60, y: 70, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 120, r: 0, vr: 6, p: Math.random() * 6, c: pick(Math.random, CONF_COLORS) }
      : { x: Math.random() * W, y: -4, vx: (Math.random() - 0.5) * 20, vy: 20 + Math.random() * 30, r: 0, vr: 6, p: Math.random() * 6, c: pick(Math.random, CONF_COLORS) };
  }

  /* ---------- Desenho ---------- */
  /** 1) Homenagem */
  /** Tela inicial: espera o clique (o navegador só libera o som depois dele) */
  function drawGate(g) {
    g.fillStyle = '#05061a'; g.fillRect(0, 0, W, H);
    for (const s of stars) {
      const a = 0.25 + 0.5 * Math.abs(Math.sin(gateT * 1.5 + s.p));
      g.fillStyle = `rgba(200,210,255,${a.toFixed(2)})`; g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
    }
    // alto-falante com ondinhas
    const cx = W / 2, cy = 96;
    g.fillStyle = '#ffd23a';
    g.fillRect(cx - 14, cy - 4, 6, 8);
    for (let i = 0; i < 6; i++) g.fillRect(cx - 8 + i, cy - 4 - i, 1, 8 + i * 2);
    for (let k = 0; k < 3; k++) {
      const on = Math.floor(gateT * 3) % 4 > k;
      g.fillStyle = on ? '#ffd23a' : '#4a4a6a';
      const r = 6 + k * 5;
      for (let a = -0.8; a <= 0.8; a += 0.08) g.fillRect(Math.round(cx + 1 + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
    PixelFont.draw(g, 'LIGUE O SOM', W / 2, 124, { color: '#b9c3ff', align: 'center' });
    if (Math.floor(gateT * 2.2) % 2 === 0) {
      PixelFont.draw(g, U.hint('CLIQUE OU APERTE QUALQUER TECLA'), W / 2, 150, { color: '#ffd23a', align: 'center' });
      PixelFont.draw(g, 'PARA COMEÇAR', W / 2, 162, { color: '#ffd23a', align: 'center' });
    }
  }

  function drawTribute(g) {
    // céu estrelado
    g.fillStyle = '#05061a'; g.fillRect(0, 0, W, H);
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + s.p));
      g.fillStyle = `rgba(200,210,255,${a.toFixed(2)})`; g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
    }
    // texto digitado
    const line1 = 'UMA HOMENAGEM AO', n = Math.floor(prog(0.25, 0.85) * line1.length);
    PixelFont.draw(g, line1.slice(0, n), W / 2 - PixelFont.width(line1) / 2, 52, { color: '#b9c3ff' });
    if (n > 0 && n < line1.length && Math.floor(t * 12) % 2) {
      g.fillStyle = '#b9c3ff'; g.fillRect(Math.round(W / 2 - PixelFont.width(line1) / 2 + PixelFont.width(line1.slice(0, n)) + 1), 52, 3, 5);
    }
    // MURILO com brilho pulsando
    const k = prog(0.9, 1.3);
    if (k > 0) {
      const sz = 4, y = 66, word = 'MURILO', x0 = Math.round(W / 2 - PixelFont.width(word, sz) / 2);
      const gl = g.createRadialGradient(W / 2, y + 10, 4, W / 2, y + 10, 80);
      gl.addColorStop(0, `rgba(255,190,60,${(0.35 * k).toFixed(2)})`); gl.addColorStop(1, 'rgba(255,190,60,0)');
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      g.globalAlpha = k;
      PixelFont.raw(g, word, x0 + 2, y + 2 + Math.round((1 - easeOut(k)) * 10), sz, '#8c1414');
      PixelFont.raw(g, word, x0, y + Math.round((1 - easeOut(k)) * 10), sz, '#ffd23a');
      g.globalAlpha = 1;
    }
    // os amigos aparecendo um por um
    if (t > 1.3) {
      g.globalAlpha = prog(1.3, 1.6);
      PixelFont.draw(g, 'DE SEUS AMIGOS', W / 2, 104, { color: '#7a84b0', align: 'center' });
      g.globalAlpha = 1;
    }
    FRIENDS.forEach((key, i) => {
      const kk = prog(1.5 + i * 0.22, 1.8 + i * 0.22);
      if (kk <= 0) return;
      const im = spr.friends[i], cx = W / 2 + (i - 1.5) * 62, y = 120 + Math.round((1 - bounce(kk)) * -24);
      g.globalAlpha = Math.min(1, kk * 2);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(Math.round(cx - 12), 120 + im.height * 2 - 4, 24, 3);
      g.drawImage(im, Math.round(cx - im.width), y, im.width * 2, im.height * 2);
      PixelFont.draw(g, RIVALS[key].name, Math.round(cx), 120 + im.height * 2 + 2, { align: 'center', color: '#ffd23a' });
      g.globalAlpha = 1;
    });
    // fade de entrada e saída
    if (t < 0.25) { g.fillStyle = `rgba(0,0,0,${1 - t / 0.25})`; g.fillRect(0, 0, W, H); }
  }

  /** Persianas pretas fechando/abrindo na troca de cena */
  function drawBlinds(g) {
    const close = prog(T.scene - 0.35, T.scene), open = prog(T.scene, T.scene + 0.35);
    const k = t < T.scene ? close : 1 - open;
    if (k <= 0) return;
    g.fillStyle = '#000';
    for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, Math.ceil(16 * k));
  }

  /** 2) Cidade no pôr do sol, rua e carros */
  function drawScene(g) {
    const sky = THEMES.urban.sky;
    const bh = Math.ceil(160 / sky.length);
    sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * bh, W, bh); });
    // raios de sol girando atrás do título (depois da pancada)
    if (t > T.slam - 0.1) {
      const a = prog(T.slam - 0.1, T.slam + 0.4) * 0.16;
      g.save(); g.translate(W / 2, 52); g.rotate(t * 0.25);
      g.fillStyle = `rgba(255,236,160,${a.toFixed(3)})`;
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(220, -26); g.lineTo(220, 26); g.closePath(); g.fill();
      }
      g.restore();
    }
    // sol retrô com faixas
    const sy = 112, r = 34;
    for (let y = -r; y <= 0; y++) {
      const band = y > -22 && ((y + 40) % 6) < (y > -10 ? 3 : 2);
      if (band) continue;
      const hw = Math.sqrt(r * r - y * y);
      g.fillStyle = y < -24 ? '#ffe27a' : y < -12 ? '#ffb347' : '#ff7a4a';
      g.fillRect(Math.round(W / 2 - hw), sy + y, Math.round(hw * 2), 1);
    }
    // cidade ao fundo (camadas do tema urbano) em parallax: corre na perseguição
    THEMES.urban.layers.slice(1).forEach((l, i) => {
      const img = l.img, f = 0.15 + i * 0.3;
      const ox = Math.floor((bgX * f + t * (4 + i * 6)) % img.width);
      const y = 152 - img.height;
      for (let x = -ox; x < W; x += img.width) g.drawImage(img, x, y);
    });
    // calçada, asfalto, guia e faixas (andam com a câmera)
    g.fillStyle = '#8e8e86'; g.fillRect(0, 152, W, 14);
    g.fillStyle = '#b8b8b0'; g.fillRect(0, 152, W, 2);
    g.fillStyle = '#7a7a72';
    for (let x = -Math.floor(bgX % 24); x < W; x += 24) g.fillRect(x, 154, 1, 12);           // juntas da calçada
    g.fillStyle = '#4a4a54'; g.fillRect(0, 166, W, 74);
    g.fillStyle = '#c23a3a'; g.fillRect(0, 166, W, 3);
    g.fillStyle = '#e6e6e6';
    for (let x = -Math.floor(bgX % 12); x < W; x += 12) g.fillRect(x, 166, 6, 3);
    for (let x = -Math.floor(bgX % 28); x < W; x += 28) g.fillRect(x, 224, 14, 3);
    // marcas de pneu
    g.fillStyle = 'rgba(20,20,24,0.55)';
    for (const s of skids) { const x = Math.round(s.wx - bgX); if (x > -4 && x < W) g.fillRect(x, 210, 3, 2); }
    // rivais cruzando (pista de trás), com o nome em cima
    T.rivals.forEach((r0, i) => {
      if (t < r0) return;
      const x = rivalX(i), y = 196 - 52;
      if (x > W + 10) return;
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (let j = 0; j < 3; j++) g.fillRect(x - 24 - j * 16 - ((t * 500) % 16), y + 18 + j * 10, 20, 1);
      g.drawImage(spr.rivals[i], x, y + (Math.floor(t * 20) % 2), 128, 52);
      PixelFont.draw(g, RIVALS[RIVAL_KEYS[i]].name, x + 64, y - 8, { align: 'center', color: '#ffd23a' });
    });
    // poeira
    for (const p of dust) { g.fillStyle = `rgba(216,207,184,${Math.min(1, p.life * 1.6).toFixed(2)})`; g.fillRect(Math.round(p.x), Math.round(p.y), 3, 3); }
    // Chevette (traços de velocidade enquanto anda, "mergulho" ao frear)
    const x = carX(), y = 212 - 52, moving = t < T.carStop;
    if (t > T.carIn) {
      if (moving) {
        g.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 4; i++) g.fillRect(x - 30 - i * 14 - ((t * 400) % 20), y + 14 + i * 9, 22, 1);
      }
      const nose = moving ? (t > T.carStop - 0.5 ? prog(T.carStop - 0.5, T.carStop) : 0) : Math.max(0, 1 - (t - T.carStop) * 4);
      g.save(); g.translate(x + 64, y + 52); g.rotate(nose * 0.035); g.drawImage(spr.car, -64, -52 + (moving ? Math.floor(t * 18) % 2 : 0), 128, 52); g.restore();
      // farol piscando quando o carro para
      if (t > T.carStop + 0.05 && t < T.carStop + 0.7 && Math.floor((t - T.carStop) * 8) % 2 === 0) {
        const grd = g.createRadialGradient(x + 124, y + 28, 1, x + 124, y + 28, 40);
        grd.addColorStop(0, 'rgba(255,250,200,0.95)'); grd.addColorStop(1, 'rgba(255,250,200,0)');
        g.fillStyle = grd; g.fillRect(x + 84, y - 12, 80, 80);
      }
    }
    // Murilo pula do lado do carro comemorando
    if (t > T.hero) {
      const k = prog(T.hero, T.hero + 0.35);
      const jump = t < T.hero + 0.35 ? Math.sin(k * Math.PI) * 28 : Math.abs(Math.sin((t - T.hero) * 5)) * 6;
      const im = t < T.hero + 0.1 ? spr.heroIdle : spr.hero;
      const hx = x - 54, hy = 214 - im.height * 2 - Math.round(jump);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(hx + 12, 212, 28, 3);
      g.drawImage(im, hx, hy, im.width * 2, im.height * 2);
    }
  }

  /** 3) Título caindo + faixa do subtítulo */
  function drawTitle(g) {
    const word = 'MURILO', s = 7, cw = 4 * s, total = PixelFont.width(word, s);
    const x0 = Math.round(W / 2 - total / 2), baseY = 16;
    for (let i = 0; i < word.length; i++) {
      const k = prog(T.title + i * 0.13, T.title + i * 0.13 + 0.55);
      if (k <= 0) continue;
      const y = Math.round(-50 + (baseY + 50) * bounce(k));
      const x = x0 + i * cw;
      // contorno, extrusão 3D e letra dourada com faixa clara em cima
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) PixelFont.raw(g, word[i], x + dx * 2, y + dy * 2, s, '#1a0a1e');
      for (let d = 4; d >= 1; d--) PixelFont.raw(g, word[i], x + d, y + d, s, d > 2 ? '#5a0c0c' : '#8c1414');
      PixelFont.raw(g, word[i], x, y, s, '#ffb020');
      g.save(); g.beginPath(); g.rect(x - 2, y - 2, cw, s * 2 + 2); g.clip();
      PixelFont.raw(g, word[i], x, y, s, '#ffe27a');
      g.restore();
      g.fillStyle = '#fff6c8'; g.fillRect(x, y, s, Math.ceil(s / 2));                  // reflexo no canto
    }
    // clarão na pancada final
    const fl = t > T.slam ? Math.max(0, 1 - (t - T.slam) / 0.35) : 0;
    if (fl > 0) { g.fillStyle = `rgba(255,255,240,${(fl * 0.7).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    // brilho passando pelo título de tempos em tempos
    const sh = ((t - (T.sub + 0.5)) % 2.6) / 0.6;
    if (t > T.sub + 0.5 && sh > 0 && sh < 1) {
      const bx = x0 - 20 + (total + 40) * sh;
      g.save(); g.beginPath(); g.rect(x0, baseY, total, 5 * s); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath(); g.moveTo(bx, baseY); g.lineTo(bx + 12, baseY); g.lineTo(bx + 2, baseY + 5 * s); g.lineTo(bx - 10, baseY + 5 * s); g.closePath(); g.fill();
      g.restore();
    }
    // faixa vermelha com o subtítulo, deslizando da direita
    const k2 = prog(T.sub, T.sub + 0.45);
    if (k2 > 0) {
      const a = 'A JORNADA PELO ', b = 'CHEVETTE', sz = 1;
      const tw = PixelFont.width(a + b, sz), rw = tw + 34, rh = 13;
      const rx = Math.round(W / 2 - rw / 2 + (1 - easeOut(k2)) * 300), ry = baseY + 5 * s + 10;
      g.fillStyle = '#3a0606';
      g.beginPath(); g.moveTo(rx + 1, ry + 2); g.lineTo(rx + rw + 1, ry + 2); g.lineTo(rx + rw - 7, ry + rh / 2 + 2); g.lineTo(rx + rw + 1, ry + rh + 2); g.lineTo(rx + 1, ry + rh + 2); g.lineTo(rx + 9, ry + rh / 2 + 2); g.closePath(); g.fill();
      g.fillStyle = '#c8241c';
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + rw, ry); g.lineTo(rx + rw - 8, ry + rh / 2); g.lineTo(rx + rw, ry + rh); g.lineTo(rx, ry + rh); g.lineTo(rx + 8, ry + rh / 2); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(rx + 6, ry + 1, rw - 12, 1);
      const tx = Math.round(W / 2 - tw / 2 + (1 - easeOut(k2)) * 300), ty = ry + 4;
      PixelFont.draw(g, a, tx, ty, { color: '#ffffff', shadowColor: '#3a0606' });
      PixelFont.draw(g, b, tx + PixelFont.width(a), ty, { color: '#ffd23a', shadowColor: '#3a0606' });
    }
    for (const sp of sparks) {                                            // estrelinhas
      const a = Math.min(1, sp.life * 3), r = Math.round(2 + sp.life * 4);
      g.fillStyle = `rgba(255,246,176,${a.toFixed(2)})`;
      g.fillRect(sp.x - r, sp.y, r * 2 + 1, 1); g.fillRect(sp.x, sp.y - r, 1, r * 2 + 1);
    }
  }

  function draw(g) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (waiting) { drawGate(g); g.restore(); return; }
    if (t < T.scene) drawTribute(g);
    else {
      const sx = shake > 0 ? Math.round((Math.random() - 0.5) * 6 * shake) : 0, sy = shake > 0 ? Math.round((Math.random() - 0.5) * 6 * shake) : 0;
      g.save(); g.translate(sx, sy);
      drawScene(g);
      drawTitle(g);
      g.restore();
      for (const c of confetti) {                                       // confete por cima de tudo
        g.fillStyle = c.c;
        const w = Math.abs(Math.cos(c.r)) > 0.5 ? 3 : 1;
        g.fillRect(Math.round(c.x), Math.round(c.y), w, 2);
      }
      if (t > T.press && Math.floor(t * 2.5) % 2 === 0) {
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(W / 2 - 64, 228, 128, 10);
        PixelFont.draw(g, U.hint('APERTE QUALQUER TECLA'), W / 2, 230, { color: '#ffd23a', align: 'center' });
      }
    }
    drawBlinds(g);
    if (exitT !== null) {                                                 // clarão branco para o menu
      g.fillStyle = `rgba(255,255,255,${U.limit((t - exitT) / 0.5, 0, 1)})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  return { start, update, draw, isActive };
})();
