// Personagem: nível, experiência (XP), equipamentos vestidos com durabilidade e Perks.
// A partir do nível 10, cada nível ganho concede 1 ponto de Perk com sorteio de 3 opções.
(function () {
  'use strict';

  const SLOTS = {
    arma: 'Arma Equipada',
    roupa: 'Roupa / Armadura',
    mascara: 'Máscara de Gás',
    iluminacao: 'Fonte de Luz'
  };

  let nivel = 1;
  let xp = 0;
  let pontosPerk = 0;
  let opcoesPerk = []; // até 3 ids sorteados esperando escolha
  const perks = {};    // idPerk -> nível atual
  const equipados = { arma: null, roupa: null, mascara: null, iluminacao: 'tocha' };
  const durabilidade = {}; // idItem -> usos restantes da unidade atual
  const ouvintes = [];

  let raiz, caixa, aberto = false, aba = 'geral', msg = '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function xpParaProximo(nv) {
    return Math.round(100 + (nv - 1) * 65 + Math.pow(nv - 1, 1.45) * 18);
  }

  function durMaxItem(id) {
    if (!id) return 0;
    if (globalThis.DADOS_ARMAS && DADOS_ARMAS[id]) return DADOS_ARMAS[id].durMax;
    if (globalThis.DADOS_ROUPAS && DADOS_ROUPAS[id]) return DADOS_ROUPAS[id].durMax;
    if (globalThis.DADOS_MASCARAS && DADOS_MASCARAS[id]) return DADOS_MASCARAS[id].durMax;
    if (globalThis.DADOS_LUZ && DADOS_LUZ[id]) return DADOS_LUZ[id].durMax;
    return 0;
  }

  function durAtual(id) {
    const mx = durMaxItem(id);
    if (!mx) return 0;
    if (durabilidade[id] === undefined) durabilidade[id] = mx;
    return durabilidade[id];
  }

  function nivelPerk(id) {
    return perks[id] || 0;
  }

  function sortearOpcoesPerk() {
    const elegiveis = (globalThis.PERKS || []).filter((p) => (perks[p.id] || 0) < p.max);
    if (!elegiveis.length) { opcoesPerk = []; return; }
    // Peso por raridade: bronze mais comum, prata médio, ouro raro
    const pool = [];
    for (const p of elegiveis) {
      const peso = p.raridade === 'ouro' ? 1 : p.raridade === 'prata' ? 2 : 3;
      for (let i = 0; i < peso; i++) pool.push(p.id);
    }
    const escolhidos = [];
    let tent = 0;
    while (escolhidos.length < Math.min(3, elegiveis.length) && tent < 60) {
      tent++;
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (!escolhidos.includes(id)) escolhidos.push(id);
    }
    for (const p of elegiveis) {
      if (escolhidos.length >= 3) break;
      if (!escolhidos.includes(p.id)) escolhidos.push(p.id);
    }
    opcoesPerk = escolhidos;
  }

  function escolherPerk(id) {
    if (pontosPerk <= 0 || !opcoesPerk.includes(id)) return false;
    const def = PERKS_POR_ID[id];
    if (!def || (perks[id] || 0) >= def.max) return false;
    perks[id] = (perks[id] || 0) + 1;
    pontosPerk--;
    if (pontosPerk > 0) sortearOpcoesPerk();
    else opcoesPerk = [];
    if (globalThis.Diario) {
      Diario.registrar(`Nova habilidade aprendida: ${def.nome} (Nv. ${perks[id]})`, 'personagem');
    }
    if (id === 'maratonista' && globalThis.Viagem && Viagem.atualizarVelocidades) {
      Viagem.atualizarVelocidades();
    }
    msg = `Habilidade ativada: ${def.nome}!`;
    notificar();
    return true;
  }

  function ganharXP(qtd, motivo) {
    const q = Math.round(Number(qtd) || 0);
    if (!(q > 0) || nivel >= 100) return;
    xp += q;
    let subiu = false;
    while (nivel < 100 && xp >= xpParaProximo(nivel)) {
      xp -= xpParaProximo(nivel);
      nivel++;
      subiu = true;
      if (nivel >= 10) {
        pontosPerk++;
        if (!opcoesPerk.length) sortearOpcoesPerk();
      }
      if (globalThis.Diario) {
        Diario.registrar(`Subiu para o Nível ${nivel}${nivel >= 10 ? ' (+1 Ponto de Habilidade)' : ''}!`, 'personagem');
      }
    }
    if (subiu) atualizaBadgeRodape();
    notificar();
  }

  // Sincroniza se o jogador largou/consumiu o último item equipado
  function validarEquipados() {
    if (!globalThis.Inventario) return;
    for (const s of Object.keys(SLOTS)) {
      const id = equipados[s];
      if (id && Inventario.qtd(id) <= 0) equipados[s] = null;
    }
  }

  function slotDoItem(id) {
    const it = globalThis.ITENS && ITENS[id];
    if (!it) return null;
    if (it.cat === 'arma') return 'arma';
    if (it.cat === 'roupa') return 'roupa';
    if (it.cat === 'mascara') return 'mascara';
    if (it.cat === 'iluminacao') return 'iluminacao';
    return null;
  }

  function equipar(id) {
    const slot = slotDoItem(id);
    if (!slot || !globalThis.Inventario || Inventario.qtd(id) <= 0) return false;
    if (equipados[slot] === id) {
      equipados[slot] = null;
      msg = `Desequipou: ${ITENS[id].nome}.`;
    } else {
      equipados[slot] = id;
      durAtual(id);
      msg = `Equipou: ${ITENS[id].nome}.`;
    }
    notificar();
    return true;
  }

  function desequipar(slot) {
    if (!SLOTS[slot] || !equipados[slot]) return;
    const nome = ITENS[equipados[slot]]?.nome || '';
    equipados[slot] = null;
    msg = `Desequipou: ${nome}.`;
    notificar();
  }

  // Gasta durabilidade de um item; ao zerar, consome 1 unidade do Inventario
  function gastarDurabilidade(id, usos) {
    const mx = durMaxItem(id);
    if (!mx || !globalThis.Inventario || Inventario.qtd(id) <= 0) return false;
    const chEcon = Math.min(0.75, nivelPerk('econ_armas') * 0.25);
    if (chEcon > 0 && Math.random() < chEcon) return true;
    const atual = durAtual(id) - (usos || 1);
    if (atual > 0) {
      durabilidade[id] = atual;
      notificar();
      return true;
    }
    // Quebrou 1 unidade
    Inventario.remover(id, 1);
    if (Inventario.qtd(id) > 0) {
      durabilidade[id] = mx;
    } else {
      delete durabilidade[id];
      validarEquipados();
      if (globalThis.Diario && ITENS[id]) {
        Diario.registrar(`${ITENS[id].nome} desgastou completamente e quebrou!`, 'perigo');
      }
    }
    notificar();
    return true;
  }

  // Escolhe uma ferramenta compatível na mochila (ex.: 'Pé de Cabra', 'Serra', 'Kit de Ferramentas' ou id direto)
  function encontrarFerramenta(chave) {
    if (!globalThis.Inventario) return null;
    if (chave === 'Serra') chave = 'serra_metal';
    if (ITENS[chave] && Inventario.qtd(chave) > 0) return chave;
    const idRes = Inventario.resolverId(chave);
    if (idRes && Inventario.qtd(idRes) > 0) return idRes;
    const grupo = globalThis.ITENS_GRUPOS && ITENS_GRUPOS[chave];
    if (grupo) {
      for (const gid of grupo) if (Inventario.qtd(gid) > 0) return gid;
    }
    return null;
  }

  // Ferramentas não têm durabilidade: só precisa ter na mochila
  function usarFerramenta(chave) {
    return encontrarFerramenta(chave) || false;
  }

  // ---------------------------------------------------------------- Bônus agregados
  function protecaoRadiacao() {
    validarEquipados();
    const m = equipados.mascara && DADOS_MASCARAS[equipados.mascara] ? DADOS_MASCARAS[equipados.mascara].rad : 0;
    const r = equipados.roupa && DADOS_ROUPAS[equipados.roupa] ? DADOS_ROUPAS[equipados.roupa].rad : 0;
    const p = nivelPerk('pele_chumbo') * 0.10;
    // Combinação multiplicativa para não passar fácil de 92%
    const rest = (1 - m) * (1 - r) * (1 - p);
    return Math.min(0.92, Math.round((1 - rest) * 1000) / 1000);
  }

  function desgastarProtecaoRad(radBruta) {
    if (radBruta < 3) return;
    if (equipados.mascara && Math.random() < 0.45) gastarDurabilidade(equipados.mascara, 1);
    if (equipados.roupa && DADOS_ROUPAS[equipados.roupa]?.rad >= 0.2 && Math.random() < 0.3) {
      gastarDurabilidade(equipados.roupa, 1);
    }
  }

  function bonusCargaKg() {
    const perkKg = nivelPerk('mula_carga') * 10;
    const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
    const descansoKg = bd === 3 ? 30 : bd === 2 ? 20 : bd === 1 ? 10 : 0;
    return perkKg + descansoKg;
  }

  // comLuz: a luz só soma dentro de construções (o Procurar informa)
  function bonusBusca(comLuz = true) {
    validarEquipados();
    const luz = comLuz && equipados.iluminacao && DADOS_LUZ[equipados.iluminacao] ? DADOS_LUZ[equipados.iluminacao].bonus : 0;
    const perk = nivelPerk('saqueador') * 0.10 + (nivelPerk('sortudo') ? 0.08 : 0);
    const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
    const desc = bd * 0.10;
    const buff = globalThis.Status && Status.buffComida && Status.buffComida.bonusBusca ? Status.buffComida.bonusBusca : 0;
    const penRad = globalThis.Status ? Status.doencaRadiacao().penBusca : 0;
    return Math.max(-0.6, Math.round((luz + perk + desc + buff + penRad) * 100) / 100);
  }

  function multColetaNatureza() {
    const perk = nivelPerk('fazendeiro') * 0.20;
    const buff = globalThis.Status && Status.buffComida && Status.buffComida.bonusColeta ? Status.buffComida.bonusColeta : 0;
    return 1 + perk + buff;
  }

  function multMetabolismo() {
    return Math.max(0.5, 1 - nivelPerk('metabolismo') * 0.08);
  }

  function multEconomiaMotor() {
    return Math.max(0.5, 1 - nivelPerk('econ_motor') * 0.10);
  }

  function blindagemAtual() {
    validarEquipados();
    const id = equipados.roupa;
    if (!id || !DADOS_ROUPAS[id]) return 0;
    return Math.round(DADOS_ROUPAS[id].blindagem * (1 + nivelPerk('tatu') * 0.12));
  }

  function atualizaBadgeRodape() {
    const b = document.querySelector('#rodape [data-menu="personagem"]');
    if (!b) return;
    b.classList.toggle('tem-ponto', pontosPerk > 0);
  }

  function notificar() {
    atualizaBadgeRodape();
    for (const f of ouvintes) f();
    if (aberto) desenhar();
  }

  // ---------------------------------------------------------------- Interface
  function itensEquipaveisMochila(slot) {
    if (!globalThis.Inventario) return [];
    const todos = Inventario.itens;
    return Object.keys(todos).filter((id) => slotDoItem(id) === slot && todos[id] > 0);
  }

  function desenhar() {
    if (!caixa) return;
    validarEquipados();
    const st = Status.valores;
    const dRad = Status.doencaRadiacao();
    const xpProx = xpParaProximo(nivel);
    const pctXp = nivel >= 100 ? 100 : Math.min(100, Math.round((xp / xpProx) * 100));
    const protRadPct = Math.round(protecaoRadiacao() * 100);
    const buscaPct = Math.round(bonusBusca() * 100);

    let abasHtml =
      `<button class="inv-aba${aba === 'geral' ? ' sel' : ''}" data-aba="geral">Equipamento & Status</button>` +
      `<button class="inv-aba${aba === 'perks' ? ' sel' : ''}" data-aba="perks">Habilidades (${Object.keys(perks).length})${pontosPerk > 0 ? ` · +${pontosPerk}!` : ''}</button>`;

    let corpoHtml = '';
    if (aba === 'geral') {
      let slotsHtml = '';
      for (const [slot, titulo] of Object.entries(SLOTS)) {
        const id = equipados[slot];
        const opcoes = itensEquipaveisMochila(slot);
        let infoEq = '<span class="pers-vazio">Nenhum equipado</span>';
        if (id && ITENS[id]) {
          const dAt = durAtual(id), dMx = durMaxItem(id);
          let extra = '';
          if (slot === 'arma' && DADOS_ARMAS[id]) {
            const a = DADOS_ARMAS[id];
            extra = `Dano ${a.dano[0]}–${a.dano[1]} · Alcance ${a.alcance} · ${a.pa} PA` +
              (a.municao && ITENS[a.municao] ? ` · ${ITENS[a.municao].nome} (${Inventario.qtd(a.municao)})` : '');
          } else if (slot === 'roupa' && DADOS_ROUPAS[id]) {
            extra = `Blindagem ${blindagemAtual()} · Radiação -${Math.round(DADOS_ROUPAS[id].rad * 100)}%`;
          } else if (slot === 'mascara' && DADOS_MASCARAS[id]) {
            extra = `Filtragem de Radiação -${Math.round(DADOS_MASCARAS[id].rad * 100)}%`;
          } else if (slot === 'iluminacao' && DADOS_LUZ[id]) {
            extra = `Bônus de Busca +${Math.round(DADOS_LUZ[id].bonus * 100)}%`;
          }
          infoEq = `<div class="pers-eq-nome"><b>${esc(ITENS[id].nome)}</b> <span>(${dAt}/${dMx} usos)</span></div>` +
                   `<div class="pers-eq-sub">${esc(extra)}</div>`;
        }

        let botoesTroca = '';
        for (const oid of opcoes) {
          const ativo = oid === id;
          botoesTroca += `<button class="inv-aba${ativo ? ' sel' : ''}" data-eq="${oid}">${ativo ? '✓ ' : ''}${esc(ITENS[oid].nome)} (x${Inventario.qtd(oid)})</button>`;
        }
        if (!botoesTroca) botoesTroca = '<span class="pers-sem-op">Sem itens desta categoria na mochila.</span>';

        slotsHtml += `<div class="pers-slot">` +
          `<div class="pers-slot-top"><span>${esc(titulo)}</span>${id ? `<button class="pers-rem" data-deseq="${slot}">Retirar</button>` : ''}</div>` +
          infoEq +
          (opcoes.length ? Paginas.lista('pers:' + slot, 'pers-opcoes', botoesTroca) : `<div class="pers-opcoes">${botoesTroca}</div>`) +
          `</div>`;
      }

      const buff = Status.buffComida;
      const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
      const moch = globalThis.Inventario && Inventario.mochila ? ITENS[Inventario.mochila]?.nome : 'Nenhuma';
      const veic = globalThis.Inventario && Inventario.veiculoAtivo ? VEICULOS[Inventario.veiculoAtivo]?.nome : 'A pé';

      corpoHtml =
        `<div class="pers-grade">` +
          `<div class="pers-slots">${slotsHtml}</div>` +
          `<div class="pers-col pers-resumo">` +
            `<h4>Condição na Zona</h4>` +
            `<div class="bp-linhas">` +
              `<div><span>Radiação acumulada</span><b style="color:${st.radiacao >= 100 ? '#e07a5f' : '#e3c75e'}">${Math.round(st.radiacao)} / 500 rad</b></div>` +
              `<div><span> Quadro clínico</span><b>${esc(dRad.nome)}</b></div>` +
              `<div><span>Teto Vida / Cansaço</span><b>${dRad.tetoVida}% / ${dRad.tetoCansaco}%</b></div>` +
              `<div><span>Proteção Antirradiação</span><b>-${protRadPct}%</b></div>` +
              `<div><span>Blindagem de Combate</span><b>${blindagemAtual()} pts</b></div>` +
              `<div><span>Modificador de Busca</span><b style="color:${buscaPct < 0 ? '#e07a5f' : '#b6c49a'}">${buscaPct >= 0 ? '+' + buscaPct : buscaPct}%</b></div>` +
              `<div><span>Mochila</span><b>${esc(moch)}</b></div>` +
              `<div><span>Deslocamento</span><b>${esc(veic)}</b></div>` +
              `<div><span>Capacidade de Carga</span><b>${Inventario.pesoAtual.toFixed(1)} / ${Inventario.pesoMaximo.toFixed(1)} kg</b></div>` +
            `</div>` +
            `<h4>Efeitos Temporários</h4>` +
            `<div class="pers-efeitos">` +
              (bd > 0 ? `<div class="pers-buff">✓ Bom Descanso ${['', 'I', 'II', 'III'][bd]} ativo</div>` : '') +
              (buff ? `<div class="pers-buff">✓ ${esc(buff.nome)}: ${esc(buff.desc)}</div>` : '') +
              (dRad.nivel > 0 ? `<div class="pers-debuff">⚠ ${esc(dRad.nome)} (Busca ${Math.round(dRad.penBusca * 100)}%${dRad.danoHora ? `, -${dRad.danoHora}% Vida/h` : ''})</div>` : '') +
              (!bd && !buff && !dRad.nivel ? '<div class="pers-vazio">Nenhum efeito temporário ativo.</div>' : '') +
            `</div>` +
            (msg ? `<div class="inv-msg">${esc(msg)}</div>` : '') +
          `</div>` +
        `</div>`;
    } else {
      // Aba de Perks
      let escolhaHtml = '';
      if (pontosPerk > 0) {
        if (!opcoesPerk.length) sortearOpcoesPerk();
        escolhaHtml += `<div class="perk-sorteio">` +
          `<div class="perk-sorteio-tit">Pontos disponíveis: <b>${pontosPerk}</b> — Escolha 1 habilidade:</div>` +
          `<div class="perk-cards">`;
        for (const pid of opcoesPerk) {
          const p = PERKS_POR_ID[pid];
          const nvAt = perks[pid] || 0;
          escolhaHtml += `<button class="perk-card r-${p.raridade}" data-perk="${pid}">` +
            `<div class="perk-rar">${p.raridade.toUpperCase()} · Nv ${nvAt + 1}/${p.max}</div>` +
            `<div class="perk-nome">${esc(p.nome)}</div>` +
            `<div class="perk-desc">${esc(p.desc)}</div>` +
          `</button>`;
        }
        escolhaHtml += `</div></div>`;
      } else if (nivel < 10) {
        escolhaHtml = `<div class="perk-aviso">As habilidades (Perks) são liberadas a partir do <b>Nível 10</b> (1 ponto por nível). Leia livros, vasculhe cidades, construa e lute para ganhar XP.</div>`;
      }

      const adquiridos = Object.keys(perks).filter((id) => perks[id] > 0);
      let listaPerks = '';
      if (!adquiridos.length) {
        listaPerks = '<div class="inv-vazio">Nenhuma habilidade aprendida ainda.</div>';
      } else {
        for (const pid of adquiridos) {
          const p = PERKS_POR_ID[pid];
          listaPerks += `<div class="perk-linha r-${p.raridade}">` +
            `<div><b>${esc(p.nome)}</b> <span class="perk-nv">Nv ${perks[pid]}/${p.max}</span><div class="pers-eq-sub">${esc(p.desc)}</div></div>` +
          `</div>`;
        }
      }
      corpoHtml = `<div class="pers-perks-wrap">${escolhaHtml}<h4>Habilidades Ativas</h4>${adquiridos.length ? Paginas.lista('perks', '', listaPerks) : listaPerks}${msg ? `<div class="inv-msg">${esc(msg)}</div>` : ''}</div>`;
    }

    caixa.innerHTML =
      `<div class="inv-cab">` +
        `<div><h2>Sobrevivente · Nível ${nivel}</h2><div class="inv-moch">Zona de Exclusão · ${pontosPerk > 0 ? `${pontosPerk} habilidade(s) pronta(s)` : 'Próxima habilidade no nv. ' + Math.max(10, nivel + 1)}</div></div>` +
        `<div class="inv-peso-box">` +
          `<div class="inv-peso-txt"><span>Experiência</span><b>${xp} / ${xpProx} XP</b></div>` +
          `<div class="inv-peso-barra"><span style="width:${pctXp}%;background:#b6c49a"></span></div>` +
        `</div>` +
        `<button class="bp-fechar" data-fechar="1" title="Fechar">✕</button>` +
      `</div>` +
      `<div class="inv-abas">${abasHtml}</div>` +
      `<div class="pers-corpo">${corpoHtml}</div>`;
    Paginas.aplicar(caixa);
  }

  function abrir() {
    if (aberto) return;
    if (globalThis.fecharMenus) globalThis.fecharMenus('personagem');
    aberto = true;
    msg = '';
    if (pontosPerk > 0) aba = 'perks';
    raiz.hidden = false;
    document.body.classList.add('modal-aberto');
    Viagem.pausar(true);
    desenhar();
    const b = document.querySelector('#rodape [data-menu="personagem"]');
    if (b) b.classList.add('ativo');
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    raiz.hidden = true;
    document.body.classList.remove('modal-aberto');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
    const b = document.querySelector('#rodape [data-menu="personagem"]');
    if (b) b.classList.remove('ativo');
  }

  const alternar = () => (aberto ? fechar() : abrir());

  function iniciar() {
    raiz = document.getElementById('personagem');
    raiz.innerHTML = '<div class="modal-fundo"></div><div class="modal-painel" id="pers-painel"></div>';
    caixa = raiz.querySelector('#pers-painel');
    raiz.querySelector('.modal-fundo').addEventListener('click', fechar);
    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      msg = '';
      if (b.dataset.fechar) return fechar();
      if (b.dataset.aba) { aba = b.dataset.aba; return desenhar(); }
      if (b.dataset.eq) return equipar(b.dataset.eq);
      if (b.dataset.deseq) return desequipar(b.dataset.deseq);
      if (b.dataset.perk) return escolherPerk(b.dataset.perk);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto) fechar();
    });
    Status.ouvir(() => { if (aberto) desenhar(); });
    if (globalThis.Inventario) Inventario.ouvir(() => { validarEquipados(); if (aberto) desenhar(); });
  }

  globalThis.Personagem = {
    iniciar, abrir, fechar, alternar,
    ganharXP, equipar, desequipar, slotDoItem,
    durAtual, durMaxItem, gastarDurabilidade, encontrarFerramenta, usarFerramenta,
    nivelPerk, protecaoRadiacao, desgastarProtecaoRad,
    bonusCargaKg, bonusBusca, multColetaNatureza, multMetabolismo, multEconomiaMotor, blindagemAtual,
    ouvir(f) { ouvintes.push(f); },
    get nivel() { return nivel; },
    get xp() { return xp; },
    get pontosPerk() { return pontosPerk; },
    get equipados() { validarEquipados(); return { ...equipados }; },
    get perks() { return { ...perks }; },
    get aberto() { return aberto; },
    exportar() {
      return { nivel, xp, pontosPerk, opcoesPerk: opcoesPerk.slice(), perks: { ...perks }, equipados: { ...equipados }, durabilidade: { ...durabilidade } };
    },
    importar(d) {
      if (!d) return;
      const repor = (alvo, novo) => { for (const k in alvo) delete alvo[k]; Object.assign(alvo, novo || {}); };
      nivel = Number(d.nivel) || 1;
      xp = Number(d.xp) || 0;
      pontosPerk = Number(d.pontosPerk) || 0;
      opcoesPerk = Array.isArray(d.opcoesPerk) ? d.opcoesPerk.slice() : [];
      repor(perks, d.perks);
      for (const k in equipados) equipados[k] = d.equipados && k in d.equipados ? d.equipados[k] : null;
      repor(durabilidade, d.durabilidade);
      notificar();
    }
  };
})();
