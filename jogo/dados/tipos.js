// Tipos de local do mapa, prédios clicáveis das cidades e coleta por bioma.
//
// Formato de cada linha de loot (atalho L):
//   L('id_do_item', chance, min, max)
//   chance -> probabilidade de aparecer numa revista (0 a 1; 0.5 = 50%)
//   min/max -> quantidade quando aparece
//
// Todo local do mapa com o mesmo tipo usa a mesma tabela,
// exceto os lugares únicos (dados/unicos.js), que têm tabela própria.
// Assentamentos (cidade, cidade_fantasma, vila, vilarejo, aldeia_abandonada) geram
// uma Rua e prédios clicáveis a partir de PREDIOS_CIDADE.
(function () {
  'use strict';

  const ESC = '#1a1916';  // cor de fundo do ícone, usada para "recortar" desenhos
  const VERM = '#962e24';

  const ICONES = {
    cidade: '<rect x="3" y="9" width="4" height="8"/><rect x="8" y="4" width="4" height="13"/><rect x="13" y="11" width="4" height="6"/>',
    cidade_fantasma: '<path d="M3 17V9h4v8zM8 17V7l2-2 2 3v9zM13 17v-6l2 1 2-1v6z"/>',
    vila: '<path d="M3 10 10 4l7 6v7h-5v-4H8v4H3z"/>',
    vilarejo: '<path d="M5 11l5-4.5 5 4.5v5H5z"/>',
    aldeia_abandonada: '<path d="M3 10 10 4l3 2.6-2 2.4 3 1-1 2 4-1V17H3z"/>',
    usina: '<path d="M10 10 4.8 1A10.4 10.4 0 0 1 15.2 1z"/><path d="M10 10h10.4a10.4 10.4 0 0 1-5.2 9z"/><path d="M10 10 4.8 19A10.4 10.4 0 0 1-.4 10z"/><circle cx="10" cy="10" r="2.6" fill="' + ESC + '"/><circle cx="10" cy="10" r="1.6"/>',
    radar: '<g stroke="currentColor" stroke-width="2"><path d="M10 2v16"/><path d="M4 5h12M4 10h12M4 15h12" stroke-width="1.6"/></g>',
    base_militar: '<path d="M10 2.5l2.2 4.9 5.3.5-4 3.5 1.2 5.2L10 13.9l-4.7 2.7 1.2-5.2-4-3.5 5.3-.5z"/>',
    posto_controle: '<rect x="1" y="7" width="18" height="6"/><rect x="5" y="7" width="3" height="6" fill="' + VERM + '"/><rect x="11" y="7" width="3" height="6" fill="' + VERM + '"/>',
    bunker: '<path d="M2 16h16v-2a8 8 0 0 0-16 0z"/><rect x="8" y="10" width="4" height="6" fill="' + ESC + '"/>',
    deposito_radioativo: '<rect x="5" y="2.5" width="10" height="15" rx="2"/><path d="M5 6.5h10M5 13.5h10" stroke="' + ESC + '" stroke-width="1.2"/><circle cx="10" cy="10" r="2.2" fill="' + ESC + '"/><circle cx="10" cy="10" r="1"/>',
    cemiterio_veiculos: '<path d="M2 14v-3.5l2-1L6.5 5h7L16 9.5l2 1V14z"/><path d="M7.3 9.3 8.6 6.6h2.8l1.3 2.7z" fill="' + ESC + '"/><circle cx="6" cy="14.5" r="2.2"/><circle cx="14" cy="14.5" r="2.2"/><circle cx="6" cy="14.5" r=".9" fill="' + ESC + '"/><circle cx="14" cy="14.5" r=".9" fill="' + ESC + '"/>',
    estacao_trem: '<g stroke="currentColor" fill="none"><path d="M7 2 5 18M13 2l2 16" stroke-width="1.8"/><path d="M5.6 5h8.8M5 10h10M4.4 15h11.2" stroke-width="1.5"/></g>',
    porto: '<g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="4.5" r="1.8"/><path d="M10 6.5V17M6.5 9h7M4 12a6 5 0 0 0 12 0"/></g>',
    aerodromo: '<path d="M10 2c.8 0 1.2.8 1.2 2v4l6 3.5V13l-6-2v4l2 1.5V18L10 17l-3.2 1v-1.5l2-1.5v-4l-6 2v-1.5l6-3.5V4c0-1.2.4-2 1.2-2z"/>',
    posto_gasolina: '<path d="M4 3h8v14H4z"/><rect x="5.5" y="5" width="5" height="4" fill="' + ESC + '"/><path d="M12 7h2l2 2v6a1.5 1.5 0 0 1-3 0v-3h-1" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    fabrica: '<path d="M2 17V9l4 3V9l4 3V9l4 3V3h3v14z"/>',
    subestacao: '<path d="M11 2 4 11h5l-2 7 8-10h-5l2-6z"/>',
    torre_radio: '<path d="M10 7 6.2 18H8l.7-2.2h2.6L12 18h1.8zm-.8 7 .8-2.6.8 2.6z"/><g fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6.8 6.2a4.5 4.5 0 0 1 6.4 0M4.6 4a7.6 7.6 0 0 1 10.8 0"/></g>',
    lixao: '<path d="M2 17l3-6 2 2 3-6 3 5 2-2 3 7z"/>',
    hospital: '<path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z"/>',
    bombeiros: '<path d="M10 2c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"/>',
    riacho: '<path d="M2 11c2-3 4 3 6 0s4-3 6 0 3 1.5 4 0" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    rio: '<g fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 6c2-2.4 4 2.4 6 0s4-2.4 6 0 3 1.2 4 0M2 10.5c2-2.4 4 2.4 6 0s4-2.4 6 0 3 1.2 4 0M2 15c2-2.4 4 2.4 6 0s4-2.4 6 0 3 1.2 4 0"/></g>',
    lago: '<path d="M10 2c3 4.5 5.5 7.5 5.5 10.5a5.5 5.5 0 0 1-11 0C4.5 9.5 7 6.5 10 2z"/>',
    pantano: '<g stroke="currentColor" stroke-width="1.6" fill="none"><path d="M6 17V8M10 17V5M14 17V9M2 17h16"/></g><ellipse cx="6" cy="7" rx="1.3" ry="2.5"/><ellipse cx="10" cy="4" rx="1.3" ry="2.5"/><ellipse cx="14" cy="8" rx="1.3" ry="2.5"/>',
    fazenda: '<path d="M2 9l8-6 8 6v8H2z"/><path d="M7 17v-6h6v6M7 11l6 6M13 11l-6 6" fill="none" stroke="' + ESC + '" stroke-width="1.3"/>',
    cabana_cacador: '<path d="M10 3 2 17h16z"/><path d="M10 10l-2.5 7h5z" fill="' + ESC + '"/>',
    torre_vigia: '<path d="M6 3h8v4H6z"/><path d="M7 7 5 18M13 7l2 11M6.4 11h7.2M5.8 15h8.4" stroke="currentColor" stroke-width="1.6" fill="none"/>',
    madeireira: '<circle cx="6" cy="13" r="3.3"/><circle cx="14" cy="13" r="3.3"/><circle cx="10" cy="7" r="3.3"/><g fill="' + ESC + '"><circle cx="6" cy="13" r="1"/><circle cx="14" cy="13" r="1"/><circle cx="10" cy="7" r="1"/></g>',
    pedreira: '<path d="M3 7c4-4 10-4 14 0-4-2-10-2-14 0z"/><path d="M9.2 6h1.6v12H9.2z"/>',
    colonia_ferias: '<path d="M5 2h1.6v16H5z"/><path d="M6.6 3h9l-2 3 2 3h-9z"/>',
    floresta_vermelha: '<path d="M10 2 5 9h3l-4 5h5v4h2v-4h5l-4-5h3z"/>',
    acampamento_saqueadores: '<path d="M10 2.5c-4 0-6.5 2.7-6.5 6.3 0 2.3 1 3.7 2.5 4.5V16h2v-1.5h1V16h2v-1.5h1V16h2v-2.7c1.5-.8 2.5-2.2 2.5-4.5 0-3.6-2.5-6.3-6.5-6.3z"/><circle cx="7.5" cy="9" r="1.7" fill="' + ESC + '"/><circle cx="12.5" cy="9" r="1.7" fill="' + ESC + '"/>'
  };

  const L = (item, chance, min, max) => ({ item, chance, qtd: [min, max === undefined ? min : max] });
  const V = (id, chance) => ({ id, chance });
  const B = (ferramenta, texto, chance) => ({ ferramenta, texto, chance });

  // ======================================================================== Prédios clicáveis das cidades (Seção 8)
  const PREDIOS_CIDADE = {
    rua: {
      nome: 'Rua e Calçadas',
      icone: '🛣️',
      aberto: true, // céu aberto: luz natural de dia, radiação normal (1x)
      tempoMin: 15,
      perigo: 0.14,
      inimigos: ['rato_mutante', 'cao_selvagem', 'saqueador'],
      loot: [
        L('graveto', 0.65, 2, 6),
        L('pedra', 0.55, 2, 5),
        L('sucata_metal', 0.5, 3, 9),
        L('lata', 0.45, 2, 5),
        L('garrafa', 0.4, 2, 3),
        L('trapos', 0.4, 2, 5),
        L('papel', 0.35, 2, 6),
        L('parafuso', 0.2, 2, 5),
        L('carne_rato', 0.25, 1, 2)
      ],
      veiculos: [
        V('bicicleta_quebrada', 0.35),
        V('motocicleta_quebrada', 0.22),
        V('zaz968_quebrado', 0.22),
        V('vaz2101_quebrado', 0.18),
        V('gaz24_quebrado', 0.12),
        V('uaz469_quebrado', 0.1),
        V('uaz452_quebrada', 0.08),
        V('gaz66_quebrado', 0.05)
      ],
      bloqueios: []
    },

    casa_intacta: {
      nome: 'Casa Intacta',
      icone: '🏠',
      tempoMin: 20,
      perigo: 0.16,
      inimigos: ['rato_mutante', 'saqueador', 'cao_selvagem'],
      loot: [
        L('carne_enlatada', 0.55, 1, 2),
        L('macarrao', 0.45, 1, 2),
        L('arroz', 0.38, 1, 2),
        L('farinha', 0.35, 1, 2),
        L('sal', 0.45, 2, 5),
        L('acucar', 0.4, 1, 3),
        L('temperos', 0.32, 1, 2),
        L('torradas', 0.42, 1, 3),
        L('leite_condensado', 0.22, 1, 2),
        L('agua_limpa', 0.4, 2, 3),
        L('roupas_caseiras', 0.3, 1, 1),
        L('trapos_limpos', 0.55, 3, 8),
        L('panela', 0.28, 1, 1),
        L('linha', 0.6, 5, 12),
        L('agulha', 0.35, 1, 2),
        L('sabao', 0.42, 1, 2),
        L('fosforos', 0.55, 5, 15),
        L('vela_lata', 0.25, 1, 2),
        L('pilha', 0.3, 1, 3),
        L('lanterna_pilha', 0.16, 1, 1),
        L('gazua', 0.14, 1, 2),
        L('faca_ferro', 0.12, 1, 1),
        L('tapete', 0.05, 1, 1),
        L('carvao_ativado', 0.15, 1, 2)
      ],
      veiculos: [V('bicicleta_quebrada', 0.18), V('zaz968_quebrado', 0.1)],
      bloqueios: [
        B('Pé de Cabra', 'Porta barricada com tábuas', 0.28),
        B('Gazua', 'Porta trancada na chave', 0.22)
      ]
    },

    ruinas: {
      nome: 'Ruínas',
      icone: '🏚️',
      tempoMin: 20,
      perigo: 0.18,
      inimigos: ['rato_mutante', 'cao_selvagem', 'cao_radioativo'],
      loot: [
        L('lenha', 0.65, 3, 8),
        L('tabua', 0.48, 2, 6),
        L('graveto', 0.7, 3, 9),
        L('tijolo', 0.65, 5, 14),
        L('tijolo_refratario', 0.22, 1, 4),
        L('sucata_metal', 0.72, 6, 18),
        L('trapos', 0.6, 3, 9),
        L('prego', 0.5, 3, 12),
        L('pedra', 0.55, 3, 8),
        L('cano_ferro', 0.25, 1, 2),
        L('arame', 0.35, 2, 6),
        L('carvao', 0.3, 2, 6),
        L('cinzas', 0.35, 1, 3),
        L('moedas_antigas', 0.14, 1, 4)
      ],
      veiculos: [],
      bloqueios: [
        B('Pá', 'Soterrado por escombros pesados', 0.32),
        B('Machado', 'Vigas desabadas bloqueando o cômodo', 0.24)
      ]
    },

    farmacia_hospital: {
      nome: 'Farmácia / Clínica',
      icone: '➕',
      tempoMin: 25,
      perigo: 0.22,
      inimigos: ['saqueador', 'cao_radioativo', 'sanguessuga'],
      loot: [
        L('bandagem_esteril', 0.68, 1, 4),
        L('carvao_ativado', 0.62, 2, 5),
        L('pocao_desintoxicante', 0.3, 1, 2),
        L('pomada_curativa', 0.32, 1, 2),
        L('analgesico', 0.35, 1, 2),
        L('antibioticos', 0.26, 1, 2),
        L('estimulante', 0.16, 1, 1),
        L('balsamo', 0.08, 1, 1),
        L('alcool', 0.52, 100, 350),
        L('salitre', 0.45, 2, 6),
        L('enxofre', 0.42, 2, 6),
        L('acido_sulfurico', 0.18, 1, 2),
        L('capsula_quimica', 0.35, 1, 4),
        L('agua_destilada', 0.35, 1, 3),
        L('respirador_caseiro', 0.32, 1, 1),
        L('gp4', 0.2, 1, 1),
        L('gp5', 0.12, 1, 1),
        L('vidro', 0.4, 1, 3),
        L('sabao', 0.35, 1, 2)
      ],
      veiculos: [V('uaz452_quebrada', 0.12)],
      bloqueios: [
        B('Gazua', 'Estoque farmacêutico trancado', 0.34),
        B('Pé de Cabra', 'Porta metálica do depósito travada', 0.25),
        B('Herbicida', 'Raízes tóxicas tomando o corredor', 0.12)
      ]
    },

    delegacia_militar: {
      nome: 'Delegacia / Posto Militar',
      icone: '🛡️',
      tempoMin: 30,
      perigo: 0.32,
      inimigos: ['bandido_armado', 'mercenario', 'mutante_zona'],
      loot: [
        L('municao_pistola', 0.62, 5, 16),
        L('cartucho_escopeta', 0.48, 3, 10),
        L('municao_fuzil_assalto', 0.42, 6, 18),
        L('municao_rifle', 0.3, 4, 10),
        L('polvora', 0.55, 6, 18),
        L('pecas_arma', 0.5, 1, 4),
        L('espoleta', 0.45, 3, 10),
        L('capsula', 0.42, 3, 10),
        L('capsula_fuzil', 0.35, 3, 8),
        L('estojo_escopeta', 0.35, 2, 6),
        L('makarov', 0.24, 1, 1),
        L('nagant', 0.18, 1, 1),
        L('izh18', 0.2, 1, 1),
        L('pps43', 0.16, 1, 1),
        L('mosin_quebrado', 0.22, 1, 1),
        L('toz34', 0.12, 1, 1),
        L('aks74u', 0.12, 1, 1),
        L('ak74', 0.08, 1, 1),
        L('granada_polvora', 0.18, 1, 2),
        L('colete_caseiro', 0.22, 1, 1),
        L('uniforme_reforcado', 0.22, 1, 1),
        L('uniforme_blindado', 0.12, 1, 1),
        L('roupa_militar', 0.42, 1, 2),
        L('gp5', 0.2, 1, 1),
        L('gp7', 0.1, 1, 1),
        L('pa_sapador', 0.18, 1, 1),
        L('cofre_pequeno', 0.26, 1, 1),
        L('cofre_medio', 0.14, 1, 1),
        L('cofre_grande', 0.06, 1, 1),
        L('carvao_ativado', 0.3, 1, 3)
      ],
      veiculos: [V('uaz469_quebrado', 0.22), V('gaz66_quebrado', 0.12)],
      bloqueios: [
        B('Serra', 'Grade de ferro da sala de armas', 0.38),
        B('Gazua', 'Fechadura reforçada do paiol', 0.25),
        B('Explosivo Plástico', 'Porta blindada travada por dentro', 0.12)
      ]
    },

    garagem_oficina: {
      nome: 'Garagem / Oficina',
      icone: '🔧',
      tempoMin: 25,
      perigo: 0.2,
      inimigos: ['saqueador', 'cao_selvagem', 'bandido_armado'],
      loot: [
        L('gasolina', 0.62, 400, 1800),
        L('diesel', 0.38, 500, 2200),
        L('oleo_maquina', 0.6, 80, 300),
        L('pecas_bicicleta', 0.42, 1, 3),
        L('pecas_moto', 0.4, 1, 3),
        L('pecas_automotivas', 0.52, 1, 5),
        L('bateria_carro_quebrada', 0.38, 1, 1),
        L('bateria_carro', 0.1, 1, 1),
        L('vela_ignicao', 0.48, 1, 4),
        L('pneu', 0.35, 1, 2),
        L('pecas_borracha', 0.5, 2, 6),
        L('cabos_eletricos', 0.42, 2, 6),
        L('mangueira', 0.3, 2, 3),
        L('tanque_moto', 0.15, 1, 1),
        L('arame', 0.5, 3, 9),
        L('parafuso', 0.55, 5, 12),
        L('mola', 0.38, 2, 6),
        L('fita_isolante', 0.52, 3, 9),
        L('carrinho_construcao', 0.08, 1, 1),
        L('ferramentas_caseiras', 0.22, 1, 1),
        L('pe_cabra_ferro', 0.2, 1, 1),
        L('kit_ferro', 0.14, 1, 1),
        L('serra_metal', 0.12, 1, 1),
        L('lanterna_bateria', 0.14, 1, 1),
        L('motor_gasolina_quebrado', 0.12, 1, 1)
      ],
      veiculos: [
        V('motocicleta_quebrada', 0.3),
        V('zaz968_quebrado', 0.28),
        V('vaz2101_quebrado', 0.25),
        V('gaz24_quebrado', 0.18),
        V('uaz469_quebrado', 0.15),
        V('uaz452_quebrada', 0.14),
        V('zil130_quebrado', 0.1),
        V('kamaz_quebrado', 0.06)
      ],
      bloqueios: [
        B('Pé de Cabra', 'Portão basculante emperrado', 0.38),
        B('Serra', 'Cadeado pesado na oficina', 0.2)
      ]
    },

    obra_fabrica: {
      nome: 'Loja de Materiais / Obra',
      icone: '🏗️',
      tempoMin: 25,
      perigo: 0.22,
      inimigos: ['saqueador', 'bandido_armado', 'cao_radioativo'],
      loot: [
        L('prego', 0.68, 6, 21),
        L('parafuso', 0.65, 6, 18),
        L('fita_isolante', 0.6, 3, 11),
        L('cola', 0.5, 2, 6),
        L('lixa', 0.45, 1, 4),
        L('cabos_eletricos', 0.52, 3, 9),
        L('cimento', 0.28, 1, 2),
        L('pecas_basicas', 0.45, 2, 6),
        L('pecas_complexas', 0.22, 1, 2),
        L('chapa_metal', 0.4, 1, 3),
        L('cano_ferro', 0.42, 1, 3),
        L('sucata_aluminio', 0.35, 2, 6),
        L('sucata_cobre', 0.32, 2, 6),
        L('aluminio', 0.18, 1, 3),
        L('cobre', 0.16, 1, 3),
        L('plastico', 0.42, 3, 8),
        L('lona', 0.28, 1, 3),
        L('barril', 0.12, 1, 1),
        L('carrinho_construcao', 0.3, 1, 1),
        L('motor_motosserra', 0.12, 1, 1),
        L('motor_eletrico', 0.1, 1, 1),
        L('pilha', 0.35, 1, 4),
        L('lanterna_dinamo', 0.16, 1, 1),
        L('refletor', 0.08, 1, 1),
        L('soldador', 0.07, 1, 1),
        L('fole', 0.12, 1, 1)
      ],
      veiculos: [V('zil130_quebrado', 0.12), V('kamaz_quebrado', 0.08)],
      bloqueios: [
        B('Pé de Cabra', 'Caixotes industriais lacrados', 0.3),
        B('Serra', 'Grade do almoxarifado técnico', 0.25)
      ]
    },

    escola_biblioteca: {
      nome: 'Escola / Biblioteca',
      icone: '📚',
      tempoMin: 20,
      perigo: 0.15,
      inimigos: ['rato_mutante', 'saqueador'],
      loot: [
        L('livro', 0.65, 1, 3),
        L('revista', 0.72, 1, 4),
        L('papel', 0.78, 5, 15),
        L('cola', 0.55, 2, 6),
        L('fita_isolante', 0.4, 2, 5),
        L('trapos_limpos', 0.38, 2, 6),
        L('linha', 0.35, 3, 9),
        L('mochila_simples', 0.2, 1, 1),
        L('mochila_turista', 0.07, 1, 1),
        L('pilha', 0.28, 1, 3),
        L('fosforos', 0.35, 3, 9),
        L('torradas', 0.28, 1, 2),
        L('maca', 0.25, 2, 3)
      ],
      veiculos: [V('bicicleta_quebrada', 0.48)],
      bloqueios: [
        B('Pé de Cabra', 'Sala da direção trancada', 0.24),
        B('Fogo', 'Mofo espesso e ninhos bloqueando o arquivo', 0.16)
      ]
    }
  };

  // ======================================================================== Coleta em mapa aberto (biomas de terreno.js)
  const BIOMAS_COLETA = {
    floresta: {
      nome: 'Floresta',
      icone: '🌲',
      tempoMin: 20,
      perigo: 0.18,
      inimigos: ['lobo', 'javali', 'urso'],
      loot: [
        L('graveto', 0.85, 3, 9),
        L('graveto_longo', 0.55, 2, 5),
        L('lenha', 0.5, 2, 5),
        L('tronco', 0.35, 2, 3),
        L('cogumelo', 0.55, 2, 6),
        L('fungos_medicinais', 0.22, 2, 3),
        L('morango', 0.38, 2, 6),
        L('maca', 0.28, 2, 5),
        L('musgo', 0.45, 2, 6),
        L('ervas', 0.48, 2, 6),
        L('ervas_raras', 0.12, 1, 2),
        L('urtiga', 0.35, 2, 5),
        L('mel', 0.1, 1, 1),
        L('silex', 0.28, 2, 3),
        // animais (caça/carcaça), até o combate voltar
        L('carne_crua', 0.3, 1, 2),
        L('carne_gordurosa', 0.18, 1, 2),
        L('pele_crua', 0.25, 1, 1),
        L('gordura', 0.15, 1, 2),
        L('ossos', 0.3, 1, 2),
        L('pele_grossa', 0.06, 1, 1)
      ]
    },
    campo: {
      nome: 'Campo Aberto',
      icone: '🌾',
      tempoMin: 15,
      perigo: 0.12,
      inimigos: ['rato_mutante', 'cao_selvagem', 'javali'],
      loot: [
        L('graveto', 0.65, 2, 6),
        L('pedra', 0.6, 2, 5),
        L('silex', 0.42, 2, 5),
        L('terra', 0.55, 2, 5),
        L('fibras', 0.55, 3, 9),
        L('dente_leao', 0.5, 3, 8),
        L('tanchagem', 0.42, 2, 6),
        L('urtiga', 0.38, 2, 5),
        L('ervas', 0.45, 2, 6),
        L('trigo', 0.2, 2, 5),
        L('milho', 0.18, 2, 5),
        L('batata', 0.18, 2, 5),
        L('ovo', 0.14, 1, 2),
        // animais (caça/carcaça), até o combate voltar
        L('carne_crua', 0.2, 1, 2),
        L('carne_gordurosa', 0.1, 1, 2),
        L('pele_crua', 0.15, 1, 1),
        L('gordura', 0.08, 1, 1),
        L('ossos', 0.25, 1, 2)
      ]
    },
    pantano: {
      nome: 'Pântano',
      icone: '🌿',
      tempoMin: 25,
      perigo: 0.26,
      inimigos: ['sanguessuga', 'javali_mutante', 'cao_radioativo'],
      loot: [
        L('agua_suja', 0.85, 3, 8),
        L('musgo', 0.7, 3, 9),
        L('oxicoco', 0.55, 5, 12),
        L('cogumelo', 0.5, 3, 8),
        L('fungos_medicinais', 0.35, 2, 5),
        L('ervas', 0.5, 3, 8),
        L('ervas_raras', 0.22, 1, 3),
        L('terra', 0.5, 2, 6),
        L('graveto', 0.55, 2, 6),
        // animais (caça/carcaça), até o combate voltar
        L('carne_cobra', 0.3, 1, 2),
        L('carne_gordurosa', 0.12, 1, 2),
        L('gordura', 0.1, 1, 1),
        L('ossos', 0.2, 1, 2)
      ]
    },
    estrada: {
      nome: 'Beira de Estrada',
      icone: '🛣️',
      tempoMin: 15,
      perigo: 0.14,
      inimigos: ['cao_selvagem', 'saqueador'],
      loot: [
        L('pedra', 0.65, 2, 6),
        L('silex', 0.4, 2, 3),
        L('sucata_metal', 0.48, 2, 8),
        L('garrafa', 0.38, 2, 3),
        L('lata', 0.42, 2, 5),
        L('trapos', 0.35, 2, 5),
        L('pecas_borracha', 0.22, 2, 3),
        L('parafuso', 0.25, 2, 5)
      ]
    },
    agua: {
      nome: 'Margem d\'Água',
      icone: '💧',
      tempoMin: 20,
      perigo: 0.1,
      inimigos: ['rato_mutante', 'sanguessuga'],
      loot: [
        L('agua_suja', 0.95, 5, 12),
        L('peixe_fresco', 0.35, 1, 3),
        L('pedra', 0.6, 2, 5),
        L('silex', 0.45, 2, 5),
        L('terra', 0.5, 2, 5),
        L('musgo', 0.4, 2, 5)
      ]
    }
  };

  // ======================================================================== 34 Tipos de local do mapa
  globalThis.TIPOS_LOCAIS = {
    // ------------------------------------------------------------ assentamentos (abrem visão de cidade com prédios)
    cidade: {
      nome: 'Cidade', grupo: 'assentamento', nivel: 1,
      assentamento: true, qtdPredios: 11, radiacao: 5, perigo: 0.22,
      prediosPool: ['casa_intacta', 'casa_intacta', 'ruinas', 'ruinas', 'farmacia_hospital', 'delegacia_militar', 'garagem_oficina', 'garagem_oficina', 'obra_fabrica', 'obra_fabrica', 'escola_biblioteca'],
      loot: [
        L('carne_enlatada', 0.5, 1, 2), L('sucata_metal', 0.7, 5, 15), L('trapos_limpos', 0.5, 3, 8),
        L('fosforos', 0.5, 5, 12), L('bandagem_esteril', 0.4, 1, 3), L('gasolina', 0.4, 300, 1200)
      ]
    },
    cidade_fantasma: {
      nome: 'Cidade abandonada', grupo: 'assentamento', nivel: 1,
      assentamento: true, qtdPredios: 13, radiacao: 14, perigo: 0.32,
      prediosPool: ['ruinas', 'ruinas', 'casa_intacta', 'farmacia_hospital', 'farmacia_hospital', 'delegacia_militar', 'delegacia_militar', 'garagem_oficina', 'obra_fabrica', 'obra_fabrica', 'escola_biblioteca', 'escola_biblioteca', 'garagem_oficina'],
      loot: [
        L('sucata_metal', 0.75, 8, 21), L('pecas_complexas', 0.35, 1, 3), L('antibioticos', 0.3, 1, 2),
        L('gp5', 0.25, 1, 1), L('municao_fuzil_assalto', 0.35, 5, 15), L('livro', 0.45, 1, 3)
      ]
    },
    vila: {
      nome: 'Vila', grupo: 'assentamento', nivel: 3,
      assentamento: true, qtdPredios: 7, radiacao: 2, perigo: 0.16,
      prediosPool: ['casa_intacta', 'casa_intacta', 'ruinas', 'garagem_oficina', 'farmacia_hospital', 'obra_fabrica', 'escola_biblioteca'],
      loot: [
        L('carne_enlatada', 0.45, 1, 2), L('farinha', 0.4, 1, 2), L('fosforos', 0.5, 3, 9),
        L('prego', 0.5, 3, 12), L('lenha', 0.55, 3, 8), L('sabao', 0.35, 1, 2)
      ]
    },
    vilarejo: {
      nome: 'Vilarejo', grupo: 'assentamento', nivel: 4,
      assentamento: true, qtdPredios: 4, radiacao: 1, perigo: 0.12,
      prediosPool: ['casa_intacta', 'casa_intacta', 'ruinas', 'garagem_oficina', 'escola_biblioteca'],
      loot: [
        L('batata', 0.45, 3, 8), L('lenha', 0.6, 3, 8), L('trapos', 0.55, 3, 8),
        L('fosforos', 0.45, 3, 9), L('sal', 0.4, 2, 5), L('panela', 0.22, 1, 1)
      ]
    },
    aldeia_abandonada: {
      nome: 'Aldeia abandonada', grupo: 'assentamento', nivel: 2,
      assentamento: true, qtdPredios: 5, radiacao: 6, perigo: 0.2,
      prediosPool: ['ruinas', 'ruinas', 'casa_intacta', 'garagem_oficina', 'obra_fabrica', 'farmacia_hospital'],
      loot: [
        L('lenha', 0.65, 3, 9), L('tijolo', 0.6, 5, 12), L('sucata_metal', 0.65, 5, 15),
        L('moedas_antigas', 0.25, 2, 6), L('trapos', 0.55, 3, 8), L('garrafa', 0.45, 2, 5)
      ]
    },

    // ------------------------------------------------------------ lugares da usina e da Zona (resetam em ~28 dias)
    usina: {
      nome: 'Usina nuclear', grupo: 'radiacao', nivel: 1,
      especial: true, radiacao: 45, perigo: 0.45, inimigos: ['mercenario', 'mutante_zona', 'sanguessuga'],
      bloqueios: [B('Serra', 'Comporta de contenção travada', 0.5), B('Gazua', 'Painel de controle blindado', 0.4)],
      loot: [
        L('pecas_avancadas', 0.65, 2, 6), L('capacitor', 0.45, 1, 3), L('bateria_nuclear', 0.25, 1, 1),
        L('liga_titanio', 0.4, 2, 6), L('aco', 0.6, 4, 12), L('cobre', 0.65, 4, 10),
        L('cabos_eletricos', 0.7, 6, 15), L('traje_protecao', 0.1, 1, 1), L('mascara_elite', 0.14, 1, 1),
        L('farmacos', 0.45, 1, 3), L('balsamo', 0.35, 1, 2), L('cofre_grande', 0.35, 1, 1)
      ]
    },
    radar: {
      nome: 'Radar', grupo: 'militar', nivel: 1,
      especial: true, radiacao: 22, perigo: 0.38, inimigos: ['mercenario', 'bandido_armado', 'mutante_zona'],
      bloqueios: [B('Pé de Cabra', 'Escotilha técnica da antena', 0.4), B('Gazua', 'Sala de comando trancada', 0.35)],
      loot: [
        L('cabos_eletricos', 0.8, 8, 21), L('cobre', 0.65, 3, 9), L('aluminio', 0.6, 3, 8),
        L('pecas_avancadas', 0.45, 1, 4), L('capacitor', 0.35, 1, 2), L('motor_eletrico', 0.3, 1, 1),
        L('svd', 0.12, 1, 1), L('ak74', 0.22, 1, 1), L('municao_rifle', 0.45, 6, 16),
        L('cofre_medio', 0.3, 1, 1)
      ]
    },
    deposito_radioativo: {
      nome: 'Depósito radioativo', grupo: 'radiacao', nivel: 2,
      especial: true, radiacao: 34, perigo: 0.35, inimigos: ['cao_radioativo', 'javali_mutante', 'mutante_zona'],
      bloqueios: [B('Serra', 'Contêiner selado com barras de aço', 0.45)],
      loot: [
        L('chumbo', 0.75, 150, 500), L('sucata_chumbo', 0.65, 3, 9), L('acido_sulfurico', 0.55, 1, 4),
        L('solucao_eletrolitica', 0.4, 1, 3), L('bateria_nuclear', 0.15, 1, 1), L('barril', 0.35, 1, 2),
        L('filtro_avancado', 0.4, 1, 2), L('pmg', 0.22, 1, 1), L('farmacos', 0.3, 1, 2),
        L('pecas_complexas', 0.5, 2, 5)
      ]
    },
    cemiterio_veiculos: {
      nome: 'Cemitério de veículos', grupo: 'industrial', nivel: 3,
      radiacao: 18, perigo: 0.26, inimigos: ['cao_radioativo', 'bandido_armado', 'sanguessuga'],
      veiculos: [
        V('gaz66_quebrado', 0.45), V('zil130_quebrado', 0.45), V('kamaz_quebrado', 0.35),
        V('kraz255_quebrado', 0.25), V('uaz469_quebrado', 0.4), V('uaz452_quebrada', 0.38),
        V('bav485_destroco', 0.22), V('brdm2_destroco', 0.2), V('mi8_quebrado', 0.15)
      ],
      loot: [
        L('pecas_automotivas', 0.8, 3, 9), L('pecas_aviacao', 0.35, 2, 6), L('sucata_metal', 0.85, 15, 38),
        L('sucata_aluminio', 0.65, 5, 15), L('bateria_carro_quebrada', 0.6, 1, 3), L('pneu', 0.55, 1, 4),
        L('diesel', 0.5, 800, 3000), L('oleo_maquina', 0.65, 150, 500), L('motor_diesel_quebrado', 0.28, 1, 1),
        L('motor_gasolina_quebrado', 0.32, 1, 1), L('turbina', 0.1, 1, 1)
      ]
    },
    floresta_vermelha: {
      nome: 'Floresta morta', grupo: 'radiacao', nivel: 2,
      especial: true, aberto: true, radiacao: 32, perigo: 0.42, inimigos: ['javali_mutante', 'cao_radioativo', 'mutante_zona', 'sanguessuga'],
      bloqueios: [B('Herbicida', 'Cipós mutantes bloqueando a clareira', 0.35)],
      loot: [
        L('fungos_medicinais', 0.7, 3, 9), L('ervas_raras', 0.65, 2, 5), L('linfa_mutante', 0.55, 1, 4),
        L('sangue_mutante', 0.45, 1, 3), L('quitina', 0.45, 3, 10), L('lenha', 0.6, 3, 9),
        L('tronco', 0.45, 2, 5), L('musgo', 0.6, 3, 9)
      ]
    },

    // ------------------------------------------------------------ militar
    base_militar: {
      nome: 'Base militar', grupo: 'militar', nivel: 2,
      especial: true, radiacao: 6, perigo: 0.38, inimigos: ['bandido_armado', 'mercenario', 'mutante_zona'],
      veiculos: [V('uaz469_quebrado', 0.38), V('gaz66_quebrado', 0.35), V('kraz255_quebrado', 0.18), V('t72_destroco', 0.2), V('bav485_destroco', 0.16)],
      bloqueios: [B('Serra', 'Portão reforçado do arsenal', 0.42), B('Explosivo Plástico', 'Bunker de munições selado', 0.2)],
      loot: [
        L('municao_fuzil_assalto', 0.7, 10, 28), L('municao_rifle', 0.55, 8, 20), L('municao_pistola', 0.6, 10, 24),
        L('cartucho_escopeta', 0.5, 6, 14), L('pg7', 0.12, 1, 2), L('polvora', 0.65, 10, 25),
        L('pecas_arma', 0.68, 2, 6), L('ak74', 0.24, 1, 1), L('akm', 0.16, 1, 1),
        L('rpk74', 0.12, 1, 1), L('svd', 0.08, 1, 1), L('rpg7', 0.05, 1, 1),
        L('uniforme_blindado', 0.26, 1, 1), L('gp7', 0.25, 1, 1), L('pmg', 0.18, 1, 1),
        L('mochila_expedicao', 0.08, 1, 1), L('explosivo_plastico', 0.2, 1, 2), L('cofre_medio', 0.3, 1, 1),
        L('cofre_grande', 0.15, 1, 1), L('diesel', 0.45, 1000, 3500)
      ]
    },
    posto_controle: {
      nome: 'Posto de controle', grupo: 'militar', nivel: 2,
      radiacao: 3, perigo: 0.26, inimigos: ['saqueador', 'bandido_armado'],
      veiculos: [V('uaz469_quebrado', 0.25), V('vaz2101_quebrado', 0.2)],
      bloqueios: [B('Pé de Cabra', 'Guarita militar trancada', 0.3)],
      loot: [
        L('municao_pistola', 0.6, 6, 16), L('municao_fuzil_assalto', 0.45, 6, 16), L('cartucho_escopeta', 0.35, 4, 8),
        L('makarov', 0.25, 1, 1), L('aks74u', 0.16, 1, 1), L('pecas_arma', 0.42, 1, 3),
        L('uniforme_reforcado', 0.25, 1, 1), L('gp5', 0.24, 1, 1), L('bandagem_esteril', 0.5, 1, 3),
        L('carne_enlatada', 0.45, 1, 2), L('lanterna_pilha', 0.22, 1, 1), L('gazua', 0.18, 1, 2)
      ]
    },
    bunker: {
      nome: 'Abrigo', grupo: 'militar', nivel: 3,
      especial: true, radiacao: 4, perigo: 0.32, inimigos: ['mercenario', 'mutante_zona'],
      bloqueios: [B('Explosivo Plástico', 'Escotilha hermética de aço', 0.28), B('Serra', 'Trava mecânica enferrujada', 0.4)],
      loot: [
        L('carne_enlatada', 0.7, 2, 5), L('agua_limpa', 0.7, 3, 9), L('antibioticos', 0.45, 1, 3),
        L('carvao_ativado', 0.6, 3, 8), L('gp7', 0.32, 1, 1), L('pmg', 0.25, 1, 1),
        L('filtro_avancado', 0.4, 1, 3), L('municao_fuzil_assalto', 0.5, 8, 22), L('akms', 0.16, 1, 1),
        L('pecas_avancadas', 0.35, 1, 3), L('cofre_medio', 0.35, 1, 1), L('pilha', 0.5, 2, 6),
        L('holofote', 0.1, 1, 1)
      ]
    },
    acampamento_saqueadores: {
      nome: 'Acampamento de saqueadores', grupo: 'militar', nivel: 4,
      aberto: true, radiacao: 1, perigo: 0.65, inimigos: ['saqueador', 'bandido_armado'],
      veiculos: [V('motocicleta_quebrada', 0.32), V('zaz968_quebrado', 0.22)],
      bloqueios: [B('Gazua', 'Baú de espólios acorrentado', 0.35)],
      loot: [
        L('gazua', 0.45, 1, 3), L('municao_pistola', 0.55, 5, 14), L('cartucho_escopeta', 0.48, 3, 10),
        L('cartucho_caseiro', 0.5, 4, 12), L('molotov', 0.35, 1, 2), L('granada_polvora', 0.25, 1, 2),
        L('ppsh41', 0.18, 1, 1), L('toz34', 0.15, 1, 1), L('armadura_estrada', 0.18, 1, 1),
        L('carne_enlatada', 0.5, 1, 3), L('aguardente', 0.45, 1, 2), L('gasolina', 0.45, 400, 1500),
        L('tabaco', 0.4, 2, 5), L('fosforos', 0.55, 5, 15)
      ]
    },

    // ------------------------------------------------------------ indústria e transporte
    estacao_trem: {
      nome: 'Estação de trem', grupo: 'industrial', nivel: 3,
      radiacao: 3, perigo: 0.22, inimigos: ['saqueador', 'bandido_armado', 'cao_selvagem'],
      veiculos: [V('zil130_quebrado', 0.2), V('uaz452_quebrada', 0.18)],
      bloqueios: [B('Pé de Cabra', 'Vagão de carga lacrado', 0.4)],
      loot: [
        L('carvao', 0.7, 6, 18), L('ferro', 0.45, 2, 6), L('aco', 0.25, 1, 4),
        L('sucata_metal', 0.75, 9, 24), L('diesel', 0.48, 800, 2800), L('oleo_maquina', 0.55, 100, 350),
        L('pecas_complexas', 0.35, 1, 3), L('parafuso', 0.6, 6, 15), L('pe_cabra_ferro', 0.28, 1, 1),
        L('kit_ferro', 0.2, 1, 1), L('lanterna_bateria', 0.2, 1, 1), L('cimento', 0.22, 1, 2)
      ]
    },
    porto: {
      nome: 'Porto fluvial', grupo: 'industrial', nivel: 3,
      radiacao: 3, perigo: 0.2, inimigos: ['saqueador', 'sanguessuga'],
      veiculos: [V('zil130_quebrado', 0.18), V('bav485_destroco', 0.12)],
      bloqueios: [B('Serra', 'Contêiner portuário trancado', 0.35)],
      loot: [
        L('corda', 0.7, 3, 9), L('lona', 0.55, 1, 4), L('barril', 0.3, 1, 2),
        L('diesel', 0.5, 800, 2600), L('gasolina', 0.45, 500, 1800), L('oleo_maquina', 0.5, 100, 300),
        L('peixe_salgado', 0.4, 1, 3), L('vara_pesca', 0.35, 1, 1), L('pecas_moto', 0.38, 1, 4),
        L('chapa_metal', 0.45, 1, 4), L('arame', 0.55, 5, 12)
      ]
    },
    aerodromo: {
      nome: 'Aeródromo', grupo: 'industrial', nivel: 3,
      radiacao: 4, perigo: 0.3, inimigos: ['bandido_armado', 'mercenario'],
      veiculos: [V('mi8_quebrado', 0.32), V('kamaz_quebrado', 0.22), V('uaz469_quebrado', 0.25)],
      bloqueios: [B('Serra', 'Hangar principal trancado', 0.4)],
      loot: [
        L('pecas_aviacao', 0.75, 3, 8), L('aluminio', 0.65, 3, 8), L('sucata_aluminio', 0.75, 6, 18),
        L('liga_titanio', 0.25, 1, 4), L('turbina', 0.18, 1, 1), L('diesel', 0.6, 1200, 4000),
        L('oleo_maquina', 0.65, 200, 600), L('cabos_eletricos', 0.6, 5, 12), L('pecas_avancadas', 0.3, 1, 3),
        L('refletor', 0.22, 1, 1), L('luneta', 0.18, 1, 1)
      ]
    },
    posto_gasolina: {
      nome: 'Posto de gasolina', grupo: 'industrial', nivel: 4,
      radiacao: 2, perigo: 0.2, inimigos: ['saqueador', 'cao_selvagem'],
      veiculos: [V('vaz2101_quebrado', 0.32), V('zaz968_quebrado', 0.3), V('gaz24_quebrado', 0.2), V('zil130_quebrado', 0.15)],
      bloqueios: [B('Pé de Cabra', 'Porta da loja de conveniência', 0.28)],
      loot: [
        L('gasolina', 0.8, 800, 3200), L('diesel', 0.6, 800, 3000), L('oleo_maquina', 0.68, 100, 400),
        L('pecas_automotivas', 0.48, 1, 4), L('pneu', 0.38, 1, 2), L('vela_ignicao', 0.45, 1, 4),
        L('bateria_carro_quebrada', 0.35, 1, 1), L('mangueira', 0.42, 2, 3), L('fita_isolante', 0.5, 3, 8),
        L('carne_enlatada', 0.35, 1, 2), L('fosforos', 0.45, 3, 9)
      ]
    },
    fabrica: {
      nome: 'Fábrica', grupo: 'industrial', nivel: 4,
      radiacao: 4, perigo: 0.26, inimigos: ['saqueador', 'bandido_armado', 'cao_radioativo'],
      veiculos: [V('zil130_quebrado', 0.22), V('kamaz_quebrado', 0.15)],
      bloqueios: [B('Serra', 'Portão da linha de montagem', 0.36), B('Pé de Cabra', 'Almoxarifado industrial', 0.3)],
      loot: [
        L('pecas_basicas', 0.65, 3, 9), L('pecas_complexas', 0.42, 1, 4), L('pecas_avancadas', 0.16, 1, 2),
        L('chapa_metal', 0.6, 2, 5), L('cano_ferro', 0.55, 2, 5), L('ferro', 0.5, 2, 6),
        L('aco', 0.28, 1, 4), L('cobre', 0.35, 1, 4), L('aluminio', 0.35, 1, 4),
        L('parafuso', 0.7, 8, 23), L('mola', 0.5, 3, 9), L('cimento', 0.32, 1, 2),
        L('tijolo_refratario', 0.38, 2, 6), L('motor_eletrico', 0.2, 1, 1), L('motor_eletrico_grande', 0.08, 1, 1),
        L('soldador', 0.12, 1, 1), L('bigorna', 0.06, 1, 1), L('fole', 0.18, 1, 1)
      ]
    },
    subestacao: {
      nome: 'Subestação elétrica', grupo: 'industrial', nivel: 4,
      radiacao: 3, perigo: 0.2, inimigos: ['cao_selvagem', 'saqueador'],
      bloqueios: [B('Serra', 'Grade de alta tensão', 0.38)],
      loot: [
        L('cabos_eletricos', 0.85, 6, 18), L('sucata_cobre', 0.75, 5, 14), L('cobre', 0.55, 2, 6),
        L('aluminio', 0.45, 2, 5), L('fita_isolante', 0.65, 5, 12), L('capacitor', 0.24, 1, 2),
        L('motor_eletrico', 0.25, 1, 1), L('motor_eletrico_grande', 0.1, 1, 1), L('bateria_carro', 0.16, 1, 1),
        L('pilha', 0.5, 2, 6), L('refletor', 0.18, 1, 1), L('oleo_maquina', 0.4, 100, 300)
      ]
    },
    torre_radio: {
      nome: 'Torre de rádio', grupo: 'industrial', nivel: 4,
      radiacao: 2, perigo: 0.15, inimigos: ['cao_selvagem', 'saqueador'],
      bloqueios: [B('Gazua', 'Abrigo de transmissores trancado', 0.3)],
      loot: [
        L('cabos_eletricos', 0.75, 5, 12), L('sucata_cobre', 0.6, 3, 9), L('arame', 0.65, 5, 12),
        L('pilha', 0.6, 2, 6), L('lanterna_dinamo', 0.25, 1, 1), L('lanterna_pilha', 0.25, 1, 1),
        L('pecas_complexas', 0.3, 1, 2), L('capacitor', 0.15, 1, 1), L('parafuso', 0.5, 5, 12)
      ]
    },
    lixao: {
      nome: 'Lixão', grupo: 'industrial', nivel: 4,
      aberto: true, radiacao: 7, perigo: 0.25, inimigos: ['rato_mutante', 'cao_selvagem', 'cao_radioativo'],
      veiculos: [V('bicicleta_quebrada', 0.4), V('zaz968_quebrado', 0.25)],
      bloqueios: [B('Pá', 'Monte de sucata soterrada', 0.35)],
      loot: [
        L('sucata_metal', 0.85, 9, 27), L('sucata_aluminio', 0.5, 3, 9), L('sucata_cobre', 0.4, 2, 8),
        L('sucata_chumbo', 0.35, 2, 5), L('plastico', 0.7, 3, 11), L('garrafa', 0.65, 3, 9),
        L('lata', 0.7, 3, 11), L('trapos', 0.65, 5, 12), L('pecas_borracha', 0.5, 3, 8),
        L('bateria_carro_quebrada', 0.35, 1, 1), L('carrinho_construcao', 0.18, 1, 1), L('gazua', 0.2, 1, 2),
        L('carne_rato', 0.45, 1, 3)
      ]
    },
    pedreira: {
      nome: 'Pedreira', grupo: 'industrial', nivel: 4,
      aberto: true, radiacao: 3, perigo: 0.2, inimigos: ['lobo', 'bandido_armado'],
      veiculos: [V('kamaz_quebrado', 0.18), V('kraz255_quebrado', 0.14)],
      bloqueios: [B('Explosivo Plástico', 'Veio mineral bloqueado por rocha', 0.22), B('Pá', 'Cascalho desmoronado', 0.3)],
      loot: [
        L('pedra', 0.9, 8, 23), L('silex', 0.7, 5, 12), L('carvao', 0.55, 5, 12),
        L('enxofre', 0.48, 3, 8), L('salitre', 0.45, 3, 8), L('minerio_titanio', 0.28, 2, 6),
        L('cimento', 0.35, 1, 3), L('pa_ferro', 0.25, 1, 1), L('explosivo_plastico', 0.14, 1, 2),
        L('diesel', 0.35, 600, 2000), L('carrinho_construcao', 0.3, 1, 1)
      ]
    },
    madeireira: {
      nome: 'Madeireira', grupo: 'industrial', nivel: 4,
      radiacao: 1, perigo: 0.18, inimigos: ['lobo', 'urso', 'saqueador'],
      veiculos: [V('gaz66_quebrado', 0.2), V('zil130_quebrado', 0.2)],
      loot: [
        L('tronco', 0.85, 5, 12), L('tabua', 0.8, 6, 18), L('lenha', 0.85, 6, 18),
        L('prego', 0.6, 8, 23), L('corda', 0.5, 3, 8), L('lixa', 0.5, 2, 5),
        L('motor_motosserra', 0.28, 1, 1), L('machado_ferro', 0.3, 1, 1), L('serra_metal', 0.2, 1, 1),
        L('gasolina', 0.45, 400, 1400), L('oleo_maquina', 0.45, 100, 300)
      ]
    },
    hospital: {
      nome: 'Hospital', grupo: 'assentamento', nivel: 4,
      radiacao: 6, perigo: 0.26, inimigos: ['cao_radioativo', 'saqueador', 'sanguessuga'],
      veiculos: [V('uaz452_quebrada', 0.28)],
      bloqueios: [B('Gazua', 'Farmácia central do hospital trancada', 0.4), B('Pé de Cabra', 'Ala cirúrgica interditada', 0.3)],
      loot: [
        L('bandagem_esteril', 0.8, 2, 6), L('carvao_ativado', 0.72, 3, 8), L('pocao_desintoxicante', 0.3, 1, 2), L('antibioticos', 0.42, 1, 3),
        L('analgesico', 0.48, 1, 3), L('pomada_curativa', 0.4, 1, 3), L('estimulante', 0.25, 1, 2),
        L('balsamo', 0.14, 1, 1), L('farmacos', 0.1, 1, 1), L('alcool', 0.68, 150, 500),
        L('agua_destilada', 0.55, 2, 5), L('gp5', 0.25, 1, 1), L('trapos_limpos', 0.6, 5, 12),
        L('cofre_pequeno', 0.2, 1, 1)
      ]
    },
    bombeiros: {
      nome: 'Posto de bombeiros', grupo: 'industrial', nivel: 3,
      radiacao: 3, perigo: 0.2, inimigos: ['saqueador', 'cao_selvagem'],
      veiculos: [V('zil130_quebrado', 0.32), V('gaz66_quebrado', 0.22)],
      bloqueios: [B('Pé de Cabra', 'Armário de equipamentos de resgate', 0.3)],
      loot: [
        L('machado_ferro', 0.45, 1, 1), L('machado_aco', 0.14, 1, 1), L('pe_cabra_ferro', 0.42, 1, 1),
        L('pa_ferro', 0.35, 1, 1), L('lona', 0.65, 2, 6), L('corda', 0.65, 3, 9),
        L('mangueira', 0.7, 3, 8), L('gp5', 0.35, 1, 1), L('gp7', 0.18, 1, 1),
        L('bandagem_esteril', 0.5, 1, 4), L('uniforme_reforcado', 0.28, 1, 1), L('lanterna_bateria', 0.28, 1, 1),
        L('diesel', 0.45, 600, 2200)
      ]
    },

    // ------------------------------------------------------------ campo e floresta
    fazenda: {
      nome: 'Fazenda coletiva', grupo: 'natureza', nivel: 4,
      radiacao: 1, perigo: 0.15, inimigos: ['cao_selvagem', 'javali', 'rato_mutante'],
      veiculos: [V('bicicleta_quebrada', 0.3), V('gaz66_quebrado', 0.16), V('zil130_quebrado', 0.16)],
      loot: [
        L('trigo', 0.65, 5, 12), L('milho', 0.6, 5, 12), L('batata', 0.65, 5, 14),
        L('legumes', 0.55, 2, 6), L('repolho', 0.48, 1, 4), L('maca', 0.45, 3, 9),
        L('tabaco', 0.32, 2, 5), L('salitre', 0.5, 3, 8), L('herbicida', 0.35, 1, 3),
        L('fermento', 0.35, 1, 3), L('ovo', 0.35, 2, 5), L('leite', 0.22, 1, 2),
        L('queijo', 0.2, 1, 2), L('mel', 0.18, 1, 2), L('corda', 0.45, 2, 6),
        L('pa_ferro', 0.22, 1, 1), L('barril', 0.18, 1, 1), L('carrinho_construcao', 0.2, 1, 1)
      ]
    },
    colonia_ferias: {
      nome: 'Colônia de férias', grupo: 'natureza', nivel: 4,
      radiacao: 2, perigo: 0.16, inimigos: ['cao_selvagem', 'lobo', 'saqueador'],
      veiculos: [V('bicicleta_quebrada', 0.42), V('uaz452_quebrada', 0.14)],
      loot: [
        L('carne_enlatada', 0.5, 1, 3), L('agua_limpa', 0.5, 2, 5), L('mochila_simples', 0.28, 1, 1),
        L('mochila_turista', 0.14, 1, 1), L('fosforos', 0.6, 5, 15), L('lanterna_pilha', 0.25, 1, 1),
        L('pilha', 0.4, 1, 4), L('bandagem_esteril', 0.45, 1, 3), L('vara_pesca', 0.3, 1, 1),
        L('panela', 0.3, 1, 1), L('livro', 0.35, 1, 2), L('revista', 0.45, 1, 3),
        L('herbicida', 0.18, 1, 2)
      ]
    },
    cabana_cacador: {
      nome: 'Cabana de caçador', grupo: 'natureza', nivel: 4,
      radiacao: 1, perigo: 0.18, inimigos: ['lobo', 'javali', 'urso'],
      bloqueios: [B('Gazua', 'Armário de caça trancado', 0.25)],
      loot: [
        L('izh18', 0.3, 1, 1), L('toz34', 0.18, 1, 1), L('cartucho_escopeta', 0.6, 4, 12),
        L('municao_rifle', 0.35, 3, 8), L('polvora', 0.5, 5, 15), L('chumbo', 0.5, 40, 120),
        L('faca_ferro', 0.35, 1, 1), L('machado_ferro', 0.25, 1, 1), L('pele_crua', 0.5, 1, 3),
        L('carne_salgada', 0.45, 1, 3), L('banha', 0.35, 1, 2), L('sal', 0.5, 3, 8),
        L('fosforos', 0.65, 6, 18), L('lenha', 0.7, 5, 11), L('aguardente', 0.3, 1, 2),
        // caça guardada, até o combate voltar
        L('carne_crua', 0.45, 1, 3), L('carne_gordurosa', 0.35, 1, 2), L('gordura', 0.4, 1, 3),
        L('pele_grossa', 0.2, 1, 1), L('ossos', 0.4, 1, 3), L('couro_qualidade', 0.12, 1, 1)
      ]
    },
    torre_vigia: {
      nome: 'Torre de vigia', grupo: 'natureza', nivel: 4,
      radiacao: 1, perigo: 0.14, inimigos: ['lobo', 'saqueador'],
      loot: [
        L('luneta', 0.25, 1, 1), L('lanterna_pilha', 0.32, 1, 1), L('lanterna_dinamo', 0.22, 1, 1),
        L('pilha', 0.45, 1, 4), L('corda', 0.55, 2, 6), L('municao_rifle', 0.35, 3, 8),
        L('berdan', 0.16, 1, 1), L('agua_limpa', 0.45, 2, 3), L('fosforos', 0.5, 5, 12),
        L('bandagem_esteril', 0.35, 1, 2)
      ]
    },

    // ------------------------------------------------------------ água
    riacho: {
      nome: 'Riacho', grupo: 'agua', nivel: 4,
      aberto: true, radiacao: 0, perigo: 0.08, inimigos: ['rato_mutante', 'javali'],
      loot: [
        L('agua_suja', 0.98, 6, 15), L('peixe_fresco', 0.4, 1, 3), L('pedra', 0.65, 2, 6),
        L('silex', 0.55, 2, 5), L('musgo', 0.4, 2, 5), L('ervas', 0.35, 2, 5)
      ]
    },
    rio: {
      nome: 'Rio', grupo: 'agua', nivel: 4,
      aberto: true, radiacao: 1, perigo: 0.1, inimigos: ['sanguessuga', 'javali'],
      loot: [
        L('agua_suja', 0.98, 8, 18), L('peixe_fresco', 0.55, 1, 4), L('pedra', 0.55, 2, 6),
        L('silex', 0.45, 2, 5), L('terra', 0.5, 2, 6), L('garrafa', 0.25, 2, 3)
      ]
    },
    lago: {
      nome: 'Lago', grupo: 'agua', nivel: 4,
      aberto: true, radiacao: 1, perigo: 0.12, inimigos: ['sanguessuga', 'lobo'],
      loot: [
        L('agua_suja', 0.98, 8, 18), L('peixe_fresco', 0.6, 1, 4), L('musgo', 0.45, 2, 6),
        L('tanchagem', 0.4, 2, 5), L('terra', 0.45, 2, 5), L('vara_pesca', 0.12, 1, 1)
      ]
    },
    pantano: {
      nome: 'Pântano', grupo: 'agua', nivel: 4,
      aberto: true, radiacao: 3, perigo: 0.25, inimigos: ['sanguessuga', 'javali_mutante', 'cao_radioativo'],
      loot: [
        L('agua_suja', 0.95, 6, 15), L('musgo', 0.75, 3, 9), L('oxicoco', 0.6, 5, 14),
        L('fungos_medicinais', 0.4, 2, 5), L('cogumelo', 0.55, 3, 8), L('ervas', 0.55, 3, 8),
        L('ervas_raras', 0.25, 1, 3), L('terra', 0.55, 3, 8)
      ]
    }
  };

  for (const [id, t] of Object.entries(globalThis.TIPOS_LOCAIS)) {
    t.id = id;
    t.icone = ICONES[id];
  }

  Object.assign(globalThis, { PREDIOS_CIDADE, BIOMAS_COLETA });
})();
