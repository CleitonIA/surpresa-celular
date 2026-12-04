'use strict';
/* ============================================================
 * GRANDE FINAL: fogos de artifício, confete, cena da entrega
 * das chaves do Chevette e créditos finais animados.
 * Tudo desenhado no canvas 320x240.
 * ============================================================ */

/* ---------- Fogos de artifício ---------- */
const Fireworks = {
  rockets: [], sparks: [],
  clear() { this.rockets = []; this.sparks = []; },
  launch(x, sound = true) {
    this.rockets.push({
      x: x !== undefined ? x : 30 + Math.random() * (W - 60), y: H * 0.72,
      vy: -150 - Math.random() * 60, fuse: 0.55 + Math.random() * 0.35,
      color: pick(Math.random, ['#ff5a5a', '#ffd23a', '#5ad1ff', '#7CFC9A', '#ff8af0', '#ffffff']),
    });
    if (sound) AudioFX.firework();
  },
  update(dt) {
    for (const r of this.rockets) {
      r.y += r.vy * dt; r.fuse -= dt;
      if (r.fuse <= 0) {
        r.dead = true;
        const n = 34;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, sp = 50 + Math.random() * 40;
          this.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.3, color: r.color });
        }
      }
    }
    this.rockets = this.rockets.filter((r) => !r.dead);
    for (const s of this.sparks) { s.vy += 45 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.985; s.life -= dt; }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  },
  draw(g) {
    g.fillStyle = '#fff6d0';
    for (const r of this.rockets) g.fillRect(Math.round(r.x), Math.round(r.y), 1, 3);
    for (const s of this.sparks) {
      g.globalAlpha = Math.min(1, s.life);
      g.fillStyle = s.color;
      g.fillRect(Math.round(s.x), Math.round(s.y), s.life > 0.9 ? 2 : 1, s.life > 0.9 ? 2 : 1);
    }
    g.globalAlpha = 1;
  },
};

/* ---------- Confete ---------- */
const Confetti = {
  bits: [],
  clear() { this.bits = []; },
  burst(n = 70) {
    for (let i = 0; i < n; i++) {
      this.bits.push({
        x: Math.random() * W, y: -Math.random() * 120, vy: 25 + Math.random() * 35,
        ph: Math.random() * 6, color: pick(Math.random, ['#ff5a5a', '#ffd23a', '#5ad1ff', '#7CFC9A', '#ff8af0', '#ffffff']),
      });
    }
  },
  update(dt) {
    for (const b of this.bits) { b.y += b.vy * dt; b.ph += dt * 5; b.x += Math.sin(b.ph) * 12 * dt; }
    this.bits = this.bits.filter((b) => b.y < H + 4);
  },
  draw(g) {
    for (const b of this.bits) {
      g.fillStyle = b.color;
      g.fillRect(Math.round(b.x), Math.round(b.y), Math.sin(b.ph) > 0 ? 2 : 1, 2);
    }
  },
};

/* ---------- Cena da entrega das chaves + créditos ---------- */
const Cutscene = (() => {
  let t = 0, phase = 'scene', onEnd = null, img = null, nextFw = 0, nextConf = 0;
  let creditsY = 0, creditsLines = [];
  const S = 2;              // escala dos personagens/carro
  const FEET = 216;         // linha do chão (pés)
  const flags = {};         // sons/eventos já disparados

  function buildImages() {
    if (img) return;
    const fig = (cfg) => ({
      idle: Sprites.figure(cfg, 'idle'), up: Sprites.figure(cfg, 'up'), give: Sprites.figure(cfg, 'give'),
      walk: [Sprites.figure(cfg, 'walk', 0), Sprites.figure(cfg, 'walk', 1)],
    });
    img = {
      car: Sprites.carSide(RIVALS.boss.color, RIVALS.boss.carOpt || {}),   // Chevette branco (prêmio)
      key: Sprites.carKey(),
      murilo: fig(PLAYER_INFO.portrait),
      boss: fig(RIVALS.boss.portrait),
      chara: fig(RIVALS.chara.portrait),
      dg: fig(RIVALS.dg.portrait),
      angolano: fig(RIVALS.angolano.portrait),
      matt: Object.assign(fig(NPCS.matt.portrait), { eat: Sprites.figure(NPCS.matt.portrait, 'eat') }),
      burger: Sprites.burger(),
    };
  }

  function start(done) {
    buildImages();
    t = 0; phase = 'scene'; onEnd = done; nextFw = 10; nextConf = 10;
    Object.keys(flags).forEach((k) => delete flags[k]);
    Fireworks.clear(); Confetti.clear();
    AudioFX.playMusic('finale');
    buildCredits();
  }

  function buildCredits() {
    const boss = CONFIG.BOSS_NAME.toUpperCase();
    creditsLines = [
      ['MURILO', 4, '#ffd23a'], ['A JORNADA PELO CHEVETTE', 2, '#ffffff'], null, null,
      ['UMA HOMENAGEM AO MURILO', 2, '#7CFC9A'], ['E AOS AMIGOS DO DISCORD', 2, '#7CFC9A'], null, null,
      ['ELENCO', 2, '#ffd23a'], null,
      ['MURILO', 1, '#ff7b7b'], ['O PILOTO SONHADOR', 1, '#b9c3ff'], null,
      ['CHARA', 1, '#7fe09a'], ['O PROVOCADOR DA CIDADE', 1, '#b9c3ff'], null,
      ['DG', 1, '#c8a0ff'], ['O REI DE SAMPA', 1, '#b9c3ff'], null,
      ['ANGOLANO', 1, '#ffb27a'], ['A LENDA DA SAVANA', 1, '#b9c3ff'], null,
      [boss, 1, '#fff0a0'], ['O DONO DO CHEVETTE', 1, '#b9c3ff'], null, null,
      ['PARTICIPACAO ESPECIAL', 2, '#ffd23a'], null,
      ['ALEK', 1, '#ffb020'], ['O REI DO CARRINHO DE MAO', 1, '#b9c3ff'], null,
      ['MATT', 1, '#a8c870'], ['O MILICO DO HAMBURGUER', 1, '#b9c3ff'], null,
      ['CLARA', 1, '#5ae0e8'], ['A CARIOCA DA BARRACA', 1, '#b9c3ff'], null,
      ['ZE TURBO  BIA NITRO', 1, '#ffffff'], ['TIO FUSCA  DONA LURDES', 1, '#ffffff'], null, null,
      ['CRIADO POR', 2, '#ffd23a'], null, [boss, 1, '#ffffff'], null, null,
      ['FEITO COM HTML5 CANVAS', 1, '#b9c3ff'], ['SPRITES, MUSICAS E SONS ORIGINAIS', 1, '#b9c3ff'], null, null, null,
      ['UM SONHO REALIZADO.', 2, '#ffffff'], ['UMA AMIZADE PARA SEMPRE.', 2, '#ffffff'], null, null, null,
      ['PARA A GALERA DO DISCORD:', 2, '#c8a0ff'], ['OBRIGADO POR CADA CALL,', 1, '#ffffff'], ['CADA ZOEIRA E CADA PARTIDA.', 1, '#ffffff'], ['ESSE JOGO E DE VOCES.', 1, '#ffffff'], null, null, null,
      ['OBRIGADO POR JOGAR!', 2, '#7CFC9A'], null, null, null, null,
      ['FIM', 5, '#ffd23a'],
    ];
    creditsY = H - 54;
  }

  /** A comemoração e os créditos finais NÃO podem ser pulados (homenagem: assista até o fim) */
  function skip() { /* sem pular */ }
  function finish() {
    phase = 'done';
    Fireworks.clear(); Confetti.clear();
    if (onEnd) { const f = onEnd; onEnd = null; f(); }
  }

  const once = (k, fn) => { if (!flags[k]) { flags[k] = true; fn(); } };
  const lerp = (a, b, p) => a + (b - a) * U.limit(p, 0, 1);

  function update(dt) {
    if (phase === 'done') return;
    t += dt;
    Fireworks.update(dt); Confetti.update(dt);
    if (phase === 'scene') {
      once('cheer', () => AudioFX.cheer());
      if (t > 4.4) once('keys', () => AudioFX.keys());
      if (t > 5.4) once('keys2', () => { AudioFX.keys(); AudioFX.cheer(); });
      if (t > 9.4) once('honk', () => AudioFX.honk());
      if (t > 10) {
        if (t > nextFw) { Fireworks.launch(); nextFw = t + 0.45 + Math.random() * 0.5; }
        if (t > nextConf) { Confetti.burst(40); nextConf = t + 2.5; }
      }
      if (t > 21) { phase = 'credits'; t = 0; creditsY = H - 54; }
    } else if (phase === 'credits') {
      creditsY -= 20 * dt;
      if (t > nextFw && Math.random() < 0.5) { Fireworks.launch(undefined, false); }
      if (t > nextFw) nextFw = t + 1.2;
      const total = creditsLines.reduce((a, l) => a + lineH(l), 0);
      if (creditsY + total < 60) finish();
    }
  }
  const lineH = (l) => (l ? 6 * l[1] + 6 : 10);

  /* ---------- Desenho ---------- */
  /* Cenário da comemoração: o mirante no alto do Monte Haruna, à noite, depois da
   * grande final — lago com as luzes da cidade lá embaixo, lua cheia, cedros, lanternas
   * de papel penduradas para a festa, torii e a máquina de bebidas acesa. */
  let backdrop = null;
  function buildBackdrop() {
    const th = THEMES.touge;
    return Sprites.makeCanvas(W, H, (g) => {
      const bh = Math.ceil(150 / th.sky.length);
      th.sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * bh, W, bh); });
      g.drawImage(th.layers[0].img, 0, 0);                                         // estrelas
      // lua cheia com brilho
      const mx = 250, my = 30, mr = 13;
      const gl = g.createRadialGradient(mx, my, mr, mx, my, mr * 3);
      gl.addColorStop(0, 'rgba(230,230,255,0.35)'); gl.addColorStop(1, 'rgba(230,230,255,0)');
      g.fillStyle = gl; g.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
      for (let y = -mr; y <= mr; y++) { const hw = Math.round(Math.sqrt(mr * mr - y * y)); g.fillStyle = '#f2efd8'; g.fillRect(mx - hw, my + y, hw * 2, 1); }
      g.fillStyle = '#d8d4bc'; g.fillRect(mx - 5, my - 3, 3, 3); g.fillRect(mx + 3, my + 3, 4, 3);
      // montanhas e o lago com a cidade
      g.drawImage(th.layers[1].img, -60, 128 - th.layers[1].img.height);
      g.drawImage(th.layers[2].img, -100, 142 - th.layers[2].img.height);
      // reflexo da lua no lago
      g.fillStyle = 'rgba(242,239,216,0.35)';
      for (let k = 0; k < 4; k++) g.fillRect(mx - 8 + k * 2, 130 + k * 3, 16 - k * 4, 1);
      // guard-rail na beira do mirante
      g.fillStyle = '#8a8a90'; for (let x = 6; x < W; x += 26) g.fillRect(x, 140, 2, 10);
      g.fillStyle = '#f2f2f2'; g.fillRect(0, 140, W, 3); g.fillStyle = '#b8b8c0'; g.fillRect(0, 143, W, 1);
      // cedros nos dois lados
      const cd = SCENERY.cedars;
      [[-14, 78], [10, 92], [272, 80], [296, 96]].forEach(([x, y], i) => g.drawImage(cd[i % cd.length], x, y, 34, 34 * cd[i % cd.length].height / 20));
      // torii ao fundo à direita e lanternas de pedra
      g.drawImage(SCENERY.torii, 236, 104, 44, 38);
      g.drawImage(SCENERY.stoneLantern, 30, 126, 14, 26); g.drawImage(SCENERY.stoneLantern, 278, 126, 14, 26);
      // chão: estacionamento do mirante (asfalto com vagas)
      g.fillStyle = '#2e2e36'; g.fillRect(0, 150, W, H - 150);
      g.fillStyle = '#34343e'; for (let y = 156; y < H; y += 8) g.fillRect(0, y, W, 4);
      g.fillStyle = '#d8d8d8'; for (let x = 4; x < W; x += 44) g.fillRect(x, 152, 2, 22);
      g.fillRect(0, 152, W, 1);
      // máquina de bebidas acesa no canto
      g.drawImage(SCENERY.vending, 4, 120, 18, 32);
      const vg = g.createRadialGradient(13, 140, 4, 13, 140, 34);
      vg.addColorStop(0, 'rgba(190,230,255,0.35)'); vg.addColorStop(1, 'rgba(190,230,255,0)');
      g.fillStyle = vg; g.fillRect(0, 110, 50, 60);
    });
  }
  function drawBackdrop(g) {
    if (!backdrop) backdrop = buildBackdrop();
    g.drawImage(backdrop, 0, 0);
    // varal de lanternas de papel (vermelhas) balançando, com a faixa de campeão
    const sway = Math.sin(t * 1.6) * 1.5;
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 62); g.quadraticCurveTo(W / 2, 92 + sway, W, 62); g.stroke();
    for (let k = 0; k < 11; k++) {
      const x = 14 + k * 29, y = 62 + Math.sin((x / W) * Math.PI) * 26 + sway * Math.sin((x / W) * Math.PI) + 2;
      const glow = g.createRadialGradient(x, y + 5, 1, x, y + 5, 12);
      glow.addColorStop(0, 'rgba(255,120,60,0.45)'); glow.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = glow; g.fillRect(x - 12, y - 7, 24, 24);
      g.fillStyle = '#1e1e1e'; g.fillRect(x - 3, y, 6, 1); g.fillRect(x - 3, y + 10, 6, 1);
      g.fillStyle = k % 3 === 1 ? '#f0e6c8' : '#d6281e'; g.fillRect(x - 4, y + 1, 8, 9);
      g.fillStyle = k % 3 === 1 ? '#fff8e0' : '#ff6a4a'; g.fillRect(x - 2, y + 2, 2, 7);
    }
    // dois mastros de bambu fincados no chão segurando a faixa (amarrada nas pontas)
    for (const px of [64, 253]) {
      g.fillStyle = '#6a5a2a'; g.fillRect(px, 88, 3, 66);
      g.fillStyle = '#9a8a4a'; g.fillRect(px, 88, 1, 66);
      g.fillStyle = '#4a3e1c'; for (let y = 96; y < 154; y += 10) g.fillRect(px, y, 3, 1);   // nós do bambu
      g.fillStyle = '#3a3226'; g.fillRect(px - 1, 152, 5, 2);                             // base no chão
    }
    g.strokeStyle = '#d8c8a0'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(66, 92); g.lineTo(70, 97); g.moveTo(66, 112); g.lineTo(70, 109);
    g.moveTo(254, 92); g.lineTo(250, 97); g.moveTo(254, 112); g.lineTo(250, 109); g.stroke();
    g.fillStyle = '#8c1414'; g.fillRect(70, 96, 180, 14);
    g.fillStyle = '#ffd23a'; g.fillRect(70, 96, 180, 1); g.fillRect(70, 109, 180, 1);
    PixelFont.draw(g, 'CAMPEAO: MURILO!', W / 2, 101, { align: 'center', color: '#ffd23a' });
    // luz dos faróis e dos postes no chão onde estão os personagens
    const grd = g.createRadialGradient(W / 2, 205, 10, W / 2, 205, 140);
    grd.addColorStop(0, 'rgba(255,230,170,0.30)'); grd.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = grd; g.fillRect(0, 110, W, H - 110);
  }
  /** Matt, o milico da blitz, chega e fica comendo um hambúrguer na festa */
  function drawMattEating(g) {
    const T0 = 6.6, ARRIVE = 8.4, x0 = W + 40, x1 = 252;
    if (t < T0) return;
    if (t < ARRIVE) { drawFig(g, img.matt, lerp(x0, x1, (t - T0) / (ARRIVE - T0)), 'walk', -1); return; }
    drawFig(g, img.matt, x1, 'eat', -1);
    // hambúrguer na mão, diminuindo a cada mordida (depois vem outro!)
    const te = t - ARRIVE, BITE = 1.3;
    const bites = Math.floor(te / BITE) % 5;
    const k = 1 - bites * 0.17;
    const bw = img.burger.width * 1.5 * k, bh = img.burger.height * 1.5 * k;
    const hx = x1 - 18, hy = FEET - 44;              // na altura da boca, sem cobrir os olhos
    g.drawImage(img.burger, Math.round(hx - bw / 2), Math.round(hy - bh / 2), bw, bh);
    // "NHAC!" e farelos logo depois de cada mordida
    const sinceBite = te % BITE;
    if (sinceBite < 0.45 && te > BITE * 0.5) {
      PixelFont.draw(g, bites === 0 ? 'OUTRO!' : 'NHAC!', x1 - 4, FEET - 96 - sinceBite * 20, { align: 'center', color: '#ffb347' });
      g.fillStyle = '#d8862a';
      for (let i = 0; i < 4; i++) g.fillRect(Math.round(hx - 6 + i * 4), Math.round(hy + 8 + sinceBite * 40 + (i % 2) * 3), 2, 2);
    }
  }

  function drawFig(g, set, x, pose, face, jump = 0) {
    let im;
    if (pose === 'walk') im = set.walk[Math.floor(t * 6) % 2];
    else im = set[pose];
    const w = im.width * S, h = im.height * S;
    const y = FEET - h - Math.round(jump);
    g.save();
    if (face < 0) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(im, -w / 2, y, w, h); }
    else g.drawImage(im, Math.round(x - w / 2), y, w, h);
    g.restore();
  }

  function bubble(g, x, y, lines) {
    const w = Math.max(...lines.map((l) => PixelFont.width(l))) + 8, h = lines.length * 8 + 6;
    const bx = Math.round(U.limit(x - w / 2, 2, W - w - 2));
    g.fillStyle = '#000'; g.fillRect(bx - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#ffffff'; g.fillRect(bx, y, w, h);
    g.fillRect(Math.round(x) - 2, y + h, 5, 3); g.fillRect(Math.round(x) - 1, y + h + 3, 3, 2);
    lines.forEach((l, i) => PixelFont.draw(g, l, bx + 4, y + 4 + i * 8, { color: '#111', shadow: false }));
  }

  function caption(g, text, alpha = 1) {
    g.globalAlpha = alpha;
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, 20, W, 14);
    PixelFont.draw(g, text, W / 2, 24, { align: 'center', color: '#ffffff' });
    g.globalAlpha = 1;
  }

  function drawScene(g) {
    drawBackdrop(g);

    // Chevette no centro, com faróis piscando ao destravar
    const carW = img.car.width * S, carH = img.car.height * S;
    const carX = W / 2 - carW / 2, carY = FEET - 8 - carH;
    g.drawImage(img.car, carX, carY, carW, carH);
    const blink = (t > 9.4 && t < 9.6) || (t > 9.75 && t < 9.95);
    if (blink) {
      g.fillStyle = 'rgba(255,250,180,0.85)';
      g.fillRect(carX + carW - 4, carY + 20, 14, 8);
      g.fillStyle = 'rgba(255,60,60,0.85)'; g.fillRect(carX - 8, carY + 20, 10, 6);
    }
    // brilho no carro
    if (Math.floor(t * 2) % 3 === 0) { g.fillStyle = '#ffffff'; g.fillRect(carX + 60 + (Math.floor(t) % 4) * 14, carY + 22, 2, 2); }

    // Amigos entram e aplaudem
    const clap = Math.floor(t * 3.5) % 2 ? 'up' : 'idle';
    const friend = (set, from, to, t0, face) => {
      if (t < t0) return;
      const p = (t - t0) / 1.8;
      drawFig(g, set, lerp(from, to, p), p < 1 ? 'walk' : clap, face);
    };
    friend(img.chara, -30, 22, 6, 1);
    friend(img.dg, -60, 58, 6.3, 1);
    friend(img.angolano, W + 30, W - 18, 6.1, -1);
    drawMattEating(g);

    // Dono do Chevette: entra pela direita, entrega a chave
    const bossX = lerp(W + 20, 196, (t - 1.5) / 2.5);
    const bossPose = t < 1.5 ? 'idle' : t < 4 ? 'walk' : t < 5.6 ? 'give' : clap;
    drawFig(g, img.boss, bossX, bossPose, -1);

    // Murilo: entra pela esquerda, recebe a chave, comemora, vai para o lado do carro
    let mx, mPose = 'idle', jump = 0;
    if (t < 1) mx = -20;
    else if (t < 3.5) { mx = lerp(-20, 112, (t - 1) / 2.5); mPose = 'walk'; }
    else if (t < 8.5) {
      mx = 112;
      if (t > 5.4) { mPose = 'up'; jump = Math.abs(Math.sin((t - 5.4) * 6)) * 14 * Math.max(0, 1 - (t - 5.4) / 3.2); }
    } else if (t < 9.4) { mx = lerp(112, 150, (t - 8.5) / 0.9); mPose = 'walk'; }
    else { mx = 150; mPose = t > 10 ? (Math.floor(t * 2) % 2 ? 'up' : 'idle') : 'idle'; }
    drawFig(g, img.murilo, mx, mPose, 1, jump);

    // A chave voando do dono para o Murilo
    if (t >= 4.4 && t < 5.4) {
      const p = (t - 4.4) / 1.0;
      const kx = lerp(bossX - 26, 122, p), ky = lerp(FEET - 42, FEET - 30, p) - Math.sin(p * Math.PI) * 34;  // da mão do dono do Chevette para a do Murilo
      g.drawImage(img.key, Math.round(kx - 10), Math.round(ky), 20, 10);
      if (Math.floor(t * 20) % 2) { g.fillStyle = '#fff'; g.fillRect(Math.round(kx + 8), Math.round(ky - 4), 2, 2); }
    } else if (t >= 5.4) {
      // chave erguida na mão do Murilo
      const handY = mPose === 'up' ? FEET - 66 - jump : FEET - 28;   // mão erguida ou ao lado do corpo
      g.drawImage(img.key, Math.round(mx + 8), Math.round(handY), 20, 10);
    }

    // Falas (balões)
    if (t > 4 && t < 7.6) bubble(g, bossX, FEET - 112, ['CUIDA BEM DESSE CARRO, HEIN?', 'ELE AGORA E SEU.']);
    if (t > 7.8 && t < 10.4) bubble(g, mx, FEET - 112, ['PODE DEIXAR!', 'O CHEVETTE E MEU!!!']);

    Confetti.draw(g);
    Fireworks.draw(g);

    // Legendas
    if (t < 4) caption(g, 'A GRANDE PREMIACAO', Math.min(1, t));
    else if (t > 10.5 && t < 13.5) caption(g, 'MURILO FINALMENTE CONQUISTA SEU CHEVETTE.');

    // Mensagem final
    if (t > 13.5) {
      const a = U.limit((t - 13.5) / 1.5, 0, 1);
      g.fillStyle = `rgba(0,0,0,${0.7 * a})`; g.fillRect(0, 0, W, H);
      g.globalAlpha = a;
      PixelFont.draw(g, 'UM SONHO REALIZADO.', W / 2, 46, { size: 2, align: 'center', color: '#ffd23a', shadowColor: '#8c1414' });
      PixelFont.draw(g, 'UMA AMIZADE PARA SEMPRE.', W / 2, 68, { size: 2, align: 'center', color: '#ffffff', shadowColor: '#1d2b6b' });
      g.globalAlpha = 1;
      Fireworks.draw(g);
    }

    // Fade-in inicial
    if (t < 1) { g.fillStyle = `rgba(0,0,0,${1 - t})`; g.fillRect(0, 0, W, H); }
  }

  /* ---------- Créditos: o Chevette do Murilo fugindo do jipe do Matt e do bugre da Clara (alternando),
   * alternando entre as pistas do campeonato ---------- */
  const CREDIT_SCENES = ['urban', 'pride', 'sp', 'highway', 'savanna', 'touge', 'obra'];   // alterna Matt (pares) e Clara (ímpares)
  /** Segundos de cada cenário: a duração dos créditos dividida igualmente (todos os 7 aparecem) */
  const sceneDur = () => { const total = creditsLines.reduce((a, l) => a + lineH(l), 0); return Math.max(5, ((H - 54) + total - 60) / 20 / CREDIT_SCENES.length); };
  let jeepSideImg = null;

  /** Objetos de beira de pista de cada cenário (passam rápido ao fundo) */
  function roadsideFor(key) {
    switch (key) {
      case 'urban': return [...SCENERY.buildings.slice(0, 6), SCENERY.lampL, ...SCENERY.houses.slice(0, 3)];
      case 'highway': return [...SCENERY.pines, ...SCENERY.trees.slice(0, 3), SCENERY.speed110, SCENERY.signs[1]];
      case 'rural': return [...SCENERY.ruralTrees, SCENERY.fence, SCENERY.barn, SCENERY.haystack, SCENERY.cow];
      case 'pride': return [...SCENERY.crowds.map((c) => c[0]), SCENERY.rainbowFlag[0], SCENERY.transFlag[0], SCENERY.trio];
      case 'sp': return [...SCENERY.spBuildings.slice(0, 6), SCENERY.chimney, SCENERY.lampL];
      case 'savanna': return [...SCENERY.acacias, SCENERY.baobab, SCENERY.termite, SCENERY.hut, SCENERY.giraffeDecor];
      case 'obra': return [SCENERY.scaffold, SCENERY.sandPile, SCENERY.crane, SCENERY.bricks, SCENERY.mixer[0], SCENERY.emptyBarrow, SCENERY.obraSigns[2]];
      default: return [...SCENERY.cedars, SCENERY.jRail, SCENERY.stoneLantern, SCENERY.vending, SCENERY.torii, SCENERY.sodiumR];
    }
  }

  function drawCredits(g) {
    if (!jeepSideImg) jeepSideImg = [Sprites.jeepSide(0), Sprites.jeepSide(1)];
    const SCENE_DUR = sceneDur();
    const si = Math.min(CREDIT_SCENES.length - 1, Math.floor(t / SCENE_DUR));
    const key = CREDIT_SCENES[si], th = THEMES[key];
    const roadY = H - 50;                                     // onde começa a pista
    const SPEED = 230;                                        // velocidade com que o cenário passa

    // céu do cenário
    const bh = Math.ceil(roadY / th.sky.length);
    th.sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * bh, W, bh); });
    // camadas de fundo com parallax
    th.layers.forEach((l, i) => {
      const sp = [10, 30, 60][i] || 40;
      const ox = (t * sp) % l.img.width;
      const y = l.y !== undefined ? l.y : roadY - l.img.height;
      for (let x = -ox; x < W; x += l.img.width) g.drawImage(l.img, Math.round(x), y);
    });
    g.fillStyle = th.ground; g.fillRect(0, roadY - 2, W, H - roadY + 2);

    // objetos na beira da pista
    const items = roadsideFor(key), gap = 64, scroll = t * SPEED * 0.7;
    for (let x = -(scroll % gap) - gap, k = Math.floor(scroll / gap) - 1; x < W + gap; x += gap, k++) {
      const im = items[((k % items.length) + items.length) % items.length];
      const sc = Math.min(1, 62 / im.height);
      g.drawImage(im, Math.round(x), Math.round(roadY + 2 - im.height * sc), Math.round(im.width * sc), Math.round(im.height * sc));
    }

    // pista com zebras e faixa central passando
    const rTop = roadY + 4, rH = 34;
    g.fillStyle = th.light.road; g.fillRect(0, rTop, W, rH);
    const so = (t * SPEED) % 32;
    for (let x = -so; x < W; x += 32) {
      g.fillStyle = th.light.rumble; g.fillRect(Math.round(x), rTop, 16, 3); g.fillRect(Math.round(x), rTop + rH - 3, 16, 3);
      g.fillStyle = th.dark.rumble; g.fillRect(Math.round(x) + 16, rTop, 16, 3); g.fillRect(Math.round(x) + 16, rTop + rH - 3, 16, 3);
    }
    g.fillStyle = '#f0f0f0';
    for (let x = -((t * SPEED) % 40); x < W; x += 40) g.fillRect(Math.round(x), rTop + rH / 2 - 1, 20, 2);
    g.fillStyle = th.ground; g.fillRect(0, rTop + rH, W, H - rTop - rH);

    // Chevette do Murilo na frente, jipe do Matt colado atrás
    const carX = 158 + Math.sin(t * 0.7) * 16;
    const jeepX = carX - 112 + Math.sin(t * 1.3) * 14 + Math.max(0, Math.sin(t * 0.45)) * 20;   // nunca encosta no Chevette (perseguidor tem ~71 px)
    const groundY = rTop + rH - 6;
    const blink = Math.floor(t * 7) % 2;
    // poeira/linhas de velocidade atrás de cada veículo
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i++) g.fillRect(Math.round(carX - 14 - ((t * 300 + i * 23) % 40)), groundY - 8 - i * 4, 10, 1);
    // perseguidor alterna a cada cenário: o jipe do Matt ou o bugre da Clara
    const claraTurn = si % 2 === 1;
    const cw = 64 * 1.25, ch = 26 * 1.25;
    const cy = groundY - ch + 2 + (Math.floor(t * 10) % 2);    // trepida com a velocidade
    if (!claraTurn) {
      const jw = 68 * 1.05, jh = 32 * 1.05;
      g.drawImage(jeepSideImg[blink], Math.round(jeepX), Math.round(groundY - jh + 4), jw, jh);
      // brilho do giroflex
      g.fillStyle = blink ? 'rgba(255,50,50,0.35)' : 'rgba(60,110,255,0.35)';
      g.beginPath(); g.ellipse(jeepX + jw * 0.35, groundY - jh + 4, 18, 8, 0, 0, Math.PI * 2); g.fill();
    } else {
      const bs = Clara.sprites().buggySide, bw = 64 * 1.1, bh = 34 * 1.1;
      const bx = jeepX + 4, by = groundY - bh + 5 + (Math.floor(t * 9) % 2);
      g.drawImage(bs[Math.floor(t * 8) % 2], Math.round(bx), Math.round(by), bw, bh);
      // copinho de Guaravita voando em arco do bugre até o Chevette (a cada 1,6 s)
      const k = (t % 1.6) / 1.1;
      if (k < 1) {
        const sx = bx + bw * 0.55, sy = by + 8, ex = carX + 12, ey = cy + 4;
        const gx = sx + (ex - sx) * k, gy = sy + (ey - sy) * k - Math.sin(k * Math.PI) * 30;
        const gv = Clara.sprites().guaravita;
        g.save(); g.translate(Math.round(gx), Math.round(gy)); g.rotate(k * 9);
        g.drawImage(gv, -5, -7, 10, 14); g.restore();
      } else {                                                 // splash de guaraná no vidro de trás
        const sp = (k - 1) / 0.45;
        g.fillStyle = `rgba(255,190,60,${(1 - sp) * 0.9})`;
        for (let i = 0; i < 6; i++) g.fillRect(Math.round(carX + 8 + i * 3), Math.round(cy + 2 - sp * 8 + (i % 2) * 3), 2, 2);
      }
    }
    g.drawImage(img.car, Math.round(carX), Math.round(cy), cw, ch);
    g.fillStyle = PLAYER_INFO.portrait.skin; g.fillRect(Math.round(carX + 43), Math.round(cy + 6), 5, 5);   // Murilo na janela
    g.fillStyle = PLAYER_INFO.portrait.hair; g.fillRect(Math.round(carX + 43), Math.round(cy + 4), 5, 2);

    if (key === 'circuit') Fireworks.draw(g);

    // escurece o alto da tela para o texto ficar legível
    const grd = g.createLinearGradient(0, 0, 0, roadY);
    grd.addColorStop(0, 'rgba(0,0,12,0.78)'); grd.addColorStop(1, 'rgba(0,0,12,0.35)');
    g.fillStyle = grd; g.fillRect(0, 0, W, roadY);

    // texto subindo
    let y = creditsY;
    for (const l of creditsLines) {
      if (l && y > -40 && y + 6 * l[1] < roadY - 2) PixelFont.draw(g, l[0], W / 2, Math.round(y), { size: l[1], align: 'center', color: l[2] });
      y += lineH(l);
    }

    // transição entre os cenários (fade pelo preto)
    const local = t % SCENE_DUR;
    const fade = local < 0.35 ? 1 - local / 0.35 : local > SCENE_DUR - 0.35 ? (local - (SCENE_DUR - 0.35)) / 0.35 : 0;
    if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
  }

  function draw(g) {
    if (phase === 'scene') drawScene(g);
    else if (phase === 'credits') drawCredits(g);
  }

  return { start, update, draw, skip, isActive: () => phase !== 'done' && onEnd !== null };
})();

/* ============================================================
 * CENA PÓS-CRÉDITOS: "CHEFE SECRETO DESBLOQUEADO"
 *  1. tela preta, batida de coração: "MAS ESPERA..."
 *  2. chuva e relâmpagos; a silhueta de alguém aparece nos clarões
 *  3. texto vermelho tremendo: CHEFE SECRETO DESBLOQUEADO; o rosto é revelado: ALEK
 *  4. "ELE VEIO ATRÁS DO CHEVETTE..." e, por fim, o carrinho de mão entra em cena
 * Enter / clique pulam.
 * ============================================================ */
const SecretScene = (() => {
  const DUR = 13;
  let t = 0, done = null, active = false, img = null, flashes = [], rain = [], fired = {}, barrow = null, dust = [];
  const SZ = 120, PY = 54;                                  // retrato: 120x120 em coordenadas do canvas
  const once = (k, fn) => { if (!fired[k]) { fired[k] = true; fn(); } };

  function onInput(e) {
    if (!active) return;
    if (e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); AudioFX.init();
    finish();
  }
  function start(onDone) {
    active = true; t = 0; done = onDone; fired = {}; flashes = [];
    // retrato em HTML por cima do canvas: fica nítido na resolução da tela
    // (desenhado no canvas 320x240 ele era ampliado e ficava borrado)
    if (img) img.remove();
    img = document.createElement('img');
    img.src = PORTRAITS.alek; img.alt = ''; img.className = 'secret-portrait';
    document.getElementById('wrap').appendChild(img);
    barrow = [0, 1].map((f) => Sprites.wheelbarrowSide(RIVALS.alek.color, f, 'alek'));
    dust = [];
    rain = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 260 + Math.random() * 160 }));
    AudioFX.playMusic('suspense');
    for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, onInput, { capture: true });
  }
  function finish() {
    if (!active) return;
    active = false;
    if (img) { img.remove(); img = null; }
    for (const ev of ['keydown', 'pointerdown']) window.removeEventListener(ev, onInput, { capture: true });
    AudioFX.playMusic(null);
    if (done) done();
  }
  const thunder = () => { AudioFX.noise(1.4, 0.4, 300); AudioFX.noise(0.3, 0.25, 1500); flashes.push({ t: 0 }); };
  function update(dt) {
    if (!active) return;
    t += dt;
    if (t > 2.4) once('th1', thunder);
    if (t > 3.6) once('th2', thunder);
    if (t > 4.6) once('th3', thunder);
    if (t > 5.2) once('hit', () => { AudioFX.tone(110, 1.2, 'sawtooth', 0.25, 0.5); AudioFX.noise(0.8, 0.3, 600); });
    if (t > 10.2) once('comic', () => { [523, 440, 349].forEach((f, i) => setTimeout(() => { if (active) AudioFX.tone(f, 0.18, 'square', 0.1); }, i * 180)); });
    for (const f of flashes) f.t += dt;
    flashes = flashes.filter((f) => f.t < 0.6);
    for (const r of rain) { r.y += r.v * dt; r.x -= r.v * 0.25 * dt; if (r.y > H) { r.y = -6; r.x = Math.random() * (W + 60); } }
    // poeira levantada pelo carrinho
    if (t > 10.2 && Math.random() < 0.6) {
      const bx = barrowX();
      dust.push({ x: bx + 10 + Math.random() * 20, y: H - 26, vx: -30 - Math.random() * 40, vy: -8 - Math.random() * 14, l: 0.7 });
    }
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; }
    dust = dust.filter((d) => d.l > 0);
    if (t > DUR) finish();
  }
  /** Posição x do carrinho entrando: corre da esquerda até o centro e freia */
  const barrowX = () => {
    const p = U.limit((t - 10.2) / 1.1, 0, 1), e = 1 - (1 - p) ** 3;
    return Math.round(-150 + (W / 2 - 72 + 150) * e);
  };
  const flashA = () => flashes.reduce((a, f) => Math.max(a, f.t < 0.08 ? 1 : Math.max(0, 0.6 - f.t)), 0);
  function draw(g) {
    g.save();
    g.fillStyle = '#05040a'; g.fillRect(0, 0, W, H);
    const fl = flashA();
    // chuva
    if (t > 2) { g.fillStyle = 'rgba(160,180,220,0.35)'; for (const r of rain) g.fillRect(Math.round(r.x), Math.round(r.y), 1, 4); }
    // 1) "MAS ESPERA..."
    if (t < 2.6) {
      g.globalAlpha = Math.min(1, t / 0.8) * Math.min(1, (2.6 - t) / 0.4);
      PixelFont.draw(g, 'MAS ESPERA...', W / 2, H / 2 - 6, { size: 2, align: 'center', color: '#c8c8d8' });
      g.globalAlpha = 1;
    }
    // 2) silhueta nos relâmpagos / 3) revelação (o retrato é um <img> HTML por cima do canvas)
    const cx = W / 2, sz = SZ, py = PY;
    const reveal = U.limit((t - 5.2) / 1.2, 0, 1);
    const away = t > 10.2 ? U.limit((t - 10.2) / 0.5, 0, 1) : 0;   // o carrinho rouba a cena
    if (reveal > 0) {                                        // brilho vermelho atrás do rosto
      const gl = g.createRadialGradient(cx, py + sz / 2, 10, cx, py + sz / 2, 90);
      gl.addColorStop(0, `rgba(200,30,30,${0.45 * reveal * (1 - away)})`); gl.addColorStop(1, 'rgba(200,30,30,0)');
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    if (img) {
      const sil = t > 2.3 ? Math.max(fl, t > 4.6 ? 0.35 : 0) : 0;
      const op = Math.max(reveal, reveal < 1 ? sil : 0) * (1 - away);
      const bright = reveal > 0 ? 0.4 + 0.6 * reveal + fl * 0.6 : 0;
      img.style.opacity = op.toFixed(3);
      img.style.filter = reveal > 0
        ? `brightness(${bright.toFixed(2)}) contrast(1.1) drop-shadow(0 0 1.2cqw rgba(255,40,40,${(0.7 * reveal).toFixed(2)}))`
        : 'brightness(0)';
      img.style.transform = `scale(${(1 + (1 - reveal) * 0.06).toFixed(3)})`;
    }
    // clarão do relâmpago
    if (fl > 0) { g.fillStyle = `rgba(220,230,255,${fl * 0.55})`; g.fillRect(0, 0, W, H); }
    // 3) CHEFE SECRETO DESBLOQUEADO (tremendo, vermelho)
    if (t > 5.2) {
      const k = Math.min(1, (t - 5.2) / 0.3), shake = t < 6.2 ? (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 1;
      g.globalAlpha = k;
      g.fillStyle = 'rgba(120,0,0,0.55)'; g.fillRect(0, 16, W, 28);
      PixelFont.draw(g, 'CHEFE SECRETO', W / 2 + shake, 20, { size: 2, align: 'center', color: '#ff3a3a', shadowColor: '#000' });
      PixelFont.draw(g, 'DESBLOQUEADO', W / 2 - shake, 32, { size: 2, align: 'center', color: '#ffffff', shadowColor: '#5a0000' });
      g.globalAlpha = 1;
    }
    if (t > 6.6) {
      g.globalAlpha = Math.min(1, (t - 6.6) / 0.5) * (1 - away);
      PixelFont.draw(g, 'ALEK', W / 2, py + sz + 6, { size: 3, align: 'center', color: '#ffd23a', shadowColor: '#8c1414' });
      g.globalAlpha = 1;
    }
    if (t > 7.8 && t < 10.2) {
      g.globalAlpha = Math.min(1, (t - 7.8) / 0.5);
      PixelFont.draw(g, 'ELE VEIO ATRAS DO CHEVETTE...', W / 2, H - 22, { align: 'center', color: '#c8c8d8' });
      g.globalAlpha = 1;
    }
    // 4) o carrinho de mão entra correndo (quebra o clima)
    if (t > 10.2) {
      const bx = barrowX(), fr = barrow[Math.floor(t * 12) % 2];
      const gy = H - 24;                                   // linha do chão
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, gy, W, 1);
      // linhas de velocidade atrás do carrinho
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 5; i++) {
        const ly = gy - 70 + i * 14, len = 20 + ((i * 37 + Math.floor(t * 20)) % 30);
        g.fillRect(Math.round(bx - len - 6), ly, len, 1);
      }
      for (const d of dust) {
        g.fillStyle = `rgba(200,180,150,${(d.l / 0.7 * 0.5).toFixed(2)})`;
        const s = Math.round(2 + (0.7 - d.l) * 8);
        g.fillRect(Math.round(d.x), Math.round(d.y), s, s);
      }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(bx + 10, gy - 2, 124, 3);   // sombra
      g.drawImage(fr, bx, gy - fr.height * 2 + (Math.floor(t * 12) % 2 ? -2 : 0), fr.width * 2, fr.height * 2);   // 2x, pixels inteiros
      g.globalAlpha = Math.min(1, (t - 10.6) / 0.4);
      PixelFont.draw(g, '...DE CARRINHO DE MAO?!', W / 2, H - 14, { align: 'center', color: '#ffd23a' });
      g.globalAlpha = 1;
    }
    if (t < 0.6) { g.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; g.fillRect(0, 0, W, H); }
    PixelFont.draw(g, U.hint('ENTER / CLIQUE: PULAR'), W - 4, H - 6, { align: 'right', color: '#555', shadow: false });
    g.restore();
  }
  return { start, update, draw, isActive: () => active };
})();

/* ============================================================
 * ALEK LEVA O CHEVETTE (quando o Murilo perde a corrida do chefe secreto)
 *  1. Alek chega correndo com o carrinho de mão; Murilo está ao lado do Chevette
 *  2. "AGORA ESSE CHEVETTE É MEU!"
 *  3. Alek larga o carrinho, vai até o Chevette e levanta o carro nos braços
 *  4. leva o carro acima da cabeça e coloca em cima do carrinho
 *  5. pega os cabos e vai embora correndo; Murilo fica triste debaixo de chuva
 * Enter / clique pulam.
 * ============================================================ */
const StealScene = (() => {
  const DUR = 16.5, S = 2, GY = H - 40;            // escala dos sprites e linha do chão
  let t = 0, done = null, active = false, spr = null, dust = [], rain = [], fired = {};
  const once = (k, fn) => { if (!fired[k]) { fired[k] = true; fn(); } };
  const ease = (p) => 1 - (1 - p) ** 3;
  const smooth = (p) => p * p * (3 - 2 * p);
  const prog = (a, b) => U.limit((t - a) / (b - a), 0, 1);
  /** toca um som daqui a d segundos (só se a cena ainda estiver ativa) */
  const later = (d, fn) => setTimeout(() => { if (active) fn(); }, d * 1000);

  function onInput(e) {
    if (!active || t < 0.5) return;
    if (e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); AudioFX.init();
    finish();
  }
  function start(onDone) {
    active = true; t = 0; done = onDone; fired = {}; dust = [];
    const cfg = PLAYER_INFO.portrait;
    const ak = Object.assign({}, RIVALS.alek.portrait, { bucketHat: true });
    spr = {
      idle: Sprites.figure(cfg, 'idle'),
      sad: [Sprites.figure(cfg, 'sad', 0), Sprites.figure(cfg, 'sad', 1)],
      barrow: [0, 1].map((f) => Sprites.wheelbarrowSide(RIVALS.alek.color, f, 'alek')),
      empty: Sprites.wheelbarrowSide(RIVALS.alek.color, 0, 'none'),
      car: Sprites.carSide(RIVALS.boss.color, RIVALS.boss.carOpt || {}),
      alek: {
        idle: Sprites.figure(ak, 'idle'), up: Sprites.figure(ak, 'up'),
        walk: [Sprites.figure(ak, 'walk', 0), Sprites.figure(ak, 'walk', 1)],
      },
    };
    rain = Array.from({ length: 80 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 240 + Math.random() * 120 }));
    AudioFX.playMusic(null);
    for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, onInput, { capture: true });
  }
  function finish() {
    if (!active) return;
    active = false;
    for (const ev of ['keydown', 'pointerdown']) window.removeEventListener(ev, onInput, { capture: true });
    if (done) done();
  }

  /* ---------- linha do tempo (segundos) ---------- */
  const T = {
    in: [0.4, 2.2], talk: 2.4, what: 3.4,
    leave: [4.6, 5.8],      // larga os cabos e anda até o Chevette
    grab: [5.8, 6.2],       // agacha e segura o carro
    lift: [6.2, 6.9],       // levanta acima da cabeça
    hold: [6.9, 7.4],       // segura lá em cima (tremendo)
    carry: [7.4, 8.6],      // leva até o carrinho
    drop: [8.6, 9.1],       // coloca em cima da caçamba
    back: [9.1, 9.7],       // volta para os cabos
    out: [9.8, 11.6],       // vai embora correndo
    sad: 11.4,
  };
  const STOP_X = 4;                                  // onde o carrinho para
  const CAR_X = 136;                                 // Chevette parado
  const MX = 264;                                    // Murilo
  const HANDLE_X = STOP_X + 23 * S;                 // onde o Alek fica quando segura os cabos
  const CAR_CX = CAR_X + 64;                         // centro do Chevette parado
  /** Carrinho: x do sprite e se o Alek está nele correndo */
  function barrowState() {
    if (t < T.in[0]) return { x: -160, rider: true, run: true };
    if (t < T.in[1]) return { x: Math.round(-160 + (STOP_X + 160) * ease(prog(T.in[0], T.in[1]))), rider: true, run: true };
    if (t < T.leave[0]) return { x: STOP_X, rider: true, run: false };
    if (t < T.out[0]) return { x: STOP_X, rider: false, run: false };
    const p = prog(T.out[0], T.out[1]);
    return { x: Math.round(STOP_X + (W + 60 - STOP_X) * p * p), rider: true, run: p < 1 };
  }
  /** Centro da caçamba na tela (o carro fica em cima dela, um pouco à frente para não cobrir o Alek) */
  const trayCenter = (b) => b.x + 65 * S;
  /** Alek a pé (fora do carrinho): x do centro, pose e se está segurando o carro */
  function alekState() {
    const tray = STOP_X + 65 * S;
    if (t < T.leave[0] || t >= T.out[0]) return null;
    if (t < T.leave[1]) return { x: HANDLE_X + (CAR_CX - HANDLE_X) * prog(T.leave[0], T.leave[1]), pose: 'walk' };
    if (t < T.grab[1]) return { x: CAR_CX, pose: 'idle', crouch: 2 };
    if (t < T.hold[1]) return { x: CAR_CX, pose: 'up', shake: t > T.lift[1] };
    if (t < T.carry[1]) return { x: CAR_CX + (tray - CAR_CX) * smooth(prog(T.carry[0], T.carry[1])), pose: 'up', bob: true };
    if (t < T.drop[1]) return { x: tray, pose: 'up' };
    return { x: tray + (HANDLE_X - tray) * prog(T.back[0], T.back[1]), pose: t < T.back[1] ? 'walk' : 'idle' };
  }

  function update(dt) {
    if (!active) return;
    t += dt;
    if (t > T.in[0]) once('run', () => AudioFX.tone(180, 0.1, 'square', 0.05));
    if (t > T.talk) once('talk', () => { [392, 494, 587].forEach((f, i) => later(i * 0.1, () => AudioFX.tone(f, 0.12, 'square', 0.08))); });
    if (t > T.what) once('what', () => AudioFX.tone(660, 0.25, 'square', 0.08, 0.5));
    if (t > T.lift[0]) once('lift', () => AudioFX.tone(110, 0.9, 'sawtooth', 0.12, 2));
    if (t > T.lift[1]) once('wow', () => { [784, 988].forEach((f, i) => later(i * 0.12, () => AudioFX.tone(f, 0.15, 'square', 0.06))); });
    if (t > T.drop[1]) once('land', () => AudioFX.noise(0.35, 0.3, 500));
    if (t > T.out[0]) once('laugh', () => { [523, 587, 523, 587].forEach((f, i) => later(i * 0.13, () => AudioFX.tone(f, 0.1, 'square', 0.07))); });
    // música triste: melodia descendo
    if (t > T.sad) once('sad', () => {
      [[392, 0], [349, 0.45], [311, 0.9], [294, 1.35], [262, 2.1]].forEach(([f, d]) => later(d, () => AudioFX.tone(f, d === 2.1 ? 1.4 : 0.42, 'triangle', 0.12)));
      [[131, 0], [117, 0.9], [98, 1.8]].forEach(([f, d]) => later(d, () => AudioFX.tone(f, 0.85, 'sine', 0.1)));
    });
    const b = barrowState();
    if (b.run && t > T.in[0] && Math.random() < 0.7) {
      dust.push({ x: b.x + 10 + Math.random() * 20, y: GY - 4, vx: -30 - Math.random() * 20, vy: -8 - Math.random() * 12, l: 0.7 });
    }
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; }
    dust = dust.filter((d) => d.l > 0);
    for (const r of rain) { r.y += r.v * dt; r.x -= r.v * 0.2 * dt; if (r.y > H) { r.y = -6; r.x = Math.random() * (W + 60); } }
    if (t > DUR) finish();
  }

  /* ---------- desenho ---------- */
  function backdrop(g) {
    const sky = g.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#0a0c22'); sky.addColorStop(1, '#2a2048');
    g.fillStyle = sky; g.fillRect(0, 0, W, GY);
    g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(258, 40, 13, 0, Math.PI * 2); g.fill();      // lua
    g.fillStyle = '#2a2048'; g.beginPath(); g.arc(264, 36, 12, 0, Math.PI * 2); g.fill();
    // prédios com janelas acesas
    const blds = [[0, 70, 46], [40, 96, 34], [70, 60, 50], [116, 110, 30], [142, 80, 44], [182, 66, 38], [216, 100, 40], [252, 74, 36], [284, 90, 40]];
    for (const [x, h, w] of blds) {
      g.fillStyle = '#141228'; g.fillRect(x, GY - 26 - h, w, h + 26);
      for (let wy = GY - 20 - h; wy < GY - 30; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) {
        if (((wx * 13 + wy * 7) % 11) < 4) { g.fillStyle = '#e8c860'; g.fillRect(wx, wy, 3, 4); }
      }
    }
    // calçada e rua
    g.fillStyle = '#3a3a46'; g.fillRect(0, GY - 6, W, 6);
    g.fillStyle = '#5a5a68'; g.fillRect(0, GY - 6, W, 1);
    g.fillStyle = '#22222a'; g.fillRect(0, GY, W, H - GY);
    g.fillStyle = '#c8c8c8'; for (let x = 6; x < W; x += 40) g.fillRect(x, GY + 20, 20, 2);
    // poste com luz
    g.fillStyle = '#4a4a56'; g.fillRect(28, GY - 120, 3, 120); g.fillRect(28, GY - 120, 18, 3);
    g.fillStyle = '#fff2b0'; g.fillRect(42, GY - 117, 6, 2);
    const cone = g.createLinearGradient(0, GY - 115, 0, GY);
    cone.addColorStop(0, 'rgba(255,240,170,0.28)'); cone.addColorStop(1, 'rgba(255,240,170,0.04)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(42, GY - 115); g.lineTo(48, GY - 115); g.lineTo(84, GY); g.lineTo(6, GY); g.fill();
  }

  function bubble(g, x, y, text, color = '#111') {
    const w = PixelFont.width(text) + 10, h = 15;
    const bx = Math.round(U.limit(x - w / 2, 2, W - w - 2)), tx = Math.round(U.limit(x, bx + 6, bx + w - 6));
    g.fillStyle = '#000'; g.fillRect(bx - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#ffffff'; g.fillRect(bx, y, w, h);
    g.fillStyle = '#000'; g.fillRect(tx - 3, y + h + 1, 7, 1);
    g.fillStyle = '#ffffff'; g.fillRect(tx - 2, y + h, 5, 3); g.fillRect(tx - 1, y + h + 3, 3, 2);
    PixelFont.draw(g, text, bx + 5, y + 4, { color, shadow: false });
  }

  function drawCar(g, x, y, rot) {
    const cw = spr.car.width * S, ch = spr.car.height * S;
    g.save();
    g.translate(Math.round(x + cw / 2), Math.round(y + ch));
    g.rotate(rot);
    g.drawImage(spr.car, -cw / 2, -ch, cw, ch);
    g.restore();
  }


  function draw(g) {
    g.save();
    g.imageSmoothingEnabled = false;
    backdrop(g);
    const b = barrowState(), fr = b.run ? Math.floor(t * 12) % 2 : 0;
    const bw = spr.empty.width * S, bh = spr.empty.height * S, bob = b.run && fr ? -2 : 0;
    const cw = spr.car.width * S, ch = spr.car.height * S;
    const a = alekState();

    // ---- Alek a pé: posição do boneco (para o carro acompanhar as mãos) ----
    let fig = null, figX = 0, figY = 0;
    if (a) {
      fig = a.pose === 'walk' ? spr.alek.walk[Math.floor(t * 8) % 2] : spr.alek[a.pose];
      const fw = fig.width * S, fh = fig.height * S;
      const bobY = a.bob ? (Math.floor(t * 8) % 2 ? -2 : 0) : 0;
      const shake = a.shake ? Math.round(Math.sin(t * 50)) : 0;
      figX = Math.round(a.x - fw / 2) + shake; figY = GY - fh + 2 + (a.crouch || 0) + bobY;
    }
    const handsY = figY + 9 + 4 * S;                 // mãos erguidas (pose 'up'); +4 px de espaço do chapéu no sprite

    // ---- Chevette ----
    const restY = GY - ch + 2;
    const trayY = GY - bh + 21 * S - ch + 6;         // em cima da caçamba (borda na linha 21 do sprite)
    const overY = handsY - ch;                       // acima da cabeça do Alek
    let carX = CAR_X, carY = restY, rot = 0, onBarrow = false;
    if (t >= T.grab[0] && t < T.lift[0]) { carY = restY - 2 * prog(T.grab[0], T.grab[1]); rot = Math.sin(t * 40) * 0.01; }
    else if (t >= T.lift[0] && t < T.drop[0]) {
      const p = smooth(prog(T.lift[0], T.lift[1]));
      carX = a.x - cw / 2;
      carY = restY + (overY - restY) * p;
      rot = t < T.lift[1] ? Math.sin(p * Math.PI) * 0.12 : Math.sin(t * 9) * 0.03;   // balança lá em cima
    } else if (t >= T.drop[0] && t < T.drop[1]) {
      const p = smooth(prog(T.drop[0], T.drop[1]));
      carX = a.x - cw / 2; carY = overY + (trayY - overY) * p;
    } else if (t >= T.drop[1]) {
      onBarrow = true;
      carX = trayCenter(b) - cw / 2; carY = trayY + bob;
      rot = b.run ? Math.sin(t * 14) * 0.06 : 0;
    }
    if (!onBarrow) drawCar(g, carX, carY, rot);

    // ---- Murilo (à direita do carro) ----
    const sad = t > T.sad;
    const mim = sad ? spr.sad[Math.floor(t * 2) % 2] : spr.idle;
    const mw = mim.width * S, mh = mim.height * S;
    const shock = (t > T.what && t < T.what + 0.8) || (t > T.lift[1] && t < T.hold[1] + 0.4) ? Math.round(Math.sin(t * 60)) : 0;
    g.drawImage(mim, MX + shock, GY - mh + 2, mw, mh);

    // ---- poeira, sombra e o carrinho ----
    for (const d of dust) {
      g.fillStyle = `rgba(190,170,150,${(d.l / 0.7 * 0.45).toFixed(2)})`;
      const s = Math.round(2 + (0.7 - d.l) * 8);
      g.fillRect(Math.round(d.x), Math.round(d.y), s, s);
    }
    if (b.x < W + 5 && b.x > -bw - 40) {
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(b.x + 16, GY - 1, bw - 24, 3);
      g.drawImage(b.rider ? spr.barrow[fr] : spr.empty, b.x, GY - bh + bob, bw, bh);
      if (onBarrow) drawCar(g, carX, carY, rot);
    }
    // ---- Alek a pé (na frente do carro: as mãos ficam por cima da lataria) ----
    if (fig) {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(Math.round(a.x - 16), GY, 32, 2);
      g.drawImage(fig, figX, figY, fig.width * S, fig.height * S);
    }

    // ---- falas ----
    const alekX = a ? a.x : b.x + 25 * S, alekTop = a ? figY : GY - bh;
    if (t > T.talk && t < T.leave[0] + 0.3) bubble(g, alekX, alekTop - 22, 'AGORA ESSE CHEVETTE É MEU!');
    if (t > T.what && t < T.leave[1]) bubble(g, MX + mw / 2, GY - mh - 22, 'O QUÊ?!', '#c0392b');
    if (t > T.grab[0] && t < T.lift[1]) PixelFont.draw(g, 'HNNNGH!', alekX, figY - 10, { align: 'center', color: '#ffd23a', shadowColor: '#000' });
    if (t > T.lift[1] && t < T.carry[1]) bubble(g, MX + mw / 2, GY - mh - 22, 'ELE LEVANTOU O CARRO?!', '#c0392b');
    if (t > T.drop[1] && t < T.drop[1] + 0.35) PixelFont.draw(g, 'TUM!', trayCenter(b), trayY - 14, { size: 2, align: 'center', color: '#ffffff', shadowColor: '#000' });
    if (t > T.out[0] && t < T.out[1]) bubble(g, U.limit(b.x + 25 * S, 60, W - 60), GY - bh - 30, 'HAHAHA! TCHAU, MURILO!');

    // ---- Murilo sozinho e triste, com chuva ----
    if (sad) {
      const k = Math.min(1, (t - T.sad) / 1);
      g.fillStyle = `rgba(10,14,40,${0.45 * k})`; g.fillRect(0, 0, W, H);
      g.globalAlpha = k;
      g.fillStyle = 'rgba(170,190,230,0.45)';
      for (const r of rain) g.fillRect(Math.round(r.x), Math.round(r.y), 1, 4);
      // nuvenzinha de chuva em cima da cabeça
      const cx = MX + mw / 2, cy = GY - mh - 18;
      g.fillStyle = '#5a6074';
      g.beginPath(); g.arc(cx - 9, cy, 7, 0, Math.PI * 2); g.arc(cx, cy - 4, 9, 0, Math.PI * 2); g.arc(cx + 10, cy, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8ad8ff';
      for (let i = 0; i < 4; i++) g.fillRect(Math.round(cx - 12 + i * 8), Math.round(cy + 8 + ((t * 60 + i * 9) % 22)), 1, 3);
      g.globalAlpha = 1;
      if (t > T.sad + 1.2) bubble(g, cx, GY - mh - 46, 'MEU CHEVETTE...', '#3a5a9a');
      if (t > T.sad + 2) {
        g.globalAlpha = Math.min(1, (t - T.sad - 2) / 0.6);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 22, W, 16);
        PixelFont.draw(g, 'O ALEK LEVOU O CHEVETTE... VENÇA ELE PARA RECUPERAR!', W / 2, 27, { align: 'center', color: '#ffd23a' });
        g.globalAlpha = 1;
      }
    }

    if (t < 0.5) { g.fillStyle = `rgba(0,0,0,${1 - t / 0.5})`; g.fillRect(0, 0, W, H); }
    if (t > DUR - 0.6) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (t - DUR + 0.6) / 0.6)})`; g.fillRect(0, 0, W, H); }
    PixelFont.draw(g, U.hint('ENTER / CLIQUE: PULAR'), W - 4, H - 6, { align: 'right', color: '#666', shadow: false });
    g.restore();
  }
  return { start, update, draw, isActive: () => active };
})();

/* ============================================================
 * VITÓRIA SOBRE O ALEK: CERIMÔNIA + REVELAÇÃO LENDÁRIA DO CHEVETTE DOURADO
 *  1. Estádio à noite, holofotes e torcida. Murilo no 1º lugar do pódio.
 *  2. Alek chega com o troféu, se ajoelha e entrega: "REI DO CARRINHO!"
 *  3. Fogos e confete; "mas o céu tinha outro presente..."
 *  4. Tempestade: a câmera se aproxima, dois raios de aviso, e o RAIO
 *     principal cai no Chevette (arcos elétricos pela lataria)
 *  5. Onda de choque dourada, as nuvens se abrem num céu dourado, feixe de
 *     luz do céu, o carro flutua com aura e pousa: CHEVETTE DOURADO, LENDÁRIO
 * Enter / clique pulam.
 * ============================================================ */
const CeremonyScene = (() => {
  const DUR = 29.5, S = 2, GY = H - 34, CX = 160;
  const T = {
    // cerimônia (mais longa, com tempo para ler as falas)
    walk: [0.8, 3.6], kneel: 3.6, talk: [4.0, 8.6], toss: [8.8, 9.7], raise: 9.7, banner: 10.0,
    mTalk: [11.0, 13.2], aTalk: [13.4, 15.6], sky: 16.6,
    // revelação lendária
    reveal: 17.5, pre1: 18.6, pre2: 19.3, strike: 20.1, gold: 21.0, land: 22.0, title: 22.3, name: 22.7, badge: 23.7, perks: 24.1,
  };
  let t = 0, done = null, active = false, spr = null, fired = {};
  let rockets = [], sparks = [], confetti = [], clouds = [], bolts = [], rise = [], dust = [];
  const once = (k, fn) => { if (!fired[k]) { fired[k] = true; fn(); } };
  const prog = (a, b) => U.limit((t - a) / (b - a), 0, 1);
  const smooth = (p) => p * p * (3 - 2 * p);
  const easeOut = (p) => 1 - (1 - p) ** 3;
  const later = (d, fn) => setTimeout(() => { if (active) fn(); }, d * 1000);
  const COLORS = ['#ffd23a', '#ff4a4a', '#3ab0ff', '#3aff8a', '#ff8ad8', '#ffffff', '#b06aff'];
  function bounce(x) {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  }

  function onInput(e) {
    if (!active || t < 0.5) return;
    if (e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); AudioFX.init();
    finish();
  }
  function start(onDone) {
    active = true; t = 0; done = onDone; fired = {};
    rockets = []; sparks = []; confetti = []; rise = []; bolts = []; dust = []; scorches = [];
    const ak = Object.assign({}, RIVALS.alek.portrait, { bucketHat: true });
    spr = {
      mIdle: Sprites.figure(PLAYER_INFO.portrait, 'idle'), mUp: Sprites.figure(PLAYER_INFO.portrait, 'up'),
      aIdle: Sprites.figure(ak, 'idle'), aWalk: [Sprites.figure(ak, 'walk', 0), Sprites.figure(ak, 'walk', 1)], aUp: Sprites.figure(ak, 'up'),
      white: Sprites.carSide(RIVALS.boss.color, { blackTrim: true }),
      gold: Sprites.carSide(GOLD_CHEVETTE.color, { blackTrim: true }),
    };
    clouds = Array.from({ length: 10 }, (_, i) => ({ x: i * 40 - 20, y: 16 + (i % 3) * 14, r: 22 + (i % 4) * 6, v: 4 + (i % 3) * 3 }));
    AudioFX.playMusic('finale');
    for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, onInput, { capture: true });
  }
  function finish() {
    if (!active) return;
    active = false;
    for (const ev of ['keydown', 'pointerdown']) window.removeEventListener(ev, onInput, { capture: true });
    AudioFX.playMusic(null);
    if (done) done();
  }

  /* ---------- efeitos ---------- */
  function launch(x) { rockets.push({ x: x != null ? x : 30 + Math.random() * (W - 60), y: GY, vy: -170 - Math.random() * 60, top: 30 + Math.random() * 60, c: COLORS[Math.floor(Math.random() * COLORS.length)] }); }
  function explode(r) {
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2, sp = 40 + Math.random() * 50;
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.2 ? '#ffffff' : r.c });
    }
    AudioFX.noise(0.25, 0.18, 900);
  }
  /** Raio em ziguezague do céu até (tx, ty), com galhos */
  function makeBolt(tx, ty) {
    const pts = [[tx + (Math.random() - 0.5) * 40, 0]];
    while (pts[pts.length - 1][1] < ty) {
      const [px, py] = pts[pts.length - 1];
      pts.push([U.limit(px + (Math.random() - 0.5) * 26 + (tx - px) * 0.3, 20, W - 20), Math.min(ty, py + 10 + Math.random() * 14)]);
    }
    pts[pts.length - 1][0] = tx;
    const branches = [];
    for (let k = 0; k < 3; k++) {
      const i = 1 + Math.floor(Math.random() * Math.max(1, pts.length - 3));
      const [bx, by] = pts[i], dir = Math.random() < 0.5 ? -1 : 1;
      branches.push([[bx, by], [bx + dir * (10 + Math.random() * 16), by + 12], [bx + dir * (20 + Math.random() * 20), by + 26]]);
    }
    return { pts, branches };
  }
  const thunder = (big) => { AudioFX.noise(big ? 1.9 : 1.1, big ? 0.55 : 0.35, big ? 240 : 320); AudioFX.noise(0.35, big ? 0.4 : 0.25, 2400); if (big) AudioFX.tone(60, 1.4, 'sawtooth', 0.22, 0.5); };
  const heartbeat = () => { AudioFX.tone(58, 0.16, 'sine', 0.35); later(0.22, () => AudioFX.tone(52, 0.2, 'sine', 0.3)); };

  function update(dt) {
    if (!active) return;
    t += dt;
    // ---- cerimônia ----
    if (t > T.kneel) once('kneel', () => AudioFX.tone(196, 0.3, 'triangle', 0.08));
    if (t > T.toss[0]) once('toss', () => AudioFX.tone(523, 0.5, 'square', 0.06, 2));
    if (t > T.raise) once('raise', () => { AudioFX.finish(); if (AudioFX.cheer) AudioFX.cheer(); for (let i = 0; i < 4; i++) later(i * 0.25, () => launch()); for (let i = 0; i < 120; i++) confetti.push(newConf(true)); });
    if (t > T.raise && t < T.sky - 0.6 && Math.random() < 0.04) launch();
    // ---- tempestade ----
    if (t > T.sky) once('storm', () => AudioFX.playMusic(null));
    if (t > T.reveal) once('clear', () => { rockets = []; sparks = []; confetti = []; });   // a festa não invade a tempestade
    if (t > T.reveal + 0.3) once('rumble', () => AudioFX.noise(2.2, 0.16, 140));
    [T.reveal + 0.5, T.reveal + 1.4, T.pre2 + 0.2, T.strike - 0.4].forEach((tb, i) => { if (t > tb) once('hb' + i, heartbeat); });
    if (t > T.pre1) once('pre1', () => { bolts.push({ t0: t, dur: 0.35, b: makeBolt(108, GY), small: true }); thunder(false); scorch(108); });
    if (t > T.pre2) once('pre2', () => { bolts.push({ t0: t, dur: 0.35, b: makeBolt(214, GY), small: true }); thunder(false); scorch(214); });
    if (t > T.strike) once('strike', () => { bolts.push({ t0: t, dur: 0.75, b: makeBolt(CX, GY - 44), main: true }); thunder(true); });
    // ---- transformação ----
    if (t > T.gold) once('gold', () => {
      for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 120; sparks.push({ x: CX, y: GY - 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 1.4, c: Math.random() < 0.3 ? '#ffffff' : '#ffd23a' }); }
      AudioFX.noise(0.9, 0.35, 700);
      [392, 523, 659, 784, 1047].forEach((f, i) => later(i * 0.1, () => AudioFX.tone(f, i === 4 ? 1.2 : 0.18, 'square', 0.1)));
      later(0.2, () => AudioFX.tone(1568, 1.4, 'triangle', 0.06));
    });
    if (t > T.land) once('land', () => {
      AudioFX.noise(0.5, 0.45, 200); AudioFX.tone(80, 0.4, 'sine', 0.3);
      for (let i = 0; i < 40; i++) dust.push({ x: CX + (Math.random() - 0.5) * 120, y: GY - 2, vx: (Math.random() - 0.5) * 140, vy: -10 - Math.random() * 30, life: 0.9 });
    });
    for (let i = 0; i < 'CHEVETTEDOURADO'.length; i++) if (t > T.name + i * 0.07) once('l' + i, () => AudioFX.tone(330 + i * 40, 0.07, 'square', 0.08));
    if (t > T.badge) once('fan2', () => { AudioFX.finish(); for (let i = 0; i < 100; i++) confetti.push(newConf(true, ['#ffd23a', '#fff0a0', '#ffffff', '#ff8ad8'])); });
    if (t > T.gold && Math.random() < 0.6) rise.push({ x: CX - 60 + Math.random() * 120, y: GY - Math.random() * 10, vy: -20 - Math.random() * 40, life: 1.6 });
    // ---- partículas ----
    for (const r of rockets) { r.y += r.vy * dt; if (r.y <= r.top && !r.boom) { r.boom = true; explode(r); } }
    rockets = rockets.filter((r) => !r.boom);
    for (const s of sparks) { s.vy += 50 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.8; }
    sparks = sparks.filter((s) => s.life > 0);
    for (const c of confetti) { c.vy += 60 * dt; c.x += (c.vx + Math.sin(t * 4 + c.p) * 12) * dt; c.y += c.vy * dt; c.r += 6 * dt; }
    confetti = confetti.filter((c) => c.y < H + 4);
    for (const p of rise) { p.y += p.vy * dt; p.life -= dt; }
    rise = rise.filter((p) => p.life > 0);
    for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.95; d.life -= dt; }
    dust = dust.filter((d) => d.life > 0);
    for (const c of clouds) { c.x += c.v * dt; if (c.x > W + 40) c.x = -60; }
    if (t > DUR) finish();
  }
  let scorches = [];
  function scorch(x) { scorches.push(x); for (let i = 0; i < 16; i++) sparks.push({ x, y: GY, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, life: 0.7, c: Math.random() < 0.5 ? '#ffffff' : '#bfe0ff' }); }
  function newConf(burst, pal = COLORS) {
    const c = pal[Math.floor(Math.random() * pal.length)];
    return burst ? { x: CX + (Math.random() - 0.5) * 80, y: 60, vx: (Math.random() - 0.5) * 260, vy: -50 - Math.random() * 110, r: 0, p: Math.random() * 6, c }
                 : { x: Math.random() * W, y: -4, vx: 0, vy: 30, r: 0, p: Math.random() * 6, c };
  }

  /* ---------- desenho: peças ---------- */
  function trophy(g, cx, by, s = 1) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(cx + x * s), Math.round(by + y * s), Math.ceil(w * s), Math.ceil(h * s)); };
    r(-7, -4, 14, 4, '#3a2412'); r(-6, -4, 12, 1, '#6a4422');                 // base de madeira
    r(-2, -9, 4, 5, '#c88a10'); r(-4, -10, 8, 2, '#e8b830');                  // haste
    for (let y = 0; y < 10; y++) {                                            // taça
      const half = 7 - Math.round(y * y / 22);
      r(-half, -20 + y, half * 2, 1, y < 2 ? '#fff0a0' : '#ffd23a');
      r(-half, -20 + y, 2, 1, '#fff6c8'); r(half - 2, -20 + y, 2, 1, '#c88a10');
    }
    r(-10, -19, 3, 2, '#e8b830'); r(-10, -17, 2, 4, '#e8b830'); r(7, -19, 3, 2, '#c88a10'); r(8, -17, 2, 4, '#c88a10');   // alças
    r(-1, -17, 2, 2, '#ffffff'); r(-2, -16, 4, 1, '#ffffff');                  // estrela
  }
  function bubble(g, x, y, text, color = '#111') {
    const w = PixelFont.width(text) + 10, h = 15;
    const bx = Math.round(U.limit(x - w / 2, 2, W - w - 2)), tx = Math.round(U.limit(x, bx + 6, bx + w - 6));
    g.fillStyle = '#000'; g.fillRect(bx - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#ffffff'; g.fillRect(bx, y, w, h);
    g.fillRect(tx - 2, y + h, 5, 3); g.fillRect(tx - 1, y + h + 3, 3, 2);
    PixelFont.draw(g, text, bx + 5, y + 4, { color, shadow: false });
  }
  /** Boneco em pé, ou AJOELHADO (joelho da frente dobrado, o de trás no chão) */
  function fig(g, im, cx, bottom, opt = {}) {
    const w = im.width * S, h = im.height * S;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(Math.round(cx - 18), bottom - 1, 36, 2);
    if (!opt.kneel) { g.drawImage(im, Math.round(cx - w / 2), bottom - h + 2, w, h); return; }
    const top = im.height - 38, waist = 28 + top, drop = 5;            // cintura no sprite e quanto o corpo desce
    const x0 = Math.round(cx - w / 2), y0 = bottom - h + 2 + drop * S, wy = y0 + waist * S;
    const P = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x0 + x * S, wy + y * S, ww * S, hh * S); };
    const legH = Math.max(3, Math.round((bottom - wy) / S));
    // contorno das pernas
    P(2, -1, 12, 4, '#120c10'); P(2, 2, 5, legH - 1, '#120c10'); P(0, legH - 1, 8, 2, '#120c10');
    P(12, -1, 6, legH - 1, '#120c10'); P(12, legH - 3, 11, 4, '#120c10');
    // perna de trás: joelho no chão, canela deitada para trás e o tênis em pé
    P(13, 0, 4, legH - 3, '#2c4678'); P(13, legH - 2, 8, 2, '#2c4678'); P(20, legH - 3, 2, 3, '#f4f4f4');
    // perna da frente: coxa para a frente, canela descendo até o pé
    P(3, 0, 10, 2, '#3a5a9a'); P(3, 2, 3, legH - 2, '#3a5a9a'); P(1, legH - 1, 6, 1, '#f4f4f4'); P(1, legH, 6, 1, '#9aa0aa');
    g.drawImage(im, 0, 0, im.width, waist, x0, y0, w, waist * S);    // cabeça e tronco por cima
  }
  /** Palavra caindo letra por letra, dourada com extrusão e contorno */
  function dropWord(g, word, y, size, t0, light, mid, dark) {
    const total = PixelFont.width(word, size), x0 = Math.round(W / 2 - total / 2);
    for (let i = 0; i < word.length; i++) {
      const k = prog(t0 + i * 0.07, t0 + i * 0.07 + 0.5);
      if (k <= 0) continue;
      const yy = Math.round(y - (1 - bounce(k)) * 46), xx = x0 + i * 4 * size;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) PixelFont.raw(g, word[i], xx + dx * 2, yy + dy * 2, size, '#1a0a00');
      PixelFont.raw(g, word[i], xx + 3, yy + 3, size, dark);
      PixelFont.raw(g, word[i], xx, yy, size, mid);
      g.save(); g.beginPath(); g.rect(xx - 1, yy - 1, 4 * size, size * 2); g.clip();
      PixelFont.raw(g, word[i], xx, yy, size, light);
      g.restore();
    }
    return { x0, total };
  }

  /* ---------- cena 1: cerimônia ---------- */
  function drawStadium(g) {
    const sky = g.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#05061a'); sky.addColorStop(1, '#241a48');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (const [ox, ph] of [[20, 0], [W - 20, 2]]) {                       // holofotes varrendo o céu
      const ang = -Math.PI / 2 + Math.sin(t * 0.9 + ph) * 0.55, len = 260, wdt = 0.13;
      g.fillStyle = 'rgba(255,250,210,0.09)';
      g.beginPath(); g.moveTo(ox, GY);
      g.lineTo(ox + Math.cos(ang - wdt) * len, GY + Math.sin(ang - wdt) * len);
      g.lineTo(ox + Math.cos(ang + wdt) * len, GY + Math.sin(ang + wdt) * len); g.fill();
    }
    g.fillStyle = '#16122e'; g.fillRect(0, GY - 70, W, 40);                 // arquibancada
    for (let row = 0; row < 3; row++) for (let x = (row % 2) * 4; x < W; x += 8) {
      const jump = t > T.raise ? Math.abs(Math.sin(t * 6 + x * 0.3 + row)) * 3 : Math.abs(Math.sin(t * 2 + x)) * 1;
      const y = GY - 66 + row * 12 - jump;
      g.fillStyle = ['#2a2250', '#342a62', '#3e3274'][row];
      g.fillRect(x, y, 6, 8); g.fillRect(x + 1, y - 4, 4, 4);
      if (t > T.raise && (x + row) % 5 === 0) { g.fillRect(x - 1, y - 7, 1, 4); g.fillRect(x + 6, y - 7, 1, 4); }
      if ((x * 7 + row) % 23 === 0) { g.fillStyle = COLORS[(x + row) % COLORS.length]; g.fillRect(x + 6, y - 10, 5, 3); g.fillStyle = '#ccc'; g.fillRect(x + 5, y - 10, 1, 8); }
    }
    g.fillStyle = '#1a1830'; g.fillRect(0, GY - 30, W, H);                  // palco
    g.fillStyle = '#2a2648'; g.fillRect(0, GY - 30, W, 2);
    g.fillStyle = '#8c1414'; g.fillRect(120, GY - 2, 80, H);                 // tapete vermelho
    const step = (x, w, h, n, c) => {
      g.fillStyle = c; g.fillRect(x, GY - h, w, h);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, GY - h, w, 2);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + w - 4, GY - h, 4, h);
      PixelFont.draw(g, n, x + w / 2, GY - h + 8, { size: 2, align: 'center', color: '#fff6c8', shadowColor: '#3a2412' });
    };
    step(130, 60, 36, '1', '#e8b830');                                       // um pódio só: o do campeão
    g.fillStyle = '#c88a10'; g.fillRect(126, GY - 38, 68, 3);                 // borda de cima mais larga
    g.fillStyle = '#fff0a0'; g.fillRect(126, GY - 38, 68, 1);
  }

  function drawCeremony(g) {
    drawStadium(g);
    const podTop = GY - 36;
    const raised = t >= T.toss[1];
    fig(g, raised ? spr.mUp : spr.mIdle, CX, podTop, {});
    // Alek chegando com o troféu e se ajoelhando (à direita do pódio)
    const ax = t < T.walk[0] ? W + 30 : 268 + (W + 30 - 268) * (1 - prog(T.walk[0], T.walk[1]));
    const walking = t >= T.walk[0] && t < T.walk[1], kneel = t >= T.kneel;
    fig(g, walking ? spr.aWalk[Math.floor(t * 8) % 2] : spr.aIdle, ax, GY, { kneel });
    // troféu: nas mãos do Alek -> voando -> erguido ACIMA da cabeça do Murilo
    const handA = [ax - 20, GY - (kneel ? 16 : 24)];
    const mTop = podTop - spr.mUp.height * S + 2;
    const handM = [CX, mTop + 2];
    let tp = handA;
    if (t >= T.toss[0] && t < T.toss[1]) {
      const p = prog(T.toss[0], T.toss[1]);
      tp = [handA[0] + (handM[0] - handA[0]) * p, handA[1] + (handM[1] - handA[1]) * p - Math.sin(p * Math.PI) * 40];
    } else if (raised) tp = [handM[0], handM[1] + Math.round(Math.sin(t * 6) * 1.5)];
    if (t >= T.walk[0]) {
      if (raised) {
        const gl = g.createRadialGradient(tp[0], tp[1] - 12, 2, tp[0], tp[1] - 12, 34);
        gl.addColorStop(0, 'rgba(255,220,90,0.55)'); gl.addColorStop(1, 'rgba(255,220,90,0)');
        g.fillStyle = gl; g.fillRect(tp[0] - 40, tp[1] - 52, 80, 80);
      }
      trophy(g, tp[0], tp[1], 1.2);
    }
    if (t > T.talk[0] && t < T.talk[1]) {
      const lines = ['VOCÊ VENCEU O MEU CARRINHO...', 'NINGUÉM NUNCA TINHA FEITO ISSO.', 'AGORA VOCÊ É O NOVO REI DO CARRINHO!'];
      bubble(g, ax, GY - 74, lines[Math.min(2, Math.floor((t - T.talk[0]) / ((T.talk[1] - T.talk[0]) / 3)))]);
    }
    if (t > T.mTalk[0] && t < T.mTalk[1]) bubble(g, CX, mTop - 52, 'VALEU, ALEK! MAS QUE TROFÉU FEIO, HEIN?', '#c0392b');
    if (t > T.aTalk[0] && t < T.aTalk[1]) bubble(g, ax, GY - 74, 'FEIO É O SEU CARRO... POR ENQUANTO.');
    if (t > T.banner) {
      const k = prog(T.banner, T.banner + 0.35);
      g.globalAlpha = k;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 8, W, 24);
      PixelFont.draw(g, 'REI DO CARRINHO!', W / 2, 12, { size: 3, align: 'center', color: '#ffd23a', shadowColor: '#8c1414' });
      g.globalAlpha = 1;
    }
    if (t > T.sky - 0.9) {
      g.globalAlpha = prog(T.sky - 0.9, T.sky - 0.4);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, H - 28, W, 14);
      PixelFont.draw(g, 'MAS O CÉU TINHA OUTRO PRESENTE...', W / 2, H - 24, { align: 'center', color: '#c8d0ff' });
      g.globalAlpha = 1;
    }
  }

  /* ---------- cena 2: revelação lendária ---------- */
  function drawBolt(g, b, k, main) {
    const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    g.save(); g.globalAlpha = k;
    line(b.pts, main ? 9 : 5, 'rgba(150,180,255,0.4)');
    line(b.pts, main ? 4 : 2, '#dfe8ff'); line(b.pts, 1, '#ffffff');
    for (const br of b.branches) { line(br, main ? 2 : 1, 'rgba(200,215,255,0.85)'); line(br, 1, '#ffffff'); }
    g.restore(); g.lineWidth = 1;
  }
  function drawReveal(g) {
    const goldK = prog(T.gold, T.gold + 1.6);                  // 0 = tempestade, 1 = céu dourado
    // zoom da câmera: aproxima no suspense, solta na transformação
    let z = 1;
    if (t < T.strike) z = 1 + 0.18 * smooth(prog(T.reveal, T.strike));
    else if (t < T.gold) z = 1.18;
    else z = 1.18 - 0.18 * easeOut(prog(T.gold, T.gold + 0.6));
    g.save();
    g.translate(CX, GY - 26); g.scale(z, z); g.translate(-CX, -(GY - 26));
    // céu: tempestade -> dourado
    const sky = g.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#07080e'); sky.addColorStop(1, '#1c1e2e');
    g.fillStyle = sky; g.fillRect(-40, -40, W + 80, H + 80);
    if (goldK > 0) {
      const gs = g.createLinearGradient(0, 0, 0, GY);
      gs.addColorStop(0, `rgba(120,60,10,${(0.9 * goldK).toFixed(2)})`); gs.addColorStop(0.6, `rgba(255,170,60,${(0.85 * goldK).toFixed(2)})`); gs.addColorStop(1, `rgba(255,230,150,${(0.9 * goldK).toFixed(2)})`);
      g.fillStyle = gs; g.fillRect(-40, -40, W + 80, GY + 40);
    }
    // raios de luz girando atrás do carro (duas camadas em sentidos opostos)
    if (t > T.gold) {
      const a = prog(T.gold, T.gold + 0.6);
      for (const [dir, al, n] of [[1, 0.22, 14], [-1, 0.12, 9]]) {
        g.save(); g.translate(CX, GY - 26); g.rotate(t * 0.35 * dir);
        g.fillStyle = `rgba(255,236,150,${(al * a).toFixed(3)})`;
        for (let i = 0; i < n; i++) { g.rotate((Math.PI * 2) / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(260, -18); g.lineTo(260, 18); g.closePath(); g.fill(); }
        g.restore();
      }
    }
    // nuvens: pesadas na tempestade, se abrindo e ficando douradas
    for (const c of clouds) {
      const side = c.x + 10 < CX ? -1 : 1, push = side * easeOut(goldK) * 140;
      const dark = goldK > 0 ? Sprites.mix('#2a2c3c', '#c88a3a', goldK) : '#2a2c3c', lite = goldK > 0 ? Sprites.mix('#3a3c50', '#ffd08a', goldK) : '#3a3c50';
      g.fillStyle = dark;
      g.beginPath(); g.arc(c.x + push, c.y, c.r, 0, Math.PI * 2); g.arc(c.x + push + c.r * 0.8, c.y + 4, c.r * 0.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = lite; g.beginPath(); g.arc(c.x + push - 4, c.y - 4, c.r * 0.6, 0, Math.PI * 2); g.fill();
    }
    // feixe de luz descendo do céu sobre o carro
    if (t > T.gold) {
      const a = prog(T.gold, T.gold + 0.4) * (0.85 + 0.15 * Math.sin(t * 9));
      const beam = g.createLinearGradient(0, 0, 0, GY);
      beam.addColorStop(0, `rgba(255,250,220,${(0.75 * a).toFixed(2)})`); beam.addColorStop(1, `rgba(255,230,140,${(0.18 * a).toFixed(2)})`);
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(CX - 22, -40); g.lineTo(CX + 22, -40); g.lineTo(CX + 78, GY); g.lineTo(CX - 78, GY); g.closePath(); g.fill();
    }
    // chão (marcas de queimado dos raios)
    g.fillStyle = goldK > 0 ? Sprites.mix('#121320', '#5a3a14', goldK) : '#121320'; g.fillRect(-40, GY, W + 80, H);
    g.fillStyle = goldK > 0 ? Sprites.mix('#22243a', '#c88a3a', goldK) : '#22243a'; g.fillRect(-40, GY, W + 80, 2);
    for (const sx of scorches) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.ellipse(sx, GY + 2, 12, 3, 0, 0, Math.PI * 2); g.fill(); }
    if (t > T.strike) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(CX, GY + 2, 72, 5, 0, 0, Math.PI * 2); g.fill(); }
    // relampejos ao fundo durante o suspense
    if (t < T.strike && t > T.reveal + 0.5 && Math.sin(t * 23) > 0.94) { g.fillStyle = 'rgba(200,210,255,0.12)'; g.fillRect(-40, -40, W + 80, H + 80); }
    // ---- o Chevette ----
    const cw = spr.white.width * S, ch = spr.white.height * S;
    const lift = t < T.gold ? 0 : t < T.land - 0.25 ? 14 * easeOut(prog(T.gold, T.gold + 0.5)) + Math.sin(t * 5) * 2 : 14 * (1 - prog(T.land - 0.25, T.land));
    const cx = CX - cw / 2, cy = GY - ch + 2 - Math.round(lift);
    const isGold = t >= T.gold;
    if (isGold) {                                                // aura dourada
      const au = g.createRadialGradient(CX, cy + ch / 2, 10, CX, cy + ch / 2, 110);
      au.addColorStop(0, `rgba(255,220,100,${(0.55 + 0.15 * Math.sin(t * 6)).toFixed(2)})`); au.addColorStop(1, 'rgba(255,220,100,0)');
      g.fillStyle = au; g.fillRect(CX - 120, cy - 80, 240, 200);
      if (lift > 1) { g.fillStyle = `rgba(0,0,0,${(0.35 - lift * 0.012).toFixed(2)})`; g.beginPath(); g.ellipse(CX, GY + 1, 56 - lift, 3, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.drawImage(isGold ? spr.gold : spr.white, cx, cy, cw, ch);
    if (t >= T.strike && t < T.gold + 0.5) {                     // carro branco de energia, pulsando
      const k = t < T.gold ? 0.75 + 0.25 * Math.sin(t * 40) : 1 - prog(T.gold, T.gold + 0.5);
      g.save(); g.globalAlpha = k; g.filter = 'brightness(0) invert(1)';
      g.drawImage(spr.white, cx, cy, cw, ch); g.restore();
    }
    // arcos elétricos passeando pela lataria
    if (t >= T.strike && t < T.gold) {
      g.strokeStyle = '#bfe0ff'; g.lineWidth = 1;
      for (let a = 0; a < 5; a++) {
        let x = cx + Math.random() * cw, y = cy + 8 + Math.random() * (ch - 12);
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 22; y += (Math.random() - 0.5) * 14; g.lineTo(x, y); }
        g.stroke();
      }
    }
    // brilhinhos subindo e estrelinhas na lataria dourada
    for (const p of rise) { g.fillStyle = `rgba(255,240,150,${Math.min(1, p.life).toFixed(2)})`; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 2); }
    if (isGold) for (let i = 0; i < 6; i++) {
      const ph = (t * 1.6 + i * 0.27) % 1; if (ph > 0.4) continue;
      const sx = cx + ((i * 37 + Math.floor(t * 1.6 + i * 0.27) * 23) % 110) + 9, sy = cy + 6 + ((i * 13) % 26), r = Math.round((0.4 - Math.abs(ph - 0.2)) * 14);
      g.fillStyle = '#ffffff'; g.fillRect(sx - r, sy, r * 2 + 1, 1); g.fillRect(sx, sy - r, 1, r * 2 + 1);
    }
    // ondas de choque douradas
    if (t >= T.gold && t < T.gold + 1.2) {
      for (const [d, col] of [[0, '#ffd23a'], [0.18, '#ffffff'], [0.36, '#fff0a0']]) {
        const k = prog(T.gold + d, T.gold + d + 0.8); if (k <= 0 || k >= 1) continue;
        g.strokeStyle = col; g.globalAlpha = 1 - k; g.lineWidth = 3 * (1 - k) + 1;
        g.beginPath(); g.ellipse(CX, GY - 24, 20 + k * 300, (20 + k * 300) * 0.45, 0, 0, Math.PI * 2); g.stroke();
      }
      g.globalAlpha = 1; g.lineWidth = 1;
    }
    // poeira do pouso
    for (const d of dust) { g.fillStyle = `rgba(230,200,150,${(d.life * 0.6).toFixed(2)})`; const s = Math.round(2 + (0.9 - d.life) * 6); g.fillRect(Math.round(d.x), Math.round(d.y), s, s); }
    // Murilo e Alek
    const mJump = t > T.land ? Math.abs(Math.sin((t - T.land) * 6)) * 6 : 0;
    fig(g, t > T.gold + 0.3 ? spr.mUp : spr.mIdle, 50, GY - Math.round(mJump), {});
    if (t > T.land + 0.2) fig(g, spr.aIdle, 272, GY, { kneel: true });          // Alek se ajoelha diante do carro
    else fig(g, t > T.gold + 0.3 ? spr.aUp : spr.aIdle, 272, GY, {});
    if (t > T.land + 0.5 && t < T.land + 2.6) bubble(g, 272, GY - 92, 'É... É LINDO DEMAIS!');
    if (t > T.strike + 0.2 && t < T.gold) bubble(g, 84, GY - 96, 'MEU CHEVETTE!!!', '#c0392b');   // mais para dentro: a câmera está com zoom
    // raios
    for (const b of bolts) {
      const k = 1 - (t - b.t0) / b.dur;
      if (k <= 0) continue;
      if (b.main && Math.floor(t * 18) % 2 === 0) b.b = makeBolt(CX, GY - 44);   // o raio principal tremula
      drawBolt(g, b.b, k, b.main);
    }
    g.restore();
    // clarões (fora do zoom, tela inteira)
    for (const b of bolts) {
      const k = 1 - (t - b.t0) / (b.main ? 0.55 : 0.3);
      if (k > 0) { g.fillStyle = `rgba(255,255,255,${((b.main ? 0.95 : 0.55) * k).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    }
    if (t >= T.gold && t < T.gold + 0.35) { g.fillStyle = `rgba(255,236,160,${(0.85 * (1 - prog(T.gold, T.gold + 0.35))).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    // ---- letreiros ----
    if (t > T.title) {
      const k = prog(T.title, T.title + 0.3);
      g.globalAlpha = k; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 6, W, 14);
      PixelFont.draw(g, 'NOVO CARRO DESBLOQUEADO!', W / 2, 10, { align: 'center', color: '#ffffff', shadowColor: '#3a2412' }); g.globalAlpha = 1;
    }
    if (t > T.name) {
      const a = dropWord(g, 'CHEVETTE', 26, 5, T.name, '#fff6c8', '#ffd23a', '#8a5a08');
      const b = dropWord(g, 'DOURADO', 56, 5, T.name + 0.6, '#ffffff', '#fff0a0', '#8a5a08');
      // brilho metálico passando pelo nome de tempos em tempos
      const sh = ((t - (T.name + 1.3)) % 2.2) / 0.55;
      if (t > T.name + 1.3 && sh > 0 && sh < 1) {
        const x0 = Math.min(a.x0, b.x0) - 6, wd = Math.max(a.total, b.total) + 12, bx = x0 - 20 + (wd + 40) * sh;
        g.save(); g.beginPath(); g.rect(x0, 24, wd, 60); g.clip();
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.beginPath(); g.moveTo(bx, 24); g.lineTo(bx + 12, 24); g.lineTo(bx - 8, 84); g.lineTo(bx - 20, 84); g.closePath(); g.fill();
        g.restore();
      }
    }
    if (t > T.badge) {                                              // selo LENDÁRIO
      const k = easeOut(prog(T.badge, T.badge + 0.3)), bw = 66, bh = 13, bx = W / 2 - bw / 2, by = 88;
      g.save(); g.translate(W / 2, by + bh / 2); g.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); g.translate(-W / 2, -(by + bh / 2));
      g.globalAlpha = k;
      g.fillStyle = '#000'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      g.fillStyle = '#c23aa8'; g.fillRect(bx, by, bw, bh);
      g.fillStyle = '#ff7ae0'; g.fillRect(bx, by, bw, 2);
      PixelFont.draw(g, 'LENDÁRIO', W / 2, by + 4, { align: 'center', color: '#ffffff', shadowColor: '#5a0a4a' });
      g.restore(); g.globalAlpha = 1;
    }
    if (t > T.perks) {
      g.globalAlpha = prog(T.perks, T.perks + 0.4);
      g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(20, H - 28, W - 40, 14);
      PixelFont.draw(g, '+4% VELOCIDADE   +6% ACELERACAO   FOGO DOURADO', W / 2, H - 24, { align: 'center', color: '#ffd23a' });
      g.globalAlpha = 1;
    }
  }

  function draw(g) {
    g.save();
    g.imageSmoothingEnabled = false;
    let shake = 0;
    for (const b of bolts) if (t - b.t0 < (b.main ? 0.8 : 0.3)) shake = Math.max(shake, b.main ? 5 : 2);
    if (t > T.gold && t < T.gold + 0.5) shake = Math.max(shake, 4);
    if (t > T.land && t < T.land + 0.3) shake = Math.max(shake, 4);
    if (t > T.reveal && t < T.strike) shake = Math.max(shake, prog(T.reveal, T.strike) * 1.2);   // tremor crescente do suspense
    if (t > T.raise && t < T.raise + 0.25) shake = Math.max(shake, 2);
    if (shake) g.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
    if (t < T.reveal) drawCeremony(g); else drawReveal(g);
    for (const r of rockets) { g.fillStyle = '#fff6c8'; g.fillRect(Math.round(r.x), Math.round(r.y), 1, 3); }
    for (const s of sparks) { g.globalAlpha = Math.min(1, s.life); g.fillStyle = s.c; g.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
    g.globalAlpha = 1;
    for (const c of confetti) { g.fillStyle = c.c; g.fillRect(Math.round(c.x), Math.round(c.y), Math.abs(Math.cos(c.r)) > 0.5 ? 3 : 1, 2); }
    g.restore();
    if (t > T.sky && t < T.reveal + 0.5) {                          // escurece para a tempestade
      const k = t < T.reveal ? prog(T.sky, T.reveal) : 1 - prog(T.reveal, T.reveal + 0.5);
      g.fillStyle = `rgba(0,0,0,${k.toFixed(2)})`; g.fillRect(0, 0, W, H);
    }
    if (t < 0.5) { g.fillStyle = `rgba(0,0,0,${(1 - t / 0.5).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    if (t > DUR - 0.6) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (t - DUR + 0.6) / 0.6).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    PixelFont.draw(g, U.hint(t > T.perks + 1.5 ? 'ENTER / CLIQUE: CONTINUAR' : 'ENTER / CLIQUE: PULAR'), W - 4, H - 8, { align: 'right', color: '#777', shadow: false });
  }
  return { start, update, draw, isActive: () => active };
})();
