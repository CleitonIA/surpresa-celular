'use strict';
/* Service worker: guarda o jogo no celular para abrir como app e jogar offline.
 * Estratégia: tenta a internet primeiro (pega atualizações) e, sem sinal, usa a cópia guardada.
 * Ao mudar arquivos do jogo, troque a versão abaixo. */
const VERSION = 'chevette-cel-v1';
const FILES = [
  './',
  'index.html',
  'style.css?v=27',
  'manifest.json',
  'js/achievements.js',
  'js/admin.js',
  'js/audio.js',
  'js/brides.js',
  'js/clara.js',
  'js/cutscene.js',
  'js/economy.js',
  'js/hudfx.js',
  'js/intro.js',
  'js/items.js',
  'js/main.js',
  'js/mobile.js',
  'js/pixelfont.js',
  'js/police.js',
  'js/racers.js',
  'js/sprites.js',
  'js/story.js',
  'js/track.js',
  'js/util.js',
  'js/world.js',
  'assets/icons/icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/portraits/alek.png',
  'assets/portraits/angolano.png',
  'assets/portraits/boss.png',
  'assets/portraits/chara.png',
  'assets/portraits/clara.png',
  'assets/portraits/dg.png',
  'assets/portraits/matt.png',
  'assets/portraits/megumin.png',
  'assets/portraits/murilo.png',
  'assets/portraits/raphtalia.png',
  'assets/portraits/rem.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: false }).then((r) => r || caches.match(e.request, { ignoreSearch: true })))
  );
});
