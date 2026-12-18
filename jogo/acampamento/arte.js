// Desenho 2D das estações do acampamento, um desenho para cada nível.
// Vista de frente, um pouco de cima (aparece a frente e o tampo das coisas).
// Cada estação é desenhada em coordenadas locais: (0, 0) = chão, no meio da frente; para cima é y negativo.
//
//   ArteAcampamento.defs()            -> <defs> com gradientes e padrões (uma vez por <svg>)
//   ArteAcampamento.desenhar(id, n)   -> SVG da estação `id` no nível `n` (0 = ainda não construída)
//   ArteAcampamento.caixa[id]         -> [largura, altura] da área clicável
(function () {
  'use strict';

  const T = '#1c1711';  // contorno
  const C = {
    mad: '#9a7247', madC: '#b88c58', madE: '#6c4a2b', madEE: '#4a311c', cerne: '#caa271',
    ferro: '#7b8280', ferroC: '#a6adaa', ferroE: '#4e5453',
    ferr: '#8a5636', ferrC: '#a8704a',
    aco: '#8f9ba4', acoC: '#c5ced4', acoE: '#5b6670',
    tit: '#a9b6c6', titC: '#dde6f0',
    cobre: '#bf783c', cobreC: '#e0a267', cobreE: '#7c4420',
    tij: '#92503a', tijC: '#ad6a4c', refr: '#c3ac80', refrC: '#d8c69e',
    lona: '#66724a', lonaC: '#808c5e', lonaE: '#48522f',
    pano: '#b3a383', panoC: '#cbbd9d', panoE: '#86775c',
    couro: '#86552f', couroC: '#a8723f', couroE: '#5c3a1f',
    pele: '#c9a679', peleE: '#a07e55',
    pedra: '#7d776b', pedraC: '#a7a091', pedraE: '#555048',
    preto: '#2b2825', pretoC: '#4a4642',
    verm: '#a5432f', vermC: '#c45e45',
    amar: '#c9a33a', amarC: '#e2c060',
    verdeMil: '#55613b', verdeMilC: '#6e7c4c',
    planta: '#5c7f3a', plantaC: '#7ea04a', plantaE: '#3e5a28',
    papel: '#ddd3b8'
  };

  const n1 = (v) => Math.round(v * 10) / 10;
  const P = (d, f, w = 2.5, x = '') => `<path d="${d}" fill="${f}" stroke="${T}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
  const PL = (d, c = T, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const R = (x, y, w, h, f, o = {}) =>
    `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${o.r ? ` rx="${o.r}"` : ''} fill="${f}" stroke="${o.s || T}" stroke-width="${o.w ?? 2.5}" ${o.x || ''}/>`;
  const E = (cx, cy, rx, ry, f, o = {}) =>
    `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}" stroke="${o.s || T}" stroke-width="${o.w ?? 2.5}" ${o.x || ''}/>`;
  const L = (x1, y1, x2, y2, c = T, w = 2) =>
    `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const G = (t, s) => `<g transform="${t}">${s}</g>`;
  const somb = (cx, cy, rx, ry, o = 1) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#a-sombra)" opacity="${o}"/>`;

  // ======================================================================== peças
  // bloco com frente e tampo (y = chão da frente)
  const bloco = (x, y, w, h, p, topo, frente, o = {}) => R(x, y - h, w, h, frente, o) + R(x, y - h - p, w, p, topo, o);

  function caixote(x, y, w, h, p) {
    let s = bloco(x, y, w, h, p, C.madC, C.mad);
    const n = Math.max(2, Math.round(h / 16));
    for (let i = 1; i < n; i++) s += L(x + 3, y - h + (i * h) / n, x + w - 3, y - h + (i * h) / n, C.madEE, 1.4);
    s += R(x, y - h, 7, h, C.madE, { w: 1.6 }) + R(x + w - 7, y - h, 7, h, C.madE, { w: 1.6 });
    s += L(x + 9, y - 4, x + w - 9, y - h + 4, C.madE, 5) + L(x + 9, y - 4, x + w - 9, y - h + 4, C.madEE, 1);
    for (let i = 1; i < 3; i++) s += L(x + (i * w) / 3, y - h - p + 2, x + (i * w) / 3, y - h - 2, C.madE, 1.2);
    return s;
  }

  // cilindro em pé (barril, tambor, panela); aros em fração da altura
  function cil(cx, y, r, h, grad, topo, o = {}) {
    const ry = o.ry ?? r * 0.3;
    let s = P(`M${n1(cx - r)},${n1(y - h)} L${n1(cx - r)},${y} A${n1(r)},${n1(ry)} 0 0 0 ${n1(cx + r)},${y} L${n1(cx + r)},${n1(y - h)} Z`, `url(#${grad})`);
    for (const a of o.aros || []) s += PL(`M${n1(cx - r)},${n1(y - h * a)} A${n1(r)},${n1(ry)} 0 0 0 ${n1(cx + r)},${n1(y - h * a)}`, o.corAro || T, o.wAro || 3);
    if (topo) s += E(cx, y - h, r, ry, topo);
    return s;
  }

  const barril = (cx, y, r = 26, h = 62) =>
    cil(cx, y, r, h, 'a-cil-mad', C.madC, { aros: [0.18, 0.82], corAro: '#34302b', wAro: 4 }) +
    L(cx - r * 0.5, y - h - r * 0.22, cx + r * 0.6, y - h + r * 0.18, C.madE, 1.2) + E(cx + r * 0.35, y - h, 3, 1.6, C.madEE, { w: 1 });

  const tambor = (cx, y, grad, r = 27, h = 70, topo = '#5e6462') =>
    cil(cx, y, r, h, grad, topo, { aros: [0.33, 0.66], corAro: 'rgba(0,0,0,.45)', wAro: 2 }) +
    E(cx - r * 0.4, y - h, 4, 2, '#2a2826', { w: 1 }) + E(cx + r * 0.45, y - h + 1, 6, 2.6, '#2a2826', { w: 1 });

  function toco(cx, y, r, h) {
    let s = cil(cx, y, r, h, 'a-cil-casca', C.cerne);
    s += E(cx, y - h, r * 0.62, r * 0.18, 'none', { s: '#a07c4c', w: 1.2 }) + E(cx, y - h, r * 0.3, r * 0.09, 'none', { s: '#a07c4c', w: 1.2 });
    s += L(cx - r * 0.5, y - h * 0.7, cx - r * 0.55, y - h * 0.15, '#3a2615', 1.4) + L(cx + r * 0.35, y - h * 0.8, cx + r * 0.3, y - h * 0.3, '#3a2615', 1.4);
    return s;
  }

  // tora deitada: corte à esquerda
  function tora(x, y, len, r) {
    let s = P(`M${x},${y - 2 * r} L${x + len},${y - 2 * r} A${r * 0.45},${r} 0 0 1 ${x + len},${y} L${x},${y} Z`, 'url(#a-tora)');
    s += L(x + len * 0.25, y - r * 1.4, x + len * 0.6, y - r * 1.45, '#3a2615', 1.3) + L(x + len * 0.4, y - r * 0.6, x + len * 0.8, y - r * 0.55, '#3a2615', 1.3);
    s += E(x, y - r, r * 0.45, r, C.cerne) + E(x, y - r, r * 0.25, r * 0.55, 'none', { s: '#a07c4c', w: 1.1 });
    return s;
  }

  // pilha de lenha: n toras em pirâmide
  function pilhaLenha(x, y, n, r = 11, len = 64) {
    let s = somb(x + len / 2, y, len * 0.75, 12, 0.8);
    let fila = 0, resta = n, base = Math.min(4, Math.ceil(Math.sqrt(2 * n + 0.25) - 0.5) + 1);
    const filas = [];
    while (resta > 0) { const k = Math.min(resta, Math.max(1, base - fila)); filas.push(k); resta -= k; fila++; }
    filas.forEach((k, f) => {
      for (let i = 0; i < k; i++) {
        const cx = x + (i - (k - 1) / 2) * r * 1.0, cy = y - f * r * 1.75;
        s += tora(cx - r * 0.2 + (f % 2) * 3, cy, len, r);
      }
    });
    return s;
  }

  function pedra(x, y, r, cor = 'url(#a-pedra)') {
    return P(`M${n1(x - r)},${y} Q${n1(x - r * 1.05)},${n1(y - r * 1.1)} ${n1(x - r * 0.1)},${n1(y - r * 1.1)} Q${n1(x + r * 1.05)},${n1(y - r * 1.05)} ${n1(x + r)},${n1(y - r * 0.1)} Q${n1(x + r * 0.3)},${n1(y + r * 0.3)} ${n1(x - r)},${y} Z`, cor, 2);
  }

  function saco(x, y, w, h, cor = C.pano, rotulo) {
    let s = somb(x, y, w * 0.6, 7, 0.8);
    s += P(`M${x - w / 2},${y} C${x - w / 2 - 8},${y - h * 0.5} ${x - w * 0.42},${y - h * 0.86} ${x - w * 0.14},${y - h * 0.86} L${x + w * 0.14},${y - h * 0.86} C${x + w * 0.42},${y - h * 0.86} ${x + w / 2 + 8},${y - h * 0.5} ${x + w / 2},${y} Z`, cor);
    s += P(`M${x - w * 0.14},${y - h * 0.86} L${x - w * 0.22},${y - h} L${x + w * 0.22},${y - h} L${x + w * 0.14},${y - h * 0.86} Z`, cor, 2);
    s += L(x - w * 0.17, y - h * 0.88, x + w * 0.17, y - h * 0.88, C.madEE, 2.5);
    s += PL(`M${x - w * 0.3},${y - h * 0.5} Q${x - w * 0.1},${y - h * 0.42} ${x - w * 0.05},${y - h * 0.2}`, 'rgba(0,0,0,.25)', 2);
    if (rotulo) s += R(x - w * 0.22, y - h * 0.48, w * 0.44, h * 0.22, rotulo, { w: 1.2 });
    return s;
  }

  function panela(cx, y, r, h, grad = 'a-cil-ferro', tampa = false) {
    let s = cil(cx, y, r, h, grad, '#24211e', { ry: r * 0.32 });
    s += PL(`M${cx - r},${y - h * 0.7} q-9,0 -9,6 q0,5 9,5`, T, 2.5) + PL(`M${cx + r},${y - h * 0.7} q9,0 9,6 q0,5 -9,5`, T, 2.5);
    if (tampa) s += E(cx, y - h - 2, r + 1, r * 0.32, C.ferroC) + E(cx, y - h - 6, 4, 2.5, T, { w: 1 });
    return s;
  }

  function lata(cx, y, r = 7, h = 16, grad = 'a-cil-ferro') { return cil(cx, y, r, h, grad, '#cfd4d2', { ry: r * 0.35 }); }

  function galao(x, y, cor = C.verm) {
    let s = somb(x + 18, y, 26, 6, 0.8);
    s += R(x, y - 50, 36, 50, cor, { r: 4 }) + R(x + 2, y - 56, 34, 7, cor, { w: 2 });
    s += P(`M${x + 6},${y - 56} l0,-8 l14,0 l0,8`, 'none', 2.5) + R(x + 26, y - 62, 7, 7, '#2e2b28', { w: 1.5 });
    s += PL(`M${x + 6},${y - 42} L${x + 30},${y - 8} M${x + 30},${y - 42} L${x + 6},${y - 8}`, 'rgba(0,0,0,.28)', 2.5);
    return s;
  }

  function bateria(x, y, w = 40, h = 26) {
    let s = bloco(x, y, w, h, 10, C.pretoC, C.preto);
    s += R(x + 5, y - h - 14, 7, 5, C.verm, { w: 1.3 }) + R(x + w - 12, y - h - 14, 7, 5, '#1d1d1d', { w: 1.3 });
    s += R(x + 6, y - h + 7, w - 12, 8, C.amar, { w: 1 });
    return s;
  }

  function cilGas(cx, y, r, h, grad) {
    let s = cil(cx, y, r, h, grad, null);
    s += P(`M${cx - r},${y - h} A${r},${r * 0.9} 0 0 1 ${cx + r},${y - h} Z`, `url(#${grad})`);
    s += R(cx - 3, y - h - r * 0.9 - 9, 6, 10, C.cobre, { w: 1.5 }) + R(cx - 7, y - h - r * 0.9 - 12, 14, 4, '#3a3632', { w: 1.2 });
    return s;
  }

  function pneu(cx, y, r) {
    return E(cx, y - r * 0.38, r, r * 0.38, '#24221f') + E(cx, y - r * 0.38 - 8, r, r * 0.38, '#34312d') + E(cx, y - r * 0.38 - 8, r * 0.55, r * 0.2, '#171512');
  }

  // lâmpada pendurada com brilho
  function lampada(x, y, fio = 30) {
    return L(x, y - fio, x, y - 8, '#1d1a16', 2) + R(x - 4, y - 10, 8, 6, '#555', { w: 1.2 }) +
      `<circle class="luz" cx="${x}" cy="${y}" r="70" fill="url(#a-luz)"/>` + `<circle cx="${x}" cy="${y}" r="6.5" fill="#fff3b8" stroke="${T}" stroke-width="1.5"/>`;
  }

  // fogo animado (escala s); brilho por baixo
  function fogo(x, y, s = 1) {
    return G(`translate(${x} ${y}) scale(${s})`,
      `<circle class="brilho" cx="0" cy="-18" r="120" fill="url(#a-brilho)"/>` +
      E(0, -2, 30, 8, '#3b1c0c', { w: 2 }) + E(0, -3, 20, 5, '#c4431b', { w: 0 }) +
      `<g class="chamas">` +
      `<path class="chama c1" d="M-26,-2 C-34,-26 -16,-36 -18,-62 C-4,-46 8,-50 6,-78 C24,-52 30,-30 24,-2 Z" fill="#d9591f" stroke="${T}" stroke-width="2"/>` +
      `<path class="chama c2" d="M-16,-2 C-22,-20 -8,-28 -8,-48 C2,-36 10,-38 10,-56 C22,-36 20,-18 16,-2 Z" fill="#f09a30"/>` +
      `<path class="chama c3" d="M-8,-2 C-12,-14 -2,-20 0,-34 C6,-22 12,-16 8,-2 Z" fill="#ffe08a"/>` +
      `</g>`);
  }

  function fumaca(x, y, s = 1) {
    let o = '';
    for (let i = 0; i < 3; i++) o += `<circle class="fumaca" style="animation-delay:${-i * 1.4}s" cx="0" cy="0" r="${10 + i * 2}" fill="#9a9a94"/>`;
    return G(`translate(${x} ${y}) scale(${s})`, o);
  }

  // anel de pedras/tijolos em volta de um ponto: metade de trás ou da frente
  function anel(cx, cy, rx, ry, n, desenho, frente) {
    let s = '';
    const itens = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      itens.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, sin: Math.sin(a), a });
    }
    itens.sort((p, q) => p.y - q.y);
    for (const it of itens) if ((it.sin > 0.05) === frente) s += desenho(it);
    return s;
  }

  // lona (telhado) de x1 a x2; frente em yF, fundo em yT
  function lonaTeto(x1, x2, yT, yF, cor = C.lona, corE = C.lonaE) {
    const m = (x1 + x2) / 2;
    let s = P(`M${x1 + 8},${yT} L${x2 - 8},${yT} L${x2 + 10},${yF} Q${m},${yF + 18} ${x1 - 10},${yF} Z`, cor);
    s += P(`M${x1 - 10},${yF} Q${m},${yF + 18} ${x2 + 10},${yF} L${x2 + 10},${yF + 10} Q${m},${yF + 30} ${x1 - 10},${yF + 10} Z`, corE, 2);
    s += PL(`M${m - 60},${yT + 4} Q${m - 50},${yF - 10} ${m - 70},${yF + 10} M${m + 50},${yT + 4} Q${m + 40},${yF - 8} ${m + 62},${yF + 12}`, 'rgba(0,0,0,.22)', 2);
    return s;
  }

  // telhado de chapa ondulada
  function chapaTeto(x1, x2, yT, yF) {
    let s = P(`M${x1 + 6},${yT} L${x2 - 6},${yT} L${x2 + 12},${yF} L${x1 - 12},${yF} Z`, 'url(#a-ondulado)');
    s += R(x1 - 14, yF, x2 - x1 + 28, 8, C.ferroE, { w: 2 });
    s += PL(`M${x1 + 40},${yT + 6} l-4,${yF - yT - 8} M${x2 - 70},${yT + 4} l3,${yF - yT - 6}`, 'rgba(120,60,30,.45)', 5);
    return s;
  }

  const poste = (x, yT, y, cor = C.madE, w = 9) => R(x - w / 2, yT, w, y - yT, cor, { w: 2 });

  // ferramentas penduradas
  const martelo = (x, y) => R(x - 2.5, y, 5, 34, C.madC, { w: 1.6 }) + R(x - 10, y - 4, 20, 9, C.ferro, { w: 1.6 });
  const serrote = (x, y) => P(`M${x},${y} l30,0 l0,10 l-30,26 Z`, C.ferroC, 1.6) + R(x - 10, y - 2, 13, 16, C.madE, { w: 1.6, r: 3 });
  const chave = (x, y) => R(x - 3, y + 8, 6, 34, C.acoC, { w: 1.6 }) + P(`M${x - 8},${y} a9,9 0 1 0 16,0 l-5,0 l0,6 l-6,0 l0,-6 Z`, C.acoC, 1.6);
  const machadinha = (x, y) => R(x - 2.5, y, 5, 38, C.madC, { w: 1.6 }) + P(`M${x + 2},${y + 2} l14,-4 q4,10 0,20 l-14,-4 Z`, C.ferroC, 1.6);
  const alicate = (x, y) => PL(`M${x - 5},${y + 34} L${x},${y + 8} L${x + 5},${y + 34}`, '#7a2a20', 4) + P(`M${x - 4},${y + 8} l4,-12 l4,12 Z`, C.ferro, 1.4);
  const fuzil = (x, y) => P(`M${x},${y} l6,0 l0,74 l-6,4 Z`, C.preto, 1.5) + P(`M${x - 4},${y + 50} l14,0 l2,30 l-16,4 Z`, C.madE, 1.5);

  function livros(x, y, cores) {
    let s = '', yy = y;
    cores.forEach((c, i) => {
      const w = 40 - (i % 3) * 4, h = 8, dx = ((i * 7) % 9) - 4;
      s += R(x + dx - w / 2, yy - h, w, h, c, { w: 1.5 }) + L(x + dx - w / 2 + 3, yy - h / 2, x + dx + w / 2 - 6, yy - h / 2, 'rgba(255,240,200,.35)', 1);
      yy -= h;
    });
    return s;
  }

  // frasco de vidro com líquido (forma: 'cone' | 'bola' | 'tubo')
  function frasco(x, y, forma, cor, s = 1) {
    let o = '';
    if (forma === 'cone') {
      o += P(`M-12,0 L12,0 L4,-20 L4,-30 L-4,-30 L-4,-20 Z`, 'url(#a-vidro)', 1.8);
      o += P(`M-10.5,-2 L10.5,-2 L6,-11 L-6,-11 Z`, cor, 0);
    } else if (forma === 'bola') {
      o += `<circle cx="0" cy="-12" r="12" fill="url(#a-vidro)" stroke="${T}" stroke-width="1.8"/>` + R(-3.5, -34, 7, 12, 'url(#a-vidro)', { w: 1.6 });
      o += P(`M-10.5,-7 A12,12 0 0 0 10.5,-7 Z`, cor, 0);
    } else {
      o += R(-4, -30, 8, 30, 'url(#a-vidro)', { w: 1.6, r: 3 }) + R(-2.5, -14, 5, 13, cor, { w: 0, r: 2 });
    }
    o += L(-5, -26 + (forma === 'bola' ? 4 : 0), -5, -16, 'rgba(255,255,255,.55)', 1.5);
    return G(`translate(${x} ${y}) scale(${s})`, o);
  }

  function pote(x, y, cor, w = 16, h = 22) {
    return R(x - w / 2, y - h, w, h, 'url(#a-vidro)', { w: 1.6, r: 3 }) + R(x - w / 2 + 2, y - h * 0.62, w - 4, h * 0.6 - 1, cor, { w: 0, r: 2 }) +
      R(x - w / 2 - 1, y - h - 5, w + 2, 6, C.ferro, { w: 1.4 });
  }

  function prateleira(x, y, w, cor = C.madE) { return R(x, y, w, 7, cor, { w: 2 }) + P(`M${x + 8},${y + 7} l0,10 l10,-10`, 'none', 2) + P(`M${x + w - 8},${y + 7} l0,10 l-10,-10`, 'none', 2); }

  function cabo(d) { return PL(d, '#191714', 3.5) + PL(d, '#3b3833', 1.4); }

  function pele(x, y, w, h, cor = C.pele) {
    const d = `M${x},${y - h * 0.1} C${x + w * 0.2},${y - h * 0.2} ${x + w * 0.1},${y - h * 0.6} ${x + w * 0.05},${y - h} C${x + w * 0.35},${y - h * 0.9} ${x + w * 0.65},${y - h * 0.9} ${x + w * 0.95},${y - h} C${x + w * 0.9},${y - h * 0.6} ${x + w * 0.8},${y - h * 0.2} ${x + w},${y - h * 0.1} C${x + w * 0.65},${y} ${x + w * 0.35},${y} ${x},${y - h * 0.1} Z`;
    return P(d, cor) + E(x + w * 0.35, y - h * 0.55, w * 0.08, h * 0.06, 'rgba(90,60,30,.35)', { w: 0 }) + E(x + w * 0.62, y - h * 0.4, w * 0.1, h * 0.05, 'rgba(90,60,30,.3)', { w: 0 });
  }

  function planta(x, y, s = 1, fruto) {
    let o = PL('M0,0 L0,-26', C.plantaE, 2.5);
    o += P('M0,-8 C-16,-10 -20,-22 -18,-26 C-8,-24 -2,-16 0,-8 Z', C.planta, 1.6) + P('M0,-12 C14,-14 20,-26 18,-30 C8,-28 2,-20 0,-12 Z', C.plantaC, 1.6);
    o += P('M0,-22 C-8,-28 -6,-38 -2,-40 C4,-34 4,-28 0,-22 Z', C.plantaC, 1.6);
    if (fruto) o += `<circle cx="-9" cy="-18" r="4" fill="${fruto}" stroke="${T}" stroke-width="1.2"/><circle cx="9" cy="-24" r="3.5" fill="${fruto}" stroke="${T}" stroke-width="1.2"/>`;
    return G(`translate(${x} ${y}) scale(${s})`, o);
  }

  // estacas e corda: estação ainda não construída
  function obra(w, d = 60) {
    const x = w / 2;
    const pts = [[-x, 0], [x, 0], [x - 26, -d], [-x + 26, -d]];
    let s = P(`M${-x},${-14} L${x},${-14} L${x - 26},${-d - 14} L${-x + 26},${-d - 14} Z`, 'rgba(20,16,10,.28)', 0);
    s += PL(`M${-x},${-14} L${x},${-14} L${x - 26},${-d - 14} L${-x + 26},${-d - 14} Z`, '#d9c99a', 2.5, 'stroke-dasharray="7 6" opacity=".8"');
    const ordem = [2, 3, 0, 1];
    for (const i of ordem) {
      const [px, py] = pts[i];
      s += P(`M${px - 4},${py} L${px - 4},${py - 22} L${px},${py - 30} L${px + 4},${py - 22} L${px + 4},${py} Z`, C.madC, 2);
    }
    return s;
  }

  // ======================================================================== estações
  const A = {};

  // ------------------------------------------------------------ Bancada de Trabalho (1-10)
  A.bancada = (n) => {
    let s = somb(0, -14, 175, 36);
    const tier = n <= 2 ? 0 : n <= 6 ? 1 : 2;
    const W = [220, 270, 284][tier], yT = [-62, -90, -92][tier], p = [30, 42, 44][tier];
    const x0 = -W / 2;
    const yMeio = yT - p / 2;

    // telhado e postes de trás
    if (n >= 5) {
      s += poste(-150, -250, -48, n >= 9 ? C.ferroE : C.madE) + poste(150, -250, -48, n >= 9 ? C.ferroE : C.madE);
    }
    // painel de ferramentas
    if (n >= 4) {
      const metal = n >= 8;
      s += R(-125, -210, 250, 120, metal ? C.ferro : C.mad, { w: 2.5 });
      if (metal) for (let i = 0; i < 6; i++) s += `<circle cx="${-112 + i * 45}" cy="-200" r="2.2" fill="${C.ferroE}"/>`;
      else for (let i = 1; i < 6; i++) s += L(-123, -210 + i * 20, 123, -210 + i * 20, C.madE, 1.3);
      s += martelo(-95, -196) + serrote(-62, -190);
      if (n >= 6) s += chave(-5, -198);
      if (n >= 7) s += machadinha(25, -198) + alicate(58, -196);
      if (n >= 10) s += fuzil(90, -204) + fuzil(106, -204);
    }
    // mesa
    if (tier === 0) {
      s += toco(-75, 0, 24, -yT - 8) + toco(75, 0, 24, -yT - 8);
      s += R(x0, yT - p, W, p, C.madC) + R(x0, yT, W, 14, C.mad);
      s += L(x0 + 4, yT - p / 2, x0 + W - 4, yT - p / 2, C.madE, 1.3) + `<circle cx="${x0 + 12}" cy="${yT + 7}" r="2" fill="${T}"/><circle cx="${x0 + W - 12}" cy="${yT + 7}" r="2" fill="${T}"/>`;
    } else {
      const metal = tier === 2;
      const perna = metal ? C.ferroE : C.madE, tampo = metal ? C.acoC : C.madC, borda = metal ? C.aco : C.mad;
      // pernas de trás
      s += R(x0 + 14, yT - p + 8, 11, -yT + p - 8 - p + 4, perna, { w: 2 }) + R(x0 + W - 25, yT - p + 8, 11, -yT + p - 8 - p + 4, perna, { w: 2 });
      // prateleira de baixo
      if (n >= 4) {
        s += R(x0 + 10, -34 - p * 0.6, W - 20, p * 0.6, metal ? C.ferro : C.madE, { w: 2 }) + R(x0 + 10, -34, W - 20, 9, metal ? C.ferroE : C.mad, { w: 2 });
        // tábuas guardadas
        s += R(x0 + 30, -48, 110, 7, C.madC, { w: 1.5 }) + R(x0 + 36, -54, 104, 7, C.mad, { w: 1.5 });
        if (n >= 6) s += R(x0 + W - 90, -56, 60, 18, C.ferro, { w: 1.6 }) + L(x0 + W - 84, -47, x0 + W - 36, -47, C.ferroE, 1.2);
      }
      s += R(x0, yT - p, W, p, tampo) + R(x0, yT, W, 15, borda);
      if (!metal) for (let i = 1; i < 4; i++) s += L(x0 + 3, yT - p + (i * p) / 4, x0 + W - 3, yT - p + (i * p) / 4, C.madE, 1.1);
      else s += L(x0 + 6, yT - p + 6, x0 + W - 6, yT - p + 6, 'rgba(255,255,255,.4)', 1.5);
      if (n >= 9 && metal) for (let i = 0; i < 3; i++) s += R(x0 + 30 + i * 80, yT + 2, 50, 11, C.aco, { w: 1.5 }) + R(x0 + 50 + i * 80, yT + 5, 10, 3, T, { w: 0 });
      // pernas da frente
      s += R(x0 + 6, yT + 15, 13, -yT - 15, perna, { w: 2.2 }) + R(x0 + W - 19, yT + 15, 13, -yT - 15, perna, { w: 2.2 });
    }

    // coisas em cima da mesa
    if (n >= 1) { // sílex e machado de pedra
      s += pedra(x0 + 40, yMeio + 6, 9, 'url(#a-pedra)') + pedra(x0 + 58, yMeio + 9, 6);
      s += G(`translate(${x0 + 82} ${yMeio + 4}) rotate(-12)`, R(0, -3, 46, 6, C.madC, { w: 1.6 }) + P('M36,-3 l10,-9 l6,4 l-4,14 l-10,-3 Z', C.pedraC, 1.6) + L(34, -4, 38, 4, C.madEE, 2.5));
    }
    if (n >= 2) { // tecido, linha, pregos
      s += cil(x0 + W - 52, yMeio + 10, 14, 16, 'a-cil-pano', C.panoC, { ry: 5 }) + E(x0 + W - 52, yMeio - 6, 5, 2, C.panoE, { w: 1 });
      s += cil(x0 + W - 24, yMeio + 8, 6, 12, 'a-cil-ferro', '#cfd4d2', { ry: 2.5 });
      s += lata(x0 + 145 + (tier ? 10 : -20), yMeio + 10, 7, 14);
    }
    if (n >= 3) { // morsa
      s += R(x0 + W - 34, yT - p - 18, 28, 20, tier === 2 ? C.aco : C.madE, { w: 2 }) + R(x0 + W - 40, yT - p - 10, 8, 12, C.ferro, { w: 1.5 }) + L(x0 + W - 44, yT - p - 4, x0 + W - 52, yT - p - 4, C.ferroE, 3);
    }
    if (n >= 7) { // lâmpada
      s += cabo(`M-150,-232 Q-60,-200 0,-${n >= 9 ? 228 : 225}`);
    }
    if (n >= 8) { // máscara de solda
      s += P(`M${x0 + 120},${yMeio + 6} q14,-24 30,0 z`, '#3d4b4a', 1.8) + R(x0 + 128, yMeio - 6, 14, 5, '#202a2a', { w: 1.2 });
    }
    if (n >= 9) { // furadeira de bancada
      const fx = x0 + 22;
      s += R(fx - 4, yMeio - 70, 8, 74, C.ferroE, { w: 1.8 }) + R(fx - 14, yMeio - 2, 30, 8, C.ferro, { w: 1.8 }) + R(fx - 10, yMeio - 80, 34, 22, '#3f6a5a', { w: 2, r: 3 }) + L(fx + 18, yMeio - 58, fx + 18, yMeio - 40, C.acoC, 2.5);
    }

    // chão ao redor
    s += pilhaLenha(x0 - 56, 4, n >= 3 ? 3 : 2, 8, 44);
    if (n >= 5) s += caixote(x0 - 64, 22, 58, 44, 20);
    if (n >= 6) s += toco(W / 2 + 26, 14, 18, 28) + P(`M${W / 2 + 8},${-16} l36,0 l-4,-14 l-30,0 z`, C.ferroE, 2) + P(`M${W / 2 + 12},${-30} l-12,-4 l12,-4 z`, C.ferroE, 1.8);
    if (n >= 8) s += cilGas(W / 2 + 60, 6, 11, 66, 'a-cil-vermelho') + cilGas(W / 2 + 82, 12, 11, 60, 'a-cil-azul');
    if (n >= 10) { // caixa de ferramentas grande
      s += bloco(x0 - 30, 26, 56, 34, 18, C.vermC, C.verm) + L(x0 - 26, 26 - 17, x0 + 22, 26 - 17, '#6a2418', 1.5) + R(x0 - 12, 26 - 58, 20, 6, C.preto, { w: 1.4 });
    }

    // telhado na frente de tudo
    if (n >= 5) {
      s += n >= 9 ? chapaTeto(-168, 168, -262, -226) : lonaTeto(-160, 160, -262, -228, n >= 8 ? C.lonaE : C.lona, n >= 8 ? '#363d23' : C.lonaE);
      if (n >= 7) s += lampada(0, n >= 9 ? -200 : -195, 24);
      if (n >= 10) s += R(136, -232, 26, 16, C.ferroE, { w: 2 }) + `<circle class="luz" cx="149" cy="-216" r="58" fill="url(#a-luz)"/>` + E(149, -222, 9, 5, '#fff3b8', { w: 1.5 });
    }
    return s;
  };

  // ------------------------------------------------------------ Cozinha (1-10)
  A.cozinha = (n) => {
    let s = somb(0, -12, 175, 34);
    const balcao = n >= 3;
    // toldo: postes de trás
    if (n >= 6) s += poste(-155, -232, -46) + poste(155, -232, -46);
    // prateleira na parede de fundo
    if (n >= 5) {
      s += R(-140, -200, 140, 96, C.madE, { w: 2.2 });
      s += prateleira(-136, -170, 132) + prateleira(-136, -132, 132);
      s += panela(-110, -170, 13, 16, 'a-cil-cobre') + panela(-70, -170, 11, 13, 'a-cil-cobre') + panela(-34, -170, 9, 11, 'a-cil-cobre');
      if (n >= 8) for (let i = 0; i < 5; i++) s += pote(-118 + i * 24, -132, ['#b8432c', '#c9a33a', '#6a8a3a', '#8a3a5a', '#c56a2a'][i]);
      else s += pote(-110, -132, '#b8432c') + pote(-84, -132, '#c9a33a');
    }
    // fogão
    if (n >= 4) {
      const fx = 60;
      if (n >= 9) { // fogão de aço com forno
        s += R(fx + 42, -232, 16, 150, C.ferroE, { w: 2 }) + R(fx + 38, -240, 24, 10, C.ferro, { w: 2 });
        s += bloco(fx, 0, 100, 84, 34, C.acoC, C.aco);
        s += R(fx + 12, -66, 76, 44, C.acoE, { w: 2 }) + R(fx + 22, -58, 56, 26, '#e08a3a', { w: 2, x: 'class="forno"' }) + L(fx + 18, -72, fx + 82, -72, C.acoC, 3);
        s += E(fx + 28, -101, 15, 5, '#2a2826', { w: 1.5 }) + E(fx + 72, -101, 15, 5, '#2a2826', { w: 1.5 });
        s += fumaca(fx + 50, -250, 0.9);
      } else { // fogão de tijolos com chapa
        s += R(fx + 38, -200, 14, 120, C.ferroE, { w: 2 });
        s += bloco(fx, 0, 96, 72, 30, C.ferro, 'url(#a-tij)');
        s += P(`M${fx + 30},0 l0,-30 a18,18 0 0 1 36,0 l0,30 Z`, '#2a1508', 2) + E(fx + 48, -10, 14, 6, '#d9591f', { w: 0, x: 'class="brasa"' });
        s += E(fx + 26, -87, 13, 4.5, '#2a2826', { w: 1.4 }) + E(fx + 70, -87, 13, 4.5, '#2a2826', { w: 1.4 });
        s += fumaca(fx + 45, -214, 0.7);
      }
      s += panela(fx + 72, n >= 9 ? -101 : -87, 15, 20, 'a-cil-ferro', true);
    }
    // balcão
    if (!balcao) {
      s += caixote(-120, 0, 120, 58, 34);
      s += R(-104, -84, 62, 16, C.madC, { w: 2 }) + L(-96, -80, -70, -80, C.madE, 1);
      s += G('translate(-60 -82) rotate(-8)', R(0, -3, 22, 6, C.ferroC, { w: 1.4 }) + R(-10, -3, 11, 6, C.madEE, { w: 1.4 }));
      s += pedra(30, 0, 20) + panela(30, -16, 20, 22);
      if (n >= 2) {
        s += lata(-12, 2) + lata(4, 4) + lata(-4, -12, 7, 14);
        s += pedra(90, 2, 12) + pedra(150, 2, 12) + R(84, -22, 72, 6, C.ferroE, { w: 1.5 });
        for (let i = 0; i < 6; i++) s += L(90 + i * 12, -22, 90 + i * 12, -16, C.ferro, 1.5);
        s += P('M100,-30 a14,6 0 0 0 28,0 z', C.ferroE, 1.6) + R(128, -32, 26, 4, C.madE, { w: 1.2 });
      }
    } else {
      const bx = -140, bw = 170, bh = 74, bp = 34;
      s += bloco(bx, 0, bw, bh, bp, n >= 7 ? C.acoC : C.madC, C.mad);
      s += R(bx + 10, -bh + 10, bw / 2 - 15, bh - 18, C.madE, { w: 1.8 }) + R(bx + bw / 2 + 5, -bh + 10, bw / 2 - 15, bh - 18, C.madE, { w: 1.8 });
      s += `<circle cx="${bx + bw / 2 - 12}" cy="${-bh / 2}" r="2.5" fill="${C.ferroC}"/><circle cx="${bx + bw / 2 + 12}" cy="${-bh / 2}" r="2.5" fill="${C.ferroC}"/>`;
      s += R(bx + 20, -bh - 24, 56, 13, C.madC, { w: 1.8 }) + G(`translate(${bx + 84} ${-bh - 18}) rotate(-6)`, R(0, -3, 24, 6, C.ferroC, { w: 1.4 }) + R(-10, -3, 11, 6, C.madEE, { w: 1.4 }));
      s += panela(bx + 140, -bh - 12, 14, 16);
      // concha pendurada
      s += L(bx + 6, -bh - bp, bx + 6, -bh - bp - 50, C.madE, 4) + PL(`M${bx + 6},${-bh - bp - 46} l0,24`, C.ferroE, 2) + E(bx + 6, -bh - bp - 18, 6, 4, C.ferro, { w: 1.4 });
    }
    if (n >= 7) { // barril de água e sacos de farinha
      s += barril(-165, 18, 24, 58) + E(-165, 18 - 58, 18, 5, '#4a7080', { w: 0 });
      s += saco(150, 26, 44, 50, C.panoC, '#d8cfb6') + saco(186, 20, 36, 40, C.pano);
    }
    if (n >= 10) { // geladeira
      s += bloco(-215, 6, 52, 120, 20, '#d9d6cc', '#c3c0b4') + L(-213, -60, -165, -60, '#8a877c', 2) + R(-172, -100, 4, 24, '#8a877c', { w: 1 }) + R(-172, -48, 4, 22, '#8a877c', { w: 1 });
    }
    // toldo
    if (n >= 6) {
      s += lonaTeto(-170, 170, -244, -214, '#7a5a3a', '#57401f');
      if (n >= 10) for (let i = 0; i < 9; i++) {
        const x = -150 + i * 37, y = -208 + Math.sin((i / 8) * Math.PI) * 14;
        s += `<circle class="luz pisca" style="animation-delay:${-i * 0.35}s" cx="${x}" cy="${y}" r="22" fill="url(#a-luz)"/>` + `<circle cx="${x}" cy="${y}" r="4" fill="#ffe9a0" stroke="${T}" stroke-width="1"/>`;
      } else if (n >= 5) s += lampada(-60, -190, 20);
      if (n >= 6 && n < 10) s += PL('M-120,-220 l0,22 M-100,-218 l0,30 M-80,-216 l0,20', C.madEE, 2) + E(-120, -194, 5, 8, '#8a3a24', { w: 1.4 }) + E(-100, -184, 5, 9, '#8a3a24', { w: 1.4 }) + E(-80, -192, 6, 6, C.plantaE, { w: 1.4 });
    } else if (n >= 5) s += lampada(-60, -210, 20);
    return s;
  };

  // ------------------------------------------------------------ Laboratório de Química (0-7)
  A.quimica = (n) => {
    if (n <= 0) return obra(240);
    let s = somb(0, -10, 150, 30);
    if (n === 1) {
      s += pedra(-30, 0, 14) + pedra(30, 0, 14) + pedra(0, -14, 11);
      s += fogo(0, -6, 0.38) + lata(0, -16, 14, 24);
      s += pilhaLenha(60, 0, 1, 7, 34) + E(-80, -4, 30, 9, '#1f1c19', { w: 1.5 }) + pedra(-90, -6, 7, '#2a2724') + pedra(-74, -4, 6, '#2a2724') + pedra(-82, -12, 6, '#33302c');
      s += P('M-130,0 q10,-14 30,-10 q12,4 24,-2 l6,12 Z', C.pano, 1.8);
      return s;
    }
    // coifa (6+)
    if (n >= 6) {
      s += R(-14, -232, 28, 72, C.ferroE, { w: 2 });
      s += P('M-90,-150 L90,-150 L40,-190 L-40,-190 Z', C.aco, 2.5) + R(-92, -152, 184, 10, C.acoE, { w: 2 });
      s += fumaca(0, -244, 0.7);
    }
    // armário com frascos verdes (7)
    if (n >= 7) {
      s += bloco(-190, 4, 64, 150, 22, C.acoC, C.aco) + R(-184, -136, 52, 130, 'url(#a-vidro)', { w: 2 });
      for (let k = 0; k < 3; k++) {
        s += L(-184, -96 + k * 40, -132, -96 + k * 40, C.acoE, 2.5);
        for (let i = 0; i < 3; i++) s += frasco(-174 + i * 16, -98 + k * 40, 'tubo', '#7ce07a', 0.8);
      }
      s += `<circle class="luz" cx="-158" cy="-70" r="60" fill="url(#a-luz-verde)"/>`;
    }
    const metal = n >= 7;
    const W = n === 2 ? 140 : 220, x0 = -W / 2, yT = n === 2 ? -50 : -84, p = 36;
    if (n === 2) {
      s += caixote(-60, 0, 54, 42, 0) + caixote(6, 0, 54, 42, 0);
      s += R(x0, yT - p, W, p, C.madC) + R(x0, yT, W, 10, C.mad);
    } else {
      const perna = metal ? C.ferroE : C.madE;
      s += R(x0 + 12, yT - p + 8, 10, -yT - p + 4, perna, { w: 2 }) + R(x0 + W - 22, yT - p + 8, 10, -yT - p + 4, perna, { w: 2 });
      s += R(x0, yT - p, W, p, metal ? C.acoC : C.madC) + R(x0, yT, W, 14, metal ? C.aco : C.mad);
      s += R(x0 + 6, yT + 14, 12, -yT - 14, perna, { w: 2 }) + R(x0 + W - 18, yT + 14, 12, -yT - 14, perna, { w: 2 });
    }
    const ym = yT - p / 2 + 6;
    // panela sobre fogareiro
    s += panela(x0 + 34, ym, 16, 18);
    s += L(x0 + 54, ym - 2, x0 + 80, ym - 4, C.ferroE, 1.5);
    if (n === 2) { s += pedra(x0 + 70, ym, 7, C.ferro) + pedra(x0 + 86, ym + 2, 6, C.ferr) + pedra(x0 + 102, ym - 1, 8, C.ferroE); s += P(`M${x0 + 110},${ym} q6,-10 20,-6 l4,8 z`, C.pano, 1.5); }
    if (n >= 3) {
      s += pote(x0 + 74, ym, '#e8e4d8') + pote(x0 + 96, ym, '#c9b43a') + pote(x0 + 118, ym, '#5a4a3a');
      s += P(`M${x0 + 140},${ym} l20,0 l-3,-12 l-14,0 z`, C.pedraC, 1.8) + L(x0 + 150, ym - 10, x0 + 162, ym - 26, C.madE, 3.5);
      s += R(x0 + 168, ym - 8, 30, 8, '#6f7478', { w: 1.5 }) + R(x0 + 172, ym - 15, 22, 7, '#62686c', { w: 1.5 });
    }
    if (n >= 4) { // destilação
      s += frasco(x0 + 40, ym - 22, 'bola', '#c46a2a', 1.1);
      s += PL(`M${x0 + 42},${ym - 58} Q${x0 + 70},${ym - 76} ${x0 + 96},${ym - 46}`, 'rgba(210,230,225,.8)', 4) + PL(`M${x0 + 42},${ym - 58} Q${x0 + 70},${ym - 76} ${x0 + 96},${ym - 46}`, T, 1);
      s += frasco(x0 + 98, ym - 24, 'cone', '#d2903a', 0.9);
      s += frasco(x0 + 196, ym - 4, 'cone', '#5aa0b0', 0.8) + frasco(x0 + 178, ym - 6, 'tubo', '#c94a4a', 0.8);
    }
    if (n >= 5) { // barris de ácido
      s += tambor(150, 16, 'a-cil-amarelo', 24, 62, '#8a7020') + tambor(196, 8, 'a-cil-amarelo', 22, 56, '#8a7020');
      s += P('M140,-30 l10,-14 l10,14 z', '#1d1a16', 1) + P('M144,-32 l6,-8 l6,8 z', C.amarC, 0);
    }
    if (n >= 6) {
      s += lampada(40, -148 + 26, 0) + cabo('M90,-146 Q160,-130 200,-70 Q220,-30 240,-10');
    }
    return s;
  };

  // ------------------------------------------------------------ Forno de Fundição (0-8)
  A.fundicao = (n) => {
    if (n <= 0) return obra(240);
    let s = somb(0, -8, 160, 32);
    // chaminé
    if (n >= 3) {
      const alto = n >= 7 ? -262 : n >= 5 ? -245 : -225;
      s += R(-22, alto, 44, -alto - 80, n >= 6 ? C.aco : C.ferr, { w: 2.5 });
      s += R(-28, alto - 10, 56, 14, n >= 6 ? C.acoE : C.ferroE, { w: 2.5 });
      for (let y = alto + 40; y < -90; y += 50) s += L(-22, y, 22, y, 'rgba(0,0,0,.3)', 2);
      s += fumaca(0, alto - 20, n >= 7 ? 1.2 : 0.9);
    }
    // corpo do forno
    if (n === 1) {
      s += P('M-70,0 C-74,-60 -40,-100 0,-100 C40,-100 74,-60 70,0 Z', 'url(#a-pedra)');
      for (const [x, y, r] of [[-50, -20, 12], [-24, -64, 11], [10, -82, 10], [44, -40, 12], [-56, -50, 9], [40, -74, 8]]) s += pedra(x, y, r);
      s += P('M-24,0 l0,-22 a24,24 0 0 1 48,0 l0,22 Z', '#2a1508', 2.5) + E(0, -8, 18, 8, '#e07a2a', { w: 0, x: 'class="brasa"' });
      s += `<circle class="brilho" cx="0" cy="-12" r="60" fill="url(#a-brilho)"/>`;
      // sucata
      s += pedra(110, 2, 14, C.ferr) + R(86, -14, 30, 10, C.ferro, { w: 1.6, x: 'transform="rotate(-12 100 -9)"' }) + lata(130, 6, 8, 16, 'a-cil-ferro') + R(120, -24, 26, 6, C.ferroE, { w: 1.5 });
      return s;
    }
    const W = n >= 6 ? 180 : n >= 4 ? 168 : 150, H = n >= 6 ? 150 : n >= 4 ? 140 : 120, p = 40;
    const frente = n >= 4 ? 'url(#a-tij-refr)' : 'url(#a-tij)';
    s += bloco(-W / 2, 0, W, H, p, n >= 4 ? C.refr : C.tijC, frente);
    if (n >= 6) { // cintas de aço
      s += R(-W / 2 - 4, -H * 0.3, W + 8, 10, C.aco, { w: 2 }) + R(-W / 2 - 4, -H * 0.78, W + 8, 10, C.aco, { w: 2 });
      for (const x of [-W / 2 + 10, W / 2 - 10]) s += `<circle cx="${x}" cy="${-H * 0.3 + 5}" r="2.5" fill="${T}"/><circle cx="${x}" cy="${-H * 0.78 + 5}" r="2.5" fill="${T}"/>`;
    }
    // boca
    const bw = n >= 4 ? 70 : 56;
    s += P(`M${-bw / 2},0 l0,-34 a${bw / 2},${bw / 2} 0 0 1 ${bw},0 l0,34 Z`, '#2a1508', 2.5);
    s += P(`M${-bw / 2 + 8},0 l0,-30 a${bw / 2 - 8},${bw / 2 - 8} 0 0 1 ${bw - 16},0 l0,30 Z`, n >= 8 ? '#ffd27a' : n >= 4 ? '#f29a3a' : '#d9591f', 0, 'class="brasa"');
    s += `<circle class="brilho" cx="0" cy="-20" r="${70 + n * 6}" fill="url(#a-brilho)"/>`;
    // fole
    {
      const fx = -W / 2 - 70;
      const grande = n >= 4;
      s += P(`M${fx},-20 l${grande ? 56 : 44},-14 l0,${grande ? 36 : 28} Z`, grande ? C.couro : C.madE, 2);
      s += P(`M${fx},-20 l-22,-12 l0,24 Z`, C.madC, 2) + R(fx - 36, -24, 16, 8, C.madE, { w: 1.6 });
      s += L(fx + (grande ? 56 : 44), -20, -W / 2, -24, C.ferroE, 5);
      if (n >= 5) { // motor elétrico do soprador
        s += bloco(fx - 10, 18, 44, 30, 14, '#4a6a6a', '#3a5656') + E(fx + 34, 3, 6, 10, C.ferro, { w: 1.6 }) + cabo(`M${fx - 10},4 Q${fx - 60},10 ${fx - 70},40`);
      }
    }
    // bigorna
    if (n >= 3) {
      const ax = W / 2 + 60;
      s += toco(ax, 6, 22, 34);
      s += P(`M${ax - 26},-34 l50,0 l0,-10 l12,-6 l-62,0 l-8,6 Z`, n >= 7 ? C.aco : C.ferroE, 2) + R(ax - 12, -28, 20, 12, n >= 7 ? C.acoE : '#3a3e3d', { w: 2 }) + R(ax - 20, -40, 36, 6, '#3a3e3d', { w: 0 });
      s += L(ax + 40, -40, ax + 30, 4, C.ferroE, 3) + L(ax + 46, -40, ax + 36, 4, C.ferroE, 3);
    }
    // cadinho
    if (n >= 5) s += G(`translate(${-W / 2 + 26} 0)`, cil(0, 24, 18, 22, 'a-cil-preto', '#ff9a3a', { ry: 6 }) + `<circle class="brilho" cx="0" cy="-4" r="40" fill="url(#a-brilho)"/>`);
    // lingotes
    const lingotes = (x, y, cor, corC, k) => {
      let o = '';
      for (let i = 0; i < k; i++) {
        const fila = i < 3 ? 0 : i < 5 ? 1 : 2, pos = i < 3 ? i : i < 5 ? i - 3 : 0;
        const lx = x + pos * 30 + fila * 15, ly = y - fila * 12;
        o += P(`M${lx},${ly} l28,0 l-4,-11 l-20,0 Z`, cor, 1.8) + L(lx + 6, ly - 9, lx + 22, ly - 9, corC, 1.5);
      }
      return o;
    };
    if (n >= 6) s += lingotes(W / 2 + 6, 24, C.ferro, C.ferroC, 5) + cil(-W / 2 - 34, 22, 22, 10, 'a-cil-cobre', C.cobreC, { ry: 8 }) + E(-W / 2 - 34, 12, 10, 3.5, '#5a3015', { w: 1 });
    if (n >= 7) s += lingotes(W / 2 + 104, 20, C.aco, C.acoC, 6);
    if (n >= 8) s += lingotes(-W / 2 + 40, 26, C.tit, C.titC, 3) + `<circle class="luz" cx="${-W / 2 + 84}" cy="18" r="44" fill="url(#a-luz-azul)"/>`;
    // carvão e sucata
    s += pedra(-W / 2 - 4, 16, 9, '#2a2724') + pedra(-W / 2 + 12, 20, 8, '#33302c') + pedra(-W / 2 + 2, 8, 7, '#1f1d1b');
    if (n <= 4) s += pedra(W / 2 + 20, 18, 13, C.ferr) + R(W / 2 + 6, 4, 30, 8, C.ferro, { w: 1.5 });
    return s;
  };

  // ------------------------------------------------------------ Curtume (0-4)
  A.curtume = (n) => {
    if (n <= 0) return obra(240);
    let s = somb(0, -8, 160, 30);
    const quadro = (x, y, w, h, corPele, metal) => {
      let o = poste(x, y - h, y, metal ? C.ferroE : C.madE, 9) + poste(x + w, y - h, y, metal ? C.ferroE : C.madE, 9);
      o += R(x - 8, y - h - 6, w + 16, 10, metal ? C.ferro : C.mad, { w: 2 }) + R(x - 2, y - 36, w + 4, 9, metal ? C.ferro : C.mad, { w: 2 });
      o += pele(x + 14, y - 46, w - 28, h - 64, corPele);
      for (let i = 0; i < 4; i++) o += L(x + 18 + i * ((w - 36) / 3), y - h + 4, x + 20 + i * ((w - 40) / 3), y - h + 16, '#d9c99a', 1.4);
      o += L(x + 4, y - h * 0.55, x + 14, y - h * 0.55, '#d9c99a', 1.4) + L(x + w - 4, y - h * 0.55, x + w - 14, y - h * 0.55, '#d9c99a', 1.4);
      return o;
    };
    if (n >= 3) s += quadro(-160, -16, 110, 150, C.couroC, false);
    s += quadro(-60, 0, 130, 170, C.pele, n >= 4);
    s += G('translate(-38 -12) rotate(-20)', R(0, -2, 30, 5, C.ferroC, { w: 1.4 }) + R(-14, -3, 15, 7, C.madEE, { w: 1.4 }));
    if (n >= 2) { // panela grande no fogo
      s += pedra(98, 10, 12) + pedra(150, 10, 12) + pedra(124, 0, 10);
      s += fogo(124, 4, 0.45) + panela(124, -12, 30, 34) + E(124, -46, 24, 6, '#7a6a48', { w: 0 });
      s += fumaca(124, -70, 0.6);
      // varal com pele
      s += poste(70, -190, -40, C.madE, 7) + poste(190, -190, -40, C.madE, 7) + PL('M70,-184 Q130,-170 190,-184', '#d9c99a', 2);
      s += P('M112,-178 l36,0 l4,46 q-22,8 -44,0 Z', C.peleE, 2);
    }
    if (n >= 3) { // tinas
      s += cil(-150, 22, 34, 34, 'a-cil-mad', null, { aros: [0.3, 0.75], corAro: '#34302b', wAro: 3 }) + E(-150, -12, 34, 10, C.madC) + E(-150, -10, 28, 7, '#5a3a1a', { w: 0 });
      s += cil(-80, 26, 30, 30, 'a-cil-mad', null, { aros: [0.3, 0.75], corAro: '#34302b', wAro: 3 }) + E(-80, -4, 30, 9, C.madC) + E(-80, -2, 24, 6, '#6a5a2a', { w: 0 });
    }
    if (n >= 4) { // tambor de curtir
      const tx = 168, ty = 26;
      s += R(tx - 70, ty - 70, 10, 70, C.ferroE, { w: 2 }) + R(tx + 60, ty - 70, 10, 70, C.ferroE, { w: 2 });
      s += R(tx - 56, ty - 100, 112, 64, 'url(#a-tora)', { w: 2.5, r: 6 }) + E(tx - 56, ty - 68, 12, 32, C.madC) + R(tx - 20, ty - 96, 44, 56, C.madE, { w: 1.8 });
      s += L(tx + 66, ty - 68, tx + 90, ty - 68, C.ferroE, 4) + L(tx + 90, ty - 68, tx + 90, ty - 50, C.ferroE, 4);
      s += R(4, 16, 70, 10, C.couroE, { w: 1.8 }) + R(8, 8, 66, 9, C.couro, { w: 1.8 }) + R(2, 0, 72, 9, C.couroC, { w: 1.8 });
    }
    return s;
  };

  // ------------------------------------------------------------ Alambique e Barris (0-4)
  A.alambique = (n) => {
    if (n <= 0) return obra(230);
    let s = somb(0, -8, 150, 30);
    if (n === 1) {
      s += pedra(-60, 6, 12) + pedra(-10, 6, 12) + pedra(-35, -8, 10);
      s += fogo(-35, 0, 0.4) + panela(-35, -12, 24, 30, 'a-cil-ferro', true);
      s += PL('M-35,-52 Q-30,-80 10,-74 Q40,-70 52,-40', '#8a8f8c', 5) + PL('M-35,-52 Q-30,-80 10,-74 Q40,-70 52,-40', T, 1.2);
      s += lata(56, 6, 14, 30) + lata(90, 2, 9, 18);
      return s;
    }
    // barris deitados no suporte
    const barrisDeitados = (x, y, k) => {
      let o = R(x - 10, y - 12, k * 66 + 10, 12, C.madE, { w: 2 }) + R(x - 10, y - 12, 10, 14, C.madEE, { w: 2 }) + R(x + k * 66 - 10, y - 12, 10, 14, C.madEE, { w: 2 });
      for (let i = 0; i < k; i++) {
        const bx = x + i * 66;
        o += R(bx, y - 64, 56, 52, 'url(#a-cil-mad-h)', { w: 2.5, r: 14 }) + E(bx + 4, y - 38, 12, 26, C.madC);
        o += L(bx + 18, y - 64, bx + 18, y - 12, '#34302b', 3.5) + L(bx + 46, y - 64, bx + 46, y - 12, '#34302b', 3.5);
        o += `<circle cx="${bx + 4}" cy="${y - 38}" r="3" fill="${C.madEE}"/>`;
      }
      return o;
    };
    if (n >= 3) s += barrisDeitados(40, -40, n >= 4 ? 3 : 2);
    if (n >= 4) s += R(-200, -170, 120, 8, C.madE, { w: 2 }) + [0, 1, 2, 3, 4].map((i) => R(-192 + i * 22, -196, 10, 26, ['#6a4a2a', '#9ab0a0', '#7a3a2a', '#9ab0a0', '#5a6a3a'][i], { w: 1.4, r: 3 }) + R(-190 + i * 22, -202, 6, 7, '#3a2a1a', { w: 1 })).join('') + lampada(-140, -150, 18);
    // base de tijolos + caldeira de cobre
    const cx = -60;
    s += bloco(cx - 50, 0, 100, 44, 26, C.tijC, 'url(#a-tij)') + P(`M${cx - 16},0 l0,-18 a16,16 0 0 1 32,0 l0,18 Z`, '#2a1508', 2) + E(cx, -6, 12, 5, '#e07a2a', { w: 0, x: 'class="brasa"' });
    s += `<circle class="brilho" cx="${cx}" cy="-6" r="46" fill="url(#a-brilho)"/>`;
    const alto = n >= 4 ? 1.3 : 1;
    s += P(`M${cx - 40},-62 C${cx - 46},${-62 - 40 * alto} ${cx - 16},${-62 - 64 * alto} ${cx},${-62 - 66 * alto} C${cx + 16},${-62 - 64 * alto} ${cx + 46},${-62 - 40 * alto} ${cx + 40},-62 Z`, 'url(#a-cil-cobre)');
    s += cil(cx, -48, 42, 22, 'a-cil-cobre', null, { ry: 10 });
    if (n >= 4) s += R(cx - 10, -62 - 66 * alto - 60, 20, 62, 'url(#a-cil-cobre)', { w: 2.2 }) + R(cx - 14, -62 - 66 * alto - 66, 28, 8, C.cobreE, { w: 2 });
    const topo = n >= 4 ? -62 - 66 * alto - 60 : -62 - 66 * alto;
    s += PL(`M${cx + 6},${topo + 6} Q${cx + 60},${topo - 20} ${cx + 92},${-120}`, C.cobre, 6) + PL(`M${cx + 6},${topo + 6} Q${cx + 60},${topo - 20} ${cx + 92},${-120}`, T, 1.2);
    // serpentina no barril
    const sx = cx + 110;
    s += barril(sx, 6, 30, 84);
    for (let i = 0; i < 4; i++) s += PL(`M${sx - 30},${-100 + i * 18} Q${sx},${-90 + i * 18} ${sx + 30},${-100 + i * 18}`, C.cobreC, 3.5);
    s += PL(`M${sx + 30},${-46} l16,0 l0,30`, C.cobre, 4) + lata(sx + 46, 10, 9, 18) + E(sx + 46, -8, 7, 2.5, '#d8d0b0', { w: 0 });
    return s;
  };

  // ------------------------------------------------------------ Fogueira (1-8)
  A.fogueira = (n) => {
    let s = somb(0, 6, 140, 30, 0.9);
    const rx = n >= 6 ? 66 : 58 + n * 2, ry = rx * 0.32;
    const tamFogo = 0.62 + n * 0.08;
    // anel de trás
    const peca = (frente) => {
      if (n === 1) return anel(0, 0, rx, ry, 10, (it) => pedra(it.x, it.y + 4, 12), frente);
      if (n <= 3) return anel(0, 0, rx, ry, 14, (it) => G(`translate(${n1(it.x)} ${n1(it.y)})`, R(-11, -12, 22, 14, C.tijC, { w: 1.8 }) + R(-11, -2, 22, 4, C.tij, { w: 0 })), frente);
      if (n <= 5) return anel(0, 0, rx, ry, 16, (it) => G(`translate(${n1(it.x)} ${n1(it.y)})`, R(-10, -24, 20, 13, C.refrC, { w: 1.6 }) + R(-10, -11, 20, 13, C.refr, { w: 1.6 })), frente);
      return '';
    };
    // pilha de lenha
    const lenha = [0, 1, 3, 3, 5, 6, 7, 9, 10][n];
    if (lenha) s += pilhaLenha(-178, 16, lenha, 11, 62);
    if (n >= 6 && n <= 7) { // espeto
      s += L(-82, 4, -70, -96, C.ferroE, 5) + L(-58, 4, -70, -96, C.ferroE, 5) + L(82, 4, 70, -96, C.ferroE, 5) + L(58, 4, 70, -96, C.ferroE, 5);
    }
    if (n >= 4 && n <= 5) { // tripé de trás
      s += L(0, -150, 40, -4, C.ferroE, 5);
    }
    s += peca(false);
    if (n >= 6) {
      if (n >= 8) { // braseiro de ferro com pés
        s += L(-60, 14, -44, -36, C.ferroE, 7) + L(60, 14, 44, -36, C.ferroE, 7) + L(0, 22, 0, -30, C.ferroE, 7);
        s += P('M-86,-60 Q-80,-6 0,-6 Q80,-6 86,-60 Z', 'url(#a-cil-preto)') + E(0, -60, 86, 22, '#2a1c14');
        for (let i = 0; i < 7; i++) s += `<circle cx="${-60 + i * 20}" cy="${-30 + Math.abs(i - 3) * -3}" r="3.5" fill="#e07a2a" stroke="${T}" stroke-width="1"/>`;
        s += fogo(0, -60, tamFogo * 1.05);
      } else { // fosso de aço
        s += cil(0, 2, rx + 8, 36, 'a-cil-ferr', '#2a1c14', { ry: ry + 3, aros: [0.25], corAro: 'rgba(0,0,0,.4)', wAro: 2 });
        s += E(0, -34, rx - 2, ry - 2, '#3a1d0e', { w: 0 });
        for (let i = 0; i < 6; i++) s += `<circle cx="${-50 + i * 20}" cy="-12" r="4" fill="#e07a2a" stroke="${T}" stroke-width="1"/>`;
        s += fogo(0, -32, tamFogo);
      }
    } else {
      // gravetos
      s += L(-30, -4, 22, -22, C.madE, 6) + L(30, -2, -18, -24, C.madE, 6) + L(-6, 2, 4, -30, C.madE, 6);
      s += fogo(0, -6, tamFogo);
    }
    s += peca(true);
    if (n >= 3 && n <= 5) { // grelha
      const gy = n >= 4 ? -54 : -46;
      s += L(-rx + 6, gy, -rx + 6, 0, C.ferroE, 4) + L(rx - 6, gy, rx - 6, 0, C.ferroE, 4);
      s += R(-rx + 2, gy - 3, rx * 2 - 4, 6, C.ferroE, { w: 2 });
      for (let i = 0; i < 9; i++) s += L(-rx + 10 + i * ((rx * 2 - 20) / 8), gy - 3, -rx + 10 + i * ((rx * 2 - 20) / 8), gy + 3, C.ferro, 1.5);
      s += E(-24, gy - 6, 14, 5, '#7a3a24', { w: 1.6 }) + E(10, gy - 6, 12, 5, '#8a4a2a', { w: 1.6 });
    }
    if (n >= 4 && n <= 5) { // tripé com chaleira
      s += L(0, -150, -52, 8, C.ferroE, 5) + L(0, -150, 30, 14, C.ferroE, 5);
      s += PL('M0,-150 l0,40', '#3a3632', 2.5) + panela(30, -78, 18, 20, 'a-cil-preto', true) + L(12, -100, 30, -112, '#3a3632', 2) + L(48, -100, 30, -112, '#3a3632', 2);
    }
    if (n >= 6 && n <= 7) { // espeto da frente
      s += R(-86, -100, 172, 7, C.ferroC, { w: 2 }) + E(-6, -96, 34, 14, '#8a4a2a', { w: 2 }) + R(86, -104, 6, 22, C.ferroE, { w: 1.5 });
    }
    if (n >= 5) s += cil(132, 26, 20, 30, 'a-cil-ferro', '#1f1c19', { ry: 7 }) + pedra(126, -4, 7, '#2a2724') + pedra(138, -6, 6, '#36332f') + PL('M112,-4 Q132,-30 152,-4', C.ferroE, 2.5);
    if (n >= 7) s += saco(176, 24, 50, 54, '#4a4640', '#2a2826');
    return s;
  };

  // ------------------------------------------------------------ Gerador (0-10)
  A.gerador = (n) => {
    if (n <= 0) return obra(230);
    let s = somb(0, -8, 165, 32);
    const telhado = n >= 6;
    if (telhado) s += poste(-140, -206, -40, n >= 10 ? C.ferroE : C.madE) + poste(140, -206, -40, n >= 10 ? C.ferroE : C.madE);
    if (n >= 9) { // poste de luz
      s += R(-196, -205, 10, 205, C.madE, { w: 2 }) + R(-214, -207, 46, 8, C.madE, { w: 2 }) + lampada(-176, -178, 22);
    }
    if (n >= 7) { // gerador a diesel
      s += R(-120, -16, 220, 16, C.ferroE, { w: 2.5 });
      s += bloco(-110, -16, 200, 96, 38, '#6e7c4c', C.verdeMil);
      for (let i = 0; i < 8; i++) s += L(-96 + i * 10, -98, -96 + i * 10, -34, '#3c4528', 2.5);
      s += R(10, -92, 66, 40, '#d9d6c4', { w: 2 }) + R(16, -86, 54, 18, '#2a2e2a', { w: 1.5 }) + `<circle cx="22" cy="-60" r="4" fill="#8ad06a" stroke="${T}" stroke-width="1"/><circle cx="36" cy="-60" r="4" fill="#e0b040" stroke="${T}" stroke-width="1"/><circle cx="50" cy="-60" r="4" fill="#d05a3a" stroke="${T}" stroke-width="1"/>`;
      s += R(60, -176, 14, 70, C.ferroE, { w: 2 }) + R(56, -182, 22, 10, C.ferro, { w: 2 });
      if (n >= 8) s += fumaca(67, -196, 0.9);
      s += cabo('M90,-40 Q110,-20 118,4 Q128,22 150,24');
    } else {
      const grande = n >= 4;
      if (grande) s += R(-110, -14, 170, 16, C.madC, { w: 2 }) + L(-100, -6, 50, -6, C.madE, 1.5);
      const gx = grande ? -96 : -70, gw = grande ? 140 : 106, gh = grande ? 74 : 58, y0 = grande ? -14 : 0;
      // estrutura tubular
      s += R(gx, y0 - gh - 34, gw, gh + 34, 'none', { w: 6, s: '#24221f', r: 8 }) + R(gx, y0 - gh - 34, gw, gh + 34, 'none', { w: 2.5, s: '#56524c', r: 8 });
      s += bloco(gx + 10, y0, gw - 20, gh, 26, grande ? '#e0904a' : C.amarC, grande ? '#c8722e' : C.amar);
      s += R(gx + 18, y0 - gh + 10, 36, gh - 24, '#3a3632', { w: 1.6 });
      for (let i = 0; i < 4; i++) s += L(gx + 22, y0 - gh + 16 + i * 8, gx + 50, y0 - gh + 16 + i * 8, '#6a665e', 2);
      s += R(gx + gw - 46, y0 - gh + 12, 26, 18, '#2a2826', { w: 1.5 }) + `<circle cx="${gx + gw - 40}" cy="${y0 - gh + 21}" r="3" fill="#8ad06a"/>`;
      s += E(gx + gw / 2, y0 - gh - 26, 14, 5, '#2a2826', { w: 1.6 });
      s += cabo(`M${gx + gw},${y0 - 24} Q${gx + gw + 50},${y0 - 10} ${gx + gw + 70},${y0 + 30}`);
      if (!grande) s += E(gx + gw + 72, 20, 16, 8, '#2b2825', { w: 2 }) + E(gx + gw + 72, 16, 16, 8, '#3a3632', { w: 2 }) + E(gx + gw + 72, 16, 6, 3, '#1a1816', { w: 1 });
    }
    if (n >= 2) s += galao(n >= 7 ? -186 : -150, 18) + (n >= 4 ? galao(n >= 7 ? -146 : -114, 24, '#3e6a3a') : '');
    if (n >= 3) s += bateria(n >= 7 ? 96 : 70, 24) + (n >= 9 ? bateria(140, 26) : '') + (n >= 10 ? bateria(100, -2) + bateria(138, 0) : '');
    if (n >= 5) s += tambor(n >= 7 ? 136 : 122, n >= 7 ? -14 : 2, 'a-cil-azul', 26, 68, '#2a4656');
    if (n >= 8) s += tambor(178, -6, 'a-cil-preto', 24, 64, '#2a2826');
    if (n >= 10) { // painel de controle
      s += R(-196, -130, 44, 70, '#4a5a5a', { w: 2 }) + R(-190, -122, 32, 20, '#1d2a24', { w: 1.5 }) + `<circle cx="-182" cy="-90" r="3.5" fill="#8ad06a"/><circle cx="-168" cy="-90" r="3.5" fill="#e0b040"/>` + L(-174, -60, -174, -40, '#4a5a5a', 6);
    }
    if (telhado) s += n >= 10 ? chapaTeto(-160, 160, -222, -192) : lonaTeto(-152, 152, -222, -194);
    return s;
  };

  // ------------------------------------------------------------ Local de Descanso (1-8)
  A.descanso = (n) => {
    let s = somb(0, -10, 175, 34);
    const cama = (x, y, w, cor, corC) => R(x, y - 18, w, 18, cor, { w: 2, r: 6 }) + R(x + 4, y - 26, w - 8, 12, corC, { w: 2, r: 6 }) + R(x + 8, y - 30, 34, 14, C.panoC, { w: 1.8, r: 6 });
    if (n === 1) {
      s += P('M-110,0 Q-120,-26 -80,-30 Q-20,-42 40,-34 Q100,-30 104,-6 Q90,4 -110,0 Z', '#7a6a3a');
      for (let i = 0; i < 14; i++) s += E(-90 + i * 14, -14 - (i % 3) * 6, 9, 4, ['#8a6a33', '#6e5e30', '#9a7a3a'][i % 3], { w: 1.2 });
      s += P('M-60,-26 q30,-14 70,-8 q20,6 30,-2 l4,14 q-60,8 -104,2 Z', C.pano, 2) + P('M-96,-26 q8,-12 26,-8 l-2,12 Z', C.panoC, 1.8);
      s += pedra(130, 2, 12);
      return s;
    }
    if (n === 2) { // abrigo de galhos
      s += L(-120, 0, -40, -150, C.madE, 8) + L(120, 0, 40, -150, C.madE, 8) + L(-60, -150, 70, -150, C.madE, 9);
      s += P('M-50,-148 L60,-148 L140,-10 L-140,-10 Z', '#6e6a50');
      for (let i = 0; i < 8; i++) s += L(-40 + i * 13, -146, -130 + i * 36, -12, C.madEE, 2.5);
      s += P('M-40,-130 Q-20,-80 -100,-30 L-50,-30 Q0,-80 10,-128 Z', C.pano, 2) + P('M40,-140 Q60,-90 110,-40 L70,-36 Q40,-90 26,-136 Z', C.panoE, 2);
      s += P('M-110,0 Q-110,-24 -60,-26 Q20,-30 90,-24 Q110,-10 104,0 Z', '#7a6a3a') + P('M-60,-22 q40,-12 90,-4 l2,14 q-50,4 -92,2 Z', C.pano, 2);
      return s;
    }
    // barracas
    const est = [null, null, null,
      { w: 220, h: 140, cor: C.pano, corE: C.panoE, porta: '#3a2e1e' },
      { w: 250, h: 160, cor: C.couro, corE: C.couroE, porta: '#2a1c10' },
      { w: 280, h: 170, cor: C.lona, corE: C.lonaE, porta: '#262a18' },
      { w: 300, h: 180, cor: C.lona, corE: C.lonaE, porta: '#262a18' },
      { w: 320, h: 190, cor: '#5c6670', corE: '#3c444c', porta: '#1c2024' },
      { w: 340, h: 200, cor: '#6a6450', corE: '#4a4434', porta: '#1e1c14' }][n];
    const w = est.w, h = est.h, hw = w / 2;
    if (n >= 7) s += R(-hw - 20, -14, w + 40, 16, n >= 8 ? C.acoE : C.ferroE, { w: 2 }) + pneu(-hw + 10, 18, 22) + pneu(hw - 10, 18, 22);
    if (n >= 8) {
      // barraca de parede (cabana) com chaminé
      s += R(-hw, -h * 0.55, w, h * 0.55, est.cor) + P(`M${-hw - 12},${-h * 0.55} L0,${-h} L${hw + 12},${-h * 0.55} Z`, est.corE);
      s += L(-hw - 12, -h * 0.55, hw + 12, -h * 0.55, T, 3);
      for (const x of [-hw + 6, hw - 6]) s += L(x, -h * 0.55, x, 0, C.titC, 3);
      s += P(`M-40,0 L-40,${-h * 0.5} Q0,${-h * 0.62} 40,${-h * 0.5} L40,0 Z`, est.porta) + P(`M-40,${-h * 0.5} Q-60,${-h * 0.3} -70,0 L-40,0 Z`, est.cor, 2) + P(`M40,${-h * 0.5} Q60,${-h * 0.3} 70,0 L40,0 Z`, est.cor, 2);
      s += R(hw - 70, -h - 40, 16, 120, C.ferroE, { w: 2 }) + R(hw - 74, -h - 46, 24, 8, C.ferro, { w: 2 }) + fumaca(hw - 62, -h - 60, 0.7);
      s += R(-hw + 30, -h * 0.45, 50, 36, '#d9b860', { w: 2 }) + L(-hw + 55, -h * 0.45, -hw + 55, -h * 0.45 + 36, T, 2) + `<circle class="luz" cx="${-hw + 55}" cy="${-h * 0.45 + 18}" r="50" fill="url(#a-luz)"/>`;
    } else {
      // barraca canadense
      s += P(`M${-hw},0 L${-hw * 0.35},${-h} L${hw * 0.35},${-h} L${hw},0 Z`, est.cor);
      s += P(`M${-hw * 0.35},${-h} L${hw * 0.35},${-h} L${hw * 0.4},${-h + 10} L${-hw * 0.4},${-h + 10} Z`, est.corE, 2);
      s += P(`M0,${-h + 12} L${-hw * 0.42},0 L${hw * 0.42},0 Z`, est.porta, 2.5);
      s += P(`M0,${-h + 12} Q${-hw * 0.2},${-h * 0.4} ${-hw * 0.52},0 L${-hw * 0.42},0 Z`, est.corE, 2) + P(`M0,${-h + 12} Q${hw * 0.25},${-h * 0.45} ${hw * 0.5},0 L${hw * 0.42},0 Z`, est.cor, 2);
      if (n >= 4) for (const x of [-hw * 0.6, hw * 0.55]) s += L(x, -h * 0.4, x * 1.5, 6, '#d9c99a', 1.5) + R(x * 1.5 - 3, 0, 6, 10, C.madC, { w: 1.2 });
      if (n >= 5) s += L(-hw * 0.35, -h, -hw * 0.35, -h - 14, C.acoC, 3) + L(hw * 0.35, -h, hw * 0.35, -h - 14, C.acoC, 3);
      if (n === 3) s += R(-hw * 0.25, -20, hw * 0.5, 14, C.panoC, { w: 1.8, r: 5 });
      if (n >= 4) s += cama(-hw * 0.3, 2, hw * 0.6, n >= 6 ? '#5a6a7a' : C.verdeMil, n >= 6 ? '#7a8a9a' : C.verdeMilC);
    }
    if (n >= 6) s += lampada(n >= 8 ? hw - 20 : hw * 0.58, n >= 8 ? -h * 0.52 : -h * 0.62, 16);
    if (n >= 7) s += P(`M${-hw * 0.5},16 L${hw * 0.5},16 L${hw * 0.42},-6 L${-hw * 0.42},-6 Z`, '#7a2e2a', 2) + PL(`M${-hw * 0.44},10 L${hw * 0.44},10`, '#c9a33a', 2, 'stroke-dasharray="6 5"');
    if (n >= 3 && n <= 4) s += pedra(hw + 26, 4, 11) + pilhaLenha(hw + 10, 30, n - 2, 7, 40);
    return s;
  };

  // ------------------------------------------------------------ Mesa de Leitura e Arrombamento (1)
  A.leitura = () => {
    let s = somb(0, -10, 150, 30);
    // cofre
    s += bloco(64, 6, 80, 92, 26, '#5a6266', '#454c50') + R(72, -78, 64, 76, '#3a4044', { w: 2 });
    s += `<circle cx="104" cy="-40" r="16" fill="#8a9296" stroke="${T}" stroke-width="2.5"/><circle cx="104" cy="-40" r="5" fill="#2a2e30"/>`;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += L(104 + Math.cos(a) * 11, -40 + Math.sin(a) * 11, 104 + Math.cos(a) * 15, -40 + Math.sin(a) * 15, T, 1.2); }
    s += R(128, -52, 6, 24, '#8a9296', { w: 1.5 });
    // mesa
    const x0 = -150, W = 190, yT = -80, p = 36;
    s += R(x0 + 12, yT - p + 8, 10, -yT - p + 4, C.madE, { w: 2 }) + R(x0 + W - 22, yT - p + 8, 10, -yT - p + 4, C.madE, { w: 2 });
    s += R(x0, yT - p, W, p, C.madC) + R(x0, yT, W, 14, C.mad);
    s += R(x0 + 6, yT + 14, 12, -yT - 14, C.madE, { w: 2 }) + R(x0 + W - 18, yT + 14, 12, -yT - 14, C.madE, { w: 2 });
    const ym = yT - p / 2 + 8;
    s += livros(x0 + 34, ym, ['#7a3b2e', '#3d5a6b', '#6b6a3a', '#4a3a5a', '#8a6a3a']);
    // livro aberto
    s += P(`M${x0 + 70},${ym - 4} q20,-8 40,-2 q20,-6 40,2 l0,6 q-20,-8 -40,-2 q-20,-6 -40,2 Z`, C.papel, 1.8) + L(x0 + 110, ym - 6, x0 + 110, ym + 2, T, 1.2);
    for (let i = 0; i < 3; i++) s += L(x0 + 76, ym - 4 + i * 0 - 1 - i * 0.5, x0 + 102, ym - 6 - i * 0.5, 'rgba(60,50,40,.35)', 1) + L(x0 + 118, ym - 6 - i * 0.5, x0 + 144, ym - 4 - i * 0.5, 'rgba(60,50,40,.35)', 1);
    // vela
    s += R(x0 + 164, ym - 26, 10, 26, '#e8dcc0', { w: 1.6 }) + E(x0 + 169, ym, 10, 3, C.ferro, { w: 1.4 });
    s += G(`translate(${x0 + 169} ${ym - 26}) scale(0.18)`, `<circle class="brilho" cx="0" cy="-30" r="260" fill="url(#a-brilho)"/>` + `<path class="chama c3" d="M-14,0 C-20,-30 -4,-50 0,-80 C8,-50 22,-30 14,0 Z" fill="#ffd27a" stroke="${T}" stroke-width="6"/>`);
    // gazuas
    s += G(`translate(${x0 + 120} ${ym + 6})`, L(0, 0, 26, -4, C.acoC, 2.5) + L(4, 4, 30, 2, C.acoC, 2.5) + R(-8, -3, 9, 10, C.madEE, { w: 1.2 }));
    // banquinho
    s += toco(-40, 26, 22, 32);
    return s;
  };

  // ------------------------------------------------------------ Estufa (0-1)
  A.estufa = (n) => {
    if (n <= 0) return obra(260, 70);
    let s = somb(0, -12, 170, 34);
    const W = 280, H = 120, hw = W / 2, topo = -H - 70, fundo = -30;
    // estrutura de trás
    s += P(`M${-hw + 14},${-H - 30} L0,${topo - 30} L${hw - 14},${-H - 30} L${hw - 14},${fundo} L${-hw + 14},${fundo} Z`, 'url(#a-plastico)', 2) + L(0, topo, 0, topo - 30, C.madE, 5) + L(-hw, -H, -hw + 14, -H - 30, C.madE, 4) + L(hw, -H, hw - 14, -H - 30, C.madE, 4);
    // canteiros e plantas
    s += R(-hw + 14, -50, W - 28, 30, '#4a3622', { w: 2 }) + R(-hw + 14, -58, W - 28, 10, '#5e452a', { w: 2 });
    const frutos = [null, '#c9a33a', null, '#c84a3a', null, '#d9b84a', null, '#c84a3a', null];
    for (let i = 0; i < 9; i++) s += planta(-hw + 34 + i * 27, -54, 1.05, frutos[i]);
    s += R(-hw + 4, -22, W - 8, 24, '#4a3622', { w: 2 }) + R(-hw + 4, -30, W - 8, 10, '#5e452a', { w: 2 });
    for (let i = 0; i < 8; i++) s += planta(-hw + 26 + i * 33, -26, 0.9, i % 3 === 1 ? '#d07a3a' : null);
    // frente transparente
    s += P(`M${-hw},0 L${-hw},${-H} L0,${topo} L${hw},${-H} L${hw},0 Z`, 'url(#a-plastico)', 2.5);
    for (const x of [-hw, -hw / 2, 0, hw / 2, hw]) {
      const yTop = x === 0 ? topo : -H - (1 - Math.abs(x) / hw) * (topo + H) * -1;
      s += L(x, 0, x, yTop, C.mad, 5);
    }
    s += PL(`M${-hw},${-H} L0,${topo} L${hw},${-H}`, C.madE, 6) + L(-hw, -H, hw, -H, C.mad, 4);
    s += PL(`M${-hw + 20},${-H + 20} L${-hw + 60},${-H - 10}`, 'rgba(255,255,255,.35)', 4) + PL(`M${hw / 2 + 20},${-H + 30} L${hw / 2 + 50},${-H + 10}`, 'rgba(255,255,255,.3)', 4);
    // regador
    s += G('translate(170 26)', cil(0, 0, 16, 26, 'a-cil-verde', '#3e4a2a', { ry: 6 }) + PL('M14,-14 L34,-30', C.verdeMil, 5) + PL('M14,-14 L34,-30', T, 1) + PL('M-14,-24 q-14,6 0,18', T, 3));
    return s;
  };

  // ---------------------------------------------------------------- Baú (sempre no acampamento)
  A.bau = () => {
    let s = somb(0, 4, 100, 15);
    // corpo
    s += R(-75, -58, 150, 58, C.mad);
    s += L(-72, -39, 72, -39, C.madE, 1.6) + L(-72, -20, 72, -20, C.madE, 1.6);
    // tampa abaulada: frente e tampo
    s += P('M-75,-78 Q0,-104 75,-78 L75,-94 Q0,-120 -75,-94 Z', C.cerne);
    s += P('M-75,-58 L-75,-78 Q0,-104 75,-78 L75,-58 Z', C.madC);
    s += PL('M-72,-86 Q0,-111 72,-86', C.madE, 1.4);
    // cintas de ferro
    for (const x of [-56, 46]) {
      s += R(x, -58, 10, 58, C.ferro, { w: 2 }) + R(x, -86, 10, 28, C.ferro, { w: 2 }) + R(x, -102, 10, 16, C.ferroC, { w: 2 });
      s += E(x + 5, -48, 2, 2, C.ferroE, { w: 1 }) + E(x + 5, -10, 2, 2, C.ferroE, { w: 1 });
    }
    // cantoneiras
    s += R(-78, -16, 12, 16, C.ferroE, { w: 2 }) + R(66, -16, 12, 16, C.ferroE, { w: 2 });
    // fecho e cadeado
    s += R(-10, -68, 20, 16, C.ferroE, { w: 2 });
    s += PL('M-6,-50 L-6,-58 Q0,-66 6,-58 L6,-50', C.ferroC, 3);
    s += R(-9, -52, 18, 15, C.amar, { w: 2 }) + E(0, -46, 2, 2.4, T, { w: 0 }) + L(0, -45, 0, -41, T, 1.6);
    return s;
  };

  // área clicável [largura, altura] de cada estação
  const caixa = {
    bancada: [360, 280], cozinha: [400, 270], quimica: [320, 270], fundicao: [380, 320], curtume: [400, 240],
    alambique: [340, 260], fogueira: [380, 180], gerador: [400, 260], descanso: [360, 240], leitura: [320, 160], estufa: [320, 240],
    bau: [190, 130]
  };

  const desenhar = (id, n) => (!A[id] ? '' : n <= 0 ? obra(caixa[id][0] * 0.68, id === 'estufa' ? 70 : 60) : A[id](n));

  // gradientes e padrões
  function defs() {
    const cilG = (id, c0, c1, c2, c3) =>
      `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${c0}"/><stop offset=".32" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`;
    return '<defs>' +
      cilG('a-cil-mad', '#5e3f22', '#b0844f', '#8a6439', '#4a311b') +
      cilG('a-cil-casca', '#3c2716', '#77532f', '#5c3f22', '#2f1e10') +
      cilG('a-cil-ferro', '#4b5150', '#b8bfbc', '#858c8a', '#3e4342') +
      cilG('a-cil-ferr', '#4a2a18', '#a8704a', '#7a4a2e', '#3a2012') +
      cilG('a-cil-cobre', '#6b3a1b', '#eaa96d', '#b26c34', '#5c3015') +
      cilG('a-cil-azul', '#1f3646', '#6a98b0', '#3a6178', '#1a2c38') +
      cilG('a-cil-vermelho', '#5a1c12', '#d26a4e', '#a0402b', '#4a170f') +
      cilG('a-cil-verde', '#2b3320', '#8a9a60', '#5a6740', '#232a1a') +
      cilG('a-cil-amarelo', '#6b5212', '#ecca62', '#c09a30', '#5a4510') +
      cilG('a-cil-preto', '#151515', '#62625e', '#353533', '#101010') +
      cilG('a-cil-pano', '#7a6c52', '#d8caa8', '#b3a383', '#6a5e48') +
      '<linearGradient id="a-cil-mad-h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5e3f22"/><stop offset=".3" stop-color="#b0844f"/><stop offset=".6" stop-color="#8a6439"/><stop offset="1" stop-color="#4a311b"/></linearGradient>' +
      '<linearGradient id="a-tora" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6e4c2b"/><stop offset=".35" stop-color="#8a6238"/><stop offset="1" stop-color="#3a2614"/></linearGradient>' +
      '<radialGradient id="a-pedra" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b5ae9e"/><stop offset=".55" stop-color="#7d776b"/><stop offset="1" stop-color="#4a463f"/></radialGradient>' +
      '<radialGradient id="a-sombra"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".65" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="a-brilho"><stop offset="0" stop-color="#ffb24a" stop-opacity=".5"/><stop offset=".45" stop-color="#ff8a2a" stop-opacity=".18"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="a-luz"><stop offset="0" stop-color="#fff2b0" stop-opacity=".55"/><stop offset=".4" stop-color="#ffe08a" stop-opacity=".16"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="a-luz-verde"><stop offset="0" stop-color="#9af08a" stop-opacity=".45"/><stop offset="1" stop-color="#9af08a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="a-luz-azul"><stop offset="0" stop-color="#bfe0ff" stop-opacity=".5"/><stop offset="1" stop-color="#bfe0ff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="a-vidro" x1="0" x2="1"><stop offset="0" stop-color="#cfe6e2" stop-opacity=".35"/><stop offset=".35" stop-color="#f2fffc" stop-opacity=".6"/><stop offset="1" stop-color="#a8c8c4" stop-opacity=".3"/></linearGradient>' +
      '<linearGradient id="a-plastico" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e6f0ea" stop-opacity=".42"/><stop offset=".5" stop-color="#cfe0d8" stop-opacity=".22"/><stop offset="1" stop-color="#e6f0ea" stop-opacity=".36"/></linearGradient>' +
      '<pattern id="a-tij" width="28" height="16" patternUnits="userSpaceOnUse"><rect width="28" height="16" fill="#92503a"/><path d="M0,0.5 H28 M0,8.5 H28 M14,0 V8 M0,8 V16 M28,8 V16" stroke="#4a2518" stroke-width="1.6"/><rect x="2" y="2" width="9" height="3" fill="#ad6a4c" opacity=".6"/><rect x="17" y="10" width="8" height="3" fill="#ad6a4c" opacity=".5"/></pattern>' +
      '<pattern id="a-tij-refr" width="28" height="16" patternUnits="userSpaceOnUse"><rect width="28" height="16" fill="#c3ac80"/><path d="M0,0.5 H28 M0,8.5 H28 M14,0 V8 M0,8 V16 M28,8 V16" stroke="#6e5c3a" stroke-width="1.6"/><rect x="3" y="2" width="8" height="3" fill="#d8c69e" opacity=".7"/></pattern>' +
      '<pattern id="a-ondulado" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#8a918e"/><rect width="5" height="10" fill="#b5bcb8"/><rect x="9" width="3" height="10" fill="#5e6462"/></pattern>' +
      '</defs>';
  }

  globalThis.ArteAcampamento = { defs, desenhar, caixa };
})();
