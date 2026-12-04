'use strict';
/* ============================================================
 * ITENS DE PODER (originais do jogo) e desafios da pista.
 *
 *  TURBO   - arrancada instantânea, sem gastar nitro
 *  ÓLEO    - mancha jogada para trás: quem passar roda
 *  ESCUDO  - protege de batidas, itens e obstáculos por alguns segundos
 *  PNEU    - pneu arremessado para frente, persegue o carro mais próximo
 *  BUZINA  - buzinaço que empurra e desacelera quem estiver perto
 *
 * Caixas de itens ficam em fileiras na pista e reaparecem depois de pegas.
 * Faixas de turbo (amarelas) e poças/lama são desenhadas no asfalto.
 * ============================================================ */

const Items = (() => {
  const DEFS = {
    turbo:  { name: 'TURBO',  color: '#5ad1ff' },
    oil:    { name: 'OLEO',   color: '#b06aff' },
    shield: { name: 'ESCUDO', color: '#7CFC9A' },
    tire:   { name: 'PNEU',   color: '#dddddd' },
    horn:   { name: 'BUZINA', color: '#ffd23a' },
  };
  const KEYS = Object.keys(DEFS);

  /* Chance de cada item conforme a posição (líder ganha itens de defesa,
   * quem está atrás ganha itens de ataque/velocidade). */
  const ODDS_FIRST = { turbo: 10, oil: 35, shield: 30, tire: 5, horn: 20 };
  const ODDS_LAST  = { turbo: 40, oil: 5, shield: 10, tire: 30, horn: 15 };

  const SPIN_TIME = 1.4, SHIELD_TIME = 8, PAD_TIME = 1.1, SLIP_TIME = 0.7, BOOST_TIME = 3;
  const BOX_W = 420;               // largura da caixa (unidades de mundo)
  const BOX_RESPAWN = 3;           // segundos para a caixa voltar

  /* ---------- Sprites (pixel art própria, com contorno e sombreado) ---------- */
  let SPR = null;

  /** Cria um sprite a partir de uma função cor(x,y) e adiciona contorno escuro automático */
  function pix(w, h, colorAt, outline = '#120a1c') {
    return Sprites.makeCanvas(w, h, (g) => {
      const grid = new Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) grid[y * w + x] = colorAt(x, y) || null;
      // sombras semitransparentes (rgba) não recebem contorno
      const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && grid[y * w + x] && !grid[y * w + x].startsWith('rgba');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let c = grid[y * w + x];
        if (!c && outline && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) c = outline;
        if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
      }
    });
  }
  /** Desenha um padrão de texto (# = cor) dentro de colorAt */
  const pattern = (rows, ox, oy) => (x, y) => {
    const r = rows[y - oy];
    return r && r[x - ox] === '#';
  };

  function sprites() {
    if (SPR) return SPR;

    // ===== Caixa de itens: cubo azul brilhante com raio, flutuando (4 quadros) =====
    const bolt = pattern([
      '....####',
      '...####.',
      '..####..',
      '.#######',
      '#######.',
      '...###..',
      '..###...',
      '.###....',
      '.##.....',
      '#.......',
    ], 6, 5);
    const boxFrame = (f) => {
      const bob = [0, 1, 2, 1][f];
      const glow = ['#5ad1ff', '#9ae6ff', '#e0f8ff', '#9ae6ff'][f];
      return pix(26, 34, (x, y) => {
        // sombra no chão (diminui quando a caixa sobe)
        if (y >= 31) {
          const sw = 9 - bob;
          return Math.abs(x - 12.5) < sw && y <= 32 ? 'rgba(0,0,0,0.35)' : null;
        }
        const bx = x - 3, by = y - 4 - (2 - bob);
        if (bx < 0 || by < 0 || bx >= 20 || by >= 20) return null;
        // brilho que gira pelos cantos
        const sp = [[1, 1], [18, 1], [18, 18], [1, 18]][f];
        if (bx === sp[0] && by === sp[1]) return '#ffffff';
        if (bx === 0 || by === 0 || bx === 19 || by === 19) return glow;          // borda luminosa
        if (bolt(bx, by)) return (bx + by) % 5 === 0 ? '#ffffff' : '#ffd23a';     // raio
        if (bolt(bx - 1, by + 1)) return '#a86a00';                                 // sombra do raio
        if (by <= 3) return '#5a7af0';                                              // face de cima
        if (bx <= 2) return '#4062e0';                                              // chanfro claro
        if (bx >= 17 || by >= 17) return '#16207a';                                 // lado escuro
        return '#2a3cc0';
      });
    };

    // ===== Pneu arremessado (16x16, gira) =====
    const tireFrame = (f) => pix(16, 16, (x, y) => {
      const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy);
      if (d > 7.6) return null;
      const ang = Math.atan2(dy, dx) + f * Math.PI / 6;
      if (d > 5.6) return Math.floor((ang / (Math.PI * 2)) * 12 + 12) % 2 ? '#2a2a2a' : '#0e0e0e'; // banda de rodagem
      if (d > 4.2) return '#3a3a3a';                                              // lateral
      if (d > 1.6) return dx + dy < -1 ? '#f0f0f0' : '#b8b8b8';                    // aro cromado
      return '#555';                                                              // cubo
    }, '#000');

    // ===== Ícones do HUD (20x20): desenhos com volume, brilho e contorno =====
    const inEll = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
    const icon = {
      // Turbo: chama em camadas (azul escuro -> ciano -> branco) com duas setas de velocidade
      turbo: pix(20, 20, (x, y) => {
        // setas ">>" à esquerda
        for (const ox of [0, 4]) {
          const dy = Math.abs(y - 10), ax = ox + 3 - dy;
          if (dy <= 3 && (x === ax || x === ax + 1) && x >= ox) return ox ? '#ffffff' : '#9ae6ff';
        }
        if (y < 1 || y > 19 || x < 6) return null;
        const t = (y - 1) / 18;                                   // 0 topo, 1 base
        const half = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * 6.2;
        const wob = Math.sin(y * 1.1) * 1.4 * (1 - t);
        const dx = Math.abs(x - 13 - wob);
        if (dx > half) return null;
        const k = dx / Math.max(0.1, half);
        if (k < 0.3 && t > 0.35) return '#ffffff';
        if (k < 0.6) return t < 0.25 ? '#9ae6ff' : '#5ad1ff';
        return t > 0.8 ? '#1a3a9a' : '#1f6fd6';
      }),
      // Óleo: gota preta brilhante caindo numa poça roxa
      oil: pix(20, 20, (x, y) => {
        if (y >= 15 && inEll(x, y, 10, 17, 8.5, 2.6) <= 1) {                       // poça
          if (inEll(x, y, 7, 16.5, 2.4, 0.9) <= 1) return '#c8a0f0';
          return y >= 18 ? '#2a1040' : '#5a2a88';
        }
        // gota: ponta em cima, redonda embaixo
        const r = y < 7 ? (y - 1) * 0.75 : 5;
        const d = y < 7 ? Math.abs(x + 0.5 - 10) / Math.max(0.3, r) : Math.sqrt(inEll(x, y, 10, 9.5, 5, 5));
        if (y >= 1 && y <= 14 && d <= 1) {
          if (inEll(x, y, 8, 9, 1.3, 2.2) <= 1) return '#ffffff';                  // reflexo
          if (inEll(x, y, 9, 8.5, 2.6, 3.6) <= 1) return '#4a3a6a';
          return x > 12 || y > 12 ? '#08060e' : '#1a1428';
        }
        return null;
      }),
      // Escudo: brasão com borda metálica, metade verde e estrela dourada no centro
      shield: pix(20, 20, (x, y) => {
        if (y < 1 || y > 19) return null;
        const half = y < 9 ? 8 : 8 * Math.sqrt(Math.max(0, 1 - ((y - 9) / 10.5) ** 2));
        const dx = Math.abs(x + 0.5 - 10);
        if (dx > half) return null;
        if (dx > half - 1.6 || y < 2.6) return x < 10 ? '#e8f0f4' : '#a8b4bc';     // borda metálica
        // estrela de 5 pontas no centro
        const sx = x + 0.5 - 10, sy = y + 0.5 - 9.5, ang = Math.atan2(sy, sx), rad = Math.hypot(sx, sy);
        const star = 2 + 2.2 * Math.pow(Math.abs(Math.cos(((ang + Math.PI / 2) * 5) / 2)), 3);
        if (rad <= star) return rad < 1.5 ? '#fff6b0' : '#ffd23a';
        if (x < 10) return y < 7 ? '#a8ffc0' : '#3fd16b';                          // lado iluminado
        return y > 14 ? '#1a6a34' : '#2e9e4f';
      }),
      // Pneu: banda de rodagem com sulcos, aro cromado e traços de movimento
      tire: pix(20, 20, (x, y) => {
        if (x <= 3 && (y === 6 || y === 10 || y === 14)) return x < 2 ? '#9fb0e8' : '#ffffff';   // traços
        const dx = x + 0.5 - 12, dy = y + 0.5 - 10, d = Math.hypot(dx, dy);
        if (d > 7.8) return null;
        const ang = Math.atan2(dy, dx);
        if (d > 6) return Math.floor((ang / (Math.PI * 2)) * 14 + 14) % 2 ? '#2e2e34' : '#121216';
        if (d > 4.6) return dy < 0 ? '#4a4a52' : '#2a2a30';                          // lateral
        if (d > 1.8) {
          if (Math.abs(Math.sin(ang * 2.5)) < 0.25) return '#6a6a74';               // raios do aro
          return dx + dy < -1 ? '#ffffff' : '#c8ccd4';
        }
        return '#ffd23a';                                                           // cubo
      }),
      // Buzina: pera vermelha, tubo e corneta cromada com ondas de som
      horn: pix(20, 20, (x, y) => {
        // ondas de som saindo da corneta
        for (const rr of [3, 5.5]) {
          const d = Math.hypot(x + 0.5 - 15, y + 0.5 - 10);
          if (x >= 17 && Math.abs(d - rr) < 0.6 && Math.abs(y + 0.5 - 10) < rr * 0.75) return rr < 4 ? '#ffffff' : '#ffd23a';
        }
        const bulb = inEll(x, y, 4, 10, 3.6, 4);
        if (bulb <= 1) return inEll(x, y, 3, 8.5, 1.2, 1.5) <= 1 ? '#ffb0b0' : x > 5 ? '#9a1414' : '#d62828';
        if (x >= 7 && x <= 9 && y >= 9 && y <= 10) return y === 9 ? '#ffe27a' : '#b8862a';   // tubo
        if (x >= 9 && x <= 16) {
          const half = 1 + (x - 9) * 0.7;
          const dy = y + 0.5 - 10;
          if (Math.abs(dy) <= half) {
            if (x >= 15) return '#fff6c8';                                          // boca da corneta
            return dy < -half * 0.3 ? '#fff3a0' : dy > half * 0.5 ? '#b8862a' : '#ffd23a';
          }
        }
        return null;
      }),
    };

    SPR = {
      box: [0, 1, 2, 3].map(boxFrame),
      tire: [0, 1, 2].map(tireFrame),
      icon,
    };
    return SPR;
  }

  /* ---------- Estado da corrida ---------- */
  function reset() {
    sprites();
    game.item = null; game.itemRoll = 0; game.rollShow = null;
    game.hazards = []; game.projectiles = [];
    game.shield = 0; game.spin = 0; game.padBoost = 0; game.itemBoost = 0; game.slip = 0; game.hornFx = 0;
    game.fxCooldown = 0;
    for (const seg of game.track.segments) for (const s of seg.sprites) if (s.box) s.respawn = 0;
    for (const c of game.cars) Object.assign(c, { item: null, itemTimer: 0, spin: 0, shield: 0, boost: 0, slow: 0, fxCd: 0 });
  }

  function roll(rank, total) {
    const t = total > 1 ? (rank - 1) / (total - 1) : 0;    // 0 = líder, 1 = último
    let sum = 0;
    const w = KEYS.map((k) => { const v = ODDS_FIRST[k] * (1 - t) + ODDS_LAST[k] * t; sum += v; return v; });
    let x = Math.random() * sum;
    for (let i = 0; i < KEYS.length; i++) { x -= w[i]; if (x <= 0) return KEYS[i]; }
    return 'turbo';
  }

  const now = () => (game.race ? game.race.time : 0);
  const L = () => game.track.length;
  const playerZ = () => (game.position + PLAYER_Z) % L();

  /** Caixa disponível que o objeto (x) está tocando neste segmento */
  function touchBox(seg, x) {
    for (const s of seg.sprites) {
      if (!s.box || s.respawn > now()) continue;
      if (U.overlap(x, PLAYER_W, s.offset, BOX_W / ROAD_W)) return s;
    }
    return null;
  }

  /* ---------- Efeitos de ser atingido ---------- */
  const HOW = { BUZINOU: 'horn', 'OLEO PEGOU': 'oil', 'PNEU ACERTOU': 'tire', BUZINA: 'horn', OLEO: 'oil', PNEU: 'tire' };
  /** Jogador atingido por um poder (item: chave do poder, byName: quem usou) */
  function hitPlayer(item, byName, title) {
    if (game.shield > 0) { AudioFX.shieldBlock(); HudFX.blocked(item, byName); return; }
    game.spin = SPIN_TIME;
    game.speed *= 0.4;
    game.nitro.active = 0;
    game.itemBoost = 0;
    game.shake = 0.45; game.flash = 0.15;
    AudioFX.spin();
    HudFX.hit(item, byName, title);
  }
  /** Rival atingido: roda por mais tempo e perde muita velocidade (k = intensidade) */
  function hitCar(c, k = 1) {
    if (c.shield > 0) return false;
    c.spin = SPIN_TIME * 1.15 * k; c.speed *= 0.35; c.nitroActive = 0; c.boost = 0;
    return true;
  }
  /** Bot acertou outro bot: avisa só quando envolve o rival da etapa (para não poluir a tela) */
  function botScored(owner, c, how) {
    if (!owner || owner === 'player') return;
    HudFX.botEvent(owner, c, HOW[how]);
  }
  /** Aviso quando um poder do JOGADOR acerta alguém */
  function playerScored(c, how) {
    HudFX.scored(HOW[how], c);
    AudioFX.carHit();
    game.shake = Math.max(game.shake || 0, 0.15);
  }

  /* ---------- Uso de itens ---------- */
  function useEffect(item, user) {
    const isPlayer = user === 'player';
    const z = isPlayer ? playerZ() : user.z;
    const x = isPlayer ? game.playerX : user.x;
    const speed = isPlayer ? game.speed : user.speed;
    switch (item) {
      case 'turbo':
        if (isPlayer) {
          game.itemBoost = BOOST_TIME; game.flash = 0.2; game.shake = 0.2; AudioFX.nitro();
          game.speed = Math.min(game.speed + MAX_SPEED * 0.3, MAX_SPEED * 1.35);   // arrancada imediata
          popup('TURBO! PASSE POR CIMA DE TODOS!', '#5ad1ff');
        }
        else { user.boost = BOOST_TIME; }
        break;
      case 'shield':
        if (isPlayer) { game.shield = SHIELD_TIME; AudioFX.shield(); } else user.shield = SHIELD_TIME;
        break;
      case 'oil':
        game.hazards.push({ type: 'oil', z: U.increase(z, -260, L()), x: U.limit(x, -0.85, 0.85), owner: user, ttl: 30, size: 1.5 });
        if (isPlayer) AudioFX.oil();
        break;
      case 'tire':
        game.projectiles.push({ z: U.increase(z, 200, L()), x, speed: Math.max(speed + 6500, MAX_SPEED * 1.1), owner: user, ttl: 6 });
        AudioFX.throwItem();
        break;
      case 'horn': {
        if (isPlayer) game.hornFx = 0.5;
        AudioFX.honk();
        const targets = racers().filter((c) => c !== user);
        for (const c of targets) {
          const dz = wrapDelta(c.z - z, L());
          if (Math.abs(dz) < 1600 && Math.abs(c.x - x) < 1.3 && c.shield <= 0) {
            c.x = U.limit(c.x + (c.x >= x ? 0.65 : -0.65), -0.95, 0.95);
            c.speed *= 0.55; c.spin = 1.0;
            if (isPlayer && !c.traffic) playerScored(c, 'BUZINOU');
            else if (!isPlayer) botScored(user, c, 'BUZINA');
          }
        }
        if (!isPlayer) {
          const dz = wrapDelta(playerZ() - z, L());
          if (Math.abs(dz) < 1600 && Math.abs(game.playerX - x) < 1.3) {
            if (game.shield > 0) { AudioFX.shieldBlock(); HudFX.blocked('horn', user.name); }
            else { game.playerX += game.playerX >= x ? 0.55 : -0.55; game.speed *= 0.65; game.spin = 0.7; game.shake = 0.3; HudFX.hit('horn', user.name, 'BUZINACO!'); }
          }
        }
        break;
      }
    }
  }

  /** Jogador usa o item (tecla E / Shift ou botão ITEM) */
  function usePlayer() {
    if (game.state !== 'race' || !game.item || game.itemRoll > 0) return;
    const it = game.item;
    game.item = null;
    useEffect(it, 'player');
    Achievements.event('item');
  }

  /* ---------- Atualização: jogador ---------- */
  function playerUpdate(dt, seg) {
    const t = now();
    // Caixa de itens
    const b = touchBox(seg, game.playerX);
    if (b) {
      b.respawn = t + BOX_RESPAWN;
      // brilho colorido ao quebrar a caixa
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 70;
        game.particles.push({ x: W / 2, y: H - 46, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: 120, life: 0.6, size: 2,
          color: pick(Math.random, ['#5ad1ff', '#ffd23a', '#ffffff', '#9ae6ff']) });
      }
      if (!game.item && game.itemRoll <= 0) {
        game.item = roll(game.race.position, racers().length + 1);
        game.itemRoll = 1.0;               // "roleta" antes de liberar
        AudioFX.pickup();
      }
    }
    if (game.itemRoll > 0) {
      game.itemRoll -= dt;
      if (game.itemRoll <= 0 && game.item) { popup('PEGOU: ' + DEFS[game.item].name + '! APERTE E', DEFS[game.item].color); AudioFX.shieldBlock(); }
    }

    // Faixa de turbo
    if (seg.pad !== undefined && U.overlap(game.playerX, PLAYER_W, seg.pad, 0.5) && game.padBoost < PAD_TIME * 0.5) {
      game.padBoost = PAD_TIME; AudioFX.pad(); game.flash = 0.08;
      popup('TURBO! FAIXA DE ACELERACAO', '#ffd23a');
    }
    // Poça / lama
    if (seg.puddle !== undefined && U.overlap(game.playerX, PLAYER_W, seg.puddle, 0.55) && game.slip <= 0 && game.shield <= 0) {
      game.slip = SLIP_TIME; AudioFX.splash();
      popup(game.track.theme.mud ? 'LAMA! DESLIZANDO...' : 'POCA! DESLIZANDO...', '#7ab8ff');
      for (let i = 0; i < 10; i++) game.particles.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H - 10, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 50, g: 200, life: 0.5, color: game.track.theme.mud ? '#8a6a44' : '#a8d8ff', size: 2 });
    }
    // Manchas de óleo
    const pz = playerZ();
    for (const h of game.hazards) {
      if (h.dead || h.owner === 'player' && h.ttl > 23) continue;   // não escorrega na própria mancha logo após soltar
      if (Math.abs(wrapDelta(h.z - pz, L())) < 220 && U.overlap(game.playerX, PLAYER_W, h.x, 0.4 * (h.size || 1))) {
        h.dead = true;
        if (h.owner === 'player') hitPlayer('oil', 'NO SEU PROPRIO OLEO', 'ESCORREGOU!'); else hitPlayer('oil', h.owner.name);
      }
    }
    // Timers
    if (game.shield > 0) game.shield -= dt;
    if (game.spin > 0) game.spin -= dt;
    if (game.padBoost > 0) game.padBoost -= dt;
    if (game.itemBoost > 0) game.itemBoost -= dt;
    if (game.slip > 0) game.slip -= dt;
    if (game.hornFx > 0) game.hornFx -= dt;
  }

  /* ---------- Atualização: rivais (IA) ---------- */
  function aiUpdate(dt) {
    const t = now(), segs = game.track.segments, N = segs.length;
    const pz = playerZ();
    const field = racers();
    const ranks = standings();
    for (const c of field) {
      const seg = segs[Math.floor(c.z / SEG_LEN) % N];
      // pega caixas
      const b = touchBox(seg, c.x);
      if (b) {
        b.respawn = t + BOX_RESPAWN;
        if (!c.item) { c.item = roll(ranks.findIndex((e) => e.car === c) + 1, field.length + 1); c.itemTimer = 0.8 + Math.random() * 1.5; }
      }
      // faixa de turbo / poça
      if (seg.pad !== undefined && U.overlap(c.x, PLAYER_W, seg.pad, 0.5)) c.boost = Math.max(c.boost, PAD_TIME);
      if (seg.puddle !== undefined && U.overlap(c.x, PLAYER_W, seg.puddle, 0.55) && c.shield <= 0) c.slow = SLIP_TIME;
      // óleo
      for (const h of game.hazards) {
        if (h.dead || h.owner === c) continue;
        if (Math.abs(wrapDelta(h.z - c.z, L())) < 220 && U.overlap(c.x, PLAYER_W, h.x, 0.4 * (h.size || 1))) {
          h.dead = true;
          if (hitCar(c)) { if (h.owner === 'player') playerScored(c, 'OLEO PEGOU'); else botScored(h.owner, c, 'OLEO'); }
        }
      }
      // decide quando usar o item
      if (c.item && c.finishTime === null) {
        c.itemTimer -= dt;
        if (c.itemTimer <= 0) {
          // Alvos: o jogador E os outros corredores (os bots também brigam entre si)
          const foes = field.filter((o) => o !== c && o.finishTime === null)
            .map((o) => ({ dz: wrapDelta(o.z - c.z, L()), x: o.x }));
          if (!game.race.playerFinish) foes.push({ dz: wrapDelta(pz - c.z, L()), x: game.playerX });
          const ahead = foes.filter((f) => f.dz > 0 && f.dz < 4000 && Math.abs(f.x - c.x) < 0.9);
          const behind = foes.filter((f) => f.dz < 0 && f.dz > -2200);
          const close = foes.filter((f) => Math.abs(f.dz) < 1200 && Math.abs(f.x - c.x) < 1.3);
          let use = false;
          switch (c.item) {
            case 'turbo': use = Math.abs(seg.curve) < 1; break;
            case 'shield': use = close.length > 0 ? Math.random() < 0.1 : Math.random() < 0.01; break;
            case 'oil': use = behind.length > 0 && Math.random() < 0.12; break;
            case 'tire': use = ahead.length > 0 && Math.random() < 0.12; break;
            case 'horn': use = close.length > 0 && Math.random() < 0.15; break;
          }
          if (c.itemTimer < -5) use = true;          // não segura o item para sempre
          if (use) { const it = c.item; c.item = null; useEffect(it, c); }
        }
      }
      if (c.spin > 0) c.spin -= dt;
      if (c.shield > 0) c.shield -= dt;
      if (c.boost > 0) c.boost -= dt;
      if (c.slow > 0) c.slow -= dt;
    }
  }

  /** Multiplicador de velocidade alvo da IA (usado em updateCars) */
  function aiFactor(c) {
    let f = 1;
    if (c.boost > 0) f *= 1.3;
    if (c.slow > 0) f *= 0.85;
    if (c.spin > 0) f *= 0.25;
    return f;
  }

  /* ---------- Pneus arremessados ---------- */
  function updateProjectiles(dt) {
    const pz = playerZ();
    for (const p of game.projectiles) {
      p.ttl -= dt;
      p.z = U.increase(p.z, p.speed * dt, L());
      // persegue o alvo mais próximo à frente
      const targets = racers().filter((c) => c !== p.owner).map((c) => ({ z: c.z, x: c.x, car: c }));
      if (p.owner !== 'player') targets.push({ z: pz, x: game.playerX, player: true });
      let best = null, bd = 4500;
      for (const t of targets) { const dz = wrapDelta(t.z - p.z, L()); if (dz > -100 && dz < bd) { bd = dz; best = t; } }
      if (best) p.x += U.limit(best.x - p.x, -1, 1) * 3.2 * dt;
      if (best && best.player && p.owner !== 'player' && bd < 3000) HudFX.warning('PNEU DE ' + p.owner.name + ' VINDO!');     // persegue com força
      for (const t of targets) {
        if (Math.abs(wrapDelta(t.z - p.z, L())) < 220 && Math.abs(t.x - p.x) < 0.42) {
          p.ttl = 0;
          if (t.player) hitPlayer('tire', p.owner.name);
          else if (hitCar(t.car, 1.2)) {
            if (p.owner === 'player') playerScored(t.car, 'PNEU ACERTOU');
            else { AudioFX.carHit(); botScored(p.owner, t.car, 'PNEU'); }
          }
          break;
        }
      }
    }
    game.projectiles = game.projectiles.filter((p) => p.ttl > 0);
    for (const h of game.hazards) h.ttl -= dt;
    game.hazards = game.hazards.filter((h) => !h.dead && h.ttl > 0);
  }

  /** Objetos de itens no mundo, agrupados por segmento (para desenhar) */
  function worldObjects(N) {
    const map = new Map();
    const add = (z, o) => { const i = Math.floor(z / SEG_LEN) % N; if (!map.has(i)) map.set(i, []); map.get(i).push(o); };
    for (const h of game.hazards) add(h.z, { z: h.z, x: h.x, flat: 'oil', age: 30 - h.ttl, size: h.size || 1 });
    for (const p of game.projectiles) add(p.z, { z: p.z, x: p.x, img: SPR.tire[Math.floor(now() * 18) % 3], worldW: 330, shadow: true });
    return map;
  }

  /** Quadro da caixa de item (flutua e brilha) */
  const boxImg = () => SPR.box[Math.floor(now() * 8) % 4];

  /* ---------- HUD do item ---------- */
  function drawHUD(ctx) {
    const x = W - 36, y = 24, s = 30;
    let key = game.item;
    const rolling = game.itemRoll > 0;
    if (rolling) key = KEYS[Math.floor(game.itemRoll * 16) % KEYS.length];      // roleta
    const ready = game.item && !rolling;
    const pulse = ready ? (Math.sin(now() * 8) + 1) / 2 : 0;
    const border = key ? DEFS[key].color : '#5a6080';
    // brilho colorido em volta quando o item está pronto
    if (ready) {
      const gl = ctx.createRadialGradient(x + s / 2, y + s / 2, 4, x + s / 2, y + s / 2, s);
      gl.addColorStop(0, border + '88'); gl.addColorStop(1, border + '00');
      ctx.fillStyle = gl; ctx.fillRect(x - s / 2, y - s / 2, s * 2, s * 2);
    }
    // moldura com cantos chanfrados, borda na cor do item e fundo em degradê
    ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, s + 2, s + 2);
    ctx.fillStyle = border; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = ready ? `rgba(255,255,255,${0.2 + pulse * 0.35})` : '#0c1030';
    ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    const bg = ctx.createLinearGradient(0, y + 3, 0, y + s - 3);
    bg.addColorStop(0, '#1e2a6a'); bg.addColorStop(1, '#070a24');
    ctx.fillStyle = bg; ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 3, y + 3, s - 6, 5);   // reflexo de vidro em cima
    ctx.fillStyle = '#000';
    for (const [cx, cy] of [[x - 1, y - 1], [x + s, y - 1], [x - 1, y + s], [x + s, y + s]]) ctx.fillRect(cx, cy, 1, 1);
    if (key) ctx.drawImage(SPR.icon[key], x + 5, y + 5 + (ready ? Math.round(Math.sin(now() * 5)) : 0));   // ícone flutua de leve
    else PixelFont.draw(ctx, '?', x + s / 2, y + 10, { align: 'center', size: 2, color: '#3a4070', shadow: false });
    // nome e tecla
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 6, y + s + 2, s + 12, 8);
    PixelFont.draw(ctx, ready ? DEFS[key].name : rolling ? '...' : 'ITEM', x + s / 2, y + s + 3, { align: 'center', color: key ? DEFS[key].color : '#777', shadow: false });
    if (ready) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 11, y + 9, 9, 9);
      ctx.fillStyle = '#000'; ctx.fillRect(x - 10, y + 10, 7, 7);
      PixelFont.draw(ctx, 'E', x - 8, y + 11, { color: '#ffd23a', shadow: false });
    }
    // tempo restante do escudo
    if (game.shield > 0) {
      ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y + s + 11, s + 2, 4);
      ctx.fillStyle = '#7CFC9A'; ctx.fillRect(x, y + s + 12, Math.round(s * game.shield / SHIELD_TIME), 2);
    }
  }

  /** Bolha de escudo ao redor de um carro (jogador ou rival) */
  function drawShieldBubble(ctx, x, y, w, h, timeLeft) {
    if (timeLeft < 1.5 && Math.floor(timeLeft * 10) % 2) return;   // pisca quando vai acabar
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2 + Math.max(3, w * 0.12), ry = h / 2 + Math.max(3, h * 0.2);
    const t = now();
    ctx.fillStyle = 'rgba(124,252,154,0.13)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(124,252,154,0.95)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    // reflexo que gira em volta da bolha
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, t * 3, t * 3 + 0.7); ctx.stroke();
    ctx.lineWidth = 1;
  }

  /** Efeitos no carro do jogador: bolha do escudo e ondas da buzina */
  function drawPlayerFX(ctx, x, y, w, h) {
    if (game.shield > 0) drawShieldBubble(ctx, x, y, w, h, game.shield);
    // (o TURBO de item usa os mesmos efeitos do nitro: pneus em chamas, rastro de fogo e câmera recuando)
    if (game.hornFx > 0) {
      const k = 1 - game.hornFx / 0.5;
      const cx = x + w / 2, cy = y + h / 2;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const kk = Math.min(1, k + i * 0.18);
        ctx.strokeStyle = `rgba(255,210,58,${Math.max(0, 1 - kk)})`;
        const r = 26 + kk * 80;
        // ondas sonoras ")))" para os dois lados
        ctx.beginPath(); ctx.arc(cx, cy, r, -0.6, 0.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
  }

  /** Mancha de óleo deitada no asfalto, com reflexo "arco-íris" */
  function drawOilFlat(o, seg, segPointFn, polyFn) {
    if (seg.clip < H && seg.p1.screen.y > seg.clip + 1) return;                             // escondida atrás de um morro
    const segs = game.track.segments, N = segs.length;
    const fz = U.percentRemaining(o.z, SEG_LEN);
    const grow = Math.min(1, o.age / 0.4) * Math.min(o.size || 1, 1.15);      // a mancha se espalha ao cair
    /* A mancha cobre vários segmentos: cada ponto usa a projeção do segmento onde realmente está
     * (antes tudo era extrapolado a partir de um só segmento, e perto da câmera o desenho "explodia").
     * Pontos atrás da câmera são presos no primeiro segmento visível: a mancha sai por baixo da tela. */
    const pt = (x, along) => {
      let nn = Math.floor(along), f = along - nn;
      for (let k = 0; k < 8; k++) {
        const s = segs[((seg.index + nn) % N + N) % N];
        if (s.p1.camera.z > CAM_DEPTH * 1.5) {
          const p = segPointFn(s.p1.screen, s.p2.screen, x, f);
          return [p[0], Math.min(p[1], H + 2)];
        }
        nn++; f = 0;
      }
      return null;
    };
    /* Mancha fosca e irregular, como óleo velho no asfalto: vários "lóbulos" com borda
     * serrilhada, miolo mais escuro, pontinhos de areia e gotas espalhadas em volta. */
    const rnd = mulberry32(Math.floor(o.z) * 7 + Math.floor((o.x + 2) * 1000));
    const blob = (cx, ca, rx, ra, color, rough = 0.22) => {
      const s1 = rnd() * 6, s2 = rnd() * 6, pts = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const wob = 1 + rough * Math.sin(a * 5 + s1) * 0.6 + rough * Math.sin(a * 11 + s2) * 0.4;
        const p = pt(o.x + (cx + Math.cos(a) * rx * wob) * grow, fz + (ca + Math.sin(a) * ra * wob) * grow);
        if (!p) return;                                                        // fora da tela: não desenha
        pts.push(p);
      }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts) ctx.lineTo(p[0], p[1]);
      ctx.closePath(); ctx.fill();
    };
    // formato desta mancha (sorteado uma vez por mancha, sempre igual)
    const lobes = [[0, 0, 0.2, 0.95], [0.13, 0.55, 0.15, 0.7], [-0.15, -0.25, 0.14, 0.75], [0.06, -0.7, 0.13, 0.55], [-0.08, 0.7, 0.11, 0.5]]
      .map(([x, a, rx, ra]) => [x + (rnd() - 0.5) * 0.05, a + (rnd() - 0.5) * 0.3, rx * (0.85 + rnd() * 0.3), ra * (0.85 + rnd() * 0.3)]);
    const drops = Array.from({ length: 6 }, () => {
      const ang = rnd() * Math.PI * 2, d = 0.27 + rnd() * 0.12;
      return [Math.cos(ang) * d, Math.sin(ang) * d * 5, 0.025 + rnd() * 0.03, 0.12 + rnd() * 0.15];
    });
    const specks = Array.from({ length: 7 }, () => [(rnd() - 0.5) * 0.3, (rnd() - 0.5) * 1.6, rnd() < 0.5 ? '#5a5a5e' : '#7a6a5a']);
    for (const [x, a, rx, ra] of lobes) blob(x, a, rx + 0.02, ra + 0.12, '#2a2a2e', 0.3);       // borda molhada mais clara
    for (const d of drops) blob(d[0], d[1], d[2], d[3], '#1c1c20', 0.35);                       // gotinhas em volta
    for (const [x, a, rx, ra] of lobes) blob(x, a, rx, ra, '#141416', 0.26);                    // corpo da mancha
    for (const [x, a, rx, ra] of lobes.slice(0, 3)) blob(x, a, rx * 0.55, ra * 0.55, '#0c0c0e', 0.2); // miolo encharcado
    for (const [x, a, c] of specks) blob(x, a, 0.012, 0.06, c, 0);                              // grãos de areia
  }

  return { DEFS, hitCar, reset, usePlayer, playerUpdate, aiUpdate, aiFactor, updateProjectiles, worldObjects, boxImg, drawHUD, drawPlayerFX, drawShieldBubble, drawOilFlat, sprites, BOX_W };
})();
