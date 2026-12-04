'use strict';
/* ============================================================
 * Sprites em pixel art gerados por código (nenhuma imagem externa).
 * Cada sprite é um <canvas> pequeno desenhado pixel a pixel.
 * ============================================================ */

/** Unidades de mundo por pixel de sprite de cenário */
const PIX = 60;

const Sprites = (() => {
  function makeCanvas(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    fn(g, w, h);
    return c;
  }
  function rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  /** Mistura duas cores #rrggbb (t = peso da segunda) */
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  }

  /** Clareia (f>0) ou escurece (f<0) uma cor #rrggbb */
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round((t - r) * p + r); gg = Math.round((t - gg) * p + gg); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
  }

  /* ============ VEÍCULOS (vistos de trás, 40x24) ============
   * style: 'sport' (padrão) | 'chevette' | 'van'
   * lean: -1 esquerda, 0 reto, 1 direita | brake: luz de freio */
  /* opt (personalização, só no estilo 'sport'):
   *   stripe: 'none' | 'center' | 'double'   stripeColor: cor das faixas
   *   spoiler: 'none' | 'small' | 'big'       glass: cor dos vidros */
  function car(col, lean, brake, style = 'sport', opt = {}) {
    if (style === 'wheelbarrow') return wheelbarrowRear(col, lean, brake ? 1 : 0, opt.rider || 'alek');
    return makeCanvas(40, 24, (g) => {
      drawCarBody(g, col, lean, brake, style, opt);
      paintStripes(g, col, lean, style, opt);
      drawCarExtras(g, col, lean, style, opt);
    });
  }

  /* ---- Visual do piloto que empurra o carrinho (Alek ou o Murilo, se ele ganhar o carrinho) ---- */
  function riderLook(rider) {
    return rider === 'alek'
      ? { skin: '#b8703e', hair: '#3a1e14', shirt: '#f0f0f0', shirtD: '#b4b4be', pants: '#3a5a9a', sole: '#9aa0aa', print: '#2a5ab8', hat: true }
      : { skin: '#eaa87a', hair: '#1e1410', shirt: '#1c1c1c', shirtD: '#0a0a0a', pants: '#2c4678', sole: '#9aa0aa', print: '#d62828', hat: false };
  }

  /* ---- Carrinho de mão visto de trás (40x38, contornado): o piloto corre a pé empurrando,
   *      a caçamba aparece dos dois lados do corpo e os cabos vão até as mãos.
   *      frame 0/1 alterna as pernas da corrida; lean inclina o corpo nas curvas ---- */
  function wheelbarrowRear(col, lean, frame, rider) {
    const W2 = 40, H2 = 38, grid = [];
    const lk = riderLook(rider), L = lean;
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W2 && y < H2) grid[y * W2 + x] = c; };
    const fill = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
    const ell = (cx, cy, rx, ry, fn) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
        if (d <= 1) { const c = fn(x, y, d); if (c) set(x, y, c); }
      }
    };
    const bob = frame ? -1 : 0;                         // o corpo sobe a cada passada
    const metal = '#9aa2ac', metalL = '#dfe4ea', metalD = '#5a6068';

    // ---- caçamba (mais à frente, aparece acima dos ombros e dos lados) ----
    // vista de cima/de trás: a boca da caçamba (interior com terra) aparece em volta dos ombros
    for (let y = 8; y <= 20; y++) {
      const t = (y - 8) / 12, half = Math.round(18 - t * 5);
      for (let x = 20 - half; x < 20 + half; x++) {
        const edgeX = x < 20 - half + 2 || x >= 20 + half - 2;
        let c;
        if (y === 8) c = metalL;                                         // borda enrolada (frente)
        else if (y <= 12 && !edgeX) c = (x * 7 + y * 3) % 5 < 2 ? '#c89a52' : (x + y) % 3 ? '#a8783a' : '#8a5e2a';   // terra lá dentro
        else if (y === 13) c = metalL;                                   // borda de trás
        else if (y === 14) c = metal;
        else if (y >= 19) c = col.dark;
        else if (x < 20 - half + 2) c = col.light;
        else if (x >= 20 + half - 2) c = col.dark;
        else c = (x + y) % 7 === 0 ? shade(col.body, -0.12) : col.body;  // chapa com amassadinhos
        if (y <= 12 && edgeX) c = x < 20 ? col.light : col.dark;          // laterais da caçamba
        set(x + L, y, c);
      }
    }
    // pés de apoio da caçamba
    fill(10 + L, 21, 2, 5, metalD); fill(28 + L, 21, 2, 5, metalD);
    // roda lá na frente (aparece entre as pernas)
    ell(20 + L, 27, 4, 4, (x, y, d) => (d > 0.55 ? '#141414' : d > 0.2 ? '#3a3a3a' : metalL));

    // ---- cabos de madeira: saem por baixo da caçamba e vêm até as mãos ----
    for (let i = 0; i < 6; i++) {
      const dx = Math.round(i * 0.35);
      fill(6 + L - dx, 19 + i, 2, 1, i % 3 ? '#7a5228' : '#9a6a38');
      fill(32 + L + dx, 19 + i, 2, 1, i % 3 ? '#7a5228' : '#5a3a1a');
    }
    // empunhaduras pretas
    fill(4 + L, 24, 3, 2, '#1a1a1a'); fill(33 + L, 24, 3, 2, '#1a1a1a');

    // ---- pernas correndo e tênis ----
    const lUp = frame ? 3 : 0, rUp = frame ? 0 : 3;
    fill(14, 27 + bob, 5, 8 - lUp, lk.pants); fill(14, 27 + bob, 1, 8 - lUp, shade(lk.pants, 0.2));
    fill(21, 27 + bob, 5, 8 - rUp, lk.pants); fill(25, 27 + bob, 1, 8 - rUp, shade(lk.pants, -0.3));
    fill(13, 35 - lUp + bob, 6, 2, '#f6f6f6'); fill(13, 36 - lUp + bob, 6, 1, '#a0a6b0');
    fill(21, 35 - rUp + bob, 6, 2, '#f6f6f6'); fill(21, 36 - rUp + bob, 6, 1, '#a0a6b0');
    fill(14, 35 - lUp + bob, 4, 1, '#d62828'); fill(22, 35 - rUp + bob, 4, 1, '#d62828');   // solado colorido
    // shorts/cintura
    fill(13, 25 + bob, 14, 3, shade(lk.pants, -0.15));

    // ---- tronco (camiseta) inclinado para frente ----
    const tx = 12 + L, ty = 14 + bob;
    fill(tx, ty, 16, 12, lk.shirt);
    fill(tx, ty, 2, 12, shade(lk.shirt, -0.06));
    fill(tx + 13, ty, 3, 12, lk.shirtD);
    fill(tx, ty + 11, 16, 1, lk.shirtD);
    // estampa nas costas: número 1 do campeão
    fill(tx + 5, ty + 3, 6, 6, lk.print); fill(tx + 6, ty + 4, 4, 4, shade(lk.print, 0.35));
    fill(tx + 7, ty + 4, 2, 4, lk.print); set(tx + 6, ty + 5, lk.print);
    // braços esticados até os cabos
    for (let i = 0; i < 9; i++) {
      const dx = Math.round(i * 0.55);
      fill(tx - 2 - dx, ty + 1 + i, 3, 1, i < 3 ? lk.shirt : lk.skin);
      fill(tx + 15 + dx, ty + 1 + i, 3, 1, i < 3 ? lk.shirtD : shade(lk.skin, -0.15));
    }
    fill(4 + L, 23, 4, 2, lk.skin); fill(32 + L, 23, 4, 2, shade(lk.skin, -0.15));   // mãos nos cabos

    // ---- cabeça (de costas): nuca, cabelo cacheado e chapéu ----
    const hx = 20 + L, hy = 9 + bob;
    fill(hx - 3, hy + 3, 6, 3, lk.skin); fill(hx + 1, hy + 3, 2, 3, shade(lk.skin, -0.15));   // nuca/pescoço
    ell(hx, hy, 5.5, 4.5, (x, y) => ((x * 3 + y * 5) % 4 === 0 ? shade(lk.hair, 0.3) : lk.hair));  // cachos
    set(hx - 6, hy + 1, lk.skin); set(hx + 5, hy + 1, shade(lk.skin, -0.15));               // orelhas
    if (lk.hat) {
      fill(hx - 9, hy - 2, 18, 2, '#1c1c22'); fill(hx - 8, hy - 2, 16, 1, '#34343c');        // aba larga
      ell(hx, hy - 4, 6, 4, (x, y) => {                                                     // copa cinza e preta
        if (y >= hy - 3) return '#1c1c22';                                                  // faixa preta
        return x < hx - 1 ? '#d8d4cc' : x < hx + 3 ? '#bab6ae' : '#9a968e';
      });
      fill(hx - 6, hy - 5, 2, 1, '#f0ece4');                                                // brilho
      for (let i = 0; i < 6; i++) { set(hx - 7 - (i > 3 ? 1 : 0), hy + i, '#111'); set(hx + 6 + (i > 3 ? 1 : 0), hy + i, '#111'); }   // cordinha
      set(hx - 2, hy + 6, '#111'); set(hx - 1, hy + 6, '#d8d4cc');                          // trava da cordinha
    } else {
      fill(hx - 5, hy - 4, 10, 2, shade(lk.hair, 0.3));                                     // topete penteado
    }

    const cv = outlined(W2, H2, (x, y) => grid[y * W2 + x] || null);
    // sombra no chão (sem contorno)
    const g = cv.getContext('2d');
    g.globalCompositeOperation = 'destination-over';
    rect(g, 'rgba(0,0,0,0.35)', 6, 36, 28, 2);
    g.globalCompositeOperation = 'source-over';
    return cv;
  }

  /* ---- Carrinho de mão de LADO (cenas do Alek): 72x48, 2 quadros de corrida.
   *      O piloto tem as mesmas proporções do boneco de corpo inteiro (cabeça grande, chibi) ---- */
  function wheelbarrowSide(col, frame = 0, rider = 'alek') {
    const W2 = 72, H2 = 48, OY = 4, grid = [];         // OY: espaço em cima para o chapéu
    const lk = riderLook(rider);
    const set = (x, y, c) => { y += OY; if (x >= 0 && y >= 0 && x < W2 && y < H2) grid[y * W2 + x] = c; };
    const fill = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
    const ell = (cx, cy, rx, ry, fn) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
        if (d <= 1) { const c = fn(x, y, d); if (c) set(x, y, c); }
      }
    };
    const line = (x0, y0, x1, y1, c, th = 1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) fill(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th, th, c);
    };
    const bob = frame ? -1 : 0;
    const metalL = '#dfe4ea', metal = '#9aa2ac';

    // ---- piloto correndo (atrás, à esquerda), inclinado para frente ----
    // rider 'none': carrinho vazio (o Alek largou os cabos)
    if (rider !== 'none') {
      const skD = shade(lk.skin, -0.18), hl = shade(lk.hair, 0.28), jeansD = shade(lk.pants, -0.25);
      // pernas (jeans): passada larga alternada; tênis brancos com sola cinza
      if (frame) { line(16, 30, 10, 38, lk.pants, 3); line(18, 30, 24, 37, jeansD, 3); }
      else { line(16, 30, 21, 38, lk.pants, 3); line(18, 30, 12, 36, jeansD, 3); }
      const feet = frame ? [[7, 40], [23, 39]] : [[20, 40], [9, 38]];
      for (const [fx, fy] of feet) { fill(fx, fy, 6, 2, '#f6f6f6'); fill(fx, fy + 2, 6, 1, lk.sole); }
      // tronco (camiseta branca) inclinado para frente, com sombra nas costas
      for (let i = 0; i < 13; i++) {
        const x0 = 20 - Math.round(i * 0.45);
        fill(x0, 17 + i + bob, 10, 1, i > 10 ? lk.shirtD : lk.shirt);
        fill(x0, 17 + i + bob, 2, 1, shade(lk.shirt, -0.12));
      }
      // braço esticado até o cabo (manga branca + braço de pele)
      line(25, 19 + bob, 27, 22 + bob, lk.shirt, 3);
      line(27, 23 + bob, 29, 26, lk.skin, 2); line(28, 23 + bob, 30, 26, skD);
      fill(29, 26, 3, 3, lk.skin);                                                          // mão no cabo
      // ---- cabeça grande de perfil (olhando para a direita) ----
      const hx = 25, hy = 9 + bob;
      ell(hx, hy, 6.5, 6.5, (x, y) => {
        if (x < hx - 1 || y < hy - 4) return ((x * 3 + y * 5) % 4 === 0) ? hl : lk.hair;    // cabelo cacheado atrás
        return x > hx + 4 ? skD : lk.skin;
      });
      for (const [x, y] of [[hx - 6, hy + 2], [hx - 5, hy + 4], [hx - 7, hy], [hx - 4, hy + 5]]) set(x, y, lk.hair);   // cachos saindo
      fill(hx - 1, hy - 1, 2, 3, skD); set(hx, hy, shade(lk.skin, -0.3));                   // orelha
      fill(hx + 3, hy - 1, 2, 3, '#2a1a10'); set(hx + 3, hy - 1, '#ffffff');                // olho grande com brilho
      fill(hx + 2, hy - 3, 4, 1, shade(lk.hair, -0.1));                                     // sobrancelha
      fill(hx + 7, hy + 1, 1, 2, lk.skin); set(hx + 7, hy + 2, skD);                        // nariz
      fill(hx + 3, hy + 3, 4, 1, '#2a1a10');                                                // bigodinho
      fill(hx + 4, hy + 4, 2, 1, '#8a3e36');                                                // boca
      const stub = mix(lk.skin, lk.hair, 0.35);
      fill(hx + 1, hy + 4, 2, 2, stub); fill(hx + 3, hy + 5, 3, 1, stub);                   // barba rala
      fill(hx - 1, hy + 6, 3, 2, skD);                                                      // pescoço
      if (lk.hat) {
        // chapéu de pescador igual ao do boneco: copa cinza (parte de trás preta), faixa preta e aba larga
        for (let y = hy - 10; y <= hy - 6; y++) {
          const inset = y === hy - 10 ? 2 : 0;
          for (let x = hx - 5 + inset; x <= hx + 5 - inset; x++) {
            set(x, y, y >= hy - 6 ? '#1c1c22' : x < hx - 1 ? '#1c1c22' : x < hx + 3 ? '#d8d4cc' : '#aaa69e');
          }
        }
        fill(hx, hy - 9, 2, 1, '#f0ece4');                                                  // brilho
        fill(hx - 9, hy - 5, 19, 2, '#1c1c22'); fill(hx - 8, hy - 5, 17, 1, '#34343c');     // aba
        line(hx - 2, hy - 3, hx - 1, hy + 4, '#111'); line(hx - 1, hy + 4, hx + 2, hy + 6, '#111');   // cordinha até o queixo
        set(hx + 2, hy + 6, '#111');                                                        // trava da cordinha (preta)
      } else {
        fill(hx - 6, hy - 7, 11, 3, lk.hair); fill(hx - 4, hy - 7, 6, 1, hl);              // cabelo penteado (Murilo)
      }
    }

    // ---- cabos de madeira ----
    line(28, 27, 46, 25, '#7a5228', 2); line(28, 27, 46, 25, '#9a6a38');
    fill(27, 27, 3, 2, '#1a1a1a');
    // ---- caçamba (trapézio) ----
    for (let y = 18; y <= 30; y++) {
      const t = (y - 18) / 12, x0 = Math.round(38 + t * 6), x1 = Math.round(69 - t * 8);
      for (let x = x0; x <= x1; x++) {
        let c = col.body;
        if (y <= 19) c = y === 18 ? metalL : metal;
        else if (y >= 29) c = col.dark;
        else if (x <= x0 + 1) c = col.light;
        else if (x >= x1 - 1) c = col.dark;
        else if (y === 24) c = shade(col.body, -0.15);                                     // dobra da chapa
        set(x, y, c);
      }
    }
    for (let x = 40; x < 68; x++) if ((x * 7) % 5 < 2) set(x, 17, x % 3 ? '#a8783a' : '#c89a52');   // terra
    // pé de apoio e garfo da roda
    line(46, 30, 44, 38, '#5a6068', 2);
    line(58, 30, 62, 34, '#5a6068', 2);
    // roda (gira: raios alternam)
    ell(62, 37, 6, 6, (x, y, d) => {
      if (d > 0.6) return '#141414';
      if (d < 0.12) return metalL;
      const ang = Math.atan2(y + 0.5 - 37, x + 0.5 - 62) + (frame ? Math.PI / 4 : 0);
      return Math.abs(Math.sin(ang * 2)) < 0.3 ? metal : '#3a3a3a';
    });

    return outlined(W2, H2, (x, y) => grid[y * W2 + x] || null);
  }

  /** Carroceria de cada modelo (vista de trás) */
  function drawCarBody(g, col, lean, brake, style, opt) {
    {
      const L = lean;
      rect(g, 'rgba(0,0,0,0.35)', 1, 21, 38, 3);                       // sombra
      if (style !== 'wheelbarrow') { rect(g, '#111', 2, 15, 8, 9); rect(g, '#111', 30, 15, 8, 9); }      // pneus (o carrinho de mão não tem)
      if (style !== 'wheelbarrow') { rect(g, '#2e2e2e', 3, 16, 6, 1); rect(g, '#2e2e2e', 31, 16, 6, 1); }
      const tl = brake ? '#ff4040' : '#9c1616';

      if (style === 'van') {
        rect(g, col.dark, 2, 0, 36, 18);
        rect(g, col.body, 3, 0, 34, 16);
        rect(g, col.light, 3, 0, 34, 1);
        rect(g, '#1b2a4a', 6 + L, 2, 12, 6); rect(g, '#1b2a4a', 22 + L, 2, 12, 6);
        rect(g, col.dark, 19, 1, 2, 15);                               // divisão das portas
        rect(g, tl, 3, 9, 3, 6); rect(g, tl, 34, 9, 3, 6);
        rect(g, '#eeeeee', 16, 12, 8, 3);
        rect(g, '#2a2a2a', 2, 16, 36, 3); rect(g, '#8a8a8a', 2, 16, 36, 1);
        return;
      }

      const gl = opt.glass || '#1b2a4a', glHi = shade(gl, 0.45);

      /* ---- Carrinho de mão (chefe secreto Alek): visto de trás, o piloto vai a pé empurrando,
       *      com a caçamba na frente e os dois cabos nas mãos. 'brake' alterna o passo da corrida ---- */
      if (style === 'wheelbarrow') {
        const rider = opt.rider || 'alek';
        const skin = rider === 'alek' ? '#b8703e' : '#e8a878', shirt = rider === 'alek' ? '#ececec' : '#1a1a1a';
        const shirtD = rider === 'alek' ? '#b8b8c0' : '#0a0a0a', pants = rider === 'alek' ? '#3a3a44' : '#2c4678';
        // caçamba à frente (aparece dos lados do corpo) e a roda lá na frente
        rect(g, col.dark, 5 + L, 9, 30, 6); rect(g, col.body, 6 + L, 9, 28, 4); rect(g, col.light, 6 + L, 9, 28, 1);
        rect(g, '#111', 18 + L, 6, 4, 4); rect(g, '#555', 19 + L, 7, 2, 2);                    // roda (entre a caçamba)
        // cabos indo das mãos até a caçamba
        rect(g, '#6a4a2a', 8, 12, 2, 5); rect(g, '#6a4a2a', 30, 12, 2, 5);
        rect(g, '#8a6a3a', 9, 11, 2, 2); rect(g, '#8a6a3a', 29, 11, 2, 2);
        // pernas correndo (alternam com 'brake') e tênis
        const up = brake ? 1 : 0;
        rect(g, pants, 15, 17, 4, 5 - up * 2); rect(g, pants, 21, 17, 4, 3 + up * 2);
        rect(g, '#f4f4f4', 15, 22 - up * 2, 4, 2); rect(g, '#f4f4f4', 21, 20 + up * 2, 4, 2);
        // tronco (camiseta) e braços esticados até os cabos
        rect(g, shirt, 13, 9, 14, 9); rect(g, shirtD, 24, 9, 3, 9); rect(g, shirtD, 13, 17, 14, 1);
        rect(g, shirt, 9, 11, 5, 3); rect(g, shirt, 26, 11, 5, 3);
        rect(g, skin, 8, 13, 3, 2); rect(g, skin, 29, 13, 3, 2);                                   // mãos nos cabos
        if (rider === 'alek') { rect(g, '#2a4a8a', 22, 13, 3, 2); }                                // número azul nas costas
        // nuca, cabelo e chapéu
        rect(g, skin, 17, 7, 6, 2);
        if (rider === 'alek') {
          rect(g, '#3a1e14', 15, 4, 10, 4); for (let x = 15; x < 25; x += 2) rect(g, '#5a2e1e', x, 6, 1, 1);   // cachos
          rect(g, '#1e1e24', 10, 3, 20, 2); rect(g, '#2e2e36', 11, 3, 18, 1);                   // aba larga do chapéu
          rect(g, '#c8c4bc', 14, 0, 12, 3); rect(g, '#1e1e24', 14, 0, 4, 3);                    // copa cinza e preta
          rect(g, '#111', 13, 5, 1, 9); rect(g, '#111', 26, 5, 1, 9);                            // cordinha do chapéu
        } else {
          rect(g, '#1e1410', 15, 3, 10, 5); rect(g, '#3a2a20', 16, 3, 8, 1);                     // cabelo do Murilo
        }
        return;
      }
      const chrome = (x, y, w, h = 2) => { rect(g, '#c8c8d0', x, y, w, h); rect(g, '#ffffff', x, y, w, 1); };

      /* ---- Fusca: desenhado pixel a pixel com curvas (elipses), como na referência:
       *      capota larga e redonda com vidro de "persiana", corpo bojudo,
       *      para-lamas redondos com lanternas, para-choque cromado com garras ---- */
      if (style === 'fusca') {
        const inE = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
        const edge = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 > 0.72;
        for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) {
          let c = null;
          // pneus (aparecem embaixo dos para-lamas)
          if (y >= 16 && ((x >= 3 && x <= 9) || (x >= 30 && x <= 36))) c = y === 16 ? '#2e2e2e' : '#111';
          // casco do corpo: largo e bojudo
          if (y >= 8 && y <= 19 && inE(x, y, 20, 14.5, 16.5, 8)) {
            c = col.body;
            if (x >= 31 || y >= 18) c = col.dark;
            else if (x <= 8 && y <= 12) c = col.light;
          }
          // para-lamas traseiros redondos e salientes
          for (const fx of [5.5, 34.5]) {
            if (y <= 18 && inE(x, y, fx, 14.5, 5.8, 6.2)) {
              c = col.body;
              if (y <= 9) c = col.light;
              else if (y >= 17 || (fx > 20 && x >= 37)) c = col.dark;
            }
          }
          // capota larga e arredondada (inclina com a direção)
          if (y <= 11 && inE(x, y, 20 + L, 11.5, 15, 11.5)) {
            c = col.body;
            if (y <= 1 || (x <= 9 + L && y <= 6)) c = col.light;
            else if (x >= 30 + L || edge(x, y, 20 + L, 11.5, 15, 11.5) && x > 20 + L) c = col.dark;
          }
          // vidro traseiro largo com "persiana"
          if (y >= 3 && y <= 8 && inE(x, y, 20 + L, 5.8, 8.8, 3.6)) {
            c = y % 2 === 0 ? gl : shade(col.body, -0.15);
            if (y === 4 && x <= 16 + L) c = glHi;
          }
          // grade de ventilação logo abaixo do vidro
          if (y === 10 && x >= 14 && x <= 26 && x % 2 === 0) c = col.dark;
          // tampa do motor em relevo
          if (y >= 11 && y <= 16 && inE(x, y, 20, 14, 7.5, 4)) {
            if (y === 11) c = col.light;
            else if (x >= 26) c = col.dark;
            else if (y <= 12 && c !== col.dark) c = shade(col.body, 0.08);
          }
          // lanternas redondas nos para-lamas
          for (const lx of [5.5, 34.5]) {
            if (inE(x, y, lx, 13, 2.9, 2.6)) {
              c = brake ? '#ff4040' : '#a01818';
              if (inE(x, y, lx - 0.6, 12.4, 1.1, 1)) c = brake ? '#ffd0d0' : '#d84040';   // reflexo
            }
          }
          // placa escura
          if (x >= 16 && x <= 23 && y >= 15 && y <= 17) c = (y === 16 && x >= 17 && x <= 22) ? '#e8e8e8' : '#1a1a1a';
          // para-choque cromado com garras verticais
          if (y === 18 && x >= 1 && x <= 38) c = '#ffffff';
          if (y === 19 && x >= 1 && x <= 38) c = '#b8b8c4';
          if ((x === 10 || x === 29) && y >= 15 && y <= 20) c = y === 15 ? '#ffffff' : '#d8d8e0';
          // dois escapamentos
          if (y === 20 && (x === 14 || x === 15 || x === 24 || x === 25)) c = '#6a6a6a';
          if (c) rect(g, c, x, y, 1, 1);
        }
        return;
      }

      /* ---- Brasília: perua quadrada, vidro traseiro grande ---- */
      if (style === 'brasilia') {
        rect(g, col.dark, 1, 6, 38, 13); rect(g, col.body, 1, 6, 38, 10); rect(g, col.light, 2, 6, 36, 1);
        rect(g, col.dark, 3 + L, 0, 34, 7); rect(g, col.body, 4 + L, 0, 32, 1);
        rect(g, gl, 5 + L, 1, 30, 5); rect(g, glHi, 6 + L, 1, 10, 1); rect(g, glHi, 6 + L, 2, 4, 1);
        rect(g, col.dark, 8, 8, 24, 1);                                // linha da tampa traseira
        rect(g, tl, 2, 9, 7, 3); rect(g, tl, 31, 9, 7, 3);             // lanternas retangulares
        rect(g, '#ffb347', 2, 12, 7, 1); rect(g, '#ffb347', 31, 12, 7, 1);
        if (brake) { rect(g, '#ffd0d0', 3, 10, 5, 1); rect(g, '#ffd0d0', 32, 10, 5, 1); }
        rect(g, '#eeeeee', 16, 10, 8, 4); rect(g, '#333', 17, 11, 6, 1);
        chrome(0, 15, 40, 2);
        rect(g, '#555', 8, 19, 3, 1);
        return;
      }

      /* ---- Kombi: alta, duas cores, para-choque cromado ---- */
      if (style === 'kombi') {
        rect(g, col.dark, 3, 0, 34, 18);
        rect(g, '#f2f2f2', 4, 0, 32, 9); rect(g, col.body, 4, 9, 32, 8);
        for (let i = 0; i < 4; i++) rect(g, '#f2f2f2', 12 + i * 2, 9 + i, 16 - i * 4, 1);  // "V" da frente/traseira
        rect(g, gl, 9 + L, 2, 22, 5); rect(g, glHi, 10 + L, 2, 6, 1);
        rect(g, tl, 4, 11, 3, 4); rect(g, tl, 33, 11, 3, 4);
        if (brake) { rect(g, '#ffd0d0', 5, 12, 1, 2); rect(g, '#ffd0d0', 34, 12, 1, 2); }
        rect(g, col.dark, 10, 14, 20, 1);
        rect(g, '#eeeeee', 16, 15, 8, 2);
        chrome(2, 17, 36, 2);
        return;
      }

      rect(g, col.dark, 1, 9, 38, 10);                                 // carroceria
      rect(g, col.body, 1, 8, 38, 8);
      rect(g, col.light, 2, 8, 36, 1);

      if (style === 'chevette') {
        // Traseira "três volumes", teto reto e lanternas horizontais largas
        rect(g, col.dark, 5 + L, 1, 30, 8);
        rect(g, col.body, 6 + L, 0, 28, 2);
        rect(g, gl, 8 + L, 3, 24, 5);
        rect(g, '#6f8fca', 9 + L, 3, 8, 1);
        rect(g, tl, 2, 10, 12, 3); rect(g, tl, 26, 10, 12, 3);
        rect(g, '#ffb347', 2, 10, 2, 3); rect(g, '#ffb347', 36, 10, 2, 3);
        if (brake) { rect(g, '#ffd0d0', 4, 11, 8, 1); rect(g, '#ffd0d0', 28, 11, 8, 1); }
        rect(g, '#eeeeee', 16, 11, 8, 4); rect(g, '#333', 17, 12, 6, 1);
        if (opt.blackTrim) { rect(g, '#1a1a1e', 1, 16, 38, 2); rect(g, '#44444c', 1, 16, 38, 1); } // para-choque preto (Junior)
        else { rect(g, '#d8d8d8', 1, 16, 38, 2); rect(g, '#ffffff', 1, 16, 38, 1); }                 // para-choque cromado
        rect(g, '#555', 6, 19, 3, 1);
        if (opt.rims) {                                                 // rodas cromadas largas ("Tubarão")
          rect(g, '#c8c8d0', 3, 19, 6, 3); rect(g, '#c8c8d0', 31, 19, 6, 3);
          rect(g, '#ffffff', 3, 19, 6, 1); rect(g, '#ffffff', 31, 19, 6, 1);
        }
        return;
      }

      /* ---- Opala: sedã largo e baixo, lanternas compridas ---- */
      if (style === 'opala') {
        rect(g, col.dark, 9 + L, 2, 22, 7); rect(g, col.body, 10 + L, 1, 20, 2);
        rect(g, gl, 11 + L, 3, 18, 5); rect(g, glHi, 12 + L, 3, 6, 1);
        rect(g, tl, 1, 10, 14, 2); rect(g, tl, 25, 10, 14, 2);
        rect(g, '#c8c8d0', 1, 12, 14, 1); rect(g, '#c8c8d0', 25, 12, 14, 1);
        if (brake) { rect(g, '#ffd0d0', 2, 10, 12, 1); rect(g, '#ffd0d0', 26, 10, 12, 1); }
        rect(g, '#eeeeee', 16, 10, 8, 4); rect(g, '#333', 17, 11, 6, 1);
        chrome(0, 16, 40, 2);
        rect(g, '#555', 7, 19, 3, 1);
        return;
      }

      /* ---- Hatch quadradinho (anos 80): lanternas grandes com moldura preta ---- */
      if (style === 'hatch') {
        rect(g, col.dark, 5 + L, 0, 30, 9); rect(g, col.body, 6 + L, 0, 28, 1);
        rect(g, gl, 7 + L, 1, 26, 6); rect(g, glHi, 8 + L, 1, 8, 1);
        rect(g, '#111', 1, 9, 11, 5); rect(g, '#111', 28, 9, 11, 5);
        rect(g, tl, 2, 10, 9, 2); rect(g, tl, 29, 10, 9, 2);
        rect(g, '#ffb347', 2, 12, 4, 1); rect(g, '#ffb347', 34, 12, 4, 1);
        if (brake) { rect(g, '#ffd0d0', 3, 10, 7, 1); rect(g, '#ffd0d0', 30, 10, 7, 1); }
        rect(g, '#eeeeee', 16, 10, 8, 4); rect(g, '#333', 17, 11, 6, 1);
        rect(g, '#2a2a2a', 1, 15, 38, 3); rect(g, '#4a4a4a', 1, 15, 38, 1);   // para-choque de plástico
        rect(g, '#555', 6, 19, 3, 1);
        return;
      }

      rect(g, col.dark, 7 + L, 1, 26, 8);                              // cabine esportiva
      rect(g, col.body, 8 + L, 0, 24, 2);
      const glass = opt.glass || '#1b2a4a';
      rect(g, glass, 9 + L, 2, 22, 6);                                 // vidro traseiro
      rect(g, shade(glass, 0.45), 10 + L, 2, 7, 1); rect(g, shade(glass, 0.45), 10 + L, 3, 3, 1);
      rect(g, tl, 2, 10, 8, 3); rect(g, tl, 30, 10, 8, 3);             // lanternas
      if (brake) { rect(g, '#ffd0d0', 3, 11, 6, 1); rect(g, '#ffd0d0', 31, 11, 6, 1); }
      rect(g, '#ffb347', 10, 10, 2, 3); rect(g, '#ffb347', 28, 10, 2, 3);
      rect(g, '#eeeeee', 16, 11, 8, 4); rect(g, '#333', 17, 12, 6, 1); rect(g, '#333', 17, 13, 4, 1); // placa
      rect(g, '#2a2a2a', 1, 16, 38, 3); rect(g, '#8a8a8a', 1, 16, 38, 1); // para-choque
      rect(g, '#555', 6, 19, 3, 1);                                    // escapamento
    }
  }

  /* Acessórios desenhados POR CIMA de qualquer modelo (personalização do Murilo):
   *   stripe/stripeColor (nos clássicos), spoiler, rimsChrome, roof, decal, exhaust, antenna */
  /* ---- Pintura por máscara: só troca pixels que são da LATARIA (cor do corpo/luz/sombra),
   *      então faixas e rodas nunca cobrem vidro, lanternas, placa ou para-choque ---- */
  const toRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function recolor(g, test, pick) {
    const img = g.getImageData(0, 0, 40, 24), d = img.data;
    for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * 4;
      if (d[i + 3] !== 255) continue;
      const c = pick(x, y, test(d[i], d[i + 1], d[i + 2]));
      if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    }
    g.putImageData(img, 0, 0);
  }
  /** Altura da cabine de cada modelo (acima dela as faixas inclinam junto com o teto) */
  const CABIN = { sport: 9, chevette: 9, opala: 9, hatch: 9, brasilia: 7, fusca: 11, kombi: 9, van: 0 };

  function paintStripes(g, col, L, style, opt) {
    if (!opt.stripe || opt.stripe === 'none') return;
    const sc = opt.stripeColor || '#ffffff';
    const map = [
      [toRgb(col.body), toRgb(sc)], [toRgb(shade(col.body, 0.08)), toRgb(sc)],
      [toRgb(col.light), toRgb(shade(sc, 0.35))], [toRgb(col.dark), toRgb(shade(sc, -0.3))],
    ];
    const xs = opt.stripe === 'center' ? [[18, 4]] : [[14, 3], [23, 3]];
    const cabin = CABIN[style] !== undefined ? CABIN[style] : 9;
    recolor(g, (r, gg, b) => map.find(([m]) => m[0] === r && m[1] === gg && m[2] === b), (x, y, hit) => {
      if (!hit) return null;
      const off = y < cabin ? L : 0;
      return xs.some(([sx, sw]) => x >= sx + off && x < sx + off + sw) ? hit[1] : null;
    });
  }

  /* Adesivos 5x5 (no vidro traseiro) e bandeirinhas 5x4 */
  const PAL = { w: '#ffffff', k: '#141414', r: '#d62828', y: '#ffd23a', g: '#2e9e4f', b: '#1f5fd6', o: '#ff8a1c',
    v: '#8a3ac8', c: '#5bcefa', m: '#f5a9b8', B: '#d60270', P: '#9b4f96', N: '#0038a8', L: '#a3a3a3', A: '#8a4a1e' };   // cores das bandeiras LGBT
  const DECALS = {
    num:   ['wwwww', 'wrrrw', 'wwwrw', 'wwrww', 'wwrww'],
    star:  ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'],
    bolt:  ['..yy.', '.yy..', 'yyyyy', '..yy.', '.yy..'],
    skull: ['.www.', 'wkwkw', 'wwwww', '.wkw.', '.w.w.'],
    heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
    br:    ['ggggg', 'ggygg', 'gybyg', 'ggygg', 'ggggg'],
    prideheart: ['.r.r.', 'ooooo', 'yyyyy', '.ggg.', '..v..'],   // coração arco-íris
    pride: ['rrrrr', 'ooooo', 'yyyyy', 'ggggg', 'bbbbb'],        // bandeira do orgulho
    trans: ['ccccc', 'mmmmm', 'wwwww', 'mmmmm', 'ccccc'],        // bandeira trans
    bi:    ['BBBBB', 'BBBBB', 'PPPPP', 'NNNNN', 'NNNNN'],        // bandeira bissexual
  };
  /* Bandeirinhas 4x3, tremulando para fora do carro */
  const FLAGS = {
    flag:   ['rrrr', 'yyyy', 'gggg'],
    br:     ['gyyg', 'ybby', 'gyyg'],
    ao:     ['rrrr', 'rryr', 'kkkk'],
    pt:     ['grrr', 'gyrr', 'grrr'],
    chk:    ['kwkw', 'wkwk', 'kwkw'],
    pirate: ['kkkk', 'kwwk', 'kkwk'],
    pride:  ['rrrr', 'oooo', 'yyyy', 'gggg', 'bbbb', 'vvvv'],     // arco-íris (6 faixas)
    trans:  ['cccc', 'mmmm', 'wwww', 'mmmm', 'cccc'],
    bi:     ['BBBB', 'BBBB', 'PPPP', 'NNNN', 'NNNN'],
    lesbian: ['oooo', 'oooo', 'wwww', 'mmmm', 'BBBB'],
  };
  /* Adesivo: canto inferior DIREITO do vidro traseiro de cada modelo (sempre dentro do vidro,
   * longe do reflexo, que fica à esquerda) */
  const DECAL_AT = { sport: [25, 2], chevette: [26, 3], opala: [23, 3], brasilia: [29, 1], fusca: [21, 3], hatch: [27, 2] };
  /* Antena: presa no canto traseiro direito, em cima da tampa do porta-malas (y = base do mastro) */
  const ANTENNA_BASE = { sport: 8, chevette: 8, opala: 8, brasilia: 6, fusca: 8, hatch: 9 };
  function pattern(g, rows, x, y) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (PAL[ch]) rect(g, PAL[ch], x + i, y + j, 1, 1); }));
  }

  function drawCarExtras(g, col, L, style, opt) {
    // escapamento esportivo (ponteira cromada dupla, entre a placa e a roda direita)
    if (opt.exhaust === 'sport') {
      rect(g, '#1a1a1a', 22, 19, 7, 3);
      rect(g, '#d8d8e0', 22, 19, 3, 2); rect(g, '#d8d8e0', 26, 19, 3, 2);
      rect(g, '#ffffff', 22, 19, 3, 1); rect(g, '#ffffff', 26, 19, 3, 1);
      rect(g, '#111', 23, 20, 1, 1); rect(g, '#111', 27, 20, 1, 1);
    }
    // adesivo no vidro traseiro
    if (DECALS[opt.decal]) {
      const [dx, dy] = DECAL_AT[style] || DECAL_AT.sport;
      pattern(g, DECALS[opt.decal], dx + L, dy);
    }
    // bagageiro de teto
    if (opt.roof === 'rack') {
      rect(g, '#1a1a1a', 7 + L, 0, 26, 1); rect(g, '#6a6a74', 8 + L, 0, 24, 1);
      rect(g, '#1a1a1a', 9 + L, 1, 1, 1); rect(g, '#1a1a1a', 30 + L, 1, 1, 1);
      rect(g, '#8a5a2a', 12 + L, 0, 6, 1);                            // uma malinha amarrada
    }
    // aerofólio em preto fosco (fibra de carbono), em qualquer modelo
    if (opt.spoiler === 'small') {                                     // na tampa, logo abaixo do vidro
      rect(g, '#111', 15, 10, 1, 2); rect(g, '#111', 24, 10, 1, 2);     // suportes
      rect(g, '#000', 5, 8, 30, 2);
      rect(g, '#6a6a74', 6, 8, 28, 1);
    } else if (opt.spoiler === 'big') {
      rect(g, '#111', 9, 4, 2, 5); rect(g, '#111', 29, 4, 2, 5);       // suportes
      rect(g, '#000', 0, 1, 40, 4);
      rect(g, '#2a2a30', 1, 2, 38, 2); rect(g, '#6a6a74', 1, 1, 38, 1);
      rect(g, '#000', 0, 1, 2, 7); rect(g, '#000', 38, 1, 2, 7);       // laterais (endplates)
      rect(g, '#3a3a44', 0, 2, 1, 5); rect(g, '#3a3a44', 39, 2, 1, 5);
    }
    // antena com bandeirinha (por último, para ficar à frente do aerofólio)
    if (FLAGS[opt.antenna]) {
      const base = ANTENNA_BASE[style] || 8;
      rect(g, '#2a2a2a', 35, 0, 1, base);                              // mastro fino
      rect(g, '#111', 34, base - 1, 3, 1);                             // base presa na lataria
      pattern(g, FLAGS[opt.antenna], 36, 0);
    }
  }
  /** Conjunto [lean -1,0,1][freio 0,1] */
  function carSet(col, style, opt) {
    return [-1, 0, 1].map((l) => [car(col, l, false, style, opt), car(col, l, true, style, opt)]);
  }

  /* ============ RETRATOS DOS PERSONAGENS (48x48) ============
   * cfg (todos opcionais exceto skin/hair):
   *   bg, skin, hair, hairStyle: short | fade | cap | spiky | long
   *   cap: cor do boné | chubby: rosto mais cheio
   *   glasses: thin | thick | shades
   *   facial: stubble | goatee | beard | mustache
   *   earring: true | chain: true
   *   outfit: tee | puffer | racing   + shirt / jacket / accent / inner (cores)
   *   mouth: smile | grin | smirk | neutral */
  function portrait(cfg) {
    const S = 48;
    return makeCanvas(S, S, (g) => {
      const skin = cfg.skin, sk2 = shade(skin, -0.16), sk3 = shade(skin, -0.32), hair = cfg.hair;
      const rng = mulberry32(skin.length * 97 + hair.charCodeAt(2));
      // fundo
      rect(g, cfg.bg, 0, 0, S, S);
      rect(g, shade(cfg.bg, 0.18), 0, 0, S, 3);
      rect(g, shade(cfg.bg, -0.15), 0, S - 4, S, 4);

      const cx = 24, cy = 21, rx = cfg.chubby ? 12.5 : 11, ry = 13.5;

      // ---- roupa / ombros ----
      const outfit = cfg.outfit || 'tee';
      if (outfit === 'puffer') {
        const j = cfg.jacket || '#24283a', j2 = shade(j, 0.12), j3 = shade(j, -0.3);
        rect(g, j, 3, 37, 42, 11);
        for (let y = 39; y < S; y += 3) rect(g, j3, 3, y, 42, 1);       // costuras do acolchoado
        rect(g, j2, 4, 37, 40, 1);
        rect(g, cfg.inner || '#1a1a1a', 21, 37, 6, 11);                 // camiseta por baixo
        rect(g, j, 15, 33, 6, 6); rect(g, j, 27, 33, 6, 6);             // gola alta
        rect(g, j2, 15, 33, 6, 1); rect(g, j2, 27, 33, 6, 1);
        rect(g, '#9aa0aa', 24, 39, 1, 9);                               // zíper
      } else if (outfit === 'racing') {
        const b = cfg.jacket || '#1f3f9f', y2 = cfg.accent || '#f2c230';
        rect(g, b, 3, 37, 42, 11);
        rect(g, y2, 3, 37, 12, 6); rect(g, y2, 33, 37, 12, 6);          // ombros amarelos
        rect(g, y2, 3, 43, 4, 5); rect(g, y2, 41, 43, 4, 5);
        rect(g, cfg.inner || '#d62828', 19, 36, 10, 12);                // camiseta vermelha
        rect(g, b, 16, 35, 4, 6); rect(g, b, 28, 35, 4, 6);             // gola
        rect(g, shade(b, -0.3), 18, 41, 1, 7); rect(g, shade(b, -0.3), 29, 41, 1, 7);
      } else {
        const s = cfg.shirt || '#1a1a1a';
        rect(g, s, 4, 37, 40, 11);
        rect(g, shade(s, 0.15), 5, 37, 38, 1);
        rect(g, shade(s, -0.25), 40, 38, 4, 10);
        rect(g, sk2, 20, 36, 8, 2);                                     // gola
        if (cfg.turtleneck) { rect(g, s, 18, 32, 12, 6); rect(g, shade(s, 0.15), 18, 32, 12, 1); }   // gola alta
      }
      if (cfg.chain) for (let x = 17; x < 32; x++) rect(g, '#ffd23a', x, 38 + Math.round(Math.abs(x - 24.5) < 5 ? 3 - Math.abs(x - 24.5) / 2 : 0), 1, 1);

      // ---- pescoço ----
      rect(g, sk2, 19, 31, 10, 6); rect(g, sk3, 19, 31, 10, 1);

      // ---- cabeça (oval) ----
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const dy = (y - cy) / ry;
        if (Math.abs(dy) > 1) continue;
        // bochechas mais cheias na parte de baixo quando "chubby"
        const pw = cfg.chubby && dy > 0 ? 3 : 2.2;
        const half = rx * Math.pow(1 - Math.pow(Math.abs(dy), pw), 1 / pw);
        const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
        rect(g, skin, x0, y, x1 - x0, 1);
        rect(g, sk2, x1 - 3, y, 3, 1);                                   // sombra lateral
      }
      rect(g, sk2, cx - 6, Math.round(cy + ry) - 1, 12, 1);
      // orelhas
      rect(g, skin, Math.round(cx - rx) - 2, 18, 2, 7); rect(g, sk2, Math.round(cx - rx) - 1, 20, 1, 3);
      rect(g, sk2, Math.round(cx + rx), 18, 2, 7);
      if (cfg.earring) { rect(g, '#d8d8d8', Math.round(cx - rx) - 2, 25, 1, 2); rect(g, '#888', Math.round(cx - rx) - 1, 26, 1, 1); }

      // ---- olhos e sobrancelhas ----
      const ey = 19;
      rect(g, '#ffffff', cx - 8, ey, 5, 3); rect(g, '#ffffff', cx + 3, ey, 5, 3);
      rect(g, '#2a1a10', cx - 6, ey, 3, 3); rect(g, '#2a1a10', cx + 4, ey, 3, 3);
      rect(g, '#000', cx - 5, ey + 1, 1, 1); rect(g, '#000', cx + 5, ey + 1, 1, 1);
      rect(g, '#ffffff', cx - 6, ey, 1, 1); rect(g, '#ffffff', cx + 4, ey, 1, 1);
      rect(g, sk3, cx - 8, ey + 3, 5, 1); rect(g, sk3, cx + 3, ey + 3, 5, 1); // pálpebra inferior
      const brow = shade(hair, -0.1);
      rect(g, brow, cx - 9, ey - 3, 6, 2); rect(g, brow, cx + 3, ey - 3, 6, 2);
      if (cfg.mouth === 'smirk') rect(g, brow, cx + 3, ey - 4, 6, 1);

      // ---- nariz ----
      rect(g, sk2, cx, ey + 3, 2, 5); rect(g, sk3, cx - 1, ey + 7, 4, 1); rect(g, sk3, cx - 1, ey + 6, 1, 1);

      // ---- barba / bigode (sombreado sólido) ----
      const fh = mix(hair, skin, 0.12);
      const inFace = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 0.97;
      if (cfg.facial === 'stubble' || cfg.facial === 'beard') {
        const sc = cfg.facial === 'beard' ? mix(skin, hair, 0.5) : mix(skin, hair, 0.28);
        const y0 = cfg.facial === 'beard' ? 26 : 25;
        for (let y = y0; y < 36; y++) for (let x = cx - 13; x <= cx + 13; x++) {
          if (!inFace(x, y)) continue;
          // deixa a região dos lábios livre na barba cheia
          if (cfg.facial === 'beard' && y < 31 && Math.abs(x - cx) < 5) continue;
          rect(g, sc, x, y, 1, 1);
        }
      }
      if (cfg.facial === 'goatee' || cfg.facial === 'beard') {
        rect(g, fh, cx - 3, 31, 7, 3); rect(g, fh, cx - 2, 34, 5, 1);    // cavanhaque
      }
      if (cfg.facial === 'goatee' || cfg.facial === 'beard' || cfg.facial === 'mustache') {
        rect(g, fh, cx - 4, 27, 9, 1); rect(g, fh, cx - 5, 28, 2, 1); rect(g, fh, cx + 4, 28, 2, 1);
      }
      if (cfg.facial === 'mustacheLight') rect(g, sk3, cx - 3, 27, 7, 1);

      // ---- boca ----
      const my = 29;
      switch (cfg.mouth) {
        case 'grin': rect(g, '#5a1e1e', cx - 4, my, 9, 3); rect(g, '#ffffff', cx - 3, my, 7, 1); rect(g, '#5a1e1e', cx - 5, my - 1, 1, 1); rect(g, '#5a1e1e', cx + 5, my - 1, 1, 1); break;
        case 'smile': rect(g, '#7a2e2e', cx - 3, my + 1, 7, 1); rect(g, '#7a2e2e', cx - 4, my, 1, 1); rect(g, '#7a2e2e', cx + 4, my, 1, 1); break;
        case 'smirk': rect(g, '#7a2e2e', cx - 2, my + 1, 6, 1); rect(g, '#7a2e2e', cx + 4, my, 1, 1); break;
        default: rect(g, '#7a2e2e', cx - 3, my + 1, 7, 1);
      }

      // ---- óculos ----
      if (cfg.glasses) {
        const fc = cfg.glasses === 'thin' ? '#4a4a52' : '#111111';
        const lens = (x) => {
          if (cfg.glasses === 'shades') { rect(g, '#111', x, ey - 1, 8, 5); rect(g, '#4a6ab8', x + 1, ey, 2, 1); return; }
          rect(g, fc, x, ey - 2, 8, 1);                                  // aro de cima
          if (cfg.glasses === 'thick') { rect(g, fc, x, ey - 1, 8, 1); rect(g, fc, x, ey + 4, 8, 1); }
          else rect(g, fc, x + 1, ey + 4, 6, 1);
          rect(g, fc, x, ey - 1, 1, 5); rect(g, fc, x + 7, ey - 1, 1, 5);
          rect(g, 'rgba(200,230,255,0.35)', x + 1, ey, 6, 3);
        };
        lens(cx - 9); lens(cx + 2);
        rect(g, fc, cx - 1, ey, 3, 1);                                   // ponte
        rect(g, fc, Math.round(cx - rx), ey, cx - 9 - Math.round(cx - rx), 1); // hastes
        rect(g, fc, cx + 10, ey, Math.round(cx + rx) - cx - 10, 1);
      }

      // ---- cabelo / boné ----
      const hx0 = Math.round(cx - rx) - 1, hx1 = Math.round(cx + rx) + 1, hw = hx1 - hx0;
      const hl = shade(hair, 0.22);
      const shine = () => { rect(g, hl, cx - 7, 5, 6, 1); rect(g, hl, cx - 8, 6, 3, 1); rect(g, hl, cx + 1, 6, 4, 1); };
      const textured = (x, y, w, h) => { rect(g, hair, x, y, w, h); shine(); };
      switch (cfg.hairStyle) {
        case 'cap': {
          const c = cfg.cap || '#1e2a4a', c2 = shade(c, 0.15), c3 = shade(c, -0.35);
          // laterais curtas (degradê) aparecendo abaixo do boné
          for (let y = 12; y < 19; y++) { rect(g, y < 15 ? hair : shade(skin, -0.45), hx0 + 1, y, 2, 1); rect(g, y < 15 ? hair : shade(skin, -0.45), hx1 - 3, y, 2, 1); }
          for (let y = 3; y < 13; y++) {
            const inset = Math.max(0, Math.round((6 - (y - 3)) * 1.3));
            rect(g, c, hx0 + inset, y, hw - inset * 2, 1);
          }
          rect(g, c2, hx0 + 6, 4, hw - 14, 1);
          rect(g, c3, hx0, 12, hw + 7, 2);                              // aba (para a direita)
          rect(g, shade(c3, -0.2), hx0 + 2, 14, hw + 4, 1);
          rect(g, '#d8d8d8', cx - 1, 6, 3, 3);                            // logo
          rect(g, c3, cx, 3, 1, 9);
          break;
        }
        case 'fade': {
          textured(hx0 + 2, 5, hw - 4, 6);
          rect(g, hair, hx0 + 1, 8, hw - 2, 4);
          for (let y = 12; y < 20; y++) {                                 // laterais raspadas
            const c = y < 15 ? shade(hair, 0.1) : shade(skin, -0.42);
            rect(g, c, hx0 + 1, y, 2, 1); rect(g, c, hx1 - 3, y, 2, 1);
          }
          rect(g, hair, cx - 9, 11, 18, 2);                               // franja curta
          break;
        }
        case 'spiky':
          textured(hx0 + 1, 6, hw - 2, 7);
          for (let x = hx0 + 1; x < hx1 - 1; x += 3) rect(g, hair, x, 2 + (x % 2) * 2, 2, 5);
          break;
        case 'long':
          textured(hx0, 4, hw, 9); rect(g, hair, hx0 - 1, 8, 3, 22); rect(g, hair, hx1 - 2, 8, 3, 22);
          break;
        default: { // short (cheio, arredondado, com franja)
          for (let y = 3; y < 14; y++) {
            const inset = Math.max(0, Math.round((5 - (y - 3)) * 1.4));
            rect(g, hair, hx0 + inset, y, hw - inset * 2, 1);
          }
          shine();
          for (let x = cx - 9; x < cx + 10; x += 2) rect(g, hair, x, 14, 2, 1 + (x % 3 === 0 ? 1 : 0)); // franja irregular
          rect(g, hair, hx0, 12, 3, 7); rect(g, hair, hx1 - 3, 12, 3, 7);  // costeletas
        }
      }
    });
  }

  /* ============ CENÁRIO URBANO ============ */
  function building(rng) {
    const w = 22 + Math.floor(rng() * 18), h = 44 + Math.floor(rng() * 56);
    const wall = pick(rng, ['#b85c4a', '#c9a66b', '#7d8fa8', '#9a7aa0', '#d8c9a8', '#6f8f7a', '#a8a8b8']);
    const awn = pick(rng, ['#d33a3a', '#2f9e4f', '#2f62c9', '#e3a21a']);
    return makeCanvas(w, h, (g) => {
      rect(g, wall, 0, 0, w, h);
      rect(g, shade(wall, -0.22), w - 3, 0, 3, h);
      rect(g, shade(wall, 0.2), 0, 0, w, 2);
      rect(g, shade(wall, -0.4), 0, 2, w, 1);
      for (let y = 5; y < h - 12; y += 6)
        for (let x = 3; x < w - 5; x += 5)
          rect(g, rng() < 0.33 ? '#ffe27a' : '#26304a', x, y, 3, 4);
      rect(g, shade(wall, -0.3), 0, h - 9, w, 9);
      rect(g, '#1a1f2e', 3, h - 7, w - 8, 7);
      rect(g, '#5d7aa8', 4, h - 6, 3, 1);
      rect(g, awn, 1, h - 10, w - 4, 2);
    });
  }
  function house(rng) {
    const w = 34, h = 30;
    const wall = pick(rng, ['#e8d5a8', '#c9e3c4', '#f2c1b0', '#cfd8f0', '#f4e27a']);
    const roof = pick(rng, ['#a23b2c', '#6b3b2a', '#3b4f7a']);
    return makeCanvas(w, h, (g) => {
      for (let y = 0; y < 12; y++) {
        const inset = Math.round((11 - y) * 1.35);
        rect(g, roof, inset, y, w - inset * 2, 1);
      }
      rect(g, shade(roof, -0.3), 0, 11, w, 1);
      rect(g, wall, 2, 12, w - 4, h - 12);
      rect(g, shade(wall, -0.18), w - 4, 12, 2, h - 12);
      rect(g, '#5a3a22', 14, h - 10, 6, 10); rect(g, '#e3c15a', 18, h - 5, 1, 1);
      rect(g, '#fff', 4, 15, 9, 8); rect(g, '#2a3550', 5, 16, 7, 6);
      rect(g, '#fff', w - 13, 15, 9, 8); rect(g, rng() < 0.5 ? '#ffe27a' : '#2a3550', w - 12, 16, 7, 6);
      rect(g, '#3f8f3f', 0, h - 3, 12, 3); rect(g, '#3f8f3f', w - 12, h - 3, 12, 3);
    });
  }
  /** Poste: dir=1 braço para a direita (lado esquerdo da pista) */
  function lamp(dir, pole = '#6b7280', light = '#fff6b0') {
    return makeCanvas(10, 46, (g, w, h) => {
      const px = dir > 0 ? 1 : 7;
      rect(g, pole, px, 4, 2, h - 4);
      rect(g, shade(pole, 0.25), px, 4, 1, h - 4);
      if (dir > 0) { rect(g, pole, px, 3, 8, 2); rect(g, light, 7, 5, 3, 2); }
      else { rect(g, pole, 1, 3, 8, 2); rect(g, light, 0, 5, 3, 2); }
      rect(g, '#444', px - 1, h - 3, 4, 3);
    });
  }
  function tree(rng, leafs = ['#2f8f3a', '#3a9a44', '#2a7a36']) {
    const leaf = pick(rng, leafs);
    const w = 22 + Math.floor(rng() * 10), ch = 20 + Math.floor(rng() * 8);
    return makeCanvas(w, ch + 12, (g) => {
      const cx = w / 2;
      rect(g, '#5b3a1e', Math.floor(cx) - 2, ch - 4, 4, 16); rect(g, '#7a5230', Math.floor(cx) - 2, ch - 4, 1, 16);
      for (let y = 0; y < ch; y++)
        for (let x = 0; x < w; x++) {
          const dx = (x + 0.5 - cx) / (w / 2), dy = (y + 0.5 - ch / 2) / (ch / 2);
          if (dx * dx + dy * dy < 1) {
            let c = leaf;
            if (dx + dy > 0.6) c = shade(leaf, -0.3);
            else if (dx + dy < -0.8 && rng() < 0.5) c = shade(leaf, 0.25);
            rect(g, c, x, y, 1, 1);
          }
        }
    });
  }
  function pine(rng) {
    const leaf = pick(rng, ['#1f6b3a', '#24774a', '#1a5c34']);
    return makeCanvas(18, 40, (g) => {
      rect(g, '#5b3a1e', 8, 32, 3, 8);
      for (let y = 0; y < 33; y++) {
        const half = Math.round(1 + (y % 11) * 0.5 + y * 0.18);
        rect(g, leaf, 9 - half, y, half * 2, 1);
        rect(g, shade(leaf, -0.25), 9, y, half, 1);
      }
    });
  }
  function bush(rng) {
    const leaf = pick(rng, ['#3f8f3f', '#4a9d44', '#5aa84a']);
    return makeCanvas(16, 9, (g) => {
      for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 8, dy = (y - 8) / 8;
        if (dx * dx + dy * dy < 1) rect(g, (x + y) % 5 ? leaf : shade(leaf, -0.25), x, y, 1, 1);
      }
    });
  }
  function billboard(line1 = 'CHEVETTE', line2 = 'O SONHO', bg = '#ffffff', fg = '#1d2b6b', accent = '#c0392b') {
    return makeCanvas(52, 40, (g) => {
      rect(g, '#555', 8, 24, 3, 16); rect(g, '#555', 41, 24, 3, 16);
      rect(g, accent, 0, 0, 52, 26);
      rect(g, bg, 2, 2, 48, 22);
      PixelFont.raw(g, line1, Math.round((52 - PixelFont.width(line1)) / 2), 5, 1, fg);
      PixelFont.raw(g, line2, Math.round((52 - PixelFont.width(line2)) / 2), 13, 1, accent);
      rect(g, '#ffd23a', 2, 20, 48, 2);
    });
  }
  /** Pórtico de largada/chegada (atravessa a pista) */
  function arch(text = 'LARGADA  CHEGADA', color = '#1d2b6b') {
    return makeCanvas(120, 46, (g, w, h) => {
      for (let y = 0; y < h; y += 4) {
        rect(g, y % 8 ? '#c0392b' : '#eeeeee', 0, y, 6, 4);
        rect(g, y % 8 ? '#c0392b' : '#eeeeee', w - 6, y, 6, 4);
      }
      rect(g, color, 0, 2, w, 13);
      rect(g, '#ffffff', 0, 2, w, 1); rect(g, '#ffffff', 0, 14, w, 1);
      PixelFont.raw(g, text, Math.round((w - PixelFont.width(text)) / 2), 6, 1, '#ffd23a');
      for (let x = 0; x < w; x += 2) rect(g, (x / 2) % 2 ? '#000' : '#fff', x, 15, 2, 2);
    });
  }
  /** Cone de trânsito (obstáculo na pista) */
  /** Cria sprite pixel a pixel com contorno escuro automático */
  function outlined(w, h, colorAt, ol = '#1a1010') {
    return makeCanvas(w, h, (g) => {
      const c = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c[y * w + x] = colorAt(x, y);
      const f = (x, y) => x >= 0 && y >= 0 && x < w && y < h && c[y * w + x] && c[y * w + x][0] === '#';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let col = c[y * w + x];
        if (!col && (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1))) col = ol;
        if (col) rect(g, col, x, y, 1, 1);
      }
    });
  }

  /** Cone de trânsito (obstáculo na pista): laranja com faixas refletivas */
  function cone() {
    return outlined(14, 18, (x, y) => {
      if (y >= 15) return y <= 16 && x >= 1 && x <= 12 ? (y === 15 ? '#4a4a4a' : '#2a2a2a') : (y === 17 && x >= 2 && x <= 11 ? 'rgba(0,0,0,0.35)' : null); // base + sombra
      if (y < 1) return null;
      const half = 1 + (y - 1) * 0.36;
      const dx = x - 6.5;
      if (Math.abs(dx) > half) return null;
      const stripe = (y >= 5 && y <= 6) || (y >= 10 && y <= 11);
      if (stripe) return dx < -half * 0.3 ? '#ffffff' : '#d8d8d8';
      if (dx < -half * 0.4) return '#ffa050';      // luz
      if (dx > half * 0.45) return '#c84a00';      // sombra
      return '#ff6a13';
    });
  }

  /* ============ RODOVIA ============ */
  function roadSign(text1, text2) {
    return makeCanvas(40, 34, (g) => {
      rect(g, '#888', 6, 18, 2, 16); rect(g, '#888', 32, 18, 2, 16);
      rect(g, '#ffffff', 0, 0, 40, 20);
      rect(g, '#1e7a3e', 1, 1, 38, 18);
      PixelFont.raw(g, text1, Math.round((40 - PixelFont.width(text1)) / 2), 4, 1, '#ffffff');
      PixelFont.raw(g, text2, Math.round((40 - PixelFont.width(text2)) / 2), 11, 1, '#ffffff');
    });
  }
  function speedSign(n) {
    return makeCanvas(14, 30, (g) => {
      rect(g, '#888', 6, 12, 2, 18);
      for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
        const d = Math.hypot(x - 6.5, y - 6.5);
        if (d < 7) rect(g, d > 5.2 ? '#d62828' : '#ffffff', x, y, 1, 1);
      }
      PixelFont.raw(g, String(n), Math.round((14 - PixelFont.width(String(n))) / 2), 5, 1, '#111');
    });
  }
  function guardrail() {
    return makeCanvas(40, 8, (g) => {
      rect(g, '#555', 2, 3, 2, 5); rect(g, '#555', 19, 3, 2, 5); rect(g, '#555', 36, 3, 2, 5);
      rect(g, '#c8c8c8', 0, 1, 40, 3); rect(g, '#ffffff', 0, 1, 40, 1);
    });
  }

  /* ============ INTERIOR / RURAL ============ */
  function fence() {
    return makeCanvas(40, 10, (g) => {
      for (let x = 0; x < 40; x += 10) rect(g, '#7a5230', x + 1, 0, 2, 10);
      rect(g, '#a8784a', 0, 2, 40, 1); rect(g, '#a8784a', 0, 6, 40, 1);
    });
  }
  function barn() {
    return makeCanvas(40, 34, (g) => {
      for (let y = 0; y < 12; y++) {
        const inset = Math.round((11 - y) * 1.6);
        rect(g, '#5a5a5a', inset, y, 40 - inset * 2, 1);
      }
      rect(g, '#b33a2a', 2, 12, 36, 22); rect(g, '#8c2a1e', 34, 12, 4, 22);
      rect(g, '#f2f2f2', 13, 18, 14, 16); rect(g, '#b33a2a', 14, 19, 12, 15);
      rect(g, '#f2f2f2', 14, 19, 12, 1); rect(g, '#f2f2f2', 19, 19, 2, 15);
      for (let i = 0; i < 12; i++) { rect(g, '#f2f2f2', 14 + i, 19 + Math.round(i * 1.25), 1, 1); rect(g, '#f2f2f2', 25 - i, 19 + Math.round(i * 1.25), 1, 1); }
      rect(g, '#f2f2f2', 17, 8, 6, 4); rect(g, '#333', 18, 9, 4, 3);
    });
  }
  function haystack() {
    return makeCanvas(18, 14, (g) => {
      for (let y = 0; y < 14; y++) for (let x = 0; x < 18; x++) {
        const dx = (x - 8.5) / 9, dy = (y - 13) / 13;
        if (dx * dx + dy * dy < 1) rect(g, (x * 3 + y) % 7 ? '#e3c15a' : '#b8963a', x, y, 1, 1);
      }
    });
  }
  function cow() {
    return makeCanvas(20, 13, (g) => {
      rect(g, '#f2f2f2', 3, 3, 13, 6);
      rect(g, '#222', 5, 3, 4, 3); rect(g, '#222', 11, 5, 3, 3);
      rect(g, '#f2f2f2', 15, 1, 5, 5); rect(g, '#f4b0b0', 18, 4, 2, 2); rect(g, '#222', 16, 2, 1, 1);
      rect(g, '#d8c9a8', 15, 0, 1, 1); rect(g, '#d8c9a8', 19, 0, 1, 1);
      rect(g, '#f2f2f2', 4, 9, 2, 4); rect(g, '#f2f2f2', 13, 9, 2, 4);
      rect(g, '#222', 2, 3, 1, 4);
    });
  }
  /** Pedra (obstáculo nas estradas rurais): facetada, com musgo e sombra */
  function rock() {
    return outlined(18, 13, (x, y) => {
      if (y === 12) return x >= 2 && x <= 15 ? 'rgba(0,0,0,0.35)' : null;      // sombra
      const dx = (x - 8.5) / 8.5, dy = (y - 11) / 10;
      const bump = 0.12 * Math.sin(x * 1.7);
      if (dx * dx + dy * dy > 1 - bump || y > 11) return null;
      if (y <= 3 && x > 5 && x < 11 && (x + y) % 3 === 0) return '#5a8a3a';  // musgo
      if (dx + dy < -0.75) return '#d0d0c8';        // brilho
      if (dx + dy < -0.3) return '#a8a8a0';
      if (dx > 0.35 || y >= 10) return '#5a5a54';   // sombra
      if (Math.abs(x - 9 + y * 0.4) < 0.6 && y > 4) return '#4a4a44';         // rachadura
      return '#82827a';
    });
  }

  /* ============ CIRCUITO DA FINAL ============ */
  function grandstand(rng) {
    return makeCanvas(60, 40, (g) => {
      rect(g, '#3a3f55', 0, 6, 60, 34);
      rect(g, '#c0392b', 0, 0, 60, 6); rect(g, '#ffd23a', 0, 5, 60, 1);
      for (let y = 8; y < 38; y += 3) {
        rect(g, '#5a6080', 1, y + 2, 58, 1);
        for (let x = 2; x < 58; x += 2)
          if (rng() < 0.8) rect(g, pick(rng, ['#f2c1b0', '#c68a5a', '#8a5a3a', '#ffd23a', '#d62828', '#2f62c9', '#ffffff']), x, y, 1, 2);
      }
    });
  }
  function lightTower() {
    return makeCanvas(16, 70, (g) => {
      rect(g, '#777', 7, 10, 2, 60);
      for (let y = 12; y < 70; y += 6) { rect(g, '#999', 5, y, 6, 1); }
      rect(g, '#333', 0, 0, 16, 10);
      for (let x = 1; x < 15; x += 3) for (let y = 1; y < 9; y += 3) rect(g, '#fffbd0', x, y, 2, 2);
    });
  }
  function tires() {
    return makeCanvas(14, 14, (g) => {
      for (let i = 0; i < 4; i++) {
        rect(g, '#111', 0, 14 - (i + 1) * 3.5 | 0, 14, 3);
        rect(g, i % 2 ? '#d62828' : '#f2f2f2', 1, (14 - (i + 1) * 3.5 | 0) + 1, 12, 1);
      }
    });
  }
  function flagPole(color) {
    return makeCanvas(14, 40, (g) => {
      rect(g, '#bbb', 1, 0, 1, 40);
      rect(g, color, 2, 1, 11, 8);
      rect(g, shade(color, -0.25), 2, 7, 11, 2);
    });
  }

  /* ============ CAMADAS DE FUNDO (parallax) ============ */
  function skyline(rng, w, h, color, winColor, minH, maxH) {
    return makeCanvas(w, h, (g) => {
      let x = 0;
      while (x < w) {
        const bw = 8 + Math.floor(rng() * 22), bh = minH + Math.floor(rng() * (maxH - minH));
        rect(g, color, x, h - bh, bw, bh);
        if (rng() < 0.3) rect(g, color, x + (bw >> 1), h - bh - 5, 1, 5);
        if (winColor)
          for (let y = h - bh + 3; y < h - 2; y += 4)
            for (let xx = x + 2; xx < x + bw - 2; xx += 3)
              if (rng() < 0.25) rect(g, winColor, xx, y, 1, 2);
        x += bw + Math.floor(rng() * 3);
      }
    });
  }
  function clouds(rng, w, h, color = 'rgba(255,240,230,0.85)') {
    return makeCanvas(w, h, (g) => {
      for (let i = 0; i < 9; i++) {
        const cx = Math.floor(rng() * w), cy = 6 + Math.floor(rng() * (h - 14)), cw = 20 + Math.floor(rng() * 30);
        for (let k = 0; k < 4; k++) {
          const bx = cx + k * (cw / 5) | 0, bw = (cw / 2) | 0, bh = 4 + Math.floor(rng() * 4);
          rect(g, color, bx % w, cy - bh / 2 | 0, bw, bh);
        }
      }
    });
  }
  function stars(rng, w, h) {
    return makeCanvas(w, h, (g) => {
      for (let i = 0; i < 90; i++) rect(g, rng() < 0.2 ? '#ffe9a8' : '#ffffff', Math.floor(rng() * w), Math.floor(rng() * h), 1, 1);
      rect(g, '#fff6d8', 500, 10, 8, 8); rect(g, '#fff6d8', 499, 12, 10, 4); // lua
    });
  }
  /** Montanhas (perfil de picos) */
  function mountains(rng, w, h, color, snow) {
    return makeCanvas(w, h, (g) => {
      const peaks = [];
      for (let x = 0; x < w; x += 40 + Math.floor(rng() * 50)) peaks.push({ x, hgt: h * (0.45 + rng() * 0.55) });
      peaks.push({ x: w, hgt: peaks[0].hgt });
      for (let i = 0; i < peaks.length - 1; i++) {
        const a = peaks[i], b = peaks[i + 1], mid = (a.x + b.x) / 2;
        for (let x = a.x; x < b.x; x++) {
          const t = x < mid ? (x - a.x) / (mid - a.x) : (b.x - x) / (b.x - mid);
          const top = Math.round(h - (x < mid ? a.hgt : b.hgt) * (0.35 + 0.65 * t));
          rect(g, color, x, top, 1, h - top);
          if (snow && top < h * 0.35) rect(g, snow, x, top, 1, 3);
        }
      }
    });
  }
  /** Colinas suaves (senoides) */
  function hills(rng, w, h, color, dots) {
    return makeCanvas(w, h, (g) => {
      const f1 = 2 * Math.PI * (2 + Math.floor(rng() * 2)) / w, f2 = 2 * Math.PI * (5 + Math.floor(rng() * 3)) / w;
      for (let x = 0; x < w; x++) {
        const top = Math.round(h * 0.45 + Math.sin(x * f1) * h * 0.2 + Math.sin(x * f2 + 1) * h * 0.1);
        rect(g, color, x, top, 1, h - top);
        if (dots && rng() < 0.08) rect(g, dots, x, top + 2 + Math.floor(rng() * (h - top - 3)), 2, 2);
      }
    });
  }

  /* ============ CENA FINAL ============ */
  /** Chevette visto de lado (64x26), virado para a direita */
  function carSide(col, opt = {}) {
    return makeCanvas(64, 26, (g) => {
      rect(g, 'rgba(0,0,0,0.35)', 4, 24, 58, 2);                        // sombra
      // cabine (trapezoide) e vidros
      for (let y = 2; y < 11; y++) {
        const l = Math.round(22 - (y - 2) * 0.75), r = Math.round(41 + (y - 2) * 0.9);
        rect(g, y === 2 ? col.light : col.body, l, y, r - l, 1);
      }
      for (let y = 4; y < 10; y++) {
        const l = Math.round(23 - (y - 4) * 0.75), r = Math.round(40 + (y - 4) * 0.9);
        rect(g, '#1b2a4a', l, y, r - l, 1);
      }
      rect(g, col.body, 31, 3, 2, 7);                                   // coluna central
      rect(g, '#6f8fca', 24, 4, 4, 1); rect(g, '#6f8fca', 35, 4, 4, 1);
      // carroceria
      rect(g, col.body, 2, 10, 60, 10);
      rect(g, col.light, 3, 10, 58, 1);
      rect(g, col.dark, 2, 17, 60, 3);
      rect(g, col.dark, 31, 11, 1, 7);                                  // porta
      rect(g, '#dddddd', 34, 12, 3, 1);                                 // maçaneta
      if (opt.blackTrim) {
        // Chevette Junior: faixa lateral preta e para-choques pretos
        rect(g, '#141418', 3, 15, 57, 2); rect(g, '#d8d8d8', 8, 15, 22, 1);
        rect(g, '#1a1a1e', 59, 13, 5, 4); rect(g, '#1a1a1e', 0, 13, 5, 4);
      } else {
        rect(g, '#d8d8d8', 60, 14, 4, 3); rect(g, '#d8d8d8', 0, 14, 4, 3); // para-choques cromados
      }
      rect(g, '#fff6b0', 60, 11, 3, 2);                                 // farol
      rect(g, '#d62828', 1, 11, 3, 2);                                  // lanterna
      // rodas
      for (const cx of [14, 50]) {
        for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
          const d = x * x + y * y;
          if (d <= 26) rect(g, d <= 6 ? '#c8c8c8' : d <= 10 ? '#666' : '#111', cx + x, 19 + y, 1, 1);
        }
        rect(g, col.dark, cx - 7, 13, 14, 1);
      }
    });
  }

  /* Personagem chibi de corpo inteiro, de frente (22x38), com contorno.
   * pose: idle | walk | up (braços para cima) | give (braço estendido)
   * cfg: skin, hair, hairStyle (slick | buzz | curly | fade | short | cap), chubby,
   *      glasses (thin | thick | shades), facial (goatee | beard), mouth,
   *      outfit (tee | puffer | jacket) + shirt / jacket / inner,
   *      logo, pin (broche arco-íris), necklace (cordão), chain (corrente dourada) */
  function figure(cfg, pose = 'idle', frame = 0) {
    const TOP = cfg.bucketHat ? 4 : 0;             // espaço extra em cima para a copa do chapéu (não corta)
    const w = 26, h = 38 + TOP, grid = [], OX = 2; // OX: margem lateral para os braços erguidos
    const set = (x, y, c) => { x += OX; y += TOP; if (x >= 0 && y >= 0 && x < w && y < h) grid[y * w + x] = c; };
    const fill = (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) set(x + i, y + j, c); };
    const skin = cfg.skin, sk2 = shade(skin, -0.18), hair = cfg.hair, hl = shade(hair, 0.28);
    const fadeC = mix(hair, skin, 0.55);
    const outfit = cfg.outfit || 'tee';
    const top = outfit === 'tee' ? (cfg.shirt || '#1a1a1a') : (cfg.jacket || '#24283a');
    const topD = shade(top, -0.32), topL = shade(top, 0.18);
    const walking = pose === 'walk' || pose === 'cuffedwalk';
    const oy = walking && frame % 2 ? -1 : 0;                  // corpo sobe ao andar
    const fat = cfg.chubby ? 1 : 0;

    // ---- pernas (jeans) e tênis brancos ----
    const step = walking ? (frame % 2 ? 1 : -1) : 0;
    const upL = step < 0 ? 1 : 0, upR = step > 0 ? 1 : 0;
    fill(6, 27, 10, 3, '#3a5a9a');
    fill(6, 29, 4, 5 - upL, '#3a5a9a'); fill(12, 29, 4, 5 - upR, '#2c4678');
    fill(5, 34 - upL, 5, 2, '#f4f4f4'); fill(12, 34 - upR, 5, 2, '#f4f4f4');
    fill(5, 36 - upL, 5, 1, '#9aa0aa'); fill(12, 36 - upR, 5, 1, '#9aa0aa');

    // ---- tronco ----
    const tx = 5 - fat, tw = 12 + fat * 2, ty = 17 + oy;
    fill(tx, ty, tw, 10, top);
    fill(tx + tw - 2, ty, 2, 10, topD);
    fill(tx, ty, tw, 1, topL);
    if (outfit === 'puffer') {
      for (let yy = ty + 3; yy < ty + 10; yy += 3) fill(tx, yy, tw, 1, topD);   // costuras do acolchoado
      fill(tx + 1, ty - 1, tw - 2, 1, top);                                      // gola alta
      fill(10, ty, 2, 10, cfg.inner || '#141414');
      fill(11, ty + 1, 1, 9, '#8a8a90');                                         // zíper
    } else if (outfit === 'jacket') {
      fill(9, ty, 4, 10, cfg.inner || '#9a9a9a');                                // camiseta por baixo
      fill(8, ty, 1, 10, topD); fill(13, ty, 1, 10, topD);
      fill(7, ty, 2, 3, topL); fill(13, ty, 2, 3, topL);                         // lapelas
    } else {
      fill(9, ty, 4, 1, sk2);                                                    // gola da camiseta
    }
    if (outfit === 'camo') {                                                    // camiseta camuflada
      for (let y = ty; y < ty + 10; y++) for (let x = tx; x < tx + tw; x++) set(x, y, camoAt(x, y));
      fill(9, ty, 4, 1, '#3a4a20');                                             // gola verde
    }
    if (cfg.logo) { fill(13, ty + 3, 2, 2, '#6a6a72'); }
    if (cfg.pin) { set(14, ty + 3, '#ff3a3a'); set(15, ty + 3, '#ffd23a'); set(14, ty + 4, '#3aff6a'); set(15, ty + 4, '#3a8aff'); }
    if (cfg.necklace) for (let i = 0; i < 4; i++) { set(8 + i, ty + 1 + i, '#2a1a10'); set(14 - i, ty + 1 + i, '#2a1a10'); }
    if (cfg.chain) for (let i = 0; i < 4; i++) { set(8 + i, ty + 1 + i, '#ffd23a'); set(14 - i, ty + 1 + i, '#ffd23a'); }

    // ---- braços ----
    const ax1 = tx - 2, ax2 = tx + tw;
    // (braços erguidos são desenhados depois da cabeça, abertos em "V")
    if (pose === 'up') {
      fill(ax1, ty, 2, 2, top); fill(ax2, ty, 2, 2, top);                       // ombros
    } else if (pose === 'give') {
      fill(ax1, ty + 1, 2, 8, top); fill(ax1, ty + 9, 2, 2, skin);
      fill(ax2, ty + 1, 3, 2, top); fill(ax2 + 3, ty + 1, 2, 2, skin);         // braço estendido
    } else if (pose === 'cuffed' || pose === 'cuffedwalk') {
      // algemado: braços descem e se juntam na frente do corpo, pulsos presos
      fill(ax1, ty + 1, 2, 4, top); fill(ax2, ty + 1, 2, 4, top);               // ombros/braços
      for (let i = 0; i < 3; i++) { fill(ax1 + 1 + i, ty + 5 + i, 2, 1, top); fill(ax2 - 1 - i, ty + 5 + i, 2, 1, top); }
      fill(8, ty + 8, 2, 2, skin); fill(12, ty + 8, 2, 2, skin);                // mãos juntas
      // algemas: dois aros prateados nos pulsos + corrente no meio
      fill(7, ty + 7, 4, 1, '#e8e8f0'); fill(7, ty + 10, 4, 1, '#9aa0b0'); set(7, ty + 8, '#e8e8f0'); set(7, ty + 9, '#9aa0b0');
      fill(11, ty + 7, 4, 1, '#e8e8f0'); fill(11, ty + 10, 4, 1, '#9aa0b0'); set(14, ty + 8, '#e8e8f0'); set(14, ty + 9, '#9aa0b0');
      set(10, ty + 9, '#c8c8d4'); set(11, ty + 9, '#c8c8d4');
    } else if (pose === 'eat') {
      fill(ax1, ty + 1, 2, 8, top); fill(ax1, ty + 9, 2, 2, skin);
      fill(ax2, ty - 3, 2, 5, top); fill(ax2 - 2, ty - 5, 3, 2, skin);         // mão levando o lanche à boca
    } else {
      const sw = walking ? (frame % 2 ? 1 : -1) : 0;
      const dl = sw > 0 ? 1 : 0, dr = sw < 0 ? 1 : 0;
      fill(ax1, ty + 1 + dl, 2, 8, top); fill(ax1, ty + 9 + dl, 2, 2, skin);
      fill(ax2, ty + 1 + dr, 2, 8, top); fill(ax2, ty + 9 + dr, 2, 2, skin);
    }

    // ---- cabeça (grande, estilo chibi) ----
    const hy = 2 + oy + (pose === 'sad' ? 1 : 0);             // triste: cabeça baixa
    for (let y = 0; y < 14; y++) {
      const dy = (y - 6.5) / 7;
      const half = Math.round(7.2 * Math.sqrt(Math.max(0, 1 - dy * dy * (dy > 0 ? (fat ? 0.55 : 0.75) : 1))));
      fill(11 - half, hy + y, half * 2, 1, skin);
      if (half > 2) set(11 + half - 1, hy + y, sk2);                             // sombra lateral
    }
    fill(3, hy + 6, 1, 3, skin); fill(18, hy + 6, 1, 3, sk2);                    // orelhas
    fill(9, hy + 14, 4, 1, sk2);                                                 // pescoço
    // olhos grandes com brilho e sobrancelhas
    fill(7, hy + 7, 2, 3, '#2a1a10'); fill(13, hy + 7, 2, 3, '#2a1a10');
    set(7, hy + 7, '#ffffff'); set(13, hy + 7, '#ffffff');
    fill(6, hy + 5, 3, 1, shade(hair, -0.1)); fill(13, hy + 5, 3, 1, shade(hair, -0.1));
    set(11, hy + 10, sk2);                                                       // nariz
    if (fat) { set(6, hy + 10, shade(skin, -0.06)); set(15, hy + 10, shade(skin, -0.06)); }
    // boca
    if (pose === 'sad') {                                                        // triste: olhos caídos, boca para baixo, lágrima
      fill(6, hy + 5, 3, 1, skin); fill(13, hy + 5, 3, 1, skin);                 // apaga as sobrancelhas retas
      set(6, hy + 6, shade(hair, -0.1)); set(7, hy + 5, shade(hair, -0.1)); set(8, hy + 5, shade(hair, -0.1));
      set(15, hy + 6, shade(hair, -0.1)); set(14, hy + 5, shade(hair, -0.1)); set(13, hy + 5, shade(hair, -0.1));
      fill(7, hy + 7, 2, 1, sk2); fill(13, hy + 7, 2, 1, sk2);                   // pálpebras pesadas
      if (frame % 2) { set(7, hy + 10, '#8ad8ff'); set(7, hy + 11, '#5ab8f0'); set(14, hy + 11, '#8ad8ff'); }
      else { set(7, hy + 11, '#8ad8ff'); set(14, hy + 10, '#8ad8ff'); set(14, hy + 12, '#5ab8f0'); }
    } else if (cfg.mouth === 'smile' || cfg.mouth === 'grin') { fill(9, hy + 12, 4, 1, '#7a2e2e'); set(8, hy + 11, '#7a2e2e'); set(13, hy + 11, '#7a2e2e'); }
    else fill(9, hy + 12, 4, 1, '#8a3e36');
    // barba / cavanhaque
    if (cfg.facial === 'goatee' || cfg.facial === 'beard') {
      fill(9, hy + 11, 4, 1, hair);                                              // bigode
      fill(9, hy + 13, 4, 1, hair); set(10, hy + 14, hair); set(11, hy + 14, hair); // cavanhaque
      if (cfg.facial === 'beard') { fill(5, hy + 10, 1, 3, fadeC); fill(16, hy + 10, 1, 3, fadeC); }
    }
    if (cfg.facial === 'stubble') {                                              // barba rala no queixo
      const st = mix(skin, hair, 0.35);
      fill(6, hy + 11, 2, 2, st); fill(14, hy + 11, 2, 2, st); fill(8, hy + 13, 6, 1, st);
      fill(9, hy + 11, 4, 1, st);
    }
    if (pose === 'sad') { fill(9, hy + 11, 4, 1, '#6a2222'); set(8, hy + 12, '#6a2222'); set(13, hy + 12, '#6a2222'); }   // boca triste por cima da barba
    // blusa de gola alta (cobre o pescoço)
    if (cfg.turtleneck) { fill(8, hy + 14, 6, 2, top); fill(8, hy + 14, 6, 1, topL); }
    // óculos
    if (cfg.glasses === 'shades') {
      fill(6, hy + 7, 4, 2, '#111'); fill(12, hy + 7, 4, 2, '#111'); fill(10, hy + 7, 2, 1, '#111');
      set(6, hy + 7, '#5a7ac8'); set(12, hy + 7, '#5a7ac8');
    } else if (cfg.glasses) {
      const fc = cfg.glasses === 'thin' ? '#4a4a52' : '#111';
      for (const gx of [6, 12]) { fill(gx, hy + 6, 4, 1, fc); fill(gx, hy + 10, 4, 1, fc); fill(gx, hy + 6, 1, 5, fc); fill(gx + 3, hy + 6, 1, 5, fc); }
      fill(10, hy + 7, 2, 1, fc);
      fill(4, hy + 7, 2, 1, fc); fill(16, hy + 7, 2, 1, fc);                     // hastes
    }

    // ---- cabelo ----
    switch (cfg.hairStyle) {
      case 'slick': // penteado para trás, laterais raspadas
        for (let y = -1; y <= 3; y++) {
          const inset = y < 0 ? 3 : y === 0 ? 1 : 0;
          fill(4 + inset, hy + y, 14 - inset * 2, 1, hair);
          for (let x = 5 + inset; x < 17 - inset; x += 3) set(x + ((y + 3) % 3), hy + y, hl);   // linhas do pente
        }
        fill(4, hy + 4, 1, 3, fadeC); fill(17, hy + 4, 1, 3, fadeC);
        break;
      case 'buzz': // raspado
        fill(6, hy, 10, 1, hair);
        fill(4, hy + 1, 14, 2, mix(hair, skin, 0.25));
        for (let x = 5; x < 17; x += 2) set(x, hy + 1, hair);
        fill(4, hy + 3, 1, 3, fadeC); fill(17, hy + 3, 1, 3, fadeC);
        break;
      case 'curly': // ondulado no topo: volume arredondado com algumas mechas claras
        for (let x = 4; x < 18; x++) {
          const edge = x < 6 || x > 15 ? 1 : 0;
          const topY = -2 + edge + ((x % 3 === 0) ? 1 : 0);
          for (let y = topY; y <= 3; y++) set(x, hy + y, hair);
        }
        for (const [x, y] of [[6, -1], [9, -1], [12, -1], [15, 0], [7, 1], [11, 1], [14, 2], [5, 2]]) {
          set(x, hy + y, hl); set(x + 1, hy + y, hl);                             // mechas
        }
        fill(4, hy + 4, 1, 3, fadeC); fill(17, hy + 4, 1, 3, fadeC);
        break;
      case 'fade': // curto com degradê
        for (let y = -1; y <= 2; y++) {
          const inset = y < 0 ? 3 : 0;
          fill(4 + inset, hy + y, 14 - inset * 2, 1, hair);
        }
        for (let x = 6; x < 16; x += 3) set(x, hy, hl);
        fill(4, hy + 3, 1, 4, fadeC); fill(17, hy + 3, 1, 4, fadeC);
        break;
      case 'cap': {
        const c = cfg.cap || '#1e2a4a';
        for (let y = -2; y <= 2; y++) {
          const inset = y === -2 ? 2 : 0;
          for (let x = 4 + inset; x < 18 - inset; x++) set(x, hy + y, cfg.capCamo ? camoAt(x, y + 40) : c);
        }
        fill(3, hy + 3, 16, 1, cfg.capCamo ? '#3a4a20' : shade(c, -0.3));       // aba
        fill(4, hy + 4, 1, 2, fadeC); fill(17, hy + 4, 1, 2, fadeC);
        break;
      }
      default: // short
        for (let y = -1; y <= 3; y++) { const inset = y < 0 ? 3 : 0; fill(4 + inset, hy + y, 14 - inset * 2, 1, hair); }
        fill(4, hy + 3, 2, 4, hair); fill(16, hy + 3, 2, 4, hair);
        set(8, hy, hl); set(12, hy, hl);
    }

    // chapéu de pescador (Alek): aba larga preta, copa cinza e preta e cordinha até o queixo
    if (cfg.bucketHat) {
      for (let y = -5; y <= 0; y++) {
        const inset = y === -5 ? 3 : y === -4 ? 2 : 1;
        for (let x = 4 + inset; x < 18 - inset; x++) set(x, hy + y, y >= -1 ? '#1c1c22' : x < 9 ? '#1c1c22' : x < 15 ? '#d8d4cc' : '#aaa69e');
      }
      fill(10, hy - 4, 3, 1, '#f0ece4');                                         // brilho
      fill(1, hy + 1, 20, 2, '#1c1c22'); fill(2, hy + 1, 18, 1, '#34343c');      // aba
      for (let y = hy + 3; y < hy + 13; y++) { set(4, y, '#111'); set(17, y, '#111'); }   // cordinha
      fill(5, hy + 13, 2, 1, '#111'); fill(15, hy + 13, 2, 1, '#111'); fill(7, hy + 14, 8, 1, '#111');
      set(11, hy + 15, '#d8d4cc');                                               // trava
    }

    // braços erguidos (comemorando): abertos em "V", por fora da cabeça
    if (pose === 'up') {
      for (let i = 0; i < 9; i++) {
        const lx = ax1 - Math.round(i / 3), rx = ax2 + Math.round(i / 3);
        fill(lx, ty - 1 - i, 2, 1, top); fill(rx, ty - 1 - i, 2, 1, top);
      }
      fill(ax1 - 3, ty - 12, 2, 2, skin); fill(ax2 + 3, ty - 12, 2, 2, skin);   // mãos
    }

    return outlined(w, h, (x, y) => grid[y * w + x] || null, '#120c10');
  }

  /** Padrão camuflado (verde, marrom e bege) determinístico por posição */
  function camoAt(x, y) {
    const v = (Math.sin(x * 0.9 + y * 0.35) + Math.sin(x * 0.31 - y * 0.8) + Math.sin((x + y) * 0.55)) / 3;
    if (v > 0.45) return '#c8b27a';
    if (v > 0.1) return '#4a5a2a';
    if (v > -0.25) return '#6a3a1e';
    return '#2e3a1a';
  }

  /** Jipe militar camuflado visto de trás, com giroflex (2 quadros) */
  function jeep(frame) {
    return outlined(46, 34, (x, y) => {
      if (y >= 32) return x >= 3 && x <= 42 ? 'rgba(0,0,0,0.35)' : null;       // sombra
      // giroflex no teto: vermelho à esquerda, azul à direita (alternam o brilho)
      if (y >= 0 && y <= 3 && x >= 12 && x <= 33) {
        if (x === 22 || x === 23) return '#222';
        const left = x < 22, on = (frame === 0) === left;
        if (y === 0) return on ? '#ffffff' : (left ? '#7a1010' : '#10207a');
        return left ? (on ? '#ff3030' : '#8a1a1a') : (on ? '#3a7aff' : '#1a2a8a');
      }
      // capota de lona
      if (y >= 4 && y <= 13 && x >= 6 && x <= 39) {
        if (y >= 6 && y <= 11 && x >= 10 && x <= 35) return (x + y) % 9 === 0 ? '#5a6a7a' : '#1a2430'; // janela traseira
        return y === 4 ? '#5a6438' : '#3e4826';
      }
      // carroceria camuflada
      if (y >= 14 && y <= 25 && x >= 2 && x <= 43) {
        const dx = x - 22.5, dy = y - 20;
        if (dx * dx + dy * dy < 30) return dx * dx + dy * dy < 6 ? '#777' : (dx * dx + dy * dy < 12 ? '#333' : '#151515'); // estepe
        if (y >= 16 && y <= 18 && (x <= 6 || x >= 39)) return '#ff3030';                                            // lanternas
        if (y === 14) return '#7a8a4a';
        return camoAt(x, y);
      }
      if (y >= 26 && y <= 27 && x >= 1 && x <= 44) return '#1e1e1e';            // para-choque
      if (y >= 26 && y <= 31 && ((x >= 3 && x <= 11) || (x >= 34 && x <= 42))) return y % 2 ? '#111' : '#2a2a2a'; // pneus
      return null;
    });
  }

  /** Jipe militar visto de lado (66x32), virado para a direita, com o Matt dirigindo */
  function jeepSide(frame) {
    return outlined(68, 32, (x, y) => {
      if (y >= 30) return x >= 4 && x <= 62 ? 'rgba(0,0,0,0.35)' : null;           // sombra
      // rodas grandes
      for (const cx of [15, 52]) {
        const d = Math.hypot(x - cx, y - 24);
        if (d <= 6.5) return d <= 2 ? '#9a9a9a' : d <= 3.4 ? '#444' : (Math.floor(Math.atan2(y - 24, x - cx) * 3) % 2 ? '#141414' : '#262626');
      }
      // giroflex no teto
      if (y <= 2 && x >= 14 && x <= 33) {
        const left = x < 24, on = (frame === 0) === left;
        if (y === 0) return on ? '#ffffff' : '#333';
        return left ? (on ? '#ff3030' : '#7a1a1a') : (on ? '#3a7aff' : '#1a2a7a');
      }
      // capota de lona + janela com o Matt (boné camuflado)
      if (y >= 3 && y <= 12 && x >= 8 && x <= 43) {
        if (x >= 31 && x <= 41 && y >= 5 && y <= 10) {
          if (x >= 34 && x <= 38 && y >= 5 && y <= 6) return camoAt(x, y + 20);    // boné do Matt
          if (x >= 34 && x <= 38 && y >= 7 && y <= 10) return y === 8 && x >= 35 && x <= 37 ? '#111' : '#e09a62'; // rosto e óculos
          return '#1a2430';                                                          // vidro
        }
        if (x === 43 || x === 8) return '#2a3018';
        return y === 3 ? '#5a6438' : '#3e4826';
      }
      // estepe na traseira
      if (x <= 4 && y >= 12 && y <= 21) return (y === 12 || y === 21 || x === 0) ? '#151515' : '#2a2a2a';
      // carroceria camuflada (capô mais baixo na frente)
      if (y >= 13 && y <= 22 && x >= 3 && x <= 66) {
        if (x >= 46 && y < 15) return null;                                          // capô rebaixado
        if (x >= 64 && y >= 15 && y <= 16) return '#fff6b0';                         // farol
        if (y >= 20 && x >= 61) return '#1e1e1e';                                    // para-choque
        if (y === 13 || (x >= 46 && y === 15)) return '#7a8a4a';
        return camoAt(x, y);
      }
      return null;
    });
  }

  /** Hambúrguer (16x15): pão com gergelim, alface, queijo e carne */
  function burger() {
    return outlined(18, 16, (x, y) => {
      const cx = x - 8.5;
      if (y <= 5) {                                                             // pão de cima
        const half = 7.5 * Math.sqrt(Math.max(0, 1 - ((5 - y) / 5.5) ** 2));
        if (Math.abs(cx) > half) return null;
        if ((x * 3 + y * 5) % 11 === 0 && y > 0) return '#fff4d0';              // gergelim
        return y <= 1 ? '#f0b050' : cx < -3 ? '#f0a840' : '#d8862a';
      }
      if (y === 6) return Math.abs(cx) <= 8 ? ((x % 3) ? '#4ab83a' : '#2e8a24') : null;   // alface
      if (y === 7) return Math.abs(cx) <= 7.5 ? (x === 4 || x === 12 ? '#ffd23a' : '#ffc020') : (x === 1 ? '#ffd23a' : null); // queijo
      if (y === 8 && (x === 4 || x === 12)) return '#ffd23a';                   // queijo escorrendo
      if (y >= 8 && y <= 10) return Math.abs(cx) <= 8 ? (y === 8 ? '#7a3a1a' : '#5a2a14') : null; // carne
      if (y >= 11 && y <= 13) return Math.abs(cx) <= (y === 13 ? 6.5 : 7.5) ? (y === 11 ? '#f0b050' : '#d08a2a') : null; // pão de baixo
      if (y === 14) return Math.abs(cx) <= 5 ? 'rgba(0,0,0,0.3)' : null;
      return null;
    });
  }

  /** Placas de aviso na beira da pista: 'turbo' | 'water' | 'mud' */
  function warnSign(kind) {
    return makeCanvas(22, 34, (g) => {
      rect(g, '#888', 10, 18, 2, 16); rect(g, '#aaa', 10, 18, 1, 16);        // poste
      if (kind === 'turbo') {
        // placa quadrada amarela com setas "^^" e a palavra TURBO
        rect(g, '#111', 0, 0, 22, 20); rect(g, '#ffd23a', 1, 1, 20, 18);
        for (const oy of [2, 7]) for (let i = 0; i < 4; i++) {
          rect(g, '#111', 10 - i * 2, oy + i, 2, 2); rect(g, '#111', 10 + i * 2, oy + i, 2, 2);
        }
        PixelFont.raw(g, 'TURBO', 2, 13, 1, '#d62828');
      } else {
        // triângulo de atenção com gota (água azul ou lama marrom)
        for (let y = 0; y < 19; y++) {
          const half = Math.round(y * 0.58) + 1;
          rect(g, '#d62828', 11 - half, y, half * 2, 1);
          if (y > 2 && y < 17) rect(g, '#ffffff', 11 - half + 2, y, Math.max(0, half * 2 - 4), 1);
        }
        const c = kind === 'water' ? '#2f7ad6' : '#7a4a22';
        rect(g, c, 10, 6, 2, 2); rect(g, c, 9, 8, 4, 2); rect(g, c, 8, 10, 6, 4); rect(g, c, 9, 14, 4, 1);
        rect(g, '#ffffff', 9, 10, 1, 2);
        rect(g, '#111', 1, 20, 20, 7); rect(g, '#fff', 2, 21, 18, 5);
        PixelFont.raw(g, kind === 'water' ? 'AGUA' : 'LAMA', kind === 'water' ? 4 : 4, 21, 1, '#111');
      }
    });
  }

  /** Chave do carro (10x5) */
  function carKey() {
    return makeCanvas(10, 5, (g) => {
      rect(g, '#ffd23a', 0, 0, 4, 5); rect(g, '#1a1a1a', 1, 2, 2, 1);
      rect(g, '#e3c15a', 4, 2, 6, 1); rect(g, '#e3c15a', 7, 3, 1, 1); rect(g, '#e3c15a', 9, 3, 1, 1);
    });
  }

  return {
    carSide, figure, carKey, warnSign, car, jeep, jeepSide, burger, camoAt,
    makeCanvas, shade, mix, outlined, carSet, portrait, wheelbarrowSide,
    building, house, lamp, tree, pine, bush, billboard, arch, cone,
    roadSign, speedSign, guardrail,
    fence, barn, haystack, cow, rock,
    grandstand, lightTower, tires, flagPole,
    skyline, clouds, stars, mountains, hills,
  };
})();
