/* Reino OIDC v2 — local-first: registro do Service Worker, indicador de rede
 * e banner discreto de instalacao (Android/Chrome via beforeinstallprompt e
 * iOS/Safari via instrucao "Adicionar a Tela de Inicio").
 * So registra em contexto seguro (http/https); em file:// o navegador
 * nao suporta Service Worker e o site continua funcionando normalmente.
 */
(function () {
    'use strict';

    /* Marcador de instancia: o mesmo arquivo carregado duas vezes nunca
       duplica badge, banner ou ouvintes (idempotencia estrita no DOM). */
    if (window.__REINO_PWA_UI__) {
        return;
    }
    window.__REINO_PWA_UI__ = true;

    var INSTALL_SESSION_KEY = 'reino_oidc_pwa_install_hint_dismissed';

    function isStandalone() {
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
            return true;
        }
        return navigator.standalone === true;
    }

    function isIOS() {
        var ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua)) {
            return true;
        }
        return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    }

    function isSafari() {
        var ua = navigator.userAgent || '';
        return /Safari/.test(ua) && !/CriOS|FxiOS|Edg|OPiOS|Chrome/.test(ua);
    }

    function sessionFlag(name) {
        try {
            return window.sessionStorage.getItem(name) === '1';
        } catch (error) {
            return false;
        }
    }

    function sessionFlagSet(name) {
        try {
            window.sessionStorage.setItem(name, '1');
        } catch (error) {
            /* sem sessionStorage: o banner apenas reaparece na proxima visita */
        }
    }

    /* ---------- indicador Online / Modo Offline Local ---------- */

    function setupStatusIndicator() {
        if (!document.body) {
            document.addEventListener('DOMContentLoaded', setupStatusIndicator, { once: true });
            return;
        }
        if (document.getElementById('reino-pwa-status')) {
            return;
        }
        var badge = document.createElement('span');
        badge.id = 'reino-pwa-status';
        badge.setAttribute('role', 'status');
        badge.setAttribute('aria-live', 'polite');
        /* O badge entra antes do cartao .cc-reserva: ele fica como ultimo elemento util. */
        var card = document.querySelector('.cc-reserva');
        if (card && card.parentNode) {
            card.parentNode.insertBefore(badge, card);
        } else {
            document.body.appendChild(badge);
        }

        function render(online) {
            badge.textContent = online ? 'Online' : 'Modo Offline Local';
            badge.className = online ? 'reino-pwa-status reino-pwa-status--online'
                : 'reino-pwa-status reino-pwa-status--offline';
        }

        window.addEventListener('online', function () { render(true); });
        window.addEventListener('offline', function () { render(false); });
        render(navigator.onLine !== false);
    }

    /* ---------- banner de instalacao ---------- */

    function buildBanner(innerHtml) {
        var banner = document.createElement('div');
        banner.id = 'reino-pwa-install';
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-label', 'Instalar o Reino OIDC neste dispositivo');
        banner.innerHTML = innerHtml +
            '<button type="button" class="reino-pwa-install__close" aria-label="Fechar">×</button>';
        document.body.appendChild(banner);
        banner.querySelector('.reino-pwa-install__close').addEventListener('click', function () {
            banner.remove();
        });
        return banner;
    }

    function setupInstallUi(deferred) {
        if (!document.body || isStandalone() || sessionFlag(INSTALL_SESSION_KEY)) {
            return;
        }
        if (document.getElementById('reino-pwa-install')) {
            return;
        }
        if (deferred) {
            var banner = buildBanner(
                '<span class="reino-pwa-install__text">Instale o Reino OIDC neste aparelho, celular ou computador, para abrir sem internet. Fica um icone na sua tela e o aplicativo funciona offline.</span>' +
                '<button type="button" class="reino-pwa-install__action">Instalar neste aparelho (offline)</button>'
            );
            banner.querySelector('.reino-pwa-install__action').addEventListener('click', function () {
                deferred.prompt();
                deferred.userChoice.then(function () {
                    banner.remove();
                }).catch(function () {
                    banner.remove();
                });
            });
            return;
        }
        if (isIOS() && isSafari()) {
            var iosBanner = buildBanner(
                '<span class="reino-pwa-install__text">No iPhone: toque em Compartilhar e escolha «Adicionar a Tela de Inicio» para instalar o Reino OIDC e abrir sem internet, mesmo offline.</span>'
            );
            iosBanner.querySelector('.reino-pwa-install__close').addEventListener('click', function () {
                sessionFlagSet(INSTALL_SESSION_KEY);
            });
        }
    }

    /* ---------- botao de instalacao no corpo da pagina ---------- */

    var installPrompt = null;
    var pageCta = null;
    var pageCtaHint = null;

    /* Gancho publico: o item Download do menu (relativo na oficina e absoluto
       na vitrine, apontando para a central de downloads) dispara a instalacao
       local quando o navegador guardou o beforeinstallprompt; sem ele o clique
       segue para a secao #instalacao-pwa, que traz as instrucoes de fallback. */
    window.reinoPwaRequestInstall = function () {
        if (!installPrompt) {
            return false;
        }
        installPrompt.prompt();
        return true;
    };

    document.addEventListener('click', function (event) {
        var target = event.target;
        if (!target || typeof target.closest !== 'function') {
            return;
        }
        var link = target.closest('a[href^="download.html"], a[href^="https://download.caracore.com.br/download.html"]');
        if (!link || !link.closest('.navbar-nav')) {
            return;
        }
        if (window.reinoPwaRequestInstall()) {
            event.preventDefault();
        }
    });

    function revealHint(text) {
        if (!pageCtaHint) {
            return;
        }
        pageCtaHint.textContent = text;
        pageCtaHint.hidden = false;
    }

    function manualInstallText() {
        if (isIOS() && isSafari()) {
            return 'No iPhone: toque em Compartilhar e escolha «Adicionar a Tela de Inicio». '
                + 'Depois abra pelo icone na tela: funciona sem internet.';
        }
        return 'Abra o menu do navegador e escolha «Instalar aplicativo» ou «Adicionar a tela inicial». '
            + 'Depois abra pelo icone na tela: funciona sem internet.';
    }

    function markInstalled() {
        if (!pageCta) {
            return;
        }
        pageCta.textContent = 'Reino OIDC ja esta instalado neste aparelho';
        pageCta.disabled = true;
        revealHint('Abra pelo icone na tela inicial. O conteudo ja esta guardado no aparelho e abre sem internet.');
    }

    /* Paginas sem o botao no HTML (as 18 restantes) seguem so com o banner flutuante. */
    function setupPageCta() {
        var cta = document.getElementById('reino-pwa-cta');
        if (!cta || cta.reinoPwaCtaReady) {
            return;
        }
        cta.reinoPwaCtaReady = true;
        pageCta = cta;
        pageCtaHint = document.getElementById('reino-pwa-cta-hint');
        if (isStandalone()) {
            markInstalled();
            return;
        }
        cta.addEventListener('click', function () {
            if (installPrompt) {
                installPrompt.prompt();
                return;
            }
            revealHint(manualInstallText());
        });
        cta.textContent = (isIOS() && isSafari())
            ? 'Adicionar a Tela de Inicio'
            : 'Instalar no aparelho (abre sem internet)';
    }

    /* ---------- registro do Service Worker + gatilho de instalacao ---------- */

    /* ---------- troca de controle do Service Worker ----------
     * Quando um worker novo assume o controle, a pagina aberta ainda mostra
     * o shell antigo vindo do cache. Recarregar uma unica vez por troca
     * tira a aba da versao velha sem exigir Ctrl+F5 manual; a guarda em
     * memoria e a janela de 10 s em sessionStorage impedem laco de reload.
     */

    var RELOAD_GUARD_KEY = 'reino-pwa-controllerchange-reload';
    var RELOAD_GUARD_MS = 10000;
    var reloadScheduled = false;

    function reloadForNewWorker() {
        if (reloadScheduled) {
            return;
        }
        var now = Date.now();
        var last = 0;
        try {
            last = parseInt(sessionStorage.getItem(RELOAD_GUARD_KEY), 10) || 0;
        } catch (error) {
            last = 0;
        }
        if (now - last < RELOAD_GUARD_MS) {
            return;
        }
        reloadScheduled = true;
        try {
            sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
        } catch (error) {
            // sessionStorage indisponivel: a guarda em memoria ja segura o laco
        }
        window.location.reload();
    }

    function boot() {
        setupStatusIndicator();
        setupInstallUi(null);
        setupPageCta();

        var protocol = window.location.protocol;
        var secure = protocol === 'http:' || protocol === 'https:';
        if (!secure || !('serviceWorker' in navigator)) {
            return;
        }

        navigator.serviceWorker.addEventListener('controllerchange', reloadForNewWorker);

        /* Verificacao periodica de atualizacao do Service Worker apenas na web.
           No app desktop (127.0.0.1/localhost) o conteudo e local e nao ha
           o que re-buscar; mantem-se a operacao 100% offline/self-contida e
           as rotas dinamicas /__reino* seguem fora do cache (ver sw.js). */
        var appHost = window.location.hostname;
        var isLocalApp = appHost === '127.0.0.1' || appHost === 'localhost' || appHost === '::1' || window.__REINO_OIDC_LOCAL_STATE__;
        if (!isLocalApp) {
            setInterval(function () {
                if (document.visibilityState !== 'visible') {
                    return;
                }
                navigator.serviceWorker.getRegistration().then(function (reg) {
                    if (reg) {
                        reg.update().catch(function () { /* silencioso: sem rede */ });
                    }
                }).catch(function () { /* sem registration */ });
            }, 60 * 60 * 1000);
        }

        var deferredPrompt = null;
        window.addEventListener('beforeinstallprompt', function (event) {
            event.preventDefault();
            deferredPrompt = event;
            installPrompt = event;
            setupInstallUi(event);
        });

        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function (error) {
                console.warn('[reino-pwa] Service Worker nao registrado:', error);
            });
            if (deferredPrompt) {
                setupInstallUi(deferredPrompt);
            }
        });

        window.addEventListener('appinstalled', function () {
            var banner = document.getElementById('reino-pwa-install');
            if (banner) {
                banner.remove();
            }
            markInstalled();
        });
    }

    boot();
})();
