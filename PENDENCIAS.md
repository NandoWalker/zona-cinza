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
desgaste, água).
COMBATE REMOVIDO (pedido do usuário: "tire tudo… depois vai ele"). combate.js apagado; Procurar não tem mais emboscada.
Armas, munição, armaduras e perks continuam no jogo.
Salvar/carregar automático (salvar.js, localStorage 'sinal_vostok_save'): salva a cada 3 s se algo mudou e ao fechar;
ao abrir continua de onde parou (inclusive caminhada em andamento); botão "Novo jogo" no canto superior direito.
BAÚ REMOVIDO (pedido do usuário). Save antigo: o que estava no baú vai para a mochila ao carregar.
FABRICAR NO LOCAL: as receitas do acampamento (e fogueira, leitura, cofres, construir estações) usam a mochila +
os itens no chão do lugar onde o personagem está (gasta primeiro o do chão). Ex.: motor no chão da oficina = dá para
montar o carro ali. Se o item criado não couber na mochila, fica no chão do local. HUD do acampamento mostra "No local: N".
MENUS SEM ROLAGEM (paginas.js): Procurar (3 colunas: prédio/vasculhar · itens no local · veículos e o que pode haver),
Inventário, Estações do acampamento, Personagem e Diário. Listas longas viram páginas "◀ Página X/Y ▶"; depois de
qualquer clique o menu fica na mesma página. Painéis ficam à direita da caixa de status. Testado em 1366x768 e 1920x1080.
(O Caderno de Anotações do Diário é uma caixa de texto e continua rolando o próprio texto.)
Estações SEM NÍVEL (já vêm prontas, todas as receitas liberadas; tem o item = pode criar): Bancada de Trabalho, Forno de Fundição,
Curtume, Laboratório de Química, Alambique, Estufa, Cozinha. Aparência = a do último nível (usuário vai rever a aparência no final).
Gerador, Fogueira, Local de Descanso e Mesa de Leitura continuam com nível.
Inventário: abas de categoria fixas, aparecem mesmo vazias (com contagem 0).
Luz: não é obrigatória para vasculhar. Dentro de construção (qualquer prédio, mesmo claro) a luz equipada aumenta a chance
de achar itens e gasta durabilidade; ao ar livre (rua, biomas, locais abertos) não muda nada.
Capacidade: base 25 kg + mochila (Saco +10, Simples +20, Turista +35, Expedição +50) + veículo em uso
(Bicicleta +80, Bicicleta com Carrinho +150, Carrinho Motorizado +150, Motocicleta +150 e mais rápida, carros +500 a +2100,
caminhões +4000 a +15000 e mais lentos que carro na estrada).
Peso e loot rebalanceados: materiais comuns mais leves e em maior quantidade; itens grandes (motor, bateria, pneu, barril,
turbina, cofres, bigorna, soldador) continuam pesados e raros.
Prédios das cidades (procurar.js GARANTIDOS, sorteio fixo por local): toda vila tem "Loja de Materiais / Obra"
(antigo "Obra / Loja Técnica"); 1 em 4 vilas tem Delegacia / Posto Militar (187 no mapa); 1 em 2 vilarejos tem
Loja de Materiais ou Farmácia (174). Carrinho de Construção: Loja de Materiais 30%, Pedreira 30% (a escavação do jogo),
Fazenda 20%, Garagem 8%, Lixão 18%. Cidades já visitadas num save continuam com os prédios antigos.
DESMONTAR PEÇAS (dados/veiculos.js DESMONTAR_PECAS): itens quebrados (motores a gasolina/diesel, bateria, Mosin) e peças
de uso específico (Bateria de Carro, Motor a Gasolina, Motor a Diesel, Motor Elétrico e Grande, Motor de Motosserra,
Turbina, Bateria Nuclear, Pneu, Tanque de Moto, Carrinho de Construção) têm botão "Desmontar" (Kit de Ferramentas).
No Procurar (item no chão): materiais ficam no chão. No Inventário: vão para a mochila (o que não couber fica no chão).
Peças Automotivas/Moto/Bicicleta continuam com "Serrar" (Serra de Metal), agora também no chão. Materiais e tempos: IA.
Depois disso, pedido do usuário: peso de TODOS os itens -35% (ex.: Motor a Gasolina 58,5 kg, Motor a Diesel 162,5 kg, Bateria 9,75 kg). Prédio maior na cidade = mais buscas
(área do contorno: até 80 m² 1 busca; 80–200 2; 200–600 3; 600–2000 4; acima de 2000 5).
Ferramentas sem durabilidade (faca, machado, pá, pé de cabra, kit, serra). Durabilidade só em luzes, armas, roupas/armaduras,
máscaras e veículos.
Veículo quebrado serve só para desmontar (drenar tanque, desmontar, serrar carcaça); receitas de veículos só pedem peças.
Cidade visual (cidade.js + dados/cidades.js): com zoom numa cidade/vila aparecem ruas e prédios reais (Overture/OSM) desenhados no mapa;
clicar num prédio = andar até ele; Procurar abre o prédio onde o jogador está; fora de prédio = Rua. A lista de prédios do painel saiu.
Onde o dado real tem menos prédios que o necessário, casas são colocadas ao longo das ruas (ferramentas/mapa/gerar_cidades.py).

Arquivos: jogo/index.html, status.js, terreno.js, viagem.js, inventario.js, loot.js,
acampamento.js, personagem.js, diario.js, procurar.js, salvar.js, cidade.js, paginas.js,
dados/tipos.js, unicos.js, itens.js, veiculos.js, bancadas.js, perks.js, cidades.js.
Gerador das cidades: ferramentas/mapa/gerar_cidades.py (lê locais.js + parquet do Overture).

## FALTA FAZER
(nada pendente da lista)

## O USUÁRIO VAI DECIDIR DEPOIS
- Combate (volta depois).
- Aparência das estações (rever tudo no final).

## TESTADO NO NAVEGADOR (18/12/2026)
- Lote de 18/12 (sem combate, sem baú, estações sem nível, abas fixas, luz, capacidade, peso/loot, buscas por tamanho):
  jogo abre sem erros; abas vazias continuam visíveis; capacidade com mochilas e veículos confere; vasculhar prédio sem luz
  funciona e mostra aviso; com Tocha +5% dentro do prédio; na rua a luz não muda; receita do último nível do Curtume criada
  só com os itens; save antigo com baú passa os itens para a mochila.
- Veículos: fabricar Bicicleta na Bancada (só com peças), usar na viagem
  (mais rápida, mais carga, gasta durabilidade); Motocicleta gasta gasolina e sem combustível a rota volta a ser a pé.
- Procurar: abrir bloqueio, drenar tanque (combustível vai para o chão do local), desmontar e serrar carcaça.
- Mesa de Leitura: arrombar cofre.
- Nível 10: escolha de perk, novo ponto no nível 11, tudo salvo ao recarregar.
- HUD do acampamento: correto.
- Carro Elétrico removido (pedido do usuário).

## PROBLEMA CONHECIDO
- Marcador de Chornobyl no mapa: a área externa não recebe clique, só o ícone central (funciona na prática).

## NÚMEROS DEFINIDOS PELA IA (usuário pode querer revisar)
Chances/quantidades de loot, dados das armas/armaduras/máscaras/luzes (dados/perks.js),
perks, velocidades/consumo dos veículos (dados/veiculos.js), custos e tempos que estavam vazios em dados/bancadas.js.
Rebalanceamento de 18/12: pesos novos dos itens comuns (dados/itens.js), quantidade x1,5 dos materiais comuns no loot
(dados/tipos.js e dados/unicos.js), faixas de m² das buscas por prédio, velocidade na estrada dos caminhões (45–52 km/h).

## Dicas técnicas
- Scripts simples sem módulos; tudo em globalThis.
- Rodar local: na pasta jogo, `python -m http.server 8000`.
- Git neste PC está no GitHub Desktop: adicionar ao PATH
  `%LOCALAPPDATA%\GitHubDesktop\app-3.5.4\resources\app\git\cmd` e `...\git\mingw64\bin`.
