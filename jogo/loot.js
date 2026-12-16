// Sorteio de loot dos locais do mapa.
// Depende de dados/itens.js (ITENS) e dados/tipos.js (TIPOS_LOCAIS).
//
//   Loot.gerar('riacho')                  -> ex.: [{ item: 'agua_suja', nome: 'Água suja', qtd: 3 }]
//   Loot.gerar('riacho', { semente: 42 }) -> mesmo resultado sempre para a mesma semente
//   Loot.gerarDoLocal(local, dia)         -> loot de um local de locais.js num dia do jogo
//   Loot.possivel('riacho')               -> tudo o que pode sair, com chance e quantidade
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

  function gerar(tipoId, opcoes) {
    const o = opcoes || {};
    const rng = o.rng || (o.semente !== undefined ? rngSemente(o.semente) : Math.random);
    const achados = [];
    for (const linha of tipo(tipoId).loot) {
      if (rng() < linha.chance) {
        const [min, max] = linha.qtd;
        achados.push({
          item: linha.item,
          nome: globalThis.ITENS[linha.item].nome,
          qtd: min + Math.floor(rng() * (max - min + 1))
        });
      }
    }
    return achados;
  }

  function gerarDoLocal(local, dia) {
    return gerar(local.tipo, { semente: hash(local.id + ':' + (dia || 0)) });
  }

  function possivel(tipoId) {
    return tipo(tipoId).loot.map((l) => ({
      item: l.item,
      nome: globalThis.ITENS[l.item].nome,
      chance: l.chance,
      qtd: l.qtd.slice()
    }));
  }

  function validar() {
    const erros = [];
    for (const [id, t] of Object.entries(globalThis.TIPOS_LOCAIS)) {
      if (!t.icone) erros.push(`${id}: sem ícone`);
      if (![1, 2, 3, 4].includes(t.nivel)) erros.push(`${id}: nível inválido`);
      for (const l of t.loot) {
        if (!globalThis.ITENS[l.item]) erros.push(`${id}: item inexistente "${l.item}"`);
        if (!(l.chance > 0 && l.chance <= 1)) erros.push(`${id}/${l.item}: chance fora de 0–1`);
        if (!(l.qtd[0] >= 1 && l.qtd[1] >= l.qtd[0])) erros.push(`${id}/${l.item}: quantidade inválida`);
      }
    }
    return erros;
  }

  globalThis.Loot = { gerar, gerarDoLocal, possivel, validar, rngSemente, hash };
})();
