// Combate tático por turnos em grade 2D (9 x 6):
//   - Pontos de Ação (PA), movimentação, coberturas, alcance de armas, gasto de munição e durabilidade
//   - Escudo de blindagem da armadura equipada, explosivos, curativos rápidos e Perks reativos
//   - Saque e carneamento (com bônus de Faca e Perk Açougueiro) ao vencer
(function () {
  'use strict';

  const LARG = 9, ALT = 6;

  // Catálogo de inimigos da Zona (cat: 'animal' | 'humano' | 'mutante')
  const INIMIGOS = {
    rato_mutante: {
      nome: 'Rato Mutante', icone: '🐀', cat: 'animal', qtd: [2, 3],
      vida: 20, blindagem: 0, dano: [5, 9], alcance: 1, mov: 3, xp: 18,
      loot: [['carne_rato', 0.8, 1, 2], ['ossos', 0.4, 1, 2]]
    },
    cao_selvagem: {
      nome: 'Cão Selvagem', icone: '🐕', cat: 'animal', qtd: [1, 2],
      vida: 34, blindagem: 0, dano: [8, 14], alcance: 1, mov: 3, xp: 28,
      loot: [['carne_crua', 0.75, 1, 2], ['pele_crua', 0.6, 1, 1], ['ossos', 0.5, 1, 2]]
    },
    javali: {
      nome: 'Javali', icone: '🐗', cat: 'animal', qtd: [1, 2],
      vida: 56, blindagem: 10, dano: [12, 19], alcance: 1, mov: 2, xp: 45,
      loot: [['carne_gordurosa', 0.8, 1, 3], ['pele_crua', 0.75, 1, 2], ['gordura', 0.65, 1, 2], ['ossos', 0.6, 1, 3]]
    },
    lobo: {
      nome: 'Lobo Cinzento', icone: '🐺', cat: 'animal', qtd: [1, 2],
      vida: 46, blindagem: 0, dano: [11, 18], alcance: 1, mov: 3, xp: 40, sangra: 3,
      loot: [['carne_crua', 0.8, 1, 2], ['pele_crua', 0.8, 1, 2], ['ossos', 0.5, 1, 2]]
    },
    urso: {
      nome: 'Urso Pardo', icone: '🐻', cat: 'animal', qtd: [1, 1],
      vida: 115, blindagem: 20, dano: [20, 30], alcance: 1, mov: 2, xp: 95,
      loot: [['carne_gordurosa', 0.95, 2, 4], ['pele_grossa', 0.85, 1, 2], ['gordura', 0.85, 2, 4], ['ossos', 0.8, 2, 4]]
    },
    saqueador: {
      nome: 'Saqueador', icone: '🥷', cat: 'humano', qtd: [1, 2],
      vida: 45, blindagem: 12, dano: [9, 15], alcance: 3, mov: 2, xp: 42,
      loot: [['trapos', 0.7, 1, 3], ['municao_pistola', 0.5, 3, 8], ['cartucho_caseiro', 0.45, 3, 7], ['fosforos', 0.45, 2, 6], ['gazua', 0.25, 1, 1], ['carne_enlatada', 0.3, 1, 1]]
    },
    bandido_armado: {
      nome: 'Bandido Armado', icone: '🔫', cat: 'humano', qtd: [1, 2],
      vida: 65, blindagem: 28, dano: [14, 22], alcance: 4, mov: 2, xp: 68,
      loot: [['municao_pistola', 0.6, 5, 12], ['cartucho_escopeta', 0.45, 3, 7], ['bandagem_esteril', 0.5, 1, 2], ['pecas_arma', 0.4, 1, 2], ['aguardente', 0.35, 1, 1], ['makarov', 0.12, 1, 1]]
    },
    mercenario: {
      nome: 'Mercenário Blindado', icone: '🪖', cat: 'humano', qtd: [1, 2],
      vida: 90, blindagem: 55, dano: [19, 29], alcance: 5, mov: 2, xp: 110,
      loot: [['municao_fuzil_assalto', 0.75, 8, 18], ['municao_rifle', 0.45, 5, 12], ['antibioticos', 0.35, 1, 1], ['pecas_arma', 0.6, 1, 3], ['granada_polvora', 0.25, 1, 1], ['ak74', 0.1, 1, 1]]
    },
    cao_radioativo: {
      nome: 'Cão Radioativo', icone: '☢️', cat: 'mutante', qtd: [1, 2],
      vida: 52, blindagem: 8, dano: [12, 19], alcance: 1, mov: 3, xp: 55, radHit: 4,
      loot: [['carne_mutante', 0.75, 1, 2], ['linfa_mutante', 0.55, 1, 2], ['pele_crua', 0.5, 1, 1], ['ossos', 0.5, 1, 2]]
    },
    javali_mutante: {
      nome: 'Javali da Zona', icone: '🐗', cat: 'mutante', qtd: [1, 2],
      vida: 85, blindagem: 30, dano: [16, 25], alcance: 1, mov: 2, xp: 80, radHit: 5,
      loot: [['carne_mutante', 0.85, 2, 3], ['pele_grossa', 0.7, 1, 2], ['quitina', 0.65, 2, 5], ['linfa_mutante', 0.6, 1, 2]]
    },
    sanguessuga: {
      nome: 'Sanguessuga do Pântano', icone: '🩸', cat: 'mutante', qtd: [1, 2],
      vida: 78, blindagem: 15, dano: [16, 26], alcance: 1, mov: 3, xp: 88, sangra: 5, radHit: 6,
      loot: [['sangue_mutante', 0.8, 1, 3], ['linfa_mutante', 0.7, 1, 3], ['carne_mutante', 0.6, 1, 2]]
    },
    mutante_zona: {
      nome: 'Predador da Zona', icone: '👹', cat: 'mutante', qtd: [1, 1],
      vida: 140, blindagem: 45, dano: [24, 36], alcance: 2, mov: 3, xp: 145, sangra: 6, radHit: 8,
      loot: [['sangue_mutante', 0.9, 2, 4], ['linfa_mutante', 0.85, 2, 4], ['quitina', 0.8, 4, 8], ['carne_mutante', 0.8, 2, 3]]
    }
  };

  const ITENS_BIO = new Set(['carne_rato', 'carne_crua', 'carne_gordurosa', 'carne_mutante', 'pele_crua', 'pele_grossa', 'gordura', 'ossos', 'linfa_mutante', 'sangue_mutante', 'quitina']);

  let raiz, caixa, aberto = false;
  let b = null; // estado da batalha atual
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function distGrade(a, c) {
    return Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y)); // distância Chebyshev (8 direções)
  }

  function distPassos(a, c) {
    return Math.abs(a.x - c.x) + Math.abs(a.y - c.y);
  }

  function armaAtual() {
    const id = Personagem.equipados.arma;
    if (id && DADOS_ARMAS[id] && Inventario.qtd(id) > 0) {
      return { id, nome: ITENS[id].nome, ...DADOS_ARMAS[id] };
    }
    // Se tiver faca na mochila, usa faca improvisada; senão punhos
    const facaId = Personagem.encontrarFerramenta('Faca');
    if (facaId) return { id: facaId, nome: ITENS[facaId].nome, tipo: 'corpo', dano: [9, 14], alcance: 1, pa: 1, municao: null, faca: true };
    return { id: null, nome: 'Punhos', tipo: 'corpo', dano: [5, 9], alcance: 1, pa: 1, municao: null };
  }

  function alcanceEfetivo(arma) {
    const bonus = arma.alcance > 1 ? Personagem.nivelPerk('olho_agucado') : 0;
    return arma.alcance + bonus;
  }

  function movPorPA() {
    const perk = Personagem.nivelPerk('passo_rapido');
    const buff = Status.buffComida && Status.buffComida.movCombate ? Status.buffComida.movCombate : 0;
    return 2 + perk + buff;
  }

  function temMunicao(arma) {
    if (!arma.municao) return true;
    const custo = arma.custoMunicao || 1;
    return Inventario.qtd(arma.municao) >= custo;
  }

  function ocupada(x, y) {
    if (x < 0 || y < 0 || x >= LARG || y >= ALT) return true;
    if (b.obstaculos.some((o) => o.x === x && o.y === y)) return true;
    if (b.jog.x === x && b.jog.y === y) return true;
    if (b.inimigos.some((e) => e.vida > 0 && e.x === x && e.y === y)) return true;
    return false;
  }

  // Próximo passo do inimigo pelo caminho mais curto até o jogador, contornando obstáculos e outros inimigos
  function passoRumoAoJogador(e) {
    const dist = Array.from({ length: ALT }, () => Array(LARG).fill(Infinity));
    const livre = (x, y) => x >= 0 && y >= 0 && x < LARG && y < ALT &&
      !b.obstaculos.some((o) => o.x === x && o.y === y) &&
      !b.inimigos.some((o) => o !== e && o.vida > 0 && o.x === x && o.y === y);
    dist[b.jog.y][b.jog.x] = 0;
    const fila = [b.jog];
    while (fila.length) {
      const a = fila.shift();
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const x = a.x + ox, y = a.y + oy;
        if ((ox || oy) && livre(x, y) && dist[y][x] === Infinity) { dist[y][x] = dist[a.y][a.x] + 1; fila.push({ x, y }); }
      }
    }
    const dx = Math.sign(b.jog.x - e.x), dy = Math.sign(b.jog.y - e.y);
    const viz = [{ x: e.x + dx, y: e.y + dy }, { x: e.x + dx, y: e.y }, { x: e.x, y: e.y + dy }];
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (ox || oy) viz.push({ x: e.x + ox, y: e.y + oy });
    let melhor = null, dMelhor = dist[e.y][e.x];
    for (const c of viz) {
      if (ocupada(c.x, c.y)) continue;
      if (dist[c.y][c.x] < dMelhor) { melhor = c; dMelhor = dist[c.y][c.x]; }
    }
    return melhor;
  }

  function emCobertura(ent) {
    return b.obstaculos.some((o) => Math.abs(o.x - ent.x) <= 1 && Math.abs(o.y - ent.y) <= 1);
  }

  function log(txt) {
    b.logs.unshift(txt);
    if (b.logs.length > 25) b.logs.length = 25;
  }

  // ---------------------------------------------------------------- Iniciar Batalha
  function iniciar(idInimigo, op) {
    const def = INIMIGOS[idInimigo] || INIMIGOS.saqueador;
    if (globalThis.fecharMenus) globalThis.fecharMenus('combate');
    Viagem.pausar(true);

    const paMax = 4 + Personagem.nivelPerk('treinamento');
    const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
    const buff = Status.buffComida;
    const paIni = Math.min(paMax + 2, 3 + Personagem.nivelPerk('tatica') + (bd === 3 ? 1 : 0) + (buff?.paInicio || 0));
    const paRegen = 3 + Personagem.nivelPerk('treinamento') + (buff?.paTurno || 0);

    // Gera 4 a 6 coberturas no meio do mapa
    const obstaculos = [];
    const tiposObs = [
      { icone: '🪨', nome: 'Escombros' },
      { icone: '🪵', nome: 'Tronco' },
      { icone: '🚗', nome: 'Carcaça' }
    ];
    const qtdObs = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < qtdObs; i++) {
      const ox = 2 + Math.floor(Math.random() * (LARG - 4));
      const oy = Math.floor(Math.random() * ALT);
      if (!obstaculos.some((o) => o.x === ox && o.y === oy)) {
        obstaculos.push({ x: ox, y: oy, ...tiposObs[i % tiposObs.length] });
      }
    }

    // Gera inimigos no lado direito
    const qtdInim = def.qtd[0] + Math.floor(Math.random() * (def.qtd[1] - def.qtd[0] + 1));
    const inimigos = [];
    for (let i = 0; i < qtdInim; i++) {
      let ex = LARG - 1 - (i % 2), ey = (1 + i * 2) % ALT;
      while (inimigos.some((e) => e.x === ex && e.y === ey)) ey = (ey + 1) % ALT;
      inimigos.push({
        uid: i + 1,
        tipoId: idInimigo,
        nome: qtdInim > 1 ? `${def.nome} #${i + 1}` : def.nome,
        icone: def.icone,
        cat: def.cat,
        x: ex, y: ey,
        vida: def.vida, vidaMax: def.vida,
        blindagem: def.blindagem, blindagemMax: def.blindagem,
        dano: def.dano, alcance: def.alcance, mov: def.mov, xp: def.xp,
        sangra: def.sangra || 0, radHit: def.radHit || 0,
        sangrando: 0, atordoado: false,
        loot: def.loot
      });
    }

    b = {
      localNome: (op && op.localNome) || 'Zona de Exclusão',
      turno: 1,
      fase: 'jogador', // 'jogador' | 'vitoria' | 'derrota'
      acao: 'atacar',  // 'mover' | 'atacar' | 'molotov' | 'granada_polvora'
      pa: paIni, paMax, paRegen,
      jog: { x: 1, y: Math.floor(ALT / 2), escudo: Personagem.blindagemAtual(), escudoMax: Personagem.blindagemAtual(), sangrando: 0 },
      abatidos: 0,
      usouSortudo: false,
      usouVingador: false,
      usouNinguemSai: false,
      obstaculos,
      inimigos,
      espolios: [],
      xpTotal: 0,
      logs: [`Encontro hostil em ${(op && op.localNome) || 'campo aberto'}: ${inimigos.length}x ${def.nome}!`]
    };

    aberto = true;
    raiz.hidden = false;
    document.body.classList.add('modal-aberto');
    desenhar();
  }

  // ---------------------------------------------------------------- Cálculo de Dano
  function multDanoJogador(arma, alvo) {
    let m = 1;
    const mapPerk = {
      pistola: 'esp_pistola', escopeta: 'esp_escopeta', fuzil: 'esp_fuzil',
      rifle: 'esp_rifle', metralhadora: 'esp_metralha', pesada: 'esp_metralha',
      besta: 'esp_besta', corpo: 'esp_corpo'
    };
    const pid = mapPerk[arma.tipo];
    if (pid) {
      const taxa = pid === 'esp_corpo' ? 0.09 : pid === 'esp_besta' ? 0.08 : 0.07;
      m += Personagem.nivelPerk(pid) * taxa;
    }
    if (alvo.cat === 'humano') m += Personagem.nivelPerk('cacador_cabecas') * 0.12;
    if (alvo.cat === 'mutante' || alvo.tipoId === 'rato_mutante') m += Personagem.nivelPerk('cacador_monstros') * 0.12;

    const buff = Status.buffComida;
    if (buff) {
      if (alvo.cat === 'animal' && buff.danoAnimal) m += buff.danoAnimal;
      if (alvo.cat === 'humano' && buff.danoHumano) m += buff.danoHumano;
      if (alvo.cat === 'mutante' && buff.danoMutante) m += buff.danoMutante;
      if (buff.blini && b.abatidos > 0) m += b.abatidos * 0.10;
    }
    return m;
  }

  function aplicarDanoInimigo(alvo, danoBruto, op) {
    if (alvo.vida <= 0) return;
    let d = Math.round(danoBruto);
    if (op && op.distancia && emCobertura(alvo)) d = Math.max(1, Math.round(d * 0.78));
    if (op && op.critico && Math.random() < op.critico) {
      d = Math.round(d * 1.5);
      log(`Acerto crítico em ${alvo.nome}!`);
    }
    const perf = (op && op.perfura) || 0;
    if (alvo.blindagem > 0 && perf < 1) {
      const direto = Math.round(d * perf);
      const noEscudo = d - direto;
      const absorvido = Math.min(alvo.blindagem, noEscudo);
      alvo.blindagem -= absorvido;
      const sobra = noEscudo - absorvido + direto;
      alvo.vida = Math.max(0, alvo.vida - sobra);
    } else {
      alvo.vida = Math.max(0, alvo.vida - d);
    }
    if (op && op.sangramento && alvo.vida > 0) alvo.sangrando = Math.max(alvo.sangrando, op.sangramento);
    if (op && op.atordoa && alvo.vida > 0) { alvo.atordoado = true; log(`${alvo.nome} ficou atordoado!`); }
    log(`${alvo.nome} sofreu ${d} de dano${alvo.vida <= 0 ? ' e tombou!' : ` (${alvo.vida}/${alvo.vidaMax} PV)`}.`);

    if (alvo.vida <= 0) {
      b.abatidos++;
      if (b.fase === 'jogador' && Personagem.nivelPerk('carrasco') > 0) {
        b.pa = Math.min(b.paMax + 2, b.pa + 1);
        log('Perk Carrasco: +1 PA recuperado!');
      }
    }
  }

  function checarFimCombate() {
    if (Status.valores.vida <= 0) {
      b.fase = 'derrota';
      if (globalThis.Diario) Diario.registrar(`Caiu gravemente ferido em combate em ${b.localNome}.`, 'perigo');
      return true;
    }
    if (b.inimigos.every((e) => e.vida <= 0)) {
      b.fase = 'vitoria';
      gerarEspoliosVitoria();
      return true;
    }
    return false;
  }

  function gerarEspoliosVitoria() {
    const temFaca = !!Personagem.encontrarFerramenta('Faca');
    const multBio = (temFaca ? 1 : 0.65) * (1 + Personagem.nivelPerk('acougueiro') * 0.25);
    const acum = {};
    let xp = 0;
    for (const e of b.inimigos) {
      xp += e.xp;
      for (const [item, ch, mn, mx] of e.loot) {
        if (Math.random() <= ch) {
          let q = mn + Math.floor(Math.random() * (mx - mn + 1));
          if (ITENS_BIO.has(item)) q = Math.max(1, Math.round(q * multBio));
          acum[item] = (acum[item] || 0) + q;
        }
      }
    }
    if (temFaca && b.inimigos.some((e) => e.cat !== 'humano')) Personagem.usarFerramenta('Faca', 1);
    b.xpTotal = xp;
    b.espolios = Object.entries(acum).map(([item, qtd]) => ({ item, qtd }));
    Tempo.avancar(15);
    Status.gastar('combate', 0.25);
    Personagem.ganharXP(xp, 'combate');
    if (globalThis.Diario) {
      Diario.registrar(`Vitória em ${b.localNome}: ${b.inimigos.length} inimigo(s) abatido(s) (+${xp} XP).`, 'combate');
    }
  }

  // ---------------------------------------------------------------- Ações do Jogador
  function celulasAlcanceMov() {
    const maxP = movPorPA();
    const res = [];
    for (let y = 0; y < ALT; y++) {
      for (let x = 0; x < LARG; x++) {
        const d = distPassos(b.jog, { x, y });
        if (d >= 1 && d <= maxP && !ocupada(x, y)) res.push({ x, y });
      }
    }
    return res;
  }

  function clicarCelula(x, y) {
    if (!b || b.fase !== 'jogador') return;

    // 1. Movimento
    if (b.acao === 'mover') {
      if (b.pa < 1) { log('PA insuficiente para mover.'); return desenhar(); }
      const d = distPassos(b.jog, { x, y });
      if (d < 1 || d > movPorPA() || ocupada(x, y)) return;
      b.jog.x = x; b.jog.y = y;
      b.pa -= 1;
      log(`Moveu para (${x + 1}, ${y + 1}).`);
      return desenhar();
    }

    // 2. Explosivos arremessáveis (Molotov / Granada)
    if (b.acao === 'molotov' || b.acao === 'granada_polvora') {
      const idExp = b.acao;
      if (b.pa < 2 || Inventario.qtd(idExp) <= 0) return;
      if (distGrade(b.jog, { x, y }) > 4) { log('Alvo fora do alcance de arremesso (máx. 4).'); return desenhar(); }
      Inventario.remover(idExp, 1);
      b.pa -= 2;
      const ehGran = idExp === 'granada_polvora';
      log(`Lançou ${ITENS[idExp].nome}!`);
      for (const e of b.inimigos) {
        if (e.vida <= 0) continue;
        if (Math.abs(e.x - x) + Math.abs(e.y - y) <= 1) {
          const dn = ehGran ? (38 + Math.floor(Math.random() * 18)) : (26 + Math.floor(Math.random() * 14));
          aplicarDanoInimigo(e, dn, { sangramento: ehGran ? 0 : 6, atordoa: ehGran && Math.random() < 0.45 });
        }
      }
      b.acao = 'atacar';
      checarFimCombate();
      return desenhar();
    }

    // 3. Ataque com arma equipada
    const alvo = b.inimigos.find((e) => e.vida > 0 && e.x === x && e.y === y);
    if (!alvo) return;
    atacarAlvo(alvo, false);
  }

  function atacarAlvo(alvo, ehReacao) {
    const arma = armaAtual();
    const custoPa = ehReacao ? 0 : arma.pa;
    if (!ehReacao && b.pa < custoPa) {
      log(`Precisa de ${custoPa} PA para atacar com ${arma.nome}.`);
      return desenhar();
    }
    const alc = alcanceEfetivo(arma);
    if (distGrade(b.jog, alvo) > alc) {
      if (!ehReacao) log(`${alvo.nome} está fora de alcance (alcance ${alc}).`);
      return desenhar();
    }
    if (!temMunicao(arma)) {
      if (!ehReacao) log(`Sem munição (${ITENS[arma.municao]?.nome || arma.municao}) para ${arma.nome}!`);
      return desenhar();
    }

    if (!ehReacao) b.pa -= custoPa;
    if (arma.municao) Inventario.remover(arma.municao, arma.custoMunicao || 1);
    if (arma.id) Personagem.gastarDurabilidade(arma.id, 1);

    const base = arma.dano[0] + Math.random() * (arma.dano[1] - arma.dano[0]);
    const dano = base * multDanoJogador(arma, alvo);
    log(`${ehReacao ? '[Reação] ' : ''}Atacou ${alvo.nome} com ${arma.nome}.`);
    aplicarDanoInimigo(alvo, dano, {
      distancia: arma.alcance > 1,
      perfura: arma.perfura,
      critico: arma.critico,
      sangramento: arma.sangramento,
      atordoa: arma.atordoa
    });

    // Dano em área (escopetas, submetralhadoras/metralhadoras, RPG/lança-chamas)
    if (arma.area && !ehReacao) {
      for (const outro of b.inimigos) {
        if (outro === alvo || outro.vida <= 0) continue;
        const perto = arma.area === 'cruz'
          ? (Math.abs(outro.x - alvo.x) + Math.abs(outro.y - alvo.y) <= 1)
          : (distGrade(outro, alvo) <= 1);
        if (perto) aplicarDanoInimigo(outro, dano * (arma.area === 'cruz' ? 0.75 : 0.5), { distancia: true });
      }
    }

    checarFimCombate();
    desenhar();
  }

  function usarCurativoRapido(idMed) {
    if (!b || b.fase !== 'jogador' || b.pa < 1 || Inventario.qtd(idMed) <= 0) return;
    const ef = Inventario.EFEITOS_USO[idMed];
    if (!ef) return;
    Inventario.remover(idMed, 1);
    b.pa -= 1;
    b.jog.sangrando = 0;
    Status.alterar(ef);
    log(`Usou ${ITENS[idMed].nome} (+${ef.vida || 0}% Vida, sangramento estancado).`);
    desenhar();
  }

  function tentarFugir() {
    if (!b || b.fase !== 'jogador') return;
    const naBorda = b.jog.x === 0;
    const custo = naBorda ? 1 : 2;
    if (b.pa < custo) { log(`Precisa de ${custo} PA para recuar.`); return desenhar(); }
    b.pa -= custo;
    if (naBorda || Math.random() < 0.6) {
      Tempo.avancar(10);
      Status.gastar('combate', 10 / 60);
      if (globalThis.Diario) Diario.registrar(`Recuou do combate em ${b.localNome}.`, 'combate');
      fechar();
      return;
    }
    log('Tentou fugir, mas os inimigos cortaram a saída!');
    if (b.pa <= 0) passarTurno();
    else desenhar();
  }

  // ---------------------------------------------------------------- Turno dos Inimigos
  function passarTurno() {
    if (!b || b.fase !== 'jogador') return;

    // Sangramento nos inimigos e reação dos vivos
    for (const e of b.inimigos) {
      if (e.vida <= 0) continue;
      if (e.sangrando > 0) {
        e.vida = Math.max(0, e.vida - e.sangrando);
        log(`${e.nome} perdeu ${e.sangrando} PV por sangramento.`);
        if (e.vida <= 0) continue;
      }
      if (e.atordoado) {
        e.atordoado = false;
        log(`${e.nome} recuperou-se do atordoamento.`);
        continue;
      }

      // Se fora de alcance, caminha até e.mov passos na direção do jogador
      let passos = e.mov;
      while (passos > 0 && distGrade(e, b.jog) > e.alcance) {
        passos--;
        const c = passoRumoAoJogador(e);
        if (!c) break;
        e.x = c.x; e.y = c.y;

        // Perk Ninguém Sai!: rifle equipado dispara reação quando inimigo se move no alcance
        const armaJ = armaAtual();
        if (!b.usouNinguemSai && Personagem.nivelPerk('ninguem_sai') > 0 && armaJ.tipo === 'rifle' &&
            distGrade(b.jog, e) <= alcanceEfetivo(armaJ) && temMunicao(armaJ)) {
          b.usouNinguemSai = true;
          atacarAlvo(e, true);
          if (e.vida <= 0) break;
        }
      }
      if (e.vida <= 0) continue;

      // Ataca se estiver no alcance
      if (distGrade(e, b.jog) <= e.alcance) {
        let dn = Math.round(e.dano[0] + Math.random() * (e.dano[1] - e.dano[0]));
        if (e.alcance > 1 && emCobertura(b.jog)) dn = Math.round(dn * 0.75);
        const bd = globalThis.Acampamento ? Acampamento.bomDescanso : 0;
        if (bd > 0 && Math.random() < 0.05) {
          log(`Esquivou do ataque de ${e.nome}!`);
          continue;
        }
        if (bd >= 2) dn = Math.round(dn * 0.95);
        const buff = Status.buffComida;
        if (buff?.reducaoDano) dn = Math.round(dn * (1 - buff.reducaoDano));
        dn = Math.max(1, dn);

        // Escudo da armadura absorve primeiro
        let danoVida = dn;
        if (b.jog.escudo > 0) {
          const abs = Math.min(b.jog.escudo, Math.round(dn * 0.75));
          b.jog.escudo -= abs;
          danoVida = dn - abs;
          if (abs > 0 && Personagem.equipados.roupa) Personagem.gastarDurabilidade(Personagem.equipados.roupa, 1);
        }

        if (danoVida > 0) {
          const vAntes = Status.valores.vida;
          if (vAntes - danoVida <= 0 && !b.usouSortudo && Personagem.nivelPerk('sortudo') > 0) {
            b.usouSortudo = true;
            Status.alterar({ vida: -(vAntes - 1) });
            log('Perk Sortudo salvou sua vida com 1% de Vida!');
          } else {
            Status.alterar({ vida: -danoVida });
          }
        }
        if (e.radHit > 0) Status.adicionarRadiacao(e.radHit);
        if (e.sangra > 0 && Math.random() < 0.4) b.jog.sangrando = Math.max(b.jog.sangrando, 2);
        log(`${e.nome} atacou (${dn} dano${b.jog.escudo > 0 ? ', parte retida pela blindagem' : ''}).`);

        if (Status.valores.vida <= 0) break;

        // Perk Vingador (pistola) ou Shashlik (arma branca) contra-ataca
        const armaJ = armaAtual();
        if (!b.usouVingador && Personagem.nivelPerk('vingador') > 0 && armaJ.tipo === 'pistola' &&
            distGrade(b.jog, e) <= alcanceEfetivo(armaJ) && temMunicao(armaJ)) {
          b.usouVingador = true;
          atacarAlvo(e, true);
        } else if (buff?.contraAtaque && armaJ.tipo === 'corpo' && distGrade(b.jog, e) <= armaJ.alcance) {
          atacarAlvo(e, true);
        }
      }
    }

    if (b.jog.sangrando > 0 && Status.valores.vida > 0) {
      Status.alterar({ vida: -b.jog.sangrando });
      log(`Sangramento: -${b.jog.sangrando}% de Vida.`);
    }

    if (checarFimCombate()) return desenhar();

    b.turno++;
    b.usouVingador = false;
    b.usouNinguemSai = false;
    b.pa = Math.min(b.paMax + 2, b.pa + b.paRegen);
    desenhar();
  }

  function recolherEspoliosEFechar() {
    if (b && b.espolios.length) {
      for (const s of b.espolios) {
        const pegou = Inventario.adicionar(s.item, s.qtd);
        const resto = s.qtd - pegou;
        if (resto > 0 && globalThis.Procurar) Procurar.depositarNoLocalAtual(s.item, resto);
      }
    }
    fechar();
  }

  function recuperarDerrota() {
    Tempo.avancar(240);
    Status.alterar({ vida: 18, cansaco: 15 });
    fechar();
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    b = null;
    raiz.hidden = true;
    document.body.classList.remove('modal-aberto');
    if (!globalThis.algumMenuAberto || !globalThis.algumMenuAberto()) Viagem.pausar(false);
  }

  // ---------------------------------------------------------------- Renderização
  function desenhar() {
    if (!caixa || !b) return;
    const arma = armaAtual();
    const alc = alcanceEfetivo(arma);
    const movCels = b.acao === 'mover' && b.pa >= 1 ? celulasAlcanceMov() : [];

    // Grade 9 x 6
    let gradeHtml = '';
    for (let y = 0; y < ALT; y++) {
      for (let x = 0; x < LARG; x++) {
        const ehJog = b.jog.x === x && b.jog.y === y;
        const obs = b.obstaculos.find((o) => o.x === x && o.y === y);
        const inim = b.inimigos.find((e) => e.vida > 0 && e.x === x && e.y === y);
        const podeMover = movCels.some((c) => c.x === x && c.y === y);
        const podeAtirar = b.fase === 'jogador' && b.acao === 'atacar' && inim && distGrade(b.jog, inim) <= alc && b.pa >= arma.pa && temMunicao(arma);
        const podeExplodir = b.fase === 'jogador' && (b.acao === 'molotov' || b.acao === 'granada_polvora') && distGrade(b.jog, { x, y }) <= 4 && b.pa >= 2;

        let cls = 'cb-cel';
        if (x === 0) cls += ' fuga';
        if (podeMover) cls += ' mov';
        if (podeAtirar || podeExplodir) cls += ' alvo';

        let miolo = '';
        if (ehJog) {
          miolo = `<div class="cb-ent jog"><span>🧍</span><small>${Math.ceil(Status.valores.vida)}%</small></div>`;
        } else if (inim) {
          const pct = Math.round((inim.vida / inim.vidaMax) * 100);
          miolo = `<div class="cb-ent inim" title="${esc(inim.nome)}: ${inim.vida}/${inim.vidaMax} PV · Blindagem ${inim.blindagem}">` +
            `<span>${inim.icone}</span>` +
            `<div class="cb-pv"><i style="width:${pct}%"></i></div>` +
            `<small>${inim.vida}${inim.blindagem > 0 ? `+${inim.blindagem}` : ''}</small>` +
          `</div>`;
        } else if (obs) {
          miolo = `<div class="cb-obs" title="Cobertura: ${esc(obs.nome)}">${obs.icone}</div>`;
        }

        gradeHtml += `<button class="${cls}" data-x="${x}" data-y="${y}">${miolo}</button>`;
      }
    }

    let lateralHtml = '';
    if (b.fase === 'vitoria') {
      const espHtml = b.espolios.length
        ? b.espolios.map((s) => `<li><span>${esc(ITENS[s.item].nome)}</span><b class="q">x${s.qtd}</b></li>`).join('')
        : '<li><span>Nenhum espólio aproveitável</span></li>';
      lateralHtml = `<div class="cb-fim">` +
        `<h3 style="color:#b6c49a">Vitória em Combate!</h3>` +
        `<p>Experiência ganha: <b>+${b.xpTotal} XP</b></p>` +
        `<h4>Espólios e Carneamento</h4><ul class="bp-mat">${espHtml}</ul>` +
        `<button class="bp-acao" data-recolherfim="1">Recolher Espólios e Continuar</button>` +
      `</div>`;
    } else if (b.fase === 'derrota') {
      lateralHtml = `<div class="cb-fim">` +
        `<h3 style="color:#e07a5f">Abatido em Combate</h3>` +
        `<p>Você perdeu os sentidos e recobrou a consciência horas depois nos arredores.</p>` +
        `<button class="bp-acao" data-derrotafim="1">Levantar-se (4 h depois)</button>` +
      `</div>`;
    } else {
      const munTxt = arma.municao ? `${ITENS[arma.municao]?.nome}: ${Inventario.qtd(arma.municao)}` : 'Sem munição';
      const armasMochila = Object.keys(Inventario.itens).filter((id) => ITENS[id]?.cat === 'arma' && id !== arma.id);
      const trocaHtml = armasMochila.slice(0, 4).map((id) =>
        `<button class="inv-aba" data-trocaarma="${id}">Trocar p/ ${esc(ITENS[id].nome)} (1 PA)</button>`
      ).join('');

      const meds = ['bandagem_esteril', 'pomada_curativa', 'analgesico', 'balsamo'].filter((id) => Inventario.qtd(id) > 0);
      const medsHtml = meds.map((id) =>
        `<button class="inv-aba" data-med="${id}"${b.pa >= 1 ? '' : ' disabled'}>+ ${esc(ITENS[id].nome)} (${Inventario.qtd(id)}) · 1 PA</button>`
      ).join('');

      const exps = ['molotov', 'granada_polvora'].filter((id) => Inventario.qtd(id) > 0);
      const expHtml = exps.map((id) =>
        `<button class="inv-aba${b.acao === id ? ' sel' : ''}" data-modo="${id}"${b.pa >= 2 ? '' : ' disabled'}>💣 ${esc(ITENS[id].nome)} (${Inventario.qtd(id)}) · 2 PA</button>`
      ).join('');

      lateralHtml =
        `<div class="bp-linhas">` +
          `<div><span>Vida / Blindagem</span><b>${Math.ceil(Status.valores.vida)}% / ${b.jog.escudo} pts</b></div>` +
          `<div><span>Pontos de Ação (PA)</span><b style="color:#f4e7b5">${b.pa} / ${b.paMax} (+${b.paRegen}/turno)</b></div>` +
          `<div><span>Arma Ativa</span><b>${esc(arma.nome)} (${arma.dano[0]}–${arma.dano[1]} · Alc ${alc} · ${arma.pa} PA)</b></div>` +
          `<div><span>Munição</span><b>${esc(munTxt)}</b></div>` +
        `</div>` +
        `<div class="cb-acoes">` +
          `<button class="inv-aba${b.acao === 'atacar' ? ' sel' : ''}" data-modo="atacar">🎯 Atacar (${arma.pa} PA)</button>` +
          `<button class="inv-aba${b.acao === 'mover' ? ' sel' : ''}" data-modo="mover">👣 Mover (1 PA · até ${movPorPA()} cél.)</button>` +
          expHtml +
        `</div>` +
        (medsHtml ? `<div class="cb-subacoes">${medsHtml}</div>` : '') +
        (trocaHtml ? `<div class="cb-subacoes">${trocaHtml}</div>` : '') +
        `<div class="cb-rodape-btns">` +
          `<button class="bp-acao" style="margin-top:0" data-passar="1">Encerrar Turno</button>` +
          `<button class="inv-btn-sec" data-fugir="1">Recuar (${b.jog.x === 0 ? '1 PA · Borda' : '2 PA · 60%'})</button>` +
        `</div>`;
    }

    const logsHtml = b.logs.map((l) => `<div>• ${esc(l)}</div>`).join('');

    caixa.innerHTML =
      `<div class="inv-cab">` +
        `<div><h2>Combate Tático · Turno ${b.turno}</h2><div class="inv-moch">${esc(b.localNome)} · Clique num alvo destacado para atacar ou numa célula verde para mover</div></div>` +
        `<div></div><div></div>` +
      `</div>` +
      `<div class="cb-corpo">` +
        `<div class="cb-palco"><div class="cb-grade">${gradeHtml}</div><div class="cb-log">${logsHtml}</div></div>` +
        `<div class="cb-lat">${lateralHtml}</div>` +
      `</div>`;
  }

  function iniciarModulo() {
    raiz = document.getElementById('combate');
    raiz.innerHTML = '<div class="modal-fundo"></div><div class="modal-painel" id="cb-painel"></div>';
    caixa = raiz.querySelector('#cb-painel');

    caixa.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || !b) return;
      if (btn.dataset.x !== undefined) return clicarCelula(+btn.dataset.x, +btn.dataset.y);
      if (btn.dataset.modo) { b.acao = btn.dataset.modo; return desenhar(); }
      if (btn.dataset.passar) return passarTurno();
      if (btn.dataset.fugir) return tentarFugir();
      if (btn.dataset.med) return usarCurativoRapido(btn.dataset.med);
      if (btn.dataset.trocaarma) {
        if (b.pa < 1) return;
        b.pa -= 1;
        Personagem.equipar(btn.dataset.trocaarma);
        log(`Equipou ${ITENS[btn.dataset.trocaarma].nome}.`);
        return desenhar();
      }
      if (btn.dataset.recolherfim) return recolherEspoliosEFechar();
      if (btn.dataset.derrotafim) return recuperarDerrota();
    });
  }

  globalThis.Combate = {
    INIMIGOS,
    iniciarModulo,
    iniciar,
    fechar,
    get aberto() { return aberto; },
    exportar() { return aberto && b ? { b } : null; },
    importar(d) {
      if (!d || !d.b || !Array.isArray(d.b.inimigos)) return;
      b = d.b;
      if (globalThis.fecharMenus) globalThis.fecharMenus('combate');
      Viagem.pausar(true);
      aberto = true;
      raiz.hidden = false;
      document.body.classList.add('modal-aberto');
      desenhar();
    }
  };
})();
