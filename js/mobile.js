'use strict';
/* ============================================================
 * VERSÃO CELULAR
 *  - tela cheia + trava na horizontal no primeiro toque (Android)
 *  - instala como app (PWA) quando o jogo está num site (https):
 *    registra o service worker, que guarda os arquivos para jogar offline
 *  - a tela "GIRE O CELULAR" e o layout dos botões ficam no style.css
 * ============================================================ */
const Mobile = (() => {
  /** Tela cheia e orientação deitada (precisa ser chamado dentro de um toque) */
  function goFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      const lock = () => { try { const q = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (q && q.catch) q.catch(() => {}); } catch (_) { /* iPhone não deixa */ } };
      if (p && p.then) p.then(lock).catch(() => {}); else lock();
    } catch (_) { /* navegador sem tela cheia (iPhone): segue normal */ }
  }

  // Girou o celular para ficar em pé no meio da corrida (ou trocou de app): pausa sozinho
  const autoPause = () => { if (U.isTouch() && typeof pause === 'function') pause(); };
  if (window.matchMedia) {
    const mq = window.matchMedia('(orientation: portrait)');
    const onRot = () => { if (mq.matches) autoPause(); };
    if (mq.addEventListener) mq.addEventListener('change', onRot); else if (mq.addListener) mq.addListener(onRot);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

  // Service worker só funciona em site (http/https), não abrindo o arquivo direto
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  return { goFullscreen };
})();
