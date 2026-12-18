// Menus sem rolagem: cada lista mostra só o que cabe na altura dela e ganha "◀ Página X/Y ▶" embaixo.
//   Paginas.lista(chave, classe, itensHtml) -> HTML da lista paginada (cada filho direto é um item)
//   Paginas.aplicar(elemento)              -> monta as páginas de todas as listas dentro do elemento (chamar após desenhar)
// A página de cada lista fica guardada pela chave: quando o menu se redesenha depois de um clique
// (Pegar, Usar, Criar...), a lista volta na mesma página.
(function () {
  'use strict';

  const pagina = {}; // chave -> página atual (0 = primeira)

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function lista(chave, classe, itensHtml) {
    return `<div class="pg" data-pg="${esc(chave)}">` +
      `<div class="pg-itens${classe ? ' ' + classe : ''}">${itensHtml}</div>` +
      `<div class="pg-nav" hidden><button type="button" class="pg-ant">◀</button><span></span><button type="button" class="pg-prox">▶</button></div>` +
    `</div>`;
  }

  // Índices onde começa cada página, pela posição dos itens com todos visíveis.
  function inicios(filhos, altura) {
    const ini = [0];
    let topo = 0;
    for (let i = 1; i < filhos.length; i++) {
      const f = filhos[i];
      if (f.offsetTop + f.offsetHeight - topo > altura + 0.5) {
        ini.push(i);
        topo = f.offsetTop;
      }
    }
    return ini;
  }

  function montar(pg) {
    const chave = pg.dataset.pg;
    const itens = pg.querySelector(':scope > .pg-itens');
    const nav = pg.querySelector(':scope > .pg-nav');
    const filhos = [...itens.children];
    for (const f of filhos) f.style.display = '';
    nav.hidden = true;
    if (!filhos.length || !itens.clientHeight) return;

    let ini = inicios(filhos, itens.clientHeight);
    if (ini.length > 1) {
      nav.hidden = false; // a barra de páginas ocupa espaço: recalcula
      ini = inicios(filhos, itens.clientHeight);
    }
    const total = ini.length;
    const p = Math.max(0, Math.min(pagina[chave] || 0, total - 1));
    pagina[chave] = p;
    const de = ini[p], ate = p + 1 < total ? ini[p + 1] : filhos.length;
    filhos.forEach((f, i) => { f.style.display = i >= de && i < ate ? '' : 'none'; });
    if (total <= 1) { nav.hidden = true; return; }

    nav.querySelector('span').textContent = `Página ${p + 1}/${total}`;
    const ant = nav.querySelector('.pg-ant'), prox = nav.querySelector('.pg-prox');
    ant.disabled = p === 0;
    prox.disabled = p === total - 1;
    ant.onclick = (e) => { e.stopPropagation(); pagina[chave] = p - 1; montar(pg); };
    prox.onclick = (e) => { e.stopPropagation(); pagina[chave] = p + 1; montar(pg); };
  }

  function aplicar(el) {
    if (!el) return;
    for (const pg of el.querySelectorAll('.pg')) montar(pg);
  }

  // Leva a lista para a página onde está o item (ex.: item selecionado).
  function irPara(chave, el, seletor) {
    const pg = el && [...el.querySelectorAll('.pg')].find((x) => x.dataset.pg === chave);
    if (!pg) return;
    const itens = pg.querySelector(':scope > .pg-itens');
    const filhos = [...itens.children];
    const alvo = itens.querySelector(seletor);
    const idx = alvo ? filhos.findIndex((f) => f === alvo || f.contains(alvo)) : -1;
    if (idx < 0) return;
    for (const f of filhos) f.style.display = '';
    const nav = pg.querySelector(':scope > .pg-nav');
    nav.hidden = true;
    let ini = inicios(filhos, itens.clientHeight);
    if (ini.length > 1) { nav.hidden = false; ini = inicios(filhos, itens.clientHeight); }
    let p = 0;
    while (p + 1 < ini.length && ini[p + 1] <= idx) p++;
    pagina[chave] = p;
    montar(pg);
  }

  window.addEventListener('resize', () => aplicar(document.body));

  globalThis.Paginas = { lista, aplicar, irPara };
})();
