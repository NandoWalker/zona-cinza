// Estações do acampamento: níveis, custo para melhorar e o que cada nível libera.
// Fonte: lista do projeto, adaptada (Bancada de Trabalho de 21 para 10 níveis; sem plantas de cidade,
// moedas, eventos e itens de missão; nomes próprios de outro jogo trocados pelo nome genérico).
//
// Formato
//   inicial  -> nível no começo do jogo (0 = ainda não construída)
//   info     -> texto geral da estação
//   niveis[i] = nível i+1: { custo, receitas }
//   custo    -> o que é preciso para chegar a este nível (null = já vem pronto)
//               sobrevivente: nível do personagem | tempo: minutos (null = a definir)
//               materiais: 'Item xN + Item xN + Ferramenta' (sem "xN" = ferramenta, não gasta)
//               requer: outra estação | obs: observação
//   receitas -> R('Nome', 'o que é: o que faz', 'ingredientes no mesmo formato dos materiais')
//               ingredientes vazios = receita a definir
(function () {
  const C = (sobrevivente, tempo, materiais, extra) => ({ sobrevivente, tempo, materiais: materiais || '', ...(extra || {}) });
  const R = (nome, descricao, ingredientes) => ({ nome, descricao, ingredientes: ingredientes || '' });
  const N = (custo, ...receitas) => ({ custo, receitas });

  globalThis.BANCADAS = {
    // ======================================================================== Bancada de Trabalho
    bancada: {
      nome: 'Bancada de Trabalho', inicial: 1,
      info: 'Principal estação do acampamento: ferramentas, materiais, armas, munição, mochilas, máscaras, armaduras e veículos.',
      niveis: [
        N(null,
          R('Besta Simples', 'Arma silenciosa de distância: ideal para caçar gastando pouco.', 'Lenha x2 + Corda/Trapos x2 + Cola/Fita x1 + Faca'),
          R('Linha', 'Fio torcido de fibras: costura tecido, roupas e mochilas.', 'Fibras x3'),
          R('Agulha', 'Agulha de arame: ferramenta de costura (não gasta).', 'Arame x1'),
          R('Lixa', 'Papel com cola e pó de pedra: acabamento de peças.', 'Papel x2 + Cola x1'),
          R('Virote de Besta', 'Munição de besta: usada em todas as bestas.', 'Graveto/Lenha x1 + Sucata/Sílex x1')),
        N(C(5, 5, 'Pregos x3 + Parafusos x3 + Fita Isolante x2'),
          R('Tecido', 'Material têxtil: base para roupas, tendas e armaduras.', 'Trapos Limpos x2 + Linha x2 + Agulha'),
          R('Lona', 'Tecido grosso colado: tendas, coberturas e o gerador.', 'Tecido x3 + Cola x1'),
          R('Gazua', 'Arame dobrado: abre fechaduras e cofres (gasta ao usar).', 'Arame x1'),
          R('Roupas Caseiras', 'Roupa básica: protege do frio, de pequenos cortes e de radiação leve.', 'Tecido x4 + Linha x5 + Agulha'),
          R('Saco', 'Mochila improvisada: aumenta o peso que dá para carregar a pé.', 'Tecido/Trapos x4 + Corda x1'),
          R('Clava com Pregos', 'Arma branca contundente: mais dano e causa sangramento.', 'Lenha x1 + Pregos x5'),
          R('Filtro de Água', 'Purificador portátil: transforma Água Suja em Água Limpa.', 'Garrafa/Lata x1 + Carvão x2 + Trapos x2'),
          R('Respirador Caseiro', 'Máscara básica: reduz a radiação ao saquear lugares contaminados.', 'Tecido x2 + Carvão Ativado x2 + Linha/Elástico x2'),
          R('Vela de Lata', 'Iluminação durável: dura muito mais que a tocha ao vasculhar lugares escuros.', 'Lata x1 + Gordura x1 + Linha x1 + Fogo'),
          R('Coquetel Molotov', 'Granada incendiária: incendeia o chão e queima por vários turnos.', 'Garrafa x1 + Álcool/Gasolina x100 + Trapos x1'),
          R('Colete à Prova de Balas Caseiro', 'Armadura inicial: pontos de blindagem contra tiros.', 'Tecido x6 + Chapas/Sucata de Metal x10 + Corda x2 + Fita Isolante x4'),
          R('Vara de Pesca Caseira', 'Ferramenta de pesca: pega peixe em rios e lagos com isca.', 'Graveto Longo x2 + Linha x5 + Prego/Agulha x1')),
        N(C(10, 10, 'Troncos x5 + Pregos x5 + Cola/Fita Isolante x5 + Machado'),
          R('Tábua', 'Madeira serrada: obrigatória para melhorar bancadas, fazer caixas e barris.', 'Tronco x1 + Lixa x1 + Machado/Serra'),
          R('Ferramentas Caseiras', 'Kit mecânico improvisado: monta veículos simples e faz reparos.', 'Sucata de Metal x15 + Fita Isolante x3 + Pregos/Parafusos x3'),
          R('Barril', 'Tábuas cintadas com arame: guarda e envelhece bebidas no alambique.', 'Tábua x6 + Arame x2'),
          R('Panela', 'Chapa dobrada e parafusada: cozinha, química e curtume.', 'Chapa de Metal x2 + Parafuso x2'),
          R('Mochila Simples', 'Mochila leve: mais carga e durabilidade que o saco.', 'Tecido x8 + Couro Fervido/Pele x4 + Linha x10 + Corda x1'),
          R('Uniforme Reforçado', 'Roupa militar leve: proteção física e contra o frio.', 'Roupa Militar/Tecido x8 + Couro Fervido x4 + Linha x10 + Fita Isolante x4'),
          R('Besta Melhorada', 'Arma de distância: mais dano por virote que a besta simples.', 'Lenha x3 + Peças Básicas/Sucata x5 + Corda x2 + Cola/Fita x3 + Parafusos x2'),
          R('Máscara de Gás GP-4', 'Máscara antirradiação: melhor que o respirador, usa filtros.', 'Peças de Borracha x2 + Carvão Ativado x5 + Sucata x5 + Fita Isolante x3'),
          R('Carrinho Motorizado', 'Primeiro veículo a gasolina: pequeno, rápido e econômico.', 'Bicicleta com Carrinho x1 + Motor de Motosserra x1 + Fita Isolante x10 + Arame x5 + Parafusos x4 + Óleo de Máquina x100 + Kit de Ferramentas'),
          R('Barco a Motor', 'Embarcação a gasolina: cruza rios grandes rápido com carga pesada.', 'Jangada x1 + Peças de Moto x10 + Fita Isolante x10 + Arame x10 + Óleo de Máquina x150 + Parafusos x6'),
          R('Cartucho Caseiro', 'Munição improvisada: alimenta várias armas de fogo caseiras.', 'Chumbo x20 + Pólvora x10 + Sucata x1 + Espoleta x3'),
          R('Garrucha', 'Pistola improvisada (1 PA): primeira arma de fogo curta, usa cartucho caseiro.', 'Cano de Ferro x1 + Tábua x1 + Fita Isolante x3 + Parafuso x1 + Mola x1'),
          R('Submetralhadora PPS-43', 'Submetralhadora leve: rajadas curtas com munição de pistola.', 'Peças de Arma x4 + Sucata/Ferro x10 + Mola x2 + Parafusos x4 + Óleo de Máquina x100')),
        N(C(15, 60, 'Peças Básicas x3 + Troncos x6 + Pregos x10 + Cola/Fita Isolante x10 + Machado'),
          R('Chapa de Metal', 'Componente metalúrgico: carros, armaduras pesadas e melhorias do acampamento.', 'Sucata de Metal x10 + Fogo/Bigorna + Ferramentas'),
          R('Faca Caseira de Metal', 'Ferramenta de corte: muito mais durável que a faca de sílex.', 'Chapa de Metal/Sucata x5 + Tábua/Lenha x1 + Fita Isolante x2'),
          R('Armadura de Estrada', 'Armadura média de pneu, couro e metal: aguenta golpes e tiros leves.', 'Pneu x1 + Chapas de Metal x6 + Couro Fervido x6 + Arame x5 + Fita Isolante x5'),
          R('Besta Pesada', 'Besta de elite: maior dano e alcance das bestas, caça sem gastar pólvora.', 'Lenha x5 + Pregos x5 + Arame x5 + Fita Isolante/Cola x5 + Óleo de Máquina x50 + Chapas de Metal x10 + Serra de Metal + Kit de Ferramentas'),
          R('Espingarda de Chumbinho / Mosquete', 'Armas de tiro único: gastam pouca pólvora e chumbo, alto dano por tiro.', 'Cano de Ferro x1 + Tábua x2 + Fita/Cola x4 + Parafusos x2'),
          R('Máscara de Gás MM-1', 'Proteção média contra radiação: filtra bem a radiação das cidades.', 'Peças de Borracha x3 + Carvão Ativado x8 + Chapa de Metal x1 + Fita Isolante x4'),
          R('Motocicleta', 'Veículo médio a gasolina: ótima velocidade na estrada.', 'Peças de Moto x10 + Fita Isolante x50 + Arame x10 + Óleo de Máquina x250 + Pneus x2 + Kit de Ferramentas'),
          R('Peças Básicas', 'Componente mecânico: pedido em quase todas as melhorias de bancada e consertos.', 'Sucata de Metal x15 + Parafusos x2 + Pregos x2 + Kit de Ferramentas'),
          R('Machado Caseiro de Metal', 'Ferramenta de lenhador: corta muita lenha e dura bastante.', 'Chapa de Metal x3 + Tábua x1 + Fita Isolante x3'),
          R('Mola', 'Arame enrolado e temperado: armas e mecanismos.', 'Arame x2 + Fogo/Bigorna'),
          R('Fole', 'Tábuas e couro: sopra ar no forno de fundição.', 'Tábua x2 + Couro Fervido x2 + Prego x4'),
          R('Lanterna a Pilha', 'Luz elétrica simples: aumenta a chance de achar itens dentro de prédios.', 'Lata x1 + Cabos Elétricos x1 + Vidro x1 + Pilha x2'),
          R('Tanque de Moto', 'Tanque de chapa: peça de moto.', 'Chapa de Metal x3 + Parafuso x4'),
          R('Lança Artesanal de Metal', 'Arma branca média: mais dano e chance de sangramento.', 'Cano/Chapa de Metal x2 + Lenha x2 + Fita Isolante x3'),
          R('Mochila de Turista', 'Mochila média-grande: bom ganho de carga para expedições.', 'Chapas de Metal x4 + Lona x4 + Couro Fervido x14 + Tecido x18 + Linha x15 + Lenha x2 + Agulha + Faca'),
          R('Munição de Pistola', 'Munição curta: para pistolas e submetralhadoras.', 'Chumbo x2 + Pólvora x1 + Cápsula/Sucata x1 + Espoleta x1'),
          R('Pistola Makarov (PM)', 'Pistola leve (1 PA): boa para acabar com inimigos feridos.', 'Peças de Arma x3 + Ferro/Chapa x3 + Mola x1 + Parafusos x2 + Óleo de Máquina x50'),
          R('Submetralhadora PPSh-41', 'Submetralhadora de alta cadência: rajada em cone atinge vários inimigos.', 'Peças de Arma x5 + Ferro/Chapas x6 + Tábua x2 + Mola x2 + Parafusos x4 + Óleo de Máquina x100'),
          R('Granada de Pólvora', 'Explosivo manual: dano em área, destrói barricadas e pode atordoar.', 'Lata x1 + Pólvora x15 + Sucata/Pregos x5 + Fita Isolante x1 + Fósforos x1')),
        N(C(30, 480, 'Peças Básicas x9 + Parafusos x10 + Molas x3 + Peças de Borracha x1 + Tábuas x10 + Pregos x20 + Sucata de Metal x100 + Kit de Ferramentas'),
          R('Pá Caseira', 'Ferramenta de escavação: limpa escombros e cava recursos.', 'Chapa de Metal x2 + Tábua x2 + Pregos/Fita x3'),
          R('Motor a Gasolina', 'Peça de carro: obrigatório para carros a gasolina e para o Gerador.', 'Motor a Gasolina Quebrado x1 + Peças Automotivas x10 + Parafusos x8 + Óleo de Máquina x300 + Peças Complexas x2 + Kit de Ferramentas'),
          R('Uniforme Blindado', 'Armadura militar média: proteção contra tiros, garras e radiação moderada.', 'Tecido x15 + Chapas de Metal x8 + Couro Fervido x8 + Linha x20 + Fita Isolante x5'),
          R('Pistola Caseira Aprimorada', 'Arma curta artesanal: mais impacto com munição fácil de repor.', 'Cano de Ferro x1 + Tábua x1 + Alumínio x2 + Mola x1 + Parafuso x2 + Fita Isolante x3'),
          R('Rifle Caseiro', 'Fuzil artesanal: tiro preciso de longe que perfura armaduras simples.', 'Canos de Ferro x2 + Tábuas x2 + Alumínio x3 + Fita/Cola x5 + Parafuso x1 + Mola x1 + Eletricidade x1 + Kit de Ferramentas'),
          R('Espingarda IZh-18', 'Escopeta de cano único: alto dano de perto, cartucho calibre 12.', 'Cano de Ferro x1 + Tábua x2 + Peças de Arma x3 + Mola x1 + Parafusos x3'),
          R('Máscara de Gás GP-5', 'Máscara fechada: boa proteção contra radiação em cidades médias.', 'Peças de Borracha x4 + Carvão Ativado x10 + Alumínio x2 + Fita Isolante x4'),
          R('Carro ZAZ-968', 'Primeiro automóvel: carro compacto a gasolina, leva centenas de kg.', 'Motor a Gasolina x1 + Bateria de Carro x1 + Peças Automotivas x8 + Pneus x4 + Velas de Ignição x4 + Óleo de Máquina x400 + Fita Isolante x40 + Arame x10 + Kit de Ferramentas'),
          R('Bateria de Carro', 'Componente elétrico: indispensável para carros, caminhões e o Gerador.', 'Bateria Quebrada x1 + Ácido Sulfúrico/Solução Eletrolítica x2 + Água Limpa x2 + Eletricidade x2'),
          R('Munição de Fuzil de Assalto', 'Munição militar 5,45 mm: para fuzis AK e metralhadoras RPK.', 'Chumbo x2 + Pólvora x1 + Espoleta x1 + Cápsula de Fuzil x1 + Fogo + Ferramentas'),
          R('Revólver Nagant', 'Arma curta precisa: bom dano e conserto barato.', 'Ferro x4 + Peças de Arma x3 + Tábua x1 + Mola x1 + Parafusos x3'),
          R('Fuzil AKS-74U', 'Fuzil de assalto curto: equilíbrio entre dano e mobilidade.', 'Ferro x4 + Alumínio x2 + Peças de Arma x4 + Mola x2 + Parafusos x4 + Eletricidade x1'),
          R('Metralhadora DP-27', 'Metralhadora leve: rajada pesada contra grupos e animais grandes.', 'Ferro x8 + Peças de Arma x6 + Tábua x2 + Molas x3 + Parafusos x6 + Óleo de Máquina x150')),
        N(C(35, 480, 'Peças Básicas x10 + Chapas de Metal x10 + Cabos Elétricos x5 + Parafusos x15 + Tábuas x10 + Pregos x20 + Eletricidade x5 + Kit de Ferramentas'),
          R('Mochila de Expedição', 'Mochila pesada (+50 kg): uma das maiores cargas para andar a pé.', 'Alumínio x10 + Couro Curtido x15 + Lona x8 + Tecido x20 + Linha x30 + Parafusos x4 + Agulha + Ferramentas'),
          R('Armadura de Couro', 'Armadura resistente: boa blindagem e manutenção barata com couro curtido.', 'Couro Curtido x15 + Couro Fervido x10 + Tecido x15 + Linha x30 + Chapas de Metal x4'),
          R('Pá de Sapador', 'Ferramenta militar e arma: cava rápido e serve de arma branca.', 'Ferro x6 + Tábua x2 + Parafusos x2 + Fita Isolante x2'),
          R('Cartucho de Escopeta', 'Munição calibre 12: para todas as escopetas, atinge em cone de perto.', 'Chumbo x20 + Pólvora x10 + Cola/Fita x1 + Espoleta x1 + Estojo de Escopeta x1'),
          R('Escopeta Caseira / Revólver Caseiro', 'Armas artesanais robustas: fortes de perto e fáceis de consertar.', 'Canos de Ferro x2 + Ferro x6 + Tábua x2 + Molas x2 + Parafusos x3 + Fita Isolante x5'),
          R('Fuzil Berdan', 'Rifle de longo alcance: alto dano perfurante contra quem está atrás de cobertura.', 'Ferro x6 + Tábua x3 + Peças de Arma x4 + Parafusos x4 + Óleo de Máquina x100'),
          R('Luneta', 'Cano com lentes: mira de longo alcance.', 'Cano de Ferro x1 + Vidro x2 + Parafuso x2'),
          R('Soldador', 'Solda elétrica improvisada: ferramenta de oficina (não gasta).', 'Bateria de Carro x1 + Cabos Elétricos x3 + Peças Complexas x1'),
          R('Máscara de Gás GP-7', 'Máscara militar moderna: alta resistência à radiação e filtros duráveis.', 'Peças de Borracha x5 + Carvão Ativado x15 + Alumínio x3 + Plástico/Vidro x2'),
          R('Espoleta / Cápsula', 'Insumo de munição: espoleta, cápsula ou cápsula de rifle para fazer munição.', 'Cobre/Latão x2 + Chumbo x2 + Ácido Sulfúrico x1 + Pólvora x2'),
          R('Sabre (Shashka)', 'Espada militar: arma branca letal com sangramento profundo.', 'Ferro/Aço x10 + Couro Curtido x3 + Tábua x1 + Cobre x2'),
          R('Pistola TT-33', 'Pistola militar pesada (1 PA): ótima contra armadura.', 'Ferro x5 + Peças de Arma x4 + Mola x2 + Parafusos x3 + Eletricidade x1'),
          R('Fuzil de Assalto Caseiro', 'Fuzil automático artesanal: rajadas fortes, conserto com peças comuns.', 'Ferro x20 + Alumínio x8 + Canos de Ferro x2 + Molas x3 + Parafusos x5 + Arame x5 + Fita Isolante x5 + Óleo de Máquina x150'),
          R('Metralhadora MT', 'Metralhadora pesada: destrói coberturas e grupos blindados.', 'Ferro x15 + Peças de Arma x8 + Molas x4 + Parafusos x8 + Óleo de Máquina x200'),
          R('Carro VAZ-2101', 'Sedã: mais porta-malas, velocidade e economia que o ZAZ-968.', 'Motor a Gasolina x1 + Bateria de Carro x1 + Peças Automotivas x10 + Pneus x4 + Cabos Elétricos x30 + Peças de Borracha x6 + Parafusos x8 + Arame x10 + Fita Isolante x10 + Óleo de Máquina x500'),
          R('Carro GAZ-24 (Volga)', 'Sedã pesado: leva mais de 1 tonelada com boa velocidade no asfalto.', 'Motor a Gasolina x1 + Bateria de Carro x1 + Peças Automotivas x12 + Pneus x4 + Velas de Ignição x4 + Peças de Borracha x6 + Cabos Elétricos x2 + Arame x14 + Parafusos x8 + Óleo de Máquina x640')),
        N(C(50, 600, 'Peças Complexas x12 + Alumínio x30 + Chapas de Metal x15 + Parafusos x20 + Tábuas x10 + Pregos x20 + Eletricidade x10 + Kit de Ferramentas', { requer: 'Gerador nível 3' }),
          R('Armadura de Quitina', 'Armadura biológica de carapaça: alta defesa e proteção contra ácido e veneno.', 'Quitina Tratada x20 + Lona x10 + Peças de Borracha x20 + Cobre x8 + Couro Curtido x10 + Tecido x20 + Arame x10 + Linha x60'),
          R('Munição de Rifle', 'Munição pesada 7,62 mm: para rifles de precisão e metralhadoras pesadas.', 'Chumbo x20 + Pólvora x9 + Espoleta x1 + Cápsula de Rifle x1 + Cola/Fita x1'),
          R('Submetralhadora Caseira', 'Submetralhadora artesanal: limpa alvos próximos, conserto barato.', 'Ferro x12 + Cano de Ferro x1 + Mola x2 + Parafusos x4 + Fita Isolante x4'),
          R('Lança-Chamas', 'Arma incendiária pesada: queima vários alvos em área.', 'Tanque de Moto x1 + Mangueira/Borracha x6 + Canos de Ferro x2 + Alumínio x8 + Arame x10 + Parafusos x6 + Tábua x2'),
          R('Escopeta TOZ-34', 'Escopeta de cano duplo: dano enorme de perto e empurra o alvo.', 'Ferro x8 + Tábua x2 + Peças de Arma x5 + Molas x2 + Parafusos x4'),
          R('Fuzil Mosin-Nagant', 'Rifle de precisão militar: longo alcance e forte perfuração.', 'Mosin Quebrado x1 + Peças de Arma x10 + Óleo de Máquina x300'),
          R('Máscara de Gás PMG', 'Máscara tática: proteção alta para zonas de muita radiação.', 'Peças de Borracha x6 + Carvão Ativado x20 + Alumínio x4 + Filtro Avançado x1'),
          R('Jipe UAZ-469', 'Utilitário 4x4: mantém boa velocidade fora da estrada, em floresta e campo.', 'Motor a Gasolina x1 + Bateria de Carro x1 + Peças Automotivas x30 + Pneus x4 + Velas de Ignição x4 + Peças de Borracha x6 + Cabos Elétricos x8 + Arame x14 + Parafusos x10 + Óleo de Máquina x500'),
          R('Volga Preto', 'Sedã reforçado: mais rápido, resistente e espaçoso que o GAZ-24.', 'GAZ-24 x1 + Motor a Gasolina x1 + Bateria de Carro x1 + Chapas de Metal/Aço x20 + Peças Automotivas x20 + Pneus x4 + Cabos Elétricos x10 + Couro Curtido x10 + Óleo de Máquina x600'),
          R('Peças Complexas', 'Componente industrial: armas modernas, caminhões e níveis altos das bancadas.', 'Ferro x10 + Alumínio x5 + Cobre x5 + Parafusos x4 + Molas x2 + Eletricidade x2 + Kit de Ferramentas'),
          R('Ferramentas de Ferro', 'Kit de Ferramentas, Machado, Faca, Pé de Cabra, Pá, Pregos, Latas e Canos: ferramentas profissionais sem depender do saque.', 'Ferro x5 + Lenha/Tábua x1 + Fita Isolante x2 + Eletricidade x1'),
          R('Pistola com Silenciador (PB)', 'Pistola furtiva (1 PA): tiros silenciosos e alto crítico.', 'Ferro x5 + Alumínio x3 + Peças de Arma x5 + Molas x2 + Peças de Borracha x2 + Eletricidade x1'),
          R('Fuzil AK-74', 'Fuzil de assalto padrão: confiável, preciso e com bom dano por rajada.', 'Ferro x4 + Alumínio x2 + Tábuas x2 + Parafusos x5 + Molas x3 + Peças de Arma x2 + Eletricidade x1 + Kit de Ferramentas'),
          R('Metralhadora Caseira', 'Metralhadora artesanal: dano em área para combates longos.', 'Ferro x35 + Alumínio x10 + Canos de Ferro x2 + Óleo de Máquina x200 + Fita/Cola x5 + Arame x5 + Parafusos x5 + Molas x3 + Soldador + Gerador')),
        N(C(55, 600, 'Peças Complexas x12 + Cobre x30 + Alumínio x30 + Chapas de Metal x15 + Parafusos x20 + Pregos x30 + Eletricidade x15 + Kit de Ferramentas', { requer: 'Gerador nível 4' }),
          R('Armadura de Ferro', 'Armadura pesada: muita blindagem para tiroteios intensos.', 'Ferro x40 + Couro Curtido x12 + Lona x8 + Tecido x15 + Peças de Borracha x6 + Arame x10 + Soldador'),
          R('Lança de Ferro', 'Arma branca pesada: dano perfurante alto e mais durabilidade.', 'Ferro x15 + Lenha x4 + Couro Curtido x5 + Fita Isolante x5'),
          R('Escopeta TOZ-87', 'Escopeta semiautomática: atira mais rápido e leva mais cartuchos.', 'Ferro x10 + Alumínio x4 + Tábua x2 + Peças de Arma x6 + Molas x3 + Parafusos x5'),
          R('Mosin de Sniper', 'Rifle com luneta: alcance máximo e altíssima perfuração.', 'Fuzil Mosin-Nagant x1 + Luneta/Vidro x1 + Ferro x6 + Peças de Arma x6 + Parafusos x4 + Óleo de Máquina x200'),
          R('Máscara de Gás de Ferro', 'Máscara reforçada: proteção pesada contra radiação, muito durável.', 'Ferro x10 + Peças de Borracha x6 + Carvão Ativado x20 + Couro Curtido x4'),
          R('Van UAZ-452', 'Furgão 4x4 de carga: leva carga pesada em terreno difícil.', 'Motor a Gasolina x1 + Bateria de Carro x1 + Peças Automotivas x12 + Pneus x4 + Velas de Ignição x4 + Peças de Borracha x10 + Cabos Elétricos x8 + Arame x15 + Fita Isolante x20 + Parafusos x12 + Óleo de Máquina x500'),
          R('Ferramentas de Aço', 'Machado, Faca, Pé de Cabra, Pá e Kit de Aço: duram muito mais e aceleram coleta e arrombamento.', 'Aço x15 + Couro Curtido x4 + Tábuas x2 + Eletricidade x2'),
          R('Lança de Aço', 'Arma branca de elite: máximo dano e durabilidade entre as lanças.', 'Aço x30 + Alumínio x3 + Ferro x15 + Lenha x5 + Couro Curtido x10 + Fita/Cola x15'),
          R('Motor a Diesel', 'Motor pesado: obrigatório para caminhões e veículos a diesel.', 'Motor a Diesel Quebrado x1 + Peças Automotivas x20 + Aço x15 + Parafusos x12 + Peças Complexas x5 + Óleo de Máquina x500 + Eletricidade x5'),
          R('Pistola APS', 'Pistola automática (1 PA): rajadas letais.', 'Aço/Ferro x8 + Peças de Arma x6 + Molas x3 + Parafusos x4 + Eletricidade x2'),
          R('Fuzil AKMS', 'Fuzil de assalto potente: mais impacto por rajada que o AK-74.', 'Aço x8 + Ferro x10 + Peças de Arma x8 + Molas x4 + Parafusos x6 + Eletricidade x2'),
          R('Metralhadora RP-46', 'Metralhadora pesada: dano enorme com munição de rifle contra grupos.', 'Aço x12 + Ferro x15 + Peças de Arma x10 + Molas x5 + Óleo de Máquina x250'),
          R('Caminhão GAZ-66', 'Caminhão militar 4x4 a diesel: leva várias toneladas.', 'Motor a Diesel x1 + Bateria de Carro x1 + Peças Automotivas x15 + Pneus x4 + Peças de Borracha x12 + Cabos Elétricos x10 + Arame x22 + Fita Isolante x25 + Parafusos x15 + Óleo de Máquina x500')),
        N(C(70, 900, 'Peças Avançadas x20 + Ferro x100 + Alumínio x50 + Cobre x50 + Tábuas x20 + Couro Grosso x20 + Eletricidade x20 + Kit de Ferramentas'),
          R('Armadura de Aço', 'Armadura superpesada: altíssima proteção contra fuzis e explosões.', 'Aço x50 + Couro Curtido/Grosso x15 + Lona x10 + Peças de Borracha x10 + Cobre x10 + Eletricidade x5 + Soldador'),
          R('Lança-Foguetes Caseiro', 'Arma explosiva pesada: foguetes que destroem paredes, torres e grupos.', 'Canos de Ferro/Aço x4 + Aço x15 + Alumínio x10 + Cabos Elétricos x4 + Molas x3 + Parafusos x8'),
          R('Escopeta MTs-255', 'Escopeta de tambor: alta precisão e dano brutal de perto e a média distância.', 'Aço x10 + Tábua x2 + Peças de Arma x8 + Molas x4 + Parafusos x6'),
          R('Fuzil SVT-40', 'Rifle semiautomático: munição pesada de rifle com tiros mais ágeis.', 'Aço x10 + Tábua x3 + Peças de Arma x8 + Molas x4 + Óleo de Máquina x200'),
          R('Máscara de Gás Confortável', 'Máscara ergonômica: filtragem avançada sem penalidade em combate.', 'Peças de Borracha x8 + Aço/Alumínio x5 + Carvão Ativado x25 + Couro Grosso x4'),
          R('Caminhão ZIL-130', 'Caminhão de estrada: muitas toneladas para comércio e mudança.', 'Motor a Diesel x1 + Bateria de Carro x1 + Peças Automotivas x40 + Pneus x6 + Peças de Borracha x12 + Cabos Elétricos x12 + Arame x20 + Parafusos x15 + Óleo de Máquina x600'),
          R('Serra de Metal', 'Ferramenta de corte de metal: desmonta carcaças, canos e faz componentes.', 'Aço x10 + Ferro x5 + Parafusos x2 + Tábua x1'),
          R('Perfurador de Armadura', 'Canhão portátil antiblindagem: destrói a blindagem de inimigos couraçados.', 'Aço x25 + Alumínio x10 + Peças de Arma x12 + Molas x6 + Parafusos x10 + Eletricidade x5'),
          R('Fuzil AKM', 'Fuzil de assalto pesado: dano alto e boa economia de munição.', 'Aço x12 + Tábua x2 + Peças de Arma x10 + Molas x4 + Parafusos x6 + Eletricidade x3'),
          R('Metralhadora RPK-74', 'Metralhadora de esquadrão: longo alcance com munição de fuzil de assalto.', 'Aço x15 + Peças de Arma x12 + Molas x5 + Parafusos x8 + Óleo de Máquina x250'),
          R('Caminhão Anfíbio BAV-485', 'Caminhão anfíbio a diesel: anda na terra e navega direto pela água.', 'Motor a Diesel x1 + Bateria de Carro x1 + Peças Automotivas x50 + Pneus x6 + Cabos Elétricos x12 + Peças de Borracha x15 + Lona x10 + Óleo de Máquina x500')),
        N(C(80, 1200, 'Peças Avançadas x20 + Aço x100 + Cobre x50 + Couro Grosso x20 + Tábuas x20 + Cabos Elétricos x20 + Eletricidade x20 + Kit de Ferramentas'),
          R('Armadura de Liga de Titânio', 'Uma das melhores armaduras: altíssima defesa e durabilidade extrema.', 'Liga de Titânio x15 + Couro Curtido/Grosso x20 + Cobre x10 + Lona x10 + Peças de Borracha x12 + Soldador + Gerador + Kit de Ferramentas'),
          R('Escopeta Saiga-12', 'Escopeta automática: devasta vários inimigos próximos.', 'Aço x20 + Alumínio x10 + Peças de Arma x15 + Molas x6 + Parafusos x10 + Óleo de Máquina x300 + Eletricidade x5'),
          R('Fuzil Sniper SVD (Dragunov)', 'Sniper de elite: crítico enorme e perfuração total a longa distância.', 'Aço x10 + Alumínio x10 + Sucata/Ferro x30 + Peças de Arma x10 + Parafusos x8 + Molas x6 + Lenha/Tábua x2 + Óleo de Máquina x200'),
          R('Lança-Foguetes RPG-7', 'Lançador antitanque: maior dano explosivo em área.', 'Aço x25 + Alumínio x10 + Peças de Arma x15 + Cabos Elétricos x5 + Tábua x2 + Parafusos x10'),
          R('Munição PG-7', 'Foguete explosivo: usado só pelo RPG-7.', 'Explosivo Plástico x4 + Aço x1 + Arame x2 + Cola/Fita Isolante x2'),
          R('Máscara de Gás de Elite', 'Máscara de nível máximo: máxima proteção contra radiação letal.', 'Peças de Borracha x10 + Liga de Titânio/Aço x5 + Carvão Ativado x30 + Plástico/Polímero x5'),
          R('Caminhão KamAZ', 'Caminhão pesado a diesel: dezenas de toneladas em alta velocidade na estrada.', 'Motor a Diesel x1 + Bateria de Carro x1 + Peças Automotivas x50 + Pneus x4 + Cabos Elétricos x12 + Arame x14 + Parafusos x12 + Peças de Borracha x7 + Óleo de Máquina x500'),
          R('Capacitor de Alto Desempenho', 'Componente eletrônico de elite: para o traje de proteção.', 'Alumínio x5 + Cobre x10 + Ácido Sulfúrico x2 + Cabos Elétricos x4 + Chumbo x10 + Eletricidade x5'),
          R('Holofote', 'Lanterna potente recarregável: o maior bônus de busca em lugares escuros.', 'Alumínio x8 + Bateria/Capacitor x1 + Cabos Elétricos x4 + Vidro/Plástico x2 + Eletricidade x3'),
          R('Pistola Skorpion', 'Submetralhadora compacta (1 PA): a melhor arma secundária automática.', 'Aço x12 + Peças de Arma x10 + Molas x5 + Parafusos x6 + Eletricidade x4'),
          R('Fuzil AN-94', 'Fuzil de assalto de fim de jogo: rajada dupla com dano altíssimo.', 'Aço x20 + Liga de Titânio/Alumínio x10 + Peças de Arma x16 + Molas x6 + Parafusos x10 + Eletricidade x6'),
          R('Metralhadora PKM', 'Metralhadora pesada de elite: poder de fogo em área com munição de rifle.', 'Aço x25 + Alumínio x12 + Peças de Arma x18 + Molas x8 + Parafusos x12 + Óleo de Máquina x400 + Eletricidade x6'),
          R('Caminhão KrAZ-255', 'Caminhão pesado 6x6: cargas enormes atravessando pântano e floresta.', 'Motor a Diesel x1 + Baterias de Carro x2 + Peças Automotivas x60 + Pneus x6 + Aço x50 + Cabos Elétricos x15 + Peças de Borracha x15 + Óleo de Máquina x800'),
          R('Peças Avançadas', 'Componente tecnológico máximo: para criar e manter os itens do último nível.', 'Aço x10 + Cobre x10 + Alumínio x10 + Cabos Elétricos x4 + Parafusos x6 + Eletricidade x5'),
          R('Traje de Proteção Ambiental', 'Traje blindado: alta blindagem e proteção máxima contra radiação, ácido e fogo.', 'Liga de Titânio x15 + Capacitor de Alto Desempenho x5 + Couro de Qualidade x15 + Cobre x20 + Peças de Borracha x15 + Lona x15 + Eletricidade x10'),
          R('Clava de Choque', 'Arma branca elétrica: alto dano e atordoa o alvo, que perde o turno.', 'Aço x15 + Capacitor de Alto Desempenho x2 + Cabos Elétricos x5 + Peças de Borracha x5 + Eletricidade x5'),
          R('Pistola Pepperbox / OTs-33', 'Armas curtas de fim de jogo: dano máximo com 1 PA.', 'Aço x15 + Liga de Titânio x5 + Peças de Arma x14 + Molas x6 + Eletricidade x5'),
          R('Helicóptero Mi-8', 'Aeronave de carga: voa em linha reta sobre rio e pântano, muito rápido, levando toneladas.', 'Motor a Diesel/Turbina x2 + Liga de Titânio x50 + Aço x100 + Peças Automotivas/Aviação x60 + Baterias de Carro x4 + Cabos Elétricos x30 + Capacitor de Alto Desempenho x10 + Óleo de Máquina x1000'))
      ]
    },

    // ======================================================================== Cozinha
    cozinha: {
      nome: 'Cozinha', inicial: 1,
      info: 'Prepara refeições, conservas e bebidas que recuperam Fome, Água e Cansaço; alguns pratos dão efeitos de 24 h. Quase tudo gasta Fogo e Água Limpa.',
      niveis: [
        N(null,
          R('Chá de Dente-de-Leão', 'Bebida quente: mata a sede, recupera um pouco de energia e reduz um pouco a radiação.', 'Dente-de-Leão x4 + Açúcar x3 + Água Limpa x1 + Fogo x1'),
          R('Macarrão com Carne Moída', 'Refeição básica: sacia bastante a fome e não estraga rápido.', 'Macarrão x1 + Carne Enlatada x1 + Água Limpa x1 + Fogo x1'),
          R('Carne Salgada', 'Conserva de carne: dura muito mais sem apodrecer.', 'Carne Crua x1 + Sal x1'),
          R('Carne Picada', 'Carne crua picada na faca: base de bolinhos, recheios e ensopados.', 'Carne Crua x1 + Faca'),
          R('Maçã Caramelizada', 'Doce: fome leve e energia rápida.', 'Maçã x1 + Açúcar x1 + Fogo x1'),
          R('Pão Chato', 'Massa simples: alimento leve para viagens curtas.', 'Farinha x1 + Água Limpa x1 + Sal x1 + Fogo x1')),
        N(C(5, 5, 'Panela x1 + Latas x3 + Troncos x5 + Pregos x5'),
          R('Almôndega de Rato', 'Comida improvisada: aproveita carne de rato para matar a fome no início.', 'Carne de Rato x1 + Torradas x1 + Sal x1 + Fogo x1'),
          R('Macarrão com Cogumelos', 'Prato nutritivo: boa quantidade de fome e energia.', 'Macarrão x1 + Cogumelo x1 + Água Limpa x1 + Fogo x1'),
          R('Petisco de Cobra', 'Carne de cobra preparada: refeição segura e nutritiva.', 'Carne de Cobra x1 + Torradas x1 + Sal x1 + Fogo x1'),
          R('Kompot', 'Bebida doce de frutas: mata bem a sede e dá fome e energia.', 'Água Limpa x1 + Açúcar x1 + Fruta x1 + Fogo x1'),
          R('Banha / Toucinho', 'Gordura: alimento calórico e ingrediente de velas, sabão e pomadas.', 'Carne Gordurosa x1 + Sal x1 + Faca')),
        N(C(25, 300, 'Peças Básicas x10 + Chapas de Metal x10 + Panela x1 + Tecido x10 + Linha x20 + Sabão x1 + Tábuas x10 + Pregos x20 + Kit de Ferramentas'),
          R('Linguiça Caseira', 'Embutido de longa duração: ótima relação peso/fome para viagens longas.', 'Carne Picada x2 + Gordura x1 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Peixe Salgado', 'Conserva de peixe: dura muito tempo.', 'Peixe Fresco x1 + Sal x1'),
          R('Bolinho de Carne', 'Prato proteico: muita fome e um pouco de vida.', 'Carne Picada x2 + Torradas/Farinha x1 + Sal x1 + Fogo x1'),
          R('Pilaf', 'Arroz com carne: sacia muita fome. Efeito 24 h: +25% de dano contra animais.', 'Carne Picada x3 + Arroz x2 + Água Limpa x2 + Legumes x1 + Gordura x1 + Sal x1 + Temperos x1 + Fogo x1')),
        N(C(45, 480, 'Peças Complexas x8 + Chapas de Metal x20 + Alumínio x20 + Panela x1 + Tecido x10 + Tábuas x10 + Pregos x20 + Kit de Ferramentas'),
          R('Carne Ensopada', 'Conserva de altíssima durabilidade: ótimo estoque e moeda de troca.', 'Carne Gordurosa/Picada x2 + Lata x1 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Ukha (Sopa de Peixe)', 'Hidrata e alimenta. Efeito 24 h: +2 PA no início das batalhas.', 'Peixe Fresco x1 + Batata x2 + Água Limpa x2 + Sal x1 + Fogo x1'),
          R('Pelmeni', 'Massa recheada: muita fome. Efeito 24 h: +50 de Vida máxima.', 'Carne Picada x2 + Farinha x1 + Água Limpa x1 + Sal x1 + Fogo x1'),
          R('Shawarma', 'Lanche reforçado. Efeito 24 h: +2 de movimento em batalha e mais dano contra animais.', 'Carne Picada x4 + Farinha x1 + Legumes x2 + Água Limpa x1 + Sal x2 + Temperos x1 + Fogo x1'),
          R('Farinha', 'Ingrediente: moída de trigo ou milho, sem fogo; base de pães, bolos, tortas e pizzas.', 'Trigo/Milho x2')),
        N(C(55, 600, 'Peças Complexas x12 + Cobre x20 + Panela x1 + Tecido x10 + Tábuas x20 + Pregos x20 + Eletricidade x10 + Kit de Ferramentas'),
          R('Torta', 'Assado nutritivo: muita fome e energia, dura bastante.', 'Farinha x2 + Ovo x1 + Açúcar/Carne x1 + Água Limpa x1 + Fogo x1'),
          R('Frango à Kiev', 'Efeito 24 h: +25% de dano contra humanos.', 'Carne Picada x3 + Farinha x1 + Queijo x1 + Ovo x1 + Torradas x1 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Torta de Peixe', 'Alimenta bem. Efeito 24 h: +1 de proteção contra radiação.', 'Peixe Fresco x1 + Farinha x1 + Ovo x1 + Água Limpa x1 + Sal x1 + Temperos x1 + Fogo x1')),
        N(C(80, 1200, 'Peças Avançadas x12 + Panela x1 + Tecido x15 + Aço x25 + Motor Elétrico x1 + Cabos Elétricos x8 + Eletricidade x12 + Kit de Ferramentas'),
          R('Pão', 'Alimento do dia a dia: durável, também serve de isca e ingrediente.', 'Farinha x3 + Água Limpa x3 + Ovos x2 + Açúcar x1 + Sal x1 + Fogo x1'),
          R('Kvass', 'Bebida fermentada: mata muita sede, dá energia e reduz um pouco a radiação.', 'Água Limpa x1 + Torradas x3 + Açúcar x1 + Fogo x1'),
          R('Geleia', 'Doce em conserva: não estraga fácil, dá fome e energia.', 'Maçãs x3 + Morangos x3 + Açúcar x1 + Água Limpa x1 + Fogo x1'),
          R('Shchi (Sopa de Repolho)', 'Efeito 24 h: +50% de velocidade ao vasculhar prédios.', 'Legumes x2 + Carne Picada x2 + Batatas x2 + Água Limpa x1 + Sal x1 + Temperos x1 + Fogo x1')),
        N(C(85, 1200, 'Peças Avançadas x16 + Panela x1 + Tecido x18 + Aço x35 + Cabos Elétricos x10 + Eletricidade x15 + Kit de Ferramentas'),
          R('Purê de Batatas', 'Refeição barata: boa recuperação de fome.', 'Batatas x2 + Água Limpa x2 + Sal x1 + Fogo x1'),
          R('Panquecas de Batata', 'Assado: ótima recuperação de fome e energia.', 'Batatas x2 + Farinha x1 + Ovo x1 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Espaguete com Carne de Mutante', 'Efeito 24 h: +25% de dano contra mutantes.', 'Macarrão x1 + Carne de Mutante x2 + Legumes x1 + Água Limpa x2 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Bolo de Morango', 'Sobremesa: muita fome e energia, com bônus de coleta.', 'Farinha x2 + Morangos x3 + Leite/Leite Condensado x1 + Açúcar x2 + Ovo x1 + Fogo x1')),
        N(C(90, 1320, 'Peças Avançadas x20 + Panela x1 + Tecido x20 + Aço x50 + Motor Elétrico x1 + Cabos Elétricos x12 + Eletricidade x18 + Kit de Ferramentas'),
          R('Legumes em Conserva', 'Pote de legumes que dura anos: estoque da base.', 'Legumes x6 + Sal x2 + Açúcar x1 + Água Limpa x2 + Fogo x1'),
          R('Sopa de Cogumelos', 'Sopa leve: hidrata e alimenta.', 'Cogumelo x1 + Água Limpa x1 + Sal x1 + Fogo x1'),
          R('Charuto de Repolho', 'Efeito 24 h: +50% de ervas, cogumelos e frutas coletados.', 'Água Limpa x2 + Legumes x2 + Carne Picada x2 + Arroz x1 + Sal x1 + Temperos x1 + Fogo x1'),
          R('Rolo de Carne', 'Efeito 24 h: +100 de Vida máxima.', 'Carne Gordurosa x1 + Farinha x1 + Leite x1 + Ovos x2 + Sal x1 + Temperos x1 + Fogo x1')),
        N(C(95, 1440, 'Peças Avançadas x24 + Panela x1 + Aço x60 + Liga de Titânio x10 + Cabos Elétricos x15 + Eletricidade x20 + Kit de Ferramentas'),
          R('Licor de Maçã', 'Bebida doce, sem fogo: energia, reduz radiação e melhora o humor.', 'Água Limpa x1 + Maçãs x7 + Açúcar x3 + Álcool x1'),
          R('Shashlik', 'Espetinho de carne marinada. Efeito 24 h: contra-ataque com armas brancas.', 'Carne Picada x3 + Vinho x1 + Sal x1 + Fogo x1'),
          R('Bolinho de Arroz', 'Lanche leve: fome rápida.', 'Arroz x1 + Água Limpa x1 + Torradas x1 + Sal x1 + Fogo x1'),
          R('Blini', 'Panquecas. Efeito 24 h: +10% de dano acumulado a cada inimigo abatido na batalha.', 'Leite x1 + Farinha x1 + Ovo x1 + Açúcar x1 + Leite Condensado x1 + Fogo x1')),
        N(C(100, 1440, 'Peças Avançadas x30 + Panela x1 + Aço x80 + Liga de Titânio x25 + Cabos Elétricos x20 + Eletricidade x25 + Kit de Ferramentas'),
          R('Sushi', 'Peixe com arroz: bastante fome de forma prática.', 'Peixe Fresco x1 + Arroz x1 + Água Limpa x1 + Sal x1 + Fogo x1'),
          R('Bolo Napoleão', 'Efeito 24 h: +50% de componentes achados nas cidades.', 'Leite Condensado x1 + Mel x1 + Farinha x2 + Açúcar x2 + Ovos x2 + Leite x1 + Fogo x1'),
          R('Pizza', 'Efeito 24 h: +1 PA recuperado por turno em combate.', 'Carne Picada x2 + Farinha x2 + Legumes x2 + Água Limpa x2 + Queijo x1 + Sal x1 + Temperos x1 + Fogo x1'))
      ]
    },

    // ======================================================================== Laboratório de Química
    quimica: {
      nome: 'Laboratório de Química', inicial: 0,
      info: 'Reagentes, pólvora, ácidos, explosivos e remédios.',
      niveis: [
        N(C(5, 5, 'Lata x1 + Gravetos x3 + Trapos x5'),
          R('Carvão Vegetal', 'Insumo e combustível: base de filtros, pólvora e carvão ativado.', 'Lenha x1 + Fogo x1'),
          R('Carvão Ativado', 'Remédio básico e filtro: trata intoxicação leve, reduz um pouco a radiação, filtra álcool e máscaras.', 'Carvão x5 + Água Limpa x1 + Fogo x1'),
          R('Bandagem Estéril', 'Curativo: trata sangramento e cortes sem risco de infecção.', 'Trapos Limpos x2 + Água Limpa x1 + Fogo x1'),
          R('Purificação Química de Água', 'Água Limpa em lote (rende 5) para as receitas químicas.', 'Água Suja x5 + Carvão x2 + Fogo x1 + Panela')),
        N(C(15, 60, 'Panela x1 + Trapos x20 + Sucata de Metal x20 + Troncos x5 + Pregos x5 + Machado'),
          R('Cola de Osso', 'Adesivo: substitui Cola e Fita Isolante em muitas receitas da Bancada.', 'Ossos x3 + Água Limpa x2 + Fogo x1 + Panela'),
          R('Enxofre', 'Reagente mineral extraído e refinado: pólvora, fósforos e ácido sulfúrico.', 'Terra x4 + Carvão x2 + Água Limpa x1 + Fogo x1'),
          R('Salitre', 'Reagente e adubo: pólvora, ácido sulfúrico e a Estufa.', 'Terra x3 + Cinzas x3 + Água Limpa x1 + Fogo x1'),
          R('Fósforos', 'Palitos com cabeça de enxofre e salitre (rende 10).', 'Graveto x5 + Enxofre x1 + Salitre x1'),
          R('Pólvora', 'Insumo de guerra (rende 10): obrigatória para toda munição e granada.', 'Salitre x3 + Enxofre x2 + Carvão x2')),
        N(C(25, 300, 'Peças Básicas x5 + Corda x1 + Latas x3 + Chumbo x3000 + Tábuas x10 + Pregos x10 + Kit de Ferramentas'),
          R('Sabão', 'Limpeza: obrigatório no Curtume, para lavar trapos e melhorar a Cozinha.', 'Gordura x2 + Carvão/Cinzas x2 + Água Limpa x1 + Fogo x1'),
          R('Mistura de Curtimento', 'Solução química: transforma pele crua em couro curtido no Curtume.', 'Ácido Sulfúrico x1 + Sal x2 + Água Limpa x2'),
          R('Poção Desintoxicante', 'Remédio natural: reduz 25 de radiação e trata vermes.', 'Cogumelo x3 + Musgo/Ervas x2 + Água Limpa x1 + Fogo x1')),
        N(C(45, 480, 'Peças Complexas x8 + Vidro x10 + Cobre x20 + Tábuas x15 + Cabos Elétricos x6 + Eletricidade x10 + Kit de Ferramentas'),
          R('Ácido Sulfúrico', 'Reagente industrial: baterias, metais e explosivos; vale muito em troca.', 'Enxofre x20 + Salitre x10 + Água Limpa x1 + Fogo x1'),
          R('Pomada Curativa', 'Acelera a recuperação de vida e cura queimaduras e feridas (rende 3).', 'Linfa de Mutante x5 + Tanchagem x4 + Musgo x4 + Gordura x1 + Fogo x1'),
          R('Filtro Avançado', 'Filtro de carvão ativado: peça de máscaras e purificadores.', 'Carvão Ativado x3 + Tecido x2 + Peças Básicas x1'),
          R('Poção Energizante', 'Estimulante natural: +25 de sede e +75 de energia na hora.', 'Dente-de-Leão/Oxicoco x4 + Açúcar x2 + Água Limpa x1 + Fogo x1'),
          R('Álcool', 'Solvente e antisséptico (rende 250 ml), refinado da aguardente.', 'Aguardente x1 + Carvão Ativado x2 + Fogo x1')),
        N(C(60, 720, 'Peças Complexas x14 + Vidro x15 + Cobre x30 + Aço x20 + Ácido Sulfúrico x4 + Cabos Elétricos x10 + Eletricidade x15 + Kit de Ferramentas'),
          R('Álcool em Lote', 'Produção em quantidade (rende 1000 ml): desinfeta feridas graves, entra em remédios e licores.', 'Aguardente x3 + Carvão Ativado x5 + Água Limpa x2 + Fogo x2'),
          R('Analgésico Sintético', 'Suprime a dor de fraturas e ferimentos graves.', 'Álcool x100 + Ervas x4 + Carvão Ativado x2 + Cápsula Química x1'),
          R('Solução Eletrolítica', 'Recupera baterias de carro descarregadas com chumbo e ácido sulfúrico.', 'Ácido Sulfúrico x2 + Água Destilada x2 + Chumbo x100')),
        N(C(75, 1080, 'Peças Avançadas x16 + Vidro x20 + Cobre x40 + Aço x45 + Ácido Sulfúrico x8 + Cabos Elétricos x15 + Eletricidade x18 + Kit de Ferramentas'),
          R('Cápsulas Químicas / Espoletas', 'Invólucros para remédios e espoletas para munição pesada (rende 5).', 'Cobre/Latão x2 + Plástico x1 + Ácido Sulfúrico x1 + Pólvora x2'),
          R('Explosivo Plástico', 'Carga explosiva: foguetes, granadas avançadas e demolição.', 'Ácido Sulfúrico x2 + Salitre x10 + Gasolina/Sabão x2 + Pólvora x20')),
        N(C(90, 1440, 'Peças Avançadas x25 + Vidro x25 + Cobre x60 + Aço x70 + Liga de Titânio x15 + Ácido Sulfúrico x12 + Cabos Elétricos x20 + Eletricidade x20 + Kit de Ferramentas'),
          R('Antibióticos', 'Remédio vital: cura infecções graves, como sepse e disenteria.', 'Fungos Medicinais x2 + Álcool x100 + Água Limpa x2 + Açúcar x1'),
          R('Estimulante Sintético', 'Estimulante forte: +75 de energia, leve para carregar.', 'Linfa de Mutante x3 + Álcool x100 + Ervas Raras x2 + Cápsula Química x1'),
          R('Bálsamo Regenerador', '+150 de vida e trata vários ferimentos graves.', 'Sangue de Mutante x3 + Linfa de Mutante x3 + Álcool x150 + Ervas Raras x3 + Gordura x1'),
          R('Fármacos Avançados', 'Contra dor extrema, choque radioativo e muita radiação.', 'Sangue de Mutante x4 + Álcool x200 + Ervas Raras x3 + Ácido Sulfúrico x1 + Cápsula Química x2'))
      ]
    },

    // ======================================================================== Forno de Fundição
    fundicao: {
      nome: 'Forno de Fundição', inicial: 0,
      info: 'Derrete sucata, baterias, moedas e minério em metal. Trabalha com o Fole e gasta Carvão.',
      niveis: [
        N(C(10, 10, 'Sucata de Metal x50 + Tijolos x2'),
          R('Carvão', 'Combustível da forja.', 'Lenha x1 + Fogo x1'),
          R('Tijolo Refratário', 'Tijolo que aguenta fogo forte: fornos e fundição.', 'Tijolo x2 + Cimento/Cinzas x2 + Carvão x2'),
          R('Sucata Fundida', 'Reaproveita latas e restos de metal enferrujado em sucata limpa (rende 3).', 'Latas x6 + Carvão x1 + Fogo x1')),
        N(C(25, 300, 'Peças Básicas x5 + Sucata de Metal x50 + Tijolos x15 + Troncos x5 + Pregos x5', { requer: 'Fogueira nível 3' }),
          R('Chumbo', 'Metal macio de baterias quebradas e sucata de chumbo (rende 250 g): matéria-prima das balas.', 'Bateria Quebrada/Sucata de Chumbo x1 + Fogo x2')),
        N(C(40, 480, 'Peças Complexas x8 + Sucata de Metal x100 + Chapas de Metal x10 + Tijolos x30 + Tijolos Refratários x10 + Kit de Ferramentas', { requer: 'Fogueira nível 4' }),
          R('Ferro', 'Metal estrutural (rende 5): ferramentas, armaduras, pregos, canos e armas.', 'Sucata de Metal x10 + Carvão x5 + Fole')),
        N(C(55, 600, 'Peças Complexas x12 + Chapas de Metal x30 + Tijolos Refratários x30 + Tábuas x20 + Pregos x20 + Couro Curtido x20 + Eletricidade x10 + Kit de Ferramentas', { requer: 'Fogueira nível 5' }),
          R('Cobre', 'Metal condutor de moedas antigas e sucata de cobre: cabos, capacitores e munição.', 'Moedas Antigas/Sucata de Cobre x10 + Carvão x3 + Fole')),
        N(C(65, 720, 'Peças Complexas x12 + Chapas de Metal x30 + Tijolos Refratários x30 + Motor Elétrico x1 + Cabos Elétricos x5 + Parafusos x20 + Eletricidade x20 + Kit de Ferramentas', { requer: 'Gerador nível 5' }),
          R('Fios, Canos e Bigorna de Ferro', 'Peças de ferraria: oficinas avançadas, armas de cano longo e reparos pesados.', 'Ferro x8 + Carvão x4 + Fole + Kit de Ferramentas')),
        N(C(75, 900, 'Peças Avançadas x20 + Ferro x100 + Tijolos Refratários x100 + Motor Elétrico x1 + Cabos Elétricos x10 + Cobre x20 + Eletricidade x20 + Kit de Ferramentas', { requer: 'Gerador nível 6' }),
          R('Alumínio', 'Metal leve de sucata de máquinas e veículos (rende 2): bancadas, ligas e aeronaves.', 'Sucata de Alumínio x4 + Carvão x3 + Fole')),
        N(C(85, 1440, 'Peças Avançadas x20 + Aço x100 + Tijolos Refratários x100 + Cabos Elétricos x20 + Cobre x100 + Couro Grosso x10 + Eletricidade x20 + Kit de Ferramentas', { requer: 'Gerador nível 7' }),
          R('Aço', 'Liga nobre: ferramentas e armadura de aço, caminhões e armas de fim de jogo.', 'Ferro x5 + Alumínio x1 + Chumbo x20 + Carvão x5 + Fole')),
        N(C(100, 1440, 'Peças Avançadas x60 + Liga de Titânio x100 + Tijolos Refratários x100 + Cabos Elétricos x20 + Cobre x100 + Couro de Qualidade x10 + Eletricidade x20 + Kit de Ferramentas', { requer: 'Gerador nível 9' }),
          R('Liga de Titânio', 'Metal de fim de jogo: as melhores armaduras e equipamentos.', 'Minério de Titânio x10 + Carvão x10 + Ácido Sulfúrico x1 + Eletricidade x2'))
      ]
    },

    // ======================================================================== Curtume
    curtume: {
      nome: 'Curtume', inicial: 0,
      info: 'Limpa, ferve e curte as peles dos animais caçados, virando couro para roupas, mochilas e armaduras.',
      niveis: [
        N(C(15, 60, 'Troncos x6 + Pregos x10 + Cordas x3 + Panela x1 + Machado'),
          R('Pele Crua Limpa / Tiras de Couro', 'Couro básico: reparos simples, amarras e cabos de armas brancas.', 'Pele Crua x1 + Água Limpa x1 + Faca')),
        N(C(30, 300, 'Peças Básicas x8 + Tábuas x12 + Pregos x20 + Sabão x3 + Chapas de Metal x6 + Kit de Ferramentas'),
          R('Couro Fervido', 'Couro endurecido: melhora a tenda e faz roupas e equipamentos de meio de jogo.', 'Pele Crua Limpa x1 + Sabão x1 + Gordura x1 + Urtiga x1 + Água Limpa x1 + Fogo x1')),
        N(C(55, 600, 'Peças Complexas x10 + Tábuas x20 + Chapas de Metal x15 + Sabão x6 + Cobre x15 + Eletricidade x10 + Kit de Ferramentas'),
          R('Couro Curtido', 'Couro flexível e muito durável: mochila de expedição, armadura de couro e veículos.', 'Pele Crua Limpa x1 + Mistura de Curtimento x1 + Sabão x1 + Água Limpa x3 + Fogo x1')),
        N(C(80, 1200, 'Peças Avançadas x18 + Aço x40 + Tábuas x20 + Sabão x10 + Cabos Elétricos x10 + Eletricidade x15 + Kit de Ferramentas'),
          R('Couro Grosso', 'Couro pesado de elite: as melhores armaduras e máscaras.', 'Pele Grossa x1 + Mistura de Curtimento x2 + Sabão x2 + Água Limpa x3'),
          R('Quitina Tratada', 'Placas de quitina curtidas: Armadura de Quitina.', 'Quitina x5 + Mistura de Curtimento x1 + Água Limpa x2'))
      ]
    },

    // ======================================================================== Alambique
    alambique: {
      nome: 'Alambique e Barris', inicial: 0,
      info: 'Fermenta e destila bebidas que reduzem radiação, viram Álcool no Laboratório de Química e valem muito em troca.',
      niveis: [
        N(C(25, 240, 'Panela x1 + Latas x5 + Canos de Ferro x3 + Cobre x10 + Peças de Borracha x3 + Kit de Ferramentas'),
          R('Água Destilada e Mosto', 'Base da destilação: purifica líquidos e fermenta batata e açúcar.', 'Água Limpa x2 + Batatas x2 + Açúcar x1 + Fogo x1')),
        N(C(50, 480, 'Peças Complexas x8 + Cobre x25 + Canos de Ferro x5 + Barril x1 + Peças de Borracha x5 + Kit de Ferramentas'),
          R('Aguardente', 'Destilado forte: reduz 25 de radiação, mas beber direto tira um pouco de vida. Melhor uso: Álcool, Molotov ou troca.', 'Água Limpa x2 + Mosto x2 + Carvão Ativado x3 + Fogo x5'),
          R('Vinho Caseiro', 'Fermentado de frutas (rende 10): reduz radiação com segurança; ingrediente do Shashlik.', 'Água Limpa x20 + Maçãs x15 + Açúcar x10 + Fermento x5 + Barril x1')),
        N(C(70, 900, 'Peças Complexas x15 + Cobre x40 + Aço x25 + Barril x2 + Cabos Elétricos x8 + Eletricidade x10 + Kit de Ferramentas'),
          R('Uísque', 'Destilado de milho em barril (rende 8): remove muita radiação e melhora com o tempo guardado.', 'Água Limpa x15 + Milho x15 + Mosto x4 + Carvão Ativado x10 + Barril x1')),
        N(C(90, 1440, 'Peças Avançadas x20 + Cobre x60 + Aço x50 + Barril x3 + Cabos Elétricos x12 + Eletricidade x18 + Kit de Ferramentas'),
          R('Aqua Vitae', 'Destilado raro (rende 5): alto valor e forte recuperação.', 'Ervas Raras x4 + Álcool x500 + Mel/Frutas x4 + Barril x1'))
      ]
    },

    // ======================================================================== Fogueira
    fogueira: {
      nome: 'Fogueira', inicial: 1,
      info: 'Coração do acampamento: gera o Fogo usado na Cozinha, na Química e no Curtume. Cada nível dá mais espaços de fogo ao mesmo tempo (até 10 no nível 8).',
      niveis: [
        N(null,
          R('Fogo', 'Recurso do acampamento. Rende: Graveto 1, Tronco 4, Lenha 5, Carvão 10.', 'Graveto/Tronco/Lenha/Carvão x1'),
          R('Água Limpa', 'Água potável: ferve a água suja. Mata a sede sem doença nem radiação.', 'Água Suja x1 + Lata/Panela + Fogo x1'),
          R('Tijolo', 'Barro cozido no fogo: base de fornos e construções.', 'Terra x3 + Água Limpa x1 + Fogo x1'),
          R('Trapos Limpos', 'Trapos fervidos: bandagens e tecido.', 'Trapos x2 + Água Limpa x1 + Fogo x1'),
          R('Carne Assada / Peixe Assado', 'Comida rápida de emergência, direto na brasa.', 'Carne Crua/Peixe x1 + Fogo x1'),
          R('Cinzas e Carvão', 'Sobras da queima: sabão, filtros e pólvora.', 'Lenha x2 + Fogo x1')),
        N(C(15, 60, 'Lenha x10 + Tijolos x10 + Fósforos x10')),
        N(C(25, 180, 'Lenha x20 + Tijolos x25 + Sucata de Metal x30 + Pá')),
        N(C(40, 360, 'Tijolos x40 + Tijolos Refratários x10 + Chapas de Metal x10 + Carvão x15 + Kit de Ferramentas')),
        N(C(55, 540, 'Tijolos Refratários x25 + Chapas de Metal x20 + Ferro x25 + Carvão x25 + Kit de Ferramentas')),
        N(C(70, 720, 'Tijolos Refratários x45 + Ferro x50 + Aço x15 + Carvão x40 + Kit de Ferramentas')),
        N(C(85, 1080, 'Tijolos Refratários x70 + Aço x40 + Cobre x20 + Carvão x60 + Kit de Ferramentas')),
        N(C(95, 1440, 'Tijolos Refratários x100 + Aço x70 + Liga de Titânio x15 + Carvão x80 + Kit de Ferramentas'))
      ]
    },

    // ======================================================================== Gerador
    gerador: {
      nome: 'Gerador', inicial: 0,
      info: 'Produz Eletricidade. Níveis 1 a 6, a gasolina: 3 espaços no nível 1 e +1 por nível (8 no nível 6); cada espaço gasta 5.000 de Gasolina e gera 5 de Eletricidade. Do nível 7 em diante também a diesel: 9 espaços no 7, até 12 no 10; cada espaço gasta 10.000 de Diesel e gera 10 de Eletricidade.',
      niveis: [
        N(C(35, 480, 'Peças Básicas x9 + Motor de Motosserra x1 + Motor Elétrico x1 + Cabos Elétricos x5 + Óleo de Máquina x1000 + Fita Isolante x10 + Tecido x5 + Kit de Ferramentas'),
          R('Eletricidade (gasolina)', 'Cada espaço gasta 5.000 de Gasolina e gera 5 de Eletricidade.', 'Gasolina x5000')),
        N(C(50, 600, 'Peças Complexas x10 + Lona x13 + Bateria de Carro x1 + Cabos Elétricos x10 + Cobre x20 + Óleo de Máquina x3000 + Kit de Ferramentas', { obs: 'A lista dá este custo para a faixa intermediária (níveis 2 e 3).' })),
        N(C(50, 600, 'Peças Complexas x10 + Lona x13 + Bateria de Carro x1 + Cabos Elétricos x10 + Cobre x20 + Óleo de Máquina x3000 + Kit de Ferramentas', { obs: 'A lista dá este custo para a faixa intermediária (níveis 2 e 3).' })),
        N(C(60, 720, 'Peças Complexas x12 + Lona x15 + Baterias de Carro x2 + Cabos Elétricos x10 + Cobre x40 + Motor a Gasolina x1 + Motor Elétrico x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para o gerador a gasolina reforçado (níveis 4 a 6).' })),
        N(C(60, 720, 'Peças Complexas x12 + Lona x15 + Baterias de Carro x2 + Cabos Elétricos x10 + Cobre x40 + Motor a Gasolina x1 + Motor Elétrico x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para o gerador a gasolina reforçado (níveis 4 a 6).' })),
        N(C(60, 720, 'Peças Complexas x12 + Lona x15 + Baterias de Carro x2 + Cabos Elétricos x10 + Cobre x40 + Motor a Gasolina x1 + Motor Elétrico x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para o gerador a gasolina reforçado (níveis 4 a 6).' })),
        N(C(75, 900, 'Peças Avançadas x15 + Lona x14 + Baterias de Carro x4 + Cabos Elétricos x10 + Aço x50 + Motor a Diesel x1 + Motor Elétrico Grande x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para os níveis a diesel (7 a 9).' }),
          R('Eletricidade (diesel)', 'Cada espaço gasta 10.000 de Diesel e gera 10 de Eletricidade.', 'Diesel x10000')),
        N(C(75, 900, 'Peças Avançadas x15 + Lona x14 + Baterias de Carro x4 + Cabos Elétricos x10 + Aço x50 + Motor a Diesel x1 + Motor Elétrico Grande x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para os níveis a diesel (7 a 9).' })),
        N(C(75, 900, 'Peças Avançadas x15 + Lona x14 + Baterias de Carro x4 + Cabos Elétricos x10 + Aço x50 + Motor a Diesel x1 + Motor Elétrico Grande x1 + Kit de Ferramentas', { obs: 'A lista dá este custo para os níveis a diesel (7 a 9).' })),
        N(C(95, 1440, 'Peças Avançadas x30 + Lona x24 + Baterias de Carro x6 + Cabos Elétricos x10 + Liga de Titânio x50 + Motor a Diesel x1 + Motor Elétrico Grande x1 + Kit de Ferramentas'))
      ]
    },

    // ======================================================================== Local de Descanso
    descanso: {
      nome: 'Local de Descanso', inicial: 1,
      info: 'Onde o personagem dorme. Cada nível aumenta o teto de energia e a cura por hora dormida. Dormir mais de 8 h seguidas dá um efeito de 10 h, mais forte nos níveis altos: ' +
            '(I) +10% velocidade de veículo, +10% velocidade de busca, +10 kg a pé, +3 km/h andando, +5% de esquiva; ' +
            '(II) +20% velocidade de veículo, +20% velocidade de busca, +20 kg a pé, +3 km/h andando, +5% de esquiva, -5% de dano recebido; ' +
            '(III) +30% velocidade de veículo, +30% velocidade de busca, +30 kg a pé, +3 km/h andando, +5% de esquiva, -5% de dano recebido, +1 PA no início das batalhas.',
      niveis: [
        N(null, R('Dormir', 'Recupera energia e vida por hora dormida.', '')),
        N(C(5, 10, 'Gravetos x4 + Trapos x3')),
        N(C(10, 60, 'Gravetos x20 + Tecido x10 + Faca + Machado')),
        N(C(20, 480, 'Troncos x10 + Couro Fervido x10 + Tecido x10 + Linha x50 + Faca + Machado')),
        N(C(40, 480, 'Lona x9 + Couro Fervido x20 + Tecido x30 + Linha x100 + Alumínio x10 + Faca + Machado')),
        N(C(60, 600, 'Lona x15 + Couro Curtido x20 + Tecido x40 + Linha x100 + Alumínio x20 + Cobre x20 + Machado')),
        N(C(80, 900, 'Lona x15 + Couro Curtido x20 + Couro Grosso x20 + Tecido x40 + Linha x100 + Aço x100 + Peças de Borracha x5 + Peças Automotivas x20 + Pneus x2 + Machado')),
        N(C(100, 1200, 'Lona x25 + Liga de Titânio x50 + Aço x100 + Peças de Borracha x15 + Couro de Qualidade x20 + Peças Automotivas x20 + Tapete x1 + Machado'))
      ]
    },

    // ======================================================================== Mesa de Leitura e Arrombamento
    leitura: {
      nome: 'Mesa de Leitura e Arrombamento', inicial: 1,
      info: 'Abre cofres trancados e transforma livros e revistas em experiência.',
      niveis: [
        N(null,
          R('Arrombar Cofre', 'Cofres pequenos, médios e grandes achados em bancos, delegacias e bases militares: armas raras, munição, remédios e eletrônicos.', ''),
          R('Ler Livros e Revistas', 'Livros achados em escolas e bibliotecas: ganha experiência para subir o nível do personagem.', ''))
      ]
    },

    // ======================================================================== À mão (sem estação)
    // Sempre disponível, a pé ou em qualquer veículo. A Jangada só é montada na margem (perto da água).
    mao: {
      nome: 'À mão', inicial: 1,
      info: 'O que se faz sem estação: ferramentas de sílex, tocha, lenha, corda, bicicleta e jangada (só na margem).',
      niveis: [
        N(null,
          R('Tocha', 'Iluminação e arma inicial: aumenta a chance de achar itens no escuro e causa dano de fogo.', 'Lenha/Graveto x1 + Trapos x1 + Fogo x1'),
          R('Lança de Sílex', 'Arma branca (alcance 2): ataque seguro no início, com pouco PA.', 'Graveto/Tronco x1 + Sílex/Pedra x1 + Trapos/Corda/Tiras de Couro x1'),
          R('Clava de Madeira', 'Arma contundente: dano básico sem gastar recursos raros.', 'Lenha/Tronco x1'),
          R('Lenha', 'Combustível (gera 5 de Fogo): base para a fogueira e para armas.', 'Tronco x1 + Machado'),
          R('Machado de Sílex', 'Ferramenta de corte: derruba árvores e desmonta móveis.', 'Graveto x2 + Sílex x2 + Trapos/Fita/Tiras de Couro x1'),
          R('Faca de Sílex', 'Ferramenta de esfolar: carneia animais e corta trapos.', 'Graveto x1 + Sílex x1 + Trapos/Tiras de Couro x1'),
          R('Bicicleta', 'Veículo sem combustível: mais velocidade e carga no início.', 'Peças de Bicicleta x1 + Fita Isolante x2 + Ferramentas'),
          R('Corda', 'Material de amarração: jangadas, tendas, armadilhas e equipamentos.', 'Trapos/Fibras x6 + Faca'),
          R('Bicicleta com Carrinho', 'Transporte de carga: dobra a carga da bicicleta.', 'Bicicleta x1 + Carrinho de Construção x1 + Fita Isolante/Cola x4 + Kit de Ferramentas'),
          R('Jangada', 'Barco sem combustível: navega pelos rios levando muito peso.', 'Troncos x10 + Cordas x6 + Machado'))
      ]
    },

    // ======================================================================== Estufa
    estufa: {
      nome: 'Estufa', inicial: 0,
      info: 'Planta alimentos em grande quantidade.',
      niveis: [
        N(C(null, null, '', { requer: 'Receita "Estufa" da Bancada de Trabalho (nível 5)' }),
          R('Batata', 'Colheita agrícola (rende 16): purê, panquecas, sopas e aguardente.', 'Batata x2 + Água Limpa x6 + Salitre x2 + Pá'),
          R('Trigo', 'Colheita de grãos (rende 14): moído na Cozinha vira Farinha.', 'Trigo x2 + Água Limpa x6 + Salitre x2 + Pá'),
          R('Milho', 'Colheita de grãos (rende 14): ingrediente principal do uísque.', 'Milho x2 + Água Limpa x6 + Salitre x2 + Pá'),
          R('Maçã e Morango', 'Colheita de frutas (rende 12): geleias, kompot, bolos, licor e vinho.', 'Fruta x2 + Água Limpa x6 + Salitre x2 + Pá'),
          R('Legumes / Repolho', 'Colheita de hortaliças (rende 12): shchi, charuto de repolho, pizza e conservas.', 'Legumes x2 + Água Limpa x6 + Salitre x2 + Pá'),
          R('Tabaco', 'Colheita comercial (rende 12): cigarros ou troca.', 'Tabaco x2 + Água Limpa x5 + Salitre x2 + Pá'))
      ]
    }
  };
})();
