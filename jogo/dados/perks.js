// Atributos de combate/proteção/durabilidade dos itens equipáveis e catálogo de Perks (Habilidades).
// Todos os IDs correspondem exatamente a dados/itens.js.
(function () {
  'use strict';

  // Armas: tipo ('corpo'|'besta'|'pistola'|'escopeta'|'fuzil'|'rifle'|'metralhadora'|'pesada'),
  // dano [min, max], alcance (células), pa (Pontos de Ação), municao (id em ITENS ou null), durMax (usos)
  const A = (tipo, min, max, alcance, pa, municao, durMax, extra) => ({
    tipo, dano: [min, max], alcance, pa, municao: municao || null, durMax: durMax || 60, ...(extra || {})
  });

  const DADOS_ARMAS = {
    // armas brancas
    clava_madeira:           A('corpo', 8, 13, 1, 1, null, 35),
    lanca_silex:             A('corpo', 10, 16, 2, 1, null, 35),
    clava_pregos:            A('corpo', 14, 22, 1, 1, null, 50, { sangramento: 4 }),
    lanca_metal:             A('corpo', 18, 28, 2, 1, null, 65, { sangramento: 5 }),
    pa_sapador:              A('corpo', 20, 30, 1, 1, null, 80),
    sabre:                   A('corpo', 28, 42, 1, 1, null, 95, { sangramento: 8 }),
    lanca_ferro:             A('corpo', 30, 44, 2, 1, null, 95, { perfura: 0.25 }),
    lanca_aco:               A('corpo', 42, 58, 2, 1, null, 130, { perfura: 0.35 }),
    clava_choque:            A('corpo', 45, 65, 1, 1, null, 110, { atordoa: true }),

    // bestas
    besta_simples:           A('besta', 15, 23, 4, 2, 'virote', 55),
    besta_melhorada:         A('besta', 24, 35, 4, 2, 'virote', 75),
    besta_pesada:            A('besta', 38, 52, 5, 2, 'virote', 95, { perfura: 0.3 }),

    // pistolas e revólveres (1 PA)
    garrucha:                A('pistola', 16, 24, 3, 1, 'cartucho_caseiro', 45),
    pistola_caseira:         A('pistola', 22, 32, 3, 1, 'cartucho_caseiro', 60),
    makarov:                 A('pistola', 22, 30, 3, 1, 'municao_pistola', 85),
    nagant:                  A('pistola', 26, 36, 4, 1, 'municao_pistola', 90),
    revolver_caseiro:        A('pistola', 28, 38, 3, 1, 'municao_pistola', 70),
    tt33:                    A('pistola', 32, 44, 4, 1, 'municao_pistola', 95, { perfura: 0.25 }),
    pb:                      A('pistola', 34, 46, 4, 1, 'municao_pistola', 95, { critico: 0.25 }),
    aps:                     A('pistola', 40, 54, 3, 1, 'municao_pistola', 105),
    skorpion:                A('pistola', 48, 64, 3, 1, 'municao_pistola', 115),
    pepperbox:               A('pistola', 54, 72, 3, 1, 'municao_pistola', 120),
    ots33:                   A('pistola', 58, 76, 4, 1, 'municao_pistola', 130),

    // escopetas (cone curto / alto impacto)
    espingarda_chumbinho:    A('escopeta', 24, 36, 3, 2, 'cartucho_caseiro', 55),
    izh18:                   A('escopeta', 34, 48, 3, 2, 'cartucho_escopeta', 80),
    escopeta_caseira:        A('escopeta', 36, 52, 3, 2, 'cartucho_escopeta', 70, { area: 'adjacente' }),
    toz34:                   A('escopeta', 46, 64, 3, 2, 'cartucho_escopeta', 95, { area: 'adjacente' }),
    toz87:                   A('escopeta', 52, 70, 3, 2, 'cartucho_escopeta', 105, { area: 'adjacente' }),
    mts255:                  A('escopeta', 62, 82, 4, 2, 'cartucho_escopeta', 115),
    saiga12:                 A('escopeta', 74, 96, 3, 2, 'cartucho_escopeta', 130, { area: 'adjacente' }),

    // submetralhadoras e fuzis de assalto
    pps43:                   A('fuzil', 26, 38, 4, 2, 'municao_pistola', 80),
    ppsh41:                  A('fuzil', 32, 46, 4, 2, 'municao_pistola', 85, { area: 'adjacente' }),
    submetralhadora_caseira: A('fuzil', 34, 48, 4, 2, 'municao_pistola', 75),
    aks74u:                  A('fuzil', 38, 52, 4, 2, 'municao_fuzil_assalto', 95),
    fuzil_assalto_caseiro:   A('fuzil', 42, 58, 5, 2, 'municao_fuzil_assalto', 85),
    ak74:                    A('fuzil', 48, 64, 5, 2, 'municao_fuzil_assalto', 115),
    akms:                    A('fuzil', 56, 74, 5, 2, 'municao_fuzil_assalto', 120),
    akm:                     A('fuzil', 64, 84, 5, 2, 'municao_fuzil_assalto', 130),
    an94:                    A('fuzil', 78, 102, 5, 2, 'municao_fuzil_assalto', 140, { perfura: 0.3 }),

    // rifles de precisão
    mosquete:                A('rifle', 30, 44, 5, 2, 'cartucho_caseiro', 60, { perfura: 0.25 }),
    rifle_caseiro:           A('rifle', 36, 52, 5, 2, 'municao_rifle', 75, { perfura: 0.3 }),
    berdan:                  A('rifle', 44, 60, 6, 2, 'municao_rifle', 85, { perfura: 0.35 }),
    mosin_quebrado:          A('rifle', 22, 32, 4, 2, 'municao_rifle', 25),
    mosin:                   A('rifle', 54, 72, 6, 2, 'municao_rifle', 110, { perfura: 0.45 }),
    mosin_sniper:            A('rifle', 66, 88, 7, 2, 'municao_rifle', 120, { perfura: 0.55, critico: 0.25 }),
    svt40:                   A('rifle', 62, 82, 6, 2, 'municao_rifle', 115, { perfura: 0.4 }),
    svd:                     A('rifle', 85, 112, 7, 2, 'municao_rifle', 135, { perfura: 0.65, critico: 0.3 }),

    // metralhadoras
    dp27:                    A('metralhadora', 44, 62, 5, 3, 'municao_rifle', 100, { area: 'adjacente' }),
    mt:                      A('metralhadora', 52, 72, 5, 3, 'municao_rifle', 105, { area: 'adjacente' }),
    metralhadora_caseira:    A('metralhadora', 50, 70, 5, 3, 'municao_rifle', 90, { area: 'adjacente' }),
    rp46:                    A('metralhadora', 64, 86, 5, 3, 'municao_rifle', 115, { area: 'adjacente' }),
    rpk74:                   A('metralhadora', 68, 90, 5, 2, 'municao_fuzil_assalto', 125, { area: 'adjacente' }),
    pkm:                     A('metralhadora', 84, 110, 6, 3, 'municao_rifle', 145, { area: 'adjacente' }),

    // armas pesadas e especiais
    lanca_chamas:            A('pesada', 55, 78, 3, 2, 'gasolina', 90, { area: 'cruz', custoMunicao: 50 }),
    lanca_foguetes_caseiro:  A('pesada', 75, 105, 5, 3, 'granada_polvora', 75, { area: 'cruz' }),
    perfurador:              A('pesada', 80, 108, 6, 3, 'municao_rifle', 95, { perfura: 0.85 }),
    rpg7:                    A('pesada', 115, 155, 6, 3, 'pg7', 110, { area: 'cruz' })
  };

  // Roupas e Armaduras: blindagem (absorção em combate), rad (% redução radiação 0..1), durMax
  const DADOS_ROUPAS = {
    roupas_caseiras:    { blindagem: 10,  rad: 0.05, durMax: 45 },
    colete_caseiro:     { blindagem: 25,  rad: 0.05, durMax: 60 },
    uniforme_reforcado: { blindagem: 32,  rad: 0.10, durMax: 75 },
    armadura_estrada:   { blindagem: 45,  rad: 0.10, durMax: 85 },
    uniforme_blindado:  { blindagem: 58,  rad: 0.15, durMax: 95 },
    armadura_couro:     { blindagem: 70,  rad: 0.12, durMax: 110 },
    armadura_quitina:   { blindagem: 88,  rad: 0.22, durMax: 120 },
    armadura_ferro:     { blindagem: 105, rad: 0.15, durMax: 130 },
    armadura_aco:       { blindagem: 130, rad: 0.18, durMax: 150 },
    armadura_titanio:   { blindagem: 165, rad: 0.25, durMax: 190 },
    traje_protecao:     { blindagem: 140, rad: 0.55, durMax: 170 }
  };

  // Máscaras de Gás: rad (% redução radiação 0..1), durMax (horas/buscas equivalentes)
  const DADOS_MASCARAS = {
    respirador_caseiro:  { rad: 0.20, durMax: 30 },
    gp4:                 { rad: 0.35, durMax: 45 },
    mm1:                 { rad: 0.45, durMax: 55 },
    gp5:                 { rad: 0.55, durMax: 65 },
    gp7:                 { rad: 0.65, durMax: 80 },
    pmg:                 { rad: 0.72, durMax: 90 },
    mascara_ferro:       { rad: 0.74, durMax: 130 },
    mascara_confortavel: { rad: 0.78, durMax: 110 },
    mascara_elite:       { rad: 0.85, durMax: 140 }
  };

  // Iluminação (Seção 8: Tocha +5%, Vela +10%, Lanterna +20–30%, Holofote +40%+; 1 uso por busca)
  const DADOS_LUZ = {
    tocha:            { bonus: 0.05, durMax: 12 },
    vela_lata:        { bonus: 0.10, durMax: 25 },
    lanterna_dinamo:  { bonus: 0.18, durMax: 80 },
    lanterna_pilha:   { bonus: 0.25, durMax: 35 },
    lanterna_bateria: { bonus: 0.30, durMax: 55 },
    refletor:         { bonus: 0.40, durMax: 70 },
    holofote:         { bonus: 0.45, durMax: 95 }
  };

  // Durabilidade das ferramentas (usos em desmontagem / arrombamento / escombros)
  const DADOS_FERRAMENTAS = {
    faca_silex: 15, faca_metal: 30, faca_ferro: 55, faca_aco: 95,
    machado_silex: 15, machado_metal: 30, machado_ferro: 55, machado_aco: 95,
    pa_caseira: 25, pa_sapador: 50, pa_ferro: 60, pa_aco: 100,
    pe_cabra_ferro: 45, pe_cabra_aco: 90,
    ferramentas_caseiras: 25, kit_ferro: 55, kit_aco: 100,
    serra_metal: 45
  };

  // ======================================================================== Perks (Habilidades)
  // raridade: 'ouro' | 'prata' | 'bronze'
  const PERKS = [
    // Ouro
    { id: 'treinamento',   nome: 'Treinamento Tático',   raridade: 'ouro', max: 1, desc: '+1 PA máximo e +1 PA recuperado por turno em combate.' },
    { id: 'tatica',        nome: 'Tática de Zona',       raridade: 'ouro', max: 1, desc: '+1 PA no início de cada combate.' },
    { id: 'carrasco',      nome: 'Carrasco',             raridade: 'ouro', max: 1, desc: 'Recupera +1 PA sempre que elimina um inimigo no turno.' },
    { id: 'ninguem_sai',   nome: 'Ninguém Sai!',         raridade: 'ouro', max: 1, desc: 'Com Rifle equipado, dispara 1 tiro livre quando um inimigo se aproxima no alcance.' },
    { id: 'vingador',      nome: 'Vingador',             raridade: 'ouro', max: 1, desc: 'Com Pistola equipada, contra-ataca gratuitamente 1 vez por turno ao sofrer ataque.' },
    { id: 'sortudo',       nome: 'Sortudo',              raridade: 'ouro', max: 1, desc: 'Evita um golpe fatal em combate uma vez por batalha (fica com 1% de Vida) e +8% busca.' },

    // Prata
    { id: 'olho_agucado',  nome: 'Olho Aguçado',         raridade: 'prata', max: 1, desc: '+1 de alcance para todas as armas de distância.' },
    { id: 'passo_rapido',  nome: 'Passo Rápido',         raridade: 'prata', max: 2, desc: '+1 célula de movimento por PA em combate por nível.' },
    { id: 'tatu',          nome: 'Couraça (Tatu)',       raridade: 'prata', max: 3, desc: '+12% de blindagem na armadura equipada por nível.' },
    { id: 'cacador_monstros', nome: 'Caçador da Zona',   raridade: 'prata', max: 3, desc: '+12% de dano contra mutantes e animais radioativos por nível.' },
    { id: 'cacador_cabecas',  nome: 'Caçador de Saqueadores', raridade: 'prata', max: 3, desc: '+12% de dano contra inimigos humanos por nível.' },
    { id: 'saqueador',     nome: 'Saqueador Veterano',   raridade: 'prata', max: 3, desc: '+10% de chance de encontrar itens ao vasculhar prédios por nível.' },
    { id: 'mula_carga',    nome: 'Mula de Carga',        raridade: 'prata', max: 4, desc: '+10 kg de capacidade de peso a pé por nível.' },
    { id: 'pele_chumbo',   nome: 'Pele de Chumbo',       raridade: 'prata', max: 3, desc: '+10% de resistência natural contra radiação por nível.' },
    { id: 'acougueiro',    nome: 'Açougueiro',           raridade: 'prata', max: 3, desc: '+25% de carne, pele, ossos e partes mutantes ao abater criaturas por nível.' },
    { id: 'fazendeiro',    nome: 'Agrônomo da Estufa',   raridade: 'prata', max: 3, desc: '+20% de colheita nas receitas da Estufa e coleta de plantas por nível.' },

    // Bronze
    { id: 'esp_pistola',   nome: 'Especialista em Pistolas',       raridade: 'bronze', max: 5, desc: '+7% de dano com pistolas e revólveres por nível.' },
    { id: 'esp_escopeta',  nome: 'Especialista em Escopetas',      raridade: 'bronze', max: 5, desc: '+7% de dano com escopetas por nível.' },
    { id: 'esp_fuzil',     nome: 'Especialista em Fuzis',          raridade: 'bronze', max: 5, desc: '+7% de dano com submetralhadoras e fuzis de assalto por nível.' },
    { id: 'esp_rifle',     nome: 'Atirador de Elite (Rifles)',     raridade: 'bronze', max: 5, desc: '+7% de dano com rifles de precisão por nível.' },
    { id: 'esp_metralha',  nome: 'Especialista em Metralhadoras',  raridade: 'bronze', max: 5, desc: '+7% de dano com metralhadoras e armas pesadas por nível.' },
    { id: 'esp_besta',     nome: 'Especialista em Bestas',         raridade: 'bronze', max: 5, desc: '+8% de dano com bestas por nível.' },
    { id: 'esp_corpo',     nome: 'Combate Corpo a Corpo',          raridade: 'bronze', max: 5, desc: '+9% de dano com armas brancas e desarmado por nível.' },
    { id: 'maratonista',   nome: 'Andarilho',                      raridade: 'bronze', max: 3, desc: '+10% de velocidade de caminhada a pé por nível.' },
    { id: 'metabolismo',   nome: 'Sobrevivente Frugal',            raridade: 'bronze', max: 3, desc: '-8% de gasto de Fome, Água e Cansaço por nível.' },
    { id: 'econ_armas',    nome: 'Manutenção Cuidadosa',           raridade: 'bronze', max: 3, desc: '25% de chance por nível de não gastar durabilidade de armas, ferramentas e lanternas.' },
    { id: 'econ_motor',    nome: 'Mecânico de Estrada',            raridade: 'bronze', max: 3, desc: '-10% de consumo de combustível e desgaste de veículos por nível.' }
  ];

  const PERKS_POR_ID = {};
  for (const p of PERKS) PERKS_POR_ID[p.id] = p;

  Object.assign(globalThis, {
    DADOS_ARMAS, DADOS_ROUPAS, DADOS_MASCARAS, DADOS_LUZ, DADOS_FERRAMENTAS,
    PERKS, PERKS_POR_ID
  });
})();
