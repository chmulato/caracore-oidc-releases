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
        document.body.appendChild(badge);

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
                '<span class="reino-pwa-install__text">Crie o atalho do Reino OIDC neste aparelho para abrir sem internet (offline). Nao e o instalador .exe do programa Windows.</span>' +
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
                '<span class="reino-pwa-install__text">No iPhone: toque em Compartilhar e escolha «Adicionar a Tela de Inicio» para abrir o Reino OIDC sem internet (atalho offline; nao e download de programa .exe).</span>'
            );
            iosBanner.querySelector('.reino-pwa-install__close').addEventListener('click', function () {
                sessionFlagSet(INSTALL_SESSION_KEY);
            });
        }
    }

    /* ---------- registro do Service Worker + gatilho de instalacao ---------- */

    function boot() {
        setupStatusIndicator();
        setupInstallUi(null);

        var protocol = window.location.protocol;
        var secure = protocol === 'http:' || protocol === 'https:';
        if (!secure || !('serviceWorker' in navigator)) {
            return;
        }

        var deferredPrompt = null;
        window.addEventListener('beforeinstallprompt', function (event) {
            event.preventDefault();
            deferredPrompt = event;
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
        });
    }

    boot();
})();
