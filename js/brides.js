'use strict';
/* ============================================================
 * RECOMPENSA DE PLATINA: AS PRETENDENTES DO MURILO
 *
 * Ao conseguir TODAS as conquistas, a Sala de Troféus libera uma
 * recompensa: Murilo escolhe com quem se casar. São 3 personagens
 * em versão adulta, cada uma com um bônus diferente nas corridas:
 *   MEGUMIN   - arquimaga da explosão -> +1 carga de nitro e nitro 15% mais longo
 *   REM       - empregada de azul     -> larga com escudo e um item de presente
 *   RAPHTALIA - espadachim guaxinim   -> +25% de dinheiro em toda corrida
 * Depois da escolha: animação do casamento e os dois indo embora no Chevette.
 * ============================================================ */

/* As chaves internas (kazumi/aoi/tanuka) ficam iguais para não quebrar saves; os nomes exibidos são os das personagens.
 * Todas aparecem em VERSÃO ADULTA (como a Raphtalia adulta). Uso pessoal, sem publicação. */
const BRIDES = {
  kazumi: {
    name: 'MEGUMIN', title: 'ARQUIMAGA DA EXPLOSÃO (VERSÃO ADULTA)', bg: '#a8282a', color: '#ff8a7a',
    look: { skin: '#f4c8a8', hair: '#3a2018', hairHi: '#5a3424', eye: '#d62828', hair_style: 'bob', hat: true, eyepatch: true, outfit: 'mage' },
    perk: '+1 CARGA DE NITRO E NITRO 15% MAIS LONGO', perkShort: '+1 NITRO',
    quote: 'Meu amor é igual minha magia: uma vez por dia, mas EXPLODE tudo.',
    accept: [
      ['kazumi', 'Você me escolheu?! Então ouça: EXPLOSION!!! ...Digo, sim, eu aceito!'],
      ['murilo', 'Só não explode o Chevette, por favor.'],
      ['kazumi', 'Prometo. Só o carro dos adversários. E talvez uma montanha ou duas.'],
    ],
    vow: 'ACEITO! E JURO EXPLODIR QUEM ENCOSTAR NO CHEVETTE!',
    lines: {
      start: 'EXPLOSAO DE LARGADA!', overtake: 'UM A MENOS! BOOM!', nitro: 'EXPLOSION!!!', hit: 'QUEM FOI O INFELIZ?!',
      lastLap: 'ULTIMA VOLTA! CARREGANDO MAGIA...', win: 'VITORIA EXPLOSIVA!', lose: 'ISSO NAO CONTA! DE NOVO!',
    },
  },
  aoi: {
    name: 'REM', title: 'A EMPREGADA DE CABELO AZUL (VERSÃO ADULTA)', bg: '#2a6ad0', color: '#9ad0ff',
    look: { skin: '#f8d8c4', hair: '#6aa8f0', hairHi: '#b0d8ff', eye: '#3a7ad8', hair_style: 'blue', headband: true, flower: true, outfit: 'maid' },
    perk: 'LARGA TODA CORRIDA COM ESCUDO E UM ITEM DE PRESENTE', perkShort: 'ESCUDO + ITEM',
    quote: 'Eu cuido de você, da casa e do Chevette. O resto eu resolvo com a minha estrela da manhã.',
    accept: [
      ['aoi', 'O Murilo... escolheu a Rem? A Rem promete cuidar de você em todas as corridas.'],
      ['murilo', 'Vai ter marmita no pit stop?'],
      ['aoi', 'Marmita, escudo e um presentinho na largada. Todo dia. A Rem ama o Murilo.'],
    ],
    vow: 'ACEITO! A REM VAI CUIDAR DE VOCE PARA SEMPRE!',
    lines: {
      start: 'BOA SORTE, MURILO-KUN!', overtake: 'MUITO BEM! A REM ESTA ORGULHOSA!', nitro: 'ACELERA, QUERIDO!', hit: 'VOCE ESTA BEM?!',
      lastLap: 'ULTIMA VOLTA! FORCA!', win: 'EU SABIA! A REM TE AMA!', lose: 'TUDO BEM, A REM CUIDA DE VOCE.',
    },
  },
  tanuka: {
    name: 'RAPHTALIA', title: 'A ESPADACHIM GUAXINIM (VERSÃO ADULTA)', bg: '#7a4a1e', color: '#ffc890',
    look: { skin: '#f4c8a0', hair: '#6a3a1e', hairHi: '#8a5230', eye: '#c8402a', hair_style: 'long', ears: true, tail: true, outfit: 'warrior' },
    perk: '+25% DE DINHEIRO EM TODAS AS CORRIDAS', perkShort: '+25% DINHEIRO',
    quote: 'Eu luto ao seu lado. E administro o dinheiro, porque você gasta tudo em peça.',
    accept: [
      ['tanuka', 'Eu também escolho você, Murilo. Minha espada e meu coração são seus.'],
      ['murilo', 'E o rabo, também é meu?'],
      ['tanuka', '...O rabo é meu. Mas a gente divide o prêmio das corridas.'],
    ],
    vow: 'ACEITO! E A PARTIR DE HOJE EU CUIDO DO DINHEIRO!',
    lines: {
      start: 'ESPADA EM PUNHO. VAMOS!', overtake: 'PASSAMOS POR ELE!', nitro: 'AVANTE!', hit: 'CUIDADO COM O CARRO!',
      lastLap: 'ULTIMA VOLTA! NAO DESISTA!', win: 'MAIS DINHEIRO PRA CASA!', lose: 'A GENTE TREINA E VOLTA.',
    },
  },
};
const BRIDE_KEYS = Object.keys(BRIDES);

/** Narração antes da escolha */
const BRIDE_STORY = [
  ['narrador', 'Campeão de tudo, Rei do Carrinho, dono do Chevette Dourado... A fama do Murilo correu o mundo.'],
  ['narrador', 'E com a fama vieram as cartas, os presentes e os suspiros. Várias pretendentes apareceram na porta da oficina.'],
  ['murilo', 'Gente, eu só queria um Chevette...'],
  ['narrador', 'Mas um coração de piloto só tem uma vaga no banco do carona. Só uma delas pode conquistar o Murilo.'],
];

/* ============================================================
 * Sprites das noivas (pixel art própria, 28x48, com contorno)
 * outfit: 'mage' | 'maid' | 'warrior' | 'wedding' (vestido de noiva)
 * ============================================================ */
const BrideArt = (() => {
  const W2 = 28, H2 = 48;
  function figure(look, wedding = false, frame = 0) {
    const grid = [];
    const set = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < W2 && y < H2) grid[y * W2 + x] = c; };
    const fill = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
    const ell = (cx, cy, rx, ry, c) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(x, y, typeof c === 'function' ? c(x, y) : c);
    };
    const sk = look.skin, skD = Sprites.shade(sk, -0.15), hair = look.hair, hi = look.hairHi;
    // cachos em espiral (como na foto da Clara): cada mecha é um "saca-rolha" de 2 px que zigue-zagueia
    // descendo, alternando brilho e sombra; a raiz é mais escura
    const curlDark = Sprites.shade(hair, -0.4), root = Sprites.shade(hair, -0.55);
    const ringlet = (x0, yTop, len, ph = 0) => {
      for (let i = 0; i < len; i++) {
        const k = (i + ph) % 4, x = x0 + (((i + ph) >> 1) % 2);
        const [a, b] = [[hi, hair], [hair, curlDark], [curlDark, hair], [hair, hi]][k];
        set(x, yTop + i, i < 2 ? root : a); set(x + 1, yTop + i, i < 2 ? root : b);
      }
      set(x0 + 1, yTop + len, hi);                                                        // pontinha enrolada
    };
    const outfit = wedding ? 'wedding' : look.outfit;
    const step = frame % 2 ? 1 : 0;

    // ---- atrás do corpo: capa, cabelo comprido, rabo, véu ----
    if (outfit === 'mage') fill(6, 22, 16, 19, '#1a1420');                                   // capa preta
    if (look.hair_style === 'long') { fill(6, 12, 4, 23, hair); fill(18, 12, 4, 23, hair); fill(7, 34, 2, 1, hi); fill(19, 34, 2, 1, hi); }
    if (look.hair_style === 'curly') {                                                       // cachos longos em espiral caindo nos ombros
      ell(14, 9, 9, 6, root);                                                                 // base escura atrás da cabeça
      [[3, 9, 20, 0], [5, 7, 23, 1], [7, 6, 22, 2], [9, 5, 18, 3], [11, 5, 16, 0],
       [15, 5, 16, 2], [17, 5, 18, 1], [19, 6, 22, 3], [21, 7, 23, 0], [23, 9, 20, 2]].forEach(([x, y, l, p]) => ringlet(x, y, l, p));
    }
    if (look.tail) { ell(22.5, 34, 3.5, 6, (x, y) => (y > 37 ? '#2a1a10' : (x + y) % 4 === 0 ? '#9a6a3a' : '#7a4a22')); fill(21, 31, 2, 2, '#f0e0c8'); }
    if (wedding) ell(14, 22, 9.5, 17, (x, y) => (y > 12 ? '#eef0ff' : null));   // véu

    // ---- pernas e sapatos ----
    if (outfit === 'wedding') {
      for (let y = 30; y < 46; y++) { const half = 5 + Math.round((y - 30) * 0.55); fill(14 - half, y, half * 2, 1, y % 5 === 0 ? '#e4e6f4' : '#ffffff'); }
      fill(5, 45, 18, 1, '#d8dcec');
      for (let x = 7; x < 22; x += 3) set(x, 43, '#f0d0e0');                                  // renda
    } else {
      const leg = outfit === 'mage' ? '#1a1a22' : outfit === 'maid' ? '#f4f4f8' : sk;
      fill(11, 38 - step, 2, 6, leg); fill(15, 38 - (1 - step), 2, 6, leg);
      const shoe = outfit === 'warrior' ? '#3a2418' : outfit === 'mage' ? '#6a3a1a' : outfit === 'beach' ? '#2e9e4f' : '#141418';   // beach: chinelo verde
      fill(10, 44 - step, 3, 2, shoe); fill(15, 44 - (1 - step), 3, 2, shoe);
      if (outfit === 'warrior') { fill(11, 40 - step, 2, 4, '#3a2418'); fill(15, 40 - (1 - step), 2, 4, '#3a2418'); }   // botas
    }

    // ---- saia / vestido ----
    if (outfit === 'mage') { for (let y = 31; y < 38; y++) { const h = 5 + Math.round((y - 31) * 0.5); fill(14 - h, y, h * 2, 1, y === 37 ? '#7a1414' : '#c8282a'); } }
    if (outfit === 'maid') {
      for (let y = 31; y < 38; y++) { const h = 5 + Math.round((y - 31) * 0.6); fill(14 - h, y, h * 2, 1, '#1e1e2a'); }
      for (let x = 7; x < 21; x++) set(x, 38, x % 2 ? '#ffffff' : '#d8d8e4');                 // babado
      fill(11, 26, 6, 11, '#ffffff'); for (let x = 11; x < 17; x++) set(x, 37, x % 2 ? '#ffffff' : '#d8d8e4');   // avental
    }
    if (outfit === 'warrior') { for (let y = 31; y < 37; y++) { const h = 5 + Math.round((y - 31) * 0.5); fill(14 - h, y, h * 2, 1, '#3a2a4a'); } fill(8, 36, 12, 1, '#5a4a6a'); }
    if (outfit === 'beach') {                                                                // short jeans desfiado + tira amarela do chinelo
      fill(9, 31, 10, 5, '#3a6ab8'); fill(9, 31, 10, 1, '#2a4a8a'); fill(13, 32, 2, 3, '#2a4a8a');
      for (let x = 9; x < 19; x += 2) set(x, 36, '#a8c0e8');
      set(11, 44 - step, '#ffd23a'); set(16, 44 - (1 - step), '#ffd23a');
    }

    // ---- tronco e braços ----
    const top = { mage: '#c8282a', maid: '#1e1e2a', warrior: '#f0f0f0', wedding: '#ffffff', beach: '#ff5aa8', street: '#1e1a22' }[outfit];
    const topD = Sprites.shade(top, -0.2);
    fill(10, 22, 8, 10, top); fill(16, 22, 2, 10, topD);
    if (outfit === 'maid') { fill(12, 22, 4, 2, '#ffffff'); fill(13, 24, 2, 1, '#c82838'); }                   // gola + lacinho
    if (outfit === 'mage') { fill(12, 22, 4, 1, '#f0d070'); fill(13, 23, 2, 2, '#f0d070'); }                    // broche dourado
    if (outfit === 'warrior') { fill(10, 23, 8, 5, '#b8c0cc'); fill(10, 23, 8, 1, '#e8eef4'); fill(13, 22, 2, 2, '#a8283a'); }   // peitoral + laço
    if (outfit === 'wedding') { for (let x = 10; x < 18; x += 2) set(x, 23, '#e8d0e0'); fill(10, 22, 8, 1, '#f4e8f0'); }
    const sleeve = outfit === 'maid' ? '#ffffff' : outfit === 'beach' ? sk : top;   // regata: braços de fora
    if (wedding) {                                                                           // braços segurando o buquê
      fill(8, 22, 2, 5, sleeve); fill(18, 22, 2, 5, sleeve); fill(9, 27, 3, 2, sk); fill(16, 27, 3, 2, sk);
      ell(14, 29, 3.2, 2.6, (x, y) => ((x + y) % 3 === 0 ? '#ffffff' : (x + y) % 3 === 1 ? '#ff7aa8' : '#e83a6a'));
      fill(13, 32, 2, 2, '#3a8a3a');
    } else {
      fill(8, 22, 2, 8, sleeve); fill(18, 22, 2, 8, sleeve); fill(8, 30, 2, 2, sk); fill(18, 30, 2, 2, sk);
      if (outfit === 'maid') { fill(7, 22, 3, 3, '#ffffff'); fill(18, 22, 3, 3, '#ffffff'); }                    // mangas bufantes
      if (outfit === 'warrior') { fill(5, 26, 1, 12, '#c8ccd4'); fill(4, 26, 3, 1, '#8a6a2a'); fill(5, 24, 1, 2, '#8a6a2a'); }   // espada
      if (outfit === 'mage') { fill(21, 12, 1, 26, '#6a4422'); ell(21.5, 11, 2, 2, '#e83a3a'); }                 // cajado
    }
    fill(13, 20, 2, 2, skD);                                                                 // pescoço

    // ---- cabeça (estilo anime: olhos grandes) ----
    ell(14, 13.5, 6.6, 7, sk);
    // olhos com íris colorida, cílios e brilho
    for (const ex of [10, 16]) {
      fill(ex, 12, 3, 1, '#1a1018');                                                         // cílios
      fill(ex, 13, 2, 3, look.eye); fill(ex + 2, 13, 1, 3, Sprites.shade(look.eye, -0.4));
      set(ex, 13, '#ffffff'); set(ex + 1, 15, Sprites.shade(look.eye, 0.4));
    }
    set(9, 17, '#f4a0a8'); set(19, 17, '#f4a0a8');                                           // bochechas
    fill(13, 18, 2, 1, '#c8505a');                                                           // boca
    if (look.eyepatch) { fill(9, 12, 5, 5, '#1a1018'); set(11, 14, '#7a1a1a'); for (let i = 0; i < 6; i++) set(14 + i, 11 - Math.floor(i / 2), '#1a1018'); }

    // ---- cabelo ----
    if (look.hair_style === 'bob') {
      ell(14, 9, 7.5, 5, hair); fill(7, 9, 2, 10, hair); fill(19, 9, 2, 10, hair);
      for (let x = 8; x < 21; x += 2) fill(x, 10, 1, 2 + (x % 4 === 0 ? 1 : 0), hair);          // franja picotada
      fill(9, 6, 3, 1, hi);
    } else if (look.hair_style === 'blue') {
      ell(14, 9, 7.5, 5, hair); fill(7, 9, 2, 9, hair); fill(19, 9, 2, 9, hair);
      for (let x = 8; x < 15; x++) fill(x, 10, 1, 2 + Math.max(0, 14 - x) * 0.4 | 0, hair);    // franja caída sobre um olho
      fill(15, 10, 6, 1, hair); fill(10, 6, 4, 1, hi); set(8, 12, hi);
    } else if (look.hair_style === 'curly') {                                                // franja de cachinhos
      // topo com risca no meio e raiz escura, cachinhos começando já na altura da testa
      ell(14, 7.5, 8, 4.5, (x, y) => (y < 6 ? root : (x + y) % 3 === 0 ? hi : hair));
      for (let y = 3; y < 9; y++) set(14, y, root);                                           // risca do meio
      for (const [x, y, l, p] of [[6, 7, 3, 1], [8, 7, 3, 3], [18, 7, 3, 0], [20, 7, 3, 2]]) ringlet(x, y, l, p);   // franjinha enrolada
      // cachos em espiral emoldurando o rosto (por cima das bochechas, como na foto)
      ringlet(5, 8, 15, 2); ringlet(7, 10, 9, 0); ringlet(20, 10, 9, 1); ringlet(22, 8, 15, 3);
    } else {
      ell(14, 9, 7.5, 5, hair); fill(7, 9, 2, 6, hair); fill(19, 9, 2, 6, hair);
      for (let x = 8; x < 21; x += 3) fill(x, 10, 2, 2, hair);
      fill(10, 6, 4, 1, hi);
    }
    if (look.shades) { fill(8, 5, 5, 2, '#141418'); fill(15, 5, 5, 2, '#141418'); fill(13, 5, 2, 1, '#141418'); set(9, 5, '#5a8ad8'); set(16, 5, '#5a8ad8'); }   // óculos escuros na cabeça
    if (look.headband) { for (let x = 8; x < 21; x++) set(x, 6, x % 2 ? '#ffffff' : '#e0e0ec'); fill(9, 5, 11, 1, '#ffffff'); }   // tiara de empregada
    if (look.flower) { ell(20.5, 8, 1.8, 1.8, '#ffffff'); set(20, 8, '#ff8ac8'); fill(21, 9, 2, 3, '#ff8ac8'); }   // enfeite de flor com fitinha
    if (look.ears) {                                                                        // orelhas de guaxinim
      for (const ex of [8, 18]) { fill(ex, 3, 3, 3, hair); set(ex + 1, 2, hair); set(ex + 1, 4, '#3a1e10'); set(ex + 1, 3, '#2a1a10'); }
    }
    if (look.hat) {                                                                         // chapéu de bruxa (com véu no casamento, de brinde)
      fill(2, 6, 24, 2, '#1a1420'); fill(3, 6, 22, 1, '#2e2638');
      for (let y = 0; y < 6; y++) { const half = 1 + y; fill(14 - half + Math.round((5 - y) * 0.8), y, half * 2, 1, '#1a1420'); }
      fill(8, 4, 12, 1, '#c8282a');                                                         // faixa vermelha
      set(17, 4, '#f0d070');
    }
    if (wedding && !look.hat) { fill(9, 4, 10, 1, '#ffffff'); set(14, 3, '#fff0a0'); set(12, 4, '#ffd0e0'); set(16, 4, '#ffd0e0'); }   // tiara de noiva

    return Sprites.outlined(W2, H2, (x, y) => {
      const c = grid[y * W2 + x];
      return c && c.startsWith('rgba') ? null : c || null;
    }, '#140c14');
  }
  /** Busto quadrado (para os diálogos e os cartões) */
  function bust(look, scale = 1) {
    const f = figure(look, false, 0);
    return Sprites.makeCanvas(28 * scale, 28 * scale, (g) => { g.imageSmoothingEnabled = false; g.drawImage(f, 0, 0, 28, 28, 0, 0, 28 * scale, 28 * scale); });
  }
  return { figure, bust };
})();

// Retratos ilustrados (PNG enviados pelo usuário, fundo verde removido)
const BRIDE_PHOTOS = { kazumi: 'assets/portraits/megumin.png', aoi: 'assets/portraits/rem.png', tanuka: 'assets/portraits/raphtalia.png' };
const BRIDE_IMGS = {};
for (const k of Object.keys(BRIDE_PHOTOS)) { const im = new Image(); im.src = BRIDE_PHOTOS[k]; BRIDE_IMGS[k] = im; }

// Retratos dos diálogos: a ilustração de cada noiva (entra em NPCS para o sistema de falas)
for (const k of BRIDE_KEYS) {
  NPCS[k] = { name: BRIDES[k].name, image: BRIDE_PHOTOS[k] || BrideArt.bust(BRIDES[k].look, 4).toDataURL(), pixel: !BRIDE_PHOTOS[k], portrait: {} };
}

/* ============================================================
 * Cena do CASAMENTO + saída de lua de mel no Chevette
 * ============================================================ */
const WeddingScene = (() => {
  const DUR = 30, S = 2, GY = H - 30;
  const T = { walk: [1.0, 7.0], arrive: 7.0, l1: 7.4, l2: 10.0, l3: 12.6, l4: 15.0, kiss: 17.0, cheer: 17.4, out: 21.5, road: 22.4, end: 29.4 };
  let t = 0, active = false, done = null, key = null, spr = null, fired = {};
  let petals = [], hearts = [], bells = [];
  const once = (k, fn) => { if (!fired[k]) { fired[k] = true; fn(); } };
  const prog = (a, b) => U.limit((t - a) / (b - a), 0, 1);
  const later = (d, fn) => setTimeout(() => { if (active) fn(); }, d * 1000);

  function onInput(e) {
    if (!active || t < 0.5) return;
    if (e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); AudioFX.init();
    finish();
  }
  function start(brideKey, onDone) {
    active = true; t = 0; key = brideKey; done = onDone; fired = {}; petals = []; hearts = [];
    const b = BRIDES[key];
    const suit = Object.assign({}, PLAYER_INFO.portrait, { outfit: 'jacket', jacket: '#1a1a24', inner: '#f4f4f8' });
    const ak = Object.assign({}, RIVALS.alek.portrait, { bucketHat: true });
    spr = {
      bride: [0, 1].map((f) => BrideArt.figure(b.look, true, f)),
      groom: Sprites.figure(suit, 'idle'), groomUp: Sprites.figure(suit, 'up'),
      matt: Sprites.figure(NPCS.matt.portrait, 'give'),
      guests: ['chara', 'dg', 'angolano', 'boss'].map((k) => ({ idle: Sprites.figure(RIVALS[k].portrait, 'idle'), up: Sprites.figure(RIVALS[k].portrait, 'up') }))
        .concat([{ idle: Sprites.figure(ak, 'idle'), up: Sprites.figure(ak, 'up') }]),
      car: Sprites.carSide(GOLD_CHEVETTE.color, { blackTrim: true }),
    };
    AudioFX.playMusic(null);
    // marcha nupcial (domínio público) no "órgão"
    const march = [[392, 0.5], [523, 0.35], [523, 0.15], [523, 0.9], [392, 0.5], [587, 0.35], [494, 0.15], [523, 0.9],
                   [523, 0.5], [698, 0.35], [698, 0.15], [659, 0.5], [587, 0.35], [523, 0.15], [494, 0.35], [523, 0.15], [587, 0.9]];
    let d = 1.0;
    for (const [f, len] of march) { const at = d; later(at, () => { AudioFX.tone(f, len * 1.1, 'triangle', 0.1); AudioFX.tone(f / 2, len * 1.1, 'sine', 0.06); }); d += len; }
    for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, onInput, { capture: true });
  }
  function finish() {
    if (!active) return;
    active = false;
    for (const ev of ['keydown', 'pointerdown']) window.removeEventListener(ev, onInput, { capture: true });
    if (done) done();
  }

  function update(dt) {
    if (!active) return;
    t += dt;
    if (t > T.kiss) once('kiss', () => {
      [784, 988, 1175, 1568].forEach((f, i) => later(i * 0.12, () => AudioFX.tone(f, 0.25, 'triangle', 0.1)));
      for (let i = 0; i < 18; i++) hearts.push({ x: 196 + (Math.random() - 0.5) * 40, y: GY - 118, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, life: 2 });
    });
    if (t > T.cheer) once('cheer', () => { if (AudioFX.cheer) AudioFX.cheer(); AudioFX.finish(); for (let i = 0; i < 140; i++) petals.push(newPetal(true)); });
    if (t > T.cheer && t < T.out && Math.random() < 0.3) petals.push(newPetal(false));
    // sinos
    [T.cheer, T.cheer + 0.8, T.cheer + 1.6].forEach((tb, i) => { if (t > tb) once('bell' + i, () => { AudioFX.tone(659, 1.2, 'sine', 0.12); AudioFX.tone(1318, 0.8, 'sine', 0.05); }); });
    if (t > T.road) once('drive', () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => later(i * 0.18, () => AudioFX.tone(f, 0.22, 'square', 0.07))); });
    if (t > T.road && Math.random() < 0.15) hearts.push({ x: carX() + 40 + Math.random() * 40, y: GY - 50, vx: -20, vy: -20 - Math.random() * 20, life: 1.6 });
    for (const p of petals) { p.vy += 30 * dt; p.x += (p.vx + Math.sin(t * 3 + p.ph) * 14) * dt; p.y += p.vy * dt; }
    petals = petals.filter((p) => p.y < H + 4);
    for (const h of hearts) { h.x += h.vx * dt; h.y += h.vy * dt; h.life -= dt; }
    hearts = hearts.filter((h) => h.life > 0);
    if (t > DUR) finish();
  }
  const PETALS = ['#ff8ab8', '#ffffff', '#ffd0e0', '#ff5a8a', '#fff0a0'];
  function newPetal(burst) {
    return burst ? { x: 196 + (Math.random() - 0.5) * 80, y: GY - 90, vx: (Math.random() - 0.5) * 220, vy: -60 - Math.random() * 90, ph: Math.random() * 6, c: PETALS[Math.floor(Math.random() * 5)] }
                 : { x: Math.random() * W, y: -4, vx: 0, vy: 20, ph: Math.random() * 6, c: PETALS[Math.floor(Math.random() * 5)] };
  }
  const carX = () => Math.round(-140 + (W + 160) * prog(T.road + 0.6, T.end - 0.4) ** 1.3);

  function heart(g, x, y, s, c) {
    g.fillStyle = c;
    const px = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]];
    for (const [a, b] of px) g.fillRect(Math.round(x + (a - 3) * s), Math.round(y + b * s), Math.ceil(s), Math.ceil(s));
  }
  function bubble(g, x, y, text, color = '#111') {
    const w = PixelFont.width(text) + 10, h = 15;
    const bx = Math.round(U.limit(x - w / 2, 2, W - w - 2)), tx = Math.round(U.limit(x, bx + 6, bx + w - 6));
    g.fillStyle = '#000'; g.fillRect(bx - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#ffffff'; g.fillRect(bx, y, w, h);
    g.fillRect(tx - 2, y + h, 5, 3); g.fillRect(tx - 1, y + h + 3, 3, 2);
    PixelFont.draw(g, text, bx + 5, y + 4, { color, shadow: false });
  }
  function fig(g, im, cx, bottom, sc = S) {
    const w = im.width * sc, h = im.height * sc;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(Math.round(cx - w * 0.3), bottom - 1, Math.round(w * 0.6), 2);
    g.drawImage(im, Math.round(cx - w / 2), bottom - h + Math.round(sc), Math.round(w), Math.round(h));
  }
  const flowerC = (i) => ['#ff7aa8', '#ffffff', '#ffb0d0', '#ff4a8a', '#fff0a0'][i % 5];

  /** Cerimônia ao ar livre: jardim no pôr do sol, lago, varal de luzes, cadeiras e arco de flores */
  function drawCeremony(g) {
    const b = BRIDES[key];
    // céu, nuvens, sol e morros
    const sky = g.createLinearGradient(0, 0, 0, GY - 40);
    sky.addColorStop(0, '#c87ad8'); sky.addColorStop(0.45, '#ff9ac0'); sky.addColorStop(1, '#ffd8a0');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,240,250,0.6)';
    for (const [cx, cy, r] of [[40, 30, 10], [56, 28, 13], [74, 32, 9], [230, 22, 9], [246, 20, 12], [262, 24, 8]]) { g.beginPath(); g.arc(cx + Math.sin(t * 0.2) * 6, cy, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(196, GY - 62, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b880b8'; g.beginPath(); g.ellipse(70, GY - 50, 110, 22, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#a870a8'; g.beginPath(); g.ellipse(270, GY - 50, 100, 18, 0, Math.PI, 0); g.fill();
    // lago com reflexo do sol
    g.fillStyle = '#9ac8e8'; g.fillRect(0, GY - 52, W, 10);
    g.fillStyle = '#fff6d0'; for (let i = 0; i < 4; i++) g.fillRect(182 + Math.round(Math.sin(t * 2 + i) * 3), GY - 51 + i * 2, 28 - i * 6, 1);
    // gramado
    g.fillStyle = '#8ac86a'; g.fillRect(0, GY - 42, W, H);
    g.fillStyle = '#7ab85a'; for (let x = 0; x < W; x += 6) g.fillRect(x, GY - 40 + ((x * 7) % 9), 2, 2);
    // árvores nas pontas
    for (const tx of [-6, W + 6]) {
      g.fillStyle = '#6a4a2a'; g.fillRect(tx - 3, GY - 70, 6, 40);
      g.fillStyle = '#4a9a4a'; g.beginPath(); g.arc(tx, GY - 82, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5ab85a'; g.beginPath(); g.arc(tx - 6, GY - 90, 14, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 6; i++) { g.fillStyle = flowerC(i); g.fillRect(tx - 18 + ((i * 13) % 34), GY - 100 + ((i * 7) % 30), 3, 3); }
    }
    // varal de luzes balançando de um lado ao outro
    const sway = Math.sin(t * 1.2) * 2;
    g.strokeStyle = '#5a3a2a'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= W; x += 4) { const y = 18 + Math.sin((x / W) * Math.PI) * 16 + sway; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    for (let x = 6, i = 0; x < W; x += 14, i++) {
      const y = 20 + Math.sin((x / W) * Math.PI) * 16 + sway, on = (Math.floor(t * 3) + i) % 3 !== 0;
      const col = ['#fff0a0', '#ffb0d0', '#a0e0ff'][i % 3];
      if (on) { g.fillStyle = col.replace('#', '#') ; g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y + 2, 4, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = on ? col : '#8a7a6a'; g.fillRect(x - 1, y, 3, 4);
    }
    // arco do altar: largo, com tecido caindo e muitas flores
    const ax = 196, AW = 80, AH = 118;
    for (const px of [ax - AW, ax + AW - 6]) { g.fillStyle = '#ffffff'; g.fillRect(px, GY - AH, 6, AH - 4); g.fillStyle = '#e8e0f0'; g.fillRect(px + 4, GY - AH, 2, AH - 4); }
    g.fillStyle = 'rgba(255,255,255,0.55)';                                     // véu de tecido nos postes
    for (const [px, dir] of [[ax - AW + 6, 1], [ax + AW - 6, -1]]) { g.beginPath(); g.moveTo(px, GY - AH); g.lineTo(px + dir * 22, GY - AH + 10); g.lineTo(px + dir * 6, GY - 8); g.lineTo(px, GY - 8); g.closePath(); g.fill(); }
    for (let a = 0; a <= 30; a++) {
      const ang = Math.PI * (a / 30), x = ax + Math.cos(Math.PI - ang) * (AW - 3), y = GY - AH - Math.sin(ang) * 26;
      g.fillStyle = '#5aa84a'; g.fillRect(Math.round(x) - 4, Math.round(y) - 2, 8, 5);
      g.fillStyle = flowerC(a); g.beginPath(); g.arc(Math.round(x), Math.round(y) - 1, 3, 0, Math.PI * 2); g.fill();
    }
    for (let y = GY - AH + 6, i = 0; y < GY - 6; y += 10, i++) for (const px of [ax - AW - 2, ax + AW - 4]) { g.fillStyle = i % 2 ? '#5aa84a' : flowerC(i); g.fillRect(px, y, 8, 6); }
    // convidados ao fundo (um pouco menores, dão profundidade), comemorando no beijo
    const cheering = t > T.cheer;
    const GUEST_X = [18, 48, 80, 288, 312];
    spr.guests.forEach((gs, i) => {
      const jump = cheering ? Math.abs(Math.sin(t * 7 + i)) * 3 : 0;
      fig(g, cheering ? gs.up : gs.idle, GUEST_X[i], GY - 30 - jump, 1.5);
    });
    // fileiras de cadeiras brancas com lacinho rosa
    for (const [x0, x1] of [[0, 104], [282, W]]) for (let x = x0 + 4; x < x1 - 6; x += 13) {
      g.fillStyle = '#ffffff'; g.fillRect(x, GY - 26, 9, 2); g.fillRect(x, GY - 34, 2, 14); g.fillRect(x + 7, GY - 30, 2, 10); g.fillRect(x, GY - 34, 9, 2);
      g.fillStyle = '#ff8ab8'; g.fillRect(x + 3, GY - 33, 3, 2);
    }
    // degrau do altar e o Matt celebrando (bem no meio, longe dos noivos)
    g.fillStyle = '#ffffff'; g.fillRect(ax - 22, GY - 30, 44, 26); g.fillStyle = '#e8d8e8'; g.fillRect(ax - 22, GY - 30, 44, 2);
    g.fillStyle = '#ff9ac0'; g.fillRect(ax - 4, GY - 22, 8, 8); g.fillStyle = '#ffd0e0'; g.fillRect(ax - 2, GY - 20, 4, 4);
    fig(g, spr.matt, ax, GY - 30);
    // tapete do corredor com pétalas
    g.fillStyle = '#f4e8f0'; g.fillRect(0, GY - 6, W, 10);
    g.fillStyle = '#ffb0c8'; for (let x = 0; x < W; x += 10) g.fillRect(x, GY - 6, 4, 1);
    for (let i = 0; i < 26; i++) { g.fillStyle = flowerC(i); g.fillRect((i * 37) % W, GY - 4 + ((i * 5) % 7), 2, 1); }
    // noivo à esquerda do altar, noiva chega pela direita do corredor
    const kissed = t > T.kiss, GX = ax - 60, BX = ax + 60;
    fig(g, kissed ? spr.groomUp : spr.groom, GX, GY);
    const bx = t < T.walk[0] ? -30 : t < T.walk[1] ? -30 + (BX + 30) * prog(T.walk[0], T.walk[1]) : BX;
    const walking = t >= T.walk[0] && t < T.walk[1];
    fig(g, spr.bride[walking ? Math.floor(t * 3) % 2 : 0], bx, GY - (walking && Math.floor(t * 3) % 2 ? 1 : 0));
    // canteiros de flores na frente
    for (let x = 2, i = 0; x < W; x += 16, i++) {
      g.fillStyle = '#4a9a4a'; g.beginPath(); g.ellipse(x + 6, GY + 12, 9, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = flowerC(i); g.fillRect(x + 2, GY + 8, 3, 3); g.fillStyle = flowerC(i + 2); g.fillRect(x + 8, GY + 10, 3, 3);
    }
    // beijo: coração grande acima de todos
    if (kissed && t < T.out) { const k = Math.min(1, (t - T.kiss) / 0.3); heart(g, ax, GY - 132, 2.5 * k, '#ff3a6a'); }
    // falas
    if (t > T.l1 && t < T.l2 - 0.2) bubble(g, ax, GY - 140, 'ESTAMOS AQUI REUNIDOS... E SEM BLITZ HOJE!');
    if (t > T.l2 && t < T.l3 - 0.2) bubble(g, ax, GY - 140, `MURILO, ACEITA ${b.name} COMO ESPOSA?`);
    if (t > T.l3 && t < T.l4 - 0.2) bubble(g, GX, GY - 98, 'ACEITO! E O CHEVETTE VEM JUNTO!', '#c0392b');
    if (t > T.l4 && t < T.kiss - 0.1) bubble(g, BX, GY - 118, b.vow, '#8a2a6a');
    if (t > T.kiss && t < T.kiss + 2.2) bubble(g, ax, GY - 140, 'PODE BEIJAR A NOIVA!');
    if (t > T.cheer + 0.4) {
      g.globalAlpha = Math.min(1, (t - T.cheer - 0.4) / 0.4);
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 6, W, 22);
      PixelFont.draw(g, 'RECÉM-CASADOS!', W / 2, 10, { size: 3, align: 'center', color: '#e83a6a', shadowColor: '#ffffff' });
      g.globalAlpha = 1;
    }
  }
  /** Estrada no pôr do sol: o Chevette indo embora com latinhas e corações */
  function drawRoad(g) {
    const b = BRIDES[key];
    const sky = g.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#5a3a8a'); sky.addColorStop(0.5, '#ff7a8a'); sky.addColorStop(1, '#ffc870');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sol retrô se pondo
    for (let y = -34; y <= 0; y++) {
      if (y > -22 && ((y + 40) % 6) < 2) continue;
      const hw = Math.sqrt(34 * 34 - y * y);
      g.fillStyle = y < -20 ? '#fff0a0' : '#ffb060';
      g.fillRect(Math.round(W / 2 - hw), GY - 40 + y, Math.round(hw * 2), 1);
    }
    for (let x = -10, i = 0; x < W; x += 22 + ((i * 17) % 18), i++) {                         // cidade ao longe (prédios de alturas variadas)
      const bh = 24 + ((i * 37) % 46), bw = 16 + ((i * 11) % 14);
      g.fillStyle = i % 2 ? '#3a2a5a' : '#4a3268'; g.fillRect(x, GY - 6 - bh, bw, bh);
      g.fillStyle = '#ffd890'; for (let wy = GY - bh; wy < GY - 12; wy += 7) for (let wx = x + 3; wx < x + bw - 3; wx += 5) if (((wx + wy + i) % 3) === 0) g.fillRect(wx, wy, 2, 2);
    }
    g.fillStyle = '#3a3a4a'; g.fillRect(0, GY - 6, W, H);
    g.fillStyle = '#e8e8e8'; for (let x = -((t * 120) % 30); x < W; x += 30) g.fillRect(Math.round(x), GY + 10, 14, 2);
    const cx = carX(), cy = GY - 52 + 2 + (Math.floor(t * 14) % 2);
    // latinhas amarradas pulando atrás
    for (let i = 0; i < 4; i++) {
      const lx = cx - 14 - i * 10, ly = GY - 6 - Math.abs(Math.sin(t * 16 + i)) * 4;
      g.strokeStyle = '#ddd'; g.beginPath(); g.moveTo(cx + 2, GY - 18); g.lineTo(lx + 3, ly - 3); g.stroke();
      g.fillStyle = '#c8ccd4'; g.fillRect(Math.round(lx), Math.round(ly - 6), 6, 6); g.fillStyle = '#8a8e98'; g.fillRect(Math.round(lx), Math.round(ly - 6), 6, 1);
    }
    g.drawImage(spr.car, cx, cy, 128, 52);
    // os dois no carro (cabecinhas na janela)
    g.fillStyle = PLAYER_INFO.portrait.hair; g.fillRect(cx + 70, cy + 6, 9, 5); g.fillStyle = PLAYER_INFO.portrait.skin; g.fillRect(cx + 70, cy + 10, 9, 6);
    g.fillStyle = b.look.hair; g.fillRect(cx + 50, cy + 6, 9, 9); g.fillStyle = b.look.skin; g.fillRect(cx + 51, cy + 10, 7, 6);
    if (b.look.hat) { g.fillStyle = '#1a1420'; g.fillRect(cx + 47, cy + 5, 15, 2); g.fillRect(cx + 51, cy + 1, 7, 4); }
    if (b.look.ears) { g.fillStyle = b.look.hair; g.fillRect(cx + 50, cy + 3, 2, 3); g.fillRect(cx + 57, cy + 3, 2, 3); }
    // placa RECÉM-CASADOS na traseira
    g.fillStyle = '#ffffff'; g.fillRect(cx - 6, cy + 22, 30, 10); g.fillStyle = '#e83a6a'; g.fillRect(cx - 6, cy + 22, 30, 1);
    PixelFont.draw(g, 'RECÉM', cx + 9, cy + 23, { align: 'center', color: '#e83a6a', shadow: false });
    PixelFont.draw(g, 'CASADOS', cx + 9, cy + 28, { align: 'center', color: '#e83a6a', shadow: false });
    if (t > T.road + 1.2) {
      g.globalAlpha = Math.min(1, (t - T.road - 1.2) / 0.6);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 14, W, 32);
      PixelFont.draw(g, 'E VIVERAM FELIZES PARA SEMPRE...', W / 2, 18, { size: 2, align: 'center', color: '#ffffff', shadowColor: '#8a2a6a' });
      PixelFont.draw(g, `MURILO + ${b.name} + O CHEVETTE`, W / 2, 34, { align: 'center', color: '#ffd23a' });
      g.globalAlpha = 1;
    }
    if (t > T.end - 1.6) {
      g.globalAlpha = Math.min(1, (t - T.end + 1.6) / 0.6);
      PixelFont.draw(g, 'FIM', W / 2, 92, { size: 6, align: 'center', color: '#ffffff', shadowColor: '#8a2a6a' });
      g.globalAlpha = 1;
    }
  }

  function draw(g) {
    g.save();
    g.imageSmoothingEnabled = false;
    if (t < T.road) drawCeremony(g); else drawRoad(g);
    for (const p of petals) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    for (const h of hearts) { g.globalAlpha = Math.min(1, h.life); heart(g, h.x, h.y, 1, '#ff5a8a'); }
    g.globalAlpha = 1;
    g.restore();
    if (t > T.out && t < T.road + 0.5) {
      const k = t < T.road ? prog(T.out, T.road) : 1 - prog(T.road, T.road + 0.5);
      g.fillStyle = `rgba(255,255,255,${k.toFixed(2)})`; g.fillRect(0, 0, W, H);
    }
    if (t < 0.6) { g.fillStyle = `rgba(0,0,0,${(1 - t / 0.6).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    if (t > DUR - 0.6) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (t - DUR + 0.6) / 0.6).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    PixelFont.draw(g, U.hint('ENTER / CLIQUE: PULAR'), W - 4, H - 8, { align: 'right', color: '#555', shadow: false });
  }
  return { start, update, draw, isActive: () => active };
})();

/* ============================================================
 * Fluxo: recompensa -> história -> escolha -> casamento
 * ============================================================ */
const Brides = (() => {
  /** Platinou? (todas as conquistas) */
  const isPlatinum = (s) => !!(s && s.ach && ACHIEVEMENTS.every((a) => s.ach[a.id]));

  /** Bônus da esposa aplicado no começo de cada corrida */
  function applyRaceBonus() {
    const s = currentSave();
    if (!s.spouse || !BRIDES[s.spouse]) return;
    const b = BRIDES[s.spouse];
    if (s.spouse === 'kazumi') { game.nitro.charges += 1; game.stats.nitroDur *= 1.15; }
    if (s.spouse === 'aoi') { game.shield = Math.max(game.shield || 0, 6); game.item = pick(Math.random, ['turbo', 'shield', 'tire', 'oil']); }
    popup(`${b.name}: ${b.perkShort}!`, b.color);
  }
  /** Multiplicador de dinheiro (Tanuka) */
  const moneyMult = (s) => (s && s.spouse === 'tanuka' ? 1.25 : 1);

  function claim() {
    playDialogue(BRIDE_STORY, openChoice);
  }
  function openChoice() {
    const box = document.getElementById('bride-cards');
    box.innerHTML = BRIDE_KEYS.map((k) => {
      const b = BRIDES[k];
      const photo = BRIDE_PHOTOS[k];
      const img = photo || (() => { const c = BrideArt.figure(b.look, false, 0); return Sprites.makeCanvas(28 * 4, 48 * 4, (g) => { g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 112, 192); }).toDataURL(); })();
      return `<div class="bride-card" style="--bc:${b.bg}">
        <img src="${img}" alt="" class="${photo ? 'bride-photo' : ''}">
        <b class="bride-name">${b.name}</b>
        <small class="bride-title">${b.title}</small>
        <p class="bride-quote">“${b.quote}”</p>
        <span class="bride-perk">💍 ${b.perk}</span>
        <button data-action="pick-bride" data-bride="${k}">ESCOLHER ${b.name}</button>
      </div>`;
    }).join('');
    showScreen('brides');
    const first = box.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function choose(k) {
    const s = currentSave();
    s.spouse = k; writeSave(s);
    playDialogue(BRIDES[k].accept, () => wedding(k));
  }
  function wedding(k, after) {
    showScreen(null);
    document.body.classList.remove('racing');
    game.state = 'wedding';
    WeddingScene.start(k, () => {
      goMenu();
      if (after !== false) ACTIONS.trophies();
    });
  }
  /* ---------- A esposa durante a corrida ---------- */
  let talk = null, talkCd = 0, bustCache = {};
  const spouseKey = () => { const s = loadSave(); return s && s.spouse && BRIDES[s.spouse] ? s.spouse : null; };
  /** Fala da esposa em eventos da corrida (largada, ultrapassagem, nitro, batida, última volta, fim) */
  function say(ev, force) {
    const k = spouseKey(); if (!k || !game.race) return;
    const now = performance.now() / 1000;
    if (!force && now < talkCd) return;
    talk = { text: BRIDES[k].lines[ev], t0: now, dur: ev === 'win' || ev === 'lose' ? 3.5 : 2.2 };
    talkCd = now + (ev === 'overtake' ? 4 : 1.5);
  }
  /** Retratinho no HUD (embaixo, no meio) com o balão de fala */
  /** Retrato nítido da esposa no HUD: <div> por cima do canvas (a ilustração em resolução cheia) */
  let faceEl = null;
  function setFace(k, y) {
    if (!faceEl) {
      faceEl = document.createElement('div');
      faceEl.id = 'bride-face';
      document.getElementById('wrap').appendChild(faceEl);
    }
    if (!k) { faceEl.classList.remove('on'); return; }
    if (faceEl.dataset.k !== k) { faceEl.dataset.k = k; faceEl.style.backgroundImage = `url("${BRIDE_PHOTOS[k]}")`; faceEl.style.backgroundColor = BRIDES[k].bg; }
    faceEl.style.top = (y / H * 100) + '%';
    faceEl.classList.add('on');
  }
  function drawHUD(g) {
    const k = spouseKey(); if (!k || !game.race) { setFace(null); return; }
    const b = BRIDES[k];
    const bust = bustCache[k] || (bustCache[k] = BrideArt.bust(b.look, 1));
    const now = performance.now() / 1000, talking = talk && now - talk.t0 < talk.dur;
    const x = 4, y = H - 66 - (talking ? Math.round(Math.abs(Math.sin(now * 10)) * 2) : 0);   // acima do velocímetro (não cobre o carro)
    g.fillStyle = '#000'; g.fillRect(x - 1, y - 1, 32, 32);
    g.fillStyle = b.bg; g.fillRect(x, y, 30, 30);
    g.fillStyle = Sprites.shade(b.bg, 0.25); g.fillRect(x, y, 30, 2);
    if (BRIDE_PHOTOS[k]) { setFace(k, y); return drawTalk(g, b, x, y, talking); }   // ilustração nítida (HTML) + balão
    setFace(null);
    g.drawImage(bust, x + 1, y + 2);
    g.fillStyle = '#ff5a8a'; g.fillRect(x + 24, y + 23, 2, 2); g.fillRect(x + 27, y + 23, 2, 2); g.fillRect(x + 24, y + 25, 5, 2); g.fillRect(x + 25, y + 27, 3, 1);   // coraçãozinho
    drawTalk(g, b, x, y, talking);
  }
  /** Balão de fala ao lado do retrato */
  function drawTalk(g, b, x, y, talking) {
    if (!talking) return;
    const tw = PixelFont.width(talk.text) + 8, bx = x + 36, by = y + 9;
    g.fillStyle = '#000'; g.fillRect(bx - 1, by - 1, tw + 2, 12);
    g.fillStyle = '#ffffff'; g.fillRect(bx, by, tw, 10);
    g.fillRect(bx - 3, by + 3, 3, 4); g.fillStyle = '#000'; g.fillRect(bx - 4, by + 3, 1, 4);   // bico do balão apontando para ela
    PixelFont.draw(g, talk.text, bx + 4, by + 3, { color: Sprites.shade(b.bg, -0.2), shadow: false });
  }
  /* Esposa no banco do carona: as cabecinhas ficam encaixadas no VIDRO TRASEIRO de cada modelo.
   * O vidro é descoberto pelos próprios pixels do sprite (cor do vidro escolhida na oficina),
   * e as cabeças só aparecem onde há vidro. */
  const glassCache = new WeakMap();
  function glassInfo(img) {
    let info = glassCache.get(img);
    if (info) return info;
    const car = playerCar(), gl = customValue(car, 'glass').c, targets = [gl, Sprites.shade(gl, 0.45)].map((h) => parseInt(h.slice(1), 16));
    const w = img.width, h = img.height, data = img.getContext('2d').getImageData(0, 0, w, h).data;
    const mask = Sprites.makeCanvas(w, h, () => {}), mg = mask.getContext('2d');
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (data[i + 3] < 200) continue;
      const v = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      if (!targets.some((t) => Math.abs((t >> 16) - data[i]) + Math.abs(((t >> 8) & 255) - data[i + 1]) + Math.abs((t & 255) - data[i + 2]) < 24)) continue;
      mg.fillStyle = '#fff'; mg.fillRect(x, y, 1, 1);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      void v;
    }
    info = x1 < 0 ? null : { mask, x0, x1, y0, y1 };
    glassCache.set(img, info);
    return info;
  }
  const layerCache = new WeakMap();
  function drawPassengers(g, img, x, y, s, cut, destH) {
    const k = spouseKey(); if (!k || !img) return;
    const gi = glassInfo(img); if (!gi) return;
    const lk = BRIDES[k].look;
    let lc = layerCache.get(img);
    if (!lc || lc.k !== k) { lc = { k, layer: null }; layerCache.set(img, lc); }
    const layer = lc.layer || (lc.layer = Sprites.makeCanvas(img.width, img.height, (lg) => {
      const R = (px, py, w, h, c) => { lg.fillStyle = c; lg.fillRect(px, py, w, h); };
      const gw = gi.x1 - gi.x0 + 1, base = gi.y1 + 1;                 // cabeças "sentadas" na base do vidro
      const dx = gi.x0 + Math.round(gw * 0.25) - 2, px = gi.x0 + Math.round(gw * 0.72) - 3;
      R(dx, base - 4, 5, 4, '#1e1410'); R(dx + 1, base - 4, 3, 1, '#3a2a20');   // Murilo dirigindo
      if (lk.hat) {                                                    // Megumin com o chapéu de bruxa
        R(px, base - 2, 5, 2, lk.hair);
        R(px - 2, base - 3, 9, 1, '#1a1420'); R(px, base - 4, 5, 1, '#c8282a'); R(px + 1, base - 5, 3, 1, '#1a1420'); R(px + 2, base - 6, 1, 1, '#1a1420');
      } else if (lk.ears) {                                            // Raphtalia: orelhinhas + cabelo comprido
        R(px, base - 4, 5, 4, lk.hair); R(px + 1, base - 4, 2, 1, lk.hairHi);
        R(px - 1, base - 5, 2, 1, lk.hair); R(px + 4, base - 5, 2, 1, lk.hair);
      } else {                                                         // Rem: cabelo azul + tiara
        R(px, base - 4, 5, 4, lk.hair); R(px + 1, base - 3, 2, 1, lk.hairHi);
        R(px, base - 4, 5, 1, '#ffffff');
      }
      lg.globalCompositeOperation = 'destination-in';                 // corta tudo que não for vidro
      lg.drawImage(gi.mask, 0, 0);
    }));
    g.save(); g.globalAlpha = 0.85; g.imageSmoothingEnabled = false;
    // mesmas linhas e mesma escala da carroceria (acompanha a suspensão)
    g.drawImage(layer, 0, 0, img.width, cut, x, y, img.width * s, destH);
    g.restore();
  }
  return { isPlatinum, applyRaceBonus, moneyMult, claim, openChoice, choose, wedding, say, drawHUD, drawPassengers };
})();
