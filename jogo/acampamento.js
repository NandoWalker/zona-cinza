// Tela do acampamento: o acampamento vai junto com o personagem e abre em qualquer lugar.
// Cena 2D fixa com as estações (BANCADAS) desenhadas conforme o nível (ArteAcampamento).
// Ligado ao Inventario (inventario.js), Tempo (tempo.js) e Status (status.js):
//   - Criar receitas (consome materiais/Fogo/Eletricidade, exige ferramentas sem gastá-las)
//   - Construir e Melhorar estações (consome materiais, checa pré-requisitos e avança o Tempo)
//   - Queimar combustível na Fogueira (gera Fogo), Gerador (gera Eletricidade) e Dormir no Descanso
//
//   Acampamento.abrir() / fechar() / alternar()
//   Acampamento.niveis   -> nível atual de cada estação
//   Acampamento.recursos -> { fogo, eletricidade }
(function () {
  'use strict';

  // Lugar de cada estação no palco de 1920 x 1100 (x do meio, y do chão).
  const LUGAR = {
    gerador: [255, 395], bancada: [655, 390], leitura: [1055, 390], descanso: [1410, 390], estufa: [1758, 390],
    fundicao: [430, 690], fogueira: [960, 690], cozinha: [1545, 700],
    curtume: [545, 1000], quimica: [960, 1000], alambique: [1375, 1000]
  };
  const ESCALA = 0.95;
  const LUGAR_BAU = [720, 560];

  // Rendimento de Fogo por combustível na Fogueira (conforme bancadas.js)
  const COMBUSTIVEIS_FOGO = [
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

  const COFRES_MESA = [
    {
      id: 'cofre_pequeno', nome: 'Cofre Pequeno', min: 45, xp: 120,
      reqTxt: 'Gazua x1 ou Pé de Cabra + Kit de Ferramentas',
      loot: [['municao_pistola', 8, 18], ['moedas_antigas', 3, 10], ['bandagem_esteril', 2, 4], ['antibioticos', 1, 2], ['makarov', 1, 1, 0.35], ['pecas_arma', 2, 4]]
    },
    {
      id: 'cofre_medio', nome: 'Cofre Médio', min: 75, xp: 240,
      reqTxt: 'Gazua x2 ou Serra de Metal + Pé de Cabra',
      loot: [['municao_fuzil_assalto', 12, 26], ['municao_rifle', 8, 16], ['antibioticos', 1, 3], ['pecas_complexas', 2, 4], ['uisque', 1, 2], ['ak74', 1, 1, 0.45], ['capacitor', 1, 2, 0.4]]
    },
    {
      id: 'cofre_grande', nome: 'Cofre Grande', min: 120, xp: 450,
      reqTxt: 'Explosivo Plástico x1 ou Gazua x3 + Serra de Metal',
      loot: [['pecas_avancadas', 2, 5], ['capacitor', 1, 3], ['balsamo', 1, 2], ['farmacos', 1, 2], ['municao_rifle', 14, 28], ['svd', 1, 1, 0.4], ['an94', 1, 1, 0.3], ['bateria_nuclear', 1, 1, 0.25]]
    }
  ];

  // Ferramentas e utensílios que, quando aparecem sem "xN", são apenas exigidos (não consumidos)
  const FERRAMENTAS_NOMES = new Set([
    'Faca', 'Machado', 'Pá', 'Pé de Cabra', 'Kit de Ferramentas', 'Ferramentas',
    'Serra', 'Serra de Metal', 'Agulha', 'Soldador', 'Bigorna', 'Fole', 'Panela', 'Lata'
  ]);

  const niveis = {};
  for (const id in BANCADAS) niveis[id] = BANCADAS[id].inicial;

  const recursos = { fogo: 0, eletricidade: 0 };
  const bau = {}; // idItem -> qtd guardada no baú (vai junto com o acampamento, não pesa na mochila)
  let bomDescansoAte = 0, bomDescansoNivel = 0;

  let raiz, cena, painel, fundo, hudRec, aberto = false, sel = null, previa = 1, detalhe = null;
  let escolhaProd = 0, msgFeedback = '', msgErro = false, catBau = 'todas';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const max = (id) => BANCADAS[id].niveis.length;

  function feedback(txt, erro) {
    msgFeedback = txt || '';
    msgErro = !!erro;
  }

  // ---------------------------------------------------------------- itens no acampamento = mochila + baú
  // Ids de item aceitos por um nome de receita (grupo genérico como 'Machado' ou item único)
  function idsDoNome(nome) {
    if (globalThis.ITENS_GRUPOS && ITENS_GRUPOS[nome]) return ITENS_GRUPOS[nome];
    const id = Inventario.resolverId(nome);
    return id ? [id] : [];
  }

  function qtdItem(nome) {
    return Inventario.qtd(nome) + idsDoNome(nome).reduce((s, id) => s + (bau[id] || 0), 0);
  }

  // Gasta n unidades: primeiro do baú, depois da mochila
  function gastarItem(nome, n) {
    let falta = n;
    for (const id of idsDoNome(nome)) {
      if (falta <= 0) break;
      const t = Math.min(falta, bau[id] || 0);
      if (t > 0) {
        bau[id] -= t;
        if (bau[id] <= 0) delete bau[id];
        falta -= t;
      }
    }
    if (falta > 0) falta -= Inventario.remover(nome, falta);
    return n - falta;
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
        let tem = 0;
        const vistos = new Set();
        for (const op of opcoes) {
          if (op === 'Cola') {
            if (!vistos.has('cola')) { tem += qtdItem('cola'); vistos.add('cola'); }
            if (!vistos.has('cola_osso')) { tem += qtdItem('cola_osso'); vistos.add('cola_osso'); }
          } else {
            const id = (globalThis.Inventario && Inventario.resolverId(op)) || op;
            if (!vistos.has(id)) { tem += qtdOpcao(op); vistos.add(id); }
          }
        }
        return { rotulo, opcoes, qtd, tem, ok: tem >= qtd };
      }

      // Sem "xN": pode ser ferramenta, estação ('Gerador'), recurso ('Fogo', 'Fogo/Bigorna') ou quantidade a definir
      const opcoes = limpo.split('/').map((s) => s.trim());
      if (limpo === 'Gerador') {
        const ok = niveis.gerador > 0;
        return { rotulo: 'Gerador construído', opcoes, estacao: true, ok };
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

  function checarRequerEstacao(reqTxt) {
    if (!reqTxt) return { ok: true };
    const m = reqTxt.match(/^(Gerador|Fogueira)\s+nível\s+(\d+)$/i);
    if (m) {
      const idEst = m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const nvReq = +m[2];
      return { ok: (niveis[idEst] || 0) >= nvReq, motivo: `Requer ${reqTxt}.` };
    }
    if (/Receita "Estufa"/i.test(reqTxt)) {
      return { ok: false, motivo: 'Construa pela receita "Estufa" na Bancada de Trabalho (nível 5).' };
    }
    return { ok: true };
  }

  function tempo(min) {
    if (min === null || min === undefined) return 'a definir';
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60), m = min % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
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
    hudRec.innerHTML =
      `<span>🔥 Fogo: <b>${recursos.fogo}</b></span>` +
      `<span>⚡ Eletricidade: <b>${recursos.eletricidade}</b></span>` +
      `<span>🎒 Mochila: <b>${pAt}/${pMx} kg</b></span>` +
      extra;
  }

  // ---------------------------------------------------------------- cena
  function desenhaCena() {
    const pos = (id) => (id === 'bau' ? LUGAR_BAU : LUGAR[id]);
    const ordem = Object.keys(LUGAR).concat('bau').sort((a, b) => pos(a)[1] - pos(b)[1] || pos(a)[0] - pos(b)[0]);
    let est = '', rot = '';
    for (const id of ordem) {
      const [x, y] = pos(id), n = id === 'bau' ? 1 : niveis[id];
      const [w, h] = ArteAcampamento.caixa[id];
      est += `<g class="estacao" data-id="${id}" transform="translate(${x} ${y}) scale(${id === 'bau' ? 0.85 : ESCALA})">` +
        `<rect class="alvo" x="${-w / 2}" y="${-h}" width="${w}" height="${h + 20}" fill="transparent"/>` +
        `<g class="arte">${ArteAcampamento.desenhar(id, n)}</g></g>`;
      const nome = id === 'bau' ? 'Baú' : BANCADAS[id].nome;
      const nv = id === 'bau' ? pesoTxt(pesoBau()) : n > 0 ? `Nv ${n}` : 'Construir';
      const wn = nome.length * 11.4 + 24, wv = nv.length * 10.4 + 18, wt = wn + wv;
      rot += `<g class="rotulo${n > 0 ? '' : ' vazio'}" data-id="${id}" transform="translate(${x - wt / 2} ${y + 32})">` +
        `<rect class="r-nome" width="${wt}" height="30" rx="4"/>` +
        `<rect class="r-nv" x="${wn}" width="${wv}" height="30" rx="4"/>` +
        `<text x="12" y="21">${esc(nome)}</text><text class="t-nv" x="${wn + 9}" y="21">${nv}</text></g>`;
    }
    cena.querySelector('#a-estacoes').innerHTML = est;
    cena.querySelector('#a-rotulos').innerHTML = rot;
    atualizaHudRecursos();
  }

  // ---------------------------------------------------------------- painel da estação
  function abrePainel(id) {
    if (id === 'bau') return abreBau();
    sel = id;
    escolhaProd = 0;
    feedback('');
    previa = Math.max(1, niveis[id]);
    const r = nTemReceitaPronta(id);
    if (r) {
      detalhe = { tipo: 'receita', nivel: r[0], i: r[1] };
    } else if (niveis[id] < max(id)) {
      detalhe = { tipo: 'melhorar' };
      previa = niveis[id] + 1;
    } else {
      const p = primeiraReceita(id);
      detalhe = p ? { tipo: 'receita', nivel: p[0], i: p[1] } : null;
    }
    desenhaPainel();
    painel.hidden = false;
    fundo.hidden = false;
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
    if (sel === 'bau') return desenhaBau();
    atualizaHudRecursos();
    const B = BANCADAS[sel], n = niveis[sel], M = max(sel);
    const [w, h] = ArteAcampamento.caixa[sel];
    let pips = '';
    for (let k = 1; k <= M; k++) pips += `<button class="pip${k === previa ? ' sel' : ''}${k <= n ? ' feito' : ''}" data-previa="${k}">${k}</button>`;
    let html = `<div class="bp-cab">` +
      `<svg class="bp-arte" viewBox="${-w / 2 - 20} ${-h - 10} ${w + 40} ${h + 50}">${ArteAcampamento.defs()}${ArteAcampamento.desenhar(sel, previa)}</svg>` +
      `<div class="bp-tit"><h2>${esc(B.nome)}</h2>` +
      `<div class="bp-nv">${n > 0 ? `Nível ${n} de ${M}` : 'Não construída'}</div>` +
      `<p>${esc(B.info)}</p>` +
      `<div class="bp-pips"><span>Aparência por nível:</span>${pips}</div></div>` +
      `<button class="bp-fechar" title="Fechar">✕</button></div>`;

    let lista = '';
    if (n < M) {
      const cls = detalhe && detalhe.tipo === 'melhorar' ? ' sel' : '';
      lista += `<button class="bp-item melhorar${cls}" data-melhorar="1">${n > 0 ? `Melhorar para nível ${n + 1}` : 'Construir'}</button>`;
    } else lista += `<div class="bp-max">Nível máximo</div>`;
    B.niveis.forEach((nv, k) => {
      if (!nv.receitas.length) return;
      const trav = k + 1 > n;
      lista += `<div class="bp-grupo${trav ? ' trav' : ''}">Nível ${k + 1}${trav ? ' · bloqueado' : ''}</div>`;
      nv.receitas.forEach((r, i) => {
        const cls = detalhe && detalhe.tipo === 'receita' && detalhe.nivel === k + 1 && detalhe.i === i ? ' sel' : '';
        lista += `<button class="bp-item${trav ? ' trav' : ''}${cls}" data-nivel="${k + 1}" data-i="${i}">${esc(r.nome)}</button>`;
      });
    });

    html += `<div class="bp-corpo"><div class="bp-lista">${lista}</div><div class="bp-det">${desenhaDetalhe()}</div></div>`;
    painel.innerHTML = html;
    const sl = painel.querySelector('.bp-item.sel');
    if (sl) sl.scrollIntoView({ block: 'nearest' });
  }

  function listaItensHtml(arr) {
    if (!arr.length) return '';
    return '<ul class="bp-mat">' + arr.map((it) => {
      if (it.ferramenta) {
        return `<li><span>${esc(it.rotulo)} <em>(ferramenta)</em></span><span class="q${it.ok ? '' : ' falta'}">${it.ok ? 'ok' : 'falta'}</span></li>`;
      }
      if (it.estacao) {
        return `<li><span>${esc(it.rotulo)}</span><span class="q${it.ok ? '' : ' falta'}">${it.ok ? 'ok' : 'construir'}</span></li>`;
      }
      if (it.especialFogoBigorna) {
        const txt = it.usaBigorna ? 'Bigorna (ok)' : `${recursos.fogo}/1 Fogo`;
        return `<li><span>${esc(it.rotulo)}</span><span class="q${it.ok ? '' : ' falta'}">${txt}</span></li>`;
      }
      if (it.indefinido) {
        return `<li><span>${esc(it.rotulo)}</span><span class="q falta">qtd. a definir</span></li>`;
      }
      return `<li><span>${esc(it.rotulo)}</span><span class="q${it.ok ? '' : ' falta'}">${it.tem}/${it.qtd}</span></li>`;
    }).join('') + '</ul>';
  }

  function msgHtml() {
    if (!msgFeedback) return '';
    return `<div class="${msgErro ? 'bp-falta' : 'bp-ok'}">${esc(msgFeedback)}</div>`;
  }

  function desenhaDetalhe() {
    if (!detalhe) return '';
    const B = BANCADAS[sel], n = niveis[sel];

    // -------------------------------------------------------------- Melhorar / Construir estação
    if (detalhe.tipo === 'melhorar') {
      const alvo = n + 1, c = B.niveis[alvo - 1].custo || {};
      const mat = analisarLista(c.materiais);
      const reqEst = checarRequerEstacao(c.requer);
      const nvPers = globalThis.Personagem ? Personagem.nivel : null;
      const faltaNv = nvPers !== null && c.sobrevivente && nvPers < c.sobrevivente;

      let o = `<h3>${n > 0 ? `Melhorar para nível ${alvo}` : 'Construir'}</h3>`;
      o += '<div class="bp-linhas">';
      o += `<div><span>Sobrevivente</span><b>${c.sobrevivente ? 'nível ' + c.sobrevivente : 'a definir'}</b></div>`;
      o += `<div><span>Tempo</span><b>${tempo(c.tempo)}</b></div>`;
      if (c.requer) o += `<div><span>Requer</span><b>${esc(c.requer)}</b></div>`;
      o += '</div>';
      o += '<h4>Materiais</h4>' + (mat.length ? listaItensHtml(mat) : '<p class="bp-vazio">Materiais a definir.</p>');
      if (c.obs) o += `<p class="bp-obs">${esc(c.obs)}</p>`;

      const temTodosMat = mat.length > 0 && mat.every((it) => it.ok);
      const pode = reqEst.ok && !faltaNv && temTodosMat;
      o += `<button class="bp-acao" data-acao-melhorar="1"${pode ? '' : ' disabled'}>${n > 0 ? 'Melhorar' : 'Construir'}</button>`;

      if (!reqEst.ok) o += `<div class="bp-falta">${esc(reqEst.motivo)}</div>`;
      else if (faltaNv) o += `<div class="bp-falta">Exige sobrevivente nível ${c.sobrevivente}.</div>`;
      else if (!mat.length || mat.some((it) => it.indefinido)) o += `<div class="bp-falta">Custo ainda a definir.</div>`;
      else if (!temTodosMat) o += `<div class="bp-falta">Faltam materiais ou ferramentas.</div>`;
      o += msgHtml();
      return o;
    }

    // -------------------------------------------------------------- Receita / Ação da estação
    const r = B.niveis[detalhe.nivel - 1].receitas[detalhe.i];
    const desbloqueada = detalhe.nivel <= n;
    let o = `<h3>${esc(r.nome)}</h3><div class="bp-sub">Nível ${detalhe.nivel}${!desbloqueada ? ' · bloqueado' : ''}</div>`;
    o += `<p>${esc(r.descricao)}</p>`;

    // Caso 1: Gerar Fogo na Fogueira
    if (sel === 'fogueira' && r.nome === 'Fogo') {
      o += `<h4>Combustíveis na mochila (Fogo atual: ${recursos.fogo})</h4><div class="ac-opcoes">`;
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
        `<div><span>Efeito Bom Descanso (10 h)</span><b>${n >= 2 ? 'Ao dormir 9 h seguidas' : 'Libera na Tenda nível 2'}</b></div>` +
        `</div>`;
      o += '<h4>Escolher duração</h4><div class="ac-grade-dormir">';
      for (const h of [1, 4, 8, 9]) {
        o += `<button class="bp-acao" data-dormir="${h}"${desbloqueada ? '' : ' disabled'}>Dormir ${h} h${h >= 9 && n >= 2 ? ' (Bom Descanso)' : ''}</button>`;
      }
      o += '</div>' + msgHtml();
      return o;
    }

    // Caso 2.5: Mesa de Leitura e Arrombamento (Ler Livros e Arrombar Cofres)
    if (sel === 'leitura' && r.nome === 'Ler Livros e Revistas') {
      const qRev = qtdOpcao('revista'), qLiv = qtdOpcao('livro');
      o += `<h4>Material de leitura na mochila</h4><div class="ac-opcoes">` +
        `<button class="bp-acao" data-ler="revista"${qRev > 0 ? '' : ' disabled'}>Ler Revista (+140 XP · 45 min) · tem ${qRev}</button>` +
        `<button class="bp-acao" data-ler="livro"${qLiv > 0 ? '' : ' disabled'}>Ler Livro Técnico (+340 XP · 90 min) · tem ${qLiv}</button>` +
      `</div>` + msgHtml();
      return o;
    }

    if (sel === 'leitura' && r.nome === 'Arrombar Cofre') {
      o += `<h4>Cofres na mochila e no baú</h4><div class="ac-opcoes">`;
      for (const cf of COFRES_MESA) {
        const q = qtdOpcao(cf.id);
        const pode = q > 0 && podeAbrirCofre(cf.id);
        o += `<div class="proc-veic-card">` +
          `<div><b>🔒 ${esc(cf.nome)}</b> (tem ${q})<div class="bp-sub">Exige: ${esc(cf.reqTxt)} · ${cf.min} min</div></div>` +
          `<button class="bp-acao" style="margin-top:6px" data-cofre="${cf.id}"${pode ? '' : ' disabled'}>${q <= 0 ? 'Não possui' : pode ? `Arrombar ${cf.nome}` : 'Falta ferramenta/gazua'}</button>` +
        `</div>`;
      }
      o += `</div>` + msgHtml();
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
    const ehConstruirEstufa = r.nome === 'Estufa';

    const temIng = ing.length > 0 && ing.every((it) => it.ok);
    const idSaida = prods.length ? prods[Math.min(escolhaProd, prods.length - 1)] : null;
    const baseQtd = RENDIMENTO_RECEITA[r.nome] || 1;
    const multEstufa = sel === 'estufa' && globalThis.Personagem ? (1 + Personagem.nivelPerk('fazendeiro') * 0.20) : 1;
    const qtdSaida = Math.max(1, Math.round(baseQtd * multEstufa));
    const estufaJaExiste = ehConstruirEstufa && niveis.estufa >= 1;

    const podeCriar = desbloqueada && temIng && !estufaJaExiste &&
      (ehGeradorGas || ehGeradorDie || ehConstruirEstufa || !!idSaida);

    const rotuloBotao = ehConstruirEstufa ? (estufaJaExiste ? 'Estufa já construída' : 'Construir Estufa')
                      : (ehGeradorGas || ehGeradorDie) ? 'Gerar Eletricidade'
                      : idSaida && qtdSaida > 1 ? `Criar (${qtdSaida}x)` : 'Criar';

    o += `<button class="bp-acao" data-acao-criar="1"${podeCriar ? '' : ' disabled'}>${rotuloBotao}</button>`;

    if (!desbloqueada) o += `<div class="bp-falta">Libera no nível ${detalhe.nivel}.</div>`;
    else if (estufaJaExiste) o += `<div class="bp-falta">A Estufa já está construída no acampamento.</div>`;
    else if (!ing.length || ing.some((it) => it.indefinido)) o += `<div class="bp-falta">Receita ainda a definir.</div>`;
    else if (!temIng) o += `<div class="bp-falta">Faltam materiais ou ferramentas.</div>`;

    o += msgHtml();
    return o;
  }

  // ---------------------------------------------------------------- executar ações
  function executarMelhoria() {
    const B = BANCADAS[sel], n = niveis[sel], M = max(sel);
    if (n >= M) return;
    const alvo = n + 1, c = B.niveis[alvo - 1].custo || {};
    const mat = analisarLista(c.materiais);
    const reqEst = checarRequerEstacao(c.requer);
    if (!reqEst.ok || !mat.length || !mat.every((it) => it.ok)) return;

    consumirLista(mat);
    niveis[sel] = alvo;
    previa = alvo;
    if (c.tempo > 0) Tempo.avancar(c.tempo);
    if (globalThis.Personagem) Personagem.ganharXP(40 + alvo * 25, 'construcao');
    if (globalThis.Diario) Diario.registrar(`${B.nome} aprimorada para o nível ${alvo}.`, 'acampamento');
    feedback(`${B.nome} evoluiu para o nível ${alvo}!`, false);
    desenhaCena();
    desenhaPainel();
  }

  function executarCriar() {
    const B = BANCADAS[sel], n = niveis[sel];
    if (!detalhe || detalhe.tipo !== 'receita' || detalhe.nivel > n) return;
    const r = B.niveis[detalhe.nivel - 1].receitas[detalhe.i];
    const ing = analisarLista(r.ingredientes);
    if (!ing.length || !ing.every((it) => it.ok)) return;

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
    if (r.nome === 'Estufa') {
      if (niveis.estufa >= 1) return;
      consumirLista(ing);
      niveis.estufa = 1;
      Tempo.avancar(60);
      feedback('Estufa construída no acampamento!', false);
      desenhaCena();
      return desenhaPainel();
    }

    const prods = produtosDaReceita(r.nome);
    const idSaida = prods.length ? prods[Math.min(escolhaProd, prods.length - 1)] : null;
    if (!idSaida) return;
    const baseQtd = RENDIMENTO_RECEITA[r.nome] || 1;
    const multEstufa = sel === 'estufa' && globalThis.Personagem ? (1 + Personagem.nivelPerk('fazendeiro') * 0.20) : 1;
    const qtdSaida = Math.max(1, Math.round(baseQtd * multEstufa));
    consumirLista(ing);
    // O que não couber na mochila vai para o baú
    const noBau = qtdSaida - Inventario.adicionar(idSaida, qtdSaida);
    if (noBau > 0 && ITENS[idSaida]) bau[idSaida] = (bau[idSaida] || 0) + noBau;
    Tempo.avancar(15);
    if (globalThis.Personagem) Personagem.ganharXP(8 + detalhe.nivel * 4, 'criar');
    feedback(`Criado: ${nomeProduto(idSaida)}${qtdSaida > 1 ? ' x' + qtdSaida : ''}` +
      (noBau > 0 ? ` (mochila cheia: ${noBau === qtdSaida ? 'foi' : noBau + ' foram'} para o baú)` : ''), false);
    desenhaCena();
    desenhaPainel();
  }

  function executarLer(idLeitura) {
    if (qtdOpcao(idLeitura) <= 0) return;
    const ehLivro = idLeitura === 'livro';
    consumirOpcao(idLeitura, 1);
    Tempo.avancar(ehLivro ? 90 : 45);
    Status.gastar('trabalhar', ehLivro ? 0.5 : 0.25);
    const ganho = ehLivro ? 340 : 140;
    if (globalThis.Personagem) Personagem.ganharXP(ganho, 'leitura');
    if (globalThis.Diario) Diario.registrar(`Estudou ${ITENS[idLeitura].nome} (+${ganho} XP).`, 'personagem');
    feedback(`Leitura concluída: +${ganho} XP!`, false);
    desenhaCena();
    desenhaPainel();
  }

  function podeAbrirCofre(idCofre) {
    if (!globalThis.Personagem) return false;
    if (idCofre === 'cofre_pequeno') {
      return qtdOpcao('gazua') >= 1 || (qtdOpcao('Pé de Cabra') >= 1 && qtdOpcao('Kit de Ferramentas') >= 1);
    }
    if (idCofre === 'cofre_medio') {
      return qtdOpcao('gazua') >= 2 || (qtdOpcao('Serra') >= 1 && qtdOpcao('Pé de Cabra') >= 1);
    }
    return qtdOpcao('explosivo_plastico') >= 1 || (qtdOpcao('gazua') >= 3 && qtdOpcao('Serra') >= 1);
  }

  function executarArrombarCofre(idCofre) {
    const cf = COFRES_MESA.find((x) => x.id === idCofre);
    if (!cf || qtdOpcao(idCofre) <= 0 || !podeAbrirCofre(idCofre)) return;
    // Gazua e explosivo são gastos; ferramentas só precisam existir (sem durabilidade)
    if (idCofre === 'cofre_pequeno') {
      if (qtdOpcao('gazua') >= 1) consumirOpcao('gazua', 1);
    } else if (idCofre === 'cofre_medio') {
      if (qtdOpcao('gazua') >= 2) consumirOpcao('gazua', 2);
    } else {
      if (qtdOpcao('explosivo_plastico') >= 1) consumirOpcao('explosivo_plastico', 1);
      else consumirOpcao('gazua', 3);
    }
    // Remove primeiro o cofre pesado para abrir espaço na mochila!
    consumirOpcao(idCofre, 1);
    Tempo.avancar(cf.min);
    Status.gastar('trabalhar', cf.min / 60);
    const ganhos = [];
    for (const [idIt, mn, mx, ch] of cf.loot) {
      if (ch !== undefined && Math.random() > ch) continue;
      const q = mn + Math.floor(Math.random() * (mx - mn + 1));
      Inventario.adicionar(idIt, q, { forcar: true });
      ganhos.push(`${ITENS[idIt].nome} x${q}`);
    }
    if (globalThis.Personagem) Personagem.ganharXP(cf.xp, 'cofre');
    if (globalThis.Diario) Diario.registrar(`Arrombou ${cf.nome}: ${ganhos.join(', ')}.`, 'saque');
    feedback(`Cofre aberto (+${cf.xp} XP): ${ganhos.join(', ')}`, false);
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
    Status.alterar({ vida: ganhoVida, cansaco: ganhoCans });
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

  // ---------------------------------------------------------------- baú
  const pesoTxt = (kg) => (kg > 0 ? kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' kg' : 'vazio');
  function pesoBau() {
    let t = 0;
    for (const id in bau) if (ITENS[id]) t += ITENS[id].peso * bau[id];
    return Math.round(t * 10) / 10;
  }
  function qtdItemTxt(id, n) {
    const it = ITENS[id];
    return it.un === 'ml' ? `${n.toLocaleString('pt-BR')} ml` : it.un === 'g' ? `${n.toLocaleString('pt-BR')} g` : `x${n.toLocaleString('pt-BR')}`;
  }
  // "1" de cada vez: 500 ml para líquidos, 100 g para gramas, 1 unidade para o resto
  const passo = (id) => (ITENS[id].un === 'ml' ? 500 : ITENS[id].un === 'g' ? 100 : 1);

  function abreBau() {
    sel = 'bau';
    feedback('');
    desenhaBau();
    painel.hidden = false;
    fundo.hidden = false;
  }

  function linhasBau(origem, acao) {
    const ids = Object.keys(origem).filter((id) => ITENS[id] && origem[id] > 0 && (catBau === 'todas' || ITENS[id].cat === catBau))
      .sort((a, b) => ITENS[a].nome.localeCompare(ITENS[b].nome, 'pt-BR'));
    if (!ids.length) {
      const vazio = catBau !== 'todas' ? 'Nada nesta categoria.' : acao === 'guardar' ? 'Mochila vazia.' : 'Baú vazio.';
      return `<div class="bau-vazio">${vazio}</div>`;
    }
    return ids.map((id) => {
      const it = ITENS[id], n = origem[id], um = Math.min(n, passo(id));
      const kg = (it.peso * n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      return `<div class="bau-linha"><span class="bau-nome">${esc(it.nome)}</span>` +
        `<span class="bau-qtd">${qtdItemTxt(id, n)}<small>${kg} kg</small></span>` +
        `<button data-${acao}="${id}">${acao === 'guardar' ? 'Guardar' : 'Pegar'} ${qtdItemTxt(id, um).replace(/^x/, '')}</button>` +
        `<button data-${acao}tudo="${id}">Tudo</button></div>`;
    }).join('');
  }

  function desenhaBau() {
    atualizaHudRecursos();
    const [w, h] = ArteAcampamento.caixa.bau;
    const pAt = Inventario.pesoAtual.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const pMx = Inventario.pesoMaximo.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const moch = Inventario.itens;

    // Abas por categoria (as mesmas do inventário), contando os tipos de item da mochila e do baú
    const tipos = new Set(Object.keys(moch).concat(Object.keys(bau))
      .filter((id) => ITENS[id] && ((moch[id] || 0) > 0 || (bau[id] || 0) > 0)));
    const cont = {};
    for (const id of tipos) cont[ITENS[id].cat] = (cont[ITENS[id].cat] || 0) + 1;
    if (catBau !== 'todas' && !cont[catBau]) catBau = 'todas';
    let abas = `<button class="inv-aba${catBau === 'todas' ? ' sel' : ''}" data-baucat="todas">Todos (${tipos.size})</button>`;
    for (const c in CATEGORIAS_ITENS) {
      if (!cont[c]) continue;
      abas += `<button class="inv-aba${catBau === c ? ' sel' : ''}" data-baucat="${c}">${esc(CATEGORIAS_ITENS[c])} (${cont[c]})</button>`;
    }

    painel.innerHTML =
      `<div class="bp-cab">` +
      `<svg class="bp-arte" viewBox="${-w / 2 - 20} ${-h - 10} ${w + 40} ${h + 50}">${ArteAcampamento.defs()}${ArteAcampamento.desenhar('bau', 1)}</svg>` +
      `<div class="bp-tit"><h2>Baú</h2><div class="bp-nv">${pesoTxt(pesoBau())} guardados</div>` +
      `<p>Fica sempre no acampamento e vai junto com ele. O que está no baú não pesa na mochila e fica salvo. ` +
      `No acampamento, receitas e estações usam o que está no baú e na mochila.</p>${msgHtml()}</div>` +
      `<button class="bp-fechar" title="Fechar">✕</button></div>` +
      `<div class="bau-area"><div class="inv-abas">${abas}</div>` +
      `<div class="bau-corpo">` +
      `<div class="bau-col"><h4>Mochila · ${pAt}/${pMx} kg</h4>${linhasBau(moch, 'guardar')}</div>` +
      `<div class="bau-col"><h4>Baú · ${pesoTxt(pesoBau())}</h4>${linhasBau(bau, 'pegar')}</div>` +
      `</div></div>`;
  }

  function guardarNoBau(id, tudo) {
    const tem = Inventario.qtd(id);
    if (!ITENS[id] || tem <= 0) return;
    const q = tudo ? tem : Math.min(tem, passo(id));
    const n = Inventario.remover(id, q);
    if (n > 0) bau[id] = (bau[id] || 0) + n;
    feedback(n > 0 ? `Guardou ${qtdItemTxt(id, n)} de ${ITENS[id].nome} no baú.` : '', false);
    desenhaCena();
    desenhaBau();
  }

  function pegarDoBau(id, tudo) {
    const tem = bau[id] || 0;
    if (!ITENS[id] || tem <= 0) return;
    const q = tudo ? tem : Math.min(tem, passo(id));
    const n = Inventario.adicionar(id, q);
    if (n > 0) {
      bau[id] = tem - n;
      if (bau[id] <= 0) delete bau[id];
    }
    if (n <= 0) feedback('Sem capacidade de peso livre na mochila.', true);
    else if (n < q) feedback(`Pegou ${qtdItemTxt(id, n)} de ${ITENS[id].nome}: a mochila encheu.`, true);
    else feedback(`Pegou ${qtdItemTxt(id, n)} de ${ITENS[id].nome}.`, false);
    desenhaCena();
    desenhaBau();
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
      `<image href="acampamento/chao.jpg" x="-480" y="-270" width="2880" height="1620" preserveAspectRatio="none"/>` +
      `<g id="a-estacoes"></g><g id="a-rotulos"></g></svg>` +
      `<div id="a-recursos"></div>` +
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
    painel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('bp-fechar')) return fechaPainel();
      if (b.dataset.previa) { previa = +b.dataset.previa; return desenhaPainel(); }
      if (b.dataset.melhorar) { feedback(''); detalhe = { tipo: 'melhorar' }; previa = niveis[sel] + 1; return desenhaPainel(); }
      if (b.dataset.nivel) { feedback(''); escolhaProd = 0; detalhe = { tipo: 'receita', nivel: +b.dataset.nivel, i: +b.dataset.i }; return desenhaPainel(); }
      if (b.dataset.escolha !== undefined) { escolhaProd = +b.dataset.escolha; return desenhaPainel(); }
      if (b.dataset.acaoMelhorar) return executarMelhoria();
      if (b.dataset.acaoCriar) return executarCriar();
      if (b.dataset.queimar) return executarQueimar(b.dataset.queimar);
      if (b.dataset.dormir) return executarDormir(b.dataset.dormir);
      if (b.dataset.ler) return executarLer(b.dataset.ler);
      if (b.dataset.cofre) return executarArrombarCofre(b.dataset.cofre);
      if (b.dataset.baucat) { catBau = b.dataset.baucat; return desenhaBau(); }
      if (b.dataset.guardar) return guardarNoBau(b.dataset.guardar, false);
      if (b.dataset.guardartudo) return guardarNoBau(b.dataset.guardartudo, true);
      if (b.dataset.pegar) return pegarDoBau(b.dataset.pegar, false);
      if (b.dataset.pegartudo) return pegarDoBau(b.dataset.pegartudo, true);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !aberto) return;
      if (!painel.hidden) fechaPainel(); else fechar();
    });
    if (globalThis.Inventario) {
      Inventario.ouvir(() => {
        if (!aberto) return;
        atualizaHudRecursos();
        if (!painel.hidden) desenhaPainel();
      });
    }
  }

  globalThis.Acampamento = {
    iniciar, abrir, fechar, alternar,
    niveis, recursos,
    get bomDescanso() { return Tempo.minutos < bomDescansoAte ? bomDescansoNivel : 0; },
    get aberto() { return aberto; },
    get bau() { return { ...bau }; },
    exportar() { return { niveis: { ...niveis }, recursos: { ...recursos }, bomDescansoAte, bomDescansoNivel, bau: { ...bau } }; },
    importar(d) {
      if (!d) return;
      for (const id in niveis) if (d.niveis && Number.isFinite(d.niveis[id])) niveis[id] = Math.max(0, Math.min(max(id), d.niveis[id]));
      for (const k in recursos) if (d.recursos && Number.isFinite(d.recursos[k])) recursos[k] = d.recursos[k];
      bomDescansoAte = Number(d.bomDescansoAte) || 0;
      bomDescansoNivel = Number(d.bomDescansoNivel) || 0;
      for (const k in bau) delete bau[k];
      for (const id in d.bau || {}) if (ITENS[id] && d.bau[id] > 0) bau[id] = d.bau[id];
      if (aberto) { desenhaCena(); atualizaHudRecursos(); }
    }
  };
})();
