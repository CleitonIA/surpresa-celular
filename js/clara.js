'use strict';
/* ============================================================
 * CLARA NA ÁREA! (evento surpresa: a amiga carioca que ATRAPALHA o Murilo)
 *
 *  - Em algumas corridas (sorteio; nunca junto com a blitz do Matt),
 *    a Clara aparece NA FRENTE do Murilo num bugre de praia, com prancha no teto.
 *  - Ela fecha a faixa dele e vai jogando tralha de praia para trás:
 *      cadeira de praia / guarda-sol -> o carro roda e perde velocidade
 *      cooler de mate                 -> poça: o carro escorrega
 *    O escudo protege de tudo.
 *  - Provoca com gírias cariocas (retratinho com balão de fala).
 *  - Ultrapassou a Clara: bônus em dinheiro. Ninguém passou: depois de
 *    um tempo ela desiste e vai "pra praia".
 * ============================================================ */

NPCS.clara = {
  name: 'CLARA',
  image: 'assets/portraits/clara.png',
  // (igual à imagem) cachos azul-petróleo, pele morena, óculos espelhados, jaqueta preta, corrente prateada
  portrait: { bg: '#1e8a90', skin: '#c8865a', hair: '#1e8a90', hairStyle: 'curly', glasses: 'shades', outfit: 'jacket', jacket: '#1e1a22', inner: '#141414', mouth: 'smirk' },
};

const Clara = (() => {
  const CHANCE = 0.5;            // chance de ela aparecer numa corrida (quando não tem blitz)
  const EVENT_TIME = 34;         // segundos atrapalhando até desistir
  const DROP_EVERY = 1.7;        // intervalo entre as tralhas jogadas
  const BUGGY_W = 560;           // largura do bugre no mundo
  const JUNK = { chair: { w: 330, hitW: 0.28 }, umbrella: { w: 400, hitW: 0.32 }, cooler: { w: 280, hitW: 0.26 }, guaravita: { w: 230, hitW: 0.24 } };
  // o que ela joga (guaravita aparece mais: é a marca registrada dela)
  const DROPS = ['chair', 'umbrella', 'cooler', 'guaravita', 'guaravita'];
  const SPLASH_TIME = 3.2;       // segundos com guaraná escorrendo no para-brisa
  const HAIR = '#1e8a90', HAIR_HI = '#3ac0c8', SKIN = '#c8865a';

  const LINES = {
    start: ['AI, MERMAO! A CLARA TA NA AREA!', 'AQUI E RIO, PARCEIRO! NINGUEM PASSA!'],
    taunt: ['VAI FICAR AI ATRAS, MERMAO?', 'CARACA, TU E LENTO, HEIN!', 'ACELERA ESSA LATA, RAPAZ!', 'BISCOITO GLOBO E MATE: AQUI NAO PASSA!',
      'SAI DA FRENTE QUE EU TO PEGANDO SOL!', 'TA ACHANDO QUE E O LEBLON?', 'QUE ISSO, MERMAO, DIRIGE IGUAL TURISTA!',
      'ESSA E PELA MINHA BARRACA!', 'LEMBRA DO VERAO DE 2019, MURILO?', 'CADE MEU ENGRADADO DE GUARAVITA?!'],
    drop: { chair: 'TOMA CADEIRA DE PRAIA!', umbrella: 'GUARDA-SOL NA CARA!', cooler: 'OLHA O MATE! GELADINHO!', guaravita: 'TOMA GUARAVITA, MERMAO!' },
    hit: ['HAHAHA! CADEIRADA!', 'BEM FEITO, MERMAO!', 'ESCORREGOU NO MATE, NE?', 'ISSO AQUI E O RIO, QUERIDO!'],
    splash: ['GUARAVITA NA CARA! HAHAHA!', 'DESPERDICEI MEU GUARAVITA POR TU, HEIN!', 'LIMPA ESSE PARA-BRISA AI!'],
    passed: ['AH, QUALE, MERMAO!', 'CARACA... FOI SORTE!', 'TA BOM, TA BOM... DESSA VEZ PASSA.'],
    leave: ['FUI PRA PRAIA! FALOU!', 'CANSEI. VOU TOMAR UM MATE.', 'TCHAU, VOU PRO ARPOADOR!'],
  };
  const pickLine = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Sprites (pixel art própria, com contorno) ---------- */
  let SPR = null;
  function grid(w, h, draw) {
    const g = [];
    const set = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < w && y < h) g[y * w + x] = c; };
    const fill = (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) set(x + i, y + j, typeof c === 'function' ? c(x + i, y + j) : c); };
    const ell = (cx, cy, rx, ry, c) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(x, y, typeof c === 'function' ? c(x, y) : c);
    };
    draw({ set, fill, ell });
    return Sprites.outlined(w, h, (x, y) => g[y * w + x] || null, '#120c14');
  }
  /** Bugre de praia visto de trás: prancha no teto, santo-antônio, Clara de costas, rodas grandes */
  function buggy(frame) {
    return grid(40, 30, ({ set, fill, ell }) => {
      // prancha de surf amarrada no santo-antônio
      ell(20, 2, 18, 2, (x) => (Math.abs(x - 20) < 2 ? '#ff5aa8' : x < 12 ? '#fff0a0' : '#ffd23a'));
      // santo-antônio (barra de proteção)
      fill(8, 4, 2, 11, '#2a2a30'); fill(30, 4, 2, 11, '#2a2a30'); fill(8, 4, 24, 2, '#3a3a44');
      // Clara de costas: cachos azul-petróleo pulando e jaqueta preta
      const bob = frame ? 1 : 0;
      // cachos longos em espiral (como na foto): topo escuro e mechas "saca-rolha" caindo nas costas
      const DARK = '#0e5a60', ROOT = '#0a4248';
      const ringlet = (x0, yTop, len, ph) => {
        for (let i = 0; i < len; i++) {
          const k = (i + ph) % 4, x = x0 + (((i + ph) >> 1) % 2);
          const [a, b] = [[HAIR_HI, HAIR], [HAIR, DARK], [DARK, HAIR], [HAIR, HAIR_HI]][k];
          set(x, yTop + i, i < 2 ? ROOT : a); set(x + 1, yTop + i, i < 2 ? ROOT : b);
        }
      };
      ell(20, 8 + bob, 7, 4, ROOT);
      [[12, 8, 9, 0], [14, 6, 11, 1], [16, 5, 12, 2], [18, 5, 12, 3], [20, 5, 12, 0], [22, 5, 12, 1], [24, 6, 11, 2], [26, 8, 9, 3]]
        .forEach(([x, y, l, p]) => ringlet(x, y + bob, l, p));
      fill(12, 15, 16, 4, '#1e1a22'); fill(12, 15, 16, 1, '#2e2a34'); fill(19, 15, 2, 4, '#3a3640');
      // carroceria do bugre (fibra azul-petróleo, combinando com o cabelo dela)
      fill(4, 17, 32, 7, '#1ea0a8'); fill(4, 17, 32, 1, '#5ad8e0'); fill(4, 22, 32, 2, '#0e6a70');
      fill(5, 18, 4, 3, '#ff3030'); fill(31, 18, 4, 3, '#ff3030'); set(6, 18, '#ffb0b0'); set(32, 18, '#ffb0b0');   // lanternas
      for (let y = 18; y <= 21; y++) if (y % 2 === 0) fill(14, y, 12, 1, '#c8ccd4');                             // grade do motor
      fill(16, 24, 2, 2, '#8a8e98'); fill(22, 24, 2, 2, '#8a8e98');                                               // escapamentos
      set(20, 20, '#ffd23a'); set(19, 20, '#ff5aa8');                                                             // adesivo "RJ"
      // rodas grandes de areia (o sulco gira entre os quadros)
      for (const wx of [0, 31]) {
        fill(wx, 19, 9, 10, '#141418');
        for (let y = 20 + frame; y < 29; y += 2) fill(wx + 1, y, 7, 1, '#2e2e36');
      }
      fill(2, 29, 36, 1, 'rgba(0,0,0,0.35)');
    });
  }
  /** Bugre visto de LADO (créditos finais): virado para a direita, Clara ao volante com os cachos ao vento */
  function buggySide(frame) {
    return grid(64, 34, ({ set, fill, ell }) => {
      const bob = frame ? 1 : 0;
      // prancha de surf no teto
      ell(30, 4, 22, 2, (x) => (Math.abs(x - 30) < 2 ? '#ff5aa8' : x < 18 ? '#fff0a0' : '#ffd23a'));
      // santo-antônio
      fill(18, 6, 2, 12, '#2a2a30'); fill(40, 6, 2, 12, '#2a2a30'); fill(18, 6, 24, 2, '#3a3a44');
      // Clara: cachos azul-petróleo voando para trás, rosto, óculos escuros e jaqueta preta
      const DARK = '#0e5a60';
      ell(31, 11 + bob, 5, 4, HAIR);
      for (let i = 0; i < 9; i++) {                                     // mechas ao vento (para trás = esquerda)
        const y = 9 + bob + (i % 3) * 2, x = 26 - i, c = (i + frame) % 3 === 0 ? HAIR_HI : i % 2 ? DARK : HAIR;
        set(x, y, c); set(x, y + 1, c); if (i % 2) set(x, y + 2, DARK);
      }
      fill(32, 10 + bob, 4, 5, SKIN); set(35, 13 + bob, '#5a3424');   // rosto (pele morena)
      fill(33, 11 + bob, 4, 1, '#111'); set(36, 11 + bob, '#5ae0e8');      // óculos
      set(34, 9 + bob, HAIR_HI);
      fill(28, 15, 8, 4, '#1e1a22'); fill(36, 15, 4, 2, SKIN);       // jaqueta + braço no volante
      fill(39, 13, 1, 4, '#2a2a30');                                       // volante
      // carroceria de fibra azul-petróleo (bico mais baixo na frente)
      fill(4, 18, 54, 8, '#1ea0a8'); fill(4, 18, 54, 1, '#5ad8e0'); fill(4, 24, 54, 2, '#0e6a70');
      fill(46, 16, 14, 3, '#1ea0a8'); fill(46, 16, 14, 1, '#5ad8e0');
      fill(58, 19, 3, 3, '#fff6b0');                                        // farol
      fill(2, 19, 3, 3, '#ff3030');                                         // lanterna
      fill(20, 20, 6, 3, '#ffd23a'); set(21, 21, '#ff5aa8'); set(24, 21, '#ff5aa8');   // adesivo "RJ"
      fill(6, 26, 4, 2, '#8a8e98');                                         // escapamento
      // rodas grandes de areia
      for (const cx of [14, 48]) {
        ell(cx, 27, 6.5, 6.5, (x, y) => {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 27);
          return d <= 2 ? '#c8ccd4' : d <= 3.2 ? '#444' : (Math.floor(Math.atan2(y - 27, x - cx) * 3 + frame) % 2 ? '#141418' : '#2e2e36');
        });
      }
    });
  }
  /** Cadeira de praia listrada (azul e branca) */
  function chair() {
    return grid(20, 18, ({ set, fill }) => {
      fill(4, 1, 12, 9, (x) => ((x >> 1) % 2 ? '#ffffff' : '#2a6ad8'));       // encosto
      fill(3, 9, 14, 3, (x) => ((x >> 1) % 2 ? '#ffffff' : '#2a6ad8'));       // assento
      fill(3, 1, 1, 11, '#c8ccd4'); fill(16, 1, 1, 11, '#c8ccd4');            // armação
      fill(2, 7, 3, 1, '#c8ccd4'); fill(15, 7, 3, 1, '#c8ccd4');              // braços
      fill(3, 12, 1, 5, '#9aa0aa'); fill(16, 12, 1, 5, '#9aa0aa'); fill(6, 12, 1, 5, '#9aa0aa'); fill(13, 12, 1, 5, '#9aa0aa');
      set(5, 2, '#ffffff');
    });
  }
  /** Guarda-sol aberto, colorido, espetado na pista */
  function umbrella() {
    const cols = ['#e83a3a', '#ffffff', '#ffd23a', '#ffffff', '#2a6ad8', '#ffffff'];
    return grid(26, 30, ({ fill, ell, set }) => {
      ell(13, 9, 12.5, 8, (x, y) => (y > 9 ? null : cols[Math.floor((x + 1) / 4.4) % cols.length]));
      for (let x = 1; x < 26; x += 4) set(x, 9, '#c8c8d0');                     // bordinha
      fill(12, 9, 2, 19, '#f4f4f4'); fill(13, 9, 1, 19, '#c8ccd4');            // haste
      set(13, 0, '#ffd23a');
      fill(9, 27, 8, 2, '#e8c890');                                             // montinho de areia
    });
  }
  /** Cooler de isopor com mate derramando */
  function cooler() {
    return grid(20, 16, ({ fill, set }) => {
      fill(3, 3, 14, 9, '#f4f4f8'); fill(3, 3, 14, 2, '#2a6ad8'); fill(15, 5, 2, 7, '#c8ccd8');   // caixa + tampa
      fill(6, 7, 8, 2, '#ff9a1a'); set(7, 7, '#ffffff'); set(10, 7, '#ffffff'); set(12, 7, '#ffffff');   // rótulo "MATE"
      fill(7, 1, 6, 2, '#2a6ad8');                                              // alça
      fill(0, 12, 20, 3, 'rgba(190,120,40,0.75)');                              // poça de mate
      set(1, 12, 'rgba(255,200,120,0.8)'); set(17, 13, 'rgba(255,200,120,0.8)');
    });
  }
  /** Copinho de Guaravita: copo branco com tampa de alumínio e faixas diagonais verde, amarela, laranja e roxa */
  function guaravita() {
    const STR = ['#2e9e4f', '#ffd23a', '#ff9a1a', '#7a3cc8'];
    return grid(14, 20, ({ fill, set }) => {
      for (let y = 2; y < 19; y++) {
        const inset = Math.round((y - 2) * 0.12);
        for (let x = 1 + inset; x < 13 - inset; x++) {
          const band = Math.floor(((x + y * 0.8) % 12) / 3);              // faixas na diagonal
          let c = y < 6 || y > 15 ? '#f4f4f8' : STR[band];
          if (x === 1 + inset) c = '#ffffff';                              // brilho na lateral
          set(x, y, c);
        }
      }
      fill(4, 9, 6, 3, '#ffffff'); fill(5, 10, 4, 1, '#e8282a');          // faixa branca com o nome em vermelho
      fill(0, 0, 14, 2, '#d8dce4'); fill(1, 0, 12, 1, '#ffffff');          // tampinha de alumínio
      set(3, 4, '#ffffff'); set(10, 14, '#ffffff'); set(6, 17, '#d8f0ff'); // gotinhas geladas
    });
  }
  function sprites() {
    if (SPR) return SPR;
    SPR = { buggy: [buggy(0), buggy(1)], buggySide: [buggySide(0), buggySide(1)], chair: chair(), umbrella: umbrella(), cooler: cooler(), guaravita: guaravita(), face: null };
    // rostinho do HUD: mesmo desenhista das noivas, com óculos espelhados nos olhos e jaqueta preta
    const look = { skin: SKIN, hair: HAIR, hairHi: HAIR_HI, eye: '#3a2418', hair_style: 'curly', outfit: 'street' };
    const bust = BrideArt.bust(look, 1);
    const g = bust.getContext('2d');
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    R(9, 12, 4, 3, '#3aa8ff'); R(15, 12, 4, 3, '#3aa8ff'); R(13, 12, 2, 1, '#c8ccd4');   // lentes azuis espelhadas
    R(8, 11, 12, 1, '#c8ccd4'); R(10, 12, 1, 1, '#ffffff'); R(16, 12, 1, 1, '#ffffff');
    R(7, 17, 1, 2, '#c8ccd4'); R(20, 17, 1, 2, '#c8ccd4');                                // argolas
    R(10, 24, 8, 1, '#c8ccd4');                                                           // corrente
    SPR.face = bust;
    return SPR;
  }

  /* ---------- Estado ---------- */
  const L = () => game.track.length;
  const pz = () => (game.position + PLAYER_Z) % L();
  const say = (text) => { const c = game.clara; if (c) c.talk = { text, t0: performance.now() / 1000 }; };

  function setupRace() {
    sprites();
    const r = game.race, total = r.laps * L();
    const s = currentSave();
    const firstEver = game.track.id === STAGES[0].tracks[0] && !isWon(s, game.track.id);   // a 1ª corrida do jogo nunca tem
    const isFinal = game.track.id === STAGES.find((st) => st.key === 'boss').tracks[2] || game.track.id === 's1';
    // pode cair na mesma corrida que a blitz do Matt (ela só espera ele ir embora);
    // se ficou uma corrida sem aparecer, na próxima ela vem com certeza
    const eligible = !firstEver && !isFinal;
    const planned = eligible && (Math.random() < CHANCE || sinceLast >= 1);
    if (eligible) sinceLast = planned ? 0 : sinceLast + 1;
    game.clara = {
      planned,
      triggerAt: total * (0.1 + Math.random() * 0.25),       // logo no comecinho, antes da corrida acabar
      active: false, done: false, phase: 'chase', timer: 0, z: 0, x: 0, speed: 0,
      dropT: 0, tauntT: 4, bumpCd: 0, brakeT: 0, brakeCd: 7, junk: [], talk: null,
    };
  }

  let sinceLast = 1;            // corridas seguidas sem a Clara (começa em 1: a 1ª corrida possível já tem)

  /** Primeira vez que ela aparece: a corrida pausa e ela conta por que vive atrapalhando o Murilo */
  function intro(then) {
    const s = currentSave();
    if (s.seen && s.seen.clara_intro) { then(); return; }
    s.seen = s.seen || {}; s.seen.clara_intro = true; writeSave(s);
    const prev = game.state;
    game.state = 'busted';                                    // congela a corrida durante a conversa
    document.body.classList.remove('racing');
    AudioFX.engine(0, false);
    playDialogue(CLARA_STORY.intro, () => {
      game.state = prev === 'race' ? 'race' : prev;
      showScreen(null);
      document.body.classList.add('racing');
      then();
    });
  }

  function start() {
    const c = game.clara;
    c.starting = true;
    intro(() => { c.starting = false; begin(); });
  }
  function begin() {
    const c = game.clara;
    c.active = true; c.phase = 'chase'; c.timer = 0;
    c.z = U.increase(pz(), 2300, L());
    c.x = U.limit(game.playerX, -0.6, 0.6);
    c.speed = Math.max(game.speed, MAX_SPEED * 0.3);
    c.dropT = 1.4; c.tauntT = 5;
    say(pickLine(LINES.start));
    popup('A CLARA TA NA AREA!', '#5ae0e8');
    game.shake = Math.max(game.shake || 0, 0.12);
    [659, 784, 988, 784].forEach((f, i) => setTimeout(() => AudioFX.tone(f, 0.12, 'square', 0.08), i * 110));
  }

  function hitJunk(j) {
    const cc = game.clara; cc.grace = 1.0; cc.dropT = Math.max(cc.dropT, 1.1);   // respiro: não vira uma sequência sem fim de batidas
    j.hit = true;
    if (game.shield > 0) { AudioFX.shieldBlock(); popup('ESCUDO! A TRALHA VOOU LONGE', '#7CFC9A'); return; }
    if (j.kind === 'cooler') {
      game.slip = 1.3; game.speed *= 0.78; AudioFX.splash();
      popup('MATE NA PISTA! ESCORREGOU!', '#ff9a1a');
    } else if (j.kind === 'guaravita') {
      // guaraná espirra no para-brisa: a visão fica atrapalhada por uns segundos
      game.speed *= 0.82; AudioFX.splash();
      const c = game.clara;
      c.splash = SPLASH_TIME;
      c.drops = Array.from({ length: 24 }, () => ({ x: 20 + Math.random() * (W - 40), y: 30 + Math.random() * (H - 90), r: 7 + Math.random() * 16, v: 5 + Math.random() * 12 }));
      popup('GUARAVITA NO PARA-BRISA!', '#ffd23a');
      say(pickLine(LINES.splash));
      if (typeof Brides !== 'undefined') Brides.say('hit');
      return;
    } else {
      game.spin = 1.2; game.speed *= 0.62; game.shake = 0.3; AudioFX.carHit();
      popup(j.kind === 'chair' ? 'CADEIRADA!' : 'GUARDA-SOL NA CARA!', '#ff5aa8');
      if (j.kind === 'chair') Achievements.event('clara_chair');
    }
    say(pickLine(LINES.hit));
    if (typeof Brides !== 'undefined') Brides.say('hit');
  }

  function update(dt) {
    const c = game.clara, r = game.race;
    if (!c || !r) return;
    const p = pz();
    if (c.splash > 0) { c.splash -= dt; for (const d of c.drops) d.y += d.v * dt; }   // guaraná escorrendo
    if (c.grace > 0) c.grace -= dt;
    // tralha largada na pista (continua lá mesmo depois que ela vai embora)
    for (const j of c.junk) {
      j.age += dt;
      if (j.hit) continue;
      if (!(c.grace > 0) && Math.abs(wrapDelta(j.z - p, L())) < 150 && U.overlap(game.playerX, PLAYER_W * 0.8, j.x, JUNK[j.kind].hitW)) hitJunk(j);
    }
    c.junk = c.junk.filter((j) => !j.hit && j.age < 20);
    const blitzOn = r.blitz && r.blitz.active;                // espera a blitz do Matt acabar
    if (c.planned && !c.active && !c.done && !c.starting && !blitzOn && r.dist >= c.triggerAt && game.speed > MAX_SPEED * 0.3) start();   // aparece com o Murilo andando
    if (!c.active) return;
    c.timer += dt;
    if (c.bumpCd > 0) c.bumpCd -= dt;
    const dz = wrapDelta(c.z - p, L());                       // > 0: Clara na frente

    // velocidade: fica sempre um pouquinho à frente do Murilo
    const base = Math.max(game.speed, MAX_SPEED * 0.2);        // acompanha a velocidade do Murilo (devagar se ele estiver devagar)
    let target;
    // fica colada na frente (300 a 1000 de distância) e acelera forte quando o Murilo encosta do lado
    if (c.phase === 'chase') target = dz > 800 ? base * 0.8 : dz > 300 ? base * 0.98 : dz > -400 ? base * 1.1 : base * 0.85;
    else if (c.phase === 'passed') target = base * 0.7;       // ficou para trás e desistiu
    else target = base * 1.35;                                // indo embora pra praia
    // freada de sacanagem: o Murilo colado atrás, na mesma faixa -> ela pisa no freio
    if (c.phase === 'chase') {
      if (c.brakeT > 0) {
        c.brakeT -= dt; target = base * 0.72;
        if (Math.abs(game.playerX - c.x) > 0.45 || dz < 150) { c.brakeT = 0; target = base * 1.15; }   // tentou desviar: ela solta o freio e acelera para fechar
      }
      else if ((c.brakeCd -= dt) <= 0 && dz > 350 && dz < 1100 && Math.abs(game.playerX - c.x) < 0.3) {
        c.brakeT = 0.5; c.brakeCd = 5 + Math.random() * 3;
        say(pickLine(['OPA! FREEI! HAHAHA!', 'FREIO DE MAO, MERMAO!', 'SEGURA ESSA, MERMAO!']));
      }
    }
    const seg = findSegment(c.z), ac = Math.abs(seg.curve);
    if (ac > 0.1) target = Math.min(target, MAX_SPEED * 1.02 / (ac * CENTRIFUGAL));
    // limite do bugre: mais rápido que o carro do Murilo sem nitro, mas o NITRO passa dela
    target = Math.min(target, c.phase === 'chase' ? MAX_SPEED * 0.98 : MAX_SPEED * 1.15);
    c.speed += U.limit(target - c.speed, -MAX_SPEED * 0.6 * dt, MAX_SPEED * 0.45 * dt);
    c.z = U.increase(c.z, c.speed * dt, L());

    if (c.phase === 'chase') {
      // fecha a faixa do Murilo (devagar o bastante para dar para desviar)
      if (dz > 350 && dz < 2600) c.x += U.limit(U.limit(game.playerX, -0.8, 0.8) - c.x, -1, 1) * 1.4 * dt;   // fecha a faixa pela frente (mas não joga o bugre em cima quando ele já está do lado)
      // joga tralha para trás: mira na faixa do Murilo e às vezes joga duas para fechar o desvio
      c.dropT -= dt;
      if (c.dropT <= 0 && dz > 250 && c.junk.length < 14) {
        const kind = DROPS[Math.floor(Math.random() * DROPS.length)];
        const aim = Math.random() < 0.55 ? game.playerX + (Math.random() - 0.5) * 0.15 : c.x + (Math.random() - 0.5) * 0.3;
        c.junk.push({ kind, z: U.increase(c.z, -160, L()), x: U.limit(aim, -0.9, 0.9), age: 0, hit: false });
        if (Math.random() < 0.25) {                           // a segunda tralha fecha o lado para onde ele desviaria
          const side = aim > 0 ? -1 : 1;
          c.junk.push({ kind: DROPS[Math.floor(Math.random() * DROPS.length)], z: U.increase(c.z, -260, L()), x: U.limit(aim + side * 0.45, -0.9, 0.9), age: 0, hit: false });
        }
        c.dropT = DROP_EVERY * (0.75 + Math.random() * 0.5);
        if (Math.random() < 0.5) say(LINES.drop[kind]);
        AudioFX.tone(330, 0.08, 'square', 0.06);
      }
      // provocações
      c.tauntT -= dt;
      if (c.tauntT <= 0) { say(pickLine(LINES.taunt)); c.tauntT = 5 + Math.random() * 3; }
      // encostou no bugre
      if (Math.abs(dz) < CAR_LEN && U.overlap(game.playerX, PLAYER_W, c.x, PLAYER_W * 0.9) && c.bumpCd <= 0) {
        c.bumpCd = 0.6;
        if (game.shield > 0) { AudioFX.shieldBlock(); c.speed *= 0.6; }
        else { game.speed *= 0.72; game.shake = 0.22; AudioFX.carHit(); game.playerX += game.playerX >= c.x ? 0.3 : -0.3; say(pickLine(LINES.hit)); }
      }
      // ultrapassou!
      if (dz < -500) {                                       // precisa abrir vantagem para passar
        c.phase = 'passed'; c.done = true;
        const bonus = 600 * ((game.sel && game.sel.si) + 1 || 1);
        const s = currentSave(); s.money += bonus; writeSave(s);
        popup('PASSOU PELA CLARA! +' + fmtMoney(bonus), '#3fd16b');
        say(pickLine(LINES.passed));
        AudioFX.pass();
        Achievements.event('clara_pass');
      } else if (c.timer >= EVENT_TIME) {
        c.phase = 'leaving'; c.done = true;
        say(pickLine(LINES.leave));
      }
    }
    // saiu de cena
    if (c.phase !== 'chase' && (dz > 7000 || dz < -4500)) c.active = false;
  }

  /** Bugre e tralhas no mapa de objetos do mundo (desenhados com o resto da pista) */
  function worldObjects(map, N) {
    const c = game.clara;
    if (!c || !game.race) return map;
    const S2 = sprites();
    const add = (z, o) => { const i = Math.floor(z / SEG_LEN) % N; if (!map.has(i)) map.set(i, []); map.get(i).push(o); };
    for (const j of c.junk) add(j.z, { z: j.z, x: j.x, img: S2[j.kind], worldW: JUNK[j.kind].w, shadow: j.kind === 'guaravita', bob: j.kind === 'guaravita' });   // o copinho vem quicando
    if (c.active) add(c.z, { z: c.z, x: c.x, img: S2.buggy[Math.floor(performance.now() / 120) % 2], worldW: BUGGY_W });
    return map;
  }

  /** Retrato ilustrado da Clara (o PNG que veio da foto) num <img> por cima do canvas: fica nítido */
  let faceEl = null;
  function setFace(on) {
    if (!faceEl) {
      faceEl = document.createElement('img');
      faceEl.id = 'clara-face'; faceEl.alt = ''; faceEl.src = NPCS.clara.image;
      document.getElementById('wrap').appendChild(faceEl);
    }
    faceEl.classList.toggle('on', !!on);
  }

  /** Faixa "CLARA NA ÁREA" + rostinho com balão de fala */
  function drawHUD(g) {
    const c = game.clara;
    if (!c || !game.race) { setFace(false); return; }
    const now = performance.now() / 1000;
    // guaraná no para-brisa: gotas amarelo-alaranjadas escorrendo pela tela
    if (c.splash > 0 && c.drops) {
      const a = Math.min(1, c.splash / 0.8);
      for (const d of c.drops) {
        g.fillStyle = `rgba(255,170,40,${(0.78 * a).toFixed(2)})`;
        g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 0.8, 0, 0, Math.PI * 2); g.fill();
        g.fillRect(Math.round(d.x - d.r * 0.25), Math.round(d.y), Math.max(2, Math.round(d.r * 0.4)), Math.round(d.r * 1.4));   // escorrendo
        g.fillStyle = `rgba(255,240,180,${(0.7 * a).toFixed(2)})`;
        g.fillRect(Math.round(d.x - d.r * 0.4), Math.round(d.y - d.r * 0.4), 2, 2);   // brilho da gota
      }
    }
    const talking = c.talk && now - c.talk.t0 < 2.6;
    if (!c.active && !talking) { setFace(false); return; }
    const F = PixelFont, S2 = sprites();
    if (c.active && c.phase === 'chase') {
      const blink = Math.floor(now * 4) % 2;
      const bx = W / 2 - 56, by = 24;
      g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(bx, by, 112, 16);
      F.draw(g, 'CLARA NA AREA!', W / 2, by + 2, { align: 'center', color: blink ? '#5ae0e8' : '#ff5aa8' });
      g.fillStyle = '#222'; g.fillRect(bx + 4, by + 10, 104, 3);
      g.fillStyle = '#5ae0e8'; g.fillRect(bx + 4, by + 10, Math.round(104 * Math.max(0, 1 - c.timer / EVENT_TIME)), 3);
    }
    // rostinho (logo abaixo do painel de posição) e balão
    const x = 4, y = 50;
    g.fillStyle = '#000'; g.fillRect(x - 1, y - 1, 32, 32);
    g.fillStyle = '#1e8a90'; g.fillRect(x, y, 30, 30);
    g.fillStyle = '#5ad8e0'; g.fillRect(x, y, 30, 2);
    setFace(true);                                            // retrato de verdade (PNG nítido por cima do canvas)
    if (talking) {
      const tw = F.width(c.talk.text) + 8, bx = x + 36, by = y + 9;
      g.fillStyle = '#000'; g.fillRect(bx - 1, by - 1, tw + 2, 12);
      g.fillStyle = '#ffffff'; g.fillRect(bx, by, tw, 10);
      g.fillRect(bx - 3, by + 3, 3, 4);
      F.draw(g, c.talk.text, bx + 4, by + 3, { color: '#0e6a70', shadow: false });
    }
  }

  /** Console ADM: a Clara aparece com certeza na próxima corrida */
  const forceNext = () => { sinceLast = 99; };
  return { setupRace, update, worldObjects, drawHUD, sprites, forceNext };
})();
