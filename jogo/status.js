// Status do personagem: Vida, Fome, Água e Cansaço, de 0 a 100%.
// Só gastam quando o tempo passa por uma atividade. Parado não gasta nada.
// Por enquanto a única atividade é andar; cada ação nova entra em GASTO_POR_HORA.
//
//   Status.gastar('andar', horas)  -> desconta as barras e aplica dano na Vida
//   Status.horasAteParar('andar')  -> horas até o Cansaço zerar nessa atividade
//   Status.podeAgir()              -> false com Cansaço em 0% ou Vida em 0%
(function () {
  'use strict';

  // Quanto cada atividade gasta por hora (% da barra).
  const GASTO_POR_HORA = {
    andar: { fome: 11, agua: 15, cansaco: 10 }
  };

  // Dano na Vida por hora (%) enquanto a barra está em 0%.
  const DANO_VIDA_POR_HORA = { agua: 2, fome: 0.5 };

  const valores = { vida: 100, fome: 100, agua: 100, cansaco: 100 };
  const ouvintes = [];

  function gastar(atividade, horas) {
    const g = GASTO_POR_HORA[atividade];
    if (!g || !(horas > 0)) return;
    let dano = 0;
    for (const barra of ['fome', 'agua', 'cansaco']) {
      const taxa = g[barra] || 0;
      if (!taxa) continue;
      const antes = valores[barra];
      valores[barra] = Math.max(0, antes - taxa * horas);
      // tempo desta atividade já com a barra em 0% -> dano na Vida
      const horasEmZero = Math.max(0, horas - antes / taxa);
      if (DANO_VIDA_POR_HORA[barra]) dano += DANO_VIDA_POR_HORA[barra] * horasEmZero;
    }
    valores.vida = Math.max(0, valores.vida - dano);
    for (const f of ouvintes) f({ ...valores });
  }

  function horasAteParar(atividade) {
    const taxa = (GASTO_POR_HORA[atividade] || {}).cansaco || 0;
    return taxa ? valores.cansaco / taxa : Infinity;
  }

  const podeAgir = () => valores.cansaco > 0 && valores.vida > 0;

  // Altera barras diretamente (comer, beber, curar, descansar), limitando entre 0 e 100%.
  function alterar(delta) {
    if (!delta) return;
    let mudou = false;
    for (const barra of ['vida', 'fome', 'agua', 'cansaco']) {
      if (!delta[barra]) continue;
      const novo = Math.min(100, Math.max(0, valores[barra] + delta[barra]));
      if (novo !== valores[barra]) { valores[barra] = novo; mudou = true; }
    }
    if (mudou) for (const f of ouvintes) f({ ...valores });
  }

  globalThis.Status = {
    GASTO_POR_HORA, DANO_VIDA_POR_HORA,
    get valores() { return { ...valores }; },
    gastar, alterar, horasAteParar, podeAgir,
    ouvir(f) { ouvintes.push(f); }
  };
})();
