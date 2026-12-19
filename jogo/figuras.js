// Figuras dos veículos e do sobrevivente (img/veiculos/*.webp, fundo transparente, todas viradas para a direita).
// Usadas nos veículos estacionados do mapa e na cena do acampamento.
//
//   Figuras.grupo()                 -> o que está com você agora: { id, reboque, costas, levado }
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

  // Acampamento (palco 1920 x 1100): pessoa e veículos na mesma escala, PX_M pixels por metro.
  // Comprimento de cada veículo em metros (pessoa: altura). Mi-8 (18,3 m) não cabe no palco: fica menor que o real.
  const PX_M = 62;
  const METROS = {
    bicicleta: 1.75, bicicleta_carrinho: 2.6, carrinho_motorizado: 2.4, motocicleta: 2.2,
    zaz968: 3.76, vaz2101: 4.07, gaz24: 4.74, volga_preto: 4.74, uaz469: 4.03, uaz452: 4.36,
    gaz66: 5.66, zil130: 6.68, bav485: 9.54, kamaz: 7.44, kraz255: 8.65,
    jangada: 3.0, barco_motor: 4.0, carretinha: 2.0
  };
  const ALTURA_PESSOA = 1.75;
  const CAMP = { pe: Math.round(ALTURA_PESSOA * PX_M / asp('pe')), mi8: 900 };
  for (const [id, m] of Object.entries(METROS)) CAMP[id] = Math.round(m * PX_M);
  // lugares livres do palco do acampamento (x do meio, y do chão, largura máxima)
  const LUGAR_B = [1248, 648, 250]; // entre a Fogueira e a Cozinha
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
      reboque: barco && !costas ? barco.id : null, // vai com o veículo a motor (no camp fica no chão)
      costas: barco && costas ? barco.id : null,   // jangada nas costas
      levado: veic ? veic.id : null                // veículo pequeno no caminhão
    };
  }
  const chave = (g) => [g.id, g.reboque, g.costas, g.levado].join('|');

  // ---------------------------------------------------------------- mapa
  const img = (id, w, cls = '', est = '') =>
    `<img class="${cls}" src="${src(id)}" width="${w}" height="${Math.round(w * asp(id))}" alt="" draggable="false"${est ? ` style="${est}"` : ''}>`;

  const htmlEstacionado = (id) => img(id, Math.round((MAPA[id] || 60) * 0.8), 'foto');

  // ---------------------------------------------------------------- acampamento
  const sombra = (cx, y, w) => `<ellipse cx="${cx}" cy="${y}" rx="${Math.round(w * 0.52)}" ry="${Math.round(Math.max(14, w * 0.07))}" fill="url(#a-sombra)" opacity=".9"/>`;
  function figura(id, x, y, w) {
    const h = Math.round(w * asp(id));
    return sombra(x + w / 2, y - 4, w) + `<image href="${src(id)}" x="${Math.round(x)}" y="${Math.round(y - h)}" width="${w}" height="${h}"/>`;
  }
  // grupo do acampamento: o veículo em uso (ou você a pé) no fundo, em (cx, y); com veículo você fica em pé na frente
  // dele, à direita; a jangada nas costas fica no chão ao lado; o veículo levado pelo caminhão fica entre a Fogueira e a
  // Cozinha; o barco que vai junto fica no chão ali também, ou entre a Bancada e a Fogueira quando o lugar já tem veículo.
  const LUGAR_JOGADOR = [1185, 412];
  function svgCamp(g, cx, y) {
    const out = [];
    const wm = CAMP[g.id] || 300;
    const esq = cx - wm / 2;
    out.push({ y, svg: `<g class="figura-veic">${figura(g.id, esq, y, wm)}</g>` });
    if (g.id !== 'pe') {
      const [jx0, jy] = LUGAR_JOGADOR, wp = CAMP.pe;
      const jx = Math.min(jx0, cx + wm / 2 + 30); // perto da frente do veículo
      out.push({ y: jy, svg: `<g class="figura-veic">${figura('pe', jx - wp / 2, jy, wp)}</g>` });
    }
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
      const wb = Math.min(rmax, CAMP[g.reboque] || 200);
      out.push({ y: ry, svg: `<g class="figura-veic">${figura(g.reboque, rx - wb / 2, ry, wb)}</g>` });
    }
    return out;
  }

  globalThis.Figuras = { grupo, chave, htmlEstacionado, svgCamp, src, MAPA, CAMP };
})();
