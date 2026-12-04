'use strict';
/* ============================================================
 * Configuração geral do jogo
 * ============================================================ */
const CONFIG = {
  BOSS_NAME: 'Francisco',               // nome do chefe final / dono do Chevette
  SAVE_KEY: 'murilo_chevette_save_v2',
  SETTINGS_KEY: 'murilo_chevette_settings_v1',
  KMH_AT_MAX: 300,                      // km/h exibidos na velocidade máxima absoluta
};

/* ============================================================
 * Utilidades gerais: matemática, aleatório com semente, storage
 * ============================================================ */

const U = {
  /** Jogando no celular/tablet (controles na tela ligados)? */
  isTouch: () => document.body.classList.contains('touch-on'),
  /** Troca dicas de teclado ("ENTER / CLIQUE", "APERTE QUALQUER TECLA") por "TOQUE" no celular */
  hint: (s) => (!U.isTouch() ? s : s
    .replace('CLIQUE OU APERTE QUALQUER TECLA', 'TOQUE NA TELA')
    .replace('APERTE QUALQUER TECLA', 'TOQUE NA TELA')
    .replace('ENTER / CLIQUE', 'TOQUE')),
  limit: (v, min, max) => Math.max(min, Math.min(max, v)),
  /** Soma com "volta" (para posição em pista circular) */
  increase(start, inc, max) {
    let r = start + inc;
    while (r >= max) r -= max;
    while (r < 0) r += max;
    return r;
  },
  percentRemaining: (n, total) => (n % total) / total,
  interpolate: (a, b, p) => a + (b - a) * p,
  easeIn: (a, b, p) => a + (b - a) * Math.pow(p, 2),
  easeInOut: (a, b, p) => a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + 0.5),
  /** Sobreposição de dois intervalos (centro x, largura w) */
  overlap(x1, w1, x2, w2) {
    const min1 = x1 - w1 / 2, max1 = x1 + w1 / 2;
    const min2 = x2 - w2 / 2, max2 = x2 + w2 / 2;
    return !(max1 < min2 || min1 > max2);
  },
  /** Formata segundos como mm:ss.cc */
  fmtTime(t) {
    const m = Math.floor(t / 60), s = Math.floor(t % 60), c = Math.floor((t * 100) % 100);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0');
  },
};

/** Gerador pseudoaleatório determinístico (mesma pista sempre igual) */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/** localStorage protegido (modo anônimo / bloqueado não quebra o jogo) */
const Store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem storage */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* sem storage */ } },
};
