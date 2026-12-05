/**
 * Reino OIDC — Loja (reino-oidc-releases)
 * Script compartilhado para páginas que não carregam outro script em assets/js.
 */
'use strict';

(function () {
    var supplier = document.querySelector('.reino-supplier');
    if (!supplier) {
        // O rodape institucional da pagina e o do `body`; um `footer` aninhado
        // no corpo (bloco de botoes) nao e lugar de linha de contato.
        var footer = document.querySelector('body > footer') || document.querySelector('footer');
        if (!footer) {
            footer = document.createElement('footer');
            footer.className = 'py-4';
            var band = document.querySelector('body > .cc-i-foot');
            if (band) { document.body.insertBefore(footer, band); } else { document.body.appendChild(footer); }
        }
        var block = document.createElement('p');
        block.className = 'mb-0 small reino-supplier';
        block.textContent = 'Atendimento: WhatsApp +55 41 9 9909-7797 · telefone +55 41 9 9896-4818 · o endereço completo é informado na confirmação do atendimento';
        (footer.querySelector('.container') || footer).appendChild(block);
        if (!footer.querySelector('a[href="politica-privacidade.html"]')) {
            var privacy = document.createElement('p');
            privacy.className = 'mb-0 small';
            privacy.innerHTML = '<a href="politica-privacidade.html">Política de privacidade</a>';
            (footer.querySelector('.container') || footer).appendChild(privacy);
        }
    }

    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        var id = a.getAttribute('href');
        if (id === '#') return;
        var el = document.querySelector(id);
        if (el) {
            a.addEventListener('click', function (e) {
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    });
})();
