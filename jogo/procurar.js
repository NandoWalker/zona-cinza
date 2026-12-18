// Sistema de Busca (Procurar):
//   - Em cidades/vilas/aldeias: gera Rua + prédios clicáveis fixos por semente do local
//   - Em locais de estrutura única (posto, hospital, usina, riacho...): abre direto o local
//   - Em mapa aberto: coleta de recursos do bioma atual (floresta, campo, pântano, estrada, água)
//   - Luz: dentro de construção, a luz equipada aumenta a chance de achar itens (gasta 1 uso por busca)
//   - Radiação por hora (maior em cidades grandes e Zona; +75% mais rápida dentro dos prédios)
//   - Bloqueios por ferramenta (mostra a recompensa antes de abrir)
//   - Desmontagem em etapas de veículos quebrados (0: drenar tanque, 1: desmontar, 2: serrar carcaça)
//   - Itens no chão somem após 30 dias; prédios vazios ficam esgotados (locais especiais resetam em 28 dias)
(function () {
  'use strict';

  const RAIO_LOCAL_KM = 0.48;
  const DIAS_RESET_ESPECIAL = 28;
  const DIAS_SUMIR_CHAO = 30;
  const KM_GRAU = 111.195;

  // Estado persistente por chave de local/bioma
  const estadosLocais = {}; // chave -> { areas: [...], chao: { idItem: { qtd, dia } }, ultimoResetDia }
  let raiz, caixa, aberto = false;
  let chaveAtiva = null, idxArea = 0, msg = '', msgErro = false;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const diaAtual = () => (globalThis.Tempo ? Math.floor(Tempo.minutos / 1440) + 1 : 1);
  const ehNoite = () => {
    if (!globalThis.Tempo) return false;
    const minDia = ((Math.floor(Tempo.minutos) % 1440) + 1440) % 1440;
    return minDia < 360 || minDia >= 1230; // antes das 06:00 ou após 20:30
  };

  function distKm(lat1, lon1, lat2, lon2) {
    const dy = (lat2 - lat1) * KM_GRAU;
    const dx = (lon2 - lon1) * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180) * KM_GRAU;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function localMaisProximo(pos) {
    if (!pos || !globalThis.LOCAIS) return null;
    let melhor = null, menor = RAIO_LOCAL_KM;
    for (const l of LOCAIS) {
      const d = distKm(pos.lat, pos.lon, l.lat, l.lon);
      if (d <= menor) { menor = d; melhor = l; }
    }
    return melhor;
  }

  function aviso(txt, erro) {
    msg = txt || '';
    msgErro = !!erro;
  }

  function qtdTxt(id, n) {
    const it = ITENS[id];
    if (!it) return 'x' + n;
    return it.un === 'ml' ? `${n.toLocaleString('pt-BR')} ml`
         : it.un === 'g'  ? `${n.toLocaleString('pt-BR')} g`
         : `x${n.toLocaleString('pt-BR')}`;
  }

  // ---------------------------------------------------------------- Geração determinística do local / cidade
  function criarVeiculosSeed(listaVeic, rng, prefixo) {
    const out = [];
    if (!listaVeic) return out;
    let n = 0;
    for (const v of listaVeic) {
      if (rng() < v.chance) {
        const ehDestroco = !!(globalThis.DESTROCOS && DESTROCOS[v.id]);
        const defQ = globalThis.VEICULOS_QUEBRADOS && VEICULOS_QUEBRADOS[v.id];
        const temComb = !!(defQ && defQ.tanque && rng() < (defQ.tanque.chance || 0.5));
        out.push({
          uid: `${prefixo}_v${++n}`,
          id: v.id,
          estado: ehDestroco ? 'destroco' : 'quebrado',
          temTanque: temComb,
          tanqueDrenado: !temComb
        });
        if (out.length >= 3) break;
      }
    }
    return out;
  }

  function criarBloqueioSeed(bloqueios, tabelaLoot, rng) {
    if (!bloqueios || !bloqueios.length || !tabelaLoot || !tabelaLoot.length) return null;
    for (const b of bloqueios) {
      if (rng() < b.chance) {
        // Sorteia 2 a 3 recompensas melhores da tabela para ficarem visíveis atrás do bloqueio
        const candidatos = tabelaLoot.slice().sort((a, c) => a.chance - c.chance);
        const rec = [];
        for (let i = 0; i < candidatos.length && rec.length < 3; i++) {
          if (rng() < 0.65 || i === 0) {
            const [mn, mx] = candidatos[i].qtd;
            const q = mn + Math.floor(rng() * (mx - mn + 1));
            rec.push({ item: candidatos[i].item, qtd: Math.max(1, q) });
          }
        }
        if (!rec.length) return null;
        return { ferramenta: b.ferramenta, texto: b.texto, aberto: false, recompensa: rec };
      }
    }
    return null;
  }

  // Prédios garantidos por tipo de assentamento (sorteio fixo por local):
  //   toda vila tem Loja de Materiais / Obra; 1 em 4 vilas tem Delegacia / Posto Militar;
  //   1 em 2 vilarejos tem Loja de Materiais / Obra ou Farmácia / Clínica.
  const GARANTIDOS = {
    vila: [{ tipo: ['obra_fabrica'], chance: 1 }, { tipo: ['delegacia_militar'], chance: 0.25 }],
    vilarejo: [{ tipo: ['obra_fabrica', 'farmacia_hospital'], chance: 0.5 }]
  };

  // Tipos dos prédios de uma cidade: fixos para o local (não mudam com o dia), para a planta do mapa
  // mostrar os mesmos prédios antes e depois da primeira visita.
  function tiposPredios(local, t, u) {
    const rngT = Loot.rngSemente(Loot.hash('vostok-predios:' + local.id));
    const qtdP = u?.qtdPredios || t.qtdPredios || 5;
    const pool = t.prediosPool || ['casa_intacta', 'ruinas', 'garagem_oficina'];
    const tipos = [];
    for (let i = 0; i < qtdP; i++) tipos.push(pool[(i + Math.floor(rngT() * pool.length)) % pool.length]);
    const fixos = new Set();
    for (const g of GARANTIDOS[local.tipo] || []) {
      const sorte = rngT(), qual = rngT();
      if (sorte >= g.chance) continue;
      const tipo = g.tipo[Math.floor(qual * g.tipo.length)];
      if (tipos.includes(tipo)) { fixos.add(tipo); continue; }
      // troca o tipo mais repetido (casas, em geral), sem mexer no que já foi garantido
      const cont = {};
      for (const x of tipos) if (!fixos.has(x)) cont[x] = (cont[x] || 0) + 1;
      const trocar = Object.keys(cont).sort((a, b) => cont[b] - cont[a] || (a === 'casa_intacta' ? -1 : b === 'casa_intacta' ? 1 : 0))[0];
      if (!trocar) continue;
      tipos[tipos.lastIndexOf(trocar)] = tipo;
      fixos.add(tipo);
    }
    return tipos;
  }

  // Buscas de um prédio pela área do contorno (m²).
  function buscasPorTamanho(m2) {
    return m2 < 80 ? 1 : m2 < 200 ? 2 : m2 < 600 ? 3 : m2 < 2000 ? 4 : 5;
  }

  function construirEstadoLocal(local, pos, simular) {
    if (local) {
      const chave = 'loc:' + local.id;
      const t = TIPOS_LOCAIS[local.tipo];
      const u = globalThis.LOCAIS_UNICOS && LOCAIS_UNICOS[local.id];
      const ehEspecial = !!(u?.especial || t?.especial);
      let est = estadosLocais[chave];

      if (est && simular) return { chave, est, local, tipo: t, unico: u };
      if (est) {
        limparChaoVencido(est);
        if (ehEspecial && diaAtual() - est.ultimoResetDia >= DIAS_RESET_ESPECIAL) {
          delete estadosLocais[chave];
          est = null;
          if (globalThis.Diario) Diario.registrar(`${local.nome}: recursos da Zona se renovaram.`, 'saque');
        }
      }
      if (est) return { chave, est, local, tipo: t, unico: u };

      const rng = Loot.rngSemente(Loot.hash('vostok:' + local.id + ':' + diaAtual()));
      const radBase = (u?.radiacao !== undefined ? u.radiacao : (t.radiacao || 0)) + (local.zona && !u ? 6 : 0);
      const areas = [];

      if (t.assentamento) {
        // 1. Rua da cidade
        const ruaDef = PREDIOS_CIDADE.rua;
        areas.push({
          id: 'rua',
          nome: 'Rua e Calçadas',
          icone: ruaDef.icone,
          aberto: true,
          tempoMin: ruaDef.tempoMin,
          perigo: ruaDef.perigo,
          inimigos: ruaDef.inimigos,
          loot: ruaDef.loot,
          buscasFeitas: 0,
          buscasMax: 2,
          veiculos: criarVeiculosSeed(u?.veiculos || ruaDef.veiculos, rng, 'rua'),
          bloqueio: null
        });

        // 2. Marco especial se for cidade única
        if (u && u.loot && u.loot.length) {
          areas.push({
            id: 'marco_unico',
            nome: `Setor Central — ${local.nome}`,
            icone: '☢️',
            aberto: false,
            tempoMin: 30,
            perigo: (t.perigo || 0.25) + 0.1,
            inimigos: ['bandido_armado', 'mercenario', 'mutante_zona'],
            loot: u.loot,
            buscasFeitas: 0,
            buscasMax: 3,
            veiculos: criarVeiculosSeed(u.veiculos, rng, 'marco'),
            bloqueio: criarBloqueioSeed([{ ferramenta: 'Gazua', texto: 'Depósito especial trancado', chance: 0.55 }], u.loot, rng)
          });
        }

        // 3. Prédios clicáveis da cidade
        const tipos = tiposPredios(local, t, u);
        const qtdP = tipos.length;
        const contTipo = {};
        for (let i = 0; i < qtdP; i++) {
          const pid = tipos[i];
          const pDef = PREDIOS_CIDADE[pid];
          contTipo[pid] = (contTipo[pid] || 0) + 1;
          const sufixo = qtdP > 5 ? ` #${contTipo[pid]}` : (contTipo[pid] > 1 ? ` #${contTipo[pid]}` : '');
          areas.push({
            id: `${pid}_${i}`,
            tipoPredio: pid,
            nome: pDef.nome + sufixo,
            icone: pDef.icone,
            aberto: !!pDef.aberto,
            tempoMin: pDef.tempoMin || 20,
            perigo: pDef.perigo || t.perigo || 0.18,
            inimigos: pDef.inimigos || ['rato_mutante', 'saqueador'],
            loot: pDef.loot,
            buscasFeitas: 0,
            buscasMax: 1 + (rng() < 0.55 ? 1 : 0) + (qtdP >= 11 && rng() < 0.35 ? 1 : 0),
            veiculos: criarVeiculosSeed(pDef.veiculos, rng, `p${i}`),
            bloqueio: criarBloqueioSeed(pDef.bloqueios, pDef.loot, rng)
          });
        }

        // Prédio maior = mais buscas (área do contorno na planta da cidade).
        if (globalThis.Cidade) {
          const tam = Cidade.tamanhos(local, areas);
          for (const a of areas) if (a.tipoPredio && tam.has(a)) a.buscasMax = buscasPorTamanho(tam.get(a));
        }
      } else {
        // Local de estrutura única (posto, hospital, base militar, usina, riacho, fazenda...)
        const tabLoot = Loot.tabelaDoLocal(local);
        const fonteAgua = t.grupo === 'agua';
        areas.push({
          id: 'principal',
          nome: local.nome,
          icone: t.grupo === 'agua' ? '💧' : t.grupo === 'radiacao' ? '☢️' : t.grupo === 'militar' ? '🛡️' : '🏚️',
          aberto: !!(u?.aberto ?? t.aberto),
          tempoMin: fonteAgua ? 15 : 25,
          perigo: u?.perigo ?? t.perigo ?? 0.18,
          inimigos: t.inimigos || ['cao_selvagem', 'saqueador'],
          loot: tabLoot,
          buscasFeitas: 0,
          buscasMax: fonteAgua ? 999 : (ehEspecial ? 4 : 3),
          infinito: fonteAgua,
          veiculos: criarVeiculosSeed(u?.veiculos || t.veiculos, rng, 'loc'),
          bloqueio: criarBloqueioSeed(t.bloqueios, tabLoot, rng)
        });
      }

      // Na Zona de Exclusão também se acha carne de animais mutantes (até o combate voltar)
      if (local.zona) for (const a of areas) a.loot = [...a.loot, { item: 'carne_mutante', chance: 0.25, qtd: [1, 2] }];

      est = {
        titulo: local.nome,
        subtitulo: t.nome + (local.zona ? ' · Zona de Exclusão' : ''),
        assentamento: !!t.assentamento,
        especial: ehEspecial,
        radBase,
        areas,
        chao: {},
        ultimoResetDia: diaAtual()
      };
      if (!simular) estadosLocais[chave] = est;
      return { chave, est, local, tipo: t, unico: u };
    }

    // Mapa aberto: coleta no bioma atual
    const codTerreno = (globalThis.Terreno && pos && Terreno.terrenoEm(pos.lat, pos.lon)) || 'campo';
    const bioma = BIOMAS_COLETA[codTerreno] || BIOMAS_COLETA.campo;
    const gx = pos ? Math.round(pos.lon * 40) : 0;
    const gy = pos ? Math.round(pos.lat * 40) : 0;
    const chave = `bio:${codTerreno}:${gy}:${gx}`;
    let est = estadosLocais[chave];
    if (est) {
      limparChaoVencido(est);
      if (diaAtual() - est.ultimoResetDia >= DIAS_RESET_ESPECIAL) {
        delete estadosLocais[chave];
        est = null;
      }
    }
    if (!est) {
      est = {
        titulo: bioma.nome,
        subtitulo: 'Mapa Aberto · Coleta Natural',
        assentamento: false,
        bioma: true,
        radBase: 0,
        areas: [{
          id: 'bioma',
          nome: bioma.nome,
          icone: bioma.icone,
          aberto: true,
          tempoMin: bioma.tempoMin || 20,
          perigo: bioma.perigo || 0.14,
          inimigos: bioma.inimigos || ['lobo', 'javali'],
          loot: bioma.loot,
          buscasFeitas: 0,
          buscasMax: codTerreno === 'agua' ? 999 : 3,
          infinito: codTerreno === 'agua',
          veiculos: [],
          bloqueio: null
        }],
        chao: {},
        ultimoResetDia: diaAtual()
      };
      estadosLocais[chave] = est;
    }
    return { chave, est, local: null, bioma };
  }

  function limparChaoVencido(est) {
    const hoje = diaAtual();
    for (const id in est.chao) {
      if (hoje - est.chao[id].dia >= DIAS_SUMIR_CHAO) delete est.chao[id];
    }
  }

  function adicionarAoChao(est, idItem, qtd) {
    if (!ITENS[idItem] || !(qtd > 0)) return;
    if (!est.chao[idItem]) est.chao[idItem] = { qtd: 0, dia: diaAtual() };
    est.chao[idItem].qtd += qtd;
    est.chao[idItem].dia = diaAtual();
  }

  // Usado também quando o jogador larga itens do Inventário estando num local
  function depositarNoLocalAtual(idItem, qtd) {
    if (!Viagem.posicao) return;
    const ctx = contextoAtual();
    if (ctx && ctx.est) adicionarAoChao(ctx.est, idItem, qtd);
  }

  // Chão do lugar onde o personagem está: o acampamento usa estes itens para fabricar no local.
  function chaoAqui() {
    if (!globalThis.Viagem || !Viagem.posicao) return {};
    const ctx = contextoAtual();
    return (ctx && ctx.est && ctx.est.chao) || {};
  }
  function qtdNoChao(idItem) {
    const r = chaoAqui()[idItem];
    return r ? r.qtd : 0;
  }
  function tirarDoChao(idItem, n) {
    const chao = chaoAqui(), r = chao[idItem];
    if (!r || !(n > 0)) return 0;
    const t = Math.min(n, r.qtd);
    r.qtd -= t;
    if (r.qtd <= 0) delete chao[idItem];
    return t;
  }

  // Prédios de uma cidade para desenhar no mapa (sem criar o estado do local se ainda não foi visitado).
  function planta(local) {
    const est = (estadosLocais['loc:' + local.id]) || construirEstadoLocal(local, null, true).est;
    return est.areas.map((a) => ({
      id: a.id, tipo: a.tipoPredio || (a.id === 'marco_unico' ? 'marco' : a.id), nome: a.nome, icone: a.icone,
      esgotado: !a.infinito && a.buscasFeitas >= a.buscasMax,
      bloqueado: !!(a.bloqueio && !a.bloqueio.aberto)
    }));
  }

  // Nome do prédio (ou rua) onde o personagem está, para o aviso de chegada.
  function rotuloAqui(pos) {
    const loc = localMaisProximo(pos);
    if (!loc) return null;
    const t = TIPOS_LOCAIS[loc.tipo];
    if (!t || !t.assentamento || !globalThis.Cidade) return loc.nome;
    const areas = planta(loc);
    const i = Cidade.areaEm(loc, areas, pos);
    return areas[i] ? `${areas[i].nome} · ${loc.nome}` : loc.nome;
  }

  function contextoAtual() {
    const pos = Viagem.posicao;
    const loc = localMaisProximo(pos);
    return construirEstadoLocal(loc, pos);
  }

  function radiacaoHoraArea(est, area) {
    const base = est.radBase || 0;
    if (base <= 0) return 0;
    return area.aberto ? base : Math.round(base * 1.25);
  }

  // Dentro de construção (prédio, posto, base...): a luz equipada aumenta a chance de achar itens.
  // Rua, mapa aberto e locais a céu aberto não contam.
  function ehConstrucao(est, area) {
    return !est.bioma && area.id !== 'rua' && !area.aberto;
  }

  // Verifica se o jogador possui a ferramenta ou consumível exigido por um bloqueio
  function checarRequisitoBloqueio(ferr) {
    if (ferr === 'Gazua') return { ok: Inventario.qtd('gazua') >= 1, tipo: 'consumivel', id: 'gazua', qtd: 1, rotulo: 'Gazua x1' };
    if (ferr === 'Herbicida') return { ok: Inventario.qtd('herbicida') >= 1, tipo: 'consumivel', id: 'herbicida', qtd: 1, rotulo: 'Herbicida x1' };
    if (ferr === 'Explosivo Plástico') {
      if (Inventario.qtd('explosivo_plastico') >= 1) return { ok: true, tipo: 'consumivel', id: 'explosivo_plastico', qtd: 1, rotulo: 'Explosivo Plástico x1' };
      return { ok: Inventario.qtd('granada_polvora') >= 2, tipo: 'consumivel', id: 'granada_polvora', qtd: 2, rotulo: 'Explosivo Plástico x1 (ou Granada x2)' };
    }
    if (ferr === 'Fogo') {
      if (Inventario.qtd('molotov') >= 1) return { ok: true, tipo: 'consumivel', id: 'molotov', qtd: 1, rotulo: 'Tocha/Fósforos ou Molotov' };
      const temTocha = Inventario.qtd('tocha') >= 1 && Inventario.qtd('fosforos') >= 1;
      return { ok: temTocha, tipo: 'fogo_tocha', rotulo: 'Tocha + Fósforos x1' };
    }
    const idFerr = Personagem.encontrarFerramenta(ferr);
    return { ok: !!idFerr, tipo: 'ferramenta', chave: ferr, id: idFerr, rotulo: ferr };
  }

  // ---------------------------------------------------------------- Ações de Busca, Bloqueio e Desmontagem
  function executarVasculhar() {
    const { est } = contextoAtual();
    const area = est.areas[idxArea] || est.areas[0];
    if (!area) return;
    if (!Status.podeAgir()) return aviso('Sem energia ou vida suficiente para vasculhar. Descanse ou alimente-se.', true);
    if (!area.infinito && area.buscasFeitas >= area.buscasMax) return aviso('Este local já foi completamente vasculhado.', true);

    const dentro = ehConstrucao(est, area);
    const luzId = Personagem.equipados.iluminacao;

    const min = area.tempoMin || 20;
    const horas = min / 60;
    Tempo.avancar(min);
    Status.gastar('vasculhar', horas);
    const radGanho = Status.adicionarRadiacao(radiacaoHoraArea(est, area) * horas);

    if (luzId && dentro) {
      Personagem.gastarDurabilidade(luzId, 1);
    }

    area.buscasFeitas++;

    const multChance = Math.max(0.25, 1 + Personagem.bonusBusca(dentro));
    let multQtd = est.bioma ? Personagem.multColetaNatureza() : 1;
    // Vara de pesca melhora captura de peixe em rios/lagos
    const tabelaAjustada = area.loot.map((l) => {
      if (l.item === 'peixe_fresco' && Inventario.qtd('vara_pesca') > 0) {
        return { ...l, chance: Math.min(0.95, l.chance + 0.35) };
      }
      if (l.item === 'tronco' && !Personagem.encontrarFerramenta('Machado')) {
        return { ...l, chance: l.chance * 0.25 };
      }
      return l;
    });

    const achados = Loot.sortear(tabelaAjustada, { multChance, multQtd });
    for (const a of achados) adicionarAoChao(est, a.item, a.qtd);

    const xpGanho = 12 + achados.length * 6 + (est.radBase >= 10 ? 12 : 0);
    Personagem.ganharXP(xpGanho, 'vasculhar');

    if (achados.length) {
      const resumo = achados.slice(0, 4).map((a) => `${ITENS[a.item].nome} (${qtdTxt(a.item, a.qtd)})`).join(', ');
      aviso(`Encontrou: ${resumo}${achados.length > 4 ? ` e +${achados.length - 4}` : ''}${radGanho > 0.5 ? ` · +${radGanho.toFixed(1)} rad` : ''}.`, false);
      if (globalThis.Diario) Diario.registrar(`Vasculhou ${area.nome} (${est.titulo}): ${achados.length} tipo(s) de item.`, 'saque');
    } else {
      aviso(`Vasculhou por ${min} min, mas nada aproveitável apareceu${radGanho > 0.5 ? ` (+${radGanho.toFixed(1)} rad)` : ''}.`, true);
    }
    desenhar();
  }

  function executarDesbloquear() {
    const { est } = contextoAtual();
    const area = est.areas[idxArea] || est.areas[0];
    if (!area || !area.bloqueio || area.bloqueio.aberto) return;
    if (!Status.podeAgir()) return aviso('Sem energia suficiente para forçar passagem.', true);
    const req = checarRequisitoBloqueio(area.bloqueio.ferramenta);
    if (!req.ok) return aviso(`Falta ${req.rotulo} para abrir este bloqueio.`, true);

    if (req.tipo === 'consumivel') Inventario.remover(req.id, req.qtd);
    else if (req.tipo === 'fogo_tocha') {
      Inventario.remover('fosforos', 1);
      Personagem.gastarDurabilidade('tocha', 1);
    } else {
      Personagem.usarFerramenta(req.chave, 2);
    }

    Tempo.avancar(15);
    Status.gastar('trabalhar', 0.25);
    Status.adicionarRadiacao(radiacaoHoraArea(est, area) * 0.25);

    area.bloqueio.aberto = true;
    for (const r of area.bloqueio.recompensa) adicionarAoChao(est, r.item, r.qtd);
    Personagem.ganharXP(35, 'arrombamento');
    if (globalThis.Diario) Diario.registrar(`Desbloqueou "${area.bloqueio.texto}" em ${area.nome}.`, 'saque');
    aviso('Bloqueio removido! Os itens foram liberados para coleta.', false);
    desenhar();
  }

  // Desmontagem em etapas (0: drenar, 1: desmontar, 2: serrar carcaça)
  function drenarVeiculo(uid) {
    const { est } = contextoAtual();
    const area = est.areas[idxArea] || est.areas[0];
    const v = area?.veiculos?.find((x) => x.uid === uid);
    if (!v || v.tanqueDrenado) return;
    const def = VEICULOS_QUEBRADOS[v.id];
    if (!def || !def.tanque) return;
    if (!Status.podeAgir()) return aviso('Cansaço em 0%: descanse antes.', true);

    Tempo.avancar(10);
    Status.gastar('trabalhar', 10 / 60);
    Status.adicionarRadiacao(radiacaoHoraArea(est, area) * (10 / 60));
    v.tanqueDrenado = true;

    const qtd = def.tanque.min + Math.floor(Math.random() * (def.tanque.max - def.tanque.min + 1));
    adicionarAoChao(est, def.tanque.item, qtd);
    Personagem.ganharXP(15, 'drenar');
    aviso(`Drenou ${qtdTxt(def.tanque.item, qtd)} de ${ITENS[def.tanque.item].nome} do tanque!`, false);
    desenhar();
  }

  function desmontarVeiculo(uid) {
    const { est } = contextoAtual();
    const area = est.areas[idxArea] || est.areas[0];
    const v = area?.veiculos?.find((x) => x.uid === uid);
    if (!v) return;
    if (!Status.podeAgir()) return aviso('Sem energia suficiente para desmontar.', true);

    if (v.estado === 'quebrado') {
      const def = VEICULOS_QUEBRADOS[v.id];
      if (!def || !def.desmontar) return;
      const faltam = def.desmontar.ferramentas.filter((f) => !Personagem.encontrarFerramenta(f));
      if (faltam.length) return aviso(`Exige ferramenta: ${faltam.join(' + ')}.`, true);

      for (const f of def.desmontar.ferramentas) Personagem.usarFerramenta(f, 2);
      Tempo.avancar(35);
      Status.gastar('trabalhar', 35 / 60);
      Status.adicionarRadiacao(radiacaoHoraArea(est, area) * (35 / 60));

      let achou = 0;
      for (const s of def.desmontar.sai) {
        if (s.chance !== undefined && Math.random() > s.chance) continue;
        const q = s.min + Math.floor(Math.random() * (s.max - s.min + 1));
        if (q > 0) { adicionarAoChao(est, s.item, q); achou++; }
      }
      v.id = def.desmontar.resto;
      v.estado = 'carcaca';
      v.tanqueDrenado = true;
      Personagem.ganharXP(40, 'desmontar');
      if (globalThis.Diario) Diario.registrar(`Desmontou ${def.nome} em ${est.titulo}.`, 'saque');
      aviso(`Veículo desmontado (${achou} tipos de peças extraídas). Sobrou a carcaça.`, false);
      return desenhar();
    }

    if (v.estado === 'carcaca') {
      const defC = CARCACAS[v.id];
      if (!defC || !defC.cortar) return;
      const faltam = defC.cortar.ferramentas.filter((f) => !Personagem.encontrarFerramenta(f));
      if (faltam.length) return aviso(`Exige ferramenta: ${faltam.join(' + ')}.`, true);

      for (const f of defC.cortar.ferramentas) Personagem.usarFerramenta(f, 3);
      Tempo.avancar(45);
      Status.gastar('trabalhar', 45 / 60);
      Status.adicionarRadiacao(radiacaoHoraArea(est, area) * (45 / 60));

      for (const s of defC.cortar.sai) {
        const q = s.min + Math.floor(Math.random() * (s.max - s.min + 1));
        if (q > 0) adicionarAoChao(est, s.item, q);
      }
      area.veiculos = area.veiculos.filter((x) => x.uid !== uid);
      Personagem.ganharXP(45, 'serrar');
      aviso(`${defC.nome} serrada em Sucata de Metal e Alumínio!`, false);
      return desenhar();
    }
  }

  // Desmonta no local uma peça que está no chão (motor, bateria...): os materiais ficam no chão
  function desmontarDoChao(idItem) {
    const { est } = contextoAtual();
    const area = est.areas[idxArea] || est.areas[0];
    const r = Inventario.desmontarPeca(idItem, true);
    if (r.erro) { aviso(r.erro, true); return desenhar(); }
    Status.adicionarRadiacao(radiacaoHoraArea(est, area) * (DESMONTAR_PECAS[idItem].tempo / 60));
    aviso(r.texto, false);
    desenhar();
  }

  function pegarDoChao(idItem, tudo) {
    const { est } = contextoAtual();
    const reg = est.chao[idItem];
    if (!reg || reg.qtd <= 0) return;
    const pedir = tudo ? reg.qtd : (ITENS[idItem].un === 'ml' ? Math.min(reg.qtd, 500) : ITENS[idItem].un === 'g' ? Math.min(reg.qtd, 100) : 1);
    const pegou = Inventario.adicionar(idItem, pedir);
    if (pegou <= 0) {
      return aviso('Limite de peso atingido! Equipe mochila/veículo ou largue itens pesados.', true);
    }
    reg.qtd -= pegou;
    if (reg.qtd <= 0) delete est.chao[idItem];
    aviso(`Pegou ${ITENS[idItem].nome} (${qtdTxt(idItem, pegou)}).`, false);
    desenhar();
  }

  function pegarTudoChao() {
    const { est } = contextoAtual();
    const ids = Object.keys(est.chao).sort((a, b) => ITENS[a].peso - ITENS[b].peso);
    let totalPegos = 0, sobrou = 0;
    for (const id of ids) {
      const q = est.chao[id].qtd;
      const p = Inventario.adicionar(id, q);
      if (p > 0) {
        totalPegos++;
        est.chao[id].qtd -= p;
        if (est.chao[id].qtd <= 0) delete est.chao[id];
      }
      if (est.chao[id]) sobrou++;
    }
    if (!totalPegos && sobrou) aviso('Mochila sem capacidade de peso livre para carregar mais itens.', true);
    else if (sobrou) aviso(`Recolheu o que coube (${sobrou} tipo(s) ficaram no chão por peso).`, false);
    else if (totalPegos) aviso('Todos os itens encontrados foram guardados na mochila!', false);
    desenhar();
  }

  // ---------------------------------------------------------------- Desenho da Tela
  function desenhar() {
    if (!caixa) return;
    const ctx = contextoAtual();
    const { chave, est } = ctx;
    if (chave !== chaveAtiva) {
      chaveAtiva = chave;
      idxArea = 0;
    }
    const porPosicao = est.assentamento && ctx.local && globalThis.Cidade;
    if (porPosicao) idxArea = Cidade.areaEm(ctx.local, est.areas, Viagem.posicao);
    if (idxArea >= est.areas.length) idxArea = 0;
    const area = est.areas[idxArea];

    const radH = radiacaoHoraArea(est, area);
    const protPct = Math.round(Personagem.protecaoRadiacao() * 100);
    const radLiqH = Math.round(radH * (1 - Personagem.protecaoRadiacao()) * 10) / 10;
    const dentro = ehConstrucao(est, area);
    const luzId = Personagem.equipados.iluminacao;
    const bonusPct = Math.round(Personagem.bonusBusca(dentro) * 100);
    const esgotado = !area.infinito && area.buscasFeitas >= area.buscasMax;

    // Escolha de prédio só quando há mais de um e a cidade não tem planta (na planta, anda-se até o prédio)
    let listaAreas = '';
    if (!porPosicao && est.areas.length > 1) {
      for (let i = 0; i < est.areas.length; i++) {
        const a = est.areas[i];
        const fim = !a.infinito && a.buscasFeitas >= a.buscasMax;
        listaAreas += `<button class="inv-aba${i === idxArea ? ' sel' : ''}${fim ? ' vazia' : ''}" data-area="${i}">${a.icone} ${esc(a.nome)}</button>`;
      }
      listaAreas = `<div class="proc-areas">${listaAreas}</div>`;
    }

    // Dentro de construção sem luz equipada: atalho para equipar uma luz da mochila (aumenta a chance)
    let alertaLuz = '';
    if (dentro && !luzId) {
      const luzesMochila = Object.keys(DADOS_LUZ).filter((id) => Inventario.qtd(id) > 0);
      const btnsLuz = luzesMochila.map((id) =>
        `<button class="inv-aba" data-eqluz="${id}">Equipar ${esc(ITENS[id].nome)} (+${Math.round(DADOS_LUZ[id].bonus * 100)}%)</button>`
      ).join('');
      alertaLuz = `<div class="proc-alerta escuro">` +
        `<b>Sem luz.</b> Dentro de construção, uma luz equipada aumenta a chance de achar itens.` +
        (btnsLuz ? `<div class="proc-luz-btns">${btnsLuz}</div>` : '<div class="bp-sub">Crie uma Tocha na Bancada de Trabalho.</div>') +
      `</div>`;
    }

    // Bloqueio por ferramenta
    let bloqHtml = '';
    if (area.bloqueio && !area.bloqueio.aberto) {
      const req = checarRequisitoBloqueio(area.bloqueio.ferramenta);
      const recTxt = area.bloqueio.recompensa.map((r) => `${ITENS[r.item].nome} (${qtdTxt(r.item, r.qtd)})`).join(' · ');
      bloqHtml = `<div class="proc-bloq">` +
        `<div class="proc-bloq-top"><span>🔒 ${esc(area.bloqueio.texto)}</span><b>Requer: ${esc(req.rotulo)}</b></div>` +
        `<div class="proc-bloq-rec">Visível atrás do bloqueio: <b>${esc(recTxt)}</b></div>` +
        `<button class="inv-btn-sec" data-desbloq="1"${req.ok ? '' : ' disabled'}>${req.ok ? `Usar ${esc(area.bloqueio.ferramenta)} e Abrir (15 min)` : `Falta ${esc(area.bloqueio.ferramenta)}`}</button>` +
      `</div>`;
    }

    // Itens no chão (encontrados ou largados no local)
    const idsChao = Object.keys(est.chao);
    let chaoHtml = `<div class="proc-secao-top"><h4>Itens no Local (${idsChao.length})</h4>` +
      (idsChao.length ? `<button class="inv-aba sel" data-pegartudo="1">Pegar Tudo que Couber</button>` : '') + `</div>`;
    if (!idsChao.length) chaoHtml += `<div class="inv-vazio">Nenhum item no local.</div>`;
    else {
      let itensChao = '';
      for (const id of idsChao) {
        const it = ITENS[id], q = est.chao[id].qtd;
        itensChao += `<div class="proc-chao-item">` +
          `<div><b>${esc(it.nome)}</b> <span class="inv-iqtd">${qtdTxt(id, q)}</span> <span class="bp-sub">(${(it.peso * q).toFixed(2)} kg)</span></div>` +
          `<div class="proc-chao-btns">` +
            `<button class="inv-aba" data-pegar1="${id}">Pegar</button>` +
            (q > 1 ? `<button class="inv-aba" data-pegartodoid="${id}">Tudo</button>` : '') +
            (Inventario.COFRES[id] ? `<button class="inv-aba" data-cofrechao="${id}" title="${esc(`Exige: ${Inventario.COFRES[id].reqTxt} · ${Inventario.COFRES[id].min} min`)}">Arrombar</button>` : '') +
            (Inventario.LEITURA[id] ? `<button class="inv-aba" data-lerchao="${id}" title="+${Inventario.LEITURA[id].xp} XP · ${Inventario.LEITURA[id].min} min">Ler</button>` : '') +
            (DESMONTAR_PECAS[id] ? `<button class="inv-aba" data-desmontarpeca="${id}" title="${esc(`${DESMONTAR_PECAS[id].ferramentas.join(' + ')} · ${DESMONTAR_PECAS[id].tempo} min · Sai: ${Inventario.textoDesmontar(DESMONTAR_PECAS[id])}`)}">${DESMONTAR_PECAS[id].acao}</button>` : '') +
          `</div>` +
        `</div>`;
      }
      chaoHtml += Paginas.lista(`chao:${chave}`, 'proc-chao-lista', itensChao);
    }

    // Veículos quebrados / carcaças / destroços presentes nesta área
    let veicHtml = '';
    if (area.veiculos && area.veiculos.length) {
      veicHtml += `<h4>Veículos Abandonados (${area.veiculos.length})</h4>`;
      for (const v of area.veiculos) {
        const info = Inventario.infoVeiculo(v.id);
        let acoesV = '';
        if (v.estado === 'quebrado') {
          const defQ = VEICULOS_QUEBRADOS[v.id];
          if (defQ.tanque && !v.tanqueDrenado) {
            acoesV += `<button class="inv-aba" data-drenar="${v.uid}">0. Drenar Tanque (10 min)</button>`;
          }
          acoesV += `<button class="inv-aba" data-desmontar="${v.uid}">1. Desmontar (${esc(defQ.desmontar.ferramentas.join(' + '))})</button>`;
        } else if (v.estado === 'carcaca') {
          acoesV += `<button class="inv-aba" data-desmontar="${v.uid}">2. Serrar Carcaça (Serra + Pé de Cabra + Kit)</button>`;
        }
        veicHtml += `<div class="proc-veic-card">` +
          `<div><b>🚗 ${esc(info ? info.nome : v.id)}</b>` +
            `<div class="bp-sub">${v.estado === 'destroco' ? 'Destroço pesado: não dá para desmontar' : v.estado === 'carcaca' ? 'Carcaça pronta para serrar em sucata' : (v.tanqueDrenado ? 'Tanque seco · pronto para desmontar' : 'Ainda há combustível no tanque!')}</div>` +
          `</div>` +
          `<div class="proc-veic-btns">${acoesV}</div>` +
        `</div>`;
      }
    }

    // Prévia do que pode sair neste prédio/local (Seção 8: o prédio mostra o que pode sair)
    let previaHtml = '<h4>O que pode haver aqui</h4>';
    const ordenado = area.loot.slice().sort((a, b) => b.chance - a.chance);
    for (const l of ordenado) {
      const it = ITENS[l.item];
      if (!it) continue;
      const chEf = Math.min(98, Math.max(1, Math.round(l.chance * Math.max(0.25, 1 + Personagem.bonusBusca(dentro)) * 100)));
      const cor = chEf >= 55 ? 'alta' : chEf >= 25 ? 'media' : 'rara';
      previaHtml += `<span class="proc-chip ${cor}" title="Chance estimada: ${chEf}%">${esc(it.nome)} <em>${chEf}%</em></span>`;
    }

    const podeVasculhar = !esgotado && Status.podeAgir();
    const luzTxt = !dentro ? 'Ao ar livre: a luz não muda a chance'
      : luzId && ITENS[luzId] ? `${ITENS[luzId].nome} (+${Math.round(DADOS_LUZ[luzId].bonus * 100)}%, ${Personagem.durAtual(luzId)} usos)`
      : 'Sem luz equipada (0%)';

    const detHtml =
      listaAreas +
      `<h3>${area.icone} ${esc(area.nome)}</h3>` +
      `<div class="bp-sub">${area.aberto ? (ehNoite() ? 'Céu aberto · Noite' : 'Céu aberto · Dia') : 'Ambiente interno fechado'} · Tempo por busca: ${area.tempoMin} min</div>` +
      `<div class="bp-linhas">` +
        `<div><span>Iluminação ativa</span><b>${esc(luzTxt)}</b></div>` +
        `<div><span>Eficiência de Busca</span><b style="color:${bonusPct < 0 ? '#e07a5f' : '#b6c49a'}">${bonusPct >= 0 ? '+' + bonusPct : bonusPct}%</b></div>` +
        `<div><span>Radiação do local</span><b style="color:${radLiqH > 0 ? '#e3c75e' : '#9e9478'}">${radH > 0 ? `${radLiqH}/h líquida (bruta ${radH}/h · prot. -${protPct}%)` : '0 rad/h (seguro)'}</b></div>` +
      `</div>` +
      alertaLuz +
      `<button class="bp-acao" data-vasculhar="1"${podeVasculhar ? '' : ' disabled'}>` +
        `${esgotado ? 'Local Esgotado' : `Vasculhar ${area.nome} (${area.tempoMin} min)`}` +
      `</button>` +
      (msg ? `<div class="${msgErro ? 'bp-falta' : 'bp-ok'}">${esc(msg)}</div>` : '') +
      bloqHtml +
      (porPosicao ? `<div class="proc-dica">Para procurar em outro prédio, ande até ele no mapa (dê zoom na cidade para ver as ruas e os prédios).</div>` : '');

    const pAt = Inventario.pesoAtual.toFixed(1), pMx = Inventario.pesoMaximo.toFixed(1);
    const pctPeso = Math.min(100, Math.round((Inventario.pesoAtual / Inventario.pesoMaximo) * 100));

    caixa.innerHTML =
      `<div class="inv-cab">` +
        `<div><h2>${esc(est.titulo)}</h2><div class="inv-moch">${esc(est.subtitulo)}${est.especial ? ' · Zona Especial (renova a cada 28 dias)' : ''}</div></div>` +
        `<div class="inv-peso-box${Inventario.sobrecarregado ? ' excesso' : ''}">` +
          `<div class="inv-peso-txt"><span>Mochila</span><b>${pAt} / ${pMx} kg</b></div>` +
          `<div class="inv-peso-barra"><span style="width:${pctPeso}%"></span></div>` +
        `</div>` +
        `<button class="bp-fechar" data-fechar="1" title="Fechar">✕</button>` +
      `</div>` +
      `<div class="proc-3col">` +
        `<div class="proc-col bp-det">${detHtml}</div>` +
        `<div class="proc-col proc-col-chao">${chaoHtml}</div>` +
        `<div class="proc-col proc-col-prev">${Paginas.lista(`prev:${chave}:${idxArea}`, 'proc-previa', veicHtml + previaHtml)}</div>` +
      `</div>`;
    Paginas.aplicar(caixa);
  }

  function abrir() {
    if (aberto) return;
    if (globalThis.fecharMenus) globalThis.fecharMenus('procurar');
    aberto = true;
    aviso('');
    raiz.hidden = false;
    document.body.classList.add('modal-aberto');
    Viagem.pausar(true);
    desenhar();
    const b = document.querySelector('#rodape [data-menu="procurar"]');
    if (b) b.classList.add('ativo');
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    raiz.hidden = true;
    document.body.classList.remove('modal-aberto');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
    const b = document.querySelector('#rodape [data-menu="procurar"]');
    if (b) b.classList.remove('ativo');
    if (globalThis.Cidade) Cidade.redesenhar();
  }

  const alternar = () => (aberto ? fechar() : abrir());

  function iniciar() {
    raiz = document.getElementById('procurar');
    raiz.innerHTML = '<div class="modal-fundo"></div><div class="modal-painel" id="proc-painel"></div>';
    caixa = raiz.querySelector('#proc-painel');
    raiz.querySelector('.modal-fundo').addEventListener('click', fechar);

    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.fechar) return fechar();
      aviso('');
      const d = b.dataset;
      if (d.area !== undefined) idxArea = +d.area;
      else if (d.vasculhar) executarVasculhar();
      else if (d.eqluz) Personagem.equipar(d.eqluz);
      else if (d.desbloq) executarDesbloquear();
      else if (d.drenar) drenarVeiculo(d.drenar);
      else if (d.desmontar) desmontarVeiculo(d.desmontar);
      else if (d.pegar1) pegarDoChao(d.pegar1, false);
      else if (d.pegartodoid) pegarDoChao(d.pegartodoid, true);
      else if (d.pegartudo) pegarTudoChao();
      else if (d.desmontarpeca) desmontarDoChao(d.desmontarpeca);
      else if (d.cofrechao || d.lerchao) {
        const r = d.cofrechao ? Inventario.arrombarCofre(d.cofrechao) : Inventario.lerLeitura(d.lerchao);
        aviso(r.erro || r.texto, !!r.erro);
      }
      else return;
      // Redesenha sempre: as ações que param no meio (falta ferramenta, sem energia, mochila cheia)
      // também mostram a mensagem.
      if (aberto) desenhar();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto) fechar();
    });
  }

  globalThis.Procurar = {
    iniciar, abrir, fechar, alternar, depositarNoLocalAtual, localMaisProximo, planta, rotuloAqui,
    chaoAqui, qtdNoChao, tirarDoChao,
    get aberto() { return aberto; },
    exportar() { return { estadosLocais: { ...estadosLocais } }; },
    importar(d) {
      if (!d || !d.estadosLocais) return;
      for (const k in estadosLocais) delete estadosLocais[k];
      Object.assign(estadosLocais, d.estadosLocais);
    }
  };
})();
