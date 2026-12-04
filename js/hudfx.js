'use strict';
/* ============================================================
 * AVISOS DA CORRIDA (HUD de eventos)
 *
 *  - Faixa central grande: VOCÊ FOI ATINGIDO (vermelha) / VOCÊ ACERTOU (verde) /
 *    ESCUDO PROTEGEU (verde-claro), com o ícone do poder e o nome de quem foi
 *  - Bordas da tela piscam na cor do evento
 *  - Marca em cima do carro que você acertou (estrela + ícone do poder)
 *  - Lista de eventos no canto direito ("DG [pneu] ZE TURBO")
 *  - Alerta piscando quando um pneu inimigo vem na sua direção
 *  - Contador de acertos da corrida
 * ============================================================ */
const HudFX = (() => {
  let banner = null, feed = [], vig = 0, vigColor = '255,40,40', warn = null, hits = 0;
  const F = () => PixelFont;
  const icon = (k) => (k ? Items.sprites().icon[k] : null);

  function reset() { banner = null; feed = []; vig = 0; warn = null; hits = 0; }

  function pushFeed(a, b, ic, color) {
    feed.unshift({ a, b, icon: ic, color, life: 4.5 });
    feed = feed.slice(0, 4);
  }
  /** O jogador foi atingido (item = 'oil' | 'tire' | 'horn' | null) */
  function hit(item, byName, title = 'ATINGIDO!') {
    banner = { kind: 'hit', title, sub: byName ? (item ? 'POR ' : '') + byName : '', icon: item, color: '#ff4a4a', t: 0, dur: 1.8 };
    vig = 1; vigColor = '255,40,40';
    if (item && byName) pushFeed(byName.replace(/^O |^A /, ''), 'VOCE', item, '#ff7b7b');
  }
  /** O escudo bloqueou um ataque */
  function blocked(item, byName) {
    banner = { kind: 'block', title: 'ESCUDO PROTEGEU!', sub: byName ? 'DE ' + byName : '', icon: 'shield', color: '#7CFC9A', t: 0, dur: 1.4 };
    vig = 0.7; vigColor = '124,252,154';
  }
  /** O jogador acertou alguém */
  function scored(item, target) {
    hits++;
    banner = { kind: 'score', title: 'ACERTOU!', sub: target.name, icon: item, color: '#3fd16b', t: 0, dur: 1.6 };
    vig = 0.5; vigColor = '63,209,107';
    target.hitMark = { t: 1.8, icon: item };
    pushFeed('VOCE', target.name, item, '#3fd16b');
  }
  /** Um bot acertou outro bot */
  function botEvent(owner, target, item) {
    target.hitMark = { t: 1.4, icon: item, bot: true };
    pushFeed(owner.name, target.name, item, owner.rival || target.rival ? '#ffb347' : '#c8c8d8');
  }
  /** Alerta de ameaça vindo (renovado a cada quadro enquanto durar) */
  function warning(text) { warn = { text, life: 0.25 }; }

  function update(dt) {
    if (banner) { banner.t += dt; if (banner.t > banner.dur) banner = null; }
    if (vig > 0) vig = Math.max(0, vig - dt * 1.6);
    for (const f of feed) f.life -= dt;
    feed = feed.filter((f) => f.life > 0);
    if (warn) { warn.life -= dt; if (warn.life <= 0) warn = null; }
    if (game.cars) for (const c of game.cars) if (c.hitMark) { c.hitMark.t -= dt; if (c.hitMark.t <= 0) c.hitMark = null; }
  }

  /* ---------- Desenho ---------- */
  function box(g, x, y, w, h, border, bg = 'rgba(8,8,20,0.82)') {
    g.fillStyle = '#000'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = border; g.fillRect(x, y, w, h);
    g.fillStyle = bg; g.fillRect(x + 1, y + 1, w - 2, h - 2);
  }
  function drawVignette(g) {
    if (vig <= 0) return;
    const a = vig * 0.55;
    const grd = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    grd.addColorStop(0, `rgba(${vigColor},0)`); grd.addColorStop(1, `rgba(${vigColor},${a})`);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
  }
  function drawBanner(g) {
    if (!banner) return;
    const b = banner, ic = icon(b.icon);
    const inK = Math.min(1, b.t / 0.14), outK = Math.min(1, (b.dur - b.t) / 0.25);
    const k = Math.min(inK, outK);
    if (k <= 0) return;
    const tw = Math.max(F().width(b.title, 2), F().width(b.sub, 1));
    const w = tw + (ic ? 32 : 14), h = 26;
    const x = Math.round(W / 2 - w / 2), y = 50 + Math.round((1 - inK) * -12);
    g.save(); g.globalAlpha = k;
    const blink = b.kind === 'hit' && b.t < 0.6 && Math.floor(b.t * 10) % 2;
    box(g, x, y, w, h, blink ? '#ffffff' : b.color);
    let tx = x + 7;
    if (ic) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 4, y + 3, 20, 20); g.drawImage(ic, x + 4, y + 3); tx = x + 28; }
    F().draw(g, b.title, tx, y + 4, { size: 2, color: b.color });
    if (b.sub) F().draw(g, b.sub, tx, y + 17, { color: '#ffffff' });
    g.restore();
  }
  function drawFeed(g) {
    let y = 76;
    for (const f of feed) {
      const a = Math.min(1, f.life / 0.6);
      const ic = icon(f.icon);
      const wa = F().width(f.a), wb = F().width(f.b), w = wa + wb + (ic ? 22 : 10) + 6;
      const x = W - 4 - w;
      g.save(); g.globalAlpha = a;
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y, w, 12);
      g.fillStyle = f.color; g.fillRect(x, y, 2, 12);
      F().draw(g, f.a, x + 4, y + 3, { color: f.color, shadow: false });
      if (ic) g.drawImage(ic, x + 6 + wa, y + 1, 10, 10);
      F().draw(g, f.b, x + w - 3 - wb, y + 3, { color: '#ffffff', shadow: false });
      g.restore();
      y += 14;
    }
  }
  function drawWarning(g) {
    if (!warn || Math.floor(performance.now() / 120) % 2) return;
    const w = F().width(warn.text) + 22, x = Math.round(W / 2 - w / 2), y = H - 66;
    box(g, x, y, w, 11, '#ff4040', 'rgba(60,0,0,0.85)');
    F().draw(g, '!', x + 4, y + 3, { color: '#ffd23a' }); F().draw(g, '!', x + w - 7, y + 3, { color: '#ffd23a' });
    F().draw(g, warn.text, W / 2, y + 3, { align: 'center', color: '#ffffff' });
  }
  function drawHits(g) {
    if (!hits) return;
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(2, 48, 70, 10);
    F().draw(g, 'ACERTOS: ' + hits, 5, 50, { color: '#3fd16b' });
  }
  /** Marca em cima de um carro atingido: estrela piscando + ícone do poder */
  function drawMark(rc, c) {
    const m = c.hitMark;
    if (!m || !rc || rc.w < 6) return;
    const t = performance.now() / 1000, cx = Math.round(rc.x + rc.w / 2), top = rc.y - Math.max(6, rc.w * 0.35);
    const r = Math.max(3, Math.round(rc.w * 0.22 * (1 + 0.2 * Math.sin(t * 20))));
    ctx.fillStyle = m.bot ? '#ffb347' : '#3fd16b';
    ctx.fillRect(cx - r, Math.round(top), r * 2 + 1, Math.max(1, r >> 2)); ctx.fillRect(cx - (r >> 2), Math.round(top - r), Math.max(1, (r >> 1)), r * 2 + 1);
    const ic = icon(m.icon), s = Math.max(8, Math.round(rc.w * 0.4));
    if (ic && !m.bot) ctx.drawImage(ic, cx - (s >> 1), Math.round(top - r - s - 1), s, s);
  }
  function draw(g) {
    drawVignette(g);
    drawBanner(g);
    drawFeed(g);
    drawWarning(g);
    drawHits(g);
  }
  return { reset, hit, blocked, scored, botEvent, warning, update, draw, drawMark };
})();
