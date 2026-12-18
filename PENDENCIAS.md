# PENDÊNCIAS — "Sinal de Vostok"

Atualizado em 18/12/2026. Último commit: ver git log (branch claude/affectionate-hawking-5mvgrh).
Jogo online: https://nandowalker.github.io/zona-cinza/jogo/

## Regras do usuário (obrigatórias)
- PROIBIDO INVENTAR. Fazer SOMENTE o que ele pedir. Sem sugestões.
- Antes de criar, dizer em poucas linhas o que entendeu.
- Pergunta = responder a pergunta, não sair fazendo.
- Respostas curtas, em português, sempre com link clicável do resultado.

## O que já existe (pronto)
Mapa + viagem (A*), tempo, status (Vida/Fome/Água/Cansaço/Radiação), inventário por peso,
acampamento com 11 estações funcionando, loot (prédios, biomas, 34 tipos, 18 únicos),
Personagem (nível/XP/equipamentos/perks), Diário, Procurar (cidades, luz, radiação, bloqueios,
desmontagem de veículos), Mesa de Leitura (livros e cofres), veículos na viagem (combustível,
desgaste, água) e combate por turnos (grade 9x6, PA).
Salvar/carregar automático (salvar.js, localStorage 'sinal_vostok_save'): salva a cada 3 s se algo mudou e ao fechar;
ao abrir continua de onde parou (inclusive caminhada e combate em andamento); botão "Novo jogo" no canto superior direito.
Baú no acampamento (vai junto com o acampamento móvel): guardar/pegar itens; o que está no baú não pesa na mochila e é salvo.
Cidade visual (cidade.js + dados/cidades.js): com zoom numa cidade/vila aparecem ruas e prédios reais (Overture/OSM) desenhados no mapa;
clicar num prédio = andar até ele; Procurar abre o prédio onde o jogador está; fora de prédio = Rua. A lista de prédios do painel saiu.
Onde o dado real tem menos prédios que o necessário, casas são colocadas ao longo das ruas (ferramentas/mapa/gerar_cidades.py).

Arquivos: jogo/index.html, status.js, terreno.js, viagem.js, inventario.js, loot.js,
acampamento.js, personagem.js, diario.js, procurar.js, combate.js, salvar.js, cidade.js,
dados/tipos.js, unicos.js, itens.js, veiculos.js, bancadas.js, perks.js, cidades.js.
Gerador das cidades: ferramentas/mapa/gerar_cidades.py (lê locais.js + parquet do Overture).

## FALTA FAZER
(nada pendente da lista)

## NÃO TESTADO NO NAVEGADOR
- Vencer combate e recolher o loot.
- Usar veículo na viagem (precisa fabricar antes).
- Desmontar veículo, abrir bloqueio, arrombar cofre.
- Chegar ao nível 10 e escolher perk.
- Correções finais: HUD do acampamento (#a-recursos movido para top:60px) e título duplicado no combate.

## PROBLEMA CONHECIDO
- Marcador de Chornobyl no mapa: a área externa não recebe clique, só o ícone central (funciona na prática).

## NÚMEROS DEFINIDOS PELA IA (usuário pode querer revisar)
Chances/quantidades de loot, dados das armas/armaduras/máscaras/luzes (dados/perks.js),
inimigos (combate.js), perks, velocidades/consumo dos veículos (dados/veiculos.js),
custos e tempos que estavam vazios em dados/bancadas.js.

## Dicas técnicas
- Scripts simples sem módulos; tudo em globalThis.
- Rodar local: na pasta jogo, `python -m http.server 8000`.
- Git neste PC está no GitHub Desktop: adicionar ao PATH
  `%LOCALAPPDATA%\GitHubDesktop\app-3.5.4\resources\app\git\cmd` e `...\git\mingw64\bin`.
