// Lugares únicos: cada um tem a sua própria tabela de loot.
// Um lugar que está aqui usa esta tabela, e não a do tipo dele (dados/tipos.js).
// Os demais lugares do mapa usam a tabela do tipo.
//
// A chave é o id do lugar em dados/locais.js.
// As tabelas estão vazias: serão preenchidas depois, no mesmo formato de tipos.js:
//   L('id_do_item', chance, min, max)
(function () {
  const L = (item, chance, min, max) => ({ item, chance, qtd: [min, max === undefined ? min : max] });

  globalThis.LOCAIS_UNICOS = {
    // ---------------------------------------------------------------- Cidades únicas
    'prypiat':             { nome: 'Prypiat',                           loot: [] },
    'chornobyl':           { nome: 'Chornobyl',                         loot: [] },
    'poliske':             { nome: 'Poliske',                           loot: [] },
    'slavutych':           { nome: 'Slavutych',                         loot: [] },
    'chernihiv':           { nome: 'Chernihiv',                         loot: [] },

    // ---------------------------------------------------------------- Aldeias únicas
    'kopachi':             { nome: 'Kopachi',                           loot: [] },
    'zalissia':            { nome: 'Zalissia',                          loot: [] },
    'paryshiv':            { nome: 'Paryshiv',                          loot: [] },

    // ---------------------------------------------------------------- Outros lugares únicos
    'usina':               { nome: 'Usina de Chornobyl',                loot: [] },
    'duga':                { nome: 'Duga-1',                            loot: [] },
    'floresta-vermelha':   { nome: 'Floresta Vermelha',                 loot: [] },
    'lago-resfriamento':   { nome: 'Lago de resfriamento',              loot: [] },
    'deposito-buriakivka': { nome: 'Depósito Buriakivka',               loot: [] },
    'complexo-vektor':     { nome: 'Complexo Vektor',                   loot: [] },
    'deposito-pidlisnyi':  { nome: 'Depósito Pidlisnyi',                loot: [] },
    'cemiterio-rozsokha':  { nome: 'Cemitério de veículos de Rozsokha', loot: [] },
    'estacao-yaniv':       { nome: 'Estação Yaniv',                     loot: [] },
    'posto-dytiatky':      { nome: 'Posto Dytiatky',                    loot: [] },
  };
})();
