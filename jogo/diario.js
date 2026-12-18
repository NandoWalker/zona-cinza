// Diário de sobrevivência: registro cronológico automático das ações na Zona + bloco de notas do jogador.
(function () {
  'use strict';

  const MAX_REGISTROS = 180;
  const registros = [];
  let notas = '';
  let raiz, caixa, aberto = false, aba = 'registros', filtro = 'todos';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ROTULOS = {
    todos: 'Todos',
    saque: 'Busca & Loot',
    viagem: 'Viagem',
    combate: 'Combate',
    acampamento: 'Acampamento',
    personagem: 'Evolução',
    perigo: 'Alertas'
  };

  function carregarNotas() {
    try { notas = localStorage.getItem('sinal_vostok_notas') || ''; } catch (_) { notas = ''; }
  }

  function salvarNotas(txt) {
    notas = txt;
    try { localStorage.setItem('sinal_vostok_notas', notas); } catch (_) {}
  }

  function registrar(texto, tipo) {
    if (!texto) return;
    const hora = globalThis.Tempo ? Tempo.texto() : 'Dia 1, 08:00';
    registros.unshift({ hora, texto: String(texto), tipo: tipo || 'viagem' });
    if (registros.length > MAX_REGISTROS) registros.length = MAX_REGISTROS;
    if (aberto && aba === 'registros') desenhar();
  }

  function desenhar() {
    if (!caixa) return;
    let abasHtml =
      `<button class="inv-aba${aba === 'registros' ? ' sel' : ''}" data-aba="registros">Registros da Zona (${registros.length})</button>` +
      `<button class="inv-aba${aba === 'notas' ? ' sel' : ''}" data-aba="notas">Caderno de Anotações</button>`;

    let corpo = '';
    if (aba === 'registros') {
      let filtros = '';
      for (const [k, nome] of Object.entries(ROTULOS)) {
        filtros += `<button class="inv-aba${filtro === k ? ' sel' : ''}" data-filtro="${k}">${esc(nome)}</button>`;
      }
      const lista = filtro === 'todos' ? registros : registros.filter((r) => r.tipo === filtro);
      let linhas = '';
      if (!lista.length) {
        linhas = '<div class="inv-vazio">Nenhum registro nesta categoria ainda.</div>';
      } else {
        for (const r of lista) {
          linhas += `<div class="diario-linha t-${esc(r.tipo)}">` +
            `<span class="diario-hora">${esc(r.hora)}</span>` +
            `<span class="diario-txt">${esc(r.texto)}</span>` +
          `</div>`;
        }
      }
      corpo = `<div class="diario-filtros">${filtros}</div><div class="diario-lista">${lista.length ? Paginas.lista('diario:' + filtro, '', linhas) : linhas}</div>`;
    } else {
      corpo = `<div class="diario-notas-wrap">` +
        `<p class="bp-sub">Anote coordenadas de veículos quebrados, estoques largados em cidades ou planos de rota:</p>` +
        `<textarea id="diario-txt" placeholder="Ex.: Posto Dytiatky — deixei peças pesadas na garagem...">${esc(notas)}</textarea>` +
      `</div>`;
    }

    caixa.innerHTML =
      `<div class="inv-cab">` +
        `<div><h2>Diário de Campo</h2><div class="inv-moch">${globalThis.Tempo ? esc(Tempo.texto()) : ''}</div></div>` +
        `<div></div>` +
        `<button class="bp-fechar" data-fechar="1" title="Fechar">✕</button>` +
      `</div>` +
      `<div class="inv-abas">${abasHtml}</div>` +
      `<div class="diario-corpo">${corpo}</div>`;

    Paginas.aplicar(caixa);
    const ta = caixa.querySelector('#diario-txt');
    if (ta) ta.addEventListener('input', () => salvarNotas(ta.value));
  }

  function abrir() {
    if (aberto) return;
    if (globalThis.fecharMenus) globalThis.fecharMenus('diario');
    aberto = true;
    raiz.hidden = false;
    document.body.classList.add('modal-aberto');
    Viagem.pausar(true);
    desenhar();
    const b = document.querySelector('#rodape [data-menu="diario"]');
    if (b) b.classList.add('ativo');
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    raiz.hidden = true;
    document.body.classList.remove('modal-aberto');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
    const b = document.querySelector('#rodape [data-menu="diario"]');
    if (b) b.classList.remove('ativo');
  }

  const alternar = () => (aberto ? fechar() : abrir());

  function iniciar() {
    carregarNotas();
    registrar('Chegada ao Posto Dytiatky, no limite sul da Zona de Exclusão.', 'viagem');
    raiz = document.getElementById('diario');
    raiz.innerHTML = '<div class="modal-fundo"></div><div class="modal-painel" id="diario-painel"></div>';
    caixa = raiz.querySelector('#diario-painel');
    raiz.querySelector('.modal-fundo').addEventListener('click', fechar);
    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.fechar) return fechar();
      if (b.dataset.aba) { aba = b.dataset.aba; return desenhar(); }
      if (b.dataset.filtro) { filtro = b.dataset.filtro; return desenhar(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aberto) fechar();
    });
  }

  globalThis.Diario = {
    iniciar, abrir, fechar, alternar, registrar,
    get aberto() { return aberto; },
    get registros() { return registros.slice(); },
    exportar() { return { registros: registros.slice() }; },
    importar(d) {
      if (!d || !Array.isArray(d.registros)) return;
      registros.length = 0;
      registros.push(...d.registros.slice(0, MAX_REGISTROS));
      if (aberto) desenhar();
    }
  };
})();
