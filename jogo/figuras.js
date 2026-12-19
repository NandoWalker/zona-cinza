// Figuras dos veículos, do sobrevivente e da carretinha (img/veiculos/*.webp, fundo transparente, todas viradas
// para a direita). Usadas no marcador do mapa (você e veículos estacionados) e na cena do acampamento.
//
//   Figuras.grupo()                 -> o que está com você agora: { id, reboque, costas, levado }
//   Figuras.htmlJogador(estado)     -> HTML do marcador do jogador no mapa
//   Figuras.htmlEstacionado(id)     -> HTML da figura de um veículo estacionado no mapa
//   Figuras.svgCamp(grupo, cx, y)   -> [{ y, svg }] para a cena do acampamento (ordenar por y)
(function () {
  'use strict';

  const PASTA = 'img/veiculos/';
  const src = (id) => PASTA + id + '.webp';

  // altura das imagens (todas têm 640 px de largura)
  const ALT = {
    barco_motor: 221, bav485: 242, bicicleta: 390, bicicleta_carrinho: 287, carretinha: 303, carrinho_motorizado: 317,
    gaz24: 286, gaz66: 332, jangada: 289, kamaz: 318, kraz255: 298, mi8: 248, motocicleta: 372, pe: 976, uaz452: 395,
    uaz469: 352, vaz2101: 324, volga_preto: 265, zaz968: 347, zil130: 268
  };
  const asp = (id) => (ALT[id] || 320) / 640;

  // largura de cada figura no acampamento (palco 1920 x 1100) e no mapa (px): tamanhos relativos entre si
  const CAMP = {
    pe: 120, bicicleta: 240, bicicleta_carrinho: 360, carrinho_motorizado: 370, motocicleta: 290,
    zaz968: 350, vaz2101: 370, gaz24: 390, volga_preto: 390, uaz469: 360, uaz452: 380,
    gaz66: 440, zil130: 460, bav485: 480, kamaz: 480, kraz255: 480, mi8: 520,
    jangada: 230, barco_motor: 230, carretinha: 180
  };
  // lugares livres do palco do acampamento (x do meio, y do chão, largura máxima)
  const LUGAR_B = [1248, 648, 200]; // entre a Fogueira e a Cozinha
  const LUGAR_D = [706, 566, 165];  // entre a Bancada e a Fogueira
  const MAPA = {
    pe: 30, bicicleta: 48, bicicleta_carrinho: 68, carrinho_motorizado: 68, motocicleta: 52,
    zaz968: 60, vaz2101: 62, gaz24: 64, volga_preto: 64, uaz469: 60, uaz452: 62,
    gaz66: 70, zil130: 74, bav485: 78, kamaz: 78, kraz255: 78, mi8: 96,
    jangada: 52, barco_motor: 62, carretinha: 38
  };

  const PEDAL = new Set(['bicicleta', 'bicicleta_carrinho']);
  const BARCOS = globalThis.VEIC_BARCOS || ['jangada', 'barco_motor'];

  // O que está com você: veículo em uso (ou a pé) e o que vai junto dele
  function grupo() {
    const fr = globalThis.Inventario ? Inventario.frota : [];
    const a = fr.find((v) => v.emUso);
    const id = a ? a.id : 'pe';
    const uidLeva = a ? a.uid : 'pe';
    const junto = fr.filter((v) => v.em === uidLeva);
    const barco = junto.find((v) => BARCOS.includes(v.id));
    const veic = junto.find((v) => !BARCOS.includes(v.id));
    const costas = id === 'pe' || PEDAL.has(id);
    return {
      id,
      reboque: barco && !costas ? barco.id : null, // na carretinha
      costas: barco && costas ? barco.id : null,   // jangada nas costas
      levado: veic ? veic.id : null                // veículo pequeno no caminhão
    };
  }
  const chave = (g) => [g.id, g.reboque, g.costas, g.levado].join('|');

  // ---------------------------------------------------------------- mapa
  function animacao(e) {
    if (e.agua) return 'balanca';
    if (!e.andando) return '';
    if (e.id === 'pe') return 'passo';
    if (PEDAL.has(e.id)) return 'pedal';
    if (e.id === 'mi8') return 'voo';
    return 'motor';
  }
  const img = (id, w, cls = '', est = '') =>
    `<img class="${cls}" src="${src(id)}" width="${w}" height="${Math.round(w * asp(id))}" alt="" draggable="false"${est ? ` style="${est}"` : ''}>`;

  // estado: { id, reboque, barcoAgua, agua, andando, esq }
  function htmlJogador(e) {
    let corpo;
    if (e.agua && e.barcoAgua) {
      // na água em cima do barco: o barco embaixo, você (ou a moto/bicicleta) em cima
      const wb = MAPA[e.barcoAgua], hb = Math.round(wb * asp(e.barcoAgua));
      const wc = Math.min(MAPA[e.id], Math.round(wb * 0.62)), hc = Math.round(wc * asp(e.id));
      const base = Math.round(hb * 0.38);
      corpo = `<span class="nave" style="width:${wb}px;height:${Math.max(hb, base + hc)}px">` +
        img(e.id, wc, 'em-cima', `bottom:${base}px`) + img(e.barcoAgua, wb, 'sob') + `</span>`;
    } else {
      corpo = (e.reboque && !e.agua ? reboqueHtml(e.reboque, MAPA.carretinha) : '') + img(e.id, MAPA[e.id] || 60, 'corpo');
    }
    return `<span class="pulso"></span><span class="vira${e.esq ? ' esq' : ''}"><span class="mexe ${animacao(e)}">${corpo}</span></span>`;
  }
  function reboqueHtml(barco, w) {
    const h = Math.round(w * asp('carretinha'));
    const wb = Math.round(w * 1.05), hb = Math.round(wb * asp(barco));
    const base = Math.round(h * 0.5);
    return `<span class="reboque" style="width:${w}px;height:${Math.max(h, base + hb)}px">` +
      img('carretinha', w, 'carreta') + img(barco, wb, 'carga', `bottom:${base}px`) + `</span>`;
  }
  const htmlEstacionado = (id) => img(id, Math.round((MAPA[id] || 60) * 0.8), 'foto');

  // ---------------------------------------------------------------- acampamento
  const sombra = (cx, y, w) => `<ellipse cx="${cx}" cy="${y}" rx="${Math.round(w * 0.52)}" ry="${Math.round(Math.max(14, w * 0.07))}" fill="url(#a-sombra)" opacity=".9"/>`;
  function figura(id, x, y, w) {
    const h = Math.round(w * asp(id));
    return sombra(x + w / 2, y - 4, w) + `<image href="${src(id)}" x="${Math.round(x)}" y="${Math.round(y - h)}" width="${w}" height="${h}"/>`;
  }
  // grupo do acampamento: o veículo em uso (ou você a pé) no fundo, em (cx, y); a jangada nas costas fica no chão
  // ao lado; o veículo levado pelo caminhão fica estacionado entre a Fogueira e a Cozinha; a carretinha com o barco
  // fica ali também, ou entre a Bancada e a Fogueira quando o lugar já tem um veículo.
  function svgCamp(g, cx, y) {
    const out = [];
    const wm = CAMP[g.id] || 300;
    const esq = cx - wm / 2;
    out.push({ y, svg: `<g class="figura-veic">${figura(g.id, esq, y, wm)}</g>` });
    if (g.costas) {
      const wj = CAMP[g.costas], yj = y - 20;
      out.push({ y: yj, svg: `<g class="figura-veic">${figura(g.costas, esq - wj * 0.8, yj, wj)}</g>` });
    }
    if (g.levado) {
      const [lx, ly, lmax] = LUGAR_B;
      const wl = Math.min(lmax, CAMP[g.levado] || 260);
      out.push({ y: ly, svg: `<g class="figura-veic">${figura(g.levado, lx - wl / 2, ly, wl)}</g>` });
    }
    if (g.reboque) {
      const [rx, ry, rmax] = g.levado ? LUGAR_D : LUGAR_B;
      const wt = Math.min(rmax, CAMP.carretinha), ht = Math.round(wt * asp('carretinha'));
      const xt = rx - wt / 2;
      const wb = Math.round(wt * 1.08), hb = Math.round(wb * asp(g.reboque));
      out.push({
        y: ry, svg: `<g class="figura-veic">${sombra(rx, ry - 4, wt)}` +
          `<image href="${src('carretinha')}" x="${Math.round(xt)}" y="${Math.round(ry - ht)}" width="${wt}" height="${ht}"/>` +
          `<image href="${src(g.reboque)}" x="${Math.round(xt - (wb - wt) / 2)}" y="${Math.round(ry - ht * 0.5 - hb)}" width="${wb}" height="${hb}"/></g>`
      });
    }
    return out;
  }

  globalThis.Figuras = { grupo, chave, htmlJogador, htmlEstacionado, svgCamp, src, MAPA, CAMP };
})();
