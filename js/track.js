'use strict';
/* ============================================================
 * Pistas: constantes da estrada pseudo-3D, temas, cenários
 * e as pistas do campeonato.
 * A pista é uma lista de "segmentos" com curva e altura;
 * o renderizador projeta cada segmento na tela.
 * ============================================================ */

const W = 320, H = 240;                 // resolução interna
const SEG_LEN = 200;                    // comprimento de cada segmento
const RUMBLE_LEN = 3;                   // segmentos por faixa de zebra
const ROAD_W = 2000;                    // meia-largura da pista
const FOV = 100;
const CAM_H = 1000;                     // altura da câmera
const DRAW_DIST = 200;                  // segmentos desenhados
const CAM_DEPTH = 1 / Math.tan((FOV / 2) * Math.PI / 180);
const PLAYER_Z = CAM_H * CAM_DEPTH;     // distância câmera -> carro
const HORIZON = H / 2;

/* ============================================================
 * Temas visuais (céu, cores da pista, camadas de fundo)
 * ============================================================ */
const THEMES = {};
function initThemes() {
  const rng = mulberry32(1234);
  THEMES.urban = {
    lanes: 3,
    sky: ['#24448f', '#2f56a3', '#4467b3', '#6a78b8', '#9c86b0', '#cf94a0', '#f0a47e', '#f8c487'],
    light: { road: '#5e5e68', grass: '#8e8e86', rumble: '#e6e6e6', lane: '#e6e6e6' },
    dark: { road: '#585862', grass: '#86867e', rumble: '#c23a3a', lane: null },
    finish: { road: '#1e1e1e', grass: '#8e8e86', rumble: '#e6e6e6', lane: null },
    layers: [
      { img: Sprites.clouds(rng, 640, 50), speed: 0.001, y: 14 },
      { img: Sprites.skyline(rng, 640, 64, '#6f78a8', null, 22, 62), speed: 0.002 },
      { img: Sprites.skyline(rng, 640, 46, '#343b63', '#ffd96a', 10, 44), speed: 0.003 },
    ],
    ground: '#86867e',
  };
  THEMES.highway = {
    lanes: 4,
    sky: ['#2f6fcf', '#3a7ad6', '#4a88dc', '#5c96e2', '#72a6e8', '#8cb8ee', '#a8caf2', '#c6dcf6'],
    light: { road: '#6a6a72', grass: '#5aa848', rumble: '#f2f2f2', lane: '#f2f2f2' },
    dark: { road: '#64646c', grass: '#52a042', rumble: '#9a9a9a', lane: null },
    finish: { road: '#1e1e1e', grass: '#5aa848', rumble: '#f2f2f2', lane: null },
    layers: [
      { img: Sprites.clouds(rng, 640, 50, 'rgba(255,255,255,0.9)'), speed: 0.001, y: 10 },
      { img: Sprites.mountains(rng, 640, 60, '#7f9fc8', '#f2f6ff'), speed: 0.002 },
      { img: Sprites.hills(rng, 640, 36, '#4a9040', '#3a7a34'), speed: 0.003 },
    ],
    ground: '#52a042',
  };
  THEMES.rural = {
    lanes: 2,
    sky: ['#3f7fc8', '#4f8cce', '#649ad2', '#7eaad4', '#9cbad0', '#bcc8c4', '#dcd2b0', '#f2dca0'],
    light: { road: '#7a736c', grass: '#7ab04a', rumble: '#c8b890', lane: '#e8d878' },
    dark: { road: '#746d66', grass: '#70a442', rumble: '#a8986c', lane: null },
    finish: { road: '#1e1e1e', grass: '#7ab04a', rumble: '#c8b890', lane: null },
    dirtLight: { road: '#a8865a', grass: '#7ab04a', rumble: '#8a6a44', lane: null },
    dirtDark: { road: '#9c7c52', grass: '#70a442', rumble: '#7a5c3a', lane: null },
    layers: [
      { img: Sprites.clouds(rng, 640, 50), speed: 0.001, y: 12 },
      { img: Sprites.hills(rng, 640, 54, '#6f9f5a', null), speed: 0.002 },
      { img: Sprites.hills(rng, 640, 34, '#4a8a3a', '#2f6a2a'), speed: 0.003 },
    ],
    ground: '#70a442',
  };
  THEMES.circuit = {
    lanes: 3,
    sky: ['#0a0820', '#120d30', '#1a1240', '#24184e', '#30205c', '#3c2a66', '#4a3470', '#5a3f78'],
    light: { road: '#3e3e48', grass: '#2f7a3a', rumble: '#e6e6e6', lane: '#e6e6e6' },
    dark: { road: '#3a3a44', grass: '#2a6e34', rumble: '#d62828', lane: null },
    finish: { road: '#141414', grass: '#2f7a3a', rumble: '#ffd23a', lane: null },
    layers: [
      { img: Sprites.stars(rng, 640, 70), speed: 0.0005, y: 0 },
      { img: Sprites.skyline(rng, 640, 52, '#1c1a40', '#ffd96a', 14, 50), speed: 0.002 },
      { img: Sprites.hills(rng, 640, 26, '#14301e', null), speed: 0.003 },
    ],
    ground: '#2a6e34',
  };
  THEMES.rural.mud = true;
  World.themes(THEMES, rng);       // São Paulo, Parada e Savana (js/world.js)
}

/* ============================================================
 * Banco de sprites de cenário
 * ============================================================ */
let SCENERY = null;
function initScenery() {
  const rng = mulberry32(99);
  SCENERY = {
    // urbano
    buildings: Array.from({ length: 14 }, () => Sprites.building(rng)),
    houses: Array.from({ length: 5 }, () => Sprites.house(rng)),
    trees: Array.from({ length: 5 }, () => Sprites.tree(rng)),
    lampL: Sprites.lamp(1), lampR: Sprites.lamp(-1),
    billboard: Sprites.billboard(),
    cone: Sprites.cone(),
    turboSign: Sprites.warnSign('turbo'),
    waterSign: Sprites.warnSign('water'),
    mudSign: Sprites.warnSign('mud'),
    // rodovia
    pines: Array.from({ length: 4 }, () => Sprites.pine(rng)),
    bushes: Array.from({ length: 4 }, () => Sprites.bush(rng)),
    guardrail: Sprites.guardrail(),
    signs: [Sprites.roadSign('SAIDA 42', 'CENTRO'), Sprites.roadSign('CHEVETTE', '10 KM'), Sprites.roadSign('MURILO', 'ACELERA')],
    speed110: Sprites.speedSign(110),
    hwBoard: Sprites.billboard('ENCONTRO', 'DO DG', '#f0e6ff', '#44207a', '#7a3cc8'),
    // rural
    ruralTrees: Array.from({ length: 6 }, () => Sprites.tree(rng, ['#3a8a2a', '#4a9a34', '#5f8f2a', '#2f7a2a'])),
    fence: Sprites.fence(), barn: Sprites.barn(), haystack: Sprites.haystack(), cow: Sprites.cow(), rock: Sprites.rock(),
    ruralBoard: Sprites.billboard('CAFE DO', 'ANGOLANO', '#f6ecd0', '#5a3a22', '#e8761c'),
    // circuito
    grandstands: Array.from({ length: 3 }, () => Sprites.grandstand(rng)),
    tower: Sprites.lightTower(),
    tires: Sprites.tires(),
    flags: ['#d62828', '#ffd23a', '#2f62c9', '#2e9e4f', '#ffffff'].map((c) => Sprites.flagPole(c)),
    finalBoard: Sprites.billboard('GRANDE', 'FINAL', '#1d2b6b', '#ffd23a', '#ffd23a'),
    // pórticos por tema
    arches: {
      urban: Sprites.arch('LARGADA  CHEGADA', '#1d2b6b'),
      highway: Sprites.arch('LARGADA  CHEGADA', '#1e7a3e'),
      rural: Sprites.arch('LARGADA  CHEGADA', '#7a4a22'),
      circuit: Sprites.arch('GRANDE FINAL', '#8c1414'),
    },
  };
  World.scenery(SCENERY);
}

/* ============================================================
 * Decoração por tema
 * put(índice, sprite, offset, opções)
 * offset: <0 lado esquerdo, >0 lado direito (1 = borda da pista)
 * ============================================================ */
const DECORATORS = {
  urban(segs, rng, put) {
    for (let i = 10; i < segs.length; i++) {
      if (i % 16 === 0) { put(i, SCENERY.lampL, -1.25); put(i, SCENERY.lampR, 1.25); }
      if (i % 10 === 3 && rng() < 0.9)
        put(i, rng() < 0.72 ? pick(rng, SCENERY.buildings) : pick(rng, SCENERY.houses), -(1.7 + rng() * 0.6));
      if (i % 10 === 8 && rng() < 0.9)
        put(i, rng() < 0.72 ? pick(rng, SCENERY.buildings) : pick(rng, SCENERY.houses), 1.7 + rng() * 0.6);
      if (i % 10 === 6 && rng() < 0.25) put(i, pick(rng, SCENERY.trees), rng() < 0.5 ? -1.45 : 1.45);
      if (i % 300 === 150) put(i, SCENERY.billboard, 1.35);
    }
  },
  highway(segs, rng, put) {
    for (let i = 10; i < segs.length; i++) {
      if (i % 5 === 0) { put(i, SCENERY.guardrail, -1.3); put(i, SCENERY.guardrail, 1.3); }
      if (i % 9 === 4 && rng() < 0.8) put(i, rng() < 0.5 ? pick(rng, SCENERY.pines) : pick(rng, SCENERY.trees), -(2.2 + rng() * 1.5));
      if (i % 9 === 7 && rng() < 0.8) put(i, rng() < 0.5 ? pick(rng, SCENERY.pines) : pick(rng, SCENERY.trees), 2.2 + rng() * 1.5);
      if (i % 7 === 2 && rng() < 0.5) put(i, pick(rng, SCENERY.bushes), rng() < 0.5 ? -1.9 : 1.9);
      if (i % 220 === 100) put(i, pick(rng, SCENERY.signs), 1.6);
      if (i % 160 === 40) put(i, SCENERY.speed110, 1.55);
      if (i % 350 === 200) put(i, SCENERY.hwBoard, -1.6);
    }
  },
  rural(segs, rng, put) {
    for (let i = 10; i < segs.length; i++) {
      // árvores bem próximas da estrada: trechos "estreitos"
      if (i % 6 === 0 && rng() < 0.85) put(i, pick(rng, SCENERY.ruralTrees), -(1.2 + rng() * 0.8));
      if (i % 6 === 3 && rng() < 0.85) put(i, pick(rng, SCENERY.ruralTrees), 1.2 + rng() * 0.8);
      if (i % 4 === 1 && Math.floor(i / 120) % 2 === 0) put(i, SCENERY.fence, rng() < 0.5 ? -1.25 : 1.25);
      if (i % 180 === 90) put(i, SCENERY.barn, rng() < 0.5 ? -2.6 : 2.6);
      if (i % 37 === 11 && rng() < 0.7) put(i, SCENERY.haystack, rng() < 0.5 ? -2.2 : 2.2);
      if (i % 53 === 20 && rng() < 0.7) put(i, SCENERY.cow, rng() < 0.5 ? -2.0 : 2.0);
      if (i % 400 === 200) put(i, SCENERY.ruralBoard, 1.5);
    }
  },
  circuit(segs, rng, put) {
    const n = segs.length;
    for (let i = 10; i < n; i++) {
      const frac = i / n;
      if (i % 18 === 0) { put(i, SCENERY.tires, -1.25); put(i, SCENERY.tires, 1.25); }
      if ((frac < 0.22 || frac > 0.85) && i % 6 === 0) {
        put(i, SCENERY.grandstands[i % 3], -1.6);
        put(i, SCENERY.grandstands[(i + 1) % 3], 1.6);
      }
      if (i % 40 === 20) { put(i, SCENERY.tower, -1.5); put(i, SCENERY.tower, 1.5); }
      if (i % 12 === 6) put(i, SCENERY.flags[(i / 12 | 0) % 5], rng() < 0.5 ? -1.35 : 1.35);
      if (i % 9 === 4 && frac >= 0.22 && frac <= 0.85) put(i, pick(rng, SCENERY.pines), rng() < 0.5 ? -(2 + rng()) : 2 + rng());
      if (i % 250 === 125) put(i, SCENERY.finalBoard, 1.5);
    }
  },
};

/* ============================================================
 * As 12 pistas do campeonato
 *  curve: + direita / - esquerda | hill: altura em segmentos
 *  rivalTop / rivalNitro: força do rival nesta corrida
 *  fillerTop: faixa de velocidade dos figurantes
 *  cones / rocks: quantidade de obstáculos na pista
 *  traffic: quantidade de veículos lentos (não disputam)
 *  dirt: trechos de terra (frações da volta)
 * ============================================================ */
const TRACKS = {
  /* ---------- ETAPA 1: CHARA (cidade) ---------- */
  c1: {
    name: 'AVENIDA CENTRAL', theme: 'urban', seed: 7, laps: 2,
    desc: 'PISTA URBANA SIMPLES',
    rivalTop: 0.73, rivalNitro: 0, fillerTop: [0.6, 0.68], cones: 10, traffic: 3,
    layout(b) {
      b.straight(25); b.curve(40, 2); b.straight(35); b.hill(40, 20); b.curve(50, -3, -20);
      b.straight(45); b.road(30, 30, 30, -2, 0); b.road(30, 30, 30, 3, 10); b.road(30, 30, 30, -3, -10);
      b.road(30, 30, 30, 2, 0); b.straight(20); b.road(10, 12, 10, 4, 0); b.road(10, 12, 10, -4, 0); b.straight(20); b.curve(50, 3, 15); b.hill(30, -15);
    },
  },
  c2: {
    name: 'CENTRO HISTORICO', theme: 'urban', seed: 21, laps: 2,
    desc: 'CONES ESPALHADOS PELA PISTA',
    rivalTop: 0.75, rivalNitro: 0, fillerTop: [0.62, 0.7], cones: 32, traffic: 4,
    layout(b) {
      b.straight(20); b.curve(30, -3); b.straight(25); b.curve(35, 3, 10); b.road(25, 25, 25, -3, -10);
      b.straight(30); b.curve(40, 2, 15); b.curve(30, -3, -15); b.straight(30); b.road(25, 25, 25, 3, 0);
      b.curve(40, -2); b.straight(30);
    },
  },
  c3: {
    name: 'PARADA DA PAULISTA', theme: 'pride', seed: 63, laps: 2,
    desc: 'BALADA A CEU ABERTO, BANDEIRAS E MUITA FESTA',
    rivalTop: 0.77, rivalNitro: 0, fillerTop: [0.64, 0.72], cones: 12, traffic: 4,
    layout(b) {
      b.straight(50); b.curve(40, 1); b.straight(60); b.hill(40, 15); b.curve(40, -2, -15); b.straight(50);
      b.tunnel(18, 2); b.road(10, 12, 10, -4, 0); b.road(10, 12, 10, 4, 0); b.curve(50, 2); b.straight(50);
    },
  },
  /* ---------- ETAPA 2: DG (rodovia) ---------- */
  a1: {
    name: 'MARGINAL TIETE', theme: 'sp', seed: 41, laps: 2,
    desc: 'AR POLUIDO E RAMPA SOBRE O RIO TIETE!',
    rivalTop: 0.80, rivalNitro: 0, fillerTop: [0.66, 0.74], cones: 10, traffic: 6,
    layout(b) {
      b.straight(30); b.curve(40, 2); b.straight(15); b.jump(); b.straight(20); b.curve(40, -3, 10);
      b.tunnel(22); b.curve(40, 3, -10); b.straight(30); b.curve(40, -2);
    },
  },
  a2: {
    name: 'SERRA MOVIMENTADA', theme: 'highway', seed: 52, laps: 2,
    desc: 'TRAFEGO INTENSO NA SERRA',
    rivalTop: 0.81, rivalNitro: 1, fillerTop: [0.67, 0.75], traffic: 14, cones: 8,
    layout(b) {
      b.straight(25); b.curve(40, 4, 20); b.tunnel(20, -3); b.straight(15); b.jump('RIO DA SERRA'); b.straight(15); b.curve(40, 3, -20);
      b.curve(40, -4, -20); b.tunnel(15, 2); b.curve(50, 4, 0); b.straight(30); b.road(40, 40, 40, -3, 10);
      b.straight(25);
    },
  },
  a3: {
    name: 'VIADUTO EXPRESSO', theme: 'sp', seed: 33, laps: 2,
    desc: 'ELEVADO DE SAMPA: RETAS LONGAS E TUNEL',
    rivalTop: 0.83, rivalNitro: 1, fillerTop: [0.68, 0.76], traffic: 10, cones: 14,
    layout(b) {
      b.straight(60); b.tunnel(22); b.hill(50, 30); b.curve(60, 2, -30); b.straight(70); b.hill(40, -20);
      b.curve(50, -2, 20); b.straight(30); b.road(10, 12, 10, 5, 0); b.road(10, 12, 10, -5, 0); b.straight(20); b.curve(40, 3, 0); b.straight(40);
    },
  },
  /* ---------- ETAPA 3: ANGOLANO (interior) ---------- */
  g1: {
    name: 'SAVANA DE ANGOLA', theme: 'savanna', seed: 71, laps: 2,
    desc: 'ANIMAIS ATRAVESSAM A PISTA ATRAS DE COMIDA',
    rivalTop: 0.845, rivalNitro: 1, fillerTop: [0.7, 0.78], crossings: [0.3, 0.62, 0.88], rocks: 8,
    layout(b) {
      b.straight(25); b.curve(40, 3, 10); b.curve(40, -4, -10); b.straight(35); b.curve(50, 4, 15);
      b.straight(15); b.road(10, 12, 10, 5, 0); b.road(10, 12, 10, -5, 0); b.curve(40, -3, -15); b.curve(40, 3, 0); b.straight(30); b.road(40, 40, 40, -4, 0);
    },
  },
  g2: {
    name: 'CURVAS DO BAOBA', theme: 'savanna', seed: 82, laps: 2,
    desc: 'CURVAS, PEDRAS, TUNEL E BICHOS NA PISTA',
    rivalTop: 0.855, rivalNitro: 1, fillerTop: [0.71, 0.79], rocks: 16, crossings: [0.4, 0.78],
    layout(b) {
      b.straight(20); b.curve(35, 5, 10); b.curve(35, -5, 0); b.straight(25); b.curve(40, 4, -10);
      b.curve(30, -5, 15); b.straight(20); b.tunnel(14, 2); b.curve(40, 5, -15); b.straight(25); b.curve(35, -4, 0);
      b.straight(30);
    },
  },
  g3: {
    name: 'TERRA VERMELHA', theme: 'savanna', seed: 93, laps: 2,
    desc: 'TERRA VERMELHA E MANADAS ATRAVESSANDO',
    rivalTop: 0.865, rivalNitro: 2, fillerTop: [0.72, 0.8], dirt: [[0.15, 0.4], [0.6, 0.85]], crossings: [0.27, 0.5, 0.74], rocks: 12,
    layout(b) {
      b.straight(30); b.curve(40, 3, 20); b.hill(40, -20); b.curve(50, -4, 10); b.straight(15); b.jump('RIO KWANZA'); b.straight(15);
      b.curve(40, 4, -10); b.hill(40, 15); b.curve(40, -3, -15); b.straight(30);
    },
  },
  /* ---------- ETAPA 4: CHEFE FINAL (circuito) ---------- */
  b1: {
    name: 'LAGO DE HARUNA', theme: 'touge', seed: 101, laps: 2,
    desc: 'SERRA JAPONESA A NOITE: CURVAS E TUNEL',
    rivalTop: 0.88, rivalNitro: 2, fillerTop: [0.73, 0.81], crossings: [0.35, 0.8], cones: 10, traffic: 3,
    layout(b) {
      b.straight(30); b.curve(30, 3, -6); b.curve(30, -4, -6); b.straight(20); b.tunnel(12);
      b.curve(35, 5, -10); b.straight(20); b.road(15, 20, 15, 6, -8); b.road(15, 20, 15, -6, -6); b.straight(20);
      b.curve(30, -5, -8); b.curve(30, 3, 0); b.straight(25); b.curve(35, 4, 4); b.curve(30, -3, 0); b.straight(20);
    },
  },
  b2: {
    name: 'CURVAS EM GRAMPO', theme: 'touge', seed: 112, laps: 2,
    desc: 'DESCIDA COM CURVAS FECHADAS E SALTO NO LAGO',
    rivalTop: 0.875, rivalNitro: 2, fillerTop: [0.74, 0.82], cones: 16, crossings: [0.85],
    layout(b) {
      b.straight(25); b.road(15, 20, 15, 6, -8); b.road(15, 20, 15, -6, -8); b.straight(10);
      b.jump('LAGO HARUNA'); b.straight(10);
      b.road(15, 20, 15, 6, -8); b.road(15, 20, 15, -7, -8); b.straight(15); b.curve(30, 5, -6); b.curve(30, -5, 0); b.straight(20);
      b.road(12, 18, 12, -6, -6); b.road(12, 18, 12, 6, -6); b.road(12, 18, 12, -7, -4); b.straight(25); b.curve(30, 3, 2); b.straight(15);
    },
  },
  b3: {
    name: 'A GRANDE FINAL', theme: 'touge', seed: 123, laps: 3,
    desc: 'DESCIDA DO MONTE HARUNA. VALENDO O CHEVETTE!',
    rivalTop: 0.893, rivalNitro: 3, fillerTop: [0.75, 0.83], crossings: [0.45], cones: 14, traffic: 4,
    layout(b) {
      b.straight(40); b.road(20, 25, 20, 5, -10); b.road(20, 25, 20, -6, -10); b.straight(20);
      b.road(15, 20, 15, 7, -8); b.road(15, 20, 15, -7, -8); b.straight(25); b.curve(30, 4, -5); b.curve(30, -5, 0); b.straight(30);
      b.tunnel(10, 2); b.road(15, 20, 15, -6, -6); b.road(15, 20, 15, 6, -6); b.straight(20); b.road(12, 18, 12, -7, -4); b.road(12, 18, 12, 7, -4); b.straight(30);
    },
  },
  /* ---------- CHEFE SECRETO: ALEK (desbloqueado depois dos créditos) ---------- */
  s1: {
    name: 'CANTEIRO DO ALEK', theme: 'obra', seed: 777, laps: 3,
    desc: 'OBRA MALUCA: MONTANHA-RUSSA, CIMENTO E CAL. BOA SORTE.',
    rivalTop: 0.95, rivalNitro: 4, fillerTop: [0.78, 0.86], cones: 26, traffic: 6,
    pads: 6, puddles: 7, dirt: [[0.3, 0.37], [0.7, 0.77]], itemRows: [0.12, 0.45, 0.82],
    layout(b) {
      b.straight(30);
      b.road(10, 10, 10, 0, 35); b.road(10, 10, 10, 0, -40);                       // montanha-russa logo na largada
      b.road(10, 10, 10, 0, 30); b.road(10, 10, 10, 2, -25);
      b.road(8, 10, 8, 5, 0); b.road(8, 10, 8, -5, 0); b.road(8, 10, 8, 5, 0); b.road(8, 10, 8, -5, 0);   // zigue-zague de cavaletes
      b.straight(12); b.jump('CIMENTO'); b.straight(10);
      b.tunnel(14, 4); b.tunnel(12, -4);                                           // tubo de concreto em S
      b.road(12, 22, 12, 7, 18); b.straight(8); b.road(12, 22, 12, -7, -18);       // grampos subindo e descendo
      b.road(8, 8, 8, 0, 25); b.road(8, 8, 8, 0, -25); b.road(8, 8, 8, 0, 20); b.road(8, 8, 8, 0, -20);   // costela de vaca
      b.curve(25, 4, 10); b.curve(25, -4, -10);
      b.straight(12); b.jump('POCO DE CAL'); b.straight(10);
      b.road(10, 12, 10, -6, 0); b.road(10, 12, 10, 6, 0); b.road(10, 12, 10, -6, 0);
      b.road(15, 15, 15, 3, 40); b.road(15, 15, 15, -3, -40);                     // subida enorme e queda livre
      b.curve(30, 5, 0); b.straight(20);
    },
  },
};
Object.keys(TRACKS).forEach((id) => (TRACKS[id].id = id));

/* ============================================================
 * Construção da pista
 * ============================================================ */
const TRACK_CACHE = {};
function getTrack(id) {
  if (!TRACK_CACHE[id]) TRACK_CACHE[id] = buildTrack(TRACKS[id]);
  return TRACK_CACHE[id];
}

/** Placas de aviso (turbo, água, lama, animais, rampa) ficam legíveis: tira os enfeites encostados
 *  nelas (mesmo lado, até 2 segmentos de distância) e afasta uma placa que caia em cima de outra. */
function clearAroundSigns(segs) {
  const N = segs.length;
  const signImgs = new Set([SCENERY.turboSign, SCENERY.waterSign, SCENERY.mudSign, SCENERY.animalSign].filter(Boolean));
  const isSign = (sp) => signImgs.has(sp.img) || sp.board;
  for (const s of segs) {
    for (const sg of s.sprites) {
      if (!isSign(sg) || sg.cleared) continue;
      sg.cleared = true;
      for (let k = -2; k <= 2; k++) {
        const o = segs[((s.index + k) % N + N) % N];
        o.sprites = o.sprites.filter((sp) => {
          if (sp === sg || sp.road || sp.box || Math.sign(sp.offset) !== Math.sign(sg.offset) || Math.abs(sp.offset - sg.offset) >= 0.4) return true;
          if (isSign(sp)) { if (!sp.cleared) sp.offset += Math.sign(sp.offset) * 0.45; return true; }   // outra placa: vai um pouco mais para fora
          return Math.abs(sp.offset) > 2.2;                       // enfeite grande lá atrás (prédio, árvore longe) pode ficar
        });
      }
    }
  }
}

function buildTrack(def) {
  const segs = [];
  const theme = THEMES[def.theme];
  const lastY = () => (segs.length ? segs[segs.length - 1].p2.world.y : 0);

  function add(curve, y) {
    const n = segs.length;
    segs.push({
      index: n,
      p1: { world: { x: 0, y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      curve,
      sprites: [],
      color: Math.floor(n / RUMBLE_LEN) % 2 ? theme.dark : theme.light,
      clip: 0,
    });
  }
  function road(enter, hold, leave, curve, hill) {
    const sy = lastY(), ey = sy + hill * SEG_LEN, tot = enter + hold + leave;
    for (let n = 0; n < enter; n++) add(U.easeIn(0, curve, n / enter), U.easeInOut(sy, ey, n / tot));
    for (let n = 0; n < hold; n++) add(curve, U.easeInOut(sy, ey, (enter + n) / tot));
    for (let n = 0; n < leave; n++) add(U.easeInOut(curve, 0, n / leave), U.easeInOut(sy, ey, (enter + hold + n) / tot));
  }
  const b = {
    road,
    straight: (n) => road(n, n, n, 0, 0),
    curve: (n, c, h = 0) => road(n, n, n, c, h),
    hill: (n, h) => road(n, n, n, 0, h),
    /** Túnel: trecho plano (pode ter curva) com paredes e teto */
    tunnel: (n, c = 0) => {
      const s = segs.length;
      road(n, n, n, c, 0);
      for (let i = s; i < segs.length; i++) segs[i].tunnel = true;
      segs[s].tunnelStart = true;
    },
    /** Rampa + rio (Tietê): rampa listrada, vão de água e margem de pouso */
    jump: (river = 'RIO TIETE') => {
      const y0 = lastY();
      const mark = (o) => Object.assign(segs[segs.length - 1], o, { special: true });
      for (let k = 0; k < 10; k++) add(0, y0);
      const RN = 8, G = 22, RH = 700;
      for (let k = 0; k < RN; k++) { add(0, y0 + RH * (k + 1) / RN); mark({ ramp: true, rampK: k, river }); }
      segs[segs.length - 1].rampEnd = true;
      for (let k = 0; k < G; k++) {
        const y = k < 3 ? y0 + RH - (RH + 200) * (k + 1) / 3 : k >= G - 2 ? y0 - 200 + 100 * (k - (G - 2) + 1) : y0 - 200;
        add(0, y); mark({ gap: true, gapK: k, gapN: G, river });
      }
      for (let k = 0; k < 8; k++) { add(0, y0); mark({ landing: true }); }
    },
  };

  def.layout(b);
  road(30, 30, 30, 0, -lastY() / SEG_LEN); // volta à altura zero para fechar o circuito
  segs[segs.length - 1].p2.world.y = 0;
  const N = segs.length;

  // Trechos de terra
  (def.dirt || []).forEach(([a, z]) => {
    for (let i = Math.floor(a * N); i < Math.floor(z * N); i++) {
      segs[i].dirt = true;
      segs[i].color = Math.floor(i / RUMBLE_LEN) % 2 ? theme.dirtDark : theme.dirtLight;
    }
  });

  // Linha de chegada: exatamente onde o carro está quando a câmera está em z=0
  const fi = Math.floor(PLAYER_Z / SEG_LEN);
  segs[fi].finish = true; segs[fi + 1].finish = true;
  segs[fi].color = segs[fi + 1].color = theme.finish;

  const put = (i, img, offset, opt = {}) => {
    img = img || opt.frames[0];
    segs[((i % N) + N) % N].sprites.push({
      img, offset, frames: opt.frames, ph: Math.floor(Math.random() * 2),
      worldW: opt.worldW || img.width * PIX,
      collide: opt.collide !== false,
      anchor: opt.anchor,
      road: !!opt.road,      // obstáculo dentro da pista
      box: !!opt.box,        // caixa de itens
      respawn: 0,
    });
  };
  put(fi, SCENERY.arches[def.theme], 0, { worldW: ROAD_W * 2.7, collide: false, anchor: -0.5 });
  const rng = mulberry32(def.seed);
  DECORATORS[def.theme](segs, rng, put);
  World.postBuild(def, segs, put, rng, theme);   // túneis, rampa do Tietê e travessias de animais

  // ---- Caixas de itens: fileiras de 3 caixas em pontos fixos da volta ----
  const free = (i, d = 0) => { for (let k = -d; k <= d; k++) if (segs[((i + k) % N + N) % N].special) return false; return true; };
  const itemRows = (def.itemRows || [0.17, 0.5, 0.8]).map((f) => { let i = Math.floor(f * N); while (!free(i, 3)) i += 5; return i % N; });
  const boxImg = Items.sprites().box[0];
  for (const i of itemRows) for (const x of [-0.6, 0, 0.6]) put(i, boxImg, x, { worldW: Items.BOX_W, collide: false, anchor: -0.5, box: true });
  const nearRow = (i, d = 8) => itemRows.some((r) => Math.abs(r - i) < d);

  // ---- Faixas de turbo (amarelas) e poças / lama no asfalto ----
  const lanePos = [-0.66, 0, 0.66];
  const placeStrip = (count, len, key, sign) => {
    for (let k = 0; k < count; k++) {
      let i = 70 + Math.floor(((k + 0.2 + rng() * 0.6) / count) * (N - 120));
      if (nearRow(i, 12)) i += 15;
      while (!free(i, len + 2)) i += 10;
      i %= N - len;
      const x = lanePos[Math.floor(rng() * 3)];
      for (let j = 0; j < len; j++) {
        if (segs[i + j].finish) continue;
        segs[i + j][key] = x;
        segs[i + j][key + 'K'] = j;        // posição dentro da faixa/poça (para o desenho)
        segs[i + j][key + 'N'] = len;
      }
      // placa de aviso na beira da pista, um pouco antes, do mesmo lado
      put(i - 10, sign, x > 0 ? 1.3 : -1.3, { collide: false });
    }
  };
  placeStrip(def.pads !== undefined ? def.pads : 4, 12, 'pad', SCENERY.turboSign);   // 12 segmentos = 3 setas
  placeStrip(def.puddles !== undefined ? def.puddles : (theme.mud ? 5 : 3), 7, 'puddle',
    theme.mud ? SCENERY.mudSign : SCENERY.waterSign);

  // Obstáculos na pista (cones ou pedras), longe da largada
  const obstacles = (def.cones || 0) + (def.rocks || 0);
  const img = def.rocks ? SCENERY.rock : SCENERY.cone;
  for (let k = 0; k < obstacles; k++) {
    let i = 60 + Math.floor(((k + rng() * 0.6) / obstacles) * (N - 100));
    if (nearRow(i, 6)) i += 10;
    while (!free(i, 2)) i += 6;
    const l = Math.floor(rng() * 3);
    const ow = def.rocks ? 780 : 560;   // tamanho no mundo (mantém a área de colisão)
    put(i, img, lanePos[l] + (rng() - 0.5) * 0.2, { anchor: -0.5, road: true, worldW: ow });
    if (!def.rocks && rng() < 0.35) put(i, img, lanePos[(l + 1) % 3] + (rng() - 0.5) * 0.2, { anchor: -0.5, road: true, worldW: ow });
  }

  World.cleanup(segs);   // nada de placa ou árvore dentro de túnel / do rio
  clearAroundSigns(segs);   // placas de aviso não ficam encavaladas em outros objetos
  return {
    def, id: def.id, name: def.name, theme, laps: def.laps,
    segments: segs, length: N * SEG_LEN, finishIndex: fi,
  };
}

