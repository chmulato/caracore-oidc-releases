/**
 * Reino OIDC — Motor de Eras (Níveis de Consciência)
 * Progressão por prompt_eras_historia.txt: Era 1 → 2 → 3 (Devia = nosso presente).
 * As três Eras e os dois baralhos gratuitos fazem parte da Edição Free.
 */
(function () {
    'use strict';

    const STORAGE_STORY_P1 = 'reino_oidc_story_part_1_done';
    const STORAGE_STORY_P2 = 'reino_oidc_story_part_2_done';
    const STORAGE_STORY_P3 = 'reino_oidc_story_part_3_done';

    /** Eras (Níveis de Consciência) — alinhado a prompt_eras_historia.txt */
    const ERAS = {
        1: {
            id: 1,
            title: 'O Caos dos Silos',
            subtitle: 'Era das Senhas',
            theme: 'parchment',       /* Interface rústica (pergaminho) */
            goal: 'Entender a delegação',
            storyPage: 'historia_p1.html'
        },
        2: {
            id: 2,
            title: 'A Ordem da Identidade',
            subtitle: 'Era da Confiança',
            theme: 'silver',          /* Detalhes em prata; conceito ID Token */
            goal: 'ID Token e autenticação',
            storyPage: 'historia_p2.html'
        },
        3: {
            id: 3,
            title: 'O Presente Soberano',
            subtitle: 'Nova Era Digital',
            theme: 'gothic-cyber',   /* Ápice Gótico/Cibernético — Roxo e Ouro */
            goal: 'Integrar e dominar APIs',
            storyPage: 'historia_p3.html'
        }
    };

    /** Em qual Era cada personagem 'despertou' (id do personagem → era) */
    const CHARACTER_ERA = {
        'lady-oauth': 1,
        'lord-oidc': 2,
        'alex-client': 2,
        'pixie-pkce': 2,
        'ida-token': 2,
        'rex-token': 2,
        'ace-token': 3,
        'seraph-resource': 3,
        'devia': 3
    };

    /** IDs que desbloqueiam por era (para filtro no deck) */
    const ERA_CHARACTER_IDS = {
        1: ['lady-oauth'],
        2: ['lord-oidc', 'alex-client', 'pixie-pkce', 'ida-token', 'rex-token'],
        3: ['ace-token', 'seraph-resource', 'devia']
    };

    /**
     * Contos das Eras — textos para overlay de transição.
     * Título = tipografia gótica (antigo); texto técnico = sem-serifa moderna (futuro).
     */
    const NARRATIVA_ERAS = {
        1: {
            titulo: 'O Caos dos Silos',
            subtitulo: 'Era das Senhas',
            textoTecnico: 'Lady OAuth traz a delegação: as senhas permanecem com seus donos. OAuth 2.0/2.1 introduz tokens de autorização, escopos e o Authorization Server. O reino deixa de depender de senhas compartilhadas.'
        },
        2: {
            titulo: 'A Ordem da Identidade',
            subtitulo: 'Era da Confiança',
            textoTecnico: 'Lord OIDC assina a identidade com o ID Token (JWT). Autenticação e autorização unem-se: OpenID Connect sobre OAuth. PKCE, Rex Token (refresh) e IDA Token entram em cena. Quem você é e o que pode fazer passam a ser verificáveis.'
        },
        3: {
            titulo: 'O Presente Soberano',
            subtitulo: 'Nova Era Digital',
            textoTecnico: 'Devia integra todos os personagens no código. Seraph Resource valida tokens e protege as APIs. Access Token (Ace), ID Token (IDA) e Refresh (Rex) em harmonia. O futuro é o presente: OAuth 2.1 + OIDC em produção.'
        }
    };

    /** Foco Técnico por era — subtítulo discreto no rodapé de cada carta daquela era. */
    const FOCO_TECNICO_ERAS = {
        1: 'Foco: Delegação (OAuth 2.1)',
        2: 'Foco: ID Token · Autenticação',
        3: 'Foco: APIs · Integração'
    };

    function getNarrativaEra(era) {
        return NARRATIVA_ERAS[era] || NARRATIVA_ERAS[1];
    }

    function getFocoTecnicoEra(era) {
        return FOCO_TECNICO_ERAS[era] || FOCO_TECNICO_ERAS[1];
    }

    function getStoryPartDone(part) {
        var key = part === 1 ? STORAGE_STORY_P1 : part === 2 ? STORAGE_STORY_P2 : STORAGE_STORY_P3;
        if (window.ReinoOIDCProgress) return window.ReinoOIDCProgress.get(key) === true;
        try {
            return localStorage.getItem(key) === 'true' || localStorage.getItem(key) === '1';
        } catch (e) {
            return false;
        }
    }

    function setStoryPartDone(part) {
        var key = part === 1 ? STORAGE_STORY_P1 : part === 2 ? STORAGE_STORY_P2 : STORAGE_STORY_P3;
        if (window.ReinoOIDCProgress) return window.ReinoOIDCProgress.set(key, true);
        try {
            localStorage.setItem(key, 'true');
            return Promise.resolve(true);
        } catch (e) {
            return Promise.reject(e);
        }
    }

    /**
     * Limpa o registro de uma parte da história (P3/P4 — "refazer parte").
     * Usa a mesma abstração de set(): passa por ReinoOIDCProgress.clear quando a
     * página carrega progress-storage.js; caso contrário, remove direto do localStorage.
     */
    function clearStoryPart(part) {
        var key = part === 1 ? STORAGE_STORY_P1 : part === 2 ? STORAGE_STORY_P2 : STORAGE_STORY_P3;
        if (window.ReinoOIDCProgress && typeof window.ReinoOIDCProgress.clear === 'function') {
            return window.ReinoOIDCProgress.clear(key);
        }
        try { localStorage.removeItem(key); } catch (e) {}
        return Promise.resolve(true);
    }

    /** Primeira parte ainda não concluída (1..3); 4 = todas feitas, hora da conclusão. */
    function getFirstUnfinishedPart() {
        for (var p = 1; p <= 3; p++) { if (!getStoryPartDone(p)) return p; }
        return 4;
    }

    /**
     * Direito de acesso da Edição Free: todo o conteúdo educativo é estudável
     * sem login e sem chave. É um REQUISITO de acesso (sem ele, a Era 3 fica fora
     * do alcance) — não confere Premium nem revela cartas por si só. A revelação
     * das CARTAS por progresso é governada à parte por unlockEraCardsByStory().
     */
    function hasFreeCurriculum() {
        var config = window.REINO_OIDC_CONFIG || {};
        return config.unlockAllLearningContent === true;
    }

    /**
     * Progressão por Era (1 → 2 → 3): a Era 3 exige concluir as Partes 1 e 2 da
     * história E ter o direito de acesso ao currículo gratuito (sem login/chave).
     * Nunca depende de licença nem do módulo Premium. A trava/brinde que revela as
     * CARTAS por progresso é controlada à parte por unlockEraCardsByStory().
     */
    function getCurrentEra() {
        if (getStoryPartDone(1) && getStoryPartDone(2) && hasFreeCurriculum()) return 3;
        if (getStoryPartDone(1)) return 2;
        return 1;
    }

    function isEraUnlocked(era) {
        return era <= getCurrentEra();
    }

    /**
     * Cartas liberadas no Super Trunfo = trilha percorrida na história.
     * A Era 3 é o brinde que se revela ao concluir as Partes 1 e 2 — por
     * progresso, não por chave/pagamento. hasFreeCurriculum() apenas garante
     * que nada exige login para estudar.
     */
    function getUnlockedCharacterIds() {
        var ids = [];
        var config = window.REINO_OIDC_CONFIG || {};
        // Alavanca explícita da trava/brinde: desligada libera tudo desde o início.
        if (config.unlockEraCardsByStory === false) {
            [1, 2, 3].forEach(function (era) {
                ids = ids.concat(ERA_CHARACTER_IDS[era] || []);
            });
            return ids;
        }
        var era = getCurrentEra();
        for (var e = 1; e <= era; e++) {
            ids = ids.concat(ERA_CHARACTER_IDS[e] || []);
        }
        return ids;
    }

    /** Retorna a era em que o personagem despertou (para exibir na carta). */
    function getCharacterEra(characterId) {
        return CHARACTER_ERA[characterId] || 1;
    }

    /** Texto de transição ao desbloquear Devia (Era 3). */
    function getDeviaTransitionText() {
        return 'O futuro chegou. Você é Devia. O Reino OIDC agora é o seu código.';
    }

    /** Devia é a Integradora Suprema (única que usa o poder de todos). */
    function isIntegradoraSuprema(characterId) {
        return characterId === 'devia';
    }

    /** Estado da linha do tempo: quais partes da história estão completas (para brilho). */
    function getTimelineState() {
        return {
            part1: getStoryPartDone(1),
            part2: getStoryPartDone(2),
            part3: getStoryPartDone(3)
        };
    }

    /** API pública no window para uso em super-trunfo e páginas de história */
    window.ReinoEras = {
        ERAS: ERAS,
        NARRATIVA_ERAS: NARRATIVA_ERAS,
        FOCO_TECNICO_ERAS: FOCO_TECNICO_ERAS,
        CHARACTER_ERA: CHARACTER_ERA,
        ERA_CHARACTER_IDS: ERA_CHARACTER_IDS,
        getCurrentEra: getCurrentEra,
        hasFreeCurriculum: hasFreeCurriculum,
        getNarrativaEra: getNarrativaEra,
        getFocoTecnicoEra: getFocoTecnicoEra,
        isEraUnlocked: isEraUnlocked,
        getUnlockedCharacterIds: getUnlockedCharacterIds,
        getCharacterEra: getCharacterEra,
        getStoryPartDone: getStoryPartDone,
        setStoryPartDone: setStoryPartDone,
        clearStoryPart: clearStoryPart,
        getFirstUnfinishedPart: getFirstUnfinishedPart,
        getDeviaTransitionText: getDeviaTransitionText,
        isIntegradoraSuprema: isIntegradoraSuprema,
        getTimelineState: getTimelineState
    };
})();
