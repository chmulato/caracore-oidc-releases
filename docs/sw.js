/* Reino OIDC v2 — Service Worker local-first completo.
 * Pré-cacheia a casca offline do produto: as páginas HTML, os CSS (produto,
 * Bootstrap e institucionais Caracol Lab), os JS, o manifest, os ícones e as
 * imagens (produto e docs/img). Assim o Reino OIDC abre e opera em modo avião
 * desde o primeiro carregamento. A gravação é asset a asset: uma falha isolada
 * não cancela a instalação. Rotas dinâmicas /__reino* (health, estado, licença)
 * nunca são interceptadas.
 */
'use strict';

var CACHE_NAME = 'reino-oidc-pwa-v22';

var SHELL_ASSETS = [
  './',
  './404.html',
  './acesso_negado.html',
  './aprendiz.html',
  './caminho_feliz.html',
  './canal-feedback.html',
  './conclusao.html',
  './conteudo-free.html',
  './download.html',
  './explorar-imagem.html',
  './glossario.html',
  './historia_p1.html',
  './historia_p2.html',
  './historia_p3.html',
  './index.html',
  './licenca-uso.html',
  './mapa_evolucao.html',
  './mapas.html',
  './mirror-delivery.html',
  './mundo_do_conhecimento.html',
  './personagens.html',
  './politica-privacidade.html',
  './super_trunfo.html',
  './upgrade-trono.html',
  './manifest.webmanifest',
  './assets/vendor/bootstrap/css/bootstrap.min.css',
  './assets/caracore-core-typography.css',
  './assets/caracore-institutional-components.css',
  './assets/caracore-institutional-theme.css',
  './assets/evolution-status/evolution-status.css',
  './assets/css/loja.css',
  './assets/css/natal-2026.css',
  './assets/css/pwa.css',
  './assets/css/reino-image-explorer.css',
  './assets/css/reino-responsive.css',
  './assets/css/style.css',
  './assets/css/super-trunfo.css',
  './assets/js/aprendiz.js',
  './assets/js/bootstrap.bundle.min.js',
    './assets/js/cc-anuncio.js',
  './assets/js/explore-catalog.js',
  './assets/js/footer-propriedade.js',
  './assets/js/game-engine.js',
  './assets/js/historia-flow.js',
  './assets/js/historia-progress.js',
  './assets/js/licenca.js',
  './assets/js/loja.js',
  './assets/js/progress-storage.js',
  './assets/js/pwa-register.js',
  './assets/js/qrcode.min.js',
  './assets/js/reino-image-explorer.js',
  './assets/js/reino-image-viewer.js',
  './assets/js/reino-nav.js',
  './assets/js/reino-qr.js',
  './assets/js/runtime-config.js',
  './assets/js/super-trunfo.js',
  './assets/img/favicon.svg',
  './assets/img/icons/icon-192.png',
  './assets/img/icons/icon-512.png',
  './assets/img/icons/icon-maskable-512.png',
  './assets/img/icons/apple-touch-icon-180.png',
  './assets/images/historia-1600.webp',
  './assets/images/imagem_conclusao-1600.webp',
  './assets/images/imagem_conclusao-800.webp',
  './assets/images/imagem_parte_i-1600.webp',
  './assets/images/imagem_parte_i-800.webp',
  './assets/images/imagem_parte_ii-1600.webp',
  './assets/images/imagem_parte_ii-800.webp',
  './assets/images/imagem_parte_iii-1600.webp',
  './assets/images/imagem_parte_iii-800.webp',
  './assets/images/oidc-oauth21-pkce-architecture.webp',
  './assets/images/oidc-oauth21-sequence.webp',
  './assets/images/oidc-simple-flow.webp',
  './docs/img/capa-reino-oidc-imersao.webp',
  './docs/img/capa-reino-oidc-imersao-mobile.webp',
  './docs/img/cenario-03-authorization-code-pkce.webp',
  './docs/img/cenario-03-authorization-code-pkce-mobile.webp',
  './docs/img/cenario-09-ciclo-de-vida-token.webp',
  './docs/img/cenario-09-ciclo-de-vida-token-mobile.webp',
  './docs/img/cenario-10-erros-e-diagnostico.webp',
  './docs/img/cenario-10-erros-e-diagnostico-mobile.webp',
  './docs/img/cenario-12-arquitetura-final-integrada.webp',
  './docs/img/cenario-12-arquitetura-final-integrada-mobile.webp',
  './docs/img/fase-easy.webp',
  './docs/img/fase-easy-mobile.webp',
  './docs/img/fase-hard.webp',
  './docs/img/fase-hard-mobile.webp',
  './docs/img/fase-medium.webp',
  './docs/img/fase-medium-mobile.webp',
  './docs/img/mapa-evolucao-aprendizado.webp',
  './docs/img/mapa-evolucao-aprendizado-mobile.webp',
  './docs/img/personagem-ace-token.webp',
  './docs/img/personagem-ace-token-mobile.webp',
  './docs/img/personagem-alex-client.webp',
  './docs/img/personagem-alex-client-mobile.webp',
  './docs/img/personagem-devia-integradora-suprema.webp',
  './docs/img/personagem-devia-integradora-suprema-mobile.webp',
  './docs/img/personagem-ida-token.webp',
  './docs/img/personagem-ida-token-mobile.webp',
  './docs/img/personagem-lady-oauth.webp',
  './docs/img/personagem-lady-oauth-mobile.webp',
  './docs/img/personagem-lord-oidc.webp',
  './docs/img/personagem-lord-oidc-mobile.webp',
  './docs/img/personagem-pixie-pkce.webp',
  './docs/img/personagem-pixie-pkce-mobile.webp',
  './docs/img/personagem-rex-token.webp',
  './docs/img/personagem-rex-token-mobile.webp',
  './docs/img/personagem-seraph-resource.webp',
  './docs/img/personagem-seraph-resource-mobile.webp',
  './docs/img/personagem-grupo.webp',
  './docs/img/personagem-grupo-mobile.webp',
  './assets/img/caracol-lab-logo.svg'
];

function isDynamicRoute(url) {
  return url.pathname.indexOf('/__reino') === 0;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(SHELL_ASSETS.map(function (asset) {
        return cache.add(asset).catch(function (error) {
          console.warn('Falha ao pre-cachear um ativo do Reino OIDC:', asset, error);
        });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf('reino-oidc-pwa-') === 0 && key !== CACHE_NAME) {
          return caches.delete(key);
        }
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isDynamicRoute(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy).catch(function () {});
          });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (cached) {
      var network = fetch(request).then(function (response) {
        if (response.ok || response.type === 'opaque') {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy).catch(function () {});
          });
        }
        return response;
      });
      if (cached) {
        // fire-and-forget: o cache já responde; falha de rede aqui é ruído, não erro
        network.catch(function () {});
      }
      return cached || network;
    })
  );
});
