// Inventário do personagem, limitado por PESO (kg) e não por espaços.
// Gerencia itens, mochilas, desmontagem de peças, leitura, cofres e a frota de veículos (em uso, carregados e estacionados no mapa).
(function () {
  'use strict';

  const PESO_BASE = 25; // kg a pé sem mochila
  const BONUS_MOCHILA = {
    saco: 10,
    mochila_simples: 20,
    mochila_turista: 35,
    mochila_expedicao: 50
  };

  // Kit inicial de sobrevivência ao chegar no Posto Dytiatky
  const ITENS_INICIAIS = {
    faca_silex: 1,
    silex: 2,
    fosforos: 10,
    tocha: 1,
    carne_enlatada: 2,
    agua_limpa: 2,
    bandagem_esteril: 2,
    trapos: 4,
    graveto: 5
  };

  // Efeitos ao consumir comidas, bebidas, remédios e ingredientes prontos (% nas barras e radiação).
  const EFEITOS_USO = {
    // bebidas
    agua_limpa: { agua: 35 },
    agua_destilada: { agua: 40 },
    agua_suja: { agua: 25, vida: -8, radiacao: 5 },
    cha_dente_leao: { agua: 35, cansaco: 10, radiacao: -5 },
    kompot: { agua: 40, fome: 10, cansaco: 10 },
    kvass: { agua: 45, cansaco: 15, radiacao: -8 },
    licor_maca: { agua: 20, cansaco: 20, radiacao: -15 },
    aguardente: { vida: -5, cansaco: 10, radiacao: -25 },
    vinho: { agua: 15, cansaco: 15, radiacao: -18 },
    uisque: { cansaco: 20, radiacao: -35 },
    aqua_vitae: { vida: 25, cansaco: 30, radiacao: -45 },
    // remédios
    carvao_ativado: { vida: 5, radiacao: -15 },
    bandagem_esteril: { vida: 15 },
    pomada_curativa: { vida: 25 },
    pocao_desintoxicante: { vida: 10, agua: 10, radiacao: -25 },
    pocao_energizante: { agua: 25, cansaco: 75 },
    analgesico: { vida: 15, cansaco: 10 },
    antibioticos: { vida: 30 },
    estimulante: { cansaco: 75 },
    balsamo: { vida: 60 },
    farmacos: { vida: 40, cansaco: 25, radiacao: -65 },
    // comidas
    carne_enlatada: { fome: 35, agua: 5 },
    carne_assada: { fome: 25 },
    peixe_assado: { fome: 25 },
    carne_salgada: { fome: 30, agua: -8 },
    peixe_salgado: { fome: 30, agua: -8 },
    maca_caramelizada: { fome: 15, cansaco: 12 },
    pao_chato: { fome: 22 },
    bolinho_arroz: { fome: 22 },
    almondega_rato: { fome: 25 },
    petisco_cobra: { fome: 25 },
    banha: { fome: 30 },
    toucinho: { fome: 30 },
    macarrao_carne: { fome: 45, cansaco: 10 },
    macarrao_cogumelos: { fome: 45, cansaco: 10 },
    linguica: { fome: 40 },
    bolinho_carne: { fome: 40, vida: 5 },
    pure_batatas: { fome: 40 },
    pao: { fome: 40 },
    geleia: { fome: 25, cansaco: 15 },
    sopa_cogumelos: { fome: 30, agua: 25 },
    panquecas_batata: { fome: 45, cansaco: 15 },
    torta: { fome: 45, cansaco: 15 },
    torta_peixe: { fome: 45, cansaco: 15 },
    carne_ensopada: { fome: 50, agua: 10 },
    legumes_conserva: { fome: 45, agua: 15 },
    pilaf: { fome: 55, cansaco: 15 },
    pelmeni: { fome: 55, cansaco: 15 },
    shawarma: { fome: 55, cansaco: 15 },
    frango_kiev: { fome: 55, cansaco: 15 },
    charuto_repolho: { fome: 50, agua: 10, cansaco: 15 },
    rolo_carne: { fome: 55, cansaco: 15 },
    shashlik: { fome: 55, cansaco: 15 },
    espaguete_mutante: { fome: 55, cansaco: 15 },
    ukha: { fome: 45, agua: 30, cansaco: 10 },
    shchi: { fome: 45, agua: 30, cansaco: 10 },
    bolo_morango: { fome: 45, cansaco: 25 },
    blini: { fome: 45, cansaco: 25 },
    bolo_napoleao: { fome: 50, cansaco: 25 },
    sushi: { fome: 45 },
    pizza: { fome: 65, cansaco: 20 },
    // ingredientes consumíveis crus
    maca: { fome: 8, agua: 8 },
    morango: { fome: 4, agua: 4 },
    oxicoco: { fome: 4, agua: 4 },
    torradas: { fome: 15, agua: -5 },
    leite: { fome: 15, agua: 25 },
    leite_condensado: { fome: 35, cansaco: 15 },
    queijo: { fome: 25 },
    mel: { fome: 20, cansaco: 15 }
  };

  const bolsa = {};
  let mochila = null;
  let combAcum = 0; // acumulador fracionário de ml gastos na viagem
  const ouvintes = [];

  // ---------------------------------------------------------------- frota: veículos montados com lugar no mapa
  // Cada veículo é uma unidade { uid, id, dur, lat, lon, em }:
  //   em uso      -> uid === ativo (vai com o personagem). Barco/jangada NUNCA ficam em uso (são acessórios).
  //   levado      -> em = uid de quem leva (carretinha/reboque/em cima) ou PE (a pé: nas costas / em travessia)
  //   estacionado -> lat/lon de onde ficou
  // Quem leva o quê: CARREGA / vagaEm (dados/veiculos.js). O peso do que vai junto não conta na carga.
  const frota = [];
  let ativo = null;  // uid do veículo em uso
  let proxUid = 1;
  const RAIO_AQUI_KM = 0.5;
  const KM_GRAU = 111.195;
  const PE = 'pe';

  const unid = (uid) => frota.find((v) => v.uid === uid) || null;
  const posPersonagem = () => (globalThis.Viagem && Viagem.posicao) || null;
  const ehBarco = (v) => !!v && VEIC_BARCOS.includes(v.id);
  function comPersonagem(v) {
    for (let k = 0; v && k < 5; k++) {
      if (v.uid === ativo || v.em === PE) return true;
      v = v.em ? unid(v.em) : null;
    }
    return false;
  }
  function posDe(v) {
    if (comPersonagem(v)) return posPersonagem();
    if (v.em) return posDe(unid(v.em) || {});
    return Number.isFinite(v.lat) ? { lat: v.lat, lon: v.lon } : null;
  }
  function distKm(a, b) {
    const dy = (a.lat - b.lat) * KM_GRAU;
    const dx = (a.lon - b.lon) * KM_GRAU * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(dx, dy);
  }
  function estaAqui(v) {
    if (comPersonagem(v)) return true;
    const p = posDe(v), pp = posPersonagem();
    return !!(p && pp && distKm(p, pp) <= RAIO_AQUI_KM);
  }
  const unidadeAtiva = () => (ativo ? unid(ativo) : null);
  const nomeV = (v) => (v && VEICULOS[v.id] ? VEICULOS[v.id].nome : 'Veículo');
  const naAgua = () => {
    const p = posPersonagem();
    return !!(p && globalThis.Terreno && Terreno.terrenoEm && Terreno.terrenoEm(p.lat, p.lon) === 'agua');
  };
  // Quem leva as coisas do personagem agora: o veículo em uso ou ele mesmo (PE)
  const levaAgora = () => unidadeAtiva() || PE;
  const idLeva = (c) => (c === PE ? 'pe' : c.id);
  const uidLeva = (c) => (c === PE ? PE : c.uid);
  // "c" (unidade ou PE) leva v? Respeita 1 por vaga (barco / veículo)
  function podeLevar(c, v) {
    if (!c || !v || uidLeva(c) === v.uid) return false;
    const vaga = vagaEm(idLeva(c), v.id);
    if (!vaga) return false;
    return !frota.some((x) => x.em === uidLeva(c) && x.uid !== v.uid && vagaEm(idLeva(c), x.id) === vaga);
  }
  function estacionarEm(v, p) {
    v.em = null;
    v.lat = p ? p.lat : null;
    v.lon = p ? p.lon : null;
  }
  function levarCom(c, v) { v.em = uidLeva(c); v.lat = v.lon = null; }
  // Veículo do camp: o que está em uso (barco/jangada não contam)
  function veiculoDoCamp() {
    const a = unidadeAtiva();
    return a ? a.id : null;
  }

  // Barco usado nos trechos de água (null = não atravessa). O barco leva você + o veículo em uso se for
  // pequeno (até moto); carro, van e caminhão não vão no barco (BAV-485 e Mi-8 andam na água sozinhos).
  // A pé também vale o barco que está aqui (estacionado ou em cima de um veículo parado aqui).
  function barcoTravessia() {
    const a = unidadeAtiva();
    if (a && !VEIC_PEQUENOS.includes(a.id)) return null;
    const pronto = (x) => x.dur > 0 && (!VEICULOS[x.id].comb || qtd(VEICULOS[x.id].comb) > 0);
    const cand = frota.filter((x) => ehBarco(x) && pronto(x) && (comPersonagem(x) || (!a && estaAqui(x))));
    cand.sort((x, y) => VEICULOS[y.id].vel.agua - VEICULOS[x.id].vel.agua);
    return cand[0] || null;
  }
  // Sai com rota que passa pela água: o barco vai com o personagem
  function embarcar() {
    const b = barcoTravessia();
    if (b && !comPersonagem(b)) { levarCom(PE, b); notificar(); }
    return b;
  }
  // Desembarcou a pé: o que não dá para levar nas costas (Barco a Motor) fica estacionado na margem
  function desembarcar() {
    if (ativo) return;
    const p = posPersonagem();
    let saiu = false;
    for (const x of frota) {
      if (x.em !== PE || vagaEm('pe', x.id)) continue;
      estacionarEm(x, p);
      saiu = true;
      if (globalThis.Diario) Diario.registrar(`${nomeV(x)} ficou na margem.`, 'viagem');
    }
    if (saiu) { atualizarViagem(); notificar(); }
  }
  // Arruma quem leva quem depois de carregar save antigo ou de trocar regras
  function normalizarFrota() {
    const a = unidadeAtiva();
    if (a && ehBarco(a)) {
      // save antigo: barco em uso -> o veículo pequeno que ia em cima passa a ser o em uso
      const peq = frota.find((x) => x.em === a.uid && !ehBarco(x));
      ativo = peq ? peq.uid : null;
      if (peq) peq.em = null;
      a.em = null;
      if (podeLevar(levaAgora(), a)) levarCom(levaAgora(), a);
      else estacionarEm(a, null);
    }
    for (const x of frota) {
      if (!x.em || x.uid === ativo) continue;
      const c = x.em === PE ? (ativo ? null : PE) : unid(x.em);
      // sem posição: aposCarregar() põe onde o personagem está
      if (!c || !vagaEm(idLeva(c), x.id)) estacionarEm(x, c && c !== PE ? posDe(c) : null);
    }
  }

  let porNome = null, veicPorNome = null;
  function garanteMapaNomes() {
    if (porNome) return;
    porNome = {};
    for (const id in ITENS) porNome[ITENS[id].nome] = id;
    veicPorNome = {};
    for (const tab of [globalThis.VEICULOS, globalThis.VEICULOS_QUEBRADOS, globalThis.CARCACAS, globalThis.DESTROCOS]) {
      if (!tab) continue;
      for (const id in tab) veicPorNome[tab[id].nome] = id;
    }
  }

  function infoVeiculo(id) {
    for (const [tipo, tab] of [['montado', globalThis.VEICULOS], ['quebrado', globalThis.VEICULOS_QUEBRADOS], ['carcaca', globalThis.CARCACAS], ['destroco', globalThis.DESTROCOS]]) {
      if (tab && tab[id]) return { ...tab[id], tipo };
    }
    return null;
  }

  function resolverVeiculoId(chave) {
    if (!chave) return null;
    if (infoVeiculo(chave)) return chave;
    garanteMapaNomes();
    if (veicPorNome[chave]) return veicPorNome[chave];
    if (globalThis.VEICULOS_APELIDOS && VEICULOS_APELIDOS[chave]) return VEICULOS_APELIDOS[chave];
    return null;
  }

  function resolverId(chave) {
    if (!chave) return null;
    if (ITENS[chave]) return chave;
    garanteMapaNomes();
    if (porNome[chave]) return porNome[chave];
    if (ITENS_APELIDOS[chave]) return ITENS_APELIDOS[chave];
    return null;
  }

  // Integridade (km) do veículo em uso daquele tipo (ou de um daquele tipo que esteja aqui)
  function durVeiculoAtual(vid) {
    const a = unidadeAtiva();
    const v = a && a.id === vid ? a : frota.find((x) => x.id === vid && estaAqui(x));
    return v ? Math.max(0, Math.round(v.dur)) : 0;
  }

  function pesoAtual() {
    let total = 0;
    for (const id in bolsa) {
      const it = ITENS[id];
      if (it && bolsa[id] > 0) total += it.peso * bolsa[id];
    }
    return Math.round(total * 1000) / 1000;
  }

  function pesoMaximo() {
    const bMoch = mochila && BONUS_MOCHILA[mochila] ? BONUS_MOCHILA[mochila] : 0;
    const bPers = globalThis.Personagem && Personagem.bonusCargaKg ? Personagem.bonusCargaKg() : 0;
    const a = unidadeAtiva();
    const bVeic = a && VEICULOS[a.id] && a.dur > 0 ? (VEICULOS[a.id].carga || 0) : 0;
    return PESO_BASE + bMoch + bPers + bVeic;
  }

  function notificar() {
    for (const f of ouvintes) f();
    if (aberto) desenhar();
  }

  function qtd(idOuNome) {
    if (!idOuNome) return 0;
    if (ITENS_GRUPOS[idOuNome]) {
      return ITENS_GRUPOS[idOuNome].reduce((s, id) => s + (bolsa[id] || 0), 0);
    }
    const id = resolverId(idOuNome);
    if (id) return bolsa[id] || 0;
    const vid = resolverVeiculoId(idOuNome);
    return vid ? frota.filter((v) => v.id === vid && estaAqui(v)).length : 0;
  }

  function podeAdicionar(idOuNome, n) {
    if (resolverVeiculoId(idOuNome)) return n > 0;
    const id = resolverId(idOuNome);
    if (!id || !(n > 0)) return false;
    return pesoAtual() + ITENS[id].peso * n <= pesoMaximo() + 1e-6;
  }

  function adicionar(idOuNome, n, op) {
    const q = Math.floor(Number(n) || 0);
    if (!(q > 0)) return 0;
    const vid = resolverVeiculoId(idOuNome);
    if (vid) {
      if (!VEICULOS[vid]) return 0;
      // Veículo novo: a pé ele vira o em uso (barco não: é acessório); senão vai junto se couber, ou fica estacionado
      for (let k = 0; k < q; k++) {
        const v = { uid: 'v' + (proxUid++), id: vid, dur: VEICULOS[vid].durMax, lat: null, lon: null, em: null };
        frota.push(v);
        if (!ativo && !ehBarco(v)) {
          ativo = v.uid;
          combAcum = 0;
          for (const x of frota) if (x.em === PE && podeLevar(v, x)) levarCom(v, x);
        } else if (podeLevar(levaAgora(), v)) levarCom(levaAgora(), v);
        else estacionarEm(v, posPersonagem());
      }
      if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
      notificar();
      return q;
    }
    const id = resolverId(idOuNome);
    if (!id) return 0;
    const forcar = op && op.forcar;
    let cabe = q;
    if (!forcar && ITENS[id].peso > 0) {
      const livre = Math.max(0, pesoMaximo() - pesoAtual());
      cabe = Math.min(q, Math.floor((livre + 1e-6) / ITENS[id].peso));
    }
    if (cabe <= 0) return 0;
    bolsa[id] = (bolsa[id] || 0) + cabe;
    notificar();
    return cabe;
  }

  function remover(idOuNome, n) {
    const q = Math.floor(Number(n) || 0);
    if (!(q > 0)) return 0;
    if (ITENS_GRUPOS[idOuNome]) {
      let falta = q;
      for (const gid of ITENS_GRUPOS[idOuNome]) {
        if (!bolsa[gid]) continue;
        const t = Math.min(falta, bolsa[gid]);
        bolsa[gid] -= t;
        if (bolsa[gid] <= 0) delete bolsa[gid];
        falta -= t;
        if (falta <= 0) break;
      }
      if (falta < q) notificar();
      return q - falta;
    }
    const vid = resolverVeiculoId(idOuNome);
    if (vid) {
      // Gasta os daqui: primeiro os estacionados/carregados, por último o que está em uso
      const daqui = frota.filter((v) => v.id === vid && estaAqui(v)).sort((a, b) => (a.uid === ativo) - (b.uid === ativo));
      const sai = daqui.slice(0, q);
      for (const v of sai) {
        const p = posDe(v) || posPersonagem();
        for (const x of frota) if (x.em === v.uid) estacionarEm(x, p);
        if (v.uid === ativo) { ativo = null; combAcum = 0; }
        frota.splice(frota.indexOf(v), 1);
      }
      if (sai.length) {
        if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
        notificar();
      }
      return sai.length;
    }
    const id = resolverId(idOuNome);
    if (!id || !bolsa[id]) return 0;
    const sai = Math.min(q, bolsa[id]);
    bolsa[id] -= sai;
    if (bolsa[id] <= 0) {
      delete bolsa[id];
      if (mochila === id) mochila = null;
    }
    notificar();
    return sai;
  }

  function usar(id) {
    const ef = EFEITOS_USO[id];
    if (!ef || !bolsa[id]) return false;
    remover(id, 1);
    Status.alterar(ef, ITENS[id].nome);
    if (Status.morto) return true;
    const buff = Status.ativarBuffComida(id);
    aviso(`Usou: ${ITENS[id].nome}${buff ? ` · Efeito 24 h: ${buff.desc}` : ''}`);
    return true;
  }

  function filtrarAgua() {
    if (!bolsa.filtro_agua || !bolsa.agua_suja) return;
    remover('agua_suja', 1);
    adicionar('agua_limpa', 1, { forcar: true });
    if (Math.random() < 0.15) {
      remover('filtro_agua', 1);
      aviso('Filtrou 1x Água Limpa (o Filtro de Água desgastou e acabou).');
    } else {
      aviso('Filtrou 1x Água Suja em Água Limpa!');
    }
  }

  // Texto do que sai ao desmontar/serrar uma peça (DESMONTAR_PECAS)
  function textoDesmontar(def) {
    return def.sai.map((s) => `${ITENS[s.item].nome} ${s.min === s.max ? s.min : `${s.min}–${s.max}`}` +
      (s.chance !== undefined ? ` (${Math.round(s.chance * 100)}%)` : '')).join(' · ');
  }

  // Desmonta/serra 1 unidade de uma peça (DESMONTAR_PECAS).
  //   doChao = false: peça da mochila; os materiais vão para a mochila (o que não couber fica no chão do local).
  //   doChao = true:  peça no chão do local (Procurar); os materiais ficam no chão, como no veículo.
  function desmontarPeca(idPeca, doChao) {
    const def = globalThis.DESMONTAR_PECAS && DESMONTAR_PECAS[idPeca];
    if (!def) return { erro: 'Este item não pode ser desmontado.' };
    const faltam = def.ferramentas.filter((f) => !globalThis.Personagem || !Personagem.encontrarFerramenta(f));
    if (faltam.length) return { erro: `Exige ferramenta na mochila: ${faltam.join(' + ')}.` };
    if (globalThis.Status && !Status.podeAgir()) return { erro: 'Sem energia suficiente: descanse ou alimente-se antes.' };
    if (doChao) {
      if (!globalThis.Procurar || Procurar.tirarDoChao(idPeca, 1) < 1) return { erro: 'O item não está mais no local.' };
    } else if (remover(idPeca, 1) < 1) return { erro: 'O item não está na mochila.' };

    if (globalThis.Tempo) Tempo.avancar(def.tempo);
    if (globalThis.Status) Status.gastar('trabalhar', def.tempo / 60);
    const ganhos = [];
    let noChao = 0;
    for (const s of def.sai) {
      if (s.chance !== undefined && Math.random() > s.chance) continue;
      const q = s.min + Math.floor(Math.random() * (s.max - s.min + 1));
      if (q <= 0) continue;
      const naMochila = doChao ? 0 : adicionar(s.item, q);
      if (q - naMochila > 0 && globalThis.Procurar) { Procurar.depositarNoLocalAtual(s.item, q - naMochila); noChao++; }
      ganhos.push(`${ITENS[s.item].nome} x${q}`);
    }
    notificar();
    const verbo = def.acao === 'Serrar' ? 'Serrou' : 'Desmontou';
    return {
      ok: true,
      texto: `${verbo} ${ITENS[idPeca].nome} (${def.tempo} min): ${ganhos.join(', ')}.` +
        (!doChao && noChao ? ' Sem espaço na mochila: parte ficou no chão do local.' : '')
    };
  }

  function serrarPeca(idPeca) {
    const r = desmontarPeca(idPeca, false);
    aviso(r.erro || r.texto);
  }

  function equiparMochila(id) {
    if (!id || mochila === id) {
      mochila = null;
      notificar();
      return;
    }
    if (!bolsa[id] || ITENS[id].cat !== 'mochila') return;
    mochila = id;
    notificar();
  }

  // ---------------------------------------------------------------- Ler e arrombar cofre (em qualquer lugar)
  const LEITURA = { livro: { min: 90, xp: 340, horas: 0.5 }, revista: { min: 45, xp: 140, horas: 0.25 } };
  const COFRES = {
    cofre_pequeno: {
      min: 45, xp: 120, reqTxt: 'Gazua x1 ou Pé de Cabra + Kit de Ferramentas',
      loot: [['municao_pistola', 8, 18], ['moedas_antigas', 3, 10], ['bandagem_esteril', 2, 4], ['antibioticos', 1, 2], ['makarov', 1, 1, 0.35], ['pecas_arma', 2, 4]]
    },
    cofre_medio: {
      min: 75, xp: 240, reqTxt: 'Gazua x2 ou Serra de Metal + Pé de Cabra',
      loot: [['municao_fuzil_assalto', 12, 26], ['municao_rifle', 8, 16], ['antibioticos', 1, 3], ['pecas_complexas', 2, 4], ['uisque', 1, 2], ['ak74', 1, 1, 0.45], ['capacitor', 1, 2, 0.4]]
    },
    cofre_grande: {
      min: 120, xp: 450, reqTxt: 'Explosivo Plástico x1 ou Gazua x3 + Serra de Metal',
      loot: [['pecas_avancadas', 2, 5], ['capacitor', 1, 3], ['balsamo', 1, 2], ['farmacos', 1, 2], ['municao_rifle', 14, 28], ['svd', 1, 1, 0.4], ['an94', 1, 1, 0.3], ['bateria_nuclear', 1, 1, 0.25]]
    }
  };
  const noChao = (id) => (globalThis.Procurar && Procurar.qtdNoChao ? Procurar.qtdNoChao(id) : 0);
  // Quantidade na mochila + no chão do local (aceita id, nome ou grupo)
  function qtdAqui(nome) {
    const ids = ITENS_GRUPOS[nome] || [resolverId(nome)].filter(Boolean);
    return ids.reduce((s, id) => s + (bolsa[id] || 0) + noChao(id), 0);
  }
  // Gasta primeiro da mochila, depois do chão do local
  function gastarAqui(id, n) {
    const m = remover(id, Math.min(n, bolsa[id] || 0));
    return m + (n - m > 0 && globalThis.Procurar ? Procurar.tirarDoChao(id, n - m) : 0);
  }

  function lerLeitura(id) {
    const L = LEITURA[id];
    if (!L || qtdAqui(id) <= 0) return { erro: 'Nada para ler.' };
    if (globalThis.Status && !Status.podeAgir()) return { erro: 'Sem energia: descanse ou alimente-se.' };
    gastarAqui(id, 1);
    if (globalThis.Tempo) Tempo.avancar(L.min);
    if (globalThis.Status) Status.gastar('trabalhar', L.horas);
    if (globalThis.Personagem) Personagem.ganharXP(L.xp, 'leitura');
    if (globalThis.Diario) Diario.registrar(`Estudou ${ITENS[id].nome} (+${L.xp} XP).`, 'personagem');
    notificar();
    return { ok: true, texto: `Leitura concluída: +${L.xp} XP!` };
  }

  function podeAbrirCofre(id) {
    if (id === 'cofre_pequeno') return qtdAqui('gazua') >= 1 || (qtdAqui('Pé de Cabra') >= 1 && qtdAqui('Kit de Ferramentas') >= 1);
    if (id === 'cofre_medio') return qtdAqui('gazua') >= 2 || (qtdAqui('Serra') >= 1 && qtdAqui('Pé de Cabra') >= 1);
    return qtdAqui('explosivo_plastico') >= 1 || (qtdAqui('gazua') >= 3 && qtdAqui('Serra') >= 1);
  }

  function arrombarCofre(id) {
    const cf = COFRES[id];
    if (!cf || qtdAqui(id) <= 0) return { erro: 'O cofre não está aqui.' };
    if (!podeAbrirCofre(id)) return { erro: `Exige: ${cf.reqTxt}.` };
    if (globalThis.Status && !Status.podeAgir()) return { erro: 'Sem energia: descanse ou alimente-se.' };
    // Gazua e explosivo são gastos; ferramentas só precisam existir
    if (id === 'cofre_pequeno') { if (qtdAqui('gazua') >= 1) gastarAqui('gazua', 1); }
    else if (id === 'cofre_medio') { if (qtdAqui('gazua') >= 2) gastarAqui('gazua', 2); }
    else if (qtdAqui('explosivo_plastico') >= 1) gastarAqui('explosivo_plastico', 1);
    else gastarAqui('gazua', 3);
    gastarAqui(id, 1); // tira o cofre antes, para liberar peso
    if (globalThis.Tempo) Tempo.avancar(cf.min);
    if (globalThis.Status) Status.gastar('trabalhar', cf.min / 60);
    const ganhos = [];
    for (const [idIt, mn, mx, ch] of cf.loot) {
      if (ch !== undefined && Math.random() > ch) continue;
      const q = mn + Math.floor(Math.random() * (mx - mn + 1));
      adicionar(idIt, q, { forcar: true });
      ganhos.push(`${ITENS[idIt].nome} x${q}`);
    }
    if (globalThis.Personagem) Personagem.ganharXP(cf.xp, 'cofre');
    if (globalThis.Diario) Diario.registrar(`Arrombou ${ITENS[id].nome}: ${ganhos.join(', ')}.`, 'saque');
    notificar();
    return { ok: true, texto: `Cofre aberto (+${cf.xp} XP, ${cf.min} min): ${ganhos.join(', ')}` };
  }

  // ---------------------------------------------------------------- Veículos montados: usar, estacionar, carregar
  function atualizarViagem() { if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades(); }

  // Passa a usar o veículo uid (precisa estar aqui). O que estava em uso vai junto, se o novo levar, ou fica
  // estacionado aqui. Barco/jangada que iam com você passam para o novo, se ele levar.
  function usarVeiculo(uid) {
    const t = unid(uid);
    if (!t || t.uid === ativo) return;
    if (ehBarco(t)) return aviso('Barco é acessório: vai junto e é usado sozinho na água.');
    if (!estaAqui(t)) return aviso('Este veículo não está aqui: vá até ele.');
    if (naAgua()) return aviso('Chegue à margem antes de trocar de veículo.');
    const p = posPersonagem();
    const atual = unidadeAtiva();
    const levavaAntes = atual ? atual.uid : PE;
    t.em = null; t.lat = null; t.lon = null;
    ativo = t.uid;
    combAcum = 0;
    let txt = `Em uso: ${nomeV(t)} (+${VEICULOS[t.id].carga} kg).`;
    if (atual) {
      if (podeLevar(t, atual)) { levarCom(t, atual); txt += ` ${nomeV(atual)} vai junto.`; }
      else { estacionarEm(atual, p); txt += ` ${nomeV(atual)} ficou estacionado aqui.`; }
    }
    for (const x of frota) {
      if (x.em !== levavaAntes || x === atual || x === t) continue;
      if (podeLevar(t, x)) { levarCom(t, x); txt += ` ${nomeV(x)} vai junto.`; }
      else if (levavaAntes === PE) { estacionarEm(x, p); txt += ` ${nomeV(x)} ficou aqui.`; }
    }
    atualizarViagem();
    aviso(txt);
    notificar();
  }

  // Deixa o veículo em uso estacionado aqui e segue a pé (a jangada vai nas costas)
  function estacionarVeiculo() {
    const a = unidadeAtiva();
    if (!a) return;
    if (naAgua()) return aviso('Chegue à margem antes de deixar o veículo.');
    estacionarEm(a, posPersonagem());
    ativo = null;
    combAcum = 0;
    let txt = `${nomeV(a)} ficou estacionado aqui. Seguindo a pé.`;
    for (const x of frota) if (x.em === a.uid && podeLevar(PE, x)) { levarCom(PE, x); txt += ` ${nomeV(x)} vai nas costas.`; }
    atualizarViagem();
    aviso(txt);
    notificar();
  }

  // Leva junto (no veículo em uso ou nas costas) um veículo/barco que está aqui
  function carregarVeiculo(uid) {
    const v = unid(uid), c = levaAgora();
    if (!v || v.uid === ativo || !estaAqui(v)) return;
    if (!podeLevar(c, v)) return aviso(`${c === PE ? 'A pé' : nomeV(c)} não leva ${nomeV(v)}${vagaEm(idLeva(c), v.id) ? ' (já leva outro)' : ''}.`);
    levarCom(c, v);
    aviso(`${nomeV(v)} vai junto${c === PE ? ' (nas costas)' : ` com ${nomeV(c)}`}.`);
    atualizarViagem();
    notificar();
  }

  // Deixa estacionado aqui
  function descarregarVeiculo(uid) {
    const v = unid(uid);
    if (!v || !v.em) return;
    if (naAgua() && ehBarco(v) && comPersonagem(v)) return aviso('Chegue à margem antes de deixar o barco.');
    estacionarEm(v, posDe(v) || posPersonagem());
    aviso(`${nomeV(v)} ficou estacionado aqui.`);
    atualizarViagem();
    notificar();
  }

  // Compatibilidade: equiparVeiculo(id do tipo) usa um daquele tipo que esteja aqui; sem id, estaciona
  function equiparVeiculo(vid) {
    const a = unidadeAtiva();
    if (!vid || (a && a.id === vid)) return estacionarVeiculo();
    const v = frota.find((x) => x.id === vid && estaAqui(x));
    if (v) usarVeiculo(v.uid);
  }

  function pecaReparoVeiculo(vid) {
    if (vid === 'jangada') return { item: 'tabua', qtd: 2, ferr: 'Machado' };
    if (vid === 'bicicleta' || vid === 'bicicleta_carrinho') return { item: 'pecas_bicicleta', qtd: 1, ferr: 'Kit de Ferramentas' };
    if (vid === 'motocicleta' || vid === 'carrinho_motorizado' || vid === 'barco_motor') return { item: 'pecas_moto', qtd: 2, ferr: 'Kit de Ferramentas' };
    if (vid === 'mi8') return { item: bolsa.pecas_aviacao >= 3 ? 'pecas_aviacao' : 'pecas_automotivas', qtd: 4, ferr: 'Kit de Ferramentas' };
    return { item: 'pecas_automotivas', qtd: 2, ferr: 'Kit de Ferramentas' };
  }

  function repararVeiculo(uid) {
    const u = unid(uid);
    const v = u && VEICULOS[u.id];
    if (!v) return;
    if (!estaAqui(u)) return aviso('Este veículo não está aqui.');
    const dAt = Math.round(u.dur);
    if (dAt >= v.durMax) return aviso('Este veículo já está com 100% de integridade.');
    const rep = pecaReparoVeiculo(u.id);
    if (qtd(rep.item) < rep.qtd) return aviso(`Exige ${ITENS[rep.item].nome} x${rep.qtd} para reparar.`);
    if (globalThis.Personagem && !Personagem.encontrarFerramenta(rep.ferr)) {
      return aviso(`Exige ${rep.ferr} na mochila para reparar.`);
    }
    remover(rep.item, rep.qtd);
    if (globalThis.Personagem) Personagem.usarFerramenta(rep.ferr, 2);
    if (globalThis.Tempo) Tempo.avancar(25);
    u.dur = Math.min(v.durMax, dAt + Math.round(v.durMax * 0.35));
    atualizarViagem();
    aviso(`${v.nome} reparado (${Math.round(u.dur)}/${v.durMax} km).`);
    notificar();
  }

  // Gasta combustível e integridade de u (padrão: o veículo em uso; na água: o barco da travessia)
  function gastarVeiculoKm(dKm, u) {
    u = u || unidadeAtiva();
    if (!u || !VEICULOS[u.id] || !(dKm > 0)) return { ok: true };
    const v = VEICULOS[u.id];
    const mult = globalThis.Personagem && Personagem.multEconomiaMotor ? Personagem.multEconomiaMotor() : 1;

    // Combustível
    if (v.comb && v.mlKm > 0) {
      combAcum += v.mlKm * mult * dKm;
      const gastarMl = Math.floor(combAcum);
      if (gastarMl >= 1) {
        combAcum -= gastarMl;
        const tirou = remover(v.comb, gastarMl);
        if (tirou < gastarMl || qtd(v.comb) <= 0) {
          if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
          return { semCombustivel: true };
        }
      }
    }

    // Desgaste mecânico
    u.dur = Math.max(0, (u.dur ?? v.durMax) - dKm * mult);
    if (u.dur <= 0) {
      if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
      notificar();
      return { quebrou: true };
    }
    return { ok: true };
  }

  // ---------------------------------------------------------------- Interface
  let raiz, caixa, aberto = false, catAtiva = 'todas', sel = null, msg = '', paginaTrocada = false;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kgTxt = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: v < 1 && v > 0 ? 2 : 1, maximumFractionDigits: 2 }) + ' kg';
  const qtdTxt = (it, n) => it.un === 'ml' ? `${n.toLocaleString('pt-BR')} ml`
                          : it.un === 'g'  ? `${n.toLocaleString('pt-BR')} g`
                          : `x${n.toLocaleString('pt-BR')}`;

  function aviso(t) {
    msg = t;
    if (aberto) desenhar();
  }

  function textoEfeito(ef) {
    const nomes = { vida: 'Vida', fome: 'Fome', agua: 'Água', cansaco: 'Cansaço', radiacao: 'Radiação' };
    return Object.entries(ef)
      .filter(([, v]) => v)
      .map(([k, v]) => `${nomes[k]} ${v > 0 ? '+' + v : v}${k === 'radiacao' ? ' rad' : '%'}`)
      .join(' · ');
  }

  function idsFiltrados() {
    return Object.keys(bolsa)
      .filter((id) => ITENS[id] && (catAtiva === 'todas' || ITENS[id].cat === catAtiva))
      .sort((a, b) => ITENS[a].nome.localeCompare(ITENS[b].nome, 'pt-BR'));
  }

  // ---------------------------------------------------------------- aba Veículos
  function grupoFrota(v) {
    if (v.uid === ativo) return 0;
    if (comPersonagem(v)) return 1;
    return estaAqui(v) ? 2 : 3;
  }
  function kmAte(v) {
    const p = posDe(v), pp = posPersonagem();
    return p && pp ? distKm(p, pp) : Infinity;
  }
  function frotaOrdenada() {
    return [...frota].sort((a, b) => grupoFrota(a) - grupoFrota(b) || kmAte(a) - kmAte(b) || nomeV(a).localeCompare(nomeV(b), 'pt-BR'));
  }
  const kmCurto = (km) => (Number.isFinite(km) ? km.toLocaleString('pt-BR', { maximumFractionDigits: km < 10 ? 1 : 0 }) + ' km' : '?');
  function ondeEsta(v) {
    if (v.uid === ativo) return 'em uso';
    if (v.em === PE) return ehBarco(v) && !vagaEm('pe', v.id) ? 'com você (travessia)' : 'nas costas';
    const c = v.em ? unid(v.em) : null;
    if (c) return `com ${nomeV(c)}` + (estaAqui(v) ? '' : ` · a ${kmCurto(kmAte(v))}`);
    return estaAqui(v) ? 'estacionado aqui' : `a ${kmCurto(kmAte(v))}`;
  }
  // Estações que o veículo leva (camp por veículo)
  function textoCamp(id) {
    if (VEIC_BARCOS.includes(id)) return 'Acessório: não entra no camp.';
    const c = CAMP_VEICULO[id] || CAMP_APE;
    const ORDEM = ['fogueira', 'descanso', 'bancada', 'cozinha', 'quimica', 'gerador', 'fundicao', 'curtume', 'alambique', 'estufa'];
    return ORDEM.filter((k) => c[k]).map((k) => {
      const B = BANCADAS[k];
      if (k === 'descanso') return `${B.nome} (conforto ${c[k]})`;
      if (k === 'fogueira' || k === 'gerador') return `${B.nome} (nível ${c[k]})`;
      return c[k] < B.niveis.length ? `${B.nome} (simples)` : B.nome;
    }).join(', ');
  }
  const listaNomes = (ids) => ids.map((id) => VEICULOS[id].nome).join(', ');
  // O que leva em terra (não conta no peso)
  function textoLeva(id) {
    const c = CARREGA[id] || {};
    const partes = [];
    if (c.veiculo) partes.push(`1 veículo: ${listaNomes(c.veiculo)}`);
    if (c.barco) partes.push(`1 barco: ${listaNomes(c.barco)}`);
    return partes.length ? partes.join(' + ') : 'nada';
  }
  // Na água
  function textoAgua(id) {
    const v = VEICULOS[id];
    if (VEIC_BARCOS.includes(id)) return `${v.vel.agua} km/h · leva você + 1 veículo pequeno (até moto); carro não vai`;
    if (v.vel.agua > 0) return `${v.vel.agua} km/h (atravessa sozinho)`;
    if (VEIC_PEQUENOS.includes(id)) return 'atravessa no barco/jangada que vai junto';
    return 'não vai no barco: só por ponte (deixe na margem e atravesse)';
  }
  function detalheVeiculo(u) {
    const v = VEICULOS[u.id];
    const barco = ehBarco(u);
    const c = levaAgora();
    const aqui = estaAqui(u);
    const dAt = Math.round(u.dur);
    const rep = pecaReparoVeiculo(u.id);
    const junto = frota.filter((x) => x.em === u.uid);
    let h = `<h3>${esc(v.nome)}</h3><div class="bp-sub">${esc(ondeEsta(u))}</div>` +
      `<div class="bp-linhas">` +
      (barco ? '' : `<div><span>Bônus de Carga</span><b>+${v.carga.toLocaleString('pt-BR')} kg</b></div>`) +
      (barco ? '' : `<div><span>Estrada / Campo / Floresta / Pântano</span><b>${v.vel.estrada} / ${v.vel.campo} / ${v.vel.floresta} / ${v.vel.pantano} km/h</b></div>`) +
      `<div><span>Água</span><b>${esc(textoAgua(u.id))}</b></div>` +
      `<div><span>Combustível</span><b>${v.comb ? `${ITENS[v.comb].nome} (${v.mlKm} ml/km · tem ${qtd(v.comb).toLocaleString('pt-BR')} ml)` : 'Não consome combustível'}</b></div>` +
      `<div><span>Integridade</span><b>${dAt} / ${v.durMax} km</b></div>` +
      `<div><span>Camp</span><b>${esc(textoCamp(u.id))}</b></div>` +
      (barco ? '' : `<div><span>Leva junto</span><b>${esc(textoLeva(u.id))}${junto.length ? ' · agora: ' + esc(junto.map(nomeV).join(', ')) : ''}</b></div>`) +
      `</div><div class="inv-acoes">`;
    if (u.uid === ativo) {
      h += `<button class="bp-acao" data-estacionar="1">Estacionar aqui (seguir a pé)</button>`;
      for (const x of junto) h += `<button class="inv-btn-sec" data-descarregar="${x.uid}">Deixar ${esc(nomeV(x))} aqui</button>`;
    } else if (aqui) {
      const a = unidadeAtiva();
      if (!barco) {
        h += `<button class="bp-acao" data-usarveic="${u.uid}">Usar este veículo</button>`;
        if (a) h += `<div class="bp-sub">${esc(nomeV(a))} ${podeLevar(u, a) ? 'vai junto' : 'fica estacionado aqui'}.</div>`;
      } else {
        h += `<div class="bp-sub">Acessório: vai junto e é usado sozinho nos trechos de água.</div>`;
      }
      if (comPersonagem(u)) h += `<button class="inv-btn-sec" data-descarregar="${u.uid}">Deixar aqui</button>`;
      else if (podeLevar(c, u)) h += `<button class="${barco ? 'bp-acao' : 'inv-btn-sec'}" data-carregar="${u.uid}">Levar junto${c === PE ? ' (nas costas)' : ` com ${esc(nomeV(c))}`}</button>`;
      else if (barco) h += `<div class="bp-sub">${c === PE ? 'A pé' : esc(nomeV(c))} não leva ${esc(v.nome)}${vagaEm(idLeva(c), u.id) ? ' (já leva outro)' : ''}.</div>`;
      if (u.em && !comPersonagem(u)) h += `<button class="inv-btn-sec" data-descarregar="${u.uid}">Tirar de ${esc(nomeV(unid(u.em)))}</button>`;
    } else {
      h += `<button class="bp-acao" data-irveic="${u.uid}">Ir até ele (${esc(kmCurto(kmAte(u)))})</button>`;
    }
    if (aqui && dAt < v.durMax) {
      h += `<button class="inv-btn-sec" data-repveic="${u.uid}">Reparar (${ITENS[rep.item].nome} x${rep.qtd} + ${rep.ferr})</button>`;
    }
    return h + `</div>`;
  }

  function desenhar() {
    if (!caixa) return;
    const pAtual = pesoAtual(), pMax = pesoMaximo();
    const pct = Math.min(100, Math.round((pAtual / pMax) * 100));
    const excesso = pAtual > pMax + 1e-6;

    const contCat = {};
    let totalTipos = 0;
    for (const id in bolsa) {
      if (!ITENS[id]) continue;
      totalTipos++;
      const c = ITENS[id].cat;
      contCat[c] = (contCat[c] || 0) + 1;
    }
    const contVeic = frota.length;

    const ehAbaVeic = catAtiva === 'veiculos';
    const ids = ehAbaVeic ? frotaOrdenada().map((v) => v.uid) : idsFiltrados();
    if (ehAbaVeic) {
      if (!sel || !unid(sel)) sel = ids[0] || null;
    } else if (!sel || !bolsa[sel] || (catAtiva !== 'todas' && ITENS[sel].cat !== catAtiva)) {
      sel = null; // escolhido depois de montar as páginas (primeiro item da página atual)
    }

    const eqPers = globalThis.Personagem ? Personagem.equipados : {};
    const mochTxt = (mochila && ITENS[mochila] ? `Mochila: ${esc(ITENS[mochila].nome)} (+${BONUS_MOCHILA[mochila]} kg)` : 'Sem mochila') +
      (unidadeAtiva() ? ` · Veículo: ${esc(nomeV(unidadeAtiva()))} (+${VEICULOS[unidadeAtiva().id].carga} kg)` : '');

    let abas = `<button class="inv-aba${catAtiva === 'todas' ? ' sel' : ''}" data-cat="todas">Todos (${totalTipos})</button>`;
    // Abas fixas: aparecem sempre, mesmo sem item na categoria
    for (const c in CATEGORIAS_ITENS) {
      abas += `<button class="inv-aba${catAtiva === c ? ' sel' : ''}${contCat[c] ? '' : ' vazia'}" data-cat="${c}">${esc(CATEGORIAS_ITENS[c])} (${contCat[c] || 0})</button>`;
    }
    abas += `<button class="inv-aba${ehAbaVeic ? ' sel' : ''}${contVeic ? '' : ' vazia'}" data-cat="veiculos">Veículos (${contVeic})</button>`;

    let listaHtml = '';
    if (!ids.length) {
      listaHtml = `<div class="inv-vazio">${catAtiva === 'todas' ? 'Mochila vazia.' : ehAbaVeic ? 'Nenhum veículo.' : 'Nada nesta categoria.'}</div>`;
    } else if (ehAbaVeic) {
      for (const uid of ids) {
        const v = unid(uid);
        listaHtml += `<button class="inv-item${uid === sel ? ' sel' : ''}" data-item="${uid}">` +
          `<span class="inv-inome">${esc(nomeV(v))} <span class="inv-tag">[${esc(ondeEsta(v))}]</span></span>` +
          `<span class="inv-iqtd"></span>` +
          `<span class="inv-ipeso">${Math.round(v.dur)}/${VEICULOS[v.id].durMax} km</span>` +
          `</button>`;
      }
    } else {
      for (const id of ids) {
        const it = ITENS[id], n = bolsa[id];
        const estaVestido = mochila === id || Object.values(eqPers).includes(id);
        const eq = estaVestido ? ' <span class="inv-tag">[equipado]</span>' : '';
        listaHtml += `<button class="inv-item${id === sel ? ' sel' : ''}" data-item="${id}">` +
          `<span class="inv-inome">${esc(it.nome)}${eq}</span>` +
          `<span class="inv-iqtd">${qtdTxt(it, n)}</span>` +
          `<span class="inv-ipeso">${kgTxt(it.peso * n)}</span>` +
          `</button>`;
      }
    }

    let detHtml = '<div class="inv-vazio">Selecione um item.</div>';
    if (ehAbaVeic && sel && unid(sel)) {
      detHtml = detalheVeiculo(unid(sel));
    } else if (sel && bolsa[sel]) {
      const it = ITENS[sel], n = bolsa[sel], ef = EFEITOS_USO[sel];
      const buffDef = globalThis.Status && Status.BUFFS_COMIDA[sel];
      const slotPers = globalThis.Personagem && Personagem.slotDoItem(sel);
      const dMx = globalThis.Personagem ? Personagem.durMaxItem(sel) : 0;

      detHtml = `<h3>${esc(it.nome)}</h3>` +
        `<div class="bp-sub">${esc(CATEGORIAS_ITENS[it.cat] || it.cat)}</div>` +
        `<div class="bp-linhas">` +
        `<div><span>Quantidade</span><b>${qtdTxt(it, n)}</b></div>` +
        `<div><span>Peso unitário</span><b>${kgTxt(it.peso)} / ${it.un}</b></div>` +
        `<div><span>Peso total</span><b>${kgTxt(it.peso * n)}</b></div>` +
        (dMx > 0 ? `<div><span>Durabilidade atual</span><b>${Personagem.durAtual(sel)} / ${dMx} usos</b></div>` : '') +
        (it.grupo ? `<div><span>Tipo de ferramenta</span><b>${esc(it.grupo)}</b></div>` : '') +
        (it.cat === 'mochila' && BONUS_MOCHILA[sel] ? `<div><span>Bônus de carga</span><b>+${BONUS_MOCHILA[sel]} kg</b></div>` : '') +
        (slotPers === 'arma' && globalThis.DADOS_ARMAS?.[sel] ? `<div><span>Combate</span><b>Dano ${DADOS_ARMAS[sel].dano[0]}–${DADOS_ARMAS[sel].dano[1]} · Alcance ${DADOS_ARMAS[sel].alcance} · ${DADOS_ARMAS[sel].pa} PA</b></div>` : '') +
        (slotPers === 'roupa' && globalThis.DADOS_ROUPAS?.[sel] ? `<div><span>Proteção</span><b>Blindagem ${DADOS_ROUPAS[sel].blindagem} · Rad -${Math.round(DADOS_ROUPAS[sel].rad * 100)}%</b></div>` : '') +
        (slotPers === 'mascara' && globalThis.DADOS_MASCARAS?.[sel] ? `<div><span>Filtragem</span><b>Radiação -${Math.round(DADOS_MASCARAS[sel].rad * 100)}%</b></div>` : '') +
        (slotPers === 'iluminacao' && globalThis.DADOS_LUZ?.[sel] ? `<div><span>Iluminação</span><b>Busca +${Math.round(DADOS_LUZ[sel].bonus * 100)}%</b></div>` : '') +
        (ef ? `<div><span>Efeito ao usar</span><b>${esc(textoEfeito(ef))}</b></div>` : '') +
        (buffDef ? `<div><span>Efeito 24 h</span><b>${esc(buffDef.desc)}</b></div>` : '') +
        `</div>`;

      detHtml += '<div class="inv-acoes">';
      if (ef) {
        detHtml += `<button class="bp-acao" data-usar="${sel}">Usar / Consumir (1)</button>`;
      }
      if (LEITURA[sel]) {
        detHtml += `<button class="bp-acao" data-ler="${sel}">Ler (+${LEITURA[sel].xp} XP · ${LEITURA[sel].min} min)</button>`;
      }
      if (COFRES[sel]) {
        detHtml += `<button class="bp-acao" data-cofre="${sel}"${podeAbrirCofre(sel) ? '' : ' disabled'}>Arrombar (${COFRES[sel].min} min)</button>` +
          `<div class="bp-sub">Exige: ${esc(COFRES[sel].reqTxt)}</div>`;
      }
      if (sel === 'filtro_agua' && bolsa.agua_suja > 0) {
        detHtml += `<button class="bp-acao" data-filtrar="1">Purificar 1x Água Suja (tem ${bolsa.agua_suja})</button>`;
      }
      if (it.cat === 'mochila' && BONUS_MOCHILA[sel]) {
        const eq = mochila === sel;
        detHtml += `<button class="bp-acao" data-equipar="${sel}">${eq ? 'Desequipar mochila' : 'Equipar mochila'}</button>`;
      }
      if (slotPers) {
        const eq = eqPers[slotPers] === sel;
        detHtml += `<button class="bp-acao" data-eqpers="${sel}">${eq ? 'Desequipar' : 'Equipar no Personagem'}</button>`;
      }
      if (globalThis.DESMONTAR_PECAS && DESMONTAR_PECAS[sel]) {
        const dd = DESMONTAR_PECAS[sel];
        detHtml += `<button class="inv-btn-sec" data-serrarpeca="${sel}">${dd.acao} 1 (${esc(dd.ferramentas.join(' + '))} · ${dd.tempo} min)</button>` +
          `<div class="bp-sub">Sai: ${esc(textoDesmontar(dd))}</div>`;
      }
      const loteLargar = it.un === 'ml' ? Math.min(n, 500) : it.un === 'g' ? Math.min(n, 100) : 1;
      detHtml += `<div class="inv-largar">` +
        `<button class="inv-btn-sec" data-largar1="${sel}">Largar ${qtdTxt(it, loteLargar)}</button>` +
        (n > loteLargar ? `<button class="inv-btn-sec perigo" data-largartudo="${sel}">Largar tudo (${qtdTxt(it, n)})</button>` : '') +
        `</div></div>`;
    }
    if (msg) detHtml += `<div class="inv-msg">${esc(msg)}</div>`;

    caixa.innerHTML =
      `<div class="inv-cab">` +
        `<div><h2>Inventário</h2><div class="inv-moch">${mochTxt}</div></div>` +
        `<div class="inv-peso-box${excesso ? ' excesso' : ''}">` +
          `<div class="inv-peso-txt"><span>Carga</span><b>${kgTxt(pAtual)} / ${kgTxt(pMax)}</b></div>` +
          `<div class="inv-peso-barra"><span style="width:${pct}%"></span></div>` +
        `</div>` +
        `<button class="bp-fechar" data-fechar="1" title="Fechar">✕</button>` +
      `</div>` +
      `<div class="inv-abas">${abas}</div>` +
      `<div class="bp-corpo"><div class="bp-lista">${ids.length ? Paginas.lista('inv:' + catAtiva, '', listaHtml) : listaHtml}</div><div class="bp-det">${detHtml}</div></div>`;
    Paginas.aplicar(caixa);
    // O item escolhido sumiu da página (usou/largou tudo): escolhe o primeiro da página atual, sem trocar de página
    const selBtn = caixa.querySelector('.inv-item.sel');
    if (ids.length && (!selBtn || selBtn.style.display === 'none') && !paginaTrocada) {
      const prim = [...caixa.querySelectorAll('.pg-itens > .inv-item')].find((x) => x.style.display !== 'none');
      if (prim && prim.dataset.item !== sel) { sel = prim.dataset.item; paginaTrocada = true; desenhar(); paginaTrocada = false; }
    }
  }

  function abrir() {
    if (aberto) return;
    if (globalThis.fecharMenus) globalThis.fecharMenus('inventario');
    else if (globalThis.Acampamento && Acampamento.aberto) Acampamento.fechar();
    aberto = true;
    msg = '';
    raiz.hidden = false;
    document.body.classList.add('inv-aberto');
    Viagem.pausar(true);
    desenhar();
    marcaBotao();
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    raiz.hidden = true;
    document.body.classList.remove('inv-aberto');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
    marcaBotao();
  }

  const alternar = () => (aberto ? fechar() : abrir());
  function marcaBotao() {
    const b = document.querySelector('#rodape [data-menu="inventario"]');
    if (b) b.classList.toggle('ativo', aberto);
  }

  function iniciar() {
    for (const [id, n] of Object.entries(ITENS_INICIAIS)) {
      if (ITENS[id] && n > 0) bolsa[id] = n;
    }
    raiz = document.getElementById('inventario');
    raiz.innerHTML = '<div id="inv-fundo"></div><div id="inv-painel"></div>';
    caixa = raiz.querySelector('#inv-painel');
    raiz.querySelector('#inv-fundo').addEventListener('click', fechar);

    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      msg = '';
      if (b.dataset.fechar) return fechar();
      if (b.dataset.cat) { catAtiva = b.dataset.cat; return desenhar(); }
      if (b.dataset.item) { sel = b.dataset.item; return desenhar(); }
      if (b.dataset.usar) return usar(b.dataset.usar);
      if (b.dataset.filtrar) return filtrarAgua();
      if (b.dataset.equipar) return equiparMochila(b.dataset.equipar);
      if (b.dataset.eqpers && globalThis.Personagem) {
        Personagem.equipar(b.dataset.eqpers);
        return desenhar();
      }
      if (b.dataset.serrarpeca) return serrarPeca(b.dataset.serrarpeca);
      if (b.dataset.usarveic) return usarVeiculo(b.dataset.usarveic);
      if (b.dataset.estacionar) return estacionarVeiculo();
      if (b.dataset.carregar) return carregarVeiculo(b.dataset.carregar);
      if (b.dataset.descarregar) return descarregarVeiculo(b.dataset.descarregar);
      if (b.dataset.repveic) return repararVeiculo(b.dataset.repveic);
      if (b.dataset.irveic) {
        const u = unid(b.dataset.irveic), p = u && posDe(u);
        if (!p || !globalThis.Viagem) return;
        fechar();
        return Viagem.planejar(p.lat, p.lon, nomeV(u));
      }
      if (b.dataset.ler) { const r = lerLeitura(b.dataset.ler); return aviso(r.erro || r.texto); }
      if (b.dataset.cofre) { const r = arrombarCofre(b.dataset.cofre); return aviso(r.erro || r.texto); }
      if (b.dataset.largar1) {
        const id = b.dataset.largar1, it = ITENS[id];
        if (!it) return;
        const q = it.un === 'ml' ? Math.min(bolsa[id] || 0, 500) : it.un === 'g' ? Math.min(bolsa[id] || 0, 100) : 1;
        const rem = remover(id, q);
        if (rem > 0 && globalThis.Procurar) Procurar.depositarNoLocalAtual(id, rem);
        return aviso(`Largou ${qtdTxt(it, rem)} de ${it.nome} no local.`);
      }
      if (b.dataset.largartudo) {
        const id = b.dataset.largartudo, it = ITENS[id];
        const q = bolsa[id] || 0;
        const rem = remover(id, q);
        if (rem > 0 && globalThis.Procurar) Procurar.depositarNoLocalAtual(id, rem);
        return aviso(`Largou tudo: ${it?.nome || ''} (fica no local por 30 dias).`);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto) fechar();
    });
  }

  globalThis.Inventario = {
    PESO_BASE, BONUS_MOCHILA, EFEITOS_USO,
    iniciar, abrir, fechar, alternar,
    qtd, adicionar, remover, podeAdicionar, resolverId, resolverVeiculoId, infoVeiculo,
    equiparMochila, equiparVeiculo, durVeiculoAtual, gastarVeiculoKm, desmontarPeca, textoDesmontar,
    usarVeiculo, estacionarVeiculo, carregarVeiculo, descarregarVeiculo, veiculoDoCamp, barcoTravessia, embarcar, desembarcar, posVeiculo: (uid) => { const u = unid(uid); return u ? posDe(u) : null; },
    lerLeitura, arrombarCofre, COFRES, LEITURA,
    ouvir(f) { ouvintes.push(f); },
    get pesoAtual() { return pesoAtual(); },
    get pesoMaximo() { return pesoMaximo(); },
    get sobrecarregado() { return pesoAtual() > pesoMaximo() + 1e-6; },
    get mochila() { return mochila; },
    get veiculoAtivo() { const a = unidadeAtiva(); return a ? a.id : null; },
    get veiculoAtivoUid() { return ativo; },
    // Unidades da frota com posição calculada (para o mapa)
    get frota() { return frota.map((v) => ({ ...v, emUso: v.uid === ativo, comPersonagem: comPersonagem(v), pos: posDe(v), nome: nomeV(v) })); },
    get aberto() { return aberto; },
    get itens() { return { ...bolsa }; },
    get veiculos() {
      const r = {};
      for (const v of frota) if (estaAqui(v)) r[v.id] = (r[v.id] || 0) + 1;
      return r;
    },
    exportar() {
      return { bolsa: { ...bolsa }, frota: frota.map((v) => ({ ...v })), ativo, proxUid, mochila, combAcum };
    },
    importar(d) {
      if (!d) return;
      for (const k in bolsa) delete bolsa[k];
      Object.assign(bolsa, d.bolsa || {});
      frota.length = 0;
      ativo = null;
      proxUid = Number(d.proxUid) || 1;
      if (Array.isArray(d.frota)) {
        for (const v of d.frota) if (v && VEICULOS[v.id]) frota.push({ uid: v.uid, id: v.id, dur: Number(v.dur ?? VEICULOS[v.id].durMax), lat: v.lat ?? null, lon: v.lon ?? null, em: v.em || null });
        ativo = d.ativo && unid(d.ativo) ? d.ativo : null;
        for (const v of frota) if (v.em && v.em !== PE && !unid(v.em)) v.em = null;
      } else if (d.garagem) {
        // Save antigo (garagem por tipo): vira unidades; posição definida em aposCarregar()
        const dur = d.durVeiculos || {};
        for (const vid in d.garagem) {
          if (!VEICULOS[vid]) continue;
          for (let k = 0; k < (d.garagem[vid] || 0); k++) {
            const v = { uid: 'v' + (proxUid++), id: vid, dur: VEICULOS[vid].durMax, lat: null, lon: null, em: null };
            if (vid === d.veiculoAtivo && !ativo) { ativo = v.uid; if (Number.isFinite(dur[vid])) v.dur = dur[vid]; }
            frota.push(v);
          }
        }
      }
      for (const v of frota) { const n = Number(String(v.uid).slice(1)); if (n >= proxUid) proxUid = n + 1; }
      normalizarFrota();
      mochila = d.mochila || null;
      combAcum = Number(d.combAcum) || 0;
      notificar();
    },
    // Depois de carregar o save inteiro (Viagem já tem a posição): veículos sem lugar ficam onde o personagem está
    aposCarregar() {
      const p = posPersonagem();
      for (const v of frota) {
        if (v.uid === ativo || v.em || Number.isFinite(v.lat)) continue;
        if (podeLevar(levaAgora(), v)) levarCom(levaAgora(), v);
        else estacionarEm(v, p);
      }
      atualizarViagem();
      notificar();
    }
  };
})();
