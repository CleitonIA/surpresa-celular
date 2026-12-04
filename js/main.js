'use strict';
/* ============================================================
 * MURILO: A JORNADA PELO CHEVETTE — ETAPA 3
 * Loop principal, física, IA, nitro, classificação,
 * renderização, HUD, campeonato, diálogos e menus.
 * ============================================================ */

/* ---------- Física ---------- */
const STEP = 1 / 60;
const MAX_SPEED = SEG_LEN / STEP;       // velocidade máxima absoluta do motor
const BRAKE = -MAX_SPEED;
const DECEL = -MAX_SPEED / 5;
const OFFROAD_DECEL = -MAX_SPEED / 2;
const OFFROAD_LIMIT = MAX_SPEED / 4;
const CENTRIFUGAL = 0.3;
const PLAYER_WORLD_W = 500;
const PLAYER_W = PLAYER_WORLD_W / ROAD_W; // largura do carro em unidades de pista
const CAR_LEN = 330;                    // "comprimento" do carro para colisão
const NITRO_DUR = 2.5;                  // segundos de cada carga de nitro (IA)
const NITRO_BOOST = 1.28;               // multiplicador de velocidade máxima
const DIRT_FACTOR = 0.86;               // perda de velocidade máxima na terra

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

/* ---------- Estado ---------- */
const game = {
  state: 'menu',            // menu | countdown | race | paused | finished
  prevState: null,
  track: null,
  sel: null,                // { si: etapa, ri: corrida }
  position: 0, playerX: 0, speed: 0,
  steer: 0, braking: false,
  skyOffset: [0, 0, 0],
  race: null,
  cars: [],                 // adversários + tráfego
  shake: 0, crashCooldown: 0, flash: 0,
  particles: [],
  popups: [],               // textos flutuantes (ultrapassagens etc.)
  nitro: { charges: 0, active: 0 },
  // Atributos do carro do Murilo (vêm das melhorias compradas na oficina)
  stats: statsFor(null),
  garageReturn: null,
};
const keys = { up: false, down: false, left: false, right: false };
let settings = Object.assign({ audio: true, music: true, touch: 'auto' }, Store.get(CONFIG.SETTINGS_KEY) || {});
const CARS = {};
const PORTRAITS = {};

/* ============================================================
 * Inicialização
 * ============================================================ */
function init() {
  initThemes();
  initScenery();
  refreshPlayerCar();   // carro do Murilo com a personalização salva
  Admin.init();         // console ADM (senha) nas opções
  // Retrato ilustrado (PNG) quando existir; senão, o desenhado pelo código
  PORTRAITS.murilo = PLAYER_INFO.image || Sprites.portrait(PLAYER_INFO.portrait).toDataURL();
  Object.keys(NPCS).forEach((k) => (PORTRAITS[k] = NPCS[k].image || Sprites.portrait(NPCS[k].portrait).toDataURL()));
  document.getElementById('bribe-murilo').src = PORTRAITS.murilo;
  document.getElementById('bribe-matt').src = PORTRAITS.matt;
  document.getElementById('busted-matt').src = PORTRAITS.matt;
  Object.keys(RIVALS).forEach((k) => {
    CARS[k] = Sprites.carSet(RIVALS[k].color, RIVALS[k].style, RIVALS[k].carOpt || {});
    PORTRAITS[k] = RIVALS[k].image || Sprites.portrait(RIVALS[k].portrait).toDataURL();
  });
  FILLERS.forEach((f, i) => (CARS['filler' + i] = Sprites.carSet(f.color, f.style)));
  TRAFFIC.forEach((t, i) => (CARS['traffic' + i] = Sprites.carSet(t.color, t.style)));
  document.getElementById('pre-p1').src = PORTRAITS.murilo;
  paintPortrait(document.getElementById('pre-p1'), 'murilo');
  paintPortrait(document.getElementById('busted-matt'), 'matt');
  document.querySelectorAll('.boss-name').forEach((e) => (e.textContent = CONFIG.BOSS_NAME.toUpperCase()));
  AudioFX.setEnabled(settings.audio);
  AudioFX.setMusic(settings.music);
  applySettingsUI();
  bindInput();
  // Animação de entrada; ao terminar (ou ao apertar qualquer tecla) vai para o menu
  setTrack('c1');
  game.state = 'intro';
  showScreen(null);
  Intro.start(() => { goMenu(); game.flash = 0.12; });
  requestAnimationFrame(frame);
}

/* ---------- Cor de fundo de cada personagem nos retratos ----------
 * Murilo vermelho, Chara verde, DG roxo, Angolano laranja, Francisco dourado, Matt verde-militar */
const PORTRAIT_BG = {
  murilo: '#d0362a', chara: '#2e9e4f', dg: '#7a3cc8', angolano: '#e8861c', boss: '#c89a1a', matt: '#5a6a2a', alek: '#2a8a9a',
  kazumi: '#a8282a', aoi: '#2a6ad0', tanuka: '#7a4a1e', clara: '#1e8a90',
};
function portraitStyle(key) {
  const c = PORTRAIT_BG[key] || '#3a5cf0';
  return {
    background: `radial-gradient(circle at 50% 35%, ${Sprites.shade(c, 0.35)} 0%, ${c} 55%, ${Sprites.shade(c, -0.45)} 100%)`,
    borderColor: Sprites.shade(c, 0.55),
  };
}
/** Aplica o fundo colorido do personagem num <img> de retrato */
function paintPortrait(el, key) { if (el) Object.assign(el.style, portraitStyle(key)); }
/** Mesmo estilo em forma de texto, para usar dentro de HTML gerado */
const portraitCss = (key) => { const s = portraitStyle(key); return `background:${s.background};border-color:${s.borderColor}`; };

/** Troca a pista exibida (também usada no fundo dos menus) */
function setTrack(id) {
  game.track = getTrack(id);
  game.position = 0;
  game.playerX = 0;
  game.skyOffset = [0, 0, 0];
  game.air = null; game.crossers = []; game.camBack = 0; game.fireStrands = [];
}

/* ============================================================
 * Salvamento (localStorage)
 * ============================================================ */
function newSave() {
  return {
    v: 2, created: Date.now(), wins: {}, seen: {}, bestTimes: {},
    money: 0, upgrades: { engine: 0, accel: 0, nitro: 0 }, finished: false,
    car: Object.assign({}, DEFAULT_CAR),
  };
}
function loadSave() {
  const s = Store.get(CONFIG.SAVE_KEY);
  if (!s || s.v !== 2) return null;
  // Saves antigos (Etapa 3) não tinham oficina
  if (typeof s.money !== 'number') s.money = 0;
  if (!s.upgrades) s.upgrades = { engine: 0, accel: 0, nitro: 0 };
  s.car = Object.assign({}, DEFAULT_CAR, s.car || {});
  return s;
}

/** Saldo para exibir ("∞" com a opção DINHEIRO INFINITO) */
const moneyLabel = (s) => (s.infiniteMoney ? '∞ INFINITO' : fmtMoney(s.money));
/** Consegue pagar? (sempre, com dinheiro infinito) */
const canAfford = (s, cost) => !!s.infiniteMoney || s.money >= cost;

/** Personalização atual do carro do Murilo */
function playerCar() {
  const s = loadSave();
  const car = Object.assign({}, DEFAULT_CAR, (s && s.car) || {});
  // itens que ainda estão bloqueados voltam ao padrão (ex.: depois de desligar "liberar tudo")
  for (const o of CUSTOM_OPTIONS) {
    const v = o.values.find((x) => x.id === car[o.key]);
    if (!v || !partUnlocked(s, v)) car[o.key] = o.values[0].id;
  }
  return car;
}
/** Recria os sprites do carro do Murilo (depois de personalizar ou carregar) */
function refreshPlayerCar() {
  const car = playerCar();
  CARS.murilo = buildPlayerCarSprites(car);
  neonColor = car.neon !== 'none' ? customValue(car, 'neon').c : null;
  window.playerFire = customValue(car, 'fire');          // cor do fogo do nitro
}
function writeSave(s) { Store.set(CONFIG.SAVE_KEY, s); }
function currentSave() { return loadSave() || newSave(); }

const isWon = (s, id) => !!s.wins[id];
const stageCleared = (s, si) => STAGES[si].tracks.every((id) => isWon(s, id));
// s.unlockAll: opção "LIBERAR TODAS AS FASES" (em OPÇÕES) para ver todo o conteúdo
const stageUnlocked = (s, si) => (STAGES[si].secret ? !!(s.secretUnlocked || s.unlockAll) : (!!s.unlockAll || si === 0 || stageCleared(s, si - 1)));
const raceUnlocked = (s, si, ri) => !!s.unlockAll || (stageUnlocked(s, si) && (ri === 0 || isWon(s, STAGES[si].tracks[ri - 1])));

/* ============================================================
 * Corrida
 * ============================================================ */

/** Posição na pista (z) a partir da distância de corrida (0 = linha de chegada) */
function zOf(d) {
  const L = game.track.length;
  return (((PLAYER_Z + d) % L) + L) % L;
}

/* Personalidade de cada rival (deixa cada etapa com um jeito diferente de correr):
 *  block   - chance de fechar a porta quando você tenta passar
 *  corner  - quanto contorna as curvas mais rápido que o normal
 *  nitro   - vontade de usar o nitro */
const PERSONAS = {
  chara:    { block: 0.65, corner: 1.02, nitro: 1.2 },   // provocador: fecha bastante
  dg:       { block: 0.40, corner: 1.03, nitro: 1.9 },   // rei do nitro nas retas
  angolano: { block: 0.50, corner: 1.06, nitro: 1.2 },   // mestre das curvas
  boss:     { block: 0.85, corner: 1.03, nitro: 1.5 },   // completo e marrento
  alek:     { block: 0.95, corner: 1.12, nitro: 2.4 },   // chefe secreto: o carrinho de mão faz curva como ninguém
};
/** Velocidade que o jogo "espera" do seu carro em cada etapa (para comparar com as suas melhorias) */
const EXPECTED_TOP = [0.80, 0.83, 0.86, 0.89, 0.91];

/** Acessórios sorteados para os carros adversários (cada corrida sai diferente) */
function randomCarOpt(rng) {
  const o = {};
  if (rng() < 0.4) o.spoiler = rng() < 0.5 ? 'small' : 'big';
  if (rng() < 0.35) { o.stripe = rng() < 0.5 ? 'center' : 'double'; o.stripeColor = pick(rng, STRIPE_COLORS).c; }
  if (rng() < 0.2) o.roof = 'rack';
  if (rng() < 0.25) o.antenna = pick(rng, ['flag', 'br', 'ao', 'pt', 'chk', 'pirate', 'pride', 'trans', 'bi', 'lesbian']);
  if (rng() < 0.3) o.decal = pick(rng, ['num', 'star', 'bolt', 'skull', 'heart', 'br', 'prideheart', 'pride', 'trans', 'bi']);
  if (rng() < 0.3) o.exhaust = 'sport';
  return o;
}

function createField(def, rivalKey) {
  const rng = mulberry32(Date.now() & 0xffff);
  const cars = [];
  const rv = RIVALS[rivalKey];
  // Dificuldade que acompanha o seu carro: se você melhorou mais do que o esperado para a etapa,
  // os adversários também ficam mais rápidos (mas só parte da diferença: evoluir o carro continua valendo a pena)
  // O MELHORAMENTO DO CARRO IMPORTA: os rivais são calibrados para o carro RECOMENDADO da etapa (economy.js).
  //  - abaixo do recomendado: você já é mais lento e eles ainda ganham um extra (até +5% de velocidade)
  //  - acima do recomendado: eles acompanham só um pouco, então a melhoria vira vantagem de verdade
  const si = game.sel ? game.sel.si : 0, chk = carCheck(si);
  const base = 0.02 + (chk.recTop - EXPECTED_TOP[si]);              // mesma dificuldade de antes para quem está no recomendado
  const adapt = base + Math.min(0.05, chk.deficit * 0.009) + Math.min(0.03, chk.excess * 0.006);
  const accAdapt = 1 + 0.06 * chk.rec.accel + 0.04 * Math.max(0, chk.rec.accel - chk.up.accel);   // arrancada da etapa (não copia o seu turbo)
  game.carDeficit = chk.deficit;
  cars.push({
    key: rivalKey, name: rv.name, color: rv.color, rival: true,
    top: MAX_SPEED * (def.rivalTop + adapt), accel: MAX_SPEED / rv.accel * accAdapt,
    nitro: (def.rivalNitro || 0) + 1 + (chk.rec.nitro - chk.up.nitro >= 2 ? 1 : 0),   // nitro fraco: o rival ganha uma carga a mais
    persona: PERSONAS[rivalKey] || PERSONAS.boss,
    spr: Sprites.carSet(rv.color, rv.style, Object.assign(rv.style === 'wheelbarrow' ? {} : randomCarOpt(rng), rv.carOpt || {})),   // o carrinho de mão não leva acessórios
  });
  pickFillers(rng).forEach((f, i) => {           // figurantes sorteados: cada corrida tem uma turma diferente
    const [a, b] = def.fillerTop;
    cars.push({
      key: 'filler' + i, name: f.name, color: f.color, rival: false,
      top: MAX_SPEED * (a + rng() * (b - a) + adapt * 0.6), accel: MAX_SPEED / (5.5 + rng() * 2) * accAdapt, nitro: rng() < 0.3 ? 1 : 0,
      persona: { block: 0, corner: 0.97 + rng() * 0.06, nitro: 0.6 },
      spr: Sprites.carSet(f.color, f.style, randomCarOpt(rng)),
    });
  });
  cars.forEach((c, i) => {
    Object.assign(c, {
      dist: GRID[i].d, x: GRID[i].x, lane: GRID[i].x, speed: 0, steer: 0,
      z: 0, nitroActive: 0, finishTime: null, laneTimer: 2 + rng() * 4,
      phase: rng() * 10, hitCooldown: 0, blockTimer: 0,
    });
    c.z = zOf(c.dist);
  });

  // Tráfego: veículos lentos espalhados pela pista, sempre na sua faixa
  const L = game.track.length, nT = def.traffic || 0, lanes = game.track.theme.lanes;
  for (let k = 0; k < nT; k++) {
    const lane = -1 + (2 * Math.floor(rng() * lanes) + 1) / lanes;
    const t = {
      traffic: true, key: 'traffic' + (k % TRAFFIC.length), name: '', color: TRAFFIC[k % TRAFFIC.length].color,
      dist: 2500 + k * (L - 3500) / nT, x: lane, lane, speed: MAX_SPEED * (0.3 + rng() * 0.15),
      steer: 0, z: 0, nitroActive: 0, finishTime: null, hitCooldown: 0,
    };
    t.top = t.speed;
    t.z = zOf(t.dist);
    cars.push(t);
  }
  return cars;
}

function startRace() {
  const t = game.track;
  const stage = STAGES[game.sel.si];
  game.position = U.increase(0, PLAYER_GRID.d, t.length);
  game.cars = createField(t.def, stage.key);
  game.playerX = PLAYER_GRID.x;
  game.speed = 0;
  game.particles = [];
  game.popups = [];
  game.stats = statsFor(currentSave().upgrades);
  // Chevette Dourado (prêmio do Alek): passa um pouco do limite das melhorias
  const model = playerCar().model;
  game.goldCar = model === 'goldchevette';
  if (game.goldCar) { game.stats.topSpeed *= GOLD_CHEVETTE.topBonus; game.stats.accel *= GOLD_CHEVETTE.accelBonus; }
  Achievements.event('race_start', { model });
  game.nitro = { charges: game.stats.nitroCharges, active: 0 };
  Items.reset();
  HudFX.reset();
  World.setupRace();     // bichos da savana, rampa do Tietê
  AudioFX.setRaceSong(t.def.theme);   // tema musical da fase
  AudioFX.playMusic('race');
  game.race = {
    lap: 1, laps: t.laps, time: 0, dist: PLAYER_GRID.d, lapTime: 0, bestLap: null,
    countdown: 3.999, lastCount: 4, goTimer: 0, finishTimer: 0, shown: false,
    position: racers().length + 1, playerFinish: null,
    rivalKey: stage.key, rivalName: RIVALS[stage.key].name,
  };
  Police.setupRace();   // sorteia se esta corrida terá a blitz do Matt (precisa de game.race)
  Clara.setupRace();         // sorteia se a Clara vai aparecer para atrapalhar (nunca junto com a blitz)
  Brides.applyRaceBonus();   // bônus da esposa (recompensa de platina)
  Brides.say('start', true);
  game.state = 'countdown';
  showScreen(null);
  document.body.classList.add('racing');
}

const racers = () => game.cars.filter((c) => !c.traffic);

function onLap() {
  const r = game.race;
  r.bestLap = r.bestLap === null ? r.lapTime : Math.min(r.bestLap, r.lapTime);
  if (r.lap >= r.laps) {
    finishRace();
  } else {
    r.lap++;
    r.lapTime = 0;
    AudioFX.lap();
    if (r.lap === r.laps) Brides.say('lastLap', true);   // esposa avisa a última volta
  }
}

/** Classificação: quem terminou (por tempo) e depois quem está na pista (por distância) */
function standings() {
  const r = game.race;
  const list = racers().map((c) => ({ name: c.name, rival: c.rival, dist: c.dist, time: c.finishTime, car: c }));
  list.push({ name: PLAYER_INFO.name, player: true, dist: r.dist, time: r.playerFinish });
  list.sort((a, b) => {
    if (a.time !== null && b.time !== null) return a.time - b.time;
    if (a.time !== null) return -1;
    if (b.time !== null) return 1;
    return b.dist - a.dist;
  });
  return list;
}

function finishRace() {
  const r = game.race;
  r.playerFinish = r.time;
  game.state = 'finished';
  AudioFX.sirenStop();
  if (r.blitz) r.blitz.active = false;
  r.finishTimer = 0;
  r.position = standings().findIndex((e) => e.player) + 1;
  const rival = racers().find((c) => c.rival);
  r.win = rival.finishTime === null || rival.finishTime > r.time;
  AudioFX.playMusic(null);
  if (r.win) AudioFX.victory(); else AudioFX.defeat();

  // Progresso do campeonato
  const save = currentSave();
  const id = game.track.id, si = game.sel.si;
  r.prevRecord = save.bestTimes[id] || null;
  r.newRecord = !r.prevRecord || r.time < r.prevRecord;
  if (r.newRecord) save.bestTimes[id] = r.time;
  // Prêmio em dinheiro (mesmo perdendo, recebe pela colocação)
  r.prize = prizeFor(si, r.position, r.win && !isWon(save, id));
  const mult = Brides.moneyMult(save);                  // Tanuka: +25% de dinheiro
  if (mult !== 1) { r.prize.base = Math.round(r.prize.base * mult); r.prize.bonus = Math.round(r.prize.bonus * mult); r.prize.total = r.prize.base + r.prize.bonus; }
  save.money += r.prize.total;
  r.unlocks = [];
  if (r.win) {
    const wasCleared = stageCleared(save, si);
    const newWin = !save.wins[id], wasFinished = !!save.finished;
    save.wins[id] = true;
    r.stageClear = !wasCleared && stageCleared(save, si);
    if (r.stageClear && STAGES[si].key === 'boss') save.finished = true;
    // Recompensas de personalização (modelos e acessórios) liberadas agora
    if (!save.unlockAll) {
      if (newWin) r.unlocks.push(...rewardsFor(id));
      if (save.finished && !wasFinished) r.unlocks.push(...rewardsFor('finished'));
    }
  }
  writeSave(save);
  Achievements.event('race_finish', { win: r.win, position: r.position, rivalKey: r.rivalKey });
  Brides.say(r.win ? 'win' : 'lose', true);
}

/** Bloquinho "rótulo em cima, valor grande embaixo" das telas de resultado */
function chip(label, value, cls = '', note = '') {
  return `<div class="chip ${cls}"><small>${label}</small><b>${value}</b>${note ? `<i>${note}</i>` : ''}</div>`;
}
/** Depois de perder com o carro abaixo do recomendado: explica que melhorar o carro ajuda */
function upgradeAdvice(r) {
  if (r.win) return '';
  const chk = carCheck(game.sel.si);
  if (!chk.missing.length) return '';
  return `<div class="res-box warn"><span class="res-ico">🔧</span><div><b>SEU CARRO ESTÁ FRACO PARA ESTA ETAPA.</b>` +
    `<small>Falta: ${chk.missing.join(' · ')}. Melhore na OFICINA para ter chance contra ${r.rivalName}.</small></div></div>`;
}

function showFinishScreen() {
  const r = game.race, L = game.track.length, total = r.laps * L;
  const rows = standings().map((e, i) => {
    let time = e.time, approx = '';
    if (time === null) { // ainda na pista: estimativa
      time = r.time + Math.max(0, total - e.dist) / Math.max(2000, e.car ? e.car.speed : 2000);
      approx = '~';
    }
    const cls = e.player ? 'me' : e.rival ? 'rv' : '';
    return `<span class="${cls}">${i + 1}º</span><span class="${cls}">${e.name}</span><span class="${cls}">${approx}${U.fmtTime(time)}</span>`;
  }).join('');

  document.getElementById('fin-title').textContent = isFinalWin() ? 'CAMPEÃO!' : r.win ? 'VITÓRIA!' : 'DERROTA...';
  // Mensagem principal: quem venceu, em uma frase curta (a provocação do rival vem separada, como fala)
  const msg = r.win
    ? `<p class="res-head win">Você chegou na frente de <b>${r.rivalName}</b> e terminou em <b>${r.position}º lugar</b>!</p>`
    : `<p class="res-head lose"><b>${r.rivalName}</b> chegou na sua frente. Você terminou em <b>${r.position}º lugar</b>.</p>` +
      `<p class="res-quote">${r.rivalName}: “${STORY[r.rivalKey].lose[0][1]}”</p>`;
  const p = r.prize;
  const money = '<div class="chips">' +
    chip('PRÊMIO', '+ ' + fmtMoney(p.base), 'good') +
    (p.bonus ? chip('BÔNUS 1ª VITÓRIA', '+ ' + fmtMoney(p.bonus), 'good') : '') +
    chip('SEU SALDO', moneyLabel(currentSave())) +
    chip('MELHOR VOLTA', U.fmtTime(r.bestLap), r.newRecord ? 'gold' : '', r.newRecord ? 'NOVO RECORDE!' : 'RECORDE ' + U.fmtTime(r.prevRecord)) +
    '</div>';
  const unlock = r.unlocks && r.unlocks.length
    ? `<div class="res-box unlock"><span class="res-ico">🎁</span><div><b>NOVO NA OFICINA:</b> ${r.unlocks.join(' · ')}` +
      '<small>Para usar: OFICINA → PERSONALIZAR</small></div></div>' : '';
  document.getElementById('fin-stats').innerHTML = msg + `<div class="standings">${rows}</div>` + money + unlock + upgradeAdvice(r);
  const next = document.getElementById('btn-next');
  next.hidden = !r.win;
  next.textContent = r.stageClear ? 'CONTINUAR ▶' : 'PRÓXIMA CORRIDA ▶';
  document.getElementById('btn-retry').textContent = r.win ? 'CORRER DE NOVO' : 'TENTAR NOVAMENTE';
  showScreen('finish');
  document.body.classList.remove('racing');
}

/** Depois de uma vitória: próxima corrida ou fim da etapa */
function afterWin() {
  const { si, ri } = game.sel;
  const stage = STAGES[si];
  if (game.race && game.race.stageClear) {
    playDialogue(STORY[stage.key].defeat, () => {
      if (stage.key === 'boss') startCutscene();
      else if (stage.secret) startCeremony();
      else openCampaign('NOVA ETAPA DESBLOQUEADA: ' + RIVALS[STAGES[si + 1].key].name + '!');
    });
  } else if (ri < stage.tracks.length - 1) {
    selectRace(si, ri + 1);
  } else {
    openStage(si);
  }
}

/** Venceu o Alek: cerimônia do pódio + raio transformando o Chevette em dourado */
function startCeremony() {
  showScreen(null);
  document.body.classList.remove('racing');
  game.state = 'ceremony';
  CeremonyScene.start(() => {
    game.state = 'menu';
    game.race = null;
    openCampaign('VOCÊ É O REI DO CARRINHO! CHEVETTE DOURADO E CARRINHO DE MÃO NA OFICINA!');
  });
}

function useNitro() {
  const n = game.nitro;
  if (game.state !== 'race' || n.charges <= 0 || n.active > 0) return;
  n.charges--;
  n.active = game.stats.nitroDur;
  game.flash = 0.12;
  game.shake = Math.max(game.shake || 0, 0.18);       // tranco da ignição
  carFx.burst = 1;                                    // anel de choque + faíscas (drawPlayer)
  AudioFX.nitro();
  Achievements.event('nitro');
  Brides.say('nitro', true);
}

/* ---------- Efeitos de partículas ---------- */
/** Faíscas de batida (com gravidade) */
function spawnSparks(x, y, count = 14) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x, y, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 90, g: 260,
      life: 0.3 + Math.random() * 0.3, color: pick(Math.random, ['#fff6b0', '#ffd23a', '#ff9a1f', '#ffffff']), size: 1,
    });
  }
}
/** Fumaça dos pneus ao frear forte */
function spawnSmoke() {
  for (const side of [-26, 26]) {
    game.particles.push({
      x: W / 2 + side + (Math.random() * 6 - 3), y: H - 6,
      vx: (Math.random() - 0.5) * 30, vy: -15 - Math.random() * 20,
      life: 0.4 + Math.random() * 0.3, color: Math.random() < 0.5 ? '#d8d8d8' : '#a8a8a8', size: 3,
    });
  }
}
/** Texto flutuante no centro da tela */
function popup(text, color) {
  // substitui avisos do mesmo tipo em vez de empilhar
  const kind = text.split(' ')[0];
  game.popups = game.popups.filter((p) => p.text.split(' ')[0] !== kind);
  game.popups.push({ text, color, life: 1.1 });
}

/* ============================================================
 * Atualização (física)
 * ============================================================ */
function findSegment(z) {
  const s = game.track.segments;
  return s[Math.floor(z / SEG_LEN) % s.length];
}

/** Diferença de posição considerando a volta da pista */
function wrapDelta(d, L) {
  if (d < -L / 2) return d + L;
  if (d > L / 2) return d - L;
  return d;
}

/** Centro (em unidades de pista) de um sprite, considerando sua âncora */
function spriteCenter(s) {
  const sw = s.worldW / ROAD_W;
  const anchor = s.anchor !== undefined ? s.anchor : (s.offset < 0 ? -1 : 0);
  return s.offset + sw * (anchor + 0.5);
}

/* ---------- IA dos adversários e tráfego ---------- */
function updateCars(dt, playerDist) {
  const r = game.race, t = game.track, L = t.length, total = r.laps * L, N = t.segments.length;
  const playerZ = zOf(playerDist);
  const playerObj = { z: playerZ, x: game.playerX, speed: game.speed };

  for (const c of game.cars) {
    if (c.traffic) {
      c.dist += c.speed * dt;
      c.z = zOf(c.dist);
      if (c.hitCooldown > 0) c.hitCooldown -= dt;
      continue;
    }
    const seg = findSegment(c.z);

    // Velocidade alvo
    const P = c.persona || { block: 0, corner: 1, nitro: 1 };
    let target = c.top;
    const ac = Math.abs(seg.curve);
    const hairpinCare = t.theme === THEMES.touge && ac >= 4 ? 0.95 : 1;                        // nos grampos da serra a IA freia um pouco mais (dá para ganhar na freada)
    if (ac > 0.1) target = Math.min(target, MAX_SPEED * 0.98 * P.corner * hairpinCare / (ac * CENTRIFUGAL)); // mesma física do jogador
    // traçado: quem está do lado de dentro da curva ganha um pouquinho
    if (ac > 1.5 && Math.sign(c.x) === Math.sign(seg.curve) && Math.abs(c.x) > 0.3) target *= 1.03;
    if (seg.dirt) target *= DIRT_FACTOR;
    target *= 1 + 0.02 * Math.sin(r.time * 0.6 + c.phase);
    // Elástico suave: quem ficou muito para trás acelera um pouco, quem disparou na frente alivia
    const gap = c.dist - playerDist;
    const band = U.limit(-gap / (L * 0.5), -1, 1);
    // (com o carro abaixo do recomendado, quem disparou na frente NÃO alivia: melhorar o carro faz falta)
    target *= 1 + (band > 0 ? 0.08 * band : (game.carDeficit > 0 ? 0 : 0.03) * band);
    // Rival na última volta, colado em você: força tudo
    const lastLap = c.dist > total - L;
    if (c.rival && lastLap && Math.abs(gap) < 3000) target *= 1.04;
    // Vácuo: colado atrás de outro carro, corta o vento
    const inDraft = (oz, ox) => { const dz = wrapDelta(oz - c.z, L); return dz > 250 && dz < 1600 && Math.abs(ox - c.x) < 0.28; };
    if (inDraft(playerZ, game.playerX) || game.cars.some((o) => o !== c && !o.traffic && inDraft(o.z, o.x))) target *= 1.04;

    // Nitro da IA: em retas, quando o jogador está perto ou na última volta (cada um com seu jeito)
    if (c.nitroActive > 0) { target *= NITRO_BOOST; c.nitroActive -= dt; }
    else if (c.nitro > 0 && ac < 0.5 && c.finishTime === null &&
             (Math.abs(gap) < 2500 || c.dist > total - L * 0.4) && Math.random() < 0.012 * P.nitro) {
      c.nitro--; c.nitroActive = NITRO_DUR;
    }

    target *= Items.aiFactor(c);   // turbo / poça / rodando por item
    if (c.speed < target) c.speed = Math.min(target, c.speed + c.accel * (1 - 0.5 * Math.min(1, c.speed / c.top)) * dt);
    else c.speed = Math.max(target, c.speed + DECEL * 1.5 * dt);

    // Desvio: obstáculo mais próximo à frente (carros, jogador, cones/pedras)
    let obstacle = null, best = 2600;
    const consider = (o, dz, speed) => {
      if (dz > 0 && dz < best && c.speed > speed * 0.98 && Math.abs(o.x - c.x) < PLAYER_W * 1.6) { best = dz; obstacle = o; }
    };
    for (const o of game.cars) if (o !== c) consider(o, wrapDelta(o.z - c.z, L), o.speed);
    consider(playerObj, wrapDelta(playerZ - c.z, L), game.speed);
    const si = seg.index;
    for (let k = 1; k <= 13; k++) {
      const s2 = t.segments[(si + k) % N];
      for (const s of s2.sprites) if (s.road) consider({ x: s.offset }, k * SEG_LEN, 0);
    }

    let move = 0;
    if (obstacle) {
      if (obstacle.x > 0.35) move = -1;
      else if (obstacle.x < -0.35) move = 1;
      else move = c.x <= obstacle.x ? -1 : 1;
      c.lane = U.limit(c.x + move * 0.6, -0.8, 0.8);
    } else {
      // 1) defender a posição: você vem logo atrás e mais rápido -> fecha a sua faixa (com moderação)
      const behind = -wrapDelta(playerZ - c.z, L);
      if (c.blockTimer > 0) c.blockTimer -= dt;
      const curveAhead = t.segments[(si + 10) % N].curve;
      if (P.block > 0 && behind > 200 && behind < 1600 && game.speed > c.speed * 1.02 && c.blockTimer <= 0 && Math.random() < P.block * dt * 2) {
        c.lane = U.limit(game.playerX, -0.7, 0.7); c.laneTimer = 1.2; c.blockTimer = 3.5;   // fecha e depois dá uma folga
      } else if (Math.abs(curveAhead) > 2 && c.blockTimer <= 1.5) {
        // 2) traçado: antes da curva, vai para o lado de dentro
        c.lane = Math.sign(curveAhead) * 0.55;
      } else {
        c.laneTimer -= dt;
        if (c.laneTimer <= 0) { c.lane = pick(Math.random, [-0.6, 0, 0.6]); c.laneTimer = 3 + Math.random() * 5; }
      }
      const d = c.lane - c.x;
      move = Math.abs(d) > 0.03 ? Math.sign(d) : 0;
    }
    c.x = U.limit(c.x + move * dt * (obstacle ? 1.5 : 0.6), -0.85, 0.85);
    c.steer = move;
    if (c.spin > 0) c.steer = Math.sin(c.spin * 28) > 0 ? 1 : -1;   // rodando

    c.dist += c.speed * dt;
    c.z = zOf(c.dist);
    if (c.hitCooldown > 0) c.hitCooldown -= dt;
    if (c.finishTime === null && c.dist >= total) c.finishTime = r.time;
  }
}

/* ---------- Colisões jogador x carros ---------- */
function carCollisions(playerDist) {
  const L = game.track.length;
  const pz = zOf(playerDist);
  for (const c of game.cars) {
    const dz = wrapDelta(c.z - pz, L);         // > 0: carro à frente
    if (Math.abs(dz) > CAR_LEN) continue;
    if (!U.overlap(game.playerX, PLAYER_W, c.x, PLAYER_W * 0.9)) continue;
    if (c.hitCooldown > 0) continue;
    const side = game.playerX >= c.x ? 1 : -1;
    // Com escudo ou TURBO de item: o outro carro é que é arremessado e sai rodando
    if (game.shield > 0 || game.itemBoost > 0) {
      if (!c.traffic && Items.hitCar(c, 1.3)) HudFX.scored(game.shield > 0 ? 'shield' : 'turbo', c);
      else if (c.traffic) c.speed *= 0.5;
      c.x = U.limit(c.x - side * 0.45, -0.95, 0.95);
      c.hitCooldown = 0.8;
      game.shake = Math.max(game.shake || 0, 0.25);
      if (game.shield > 0) AudioFX.shieldBlock(); else AudioFX.carHit();
      continue;
    }
    if (dz > 0 && game.speed > c.speed) {
      // Batemos na traseira: perdemos velocidade e recuamos
      game.speed = c.speed * 0.8;
      game.position = U.increase(game.position, -(CAR_LEN - dz), L);
      if (!c.traffic) c.speed = Math.min(c.top * NITRO_BOOST, c.speed * 1.05);
    } else if (dz <= 0 && c.speed > game.speed) {
      // Fomos atingidos por trás
      c.speed = game.speed * 0.85;
      c.dist -= CAR_LEN + dz;
      c.z = zOf(c.dist);
      game.speed = Math.min(game.stats.topSpeed, game.speed + MAX_SPEED * 0.03);
    }
    // Empurrão lateral
    game.playerX += side * 0.12;
    if (!c.traffic) c.x = U.limit(c.x - side * 0.08, -0.85, 0.85);
    c.hitCooldown = 0.35;
    game.shake = 0.18;
    game.nitro.active = Math.min(game.nitro.active, 0.3);
    AudioFX.carHit();
    Brides.say('hit');
    spawnSparks(W / 2 - side * 22, dz > 0 ? H - 46 : H - 18, 12);
  }
}

/* ---------- Colisões jogador x cenário/obstáculos ---------- */
function sceneryCollisions(playerSeg) {
  const t = game.track;
  if (game.crashCooldown > 0) return;
  for (const s of playerSeg.sprites) {
    if (!s.collide) continue;
    const sw = s.worldW / ROAD_W;
    if (!U.overlap(game.playerX, PLAYER_W, spriteCenter(s), sw)) continue;
    if (s.road && game.shield > 0) continue;   // escudo atravessa cones e pedras
    if (s.road) {
      // Cone ou pedra: perde metade da velocidade, mas segue em frente
      if (game.speed > MAX_SPEED * 0.2) { AudioFX.crash(); game.shake = 0.25; } else AudioFX.bump();
      game.speed *= 0.6;
      game.playerX += game.playerX > spriteCenter(s) ? 0.08 : -0.08;
      game.crashCooldown = 0.6;
      spawnSparks(W / 2, H - 44, 10);
    } else {
      // Prédio, poste, árvore...: batida forte
      if (game.speed > MAX_SPEED * 0.15) { AudioFX.crash(); game.shake = 0.35; } else AudioFX.bump();
      game.speed = Math.min(game.speed, MAX_SPEED / 8);
      game.position = U.increase(playerSeg.p1.world.z, -PLAYER_Z, t.length);
      game.playerX += game.playerX > 0 ? -0.12 : 0.12;
      game.crashCooldown = 0.4;
      spawnSparks(W / 2 + (game.playerX > 0 ? 36 : -36), H - 30, 20);
    }
    game.nitro.active = 0;
    break;
  }
}

function update(dt) {
  const t = game.track;
  const st = game.state;
  const r = game.race;
  const playerSeg = findSegment(game.position + PLAYER_Z);
  const speedPct = game.speed / MAX_SPEED;
  const dx = dt * 2 * speedPct;
  const startPos = game.position;
  const n = game.nitro;
  let top = st === 'menu' ? MAX_SPEED * 0.55 : game.stats.topSpeed;
  let accel = game.stats.accel;
  if (n.active > 0) {
    n.active -= dt;
    top *= NITRO_BOOST;
    accel *= 2;
  }
  // Faixa de turbo / item TURBO
  if (game.itemBoost > 0 && st === 'race') { top *= 1.4; accel *= 3.5; }   // item TURBO: bem mais forte que a faixa
  else if (game.padBoost > 0 && st === 'race') { top *= 1.22; accel *= 2; }   // (não acumulam)
  if (playerSeg.dirt) top *= DIRT_FACTOR;
  // Vácuo: colado atrás de um carro (sem trocar de faixa) você ganha velocidade
  let draft = false;
  if (st === 'race' && r && !game.air) {
    const pz = (game.position + PLAYER_Z) % t.length;
    draft = game.cars.some((c) => { if (c.traffic) return false; const dz = wrapDelta(c.z - pz, t.length); return dz > 250 && dz < 1600 && Math.abs(c.x - game.playerX) < 0.28; });
  }
  if (draft) { top *= 1.05; accel *= 1.3; if (!game.drafting && game.speed > MAX_SPEED * 0.4) popup('VACUO! +VELOCIDADE', '#9fd4ff'); }
  game.drafting = draft;

  // --- Entrada (jogador ou piloto automático) ---
  let gas = 0, steer = 0, braking = false;
  let spinVis = 0;
  if (st === 'race') {
    if (keys.up || n.active > 0 || game.padBoost > 0 || game.itemBoost > 0) gas = 1;
    if (keys.down) { gas = -1; braking = true; }
    if (keys.left) steer = -1;
    else if (keys.right) steer = 1;
    // Atingido por item: perde o controle por um instante
    if (game.spin > 0) {
      gas = 0; braking = false; steer = 0;
      spinVis = Math.sin(game.spin * 28) > 0 ? 1 : -1;
      game.speed -= game.speed * 0.5 * dt;
      game.playerX += spinVis * 0.5 * dt;
    }
    // Poça / lama: o carro desliza
    if (game.slip > 0) {
      game.playerX += Math.sin(game.slip * 18) * 1.1 * dt * (game.speed / MAX_SPEED);
      game.speed -= game.speed * 0.45 * dt;
    }
    if (game.fall) { gas = 0; steer = 0; braking = false; }   // afundando no rio: sem controle
  } else if (st === 'menu') {
    gas = game.speed < top ? 1 : 0;
  } else if (st === 'finished') {
    gas = game.speed > MAX_SPEED * 0.3 ? -0.15 : 0;
  }

  game.position = U.increase(game.position, dt * game.speed, t.length);
  World.jumpUpdate(dt);   // rampa do Tietê: decolar, voar, pousar ou cair no rio

  game.playerX += steer * dx;
  game.playerX -= dx * speedPct * playerSeg.curve * CENTRIFUGAL;

  // Piloto automático (menu / após cruzar a chegada): volta ao centro
  if (st === 'menu' || st === 'finished') {
    game.playerX += (0 - game.playerX) * Math.min(1, dt * 3);
    steer = playerSeg.curve > 0.5 ? 1 : playerSeg.curve < -0.5 ? -1 : 0;
  }

  // --- Aceleração / freio ---
  if (gas > 0) game.speed += accel * (1 - 0.6 * Math.min(1, game.speed / top)) * dt;
  else if (gas < 0) game.speed += (st === 'finished' ? DECEL : BRAKE) * dt;
  else game.speed += DECEL * dt;

  // --- Fora da pista / terra ---
  const offRoad = game.playerX < -1 || game.playerX > 1;
  if (offRoad) {
    if (game.speed > OFFROAD_LIMIT) game.speed += OFFROAD_DECEL * dt;
    if (game.speed > 1500 && Math.random() < 0.6) spawnDust();
  } else if (playerSeg.dirt && game.speed > 2500 && Math.random() < 0.35) spawnDust();
  if (st !== 'menu' && !game.air) sceneryCollisions(playerSeg);
  game.crashCooldown -= dt;
  // Frenagem forte: fumaça e som de derrapagem
  if (braking && st === 'race' && game.speed > MAX_SPEED * 0.35) {
    if (Math.random() < 0.5) spawnSmoke();
    AudioFX.skid();
  }
  // Curva fechada em alta velocidade virando: o carro derrapa (fumaça dos pneus e som de pneu cantando)
  if (st === 'race' && !game.air && steer !== 0 && Math.abs(playerSeg.curve) >= 4 && game.speed > MAX_SPEED * 0.5) {
    if (Math.random() < 0.45) spawnSmoke();
    AudioFX.skid();
  }

  // --- Adversários (andam durante a corrida e depois da chegada) ---
  if (r && (st === 'race' || st === 'finished')) {
    const curDist = r.dist + wrapDelta(game.position - startPos, t.length);
    updateCars(dt, curDist);
    Items.aiUpdate(dt);
    Items.updateProjectiles(dt);
    World.fireUpdate(dt);     // rastro de fogo do nitro
    HudFX.update(dt);         // avisos da corrida
    World.camBackUpdate(dt);  // câmera recua um pouco no nitro
    if (st === 'race') {
      if (!game.air && !game.fall && !(game.blink > 0)) carCollisions(curDist);
      Items.playerUpdate(dt, playerSeg); Police.update(dt); Clara.update(dt);
      World.tunnelUpdate(dt); World.updateCrossers(dt); World.updateLife(dt);
    }
  }

  game.playerX = U.limit(game.playerX, -2.6, 2.6);
  // Acima do limite (fim do nitro / terra): desacelera gradualmente
  if (game.speed > top) game.speed = Math.max(top, game.speed + DECEL * 1.5 * dt);
  game.speed = Math.max(0, game.speed);
  game.steer = spinVis || steer;
  game.braking = braking;

  // --- Parallax do fundo nas curvas ---
  const travelled = (game.position - startPos + t.length) % t.length;
  t.theme.layers.forEach((l, i) => {
    game.skyOffset[i] = U.increase(game.skyOffset[i], l.speed * playerSeg.curve * travelled / SEG_LEN, 1);
  });

  // --- Distância total percorrida (robusta a recuos por colisão) ---
  if (st === 'race') {
    r.dist += wrapDelta(game.position - startPos, t.length);
    if (r.dist >= r.lap * t.length) onLap();
  }

  // --- Posição na corrida + sons de ultrapassagem ---
  if (st === 'race') {
    const pos = standings().findIndex((e) => e.player) + 1;
    if (r.time > 1) {
      if (pos < r.position) { AudioFX.pass(); popup('ULTRAPASSOU! POS ' + pos, '#3fd16b'); Achievements.event('overtake'); Brides.say('overtake'); }
      else if (pos > r.position) { AudioFX.passed(); popup('FOI ULTRAPASSADO! POS ' + pos, '#ff7b7b'); }
    }
    r.position = pos;
  }

  // --- Partículas e textos flutuantes ---
  for (const p of game.particles) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const pp of game.popups) pp.life -= dt;
  game.popups = game.popups.filter((pp) => pp.life > 0).slice(-2);
  if (game.shake > 0) game.shake -= dt;
  if (game.flash > 0) game.flash -= dt;
}

function spawnDust() {
  for (const side of [-28, 28]) {
    game.particles.push({
      x: W / 2 + side + (Math.random() * 8 - 4), y: H - 8,
      vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30,
      life: 0.35 + Math.random() * 0.25, color: Math.random() < 0.5 ? '#b8a98a' : '#d8cfb8',
    });
  }
}

/** Um passo fixo de simulação */
function tick(dt) {
  const st = game.state;
  const r = game.race;
  if (st === 'intro') { Intro.update(dt); return; }                              // animação de entrada
  if (st === 'secret') { AudioFX.engine(0, false); SecretScene.update(dt); return; } // cena do chefe secreto
  if (st === 'steal') { AudioFX.engine(0, false); StealScene.update(dt); return; }   // Alek levando o Chevette
  if (st === 'ceremony') { AudioFX.engine(0, false); CeremonyScene.update(dt); return; }   // vitória sobre o Alek
  if (st === 'wedding') { AudioFX.engine(0, false); WeddingScene.update(dt); return; }     // casamento (recompensa de platina)
  if (st === 'paused') { AudioFX.engine(0, false); return; }
  if (st === 'cutscene') { AudioFX.engine(0, false); Cutscene.update(dt); return; }
  if (st === 'busted') { AudioFX.engine(0, false); return; }                       // parado na blitz
  if (st === 'arrest') { AudioFX.engine(0, false); Police.arrestUpdate(dt); return; } // animação da prisão

  if (st === 'countdown') {
    r.countdown -= dt;
    const n = Math.ceil(r.countdown);
    if (n !== r.lastCount) {
      r.lastCount = n;
      if (n > 0) AudioFX.beep();
    }
    if (r.countdown <= 0) { game.state = 'race'; r.goTimer = 1; AudioFX.go(); }
  } else if (st === 'race') {
    r.time += dt; r.lapTime += dt;
    if (r.goTimer > 0) r.goTimer -= dt;
  } else if (st === 'finished') {
    r.time += dt; // continua contando para os tempos dos adversários
    r.finishTimer += dt;
    // Vitória na Grande Final: fogos e confete antes da tela de resultado
    const final = isFinalWin();
    if (final) {
      if (!r.fx) { r.fx = true; r.nextFw = 0; Fireworks.clear(); Confetti.clear(); Confetti.burst(90); AudioFX.cheer(); }
      if (r.finishTimer > r.nextFw && !r.shown) { Fireworks.launch(); r.nextFw = r.finishTimer + 0.35 + Math.random() * 0.4; }
      Fireworks.update(dt); Confetti.update(dt);
    }
    if (r.finishTimer > (final ? 5 : 2.5) && !r.shown) {
      r.shown = true;
      if (!r.win && r.rivalKey === 'alek') {        // perdeu pro Alek: ele leva o Chevette embora no carrinho de mão
        game.state = 'steal';
        StealScene.start(() => { game.state = 'finished'; showFinishScreen(); });
      } else showFinishScreen();
    }
  }

  update(dt);
  AudioFX.engine(game.speed / MAX_SPEED, st !== 'menu');
}

/* ============================================================
 * Renderização
 * ============================================================ */
function project(p, camX, camY, camZ) {
  p.camera.x = p.world.x - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / p.camera.z;
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}

function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function renderSegment(seg, lanes) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen, c = seg.color;
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  World.shoulder(seg, p1, p2);          // calçada / acostamento

  const r1 = p1.w / 6, r2 = p2.w / 6;
  poly(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  poly(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  poly(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);

  if (seg.finish) {
    // Quadriculado da linha de chegada
    const cols = 12;
    for (let i = 0; i < cols; i++) {
      if ((i + seg.index) % 2) continue;
      const a = -1 + 2 * i / cols, b = -1 + 2 * (i + 1) / cols;
      poly(p1.x + p1.w * a, p1.y, p1.x + p1.w * b, p1.y, p2.x + p2.w * b, p2.y, p2.x + p2.w * a, p2.y, '#f4f4f4');
    }
  } else if (c.lane) {
    const l1 = p1.w / 32, l2 = p2.w / 32;
    for (let lane = 1; lane < lanes; lane++) {
      const f = -1 + 2 * lane / lanes;
      const lx1 = p1.x + p1.w * f, lx2 = p2.x + p2.w * f;
      poly(lx1 - l1 / 2, p1.y, lx1 + l1 / 2, p1.y, lx2 + l2 / 2, p2.y, lx2 - l2 / 2, p2.y, c.lane);
    }
  }
  // Decalques no asfalto: faixa de turbo e poça/lama
  if (seg.pad !== undefined) drawPad(seg, p1, p2);
  if (seg.gap) World.drawRiverDetails(seg, p1, p2);   // espuma e lixo no Tietê
  World.fog(seg, p1, p2);                              // névoa no horizonte
}

/* Converte uma posição na pista (x em unidades de pista, f = 0 perto / 1 longe)
 * para coordenadas na tela dentro do segmento */
function segPoint(p1, p2, x, f) {
  const cx = U.interpolate(p1.x, p2.x, f), w = U.interpolate(p1.w, p2.w, f);
  return [cx + w * x, U.interpolate(p1.y, p2.y, f)];
}
function quadOnRoad(p1, p2, xa, xb, fa, fb, color) {
  const a = segPoint(p1, p2, xa, fa), b = segPoint(p1, p2, xb, fa);
  const c = segPoint(p1, p2, xb, fb), d = segPoint(p1, p2, xa, fb);
  poly(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1], color);
}

/** Faixa de turbo: painel escuro com borda laranja e setas "^" amarelas
 *  que acendem em sequência, como se puxassem o carro para frente */
function drawPad(seg, p1, p2) {
  const x = seg.pad, half = 0.3;
  quadOnRoad(p1, p2, x - half - 0.04, x + half + 0.04, 0, 1, '#ff8a00');   // borda
  quadOnRoad(p1, p2, x - half, x + half, 0, 1, '#2a1c08');                 // painel
  // Setas "^" grandes: cada seta ocupa 3 segmentos (desenhada em pedaços)
  const PER = 4;
  const k = seg.padK % PER, idx = Math.floor(seg.padK / PER);
  const t = performance.now() / 1000;
  const lit = ((idx - Math.floor(t * 6)) % 3 + 3) % 3 === 0;   // acendem em sequência para frente
  const col = lit ? '#fff6b0' : '#ffc400';
  const reach = half - 0.04, th = 0.1;
  const u0 = k / PER, u1 = (k + 1) / PER;            // 0 = base da seta, 1 = ponta
  const xo = (u) => reach * (1 - u);                  // distância do braço até o centro
  // braço esquerdo e direito, subindo em diagonal até se encontrarem na ponta
  const a = segPoint(p1, p2, x - xo(u0) - th / 2, 0), b = segPoint(p1, p2, x - xo(u1) - th / 2, 1);
  const c = segPoint(p1, p2, x - xo(u1) + th / 2, 1), d = segPoint(p1, p2, x - xo(u0) + th / 2, 0);
  poly(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1], col);
  const e = segPoint(p1, p2, x + xo(u0) + th / 2, 0), f = segPoint(p1, p2, x + xo(u1) + th / 2, 1);
  const g = segPoint(p1, p2, x + xo(u1) - th / 2, 1), h = segPoint(p1, p2, x + xo(u0) - th / 2, 0);
  poly(e[0], e[1], f[0], f[1], g[0], g[1], h[0], h[1], col);
}

/* Poça redonda (ou lama no interior): desenhada como um círculo deitado no asfalto,
 * depois da estrada, usando a projeção real de cada segmento que ela cobre. */
let renderFrame = 0;
function drawRoundPuddles(segs, N, baseIndex) {
  for (let n = DRAW_DIST - 2; n >= 1; n--) {
    const seg = segs[(baseIndex + n) % N];
    if (seg.puddle === undefined || seg.puddleK !== Math.floor(seg.puddleN / 2)) continue;
    if (seg.vis !== renderFrame) continue;               // escondida atrás de um morro
    drawRoundPuddle(seg, segs, N, baseIndex, n);
  }
}
function drawRoundPuddle(seg, segs, N, baseIndex, n) {
  const mud = !!game.track.theme.mud;                    // lama só nas fases de terra (savana)
  const cx = seg.puddle;
  const R = 0.34;                                         // raio (unidades de pista)
  const RL = R * ROAD_W / SEG_LEN;                        // mesmo raio em segmentos: círculo de verdade
  if (n - RL < 1 || n + RL + 1 >= DRAW_DIST) return;
  const first = segs[(baseIndex + Math.floor(n - RL)) % N];
  if (first.p1.camera.z <= CAM_DEPTH * 2) return;         // perto demais da câmera
  const pt = (x, along) => {
    const nn = Math.floor(along), frac = along - nn;
    const s = segs[(baseIndex + nn) % N];
    return segPoint(s.p1.screen, s.p2.screen, x, frac);
  };
  const ellipse = (r, color, ox = 0, oz = 0, stroke = false) => {
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const p = pt(cx + ox + Math.cos(a) * r, n + 0.5 + oz + Math.sin(a) * r * ROAD_W / SEG_LEN);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    if (stroke) { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); }
  };
  const t = performance.now() / 1000;
  ellipse(R, mud ? '#3a2410' : '#1e3a66');                        // contorno escuro
  ellipse(R - 0.025, mud ? '#a07a4a' : '#bfe6ff');                // borda clara
  ellipse(R - 0.06, mud ? '#6a4524' : '#4a8ad0');                 // água / lama
  ellipse(R * 0.6, mud ? '#4e3018' : '#2c64ac', 0.03, -0.4);      // parte mais funda
  if (mud) {
    // bolhas de lama que aparecem e somem
    if (Math.floor(t * 2) % 2) ellipse(0.04, '#8a6a44', -0.1, 0.6);
    else ellipse(0.03, '#8a6a44', 0.12, -0.8);
  } else {
    ellipse(0.1, '#ffffff', -0.12, 1.2);                          // reflexo do céu
    ellipse(0.05, '#ffffff', 0.06, 1.7);
    // ondinha circular que se expande
    const k = (t * 0.7) % 1;
    ellipse(R * (0.25 + 0.6 * k), `rgba(255,255,255,${0.7 * (1 - k)})`, 0, 0, true);
  }
}

function drawBackground() {
  const th = game.track.theme;
  const bands = th.sky, bh = Math.ceil((HORIZON + 6) / bands.length);
  bands.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * bh, W, bh); });
  World.skyDecor();                       // sol ou lua
  th.layers.forEach((l, i) => {
    const img = l.img;
    const y = l.y !== undefined ? l.y : HORIZON + 6 - img.height;
    const ox = Math.floor(game.skyOffset[i] * img.width);
    for (let x = -ox; x < W; x += img.width) ctx.drawImage(img, x, y);
    if (-ox > 0) ctx.drawImage(img, -ox - img.width, y);
  });
  World.mist();                           // névoa sobre o lago (serra japonesa)
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, HORIZON + 6, W, H - HORIZON - 6);
}

/** Desenha um sprite projetado; retorna o retângulo na tela (ou null) */
function drawSprite(s, scale, sx, sy, clipY) {
  const destW = s.worldW * scale * W / 2;
  if (destW < 0.5) return null;
  const destH = destW * s.img.height / s.img.width;
  const anchor = s.anchor !== undefined ? s.anchor : (s.offset < 0 ? -1 : 0);
  const dx = Math.round(sx + destW * anchor);
  const dy = Math.round(sy - destH);
  if (dx > W || dx + destW < 0) return null;
  const clipH = clipY ? Math.max(0, dy + destH - clipY) : 0;
  if (clipH >= destH) return null;
  const srcH = s.img.height - s.img.height * clipH / destH;
  if (srcH <= 0) return null;
  ctx.drawImage(s.img, 0, 0, s.img.width, srcH, dx, dy, destW, destH - clipH);
  return { x: dx, y: dy, w: destW, h: destH, clipped: clipH > 0 };
}

/** Adversário: posição interpolada dentro do segmento */
function drawCar(c, seg) {
  const pct = U.percentRemaining(c.z, SEG_LEN);
  const s1 = seg.p1.screen, s2 = seg.p2.screen;
  const scale = U.interpolate(s1.scale, s2.scale, pct);
  const x = U.interpolate(s1.x, s2.x, pct) + scale * c.x * ROAD_W * W / 2;
  const y = U.interpolate(s1.y, s2.y, pct) - World.botAir(seg, c) * scale * H / 2;   // voando sobre o rio
  const set = c.spr || CARS[c.key];                       // cada adversário com seus acessórios sorteados
  const img = set[c.steer + 1][c.key === 'alek' ? Math.floor(performance.now() / 90) % 2 : 0];   // Alek: pernas correndo
  const rc = drawSprite({ img, worldW: PLAYER_WORLD_W, anchor: -0.5, offset: 0 }, scale, x, y, seg.clip);
  const fy = rc ? rc.y + rc.h - rc.w * 24 / 40 : 0;        // fogo na altura do para-choque (o carrinho é mais alto)
  if (rc && (c.nitroActive > 0 || c.boost > 0)) drawFlames(rc.x, fy, rc.w / 40);
  if (rc && c.nitroActive > 0) World.drawTireFire(rc.x, fy, rc.w / 40);   // pneus pegando fogo no nitro
  if (rc && c.shield > 0) Items.drawShieldBubble(ctx, rc.x, rc.y, rc.w, rc.h, c.shield);
  if (rc && c.hitMark) HudFX.drawMark(rc, c);        // marca em quem foi atingido
  // Etiqueta com o nome do rival
  if (rc && c.rival && rc.w > 14 && rc.w < 120 && !rc.clipped) {
    PixelFont.draw(ctx, c.name, Math.round(rc.x + rc.w / 2), rc.y - 8, { align: 'center', color: '#ffd23a' });
    ctx.fillStyle = '#ffd23a';
    ctx.fillRect(Math.round(rc.x + rc.w / 2) - 1, rc.y - 2, 3, 1);
  }
}

/** Objeto de item no mundo (óleo, pneu): posição interpolada no segmento */
function drawWorldObj(o, seg) {
  if (o.flat === 'oil') { Items.drawOilFlat(o, seg, segPoint, poly); return; }   // mancha deitada no asfalto
  const pct = U.percentRemaining(o.z, SEG_LEN);
  const s1 = seg.p1.screen, s2 = seg.p2.screen;
  const scale = U.interpolate(s1.scale, s2.scale, pct);
  const x = U.interpolate(s1.x, s2.x, pct) + scale * o.x * ROAD_W * W / 2;
  const y = U.interpolate(s1.y, s2.y, pct) - (o.h || 0) * scale * H / 2;   // altura (passarinhos voando, torcida pulando)
  if (o.shadow) {
    const sw = o.worldW * scale * W / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y - 1, sw * 0.45, Math.max(1, sw * 0.12), 0, 0, Math.PI * 2); ctx.fill();
  }
  // o pneu quica enquanto rola; o hambúrguer flutua
  const sw = o.worldW * scale * W / 2;
  let bounce = 0;
  if (o.bob) bounce = (0.35 + 0.15 * Math.sin(performance.now() / 200)) * sw;
  else if (o.shadow) bounce = Math.abs(Math.sin(performance.now() / 90)) * sw * 0.25;
  const rc = drawSprite({ img: o.img, worldW: o.worldW, anchor: -0.5, offset: 0 }, scale, x, y - bounce, seg.clip);
  // flash de câmera na torcida
  if (rc && o.flash) {                                    // brilho em forma de estrela na mão de alguém da torcida
    const fx = Math.round(rc.x + rc.w * (0.15 + 0.7 * Math.random())), fy = Math.round(rc.y + rc.h * 0.35), r = Math.max(2, Math.round(rc.w * 0.05));
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(fx - r, fy, r * 2 + 1, 1); ctx.fillRect(fx, fy - r, 1, r * 2 + 1); ctx.fillRect(fx - 1, fy - 1, 3, 3);
  }
  // giroflex do jipe: brilho vermelho/azul em cima
  if (rc && o.siren) {
    const r = Math.max(2, rc.w * 0.3);
    ctx.fillStyle = o.blink ? 'rgba(255,50,50,0.45)' : 'rgba(60,110,255,0.45)';
    ctx.beginPath(); ctx.ellipse(rc.x + rc.w * (o.blink ? 0.35 : 0.65), rc.y + rc.h * 0.05, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

/** Chamas do nitro saindo do escapamento */
const RAINBOW_FIRE = ['#e83a3a', '#f08a1c', '#f2d230', '#3aa84a', '#2a6ad8', '#8a3ac8'];
const DEFAULT_FIRE = ['#fff6b0', '#ffb347', '#ff5a1f', '#5ad1ff'];
/** '#rrggbb' -> 'rgba(r,g,b,a)' */
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
/** Paleta do fogo [miolo, meio, fora, ponta] (arco-íris vai girando as cores) */
function firePal(fire) {
  if (!fire) return DEFAULT_FIRE;
  if (!fire.rainbow) return fire.pal;
  const k = Math.floor(performance.now() / 70);
  return ['#ffffff', RAINBOW_FIRE[k % 6], RAINBOW_FIRE[(k + 2) % 6], RAINBOW_FIRE[(k + 4) % 6]];
}
/** Chamas em camadas com brilho e "diamantes de choque" saindo dos dois escapamentos */
function drawFlames(x, y, s, fire, g = ctx) {
  const pal = firePal(fire), t = performance.now() / 1000;
  for (const ex of [7.5, 32.5]) {
    const cx = x + ex * s, cy = y + 19.5 * s;
    const len = (6.5 + Math.sin(t * 38 + ex) * 1.5 + Math.random() * 2.5) * s;
    // brilho somado à cena (fica mais forte por cima do asfalto escuro)
    g.save();
    g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(cx, cy + len * 0.35, 0.5, cx, cy + len * 0.35, len * 1.15);
    gl.addColorStop(0, hexA(pal[1], 0.55)); gl.addColorStop(0.5, hexA(pal[2], 0.22)); gl.addColorStop(1, hexA(pal[2], 0));
    g.fillStyle = gl; g.fillRect(cx - len * 1.2, cy - len * 0.8, len * 2.4, len * 2.4);
    g.restore();
    // cone da chama, linha a linha: miolo claro -> meio -> fora -> ponta
    for (let i = 0; i < len; i++) {
      const k = i / len, half = ((1 - k) * 1.9 + 0.35) * s * (0.9 + Math.random() * 0.25);
      g.fillStyle = k < 0.22 ? pal[0] : k < 0.5 ? pal[1] : k < 0.78 ? pal[2] : pal[3];
      g.fillRect(Math.round(cx - half + (Math.random() - 0.5) * s * 0.7), Math.round(cy + i), Math.max(1, Math.round(half * 2)), 1);
    }
    // diamantes de choque (pontos brancos pulsando dentro da chama)
    const ph = (t * 9) % 1;
    for (let d = 0; d < 2; d++) {
      const yy = cy + len * (0.18 + 0.26 * d + 0.06 * ph);
      g.fillStyle = d ? hexA(pal[0], 0.8) : '#ffffff';
      g.fillRect(Math.round(cx - s * 0.6), Math.round(yy), Math.max(1, Math.round(s * 1.2)), Math.max(1, Math.round(s)));
    }
  }
}

/* ---------- Animação do carro do jogador (suspensão, balanço, rodas) e efeitos do nitro ---------- */
const carFx = { sy: 0, vy: 0, sx: 0, wheel: 0, last: 0, lastSeg: -1, lastSpeed: 0, burst: 0, parts: [] };
/** Partícula de efeito do carro (fumaça, faísca, brasa do nitro) em coordenadas de tela */
function carPart(o) { if (carFx.parts.length < 160) carFx.parts.push(o); }
function updateCarFx(dt, ctxInfo) {
  const { seg, pct, rough, exL, exR, exY, pal, nitroOn } = ctxInfo;
  // suspensão: mola amortecida; alvo depende de acelerar/frear/nitro (positivo = carroceria abaixa)
  const acc = (game.speed - carFx.lastSpeed) / Math.max(dt, 1e-3);
  carFx.lastSpeed = game.speed;
  let target = 0;
  if (game.braking && game.speed > 300) target = -1.6;           // freando: traseira levanta
  else if (nitroOn) target = 1.3;                                 // nitro: traseira agacha
  else if (acc > MAX_SPEED * 0.12) target = 0.7;                  // acelerando
  if (seg.index !== carFx.lastSeg) {                              // juntas do asfalto e buracos
    if (seg.index % 7 === 0) carFx.vy -= 10 * pct;
    if (rough) carFx.vy -= (6 + Math.random() * 28) * pct;
    carFx.lastSeg = seg.index;
  }
  carFx.vy += (-170 * (carFx.sy - target) - 11 * carFx.vy) * dt;
  carFx.sy = U.limit(carFx.sy + carFx.vy * dt, -2.6, 2.6);
  carFx.sx += ((game.steer || 0) * 2.5 - carFx.sx) * Math.min(1, dt * 7);   // carro "escorrega" um pouco para o lado da curva
  carFx.wheel += game.speed * dt * 0.0045;
  // fumaça do escapamento ao arrancar devagar
  if (!nitroOn && acc > 0 && game.speed < MAX_SPEED * 0.35 && Math.random() < 0.5) {
    for (const ex of [exL, exR]) carPart({ x: ex, y: exY, vx: (Math.random() - 0.5) * 14, vy: 6 + Math.random() * 10, life: 0.6, max: 0.6, kind: 'smoke' });
  }
  // brasas saindo durante o nitro
  if (nitroOn) {
    for (const ex of [exL, exR]) if (Math.random() < 0.8) {
      carPart({ x: ex, y: exY + 4, vx: (Math.random() - 0.5) * 70, vy: 40 + Math.random() * 70, life: 0.35, max: 0.35, kind: 'ember', c: pal[Math.floor(Math.random() * 3)] });
    }
  }
  // explosão ao ligar o nitro
  if (carFx.burst === 1) {
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (0.05 + Math.random() * 0.9), sp = 60 + Math.random() * 120, ex = i % 2 ? exL : exR;
      carPart({ x: ex, y: exY, vx: Math.cos(a) * sp * (Math.random() < 0.5 ? -1 : 1), vy: Math.sin(a) * sp, life: 0.5, max: 0.5, kind: 'ember', c: pal[i % 3] });
    }
    carFx.burst = 0.999;
  }
  if (carFx.burst > 0) carFx.burst = Math.max(0, carFx.burst - dt * 2.4);
  for (const p of carFx.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.kind === 'smoke') { p.vx *= 0.96; p.vy -= 12 * dt; } }
  carFx.parts = carFx.parts.filter((p) => p.life > 0);
}
function drawCarParts() {
  for (const p of carFx.parts) {
    const k = p.life / p.max;
    if (p.kind === 'smoke') {
      const r = Math.round(2 + (1 - k) * 5);
      ctx.fillStyle = `rgba(190,190,200,${(k * 0.45).toFixed(2)})`;
      ctx.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), r, r);
    } else {
      ctx.fillStyle = p.c; ctx.globalAlpha = Math.min(1, k * 1.5);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      ctx.globalAlpha = 1;
    }
  }
}

function drawPlayer() {
  const lean = game.steer < 0 ? 0 : game.steer > 0 ? 2 : 1;
  const wb = CARS.murilo[1][0].height > 24;                // carrinho de mão: quadros = passada da corrida
  const img = CARS.murilo[lean][wb ? (game.speed > 50 && game.state !== 'paused' ? Math.floor(performance.now() / Math.max(60, 160 - game.speed / 4)) % 2 : 0) : (game.braking ? 1 : 0)];
  const pp = game.playerProj, m = pp ? Math.min(1, game.camBack / 120) : 0;   // m: quanto a câmera já se afastou
  const scale = 2 * (pp ? U.interpolate(1, U.limit(pp.k, 0.3, 1), m) : 1);
  const dw = Math.round(img.width * scale), dh = Math.round(img.height * scale);
  const seg = findSegment(game.position + PLAYER_Z);
  const rough = game.playerX < -1 || game.playerX > 1 || seg.dirt;
  const pct = game.speed / MAX_SPEED;
  const paused = game.state === 'paused';
  const bounce = paused || !rough ? 0 : Math.round(Math.random() * pct * 2);   // tremidinha só fora do asfalto
  const cx = pp ? U.interpolate(W / 2, pp.x, m) : W / 2, by = pp ? U.interpolate(H - 2, pp.y, m) : H - 2;
  const x = Math.round(cx - dw / 2 + (wb ? 0 : carFx.sx)), y = Math.round(by - dh - bounce);
  // animação (suspensão, balanço, rodas, partículas) e efeitos do nitro
  const nowMs = performance.now(), adt = Math.min(0.05, (nowMs - (carFx.last || nowMs)) / 1000);
  carFx.last = nowMs;
  const nitroOn = (game.nitro.active > 0 || game.itemBoost > 0) && game.state === 'race';
  const pal = firePal(window.playerFire);
  const fyA = y + dh - Math.round(24 * scale);
  if (!paused) updateCarFx(adt, { seg, pct, rough, exL: x + 7.5 * scale, exR: x + 32.5 * scale, exY: fyA + 20 * scale, pal, nitroOn });
  // voltando para a pista: pisca; caiu na água: afunda (cortado na linha d'água)
  if (game.blink > 0 && Math.floor(game.blink * 10) % 2 && game.state !== 'paused') return;
  const sink = World.sinkInfo();
  if (sink > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.round(by - dh * 0.12)); ctx.clip();
    ctx.drawImage(img, x, Math.round(y + dh * 0.95 * sink), dw, dh);
    ctx.restore();
    ctx.fillStyle = 'rgba(220,240,255,0.8)';                      // anel de espuma em volta
    ctx.fillRect(x - 4, Math.round(by - dh * 0.12), dw + 8, 2);
    return;
  }
  drawNeon(x + dw / 2, by - 2, dw);
  // sombra no chão (estica com a velocidade)
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x + dw / 2, by - 1, dw * (0.47 + pct * 0.04), 2.5 * scale / 2 + 1, 0, 0, Math.PI * 2); ctx.fill();
  // anel de choque quando o nitro liga
  if (carFx.burst > 0) {
    const k = 1 - carFx.burst, r = 6 + k * dw * 0.9;
    ctx.strokeStyle = hexA(pal[1], (carFx.burst * 0.9).toFixed(2)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + dw / 2, fyA + 20 * scale, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  if (wb) ctx.drawImage(img, x, y, dw, dh);
  else {
    // carroceria e rodas separadas: as rodas ficam no chão, a carroceria sobe/desce na suspensão
    const cut = 16, rows = img.height - cut;
    ctx.drawImage(img, 0, cut, img.width, rows, x, y + cut * scale, dw, rows * scale);
    // sulcos dos pneus girando
    const ph = carFx.wheel % 3;
    ctx.fillStyle = 'rgba(80,80,90,0.85)';
    for (const tx of [3, 31]) for (let k = 0; k < 3; k++) {
      const ry = 17 + ((k * 3 + ph) % 7);
      ctx.fillRect(Math.round(x + tx * scale), Math.round(y + ry * scale), Math.round(6 * scale), Math.max(1, Math.round(scale / 2)));
    }
    const off = Math.round(carFx.sy * scale * 0.6);
    ctx.drawImage(img, 0, 0, img.width, cut, x, y + off, dw, cut * scale - off);
    if (game.race) Brides.drawPassengers(ctx, img, x, y + off, scale, cut, cut * scale - off);   // esposa no banco do carona (encaixada no vidro)
  }
  drawCarParts();
  // Chevette Dourado: brilhinhos piscando pela lataria
  if (game.goldCar && game.race) {
    const tt = performance.now() / 1000;
    for (let i = 0; i < 4; i++) {
      const ph = (tt * 1.3 + i * 0.37) % 1;
      if (ph > 0.35) continue;
      const sx = x + ((i * 53 + Math.floor(tt * 1.3 + i * 0.37) * 29) % 34 + 3) * scale, sy = y + ((i * 31 + Math.floor(tt * 1.3) * 17) % 12 + 2) * scale;
      const r = Math.round((0.35 - Math.abs(ph - 0.17)) * 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx - r), Math.round(sy), r * 2 + 1, 1); ctx.fillRect(Math.round(sx), Math.round(sy - r), 1, r * 2 + 1);
    }
  }
  const fy = y + dh - Math.round(24 * scale);              // fogo sempre na altura do "para-choque" (sprites mais altos)
  if ((game.nitro.active > 0 || game.padBoost > 0 || game.itemBoost > 0) && game.state !== 'paused') drawFlames(x, fy, scale, window.playerFire);
  if ((game.nitro.active > 0 || game.itemBoost > 0) && game.race) World.drawTireFire(x, fy, scale, window.playerFire);   // pneus pegando fogo no nitro
  if (game.race) Items.drawPlayerFX(ctx, x, y, dw, dh);
}

/** Brilho de neon embaixo do carro (personalização), pulsando */
let neonColor = null;
function drawNeon(cx, cy, w, g = ctx) {
  if (!neonColor) return;
  const pulse = 0.55 + 0.25 * Math.sin(performance.now() / 180);
  const grd = g.createRadialGradient(cx, cy, 2, cx, cy, w * 0.75);
  grd.addColorStop(0, neonColor + Math.round(pulse * 255).toString(16).padStart(2, '0'));
  grd.addColorStop(1, neonColor + '00');
  g.fillStyle = grd;
  g.beginPath(); g.ellipse(cx, cy, w * 0.75, w * 0.16, 0, 0, Math.PI * 2); g.fill();
}

/** Linhas de velocidade: riscos convergindo para o horizonte (no nitro: mais, maiores, na cor do fogo, com brilho nas bordas) */
function drawSpeedLines() {
  const nitro = game.nitro.active > 0 || game.itemBoost > 0;
  const pal = firePal(window.playerFire), cx = W / 2, cy = HORIZON + 6;
  if (nitro) {
    // brilho pulsando nas bordas da tela, na cor do fogo
    const pulse = 0.28 + 0.1 * Math.sin(performance.now() / 70);
    const vg = ctx.createRadialGradient(cx, H * 0.55, H * 0.35, cx, H * 0.55, H * 0.95);
    vg.addColorStop(0, hexA(pal[2], 0)); vg.addColorStop(1, hexA(pal[2], pulse.toFixed(2)));
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  const n = nitro ? 30 : 12;
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const r0 = 150 + Math.random() * 90, r1 = r0 - (nitro ? 30 + Math.random() * 70 : 15 + Math.random() * 30);
    const x0 = cx + dx * r0 * 1.3, y0 = cy + dy * r0 * 0.85, x1 = cx + dx * r1 * 1.3, y1 = cy + dy * r1 * 0.85;
    if (Math.min(y0, y1) < 26) continue;                      // não risca o HUD de cima
    ctx.strokeStyle = nitro && i % 3 === 0 ? hexA(pal[1], 0.85) : `rgba(255,255,255,${nitro ? 0.75 : 0.5})`;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}

function render() {
  const t = game.track, segs = t.segments, N = segs.length;
  // câmera um pouco atrás durante o nitro (o carro vai para frente na tela e o rastro de fogo aparece)
  const camPos = U.increase(game.position, -(game.camBack || 0), t.length);
  const base = findSegment(camPos);
  const basePct = U.percentRemaining(camPos, SEG_LEN);
  const playerSeg = findSegment(game.position + PLAYER_Z);
  const playerPct = U.percentRemaining(game.position + PLAYER_Z, SEG_LEN);
  const playerY = U.interpolate(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);

  drawBackground();
  World.insideFill(base);
  const air = World.cameraBoost();                       // câmera sobe junto no salto
  const camY = (air !== null ? Math.max(playerY, air) : playerY) + CAM_H;

  // --- Estrada (da frente para o fundo, com recorte em morros) ---
  let maxy = H, x = 0, dx = -(base.curve * basePct);
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segs[(base.index + n) % N];
    const looped = seg.index < base.index;
    seg.clip = maxy;
    const camZ = camPos - (looped ? t.length : 0);
    project(seg.p1, game.playerX * ROAD_W - x, camY, camZ);
    project(seg.p2, game.playerX * ROAD_W - x - dx, camY, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
    renderSegment(seg, t.theme.lanes);
    seg.vis = renderFrame;
    maxy = seg.p1.screen.y;
  }
  // Poças redondas por cima do asfalto (antes dos objetos e carros)
  drawRoundPuddles(segs, N, base.index);
  World.drawFireTrails(base.index);          // filetes de fogo do nitro no asfalto
  renderFrame++;
  // posição do carro do jogador na tela quando a câmera está afastada
  game.playerProj = null;
  if ((game.camBack || 0) > 0.5 && playerSeg.p1.camera.z > CAM_DEPTH) {
    const s1 = playerSeg.p1.screen, s2 = playerSeg.p2.screen, sc = U.interpolate(s1.scale, s2.scale, playerPct);
    // altura real do carro (no salto ele está acima da água, não na superfície do rio)
    const carY = air !== null ? Math.max(playerY, air) : playerY;
    game.playerProj = { x: U.interpolate(s1.x, s2.x, playerPct) + sc * game.playerX * ROAD_W * W / 2, y: Math.round(H / 2 - sc * (carY - camY) * H / 2), k: sc * CAM_H };
  }

  // Agrupa carros por segmento
  const carMap = new Map();
  for (const c of game.cars) {
    const idx = Math.floor(c.z / SEG_LEN) % N;
    if (!carMap.has(idx)) carMap.set(idx, []);
    carMap.get(idx).push(c);
  }
  const playerZ = game.position + PLAYER_Z;
  const itemMap = game.race ? Items.worldObjects(N) : new Map();
  const polMap = game.race ? Clara.worldObjects(Police.worldObjects(N), N) : new Map();   // hambúrgueres, jipes da blitz, bugre e tralhas da Clara
  const worldMap = game.race ? World.worldObjects(N) : new Map();  // bichos da savana

  // --- Sprites e carros (do fundo para a frente) ---
  for (let n = DRAW_DIST - 1; n > 0; n--) {
    const seg = segs[(base.index + n) % N];
    const visible = seg.p1.camera.z > CAM_DEPTH;
    if (visible) {
      const scale = seg.p1.screen.scale;
      if (seg.tunnel && (seg.clip >= H || seg.p1.screen.y <= seg.clip + 1)) World.drawTunnelSeg(seg);   // paredes, teto e boca do túnel
      for (const s of seg.sprites) {
        if (s.frames) s.img = s.frames[(Math.floor(performance.now() / 350) + s.ph) % 2];   // multidão e bandeiras animadas
        if (s.box) {
          // caixas de itens: só aparecem em corrida, piscam e somem ao serem pegas
          if (!game.race || s.respawn > game.race.time) continue;
          s.img = Items.boxImg();
        }
        const sx = seg.p1.screen.x + scale * s.offset * ROAD_W * W / 2;
        drawSprite(s, scale, sx, seg.p1.screen.y, seg.clip);
      }
      for (const o of itemMap.get(seg.index) || []) drawWorldObj(o, seg);
      for (const o of polMap.get(seg.index) || []) drawWorldObj(o, seg);
      for (const o of worldMap.get(seg.index) || []) drawWorldObj(o, seg);
    }
    const cars = carMap.get(seg.index) || [];
    if (seg === playerSeg) {
      // No segmento do jogador: carros à frente, jogador, carros atrás
      const ahead = (c) => wrapDelta(c.z - playerZ, t.length) > 0;
      if (visible) cars.filter(ahead).forEach((c) => drawCar(c, seg));
      drawPlayer();
      if (visible) cars.filter((c) => !ahead(c)).forEach((c) => drawCar(c, seg));
    } else if (visible) {
      cars.sort((a, b) => wrapDelta(b.z - a.z, t.length)).forEach((c) => drawCar(c, seg));
    }
  }

  if ((game.nitro.active > 0 || game.drafting) && game.state !== 'paused') drawSpeedLines();
  World.overlay();          // poluição de SP, luzes da festa, penumbra do túnel

  // Partículas (poeira, fumaça, faíscas)
  for (const p of game.particles) {
    const sz = p.size || 2;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
  }
}

/* ---------- HUD ---------- */
/** Painel do HUD: fundo escuro translúcido, borda na cor de destaque, brilho em cima e cantos chanfrados */
function panel(x, y, w, h, accent = '#5ab8ff') {
  ctx.fillStyle = 'rgba(4,6,22,0.72)'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 2, y, w - 4, 1); ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
  ctx.fillRect(x, y + 2, 1, h - 4); ctx.fillRect(x + w - 1, y + 2, 1, h - 4);
  ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + w - 2, y + 1, 1, 1); ctx.fillRect(x + 1, y + h - 2, 1, 1); ctx.fillRect(x + w - 2, y + h - 2, 1, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 2, y + 1, w - 4, Math.max(1, Math.floor(h / 3)));
}

function drawHUD() {
  const r = game.race, t = game.track;
  if (!r) return;
  const F = PixelFont;
  const total = r.laps * t.length;
  const field = racers();

  // Topo: nome / volta | progresso | tempo
  const tg = ctx.createLinearGradient(0, 0, 0, 22);
  tg.addColorStop(0, 'rgba(10,14,46,0.92)'); tg.addColorStop(1, 'rgba(4,6,22,0.75)');
  ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 21);
  ctx.fillStyle = '#5ab8ff'; ctx.fillRect(0, 21, W, 1); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 22, W, 1);
  F.draw(ctx, t.name, 4, 3, { color: '#ffd23a' });
  F.draw(ctx, 'VOLTA ' + Math.min(r.lap, r.laps) + '/' + r.laps, 4, 12);
  F.draw(ctx, 'TEMPO', W - 4, 3, { align: 'right', color: '#ffd23a' });
  F.draw(ctx, U.fmtTime(r.playerFinish !== null ? r.playerFinish : r.time), W - 4, 12, { align: 'right' });

  // Barra de progresso com todos os pilotos
  const px = 112, pw = 96, py = 10;
  const prog = (d) => U.limit(d / total, 0, 1);
  ctx.fillStyle = '#000'; ctx.fillRect(px - 1, py - 1, pw + 2, 6);
  ctx.fillStyle = '#4a4a5a'; ctx.fillRect(px, py, pw, 4);
  const done = r.playerFinish !== null ? 1 : prog(r.dist);
  ctx.fillStyle = '#3fd16b'; ctx.fillRect(px, py, Math.round(pw * done), 4);
  for (let l = 1; l < r.laps; l++) { ctx.fillStyle = '#fff'; ctx.fillRect(px + Math.round(pw * l / r.laps), py - 1, 1, 6); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#000' : '#fff';
    ctx.fillRect(px + pw + 2 + i * 2, py - 1 + j * 2, 2, 2);
  }
  for (const c of field) {
    if (c.rival) continue;
    ctx.fillStyle = c.color.body;
    ctx.fillRect(px + Math.round(pw * prog(c.dist)) - 1, py, 2, 4);
  }
  const rv = field.find((c) => c.rival);
  if (rv) {
    const rx = px + Math.round(pw * prog(rv.dist));
    ctx.fillStyle = '#000'; ctx.fillRect(rx - 2, py - 3, 5, 10);
    ctx.fillStyle = rv.color.light; ctx.fillRect(rx - 1, py - 2, 3, 8);
  }
  const mx = px + Math.round(pw * done);
  ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, py - 3, 5, 10);
  ctx.fillStyle = '#d62828'; ctx.fillRect(mx - 1, py - 2, 3, 8);
  F.draw(ctx, 'PROGRESSO', W / 2, 2, { align: 'center', color: '#b9c3ff' });

  // Posição (abaixo do topo, à esquerda)
  const nRacers = field.length + 1;
  panel(2, 24, 70, 22, r.position === 1 ? '#3fd16b' : '#ffd23a');
  F.draw(ctx, 'POS', 5, 27, { color: '#ffd23a' });
  F.draw(ctx, String(r.position), 5, 34, { size: 2, color: r.position === 1 ? '#3fd16b' : '#fff' });
  F.draw(ctx, '/' + nRacers, 13, 39);
  if (rv) {
    F.draw(ctx, rv.name, 69, 27, { align: 'right', color: '#ff8a8a' });
    const ahead = standings().findIndex((e) => e.rival) < r.position - 1;
    F.draw(ctx, ahead ? 'NA FRENTE' : 'ATRAS', 69, 37, { align: 'right', color: ahead ? '#ff8a8a' : '#3fd16b' });
  }

  // Velocímetro (canto inferior esquerdo)
  const kmh = Math.round(game.speed / MAX_SPEED * CONFIG.KMH_AT_MAX);
  panel(2, H - 30, 76, 28, game.nitro.active > 0 ? '#5ad1ff' : '#c8d0f0');
  F.draw(ctx, String(kmh).padStart(3, ' '), 6, H - 27, { size: 3, color: game.nitro.active > 0 ? '#5ad1ff' : '#fff' });
  F.draw(ctx, 'KM/H', 52, H - 17, { color: '#ffd23a' });
  const bars = 12, lit = Math.round(bars * game.speed / game.stats.topSpeed);
  for (let i = 0; i < bars; i++) {
    ctx.fillStyle = i < lit ? (i < 7 ? '#3fd16b' : i < 10 ? '#ffd23a' : '#ff4040') : '#333';
    ctx.fillRect(6 + i * 6, H - 9, 5, 4);
  }

  // Nitro (canto inferior direito)
  const n = game.nitro;
  panel(W - 62, H - 30, 60, 28, '#5ad1ff');
  F.draw(ctx, 'NITRO', W - 58, H - 27, { color: '#5ad1ff' });
  F.draw(ctx, U.isTouch() ? 'N2O' : 'ESPACO', W - 6, H - 27, { align: 'right', color: '#777', shadow: false });
  for (let i = 0; i < game.stats.nitroCharges; i++) {
    const bx = W - 58 + i * 10;
    ctx.fillStyle = '#000'; ctx.fillRect(bx, H - 19, 8, 12);
    ctx.fillStyle = i < n.charges ? '#5ad1ff' : '#2a3550';
    ctx.fillRect(bx + 1, H - 18, 6, 10);
    if (i < n.charges) { ctx.fillStyle = '#d8f4ff'; ctx.fillRect(bx + 2, H - 17, 1, 8); }
  }
  if (n.active > 0) {
    ctx.fillStyle = '#333'; ctx.fillRect(W - 58, H - 5, 52, 2);
    ctx.fillStyle = '#5ad1ff'; ctx.fillRect(W - 58, H - 5, Math.round(52 * n.active / game.stats.nitroDur), 2);
  }

  // Item atual (canto direito, abaixo do tempo), lanche e blitz
  Items.drawHUD(ctx);
  Police.drawHUD(ctx);
  Clara.drawHUD(ctx);         // Clara atrapalhando
  Brides.drawHUD(ctx);        // a esposa torcendo (recompensa de platina)

  // Aviso de terra
  if (findSegment(game.position + PLAYER_Z).dirt && game.state === 'race')
    F.draw(ctx, 'TERRA!', W / 2, 30, { align: 'center', color: '#e3c15a' });

  // Avisos grandes (atingido / acertou / escudo), lista de eventos, alertas
  HudFX.draw(ctx);

  // Textos menores (ultrapassagens, itens pegos, faixas...): com fundo escuro para dar para ler
  game.popups.forEach((pp, i) => {
    const y = 104 - Math.round((1.1 - pp.life) * 8) - i * 12;
    const w = F.width(pp.text) + 8, a = Math.min(1, pp.life / 0.3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(Math.round(W / 2 - w / 2), y - 2, w, 9);
    ctx.fillStyle = pp.color; ctx.fillRect(Math.round(W / 2 - w / 2), y - 2, 1, 9); ctx.fillRect(Math.round(W / 2 + w / 2) - 1, y - 2, 1, 9);
    F.draw(ctx, pp.text, W / 2, y, { align: 'center', color: pp.color });
    ctx.restore();
  });

  // Mensagens centrais
  const vs = game.state === 'paused' ? game.prevState : game.state; // estado visível
  if (vs === 'countdown' || (vs === 'race' && r.goTimer > 0)) {
    drawSemaphore(r, vs);
    if (vs === 'countdown')
      F.draw(ctx, 'OBJETIVO: CHEGUE NA FRENTE DE ' + r.rivalName, W / 2, 50, { align: 'center', color: '#fff' });
    else
      F.draw(ctx, 'VAI!', W / 2, 92, { size: 6, align: 'center', color: '#3fd16b', shadowColor: '#000' });
  }
  if (game.state === 'finished' && !r.shown) {
    F.draw(ctx, isFinalWin() ? 'CAMPEAO!' : 'CHEGADA!', W / 2, 62, { size: 5, align: 'center', color: '#ffd23a', shadowColor: '#c0392b' });
    F.draw(ctx, 'POSICAO: ' + r.position, W / 2, 92, { size: 2, align: 'center', color: r.win ? '#3fd16b' : '#ff7b7b' });
  }
  if (game.state === 'race' && r.lap === r.laps && r.laps > 1 && r.lapTime < 2.5)
    F.draw(ctx, 'ULTIMA VOLTA!', W / 2, 100, { size: 2, align: 'center', color: '#ff7b7b' });
}

/** Semáforo de largada: 3 luzes vermelhas acendem, depois todas verdes */
function drawSemaphore(r, state) {
  const x = W / 2 - 30, y = 58;
  ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, 64, 22);
  ctx.fillStyle = '#222'; ctx.fillRect(x, y, 60, 18);
  ctx.fillStyle = '#444'; ctx.fillRect(x + 28, y + 18, 4, 10);
  const lit = state === 'countdown' ? Math.max(0, 4 - Math.ceil(r.countdown)) : 3;
  const green = state !== 'countdown';
  for (let i = 0; i < 3; i++) {
    const cx = x + 6 + i * 18;
    let col = '#3a1010';
    if (green) col = '#3fd16b';
    else if (i < lit) col = '#ff3030';
    ctx.fillStyle = col;
    ctx.fillRect(cx + 2, y + 3, 8, 12); ctx.fillRect(cx, y + 5, 12, 8);
    if (green || i < lit) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 3, y + 5, 2, 2); }
  }
}

/* ============================================================
 * Loop principal (passo fixo + renderização a cada quadro)
 * ============================================================ */
let lastTime = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  acc += dt;
  while (acc >= STEP) { tick(STEP); acc -= STEP; }

  if (game.state === 'wedding') {
    WeddingScene.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  if (game.state === 'ceremony') {
    CeremonyScene.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  if (game.state === 'steal') {
    StealScene.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  if (game.state === 'secret') {
    SecretScene.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  if (game.state === 'intro') {
    Intro.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  if (game.state === 'cutscene') {
    Cutscene.draw(ctx);
    requestAnimationFrame(frame);
    return;
  }
  ctx.save();
  if (game.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 4));
  render();
  ctx.restore();
  if (game.state === 'finished' && isFinalWin()) { Confetti.draw(ctx); Fireworks.draw(ctx); }
  if (game.flash > 0) { ctx.fillStyle = `rgba(200,240,255,${Math.min(0.6, game.flash * 5)})`; ctx.fillRect(0, 0, W, H); }
  if (game.state !== 'menu') drawHUD();
  if (game.state === 'arrest') Police.drawArrest(ctx);
  requestAnimationFrame(frame);
}

/* ============================================================
 * Diálogos (texto com efeito de máquina de escrever)
 * ============================================================ */
const dlg = { lines: null, i: 0, full: '', shown: 0, timer: null, done: null };
const SPEAKER_COLORS = { murilo: '#ff7b7b', chara: '#7fe09a', dg: '#c8a0ff', angolano: '#ffb27a', boss: '#fff0a0', matt: '#a8c870', alek: '#9fe8f4',
  kazumi: '#ff8a7a', aoi: '#9ad0ff', tanuka: '#ffc890', clara: '#5ae0e8' };

/** Retratos ilustrados (PNG) usam escala suave; os desenhados pelo código, pixelada */
const isIllustrated = (who) => (who === 'murilo' ? !!PLAYER_INFO.image
  : !!((RIVALS[who] && RIVALS[who].image) || (NPCS[who] && NPCS[who].image && !NPCS[who].pixel)));

function setActor(el, who) {
  if (!who) { el.hidden = true; return; }
  el.hidden = false;
  el.src = PORTRAITS[who];
  el.classList.toggle('pixel', !isIllustrated(who));
  el.classList.toggle('noflip', who === 'matt');   // o retrato do Matt já olha para o centro
}

function playDialogue(lines, done) {
  if (!lines || !lines.length) { done(); return; }
  dlg.lines = lines; dlg.i = 0; dlg.done = done;
  // Murilo fica à esquerda; o outro personagem da conversa, à direita
  dlg.left = lines.some((l) => l[0] === 'murilo') ? 'murilo' : null;
  const other = lines.find((l) => l[0] !== 'murilo' && l[0] !== 'narrador');
  dlg.right = other ? other[0] : null;
  setActor(document.getElementById('dlg-left'), dlg.left);
  setActor(document.getElementById('dlg-right'), dlg.right);
  showScreen('dialogue');
  showLine();
}
function showLine() {
  const [who, text] = dlg.lines[dlg.i];
  dlg.full = text.replace(/\{BOSS\}/g, CONFIG.BOSS_NAME);
  dlg.shown = 0;
  const box = document.querySelector('.dlg-box');
  box.classList.toggle('narrator', who === 'narrador');
  box.classList.toggle('right', who !== 'murilo' && who !== 'narrador');
  // Quem fala fica em destaque; o outro escurece
  document.getElementById('dlg-left').classList.toggle('dim', who !== 'murilo');
  document.getElementById('dlg-right').classList.toggle('dim', who === 'murilo' || who === 'narrador');
  const nameEl = document.getElementById('dlg-name');
  nameEl.textContent = speakerName(who);
  nameEl.hidden = who === 'narrador';
  nameEl.style.color = SPEAKER_COLORS[who] || '#ffd23a';
  const textEl = document.getElementById('dlg-text');
  // fala comprida: diminui a letra só o necessário para caber inteira dentro do balão
  for (const fs of [4, 3.6, 3.3, 3, 2.7]) {
    textEl.style.fontSize = fs + 'cqh';
    textEl.textContent = dlg.full;
    if (box.scrollHeight <= box.clientHeight + 1) break;
  }
  textEl.textContent = '';
  clearInterval(dlg.timer);
  dlg.timer = setInterval(() => {
    dlg.shown += 1;
    textEl.textContent = dlg.full.slice(0, dlg.shown);
    if (dlg.shown % 3 === 0 && dlg.full[dlg.shown] !== ' ') AudioFX.tone(who === 'narrador' ? 520 : 760, 0.025, 'square', 0.04);
    if (dlg.shown >= dlg.full.length) clearInterval(dlg.timer);
  }, 24);
}
function advanceDialogue() {
  if (!dlg.lines) return;
  if (dlg.shown < dlg.full.length) {
    dlg.shown = dlg.full.length;
    document.getElementById('dlg-text').textContent = dlg.full;
    clearInterval(dlg.timer);
    return;
  }
  dlg.i++;
  if (dlg.i >= dlg.lines.length) endDialogue();
  else showLine();
}
function endDialogue() {
  clearInterval(dlg.timer);
  const done = dlg.done;
  dlg.lines = null;
  if (done) done();
}

/* ============================================================
 * Telas e menus
 * ============================================================ */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'scr-' + id));
  // Música dos menus em todas as telas fora da corrida
  if (id && id !== 'pause' && id !== 'finish' && id !== 'ending') AudioFX.playMusic('menu');
  if (id === 'credits') { const sv = loadSave() || {}; document.getElementById('btn-replay').hidden = !(sv.finished || sv.unlockAll); }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (id) {
    const first = document.querySelector('#scr-' + id + ' button:not(:disabled):not([hidden]):not([data-nofocus])');
    if (first) first.focus({ preventScroll: true });
  }
}

function goMenu() {
  game.state = 'menu';
  game.race = null;
  game.cars = [];
  game.nitro.active = 0;
  game.padBoost = 0; game.itemBoost = 0; game.shield = 0; game.hornFx = 0;
  Police.stopAll();
  refreshPlayerCar();
  setTrack('c1');
  game.speed = MAX_SPEED * 0.4;
  document.body.classList.remove('racing');
  document.getElementById('btn-continue').disabled = !loadSave();
  if (loadSave()) Achievements.checkSave();       // conquistas de progresso já feito (saves antigos)
  Achievements.refreshMenuButton();
  showScreen('menu');
}

/** Volta ao modo "vitrine" (pista ao fundo) sem corrida */
function toShowroom(trackId) {
  game.state = 'menu';
  game.race = null;
  game.cars = [];
  game.nitro.active = 0;
  game.padBoost = 0; game.itemBoost = 0; game.shield = 0; game.hornFx = 0;
  Police.stopAll();
  document.body.classList.remove('racing');
  if (!game.track || game.track.id !== trackId) { setTrack(trackId); game.speed = MAX_SPEED * 0.4; }
}

/* ---------- Tela de seleção do campeonato ---------- */
function openCampaign(msg) {
  const s = currentSave();
  const lastUnlocked = STAGES.reduce((acc, st, i) => (stageUnlocked(s, i) ? i : acc), 0);
  toShowroom(STAGES[lastUnlocked].tracks[0]);
  const box = document.getElementById('camp-cards');
  const showSecret = !!(s.secretUnlocked || s.unlockAll);
  box.classList.toggle('five', showSecret);
  box.innerHTML = STAGES.map((st, i) => {
    if (st.secret && !showSecret) return '';
    const rv = RIVALS[st.key];
    const unlocked = stageUnlocked(s, i);
    const pips = st.tracks.map((id) => `<i class="${isWon(s, id) ? 'on' : ''}"></i>`).join('');
    return `<button class="card ${unlocked ? '' : 'locked'} ${stageCleared(s, i) ? 'cleared' : ''} ${st.secret ? 'secret' : ''}" data-action="stage" data-stage="${i}" ${unlocked ? '' : 'disabled'}>
      <span class="card-step">${st.secret ? 'SECRETO' : 'ETAPA ' + (i + 1)}</span>
      <img src="${PORTRAITS[st.key]}" style="${unlocked ? portraitCss(st.key) : ''}" alt="">
      <span class="card-name">${unlocked ? rv.name : '???'}</span>
      <span class="card-diff">${unlocked ? st.difficulty : 'BLOQUEADO'}</span>
      <span class="pips">${pips}</span>
    </button>`;
  }).join('');
  document.getElementById('camp-msg').textContent = msg || (s.finished ? 'CAMPEONATO CONCLUÍDO! O CHEVETTE É SEU!' : 'ESCOLHA UMA ETAPA');
  document.getElementById('camp-money').textContent = moneyLabel(s);
  showScreen('campaign');
  const focus = box.querySelector(`[data-stage="${lastUnlocked}"]`);
  if (focus) focus.focus({ preventScroll: true });
}

/* ---------- Tela da etapa (3 corridas) ---------- */
function openStage(si) {
  const s = currentSave();
  const st = STAGES[si];
  game.sel = { si, ri: 0 };
  toShowroom(st.tracks[0]);
  document.getElementById('stage-title').textContent = (st.secret ? 'CHEFE SECRETO' : 'ETAPA ' + (si + 1)) + ' · ' + RIVALS[st.key].name;
  document.getElementById('stage-sub').textContent = st.scenery + ' · DIFICULDADE: ' + st.difficulty;
  document.getElementById('stage-portrait').src = PORTRAITS[st.key];
  paintPortrait(document.getElementById('stage-portrait'), st.key);
  document.getElementById('stage-races').innerHTML = st.tracks.map((id, ri) => {
    const tr = TRACKS[id];
    const ok = raceUnlocked(s, si, ri);
    const won = isWon(s, id);
    const rec = s.bestTimes[id] ? ' · ' + U.fmtTime(s.bestTimes[id]) : '';
    return `<button data-action="race" data-race="${ri}" ${ok ? '' : 'disabled'}>
      ${won ? '★' : ok ? '▶' : '✖'} CORRIDA ${ri + 1}: ${ok ? tr.name : 'BLOQUEADA'}${won ? rec : ''}</button>`;
  }).join('');
  showScreen('stage');
  const next = st.tracks.findIndex((id, ri) => raceUnlocked(s, si, ri) && !isWon(s, id));
  const btn = document.querySelector(`#stage-races [data-race="${next < 0 ? 0 : next}"]`);
  if (btn) btn.focus({ preventScroll: true });
}

/* ---------- Escolha de corrida: diálogo e preparação ---------- */
function selectRace(si, ri) {
  const s = currentSave();
  if (!raceUnlocked(s, si, ri)) { openStage(si); return; }
  const st = STAGES[si];
  game.sel = { si, ri };
  toShowroom(st.tracks[ri]);
  const story = STORY[st.key];
  let lines;
  if (ri === 0 && !s.seen['intro_' + st.key]) {
    lines = story.intro;
    s.seen['intro_' + st.key] = true;
    writeSave(s);
  } else {
    lines = story.pre[ri];
  }
  playDialogue(lines, openPreRace);
}

function openPreRace() {
  const { si, ri } = game.sel;
  const st = STAGES[si];
  const tr = TRACKS[st.tracks[ri]];
  const rv = RIVALS[st.key];
  document.getElementById('pre-stage').textContent = (STAGES[si].secret ? 'DESAFIO SECRETO' : 'ETAPA ' + (si + 1)) + ' · CORRIDA ' + (ri + 1) + ' DE ' + STAGES[si].tracks.length;
  document.getElementById('pre-p2').src = PORTRAITS[st.key];
  paintPortrait(document.getElementById('pre-p2'), st.key);
  document.getElementById('pre-rival').textContent = rv.name;
  document.getElementById('pre-track').textContent = tr.name;
  document.getElementById('pre-desc').textContent = tr.desc;
  const extras = ['ITENS'];
  if (tr.cones) extras.push('CONES');
  if (tr.rocks) extras.push('PEDRAS');
  if (tr.traffic) extras.push('TRÁFEGO');
  if (tr.dirt) extras.push('TERRA');
  if (tr.rivalNitro) extras.push(rv.name + ' USA NITRO');
  document.getElementById('pre-info').textContent =
    tr.laps + ' VOLTAS · 6 PILOTOS' + (extras.length ? ' · ' + extras.join(' · ') : '');
  // Carro recomendado para a etapa: cada item verde (ok) ou vermelho (falta)
  const chk = carCheck(si);
  const items = Object.keys(chk.rec).map((k) => {
    const ok = chk.up[k] >= chk.rec[k];
    return `<span class="${ok ? 'ok' : 'no'}">${ok ? '✔' : '✖'} ${UPGRADES[k].name} ${chk.up[k]}/${chk.rec[k]}</span>`;
  }).join('');
  document.getElementById('pre-car').innerHTML =
    `<div class="pre-car-row"><small>CARRO RECOMENDADO</small>${items}</div>` +
    (chk.missing.length
      ? `<p class="pre-car-msg no">Carro fraco: ${rv.name} vai ser mais rápido que você. Melhore na OFICINA!</p>`
      : `<p class="pre-car-msg ok">Seu carro está pronto para esta etapa.</p>`);
  // Dica da oficina quando há dinheiro para alguma melhoria
  const s = currentSave();
  const canBuy = Object.keys(UPGRADES).some((k) => s.upgrades[k] < UPGRADE_MAX && canAfford(s, UPGRADES[k].costs[s.upgrades[k]]));
  document.getElementById('pre-tip').textContent = canBuy
    ? 'VOCÊ TEM ' + moneyLabel(s) + ' PARA GASTAR NA OFICINA' : 'SALDO: ' + moneyLabel(s);
  showScreen('prerace');
}

/* ============================================================
 * OFICINA: compra de melhorias
 * ============================================================ */
function openGarage(returnTo) {
  if (returnTo) game.garageReturn = returnTo;
  renderGarage();
  showScreen('garage');
}

/** Vitrine da oficina: o carro do Murilo (visto de trás) num elevador, com holofote */
function drawGaragePreview() {
  const cv = document.getElementById('gar-preview');
  if (!cv) return;
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  g.imageSmoothingEnabled = false;
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#141a3a'); bg.addColorStop(1, '#0a0d22');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // parede de azulejo e piso quadriculado da oficina
  g.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 1, h - 30); for (let y = 0; y < h - 30; y += 12) g.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 10) for (let y = h - 30; y < h; y += 10) { g.fillStyle = ((x + y) / 10) % 2 ? '#20264a' : '#2a3260'; g.fillRect(x, y, 10, 10); }
  // holofote
  const sp = g.createRadialGradient(w / 2, h - 30, 4, w / 2, h - 30, 80);
  sp.addColorStop(0, 'rgba(255,240,190,0.35)'); sp.addColorStop(1, 'rgba(255,240,190,0)');
  g.fillStyle = sp; g.fillRect(0, 0, w, h);
  // elevador hidráulico
  g.fillStyle = '#ffd23a'; g.fillRect(w / 2 - 46, h - 24, 92, 4); g.fillStyle = '#1a1a1a'; for (let x = w / 2 - 44; x < w / 2 + 44; x += 8) g.fillRect(x, h - 24, 4, 4);
  g.fillStyle = '#8a8e98'; g.fillRect(w / 2 - 3, h - 20, 6, 20);
  const img = CARS.murilo[1][0], sc = Math.min(3, 74 / img.height), dw = img.width * sc, dh = img.height * sc;   // o carrinho de mão é mais alto
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(w / 2, h - 25, dw * 0.45, 4, 0, 0, Math.PI * 2); g.fill();
  g.drawImage(img, Math.round(w / 2 - dw / 2), h - 24 - dh + sc, dw, dh);
  const car = playerCar(), mv = CUSTOM_OPTIONS[0].values.find((v) => v.id === car.model);
  document.getElementById('gar-model').textContent = mv ? mv.name : '';
}

function renderGarage(focusKey) {
  const s = currentSave();
  const cur = statsFor(s.upgrades);
  const kmh = (st) => Math.round(st.topSpeed / MAX_SPEED * CONFIG.KMH_AT_MAX);
  // Texto do efeito: valor atual -> próximo nível
  const effect = (k, lvl) => {
    const a = statsFor(Object.assign({}, s.upgrades, { [k]: lvl }));
    if (k === 'engine') return kmh(a) + ' KM/H';
    if (k === 'accel') return '0-MÁX ' + (MAX_SPEED / a.accel).toFixed(1) + 's';
    return a.nitroCharges + ' CARGAS · ' + a.nitroDur.toFixed(1) + 's';
  };
  document.getElementById('gar-money').textContent = moneyLabel(s);
  drawGaragePreview();
  // barras com os atributos do carro (o pedaço claro mostra quanto ainda dá para melhorar)
  const maxSt = statsFor({ engine: UPGRADE_MAX, accel: UPGRADE_MAX, nitro: UPGRADE_MAX }), minSt = statsFor(null);
  const bar = (label, val, frac, cls) => `<div class="gst ${cls}"><small>${label}</small><b>${val}</b><span><i style="width:${Math.round(8 + 92 * frac)}%"></i></span></div>`;
  document.getElementById('gar-stats').innerHTML =
    bar('VELOCIDADE MÁXIMA', kmh(cur) + ' km/h', (cur.topSpeed - minSt.topSpeed) / (maxSt.topSpeed - minSt.topSpeed), 'spd') +
    bar('ACELERAÇÃO (0 AO MÁX)', (MAX_SPEED / cur.accel).toFixed(1) + ' s', (cur.accel - minSt.accel) / (maxSt.accel - minSt.accel), 'acc') +
    bar('NITRO', cur.nitroCharges + ' cargas · ' + cur.nitroDur.toFixed(1) + ' s', (cur.nitroCharges + cur.nitroDur - minSt.nitroCharges - minSt.nitroDur) / (maxSt.nitroCharges + maxSt.nitroDur - minSt.nitroCharges - minSt.nitroDur), 'nit');
  // recomendado para a próxima etapa ainda não vencida
  const ni = STAGES.findIndex((st, i) => !stageCleared(s, i) && (!st.secret || s.secretUnlocked));
  const nextSi = ni < 0 ? STAGES.length - 1 : ni;
  const chk = carCheck(nextSi);
  document.getElementById('gar-rec').innerHTML = '<small>RECOMENDADO PARA A ETAPA DE ' + RIVALS[STAGES[nextSi].key].name + ':</small>' +
    Object.keys(chk.rec).map((k) => `<span class="${chk.up[k] >= chk.rec[k] ? 'ok' : 'no'}">${chk.up[k] >= chk.rec[k] ? '✔' : '✖'} ${UPGRADES[k].name} ${chk.rec[k]}</span>`).join('');
  const ICON = { engine: '⚙️', accel: '⚡', nitro: '🔥' };
  document.getElementById('gar-list').innerHTML = Object.keys(UPGRADES).map((k) => {
    const u = UPGRADES[k], lvl = s.upgrades[k];
    const maxed = lvl >= UPGRADE_MAX;
    const cost = maxed ? 0 : u.costs[lvl];
    const pips = Array.from({ length: UPGRADE_MAX }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    const now = effect(k, lvl), next = maxed ? '' : effect(k, lvl + 1);
    const price = maxed ? 'NÍVEL MÁXIMO' : s.infiniteMoney ? 'MELHORAR · GRÁTIS' : 'MELHORAR · ' + fmtMoney(cost);
    return `<div class="upg upg-${k} ${maxed ? 'maxed' : ''}">
      <span class="upg-ico">${ICON[k]}</span>
      <span class="upg-name">${u.name}</span><span class="upg-desc">${u.desc}</span>
      <span class="pips">${pips}</span><span class="upg-lvl">NÍVEL ${lvl} DE ${UPGRADE_MAX}</span>
      <span class="upg-next">${maxed ? now : `${now}<em>▼</em><b>${next}</b>`}</span>
      <button data-action="buy" data-up="${k}" ${maxed ? 'disabled' : ''} class="${!maxed && !canAfford(s, cost) ? 'poor' : ''}">${price}</button>
    </div>`;
  }).join('');
  const btn = document.querySelector(`#gar-list [data-up="${focusKey}"]`) ||
              document.querySelector('#gar-list button:not(:disabled)') ||
              document.querySelector('#scr-garage [data-action="garage-back"]');
  if (btn) btn.focus({ preventScroll: true });
}

function buyUpgrade(k) {
  const s = currentSave();
  const lvl = s.upgrades[k];
  const msg = document.getElementById('gar-msg');
  if (lvl >= UPGRADE_MAX) return;
  const cost = UPGRADES[k].costs[lvl];
  if (!canAfford(s, cost)) {
    AudioFX.error();
    msg.textContent = 'DINHEIRO INSUFICIENTE! FALTAM ' + fmtMoney(cost - s.money) + '.';
    msg.className = 'msg bad';
    return;
  }
  if (!s.infiniteMoney) s.money -= cost;
  s.upgrades[k] = lvl + 1;
  writeSave(s);
  AudioFX.buy();
  msg.textContent = UPGRADES[k].name + ' MELHORADO PARA O NÍVEL ' + (lvl + 1) + '!';
  msg.className = 'msg';
  Achievements.event('upgrade');
  renderGarage(k);
}

/* ============================================================
 * PERSONALIZAR CARRO (dentro da oficina)
 * ============================================================ */
function openCustomize() {
  renderCustomize();
  showScreen('custom');
  // anima a prévia: neon pulsando e luz de freio piscando de vez em quando
  clearInterval(previewTimer);
  previewTimer = setInterval(() => {
    if (!isActive('custom')) { clearInterval(previewTimer); previewTimer = null; return; }
    previewBrake = Math.floor(performance.now() / 900) % 3 === 0;
    drawCustomPreview();
  }, 40);
  const first = document.querySelector('#cust-opts button');
  if (first) first.focus({ preventScroll: true });
}

/** Grupos e ícones das opções da personalização */
const CUST_GROUPS = [
  { title: '🚗 CARROCERIA', keys: ['model', 'color', 'stripe', 'stripeColor', 'glass'] },
  { title: '🔩 PEÇAS', keys: ['spoiler', 'roof', 'exhaust'] },
  { title: '✨ ESTILO', keys: ['neon', 'decal', 'antenna', 'fire'] },
];
const CUST_ICONS = { model: '🚘', color: '🎨', stripe: '〰️', stripeColor: '🖌️', glass: '🪟', spoiler: '🪽', roof: '🧳', exhaust: '💨', neon: '💡', decal: '⭐', antenna: '🚩', fire: '🔥' };

function renderCustomize(focusSel) {
  const car = playerCar(), s = loadSave();
  const row = (o) => {
    const v = customValue(car, o.key);
    const sw = v.c ? `<i class="swatch" style="background:${v.c}"></i>` : '';
    const open = o.values.filter((x) => partUnlocked(s, x));
    const locked = o.values.filter((x) => !partUnlocked(s, x));
    const allLocked = open.length <= 1 && locked.length > 0;          // só o valor padrão disponível
    const disabled = allLocked || (o.key === 'stripeColor' && car.stripe === 'none');
    const idx = open.findIndex((x) => x.id === v.id);
    const value = allLocked
      ? `<span class="cust-lock">🔒 ${unlockText(locked[0].unlock)}</span>`
      : `${sw}<span class="cust-name">${v.name}</span>` +
        (open.length > 1 ? `<span class="cust-count">${idx + 1}/${open.length}</span>` : '') +
        (locked.length ? `<span class="cust-more" title="mais opções bloqueadas">+${locked.length}🔒</span>` : '');
    const arrow = (d, ch) => (allLocked ? '<span class="cust-gap"></span>'
      : `<button data-action="cust" data-opt="${o.key}" data-dir="${d}" ${disabled ? 'disabled' : ''}>${ch}</button>`);
    return `<div class="cust-row ${disabled ? 'off' : ''} ${allLocked ? 'locked' : ''}">
      <span class="cust-label"><i class="cust-ico">${CUST_ICONS[o.key] || '•'}</i>${o.label}</span>
      ${arrow(-1, '◀')}
      <span class="cust-value">${value}</span>
      ${arrow(1, '▶')}
    </div>`;
  };
  const byKey = Object.fromEntries(CUSTOM_OPTIONS.map((o) => [o.key, o]));
  const used = new Set();
  let html = '';
  for (const gr of CUST_GROUPS) {
    const opts = gr.keys.map((k) => byKey[k]).filter(Boolean);
    if (!opts.length) continue;
    html += `<div class="cust-group">${gr.title}</div>` + opts.map((o) => (used.add(o.key), row(o))).join('');
  }
  const rest = CUSTOM_OPTIONS.filter((o) => !used.has(o.key));     // opção nova sem grupo: vai no fim
  if (rest.length) html += rest.map(row).join('');
  document.getElementById('cust-opts').innerHTML = html;
  // contagem e próximo desbloqueio
  const all = CUSTOM_OPTIONS.flatMap((o) => o.values.filter((v) => v.unlock));
  const reqs = [...new Set(all.map((v) => v.unlock))];
  const got = reqs.filter((r) => partUnlocked(s, { unlock: r })).length;
  const order = STAGES.flatMap((st) => st.tracks).concat(['finished']);
  const next = order.find((r) => reqs.includes(r) && !partUnlocked(s, { unlock: r }));
  const pct = reqs.length ? Math.round((got / reqs.length) * 100) : 100;
  document.getElementById('cust-next').innerHTML =
    `<div class="cn-head"><span>🏆 RECOMPENSAS</span><b>${got}/${reqs.length}</b></div>` +
    `<div class="cn-bar"><i style="width:${pct}%"></i></div>` +
    (next ? `<div class="cn-next">PRÓXIMA: <b>${rewardsFor(next).join(', ')}</b></div><div class="cn-how">🔒 ${unlockText(next)}</div>`
          : '<div class="cn-next"><b>TUDO DESBLOQUEADO!</b></div>');
  const m = customValue(car, 'model');
  document.getElementById('cust-model').textContent = m ? m.name : '';
  drawCustomPreview();
  if (focusSel) { const b = document.querySelector(focusSel); if (b) b.focus({ preventScroll: true }); }
}

/** Prévia do carro, visto de trás, num estúdio com holofote e plataforma giratória */
function drawCustomPreview() {
  const cv = document.getElementById('cust-preview');
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const w = cv.width, h = cv.height, t = performance.now() / 1000;
  // parede do estúdio + chão
  const wall = g.createLinearGradient(0, 0, 0, h * 0.62);
  wall.addColorStop(0, '#0c1030'); wall.addColorStop(1, '#262a5a');
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h * 0.62);                // painéis da parede
  const floorY = Math.round(h * 0.62);
  const fl = g.createLinearGradient(0, floorY, 0, h);
  fl.addColorStop(0, '#2a2a36'); fl.addColorStop(1, '#14141c');
  g.fillStyle = fl; g.fillRect(0, floorY, w, h - floorY);
  g.fillStyle = '#5ab8ff'; g.fillRect(0, floorY, w, 1);
  // holofote
  const cone = g.createLinearGradient(0, 0, 0, h);
  cone.addColorStop(0, 'rgba(255,240,190,0.28)'); cone.addColorStop(1, 'rgba(255,240,190,0.02)');
  g.fillStyle = cone;
  g.beginPath(); g.moveTo(w / 2 - 10, 0); g.lineTo(w / 2 + 10, 0); g.lineTo(w / 2 + w * 0.36, h); g.lineTo(w / 2 - w * 0.36, h); g.closePath(); g.fill();
  g.fillStyle = '#3a3a46'; g.fillRect(w / 2 - 12, 0, 24, 5); g.fillStyle = '#fff2b0'; g.fillRect(w / 2 - 8, 5, 16, 2);
  // carro: escala inteira que cabe com folga
  const img = CARS.murilo[1][previewBrake ? 1 : 0];
  const sc = Math.max(1, Math.min(3, Math.floor(Math.min((w * 0.66) / img.width, (h * 0.62) / img.height))));
  const dw = img.width * sc, dh = img.height * sc;
  const x = Math.round(w / 2 - dw / 2), y = h - dh - 22;
  // plataforma giratória (luzinhas correndo na borda)
  const px = w / 2, py = h - 22, rx = dw * 0.68, ry = 9;
  g.fillStyle = '#0a0a12'; g.beginPath(); g.ellipse(px, py + 3, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a4a5a'; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5e5e70'; g.beginPath(); g.ellipse(px, py - 1, rx - 4, ry - 3, 0, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + t * 0.8;
    if (Math.sin(a) < 0) continue;                                              // só a metade da frente
    g.fillStyle = k % 2 ? '#ffd23a' : '#5ab8ff';
    g.fillRect(Math.round(px + Math.cos(a) * (rx - 2)) - 1, Math.round(py + Math.sin(a) * (ry - 1)) - 1, 2, 2);
  }
  drawNeon(w / 2, py - 2, dw, g);
  // nitro em ciclos: acende forte, segura e diminui (mostra bem a cor escolhida)
  const fire = window.playerFire, pal = firePal(fire);
  const ph = t % 3.2, power = ph < 0.25 ? ph / 0.25 : ph < 2.2 ? 1 : ph < 2.6 ? 1 - (ph - 2.2) / 0.4 : 0;
  const groundY = y + dh;
  if (power > 0) {                                                             // chão iluminado pela cor do fogo
    g.save(); g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(w / 2, groundY, 2, w / 2, groundY, dw * 0.9);
    gl.addColorStop(0, hexA(pal[1], 0.45 * power)); gl.addColorStop(1, hexA(pal[2], 0));
    g.fillStyle = gl; g.fillRect(0, floorY, w, h - floorY);
    g.restore();
  }
  if (power > 0) {
    // fogo nos pneus: chamas animadas subindo do chão ATRÁS das rodas (as rodas continuam aparecendo)
    const fr = World.fireSprites(fire), fk = Math.floor(t * 14);
    for (const [fx, side] of [[0.12, -1], [0.88, 1]]) {
      const f = fr[(fk + (side > 0 ? 1 : 0)) % fr.length];
      const fw = f.width * sc * 0.75, fh = f.height * sc * 0.95 * power * (0.9 + Math.sin(t * 30 + side) * 0.1);
      g.drawImage(f, Math.round(x + fx * dw - fw / 2 + side * 3 * sc), Math.round(groundY - fh), Math.round(fw), Math.round(fh));
    }
  }
  g.drawImage(img, x, y, dw, dh);
  if (power > 0) {
    // chamas dos escapamentos (as mesmas da corrida), crescendo com o nitro
    drawFlames(x, y + dh - Math.round(24 * sc), sc, fire, g);
    // fagulhas subindo
    for (let k = 0; k < 10; k++) {
      const life = (t * 1.6 + k * 0.137) % 1, side = k % 2 ? 1 : -1;
      const ex = x + (side > 0 ? 0.9 : 0.1) * dw + Math.sin(k * 7.3 + t * 3) * 6 + side * life * 10;
      const ey = groundY - life * dh * 0.9;
      g.fillStyle = hexA(life < 0.4 ? pal[0] : pal[1], (1 - life) * power);
      g.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
  }
  // etiqueta da cor do fogo
  const nm = 'NITRO ' + ((fire && fire.name) || '');
  g.font = 'bold 9px monospace'; const tw = g.measureText(nm).width + 10;
  g.fillStyle = 'rgba(5,7,26,0.75)'; g.fillRect(6, 12, tw, 13);
  g.fillStyle = pal[2]; g.fillRect(6, 12, 3, 13);
  g.fillStyle = power > 0 ? pal[0] : '#8a96d8'; g.fillText(nm, 12, 22);
}
let previewBrake = false, previewTimer = null;

function changeCustom(key, dir) {
  const s = currentSave();
  const opt = CUSTOM_OPTIONS.find((o) => o.key === key);
  const open = opt.values.filter((v) => partUnlocked(s, v));      // só circula entre os desbloqueados
  const i = open.findIndex((v) => v.id === s.car[key]);
  s.car[key] = open[(Math.max(0, i) + dir + open.length) % open.length].id;
  writeSave(s);
  refreshPlayerCar();
  renderCustomize(`#cust-opts [data-opt="${key}"][data-dir="${dir}"]`);
}

function randomCustom() {
  const s = currentSave();
  for (const o of CUSTOM_OPTIONS) s.car[o.key] = pick(Math.random, o.values.filter((v) => partUnlocked(s, v))).id;
  writeSave(s);
  refreshPlayerCar();
  AudioFX.buy();
  renderCustomize('#scr-custom [data-action="cust-random"]');
}

function closeGarage() {
  if (game.garageReturn === 'prerace') openPreRace();
  else openCampaign();
}

/* ---------- Grande final: cena da entrega das chaves + créditos ---------- */
function startCutscene() {
  game.state = 'cutscene';
  game.race = null;
  game.cars = [];
  game.nitro.active = 0;
  document.body.classList.remove('racing');
  showScreen(null);
  Cutscene.start(() => {
    const s = currentSave();
    if (s.secretUnlocked) { showEnding(); return; }
    // primeira vez: cena de suspense + conversa com o chefe secreto
    game.state = 'secret';
    SecretScene.start(() => {
      const s2 = currentSave(); s2.secretUnlocked = true; writeSave(s2);
      game.state = 'menu'; toShowroom('s1');
      playDialogue(STORY.alek.reveal, () => openCampaign('CHEFE SECRETO DESBLOQUEADO: ALEK!'));
    });
  });
}

/** Tela final fixa (depois dos créditos) */
function showEnding() {
  toShowroom('b3');
  const row = document.getElementById('end-portraits');
  row.innerHTML = ['clara', 'chara', 'dg', 'murilo', 'angolano', 'boss', 'alek', 'matt']   // todos os amigos (menos as pretendentes)
    .map((k) => `<img src="${PORTRAITS[k]}" class="${k === 'murilo' ? 'hero' : ''}" style="${portraitCss(k)}" alt="">`).join('');
  showScreen('ending');
}

/** Corrida atual é a vitória na Grande Final? */
const isFinalWin = () => game.race && game.race.win && game.track.id === STAGES.find((s) => s.key === 'boss').tracks[2];

function pause() {
  if (game.state !== 'race' && game.state !== 'countdown') return;
  game.prevState = game.state;
  game.state = 'paused';
  AudioFX.sirenStop();
  showScreen('pause');
}
function resume() {
  if (game.state !== 'paused') return;
  game.state = game.prevState;
  if (game.race && game.race.blitz && game.race.blitz.active) AudioFX.sirenStart();   // volta a sirene
  showScreen(null);
}

/** Botão que pede confirmação com um segundo clique */
function confirmTwice(btn, label, fn) {
  if (btn.dataset.armed) {
    delete btn.dataset.armed;
    btn.textContent = btn.dataset.label;
    fn();
  } else {
    btn.dataset.label = btn.textContent;
    btn.dataset.armed = '1';
    btn.textContent = label;
    setTimeout(() => {
      if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; }
    }, 3000);
  }
}

function applySettingsUI() {
  document.getElementById('btn-audio').textContent = 'EFEITOS SONOROS: ' + (settings.audio ? 'LIGADOS' : 'DESLIGADOS');
  document.getElementById('btn-music').textContent = 'MÚSICA: ' + (settings.music ? 'LIGADA' : 'DESLIGADA');
  const tl = { auto: 'AUTO', on: 'LIGADOS', off: 'DESLIGADOS' }[settings.touch];
  document.getElementById('btn-touch').textContent = 'CONTROLES NA TELA: ' + tl;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const on = settings.touch === 'on' || (settings.touch === 'auto' && coarse);
  document.body.classList.toggle('touch-on', on);
}

const ACTIONS = {
  new(btn) {
    const start = () => { writeSave(newSave()); refreshPlayerCar(); playDialogue(STORY.opening, () => openCampaign()); };
    if (loadSave()) confirmTwice(btn, 'APAGAR SAVE ATUAL?', start);
    else start();
  },
  continue() { if (loadSave()) openCampaign(); },
  options() { document.getElementById('opt-msg').textContent = ''; applySettingsUI(); showScreen('options'); },
  admin() { Admin.open(); },
  'admin-back'() { document.getElementById('opt-msg').textContent = ''; applySettingsUI(); showScreen('options'); },
  credits() { showScreen('credits'); },
  trophies() { Achievements.checkSave(); Achievements.renderRoom(); showScreen('trophies'); },
  'claim-reward'() { Brides.claim(); },
  'pick-bride'(btn) { Brides.choose(btn.dataset.bride); },
  'replay-wedding'() { const s = currentSave(); if (s.spouse) Brides.wedding(s.spouse); },
  'brides-back'() { ACTIONS.trophies(); },
  back() { goMenu(); },
  campaign() { openCampaign(); },
  stage(btn) { openStage(Number(btn.dataset.stage)); },
  race(btn) { selectRace(game.sel.si, Number(btn.dataset.race)); },
  'stage-back'() { openStage(game.sel.si); },
  go() { startRace(); },
  skip() { endDialogue(); },
  next() { afterWin(); },
  resume() { resume(); },
  restart() { startRace(); },
  menu() { goMenu(); },
  'toggle-audio'() {
    settings.audio = !settings.audio;
    AudioFX.setEnabled(settings.audio);
    Store.set(CONFIG.SETTINGS_KEY, settings);
    applySettingsUI();
  },
  'toggle-music'() {
    settings.music = !settings.music;
    AudioFX.setMusic(settings.music);
    Store.set(CONFIG.SETTINGS_KEY, settings);
    applySettingsUI();
  },
  garage(btn) { openGarage(btn.dataset.from || 'campaign'); },
  'replay-final'() { startCutscene(); },
  bribe(btn) { Police.choose(btn.dataset.kind); },
  'infinite-money'() {
    const s = currentSave();
    s.infiniteMoney = !s.infiniteMoney;
    writeSave(s);
    applySettingsUI();
    document.getElementById('opt-msg').textContent = s.infiniteMoney
      ? 'DINHEIRO INFINITO LIGADO! MELHORIAS DE GRAÇA NA OFICINA.' : 'DINHEIRO INFINITO DESLIGADO.';
  },
  'unlock-all'() {
    const s = currentSave();
    s.unlockAll = !s.unlockAll;
    writeSave(s);
    applySettingsUI();
    document.getElementById('opt-msg').textContent = s.unlockAll
      ? 'TODAS AS FASES LIBERADAS! VEJA EM CONTINUAR.' : 'FASES VOLTARAM A SER LIBERADAS POR VITÓRIA.';
  },
  'garage-back'() { closeGarage(); },
  customize() { openCustomize(); },
  cust(btn) { changeCustom(btn.dataset.opt, Number(btn.dataset.dir)); },
  'cust-random'() { randomCustom(); },
  'cust-done'() { openGarage(); },
  buy(btn) { buyUpgrade(btn.dataset.up); },
  'toggle-touch'() {
    settings.touch = { auto: 'on', on: 'off', off: 'auto' }[settings.touch];
    Store.set(CONFIG.SETTINGS_KEY, settings);
    applySettingsUI();
  },
  erase(btn) {
    confirmTwice(btn, 'TEM CERTEZA? CLIQUE DE NOVO', () => {
      Store.del(CONFIG.SAVE_KEY);
      applySettingsUI();
      document.getElementById('opt-msg').textContent = 'PROGRESSO APAGADO.';
    });
  },
};

/* ============================================================
 * Entrada: teclado, botões e toque
 * ============================================================ */
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const isActive = (id) => document.getElementById('scr-' + id).classList.contains('active');

function bindInput() {
  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.id === 'adm-input') return;   // digitando no console ADM
    AudioFX.init();
    const st = game.state;
    // Animação da prisão: Enter / Espaço / Esc avançam
    if (st === 'arrest') {
      if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape' || e.code === 'NumpadEnter') && !e.repeat) Police.skipArrest();
      e.preventDefault();
      return;
    }
    // Cena final: Enter / Espaço / Esc pulam para os créditos (e depois para o fim)
    if (st === 'cutscene') {
      if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape' || e.code === 'NumpadEnter') && !e.repeat) Cutscene.skip();
      e.preventDefault();
      return;
    }
    // Diálogo: Enter / Espaço avançam, Esc pula
    if (dlg.lines && isActive('dialogue')) {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) advanceDialogue(); }
      else if (e.code === 'Escape') { e.preventDefault(); endDialogue(); }
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (st === 'race' || st === 'countdown') pause();
      else if (st === 'paused') resume();
      else if (isActive('options') || isActive('credits')) goMenu();
      else if (isActive('stage')) openCampaign();
      else if (isActive('prerace')) openStage(game.sel.si);
      else if (isActive('garage')) closeGarage();
      else if (isActive('custom')) openGarage();
      else if (isActive('campaign')) goMenu();
      e.preventDefault();
      return;
    }
    if (e.code === 'Space' && (st === 'race' || st === 'countdown')) {
      if (!e.repeat) useNitro();
      e.preventDefault();
      return;
    }
    // Usar item: E, X ou Shift
    if ((e.code === 'KeyE' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && (st === 'race' || st === 'countdown')) {
      if (!e.repeat) Items.usePlayer();
      e.preventDefault();
      return;
    }
    const k = KEYMAP[e.code];
    if (k && (st === 'race' || st === 'countdown')) {
      keys[k] = true;
      e.preventDefault();
      return;
    }
    // Navegação nos menus com setas
    const active = document.querySelector('.screen.active');
    const nav = { ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1 };
    if (active && nav[e.code]) {
      const btns = [...active.querySelectorAll('button:not(:disabled):not([hidden]):not([data-nofocus])')];
      if (!btns.length) return;
      let i = btns.indexOf(document.activeElement);
      i = i < 0 ? 0 : (i + nav[e.code] + btns.length) % btns.length;
      btns[i].focus();
      e.preventDefault();
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) keys[k] = false;
  });
  window.addEventListener('blur', () => {
    Object.keys(keys).forEach((k) => (keys[k] = false));
    pause();
  });

  document.addEventListener('click', (e) => {
    if (game.state === 'cutscene') { AudioFX.init(); Cutscene.skip(); return; }
    if (game.state === 'arrest') { AudioFX.init(); Police.skipArrest(); return; }
    const b = e.target.closest('button[data-action]');
    if (b && !b.disabled) {
      AudioFX.init();
      AudioFX.click();
      ACTIONS[b.dataset.action](b);
      return;
    }
    // Clique em qualquer lugar do diálogo avança
    if (dlg.lines && isActive('dialogue') && e.target.closest('#scr-dialogue')) {
      AudioFX.init();
      advanceDialogue();
    }
  });

  // Controles na tela
  document.querySelectorAll('#touch .tbtn').forEach((b) => {
    const k = b.dataset.key;
    const down = (e) => {
      e.preventDefault();
      AudioFX.init();
      if (k === 'pause') { pause(); return; }
      if (k === 'nitro') { useNitro(); return; }
      if (k === 'item') { Items.usePlayer(); return; }
      keys[k] = true; b.classList.add('held');
      if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
    };
    const up = (e) => { e.preventDefault(); if (k in keys) { keys[k] = false; b.classList.remove('held'); } };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
}

init();
