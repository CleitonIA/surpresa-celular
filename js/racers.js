'use strict';
/* ============================================================
 * Pilotos: rivais principais, figurantes, tráfego e retratos.
 * A aparência de cada amigo fica em "portrait" (usada no retrato
 * dos diálogos e no boneco da cena final). Opções:
 *   hairStyle: short | fade | cap | spiky | long    (cap: cor do boné)
 *   chubby: true (rosto mais cheio)
 *   glasses: thin | thick | shades
 *   facial: stubble | goatee | beard | mustache | mustacheLight
 *   earring / chain: true
 *   outfit: tee (shirt) | puffer (jacket, inner) | racing (jacket, accent, inner)
 *   mouth: smile | grin | smirk | neutral
 * ============================================================ */

/* "image": retrato ilustrado (PNG transparente em assets/portraits/).
 * Se não houver, o jogo usa o retrato desenhado pelo código ("portrait"). */
const PLAYER_INFO = {
  name: 'MURILO',
  image: 'assets/portraits/murilo.png',
  color: { body: '#d62828', dark: '#8c1414', light: '#ff7b7b' },
  // (igual à imagem nova) cabelo penteado para trás com laterais raspadas, pele clara,
  // rosto cheio, barba rala, leve sorriso, camiseta preta lisa
  portrait: {
    bg: '#c0392b', skin: '#eaa87a', hair: '#1e1410', hairStyle: 'slick', chubby: true,
    facial: 'stubble', outfit: 'tee', shirt: '#161616', mouth: 'smile',
  },
};

/** Velocidade (top) e nitro de cada corrida ficam em TRACKS (track.js) */
const RIVALS = {
  chara: {
    name: 'CHARA',
    image: 'assets/portraits/chara.png',
    // Brasília amarela
    color: { body: '#f2c230', dark: '#a8800e', light: '#ffe680' }, style: 'brasilia', carOpt: { antenna: 'pride', decal: 'prideheart' }, accel: 5.6,
    // (igual à imagem) cabelo ondulado castanho com laterais raspadas, óculos de aro fino,
    // cavanhaque, jaqueta verde-oliva aberta, camiseta cinza e broche de arco-íris
    portrait: {
      bg: '#2e9e4f', skin: '#dd955c', hair: '#4a2a1a', hairStyle: 'curly',
      glasses: 'thin', facial: 'goatee', pin: true,
      outfit: 'jacket', jacket: '#4e4a2a', inner: '#a0a0a0', mouth: 'smirk',
    },
  },
  dg: {
    name: 'DG',
    image: 'assets/portraits/dg.png',
    // Chevette todo preto, estilo "Tubarão", com rodas cromadas
    color: { body: '#24252e', dark: '#0c0c12', light: '#5a5c6c' }, style: 'chevette', carOpt: { rims: true }, accel: 5.3,
    // (igual à imagem) cabelo curto com degradê, óculos de aro escuro, bigode e cavanhaque,
    // jaqueta puffer preta com camiseta preta
    portrait: {
      bg: '#5a2aa0', skin: '#dd955c', hair: '#1e1410', hairStyle: 'fade',
      glasses: 'thick', facial: 'goatee',
      outfit: 'puffer', jacket: '#22202c', inner: '#141414', mouth: 'neutral',
    },
  },
  angolano: {
    name: 'ANGOLANO',
    image: 'assets/portraits/angolano.png',
    // Fusca preto
    color: { body: '#24252c', dark: '#0c0c10', light: '#5a5c6a' }, style: 'fusca', accel: 5.0,
    // (igual à imagem nova) cabelo raspado com degradê, pele morena, rosto cheio,
    // barba rala, cara séria, camiseta preta lisa
    portrait: {
      bg: '#e8a01c', skin: '#c47a4c', hair: '#1a120e', hairStyle: 'buzz', chubby: true,
      facial: 'stubble', outfit: 'tee', shirt: '#161616', mouth: 'neutral',
    },
  },
  boss: {
    get name() { return CONFIG.BOSS_NAME.toUpperCase(); },
    // O Chevette branco (Junior, faixa e para-choques pretos): o prêmio do campeonato
    color: { body: '#e8f0f4', dark: '#a8b6c0', light: '#ffffff' }, style: 'chevette', carOpt: { blackTrim: true }, accel: 4.8,
    image: 'assets/portraits/boss.png',
    // (igual à imagem) cabelo cacheado alto com laterais raspadas, pele morena clara,
    // bigode fino e cavanhaque, olhar confiante, blusa preta de gola alta
    portrait: {
      bg: '#8a6a0a', skin: '#d08858', hair: '#3a1e14', hairStyle: 'curly',
      facial: 'goatee', outfit: 'tee', shirt: '#141414', turtleneck: true, mouth: 'smirk',
    },
  },
  /* CHEFE SECRETO (desbloqueado depois dos créditos): corre empurrando um carrinho de mão */
  alek: {
    name: 'ALEK',
    image: 'assets/portraits/alek.png',
    color: { body: '#c83a2a', dark: '#7a1a10', light: '#ff7a5a' }, style: 'wheelbarrow', carOpt: { rider: 'alek' }, accel: 3.6,
    // (igual à imagem) chapéu de pescador cinza e preto com cordinha, cabelo cacheado, pele morena,
    // bigodinho e barba rala, camiseta branca
    portrait: {
      bg: '#2a8a9a', skin: '#b8703e', hair: '#3a1e14', hairStyle: 'curly',
      facial: 'stubble', outfit: 'tee', shirt: '#ececec', mouth: 'neutral',
    },
  },
};

/** Personagens que não correm (aparecem em eventos e cenas) */
const NPCS = {
  matt: {
    name: 'MATT',
    image: 'assets/portraits/matt.png',
    // (igual à imagem) boné e camiseta camuflados, óculos de aro preto, barba rala, rosto cheio
    portrait: {
      bg: '#4a5a2a', skin: '#e09a62', hair: '#2a1a10', hairStyle: 'cap', cap: '#4a5a2a', capCamo: true,
      glasses: 'thick', facial: 'stubble', chubby: true,
      outfit: 'camo', shirt: '#4a5a2a', mouth: 'neutral',
    },
  },
};

const FILLERS = [
  { name: 'ZE TURBO',    color: { body: '#1f5a9a', dark: '#0f2e5a', light: '#7fb0e6' }, style: 'opala' },    // Opala
  { name: 'BIA NITRO',   color: { body: '#e3a21a', dark: '#8a5f0a', light: '#ffd77a' }, style: 'kombi' },    // Kombi
  { name: 'TIO FUSCA',   color: { body: '#e8e8e8', dark: '#9a9a9a', light: '#ffffff' }, style: 'fusca' },    // Fusca branco
  { name: 'DONA LURDES', color: { body: '#8e44ad', dark: '#552a6a', light: '#c98fe0' }, style: 'hatch' },    // hatch quadradinho
];

/* Figurantes: a cada corrida são sorteados 4 pilotos diferentes desta lista (o rival da etapa
 * continua sempre o mesmo). Cada um tem um carro "preferido", mas a cor também varia às vezes.
 * Para adicionar pilotos, basta incluir novas linhas. */
const FILLER_POOL = [
  ...FILLERS,
  { name: 'CARECA',       color: { body: '#2e9e4f', dark: '#1a5a2a', light: '#7ad89a' }, style: 'opala' },
  { name: 'JUNINHO',      color: { body: '#e8761c', dark: '#8a4210', light: '#ffb070' }, style: 'sport' },
  { name: 'TONHAO',       color: { body: '#6a4a2a', dark: '#3a2814', light: '#a8805a' }, style: 'kombi' },
  { name: 'DUDA RAIO',    color: { body: '#e85aa8', dark: '#8a2a62', light: '#ffa8d8' }, style: 'hatch' },
  { name: 'BETO PNEU',    color: { body: '#9aa4ae', dark: '#5a6068', light: '#d8dee4' }, style: 'brasilia' },
  { name: 'TATI TURBO',   color: { body: '#1fb8c8', dark: '#0e6a76', light: '#8ae4ee' }, style: 'sport' },
  { name: 'PAULAO',       color: { body: '#2a2c32', dark: '#101114', light: '#62656e' }, style: 'opala' },
  { name: 'NENE',         color: { body: '#f2c230', dark: '#a8800e', light: '#ffe680' }, style: 'fusca' },
  { name: 'FAISCA',       color: { body: '#d62828', dark: '#8c1414', light: '#ff7b7b' }, style: 'sport' },
  { name: 'VOVO ZEZE',    color: { body: '#c8b27a', dark: '#7a6a42', light: '#eee0b0' }, style: 'kombi' },
  { name: 'CIDA',         color: { body: '#7a3cc8', dark: '#42207a', light: '#b88aee' }, style: 'brasilia' },
  { name: 'BIGODE',       color: { body: '#3a5a2a', dark: '#1e3216', light: '#78a060' }, style: 'fusca' },
  { name: 'KIKO',         color: { body: '#1f5fd6', dark: '#10347a', light: '#7aa8f0' }, style: 'hatch' },
  { name: 'MANECO',       color: { body: '#a83a2a', dark: '#5a1e14', light: '#e0806a' }, style: 'opala' },
  { name: 'CHICO PISTAO', color: { body: '#e8e8e8', dark: '#9a9a9a', light: '#ffffff' }, style: 'sport' },
  { name: 'RAFINHA',      color: { body: '#3ab07a', dark: '#1e6a46', light: '#90e4ba' }, style: 'kombi' },
];

let lastFillers = [];   // nomes da corrida anterior (para não repetir a mesma turma em seguida)
/** Sorteia os 4 figurantes de uma corrida, evitando quem correu na anterior */
function pickFillers(rng) {
  const fresh = FILLER_POOL.filter((f) => !lastFillers.includes(f.name));
  const pool = fresh.length >= 4 ? fresh : FILLER_POOL.slice();
  const out = [];
  while (out.length < 4) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  lastFillers = out.map((f) => f.name);
  // às vezes o piloto aparece com o carro de outra cor
  return out.map((f) => {
    if (rng() < 0.6) return f;
    const base = pick(rng, CAR_COLORS).c;
    return Object.assign({}, f, { color: { body: base, dark: Sprites.shade(base, -0.35), light: Sprites.shade(base, 0.4) } });
  });
}

/** Veículos de tráfego (não disputam a corrida) */
const TRAFFIC = [
  { color: { body: '#9aa0a8', dark: '#5a6068', light: '#d0d6de' }, style: 'van' },
  { color: { body: '#6a8a5a', dark: '#3a5a2a', light: '#a0c090' }, style: 'sport' },
  { color: { body: '#f2f2f2', dark: '#9a9a9a', light: '#ffffff' }, style: 'van' },
  { color: { body: '#8a5a3a', dark: '#5a3a22', light: '#c09070' }, style: 'sport' },
];

/** Grid de largada (dist negativa = atrás da linha). */
const GRID = [
  { d: -250, x: -0.5 }, { d: -250, x: 0.5 },
  { d: -1050, x: -0.5 }, { d: -1050, x: 0.5 },
  { d: -1850, x: -0.5 },
];
const PLAYER_GRID = { d: -1850, x: 0.5 };
