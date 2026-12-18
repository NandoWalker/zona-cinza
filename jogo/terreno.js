// Terreno do mapa e cálculo da rota a pé (melhor caminho = o mais rápido).
// Usa a grade de dados/terreno.js (TERRENO_DADOS).
//
//   await Terreno.carregar()
//   Terreno.rota(latA, lonA, latB, lonB) -> { pontos: [{lat, lon, h, km}], km, horas, ajustado } ou null
//     pontos[i].h / .km = horas / km de viagem desde o início até aquele ponto
//     ajustado    = true quando o destino caiu na água e a rota vai até a margem mais próxima
//   Terreno.terrenoEm(lat, lon) -> 'agua' | 'estrada' | 'campo' | 'floresta' | 'pantano'
(function () {
  'use strict';

  // Velocidade a pé, em km/h, por terreno. Água bloqueia (0).
  const VELOCIDADE_A_PE = { agua: 0, estrada: 5, campo: 4, floresta: 3, pantano: 1.5 };
  const CODIGOS = ['agua', 'estrada', 'campo', 'floresta', 'pantano'];
  const KM_GRAU = 111.195;
  const RAIO_MARGEM = 20;  // células: até onde procurar terra firme quando o destino cai na água

  let T = null;           // dados da grade
  let grade = null;       // Uint8Array, código por célula
  let ritmo = null;       // Float64Array, horas por km em cada célula (Infinity = bloqueia)
  let kmX = null;         // km da célula na horizontal, por linha (muda com a latitude)
  let kmY = 0, kmXmin = 0, vMax = 0;
  let custo = null, veio = null, fechado = null;
  let mapaVelAtual = { ...VELOCIDADE_A_PE };

  function aplicarRitmo() {
    if (!grade) return;
    const vel = CODIGOS.map((c) => Math.max(0, Number(mapaVelAtual[c]) || 0));
    vMax = Math.max(0.1, ...vel);
    const n = grade.length;
    if (!ritmo) ritmo = new Float64Array(n);
    for (let i = 0; i < n; i++) ritmo[i] = vel[grade[i]] > 0 ? 1 / vel[grade[i]] : Infinity;
  }

  function definirVelocidades(novoMapa) {
    mapaVelAtual = { ...VELOCIDADE_A_PE, ...(novoMapa || {}) };
    aplicarRitmo();
  }

  async function carregar() {
    if (grade) return;
    T = globalThis.TERRENO_DADOS;
    const bin = Uint8Array.from(atob(T.dados), (c) => c.charCodeAt(0));
    const fluxo = new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'));
    grade = new Uint8Array(await new Response(fluxo).arrayBuffer());
    const n = T.larg * T.alt;
    if (grade.length !== n) throw new Error('Grade de terreno com tamanho errado');
    aplicarRitmo();
    kmY = T.celula / T.pxGrauY * KM_GRAU;
    kmX = new Float64Array(T.alt);
    kmXmin = Infinity;
    for (let y = 0; y < T.alt; y++) {
      const lat = T.lat1 - (y + 0.5) * T.celula / T.pxGrauY;
      kmX[y] = T.celula / T.pxGrauX * KM_GRAU * Math.cos(lat * Math.PI / 180);
      kmXmin = Math.min(kmXmin, kmX[y]);
    }
    custo = new Float64Array(n);
    veio = new Int32Array(n);
    fechado = new Uint8Array(n);
  }

  // lat/lon -> célula (coordenadas fracionárias)
  const celX = (lon) => (lon - T.lon0) * T.pxGrauX / T.celula;
  const celY = (lat) => (T.lat1 - lat) * T.pxGrauY / T.celula;
  const lonDe = (x) => T.lon0 + x * T.celula / T.pxGrauX;
  const latDe = (y) => T.lat1 - y * T.celula / T.pxGrauY;
  const dentro = (x, y) => x >= 0 && y >= 0 && x < T.larg && y < T.alt;

  function celula(lat, lon) {
    const x = Math.floor(celX(lon)), y = Math.floor(celY(lat));
    return dentro(x, y) ? y * T.larg + x : -1;
  }

  function terrenoEm(lat, lon) {
    const i = celula(lat, lon);
    return i < 0 ? 'agua' : CODIGOS[grade[i]];
  }

  // Célula passável mais próxima (procura em anéis ao redor).
  function margemMaisProxima(i, raio) {
    if (i >= 0 && ritmo[i] !== Infinity) return i;
    if (i < 0) return -1;
    const x0 = i % T.larg, y0 = (i / T.larg) | 0;
    let melhor = -1, dMelhor = Infinity;
    for (let r = 1; r <= raio && melhor < 0; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = x0 + dx, y = y0 + dy;
          if (!dentro(x, y)) continue;
          const j = y * T.larg + x;
          if (ritmo[j] === Infinity) continue;
          const d = dx * dx + dy * dy;
          if (d < dMelhor) { dMelhor = d; melhor = j; }
        }
      }
    }
    return melhor;
  }

  // Fila de prioridade (heap binário) de índices por custo estimado.
  function criaHeap() {
    let chaves = new Float64Array(1024), itens = new Int32Array(1024), n = 0;
    return {
      get tamanho() { return n; },
      poe(k, v) {
        if (n === chaves.length) {
          const c2 = new Float64Array(n * 2); c2.set(chaves); chaves = c2;
          const i2 = new Int32Array(n * 2); i2.set(itens); itens = i2;
        }
        let i = n++;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (chaves[p] <= k) break;
          chaves[i] = chaves[p]; itens[i] = itens[p]; i = p;
        }
        chaves[i] = k; itens[i] = v;
      },
      tira() {
        const topo = itens[0];
        const k = chaves[--n], v = itens[n];
        let i = 0;
        for (;;) {
          let f = 2 * i + 1;
          if (f >= n) break;
          if (f + 1 < n && chaves[f + 1] < chaves[f]) f++;
          if (chaves[f] >= k) break;
          chaves[i] = chaves[f]; itens[i] = itens[f]; i = f;
        }
        chaves[i] = k; itens[i] = v;
        return topo;
      }
    };
  }

  // A*: menor tempo de viagem entre duas células. Devolve a lista de células ou null.
  function buscar(ini, fim) {
    const L = T.larg;
    custo.fill(Infinity);
    fechado.fill(0);
    const fx = fim % L, fy = (fim / L) | 0;
    const estimativa = (i) => {
      const dx = (i % L - fx) * kmXmin, dy = (((i / L) | 0) - fy) * kmY;
      return Math.sqrt(dx * dx + dy * dy) / vMax;
    };
    const heap = criaHeap();
    custo[ini] = 0; veio[ini] = -1;
    heap.poe(estimativa(ini), ini);
    const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (heap.tamanho) {
      const i = heap.tira();
      if (fechado[i]) continue;
      if (i === fim) break;
      fechado[i] = 1;
      const x = i % L, y = (i / L) | 0;
      for (const [dx, dy] of VIZ) {
        const nx = x + dx, ny = y + dy;
        if (!dentro(nx, ny)) continue;
        const j = ny * L + nx;
        if (fechado[j] || ritmo[j] === Infinity) continue;
        // na diagonal, não corta canto de água
        if (dx && dy && (ritmo[y * L + nx] === Infinity || ritmo[ny * L + x] === Infinity)) continue;
        const kx = dx ? (kmX[y] + kmX[ny]) / 2 : 0, ky = dy ? kmY : 0;
        const km = Math.sqrt(kx * kx + ky * ky);
        const c = custo[i] + km * (ritmo[i] + ritmo[j]) / 2;
        if (c < custo[j]) {
          custo[j] = c; veio[j] = i;
          heap.poe(c + estimativa(j), j);
        }
      }
    }
    if (custo[fim] === Infinity) return null;
    const cam = [];
    for (let i = fim; i !== -1; i = veio[i]) cam.push(i);
    return cam.reverse();
  }

  // Distância em km entre dois pontos (aproximação plana, suficiente nesta escala).
  function kmEntre(a, b) {
    const dx = (b.lon - a.lon) * KM_GRAU * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180);
    const dy = (b.lat - a.lat) * KM_GRAU;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // A linha reta entre dois pontos só passa por células transitáveis?
  function livre(p, q) {
    const passos = Math.max(2, Math.ceil(Math.hypot(celX(q.lon) - celX(p.lon), celY(q.lat) - celY(p.lat)) * 4));
    for (let k = 0; k <= passos; k++) {
      const f = k / passos;
      const i = celula(p.lat + (q.lat - p.lat) * f, p.lon + (q.lon - p.lon) * f);
      if (i < 0 || ritmo[i] === Infinity) return false;
    }
    return true;
  }

  // op.fimExato: termina no ponto pedido mesmo que a célula dele seja água (prédio na beira do rio, na cidade).
  function rota(latA, lonA, latB, lonB, op) {
    const a = margemMaisProxima(celula(latA, lonA), RAIO_MARGEM);
    const bClicado = celula(latB, lonB);
    const b = margemMaisProxima(bClicado, RAIO_MARGEM);
    if (a < 0 || b < 0) return null;
    const cam = buscar(a, b);
    if (!cam) return null;
    const ajustado = b !== bClicado && !(op && op.fimExato);
    const centro = (i) => ({ lat: latDe(((i / T.larg) | 0) + 0.5), lon: lonDe(i % T.larg + 0.5), i });

    // Pontos: posição exata de saída, centros das células, destino exato (se não caiu na água).
    const pts = [{ lat: latA, lon: lonA, i: a }];
    for (const i of cam) pts.push(centro(i));
    if (!ajustado) pts.push({ lat: latB, lon: lonB, i: b });
    // Sem desvio até o centro da primeira e da última célula quando a linha reta não passa por água
    // (importante dentro das cidades, onde as distâncias são menores que uma célula).
    if (pts.length > 2 && livre(pts[0], pts[2])) pts.splice(1, 1);
    if (pts.length > 2 && livre(pts[pts.length - 3], pts[pts.length - 1])) pts.splice(pts.length - 2, 1);

    let h = 0, km = 0;
    const saida = [{ lat: pts[0].lat, lon: pts[0].lon, h: 0, km: 0, i: pts[0].i }];
    for (let k = 1; k < pts.length; k++) {
      const d = kmEntre(pts[k - 1], pts[k]);
      km += d;
      h += d * (ritmo[pts[k - 1].i] + ritmo[pts[k].i]) / 2;
      saida.push({ lat: pts[k].lat, lon: pts[k].lon, h, km, i: pts[k].i });
    }
    // Junta trechos em linha reta no mesmo terreno, para a linha ficar leve.
    const simples = [saida[0]];
    for (let k = 1; k < saida.length - 1; k++) {
      const p = simples[simples.length - 1], q = saida[k], r = saida[k + 1];
      const cruz = (q.lon - p.lon) * (r.lat - q.lat) - (q.lat - p.lat) * (r.lon - q.lon);
      const mesmoTerreno = ritmo[p.i] === ritmo[q.i] && ritmo[q.i] === ritmo[r.i];
      if (Math.abs(cruz) > 1e-12 || !mesmoTerreno) simples.push(q);
    }
    if (saida.length > 1) simples.push(saida[saida.length - 1]);
    return { pontos: simples.map(({ lat, lon, h, km }) => ({ lat, lon, h, km })), km, horas: h, ajustado };
  }

  // Tem água (rio/lago) a até km do ponto? (para montar a jangada na margem)
  function aguaPerto(lat, lon, km) {
    if (!grade) return false;
    const x0 = Math.floor(celX(lon)), y0 = Math.floor(celY(lat));
    const r = Math.max(1, Math.ceil(km / kmY));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = x0 + dx, y = y0 + dy;
        if (dentro(x, y) && grade[y * T.larg + x] === 0) return true;
      }
    }
    return false;
  }

  globalThis.Terreno = { carregar, rota, terrenoEm, aguaPerto, definirVelocidades, VELOCIDADE_A_PE };
})();
