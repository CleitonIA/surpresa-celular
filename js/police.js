'use strict';
/* ============================================================
 * BLITZ DO MATT (evento especial aleatório)
 *
 *  - Em algumas corridas (sorteio), no meio da prova, jipes militares
 *    camuflados com giroflex começam a perseguir o Murilo.
 *  - Um medidor de PERIGO enche quando um jipe fica colado atrás.
 *    Encheu = pego na blitz. Escudo protege; óleo faz o jipe rodar.
 *  - Escapa resistindo até o fim da perseguição ou abrindo distância.
 *  - Hambúrgueres ficam espalhados pela pista (2 por volta); pegue um
 *    e guarde no "bolso" (LANCHE no HUD).
 *  - Pego: diálogo com o MATT e escolha do suborno:
 *      hambúrguer -> liberado de vez nesta corrida
 *      dinheiro / beijo -> preso: animação, multa e reiniciar a corrida
 * ============================================================ */

const Police = (() => {
  const CHANCE = 0.5;           // chance de blitz em cada corrida
  const MAX_GAP = 2;            // garantia: depois de 2 corridas sem blitz, a próxima tem com certeza
  let sinceLast = 0;            // corridas seguidas sem blitz
  const CHASE_TIME = 32;        // segundos de perseguição até eles desistirem
  const CATCH_TIME = 2.2;       // segundos colado atrás (na mesma faixa) para ser pego
  const JEEP_W = 640;           // largura do jipe no mundo
  const BURGER_RESPAWN = 45;    // segundos para o hambúrguer reaparecer

  let SPR = null;
  const spr = () => SPR || (SPR = { jeep: [Sprites.jeep(0), Sprites.jeep(1)], burger: Sprites.burger() });
  const L = () => game.track.length;
  const pz = () => (game.position + PLAYER_Z) % L();
  const now = () => (game.race ? game.race.time : 0);

  /* ---------- Início de cada corrida ---------- */
  function setupRace() {
    spr();
    stopAll();
    const r = game.race, total = r.laps * L();
    const s = currentSave();
    const firstEver = game.track.id === STAGES[0].tracks[0] && !isWon(s, game.track.id);   // a 1ª corrida do jogo nunca tem blitz
    const isFinal = game.track.id === STAGES.find((s) => s.key === 'boss').tracks[2] || game.track.id === 's1';                 // nem a Grande Final
    const eligible = !firstEver && !isFinal;
    const planned = eligible && (Math.random() < CHANCE || sinceLast >= MAX_GAP);
    if (eligible) sinceLast = planned ? 0 : sinceLast + 1;
    r.blitz = {
      planned,
      triggerAt: total * (0.3 + Math.random() * 0.3),
      active: false, done: false, timer: 0, danger: 0, farTimer: 0,
    };
    game.police = [];
    game.burger = 0;
    // hambúrguer: só 1 por volta, de preferência no meio de uma curva (mais arriscado)
    const segs = game.track.segments, N = segs.length;
    const curvy = [];
    for (let i = 80; i < N - 40; i++) if (Math.abs(segs[i].curve) >= 2.5) curvy.push(i);
    const idx = curvy.length ? pick(Math.random, curvy) : Math.floor((0.3 + Math.random() * 0.4) * N);
    game.burgers = [{
      z: idx * SEG_LEN + SEG_LEN / 2,
      x: 0, phase: Math.random() * 6,
      taken: -99,
    }];
  }

  /** O hambúrguer fica deslizando de um lado para o outro da pista */
  const burgerX = (bg) => Math.sin(now() * 1.6 + bg.phase) * 0.62;

  /** Desliga tudo (sirene, jipes) ao sair da corrida */
  function stopAll() {
    game.police = [];
    AudioFX.sirenStop();
    A.active = false;
  }

  /* ---------- Atualização durante a corrida ---------- */
  function update(dt) {
    const r = game.race;
    if (!r || !r.blitz) return;
    const b = r.blitz, p = pz();

    // Pegar hambúrguer
    for (const bg of game.burgers) {
      if (now() - bg.taken < BURGER_RESPAWN) continue;
      if (Math.abs(wrapDelta(bg.z - p, L())) < 160 && U.overlap(game.playerX, PLAYER_W * 0.6, burgerX(bg), 0.12)) {
        bg.taken = now();
        if (game.burger < 1) {
          game.burger = 1;
          popup('HAMBURGUER! GUARDE PRO MATT', '#ffb347');
          AudioFX.pickup();
        } else popup('JA TEM UM LANCHE NO BOLSO', '#ffb347');
      }
    }

    const claraOn = game.clara && (game.clara.active || game.clara.starting);   // não começa no meio da Clara
    if (b.planned && !b.active && !b.done && !claraOn && r.dist >= b.triggerAt) startChase();
    if (!b.active) { updateLeaving(dt); return; }
    b.timer += dt;

    let close = false, nearest = Infinity;
    for (const j of game.police) {
      const seg = findSegment(j.z);
      const dz = wrapDelta(p - j.z, L());               // > 0: Murilo à frente do jipe
      nearest = Math.min(nearest, dz);
      // velocidade: rápido nas retas, pesado nas curvas
      let target = Math.min(MAX_SPEED * 1.05, game.stats.topSpeed * 1.1);
      const ac = Math.abs(seg.curve);
      if (ac > 0.1) target = Math.min(target, MAX_SPEED * 0.92 / (ac * CENTRIFUGAL));
      if (dz > 5000) target *= 1.12;                    // muito longe: acelera para alcançar
      // perto: aproxima até ficar ~300 atrás do Murilo e pressiona (sem ultrapassar)
      if (dz > -500 && dz < 2000) target = Math.min(target, Math.max(MAX_SPEED * 0.1, game.speed + (dz - 200) * 1.5));
      if (dz <= -500) target = Math.min(target, game.speed * 0.6);   // passou à frente: freia e volta para trás
      if (seg.dirt) target *= DIRT_FACTOR;
      if (j.spin > 0) { j.spin -= dt; target *= 0.3; }
      if (j.speed < target) j.speed = Math.min(target, j.speed + MAX_SPEED / 3.5 * dt);
      else j.speed = Math.max(target, j.speed + DECEL * 2 * dt);
      // direção: persegue a faixa do Murilo
      const tx = U.limit(game.playerX + (dz < 1500 ? 0 : j.offs), -1.1, 1.1);
      j.x += U.limit(tx - j.x, -1, 1) * 1.05 * dt;       // muda de faixa quase tão rápido quanto o Murilo
      j.z = U.increase(j.z, j.speed * dt, L());

      // óleo do jogador faz o jipe rodar
      for (const h of game.hazards) {
        if (!h.dead && Math.abs(wrapDelta(h.z - j.z, L())) < 170 && U.overlap(j.x, PLAYER_W * 1.2, h.x, 0.4)) {
          h.dead = true; j.spin = 1.1; j.speed *= 0.5; AudioFX.spin();
          popup('O JIPE DO MATT RODOU NO OLEO!', '#3fd16b');
        }
      }
      // buzinaço empurra os jipes próximos
      if (game.hornFx > 0.45 && Math.abs(dz) < 900 && Math.abs(j.x - game.playerX) < 0.9 && j.spin <= 0) {
        j.spin = 0.6; j.speed *= 0.75; j.x += j.x >= game.playerX ? 0.4 : -0.4;
      }
      // encostou no Murilo
      if (Math.abs(dz) < CAR_LEN && U.overlap(game.playerX, PLAYER_W, j.x, PLAYER_W * 1.1) && (j.bumpCd || 0) <= 0) {
        j.bumpCd = 0.5;
        if (game.shield > 0) { j.spin = 0.8; j.speed *= 0.6; AudioFX.shieldBlock(); }
        else { game.speed *= 0.85; game.shake = 0.15; AudioFX.carHit(); }
      }
      if (j.bumpCd > 0) j.bumpCd -= dt;
      // perigo: jipe colado atrás, na mesma faixa
      if (j.spin <= 0 && dz > -150 && dz < 1100 && Math.abs(j.x - game.playerX) < 0.68) close = true;
    }

    if (close && game.shield <= 0) b.danger += dt / CATCH_TIME;
    else b.danger = Math.max(0, b.danger - dt * 0.3);
    if (b.danger >= 1) { caught(); return; }

    if (nearest > 9000) b.farTimer += dt; else b.farTimer = 0;
    if (b.timer >= CHASE_TIME || b.farTimer > 4) escape();
  }

  function startChase() {
    const b = game.race.blitz, p = pz();
    b.active = true; b.timer = 0; b.danger = 0;
    game.police = [-1, 1, 0].map((side, i) => ({
      z: U.increase(p, -(1200 + i * 500), L()), x: side * 0.5, offs: side * 0.4,
      speed: game.speed * 0.95, spin: 0, leaving: false,
    }));
    popup('BLITZ! FUJA DO MATT!', '#ff4040');
    game.shake = 0.2;
    AudioFX.sirenStart();
  }

  function escape() {
    const b = game.race.blitz;
    b.active = false; b.done = true;
    for (const j of game.police) { j.leaving = true; j.leaveT = 0; }
    AudioFX.sirenStop();
    const bonus = 500 * (game.sel.si + 1);
    const s = currentSave(); s.money += bonus; writeSave(s);
    popup('ESCAPOU DA BLITZ! +' + fmtMoney(bonus), '#3fd16b');
    AudioFX.pass();
    Achievements.event('escape');
  }

  /** Jipes desistindo: ficam para trás e somem */
  function updateLeaving(dt) {
    if (!game.police.length) return;
    for (const j of game.police) {
      j.leaveT = (j.leaveT || 0) + dt;
      j.speed = Math.max(0, j.speed + DECEL * 2 * dt);
      j.z = U.increase(j.z, j.speed * dt, L());
    }
    game.police = game.police.filter((j) => j.leaveT < 6 && wrapDelta(pz() - j.z, L()) < 5000);
  }

  /* ---------- Pego na blitz: diálogo e suborno ---------- */
  function caught() {
    const b = game.race.blitz;
    b.active = false;
    game.state = 'busted';
    game.speed = 0;
    game.nitro.active = 0;
    document.body.classList.remove('racing');
    AudioFX.sirenStop();
    AudioFX.crash();
    playDialogue(BLITZ_STORY.stop, openBribe);
  }

  function openBribe() {
    const has = game.burger > 0;
    const bb = document.getElementById('bribe-burger');
    bb.disabled = !has;
    bb.textContent = has ? '🍔 OFERECER HAMBÚRGUER' : '🍔 HAMBÚRGUER (VOCÊ NÃO TEM)';
    document.getElementById('bribe-hint').textContent = has
      ? 'VOCÊ TEM UM HAMBÚRGUER NO BOLSO...'
      : 'DICA: PEGUE UM HAMBÚRGUER NA PISTA DA PRÓXIMA VEZ!';
    showScreen('bribe');
    const first = document.querySelector('#scr-bribe button:not(:disabled)');
    if (first) first.focus({ preventScroll: true });
  }

  function choose(kind) {
    if (kind === 'burger') {
      if (game.burger < 1) return;
      game.burger = 0;
      playDialogue(BLITZ_STORY.burger, release);
    } else {
      playDialogue(pick(Math.random, BLITZ_STORY[kind]), startArrest);
    }
  }

  /** Hambúrguer aceito: o Matt libera de vez nesta corrida */
  function release() {
    const r = game.race;
    r.blitz.done = true;
    game.police = [];
    game.state = 'race';
    game.shield = Math.max(game.shield, 1.5);   // pequeno respiro para voltar a acelerar
    showScreen(null);
    document.body.classList.add('racing');
    AudioFX.playMusic('race');
    AudioFX.nom();
    popup('O MATT TE LIBEROU! NHAC!', '#3fd16b');
    Achievements.event('burger');
  }

  /* ---------- Animação da prisão ---------- */
  const A = { active: false, t: 0, fine: 0, figs: null, flags: {} };
  const figSet = (cfg) => ({
    idle: Sprites.figure(cfg, 'idle'), up: Sprites.figure(cfg, 'up'), give: Sprites.figure(cfg, 'give'),
    walk: [Sprites.figure(cfg, 'walk', 0), Sprites.figure(cfg, 'walk', 1)],
    cuffed: Sprites.figure(cfg, 'cuffed'),
    cuffedwalk: [Sprites.figure(cfg, 'cuffedwalk', 0), Sprites.figure(cfg, 'cuffedwalk', 1)],
  });

  function startArrest() {
    const si = game.sel.si;
    const fine = 1000 + 1000 * si;
    const s = currentSave();
    if (!s.infiniteMoney) s.money = Math.max(0, s.money - fine);
    writeSave(s);
    Achievements.event('jailed');
    if (!A.figs) A.figs = { matt: figSet(NPCS.matt.portrait), murilo: figSet(PLAYER_INFO.portrait) };
    A.fine = fine; A.t = 0; A.active = true; A.flags = {};
    game.state = 'arrest';
    showScreen(null);
    AudioFX.playMusic(null);
    AudioFX.sirenStart();
  }

  function arrestUpdate(dt) {
    if (!A.active) return;
    A.t += dt;
    const once = (k, fn) => { if (!A.flags[k]) { A.flags[k] = true; fn(); } };
    if (A.t > 2.6) once('click', () => AudioFX.cuffs());
    if (A.t > 3.9) once('stamp', () => { AudioFX.stamp(); game.shake = 0.3; });
    if (A.t > 7.2) endArrest();
  }

  function skipArrest() {
    if (A.t < 6.2) A.t = 6.2; else endArrest();
  }

  function endArrest() {
    if (!A.active) return;
    A.active = false;
    AudioFX.sirenStop();
    game.state = 'busted';
    const s = currentSave();
    document.getElementById('busted-msg').innerHTML =
      '<p class="res-head lose">O Matt te levou para a delegacia e a corrida vai recomeçar.</p>' +
      '<div class="chips">' +
      chip('MULTA', '− ' + fmtMoney(A.fine), 'bad', s.infiniteMoney ? 'DINHEIRO INFINITO' : '') +
      chip('SEU SALDO', moneyLabel(s)) +
      '</div>' +
      '<div class="res-box tip"><span class="res-ico">🍔</span><div><b>DICA:</b> pegue um hambúrguer na pista e guarde no bolso.' +
      '<small>Se o Matt te parar, ofereça o lanche e ele te libera sem multa.</small></div></div>';
    showScreen('busted');
    AudioFX.defeat();
  }

  function drawFig(g, set, x, pose, face, feet, S, t) {
    const anim = Array.isArray(set[pose]);
    const im = anim ? set[pose][Math.floor(t * 6) % 2] : set[pose];
    const w = im.width * S, h = im.height * S, y = feet - h;
    g.save();
    if (face < 0) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(im, -w / 2, y, w, h); }
    else g.drawImage(im, Math.round(x - w / 2), y, w, h);
    g.restore();
  }

  function drawArrest(g) {
    if (!A.active) return;
    const t = A.t, FEET = 226, S = 2;
    const lerp = (a, b, p) => a + (b - a) * U.limit(p, 0, 1);
    const blink = Math.floor(t * 6) % 2;
    g.fillStyle = 'rgba(0,0,12,0.6)'; g.fillRect(0, 0, W, H);
    g.fillStyle = blink ? 'rgba(255,40,40,0.18)' : 'rgba(40,90,255,0.18)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#26262e'; g.fillRect(0, FEET - 8, W, H - FEET + 8);
    // jipe do Matt (esquerda) e carro do Murilo (direita)
    const jimg = spr().jeep[blink], js = 2.2;
    g.drawImage(jimg, 8, FEET - jimg.height * js + 6, jimg.width * js, jimg.height * js);
    const car = CARS.murilo[1][0];
    g.drawImage(car, 222, FEET - 46, 80, 48);

    // Matt: sai do jipe, algema o Murilo e leva ele embora
    let mx, mPose, mFace = 1;
    if (t < 0.6) { mx = 96; mPose = 'idle'; }
    else if (t < 2.4) { mx = lerp(96, 176, (t - 0.6) / 1.8); mPose = 'walk'; }
    else if (t < 3.4) { mx = 176; mPose = 'give'; }
    else { mx = lerp(176, 60, (t - 3.4) / 2.4); mPose = t < 5.8 ? 'walk' : 'idle'; mFace = -1; }
    // Murilo: mãos para cima; depois algemado (algemas nos pulsos), vai junto
    let ux, uPose = t < 2.6 ? 'up' : 'cuffed', uFace = 1;
    if (t < 3.6) ux = 208;
    else { ux = lerp(208, 104, (t - 3.6) / 2.4); uPose = t < 6 ? 'cuffedwalk' : 'cuffed'; uFace = -1; }
    drawFig(g, A.figs.murilo, ux, uPose, uFace, FEET, S, t);
    drawFig(g, A.figs.matt, mx, mPose, mFace, FEET, S, t);
    // brilho das algemas fechando
    if (t > 2.6 && t < 3.3) {
      const hy = FEET - 76 + (17 + 8.5) * S;               // altura dos pulsos no boneco
      g.fillStyle = '#ffffff';
      g.fillRect(ux - 1, hy - 8, 2, 4); g.fillRect(ux - 7, hy - 2, 4, 2); g.fillRect(ux + 4, hy - 2, 4, 2);
      PixelFont.draw(g, 'CLICK!', ux, FEET - 92, { align: 'center', color: '#ffffff', size: 2 });
    }
    // carimbo PRESO! e a multa
    if (t > 3.9) {
      const k = Math.min(1, (t - 3.9) / 0.15);
      const sz = Math.round(9 - 3 * k);
      PixelFont.draw(g, 'PRESO!', W / 2, 30, { align: 'center', size: sz, color: '#ff3030', shadowColor: '#ffffff' });
    }
    if (t > 4.6) {
      PixelFont.draw(g, 'MULTA DE ' + fmtMoney(A.fine).replace('$ ', ''), W / 2, 76, { align: 'center', size: 2, color: '#ffd23a' });
      PixelFont.draw(g, 'O MATT TE LEVOU PRA DELEGACIA', W / 2, 96, { align: 'center', color: '#ffffff' });
    }
    PixelFont.draw(g, U.hint('ENTER / CLIQUE: CONTINUAR'), W - 4, H - 8, { align: 'right', color: '#777', shadow: false });
  }

  /* ---------- Desenho no mundo e HUD ---------- */
  function worldObjects(N) {
    const map = new Map();
    const add = (z, o) => { const i = Math.floor(z / SEG_LEN) % N; if (!map.has(i)) map.set(i, []); map.get(i).push(o); };
    if (!game.race || !game.burgers) return map;
    const tm = now();
    for (const bg of game.burgers) {
      if (tm - bg.taken < BURGER_RESPAWN) continue;
      add(bg.z, { z: bg.z, x: burgerX(bg), img: spr().burger, worldW: 300, shadow: true, bob: true });
    }
    const blink = Math.floor(performance.now() / 160) % 2;
    for (const j of game.police) {
      const wob = j.spin > 0 ? Math.sin(j.spin * 30) * 0.12 : 0;
      add(j.z, { z: j.z, x: j.x + wob, img: spr().jeep[blink], worldW: JEEP_W, siren: !j.leaving, blink });
    }
    return map;
  }

  function drawHUD(ctx) {
    const F = PixelFont;
    // Bolso do lanche (ao lado do item)
    const x = W - 64, y = 24, s = 22;
    ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, s + 2, s + 2);
    ctx.fillStyle = game.burger ? '#ffb347' : '#3a3050'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#140c20'; ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
    if (game.burger) ctx.drawImage(spr().burger, x + 2, y + 3);
    F.draw(ctx, 'LANCHE', x + s / 2, y + s + 3, { align: 'center', color: game.burger ? '#ffb347' : '#666', shadow: false });

    const b = game.race && game.race.blitz;
    if (!b || !b.active) return;
    // bordas piscando vermelho/azul
    const blink = Math.floor(performance.now() / 200) % 2;
    ctx.fillStyle = blink ? 'rgba(255,40,40,0.35)' : 'rgba(40,90,255,0.35)';
    ctx.fillRect(0, 21, 6, H - 21); ctx.fillRect(W - 6, 21, 6, H - 21);
    // faixa BLITZ + medidor de perigo
    const bx = W / 2 - 50, by = 24;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx, by, 100, 22);
    F.draw(ctx, 'BLITZ! FUJA!', W / 2, by + 2, { align: 'center', color: blink ? '#ff4040' : '#5a8aff' });
    ctx.fillStyle = '#222'; ctx.fillRect(bx + 4, by + 10, 92, 5);
    const d = U.limit(b.danger, 0, 1);
    ctx.fillStyle = d > 0.7 ? '#ff3030' : d > 0.35 ? '#ffb000' : '#3fd16b';
    ctx.fillRect(bx + 4, by + 10, Math.round(92 * d), 5);
    F.draw(ctx, 'PERIGO', bx + 4, by + 16, { color: '#aaa', shadow: false });
    F.draw(ctx, Math.max(0, Math.ceil(CHASE_TIME - b.timer)) + 'S', bx + 96, by + 16, { align: 'right', color: '#fff', shadow: false });
  }

  return {
    setupRace, update, stopAll, choose, arrestUpdate, skipArrest, drawArrest, worldObjects, drawHUD,
    sprites: spr, isArresting: () => A.active,
  };
})();
