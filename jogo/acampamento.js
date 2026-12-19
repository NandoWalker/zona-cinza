// Tela do acampamento: o acampamento vai junto com o personagem e abre em qualquer lugar.
// Cena 2D fixa com as estações (BANCADAS) desenhadas conforme o nível (ArteAcampamento).
// Ligado ao Inventario (inventario.js), Tempo (tempo.js) e Status (status.js):
//   - Criar receitas (consome materiais/Fogo/Eletricidade, exige ferramentas sem gastá-las)
//   - Fabricar no local: as receitas usam a mochila + os itens no chão do lugar onde o personagem está
//     (gasta primeiro o que está no chão). Se o item criado não couber na mochila, fica no chão do local.
//   - Camp por veículo: as estações e o nível de cada uma vêm do veículo em uso (CAMP_VEICULO em
//     dados/veiculos.js); a pé só Fogueira e Descanso. Não há construir/melhorar estação.
//   - "À mão": receitas simples feitas sem estação, em qualquer camp.
//   - Criar gasta status como "trabalhar" e não deixa criar sem energia (Vida 0 ou Cansaço 0).
//   - Queimar combustível na Fogueira (gera Fogo), Gerador (gera Eletricidade) e Dormir no Descanso
//
//   Acampamento.abrir() / fechar() / alternar()
//   Acampamento.niveis   -> nível atual de cada estação (do veículo do camp)
//   Acampamento.recursos -> { fogo, eletricidade }
(function () {
  'use strict';

  // Lugar de cada estação no palco de 1920 x 1100 (x do meio, y do chão).
  const LUGAR = {
    gerador: [255, 395], bancada: [655, 390], descanso: [1410, 390], estufa: [1758, 390],
    fundicao: [430, 690], fogueira: [960, 690], cozinha: [1545, 700],
    curtume: [545, 1000], quimica: [960, 1000], alambique: [1375, 1000]
  };
  const ESCALA = 0.95;
  // Fundo do acampamento conforme o lugar onde você acampa (imagens do usuário em acampamento/fundo).
  // Ordem: cidade, Zona, beira d'água, estrada, pântano, floresta, campo.
  const FUNDO_PASTA = 'acampamento/fundo/';
  const TIPOS_CIDADE = new Set(['cidade', 'cidade_fantasma']);
  const RAIO_CIDADE_KM = 0.5, RAIO_AGUA_KM = 0.3;
  function distKmCamp(a, b, c, d) {
    const R = 6371, rad = Math.PI / 180, dLa = (c - a) * rad, dLo = (d - b) * rad;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function lugarDoCamp() {
    const p = globalThis.Viagem && Viagem.posicao;
    if (!p) return 'floresta';
    let perto = null, dPerto = Infinity;
    for (const l of (globalThis.LOCAIS || [])) {
      const d = distKmCamp(p.lat, p.lon, l.lat, l.lon);
      if (d < dPerto) { dPerto = d; perto = l; }
      if (TIPOS_CIDADE.has(l.tipo) && d <= RAIO_CIDADE_KM) return 'cidade';
    }
    if (perto && (perto.zona || perto.tipo === 'floresta_vermelha')) return 'zona';
    const T = globalThis.Terreno;
    if (!T || !T.terrenoEm) return 'floresta';
    if (T.aguaPerto && T.aguaPerto(p.lat, p.lon, RAIO_AGUA_KM)) return 'rio';
    const t = T.terrenoEm(p.lat, p.lon);
    if (t === 'agua') return 'rio';
    if (t === 'estrada' || t === 'pantano' || t === 'floresta') return t;
    return 'campo';
  }
  let lugarCamp = 'floresta';

  // onde fica o veículo em uso (ou você a pé): fundo do camp, entre a Bancada e o Local de Descanso
  const LUGAR_VEICULO = [1032, 386];
  let chaveFig = '';

  // Rendimento de Fogo por combustível na Fogueira (conforme bancadas.js)
  const COMBUSTIVEIS_FOGO = [
    { id: 'papel', nome: 'Papel', fogo: 1 },
    { id: 'graveto', nome: 'Graveto', fogo: 1 },
    { id: 'tronco', nome: 'Tronco', fogo: 4 },
    { id: 'lenha', nome: 'Lenha', fogo: 5 },
    { id: 'carvao', nome: 'Carvão', fogo: 10 }
  ];

  // Rendimento em lote explícito na descrição da receita em bancadas.js
  const RENDIMENTO_RECEITA = {
    'Pomada Curativa': 3,
    'Ferro': 5,
    'Purificação Química de Água': 5,
    'Pólvora': 10,
    'Fósforos': 10,
    'Álcool': 250,
    'Álcool em Lote': 1000,
    'Cápsulas Químicas / Espoletas': 5,
    'Sucata Fundida': 3,
    'Chumbo': 250,
    'Alumínio': 2,
    'Vinho Caseiro': 10,
    'Uísque': 8,
    'Aqua Vitae': 5,
    'Batata': 16,
    'Trigo': 14,
    'Milho': 14,
    'Maçã e Morango': 12,
    'Legumes / Repolho': 12,
    'Tabaco': 12
  };

  // Ferramentas e utensílios que, quando aparecem sem "xN", são apenas exigidos (não consumidos)
  const FERRAMENTAS_NOMES = new Set([
    'Faca', 'Machado', 'Pá', 'Pé de Cabra', 'Kit de Ferramentas', 'Ferramentas',
    'Serra', 'Serra de Metal', 'Agulha', 'Soldador', 'Bigorna', 'Fole', 'Panela', 'Lata'
  ]);

  // Nível de cada estação = o que o veículo do camp leva (0 = não tem)
  const niveis = {};
  const COM_NIVEL = new Set(['fogueira', 'descanso', 'gerador']);
  let veicCamp = null; // tipo do veículo que define o camp (null = a pé)
  const campDe = (vid) => (vid && CAMP_VEICULO[vid]) || CAMP_APE;
  function nivelNoCamp(id, vid) {
    if (id === 'mao') return 1;
    if (!LUGAR[id]) return 0; // estações que saíram do jogo (Mesa de Leitura)
    return Math.min(BANCADAS[id].niveis.length, campDe(vid)[id] || 0);
  }
  function recalcularNiveis() {
    veicCamp = globalThis.Inventario && Inventario.veiculoDoCamp ? Inventario.veiculoDoCamp() : null;
    for (const id in BANCADAS) niveis[id] = nivelNoCamp(id, veicCamp);
  }
  recalcularNiveis();
  const nomeCamp = () => (veicCamp && VEICULOS[veicCamp] ? VEICULOS[veicCamp].nome : 'A pé');
  // Primeiro veículo (do menor ao maior) cujo camp libera a estação naquele nível
  function veiculoQueLibera(id, nivel) {
    for (const vid in CAMP_VEICULO) if ((CAMP_VEICULO[vid][id] || 0) >= nivel) return VEICULOS[vid] ? VEICULOS[vid].nome : vid;
    return null;
  }
  // Regras de lugar/veículo de algumas receitas
  function restricaoReceita(nomeRec) {
    if (nomeRec === 'Barco a Motor') {
      const a = globalThis.Inventario && Inventario.veiculoAtivo;
      if (!a || vagaEm(a, 'barco_motor') !== 'barco') return 'Precisa de um veículo em uso que leve o barco (Carrinho Motorizado, moto ou maior).';
    }
    if (nomeRec === 'Jangada') {
      const p = globalThis.Viagem && Viagem.posicao;
      if (!p || !globalThis.Terreno || !Terreno.aguaPerto || !Terreno.aguaPerto(p.lat, p.lon, 1)) return 'Só na margem de rio ou lago.';
    }
    return null;
  }

  const recursos = { fogo: 0, eletricidade: 0 };
  let bomDescansoAte = 0, bomDescansoNivel = 0;

  let raiz, cena, painel, fundo, hudRec, aberto = false, sel = null, detalhe = null;
  let escolhaProd = 0, msgFeedback = '', msgErro = false;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const max = (id) => BANCADAS[id].niveis.length;

  function feedback(txt, erro) {
    msgFeedback = txt || '';
    msgErro = !!erro;
  }

  // Itens no chão do lugar onde o personagem está (Procurar): também valem para fabricar
  function qtdLocal(nome) {
    if (!globalThis.Procurar || !Procurar.qtdNoChao) return 0;
    if (ITENS_GRUPOS[nome]) return ITENS_GRUPOS[nome].reduce((s, id) => s + Procurar.qtdNoChao(id), 0);
    const id = Inventario.resolverId(nome);
    return id ? Procurar.qtdNoChao(id) : 0;
  }

  function tirarLocal(nome, n) {
    if (!(n > 0) || !globalThis.Procurar || !Procurar.tirarDoChao) return 0;
    if (ITENS_GRUPOS[nome]) {
      let falta = n;
      for (const id of ITENS_GRUPOS[nome]) {
        if (falta <= 0) break;
        falta -= Procurar.tirarDoChao(id, falta);
      }
      return n - falta;
    }
    const id = Inventario.resolverId(nome);
    return id ? Procurar.tirarDoChao(id, n) : 0;
  }

  // Mochila + chão do local (gasta primeiro o que está no chão)
  const qtdItem = (nome) => Inventario.qtd(nome) + qtdLocal(nome);
  function gastarItem(nome, n) {
    const doLocal = tirarLocal(nome, n);
    return doLocal + (n - doLocal > 0 ? Inventario.remover(nome, n - doLocal) : 0);
  }

  // Quantidade disponível de uma opção unitária (item, grupo, veículo, recurso ou estação)
  function qtdOpcao(nome) {
    if (nome === 'Fogo') return recursos.fogo;
    if (nome === 'Eletricidade') return recursos.eletricidade;
    if (nome === 'Gerador') return niveis.gerador > 0 ? 1 : 0;
    if (nome === 'Estufa') return niveis.estufa > 0 ? 1 : 0;
    if (!globalThis.Inventario) return 0;
    // Cola de Osso pode substituir Cola nas receitas da Bancada
    if (nome === 'Cola') return qtdItem('cola') + qtdItem('cola_osso');
    return qtdItem(nome);
  }

  // Consome n unidades de uma opção unitária
  function consumirOpcao(nome, n) {
    if (!(n > 0)) return 0;
    if (nome === 'Fogo') {
      const u = Math.min(n, recursos.fogo);
      recursos.fogo -= u;
      return u;
    }
    if (nome === 'Eletricidade') {
      const u = Math.min(n, recursos.eletricidade);
      recursos.eletricidade -= u;
      return u;
    }
    if (nome === 'Cola') {
      const deCola = gastarItem('cola', n);
      const resto = n - deCola;
      return deCola + (resto > 0 ? gastarItem('cola_osso', resto) : 0);
    }
    return gastarItem(nome, n);
  }

  function ehFerramentaOpcao(op) {
    if (FERRAMENTAS_NOMES.has(op)) return true;
    if (ITENS_GRUPOS && ITENS_GRUPOS[op] && op !== 'Fruta' && op !== 'Frutas') return true;
    const id = globalThis.Inventario && Inventario.resolverId(op);
    return !!(id && ITENS[id] && ITENS[id].cat === 'ferramenta');
  }

  // Analisa string 'ItemA/ItemB x5 + Machado + Fogo x1'
  function analisarLista(txt) {
    if (!txt) return [];
    return txt.split(' + ').map((parte) => {
      const limpo = parte.trim();
      const m = limpo.match(/^(.*?)\s+x(\d+)$/);
      if (m) {
        const rotulo = m[1].trim(), qtd = +m[2];
        const opcoes = rotulo.split('/').map((s) => s.trim());
        // evita contar duas vezes se Cola e Cola de Osso estiverem juntas
        let tem = 0, local = 0;
        const vistos = new Set();
        for (const op of opcoes) {
          if (op === 'Cola') {
            for (const c of ['cola', 'cola_osso']) {
              if (!vistos.has(c)) { tem += qtdItem(c); local += qtdLocal(c); vistos.add(c); }
            }
          } else {
            const id = (globalThis.Inventario && Inventario.resolverId(op)) || op;
            if (!vistos.has(id)) { tem += qtdOpcao(op); local += qtdLocal(op); vistos.add(id); }
          }
        }
        return { rotulo, opcoes, qtd, tem, local, ok: tem >= qtd };
      }

      // Sem "xN": pode ser ferramenta, estação ('Gerador'), recurso ('Fogo', 'Fogo/Bigorna') ou quantidade a definir
      const opcoes = limpo.split('/').map((s) => s.trim());
      if (limpo === 'Gerador') {
        const ok = niveis.gerador > 0;
        return { rotulo: 'Gerador (do veículo)', opcoes, estacao: true, ok };
      }
      if (limpo === 'Fogo') {
        return { rotulo: 'Fogo', opcoes: ['Fogo'], qtd: 1, tem: recursos.fogo, ok: recursos.fogo >= 1 };
      }
      if (limpo === 'Fogo/Bigorna') {
        const temBig = qtdOpcao('Bigorna') >= 1;
        const temFogo = recursos.fogo >= 1;
        return { rotulo: 'Bigorna ou Fogo x1', opcoes, especialFogoBigorna: true, ok: temBig || temFogo, usaBigorna: temBig };
      }
      if (opcoes.every(ehFerramentaOpcao)) {
        const ok = opcoes.some((op) => qtdOpcao(op) >= 1);
        return { rotulo: limpo, opcoes, ferramenta: true, ok };
      }
      return { rotulo: limpo, opcoes, indefinido: true, ok: false };
    });
  }

  function consumirLista(analisada) {
    for (const item of analisada) {
      if (item.ferramenta || item.estacao || item.indefinido) continue;
      if (item.especialFogoBigorna) {
        if (qtdOpcao('Bigorna') < 1) consumirOpcao('Fogo', 1);
        continue;
      }
      let falta = item.qtd;
      for (const op of item.opcoes) {
        if (falta <= 0) break;
        falta -= consumirOpcao(op, falta);
      }
    }
  }

  // Descobre o(s) produto(s) gerados por uma receita
  function produtosDaReceita(nomeRec) {
    if (RECEITA_PRODUZ && Object.prototype.hasOwnProperty.call(RECEITA_PRODUZ, nomeRec)) {
      return RECEITA_PRODUZ[nomeRec];
    }
    const idItem = globalThis.Inventario && Inventario.resolverId(nomeRec);
    if (idItem) return [idItem];
    const idVeic = globalThis.Inventario && Inventario.resolverVeiculoId(nomeRec);
    if (idVeic) return [idVeic];
    return [];
  }

  function nomeProduto(id) {
    if (ITENS[id]) return ITENS[id].nome;
    const v = globalThis.Inventario && Inventario.infoVeiculo(id);
    return v ? v.nome : id;
  }

  // ---------------------------------------------------------------- HUD de recursos do acampamento
  function atualizaHudRecursos() {
    if (!hudRec) return;
    let extra = '';
    if (bomDescansoNivel > 0 && Tempo.minutos < bomDescansoAte) {
      const rom = ['', 'I', 'II', 'III'][bomDescansoNivel] || 'I';
      const restH = Math.max(0.1, (bomDescansoAte - Tempo.minutos) / 60);
      extra = `<span class="ac-buff">Bom Descanso ${rom} (${Tempo.duracao(restH)})</span>`;
    }
    const pAt = globalThis.Inventario ? Inventario.pesoAtual.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '0';
    const pMx = globalThis.Inventario ? Inventario.pesoMaximo.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '25';
    const nLocal = globalThis.Procurar && Procurar.chaoAqui ? Object.keys(Procurar.chaoAqui()).length : 0;
    hudRec.innerHTML =
      `<span>🏕 Camp: <b>${esc(nomeCamp())}</b></span>` +
      `<span>🔥 Fogo: <b>${recursos.fogo}</b></span>` +
      `<span>⚡ Eletricidade: <b>${recursos.eletricidade}</b></span>` +
      `<span>🎒 Mochila: <b>${pAt}/${pMx} kg</b></span>` +
      (nLocal ? `<span>📍 No local: <b>${nLocal}</b> tipo(s) de item</span>` : '') +
      extra;
  }

  // ---------------------------------------------------------------- cena
  function desenhaCena() {
    const pos = (id) => LUGAR[id];
    const ordem = Object.keys(LUGAR).filter((id) => niveis[id] > 0).sort((a, b) => pos(a)[1] - pos(b)[1] || pos(a)[0] - pos(b)[0]);
    let rot = '';
    const pecas = []; // { y, svg } desenhadas de trás (y menor) para a frente
    for (const id of ordem) {
      const [x, y] = pos(id), n = niveis[id];
      const [w, h] = ArteAcampamento.caixa[id];
      pecas.push({ y, svg: `<g class="estacao" data-id="${id}" transform="translate(${x} ${y}) scale(${ESCALA})">` +
        `<rect class="alvo" x="${-w / 2}" y="${-h}" width="${w}" height="${h + 20}" fill="transparent"/>` +
        `<g class="arte">${ArteAcampamento.desenhar(id, n)}</g></g>` });
      const nome = BANCADAS[id].nome;
      const nv = COM_NIVEL.has(id) || n < max(id) ? `Nv ${n}` : '';
      const wn = nome.length * 11.4 + 24, wv = nv ? nv.length * 10.4 + 18 : 0, wt = wn + wv;
      rot += `<g class="rotulo${n > 0 ? '' : ' vazio'}" data-id="${id}" transform="translate(${x - wt / 2} ${y + 32})">` +
        `<rect class="r-nome" width="${wt}" height="30" rx="4"/>` +
        (nv ? `<rect class="r-nv" x="${wn}" width="${wv}" height="30" rx="4"/>` : '') +
        `<text x="12" y="21">${esc(nome)}</text>` + (nv ? `<text class="t-nv" x="${wn + 9}" y="21">${nv}</text>` : '') + `</g>`;
    }
    // você e o que está com você (veículo em uso, carretinha com barco, jangada, veículo levado), no fundo do camp
    if (globalThis.Figuras) {
      const g = Figuras.grupo();
      chaveFig = Figuras.chave(g);
      pecas.push(...Figuras.svgCamp(g, LUGAR_VEICULO[0], LUGAR_VEICULO[1]));
    }
    cena.querySelector('#a-estacoes').innerHTML = pecas.sort((a, b) => a.y - b.y).map((p) => p.svg).join('');
    lugarCamp = lugarDoCamp();
    for (const im of cena.querySelectorAll('.a-fundo')) im.setAttribute('href', FUNDO_PASTA + lugarCamp + '.webp');
    cena.querySelector('#a-rotulos').innerHTML = rot;
    atualizaHudRecursos();
  }

  // ---------------------------------------------------------------- painel da estação
  function abrePainel(id) {
    sel = id;
    escolhaProd = 0;
    feedback('');
    const r = nTemReceitaPronta(id) || primeiraReceita(id);
    detalhe = r ? { tipo: 'receita', nivel: r[0], i: r[1] } : null;
    painel.hidden = false;
    fundo.hidden = false;
    desenhaPainel();
    Paginas.irPara('est:' + id, painel, '.bp-item.sel');
  }

  function nTemReceitaPronta(id) {
    if (niveis[id] <= 0) return null;
    const nv = BANCADAS[id].niveis;
    for (let k = 0; k < niveis[id]; k++) if (nv[k].receitas.length) return [k + 1, 0];
    return null;
  }

  function primeiraReceita(id) {
    const nv = BANCADAS[id].niveis;
    for (let k = 0; k < nv.length; k++) if (nv[k].receitas.length) return [k + 1, 0];
    return null;
  }

  function fechaPainel() { painel.hidden = true; fundo.hidden = true; sel = null; feedback(''); }

  function desenhaPainel() {
    if (!sel) return;
    atualizaHudRecursos();
    const B = BANCADAS[sel], n = niveis[sel], M = max(sel);
    const arte = ArteAcampamento.caixa[sel];
    let sub;
    if (sel === 'mao') sub = 'Sem estação: dá para fazer em qualquer camp, até a pé.';
    else if (COM_NIVEL.has(sel)) sub = `Nível ${n} · vem do veículo (${nomeCamp()})`;
    else sub = n >= M ? `Completa · vem do veículo (${nomeCamp()})` : `Simples: receitas até o nível ${n} de ${M} · vem do veículo (${nomeCamp()})`;
    let html = `<div class="bp-cab">` +
      (arte ? `<svg class="bp-arte" viewBox="${-arte[0] / 2 - 20} ${-arte[1] - 10} ${arte[0] + 40} ${arte[1] + 50}">${ArteAcampamento.defs()}${ArteAcampamento.desenhar(sel, n)}</svg>` : '') +
      `<div class="bp-tit"><h2>${esc(B.nome)}</h2>` +
      `<div class="bp-nv">${esc(sub)}</div>` +
      `<p>${esc(B.info)}</p></div>` +
      `<button class="bp-fechar" title="Fechar">✕</button></div>`;

    // Receitas que o camp comporta; depois as que precisam de veículo maior
    let lista = '', travadas = '';
    B.niveis.forEach((nv, k) => {
      const trav = k + 1 > n;
      nv.receitas.forEach((r, i) => {
        const cls = detalhe && detalhe.tipo === 'receita' && detalhe.nivel === k + 1 && detalhe.i === i ? ' sel' : '';
        const b = `<button class="bp-item${trav ? ' trav' : ''}${cls}" data-nivel="${k + 1}" data-i="${i}">${esc(r.nome)}</button>`;
        if (trav) travadas += b; else lista += b;
      });
    });
    if (travadas) lista += `<div class="bp-grupo trav">Precisa de veículo maior</div>` + travadas;

    html += `<div class="bp-corpo"><div class="bp-lista">${Paginas.lista('est:' + sel, '', lista)}</div><div class="bp-det">${desenhaDetalhe()}</div></div>`;
    painel.innerHTML = html;
    Paginas.aplicar(painel);
  }

  function listaItensHtml(arr) {
    if (!arr.length) return '';
    return `<ul class="bp-mat${arr.length > 6 ? ' duas' : ''}">` + arr.map((it) => {
      if (it.ferramenta) {
        return `<li><span>${esc(it.rotulo)} <em>(ferramenta)</em></span><span class="q${it.ok ? '' : ' falta'}">${it.ok ? 'ok' : 'falta'}</span></li>`;
      }
      if (it.estacao) {
        return `<li><span>${esc(it.rotulo)}</span><span class="q${it.ok ? '' : ' falta'}">${it.ok ? 'ok' : 'falta'}</span></li>`;
      }
      if (it.especialFogoBigorna) {
        const txt = it.usaBigorna ? 'Bigorna (ok)' : `${recursos.fogo}/1 Fogo`;
        return `<li><span>${esc(it.rotulo)}</span><span class="q${it.ok ? '' : ' falta'}">${txt}</span></li>`;
      }
      if (it.indefinido) {
        return `<li><span>${esc(it.rotulo)}</span><span class="q falta">qtd. a definir</span></li>`;
      }
      return `<li><span>${esc(it.rotulo)}${it.local > 0 ? ` <em>(${it.local} no local)</em>` : ''}</span><span class="q${it.ok ? '' : ' falta'}">${it.tem}/${it.qtd}</span></li>`;
    }).join('') + '</ul>';
  }

  function msgHtml() {
    if (!msgFeedback) return '';
    return `<div class="${msgErro ? 'bp-falta' : 'bp-ok'}">${esc(msgFeedback)}</div>`;
  }

  function desenhaDetalhe() {
    if (!detalhe) return '';
    const B = BANCADAS[sel], n = niveis[sel];

    // -------------------------------------------------------------- Receita / Ação da estação
    const r = B.niveis[detalhe.nivel - 1].receitas[detalhe.i];
    const desbloqueada = detalhe.nivel <= n;
    const precisaDe = desbloqueada ? null : veiculoQueLibera(sel, detalhe.nivel);
    let o = `<h3>${esc(r.nome)}</h3>` + (desbloqueada ? '' : `<div class="bp-sub">Precisa de: ${esc(precisaDe || 'veículo maior')}</div>`);
    o += `<p>${esc(r.descricao)}</p>`;

    // Caso 1: Gerar Fogo na Fogueira
    if (sel === 'fogueira' && r.nome === 'Fogo') {
      o += `<h4>Combustíveis na mochila e no local (Fogo atual: ${recursos.fogo})</h4><div class="ac-opcoes">`;
      for (const cb of COMBUSTIVEIS_FOGO) {
        const q = qtdOpcao(cb.id);
        o += `<button class="bp-acao ac-btn-comb" data-queimar="${cb.id}"${desbloqueada && q > 0 ? '' : ' disabled'}>` +
          `Queimar ${esc(cb.nome)} (+${cb.fogo} Fogo) · tem ${q}</button>`;
      }
      o += '</div>' + msgHtml();
      return o;
    }

    // Caso 2: Dormir no Local de Descanso
    if (sel === 'descanso' && r.nome === 'Dormir') {
      const curaH = 2 + n * 1.5;
      const cansH = 11 + n * 1.5;
      o += `<div class="bp-linhas">` +
        `<div><span>Recuperação por hora</span><b>Cansaço +${Math.round(cansH)}% · Vida +${curaH.toFixed(1).replace('.', ',')}%</b></div>` +
        `<div><span>Efeito Bom Descanso (10 h)</span><b>${n >= 2 ? 'Ao dormir 9 h seguidas' : 'Precisa de conforto 2 (Bicicleta ou maior)'}</b></div>` +
        `<div><span>Radiação</span><b>−2 por hora dormida</b></div>` +
        `</div>`;
      o += '<h4>Escolher duração</h4><div class="ac-grade-dormir">';
      for (const h of [1, 4, 8, 9]) {
        o += `<button class="bp-acao" data-dormir="${h}"${desbloqueada ? '' : ' disabled'}>Dormir ${h} h${h >= 9 && n >= 2 ? ' (Bom Descanso)' : ''}</button>`;
      }
      o += '</div>' + msgHtml();
      return o;
    }

    // Caso 3: Receitas normais, Gerador (Eletricidade) e Estufa
    const ing = analisarLista(r.ingredientes);
    o += '<h4>Ingredientes</h4>' + (ing.length ? listaItensHtml(ing) : '<p class="bp-vazio">Ingredientes a definir.</p>');

    const prods = produtosDaReceita(r.nome);
    if (prods.length > 1) {
      if (escolhaProd >= prods.length) escolhaProd = 0;
      o += '<h4>Escolha o item para criar</h4><div class="ac-escolhas">';
      prods.forEach((pid, idx) => {
        o += `<button class="inv-aba${idx === escolhaProd ? ' sel' : ''}" data-escolha="${idx}">${esc(nomeProduto(pid))}</button>`;
      });
      o += '</div>';
    }

    const ehGeradorGas = r.nome === 'Eletricidade (gasolina)';
    const ehGeradorDie = r.nome === 'Eletricidade (diesel)';

    const temIng = ing.length > 0 && ing.every((it) => it.ok);
    const idSaida = prods.length ? prods[Math.min(escolhaProd, prods.length - 1)] : null;
    const baseQtd = RENDIMENTO_RECEITA[r.nome] || 1;
    const multEstufa = sel === 'estufa' && globalThis.Personagem ? (1 + Personagem.nivelPerk('fazendeiro') * 0.20) : 1;
    const qtdSaida = Math.max(1, Math.round(baseQtd * multEstufa));
    const restr = restricaoReceita(r.nome);
    const energia = !globalThis.Status || Status.podeAgir();
    const podeCriar = desbloqueada && temIng && !restr && energia && (ehGeradorGas || ehGeradorDie || !!idSaida);

    const rotuloBotao = (ehGeradorGas || ehGeradorDie) ? 'Gerar Eletricidade'
                      : idSaida && qtdSaida > 1 ? `Criar (${qtdSaida}x)` : 'Criar';

    o += `<button class="bp-acao" data-acao-criar="1"${podeCriar ? '' : ' disabled'}>${rotuloBotao}</button>`;

    if (!desbloqueada) o += `<div class="bp-falta">O camp deste veículo não comporta: precisa de ${esc(precisaDe || 'veículo maior')}.</div>`;
    else if (restr) o += `<div class="bp-falta">${esc(restr)}</div>`;
    else if (!ing.length || ing.some((it) => it.indefinido)) o += `<div class="bp-falta">Receita ainda a definir.</div>`;
    else if (!temIng) o += `<div class="bp-falta">Faltam materiais ou ferramentas.</div>`;
    else if (!energia) o += `<div class="bp-falta">Sem energia: descanse ou alimente-se.</div>`;

    o += msgHtml();
    return o;
  }

  // ---------------------------------------------------------------- executar ações
  function executarCriar() {
    const B = BANCADAS[sel], n = niveis[sel];
    if (!detalhe || detalhe.tipo !== 'receita' || detalhe.nivel > n) return;
    const r = B.niveis[detalhe.nivel - 1].receitas[detalhe.i];
    const ing = analisarLista(r.ingredientes);
    if (!ing.length || !ing.every((it) => it.ok)) return;
    const restr = restricaoReceita(r.nome);
    if (restr) { feedback(restr, true); return desenhaPainel(); }
    if (globalThis.Status && !Status.podeAgir()) { feedback('Sem energia: descanse ou alimente-se.', true); return desenhaPainel(); }

    if (r.nome === 'Eletricidade (gasolina)') {
      consumirLista(ing);
      recursos.eletricidade += 5;
      feedback('+5 de Eletricidade gerada!', false);
      return desenhaPainel();
    }
    if (r.nome === 'Eletricidade (diesel)') {
      consumirLista(ing);
      recursos.eletricidade += 10;
      feedback('+10 de Eletricidade gerada!', false);
      return desenhaPainel();
    }

    const prods = produtosDaReceita(r.nome);
    const idSaida = prods.length ? prods[Math.min(escolhaProd, prods.length - 1)] : null;
    if (!idSaida) return;
    const baseQtd = RENDIMENTO_RECEITA[r.nome] || 1;
    const multEstufa = sel === 'estufa' && globalThis.Personagem ? (1 + Personagem.nivelPerk('fazendeiro') * 0.20) : 1;
    const qtdSaida = Math.max(1, Math.round(baseQtd * multEstufa));
    consumirLista(ing);
    const ehVeic = !!VEICULOS[idSaida];
    const naMochila = Inventario.adicionar(idSaida, qtdSaida);
    const noChao = ehVeic ? 0 : qtdSaida - naMochila;
    if (noChao > 0 && globalThis.Procurar) Procurar.depositarNoLocalAtual(idSaida, noChao);
    Tempo.avancar(15);
    if (globalThis.Status) Status.gastar('trabalhar', 0.25);
    if (globalThis.Personagem) Personagem.ganharXP(8 + detalhe.nivel * 4, 'criar');
    let onde = '';
    if (ehVeic) {
      const fr = Inventario.frota, u = fr[fr.length - 1];
      const c = u && u.em ? fr.find((x) => x.uid === u.em) : null;
      onde = !u ? '' : u.emUso ? ' (em uso)' : u.em === 'pe' ? ' (nas costas)' : c ? ` (vai junto com ${c.nome})` : ' (estacionado aqui)';
    }
    feedback(`Criado: ${nomeProduto(idSaida)}${qtdSaida > 1 ? ' x' + qtdSaida : ''}${onde}` +
      (noChao > 0 ? ` · sem espaço na mochila: ${noChao === qtdSaida ? 'ficou' : noChao + ' ficaram'} no chão do local` : ''), false);
    recalcularNiveis();
    desenhaCena();
    desenhaPainel();
  }

  function executarQueimar(idComb) {
    const cb = COMBUSTIVEIS_FOGO.find((x) => x.id === idComb);
    if (!cb || niveis.fogueira <= 0 || qtdOpcao(cb.id) < 1) return;
    consumirOpcao(cb.id, 1);
    recursos.fogo += cb.fogo;
    feedback(`+${cb.fogo} de Fogo (${cb.nome}).`, false);
    desenhaCena();
    desenhaPainel();
  }

  function executarDormir(horas) {
    const h = Number(horas) || 0;
    if (!(h > 0) || niveis.descanso <= 0) return;
    const n = niveis.descanso;
    const ganhoVida = (2 + n * 1.5) * h;
    const ganhoCans = (11 + n * 1.5) * h;
    Tempo.avancar(h * 60);
    Status.alterar({ vida: ganhoVida, cansaco: ganhoCans, radiacao: -2 * h });
    if (h > 8 && n >= 2) {
      bomDescansoNivel = n >= 7 ? 3 : n >= 5 ? 2 : 1;
      bomDescansoAte = Tempo.minutos + 600; // 10 horas
      const rom = ['', 'I', 'II', 'III'][bomDescansoNivel];
      feedback(`Dormiu ${h} h · Efeito Bom Descanso ${rom} ativo por 10 h!`, false);
    } else {
      feedback(`Dormiu ${h} h · Cansaço e Vida recuperados.`, false);
    }
    desenhaPainel();
  }

  // ---------------------------------------------------------------- abrir e fechar
  function abrir() {
    if (aberto) return;
    if (globalThis.fecharMenus) globalThis.fecharMenus('acampamento');
    else if (globalThis.Inventario && Inventario.aberto) Inventario.fechar();
    aberto = true;
    raiz.hidden = false;
    document.body.classList.add('acampado');
    Viagem.pausar(true);
    desenhaCena();
    marcaBotao();
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    fechaPainel();
    raiz.hidden = true;
    document.body.classList.remove('acampado');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
    marcaBotao();
  }

  const alternar = () => (aberto ? fechar() : abrir());
  function marcaBotao() {
    const b = document.querySelector('#rodape [data-menu="acampamento"]');
    if (b) b.classList.toggle('ativo', aberto);
  }

  function iniciar() {
    raiz = document.getElementById('acampamento');
    raiz.innerHTML =
      `<svg id="a-cena" viewBox="0 0 1920 1100" preserveAspectRatio="xMidYMid meet">${ArteAcampamento.defs()}` +
      `<image class="a-fundo a-fundo-largo" href="${FUNDO_PASTA}floresta.webp" x="-1200" y="-665" width="4320" height="2430" preserveAspectRatio="none"/>` +
      `<image class="a-fundo" href="${FUNDO_PASTA}floresta.webp" x="-80" y="-35" width="2080" height="1170" preserveAspectRatio="none"/>` +
      `<g id="a-estacoes"></g><g id="a-rotulos"></g></svg>` +
      `<div id="a-recursos"></div>` +
      `<button id="a-mao" title="Receitas feitas à mão, sem estação">✋ À mão</button>` +
      `<button id="a-fechar" title="Fechar acampamento">✕</button>` +
      `<div id="bp-fundo" hidden></div><div id="bancada-painel" hidden></div>`;
    cena = raiz.querySelector('#a-cena');
    painel = raiz.querySelector('#bancada-painel');
    fundo = raiz.querySelector('#bp-fundo');
    hudRec = raiz.querySelector('#a-recursos');
    fundo.addEventListener('click', fechaPainel);

    cena.addEventListener('click', (e) => {
      const g = e.target.closest('[data-id]');
      if (g) abrePainel(g.dataset.id);
    });
    raiz.querySelector('#a-fechar').addEventListener('click', fechar);
    raiz.querySelector('#a-mao').addEventListener('click', () => abrePainel('mao'));
    painel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('bp-fechar')) return fechaPainel();
      if (b.dataset.nivel) { feedback(''); escolhaProd = 0; detalhe = { tipo: 'receita', nivel: +b.dataset.nivel, i: +b.dataset.i }; return desenhaPainel(); }
      if (b.dataset.escolha !== undefined) { escolhaProd = +b.dataset.escolha; return desenhaPainel(); }
      if (b.dataset.acaoCriar) return executarCriar();
      if (b.dataset.queimar) return executarQueimar(b.dataset.queimar);
      if (b.dataset.dormir) return executarDormir(b.dataset.dormir);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !aberto) return;
      if (!painel.hidden) fechaPainel(); else fechar();
    });
    if (globalThis.Inventario) {
      Inventario.ouvir(() => {
        const antes = veicCamp;
        recalcularNiveis();
        if (!aberto) return;
        if (antes !== veicCamp || (globalThis.Figuras && Figuras.chave(Figuras.grupo()) !== chaveFig)) desenhaCena();
        if (sel && niveis[sel] <= 0) fechaPainel();
        atualizaHudRecursos();
        if (!painel.hidden) desenhaPainel();
      });
    }
  }

  globalThis.Acampamento = {
    get lugar() { return lugarCamp; },
    iniciar, abrir, fechar, alternar,
    niveis, recursos,
    get bomDescanso() { return Tempo.minutos < bomDescansoAte ? bomDescansoNivel : 0; },
    get aberto() { return aberto; },
    get veiculoCamp() { return veicCamp; },
    exportar() { return { recursos: { ...recursos }, bomDescansoAte, bomDescansoNivel }; },
    importar(d) {
      if (!d) return;
      recalcularNiveis();
      for (const k in recursos) if (d.recursos && Number.isFinite(d.recursos[k])) recursos[k] = d.recursos[k];
      bomDescansoAte = Number(d.bomDescansoAte) || 0;
      bomDescansoNivel = Number(d.bomDescansoNivel) || 0;
      // Saves antigos tinham baú: o que estava guardado volta para a mochila
      for (const id in d.bau || {}) if (ITENS[id] && d.bau[id] > 0) Inventario.adicionar(id, d.bau[id], { forcar: true });
      if (aberto) { desenhaCena(); atualizaHudRecursos(); }
    },
    aposCarregar() { recalcularNiveis(); if (aberto) desenhaCena(); }
  };
})();
