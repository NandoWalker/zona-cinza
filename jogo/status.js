// Status do personagem: Vida, Fome, Água e Cansaço (0 a 100%), Radiação (0 a 500)
// e efeitos temporários de refeições (24 h).
// Só gastam quando o tempo passa por uma atividade. Parado não gasta nada.
//
//   Status.gastar('andar', horas)        -> desconta barras e aplica dano na Vida
//   Status.alterar({ vida, radiacao.. }) -> altera barras diretamente
//   Status.adicionarRadiacao(qtd, op)    -> aplica radiação (descontando proteção de máscara/traje)
//   Status.doencaRadiacao()              -> { nivel, nome, tetoVida, tetoCansaco, multBusca, danoHora }
//   Status.aoMorrer(f)                   -> f(causa) quando a Vida chega a 0 (morte; o save é apagado)
(function () {
  'use strict';

  // Quanto cada atividade gasta por hora (% da barra). Valores já com -25% (pedido do usuário).
  const GASTO_POR_HORA = {
    andar:     { fome: 8.25, agua: 11.25, cansaco: 7.5 },
    pedalar:   { fome: 6,    agua: 8.25,  cansaco: 5.25 },
    dirigir:   { fome: 3,    agua: 3.75,  cansaco: 2.625 },
    vasculhar: { fome: 7.5,  agua: 9.75,  cansaco: 9 },
    trabalhar: { fome: 6.75, agua: 9,     cansaco: 8.25 },
    combate:   { fome: 4.5,  agua: 6,     cansaco: 6 }
  };

  // Dano na Vida por hora (%) enquanto a barra está em 0%.
  const DANO_VIDA_POR_HORA = { agua: 2, fome: 0.5 };

  // Efeitos de 24 h dos pratos da Cozinha (conforme descrições de dados/bancadas.js)
  const BUFFS_COMIDA = {
    pilaf:             { nome: 'Pilaf', desc: '+25% de dano contra animais', danoAnimal: 0.25 },
    ukha:              { nome: 'Ukha', desc: '+2 PA no início das batalhas', paInicio: 2 },
    pelmeni:           { nome: 'Pelmeni', desc: '+15% de resistência a dano em combate', reducaoDano: 0.12 },
    shawarma:          { nome: 'Shawarma', desc: '+2 de movimento em batalha e +15% dano contra animais', movCombate: 2, danoAnimal: 0.15 },
    frango_kiev:       { nome: 'Frango à Kiev', desc: '+25% de dano contra humanos', danoHumano: 0.25 },
    torta_peixe:       { nome: 'Torta de Peixe', desc: '+15% de proteção contra radiação', protRad: 0.15 },
    shchi:             { nome: 'Shchi', desc: '+35% de chance de achar itens ao vasculhar prédios', bonusBusca: 0.35 },
    bolo_morango:      { nome: 'Bolo de Morango', desc: '+25% de itens coletados na natureza', bonusColeta: 0.25 },
    espaguete_mutante: { nome: 'Espaguete Mutante', desc: '+25% de dano contra mutantes', danoMutante: 0.25 },
    charuto_repolho:   { nome: 'Charuto de Repolho', desc: '+50% de ervas, cogumelos e frutas coletados', bonusColeta: 0.5 },
    rolo_carne:        { nome: 'Rolo de Carne', desc: '+20% de resistência a dano em combate', reducaoDano: 0.2 },
    shashlik:          { nome: 'Shashlik', desc: 'Contra-ataque automático com armas brancas', contraAtaque: true },
    blini:             { nome: 'Blini', desc: '+10% de dano acumulado por inimigo abatido', blini: true },
    bolo_napoleao:     { nome: 'Bolo Napoleão', desc: '+40% de componentes achados nas cidades', bonusBusca: 0.4 },
    pizza:             { nome: 'Pizza', desc: '+1 PA recuperado por turno em combate', paTurno: 1 }
  };

  const valores = { vida: 100, fome: 100, agua: 100, cansaco: 100, radiacao: 0 };
  let buffComida = null; // { id, ate, ... }
  const ouvintes = [];
  const ouvintesMorte = [];
  let morto = false, causaMorte = null;

  function morrer(causa) {
    if (morto) return;
    morto = true;
    causaMorte = causa || null;
    for (const f of ouvintesMorte) { try { f(causaMorte); } catch (e) { console.warn(e); } }
  }
  function checarMorte(causa) {
    if (!morto && valores.vida <= 0) morrer(causa);
  }

  function doencaRadiacao(rad) {
    const r = rad === undefined ? valores.radiacao : rad;
    if (r >= 300) {
      return { nivel: 3, nome: 'Doença da Radiação Grave', tetoVida: 55, tetoCansaco: 60, penBusca: -0.30, danoHora: 1.5 };
    }
    if (r >= 200) {
      return { nivel: 2, nome: 'Doença da Radiação Moderada', tetoVida: 70, tetoCansaco: 75, penBusca: -0.25, danoHora: 0.5 };
    }
    if (r >= 100) {
      return { nivel: 1, nome: 'Doença da Radiação Leve', tetoVida: 85, tetoCansaco: 90, penBusca: -0.20, danoHora: 0 };
    }
    return { nivel: 0, nome: 'Sem doença de radiação', tetoVida: 100, tetoCansaco: 100, penBusca: 0, danoHora: 0 };
  }

  function aplicaTetos() {
    const d = doencaRadiacao();
    if (valores.vida > d.tetoVida) valores.vida = d.tetoVida;
    if (valores.cansaco > d.tetoCansaco) valores.cansaco = d.tetoCansaco;
  }

  function notificar() {
    aplicaTetos();
    for (const f of ouvintes) f({ ...valores });
  }

  function gastar(atividade, horas) {
    const g = GASTO_POR_HORA[atividade];
    if (!g || !(horas > 0)) return;
    // Perks de economia metabólica, se disponíveis
    const multMetab = globalThis.Personagem && Personagem.multMetabolismo ? Personagem.multMetabolismo() : 1;
    const partes = { sede: 0, fome: 0, radiacao: 0 };
    for (const barra of ['fome', 'agua', 'cansaco']) {
      const taxa = (g[barra] || 0) * multMetab;
      if (!taxa) continue;
      const antes = valores[barra];
      valores[barra] = Math.max(0, antes - taxa * horas);
      const horasEmZero = Math.max(0, horas - antes / taxa);
      if (DANO_VIDA_POR_HORA[barra]) partes[barra === 'agua' ? 'sede' : 'fome'] += DANO_VIDA_POR_HORA[barra] * horasEmZero;
    }
    const dRad = doencaRadiacao();
    if (dRad.danoHora > 0) partes.radiacao += dRad.danoHora * horas;
    const dano = partes.sede + partes.fome + partes.radiacao;
    valores.vida = Math.max(0, valores.vida - dano);
    notificar();
    // Causa da morte: o que mais tirou Vida neste trecho
    if (dano > 0) checarMorte(Object.keys(partes).sort((a, b) => partes[b] - partes[a])[0]);
  }

  function horasAteParar(atividade) {
    const multMetab = globalThis.Personagem && Personagem.multMetabolismo ? Personagem.multMetabolismo() : 1;
    const taxa = ((GASTO_POR_HORA[atividade] || {}).cansaco || 0) * multMetab;
    return taxa ? valores.cansaco / taxa : Infinity;
  }

  const podeAgir = () => valores.cansaco > 0 && valores.vida > 0;

  function adicionarRadiacao(qtd, op) {
    const n = Number(qtd) || 0;
    if (!n) return 0;
    let real = n;
    if (n > 0 && !(op && op.direto)) {
      const protEquip = globalThis.Personagem && Personagem.protecaoRadiacao ? Personagem.protecaoRadiacao() : 0;
      const b = buffAtivo();
      const protBuff = b && b.protRad ? b.protRad : 0;
      const protTotal = Math.min(0.92, protEquip + protBuff);
      real = n * (1 - protTotal);
      if (globalThis.Personagem && Personagem.desgastarProtecaoRad && real < n) {
        Personagem.desgastarProtecaoRad(n);
      }
    }
    const antes = valores.radiacao;
    const antNv = doencaRadiacao(antes).nivel;
    valores.radiacao = Math.min(500, Math.max(0, Math.round((antes + real) * 10) / 10));
    const novNv = doencaRadiacao(valores.radiacao).nivel;
    if (novNv > antNv && globalThis.Diario) {
      Diario.registrar(`Alerta: ${doencaRadiacao(valores.radiacao).nome} (${Math.round(valores.radiacao)} rad)!`, 'perigo');
    }
    notificar();
    return valores.radiacao - antes;
  }

  // causa: texto da morte se a Vida chegar a 0 por esta mudança (ex.: nome do item consumido)
  function alterar(delta, causa) {
    if (!delta) return;
    let mudou = false;
    if (delta.radiacao) {
      adicionarRadiacao(delta.radiacao, { direto: true });
      mudou = true;
    }
    const d = doencaRadiacao();
    const tetos = { vida: d.tetoVida, fome: 100, agua: 100, cansaco: d.tetoCansaco };
    for (const barra of ['vida', 'fome', 'agua', 'cansaco']) {
      if (!delta[barra]) continue;
      const novo = Math.min(tetos[barra], Math.max(0, valores[barra] + delta[barra]));
      if (novo !== valores[barra]) { valores[barra] = novo; mudou = true; }
    }
    if (mudou) notificar();
    if (delta.vida < 0) checarMorte(causa);
  }

  function ativarBuffComida(idItem) {
    const def = BUFFS_COMIDA[idItem];
    if (!def || !globalThis.Tempo) return null;
    buffComida = { id: idItem, ...def, ate: Tempo.minutos + 1440 }; // 24 h
    notificar();
    return buffComida;
  }

  function buffAtivo() {
    if (!buffComida || !globalThis.Tempo) return null;
    if (Tempo.minutos >= buffComida.ate) { buffComida = null; return null; }
    return buffComida;
  }

  globalThis.Status = {
    GASTO_POR_HORA, DANO_VIDA_POR_HORA, BUFFS_COMIDA,
    get valores() { return { ...valores }; },
    get buffComida() { return buffAtivo(); },
    doencaRadiacao, gastar, alterar, adicionarRadiacao, ativarBuffComida,
    horasAteParar, podeAgir,
    ouvir(f) { ouvintes.push(f); },
    aoMorrer(f) { ouvintesMorte.push(f); },
    get morto() { return morto; },
    get causaMorte() { return causaMorte; },
    // Save carregado já com Vida 0 (morreu e a página fechou antes de apagar)
    aposCarregar() { if (valores.vida <= 0) morrer(null); },
    exportar() { return { valores: { ...valores }, buffComida }; },
    importar(d) {
      if (!d) return;
      for (const k in valores) if (d.valores && Number.isFinite(d.valores[k])) valores[k] = d.valores[k];
      buffComida = d.buffComida || null;
      notificar();
    }
  };
})();
