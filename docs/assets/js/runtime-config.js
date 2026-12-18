/**
 * Runtime config do Reino OIDC.
 * Baseline da branch oidc_local: execução local sem login.
 */
(function () {
    'use strict';

    window.REINO_OIDC_CONFIG = Object.assign(
        {
            mode: 'local',
            localMode: true,
            selfContained: true,
            requireLogin: false,
            // Direito de estudo: conteúdo educativo gratuito, sem login nem chave.
            // NÃO trava cartas nem Eras — é só o direito de acessar para estudar.
            unlockAllLearningContent: true,
            // Trava/brinde das cartas do Super Trunfo por Era (progressão da história).
            // true  = Eras 2/3 viram brinde revelado ao concluir as Partes (por progresso);
            // false = todas as cartas desde o início (sem trava). Conceito independente
            // do direito acima: liberar por história nunca exige chave nem pagamento.
            unlockEraCardsByStory: true,
            paidModuleIncluded: false
        },
        window.REINO_OIDC_CONFIG || {}
    );
})();
