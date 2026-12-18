// Lugares únicos: cada um tem a sua própria tabela de loot, radiação e perigos.
// Um lugar que está aqui usa esta tabela (ou soma estes achados especiais na cidade),
// e não apenas a tabela genérica do tipo dele (dados/tipos.js).
//
// A chave é o id do lugar em dados/locais.js.
// Formato: L('id_do_item', chance, min, max)
(function () {
  'use strict';

  const L = (item, chance, min, max) => ({ item, chance, qtd: [min, max === undefined ? min : max] });
  const V = (id, chance) => ({ id, chance });

  globalThis.LOCAIS_UNICOS = {
    // ---------------------------------------------------------------- Cidades únicas
    'prypiat': {
      nome: 'Prypiat',
      radiacao: 24,
      qtdPredios: 14,
      loot: [
        L('pecas_avancadas', 0.55, 2, 5), L('capacitor', 0.35, 1, 2), L('bateria_nuclear', 0.14, 1, 1),
        L('akm', 0.2, 1, 1), L('svd', 0.12, 1, 1), L('saiga12', 0.1, 1, 1),
        L('municao_fuzil_assalto', 0.6, 10, 24), L('municao_rifle', 0.5, 8, 18),
        L('pmg', 0.3, 1, 1), L('mascara_confortavel', 0.18, 1, 1), L('antibioticos', 0.5, 1, 3),
        L('balsamo', 0.28, 1, 2), L('farmacos', 0.25, 1, 2), L('cofre_grande', 0.25, 1, 1),
        L('livro', 0.65, 2, 4)
      ],
      veiculos: [V('gaz24_quebrado', 0.4), V('uaz469_quebrado', 0.35), V('kamaz_quebrado', 0.25)]
    },
    'chornobyl': {
      nome: 'Chornobyl',
      radiacao: 14,
      qtdPredios: 12,
      loot: [
        L('pecas_complexas', 0.6, 2, 5), L('pecas_automotivas', 0.65, 2, 6), L('diesel', 0.55, 800, 2800),
        L('gasolina', 0.55, 600, 2200), L('ak74', 0.22, 1, 1), L('municao_fuzil_assalto', 0.55, 8, 20),
        L('gp7', 0.3, 1, 1), L('antibioticos', 0.4, 1, 2), L('carvao_ativado', 0.7, 3, 8),
        L('kit_aco', 0.15, 1, 1), L('cofre_medio', 0.3, 1, 1)
      ],
      veiculos: [V('uaz469_quebrado', 0.35), V('gaz66_quebrado', 0.3), V('zil130_quebrado', 0.25)]
    },
    'poliske': {
      nome: 'Poliske',
      radiacao: 12,
      qtdPredios: 10,
      loot: [
        L('pecas_basicas', 0.65, 3, 8), L('pecas_complexas', 0.4, 1, 3), L('sucata_metal', 0.8, 9, 24),
        L('tijolo', 0.65, 6, 15), L('cimento', 0.35, 1, 2), L('gp5', 0.35, 1, 1),
        L('toz34', 0.2, 1, 1), L('cartucho_escopeta', 0.5, 4, 12), L('carne_enlatada', 0.5, 1, 3)
      ],
      veiculos: [V('vaz2101_quebrado', 0.35), V('uaz452_quebrada', 0.25)]
    },
    'slavutych': {
      nome: 'Slavutych',
      radiacao: 3,
      qtdPredios: 12,
      loot: [
        L('cabos_eletricos', 0.7, 5, 14), L('pecas_complexas', 0.5, 2, 4), L('pecas_avancadas', 0.25, 1, 2),
        L('pilha', 0.65, 2, 6), L('lanterna_pilha', 0.35, 1, 1), L('refletor', 0.18, 1, 1),
        L('antibioticos', 0.38, 1, 2), L('analgesico', 0.45, 1, 3), L('carne_enlatada', 0.6, 2, 4),
        L('livro', 0.6, 1, 3), L('mochila_turista', 0.2, 1, 1)
      ],
      veiculos: [V('gaz24_quebrado', 0.35), V('vaz2101_quebrado', 0.35)]
    },
    'chernihiv': {
      nome: 'Chernihiv',
      radiacao: 2,
      qtdPredios: 14,
      loot: [
        L('carne_enlatada', 0.65, 2, 4), L('agua_limpa', 0.6, 3, 6), L('farinha', 0.55, 2, 4),
        L('arroz', 0.5, 1, 3), L('municao_pistola', 0.55, 6, 16), L('cartucho_escopeta', 0.45, 4, 10),
        L('kit_ferro', 0.28, 1, 1), L('serra_metal', 0.22, 1, 1), L('gasolina', 0.6, 600, 2200),
        L('mochila_turista', 0.18, 1, 1), L('cofre_medio', 0.25, 1, 1)
      ],
      veiculos: [V('gaz24_quebrado', 0.3), V('zil130_quebrado', 0.25), V('kamaz_quebrado', 0.18)]
    },

    // ---------------------------------------------------------------- Aldeias únicas
    'kopachi': {
      nome: 'Kopachi',
      radiacao: 20,
      qtdPredios: 5,
      loot: [
        L('tijolo', 0.75, 6, 18), L('sucata_metal', 0.75, 8, 21), L('sucata_chumbo', 0.45, 2, 6),
        L('livro', 0.55, 1, 3), L('papel', 0.6, 5, 12), L('carvao_ativado', 0.55, 2, 5),
        L('gp4', 0.3, 1, 1), L('moedas_antigas', 0.35, 2, 8)
      ],
      veiculos: [V('bicicleta_quebrada', 0.45), V('zaz968_quebrado', 0.25)]
    },
    'zalissia': {
      nome: 'Zalissia',
      radiacao: 7,
      qtdPredios: 6,
      loot: [
        L('carne_enlatada', 0.55, 1, 3), L('bandagem_esteril', 0.6, 2, 4), L('fosforos', 0.65, 6, 15),
        L('municao_pistola', 0.45, 5, 12), L('cartucho_escopeta', 0.45, 3, 8), L('izh18', 0.25, 1, 1),
        L('aguardente', 0.4, 1, 2), L('gasolina', 0.45, 400, 1400), L('gp4', 0.25, 1, 1)
      ],
      veiculos: [V('motocicleta_quebrada', 0.35), V('uaz469_quebrado', 0.2)]
    },
    'paryshiv': {
      nome: 'Paryshiv',
      radiacao: 4,
      qtdPredios: 5,
      loot: [
        L('tronco', 0.65, 3, 8), L('tabua', 0.65, 5, 12), L('corda', 0.6, 3, 8),
        L('vara_pesca', 0.45, 1, 1), L('peixe_salgado', 0.5, 1, 3), L('sal', 0.55, 3, 8),
        L('lona', 0.4, 1, 3), L('machado_ferro', 0.28, 1, 1)
      ],
      veiculos: [V('bicicleta_quebrada', 0.35), V('motocicleta_quebrada', 0.22)]
    },

    // ---------------------------------------------------------------- Outros lugares únicos
    'usina': {
      nome: 'Usina de Chornobyl',
      especial: true,
      radiacao: 55,
      perigo: 0.5,
      loot: [
        L('bateria_nuclear', 0.4, 1, 1), L('capacitor', 0.65, 2, 4), L('pecas_avancadas', 0.8, 3, 8),
        L('liga_titanio', 0.6, 3, 8), L('aco', 0.75, 6, 15), L('cobre', 0.75, 6, 14),
        L('cabos_eletricos', 0.8, 9, 23), L('traje_protecao', 0.18, 1, 1), L('mascara_elite', 0.25, 1, 1),
        L('an94', 0.14, 1, 1), L('pkm', 0.1, 1, 1), L('farmacos', 0.6, 2, 4),
        L('balsamo', 0.5, 1, 3), L('cofre_grande', 0.5, 1, 1)
      ],
      veiculos: [V('kraz255_quebrado', 0.35), V('bav485_destroco', 0.3), V('mi8_quebrado', 0.25)]
    },
    'duga': {
      nome: 'Duga-1',
      especial: true,
      radiacao: 24,
      perigo: 0.42,
      loot: [
        L('cabos_eletricos', 0.9, 12, 30), L('cobre', 0.8, 5, 12), L('aluminio', 0.75, 5, 12),
        L('pecas_avancadas', 0.6, 2, 5), L('capacitor', 0.5, 1, 3), L('bateria_nuclear', 0.2, 1, 1),
        L('motor_eletrico_grande', 0.3, 1, 1), L('svd', 0.2, 1, 1), L('rpk74', 0.18, 1, 1),
        L('municao_rifle', 0.6, 10, 24), L('holofote', 0.25, 1, 1), L('cofre_grande', 0.35, 1, 1)
      ],
      veiculos: [V('gaz66_quebrado', 0.4), V('uaz469_quebrado', 0.35)]
    },
    'floresta-vermelha': {
      nome: 'Floresta Vermelha',
      especial: true,
      aberto: true,
      radiacao: 40,
      perigo: 0.48,
      loot: [
        L('fungos_medicinais', 0.8, 5, 12), L('ervas_raras', 0.75, 3, 7), L('linfa_mutante', 0.65, 2, 5),
        L('sangue_mutante', 0.55, 2, 4), L('quitina', 0.55, 4, 12), L('herbicida', 0.3, 1, 2),
        L('tronco', 0.5, 3, 6), L('musgo', 0.7, 5, 11)
      ]
    },
    'lago-resfriamento': {
      nome: 'Lago de resfriamento',
      aberto: true,
      radiacao: 18,
      perigo: 0.3,
      loot: [
        L('agua_suja', 0.95, 8, 18), L('peixe_fresco', 0.65, 2, 5), L('sucata_chumbo', 0.45, 3, 8),
        L('cabos_eletricos', 0.45, 3, 9), L('barril', 0.3, 1, 2), L('linfa_mutante', 0.35, 1, 3)
      ],
      veiculos: [V('bav485_destroco', 0.25)]
    },
    'deposito-buriakivka': {
      nome: 'Depósito Buriakivka',
      especial: true,
      radiacao: 36,
      perigo: 0.36,
      loot: [
        L('pecas_automotivas', 0.8, 4, 10), L('chumbo', 0.8, 200, 600), L('acido_sulfurico', 0.6, 2, 5),
        L('motor_diesel_quebrado', 0.4, 1, 1), L('bateria_carro_quebrada', 0.7, 1, 3),
        L('filtro_avancado', 0.45, 1, 3), L('diesel', 0.55, 1000, 3500), L('aco', 0.45, 3, 8)
      ],
      veiculos: [V('kamaz_quebrado', 0.45), V('kraz255_quebrado', 0.4), V('bav485_destroco', 0.3), V('t72_destroco', 0.25)]
    },
    'complexo-vektor': {
      nome: 'Complexo Vektor',
      especial: true,
      radiacao: 32,
      perigo: 0.38,
      loot: [
        L('pecas_avancadas', 0.65, 2, 5), L('liga_titanio', 0.45, 2, 5), L('minerio_titanio', 0.5, 3, 8),
        L('acido_sulfurico', 0.65, 2, 5), L('solucao_eletrolitica', 0.5, 1, 3), L('capacitor', 0.4, 1, 3),
        L('bateria_nuclear', 0.22, 1, 1), L('cimento', 0.5, 1, 3), L('soldador', 0.25, 1, 1)
      ],
      veiculos: [V('kraz255_quebrado', 0.35), V('kamaz_quebrado', 0.35)]
    },
    'deposito-pidlisnyi': {
      nome: 'Depósito Pidlisnyi',
      especial: true,
      radiacao: 42,
      perigo: 0.4,
      loot: [
        L('chumbo', 0.85, 250, 700), L('sucata_chumbo', 0.75, 5, 12), L('bateria_nuclear', 0.25, 1, 1),
        L('farmacos', 0.5, 1, 3), L('balsamo', 0.4, 1, 2), L('mascara_elite', 0.18, 1, 1),
        L('explosivo_plastico', 0.35, 1, 3), L('cofre_grande', 0.35, 1, 1)
      ]
    },
    'cemiterio-rozsokha': {
      nome: 'Cemitério de veículos de Rozsokha',
      especial: true,
      radiacao: 26,
      perigo: 0.34,
      loot: [
        L('pecas_aviacao', 0.85, 5, 14), L('pecas_automotivas', 0.85, 5, 14), L('turbina', 0.45, 1, 2),
        L('motor_diesel_quebrado', 0.5, 1, 2), L('motor_gasolina_quebrado', 0.5, 1, 2),
        L('liga_titanio', 0.4, 2, 6), L('aluminio', 0.75, 4, 12), L('sucata_aluminio', 0.85, 9, 27),
        L('diesel', 0.65, 1500, 5000), L('oleo_maquina', 0.75, 250, 800), L('bateria_carro', 0.3, 1, 2)
      ],
      veiculos: [
        V('mi8_quebrado', 0.85), V('bav485_destroco', 0.6), V('brdm2_destroco', 0.55),
        V('t72_destroco', 0.45), V('kraz255_quebrado', 0.5), V('gaz66_quebrado', 0.55)
      ]
    },
    'estacao-yaniv': {
      nome: 'Estação Yaniv',
      radiacao: 16,
      perigo: 0.3,
      loot: [
        L('diesel', 0.75, 1500, 4500), L('oleo_maquina', 0.75, 200, 600), L('aco', 0.55, 3, 8),
        L('ferro', 0.7, 4, 10), L('carvao', 0.75, 8, 21), L('pecas_complexas', 0.6, 2, 5),
        L('kit_aco', 0.25, 1, 1), L('serra_metal', 0.35, 1, 1), L('soldador', 0.22, 1, 1),
        L('bigorna', 0.18, 1, 1), L('motor_diesel_quebrado', 0.35, 1, 1)
      ],
      veiculos: [V('kamaz_quebrado', 0.4), V('zil130_quebrado', 0.45), V('uaz452_quebrada', 0.3)]
    },
    'posto-dytiatky': {
      nome: 'Posto Dytiatky',
      radiacao: 1,
      perigo: 0.12,
      loot: [
        L('agua_limpa', 0.7, 2, 5), L('carne_enlatada', 0.65, 1, 2), L('bandagem_esteril', 0.65, 1, 3),
        L('carvao_ativado', 0.55, 2, 4), L('fosforos', 0.7, 6, 15), L('lanterna_pilha', 0.4, 1, 1),
        L('pilha', 0.55, 1, 3), L('pe_cabra_ferro', 0.35, 1, 1), L('ferramentas_caseiras', 0.35, 1, 1),
        L('municao_pistola', 0.45, 5, 12), L('makarov', 0.22, 1, 1), L('respirador_caseiro', 0.4, 1, 1),
        L('gasolina', 0.45, 400, 1200)
      ],
      veiculos: [V('bicicleta_quebrada', 0.65), V('zaz968_quebrado', 0.25)]
    }
  };
})();
