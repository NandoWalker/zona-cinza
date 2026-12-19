// Movimento do personagem pelo mapa (a pé ou com veículo em uso; anfíbio e helicóptero andam na água sozinhos).
// Barco/jangada são acessórios: se vão junto (Inventario.barcoTravessia), a rota pode passar pela água e esses
// trechos são feitos no barco (velocidade, combustível e desgaste do barco); em terra volta ao veículo em uso.
//   * Clique no mapa ou num local -> mostra a rota (melhor caminho para o meio de transporte atual) e o tempo.
//   * "Ir" confirma; "Cancelar" descarta. Enquanto a rota é mostrada, o personagem fica parado.
//   * Em deslocamento, o relógio avança, as barras caem (Status) e veículos a motor consomem combustível/durabilidade.
(function () {
  'use strict';

  let mapa, ponto, geo;
  let pos = null;            // posição do personagem { lat, lon }
  let viagem = null;         // { rota, nome, h, kmAnt } -> deslocamento em andamento
  let previa = null;         // { rota, nome, lat, lon } -> rota mostrada esperando confirmação
  let pronto = false;
  let pausado = false;
  let marcador, linhaPrevia, linhaViagem, marcaDestino, ultimo = 0, avisoAte = 0;

  const painel = () => document.getElementById('painel');
  const relogio = () => document.getElementById('relogio');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kmTxt = (km) => km.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';

  // Descobre se há um veículo montado operacional (com integridade > 0 e combustível disponível)
  function veiculoOperacional() {
    if (!globalThis.Inventario || !Inventario.veiculoAtivo) return null;
    const vid = Inventario.veiculoAtivo;
    const v = globalThis.VEICULOS && VEICULOS[vid];
    if (!v) return null;
    if (Inventario.durVeiculoAtual(vid) <= 0) return null;
    if (v.comb && v.mlKm > 0 && Inventario.qtd(v.comb) <= 0) return null;
    return { id: vid, ...v };
  }

  // Barco que faz a travessia agora (só quando o veículo em uso não anda na água sozinho)
  function barcoDaAgua() {
    const v = veiculoOperacional();
    if (v && v.vel.agua > 0) return null;
    return globalThis.Inventario && Inventario.barcoTravessia ? Inventario.barcoTravessia() : null;
  }
  const naAguaEm = (p) => !!(p && Terreno.terrenoEm(p.lat, p.lon) === 'agua');

  function modoAtividade(naAgua) {
    if (naAgua) {
      const b = barcoDaAgua();
      if (b) return VEICULOS[b.id].comb ? 'dirigir' : 'pedalar';
    }
    const v = veiculoOperacional();
    if (!v) return 'andar';
    if (v.comb) return 'dirigir';
    return 'pedalar';
  }

  // Quilômetros da rota que passam pela água (amostra os segmentos a cada ~150 m)
  function kmNaAgua(rota) {
    const p = rota.pontos;
    let km = 0;
    for (let k = 0; k + 1 < p.length; k++) {
      const a = p[k], b = p[k + 1], d = b.km - a.km;
      if (!(d > 0)) continue;
      const n = Math.max(1, Math.ceil(d / 0.15));
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        if (Terreno.terrenoEm(a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f) === 'agua') km += d / n;
      }
    }
    return km;
  }

  function atualizarVelocidades() {
    if (!globalThis.Terreno || !Terreno.definirVelocidades) return;
    const v = veiculoOperacional();
    const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
    let mapaVel;
    if (v) {
      const mult = 1 + bd * 0.10;
      mapaVel = {};
      for (const k of ['agua', 'estrada', 'campo', 'floresta', 'pantano']) {
        mapaVel[k] = (v.vel[k] || 0) * mult;
      }
    } else {
      const multPerk = 1 + (globalThis.Personagem ? Personagem.nivelPerk('maratonista') * 0.10 : 0);
      const bonusDescanso = bd > 0 ? 3 : 0;
      const base = Terreno.VELOCIDADE_A_PE;
      mapaVel = {
        agua: 0,
        estrada: (base.estrada + bonusDescanso) * multPerk,
        campo: (base.campo + bonusDescanso) * multPerk,
        floresta: (base.floresta + bonusDescanso * 0.7) * multPerk,
        pantano: (base.pantano + bonusDescanso * 0.4) * multPerk
      };
    }
    // Barco/jangada que vai junto: a água vira caminho, na velocidade do barco
    if (!(mapaVel.agua > 0)) {
      const b = barcoDaAgua();
      if (b) mapaVel.agua = VEICULOS[b.id].vel.agua * (1 + bd * 0.10);
    }
    Terreno.definirVelocidades(mapaVel);
  }

  function iniciar(op) {
    mapa = op.mapa; ponto = op.ponto; geo = op.geo;
    pos = { lat: op.partida.lat, lon: op.partida.lon };
    marcador = L.marker(ponto(pos.lat, pos.lon), {
      icon: L.divIcon({ className: 'jogador', html: '<span class="pulso"></span><span class="ponto"></span>', iconSize: [0, 0] }),
      interactive: false, zIndexOffset: 20000
    }).addTo(mapa);
    atualizarMarcador();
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
      else if (b.dataset.acao === 'vasculhar' && globalThis.Procurar) { esconder(); Procurar.abrir(); }
      else fecharPrevia();
    });
    Terreno.carregar().then(() => {
      pronto = true;
      atualizarVelocidades();
    }).catch((e) => {
      mostrar(`<div class="erro">Erro ao carregar o terreno: ${esc(e.message)}</div>`);
    });
    requestAnimationFrame(passo);
  }

  // ---------------------------------------------------------------- planejar e confirmar
  function planejar(lat, lon, nome, op) {
    if (!pronto) return;
    if (!Status.podeAgir()) {
      mostrar(`<div class="erro">${motivoParado()}</div>`);
      return;
    }
    if (globalThis.Inventario && Inventario.sobrecarregado) {
      mostrar(`<div class="erro">Excesso de peso (${Inventario.pesoAtual.toFixed(1)}/${Inventario.pesoMaximo.toFixed(1)} kg): largue itens ou equipe mochila/veículo.</div>`);
      return;
    }
    atualizarVelocidades();
    const v = veiculoOperacional();
    const r = Terreno.rota(pos.lat, pos.lon, lat, lon, op);
    previa = { rota: r, nome, lat, lon };
    const meioTxt = v ? `de ${v.nome}` : 'a pé';

    if (!r) {
      linhaPrevia.setLatLngs([]);
      marcaDestino.remove();
      mostrar(`<div class="titulo">${esc(nome || 'Ponto no mapa')}</div>` +
        `<div class="erro">Sem caminho ${esc(meioTxt)} até aqui.</div>` +
        '<div class="botoes"><button data-acao="cancelar">OK</button></div>');
      return;
    }
    linhaPrevia.setLatLngs(r.pontos.map((p) => ponto(p.lat, p.lon)));
    const fim = r.pontos[r.pontos.length - 1];
    marcaDestino.setLatLng(ponto(fim.lat, fim.lon)).addTo(mapa);

    let combHtml = '';
    if (v && v.comb && v.mlKm > 0) {
      const mult = globalThis.Personagem && Personagem.multEconomiaMotor ? Personagem.multEconomiaMotor() : 1;
      const estMl = Math.ceil(r.km * v.mlKm * mult);
      const temMl = Inventario.qtd(v.comb);
      const falta = temMl < estMl;
      combHtml = `<div class="sub${falta ? ' erro' : ''}">Combustível est.: ${estMl.toLocaleString('pt-BR')} ml de ${ITENS[v.comb].nome} (tem ${temMl.toLocaleString('pt-BR')} ml)</div>`;
    } else if (globalThis.Inventario && Inventario.veiculoAtivo && !v) {
      const vBruto = VEICULOS[Inventario.veiculoAtivo];
      combHtml = `<div class="sub aviso">${esc(vBruto.nome)} sem combustível ou quebrado: rota calculada a pé.</div>`;
    }
    const b = barcoDaAgua();
    const kmAgua = b ? kmNaAgua(r) : 0;
    if (b && kmAgua > 0.05) {
      const vb = VEICULOS[b.id];
      let t = `Água: ${kmTxt(kmAgua)} de ${vb.nome}`;
      if (vb.comb) {
        const mult = globalThis.Personagem && Personagem.multEconomiaMotor ? Personagem.multEconomiaMotor() : 1;
        t += ` · ${ITENS[vb.comb].nome} est. ${Math.ceil(kmAgua * vb.mlKm * mult).toLocaleString('pt-BR')} ml (tem ${Inventario.qtd(vb.comb).toLocaleString('pt-BR')} ml)`;
      }
      if (!Inventario.veiculoAtivo && !vagaEm('pe', b.id)) t += ' · do outro lado o barco fica na margem';
      combHtml += `<div class="sub">${esc(t)}</div>`;
    }

    mostrar(`<div class="titulo">${esc(nome || 'Ponto no mapa')}</div>` +
      `<div class="linha">${kmTxt(r.km)} · ${Tempo.duracao(r.horas)} ${esc(meioTxt)}</div>` +
      combHtml +
      `<div class="sub">Chegada: ${Tempo.texto(Math.floor(Tempo.minutos) + Math.round(r.horas * 60))}</div>` +
      (r.ajustado ? '<div class="sub aviso">Destino na água: a rota vai até a margem (use barco ou anfíbio para navegar).</div>' : '') +
      '<div class="botoes"><button data-acao="ir">Ir</button><button data-acao="cancelar">Cancelar</button></div>');
  }

  function confirmar() {
    if (!previa || !previa.rota) return fecharPrevia();
    if (globalThis.Inventario && Inventario.sobrecarregado) return;
    viagem = { rota: previa.rota, nome: previa.nome, h: 0, kmAnt: 0, agua: naAguaEm(pos) };
    viagem.kmAgua = barcoDaAgua() ? kmNaAgua(viagem.rota) : 0;
    if (viagem.kmAgua > 0) Inventario.embarcar();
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

  // ---------------------------------------------------------------- deslocamento
  function posicaoEm(rota, h) {
    const p = rota.pontos;
    let k = 0;
    while (k < p.length - 2 && p[k + 1].h < h) k++;
    const a = p[k], b = p[k + 1] || a;
    const f = b.h > a.h ? Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))) : 1;
    return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, km: a.km + (b.km - a.km) * f, k };
  }

  // ---------------------------------------------------------------- figura do jogador no mapa
  // você a pé ou o veículo em uso (Figuras), virado para o lado da viagem, mexendo enquanto anda;
  // na água em cima do barco; carretinha com o barco atrás de veículo a motor.
  let grupoFig = null, chaveFig = '', paraEsq = false, ouvindoFrota = false;
  function atualizarMarcador() {
    if (!marcador || !globalThis.Figuras) return;
    if (!ouvindoFrota && globalThis.Inventario && Inventario.ouvir) { ouvindoFrota = true; Inventario.ouvir(() => { grupoFig = null; atualizarMarcador(); }); }
    if (!grupoFig) grupoFig = Figuras.grupo();
    const agua = !!(viagem && viagem.agua);
    const b = agua ? barcoDaAgua() : null;
    const e = { ...grupoFig, agua, barcoAgua: b ? b.id : null, andando: !!(viagem && !previa && !pausado), esq: paraEsq };
    const k = [Figuras.chave(grupoFig), e.agua, e.barcoAgua, e.andando, e.esq].join('|');
    if (k === chaveFig) return;
    chaveFig = k;
    marcador.setIcon(L.divIcon({ className: 'jogador', html: Figuras.htmlJogador(e), iconSize: [0, 0] }));
  }

  function passo(agora) {
    const dt = ultimo ? Math.min(0.25, (agora - ultimo) / 1000) : 0;
    ultimo = agora;
    if (viagem && !previa && !pausado && dt > 0) {
      const r = viagem.rota;
      const ativ = modoAtividade(viagem.agua);
      const dh = Math.min(dt / Tempo.SEGUNDOS_POR_HORA, r.horas - viagem.h, Status.horasAteParar(ativ));
      viagem.h += dh;
      const visivel = mapa.getBounds().contains(marcador.getLatLng());
      const p = posicaoEm(r, viagem.h);
      if (Math.abs(p.lon - pos.lon) > 1e-7) paraEsq = p.lon < pos.lon;
      const dKm = Math.max(0, p.km - (viagem.kmAnt || 0));
      viagem.kmAnt = p.km;
      pos = { lat: p.lat, lon: p.lon };
      marcador.setLatLng(ponto(pos.lat, pos.lon));
      linhaViagem.setLatLngs([ponto(pos.lat, pos.lon)].concat(r.pontos.slice(p.k + 1).map((q) => ponto(q.lat, q.lon))));
      Tempo.avancar(dh * 60);
      Status.gastar(ativ, dh);

      let falhaVeic = null;
      const vOp = veiculoOperacional();
      const naAgua = naAguaEm(pos);
      const bAgua = naAgua ? barcoDaAgua() : null;
      if (naAgua && viagem.kmAgua > 0 && !(vOp && vOp.vel.agua > 0) && !bAgua) {
        // ex.: segunda travessia a pé depois que o Barco a Motor ficou na outra margem
        falhaVeic = 'Sem barco para atravessar a água daqui.';
      } else if (bAgua && dKm > 0) {
        // trecho de água: gasta o barco, não o veículo que vai em cima dele
        const resB = Inventario.gastarVeiculoKm(dKm, bAgua);
        if (resB.semCombustivel) falhaVeic = `${VEICULOS[bAgua.id].nome}: combustível esgotado!`;
        else if (resB.quebrou) falhaVeic = `${VEICULOS[bAgua.id].nome} quebrou (0 km de integridade)!`;
      } else if (vOp && dKm > 0) {
        const resV = Inventario.gastarVeiculoKm(dKm);
        if (resV.semCombustivel) falhaVeic = 'Combustível esgotado! Veículo parou.';
        else if (resV.quebrou) falhaVeic = 'O veículo sofreu pane mecânica (0 km de integridade)!';
      }
      // saiu da água a pé: o Barco a Motor fica na margem (a jangada vai nas costas)
      if (viagem.agua && !naAgua) Inventario.desembarcar();
      viagem.agua = naAgua;

      if (visivel && !mapa.getBounds().pad(-0.15).contains(marcador.getLatLng())) {
        mapa.panTo(marcador.getLatLng(), { animate: true, duration: 0.6 });
      }
      if (falhaVeic) parouComMensagem(falhaVeic);
      else if (!Status.podeAgir()) parou();
      else if (viagem.h >= r.horas - 1e-9) chegou();
      else painelViagem(r.km - p.km, r.horas - viagem.h);
    }
    if (avisoAte && agora > avisoAte && !viagem && !previa) { avisoAte = 0; esconder(); }
    atualizarMarcador();
    requestAnimationFrame(passo);
  }

  function painelViagem(faltaKm, faltaH) {
    const r = viagem.rota;
    if (faltaKm === undefined) { faltaKm = r.km; faltaH = r.horas; }
    const v = veiculoOperacional();
    const combSub = v && v.comb ? `<div class="sub">${esc(v.nome)} · ${ITENS[v.comb].nome}: ${Inventario.qtd(v.comb).toLocaleString('pt-BR')} ml</div>` : (v ? `<div class="sub">${esc(v.nome)}</div>` : '');
    mostrar(`<div class="titulo">Indo para ${esc(viagem.nome || 'ponto no mapa')}</div>` +
      `<div class="linha">Faltam ${kmTxt(faltaKm)} · ${Tempo.duracao(faltaH)}</div>` +
      combSub);
  }

  function chegou() {
    const nome = viagem.nome;
    viagem = null;
    linhaViagem.setLatLngs([]);
    marcaDestino.remove();
    if (nome && globalThis.Diario) Diario.registrar(`Chegou a ${nome}.`, 'viagem');
    const loc = globalThis.Procurar && Procurar.localMaisProximo(pos);
    const aqui = loc && (Procurar.rotuloAqui ? Procurar.rotuloAqui(pos) : loc.nome);
    mostrar(`<div class="titulo">Chegou${nome ? ': ' + esc(nome) : ''}</div>` +
      (loc ? `<div class="botoes"><button data-acao="vasculhar">Procurar em ${esc(aqui)}</button><button data-acao="cancelar">Fechar</button></div>` : ''));
    avisoAte = performance.now() + (loc ? 7000 : 3000);
  }

  function motivoParado() {
    return Status.valores.vida <= 0 ? 'Vida em 0%: o personagem não consegue fazer nada.'
                                    : 'Cansaço em 0%: descanse no Acampamento ou consuma energizante.';
  }

  function parou() {
    parouComMensagem(motivoParado());
  }

  function parouComMensagem(txt) {
    viagem = null;
    linhaViagem.setLatLngs([]);
    marcaDestino.remove();
    mostrar(`<div class="erro">${esc(txt)}</div>`);
  }

  function mostrar(html) { const p = painel(); p.innerHTML = html; p.hidden = false; }
  function esconder() { const p = painel(); p.hidden = true; p.innerHTML = ''; }

  globalThis.Viagem = {
    iniciar, planejar, atualizarVelocidades, veiculoOperacional,
    pausar(v) { pausado = !!v || !!(globalThis.Status && Status.morto); },
    get posicao() { return pos && { ...pos }; },
    get andando() { return !!viagem; },
    exportar() { return { pos: pos && { ...pos }, viagem: viagem && { ...viagem } }; },
    importar(d) {
      if (!d || !d.pos || !Number.isFinite(d.pos.lat) || !Number.isFinite(d.pos.lon)) return;
      pos = { lat: d.pos.lat, lon: d.pos.lon };
      marcador.setLatLng(ponto(pos.lat, pos.lon));
      mapa.setView(ponto(pos.lat, pos.lon), mapa.getZoom(), { animate: false });
      previa = null;
      linhaPrevia.setLatLngs([]);
      const v = d.viagem;
      if (v && v.rota && Array.isArray(v.rota.pontos) && v.rota.pontos.length && Number.isFinite(v.h)) {
        viagem = { rota: v.rota, nome: v.nome || null, h: v.h, kmAnt: Number(v.kmAnt) || 0, agua: !!v.agua, kmAgua: Number(v.kmAgua) || 0 };
        const p = posicaoEm(v.rota, v.h);
        linhaViagem.setLatLngs([ponto(pos.lat, pos.lon)].concat(v.rota.pontos.slice(p.k + 1).map((q) => ponto(q.lat, q.lon))));
        const fim = v.rota.pontos[v.rota.pontos.length - 1];
        marcaDestino.setLatLng(ponto(fim.lat, fim.lon)).addTo(mapa);
        painelViagem(v.rota.km - p.km, v.rota.horas - v.h);
      } else {
        viagem = null;
        linhaViagem.setLatLngs([]);
        marcaDestino.remove();
      }
    }
  };
})();
