// Veículos: montados (saem das receitas da Bancada e são usados na Viagem) e quebrados (achados no mapa para desmontar).
//
// Veículo montado (VEICULOS[id]):
//   vel     -> velocidade km/h por terreno { agua, estrada, campo, floresta, pantano }
//   carga   -> bônus de capacidade de peso (kg) quando equipado
//   comb    -> 'gasolina' | 'diesel' | null
//   mlKm    -> consumo em ml por km rodado
//   durMax  -> durabilidade máxima (em km equivalentes)
//
// Desmontar um veículo quebrado:
//   0. Drenar o tanque, se tiver combustível           -> tanque: { item, min, max, chance }
//   1. Desmontar (tira as peças, sobra a carcaça)      -> desmontar: { ferramentas, resto, sai }
//   2. Serrar a carcaça (vira sucata)                  -> CARCACAS[resto].cortar: { ferramentas, sai }
(function () {
  'use strict';

  const KIT = 'Kit de Ferramentas', PE = 'Pé de Cabra', SERRA = 'Serra de Metal';
  const CORTAR = [SERRA, PE, KIT];
  const S = (item, min, max, chance) => (chance === undefined ? { item, min, max } : { item, min, max, chance });

  // ---------------------------------------------------------------- veículos montados (receitas da Bancada)
  const VEICULOS = {
    bicicleta: {
      nome: 'Bicicleta', carga: 80, comb: null, mlKm: 0, durMax: 450,
      vel: { agua: 0, estrada: 14, campo: 9, floresta: 5, pantano: 2 }
    },
    bicicleta_carrinho: {
      nome: 'Bicicleta com Carrinho', carga: 150, comb: null, mlKm: 0, durMax: 500,
      vel: { agua: 0, estrada: 12, campo: 8, floresta: 4.5, pantano: 1.8 }
    },
    jangada: {
      nome: 'Jangada', carga: 300, comb: null, mlKm: 0, durMax: 600,
      vel: { agua: 9, estrada: 4.5, campo: 3.5, floresta: 2.5, pantano: 2.5 }
    },
    carrinho_motorizado: {
      nome: 'Carrinho Motorizado', carga: 150, comb: 'gasolina', mlKm: 35, durMax: 600,
      vel: { agua: 0, estrada: 26, campo: 16, floresta: 9, pantano: 3 }
    },
    barco_motor: {
      nome: 'Barco a Motor', carga: 550, comb: 'gasolina', mlKm: 75, durMax: 800,
      vel: { agua: 28, estrada: 4.5, campo: 3.5, floresta: 2.5, pantano: 4 }
    },
    motocicleta: {
      nome: 'Motocicleta', carga: 150, comb: 'gasolina', mlKm: 60, durMax: 850,
      vel: { agua: 0, estrada: 48, campo: 28, floresta: 14, pantano: 4 }
    },
    zaz968: {
      nome: 'Carro ZAZ-968', carga: 500, comb: 'gasolina', mlKm: 90, durMax: 1000,
      vel: { agua: 0, estrada: 55, campo: 26, floresta: 10, pantano: 3 }
    },
    vaz2101: {
      nome: 'Carro VAZ-2101', carga: 800, comb: 'gasolina', mlKm: 100, durMax: 1200,
      vel: { agua: 0, estrada: 65, campo: 30, floresta: 11, pantano: 3.5 }
    },
    gaz24: {
      nome: 'Carro GAZ-24 (Volga)', carga: 1300, comb: 'gasolina', mlKm: 130, durMax: 1400,
      vel: { agua: 0, estrada: 72, campo: 32, floresta: 12, pantano: 4 }
    },
    uaz469: {
      nome: 'Jipe UAZ-469', carga: 1100, comb: 'gasolina', mlKm: 140, durMax: 1500,
      vel: { agua: 0, estrada: 62, campo: 45, floresta: 24, pantano: 10 }
    },
    volga_preto: {
      nome: 'Volga Preto', carga: 1650, comb: 'gasolina', mlKm: 125, durMax: 1750,
      vel: { agua: 0, estrada: 82, campo: 38, floresta: 15, pantano: 5 }
    },
    uaz452: {
      nome: 'Van UAZ-452', carga: 2100, comb: 'gasolina', mlKm: 160, durMax: 1600,
      vel: { agua: 0, estrada: 58, campo: 42, floresta: 22, pantano: 9 }
    },
    gaz66: {
      nome: 'Caminhão GAZ-66', carga: 4000, comb: 'diesel', mlKm: 240, durMax: 1900,
      vel: { agua: 0, estrada: 50, campo: 42, floresta: 24, pantano: 12 }
    },
    zil130: {
      nome: 'Caminhão ZIL-130', carga: 6500, comb: 'diesel', mlKm: 290, durMax: 2000,
      vel: { agua: 0, estrada: 50, campo: 34, floresta: 16, pantano: 7 }
    },
    bav485: {
      nome: 'Caminhão Anfíbio BAV-485', carga: 5500, comb: 'diesel', mlKm: 320, durMax: 2100,
      vel: { agua: 16, estrada: 45, campo: 38, floresta: 20, pantano: 15 }
    },
    kamaz: {
      nome: 'Caminhão KamAZ', carga: 11000, comb: 'diesel', mlKm: 350, durMax: 2400,
      vel: { agua: 0, estrada: 52, campo: 38, floresta: 18, pantano: 8 }
    },
    kraz255: {
      nome: 'Caminhão KrAZ-255', carga: 15000, comb: 'diesel', mlKm: 420, durMax: 2600,
      vel: { agua: 0, estrada: 48, campo: 44, floresta: 26, pantano: 14 }
    },
    mi8: {
      nome: 'Helicóptero Mi-8', carga: 9000, comb: 'diesel', mlKm: 650, durMax: 3000,
      vel: { agua: 140, estrada: 140, campo: 140, floresta: 140, pantano: 140 }
    }
  };

  // ---------------------------------------------------------------- veículos quebrados (mapa)
  const carro = (resto, gas, pecas, oleo, pneus, extra) => ({
    tanque: { item: 'gasolina', min: gas[0], max: gas[1], chance: 0.45 },
    desmontar: {
      ferramentas: [KIT, PE], resto,
      sai: [
        S('pecas_automotivas', pecas[0], pecas[1]),
        S('vela_ignicao', 0, 2),
        S('bateria_carro_quebrada', 0, 1),
        S('oleo_maquina', oleo[0], oleo[1]),
        S('pneu', pneus[0], pneus[1]),
        S('motor_gasolina_quebrado', 1, 1, 0.25),
        ...(extra || [])
      ]
    }
  });

  const caminhao = (resto, diesel, pecas, oleo, pneus, parafusos) => ({
    tanque: { item: 'diesel', min: diesel[0], max: diesel[1], chance: 0.5 },
    desmontar: {
      ferramentas: [KIT, PE], resto,
      sai: [
        S('motor_diesel_quebrado', 1, 1, 0.25),
        S('pecas_automotivas', pecas[0], pecas[1]),
        S('bateria_carro_quebrada', 0, 2),
        S('oleo_maquina', oleo[0], oleo[1]),
        S('pneu', 0, pneus),
        S('parafuso', parafusos[0], parafusos[1], 0.5),
        S('cabos_eletricos', 2, 6, 0.65),
        S('pecas_borracha', 2, 5, 0.6)
      ]
    }
  });

  const VEICULOS_QUEBRADOS = {
    bicicleta_quebrada: {
      nome: 'Bicicleta Quebrada',
      desmontar: {
        ferramentas: [KIT], resto: 'bicicleta_desmontada',
        sai: [S('pecas_bicicleta', 1, 5), S('parafuso', 1, 3, 0.45)]
      }
    },
    motocicleta_quebrada: {
      nome: 'Motocicleta Quebrada',
      tanque: { item: 'gasolina', min: 500, max: 1000, chance: 0.5 },
      desmontar: {
        ferramentas: [KIT], resto: 'motocicleta_desmontada',
        sai: [S('pecas_moto', 1, 3), S('vela_ignicao', 0, 1), S('oleo_maquina', 10, 20), S('pneu', 0, 1)]
      }
    },
    zaz968_quebrado: {
      nome: 'ZAZ-968 Quebrado',
      ...carro('zaz968_desmontado', [600, 1800], [2, 5], [10, 100], [0, 2], [S('parafuso', 2, 5, 0.5), S('pecas_borracha', 1, 3, 0.45)])
    },
    vaz2101_quebrado: {
      nome: 'VAZ-2101 Quebrado',
      ...carro('vaz2101_desmontado', [800, 2400], [1, 4], [20, 120], [0, 2], [S('parafuso', 2, 6, 0.5)])
    },
    gaz24_quebrado: {
      nome: 'GAZ-24 "Volga" Quebrado',
      ...carro('gaz24_desmontado', [1000, 3200], [3, 7], [0, 200], [0, 3], [S('parafuso', 3, 7, 0.5), S('cabos_eletricos', 1, 3, 0.5)])
    },
    uaz469_quebrado: {
      nome: 'Jipe UAZ-469 Quebrado',
      ...carro('carcaca_uaz', [900, 2800], [1, 3], [0, 80], [0, 2], [S('parafuso', 2, 6, 0.5)])
    },
    uaz452_quebrada: {
      nome: 'Van UAZ-452 Quebrada',
      ...carro('carcaca_uaz', [1000, 3500], [2, 6], [0, 150], [0, 3], [S('parafuso', 3, 7, 0.5), S('pecas_borracha', 1, 4, 0.5)])
    },
    gaz66_quebrado: { nome: 'Caminhão GAZ-66 Quebrado', ...caminhao('carcaca_caminhao_leve', [1500, 4500], [4, 7], [50, 150], 4, [4, 8]) },
    zil130_quebrado: { nome: 'Caminhão ZIL-130 Quebrado', ...caminhao('carcaca_caminhao', [2000, 5500], [6, 9], [80, 200], 6, [5, 10]) },
    kamaz_quebrado: { nome: 'Caminhão KamAZ Quebrado', ...caminhao('carcaca_caminhao', [2500, 7000], [8, 11], [120, 260], 6, [6, 12]) },
    kraz255_quebrado: { nome: 'Caminhão KrAZ-255 Quebrado', ...caminhao('carcaca_caminhao_pesado', [3000, 8500], [9, 14], [150, 320], 6, [8, 14]) }
  };

  // ---------------------------------------------------------------- carcaças (sobra da desmontagem)
  const CARCACAS = {
    bicicleta_desmontada: { nome: 'Bicicleta Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 50, 100)] } },
    motocicleta_desmontada: { nome: 'Motocicleta Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 400, 600), S('sucata_aluminio', 2, 5)] } },
    zaz968_desmontado: { nome: 'ZAZ-968 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 800, 1200), S('sucata_aluminio', 4, 9)] } },
    vaz2101_desmontado: { nome: 'VAZ-2101 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1000, 1500), S('sucata_aluminio', 5, 11)] } },
    gaz24_desmontado: { nome: 'GAZ-24 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1200, 1800), S('sucata_aluminio', 6, 14)] } },
    carcaca_uaz: { nome: 'Carcaça UAZ Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1200, 2000), S('sucata_aluminio', 6, 15)] } },
    carcaca_caminhao_leve: { nome: 'Carcaça de Caminhão Leve', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 2000, 3000), S('sucata_aluminio', 10, 20)] } },
    carcaca_caminhao: { nome: 'Carcaça do Caminhão Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 3000, 4200), S('sucata_aluminio', 14, 26)] } },
    carcaca_caminhao_pesado: { nome: 'Carcaça de Caminhão Pesado', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 4000, 5200), S('sucata_aluminio', 18, 32)] } }
  };

  // ---------------------------------------------------------------- destroços pesados (não desmontam em sucata)
  const DESTROCOS = {
    bav485_destroco: { nome: 'Caminhão Anfíbio BAV-485 (destroço)' },
    brdm2_destroco: { nome: 'BRDM-2 (destroço)' },
    t72_destroco: { nome: 'Tanque T-72 (destroço)' },
    mi8_quebrado: { nome: 'Mi-8 Quebrado' }
  };

  // ---------------------------------------------------------------- desmontar as próprias peças
  // Peças que se desmontam/serram em materiais (Inventário: item na mochila; Procurar: item no chão do local).
  // acao: texto do botão; tempo em minutos; sai: S(item, mín, máx, chance?)
  const DESMONTAR_PECAS = {
    pecas_bicicleta: {
      acao: 'Serrar', tempo: 10,
      ferramentas: [SERRA],
      sai: [S('sucata_metal', 3, 6), S('parafuso', 1, 2, 0.6)]
    },
    pecas_moto: {
      acao: 'Serrar', tempo: 10,
      ferramentas: [SERRA],
      sai: [S('aluminio', 1, 2), S('sucata_metal', 6, 12), S('arame', 1, 2, 0.65), S('parafuso', 1, 3, 0.6), S('pecas_borracha', 1, 1, 0.45)]
    },
    pecas_automotivas: {
      acao: 'Serrar', tempo: 10,
      ferramentas: [SERRA],
      sai: [S('aluminio', 1, 3), S('sucata_metal', 10, 18), S('arame', 1, 3, 0.7), S('parafuso', 1, 4, 0.65), S('pecas_borracha', 1, 2, 0.5)]
    },

    // Itens quebrados
    motor_gasolina_quebrado: {
      acao: 'Desmontar', tempo: 30, ferramentas: [KIT],
      sai: [S('pecas_automotivas', 3, 5), S('sucata_metal', 8, 14), S('aluminio', 1, 3), S('parafuso', 2, 5), S('vela_ignicao', 1, 2, 0.5)]
    },
    motor_diesel_quebrado: {
      acao: 'Desmontar', tempo: 45, ferramentas: [KIT],
      sai: [S('pecas_automotivas', 6, 10), S('sucata_metal', 15, 25), S('aluminio', 2, 4), S('parafuso', 4, 8), S('mangueira', 1, 2)]
    },
    bateria_carro_quebrada: {
      acao: 'Desmontar', tempo: 15, ferramentas: [KIT],
      sai: [S('sucata_chumbo', 3, 5), S('plastico', 1, 2), S('acido_sulfurico', 1, 1, 0.4)]
    },
    mosin_quebrado: {
      acao: 'Desmontar', tempo: 10, ferramentas: [KIT],
      sai: [S('pecas_arma', 2, 4), S('sucata_metal', 2, 4)]
    },

    // Peças de uso específico (só servem para veículos, gerador, estações...)
    bateria_carro: {
      acao: 'Desmontar', tempo: 15, ferramentas: [KIT],
      sai: [S('sucata_chumbo', 3, 5), S('plastico', 1, 2), S('acido_sulfurico', 1, 2), S('cabos_eletricos', 1, 2)]
    },
    motor_gasolina: {
      acao: 'Desmontar', tempo: 30, ferramentas: [KIT],
      sai: [S('pecas_automotivas', 5, 8), S('pecas_complexas', 1, 2), S('sucata_metal', 8, 14), S('aluminio', 1, 3), S('parafuso', 3, 6), S('vela_ignicao', 1, 4)]
    },
    motor_diesel: {
      acao: 'Desmontar', tempo: 45, ferramentas: [KIT],
      sai: [S('pecas_automotivas', 8, 12), S('pecas_complexas', 1, 3), S('sucata_metal', 15, 25), S('aluminio', 2, 4), S('parafuso', 4, 8), S('mangueira', 1, 2)]
    },
    motor_eletrico: {
      acao: 'Desmontar', tempo: 20, ferramentas: [KIT],
      sai: [S('cobre', 1, 2), S('cabos_eletricos', 2, 4), S('sucata_metal', 2, 4), S('parafuso', 1, 2)]
    },
    motor_eletrico_grande: {
      acao: 'Desmontar', tempo: 30, ferramentas: [KIT],
      sai: [S('cobre', 2, 4), S('cabos_eletricos', 4, 8), S('sucata_metal', 5, 10), S('parafuso', 2, 4), S('pecas_complexas', 1, 1, 0.5)]
    },
    motor_motosserra: {
      acao: 'Desmontar', tempo: 15, ferramentas: [KIT],
      sai: [S('pecas_basicas', 1, 2), S('sucata_metal', 2, 4), S('sucata_aluminio', 1, 2), S('parafuso', 1, 2)]
    },
    turbina: {
      acao: 'Desmontar', tempo: 45, ferramentas: [KIT],
      sai: [S('pecas_aviacao', 3, 6), S('aluminio', 4, 8), S('sucata_aluminio', 6, 12), S('liga_titanio', 1, 2, 0.4)]
    },
    bateria_nuclear: {
      acao: 'Desmontar', tempo: 30, ferramentas: [KIT],
      sai: [S('sucata_chumbo', 4, 8), S('pecas_avancadas', 1, 2), S('cabos_eletricos', 2, 4)]
    },
    pneu: {
      acao: 'Desmontar', tempo: 10, ferramentas: [KIT],
      sai: [S('pecas_borracha', 3, 5), S('arame', 1, 2)]
    },
    tanque_moto: {
      acao: 'Desmontar', tempo: 10, ferramentas: [KIT],
      sai: [S('sucata_metal', 3, 6), S('mangueira', 1, 1, 0.5)]
    },
    carrinho_construcao: {
      acao: 'Desmontar', tempo: 15, ferramentas: [KIT],
      sai: [S('sucata_metal', 4, 8), S('cano_ferro', 1, 2), S('pecas_borracha', 1, 2), S('parafuso', 1, 3)]
    }
  };

  // ---------------------------------------------------------------- nomes usados nas receitas
  const VEICULOS_APELIDOS = {
    'GAZ-24': 'gaz24',
    'Volga': 'gaz24'
  };
  const VEICULOS_GRUPOS = {};

  // ---------------------------------------------------------------- camp por veículo
  // O camp é o que o veículo em uso consegue levar.
  //   fogueira, descanso, gerador          -> nível da estação (espaços de fogo, conforto, gerador)
  //   bancada, cozinha, quimica, fundicao,
  //   curtume, alambique, estufa           -> até que nível de receita a estação abre
  // Jangada e Barco a Motor são só para a água: o camp é o do veículo que vai em cima (ou a pé).
  const CAMP_APE = { fogueira: 1, descanso: 1 };
  const CARRO = { fogueira: 3, descanso: 4, cozinha: 5, quimica: 4 };
  const CAMINHAO = { bancada: 10, cozinha: 10, quimica: 7, fundicao: 8, curtume: 4, alambique: 4, estufa: 1 };
  const CAMP_VEICULO = {
    bicicleta:           { fogueira: 1, descanso: 2 },
    bicicleta_carrinho:  { fogueira: 2, descanso: 2, bancada: 3 },
    carrinho_motorizado: { fogueira: 2, descanso: 3, bancada: 4, cozinha: 5 },
    motocicleta:         { fogueira: 2, descanso: 3, bancada: 5, cozinha: 5 },
    zaz968:      { ...CARRO, bancada: 6 },
    vaz2101:     { ...CARRO, bancada: 6 },
    gaz24:       { ...CARRO, bancada: 7 },
    uaz469:      { ...CARRO, bancada: 8 },
    volga_preto: { ...CARRO, bancada: 8 },
    uaz452:      { fogueira: 4, descanso: 6, bancada: 9, cozinha: 10, quimica: 7, gerador: 4 },
    gaz66:       { ...CAMINHAO, fogueira: 5, descanso: 6, gerador: 7 },
    zil130:      { ...CAMINHAO, fogueira: 6, descanso: 6, gerador: 8 },
    bav485:      { ...CAMINHAO, fogueira: 6, descanso: 6, gerador: 8 },
    kamaz:       { ...CAMINHAO, fogueira: 7, descanso: 7, gerador: 9 },
    kraz255:     { ...CAMINHAO, fogueira: 8, descanso: 7, gerador: 10 },
    mi8:         { fogueira: 3, descanso: 8, bancada: 10, cozinha: 10, quimica: 7, gerador: 7 }
  };

  // ---------------------------------------------------------------- quem leva quem (carretinha, reboque, nas costas)
  // Jangada e Barco a Motor são ACESSÓRIOS: não são veículo em uso, não entram no camp; vão junto e são
  // usados sozinhos nos trechos de água. O peso do que vai junto NÃO conta na carga.
  //   Em terra: CARREGA[quem leva] = { barco: [o que leva de barco], veiculo: [o que leva de veículo] } (1 de cada)
  //             'pe' = a pé (jangada nas costas)
  //   Na água:  o barco leva você + o veículo em uso, se for pequeno (até moto). Carro não vai no barco.
  const VEIC_PEQUENOS = ['bicicleta', 'bicicleta_carrinho', 'carrinho_motorizado', 'motocicleta'];
  const CARROS_PEQUENOS = ['zaz968', 'vaz2101'];
  const VEIC_BARCOS = ['jangada', 'barco_motor'];
  const CAMINHOES = ['gaz66', 'zil130', 'bav485', 'kamaz', 'kraz255'];
  const CARREGA = {
    pe: { barco: ['jangada'] },
    bicicleta: { barco: ['jangada'] },
    bicicleta_carrinho: { barco: ['jangada'] },
    carrinho_motorizado: { barco: VEIC_BARCOS },
    motocicleta: { barco: VEIC_BARCOS },
    mi8: {}
  };
  for (const id of ['zaz968', 'vaz2101', 'gaz24', 'uaz469', 'volga_preto', 'uaz452']) CARREGA[id] = { barco: VEIC_BARCOS };
  for (const id of CAMINHOES) CARREGA[id] = { barco: VEIC_BARCOS, veiculo: [...VEIC_PEQUENOS, ...CARROS_PEQUENOS] };
  // Vaga que o item ocupa em quem leva ('barco' | 'veiculo' | null = não leva)
  function vagaEm(quemLeva, vid) {
    const c = CARREGA[quemLeva] || {};
    if (VEIC_BARCOS.includes(vid)) return (c.barco || []).includes(vid) ? 'barco' : null;
    return (c.veiculo || []).includes(vid) ? 'veiculo' : null;
  }

  Object.assign(globalThis, {
    VEICULOS, VEICULOS_QUEBRADOS, CARCACAS, DESTROCOS, DESMONTAR_PECAS, VEICULOS_APELIDOS, VEICULOS_GRUPOS,
    CAMP_APE, CAMP_VEICULO, VEIC_PEQUENOS, CARROS_PEQUENOS, VEIC_BARCOS, CAMINHOES, CARREGA, vagaEm
  });
})();
