'use strict';
/* ============================================================
 * ECONOMIA: dinheiro por corrida e melhorias da oficina.
 * Todos os valores podem ser ajustados aqui.
 * ============================================================ */

/** Prêmio base por colocação (1º ao 6º). Multiplicado pela etapa. */
const PRIZES = [3000, 1800, 1200, 800, 500, 300];
/** Multiplicador por etapa (etapas finais pagam mais) */
const STAGE_PRIZE_MULT = [1, 1.4, 1.8, 2.2, 3];
/** Bônus na primeira vitória de cada pista (por etapa) */
const FIRST_WIN_BONUS = [1500, 2500, 3500, 4500, 10000];

/** Melhorias: 5 níveis cada. costs[n] = preço do nível n+1 */
const UPGRADES = {
  engine: { name: 'MOTOR',  desc: 'VELOCIDADE MÁXIMA',      costs: [3000, 6000, 10000, 15000, 21000] },
  accel:  { name: 'TURBO',  desc: 'ACELERAÇÃO',             costs: [2500, 5000, 8500, 12500, 17000] },
  nitro:  { name: 'NITRO',  desc: 'CARGAS E DURAÇÃO',       costs: [3500, 7000, 11000, 16000, 22000] },
};
const UPGRADE_MAX = 5;

/** Atributos do carro do Murilo a partir dos níveis comprados */
function statsFor(up) {
  up = up || { engine: 0, accel: 0, nitro: 0 };
  return {
    topSpeed: MAX_SPEED * (0.8 + 0.022 * up.engine),           // 240 -> 273 km/h
    accel: MAX_SPEED / (5.2 - 0.45 * up.accel),                // ~5,2s -> ~3s
    nitroCharges: 2 + Math.floor((up.nitro + 1) / 2),          // 2 -> 5 cargas
    nitroDur: 2.5 + 0.2 * up.nitro,                            // 2,5s -> 3,5s
  };
}

/* Carro RECOMENDADO para cada etapa (níveis de MOTOR, TURBO e NITRO).
 * Os rivais são calibrados para quem tem esses níveis: com menos, eles ficam mais rápidos
 * que você (e ainda ganham um pouco de vantagem); com mais, você leva vantagem de verdade.
 * Os valores cabem no dinheiro que se ganha vencendo as etapas anteriores. */
const RECOMMENDED = [
  { engine: 0, accel: 0, nitro: 0 },   // 1. Chara
  { engine: 1, accel: 1, nitro: 1 },   // 2. DG
  { engine: 2, accel: 2, nitro: 1 },   // 3. Angolano
  { engine: 3, accel: 3, nitro: 2 },   // 4. Chefe final
  { engine: 4, accel: 4, nitro: 3 },   // 5. Alek (secreto)
];
/** Compara o carro do jogador com o recomendado da etapa.
 *  deficit: níveis que faltam (motor pesa mais); excessTop: quanto passou do recomendado na velocidade */
function carCheck(si, up) {
  up = up || (currentSave().upgrades) || { engine: 0, accel: 0, nitro: 0 };
  const rec = RECOMMENDED[Math.min(si, RECOMMENDED.length - 1)];
  const miss = (k) => Math.max(0, rec[k] - up[k]);
  const missing = Object.keys(rec).filter((k) => miss(k) > 0).map((k) => `${UPGRADES[k].name} NÍVEL ${rec[k]}`);
  const deficit = miss('engine') + 0.6 * miss('accel') + 0.4 * miss('nitro');
  const excess = Math.max(0, up.engine - rec.engine) + 0.6 * Math.max(0, up.accel - rec.accel) + 0.4 * Math.max(0, up.nitro - rec.nitro);
  return { rec, up, missing, deficit, excess, recTop: 0.8 + 0.022 * rec.engine };
}

/** Prêmio de uma corrida */
function prizeFor(stageIndex, position, firstWin) {
  const base = Math.round(PRIZES[position - 1] * STAGE_PRIZE_MULT[stageIndex]);
  const bonus = firstWin ? FIRST_WIN_BONUS[stageIndex] : 0;
  return { base, bonus, total: base + bonus };
}

/* ============================================================
 * PERSONALIZAÇÃO VISUAL DO CARRO (gratuita, na oficina)
 * Cada opção: lista de valores { id, name, ...dados }
 * ============================================================ */
const CAR_COLORS = [
  { id: 'red',    name: 'VERMELHO', c: '#d62828' },
  { id: 'blue',   name: 'AZUL',     c: '#1f5fd6' },
  { id: 'green',  name: 'VERDE',    c: '#2e9e4f' },
  { id: 'yellow', name: 'AMARELO',  c: '#f2c230' },
  { id: 'orange', name: 'LARANJA',  c: '#e8761c' },
  { id: 'purple', name: 'ROXO',     c: '#7a3cc8' },
  { id: 'pink',   name: 'ROSA',     c: '#e85aa8' },
  { id: 'cyan',   name: 'CIANO',    c: '#1fb8c8' },
  { id: 'white',  name: 'BRANCO',   c: '#e8e8e8' },
  { id: 'silver', name: 'PRATA',    c: '#9aa4ae' },
  { id: 'black',  name: 'PRETO',    c: '#2a2c32' },
];
const STRIPE_COLORS = [
  { id: 'white', name: 'BRANCA', c: '#f4f4f4' },
  { id: 'black', name: 'PRETA', c: '#141414' },
  { id: 'yellow', name: 'AMARELA', c: '#ffd23a' },
  { id: 'red', name: 'VERMELHA', c: '#d62828' },
  { id: 'blue', name: 'AZUL', c: '#2f6fe0' },
  { id: 'gold', name: 'DOURADA', c: '#e3b23a' },
];
const CUSTOM_OPTIONS = [
  { key: 'color',       label: 'COR',          values: CAR_COLORS },
  { key: 'stripe',      label: 'FAIXAS',       values: [{ id: 'none', name: 'NENHUMA' }, { id: 'center', name: 'CENTRAL' }, { id: 'double', name: 'DUPLA' }] },
  { key: 'stripeColor', label: 'COR DA FAIXA', values: STRIPE_COLORS },
  { key: 'spoiler',     label: 'AEROFÓLIO',    values: [{ id: 'none', name: 'NENHUM' }, { id: 'small', name: 'PEQUENO', unlock: 'c2' }, { id: 'big', name: 'GRANDE', unlock: 'c2' }] },
  { key: 'glass',       label: 'VIDROS',       values: [{ id: 'normal', name: 'NORMAL', c: '#1b2a4a' }, { id: 'smoke', name: 'FUMÊ', c: '#0b0b0e' }, { id: 'blue', name: 'AZULADO', c: '#2f5ab0' }] },
  { key: 'neon',        label: 'NEON',         values: [{ id: 'none', name: 'NENHUM' }, ...[{ id: 'blue', name: 'AZUL', c: '#3ab0ff' }, { id: 'green', name: 'VERDE', c: '#3aff8a' }, { id: 'pink', name: 'ROSA', c: '#ff4ad0' }, { id: 'purple', name: 'ROXO', c: '#a04aff' }, { id: 'yellow', name: 'AMARELO', c: '#ffe03a' }].map((v) => Object.assign(v, { unlock: 'a2' }))] },
  { key: 'roof',        label: 'BAGAGEIRO',    values: [{ id: 'none', name: 'NENHUM' }, { id: 'rack', name: 'COM MALA', unlock: 'g1' }] },
  { key: 'exhaust',     label: 'ESCAPAMENTO',  values: [{ id: 'normal', name: 'NORMAL' }, { id: 'sport', name: 'ESPORTIVO', unlock: 'g2' }] },
  { key: 'decal',       label: 'ADESIVO',      values: [
    { id: 'none', name: 'NENHUM' }, { id: 'star', name: 'ESTRELA', unlock: 'c1' },
    { id: 'num', name: 'NÚMERO 7', unlock: 'b1' }, { id: 'bolt', name: 'RAIO', unlock: 'b1' },
    { id: 'skull', name: 'CAVEIRA', unlock: 'b1' }, { id: 'heart', name: 'CORAÇÃO', unlock: 'b1' },
    { id: 'br', name: 'BRASIL', unlock: 'b1' },
    { id: 'prideheart', name: 'CORAÇÃO ARCO-ÍRIS', unlock: 'c3' }, { id: 'pride', name: 'ORGULHO LGBT', unlock: 'c3' },
    { id: 'trans', name: 'BANDEIRA TRANS', unlock: 'c3' }, { id: 'bi', name: 'BANDEIRA BI', unlock: 'c3' },
  ] },
  { key: 'antenna',     label: 'BANDEIRINHA',  values: [
    { id: 'none', name: 'NENHUMA' }, { id: 'br', name: 'BRASIL', unlock: 'c1' },
    { id: 'flag', name: 'CLÁSSICA', unlock: 'b2' }, { id: 'ao', name: 'ANGOLA', unlock: 'b2' },
    { id: 'pt', name: 'PORTUGAL', unlock: 'b2' }, { id: 'chk', name: 'QUADRICULADA', unlock: 'b2' },
    { id: 'pirate', name: 'PIRATA', unlock: 'b2' },
    { id: 'pride', name: 'ARCO-ÍRIS LGBT', unlock: 'c3' }, { id: 'trans', name: 'TRANS', unlock: 'c3' },
    { id: 'bi', name: 'BISSEXUAL', unlock: 'c3' }, { id: 'lesbian', name: 'LÉSBICA', unlock: 'c3' },
  ] },
];

/* Cor do fogo do nitro (escapamento, pneus em chamas e rastro de fogo).
 * pal = [miolo, meio, fora, ponta]; 'rainbow' muda de cor ao longo da chama (orgulho LGBT) */
const FIRE_COLORS = [
  { id: 'normal',  name: 'LARANJA',  c: '#ff7a1a', pal: ['#fff6b0', '#ffb347', '#ff5a1f', '#d62828'] },
  { id: 'blue',    name: 'AZUL',     c: '#3ab0ff', pal: ['#e0f6ff', '#5ad1ff', '#1f6fd6', '#1a3a9a'], unlock: 'a1' },
  { id: 'green',   name: 'VERDE',    c: '#3aff8a', pal: ['#e8ffe0', '#7cfc9a', '#2e9e4f', '#1a5a2a'], unlock: 'g1' },
  { id: 'purple',  name: 'ROXO',     c: '#a04aff', pal: ['#f4e0ff', '#c08aff', '#7a3cc8', '#4a1a7a'], unlock: 'g2' },
  { id: 'pink',    name: 'ROSA',     c: '#ff4ad0', pal: ['#ffe0f4', '#ff8ad8', '#e85aa8', '#a02a6a'], unlock: 'b1' },
  { id: 'white',   name: 'BRANCO',   c: '#e8f0ff', pal: ['#ffffff', '#e8f0ff', '#b8c8e8', '#8898b8'], unlock: 'b3' },
  { id: 'rainbow', name: 'ARCO-IRIS', c: 'linear-gradient(90deg,#e83a3a,#f08a1c,#f2d230,#3aa84a,#2a6ad8,#8a3ac8)', pal: ['#ffffff', '#f2d230', '#e83a3a', '#8a3ac8'], rainbow: true, unlock: 'c3' },
  { id: 'gold',    name: 'DOURADO',  c: '#ffd23a', pal: ['#ffffff', '#fff0a0', '#ffd23a', '#c88a10'], unlock: 's1' },   // prêmio do Alek
];

/* CHEVETTE DOURADO: prêmio por vencer o chefe secreto Alek.
 * Pintura dourada fixa, brilhinhos e um pouco mais rápido que o limite das melhorias. */
const GOLD_CHEVETTE = {
  color: { body: '#e8b830', dark: '#9a6a10', light: '#fff0a0' },
  topBonus: 1.04,      // +4% de velocidade máxima
  accelBonus: 1.06,    // +6% de aceleração
};
CUSTOM_OPTIONS.push(
  { key: 'fire',  label: 'FOGO NITRO',  values: FIRE_COLORS },
);

/* Modelo do carro: um novo a cada rival vencido; o Chevette ao zerar o jogo */
CUSTOM_OPTIONS.unshift({ key: 'model', label: 'MODELO', values: [
  { id: 'sport',    name: 'ESPORTIVO' },
  { id: 'brasilia', name: 'BRASÍLIA', unlock: 'c3' },
  { id: 'opala',    name: 'OPALA',    unlock: 'a3' },
  { id: 'fusca',    name: 'FUSCA',    unlock: 'g3' },
  { id: 'chevette', name: 'CHEVETTE', unlock: 'finished' },
  { id: 'wheelbarrow', name: 'CARRINHO DE MAO', unlock: 's1' },   // prêmio por vencer o chefe secreto
  { id: 'goldchevette', name: 'CHEVETTE DOURADO', unlock: 's1' }, // o grande prêmio do Alek (+4% velocidade)
] });

const DEFAULT_CAR = {
  model: 'sport', color: 'red', stripe: 'none', stripeColor: 'white', spoiler: 'none', glass: 'normal',
  neon: 'none', fire: 'normal', roof: 'none', exhaust: 'normal', decal: 'none', antenna: 'none',
};

/** O item de personalização já foi desbloqueado? */
function partUnlocked(save, v) {
  if (!v.unlock || !save) return !v.unlock;
  if (save.unlockAll) return true;                       // OPÇÕES → LIBERAR TODAS AS FASES libera tudo
  return v.unlock === 'finished' ? !!save.finished : !!save.wins[v.unlock];
}
/** Texto de como desbloquear */
const unlockText = (u) => (u === 'finished' ? 'ZERE O JOGO' : 'VENÇA ' + TRACKS[u].name);

/** Lista de todos os itens que um requisito (pista ou 'finished') desbloqueia */
function rewardsFor(req) {
  const out = [];
  for (const o of CUSTOM_OPTIONS) {
    const vs = o.values.filter((v) => v.unlock === req);
    if (vs.length) out.push(o.key === 'model' ? (vs.length > 1 ? 'MODELOS ' : 'MODELO ') + vs.map((v) => v.name).join(' E ') : o.label + (vs.length > 1 ? ` (${vs.length} OPÇÕES)` : ' ' + vs[0].name));
  }
  return out;
}

/** Valor escolhido de uma opção (objeto da lista) */
function customValue(car, key) {
  const opt = CUSTOM_OPTIONS.find((o) => o.key === key);
  return opt.values.find((v) => v.id === car[key]) || opt.values[0];
}

/** Monta o conjunto de sprites do carro do Murilo a partir da personalização */
function buildPlayerCarSprites(car) {
  const base = customValue(car, 'color').c;
  const gold = car.model === 'goldchevette';
  const col = gold ? GOLD_CHEVETTE.color : { body: base, dark: Sprites.shade(base, -0.35), light: Sprites.shade(base, 0.4) };
  return Sprites.carSet(col, gold ? 'chevette' : (car.model || 'sport'), {
    blackTrim: gold,                                     // dourado com frisos pretos, como o Chevette do Francisco
    stripe: car.stripe,
    stripeColor: customValue(car, 'stripeColor').c,
    spoiler: car.spoiler,
    glass: customValue(car, 'glass').c,
    roof: car.roof,
    exhaust: car.exhaust,
    decal: car.decal,
    antenna: car.antenna,
  });
}

/** Formata dinheiro: $ 12.500 */
const fmtMoney = (v) => '$ ' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
