// Salvar e carregar o jogo (localStorage do navegador).
//   * Ao abrir a página, carrega o jogo salvo (se houver) e o personagem continua de onde parou.
//   * Salva sozinho: a cada 3 s se algo mudou, e ao fechar/trocar de aba.
//   * "Novo jogo" apaga o salvo e recomeça do zero.
// Cada módulo entrega e recebe os próprios dados com exportar() / importar(dados).
(function () {
  'use strict';

  const CHAVE = 'sinal_vostok_save';
  const VERSAO = 1;
  const MODULOS = ['Tempo', 'Status', 'Inventario', 'Personagem', 'Acampamento', 'Diario', 'Procurar', 'Viagem', 'Combate'];

  let sujo = false, bloqueado = false;

  function montar() {
    const dados = { versao: VERSAO, salvoEm: Date.now() };
    for (const nome of MODULOS) {
      const m = globalThis[nome];
      if (m && typeof m.exportar === 'function') dados[nome] = m.exportar();
    }
    return dados;
  }

  function salvar() {
    if (bloqueado) return false;
    sujo = false;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(montar()));
      return true;
    } catch (e) {
      console.warn('Não foi possível salvar o jogo:', e);
      return false;
    }
  }

  function lerSalvo() {
    try {
      const txt = localStorage.getItem(CHAVE);
      if (!txt) return null;
      const d = JSON.parse(txt);
      return d && d.versao === VERSAO ? d : null;
    } catch (e) {
      console.warn('Jogo salvo ilegível; começando do zero.', e);
      return null;
    }
  }

  // A ordem importa: tempo e status antes de quem depende deles; viagem e combate por último.
  function carregar() {
    const d = lerSalvo();
    if (!d) return false;
    for (const nome of MODULOS) {
      const m = globalThis[nome];
      if (!m || typeof m.importar !== 'function' || !(nome in d)) continue;
      try { m.importar(d[nome]); } catch (e) { console.warn('Falha ao carregar ' + nome + ':', e); }
    }
    return true;
  }

  function novoJogo() {
    if (!confirm('Começar um novo jogo? O progresso salvo será apagado.')) return;
    bloqueado = true;
    try { localStorage.removeItem(CHAVE); } catch (_) {}
    location.reload();
  }

  function iniciar() {
    const carregou = carregar();

    const marcar = () => { sujo = true; };
    for (const nome of ['Tempo', 'Status', 'Inventario', 'Personagem']) {
      const m = globalThis[nome];
      if (m && m.ouvir) m.ouvir(marcar);
    }
    document.addEventListener('click', marcar, true);
    document.addEventListener('keydown', marcar, true);
    setInterval(() => { if (sujo) salvar(); }, 3000);
    window.addEventListener('pagehide', salvar);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvar(); });

    const btn = document.getElementById('novo-jogo');
    if (btn) btn.addEventListener('click', novoJogo);

    if (!carregou) salvar();
    return carregou;
  }

  globalThis.Salvar = { iniciar, salvar, carregar, novoJogo, CHAVE };
})();
