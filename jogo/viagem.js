// Movimento do personagem pelo mapa.
//   * Clique no mapa ou num local -> mostra a rota (melhor caminho a pé) e o tempo da viagem.
//   * "Ir" confirma; "Cancelar" descarta. Enquanto a rota é mostrada, o personagem fica parado.
//   * Andando, o relógio avança pelo tempo real da caminhada (Tempo, Terreno)
//     e as barras do personagem caem (Status). Com Cansaço ou Vida em 0% ele para.
//
//   Viagem.iniciar({ mapa, ponto, geo, partida: { lat, lon, nome } })
//     ponto(lat, lon) -> L.LatLng do mapa;  geo(latLng) -> { lat, lon }
//   Viagem.planejar(lat, lon, nome)   (usado também pelo clique nos locais)
//   Viagem.pausar(true|false)         -> para a caminhada (ex.: acampamento aberto) e retoma
(function () {
  'use strict';

  let mapa, ponto, geo;
  let pos = null;            // posição do personagem { lat, lon }
  let viagem = null;         // { rota, nome, h }  -> caminhada em andamento
  let previa = null;         // { rota, nome }     -> rota mostrada esperando confirmação
  let pronto = false;
  let pausado = false;
  let marcador, linhaPrevia, linhaViagem, marcaDestino, ultimo = 0, avisoAte = 0;
  const painel = () => document.getElementById('painel');
  const relogio = () => document.getElementById('relogio');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kmTxt = (km) => km.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';

  function iniciar(op) {
    mapa = op.mapa; ponto = op.ponto; geo = op.geo;
    pos = { lat: op.partida.lat, lon: op.partida.lon };
    marcador = L.marker(ponto(pos.lat, pos.lon), {
      icon: L.divIcon({ className: 'jogador', html: '<span class="pulso"></span><span class="ponto"></span>', iconSize: [0, 0] }),
      interactive: false, zIndexOffset: 20000
    }).addTo(mapa);
    linhaViagem = L.polyline([], { color: '#f4e7b5', weight: 3, opacity: 0.85, interactive: false }).addTo(mapa);
    linhaPrevia = L.polyline([], { color: '#f4e7b5', weight: 3, opacity: 0.95, dashArray: '7 7', interactive: false }).addTo(mapa);
    marcaDestino = L.marker(ponto(pos.lat, pos.lon), {
      icon: L.divIcon({ className: 'destino', html: '<span></span>', iconSize: [0, 0] }),
      interactive: false, zIndexOffset: 19000
    });
    mapa.on('click', (e) => { const g = geo(e.latlng); planejar(g.lat, g.lon, null); });
    Tempo.ouvir(() => { relogio().textContent = Tempo.texto(); });
    relogio().textContent = Tempo.texto();
    painel().addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.acao === 'ir') confirmar();
      else fecharPrevia();
    });
    Terreno.carregar().then(() => { pronto = true; }).catch((e) => {
      mostrar(`<div class="erro">Erro ao carregar o terreno: ${esc(e.message)}</div>`);
    });
    requestAnimationFrame(passo);
  }

  // ---------------------------------------------------------------- planejar e confirmar
  function planejar(lat, lon, nome) {
    if (!pronto) return;
    if (!Status.podeAgir()) {
      mostrar(`<div class="erro">${motivoParado()}</div>`);
      return;
    }
    const r = Terreno.rota(pos.lat, pos.lon, lat, lon);
    previa = { rota: r, nome };
    if (!r) {
      linhaPrevia.setLatLngs([]);
      marcaDestino.remove();
      mostrar(`<div class="titulo">${esc(nome || 'Ponto no mapa')}</div>` +
        '<div class="erro">Sem caminho a pé até aqui.</div>' +
        '<div class="botoes"><button data-acao="cancelar">OK</button></div>');
      return;
    }
    linhaPrevia.setLatLngs(r.pontos.map((p) => ponto(p.lat, p.lon)));
    const fim = r.pontos[r.pontos.length - 1];
    marcaDestino.setLatLng(ponto(fim.lat, fim.lon)).addTo(mapa);
    mostrar(`<div class="titulo">${esc(nome || 'Ponto no mapa')}</div>` +
      `<div class="linha">${kmTxt(r.km)} · ${Tempo.duracao(r.horas)} a pé</div>` +
      `<div class="sub">Chegada: ${Tempo.texto(Math.floor(Tempo.minutos) + Math.round(r.horas * 60))}</div>` +
      (r.ajustado ? '<div class="sub aviso">Destino na água: a rota vai até a margem.</div>' : '') +
      '<div class="botoes"><button data-acao="ir">Ir</button><button data-acao="cancelar">Cancelar</button></div>');
  }

  function confirmar() {
    if (!previa || !previa.rota) return fecharPrevia();
    viagem = { rota: previa.rota, nome: previa.nome, h: 0 };
    previa = null;
    linhaPrevia.setLatLngs([]);
    linhaViagem.setLatLngs(viagem.rota.pontos.map((p) => ponto(p.lat, p.lon)));
    painelViagem();
  }

  function fecharPrevia() {
    previa = null;
    linhaPrevia.setLatLngs([]);
    if (viagem) {
      const fim = viagem.rota.pontos[viagem.rota.pontos.length - 1];
      marcaDestino.setLatLng(ponto(fim.lat, fim.lon));
      painelViagem();
    } else {
      marcaDestino.remove();
      esconder();
    }
  }

  // ---------------------------------------------------------------- caminhada
  function posicaoEm(rota, h) {
    const p = rota.pontos;
    let k = 0;
    while (k < p.length - 2 && p[k + 1].h < h) k++;
    const a = p[k], b = p[k + 1] || a;
    const f = b.h > a.h ? Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))) : 1;
    return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, km: a.km + (b.km - a.km) * f, k };
  }

  function passo(agora) {
    const dt = ultimo ? Math.min(0.25, (agora - ultimo) / 1000) : 0;
    ultimo = agora;
    if (viagem && !previa && !pausado && dt > 0) {
      const r = viagem.rota;
      const dh = Math.min(dt / Tempo.SEGUNDOS_POR_HORA, r.horas - viagem.h, Status.horasAteParar('andar'));
      viagem.h += dh;
      const visivel = mapa.getBounds().contains(marcador.getLatLng());
      const p = posicaoEm(r, viagem.h);
      pos = { lat: p.lat, lon: p.lon };
      marcador.setLatLng(ponto(pos.lat, pos.lon));
      linhaViagem.setLatLngs([ponto(pos.lat, pos.lon)].concat(r.pontos.slice(p.k + 1).map((q) => ponto(q.lat, q.lon))));
      Tempo.avancar(dh * 60);
      Status.gastar('andar', dh);
      if (visivel && !mapa.getBounds().pad(-0.15).contains(marcador.getLatLng())) {
        mapa.panTo(marcador.getLatLng(), { animate: true, duration: 0.6 });
      }
      if (!Status.podeAgir()) parou();
      else if (viagem.h >= r.horas - 1e-9) chegou();
      else painelViagem(r.km - p.km, r.horas - viagem.h);
    }
    if (avisoAte && agora > avisoAte && !viagem && !previa) { avisoAte = 0; esconder(); }
    requestAnimationFrame(passo);
  }

  function painelViagem(faltaKm, faltaH) {
    const r = viagem.rota;
    if (faltaKm === undefined) { faltaKm = r.km; faltaH = r.horas; }
    mostrar(`<div class="titulo">Indo para ${esc(viagem.nome || 'ponto no mapa')}</div>` +
      `<div class="linha">Faltam ${kmTxt(faltaKm)} · ${Tempo.duracao(faltaH)}</div>`);
  }

  function chegou() {
    const nome = viagem.nome;
    viagem = null;
    linhaViagem.setLatLngs([]);
    marcaDestino.remove();
    mostrar(`<div class="titulo">Chegou${nome ? ': ' + esc(nome) : ''}</div>`);
    avisoAte = performance.now() + 3000;
  }

  function motivoParado() {
    return Status.valores.vida <= 0 ? 'Vida em 0%: o personagem não consegue fazer nada.'
                                    : 'Cansaço em 0%: o personagem não consegue fazer nada.';
  }

  function parou() {
    viagem = null;
    linhaViagem.setLatLngs([]);
    marcaDestino.remove();
    mostrar(`<div class="erro">${motivoParado()}</div>`);
  }

  // ---------------------------------------------------------------- painel
  function mostrar(html) { const p = painel(); p.innerHTML = html; p.hidden = false; }
  function esconder() { const p = painel(); p.hidden = true; p.innerHTML = ''; }

  globalThis.Viagem = {
    iniciar, planejar,
    pausar(v) { pausado = !!v; },
    get posicao() { return pos && { ...pos }; },
    get andando() { return !!viagem; }
  };
})();
