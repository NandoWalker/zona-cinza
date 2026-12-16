// Veículos: montados (saem das receitas da Bancada) e quebrados (objetos achados no mapa para desmontar).
// Só dados, ainda sem uso no jogo e ainda sem lugar no mapa.
//
// Desmontar um veículo quebrado:
//   0. Drenar o tanque, se tiver combustível           -> tanque: { item, min, max }
//   1. Desmontar (tira as peças, sobra a carcaça)      -> desmontar: { ferramentas, resto, sai }
//   2. Serrar a carcaça (vira sucata)                  -> CARCACAS[resto].cortar: { ferramentas, sai }
//   sai = [{ item, min, max, chance }]  min/max = quantidade (ml para líquidos)
//         sem chance = sai sempre | chance = 0..1 | null = a definir
//
// Fonte: lista "Desmontar veículos quebrados" do projeto.
(function () {
  'use strict';

  const KIT = 'Kit de Ferramentas', PE = 'Pé de Cabra', SERRA = 'Serra de Metal';
  const CORTAR = [SERRA, PE, KIT];
  const S = (item, min, max, chance) => (chance === undefined ? { item, min, max } : { item, min, max, chance });
  const ND = null; // a definir

  // ---------------------------------------------------------------- veículos montados (receitas da Bancada)
  const VEICULOS = {
    bicicleta: { nome: 'Bicicleta' },
    bicicleta_carrinho: { nome: 'Bicicleta com Carrinho' },
    jangada: { nome: 'Jangada' },
    carrinho_motorizado: { nome: 'Carrinho Motorizado' },
    barco_motor: { nome: 'Barco a Motor' },
    motocicleta: { nome: 'Motocicleta' },
    zaz968: { nome: 'Carro ZAZ-968' },
    vaz2101: { nome: 'Carro VAZ-2101' },
    gaz24: { nome: 'Carro GAZ-24 (Volga)' },
    uaz469: { nome: 'Jipe UAZ-469' },
    volga_preto: { nome: 'Volga Preto' },
    uaz452: { nome: 'Van UAZ-452' },
    gaz66: { nome: 'Caminhão GAZ-66' },
    zil130: { nome: 'Caminhão ZIL-130' },
    bav485: { nome: 'Caminhão Anfíbio BAV-485' },
    kamaz: { nome: 'Caminhão KamAZ' },
    kraz255: { nome: 'Caminhão KrAZ-255' },
    carro_eletrico: { nome: 'Carro Elétrico' },
    mi8: { nome: 'Helicóptero Mi-8' }
  };

  // ---------------------------------------------------------------- veículos quebrados (mapa)
  const carro = (resto, pecas, oleo, pneus, extra) => ({
    tanque: { item: 'gasolina', min: ND, max: ND },             // gasolina residual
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

  const caminhao = (pneus) => ({
    tanque: { item: 'diesel', min: ND, max: ND },               // diesel residual
    desmontar: {
      ferramentas: [KIT, PE], resto: 'carcaca_caminhao',
      sai: [
        S('motor_diesel_quebrado', 1, 1, 0.25),
        S('pecas_automotivas', 4, 12),                           // "4 a 12+, aumenta com o tamanho do caminhão"
        S('bateria_carro_quebrada', 0, 2),
        S('oleo_maquina', 50, 300),                              // "50 a 300+"
        S('pneu', 0, pneus),
        S('parafuso', ND, ND, 0.5),
        S('cabos_eletricos', ND, ND, ND),
        S('pecas_borracha', ND, ND, ND)
      ]
    },
    obs: 'Peças Automotivas, Óleo e Sucata aumentam conforme o tamanho do caminhão (valor por caminhão a definir).'
  });

  const VEICULOS_QUEBRADOS = {
    bicicleta_quebrada: {
      nome: 'Bicicleta Quebrada',
      desmontar: {
        ferramentas: [KIT], resto: 'bicicleta_desmontada',
        sai: [S('pecas_bicicleta', 1, 5), S('parafuso', ND, ND, ND)]
      }
    },
    motocicleta_quebrada: {
      nome: 'Motocicleta Quebrada',
      tanque: { item: 'gasolina', min: 500, max: 1000 },
      desmontar: {
        ferramentas: [KIT], resto: 'motocicleta_desmontada',
        sai: [S('pecas_moto', 1, 3), S('vela_ignicao', 0, 1), S('oleo_maquina', 10, 20), S('pneu', 0, 1)]
      }
    },
    zaz968_quebrado: {
      nome: 'ZAZ-968 Quebrado',
      ...carro('zaz968_desmontado', [2, 5], [10, 100], [0, 2], [S('parafuso', ND, ND, ND), S('pecas_borracha', ND, ND, ND)])
    },
    vaz2101_quebrado: {
      nome: 'VAZ-2101 Quebrado',
      ...carro('vaz2101_desmontado', [1, 4], [20, 120], [0, 2], [S('parafuso', ND, ND, 0.5)])
    },
    gaz24_quebrado: {
      nome: 'GAZ-24 "Volga" Quebrado',
      ...carro('gaz24_desmontado', [3, 7], [0, 200], [0, 3])
    },
    uaz469_quebrado: {
      nome: 'Jipe UAZ-469 Quebrado',
      ...carro('carcaca_uaz', [1, 2], [0, 80], [0, 1])
    },
    uaz452_quebrada: {
      nome: 'Van UAZ-452 Quebrada',
      ...carro('carcaca_uaz', [2, 6], [0, 150], [0, 3])
    },
    gaz66_quebrado: { nome: 'Caminhão GAZ-66 Quebrado', ...caminhao(4) },
    zil130_quebrado: { nome: 'Caminhão ZIL-130 Quebrado', ...caminhao(6) },
    kamaz_quebrado: { nome: 'Caminhão KamAZ Quebrado', ...caminhao(6) },
    kraz255_quebrado: { nome: 'Caminhão KrAZ-255 Quebrado', ...caminhao(6) }
  };

  // ---------------------------------------------------------------- carcaças (sobra da desmontagem)
  const CARCACAS = {
    bicicleta_desmontada: { nome: 'Bicicleta Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 50, 100)] } },
    motocicleta_desmontada: { nome: 'Motocicleta Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 400, 600)] } },
    zaz968_desmontado: { nome: 'ZAZ-968 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 800, 1200), S('sucata_aluminio', ND, ND)] } },
    vaz2101_desmontado: { nome: 'VAZ-2101 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1000, 1500), S('sucata_aluminio', ND, ND)] } },
    gaz24_desmontado: { nome: 'GAZ-24 Desmontado', carro: true, cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1200, 1800), S('sucata_aluminio', ND, ND)] } },
    carcaca_uaz: { nome: 'Carcaça UAZ Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 1200, 2000), S('sucata_aluminio', ND, ND)] } },
    carcaca_caminhao: { nome: 'Carcaça do Caminhão Desmontada', cortar: { ferramentas: CORTAR, sai: [S('sucata_metal', 2000, 5000), S('sucata_aluminio', ND, ND)] } }
  };

  // ---------------------------------------------------------------- destroços pesados (não desmontam em sucata)
  const DESTROCOS = {
    bav485_destroco: { nome: 'Caminhão Anfíbio BAV-485 (destroço)' },
    brdm2_destroco: { nome: 'BRDM-2 (destroço)' },
    t72_destroco: { nome: 'Tanque T-72 (destroço)' },
    mi8_quebrado: { nome: 'Mi-8 Quebrado' }                     // base da receita Helicóptero Mi-8
  };
  for (const id in DESTROCOS) DESTROCOS[id].obs = 'Destroço fixo: não desmonta em sucata; serve de base de restauração.';

  // ---------------------------------------------------------------- desmontar as próprias peças
  // A Bateria de Carro Quebrada vira Chumbo na receita "Chumbo" da Fundição (dados/bancadas.js).
  const pecaSerrada = () => ({
    ferramentas: [SERRA],
    sai: [S('aluminio', ND, ND), S('sucata_metal', ND, ND), S('arame', ND, ND), S('parafuso', ND, ND), S('pecas_borracha', ND, ND)]
  });
  const DESMONTAR_PECAS = { pecas_moto: pecaSerrada(), pecas_automotivas: pecaSerrada() };

  // ---------------------------------------------------------------- nomes usados nas receitas
  const VEICULOS_APELIDOS = {
    'Moto Quebrada': 'motocicleta_quebrada',
    'Carcaça VAZ-2101': 'vaz2101_desmontado',
    'GAZ-24': 'gaz24',
    'Volga': 'gaz24'
  };
  const VEICULOS_GRUPOS = {
    'Carcaça de Carro': Object.keys(CARCACAS).filter(id => CARCACAS[id].carro)
  };

  Object.assign(globalThis, { VEICULOS, VEICULOS_QUEBRADOS, CARCACAS, DESTROCOS, DESMONTAR_PECAS, VEICULOS_APELIDOS, VEICULOS_GRUPOS });
})();
