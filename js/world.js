'use strict';
/* ============================================================
 * MUNDO: cenários especiais das etapas e elementos da pista.
 *
 *  - São Paulo (DG): céu poluído, Marginal e a RAMPA sobre o Rio Tietê
 *  - Parada da Paulista (DG): festa noturna com bandeiras LGBT e multidão
 *  - Savana (Angolano): animais atravessando a pista em busca de comida
 *  - Túneis (em várias pistas): paredes, teto, luzes e boca do túnel
 *
 * Tudo desenhado por código, em pixel art própria.
 * ============================================================ */

const World = (() => {
  /* ---------------- Ferramentas de desenho ---------------- */
  /** Pinta numa grade e devolve o sprite com contorno escuro automático */
  function paint(w, h, fn, ol) {
    const grid = new Array(w * h).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < w && y < h) grid[y * w + x] = c; };
    const col = (c, x, y) => (typeof c === 'function' ? c(x, y) : c);
    const api = {
      set,
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, col(c, x + i, y + j)); },
      ell(cx, cy, rx, ry, c) {
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
          if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(x, y, col(c, x, y));
      },
      line(x0, y0, x1, y1, t, c) {
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        for (let y = Math.floor(Math.min(y0, y1) - t); y <= Math.ceil(Math.max(y0, y1) + t); y++)
          for (let x = Math.floor(Math.min(x0, x1) - t); x <= Math.ceil(Math.max(x0, x1) + t); x++) {
            const k = U.limit(((x + 0.5 - x0) * (x1 - x0) + (y + 0.5 - y0) * (y1 - y0)) / (len * len), 0, 1);
            if (Math.hypot(x + 0.5 - (x0 + k * (x1 - x0)), y + 0.5 - (y0 + k * (y1 - y0))) <= t / 2) set(x, y, col(c, x, y));
          }
      },
    };
    fn(api);
    return Sprites.outlined(w, h, (x, y) => grid[y * w + x], ol);
  }
  /** Espelha um sprite na horizontal (bichos andando para a esquerda) */
  function flip(img) {
    return Sprites.makeCanvas(img.width, img.height, (g) => { g.translate(img.width, 0); g.scale(-1, 1); g.drawImage(img, 0, 0); });
  }
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  /* ================= SAVANA (fase do Angolano) ================= */
  /** Pernas de quadrúpede: os pares se alternam a cada quadro (andando) */
  function legs(p, xs, top, bottom, f, c, wdt = 2, hoof = '#2a2218') {
    xs.forEach((lx, j) => {
      const s = ((j % 2) === f) ? 1 : -1;
      for (let y = top; y < bottom; y++) p.rect(lx + (y >= (top + bottom) / 2 ? s : 0), y, wdt, 1, c);
      p.rect(lx + s, bottom, wdt, 1, hoof);
    });
  }
  const ANIMALS = {
    zebra: { name: 'A ZEBRA', worldW: 950, hit: 0.5, draw: (f) => paint(30, 23, (p) => {
      const st = (x, y) => ((((x + y * 0.6) | 0) % 3) === 0 ? '#161616' : '#f0f0f0');
      legs(p, [8, 11, 18, 21], 13, 21, f, st);
      p.line(5.5, 9, 4.5, 15, 1, '#161616');
      p.ell(14, 10, 9, 4.8, (x, y) => (y >= 13 ? '#f0f0f0' : st(x, y)));
      p.line(20, 9, 24, 3.5, 3.2, st);
      p.line(19, 6, 23, 1, 1, '#161616');
      p.ell(25.5, 4, 3.4, 2.3, (x) => (x >= 27 ? '#2a2a2a' : '#f0f0f0'));
      p.set(23, 1, '#161616'); p.set(25, 3, '#000');
    }) },
    gazelle: { name: 'O ANTILOPE', worldW: 760, hit: 0.55, draw: (f) => paint(26, 23, (p) => {
      const coat = (x, y) => (y >= 11.5 ? '#f4ead8' : y === 11 ? '#5a3a1a' : '#c8843e');
      legs(p, [6, 8, 14, 16], 13, 21, f, '#b8783a', 1);
      p.set(3, 8, '#3a2a1a'); p.set(3, 9, '#3a2a1a');
      p.ell(11, 10, 7.5, 3.6, coat);
      p.line(16, 8, 19, 3.5, 2.4, '#c8843e');
      p.ell(20.5, 3.5, 2.7, 1.8, (x) => (x >= 22.5 ? '#3a2a1a' : '#c8843e'));
      for (const [x, y] of [[19, 1], [19, 0], [18, 0], [21, 1], [21, 0], [20, 0]]) p.set(x, y, '#3a2a1a');
      p.set(20, 3, '#000');
    }) },
    warthog: { name: 'O JAVALI', worldW: 560, hit: 0.6, draw: (f) => paint(25, 16, (p) => {
      legs(p, [5, 7, 13, 15], 11, 14, f, '#5a4434', 2);
      p.line(3.5, 6, 2.5, 2, 1, '#2a1e14'); p.set(2, 1, '#2a1e14');
      p.ell(10, 8, 7.5, 4.2, (x, y) => (y <= 5 ? '#4a3828' : '#6e5442'));
      for (let x = 5; x <= 13; x++) p.set(x, 3 + (x % 2), '#2a1e14');
      p.ell(17.5, 8.5, 3.8, 3.2, '#6e5442');
      p.rect(20, 8, 3, 3, '#9a7a6a'); p.set(22, 9, '#2a1a1a');
      p.set(20, 11, '#ffffff'); p.set(21, 12, '#ffffff'); p.set(18, 11, '#ffffff');
      p.set(17, 7, '#000'); p.set(15, 5, '#4a3828');
    }) },
    elephant: { name: 'O ELEFANTE', worldW: 1700, hit: 0.25, spin: 0.9, draw: (f) => paint(38, 31, (p) => {
      legs(p, [7, 12, 20, 25], 18, 29, f, '#7c7c86', 4, '#d8d4c8');
      p.line(6, 10, 5, 17, 1, '#6a6a74'); p.set(5, 18, '#3a3a40');
      p.ell(17, 13, 11.5, 8, (x, y) => (y >= 17 ? '#74747e' : y <= 7 ? '#9a9aa4' : '#8a8a94'));
      p.ell(29, 10, 5.5, 5.5, '#8a8a94');
      p.ell(26, 11, 4, 6, '#7a7a86'); p.ell(26.5, 11.5, 2.4, 4, '#b89a9a');
      p.line(32, 12, 33, 20, 2.6, '#8a8a94'); p.line(33, 20, 34.5, 25.5, 2, '#8a8a94');
      p.line(31, 15, 34, 17, 1.3, '#f4f0e0');
      p.set(30, 8, '#111');
    }) },
    deer: { name: 'O CERVO', worldW: 900, hit: 0.5, draw: (f) => paint(28, 26, (p) => {
      const coat = (x, y) => (y >= 13 ? '#e8d8b8' : ((x * 5 + y * 3) % 11 === 0 ? '#f4ead0' : '#a8683a'));
      legs(p, [8, 10, 17, 19], 15, 24, f, '#8a5430', 1);
      p.set(5, 9, '#f4f4f4'); p.set(5, 10, '#f4f4f4');
      p.ell(13, 12, 8, 4, coat);
      p.line(19, 10, 22, 5, 2.6, '#a8683a');
      p.ell(23.5, 5, 2.8, 2, (x) => (x >= 25.5 ? '#3a2a1a' : '#a8683a'));
      for (const [x0, y0, x1, y1] of [[22, 3, 20, 0], [24, 3, 26, 0], [21, 1, 19, 1], [25, 1, 27, 1]]) p.line(x0, y0, x1, y1, 1, '#d8c8a0');
      p.set(23, 4, '#000');
    }) },
    tanuki: { name: 'O TANUKI', worldW: 520, hit: 0.65, draw: (f) => paint(22, 15, (p) => {
      legs(p, [5, 7, 13, 15], 10, 13, f, '#2a2220', 2);
      p.ell(4, 6, 3.5, 2.6, (x, y) => (x <= 2 ? '#2a2220' : '#8a7a68'));     // rabo peludo
      p.ell(10, 8, 6.5, 3.6, (x, y) => (y >= 10 ? '#5a4c40' : '#8a7a68'));
      p.ell(16.5, 7, 3.6, 3, '#9a8a78');
      p.rect(15, 6, 4, 2, '#2a2220'); p.set(17, 6, '#ffffff');               // "máscara"
      p.set(19, 8, '#111'); p.set(15, 4, '#5a4c40'); p.set(17, 4, '#5a4c40');
    }) },
    giraffe: { name: 'A GIRAFA', worldW: 1150, hit: 0.4, draw: (f) => paint(28, 43, (p) => {
      const pat = (x, y) => ((((x * 7 + y * 13) ^ (x * 3)) % 9) < 3 ? '#a85a24' : '#eebc58');
      legs(p, [9, 11, 17, 19], 24, 41, f, '#e0b050', 1, '#3a2a1a');
      p.line(7, 20, 6, 28, 1, '#8a4a1a');
      p.ell(14, 22, 7.5, 4.5, pat);
      p.line(19, 19, 23, 5, 3.4, pat);
      p.line(18, 17, 22, 4, 1, '#8a4a1a');
      p.ell(24.5, 4.5, 3.4, 2.2, (x) => (x >= 27 ? '#c89040' : '#e8b850'));
      for (const [x, y] of [[23, 1], [23, 0], [25, 1], [25, 0]]) p.set(x, y, '#6a3a1a');
      p.set(25, 4, '#000');
    }) },
  };

  function acacia(rng) {
    const leaf = pick(rng, ['#5e7e24', '#6a8a2a', '#587428']);
    return paint(44, 34, (p) => {
      p.line(22, 33, 22, 16, 2.4, '#5a3a22');
      p.line(22, 18, 13, 9, 1.6, '#5a3a22'); p.line(22, 18, 31, 9, 1.6, '#5a3a22'); p.line(22, 20, 22, 9, 1.4, '#5a3a22');
      const c = (x, y) => (y <= 5 ? Sprites.shade(leaf, 0.25) : leaf);
      p.ell(22, 7, 20, 4.2, c); p.ell(12, 5, 7, 2.6, c); p.ell(31, 5, 8, 2.6, c);
    });
  }
  function baobab() {
    return paint(32, 44, (p) => {
      for (const [x0, y0, x1, y1] of [[12, 15, 6, 6], [15, 14, 13, 3], [18, 14, 21, 4], [21, 15, 27, 7]]) {
        p.line(x0, y0, x1, y1, 2, '#8a7058'); p.ell(x1, y1, 3, 2, '#5a8a2a');
      }
      for (let y = 14; y < 44; y++) {
        const half = 6 + 1.6 * Math.sin(((y - 14) / 30) * Math.PI) + (y >= 41 ? 2 : 0);
        for (let x = Math.round(16 - half); x <= Math.round(16 + half); x++) p.set(x, y, x > 16 + half - 3 ? '#8a7058' : '#a88c70');
      }
    });
  }
  function termite() {
    return paint(14, 20, (p) => {
      for (let y = 0; y < 20; y++) { const half = 1 + y * 0.3 + (y % 5 === 0 ? 0.6 : 0); for (let x = Math.round(7 - half); x <= Math.round(7 + half); x++) p.set(x, y, x > 7 + half / 3 ? '#9a5a30' : '#b8703c'); }
    });
  }
  function hut() {
    return paint(30, 28, (p) => {
      p.rect(4, 14, 22, 12, (x) => (x >= 21 ? '#a87040' : '#c8905a'));
      p.rect(13, 18, 5, 8, '#3a2010');
      for (let y = 0; y < 16; y++) { const half = y * 0.95 + 1; for (let x = Math.round(15 - half); x <= Math.round(15 + half); x++) p.set(x, y, (x + y) % 4 === 0 ? '#a8883a' : '#d8b860'); }
      p.set(15, 0, '#8a6a2a');
    });
  }
  function tallGrass() {
    return paint(22, 12, (p) => {
      for (let k = 0; k < 9; k++) p.line(2 + k * 2.3, 11.5, 2 + k * 2.3 + (k % 2 ? 1.5 : -1.5), 2 + (k % 3) * 2, 1, k % 2 ? '#d8b04a' : '#b88a30');
    });
  }
  /** Arbusto com frutinhas: a "comida" que os bichos procuram */
  function foodBush() {
    return paint(22, 16, (p) => {
      p.rect(10, 11, 2, 5, '#5a3a22');
      p.ell(11, 8, 10, 6, (x, y) => (y <= 5 ? '#6aa83a' : '#4a8a2a'));
      for (const [x, y] of [[5, 7], [9, 4], [14, 6], [17, 9], [7, 10], [12, 9]]) { p.set(x, y, '#e83a3a'); p.set(x + 1, y, '#ff8a8a'); }
    });
  }
  function animalSign() {
    return Sprites.makeCanvas(22, 34, (g) => {
      R(g, '#888', 10, 18, 2, 16); R(g, '#aaa', 10, 18, 1, 16);
      for (let y = 0; y <= 20; y++) for (let x = 0; x <= 22; x++) {
        const d = Math.abs(x - 11) + Math.abs(y - 10);
        if (d <= 10) R(g, d >= 9 ? '#111' : '#ffd23a', x, y, 1, 1);
      }
      R(g, '#111', 6, 9, 9, 3); R(g, '#111', 7, 12, 1, 3); R(g, '#111', 13, 12, 1, 3);
      R(g, '#111', 14, 6, 1, 4); R(g, '#111', 15, 5, 2, 2); R(g, '#111', 15, 3, 1, 2); R(g, '#111', 5, 9, 1, 2);
    });
  }
  /** Fileira de acácias no horizonte (camada de fundo) */
  function acaciaRow(rng, w, h, color) {
    return Sprites.makeCanvas(w, h, (g) => {
      for (let x = 0; x < w; x++) { const top = Math.round(h * 0.7 + Math.sin(x * 0.03) * 3); R(g, color, x, top, 1, h - top); }
      for (let x = 10; x < w - 20; x += 30 + Math.floor(rng() * 50)) {
        const th = 8 + Math.floor(rng() * 8), cw = 12 + Math.floor(rng() * 10), base = Math.round(h * 0.7);
        R(g, color, x + (cw >> 1), base - th, 1, th);
        R(g, color, x, base - th - 2, cw, 2); R(g, color, x + 2, base - th - 3, cw - 4, 1);
      }
    });
  }

  /* ================= SÃO PAULO (fase do DG) ================= */
  function spBuilding(rng) {
    const w = 24 + Math.floor(rng() * 14), h = 70 + Math.floor(rng() * 44);
    const wall = pick(rng, ['#8a8a8e', '#7a7a80', '#9a968e', '#6e7078', '#86827a']);
    return Sprites.makeCanvas(w, h, (g) => {
      R(g, wall, 0, 0, w, h); R(g, Sprites.shade(wall, -0.25), w - 3, 0, 3, h); R(g, '#4a4a50', 0, 0, w, 2);
      for (let y = 5; y < h - 12; y += 5) for (let x = 3; x < w - 5; x += 4) R(g, rng() < 0.15 ? '#e8d890' : '#3a4250', x, y, 2, 3);
      R(g, '#2a2a30', 0, h - 10, w, 10);
      for (let k = 0; k < w; k++) if (rng() < 0.55) R(g, pick(rng, ['#111', '#d62828', '#1f5fd6', '#111']), k, h - 10 + Math.floor(rng() * 6), 1, 1 + Math.floor(rng() * 2)); // pichação
    });
  }
  function chimney() {
    return Sprites.makeCanvas(26, 74, (g) => {
      for (let y = 24; y < 74; y++) R(g, Math.floor((y - 24) / 7) % 2 ? '#e8e8e8' : '#c83a2a', 9, y, 8, 1);
      R(g, '#6a2a20', 15, 24, 2, 50);
      const puffs = [[14, 18, 6, '#8a8478'], [18, 12, 7, '#a09a8e'], [12, 9, 6, '#9a9488'], [20, 5, 5, '#b8b2a6'], [15, 3, 4, '#c8c2b6']];
      for (const [cx, cy, r, c] of puffs) { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2); g.fill(); }
    });
  }

  /* ================= PARADA DA PAULISTA (fase do DG) ================= */
  const RAINBOW = ['#e83a3a', '#f08a1c', '#f2d230', '#3aa84a', '#2a6ad8', '#8a3ac8'];
  const TRANS = ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'];
  function flagPole(colors, f) {
    return paint(20, 44, (p) => {
      p.rect(1, 1, 3, 43, (x) => (x === 1 ? '#e8e8f0' : x === 2 ? '#b8b8c4' : '#8a8a96'));   // mastro grosso (não some de longe)
      p.rect(1, 0, 3, 1, '#ffd23a'); p.rect(0, 42, 5, 2, '#5a5a66');                         // ponta dourada e base
      for (let x = 4; x < 20; x++) {
        const dy = Math.round(Math.sin((x - 4) * 0.45 + f * Math.PI) * 1.2 * ((x - 4) / 15));  // ondula mais na ponta
        for (let y = 0; y < 12; y++) p.set(x, 2 + y + dy, colors[Math.floor(y / (12 / colors.length))]);
      }
    });
  }
  /** Grupo de pessoas na festa (2 quadros: dançando e balançando as bandeiras) */
  function crowd(rng, flags = [RAINBOW, RAINBOW, RAINBOW, TRANS]) {
    const people = Array.from({ length: 5 }, (_, k) => ({
      x: 2 + k * 9 + Math.floor(rng() * 2),
      skin: pick(rng, ['#f2d0b0', '#d8a878', '#a86a3a', '#6a3a1e', '#4a2814']),
      hair: pick(rng, ['#1a1210', '#4a2a14', '#d8b050', '#c8402a', '#7a3cc8', '#2ab0d8', '#e85aa8']),
      shirt: pick(rng, ['#e83a3a', '#f08a1c', '#f2d230', '#3aa84a', '#2a6ad8', '#8a3ac8', '#ffffff', '#ff6ad0']),
      pants: pick(rng, ['#2a3a6a', '#1a1a1e', '#5a5a64', '#e8e8e8']),
      role: rng() < 0.4 ? 'flag' : rng() < 0.6 ? 'dance' : 'stand',
      flag: pick(rng, flags),
      tall: Math.floor(rng() * 3),
    }));
    return [0, 1].map((f) => paint(56, 32, (p) => {
      for (const m of people) {
        const x = m.x, oy = 2 + (2 - m.tall), bob = m.role === 'dance' && f ? -1 : 0;
        p.rect(x + 1, oy + 20, 2, 8, m.pants); p.rect(x + 3, oy + 20, 2, 8, m.pants);
        p.rect(x + 1, oy + 28, 2, 1, '#222'); p.rect(x + 3, oy + 28, 2, 1, '#222');
        p.rect(x, oy + 12 + bob, 6, 8, m.shirt);
        p.rect(x + 1, oy + 7 + bob, 4, 5, m.skin);
        p.rect(x + 1, oy + 6 + bob, 4, 2, m.hair); p.set(x, oy + 7 + bob, m.hair);
        const up = m.role === 'dance' ? f === 1 : m.role === 'flag';
        if (up) { p.rect(x - 1, oy + 4 + bob, 1, 9, m.skin); p.rect(x + 6, oy + 4 + bob, 1, 9, m.skin); }
        else { p.rect(x - 1, oy + 13, 1, 6, m.skin); p.rect(x + 6, oy + 13, 1, 6, m.skin); }
        if (m.role === 'flag') {
          p.rect(x + 7, oy - 3, 2, 16, '#a8a8b4');                                           // cabo da bandeirinha
          for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
            const dy = Math.round(Math.sin(i * 0.6 + f * Math.PI) * 0.8 * (i / 7));          // onda suave
            p.set(x + 9 + i, oy - 3 + j + dy, m.flag[Math.floor(j / (6 / m.flag.length))]);
          }
        }
      }
    }));
  }
  function rainbowArch() {
    return Sprites.makeCanvas(120, 58, (g) => {
      R(g, '#d8d8e0', 4, 24, 8, 34); R(g, '#d8d8e0', 108, 24, 8, 34);
      for (let y = 0; y < 58; y++) for (let x = 0; x < 120; x++) {
        const d = Math.hypot(x - 59.5, y - 57);
        if (d >= 36 && d < 54) R(g, RAINBOW[Math.floor((54 - d) / 3)], x, y, 1, 1);
      }
      R(g, '#ffffff', 38, 4, 44, 12); R(g, '#e85aa8', 38, 4, 44, 1); R(g, '#e85aa8', 38, 15, 44, 1);
      PixelFont.raw(g, 'ORGULHO', Math.round(60 - PixelFont.width('ORGULHO') / 2), 7, 1, '#7a3cc8');
    });
  }
  function trio() {
    return Sprites.makeCanvas(64, 48, (g) => {
      R(g, '#2a2a3a', 2, 16, 60, 24);
      for (let i = 0; i < 6; i++) R(g, RAINBOW[i], 2, 10 + i, 60, 1);
      for (let k = 0; k < 4; k++) { R(g, '#111', 6 + k * 14, 20, 11, 15); g.fillStyle = '#3a3a48'; g.beginPath(); g.arc(11.5 + k * 14, 27.5, 4, 0, 7); g.fill(); R(g, '#888', 11 + k * 14, 27, 1, 1); }
      R(g, '#1a1a22', 26, 0, 12, 10); R(g, '#f2d0b0', 30, 1, 4, 4); R(g, '#111', 30, 1, 4, 1); R(g, '#ffd23a', 28, 5, 8, 5);   // DJ
      for (const [x, c] of [[4, '#ff4ad0'], [16, '#3ab0ff'], [46, '#3aff8a'], [58, '#ffe03a']]) R(g, c, x, 6, 3, 3);
      R(g, '#111', 6, 40, 10, 8); R(g, '#111', 48, 40, 10, 8); R(g, '#555', 9, 42, 4, 4); R(g, '#555', 51, 42, 4, 4);
    });
  }
  /** Prédio alto da Paulista à noite: janelas acesas coloridas e luz vermelha no topo */
  function nightTower(rng) {
    const w = 30 + Math.floor(rng() * 16), h = 100 + Math.floor(rng() * 50);
    const wall = pick(rng, ['#2a2440', '#24203a', '#302a48', '#1e2236']);
    return Sprites.makeCanvas(w, h + 10, (g) => {
      if (rng() < 0.5) { R(g, '#555066', (w >> 1), 0, 1, 10); R(g, '#ff3030', (w >> 1) - 1, 0, 3, 2); }  // antena
      R(g, wall, 0, 10, w, h); R(g, Sprites.shade(wall, -0.3), w - 4, 10, 4, h); R(g, '#ff3030', 2, 10, 2, 2); R(g, '#ff3030', w - 4, 10, 2, 2);
      const lit = pick(rng, ['#ffd96a', '#ff8ae0', '#7ae0ff', '#ffffff']);
      for (let y = 16; y < h + 2; y += 5) for (let x = 3; x < w - 6; x += 4) R(g, rng() < 0.35 ? lit : '#3a3456', x, y, 2, 3);
      R(g, '#141020', 0, h + 4, w, 6);
    });
  }
  /** Museu de vidro suspenso por dois pórticos vermelhos (marco da avenida) */
  function masp() {
    return Sprites.makeCanvas(110, 52, (g) => {
      R(g, '#c81e1e', 4, 6, 6, 46); R(g, '#c81e1e', 100, 6, 6, 46); R(g, '#c81e1e', 4, 6, 102, 5);
      R(g, '#c81e1e', 4, 36, 102, 4); R(g, '#8c1414', 4, 40, 102, 1);
      R(g, '#1a2236', 12, 11, 86, 25);
      for (let x = 14; x < 96; x += 4) R(g, '#ffe8a0', x, 14, 2, 19);
      R(g, '#2a3248', 12, 22, 86, 1);
      R(g, '#3a3448', 0, 50, 110, 2);
    });
  }
  function neonLamp(side, color) {
    return Sprites.makeCanvas(18, 46, (g) => {
      const x = side > 0 ? 3 : 14;
      R(g, '#9a9aa8', x, 6, 2, 40); R(g, '#9a9aa8', side > 0 ? x : x - 9, 4, 11, 2);
      R(g, color, side > 0 ? x + 8 : x - 9, 6, 4, 2);
      g.fillStyle = color + '40'; g.beginPath(); g.ellipse(side > 0 ? x + 10 : x - 7, 12, 7, 6, 0, 0, 7); g.fill();
    });
  }
  /** Cavalete de contenção de evento: grade de metal prateada com brilho no tubo,
   *  barras verticais, placa central escura com um coraçãozinho e pés com sapata */
  function barrier() {
    return paint(34, 13, (p) => {
      p.rect(0, 0, 34, 2, (x, y) => (y === 0 ? '#f4f4fa' : '#b0b0c0'));              // tubo de cima com reflexo
      p.rect(0, 9, 34, 1, '#9090a0');                                                  // tubo de baixo
      for (let x = 2; x < 33; x += 3) p.rect(x, 2, 1, 7, x % 2 ? '#c8c8d4' : '#a8a8b8'); // barras
      p.rect(11, 3, 12, 5, '#2a2440'); p.rect(11, 3, 12, 1, '#4a4466');                 // placa central
      for (const [x, y] of [[15, 4], [16, 4], [18, 4], [19, 4], [15, 5], [16, 5], [17, 5], [18, 5], [19, 5], [16, 6], [17, 6], [18, 6], [17, 7]]) p.set(x, y, '#ff6ab0');
      p.rect(0, 0, 2, 11, '#d8d8e4'); p.rect(32, 0, 2, 11, '#d8d8e4');                 // laterais
      p.rect(-1, 11, 5, 2, '#4a4a58'); p.rect(30, 11, 5, 2, '#4a4a58');                // sapatas
    }, '#14101e');
  }  function neonBoard(text, color) {
    return Sprites.makeCanvas(50, 32, (g) => {
      R(g, '#444', 23, 18, 3, 14);
      R(g, color, 0, 0, 50, 19); R(g, '#120a1e', 1, 1, 48, 17); R(g, color, 3, 3, 44, 1); R(g, color, 3, 15, 44, 1);
      PixelFont.raw(g, text, Math.round(25 - PixelFont.width(text) / 2), 6, 1, color);
    });
  }

  /* ================= SERRA JAPONESA (fase do Francisco) =================
   * Inspirada nas estradas de montanha do Japão: descida noturna cheia de curvas em
   * "grampo", cedros altos, guard-rail na beira do barranco, placas de seta nas curvas,
   * muro de pedra do lado da montanha, lanternas de pedra, portal torii e máquinas de
   * bebida iluminadas. No fundo, o lago com as luzes da cidade refletidas. */
  function cedar(rng) {
    const h = 44 + Math.floor(rng() * 14), dark = pick(rng, ['#16301c', '#1a3820', '#14281a']);
    return paint(20, h, (p) => {
      p.rect(9, h - 8, 2, 8, '#4a2e1a');
      for (let y = 0; y < h - 6; y++) {
        const tier = (y % 9) / 9, half = 1 + (y / (h - 6)) * 8 * (0.55 + 0.45 * tier);
        for (let x = Math.round(10 - half); x <= Math.round(10 + half); x++) p.set(x, y, x < 10 - half / 3 ? Sprites.shade(dark, 0.25) : dark);
      }
    });
  }
  function jRail() {                                          // guard-rail branco (lâmina ondulada) com postes
    return paint(26, 12, (p) => {
      p.rect(3, 5, 2, 7, '#8a8a90'); p.rect(21, 5, 2, 7, '#8a8a90');
      p.rect(0, 2, 26, 4, (x, y) => (y === 3 ? '#b8b8c0' : '#f2f2f2'));
    });
  }
  function chevron(dir) {                                     // placa de curva: setas brancas no fundo vermelho
    return paint(22, 30, (p) => {
      p.rect(10, 14, 2, 16, '#6a6a70');
      p.rect(0, 0, 22, 14, '#c81e1e');
      for (const ox of [3, 11]) for (let k = 0; k < 5; k++) {
        const x = dir > 0 ? ox + k : ox + 4 - k;
        p.set(x, 2 + k, '#ffffff'); p.set(x, 11 - k, '#ffffff'); p.set(x + (dir > 0 ? 1 : -1), 2 + k, '#ffffff'); p.set(x + (dir > 0 ? 1 : -1), 11 - k, '#ffffff');
      }
    });
  }
  function stoneLantern() {
    return paint(14, 26, (p) => {
      p.rect(3, 22, 8, 4, '#7a7a74'); p.rect(5, 14, 4, 8, '#8a8a84');
      p.rect(2, 8, 10, 6, '#8a8a84'); p.rect(4, 9, 6, 4, '#ffcf6a');   // luz acesa
      p.rect(0, 5, 14, 3, '#6e6e68'); p.rect(3, 3, 8, 2, '#6e6e68'); p.rect(6, 0, 2, 3, '#6e6e68');
    });
  }
  function torii() {
    return paint(44, 38, (p) => {
      p.rect(8, 8, 4, 30, '#c42a1a'); p.rect(32, 8, 4, 30, '#c42a1a');
      p.rect(0, 2, 44, 4, '#c42a1a'); p.rect(0, 0, 44, 2, '#1e1e1e');
      p.rect(4, 11, 36, 3, '#c42a1a'); p.rect(20, 6, 4, 5, '#c42a1a');
      p.rect(8, 34, 4, 4, '#1e1e1e'); p.rect(32, 34, 4, 4, '#1e1e1e');
    });
  }
  function vending() {                                        // máquina de bebidas acesa no meio do nada
    return paint(16, 28, (p) => {
      p.rect(0, 0, 16, 28, '#e8eef4'); p.rect(1, 1, 14, 2, '#2a6ad8');
      p.rect(2, 4, 12, 12, '#bfe6ff');
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) p.rect(3 + k * 3, 5 + r * 4, 2, 3, ['#e83a3a', '#2a6ad8', '#f2d230', '#3aa84a'][(r + k) % 4]);
      p.rect(2, 18, 6, 2, '#2a2a30'); p.rect(10, 18, 4, 4, '#4a4a52'); p.rect(2, 23, 12, 3, '#1e1e24');
    });
  }
  function sodiumLamp(side) {                                 // poste curvo com luz laranja
    return Sprites.makeCanvas(18, 46, (g) => {
      const x = side > 0 ? 3 : 14;
      R(g, '#5a5a60', x, 6, 2, 40);
      R(g, '#5a5a60', side > 0 ? x : x - 9, 4, 11, 2);
      R(g, '#ffcf6a', side > 0 ? x + 8 : x - 9, 6, 4, 2);
      g.fillStyle = 'rgba(255,190,90,0.25)'; g.beginPath(); g.ellipse(side > 0 ? x + 10 : x - 7, 12, 7, 6, 0, 0, 7); g.fill();
    });
  }
  function rockWall(rng) {                                    // paredão de pedra com concreto (lado da montanha)
    return paint(40, 30, (p) => {
      for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) {
        const top = 4 + Math.round(Math.sin(x * 0.35) * 2 + Math.sin(x * 0.9) * 1.5);
        if (y < top) continue;
        const blk = ((Math.floor(y / 5) + Math.floor((x + (Math.floor(y / 5) % 2) * 4) / 8)) % 3);
        p.set(x, y, (y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 4) % 8 === 0) ? '#4a4a48' : ['#7a786e', '#6e6c62', '#86847a'][blk]);
      }
      for (let k = 0; k < 6; k++) p.set(Math.floor(rng() * 40), 4 + Math.floor(rng() * 6), '#2e5a2a');   // musgo
    });
  }
  /** Bordo japonês de outono (copa vermelha/laranja) */
  function maple(rng) {
    const c = pick(rng, [['#c8281e', '#e84a2a', '#8c1414'], ['#e8761c', '#ffa040', '#a8500e'], ['#d84a1e', '#f07a3a', '#9a2a10']]);
    return paint(30, 34, (p) => {
      p.line(15, 33, 15, 18, 2.4, '#4a2e1a'); p.line(15, 22, 9, 15, 1.4, '#4a2e1a'); p.line(15, 21, 22, 14, 1.4, '#4a2e1a');
      for (const [x, y, r] of [[15, 10, 10], [8, 13, 7], [22, 13, 7], [12, 6, 6], [19, 6, 6]]) p.ell(x, y, r, r * 0.8, (xx, yy) => (yy < y - r * 0.3 ? c[1] : (xx + yy) % 7 === 0 ? c[2] : c[0]));
    });
  }
  /** Espelho de curva (convexo, moldura laranja) — típico das estradas de montanha japonesas */
  function curveMirror() {
    return paint(18, 40, (p) => {
      p.rect(8, 14, 2, 26, '#c8c8d0');
      p.ell(9, 8, 8, 7.5, '#ff7a1a'); p.ell(9, 8, 6.5, 6, (x, y) => (x + y < 13 ? '#e8f4ff' : '#9ab8d8'));
      p.rect(5, 6, 3, 1, '#ffffff');
    }, '#1a1010');
  }
  /** Balizador de beira de estrada: poste branco com refletor laranja */
  function delineator() {
    return paint(4, 14, (p) => { p.rect(1, 0, 2, 14, '#f0f0f0'); p.rect(1, 2, 2, 3, '#ff9a1a'); }, '#202024');
  }
  /** Bandeira vertical (nobori) vermelha com um círculo branco */
  function nobori() {
    return paint(10, 40, (p) => {
      p.rect(1, 0, 1, 40, '#3a2a1a'); p.rect(1, 1, 8, 1, '#3a2a1a');
      p.rect(2, 2, 7, 26, (x, y) => (y % 9 === 0 ? '#a81a1a' : '#d6281e'));
      p.ell(5.5, 12, 2.4, 2.4, '#ffffff');
    });
  }
  /** Casinha de chá na beira da estrada, com cortina (noren) e lanterna vermelha acesa */
  function teahouse() {
    return paint(48, 38, (p) => {
      for (let y = 0; y < 12; y++) { const half = 12 + y * 1.1; for (let x = Math.round(24 - half); x <= Math.round(24 + half); x++) p.set(x, y + 4, y % 3 === 0 ? '#2a2a30' : '#3a3a44'); }  // telhado
      p.rect(6, 16, 36, 20, '#8a6a44'); p.rect(6, 16, 36, 2, '#5a4430');
      for (let x = 8; x < 42; x += 6) p.rect(x, 18, 1, 18, '#6a5034');
      p.rect(16, 20, 16, 16, '#ffe2a0');                                            // porta acesa
      for (let k = 0; k < 3; k++) p.rect(16 + k * 5.5, 20, 5, 7, k === 1 ? '#1e3a6a' : '#2a4a8a');   // noren
      p.ell(40, 22, 3, 4, '#e83a2a'); p.rect(39, 17, 2, 2, '#1e1e1e');               // lanterna de papel
      p.rect(4, 36, 40, 2, '#3a3226');
    });
  }
  /** Lago com as luzes da cidade refletidas, abaixo das montanhas (camada de fundo) */
  /* ================= CANTEIRO DO ALEK (fase do chefe secreto) ================= */
  /** Horizonte de obra: prédios em construção (só a estrutura) e gruas com o braço comprido */
  function craneSkyline(rng, w, h, col, lit) {
    return Sprites.makeCanvas(w, h, (g) => {
      for (let x = 0; x < w;) {
        const bw = 18 + Math.floor(rng() * 26), bh = Math.floor(h * (0.3 + rng() * 0.55));
        R(g, col, x, h - bh, bw, bh);
        // estrutura aberta: vigas e andares vazios
        for (let y = h - bh + 4; y < h; y += 7) R(g, 'rgba(0,0,0,0.35)', x + 2, y, bw - 4, 4);
        for (let xx = x + 5; xx < x + bw - 2; xx += 7) R(g, col, xx, h - bh, 2, bh);
        if (lit) for (let k = 0; k < 3; k++) if (rng() < 0.6) R(g, lit, x + 3 + Math.floor(rng() * (bw - 6)), h - bh + 4 + Math.floor(rng() * (bh - 8)), 2, 2);
        x += bw + 4 + Math.floor(rng() * 10);
      }
      for (let k = 0; k < 4; k++) {                              // gruas
        const cx = Math.floor(30 + rng() * (w - 60)), top = 4 + Math.floor(rng() * 10), jib = 40 + Math.floor(rng() * 40), dir = rng() < 0.5 ? -1 : 1;
        R(g, col, cx, top, 3, h - top);
        for (let y = top + 4; y < h; y += 6) R(g, 'rgba(255,255,255,0.12)', cx, y, 3, 1);
        R(g, col, dir > 0 ? cx - 14 : cx - jib + 3, top, jib + 14, 2);   // braço + contrapeso
        R(g, col, dir > 0 ? cx - 14 : cx + 3, top + 2, 10, 4);
        const hx = cx + dir * Math.floor(jib * 0.7);
        R(g, col, hx, top + 2, 1, 14 + Math.floor(rng() * 14)); R(g, col, hx - 2, top + 16, 5, 3);   // cabo e carga
        if (lit) R(g, '#ff4040', cx, top - 2, 2, 2);                     // luz vermelha no topo
      }
    });
  }
  /** Grua de obra na beira da pista */
  function towerCrane() {
    return paint(40, 72, (p) => {
      for (let y = 6; y < 70; y++) { p.set(18, y, '#ffb020'); p.set(21, y, '#ffb020'); if (y % 4 === 0) p.rect(18, y, 4, 1, '#ffb020'); else if (y % 4 === 2) p.set(19, y, '#d88a10'), p.set(20, y, '#d88a10'); }
      p.rect(2, 4, 38, 2, '#ffb020'); for (let x = 3; x < 39; x += 3) p.set(x, 6, '#d88a10');
      p.rect(2, 6, 7, 4, '#5a5a64');                                   // contrapeso
      p.rect(16, 6, 8, 6, '#3a6ab8'); p.rect(17, 7, 6, 3, '#9ad0ff');  // cabine
      p.line(33, 6, 33, 26, 1, '#2a2a30'); p.rect(30, 26, 7, 5, '#c84a2a'); p.rect(30, 26, 7, 1, '#ff7a5a');   // cabo + pilha de tijolos pendurada
      p.rect(19, 2, 2, 2, '#ff3030');
      p.rect(12, 69, 16, 3, '#6a6a74');                                // base de concreto
    }, '#141018');
  }
  /** Andaime com tela laranja */
  function scaffold() {
    return paint(30, 44, (p) => {
      for (const x of [1, 14, 27]) p.rect(x, 0, 2, 44, '#9aa0aa');
      for (let y = 2; y < 44; y += 10) { p.rect(1, y, 28, 2, '#c8ccd4'); p.rect(3, y + 2, 24, 1, '#8a6a3a'); }
      p.rect(3, 4, 11, 16, (x, y) => ((x + y) % 4 < 2 ? '#ff7a1a' : '#e85a10'));   // tela de proteção
      p.rect(16, 24, 11, 16, (x, y) => ((x + y) % 4 < 2 ? '#ff7a1a' : '#e85a10'));
    }, '#141018');
  }
  /** Monte de areia com a pá espetada */
  function sandPile() {
    return paint(30, 16, (p) => {
      p.ell(15, 15, 14, 11, (x, y) => (y < 8 ? '#f0d090' : (x + y) % 5 === 0 ? '#c8a060' : '#e0b878'));
      p.line(21, 1, 18, 9, 1, '#8a5a2a'); p.rect(16, 9, 4, 3, '#9aa0aa');
    }, '#2a1a10');
  }
  /** Pilha de tijolos */
  function bricks() {
    return paint(22, 12, (p) => {
      for (let y = 0; y < 12; y += 3) for (let x = (y / 3) % 2 ? 0 : 2; x < 22; x += 5) { p.rect(x, y, 4, 2, '#c84a2a'); p.rect(x, y, 4, 1, '#e86a4a'); }
      p.rect(0, 11, 22, 1, '#6a3a2a');
    }, '#1a0a08');
  }
  /** Betoneira (misturador de cimento) girando */
  function mixer(f) {
    return paint(28, 24, (p) => {
      p.ell(14, 10, 10, 8, (x, y) => (((x + y + f * 2) >> 2) % 2 ? '#ff7a1a' : '#ffb020'));   // tambor listrado
      p.ell(14, 10, 4, 3, '#6a6a74');
      p.rect(4, 18, 20, 3, '#3a3a44'); p.rect(5, 21, 3, 3, '#141418'); p.rect(20, 21, 3, 3, '#141418');
      p.rect(23, 14, 4, 2, '#9aa0aa');
    }, '#141018');
  }
  /** Placa de obra (amarela, triangular) */
  function obraSign(text) {
    return Sprites.makeCanvas(46, 34, (g) => {
      R(g, '#444', 22, 18, 3, 16);
      R(g, '#111', 0, 0, 46, 19); R(g, '#ffd23a', 1, 1, 44, 17);
      for (let x = 1; x < 45; x += 6) { R(g, '#111', x, 1, 3, 2); R(g, '#111', x + 3, 16, 3, 2); }
      PixelFont.raw(g, text, Math.round(23 - PixelFont.width(text) / 2), 7, 1, '#111');
    });
  }
  function lakeTown(rng, w, h) {
    return Sprites.makeCanvas(w, h, (g) => {
      for (let x = 0; x < w; x++) { const top = Math.round(h * 0.35 + Math.sin(x * 0.02) * 4 + Math.sin(x * 0.07) * 2); R(g, '#0e1426', x, top, 1, Math.round(h * 0.6) - top); }
      R(g, '#0a1226', 0, Math.round(h * 0.6), w, h - Math.round(h * 0.6));
      for (let k = 0; k < 120; k++) {
        const x = Math.floor(rng() * w), y = Math.round(h * 0.5) + Math.floor(rng() * h * 0.1), c = pick(rng, ['#ffd96a', '#ffb347', '#ffffff', '#ff8a6a']);
        R(g, c, x, y, 1, 1);
        R(g, c === '#ffffff' ? 'rgba(255,255,255,0.35)' : 'rgba(255,200,100,0.35)', x - 1, Math.round(h * 0.62) + (y - Math.round(h * 0.5)) * 2, 3, 1); // reflexo
      }
    });
  }

  /* ================= Instalação: temas, cenários e decoração ================= */
  function themes(T, rng) {
    T.urban.rock = '#6a6a72'; T.highway.rock = '#4f6a40'; T.rural.rock = '#6a5a40'; T.circuit.rock = '#2a2a3a';
    T.urban.concrete = true; T.circuit.concrete = true;
    T.sp = {
      lanes: 4, smog: true, concrete: true, rock: '#6a645a',
      sky: ['#7a7c86', '#86868a', '#92908a', '#9e9886', '#aaa084', '#b6a680', '#c0aa7a', '#c8ab72'],
      light: { road: '#5c5c60', grass: '#7a766e', rumble: '#e6e6e6', lane: '#e6e6e6' },
      dark: { road: '#56565a', grass: '#726e66', rumble: '#8a8a8a', lane: null },
      finish: { road: '#1e1e1e', grass: '#7a766e', rumble: '#e6e6e6', lane: null },
      layers: [
        { img: Sprites.clouds(rng, 640, 50, 'rgba(150,132,104,0.75)'), speed: 0.001, y: 10 },
        { img: Sprites.skyline(rng, 640, 70, '#8a8a90', null, 26, 68), speed: 0.002 },
        { img: Sprites.skyline(rng, 640, 50, '#5a5a64', '#ffd96a', 14, 48), speed: 0.003 },
      ],
      ground: '#726e66',
    };
    T.pride = {
      lanes: 3, party: true, concrete: true, rock: '#3a3448',
      sky: ['#140a2e', '#1e0e3e', '#2a124e', '#3a165c', '#4e1a68', '#661e70', '#82246e', '#a02c6a'],
      light: { road: '#3e3a48', grass: '#4a4458', rumble: '#ff4ad0', lane: '#f2f2f2' },
      dark: { road: '#3a3644', grass: '#443e52', rumble: '#3ab0ff', lane: null },
      finish: { road: '#141414', grass: '#4a4458', rumble: '#ffd23a', lane: null },
      layers: [
        { img: Sprites.stars(rng, 640, 70), speed: 0.0005, y: 0 },
        { img: Sprites.skyline(rng, 640, 64, '#2a1a4a', '#ff8ae0', 24, 62), speed: 0.002 },
        { img: Sprites.skyline(rng, 640, 46, '#1a1030', '#7ae0ff', 12, 44), speed: 0.003 },
      ],
      ground: '#443e52',
    };
    T.touge = {
      lanes: 2, mud: false, rock: '#2a2e36',
      sky: ['#05060f', '#080a1a', '#0c1024', '#10162e', '#141c38', '#1a2442', '#202c4c', '#283656'],
      light: { road: '#3a3a42', grass: '#1e3a24', rumble: '#e8e8e8', lane: '#f0a020' },
      dark: { road: '#36363e', grass: '#1a3420', rumble: '#e0e0e0', lane: '#e89818' },
      finish: { road: '#141414', grass: '#1e3a24', rumble: '#e8e8e8', lane: null },
      layers: [
        { img: Sprites.stars(rng, 640, 70), speed: 0.0005, y: 0 },
        { img: Sprites.mountains(rng, 640, 64, '#1a2240', null), speed: 0.002 },
        { img: lakeTown(rng, 640, 40), speed: 0.003 },
      ],
      ground: '#1a3420',
    };
    T.savanna = {
      lanes: 2, mud: true, rock: '#a0724a',
      sky: ['#2e6ab8', '#3c78c0', '#4e88c6', '#6a98c8', '#8aa8c0', '#b0b4a8', '#d8b88a', '#f0b868'],
      light: { road: '#7a6a5c', grass: '#c8a050', rumble: '#d8c8a0', lane: '#f0e0a0' },
      dark: { road: '#746456', grass: '#bc9648', rumble: '#b8a478', lane: null },
      finish: { road: '#1e1e1e', grass: '#c8a050', rumble: '#d8c8a0', lane: null },
      dirtLight: { road: '#b8643a', grass: '#c8a050', rumble: '#8a4a2a', lane: null },
      dirtDark: { road: '#ac5a34', grass: '#bc9648', rumble: '#7a4024', lane: null },
      layers: [
        { img: Sprites.clouds(rng, 640, 50), speed: 0.001, y: 12 },
        { img: Sprites.mountains(rng, 640, 58, '#8a7a98', '#f4f4ff'), speed: 0.002 },
        { img: acaciaRow(rng, 640, 40, '#8a6a30'), speed: 0.003 },
      ],
      ground: '#bc9648',
    };
    T.obra = {
      lanes: 3, mud: true, rock: '#8a8478', concrete: true,
      sky: ['#3a2a5a', '#5a3466', '#7a3e66', '#a04a5a', '#c8604a', '#e07a3a', '#f09a3a', '#f8c060'],
      light: { road: '#7a7670', grass: '#a08458', rumble: '#ffd23a', lane: '#ffd23a' },
      dark: { road: '#74706a', grass: '#967a50', rumble: '#1a1a1a', lane: null },
      finish: { road: '#1e1e1e', grass: '#a08458', rumble: '#ffd23a', lane: null },
      dirtLight: { road: '#9a7448', grass: '#a08458', rumble: '#ffd23a', lane: null },
      dirtDark: { road: '#8e6a40', grass: '#967a50', rumble: '#1a1a1a', lane: null },
      layers: [
        { img: Sprites.clouds(rng, 640, 50, 'rgba(255,210,170,0.8)'), speed: 0.001, y: 10 },
        { img: craneSkyline(rng, 640, 64, '#5a3a5a', null), speed: 0.002 },
        { img: craneSkyline(rng, 640, 46, '#2a1a2e', '#ffd96a'), speed: 0.003 },
      ],
      ground: '#967a50',
    };
  }

  function scenery(S) {
    const rng = mulberry32(4242);
    Object.assign(S, {
      spBuildings: Array.from({ length: 10 }, () => spBuilding(rng)),
      chimney: chimney(),
      marginalBoard: Sprites.billboard('MARGINAL', 'TIETE', '#f4f4f4', '#1d2b6b', '#e8761c'),
      sampaBoard: Sprites.billboard('TE AMO', 'SAMPA', '#f4f4f4', '#111111', '#d62828'),
      jumpBoard: Sprites.billboard('PULE O', 'RIO TIETE', '#ffd23a', '#111111', '#d62828'),
      rainbowFlag: [0, 1].map((f) => flagPole(RAINBOW, f)),
      transFlag: [0, 1].map((f) => flagPole(TRANS, f)),
      crowds: Array.from({ length: 6 }, () => crowd(rng)),
      rainbowArch: rainbowArch(),
      nightTowers: Array.from({ length: 8 }, () => nightTower(rng)), masp: masp(), barrier: barrier(),
      neonLampL: neonLamp(1, '#ff4ad0'), neonLampR: neonLamp(-1, '#3ab0ff'),
      trio: trio(),
      neon: [neonBoard('BALADA', '#ff4ad0'), neonBoard('ORGULHO', '#3ab0ff'), neonBoard('DJ DG', '#3aff8a'), neonBoard('AMOR', '#ffe03a')],
      acacias: Array.from({ length: 4 }, () => acacia(rng)),
      baobab: baobab(), termite: termite(), hut: hut(), tallGrass: tallGrass(), foodBush: foodBush(),
      giraffeDecor: ANIMALS.giraffe.draw(0),
      animalSign: animalSign(),
      angolaBoard: Sprites.billboard('BEM-VINDO', 'A ANGOLA', '#fff4d0', '#b8122a', '#111111'),
      cedars: Array.from({ length: 5 }, () => cedar(rng)),
      jRail: jRail(), chevL: chevron(-1), chevR: chevron(1),
      stoneLantern: stoneLantern(), torii: torii(), vending: vending(),
      sodiumL: sodiumLamp(1), sodiumR: sodiumLamp(-1),
      rockWalls: Array.from({ length: 3 }, () => rockWall(rng)),
      speed40: Sprites.speedSign(40),
      harunaBoard: Sprites.billboard('MONTE', 'HARUNA', '#f4f4f4', '#1d2b6b', '#c81e1e'),
      downBoard: Sprites.billboard('DESCIDA', 'PERIGOSA', '#ffd23a', '#111111', '#111111'),
      maples: Array.from({ length: 4 }, () => maple(rng)), mirror: curveMirror(), post: delineator(), nobori: nobori(), teahouse: teahouse(),
      crane: towerCrane(), scaffold: scaffold(), sandPile: sandPile(), bricks: bricks(), mixer: [0, 1, 2, 3].map(mixer),
      obraSigns: [obraSign('OBRA'), obraSign('CUIDADO'), obraSign('DO ALEK')], emptyBarrow: Sprites.wheelbarrowSide({ body: '#e8a020', light: '#ffc850', dark: '#a86a10' }, 0, 'none'),
      alekBoard: Sprites.billboard('CANTEIRO', 'DO ALEK', '#ffd23a', '#111111', '#e8761c'),
      cementBoard: Sprites.billboard('CIMENTO', 'FRESCO', '#f4f4f4', '#5a5a64', '#d62828'),
    });
    S.arches.sp = Sprites.arch('LARGADA  CHEGADA', '#5a5a64');
    S.arches.pride = Sprites.arch('LARGADA  CHEGADA', '#7a3cc8');
    S.arches.savanna = Sprites.arch('LARGADA  CHEGADA', '#b8122a');
    S.arches.touge = Sprites.arch('LARGADA  CHEGADA', '#8c1414');
    S.arches.obra = Sprites.arch('LARGADA  CHEGADA', '#e8a020');
    for (const k of Object.keys(ANIMALS)) {
      const a = ANIMALS[k];
      a.right = [a.draw(0), a.draw(1)];
      a.left = a.right.map(flip);
    }
  }

  // Decoração por tema (complementa DECORATORS de track.js)
  Object.assign(DECORATORS, {
    /** Canteiro de obras do Alek: gruas, andaimes, areia, tijolos e cavaletes nas curvas */
    obra(segs, rng, put) {
      for (let i = 10; i < segs.length; i++) {
        const c = segs[i].curve, out = c > 0 ? -1 : 1;
        if (Math.abs(c) >= 3) {
          if (i % 3 === 0) put(i, SCENERY.barrier, out * 1.25, { worldW: 1400 });
          if (i % 8 === 4) put(i, out < 0 ? SCENERY.chevR : SCENERY.chevL, out * 1.45, { worldW: 820 });
        } else if (i % 6 === 0) { put(i, SCENERY.barrier, -1.28, { worldW: 1300 }); put(i, SCENERY.barrier, 1.28, { worldW: 1300 }); }
        if (i % 11 === 5) put(i, rng() < 0.5 ? SCENERY.sandPile : SCENERY.bricks, rng() < 0.5 ? -(1.6 + rng() * 0.4) : 1.6 + rng() * 0.4);
        if (i % 14 === 2) put(i, SCENERY.scaffold, -(2.0 + rng() * 0.6));
        if (i % 14 === 9) put(i, SCENERY.scaffold, 2.0 + rng() * 0.6);
        if (i % 45 === 20) put(i, SCENERY.crane, rng() < 0.5 ? -(2.6 + rng() * 0.6) : 2.6 + rng() * 0.6);
        if (i % 60 === 33) put(i, null, rng() < 0.5 ? -1.7 : 1.7, { frames: SCENERY.mixer });
        if (i % 38 === 17) put(i, pick(rng, SCENERY.obraSigns), rng() < 0.5 ? -1.4 : 1.4, { collide: false });
        if (i % 90 === 70) put(i, SCENERY.emptyBarrow, rng() < 0.5 ? -1.55 : 1.55);
        if (i % 300 === 150) put(i, SCENERY.alekBoard, -1.5);
        if (i % 300 === 260) put(i, SCENERY.cementBoard, 1.5);
      }
    },
    /** Serra japonesa: o cenário acompanha as curvas (guard-rail e setas do lado de fora,
     *  paredão de pedra do lado de dentro, cedros nas retas) */
    touge(segs, rng, put) {
      const tree = () => (rng() < 0.3 ? pick(rng, SCENERY.maples) : pick(rng, SCENERY.cedars));   // cedros e bordos de outono
      for (let i = 10; i < segs.length; i++) {
        const c = segs[i].curve, hard = Math.abs(c) >= 2.5;
        const out = c > 0 ? -1 : 1;                              // lado de fora da curva
        if (hard) {
          if (i % 2 === 0) put(i, SCENERY.jRail, out * 1.22);
          if (i % 9 === 3) put(i, out < 0 ? SCENERY.chevR : SCENERY.chevL, out * 1.45, { worldW: 820 });
          if (i % 3 === 1) put(i, pick(rng, SCENERY.rockWalls), -out * (1.45 + rng() * 0.2));
          if (i % 4 === 2) put(i, tree(), out * (2.2 + rng() * 1.2));
          if (Math.abs(c) >= 5 && i % 16 === 8) put(i, SCENERY.mirror, -out * 1.3, { worldW: 700 });   // espelho no grampo
        } else {
          if (i % 3 === 0) put(i, tree(), -(1.5 + rng() * 1.6));
          if (i % 3 === 1) put(i, tree(), 1.5 + rng() * 1.6);
          if (i % 4 === 2 && Math.abs(c) > 0.8) put(i, SCENERY.jRail, out * 1.22);
          if (i % 2 === 1 && Math.abs(c) <= 0.8) { put(i, SCENERY.post, -1.2, { worldW: 160 }); put(i, SCENERY.post, 1.2, { worldW: 160 }); }
        }
        if (i % 30 === 15) { put(i, SCENERY.sodiumL, -1.3); }
        if (i % 30 === 0) { put(i, SCENERY.sodiumR, 1.3); }
        if (i % 47 === 20) put(i, SCENERY.stoneLantern, rng() < 0.5 ? -1.45 : 1.45);
        if (i % 170 === 90 && !hard) {                           // parada na serra: casa de chá, máquina e bandeiras
          put(i, SCENERY.teahouse, 2.0); put(i + 2, SCENERY.vending, 1.55);
          put(i - 2, SCENERY.nobori, 1.5, { worldW: 520 }); put(i + 5, SCENERY.nobori, 1.5, { worldW: 520 });
        }
        if (i % 260 === 130 && !hard) { put(i, SCENERY.torii, -2.3); put(i + 3, SCENERY.nobori, -1.6, { worldW: 520 }); }
        if (i % 120 === 60) put(i, SCENERY.speed40, hard ? -out * 1.4 : 1.4);
        if (i % 340 === 170) put(i, SCENERY.harunaBoard, -1.55);
        if (i % 340 === 40) put(i, SCENERY.downBoard, 1.55);
      }
    },    sp(segs, rng, put) {
      for (let i = 10; i < segs.length; i++) {
        if (i % 16 === 0) { put(i, SCENERY.lampL, -1.25); put(i, SCENERY.lampR, 1.25); }
        if (i % 8 === 3 && rng() < 0.9) put(i, pick(rng, SCENERY.spBuildings), -(1.7 + rng() * 0.6));
        if (i % 8 === 7 && rng() < 0.9) put(i, pick(rng, SCENERY.spBuildings), 1.7 + rng() * 0.6);
        if (i % 90 === 45) put(i, SCENERY.chimney, rng() < 0.5 ? -(2.7 + rng() * 0.5) : 2.7 + rng() * 0.5);
        if (i % 300 === 150) put(i, SCENERY.marginalBoard, 1.4);
        if (i % 300 === 60) put(i, SCENERY.sampaBoard, -1.4);
      }
    },
    /** Avenida Paulista na noite da Parada: prédios altos iluminados dos dois lados, o museu
     *  de pilares vermelhos, postes coloridos, trios elétricos e a torcida (sem exagero) */
    pride(segs, rng, put) {
      const N = segs.length, masp = 75;                       // na reta do começo (plana), para aparecer bem
      for (let i = 10; i < N; i++) {
        if (i % 5 === 0) { put(i, SCENERY.barrier, -1.3, { worldW: 1400 }); put(i, SCENERY.barrier, 1.3, { worldW: 1400 }); }   // cavaletes de contenção (discretos)
        if (i % 16 === 5 && (i < masp - 30 || i > masp + 4)) put(i, null, -(1.6 + rng() * 0.2), { frames: pick(rng, SCENERY.crowds), collide: false });
        if (i % 16 === 13) put(i, null, 1.6 + rng() * 0.2, { frames: pick(rng, SCENERY.crowds), collide: false });
        if (i % 20 === 0) put(i, null, -1.45, { frames: (i / 20) % 2 ? SCENERY.transFlag : SCENERY.rainbowFlag, collide: false });
        if (i % 20 === 10) put(i, null, 1.45, { frames: (i / 20 | 0) % 2 ? SCENERY.rainbowFlag : SCENERY.transFlag, collide: false });
        if (i % 18 === 9) { put(i, SCENERY.neonLampL, -1.38); put(i, SCENERY.neonLampR, 1.38); }
        {
          if (i % 7 === 3 && (i < masp - 45 || i > masp + 6)) put(i, pick(rng, SCENERY.nightTowers), -(2.3 + rng() * 0.5));
          if (i % 7 === 6) put(i, pick(rng, SCENERY.nightTowers), 2.3 + rng() * 0.5);
        }
        if (i === masp) put(i, SCENERY.masp, -2.25);
        if (i % 240 === 120) put(i, SCENERY.rainbowArch, 0, { worldW: ROAD_W * 2.7, collide: false, anchor: -0.5 });
        if (i % 150 === 40) put(i, SCENERY.trio, rng() < 0.5 ? -2.05 : 2.05);
        if (i % 110 === 70) put(i, pick(rng, SCENERY.neon), rng() < 0.5 ? -1.9 : 1.9);
      }
    },    savanna(segs, rng, put) {
      for (let i = 10; i < segs.length; i++) {
        if (i % 7 === 0 && rng() < 0.8) put(i, pick(rng, SCENERY.acacias), -(1.6 + rng() * 1.2));
        if (i % 7 === 4 && rng() < 0.8) put(i, pick(rng, SCENERY.acacias), 1.6 + rng() * 1.2);
        if (i % 5 === 2) put(i, SCENERY.tallGrass, rng() < 0.5 ? -(1.3 + rng() * 0.4) : 1.3 + rng() * 0.4, { collide: false });
        if (i % 60 === 30) put(i, SCENERY.baobab, rng() < 0.5 ? -(2.3 + rng() * 0.5) : 2.3 + rng() * 0.5);
        if (i % 23 === 5) put(i, SCENERY.termite, rng() < 0.5 ? -(1.6 + rng() * 0.6) : 1.6 + rng() * 0.6);
        if (i % 110 === 55) { const s = rng() < 0.5 ? -1 : 1; put(i, SCENERY.hut, s * 2.5); put(i + 3, SCENERY.hut, s * 3.1); }
        if (i % 150 === 75) put(i, SCENERY.giraffeDecor, rng() < 0.5 ? -3.2 : 3.2, { worldW: ANIMALS.giraffe.worldW });
        if (i % 400 === 200) put(i, SCENERY.ruralBoard, 1.5);
        if (i % 400 === 100) put(i, SCENERY.angolaBoard, -1.5);
      }
    },
  });

  /* ================= Construção: túneis, rampa e travessias ================= */
  const TUN = {
    light: { road: '#46464e', grass: '#26262c', rumble: '#d8a820', lane: '#d8d8d8' },
    dark: { road: '#424248', grass: '#222228', rumble: '#3a3a40', lane: null },
  };
  const WATER = [                                             // Tietê: água poluída
    { road: '#4a5a44', grass: '#4a5a44', rumble: '#3a4834', lane: null },
    { road: '#46563f', grass: '#46563f', rumble: '#3a4834', lane: null },
  ];
  const CLEAN = [                                             // outros rios e lagos: água limpa
    { road: '#2f6fb8', grass: '#2f6fb8', rumble: '#245a98', lane: null },
    { road: '#2c68ae', grass: '#2c68ae', rumble: '#245a98', lane: null },
  ];
  const CEMENT = [                                            // canteiro do Alek: poço de cimento fresco
    { road: '#9a9a94', grass: '#9a9a94', rumble: '#86867e', lane: null },
    { road: '#92928c', grass: '#92928c', rumble: '#86867e', lane: null },
  ];
  const LIME = [                                              // poço de cal
    { road: '#e8e8dc', grass: '#e8e8dc', rumble: '#d0d0c4', lane: null },
    { road: '#e0e0d4', grass: '#e0e0d4', rumble: '#d0d0c4', lane: null },
  ];
  const poolOf = (r) => (r === 'RIO TIETE' ? WATER : r === 'CIMENTO' ? CEMENT : r === 'POCO DE CAL' ? LIME : CLEAN);
  const BOARDS = {};
  const jumpBoard = (name) => BOARDS[name] || (BOARDS[name] = Sprites.billboard('PULE O', name, '#ffd23a', '#111111', '#d62828'));
  /** Índice do segmento de cada travessia de animais (fora de áreas especiais) */
  function zoneIndex(f, segs) {
    let i = Math.floor(f * segs.length);
    while (segs[i % segs.length].special || segs[i % segs.length].tunnel) i += 5;
    return i % segs.length;
  }

  function postBuild(def, segs, put, rng, theme) {
    const N = segs.length;
    for (const s of segs) {
      const alt = Math.floor(s.index / RUMBLE_LEN) % 2;
      if (s.tunnel) { s.sprites = []; s.color = alt ? TUN.dark : TUN.light; }
      if (s.ramp) {
        s.sprites = [];
        const base = alt ? theme.dark : theme.light;
        s.color = Object.assign({}, base, s.rampK % 2 ? { road: '#1e1e1e', rumble: '#1e1e1e' } : { road: '#f0c020', rumble: '#f0c020' }, { lane: null });
        put(s.index, SCENERY.guardrail, -1.2); put(s.index, SCENERY.guardrail, 1.2);
      }
      if (s.gap) { s.sprites = []; s.color = poolOf(s.river)[s.gapK % 2]; }
      if (s.rampK === 0) {
        put(s.index - 14, jumpBoard(s.river), -1.45);
        put(s.index - 8, SCENERY.turboSign, 1.3, { collide: false });
      }
    }
    // Travessias de animais (savana): arbustos com comida dos dois lados e placa de aviso
    for (const f of def.crossings || []) {
      const i = zoneIndex(f, segs);
      for (let k = -2; k < 9; k++) segs[(i + k) % N].sprites = segs[(i + k) % N].sprites.filter((s) => Math.abs(s.offset) > 2.8);
      put(i - 16, SCENERY.animalSign, rng() < 0.5 ? -1.3 : 1.3, { collide: false });
      put(i + 1, SCENERY.foodBush, -2.0, { collide: false }); put(i + 5, SCENERY.foodBush, 2.1, { collide: false });
      put(i + 3, SCENERY.foodBush, 2.6, { collide: false }); put(i + 6, SCENERY.foodBush, -2.5, { collide: false });
    }
  }

  /* ================= Corrida: bichos atravessando ================= */
  function setupRace() {
    setupLife();
    game.crossers = []; game.air = null; game.jumpLock = false; game.fall = null; game.blink = 0; game.fireStrands = []; game.camBack = 0;
    const def = game.track.def, segs = game.track.segments;
    const rng = mulberry32(def.seed * 7 + 1);
    const kinds = def.theme === 'touge' ? ['deer', 'deer', 'tanuki'] : ['zebra', 'zebra', 'gazelle', 'warthog', 'elephant', 'giraffe'];
    for (const f of def.crossings || []) {
      const i = zoneIndex(f, segs);
      const kind = pick(rng, kinds);
      const herd = kind === 'elephant' ? 2 : 3;
      for (let k = 0; k < herd; k++) {
        const side = (k % 2 ? -1 : 1) * (rng() < 0.5 ? 1 : -1);
        game.crossers.push({
          kind, z: (i + 1 + k * 2) * SEG_LEN + 60, x: side * (1.2 + rng() * 1.6), dir: -side,
          speed: (kind === 'elephant' ? 0.22 : kind === 'warthog' ? 0.5 : 0.36) + rng() * 0.12,
          wait: rng() * 2, flee: 0, hitCd: 0, ph: rng() * 2,
        });
      }
    }
  }

  function overlapAnimal(cr, z, x) {
    const L = game.track.length, a = ANIMALS[cr.kind];
    return Math.abs(wrapDelta(cr.z - z, L)) < 260 && U.overlap(x, PLAYER_W, cr.x, (a.worldW / ROAD_W) * 0.9);
  }

  function updateCrossers(dt) {
    if (!game.crossers || !game.crossers.length) return;
    const pz = (game.position + PLAYER_Z) % game.track.length;
    for (const cr of game.crossers) {
      if (cr.hitCd > 0) cr.hitCd -= dt;
      if (cr.wait > 0) cr.wait -= dt;                              // parado comendo no arbusto
      else {
        const sp = cr.speed * (cr.flee > 0 ? 3.2 : 1);
        if (cr.flee > 0) cr.flee -= dt;
        cr.x += cr.dir * sp * dt;
        if (Math.abs(cr.x) > 2.6 && Math.sign(cr.x) === cr.dir) { // chegou na comida: come e depois volta
          cr.x = cr.dir * 2.6; cr.dir = -cr.dir; cr.wait = 1.5 + Math.random() * 3.5; cr.flee = 0;
        }
      }
      if (cr.hitCd > 0) continue;
      const a = ANIMALS[cr.kind];
      // jogador
      if (game.state === 'race' && !game.air && overlapAnimal(cr, pz, game.playerX)) {
        cr.hitCd = 1.5; cr.flee = 1.2; cr.dir = cr.x >= game.playerX ? 1 : -1; cr.wait = 0;
        if (game.shield > 0) { AudioFX.shieldBlock(); popup('ESCUDO! ' + a.name.split(' ')[1] + ' FUGIU', '#7CFC9A'); }
        else {
          game.speed *= a.hit; game.spin = a.spin || 0.5; game.shake = 0.35; game.nitro.active = 0;
          AudioFX.crash(); HudFX.hit(null, a.name.replace(/^O /, 'NO ').replace(/^A /, 'NA '), 'BATEU!');
          spawnSparks(W / 2, H - 40, 12);
        }
        continue;
      }
      // bots
      for (const c of racers()) {
        if (c.shield > 0 || !overlapAnimal(cr, c.z, c.x)) continue;
        c.speed *= Math.max(0.35, a.hit); c.spin = 0.6;
        cr.hitCd = 1.5; cr.flee = 1.2; cr.dir = cr.x >= c.x ? 1 : -1; cr.wait = 0;
        break;
      }
    }
  }

  /* ================= Rampa do Tietê ================= */
  const GRAV = 5000;
  function roadYAt(pos) {
    const seg = findSegment(pos), pct = U.percentRemaining(pos, SEG_LEN);
    return { seg, y: U.interpolate(seg.p1.world.y, seg.p2.world.y, pct) };
  }
  /** Caiu na água: o carro afunda, depois volta para a margem de lá piscando */
  const SINK_TIME = 1.2, BLINK_TIME = 2.2;
  function splash(seg) {
    const name = seg.river || 'RIO';
    game.fall = { t: 0, river: name };
    if (typeof Achievements !== 'undefined') Achievements.event('river');
    game.air = null; game.speed = 0; game.shake = 0.5; game.flash = 0.15;
    game.nitro.active = 0; game.itemBoost = 0; game.padBoost = 0;
    AudioFX.splash();
    popup('CAIU NO ' + name + '!' + (name === 'RIO TIETE' ? ' QUE NOJO!' : ''), '#7ab8ff');
    const cols = name === 'RIO TIETE' ? ['#6a7a5a', '#8a9a6a', '#c8c8a8', '#4a5a44'] : ['#bfe6ff', '#ffffff', '#4a8ad0', '#2f6fb8'];
    for (let k = 0; k < 36; k++) game.particles.push({ x: W / 2 + (Math.random() - 0.5) * 90, y: H - 24, vx: (Math.random() - 0.5) * 130, vy: -70 - Math.random() * 130, g: 260, life: 0.9, size: 3, color: pick(Math.random, cols) });
  }
  function respawn() {
    const segs = game.track.segments, N = segs.length;
    let i = findSegment(game.position + PLAYER_Z).index;
    while (segs[i % N].gap) i++;
    game.position = U.increase(segs[(i + 1) % N].p1.world.z, -PLAYER_Z + 20, game.track.length);
    game.speed = MAX_SPEED * 0.15; game.playerX = 0; game.fall = null; game.blink = BLINK_TIME;
    popup('DE VOLTA PARA A PISTA!', '#3fd16b');
  }
  /** Chamado logo depois de o carro andar: decola, voa e pousa (ou cai no rio) */
  function jumpUpdate(dt) {
    if (game.blink > 0) game.blink -= dt;
    if (game.fall) {                                    // afundando: parado, sem controle
      game.fall.t += dt; game.speed = 0;
      if (Math.random() < 0.3) game.particles.push({ x: W / 2 + (Math.random() - 0.5) * 50, y: H - 20, vx: 0, vy: -30 - Math.random() * 20, life: 0.5, size: 2, color: '#d8f0ff' }); // bolhas
      if (game.fall.t >= SINK_TIME) respawn();
      return;
    }
    const { seg, y } = roadYAt(game.position + PLAYER_Z);
    if (!game.air) {
      if (seg.rampEnd && !game.jumpLock) {
        game.jumpLock = true;
        // fora da corrida (menu / depois da chegada) o piloto automático sempre consegue pular
        const v = game.state === 'race' ? game.speed : Math.max(game.speed, MAX_SPEED * 0.55);
        game.air = { y, vy: 0.2 * v + 150, v };
        AudioFX.pad();
        const river = segsAfter(seg).river || 'RIO';
        if (game.state === 'race') popup(game.speed > MAX_SPEED * 0.45 ? 'VOANDO SOBRE O ' + river + '!' : 'DEVAGAR DEMAIS!', '#ffd23a');
      } else if (seg.gap && game.state !== 'menu') splash(seg);
      if (!seg.ramp && !seg.rampEnd) game.jumpLock = false;
      return;
    }
    game.air.vy -= GRAV * dt;
    game.air.y += game.air.vy * dt;
    game.speed = game.air.v;                             // no ar não acelera nem freia
    if (game.air.vy < 0 && game.air.y <= y) {
      game.air = null;
      if (seg.gap && game.state !== 'menu') splash(seg);
      else { game.shake = 0.3; AudioFX.bump(); spawnSparks(W / 2, H - 8, 16); }
    }
  }
  const segsAfter = (seg) => game.track.segments[(seg.index + 1) % game.track.segments.length];  /** Altura extra dos bots sobre o rio (eles sempre conseguem pular) */
  function botAir(seg, c) {
    if (!seg.gap) return 0;
    const p = (seg.gapK + U.percentRemaining(c.z, SEG_LEN)) / seg.gapN;
    return 650 * Math.sin(Math.PI * p);
  }

  /* ================= Túnel: paredes, teto, luzes e boca ================= */
  const TUNNEL_H = 2400;
  function tunnelUpdate(dt) {
    const seg = findSegment(game.position + PLAYER_Z);
    if (!seg.tunnel || game.crashCooldown > 0) return;
    if (Math.abs(game.playerX) > 1.12) {                     // raspou na parede do túnel
      game.playerX = Math.sign(game.playerX) * 1.05;
      if (game.speed > MAX_SPEED * 0.2) { AudioFX.bump(); game.shake = 0.2; spawnSparks(W / 2 + Math.sign(game.playerX) * 34, H - 26, 14); }
      game.speed *= 0.82; game.crashCooldown = 0.3;
    }
  }
  /* Cada fase tem o seu túnel:
   *  sp      - túnel urbano de concreto, pichado, luz amarela de sódio
   *  pride   - passagem subterrânea da avenida, azulejo escuro com fitas de neon rosa e azul
   *  highway - túnel da serra cavado na rocha, paredes ásperas, boca em arco de pedra
   *  savanna - túnel na rocha vermelha, luz quente
   *  touge   - túnel japonês de montanha: azulejos claros, luz laranja, boca de concreto no morro de cedros
   *  outros  - concreto cinza padrão */
  const TSTYLE = {
    sp:      { wall: ['#5c5c60', '#545458'], ceil: ['#2e2e32', '#36363a'], base: ['#d8a820', '#1e1e1e'], lamp: '#ffcf6a', side: '#ffb347', portal: 'concrete', rock: '#6e6a64', frame: '#8a8a8e', deco: 'graffiti' },
    pride:   { wall: ['#2a2440', '#262038'], ceil: ['#16121e', '#1c1828'], base: ['#3a3456', '#2a2440'], lamp: '#ffffff', side: '#ff4ad0', portal: 'concrete', rock: '#2a2440', frame: '#3a3456', deco: 'neon' },
    highway: { wall: ['#5e564c', '#544c44'], ceil: ['#2e2a26', '#36302a'], base: ['#d8a820', '#1e1e1e'], lamp: '#fff2b0', side: '#ffb347', portal: 'rock', rock: '#6a6258', frame: '#9a9286', deco: 'rough' },
    savanna: { wall: ['#8a4e30', '#7e462a'], ceil: ['#3e2418', '#462a1c'], base: ['#c89a5a', '#5a3a22'], lamp: '#ffcf6a', side: '#ff9a3a', portal: 'rock', rock: '#a8603a', frame: '#c88a5a', deco: 'rough' },
    touge:   { wall: ['#9a9a90', '#929288'], ceil: ['#3a3a40', '#424248'], base: ['#2a2a30', '#e8e8e8'], lamp: '#ffb347', side: '#3aff8a', portal: 'touge', rock: '#1e3a24', frame: '#a8a8a0', deco: 'tiles' },
    obra:    { wall: ['#8a8a86', '#80807c'], ceil: ['#4a4a48', '#525250'], base: ['#ffd23a', '#1a1a1a'], lamp: '#ffcf6a', side: '#ff7a1a', portal: 'concrete', rock: '#8a7a5a', frame: '#b8b8b0', deco: 'rough' },
    default: { wall: ['#55505e', '#4a4652'], ceil: ['#34323e', '#2c2a34'], base: ['#d8a820', '#1e1e1e'], lamp: '#fff2b0', side: '#ffb347', portal: 'concrete', rock: '#6a6a72', frame: '#9a9aa2', deco: null },
  };
  const tStyle = () => TSTYLE[themeKey()] || TSTYLE.default;

  function drawTunnelSeg(seg) {
    const st = tStyle();
    const p1 = seg.p1.screen, p2 = seg.p2.screen;
    const w1 = p1.w * 1.25, w2 = p2.w * 1.25;
    const c1 = p1.y - p1.scale * TUNNEL_H * H / 2, c2 = p2.y - p2.scale * TUNNEL_H * H / 2;
    const alt = Math.floor(seg.index / RUMBLE_LEN) % 2;
    // ponto na parede: lado (-1/+1), f = 0 (perto) .. 1 (longe), v = 0 (chão) .. 1 (teto)
    const wp = (side, f, v) => {
      const x = U.interpolate(p1.x + side * w1, p2.x + side * w2, f);
      const yb = U.interpolate(p1.y, p2.y, f), yt = U.interpolate(c1, c2, f);
      return [x, yb + (yt - yb) * v];
    };
    // pedaço sólido: preenche e contorna com a mesma cor, para não sobrar fresta entre um
    // pedaço e outro (a borda suavizada deixava o fundo aparecer e o túnel parecia transparente)
    const solid = (pts, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath(); ctx.fill();
      if (color[0] === '#') { ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke(); ctx.lineWidth = 1; }
    };
    const band = (side, v0, v1, color, f0 = 0, f1 = 1) => solid([wp(side, f0, v0), wp(side, f0, v1), wp(side, f1, v1), wp(side, f1, v0)], color);
    let wallC = st.wall[alt];
    if (st.deco === 'rough') wallC = [st.wall[0], st.wall[1], Sprites.shade(st.wall[0], -0.12)][seg.index % 3];   // rocha irregular
    for (const s of [-1, 1]) band(s, 0, 1, wallC);
    solid([[p1.x - w1, c1], [p1.x + w1, c1], [p2.x + w2, c2], [p2.x - w2, c2]], st.ceil[alt]);
    // detalhes das paredes
    if (st.deco === 'rough' && seg.index % 4 === 1) for (const s of [-1, 1]) band(s, 0.3 + (seg.index % 3) * 0.12, 0.42 + (seg.index % 3) * 0.12, Sprites.shade(st.wall[0], -0.25), 0.2, 0.7);
    if (st.deco === 'tiles') for (const s of [-1, 1]) {
      band(s, 0.32, 0.34, '#7a7a72'); band(s, 0.62, 0.64, '#7a7a72');
      if (seg.index % 2 === 0) band(s, 0, 0.62, '#868680', 0, 0.06);
    }
    if (st.deco === 'graffiti' && seg.index % 9 < 3) {
      const cols = ['#d62828', '#1f5fd6', '#2e9e4f', '#111111', '#f2d230'];
      for (const s of [-1, 1]) { const c = cols[(seg.index + (s > 0 ? 2 : 0)) % cols.length]; band(s, 0.12, 0.3, c, 0.1, 0.5); band(s, 0.22, 0.38, Sprites.shade(c, 0.3), 0.4, 0.9); }
    }
    if (st.deco === 'neon') {                                  // fitas de neon contínuas nas paredes
      band(-1, 0.56, 0.6, '#ff4ad0'); band(1, 0.56, 0.6, '#3ab0ff');
      band(-1, 0.54, 0.62, 'rgba(255,74,208,0.25)'); band(1, 0.54, 0.62, 'rgba(58,176,255,0.25)');
    }
    // faixa na base das paredes
    const bc = st.base[seg.index % 2];
    for (const s of [-1, 1]) band(s, 0, 0.06, bc);
    if (seg.index % 4 === 0) {                               // luminárias no teto
      const lw = p1.w * 0.22, lh = Math.max(1, (p1.y - c1) * 0.025);
      ctx.fillStyle = st.lamp; ctx.fillRect(Math.round(p1.x - lw / 2), Math.round(c1), Math.round(lw), Math.round(lh));
    }
    if (seg.index % 4 === 2) {                               // luzes nas paredes (no Japão: placas verdes de emergência)
      const s = Math.max(1, p1.w * 0.05), y = Math.round(p1.y - (p1.y - c1) * 0.55);
      ctx.fillStyle = st.side;
      ctx.fillRect(Math.round(p1.x - w1), y, Math.round(s), Math.round(s * 0.6));
      ctx.fillRect(Math.round(p1.x + w1 - s), y, Math.round(s), Math.round(s * 0.6));
    }
    if (seg.tunnelStart) drawPortal(seg, w1, c1, st);
  }

  /** Boca do túnel de acordo com a fase */
  function drawPortal(seg, ww, c, st) {
    const p = seg.p1.screen;
    const k = p.scale * W / 2, fw = ROAD_W * 4.2 * k, hm = p.scale * TUNNEL_H * 2.2 * H / 2;
    const hole = () => { ctx.moveTo(p.x - ww, p.y); ctx.lineTo(p.x - ww, c); ctx.lineTo(p.x + ww, c); ctx.lineTo(p.x + ww, p.y); ctx.closePath(); };
    const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const fr = Math.max(1, ww * 0.08), oh = p.y - c;

    if (st.portal === 'rock' || st.portal === 'touge') {
      // morro: contorno irregular
      const pts = [[-1.9, 0], [-1.55, 0.35], [-1.25, 0.5], [-0.95, 0.78], [-0.6, 0.86], [-0.25, 1], [0.15, 0.94], [0.5, 0.98], [0.85, 0.8], [1.2, 0.6], [1.55, 0.3], [1.9, 0]];
      ctx.fillStyle = st.rock; ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p.x + a * fw, p.y - b * hm));
      ctx.closePath(); hole(); ctx.fill('evenodd');
      if (st.portal === 'touge') {
        // cedros em cima do morro e uma face de concreto em volta da entrada, com placa
        ctx.fillStyle = '#14281a';
        for (let i = -4; i <= 4; i++) {
          const x = p.x + i * fw * 0.32, top = p.y - hm * (0.82 + ((i * 37) % 5) * 0.04) - hm * 0.25;
          ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - fw * 0.1, top + hm * 0.3); ctx.lineTo(x + fw * 0.1, top + hm * 0.3); ctx.closePath(); ctx.fill();
        }
        rect(p.x - ww - fr * 3, c - oh * 0.35, ww * 2 + fr * 6, oh * 0.35, '#a8a8a0');
        rect(p.x - ww - fr * 3, c - oh * 0.35, ww * 2 + fr * 6, fr * 0.6, '#c8c8c0');
        rect(p.x - ww * 0.35, c - oh * 0.28, ww * 0.7, oh * 0.18, '#1e4a8a');                 // placa azul com o nome
        rect(p.x - ww * 0.3, c - oh * 0.22, ww * 0.6, Math.max(1, oh * 0.03), '#ffffff');
      } else {
        // arco de pedra: cantos de cima preenchidos (entrada arredondada) e blocos em volta
        const rr = Math.min(ww * 0.45, oh * 0.4);
        ctx.fillStyle = st.rock;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(p.x + s * ww, c); ctx.lineTo(p.x + s * ww, c + rr); ctx.quadraticCurveTo(p.x + s * ww, c, p.x + s * (ww - rr), c); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = st.frame; ctx.lineWidth = Math.max(1, fr);
        ctx.beginPath(); ctx.moveTo(p.x - ww, p.y); ctx.lineTo(p.x - ww, c + rr); ctx.quadraticCurveTo(p.x - ww, c, p.x - ww + rr, c);
        ctx.lineTo(p.x + ww - rr, c); ctx.quadraticCurveTo(p.x + ww, c, p.x + ww, c + rr); ctx.lineTo(p.x + ww, p.y); ctx.stroke();
        ctx.lineWidth = 1;
        rect(p.x - fw * 0.5, p.y - hm * 0.9, fw, Math.max(1, hm * 0.05), Sprites.shade(st.rock, 0.25));   // vegetação / topo
      }
      return;
    }
    // concreto (cidade, São Paulo, Avenida Paulista)
    ctx.fillStyle = st.rock; ctx.beginPath();
    ctx.rect(p.x - fw, p.y - hm * 0.75, fw * 2, hm * 0.75); hole(); ctx.fill('evenodd');
    rect(p.x - fw, p.y - hm * 0.75, fw * 2, Math.max(1, hm * 0.04), Sprites.shade(st.rock, 0.25));
    rect(p.x - ww - fr, c - fr, fr, oh + fr, st.frame); rect(p.x + ww, c - fr, fr, oh + fr, st.frame); rect(p.x - ww - fr, c - fr, ww * 2 + fr * 2, fr, st.frame);
    if (st.deco === 'graffiti') {                              // pichação e faixa zebrada em cima
      for (let i = 0; i < 10; i++) rect(p.x - ww - fr + (ww * 2 + fr * 2) * i / 10, c - fr * 2.2, (ww * 2 + fr * 2) / 20, fr, i % 2 ? '#1e1e1e' : '#d8a820');
      const cols = ['#d62828', '#111111', '#1f5fd6'];
      const side0 = ww + fr * 2, room = fw - side0;                // pichação só na parede, dos lados da entrada (nunca no buraco)
      if (room > 2) for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3, w = room * 0.22; const x = s < 0 ? p.x - side0 - room * (0.12 + k * 0.28) - w : p.x + side0 + room * (0.12 + k * 0.28); rect(x, p.y - hm * (0.16 + k * 0.1), w, Math.max(1, hm * 0.05), cols[(i + k) % 3]); }
    }
    if (st.deco === 'neon') {                                  // contorno da entrada com luz de arco-íris
      const cols = RAINBOW, n = cols.length, bw = (ww * 2 + fr * 2) / n;
      for (let i = 0; i < n; i++) rect(p.x - ww - fr + i * bw, c - fr * 2, bw + 1, fr, cols[i]);
      rect(p.x - ww - fr * 2, c - fr * 2, fr, oh + fr * 2, '#ff4ad0'); rect(p.x + ww + fr, c - fr * 2, fr, oh + fr * 2, '#3ab0ff');
    }
  }
  /* ================= NITRO: pneus pegando fogo e rastro de fogo na pista ================= */
  const FIRE_CACHE = {};
  const DEFAULT_FIRE = { id: 'normal', pal: ['#fff6b0', '#ffb347', '#ff5a1f', '#d62828'] };
  /** Chama em pixel art (3 quadros que tremulam), na cor escolhida (ou arco-íris) */
  function fireSprites(fire = DEFAULT_FIRE) {
    if (FIRE_CACHE[fire.id]) return FIRE_CACHE[fire.id];
    const [c0, c1, c2, c3] = fire.pal;
    return (FIRE_CACHE[fire.id] = [0, 1, 2].map((f) => paint(12, 18, (p) => {
      for (let y = 0; y < 18; y++) {
        const t = y / 17;                                     // 0 = ponta, 1 = base
        const half = (0.5 + 4.6 * Math.sin(t * Math.PI * 0.85)) * (t < 0.35 ? 0.25 + t * 2.1 : 1);
        const wob = Math.sin(y * 0.9 + f * 2.1) * 1.4 * (1 - t);
        for (let x = 0; x < 12; x++) {
          const dx = Math.abs(x + 0.5 - 6 - wob);
          if (dx > half) continue;
          let c = c2;
          if (dx < half * 0.4 && t > 0.45) c = c0;
          else if (dx < half * 0.72 && t > 0.25) c = c1;
          else if (t < 0.22) c = c3;
          if (fire.rainbow && c !== c0) c = RAINBOW[Math.min(5, Math.floor((1 - t) * 6 + f) % 6)];   // faixas do arco-íris
          p.set(x, y, c);
        }
      }
      if (f === 1) { p.set(2, 3, c1); p.set(9, 6, c2); }                  // fagulhas
      if (f === 2) { p.set(9, 2, c1); p.set(1, 7, c2); }
    }, '#1a0a08')));
  }
  const WHEEL = () => 0.34 * PLAYER_WORLD_W / ROAD_W;        // distância da roda traseira ao centro (unid. de pista)
  const TRAIL_LIFE = 1.1, TRAIL_STEP = 45;

  /* Rastro de fogo: cada roda deixa uma "linha" de pontos no asfalto (como uma trilha de
   * gasolina pegando fogo). Desenhado como um filete fino e brilhante com chaminhas pequenas. */
  function fireUpdate(dt) {
    if (!game.fireStrands) game.fireStrands = [];
    const L = game.track.length;
    const drop = (who, z, x) => {
      if (!who._strands) { const pal = who === game.nitro ? (window.playerFire || DEFAULT_FIRE) : DEFAULT_FIRE; who._strands = [{ pts: [], fire: pal }, { pts: [], fire: pal }]; game.fireStrands.push(...who._strands); }
      if (who._fz !== undefined && Math.abs(wrapDelta(z - who._fz, L)) < TRAIL_STEP) return;
      who._fz = z;
      [-1, 1].forEach((s, k) => who._strands[k].pts.push({ z: U.increase(z, -30, L), x: x + s * WHEEL(), life: TRAIL_LIFE, ph: Math.random() * 6 }));
    };
    const stop = (who) => { who._strands = null; who._fz = undefined; };
    if (game.nitro && (game.nitro.active > 0 || game.itemBoost > 0) && game.state === 'race') drop(game.nitro, (game.position + PLAYER_Z) % L, game.playerX);   // nitro ou TURBO de item
    else if (game.nitro) stop(game.nitro);
    for (const c of racers()) { if (c.nitroActive > 0) drop(c, c.z, c.x); else if (c._strands) stop(c); }
    for (const st of game.fireStrands) { for (const p of st.pts) p.life -= dt; st.pts = st.pts.filter((p) => p.life > 0); }
    game.fireStrands = game.fireStrands.filter((st) => st.pts.length || (game.nitro && game.nitro._strands && game.nitro._strands.includes(st)) || racers().some((c) => c._strands && c._strands.includes(st)));
  }

  /** Desenha os filetes de fogo deitados no asfalto (antes dos carros e do cenário) */
  function drawFireTrails(baseIndex) {
    const strands = game.fireStrands;
    if (!strands || !strands.length) return;
    const segs = game.track.segments, N = segs.length, t = performance.now() / 1000;
    const proj = (p) => {
      const seg = segs[Math.floor(p.z / SEG_LEN) % N];
      const n = (seg.index - baseIndex + N) % N;
      if (n < 1 || n >= DRAW_DIST - 1 || seg.p1.camera.z <= CAM_DEPTH * 1.3) return null;
      if (seg.clip < H && seg.p1.screen.y > seg.clip + 1) return null;          // atrás de um morro
      const f = U.percentRemaining(p.z, SEG_LEN);
      const xy = segPoint(seg.p1.screen, seg.p2.screen, p.x, f);
      return { x: xy[0], y: xy[1], w: U.interpolate(seg.p1.screen.w, seg.p2.screen.w, f) };
    };
    /* Rastro de fogo em 3 camadas:
     *  1) brilho largo e suave no asfalto (o chão "esquenta")
     *  2) brasa: filete fino e quente ligando os pontos
     *  3) chamas de verdade (o mesmo desenho do fogo dos pneus) ao longo do rastro, maiores
     *     perto do carro e diminuindo até apagar, com fagulhas subindo */
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const st of strands) {
      const fire = st.fire || DEFAULT_FIRE, fr = fireSprites(fire);
      const q = st.pts.map((p) => ({ p, q: proj(p) }));
      const col = (i) => (fire.rainbow ? RAINBOW[Math.floor(i / 2 + t * 8) % 6] : fire.pal[2]);
      for (let i = 1; i < q.length; i++) {                   // 1) brilho no chão  2) brasa
        const a = q[i - 1], b = q[i];
        if (!a.q || !b.q) continue;
        const k = Math.min(1, b.p.life / TRAIL_LIFE * 1.3), lw = Math.min(3, Math.max(1, b.q.w * 0.016));
        ctx.globalAlpha = 0.22 * k; ctx.strokeStyle = col(i); ctx.lineWidth = lw * 5;
        ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(b.q.x, b.q.y); ctx.stroke();
        ctx.globalAlpha = 0.8 * k; ctx.strokeStyle = col(i); ctx.lineWidth = lw * 1.6;
        ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(b.q.x, b.q.y); ctx.stroke();
        ctx.globalAlpha = 0.95 * k; ctx.strokeStyle = fire.pal[0]; ctx.lineWidth = Math.max(1, lw * 0.6);
        ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(b.q.x, b.q.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = q.length - 1; i >= 0; i -= 2) {           // 3) chamas, do fundo para a frente
        const o = q[i];
        if (!o.q) continue;
        const k = Math.min(1, o.p.life / TRAIL_LIFE * 1.2);
        const img = fr[Math.floor(t * 14 + o.p.ph * 3) % 3];
        const fw = Math.min(9, o.q.w * 0.075 * (0.45 + 0.55 * k)), fh = fw * 1.5 * (0.75 + 0.25 * Math.sin(t * 18 + o.p.ph * 5));   // tamanho máximo perto da câmera
        if (fw < 1.2) continue;
        ctx.globalAlpha = 0.35 + 0.65 * k;
        ctx.drawImage(img, Math.round(o.q.x - fw / 2), Math.round(o.q.y - fh), Math.round(fw), Math.round(fh));
        if (k > 0.5 && Math.sin(t * 9 + o.p.ph * 7) > 0.92) {   // fagulha subindo
          ctx.fillStyle = fire.pal[1]; ctx.fillRect(Math.round(o.q.x + (o.p.ph - 3) * fw * 0.1), Math.round(o.q.y - fh * (1.1 + (t * 3 + o.p.ph) % 1)), 1, 1);
        }
      }
    }
    ctx.restore();
  }
  /** Câmera se afasta um pouco durante o nitro do jogador, para ver o rastro de fogo */
  const CAM_BACK = 600;
  function camBackUpdate(dt) {
    const target = game.nitro && (game.nitro.active > 0 || game.itemBoost > 0) && game.state === 'race' ? CAM_BACK : 0;
    game.camBack = (game.camBack || 0) + (target - (game.camBack || 0)) * Math.min(1, dt * (target ? 2.5 : 1.8));
    if (game.camBack < 1 && !target) game.camBack = 0;
  }
  /** Fogo saindo das duas rodas traseiras de um carro (x, y = canto do sprite, s = escala) */
  function drawTireFire(x, y, s, fire) {
    const fr = fireSprites(fire), t = performance.now() / 1000;
    for (const wx of [5.5, 33.5]) {
      const img = fr[Math.floor(t * 14 + wx) % 3];
      const k = 0.85 + 0.15 * Math.sin(t * 25 + wx);
      const dw = img.width * s * 0.42, dh = img.height * s * 0.45 * k;
      ctx.drawImage(img, Math.round(x + wx * s - dw / 2), Math.round(y + 24 * s - dh), Math.round(dw), Math.round(dh));
    }
  }

  /* ================= Desenho: integração com o renderizador ================= */
  function worldObjects(N) {
    const map = new Map();
    lifeObjects(map, N);
    const t = performance.now() / 1000;
    for (const cr of game.crossers || []) {
      const a = ANIMALS[cr.kind];
      const moving = cr.wait <= 0;
      const f = moving ? Math.floor(t * (cr.flee > 0 ? 10 : 5) + cr.ph) % 2 : 0;
      const i = Math.floor(cr.z / SEG_LEN) % N;
      if (!map.has(i)) map.set(i, []);
      map.get(i).push({ z: cr.z, x: cr.x, img: (cr.dir > 0 ? a.right : a.left)[f], worldW: a.worldW });
    }
    return map;
  }
  /** Espuma e lixo boiando no rio poluído */
  function drawRiverDetails(seg, p1, p2) {
    const dirty = seg.river === 'RIO TIETE';
    for (let k = 0; k < 3; k++) {
      const h = (seg.index * 37 + k * 53) % 100;
      const x = (h / 100) * 4 - 2;
      quadOnRoad(p1, p2, x, x + 0.12 + (h % 3) * 0.05, 0.2, 0.8, dirty ? (k === 2 && h % 2 ? '#c8b070' : '#d8d8c4') : (k === 2 ? '#8ac4f0' : '#d8f0ff'));
    }
  }
  function cameraBoost() { return game.air ? game.air.y : null; }
  const sinkInfo = () => (game.fall ? Math.min(1, game.fall.t / (SINK_TIME * 0.7)) : 0);
  /** Fundo escuro do túnel quando a câmera está dentro dele */
  function insideFill(baseSeg) {
    if (!baseSeg.tunnel) return;
    ctx.fillStyle = '#222228';
    ctx.fillRect(0, HORIZON, W, H - HORIZON);
  }
  /** Efeitos de tela: poluição, luzes da festa, penumbra do túnel */
  function overlay() {
    const th = game.track.theme, t = performance.now() / 1000;
    const inTunnel = findSegment(game.position + PLAYER_Z).tunnel;
    if (th.smog) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(120,100,70,0.32)'); g.addColorStop(0.5, 'rgba(160,140,100,0.30)'); g.addColorStop(1, 'rgba(110,95,70,0.10)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    if (themeKey() === 'touge' && !inTunnel) {                   // folhas de bordo caindo, levadas pelo vento
      const n = 16;
      for (let k = 0; k < n; k++) {
        const sp = 18 + (k * 37) % 20, x = ((k * 97 + t * (24 + k % 5 * 6) - (game.skyOffset[0] || 0) * 2000) % (W + 20) + W + 20) % (W + 20) - 10;
        const y = ((k * 53 + t * sp) % (H + 20)) - 10, flip = Math.sin(t * 4 + k) > 0;
        ctx.fillStyle = ['#e84a2a', '#ffa040', '#c8281e', '#f07a3a'][k % 4];
        ctx.fillRect(Math.round(x), Math.round(y), flip ? 3 : 2, flip ? 2 : 3);
      }
    }
    if (inTunnel) { ctx.fillStyle = 'rgba(0,0,20,0.16)'; ctx.fillRect(0, 0, W, H); }
  }

  /* ================= VIDA NA PISTA =================
   *  - torcida nas margens que pula e comemora quando você passa (com flashes de fotos)
   *  - passarinhos no acostamento que levantam voo quando o carro chega perto
   *  - objetos na beira da pista que quebram se você passar por cima (caixas, latões,
   *    sacos de lixo, balões que estouram, caixotes de frutas, pneus)
   *  - motoboys costurando o trânsito nas pistas de São Paulo
   *  - confete quando você passa debaixo do arco-íris da Parada */
  const FLAG_SETS = {
    pride: [RAINBOW, TRANS],
    default: [['#2e9e4f', '#f2d230', '#1f5fd6', '#f2d230', '#2e9e4f'], ['#111111', '#ffffff', '#111111', '#ffffff', '#111111', '#ffffff'], ['#d62828', '#d62828', '#ffffff', '#ffffff', '#d62828', '#d62828']],
  };
  const BIRD_COLORS = { urban: '#8a8a94', sp: '#7a7a80', highway: '#7a5a3a', savanna: '#f4f4f4', touge: '#1a1a1e', obra: '#4a4a50', pride: null, rural: '#7a5a3a', circuit: null };
  function bird(f, c) {
    return paint(9, 6, (p) => {
      p.rect(3, 2, 3, 2, c); p.set(6, 2, c); p.set(7, 2, '#e8a020');
      if (f === 0) { p.set(1, 3, c); p.set(2, 3, c); p.set(3, 4, c); p.set(5, 4, c); }       // pousado / bicando
      else if (f === 1) { p.set(2, 0, c); p.set(3, 1, c); p.set(5, 1, c); p.set(6, 0, c); } // asas para cima
      else { p.set(1, 4, c); p.set(2, 4, c); p.set(6, 4, c); p.set(7, 4, c); }              // asas para baixo
    });
  }
  const PROP_DRAW = {
    can: () => paint(12, 16, (p) => { p.rect(1, 3, 10, 13, (x) => (x % 3 === 0 ? '#5a6a5a' : '#7a8a7a')); p.rect(0, 1, 12, 3, '#4a5a4a'); p.rect(4, 0, 4, 1, '#3a4a3a'); }),
    boxes: () => paint(18, 16, (p) => { p.rect(0, 6, 10, 10, '#c89a5a'); p.rect(8, 0, 10, 10, '#d8aa6a'); p.rect(0, 10, 10, 1, '#a8783a'); p.rect(8, 4, 10, 1, '#a8783a'); p.rect(11, 9, 6, 7, '#b88a4a'); }),
    bags: () => paint(16, 12, (p) => { p.ell(5, 7, 5, 4.5, '#1e1e22'); p.ell(11, 8, 5, 4, '#2a2a30'); p.set(5, 2, '#3a3a40'); p.set(11, 3, '#3a3a40'); p.set(4, 5, '#4a4a52'); }),
    balloons: () => paint(16, 30, (p) => {
      [[4, 5, RAINBOW[0]], [11, 4, RAINBOW[2]], [8, 9, RAINBOW[4]], [3, 12, RAINBOW[3]], [12, 11, RAINBOW[5]]].forEach(([x, y, c]) => { p.ell(x, y, 3, 3.6, c); p.set(x - 1, y - 2, '#ffffff'); p.line(x, y + 3, 8, 28, 1, '#dddddd'); });
      p.rect(6, 27, 4, 3, '#555');
    }),
    // tambor de sinalização: corpo redondo (luz da esquerda), 2 faixas refletivas, tampa e base de borracha
    barrel: () => paint(14, 20, (p) => {
      const shadeX = (x, lo, mid, hi, dk) => (x <= 2 ? hi : x <= 4 ? mid : x >= 11 ? dk : x >= 9 ? lo : mid);
      for (let y = 2; y <= 16; y++) {
        const band = (y >= 6 && y <= 8) || (y >= 11 && y <= 13);
        const ring = y === 5 || y === 10 || y === 15;                                 // frisos do tambor
        for (let x = 1; x <= 12; x++) {
          let c = band ? shadeX(x, '#d8dce4', '#f4f6fa', '#ffffff', '#a8b0bc')
                       : shadeX(x, '#e0661a', '#ff7a1a', '#ffa860', '#b04a0c');
          if (ring) c = shadeX(x, '#c05410', '#e86a14', '#ff9a50', '#90380a');
          p.set(x, y, c);
        }
      }
      p.set(3, 7, '#ffffff'); p.set(3, 12, '#ffffff'); p.rect(2, 3, 1, 2, '#ffd0a0');   // brilho
      p.ell(6.5, 2, 5.6, 1.6, (x) => (x <= 3 ? '#ffa860' : '#e86a14'));              // tampa
      p.ell(6.5, 2, 3.4, 0.9, '#8a3008');                                            // abertura da tampa
      p.rect(0, 17, 14, 2, (x) => (x <= 2 ? '#3a3a40' : x >= 11 ? '#0e0e12' : '#1e1e24'));   // base de borracha
      p.rect(1, 19, 12, 1, '#0e0e12');
    }),
    crate: () => paint(18, 14, (p) => { p.rect(0, 5, 18, 9, '#9a6a3a'); p.rect(0, 8, 18, 1, '#6a4a2a'); for (let k = 0; k < 4; k++) p.ell(3 + k * 4, 4, 2.2, 2, k % 2 ? '#2e8a2e' : '#e83a3a'); }),
    tires: () => paint(16, 16, (p) => { for (let k = 0; k < 3; k++) { p.rect(1, 12 - k * 5, 14, 4, '#1a1a1e'); p.rect(5, 13 - k * 5, 6, 2, '#3a3a40'); } }),
  };
  const PROPS_BY_THEME = { urban: ['can', 'boxes'], sp: ['bags', 'can', 'barrel'], pride: ['balloons'], highway: ['barrel'], savanna: ['crate'], touge: ['tires', 'barrel'], obra: ['barrel', 'tires', 'crate'], rural: ['crate'], circuit: ['tires'] };
  const DEBRIS = {
    can: ['#7a8a7a', '#4a5a4a', '#c8c8b8', '#8a6a3a'], boxes: ['#c89a5a', '#d8aa6a', '#a8783a'], bags: ['#1e1e22', '#8a8a6a', '#c8b070', '#4a7a3a'],
    balloons: RAINBOW, barrel: ['#ff7a1a', '#f4f4f4', '#c85a10'], crate: ['#9a6a3a', '#e83a3a', '#2e8a2e', '#f4d8a0'], tires: ['#1a1a1e', '#3a3a40'],
  };
  function moto() {                                            // motoboy visto de trás, com a caixa de entrega
    return paint(16, 24, (p) => {
      p.rect(6, 17, 4, 7, '#111'); p.rect(7, 18, 2, 4, '#3a3a40');
      p.rect(4, 12, 8, 6, '#2a2a30'); p.rect(3, 13, 2, 2, '#ff4040'); p.rect(11, 13, 2, 2, '#ff4040');
      p.rect(3, 3, 10, 8, '#d62828'); p.rect(4, 4, 8, 1, '#ff6a6a'); p.rect(6, 6, 4, 2, '#ffffff');   // baú
      p.rect(5, 0, 6, 4, '#f2d230'); p.rect(6, 1, 4, 1, '#111');                                   // capacete
      p.rect(2, 9, 2, 4, '#2a4a8a'); p.rect(12, 9, 2, 4, '#2a4a8a');                                 // braços
    });
  }
  let LIFE_SPR = null;
  function lifeSprites() {
    if (LIFE_SPR) return LIFE_SPR;
    const rng = mulberry32(777);
    LIFE_SPR = { birds: {}, props: {}, fans: {}, moto: moto() };
    for (const [k, c] of Object.entries(BIRD_COLORS)) if (c) LIFE_SPR.birds[k] = [0, 1, 2].map((f) => bird(f, c));
    for (const k of Object.keys(PROP_DRAW)) LIFE_SPR.props[k] = PROP_DRAW[k]();
    LIFE_SPR.fans.pride = Array.from({ length: 4 }, () => crowd(rng, FLAG_SETS.pride));
    LIFE_SPR.fans.default = Array.from({ length: 4 }, () => crowd(rng, FLAG_SETS.default));
    return LIFE_SPR;
  }
  const themeKey = () => Object.keys(THEMES).find((k) => THEMES[k] === game.track.theme);

  function setupLife() {
    const S = lifeSprites(), segs = game.track.segments, N = segs.length, def = game.track.def;
    const tk = themeKey(), rng = mulberry32(def.seed * 13 + 5);
    const okSeg = (i) => { const s = segs[((i % N) + N) % N]; return !s.special && !s.tunnel && !s.finish; };
    const life = { fans: [], birds: [], props: [], motos: [], arches: [], lap: 1 };
    for (let i = 60; i < N - 20; i += 110 + Math.floor(rng() * 60)) {                     // torcida
      if (!okSeg(i)) continue;
      const side = rng() < 0.5 ? -1 : 1;
      life.fans.push({ z: i * SEG_LEN + 100, x: side * (1.75 + rng() * 0.2), frames: pick(rng, S.fans[tk === 'pride' ? 'pride' : 'default']), cheer: 0, ph: rng() * 6, done: false });
    }
    if (S.birds[tk]) for (let i = 90; i < N - 20; i += 110 + Math.floor(rng() * 80)) {     // bandos de passarinhos
      if (!okSeg(i)) continue;
      const side = rng() < 0.5 ? -1 : 1;
      for (let k = 0; k < 5; k++) life.birds.push({ z0: (i + k * 0.6) * SEG_LEN, x0: side * (1.25 + rng() * 0.6), z: 0, x: 0, h: 0, vx: 0, vh: 0, fly: false, ph: rng() * 6 });
    }
    for (const b of life.birds) { b.z = b.z0; b.x = b.x0; }
    const kinds = PROPS_BY_THEME[tk] || ['boxes'];
    for (let i = 70; i < N - 20; i += 45 + Math.floor(rng() * 40)) {                      // objetos quebráveis
      if (!okSeg(i)) continue;
      const kind = pick(rng, kinds);
      life.props.push({ z: i * SEG_LEN + 80, x: (rng() < 0.5 ? -1 : 1) * (0.82 + rng() * 0.1), kind, broken: false });
    }
    if (tk === 'sp') for (let k = 0; k < 5; k++)                                            // motoboys
      life.motos.push({ z: ((0.15 + k * 0.18) * N) * SEG_LEN, base: (rng() - 0.5) * 1.2, speed: MAX_SPEED * (0.5 + rng() * 0.12), ph: rng() * 6, hitCd: 0 });
    if (tk === 'pride') segs.forEach((s) => { if (s.sprites.some((sp) => sp.img === SCENERY.rainbowArch)) life.arches.push({ z: s.index * SEG_LEN, done: false }); });
    game.life = life;
  }

  function debris(kind, x, y, n = 14) {
    const cols = DEBRIS[kind] || ['#aaa'];
    for (let k = 0; k < n; k++) game.particles.push({ x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 10, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, g: 300, life: 0.7 + Math.random() * 0.4, size: kind === 'balloons' ? 2 : 3, color: pick(Math.random, cols) });
  }

  function updateLife(dt) {
    const life = game.life;
    if (!life || game.state !== 'race') return;
    const L = game.track.length, pz = (game.position + PLAYER_Z) % L, t = performance.now() / 1000;
    if (game.race.lap !== life.lap) { life.lap = game.race.lap; for (const p of life.props) p.broken = false; for (const f of life.fans) f.done = false; for (const a of life.arches) a.done = false; }
    // torcida: comemora quando você passa
    for (const f of life.fans) {
      const dz = wrapDelta(f.z - pz, L);
      if (!f.done && dz < 500 && dz > -200) {
        f.done = true; f.cheer = 2.2;
        AudioFX.noise(0.7, 0.06, 1500);                         // gritaria da torcida
      }
      if (f.cheer > 0) f.cheer -= dt;
      // passou por cima da torcida (fora da pista): eles saem correndo e você bate na grade
      if (Math.abs(dz) < 200 && U.overlap(game.playerX, PLAYER_W, f.x, 0.5) && game.crashCooldown <= 0) {
        game.speed = Math.min(game.speed, MAX_SPEED / 6); game.playerX -= Math.sign(f.x) * 0.25; game.crashCooldown = 0.5; game.shake = 0.3;
        AudioFX.crash(); popup('CUIDADO COM A TORCIDA!', '#ff7b7b');
      }
    }
    // passarinhos: levantam voo quando o carro chega perto
    for (const b of life.birds) {
      const dz = wrapDelta(b.z0 - pz, L);
      if (!b.fly && dz < 1600 && dz > -100) { b.fly = true; b.vx = Math.sign(b.x0) * (0.6 + Math.random() * 0.8); b.vh = 900 + Math.random() * 700; b.vz = 800 + Math.random() * 1200; }
      if (b.fly) { b.x += b.vx * dt; b.h += b.vh * dt; b.vh *= 0.995; b.z = U.increase(b.z, b.vz * dt, L); }
      if (b.fly && dz < -3000) { b.fly = false; b.z = b.z0; b.x = b.x0; b.h = 0; }          // ficou para trás: volta a pousar
    }
    // objetos quebráveis
    const hitProp = (p, z, x) => Math.abs(wrapDelta(p.z - z, L)) < 180 && U.overlap(x, PLAYER_W, p.x, 0.22);
    for (const p of life.props) {
      if (p.broken) continue;
      if (!game.air && hitProp(p, pz, game.playerX)) {
        p.broken = true; game.speed *= p.kind === 'balloons' ? 0.97 : 0.88; game.shake = Math.max(game.shake || 0, 0.12);
        if (p.kind === 'balloons') { [880, 1100, 1320].forEach((f, i) => AudioFX.tone(f, 0.05, 'square', 0.1, 0, i * 0.06)); }
        else AudioFX.bump();
        debris(p.kind, (game.playerProj ? game.playerProj.x : W / 2) + (p.x > game.playerX ? 20 : -20), game.playerProj ? game.playerProj.y - 10 : H - 30, p.kind === 'balloons' ? 24 : 14);
        continue;
      }
      for (const c of racers()) if (hitProp(p, c.z, c.x)) { p.broken = true; c.speed *= 0.95; break; }
    }
    // motoboys costurando
    for (const m of life.motos) {
      m.z = U.increase(m.z, m.speed * dt, L);
      m.x = U.limit(m.base + Math.sin(t * 0.9 + m.ph) * 0.55, -0.9, 0.9);
      if (m.hitCd > 0) { m.hitCd -= dt; continue; }
      const dz = wrapDelta(m.z - pz, L);
      if (dz > 0 && dz < 1400 && Math.abs(m.x - game.playerX) < 0.3 && game.speed > m.speed * 1.1 && Math.random() < 0.01) AudioFX.honk();
      if (!game.air && Math.abs(dz) < 220 && U.overlap(game.playerX, PLAYER_W, m.x, 0.15)) {
        m.hitCd = 1.5;
        if (game.shield > 0) { AudioFX.shieldBlock(); m.base = -Math.sign(game.playerX || 1) * 0.7; }
        else { game.speed *= 0.6; game.spin = 0.4; game.shake = 0.3; AudioFX.carHit(); HudFX.hit(null, 'NO MOTOBOY', 'BATEU!'); m.base = U.limit(m.x + (m.x > game.playerX ? 0.6 : -0.6), -0.9, 0.9); }
      }
    }
    // Parada: confete caindo quando você passa debaixo do arco-íris
    for (const a of life.arches) {
      const dz = wrapDelta(a.z - pz, L);
      if (!a.done && dz < 60 && dz > -400) {
        a.done = true;
        for (let k = 0; k < 70; k++) game.particles.push({ x: Math.random() * W, y: -Math.random() * 40, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 60, g: 40, life: 2 + Math.random(), size: 2, color: pick(Math.random, RAINBOW) });
        [523, 659, 784].forEach((f, i) => AudioFX.tone(f, 0.12, 'square', 0.08, 0, i * 0.08));
      }
    }
  }

  function lifeObjects(map, N) {
    const life = game.life;
    if (!life) return;
    const S = lifeSprites(), tk = themeKey(), t = performance.now() / 1000;
    const add = (z, o) => { const i = Math.floor(z / SEG_LEN) % N; if (!map.has(i)) map.set(i, []); map.get(i).push(o); };
    for (const f of life.fans) {
      const cheering = f.cheer > 0;
      const fr = f.frames[Math.floor(t * (cheering ? 9 : 1.5) + f.ph) % 2];
      add(f.z, { z: f.z, x: f.x, img: fr, worldW: 1250, h: cheering ? Math.abs(Math.sin(t * 12 + f.ph)) * 90 : 0, flash: cheering && Math.random() < 0.08 });
    }
    const bs = S.birds[tk];
    if (bs) for (const b of life.birds) {
      const fr = b.fly ? bs[1 + (Math.floor(t * 12 + b.ph) % 2)] : bs[Math.floor(t * 2 + b.ph) % 3 === 0 ? 0 : 0];
      if (b.h < 4000) add(b.z, { z: b.z, x: b.x, img: fr, worldW: 250, h: b.h });
    }
    for (const p of life.props) if (!p.broken) add(p.z, { z: p.z, x: p.x, img: S.props[p.kind], worldW: p.kind === 'balloons' ? 330 : 300 });
    for (const m of life.motos) add(m.z, { z: m.z, x: m.x, img: S.moto, worldW: 300, shadow: false });
  }

  /** Névoa fina sobre o lago e os vales (serra japonesa), por cima das montanhas do fundo */
  function mist() {
    if (themeKey() !== 'touge') return;
    const g = ctx.createLinearGradient(0, HORIZON - 34, 0, HORIZON + 6);
    g.addColorStop(0, 'rgba(150,170,210,0)'); g.addColorStop(0.6, 'rgba(150,170,210,0.22)'); g.addColorStop(1, 'rgba(150,170,210,0.05)');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON - 34, W, 40);
  }
  /* ================= Acabamento visual de todas as fases ================= */
  /* Acostamento / calçada na beira da pista, sol ou lua no céu e névoa no horizonte */
  const LOOK = {
    urban:   { shoulder: ['#b0b0a8', '#a4a49c'], sw: 0.32, curb: '#e6e6e6', sun: { x: 0.72, y: 96, r: 24, c: ['#ffe27a', '#ffb347', '#ff7a4a'], stripes: true }, fog: '#e8b896' },
    sp:      { shoulder: ['#9a968e', '#8e8a82'], sw: 0.32, curb: '#d8d8d0', sun: { x: 0.3, y: 56, r: 13, c: ['#f0d8a0', '#e8c890', '#d8b880'], haze: true }, fog: '#b8a27a' },
    pride:   { shoulder: ['#5e5470', '#564c68'], sw: 0.3, curb: '#ff8ae0', moon: { x: 0.36, y: 26, r: 10 }, fog: '#7a2a6a' },
    highway: { shoulder: ['#8a8a80', '#808076'], sw: 0.14, sun: { x: 0.25, y: 26, r: 11, c: ['#fffbe0', '#fff2b0', '#ffe27a'], glow: true }, fog: '#b8d0ee' },
    rural:   { shoulder: ['#a8906a', '#9c8460'], sw: 0.18, sun: { x: 0.7, y: 34, r: 12, c: ['#fff6d0', '#ffe8a0', '#ffd27a'], glow: true }, fog: '#e8dcb0' },
    savanna: { shoulder: ['#c48a52', '#b8804a'], sw: 0.22, sun: { x: 0.62, y: 92, r: 30, c: ['#ffd27a', '#ffa040', '#ff7a2a'], glow: true }, fog: '#f0c080' },
    circuit: { shoulder: ['#c8b890', '#bcac84'], sw: 0.2, moon: { x: 0.6, y: 24, r: 11 }, fog: '#3a2a5e' },
    touge:   { shoulder: ['#2c2c32', '#28282e'], sw: 0.1, moon: { x: 0.62, y: 24, r: 12 }, fog: '#1a2240' },
    obra:    { shoulder: ['#8a7048', '#806842'], sw: 0.2, sun: { x: 0.3, y: 90, r: 28, c: ['#ffe08a', '#ffb050', '#ff7a3a'], glow: true }, fog: '#e8a070' },
  };
  const theme = () => game.track.theme;
  const lookOf = (th) => LOOK[Object.keys(THEMES).find((k) => THEMES[k] === th)] || {};

  /** Calçada (cidade) ou acostamento de terra/cascalho entre a zebra e o gramado */
  function shoulder(seg, p1, p2) {
    if (seg.tunnel || seg.gap || seg.ramp) return;
    const lk = lookOf(theme());
    if (!lk.shoulder) return;
    const alt = Math.floor(seg.index / RUMBLE_LEN) % 2;
    const a1 = p1.w * (1 + 1 / 6), a2 = p2.w * (1 + 1 / 6), b1 = a1 + p1.w * lk.sw, b2 = a2 + p2.w * lk.sw;
    const c = lk.shoulder[alt];
    poly(p1.x - b1, p1.y, p1.x - a1, p1.y, p2.x - a2, p2.y, p2.x - b2, p2.y, c);
    poly(p1.x + a1, p1.y, p1.x + b1, p1.y, p2.x + b2, p2.y, p2.x + a2, p2.y, c);
    if (lk.curb) {                                            // meio-fio na borda de fora da calçada
      const k1 = Math.max(1, p1.w * 0.02), k2 = Math.max(0.5, p2.w * 0.02);
      poly(p1.x - b1 - k1, p1.y, p1.x - b1, p1.y, p2.x - b2, p2.y, p2.x - b2 - k2, p2.y, lk.curb);
      poly(p1.x + b1, p1.y, p1.x + b1 + k1, p1.y, p2.x + b2 + k2, p2.y, p2.x + b2, p2.y, lk.curb);
    }
  }
  /** Névoa: segmentos distantes vão se misturando com a cor do horizonte (dá profundidade) */
  function fog(seg, p1, p2) {
    const z = seg.p1.camera.z;
    const f = U.limit((z - 9000) / 30000, 0, 1) * 0.62;
    if (f < 0.03) return;
    const lk = lookOf(theme());
    ctx.globalAlpha = f;
    ctx.fillStyle = seg.tunnel ? '#16161a' : (lk.fog || theme().sky[theme().sky.length - 1]);
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
  /** Sol (com brilho ou faixas retrô) ou lua, atrás das camadas de fundo */
  function skyDecor() {
    // deslocamento do sol/lua acumulado sem "pular" quando a camada de fundo dá a volta
    const cur = game.skyOffset[0] || 0, prev = game._skyPrev === undefined ? cur : game._skyPrev;
    let d = cur - prev; if (d > 0.5) d -= 1; if (d < -0.5) d += 1;
    game._skyPrev = cur; game._skyAcc = (game._skyAcc || 0) + d;
    const lk = lookOf(theme()), ox = -game._skyAcc * 320;
    const wrapX = (x) => ((((x + 80) % (W + 160)) + (W + 160)) % (W + 160)) - 80;   // dá a volta fora da tela
    if (theme().party) {
      // holofotes da festa: saem de trás dos prédios, no horizonte, e varrem o céu devagar
      const t = performance.now() / 1000;
      for (let k = 0; k < 5; k++) {
        const bx = (((k * 73 + ox * 0.5) % W) + W) % W, by = HORIZON + 2;
        const ang = -Math.PI / 2 + Math.sin(t * (0.5 + k * 0.17) + k * 1.7) * 0.45;
        const hue = (t * 40 + k * 72) % 360;
        const g = ctx.createLinearGradient(bx, by, bx + Math.cos(ang) * 150, by + Math.sin(ang) * 150);
        g.addColorStop(0, `hsla(${hue},100%,70%,0.32)`); g.addColorStop(1, `hsla(${hue},100%,70%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(bx - 1, by); ctx.moveTo(bx + 1, by);
        ctx.lineTo(bx + Math.cos(ang + 0.07) * 150, by + Math.sin(ang + 0.07) * 150);
        ctx.lineTo(bx + Math.cos(ang - 0.07) * 150, by + Math.sin(ang - 0.07) * 150);
        ctx.lineTo(bx - 1, by); ctx.closePath(); ctx.fill();
      }
    }
    if (lk.sun) {
      const s = lk.sun, cx = Math.round(wrapX(W * s.x + ox)), cy = s.y;
      if (s.glow || s.haze) {
        const g = ctx.createRadialGradient(cx, cy, s.r * 0.6, cx, cy, s.r * (s.haze ? 3.5 : 2.6));
        g.addColorStop(0, s.haze ? 'rgba(255,230,170,0.45)' : 'rgba(255,240,190,0.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = g; ctx.fillRect(cx - s.r * 4, cy - s.r * 4, s.r * 8, s.r * 8);
      }
      for (let y = -s.r; y <= s.r; y++) {
        if (s.stripes && y > 2 && ((y + 40) % 5) < 2) continue;              // faixas do sol retrô
        const hw = Math.round(Math.sqrt(s.r * s.r - y * y));
        ctx.fillStyle = y < -s.r / 3 ? s.c[0] : y < s.r / 3 ? s.c[1] : s.c[2];
        ctx.fillRect(cx - hw, cy + y, hw * 2, 1);
      }
    }
    if (lk.moon) {
      const m = lk.moon, cx = Math.round(wrapX(W * m.x + ox)), cy = m.y;
      const g = ctx.createRadialGradient(cx, cy, m.r * 0.8, cx, cy, m.r * 2.4);
      g.addColorStop(0, 'rgba(230,230,255,0.35)'); g.addColorStop(1, 'rgba(230,230,255,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - m.r * 3, cy - m.r * 3, m.r * 6, m.r * 6);
      for (let y = -m.r; y <= m.r; y++) {
        const hw = Math.round(Math.sqrt(m.r * m.r - y * y));
        ctx.fillStyle = '#f2efd8'; ctx.fillRect(cx - hw, cy + y, hw * 2, 1);
      }
      ctx.fillStyle = '#d8d4bc';                                              // crateras
      ctx.fillRect(cx - 4, cy - 3, 3, 3); ctx.fillRect(cx + 2, cy + 2, 4, 3); ctx.fillRect(cx - 1, cy + 5, 2, 2);
    }
  }
  /** Remove cenário que acabou caindo dentro de túneis ou do rio (aparecia através da parede) */
  function cleanup(segs) {
    for (const s of segs) {
      if (s.tunnel) s.sprites = s.sprites.filter((sp) => sp.road || sp.box || Math.abs(sp.offset) < 1.1);
      if (s.gap) s.sprites = s.sprites.filter((sp) => sp.box);
    }
  }

  return {
    shoulder, fog, skyDecor, cleanup, updateLife, mist,
    fireUpdate, drawTireFire, drawFireTrails, camBackUpdate, fireSprites,
    themes, scenery, postBuild, setupRace, updateCrossers, jumpUpdate, tunnelUpdate, botAir,
    sinkInfo, drawTunnelSeg, worldObjects, drawRiverDetails, cameraBoost, insideFill, overlay, ANIMALS,
  };
})();
