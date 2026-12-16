// Tipos de local do mapa. Cada tipo define o nome, o ícone e a tabela de loot.
//
// As tabelas de loot estão vazias: serão preenchidas depois.
// Formato de cada linha (use o atalho L):
//   L('id_do_item', chance, min, max)
//   chance -> probabilidade de aparecer numa revista (0 a 1; 0.5 = 50%)
//   min/max -> quantidade quando aparece
// Todo local do mapa com o mesmo tipo usa a mesma tabela,
// exceto os lugares únicos (dados/unicos.js), que têm tabela própria.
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
      loot: []
    },
    cidade_fantasma: {
      nome: 'Cidade abandonada', grupo: 'assentamento', nivel: 1,
      loot: []
    },
    vila: {
      nome: 'Vila', grupo: 'assentamento', nivel: 3,
      loot: []
    },
    vilarejo: {
      nome: 'Vilarejo', grupo: 'assentamento', nivel: 4,
      loot: []
    },
    aldeia_abandonada: {
      nome: 'Aldeia abandonada', grupo: 'assentamento', nivel: 2,
      loot: []
    },

    // ------------------------------------------------------------ lugares da usina e da Zona
    usina: {
      nome: 'Usina nuclear', grupo: 'radiacao', nivel: 1,
      loot: []
    },
    radar: {
      nome: 'Radar', grupo: 'militar', nivel: 1,
      loot: []
    },
    deposito_radioativo: {
      nome: 'Depósito radioativo', grupo: 'radiacao', nivel: 2,
      loot: []
    },
    cemiterio_veiculos: {
      nome: 'Cemitério de veículos', grupo: 'industrial', nivel: 3,
      loot: []
    },
    floresta_vermelha: {
      nome: 'Floresta morta', grupo: 'radiacao', nivel: 2,
      loot: []
    },

    // ------------------------------------------------------------ militar
    base_militar: {
      nome: 'Base militar', grupo: 'militar', nivel: 2,
      loot: []
    },
    posto_controle: {
      nome: 'Posto de controle', grupo: 'militar', nivel: 2,
      loot: []
    },
    bunker: {
      nome: 'Abrigo', grupo: 'militar', nivel: 3,
      loot: []
    },
    acampamento_saqueadores: {
      nome: 'Acampamento de saqueadores', grupo: 'militar', nivel: 4,
      loot: []
    },

    // ------------------------------------------------------------ indústria e transporte
    estacao_trem: {
      nome: 'Estação de trem', grupo: 'industrial', nivel: 3,
      loot: []
    },
    porto: {
      nome: 'Porto fluvial', grupo: 'industrial', nivel: 3,
      loot: []
    },
    aerodromo: {
      nome: 'Aeródromo', grupo: 'industrial', nivel: 3,
      loot: []
    },
    posto_gasolina: {
      nome: 'Posto de gasolina', grupo: 'industrial', nivel: 4,
      loot: []
    },
    fabrica: {
      nome: 'Fábrica', grupo: 'industrial', nivel: 4,
      loot: []
    },
    subestacao: {
      nome: 'Subestação elétrica', grupo: 'industrial', nivel: 4,
      loot: []
    },
    torre_radio: {
      nome: 'Torre de rádio', grupo: 'industrial', nivel: 4,
      loot: []
    },
    lixao: {
      nome: 'Lixão', grupo: 'industrial', nivel: 4,
      loot: []
    },
    pedreira: {
      nome: 'Pedreira', grupo: 'industrial', nivel: 4,
      loot: []
    },
    madeireira: {
      nome: 'Madeireira', grupo: 'industrial', nivel: 4,
      loot: []
    },
    hospital: {
      nome: 'Hospital', grupo: 'assentamento', nivel: 4,
      loot: []
    },
    bombeiros: {
      nome: 'Posto de bombeiros', grupo: 'industrial', nivel: 3,
      loot: []
    },

    // ------------------------------------------------------------ campo e floresta
    fazenda: {
      nome: 'Fazenda coletiva', grupo: 'natureza', nivel: 4,
      loot: []
    },
    colonia_ferias: {
      nome: 'Colônia de férias', grupo: 'natureza', nivel: 4,
      loot: []
    },
    cabana_cacador: {
      nome: 'Cabana de caçador', grupo: 'natureza', nivel: 4,
      loot: []
    },
    torre_vigia: {
      nome: 'Torre de vigia', grupo: 'natureza', nivel: 4,
      loot: []
    },

    // ------------------------------------------------------------ água
    riacho: {
      nome: 'Riacho', grupo: 'agua', nivel: 4,
      loot: []
    },
    rio: {
      nome: 'Rio', grupo: 'agua', nivel: 4,
      loot: []
    },
    lago: {
      nome: 'Lago', grupo: 'agua', nivel: 4,
      loot: []
    },
    pantano: {
      nome: 'Pântano', grupo: 'agua', nivel: 4,
      loot: []
    }
  };

  for (const [id, t] of Object.entries(globalThis.TIPOS_LOCAIS)) {
    t.id = id;
    t.icone = ICONES[id];
  }
})();
