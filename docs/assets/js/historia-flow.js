/**
 * Reino OIDC — Fluxo das Eras (P3/P4)
 * Aviso suave (intersticial não bloqueante) quando o aluno pula etapas,
 * ação de "refazer esta parte" e sugestão de "retomar de onde parou".
 * Nada bloqueia a navegação: o aluno sempre pode continuar conscientemente.
 *
 * O núcleo de decisão é puro (window.ReinoFlow) e lê estado pronto, para ser
 * testado sem DOM; a camada de montagem apenas o aplica às páginas de leitura.
 */
(function () {
    'use strict';

    var PART_PAGES = {
        1: 'historia_p1.html',
        2: 'historia_p2.html',
        3: 'historia_p3.html',
        4: 'conclusao.html'
    };

    /* Primeira parte (1..3) ainda não concluída; 4 = todas feitas. */
    function firstUnfinished(state) {
        for (var p = 1; p <= 3; p++) { if (!state[p]) return p; }
        return 4;
    }

    /**
     * Decide se mostra o intersticial.
     * part: 1..4 da página atual; state: {1:bool,2:bool,3:bool} de conclusão.
     * Retorna null (nada a avisar) ou {kind:'skip'|'resume', targetPart:N}.
     */
    function shouldWarn(part, state) {
        if (!part || part <= 1) return null;
        var max = (part === 4) ? 3 : part - 1;   /* partes que deveriam vir antes */
        var target = null;
        for (var p = 1; p <= max; p++) {
            if (!state[p]) { target = p; break; }
        }
        if (target === null) return null;         /* trilha anterior completa */
        return { kind: part === 4 ? 'resume' : 'skip', targetPart: target };
    }

    window.ReinoFlow = {
        PART_PAGES: PART_PAGES,
        firstUnfinished: firstUnfinished,
        shouldWarn: shouldWarn
    };

    /* ---------- Camada de montagem (só roda em navegador) ---------- */

    function readState() {
        var E = window.ReinoEras;
        if (!E || typeof E.getStoryPartDone !== 'function') return { 1: false, 2: false, 3: false };
        return { 1: E.getStoryPartDone(1), 2: E.getStoryPartDone(2), 3: E.getStoryPartDone(3) };
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function buildBanner(part, state) {
        var d = shouldWarn(part, state);
        if (!d) return null;
        var box = el('div', 'alert alert-warning reino-flow-banner');
        box.setAttribute('role', 'status');
        box.style.cssText = 'margin:1rem 0;';

        var msg = (d.kind === 'resume')
            ? 'Você ainda não concluiu a Parte ' + d.targetPart + ' da história. A conclusão rende mais depois dela — mas nada está bloqueado.'
            : 'Você pulou a Parte ' + d.targetPart + ' da história. Dá para continuar mesmo assim; a Parte ' + d.targetPart + ' explica o que aparece aqui.';
        box.appendChild(el('p', 'mb-2', msg));

        var row = el('div', 'd-flex flex-wrap');
        var go = el('a', 'btn btn-sm btn-outline-primary', 'Ir para a Parte ' + d.targetPart);
        go.href = PART_PAGES[d.targetPart] || ('historia_p' + d.targetPart + '.html');
        go.style.marginRight = '.5rem';
        row.appendChild(go);

        var cont = el('button', 'btn btn-sm btn-link', 'Continuar assim mesmo');
        cont.type = 'button';
        cont.addEventListener('click', function () {
            if (box.parentNode) box.parentNode.removeChild(box);
        });
        row.appendChild(cont);

        box.appendChild(row);
        return box;
    }

    function buildResetButton(part) {
        if (part < 1 || part > 3) return null;
        var E = window.ReinoEras;
        if (!E || typeof E.clearStoryPart !== 'function') return null;
        if (!E.getStoryPartDone(part)) return null;   /* só oferece refazer se já concluída */
        var btn = el('button', 'btn btn-sm btn-outline-secondary', '♻️ Refazer esta parte');
        btn.type = 'button';
        btn.addEventListener('click', function () {
            if (window.confirm && !window.confirm(
                'Refazer a Parte ' + part + '? O registro de conclusão desta parte será apagado neste aparelho.')) {
                return;
            }
            Promise.resolve(E.clearStoryPart(part)).then(reload, reload);
        });
        return btn;
    }

    function reload() {
        if (window.location && typeof window.location.reload === 'function') window.location.reload();
    }

    function mount() {
        var body = document.body;
        if (!body) return;
        var part = parseInt(body.getAttribute('data-reino-part'), 10);
        if (!part) return;

        var state = readState();

        var banner = buildBanner(part, state);
        if (banner) {
            var host = document.getElementById('era-documento') ||
                       document.querySelector('.container') || body;
            host.insertBefore(banner, host.firstChild);
        }

        var reset = buildResetButton(part);
        if (reset) {
            var box = document.getElementById('concluir-parte-' + part + '-box');
            if (box) {
                var line = el('div', 'mt-2');
                line.appendChild(reset);
                box.appendChild(line);
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
})();
