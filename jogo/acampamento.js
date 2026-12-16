// Tela do acampamento: o acampamento vai junto com o personagem e abre em qualquer lugar.
// Cena 2D fixa com as estações (BANCADAS) desenhadas conforme o nível (ArteAcampamento).
// Clicar numa estação abre o painel: receitas por nível e o custo para melhorar.
// Enquanto o acampamento está aberto, a caminhada fica parada.
//
//   Acampamento.abrir() / fechar() / alternar()
//   Acampamento.niveis -> nível atual de cada estação (começa em BANCADAS[id].inicial)
(function () {
  'use strict';

  // Lugar de cada estação no palco de 1920 x 1100 (x do meio, y do chão).
  const LUGAR = {
    gerador: [255, 395], bancada: [655, 390], leitura: [1055, 390], descanso: [1410, 390], estufa: [1758, 390],
    fundicao: [430, 690], fogueira: [960, 690], cozinha: [1545, 700],
    curtume: [545, 1000], quimica: [960, 1000], alambique: [1375, 1000]
  };
  const ESCALA = 0.95;

  const niveis = {};
  for (const id in BANCADAS) niveis[id] = BANCADAS[id].inicial;

  let raiz, cena, painel, fundo, aberto = false, sel = null, previa = 1, detalhe = null;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const max = (id) => BANCADAS[id].niveis.length;

  // Sem inventário ainda: o personagem não tem nenhum item.
  const quantidade = () => 0;

  // 'Lenha x10 + Machado' -> [{ nome: 'Lenha', qtd: 10 }, { nome: 'Machado', ferramenta: true }]
  function itens(txt) {
    if (!txt) return [];
    return txt.split(' + ').map((p) => {
      const m = p.trim().match(/^(.*?)\s+x(\d+)$/);
      return m ? { nome: m[1], qtd: +m[2] } : { nome: p.trim(), ferramenta: true };
    });
  }

  function tempo(min) {
    if (min === null || min === undefined) return 'a definir';
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60), m = min % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }

  // ---------------------------------------------------------------- cena
  function desenhaCena() {
    const ordem = Object.keys(LUGAR).sort((a, b) => LUGAR[a][1] - LUGAR[b][1] || LUGAR[a][0] - LUGAR[b][0]);
    let est = '', rot = '';
    for (const id of ordem) {
      const [x, y] = LUGAR[id], n = niveis[id];
      const [w, h] = ArteAcampamento.caixa[id];
      est += `<g class="estacao" data-id="${id}" transform="translate(${x} ${y}) scale(${ESCALA})">` +
        `<rect class="alvo" x="${-w / 2}" y="${-h}" width="${w}" height="${h + 20}" fill="transparent"/>` +
        `<g class="arte">${ArteAcampamento.desenhar(id, n)}</g></g>`;
      const nome = BANCADAS[id].nome, nv = n > 0 ? `Nv ${n}` : 'Construir';
      const wn = nome.length * 11.4 + 24, wv = nv.length * 10.4 + 18, wt = wn + wv;
      rot += `<g class="rotulo${n > 0 ? '' : ' vazio'}" data-id="${id}" transform="translate(${x - wt / 2} ${y + 32})">` +
        `<rect class="r-nome" width="${wt}" height="30" rx="4"/>` +
        `<rect class="r-nv" x="${wn}" width="${wv}" height="30" rx="4"/>` +
        `<text x="12" y="21">${esc(nome)}</text><text class="t-nv" x="${wn + 9}" y="21">${nv}</text></g>`;
    }
    cena.querySelector('#a-estacoes').innerHTML = est;
    cena.querySelector('#a-rotulos').innerHTML = rot;
  }

  // ---------------------------------------------------------------- painel da estação
  function abrePainel(id) {
    sel = id;
    previa = Math.max(1, niveis[id]);
    detalhe = niveis[id] < max(id) ? { tipo: 'melhorar' } : null;
    if (!detalhe) {
      const r = primeiraReceita(id);
      detalhe = r ? { tipo: 'receita', nivel: r[0], i: r[1] } : null;
    }
    if (detalhe && detalhe.tipo === 'melhorar') previa = niveis[id] + 1;
    desenhaPainel();
    painel.hidden = false;
    fundo.hidden = false;
  }

  function primeiraReceita(id) {
    const nv = BANCADAS[id].niveis;
    for (let k = 0; k < nv.length; k++) if (nv[k].receitas.length) return [k + 1, 0];
    return null;
  }

  function fechaPainel() { painel.hidden = true; fundo.hidden = true; sel = null; }

  function desenhaPainel() {
    const B = BANCADAS[sel], n = niveis[sel], M = max(sel);
    const [w, h] = ArteAcampamento.caixa[sel];
    // cabeçalho: desenho da estação no nível escolhido e os níveis para ver a aparência
    let pips = '';
    for (let k = 1; k <= M; k++) pips += `<button class="pip${k === previa ? ' sel' : ''}${k <= n ? ' feito' : ''}" data-previa="${k}">${k}</button>`;
    let html = `<div class="bp-cab">` +
      `<svg class="bp-arte" viewBox="${-w / 2 - 20} ${-h - 10} ${w + 40} ${h + 50}">${ArteAcampamento.defs()}${ArteAcampamento.desenhar(sel, previa)}</svg>` +
      `<div class="bp-tit"><h2>${esc(B.nome)}</h2>` +
      `<div class="bp-nv">${n > 0 ? `Nível ${n} de ${M}` : 'Não construída'}</div>` +
      `<p>${esc(B.info)}</p>` +
      `<div class="bp-pips"><span>Aparência por nível:</span>${pips}</div></div>` +
      `<button class="bp-fechar" title="Fechar">✕</button></div>`;

    // lista: melhorar + receitas por nível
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

  function listaItens(arr) {
    if (!arr.length) return '';
    return '<ul class="bp-mat">' + arr.map((it) => {
      if (it.ferramenta) return `<li><span>${esc(it.nome)}</span><span class="q falta">ferramenta</span></li>`;
      const tem = quantidade(it.nome);
      return `<li><span>${esc(it.nome)}</span><span class="q${tem >= it.qtd ? '' : ' falta'}">${tem}/${it.qtd}</span></li>`;
    }).join('') + '</ul>';
  }

  const completo = (arr) => arr.length > 0 && arr.every((it) => it.ferramenta ? false : quantidade(it.nome) >= it.qtd);

  function desenhaDetalhe() {
    if (!detalhe) return '';
    const B = BANCADAS[sel], n = niveis[sel];
    if (detalhe.tipo === 'melhorar') {
      const alvo = n + 1, c = B.niveis[alvo - 1].custo || {};
      const mat = itens(c.materiais);
      let o = `<h3>${n > 0 ? `Melhorar para nível ${alvo}` : 'Construir'}</h3>`;
      o += '<div class="bp-linhas">';
      o += `<div><span>Sobrevivente</span><b>${c.sobrevivente ? 'nível ' + c.sobrevivente : 'a definir'}</b></div>`;
      o += `<div><span>Tempo</span><b>${tempo(c.tempo)}</b></div>`;
      if (c.requer) o += `<div><span>Requer</span><b>${esc(c.requer)}</b></div>`;
      o += '</div>';
      o += '<h4>Materiais</h4>' + (mat.length ? listaItens(mat) : '<p class="bp-vazio">Materiais a definir.</p>');
      if (c.obs) o += `<p class="bp-obs">${esc(c.obs)}</p>`;
      const pode = completo(mat) && !mat.some((it) => it.ferramenta);
      o += `<button class="bp-acao" disabled>${n > 0 ? 'Melhorar' : 'Construir'}</button>`;
      if (!pode) o += `<div class="bp-falta">${mat.length ? 'Faltam materiais.' : ''}</div>`;
      return o;
    }
    const r = B.niveis[detalhe.nivel - 1].receitas[detalhe.i];
    const ing = itens(r.ingredientes);
    let o = `<h3>${esc(r.nome)}</h3><div class="bp-sub">Nível ${detalhe.nivel}${detalhe.nivel > n ? ' · bloqueado' : ''}</div>`;
    o += `<p>${esc(r.descricao)}</p>`;
    o += '<h4>Ingredientes</h4>' + (ing.length ? listaItens(ing) : '<p class="bp-vazio">Ingredientes a definir.</p>');
    o += '<button class="bp-acao" disabled>Criar</button>';
    if (detalhe.nivel > n) o += `<div class="bp-falta">Libera no nível ${detalhe.nivel}.</div>`;
    else if (ing.length) o += '<div class="bp-falta">Faltam materiais.</div>';
    return o;
  }

  // ---------------------------------------------------------------- abrir e fechar
  function abrir() {
    if (aberto) return;
    if (globalThis.Inventario && Inventario.aberto) Inventario.fechar();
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
    Viagem.pausar(false);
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
      `<button id="a-fechar" title="Fechar acampamento">✕</button>` +
      `<div id="bp-fundo" hidden></div><div id="bancada-painel" hidden></div>`;
    cena = raiz.querySelector('#a-cena');
    painel = raiz.querySelector('#bancada-painel');
    fundo = raiz.querySelector('#bp-fundo');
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
      if (b.dataset.melhorar) { detalhe = { tipo: 'melhorar' }; previa = niveis[sel] + 1; return desenhaPainel(); }
      if (b.dataset.nivel) { detalhe = { tipo: 'receita', nivel: +b.dataset.nivel, i: +b.dataset.i }; return desenhaPainel(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !aberto) return;
      if (!painel.hidden) fechaPainel(); else fechar();
    });
  }

  globalThis.Acampamento = { iniciar, abrir, fechar, alternar, niveis, get aberto() { return aberto; } };
})();
