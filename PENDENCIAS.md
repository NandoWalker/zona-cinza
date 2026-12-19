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
desmontagem de veículos), veículos na viagem (combustível, desgaste, água).

LOTE DE 18/12 (2ª parte, aprovado pelo usuário: "perfeito, pau"):
- Gasto de Fome/Água/Cansaço −25% (status.js GASTO_POR_HORA). Criar no acampamento gasta status como "trabalhar"
  (15 min) e não deixa criar com Vida 0 ou Cansaço 0.
- MORTE com Vida 0: tela "Você morreu" com a causa (sede, fome, radiação ou o item consumido), dia em que morreu,
  save apagado e botão Novo Jogo. Save carregado já com Vida 0 também mostra a tela.
- CAMP POR VEÍCULO (dados/veiculos.js CAMP_VEICULO): as estações e o nível de cada uma vêm do veículo em uso. Sem
  construir/melhorar estação. A pé: Fogueira 1 + Descanso 1. Bicicleta: Descanso 2. Bic. com Carrinho: + Bancada
  (até nv3). Carrinho Motorizado: + Cozinha simples. Moto: Bancada até nv5. Carros e Jipe: + Química simples
  (Bancada nv6–8). Van UAZ-452: + Gerador nv4, Cozinha e Química completas. Caminhões: tudo (Fundição, Curtume,
  Alambique, Estufa, Gerador 7–10). Mi-8: Fogueira, Descanso 8, Bancada, Cozinha, Química, Gerador (sem Fundição,
  Curtume, Alambique, Estufa). Receita que o veículo não comporta aparece em "Precisa de veículo maior" com o nome do
  primeiro veículo que libera.
- "À MÃO" (botão no acampamento): Tocha, Lenha, Faca/Machado/Lança de Sílex, Clava, Corda, Bicicleta,
  Bicicleta com Carrinho, Jangada (só na margem de rio/lago, até 1 km da água).
- MESA DE LEITURA REMOVIDA: "Ler" (livro/revista) e "Arrombar" (cofres) são botões no Inventário e no chão do Procurar.
- FROTA (inventario.js): cada veículo é uma unidade com lugar no mapa. Em uso / em cima de outro / estacionado.
  Inventário > Veículos: Usar, Estacionar aqui (seguir a pé), Levar junto, Deixar aqui, Reparar, Ir até ele.
  Veículos estacionados aparecem no mapa (vários no mesmo lugar = um marcador "N veículos"); clicar = ir até lá.
  Save antigo (garagem) vira unidades.
- BARCOS SÃO ACESSÓRIOS (pedido do usuário): Jangada e Barco a Motor não têm "Usar", não contam para o camp nem
  para a carga; vão junto e são usados sozinhos nos trechos de água. O peso do que vai junto não conta.
  Quem leva o quê (CARREGA em dados/veiculos.js):
  | A pé, Bicicleta, Bic. com Carrinho | Jangada (nas costas) |
  | Carrinho Motorizado, Moto | Jangada ou Barco (reboque) |
  | Carros (ZAZ, VAZ, GAZ-24, UAZ-469, Volga Preto), Van | Jangada ou Barco (carretinha) |
  | Caminhões (GAZ-66, ZIL-130, BAV-485, KAMAZ, KrAZ-255) | 1 veículo pequeno ou carro pequeno (ZAZ-968, VAZ-2101) + 1 barco |
  | Mi-8 | nada |
  Na água o barco leva você + o veículo em uso se for pequeno (até moto). Carro, Van e caminhão não vão no barco:
  só por ponte (deixe na margem e atravesse a pé). BAV-485 é anfíbio; Mi-8 voa.
  A pé com Barco a Motor: depois da travessia o barco fica estacionado na margem; a jangada vai nas costas.
  Trocar de veículo: o barco passa para o novo se ele levar; senão fica estacionado.
  Barco a Motor (Bancada nv3) exige veículo em uso que leve barco (Carrinho Motorizado, moto ou maior). Save antigo
  com jangada em uso: o veículo pequeno que estava em cima vira o veículo em uso.
- FIGURAS (imagens do usuário, feitas no Flow): jogo/img/veiculos/*.webp (fundo magenta removido, todas viradas
  para a direita), código em jogo/figuras.js. Mapa: veículos estacionados aparecem com a figura deles; o marcador do
  jogador continua a bolinha (figura/animação no mapa o usuário não gostou; decidir depois). Acampamento: o veículo
  em uso no fundo, entre a Bancada e o Local de Descanso, e o sobrevivente em pé na frente dele, à direita (a pé, só
  o sobrevivente no meio); jangada nas costas no chão ao lado; veículo levado pelo caminhão entre a Fogueira e a
  Cozinha; barco que vai junto no chão ali, ou entre a Bancada e a Fogueira quando o lugar já tem veículo. Carretinha
  não aparece (usuário não gostou); carretinha.webp ficou guardada.
  Tamanho no acampamento (19/12, usuário achou a pessoa maior que os veículos): pessoa e veículos na mesma escala,
  62 px por metro (Figuras.PX_M), comprimento real de cada veículo (Figuras.METROS) e pessoa com 1,75 m. Mi-8 é a
  exceção: 18,3 m não cabem no palco, fica com 900 px (≈ 14,5 m). As estações ainda não estão nessa escala; acertar
  quando chegarem as imagens novas das bancadas.
- FUNDO DO ACAMPAMENTO conforme o lugar (imagens do usuário, Flow): jogo/acampamento/fundo/{floresta,campo,pantano,
  rio,estrada,cidade,zona}.webp; escolha em acampamento.js (lugarDoCamp, Acampamento.lugar). Ordem: cidade (cidade ou
  cidade fantasma a até 0,5 km) > Zona (local mais próximo é da Zona ou a Floresta Vermelha) > beira de rio (água a até
  0,3 km) > estrada > pântano > floresta > campo. Vila e vilarejo usam o terreno. Em tela mais larga que o palco, as
  laterais mostram o mesmo fundo desfocado e escurecido. chao.jpg não é mais usado.
- PRÓXIMAS IMAGENS DO FLOW: bancadas, cidades/construções, menus (uma parte por vez).
- Partes de animais até o combate voltar: floresta, campo, pântano e cabana de caçador; Carne de Rato em rua e lixão;
  Carne de Mutante na Zona. Receita nova Carne Picada (Cozinha nv1: Carne Crua x1 + Faca).
- Revisão de itens: 18 receitas novas e usos novos (ver dados/bancadas.js). Radiação: Carvão Ativado −15 e mais fácil
  de achar (casa, delegacia), Poção Desintoxicante −25 (farmácia, hospital), radiação dentro de prédio x1,25 (era x1,75),
  dormir tira 2 de radiação por hora.
- Clique no nome de Chornobyl (e de todos os locais) no mapa agora funciona.
- Cápsula de Rifle: agora é a 3ª opção da receita "Espoleta / Cápsula" (Bancada nv6) → Munição de Rifle dá para criar.
- VAZ-2101 passou para a Bancada nv6: a moto monta só a ZAZ; a VAZ só com carro.
- IMAGENS: o usuário vai gerar no Flow (20 imagens numeradas, veículos + sobrevivente a pé + carretinha, fundo magenta
  para recortar) e mandar numa pasta. Uso: veículo em uso estacionado no camp, marcador do personagem e dos estacionados
  no mapa; animações em código. Depois ele topa refazer bancadas, menus, paisagem do camp por região e cidades/construções.
- BOTÃO DE TESTE: com ?teste=1 no link aparece "🧪 Teste: todos os veículos" (um de cada + 20 L de gasolina e diesel).
  Link: https://nandowalker.github.io/zona-cinza/jogo/?teste=1
COMBATE REMOVIDO (pedido do usuário: "tire tudo… depois vai ele"). combate.js apagado; Procurar não tem mais emboscada.
Armas, munição, armaduras e perks continuam no jogo.
Salvar/carregar automático (salvar.js, localStorage 'sinal_vostok_save'): salva a cada 3 s se algo mudou e ao fechar;
ao abrir continua de onde parou (inclusive caminhada em andamento); botão "Novo jogo" no canto superior direito.
BAÚ REMOVIDO (pedido do usuário). Save antigo: o que estava no baú vai para a mochila ao carregar.
FABRICAR NO LOCAL: as receitas do acampamento (e fogueira, ler, cofres) usam a mochila +
os itens no chão do lugar onde o personagem está (gasta primeiro o do chão). Ex.: motor no chão da oficina = dá para
montar o carro ali. Se o item criado não couber na mochila, fica no chão do local. HUD do acampamento mostra "No local: N".
MENUS SEM ROLAGEM (paginas.js): Procurar (3 colunas: prédio/vasculhar · itens no local · veículos e o que pode haver),
Inventário, Estações do acampamento, Personagem e Diário. Listas longas viram páginas "◀ Página X/Y ▶"; depois de
qualquer clique o menu fica na mesma página. Painéis ficam à direita da caixa de status. Testado em 1366x768 e 1920x1080.
(O Caderno de Anotações do Diário é uma caixa de texto e continua rolando o próprio texto.)
(Estações: ver CAMP POR VEÍCULO acima. A arte da estação é a do nível que o veículo leva.)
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
- Arrombar cofre pelo Procurar (cofre no chão) e pelo Inventário.
- Lote 18/12 (2ª parte): camp de cada veículo, À mão, Jangada só na margem, frota (usar/carregar/estacionar/marcador
  no mapa/salvar e recarregar/save antigo), morte (sede, item, save com Vida 0), dormir tira radiação, clique no nome
  de Chornobyl, botão de teste. Progressão: todos os veículos montáveis em sequência (bicicleta → … → caminhões/Mi-8).
- Barcos acessórios (19/12): a pé com jangada nas costas atravessa; moto com Barco a Motor atravessa (gasta gasolina e
  integridade do barco); carro dá a volta por ponte; a pé com o barco da moto estacionada atravessa e o barco fica na
  margem; barco sem "Usar"; caminhão leva VAZ + barco; salvar/recarregar; save antigo com jangada em uso.
- Fundos do acampamento (19/12): os 7 lugares escolhidos certo e exibidos; tela larga com laterais desfocadas.
- Nível 10: escolha de perk, novo ponto no nível 11, tudo salvo ao recarregar.
- HUD do acampamento: correto.
- Carro Elétrico removido (pedido do usuário).

## PROBLEMA CONHECIDO
- Carne de Mutante só cai em locais da Zona (regra no procurar.js), por isso a análise de dados não a enxerga.

## NÚMEROS DEFINIDOS PELA IA (usuário pode querer revisar)
Chances/quantidades de loot, dados das armas/armaduras/máscaras/luzes (dados/perks.js),
perks, velocidades/consumo dos veículos (dados/veiculos.js), custos e tempos que estavam vazios em dados/bancadas.js.
Rebalanceamento de 18/12: pesos novos dos itens comuns (dados/itens.js), quantidade x1,5 dos materiais comuns no loot
(dados/tipos.js e dados/unicos.js), faixas de m² das buscas por prédio, velocidade na estrada dos caminhões (45–52 km/h).
Lote 18/12 (2ª parte): chances das partes de animais, ingredientes das 18 receitas novas, Fósforos rende 10, Mosto x2
(Aguardente) e x4 (Uísque), Quitina Tratada x20 na armadura e x5 por lote, chances do Carvão Ativado, níveis de Gerador e
Descanso de cada veículo, Cimento foi para o Tijolo Refratário (não há mais aprimorar), raio de 1 km da água para a
Jangada, 20 L de combustível no botão de teste, 0,5 km = "aqui" para veículo estacionado.
Barcos acessórios: Barco a Motor criado com Carrinho Motorizado/moto ou maior (antes só caminhão); carro pequeno no
caminhão = ZAZ-968 e VAZ-2101; 1 barco por veículo; rota com 2ª travessia a pé depois de deixar o barco na margem
para com "Sem barco para atravessar a água daqui."
Figuras: tamanho de cada figura no mapa e no acampamento (Figuras.MAPA / Figuras.CAMP), lugares delas no acampamento,
figura do estacionado menor (80%) no zoom de longe.
Escala das figuras no acampamento: 62 px/m, pessoa 1,75 m, comprimentos de Bicicleta com Carrinho (2,6 m), Carrinho
Motorizado (2,4 m), Motocicleta (2,2 m), Jangada (3 m), Barco a Motor (4 m); Volga Preto com a medida do GAZ-24; Mi-8
com 900 px; com veículo, a pessoa fica a 30 px da frente dele.
Fundos do acampamento: ordem de prioridade dos lugares, cidade só cidade/cidade fantasma a até 0,5 km, Zona pelo local
mais próximo, água a até 0,3 km, laterais desfocadas em tela larga.

## Dicas técnicas
- Scripts simples sem módulos; tudo em globalThis.
- Rodar local: na pasta jogo, `python -m http.server 8000`.
- Git neste PC está no GitHub Desktop: adicionar ao PATH
  `%LOCALAPPDATA%\GitHubDesktop\app-3.5.4\resources\app\git\cmd` e `...\git\mingw64\bin`.
