// Planta das cidades no mapa (ruas e prédios clicáveis).
//   * Ao dar zoom (a partir de ZOOM_CIDADE), cada cidade/vila/vilarejo é desenhada com as ruas e os prédios
//     reais (dados/cidades.js). Cada prédio desenhado é um prédio do Procurar, com ícone, nome e situação.
//   * Clicar num prédio leva o personagem até ele; clicar na rua leva até aquele ponto.
//   * Cidade.areaEm(local, areas, pos) diz em qual prédio o personagem está (ou na rua).
//   * Cidade.tamanhos(local, areas) dá a área (m²) do contorno de cada prédio: prédio maior = mais buscas.
// Os prédios do Procurar (procurar.js) recebem os contornos assim: o Setor Central (cidades únicas) e os tipos
// maiores (fábrica, escola, clínica...) ficam com os prédios maiores; casas e ruínas com os menores.
(function () {
  'use strict';

  const ZOOM_CIDADE = 2.5;
  const RAIO_M = 480;
  const M_GRAU = 111195;
  const ORDEM_TIPO = { marco: -1, obra_fabrica: 0, escola_biblioteca: 1, farmacia_hospital: 2, delegacia_militar: 3, garagem_oficina: 4, ruinas: 5, casa_intacta: 6 };
  const COR_TIPO = {
    marco: '#a2643f', obra_fabrica: '#8c7656', escola_biblioteca: '#93735c', farmacia_hospital: '#c2b9a6',
    delegacia_militar: '#66734f', garagem_oficina: '#73767a', ruinas: '#6f6455', casa_intacta: '#a68f63'
  };
  const LARG_RUA = [10, 7, 4.5]; // metros: principal, comum, secundária
  const COR_RUA = ['#625b4a', '#575142', '#4b463a'];

  let mapa, ponto, pxPorMetro, assentamentos = [];
  let paneis = {};
  const desenhadas = new Map(); // id -> { camadas: [...], ruas: [...] }
  const cacheGeo = {};

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------------------------------------------------------- geometria
  function geometria(local) {
    if (cacheGeo[local.id]) return cacheGeo[local.id];
    const d = globalThis.CIDADES && CIDADES[local.id];
    if (!d) return null;
    const kx = M_GRAU * Math.cos(local.lat * Math.PI / 180);
    const ll = (x, y) => ({ lat: local.lat + y / M_GRAU, lon: local.lon + x / kx });
    const predios = d.p.map((v) => {
      const xy = [];
      for (let k = 2; k < v.length; k += 2) xy.push([v[k], v[k + 1]]);
      return { c: ll(v[0], v[1]), cx: v[0], cy: v[1], xy, pts: xy.map(([x, y]) => ll(x, y)) };
    });
    const ruas = d.r.map((v) => {
      const pts = [];
      for (let k = 1; k < v.length; k += 2) pts.push(ll(v[k], v[k + 1]));
      return { k: v[0], pts };
    });
    return (cacheGeo[local.id] = { predios, ruas, kx });
  }

  // tipo do prédio, venha da planta (tipo) ou do estado do Procurar (tipoPredio)
  const tipoDe = (a) => a.tipo || a.tipoPredio || (a.id === 'marco_unico' ? 'marco' : a.id);

  // Liga cada prédio do Procurar (áreas que não são a rua) a um contorno da planta.
  function ligar(local, areas) {
    const geo = geometria(local);
    if (!geo) return [];
    const lista = areas.filter((a) => a.id !== 'rua')
      .map((a, n) => ({ a, n, ordem: ORDEM_TIPO[tipoDe(a)] ?? 7 }))
      .sort((p, q) => p.ordem - q.ordem || p.n - q.n);
    const out = [];
    lista.forEach((it, j) => { if (geo.predios[j]) out.push({ area: it.a, predio: geo.predios[j] }); });
    return out;
  }

  function dentro(xy, x, y) {
    let c = false;
    for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) {
      const [xi, yi] = xy[i], [xj, yj] = xy[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  function distBorda(xy, x, y) {
    let m = Infinity;
    for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) {
      const [ax, ay] = xy[j], [bx, by] = xy[i];
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
      m = Math.min(m, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
    }
    return m;
  }

  // Índice da área (em `areas`) onde a posição está: o prédio pisado, ou a rua.
  function areaEm(local, areas, pos) {
    const iRua = Math.max(0, areas.findIndex((a) => a.id === 'rua'));
    const geo = geometria(local);
    if (!geo || !pos) return iRua;
    const x = (pos.lon - local.lon) * geo.kx, y = (pos.lat - local.lat) * M_GRAU;
    let melhor = null, menor = 6; // tolerância de 6 m em volta do contorno
    for (const { area, predio } of ligar(local, areas)) {
      if (dentro(predio.xy, x, y)) return areas.indexOf(area);
      const d = distBorda(predio.xy, x, y);
      if (d < menor) { menor = d; melhor = area; }
    }
    return melhor ? areas.indexOf(melhor) : iRua;
  }

  // Área do contorno em m² (fórmula do laço).
  function areaM2(xy) {
    let s = 0;
    for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) s += xy[j][0] * xy[i][1] - xy[i][0] * xy[j][1];
    return Math.abs(s) / 2;
  }

  // Tamanho (m²) do prédio da planta ligado a cada área do Procurar: Map área -> m².
  function tamanhos(local, areas) {
    const m = new Map();
    for (const { area, predio } of ligar(local, areas)) m.set(area, areaM2(predio.xy));
    return m;
  }

  // ---------------------------------------------------------------- desenho
  const ptsLL = (pts) => pts.map((p) => ponto(p.lat, p.lon));

  function larguraRua(k) {
    return Math.max(1.2, LARG_RUA[k] * pxPorMetro * Math.pow(2, mapa.getZoom()));
  }

  function desenharCidade(local) {
    const geo = geometria(local);
    if (!geo || !globalThis.Procurar) return null;
    const centro = ponto(local.lat, local.lon);
    const r = RAIO_M * pxPorMetro;
    const camadas = [], ruas = [], rotulos = [];
    for (const [f, op] of [[1.28, 0.22], [1.14, 0.45], [1.0, 0.9]]) {
      camadas.push(L.circle(centro, { radius: r * f, stroke: false, fillColor: '#1d1b16', fillOpacity: op, interactive: false, pane: 'cd-fundo', renderer: paneis.fundo }));
    }
    for (const rua of geo.ruas) {
      const pl = L.polyline(ptsLL(rua.pts), { color: COR_RUA[rua.k], weight: larguraRua(rua.k), lineCap: 'round', lineJoin: 'round', interactive: false, pane: 'cd-ruas', renderer: paneis.ruas });
      pl._k = rua.k;
      ruas.push(pl); camadas.push(pl);
    }
    const areas = Procurar.planta(local);
    for (const { area, predio } of ligar(local, areas)) {
      const vazio = area.esgotado;
      const pg = L.polygon(ptsLL(predio.pts), {
        color: '#14110c', weight: 1.4, fillColor: vazio ? '#4a463e' : (COR_TIPO[area.tipo] || COR_TIPO.casa_intacta),
        fillOpacity: 1, pane: 'cd-predios', renderer: paneis.predios, className: 'cd-predio' + (vazio ? ' vazio' : '')
      });
      const destino = `${area.nome} · ${local.nome}`;
      pg.on('click', (e) => { L.DomEvent.stop(e); Viagem.planejar(predio.c.lat, predio.c.lon, destino, { fimExato: true }); });
      camadas.push(pg);
      const extra = vazio ? '<small>Esgotado</small>' : area.bloqueado ? '<small>🔒 Trancado</small>' : '';
      const rot = L.marker(ponto(predio.c.lat, predio.c.lon), {
        icon: L.divIcon({ className: 'cd-rotulo' + (vazio ? ' vazio' : ''), html: `<span class="cd-ico">${area.icone}</span><span class="cd-nome">${esc(area.nome)}${extra}</span>`, iconSize: [0, 0] }),
        interactive: false, pane: 'cd-icones'
      });
      rotulos.push({ m: rot, w: Math.max(area.nome.length, extra ? 11 : 0) * 6.7 + 8, h: extra ? 26 : 14 });
      camadas.push(rot);
    }
    const norte = ponto(local.lat + (RAIO_M + 25) / M_GRAU, local.lon);
    camadas.push(L.marker(norte, {
      icon: L.divIcon({ className: 'cd-cidade', html: `<span>${esc(local.nome)}</span>`, iconSize: [0, 0] }),
      interactive: false, pane: 'cd-icones'
    }));
    for (const c of camadas) c.addTo(mapa);
    return { camadas, ruas, rotulos };
  }

  function apagar(id) {
    const d = desenhadas.get(id);
    if (d) for (const c of d.camadas) c.remove();
    desenhadas.delete(id);
  }

  function atualizar(forcar) {
    if (!mapa) return;
    const z = mapa.getZoom();
    const ativo = z >= ZOOM_CIDADE;
    mapa.getContainer().classList.toggle('z-cidade', ativo);
    mapa.getContainer().classList.toggle('z-cidade-perto', z >= 3.75);
    if (!ativo) { for (const id of [...desenhadas.keys()]) apagar(id); return; }
    if (forcar) for (const id of [...desenhadas.keys()]) apagar(id);
    const vista = mapa.getBounds().pad(0.3);
    const agora = new Set();
    for (const it of assentamentos) {
      if (!vista.contains(it.pos)) continue;
      agora.add(it.l.id);
      if (!desenhadas.has(it.l.id)) {
        const d = desenharCidade(it.l);
        if (d) desenhadas.set(it.l.id, d);
      }
    }
    for (const id of [...desenhadas.keys()]) if (!agora.has(id)) apagar(id);
    for (const d of desenhadas.values()) for (const pl of d.ruas) pl.setStyle({ weight: larguraRua(pl._k) });
    arrumaRotulos();
  }

  // Esconde os nomes de prédio que encostariam em outros (o ícone continua).
  function arrumaRotulos() {
    const caixas = [];
    const bate = (c) => caixas.some((o) => c.x0 < o.x1 && c.x1 > o.x0 && c.y0 < o.y1 && c.y1 > o.y0);
    for (const d of desenhadas.values()) {
      for (const r of d.rotulos) {
        const el = r.m.getElement();
        if (!el) continue;
        const q = mapa.latLngToContainerPoint(r.m.getLatLng());
        const c = { x0: q.x - r.w / 2, x1: q.x + r.w / 2, y0: q.y + 9, y1: q.y + 11 + r.h };
        const livre = !bate(c);
        if (livre) caixas.push(c);
        el.classList.toggle('sem-nome', !livre);
      }
    }
  }

  function iniciar(op) {
    mapa = op.mapa; ponto = op.ponto;
    pxPorMetro = op.pxPorGrauLat / M_GRAU;
    const criaPane = (nome, z) => { const p = mapa.createPane(nome); p.style.zIndex = z; return p; };
    criaPane('cd-fundo', 380); criaPane('cd-ruas', 385); criaPane('cd-predios', 390); criaPane('cd-icones', 590);
    paneis = {
      fundo: L.svg({ pane: 'cd-fundo', padding: 0.5 }),
      ruas: L.svg({ pane: 'cd-ruas', padding: 0.5 }),
      predios: L.svg({ pane: 'cd-predios', padding: 0.5 })
    };
    assentamentos = LOCAIS.filter((l) => TIPOS_LOCAIS[l.tipo] && TIPOS_LOCAIS[l.tipo].assentamento && globalThis.CIDADES && CIDADES[l.id])
      .map((l) => ({ l, pos: ponto(l.lat, l.lon) }));
    mapa.on('zoomend moveend', () => atualizar(false));
    atualizar(false);
  }

  globalThis.Cidade = {
    ZOOM_CIDADE, iniciar, areaEm, geometria, tamanhos,
    redesenhar() { atualizar(true); }
  };
})();
