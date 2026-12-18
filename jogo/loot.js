// Sorteio de loot dos locais do mapa, prédios de cidades e biomas.
// Lugar único (dados/unicos.js, LOCAIS_UNICOS) usa a própria tabela;
// os demais usam a tabela do tipo (dados/tipos.js, TIPOS_LOCAIS).
//
//   Loot.gerar('riacho')                  -> lista de { item, qtd } sorteados
//   Loot.gerar('riacho', { semente: 42 }) -> mesmo resultado sempre para a mesma semente
//   Loot.gerarDoLocal(local, dia)         -> loot de um local de locais.js num dia do jogo
//   Loot.possivel('riacho')               -> tudo o que pode sair, com chance e quantidade
//   Loot.sortear(tabela, opcoes)          -> sorteia com multiplicador de busca (opcoes.multChance)
//   Loot.validar()                        -> lista de erros nas tabelas (vazia = tudo certo)
(function () {
  'use strict';

  // Gerador pseudoaleatório com semente (mulberry32): mesma semente, mesma sequência.
  function rngSemente(semente) {
    let a = semente >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Transforma um texto (ex.: id do local) em número para usar como semente.
  function hash(texto) {
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function tipo(tipoId) {
    const t = globalThis.TIPOS_LOCAIS[tipoId];
    if (!t) throw new Error('Tipo de local desconhecido: ' + tipoId);
    return t;
  }

  // Tabela de loot de um local: a dele, se for único; senão, a do tipo.
  function tabelaDoLocal(local) {
    const u = globalThis.LOCAIS_UNICOS && globalThis.LOCAIS_UNICOS[local.id];
    return u ? u.loot : tipo(local.tipo).loot;
  }

  function sortear(tabela, opcoes) {
    const o = opcoes || {};
    const rng = o.rng || (o.semente !== undefined ? rngSemente(o.semente) : Math.random);
    const multChance = o.multChance !== undefined ? o.multChance : 1;
    const multQtd = o.multQtd !== undefined ? o.multQtd : 1;
    const achados = [];
    for (const linha of tabela) {
      const ch = Math.min(0.98, Math.max(0.01, linha.chance * multChance));
      if (rng() < ch) {
        const [min, max] = linha.qtd;
        const base = min + Math.floor(rng() * (max - min + 1));
        achados.push({
          item: linha.item,
          qtd: Math.max(1, Math.round(base * multQtd))
        });
      }
    }
    return achados;
  }

  function gerar(tipoId, opcoes) {
    return sortear(tipo(tipoId).loot, opcoes);
  }

  function gerarDoLocal(local, dia) {
    return sortear(tabelaDoLocal(local), { semente: hash(local.id + ':' + (dia || 0)) });
  }

  function possivel(tipoId) {
    return tipo(tipoId).loot.map((l) => ({
      item: l.item,
      chance: l.chance,
      qtd: l.qtd.slice()
    }));
  }

  function validarTabela(id, tabela, erros) {
    for (const l of tabela || []) {
      if (globalThis.ITENS && !globalThis.ITENS[l.item]) erros.push(`${id}: item inexistente "${l.item}"`);
      if (!(l.chance > 0 && l.chance <= 1)) erros.push(`${id}/${l.item}: chance fora de 0–1`);
      if (!(l.qtd[0] >= 1 && l.qtd[1] >= l.qtd[0])) erros.push(`${id}/${l.item}: quantidade inválida`);
    }
  }

  function validarVeiculos(id, lista, erros) {
    if (!lista) return;
    for (const v of lista) {
      const ok = (globalThis.VEICULOS_QUEBRADOS && globalThis.VEICULOS_QUEBRADOS[v.id]) ||
                 (globalThis.DESTROCOS && globalThis.DESTROCOS[v.id]);
      if (!ok) erros.push(`${id}: veículo quebrado/destroço inexistente "${v.id}"`);
      if (!(v.chance > 0 && v.chance <= 1)) erros.push(`${id}/${v.id}: chance de veículo inválida`);
    }
  }

  function validar() {
    const erros = [];
    for (const [id, t] of Object.entries(globalThis.TIPOS_LOCAIS || {})) {
      if (!t.icone) erros.push(`${id}: sem ícone`);
      if (![1, 2, 3, 4].includes(t.nivel)) erros.push(`${id}: nível inválido`);
      validarTabela(id, t.loot, erros);
      validarVeiculos(id, t.veiculos, erros);
    }
    const ids = globalThis.LOCAIS ? new Set(globalThis.LOCAIS.map((l) => l.id)) : null;
    for (const [id, u] of Object.entries(globalThis.LOCAIS_UNICOS || {})) {
      if (ids && !ids.has(id)) erros.push(`único "${id}": não existe em locais.js`);
      validarTabela(id, u.loot, erros);
      validarVeiculos(id, u.veiculos, erros);
    }
    for (const [id, p] of Object.entries(globalThis.PREDIOS_CIDADE || {})) {
      validarTabela('predio:' + id, p.loot, erros);
      validarVeiculos('predio:' + id, p.veiculos, erros);
    }
    for (const [id, b] of Object.entries(globalThis.BIOMAS_COLETA || {})) {
      validarTabela('bioma:' + id, b.loot, erros);
    }
    return erros;
  }

  globalThis.Loot = { gerar, gerarDoLocal, tabelaDoLocal, possivel, sortear, validar, rngSemente, hash };
})();
