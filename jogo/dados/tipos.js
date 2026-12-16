// Tipos de local do mapa. Cada tipo define o nome, o ícone e a tabela de loot.
//
// Tabela de loot: cada linha é sorteada sozinha.
//   item   -> id do item em itens.js
//   chance -> probabilidade de aparecer numa revista (0 a 1; 0.5 = 50%)
//   qtd    -> [mínimo, máximo] de unidades quando aparece
// Para criar um tipo novo (ex.: outro riacho), copie um bloco e troque o id.
// Todo local do mapa com esse tipo passa a usar a mesma tabela.
//
// nivel -> quando o ícone aparece no mapa: 1 sempre; 2, 3 e 4 conforme o zoom aproxima.
// grupo -> cor do ícone (assentamento, natureza, agua, militar, industrial, radiacao).
(function () {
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

  globalThis.TIPOS_LOCAIS = {
    // ------------------------------------------------------------ assentamentos
    cidade: {
      nome: 'Cidade', grupo: 'assentamento', nivel: 1,
      descricao: 'Cidade grande, com muitos prédios para revistar.',
      loot: [
        L('carne_enlatada', 0.5, 1, 3), L('conserva', 0.5, 1, 3), L('agua_limpa', 0.5, 1, 3),
        L('pao_seco', 0.3, 1, 2), L('leite_condensado', 0.25, 1, 2),
        L('curativo', 0.4, 1, 3), L('analgesico', 0.3, 1, 2), L('antisseptico', 0.25, 1, 2),
        L('iodo', 0.15, 1, 2), L('kit_medico', 0.08, 1),
        L('roupa_velha', 0.5, 1, 2), L('botas', 0.15, 1), L('casaco', 0.12, 1), L('tecido', 0.4, 1, 3),
        L('sucata', 0.5, 2, 6), L('pregos', 0.3, 5, 20), L('fita', 0.25, 1), L('fio_cobre', 0.25, 1, 3),
        L('pecas_eletronicas', 0.2, 1, 2), L('pilhas', 0.25, 1, 4), L('lanterna', 0.1, 1),
        L('fosforos', 0.35, 1, 3), L('martelo', 0.1, 1), L('faca', 0.12, 1), L('radio', 0.05, 1),
        L('gasolina', 0.1, 1, 2), L('vodka', 0.25, 1, 2), L('cigarros', 0.3, 1, 3),
        L('pistola', 0.02, 1), L('mun_9x18', 0.05, 4, 12)
      ]
    },
    cidade_fantasma: {
      nome: 'Cidade abandonada', grupo: 'assentamento', nivel: 1,
      descricao: 'Cidade evacuada depois do acidente. Já foi saqueada, mas ainda guarda muita coisa.',
      loot: [
        L('carne_enlatada', 0.25, 1, 2), L('conserva', 0.25, 1, 2), L('agua_limpa', 0.2, 1, 2),
        L('curativo', 0.3, 1, 2), L('analgesico', 0.2, 1, 2), L('iodo', 0.2, 1, 3), L('kit_medico', 0.06, 1),
        L('roupa_velha', 0.5, 1, 3), L('botas', 0.15, 1), L('casaco', 0.12, 1), L('tecido', 0.45, 1, 4),
        L('sucata', 0.6, 2, 8), L('pregos', 0.35, 5, 25), L('fio_cobre', 0.35, 1, 4),
        L('pecas_eletronicas', 0.3, 1, 3), L('pilhas', 0.2, 1, 3), L('lanterna', 0.1, 1),
        L('fosforos', 0.25, 1, 2), L('martelo', 0.1, 1), L('chave_inglesa', 0.08, 1),
        L('mascara_gas', 0.15, 1), L('filtro_mascara', 0.15, 1, 2), L('dosimetro', 0.08, 1),
        L('vodka', 0.2, 1, 2), L('cigarros', 0.2, 1, 2), L('radio', 0.05, 1)
      ]
    },
    vila: {
      nome: 'Vila', grupo: 'assentamento', nivel: 3,
      descricao: 'Vila com casas, quintais e algum comércio.',
      loot: [
        L('batata', 0.5, 2, 6), L('beterraba', 0.3, 1, 4), L('graos', 0.25, 1, 2), L('conserva', 0.35, 1, 3),
        L('carne_enlatada', 0.2, 1, 2), L('agua_limpa', 0.25, 1, 2), L('agua_suja', 0.3, 1, 3),
        L('roupa_velha', 0.45, 1, 2), L('botas', 0.12, 1), L('tecido', 0.3, 1, 3),
        L('lenha', 0.5, 2, 6), L('madeira', 0.3, 1, 4), L('sucata', 0.3, 1, 4), L('pregos', 0.25, 5, 15),
        L('martelo', 0.08, 1), L('machado', 0.08, 1), L('serrote', 0.06, 1), L('pa', 0.1, 1),
        L('fosforos', 0.3, 1, 2), L('querosene', 0.12, 1), L('curativo', 0.15, 1, 2), L('ervas', 0.15, 1, 3),
        L('vodka', 0.25, 1, 2), L('cigarros', 0.2, 1, 2),
        L('espingarda', 0.03, 1), L('cartucho_12', 0.08, 2, 8)
      ]
    },
    vilarejo: {
      nome: 'Vilarejo', grupo: 'assentamento', nivel: 4,
      descricao: 'Poucas casas de madeira e hortas.',
      loot: [
        L('batata', 0.4, 1, 4), L('beterraba', 0.2, 1, 3), L('conserva', 0.2, 1, 2), L('agua_suja', 0.3, 1, 3),
        L('roupa_velha', 0.3, 1, 2), L('lenha', 0.5, 2, 5), L('madeira', 0.2, 1, 3), L('sucata', 0.2, 1, 3),
        L('fosforos', 0.2, 1), L('pa', 0.06, 1), L('machado', 0.05, 1), L('ervas', 0.15, 1, 2),
        L('vodka', 0.15, 1)
      ]
    },
    aldeia_abandonada: {
      nome: 'Aldeia abandonada', grupo: 'assentamento', nivel: 2,
      descricao: 'Aldeia evacuada depois do acidente. Casas vazias tomadas pelo mato.',
      loot: [
        L('conserva', 0.2, 1, 2), L('roupa_velha', 0.35, 1, 2), L('tecido', 0.3, 1, 3),
        L('lenha', 0.4, 2, 5), L('madeira', 0.35, 1, 4), L('sucata', 0.4, 1, 5), L('pregos', 0.25, 5, 15),
        L('martelo', 0.06, 1), L('machado', 0.06, 1), L('pa', 0.08, 1), L('fosforos', 0.15, 1),
        L('querosene', 0.1, 1), L('iodo', 0.05, 1), L('vodka', 0.15, 1),
        L('espingarda', 0.02, 1), L('cartucho_12', 0.05, 2, 6)
      ]
    },

    // ------------------------------------------------------------ lugares da usina e da Zona
    usina: {
      nome: 'Usina nuclear', grupo: 'radiacao', nivel: 1,
      descricao: 'Radiação muito alta.',
      loot: [
        L('pecas_eletronicas', 0.5, 1, 4), L('fio_cobre', 0.5, 2, 6), L('sucata', 0.6, 3, 8),
        L('dosimetro', 0.2, 1), L('traje_protecao', 0.15, 1), L('mascara_gas', 0.3, 1),
        L('filtro_mascara', 0.3, 1, 3), L('iodo', 0.25, 1, 3), L('antirradiacao', 0.1, 1)
      ]
    },
    radar: {
      nome: 'Radar', grupo: 'militar', nivel: 1,
      descricao: 'Instalação militar de radar.',
      loot: [
        L('pecas_eletronicas', 0.7, 2, 6), L('fio_cobre', 0.6, 2, 6), L('sucata', 0.7, 3, 8),
        L('radio', 0.15, 1), L('bateria', 0.15, 1), L('binoculo', 0.05, 1)
      ]
    },
    deposito_radioativo: {
      nome: 'Depósito radioativo', grupo: 'radiacao', nivel: 2,
      descricao: 'Resíduos radioativos enterrados. Radiação alta.',
      loot: [
        L('sucata', 0.6, 2, 6), L('pecas_motor', 0.2, 1, 2), L('mascara_gas', 0.2, 1),
        L('filtro_mascara', 0.2, 1, 2), L('traje_protecao', 0.1, 1), L('dosimetro', 0.1, 1)
      ]
    },
    cemiterio_veiculos: {
      nome: 'Cemitério de veículos', grupo: 'industrial', nivel: 3,
      descricao: 'Veículos e máquinas abandonados.',
      loot: [
        L('pecas_motor', 0.7, 1, 3), L('pneu', 0.5, 1, 2), L('sucata', 0.8, 3, 8), L('bateria', 0.25, 1),
        L('diesel', 0.2, 1, 2), L('gasolina', 0.1, 1), L('fio_cobre', 0.3, 1, 3), L('chave_inglesa', 0.15, 1)
      ]
    },
    floresta_vermelha: {
      nome: 'Floresta morta', grupo: 'radiacao', nivel: 2,
      descricao: 'Pinheiros mortos pela radiação. Radiação alta.',
      loot: [
        L('madeira', 0.5, 1, 4), L('lenha', 0.4, 1, 4), L('cogumelos', 0.3, 1, 3),
        L('frutas_silvestres', 0.2, 1, 3), L('dosimetro', 0.02, 1)
      ]
    },

    // ------------------------------------------------------------ militar
    base_militar: {
      nome: 'Base militar', grupo: 'militar', nivel: 2,
      descricao: 'Instalação do exército.',
      loot: [
        L('racao_militar', 0.6, 1, 3), L('agua_limpa', 0.4, 1, 3),
        L('mun_545', 0.35, 10, 30), L('fuzil', 0.06, 1), L('pistola', 0.08, 1), L('mun_9x18', 0.2, 8, 16),
        L('granada', 0.08, 1, 2), L('capacete', 0.2, 1), L('mascara_gas', 0.3, 1), L('filtro_mascara', 0.25, 1, 2),
        L('traje_protecao', 0.1, 1), L('kit_medico', 0.15, 1), L('curativo', 0.3, 1, 3),
        L('botas', 0.25, 1), L('casaco', 0.2, 1), L('radio', 0.1, 1), L('binoculo', 0.1, 1),
        L('diesel', 0.2, 1, 3), L('bateria', 0.1, 1)
      ]
    },
    posto_controle: {
      nome: 'Posto de controle', grupo: 'militar', nivel: 2,
      descricao: 'Barreira com guarita na estrada.',
      loot: [
        L('racao_militar', 0.4, 1, 2), L('agua_limpa', 0.3, 1, 2), L('mun_9x18', 0.2, 4, 12),
        L('pistola', 0.05, 1), L('mun_545', 0.15, 5, 20), L('fuzil', 0.02, 1),
        L('dosimetro', 0.15, 1), L('mascara_gas', 0.2, 1), L('filtro_mascara', 0.2, 1),
        L('iodo', 0.15, 1, 2), L('cigarros', 0.3, 1, 2), L('radio', 0.1, 1),
        L('lanterna', 0.15, 1), L('pilhas', 0.15, 1, 3)
      ]
    },
    bunker: {
      nome: 'Abrigo', grupo: 'militar', nivel: 3,
      descricao: 'Abrigo subterrâneo da defesa civil.',
      loot: [
        L('racao_militar', 0.6, 2, 5), L('agua_limpa', 0.6, 2, 4), L('conserva', 0.4, 1, 3),
        L('kit_medico', 0.25, 1), L('iodo', 0.3, 1, 3), L('antirradiacao', 0.1, 1),
        L('mascara_gas', 0.4, 1, 2), L('filtro_mascara', 0.4, 1, 3), L('traje_protecao', 0.15, 1),
        L('dosimetro', 0.15, 1), L('lanterna', 0.2, 1), L('pilhas', 0.3, 2, 4), L('radio', 0.1, 1),
        L('mun_545', 0.1, 10, 20), L('fuzil', 0.02, 1)
      ]
    },
    acampamento_saqueadores: {
      nome: 'Acampamento de saqueadores', grupo: 'militar', nivel: 4,
      descricao: 'Barracas e fogueira. Quem vive aqui não gosta de visitas.',
      loot: [
        L('carne_enlatada', 0.4, 1, 3), L('vodka', 0.4, 1, 3), L('cigarros', 0.4, 1, 4),
        L('mun_9x18', 0.2, 4, 12), L('cartucho_12', 0.25, 2, 8), L('mun_545', 0.1, 5, 15),
        L('pistola', 0.06, 1), L('espingarda', 0.06, 1), L('fuzil', 0.02, 1), L('faca', 0.2, 1),
        L('curativo', 0.2, 1, 2), L('gasolina', 0.15, 1, 2), L('sucata', 0.3, 1, 4)
      ]
    },

    // ------------------------------------------------------------ indústria e transporte
    estacao_trem: {
      nome: 'Estação de trem', grupo: 'industrial', nivel: 3,
      descricao: 'Estação ferroviária com vagões parados.',
      loot: [
        L('sucata', 0.6, 2, 6), L('carvao', 0.5, 2, 5), L('pecas_motor', 0.15, 1),
        L('chave_inglesa', 0.12, 1), L('martelo', 0.1, 1), L('lanterna', 0.1, 1), L('querosene', 0.15, 1),
        L('roupa_velha', 0.2, 1), L('conserva', 0.15, 1, 2), L('cigarros', 0.15, 1, 2), L('vodka', 0.1, 1)
      ]
    },
    porto: {
      nome: 'Porto fluvial', grupo: 'industrial', nivel: 3,
      descricao: 'Cais com barcos encalhados.',
      loot: [
        L('peixe', 0.3, 1, 2), L('rede_pesca', 0.25, 1), L('vara_pesca', 0.15, 1), L('corda', 0.4, 1, 2), L('sucata', 0.5, 2, 6),
        L('diesel', 0.3, 1, 3), L('pecas_motor', 0.2, 1, 2), L('querosene', 0.15, 1)
      ]
    },
    aerodromo: {
      nome: 'Aeródromo', grupo: 'industrial', nivel: 3,
      descricao: 'Pista e hangares.',
      loot: [
        L('querosene', 0.5, 1, 4), L('diesel', 0.2, 1, 2), L('pecas_motor', 0.3, 1, 3),
        L('pecas_eletronicas', 0.3, 1, 3), L('sucata', 0.6, 2, 6), L('radio', 0.1, 1), L('bateria', 0.15, 1)
      ]
    },
    posto_gasolina: {
      nome: 'Posto de gasolina', grupo: 'industrial', nivel: 4,
      descricao: 'Bombas de combustível na beira da estrada.',
      loot: [
        L('gasolina', 0.6, 1, 3), L('diesel', 0.5, 1, 3), L('querosene', 0.2, 1),
        L('pecas_motor', 0.2, 1), L('pneu', 0.2, 1), L('bateria', 0.15, 1), L('chave_inglesa', 0.1, 1),
        L('conserva', 0.2, 1, 2), L('agua_limpa', 0.2, 1, 2), L('cigarros', 0.25, 1, 2)
      ]
    },
    fabrica: {
      nome: 'Fábrica', grupo: 'industrial', nivel: 4,
      descricao: 'Galpões e oficinas.',
      loot: [
        L('sucata', 0.8, 3, 8), L('pecas_motor', 0.3, 1, 2), L('fio_cobre', 0.3, 1, 4),
        L('pecas_eletronicas', 0.2, 1, 2), L('chave_inglesa', 0.15, 1), L('martelo', 0.12, 1),
        L('luvas', 0.25, 1), L('fita', 0.25, 1, 2), L('pregos', 0.4, 10, 30), L('diesel', 0.1, 1),
        L('bateria', 0.1, 1), L('mascara_gas', 0.05, 1)
      ]
    },
    subestacao: {
      nome: 'Subestação elétrica', grupo: 'industrial', nivel: 4,
      descricao: 'Transformadores e cabos de alta tensão.',
      loot: [
        L('fio_cobre', 0.7, 2, 5), L('pecas_eletronicas', 0.4, 1, 3), L('sucata', 0.5, 2, 5),
        L('fita', 0.3, 1, 2), L('luvas', 0.2, 1), L('lanterna', 0.05, 1)
      ]
    },
    torre_radio: {
      nome: 'Torre de rádio', grupo: 'industrial', nivel: 4,
      descricao: 'Torre de comunicação com uma casinha de equipamentos.',
      loot: [
        L('pecas_eletronicas', 0.6, 1, 4), L('fio_cobre', 0.4, 1, 3), L('sucata', 0.4, 1, 4),
        L('radio', 0.1, 1), L('pilhas', 0.2, 1, 3), L('bateria', 0.1, 1)
      ]
    },
    lixao: {
      nome: 'Lixão', grupo: 'industrial', nivel: 4,
      descricao: 'Montanhas de lixo e entulho.',
      loot: [
        L('sucata', 0.8, 2, 8), L('tecido', 0.3, 1, 3), L('pneu', 0.3, 1), L('pecas_eletronicas', 0.15, 1),
        L('roupa_velha', 0.2, 1)
      ]
    },
    pedreira: {
      nome: 'Pedreira', grupo: 'industrial', nivel: 4,
      descricao: 'Cava de areia e pedra com máquinas paradas.',
      loot: [
        L('sucata', 0.5, 2, 5), L('pecas_motor', 0.15, 1), L('diesel', 0.15, 1, 2), L('pa', 0.15, 1),
        L('corda', 0.15, 1)
      ]
    },
    madeireira: {
      nome: 'Madeireira', grupo: 'industrial', nivel: 4,
      descricao: 'Área de corte de madeira com toras empilhadas.',
      loot: [
        L('madeira', 0.9, 3, 8), L('lenha', 0.8, 2, 6), L('serrote', 0.15, 1), L('machado', 0.12, 1),
        L('diesel', 0.15, 1, 2), L('pecas_motor', 0.1, 1), L('corda', 0.2, 1)
      ]
    },
    hospital: {
      nome: 'Hospital', grupo: 'assentamento', nivel: 4,
      descricao: 'Hospital ou sanatório fora da cidade.',
      loot: [
        L('curativo', 0.7, 2, 5), L('antisseptico', 0.5, 1, 3), L('analgesico', 0.5, 1, 3),
        L('kit_medico', 0.2, 1), L('iodo', 0.25, 1, 3), L('antirradiacao', 0.05, 1), L('tecido', 0.3, 1, 2)
      ]
    },
    bombeiros: {
      nome: 'Posto de bombeiros', grupo: 'industrial', nivel: 3,
      descricao: 'Garagem de caminhões de bombeiro.',
      loot: [
        L('mascara_gas', 0.4, 1), L('filtro_mascara', 0.3, 1, 2), L('machado', 0.3, 1), L('corda', 0.3, 1, 2),
        L('kit_medico', 0.15, 1), L('traje_protecao', 0.1, 1), L('diesel', 0.2, 1, 2), L('lanterna', 0.2, 1)
      ]
    },

    // ------------------------------------------------------------ campo e floresta
    fazenda: {
      nome: 'Fazenda coletiva', grupo: 'natureza', nivel: 4,
      descricao: 'Galpões, silos e máquinas agrícolas.',
      loot: [
        L('batata', 0.6, 2, 5), L('graos', 0.5, 1, 3), L('beterraba', 0.4, 1, 4), L('mel', 0.1, 1),
        L('carne_crua', 0.1, 1, 2), L('diesel', 0.25, 1, 3), L('pecas_motor', 0.2, 1, 2), L('pneu', 0.15, 1),
        L('sucata', 0.5, 2, 5), L('pa', 0.15, 1), L('martelo', 0.1, 1), L('serrote', 0.08, 1),
        L('chave_inglesa', 0.1, 1), L('corda', 0.2, 1), L('lenha', 0.3, 1, 4), L('fosforos', 0.1, 1),
        L('vodka', 0.1, 1)
      ]
    },
    colonia_ferias: {
      nome: 'Colônia de férias', grupo: 'natureza', nivel: 4,
      descricao: 'Chalés de madeira de um acampamento de verão.',
      loot: [
        L('roupa_velha', 0.4, 1, 2), L('tecido', 0.35, 1, 3), L('conserva', 0.3, 1, 2), L('agua_limpa', 0.2, 1),
        L('curativo', 0.2, 1, 2), L('lanterna', 0.08, 1), L('pilhas', 0.1, 1, 2), L('fosforos', 0.2, 1),
        L('madeira', 0.3, 1, 3), L('sucata', 0.2, 1, 3)
      ]
    },
    cabana_cacador: {
      nome: 'Cabana de caçador', grupo: 'natureza', nivel: 4,
      descricao: 'Cabana isolada no meio da floresta.',
      loot: [
        L('carne_crua', 0.5, 1, 3), L('couro', 0.35, 1, 2), L('armadilha', 0.2, 1), L('faca', 0.15, 1),
        L('espingarda', 0.06, 1), L('cartucho_12', 0.2, 2, 6), L('lenha', 0.6, 2, 5), L('fosforos', 0.3, 1, 2),
        L('cogumelos', 0.3, 1, 3), L('frutas_silvestres', 0.3, 1, 3), L('vodka', 0.15, 1),
        L('casaco', 0.1, 1), L('botas', 0.1, 1)
      ]
    },
    torre_vigia: {
      nome: 'Torre de vigia', grupo: 'natureza', nivel: 4,
      descricao: 'Torre de observação de incêndios florestais.',
      loot: [
        L('binoculo', 0.2, 1), L('radio', 0.06, 1), L('agua_limpa', 0.15, 1), L('conserva', 0.15, 1),
        L('lanterna', 0.1, 1), L('pilhas', 0.15, 1, 2), L('fosforos', 0.2, 1), L('sucata', 0.3, 1, 3)
      ]
    },

    // ------------------------------------------------------------ água
    riacho: {
      nome: 'Riacho', grupo: 'agua', nivel: 4,
      descricao: 'Água corrente. Dá para pescar.',
      loot: [L('agua_suja', 0.95, 2, 5), L('peixe', 0.55, 1, 3)]
    },
    rio: {
      nome: 'Rio', grupo: 'agua', nivel: 4,
      descricao: 'Margem de rio. Dá para pescar.',
      loot: [L('agua_suja', 0.95, 3, 6), L('peixe', 0.7, 1, 4)]
    },
    lago: {
      nome: 'Lago', grupo: 'agua', nivel: 4,
      descricao: 'Água parada. Dá para pescar.',
      loot: [L('agua_suja', 0.95, 2, 5), L('peixe', 0.6, 1, 3)]
    },
    pantano: {
      nome: 'Pântano', grupo: 'agua', nivel: 4,
      descricao: 'Terreno alagado com turfa e frutas silvestres.',
      loot: [
        L('agua_suja', 0.8, 1, 4), L('ervas', 0.4, 1, 3), L('frutas_silvestres', 0.4, 1, 4),
        L('turfa', 0.5, 1, 4), L('cogumelos', 0.2, 1, 2)
      ]
    }
  };

  for (const [id, t] of Object.entries(globalThis.TIPOS_LOCAIS)) {
    t.id = id;
    t.icone = ICONES[id];
  }
})();
