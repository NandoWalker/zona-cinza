// Relógio do jogo.
// O tempo só passa quando o personagem anda ou faz uma ação: quem anda ou age chama Tempo.avancar(minutos).
// Exemplo para uma ação futura: cozinhar -> Tempo.avancar(30).
//
// Na tela, 1 hora de jogo leva SEGUNDOS_POR_HORA segundos reais (usado na caminhada).
(function () {
  'use strict';

  const SEGUNDOS_POR_HORA = 5;
  const INICIO = 8 * 60;   // provisório: Dia 1, 08:00 (minutos desde 00:00 do Dia 1)

  let minutos = INICIO;
  const ouvintes = [];
  const dois = (n) => String(n).padStart(2, '0');

  function avancar(min) {
    if (!(min > 0)) return;
    minutos += min;
    for (const f of ouvintes) f(minutos);
  }

  // "Dia 1 · 08:00"
  function texto(m) {
    const t = Math.floor(m === undefined ? minutos : m);
    return `Dia ${Math.floor(t / 1440) + 1} · ${dois(Math.floor((t % 1440) / 60))}:${dois(t % 60)}`;
  }

  // 3.17 h -> "3 h 10 min"
  function duracao(horas) {
    const t = Math.max(0, Math.round(horas * 60));
    const h = Math.floor(t / 60), m = t % 60;
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
  }

  globalThis.Tempo = {
    SEGUNDOS_POR_HORA,
    get minutos() { return minutos; },
    avancar, texto, duracao,
    ouvir(f) { ouvintes.push(f); },
    exportar() { return { minutos }; },
    importar(d) {
      if (!d || !Number.isFinite(d.minutos)) return;
      minutos = d.minutos;
      for (const f of ouvintes) f(minutos);
    }
  };
})();
