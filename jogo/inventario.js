// Inventário do personagem, limitado por PESO (kg) e não por espaços.
// Gerencia itens, mochilas, equipamentos rápidos, desmontagem de peças e veículos da garagem.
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
    carvao_ativado: { vida: 5, radiacao: -8 },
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
  const garagem = {}; // veículos montados, quebrados, carcaças e destroços -> qtd
  const durVeiculos = {}; // idVeiculoMontado -> km equivalentes restantes
  let mochila = null;
  let veiculoAtivo = null;
  let combAcum = 0; // acumulador fracionário de ml gastos na viagem
  const ouvintes = [];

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

  function durVeiculoAtual(vid) {
    const v = globalThis.VEICULOS && VEICULOS[vid];
    if (!v) return 0;
    if (durVeiculos[vid] === undefined) durVeiculos[vid] = v.durMax;
    return Math.max(0, Math.round(durVeiculos[vid]));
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
    const v = veiculoAtivo && VEICULOS[veiculoAtivo] && durVeiculoAtual(veiculoAtivo) > 0 ? VEICULOS[veiculoAtivo] : null;
    const bVeic = v ? (v.carga || 0) : 0;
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
    if (globalThis.VEICULOS_GRUPOS && VEICULOS_GRUPOS[idOuNome]) {
      return VEICULOS_GRUPOS[idOuNome].reduce((s, id) => s + (garagem[id] || 0), 0);
    }
    const id = resolverId(idOuNome);
    if (id) return bolsa[id] || 0;
    const vid = resolverVeiculoId(idOuNome);
    return vid ? (garagem[vid] || 0) : 0;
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
      garagem[vid] = (garagem[vid] || 0) + q;
      if (VEICULOS[vid] && durVeiculos[vid] === undefined) durVeiculos[vid] = VEICULOS[vid].durMax;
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
    if (globalThis.VEICULOS_GRUPOS && VEICULOS_GRUPOS[idOuNome]) {
      let falta = q;
      for (const gid of VEICULOS_GRUPOS[idOuNome]) {
        if (!garagem[gid]) continue;
        const t = Math.min(falta, garagem[gid]);
        garagem[gid] -= t;
        if (garagem[gid] <= 0) delete garagem[gid];
        falta -= t;
        if (falta <= 0) break;
      }
      if (falta < q) notificar();
      return q - falta;
    }
    const vid = resolverVeiculoId(idOuNome);
    if (vid) {
      if (!garagem[vid]) return 0;
      const saiV = Math.min(q, garagem[vid]);
      garagem[vid] -= saiV;
      if (garagem[vid] <= 0) {
        delete garagem[vid];
        if (veiculoAtivo === vid) {
          veiculoAtivo = null;
          if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
        }
      }
      notificar();
      return saiV;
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
    Status.alterar(ef);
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

  // ---------------------------------------------------------------- Veículos montados
  function equiparVeiculo(vid) {
    if (!vid || veiculoAtivo === vid) {
      if (veiculoAtivo && VEICULOS[veiculoAtivo]?.vel?.agua > 0 && globalThis.Terreno && globalThis.Viagem && Viagem.posicao) {
        if (Terreno.terrenoEm(Viagem.posicao.lat, Viagem.posicao.lon) === 'agua') {
          return aviso('Navegue até a margem antes de guardar a embarcação!');
        }
      }
      veiculoAtivo = null;
      combAcum = 0;
      if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
      aviso('Seguindo viagem a pé.');
      notificar();
      return;
    }
    if (!garagem[vid] || !VEICULOS[vid]) return;
    veiculoAtivo = vid;
    combAcum = 0;
    durVeiculoAtual(vid);
    if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
    aviso(`Em uso: ${VEICULOS[vid].nome} (+${VEICULOS[vid].carga} kg).`);
    notificar();
  }

  function pecaReparoVeiculo(vid) {
    if (vid === 'jangada') return { item: 'tabua', qtd: 2, ferr: 'Machado' };
    if (vid === 'bicicleta' || vid === 'bicicleta_carrinho') return { item: 'pecas_bicicleta', qtd: 1, ferr: 'Kit de Ferramentas' };
    if (vid === 'motocicleta' || vid === 'carrinho_motorizado' || vid === 'barco_motor') return { item: 'pecas_moto', qtd: 2, ferr: 'Kit de Ferramentas' };
    if (vid === 'mi8') return { item: bolsa.pecas_aviacao >= 3 ? 'pecas_aviacao' : 'pecas_automotivas', qtd: 4, ferr: 'Kit de Ferramentas' };
    return { item: 'pecas_automotivas', qtd: 2, ferr: 'Kit de Ferramentas' };
  }

  function repararVeiculo(vid) {
    const v = VEICULOS[vid];
    if (!v || !garagem[vid]) return;
    const dAt = durVeiculoAtual(vid);
    if (dAt >= v.durMax) return aviso('Este veículo já está com 100% de integridade.');
    const rep = pecaReparoVeiculo(vid);
    if (qtd(rep.item) < rep.qtd) return aviso(`Exige ${ITENS[rep.item].nome} x${rep.qtd} para reparar.`);
    if (globalThis.Personagem && !Personagem.encontrarFerramenta(rep.ferr)) {
      return aviso(`Exige ${rep.ferr} na mochila para reparar.`);
    }
    remover(rep.item, rep.qtd);
    if (globalThis.Personagem) Personagem.usarFerramenta(rep.ferr, 2);
    if (globalThis.Tempo) Tempo.avancar(25);
    durVeiculos[vid] = Math.min(v.durMax, dAt + Math.round(v.durMax * 0.35));
    if (globalThis.Viagem && Viagem.atualizarVelocidades) Viagem.atualizarVelocidades();
    aviso(`${v.nome} reparado (${durVeiculoAtual(vid)}/${v.durMax} km).`);
    notificar();
  }

  function gastarVeiculoKm(dKm) {
    if (!veiculoAtivo || !VEICULOS[veiculoAtivo] || !(dKm > 0)) return { ok: true };
    const v = VEICULOS[veiculoAtivo];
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
    durVeiculos[veiculoAtivo] = Math.max(0, (durVeiculos[veiculoAtivo] ?? v.durMax) - dKm * mult);
    if (durVeiculos[veiculoAtivo] <= 0) {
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
    const contVeic = Object.keys(garagem).length;

    const ehAbaVeic = catAtiva === 'veiculos';
    const ids = ehAbaVeic
      ? Object.keys(garagem).sort((a, b) => (infoVeiculo(a)?.nome || a).localeCompare(infoVeiculo(b)?.nome || b, 'pt-BR'))
      : idsFiltrados();
    if (ehAbaVeic) {
      if (!sel || !garagem[sel]) sel = ids[0] || null;
    } else if (!sel || !bolsa[sel] || (catAtiva !== 'todas' && ITENS[sel].cat !== catAtiva)) {
      sel = null; // escolhido depois de montar as páginas (primeiro item da página atual)
    }

    const eqPers = globalThis.Personagem ? Personagem.equipados : {};
    const mochTxt = (mochila && ITENS[mochila] ? `Mochila: ${esc(ITENS[mochila].nome)} (+${BONUS_MOCHILA[mochila]} kg)` : 'Sem mochila') +
      (veiculoAtivo && VEICULOS[veiculoAtivo] ? ` · Veículo: ${esc(VEICULOS[veiculoAtivo].nome)} (+${VEICULOS[veiculoAtivo].carga} kg)` : '');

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
      for (const vid of ids) {
        const v = infoVeiculo(vid);
        const emUso = veiculoAtivo === vid ? ' <span class="inv-tag">[em uso]</span>' : '';
        listaHtml += `<button class="inv-item${vid === sel ? ' sel' : ''}" data-item="${vid}">` +
          `<span class="inv-inome">${esc(v ? v.nome : vid)}${emUso}</span>` +
          `<span class="inv-iqtd">x${garagem[vid]}</span>` +
          `<span class="inv-ipeso">${esc(v ? v.tipo : '')}</span>` +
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
    if (ehAbaVeic && sel && garagem[sel]) {
      const v = infoVeiculo(sel);
      detHtml = `<h3>${esc(v ? v.nome : sel)}</h3>` +
        `<div class="bp-sub">Categoria: ${esc(v ? v.tipo : 'veículo')}</div>` +
        `<div class="bp-linhas">` +
        `<div><span>Quantidade</span><b>x${garagem[sel]}</b></div>`;
      if (v && v.tipo === 'montado') {
        const dAt = durVeiculoAtual(sel);
        const rep = pecaReparoVeiculo(sel);
        detHtml +=
          `<div><span>Bônus de Carga</span><b>+${v.carga.toLocaleString('pt-BR')} kg</b></div>` +
          `<div><span>Velocidade Estrada / Campo</span><b>${v.vel.estrada} / ${v.vel.campo} km/h</b></div>` +
          `<div><span>Floresta / Pântano / Água</span><b>${v.vel.floresta} / ${v.vel.pantano} / ${v.vel.agua > 0 ? v.vel.agua + ' km/h (navega)' : 'bloqueado'}</b></div>` +
          `<div><span>Combustível</span><b>${v.comb ? `${ITENS[v.comb].nome} (${v.mlKm} ml/km · estoque ${qtd(v.comb).toLocaleString('pt-BR')} ml)` : 'Não consome combustível'}</b></div>` +
          `<div><span>Integridade</span><b>${dAt} / ${v.durMax} km</b></div>` +
          `</div>` +
          `<div class="inv-acoes">` +
            `<button class="bp-acao" data-eqveic="${sel}">${veiculoAtivo === sel ? 'Guardar Veículo (ir a pé)' : 'Usar Veículo na Viagem'}</button>` +
            (dAt < v.durMax ? `<button class="inv-btn-sec" data-repveic="${sel}">Reparar (${ITENS[rep.item].nome} x${rep.qtd} + ${rep.ferr})</button>` : '') +
          `</div>`;
      } else {
        detHtml += `</div>`;
      }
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
      if (b.dataset.eqveic) return equiparVeiculo(b.dataset.eqveic);
      if (b.dataset.repveic) return repararVeiculo(b.dataset.repveic);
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
    ouvir(f) { ouvintes.push(f); },
    get pesoAtual() { return pesoAtual(); },
    get pesoMaximo() { return pesoMaximo(); },
    get sobrecarregado() { return pesoAtual() > pesoMaximo() + 1e-6; },
    get mochila() { return mochila; },
    get veiculoAtivo() { return veiculoAtivo; },
    get aberto() { return aberto; },
    get itens() { return { ...bolsa }; },
    get veiculos() { return { ...garagem }; },
    exportar() {
      return { bolsa: { ...bolsa }, garagem: { ...garagem }, durVeiculos: { ...durVeiculos }, mochila, veiculoAtivo, combAcum };
    },
    importar(d) {
      if (!d) return;
      const repor = (alvo, novo) => { for (const k in alvo) delete alvo[k]; Object.assign(alvo, novo || {}); };
      repor(bolsa, d.bolsa); repor(garagem, d.garagem); repor(durVeiculos, d.durVeiculos);
      for (const vid in garagem) if (!VEICULOS[vid]) delete garagem[vid];
      mochila = d.mochila || null;
      veiculoAtivo = d.veiculoAtivo || null;
      combAcum = Number(d.combAcum) || 0;
      notificar();
    }
  };
})();
