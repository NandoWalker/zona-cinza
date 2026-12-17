// Inventário do personagem, limitado por PESO (kg) e não por espaços.
// Usa o catálogo global ITENS (dados/itens.js) e altera barras via Status (status.js).
//
//   Inventario.iniciar()
//   Inventario.abrir() / fechar() / alternar()
//   Inventario.qtd(idOuNome)              -> quantidade possuída
//   Inventario.adicionar(id, qtd, op?)    -> adiciona item (respeita limite de peso, salvo op.forcar)
//   Inventario.remover(id, qtd)           -> remove até qtd; devolve quanto removeu
//   Inventario.pesoAtual / pesoMaximo     -> kg atuais e limite máximo em kg
(function () {
  'use strict';

  const PESO_BASE = 25; // kg a pé sem mochila
  const BONUS_MOCHILA = {
    saco: 10,
    mochila_simples: 20,
    mochila_turista: 35,
    mochila_expedicao: 50
  };

  // Kit inicial provisório para teste (fácil de ajustar ou zerar depois).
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

  // Efeitos ao consumir comidas, bebidas, remédios e ingredientes prontos (% nas barras).
  const EFEITOS_USO = {
    // bebidas
    agua_limpa: { agua: 35 },
    agua_destilada: { agua: 40 },
    agua_suja: { agua: 25, vida: -8 },
    cha_dente_leao: { agua: 35, cansaco: 10 },
    kompot: { agua: 40, fome: 10, cansaco: 10 },
    kvass: { agua: 45, cansaco: 15 },
    licor_maca: { agua: 20, cansaco: 20 },
    aguardente: { vida: -5, cansaco: 10 },
    vinho: { agua: 15, cansaco: 15 },
    uisque: { cansaco: 20 },
    aqua_vitae: { vida: 25, cansaco: 30 },
    // remédios
    carvao_ativado: { vida: 5 },
    bandagem_esteril: { vida: 15 },
    pomada_curativa: { vida: 25 },
    pocao_desintoxicante: { vida: 10, agua: 10 },
    pocao_energizante: { agua: 25, cansaco: 75 },
    analgesico: { vida: 15, cansaco: 10 },
    antibioticos: { vida: 30 },
    estimulante: { cansaco: 75 },
    balsamo: { vida: 60 },
    farmacos: { vida: 40, cansaco: 25 },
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
  const garagem = {}; // veículos montados, quebrados e carcaças (dados/veiculos.js) -> qtd
  let mochila = null; // id da mochila equipada
  const ouvintes = [];

  // Mapa reverso: nome exato do item/veículo -> id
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

  function pesoAtual() {
    let total = 0;
    for (const id in bolsa) {
      const it = ITENS[id];
      if (it && bolsa[id] > 0) total += it.peso * bolsa[id];
    }
    return Math.round(total * 1000) / 1000;
  }

  function pesoMaximo() {
    return PESO_BASE + (mochila && BONUS_MOCHILA[mochila] ? BONUS_MOCHILA[mochila] : 0);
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
      if (garagem[vid] <= 0) delete garagem[vid];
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
    aviso(`Usou: ${ITENS[id].nome}`);
    return true;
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

  // ---------------------------------------------------------------- interface
  let raiz, caixa, aberto = false, catAtiva = 'todas', sel = null, msg = '';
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
    const nomes = { vida: 'Vida', fome: 'Fome', agua: 'Água', cansaco: 'Cansaço' };
    return Object.entries(ef)
      .filter(([, v]) => v)
      .map(([k, v]) => `${nomes[k]} ${v > 0 ? '+' + v : v}%`)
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

    // contagem por categoria
    const contCat = {};
    let totalTipos = 0;
    for (const id in bolsa) {
      if (!ITENS[id]) continue;
      totalTipos++;
      const c = ITENS[id].cat;
      contCat[c] = (contCat[c] || 0) + 1;
    }
    const contVeic = Object.keys(garagem).length;
    if (catAtiva === 'veiculos' && !contVeic) catAtiva = 'todas';
    else if (catAtiva !== 'todas' && catAtiva !== 'veiculos' && !contCat[catAtiva]) catAtiva = 'todas';

    const ehAbaVeic = catAtiva === 'veiculos';
    const ids = ehAbaVeic
      ? Object.keys(garagem).sort((a, b) => (infoVeiculo(a)?.nome || a).localeCompare(infoVeiculo(b)?.nome || b, 'pt-BR'))
      : idsFiltrados();
    if (ehAbaVeic) {
      if (!sel || !garagem[sel]) sel = ids[0] || null;
    } else if (!sel || !bolsa[sel] || (catAtiva !== 'todas' && ITENS[sel].cat !== catAtiva)) {
      sel = ids[0] || null;
    }

    const mochTxt = mochila && ITENS[mochila]
      ? `Mochila: ${esc(ITENS[mochila].nome)} (+${BONUS_MOCHILA[mochila]} kg)`
      : 'Sem mochila equipada';

    let abas = `<button class="inv-aba${catAtiva === 'todas' ? ' sel' : ''}" data-cat="todas">Todos (${totalTipos})</button>`;
    for (const c in CATEGORIAS_ITENS) {
      if (!contCat[c]) continue;
      abas += `<button class="inv-aba${catAtiva === c ? ' sel' : ''}" data-cat="${c}">${esc(CATEGORIAS_ITENS[c])} (${contCat[c]})</button>`;
    }
    if (contVeic) {
      abas += `<button class="inv-aba${ehAbaVeic ? ' sel' : ''}" data-cat="veiculos">Veículos (${contVeic})</button>`;
    }

    let listaHtml = '';
    if (!ids.length) {
      listaHtml = '<div class="inv-vazio">Mochila vazia.</div>';
    } else if (ehAbaVeic) {
      for (const vid of ids) {
        const v = infoVeiculo(vid);
        listaHtml += `<button class="inv-item${vid === sel ? ' sel' : ''}" data-item="${vid}">` +
          `<span class="inv-inome">${esc(v ? v.nome : vid)}</span>` +
          `<span class="inv-iqtd">x${garagem[vid]}</span>` +
          `<span class="inv-ipeso">${esc(v ? v.tipo : '')}</span>` +
          `</button>`;
      }
    } else {
      for (const id of ids) {
        const it = ITENS[id], n = bolsa[id];
        const eq = mochila === id ? ' <span class="inv-tag">[equipada]</span>' : '';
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
        `<div class="bp-sub">Veículo (${esc(v ? v.tipo : 'veículo')})</div>` +
        `<div class="bp-linhas"><div><span>Quantidade</span><b>x${garagem[sel]}</b></div></div>` +
        (v && v.obs ? `<p class="bp-obs">${esc(v.obs)}</p>` : '');
    } else if (sel && bolsa[sel]) {
      const it = ITENS[sel], n = bolsa[sel], ef = EFEITOS_USO[sel];
      detHtml = `<h3>${esc(it.nome)}</h3>` +
        `<div class="bp-sub">${esc(CATEGORIAS_ITENS[it.cat] || it.cat)}</div>` +
        `<div class="bp-linhas">` +
        `<div><span>Quantidade</span><b>${qtdTxt(it, n)}</b></div>` +
        `<div><span>Peso unitário</span><b>${kgTxt(it.peso)} / ${it.un}</b></div>` +
        `<div><span>Peso total</span><b>${kgTxt(it.peso * n)}</b></div>` +
        (it.grupo ? `<div><span>Tipo de ferramenta</span><b>${esc(it.grupo)}</b></div>` : '') +
        (it.cat === 'mochila' && BONUS_MOCHILA[sel] ? `<div><span>Bônus de carga</span><b>+${BONUS_MOCHILA[sel]} kg</b></div>` : '') +
        (ef ? `<div><span>Efeito ao usar</span><b>${esc(textoEfeito(ef))}</b></div>` : '') +
        `</div>`;

      detHtml += '<div class="inv-acoes">';
      if (ef) {
        detHtml += `<button class="bp-acao" data-usar="${sel}">Usar / Consumir (1)</button>`;
      }
      if (it.cat === 'mochila' && BONUS_MOCHILA[sel]) {
        const eq = mochila === sel;
        detHtml += `<button class="bp-acao" data-equipar="${sel}">${eq ? 'Desequipar mochila' : 'Equipar mochila'}</button>`;
      }
      detHtml += `<div class="inv-largar">` +
        `<button class="inv-btn-sec" data-largar1="${sel}">Largar ${it.un === 'un' ? '1' : '1 ' + it.un}</button>` +
        (n > 1 ? `<button class="inv-btn-sec perigo" data-largartudo="${sel}">Largar tudo (${qtdTxt(it, n)})</button>` : '') +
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
      `<div class="bp-corpo"><div class="bp-lista">${listaHtml}</div><div class="bp-det">${detHtml}</div></div>`;
  }

  function abrir() {
    if (aberto) return;
    if (globalThis.Acampamento && Acampamento.aberto) Acampamento.fechar();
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
    if (!(globalThis.Acampamento && Acampamento.aberto)) Viagem.pausar(false);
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
      if (b.dataset.equipar) return equiparMochila(b.dataset.equipar);
      if (b.dataset.largar1) {
        const nome = ITENS[b.dataset.largar1]?.nome || '';
        remover(b.dataset.largar1, 1);
        return aviso(`Largou 1x ${nome}.`);
      }
      if (b.dataset.largartudo) {
        const id = b.dataset.largartudo;
        const nome = ITENS[id]?.nome || '';
        remover(id, bolsa[id] || 0);
        return aviso(`Largou tudo: ${nome}.`);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto) fechar();
    });
  }

  globalThis.Inventario = {
    PESO_BASE, BONUS_MOCHILA, EFEITOS_USO,
    iniciar, abrir, fechar, alternar,
    qtd, adicionar, remover, podeAdicionar, resolverId, resolverVeiculoId, infoVeiculo, equiparMochila,
    ouvir(f) { ouvintes.push(f); },
    get pesoAtual() { return pesoAtual(); },
    get pesoMaximo() { return pesoMaximo(); },
    get sobrecarregado() { return pesoAtual() > pesoMaximo() + 1e-6; },
    get mochila() { return mochila; },
    get aberto() { return aberto; },
    get itens() { return { ...bolsa }; },
    get veiculos() { return { ...garagem }; }
  };
})();
