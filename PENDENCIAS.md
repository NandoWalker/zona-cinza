# PENDÊNCIAS — "Sinal de Vostok"

Atualizado em 18/12/2026. Último commit: ver git log (branch claude/affectionate-hawking-5mvgrh).
Jogo online: https://nandowalker.github.io/zona-cinza/jogo/

## Regras do usuário (obrigatórias)
- PROIBIDO INVENTAR. Fazer SOMENTE o que ele pedir. Sem sugestões.
- Antes de criar, dizer em poucas linhas o que entendeu.
- Pergunta = responder a pergunta, não sair fazendo.
- Respostas curtas, em português, sempre com link clicável do resultado.
- O jogo é apenas para PC.

## O que já existe (pronto)
Mapa + viagem (A*), tempo, status (Vida/Fome/Água/Cansaço/Radiação), inventário por peso,
acampamento com 11 estações funcionando, loot (prédios, biomas, 34 tipos, 18 únicos),
Personagem (nível/XP/equipamentos/perks), Diário, Procurar (cidades, luz, radiação, bloqueios,
desmontagem de veículos), Mesa de Leitura (livros e cofres), veículos na viagem (combustível,
desgaste, água) e combate por turnos (grade 9x6, PA).
Salvar/carregar automático (salvar.js, localStorage 'sinal_vostok_save'): salva a cada 3 s se algo mudou e ao fechar;
ao abrir continua de onde parou (inclusive caminhada e combate em andamento); botão "Novo jogo" no canto superior direito.
Baú no acampamento (vai junto com o acampamento móvel): guardar/pegar itens; o que está no baú não pesa na mochila e é salvo.
No acampamento, receitas, construir/melhorar estações, queimar na fogueira, ler e arrombar cofre usam mochila + baú
(gasta primeiro do baú; ferramentas no baú valem). Mochila cheia: o item criado vai para o baú. Baú tem abas por categoria.
Ferramentas sem durabilidade (faca, machado, pá, pé de cabra, kit, serra). Durabilidade só em luzes, armas, roupas/armaduras,
máscaras e veículos.
Veículo quebrado serve só para desmontar (drenar tanque, desmontar, serrar carcaça); receitas de veículos só pedem peças.
Cidade visual (cidade.js + dados/cidades.js): com zoom numa cidade/vila aparecem ruas e prédios reais (Overture/OSM) desenhados no mapa;
clicar num prédio = andar até ele; Procurar abre o prédio onde o jogador está; fora de prédio = Rua. A lista de prédios do painel saiu.
Onde o dado real tem menos prédios que o necessário, casas são colocadas ao longo das ruas (ferramentas/mapa/gerar_cidades.py).

Arquivos: jogo/index.html, status.js, terreno.js, viagem.js, inventario.js, loot.js,
acampamento.js, personagem.js, diario.js, procurar.js, combate.js, salvar.js, cidade.js,
dados/tipos.js, unicos.js, itens.js, veiculos.js, bancadas.js, perks.js, cidades.js.
Gerador das cidades: ferramentas/mapa/gerar_cidades.py (lê locais.js + parquet do Overture).

## FALTA FAZER
(nada pendente da lista)

## O USUÁRIO VAI DECIDIR DEPOIS
- Esquema de peso (por enquanto fica como está).

## TESTADO NO NAVEGADOR (18/12/2026)
- Combate: vencer e recolher espólios (20 de 20 vitórias). Corrigido: inimigo travava atrás de obstáculo na mesma linha; agora contorna.
- Veículos: fabricar Bicicleta na Bancada (só com peças), usar na viagem
  (mais rápida, mais carga, gasta durabilidade); Motocicleta gasta gasolina e sem combustível a rota volta a ser a pé.
- Procurar: abrir bloqueio, drenar tanque (combustível vai para o chão do local), desmontar e serrar carcaça.
- Mesa de Leitura: arrombar cofre.
- Nível 10: escolha de perk, novo ponto no nível 11, tudo salvo ao recarregar.
- HUD do acampamento e título do combate: corretos.
- Carro Elétrico removido (pedido do usuário).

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
