// Catálogo de itens: tudo o que aparece nas receitas e custos das estações (dados/bancadas.js)
// e na desmontagem de veículos (dados/veiculos.js). Só nome, por enquanto sem desenho.
//
//   ITENS[id]            -> { nome, cat, peso, un, grupo? }
//                           peso = kg por unidade; un = 'un' | 'ml' | 'g'
//                           grupo = tipo de ferramenta/fruta que a receita aceita pelo nome genérico
//   CATEGORIAS_ITENS     -> nome de cada categoria
//   ITENS_APELIDOS       -> nome escrito nas receitas (plural, variação) -> id
//   ITENS_GRUPOS         -> nome genérico na receita ('Machado', 'Kit de Ferramentas'...) -> ids aceitos
//   NAO_ITENS            -> nomes das receitas que não são item (recurso, estação, ação, veículo)
//   RECEITA_PRODUZ       -> receitas que produzem mais de um item, ou um item de outro nome
//
// Unidades: líquidos de motor e Álcool em ml; Chumbo em gramas; o resto em unidades.
(function () {
  'use strict';

  const CATEGORIAS_ITENS = {
    material: 'Material', peca: 'Peça', combustivel: 'Combustível', quimico: 'Químico',
    ferramenta: 'Ferramenta', iluminacao: 'Iluminação', arma: 'Arma', explosivo: 'Explosivo', municao: 'Munição',
    roupa: 'Roupa e Armadura', mascara: 'Máscara de Gás', mochila: 'Mochila', remedio: 'Remédio',
    ingrediente: 'Ingrediente', comida: 'Comida', bebida: 'Bebida', leitura: 'Leitura', cofre: 'Cofre'
  };

  // [id, nome, categoria, peso kg por unidade, unidade, grupo]
  const LISTA = [
    // ---------------------------------------------------------------- material: madeira, pedra, barro
    ['graveto', 'Graveto', 'material', 0.1],
    ['graveto_longo', 'Graveto Longo', 'material', 0.2],
    ['tronco', 'Tronco', 'material', 2],
    ['lenha', 'Lenha', 'material', 0.5],
    ['tabua', 'Tábua', 'material', 0.5],
    ['silex', 'Sílex', 'material', 0.1],
    ['pedra', 'Pedra', 'material', 0.2],
    ['terra', 'Terra', 'material', 0.2],
    ['tijolo', 'Tijolo', 'material', 0.5],
    ['tijolo_refratario', 'Tijolo Refratário', 'material', 0.7],
    ['cimento', 'Cimento', 'material', 5],
    ['carvao', 'Carvão', 'material', 0.1],
    ['cinzas', 'Cinzas', 'material', 0.2],
    ['fosforos', 'Fósforos', 'material', 0.02],
    ['papel', 'Papel', 'material', 0.01],
    // ---------------------------------------------------------------- material: pano e linha
    ['trapos', 'Trapos', 'material', 0.1],
    ['trapos_limpos', 'Trapos Limpos', 'material', 0.1],
    ['tecido', 'Tecido', 'material', 0.1],
    ['linha', 'Linha', 'material', 0.01],
    ['fibras', 'Fibras', 'material', 0.05],
    ['corda', 'Corda', 'material', 0.2],
    ['lona', 'Lona', 'material', 0.5],
    ['elastico', 'Elástico', 'material', 0.02],
    ['roupa_militar', 'Roupa Militar', 'material', 0.5],
    ['tapete', 'Tapete', 'material', 1],
    // ---------------------------------------------------------------- material: animal
    ['pele_crua', 'Pele Crua', 'material', 0.5],
    ['pele_grossa', 'Pele Grossa', 'material', 1],
    ['pele_crua_limpa', 'Pele Crua Limpa', 'material', 0.5],
    ['tiras_couro', 'Tiras de Couro', 'material', 0.2],
    ['couro_fervido', 'Couro Fervido', 'material', 0.3],
    ['couro_curtido', 'Couro Curtido', 'material', 0.3],
    ['couro_grosso', 'Couro Grosso', 'material', 0.5],
    ['couro_qualidade', 'Couro de Qualidade', 'material', 0.3],
    ['ossos', 'Ossos', 'material', 0.1],
    ['quitina', 'Quitina', 'material', 0.1],
    ['quitina_tratada', 'Quitina Tratada', 'material', 0.1],
    ['gordura', 'Gordura', 'material', 0.25],
    ['linfa_mutante', 'Linfa de Mutante', 'material', 0.1],
    ['sangue_mutante', 'Sangue de Mutante', 'material', 0.1],
    // ---------------------------------------------------------------- material: metal
    ['sucata_metal', 'Sucata de Metal', 'material', 0.1],
    ['sucata_aluminio', 'Sucata de Alumínio', 'material', 0.1],
    ['sucata_chumbo', 'Sucata de Chumbo', 'material', 0.3],
    ['sucata_cobre', 'Sucata de Cobre', 'material', 0.1],
    ['moedas_antigas', 'Moedas Antigas', 'material', 0.01],
    ['minerio_titanio', 'Minério de Titânio', 'material', 0.3],
    ['chumbo', 'Chumbo', 'material', 0.001, 'g'],
    ['ferro', 'Ferro', 'material', 0.3],
    ['cobre', 'Cobre', 'material', 0.2],
    ['latao', 'Latão', 'material', 0.2],
    ['aluminio', 'Alumínio', 'material', 0.2],
    ['aco', 'Aço', 'material', 0.3],
    ['liga_titanio', 'Liga de Titânio', 'material', 0.3],
    ['chapa_metal', 'Chapa de Metal', 'material', 1],
    ['cano_ferro', 'Cano de Ferro', 'material', 0.5],
    ['arame', 'Arame', 'material', 0.1],
    ['prego', 'Prego', 'material', 0.005],
    ['parafuso', 'Parafuso', 'material', 0.01],
    ['mola', 'Mola', 'material', 0.05],
    ['lata', 'Lata', 'material', 0.05],
    ['garrafa', 'Garrafa', 'material', 0.1],
    ['barril', 'Barril', 'material', 15],
    ['vidro', 'Vidro', 'material', 0.2],
    ['plastico', 'Plástico', 'material', 0.2],
    ['polimero', 'Polímero', 'material', 0.2],
    ['lixa', 'Lixa', 'material', 0.02],
    ['fita_isolante', 'Fita Isolante', 'material', 0.05],
    ['cola', 'Cola', 'material', 0.1],
    ['cola_osso', 'Cola de Osso', 'material', 0.1],
    // ---------------------------------------------------------------- material: munição (componentes)
    ['espoleta', 'Espoleta', 'material', 0.002],
    ['capsula', 'Cápsula', 'material', 0.005],
    ['capsula_fuzil', 'Cápsula de Fuzil', 'material', 0.007],
    ['capsula_rifle', 'Cápsula de Rifle', 'material', 0.01],
    ['estojo_escopeta', 'Estojo de Escopeta', 'material', 0.01],
    ['capsula_quimica', 'Cápsula Química', 'material', 0.002],

    // ---------------------------------------------------------------- peças
    ['pecas_basicas', 'Peças Básicas', 'peca', 0.3],
    ['pecas_complexas', 'Peças Complexas', 'peca', 0.4],
    ['pecas_avancadas', 'Peças Avançadas', 'peca', 0.4],
    ['pecas_arma', 'Peças de Arma', 'peca', 0.2],
    ['pecas_bicicleta', 'Peças de Bicicleta', 'peca', 0.3],
    ['pecas_moto', 'Peças de Moto', 'peca', 0.5],
    ['pecas_automotivas', 'Peças Automotivas', 'peca', 0.8],
    ['pecas_aviacao', 'Peças de Aviação', 'peca', 0.8],
    ['pecas_borracha', 'Peças de Borracha', 'peca', 0.2],
    ['cabos_eletricos', 'Cabos Elétricos', 'peca', 0.1],
    ['vela_ignicao', 'Vela de Ignição', 'peca', 0.05],
    ['pneu', 'Pneu', 'peca', 9],
    ['pilha', 'Pilha', 'peca', 0.05],
    ['bateria_carro', 'Bateria de Carro', 'peca', 15],
    ['bateria_carro_quebrada', 'Bateria de Carro Quebrada', 'peca', 14],
    ['bateria_nuclear', 'Bateria Nuclear', 'peca', 20],
    ['capacitor', 'Capacitor de Alto Desempenho', 'peca', 0.5],
    ['motor_eletrico', 'Motor Elétrico', 'peca', 8],
    ['motor_eletrico_grande', 'Motor Elétrico Grande', 'peca', 30],
    ['motor_motosserra', 'Motor de Motosserra', 'peca', 4],
    ['motor_gasolina', 'Motor a Gasolina', 'peca', 90],
    ['motor_gasolina_quebrado', 'Motor a Gasolina Quebrado', 'peca', 90],
    ['motor_diesel', 'Motor a Diesel', 'peca', 250],
    ['motor_diesel_quebrado', 'Motor a Diesel Quebrado', 'peca', 250],
    ['turbina', 'Turbina', 'peca', 150],
    ['tanque_moto', 'Tanque de Moto', 'peca', 4],
    ['mangueira', 'Mangueira', 'peca', 0.2],
    ['filtro_avancado', 'Filtro Avançado', 'peca', 0.3],
    ['luneta', 'Luneta', 'peca', 0.5],
    ['carrinho_construcao', 'Carrinho de Construção', 'peca', 15],

    // ---------------------------------------------------------------- combustível (ml)
    ['gasolina', 'Gasolina', 'combustivel', 0.00075, 'ml'],
    ['diesel', 'Diesel', 'combustivel', 0.00085, 'ml'],
    ['oleo_maquina', 'Óleo de Máquina', 'combustivel', 0.0009, 'ml'],

    // ---------------------------------------------------------------- químico
    ['alcool', 'Álcool', 'quimico', 0.0008, 'ml'],
    ['enxofre', 'Enxofre', 'quimico', 0.1],
    ['salitre', 'Salitre', 'quimico', 0.1],
    ['polvora', 'Pólvora', 'quimico', 0.01],
    ['acido_sulfurico', 'Ácido Sulfúrico', 'quimico', 0.2],
    ['sabao', 'Sabão', 'quimico', 0.1],
    ['mistura_curtimento', 'Mistura de Curtimento', 'quimico', 0.2],
    ['solucao_eletrolitica', 'Solução Eletrolítica', 'quimico', 0.2],
    ['herbicida', 'Herbicida', 'quimico', 0.2],

    // ---------------------------------------------------------------- ferramenta (grupo = nome genérico que a receita pede)
    ['faca_silex', 'Faca de Sílex', 'ferramenta', 0.2, 'un', 'Faca'],
    ['faca_metal', 'Faca Caseira de Metal', 'ferramenta', 0.3, 'un', 'Faca'],
    ['faca_ferro', 'Faca de Ferro', 'ferramenta', 0.3, 'un', 'Faca'],
    ['faca_aco', 'Faca de Aço', 'ferramenta', 0.3, 'un', 'Faca'],
    ['machado_silex', 'Machado de Sílex', 'ferramenta', 0.8, 'un', 'Machado'],
    ['machado_metal', 'Machado Caseiro de Metal', 'ferramenta', 0.8, 'un', 'Machado'],
    ['machado_ferro', 'Machado de Ferro', 'ferramenta', 0.8, 'un', 'Machado'],
    ['machado_aco', 'Machado de Aço', 'ferramenta', 0.8, 'un', 'Machado'],
    ['pa_caseira', 'Pá Caseira', 'ferramenta', 0.8, 'un', 'Pá'],
    ['pa_sapador', 'Pá de Sapador', 'ferramenta', 0.8, 'un', 'Pá'],
    ['pa_ferro', 'Pá de Ferro', 'ferramenta', 0.8, 'un', 'Pá'],
    ['pa_aco', 'Pá de Aço', 'ferramenta', 0.8, 'un', 'Pá'],
    ['pe_cabra_ferro', 'Pé de Cabra de Ferro', 'ferramenta', 1, 'un', 'Pé de Cabra'],
    ['pe_cabra_aco', 'Pé de Cabra de Aço', 'ferramenta', 1, 'un', 'Pé de Cabra'],
    ['ferramentas_caseiras', 'Ferramentas Caseiras', 'ferramenta', 1.5, 'un', 'Kit de Ferramentas'],
    ['kit_ferro', 'Kit de Ferramentas de Ferro', 'ferramenta', 2, 'un', 'Kit de Ferramentas'],
    ['kit_aco', 'Kit de Ferramentas de Aço', 'ferramenta', 2, 'un', 'Kit de Ferramentas'],
    ['serra_metal', 'Serra de Metal', 'ferramenta', 0.5, 'un', 'Serra'],
    ['gazua', 'Gazua', 'ferramenta', 0.05],
    ['agulha', 'Agulha', 'ferramenta', 0.005],
    ['soldador', 'Soldador', 'ferramenta', 12],
    ['bigorna', 'Bigorna', 'ferramenta', 40],
    ['fole', 'Fole', 'ferramenta', 1.5],
    ['panela', 'Panela', 'ferramenta', 0.5],
    ['vara_pesca', 'Vara de Pesca Caseira', 'ferramenta', 0.5],
    ['filtro_agua', 'Filtro de Água', 'ferramenta', 0.4],

    // ---------------------------------------------------------------- iluminação
    ['tocha', 'Tocha', 'iluminacao', 0.6],
    ['vela_lata', 'Vela de Lata', 'iluminacao', 0.2],
    ['lanterna_dinamo', 'Lanterna a Dínamo', 'iluminacao', 0.3],
    ['lanterna_pilha', 'Lanterna a Pilha', 'iluminacao', 0.35],
    ['lanterna_bateria', 'Lanterna de Bateria Pesada', 'iluminacao', 1.2],
    ['refletor', 'Refletor', 'iluminacao', 1.5],
    ['holofote', 'Holofote', 'iluminacao', 2],

    // ---------------------------------------------------------------- arma
    ['lanca_silex', 'Lança de Sílex', 'arma', 1.5],
    ['clava_madeira', 'Clava de Madeira', 'arma', 1.2],
    ['clava_pregos', 'Clava com Pregos', 'arma', 1.4],
    ['lanca_metal', 'Lança Artesanal de Metal', 'arma', 2],
    ['lanca_ferro', 'Lança de Ferro', 'arma', 2.5],
    ['lanca_aco', 'Lança de Aço', 'arma', 2.4],
    ['sabre', 'Sabre (Shashka)', 'arma', 1.1],
    ['clava_choque', 'Clava de Choque', 'arma', 1.5],
    ['besta_simples', 'Besta Simples', 'arma', 2.5],
    ['besta_melhorada', 'Besta Melhorada', 'arma', 3],
    ['besta_pesada', 'Besta Pesada', 'arma', 4],
    ['garrucha', 'Garrucha', 'arma', 1],
    ['espingarda_chumbinho', 'Espingarda de Chumbinho', 'arma', 3],
    ['mosquete', 'Mosquete', 'arma', 4.5],
    ['pistola_caseira', 'Pistola Caseira Aprimorada', 'arma', 1],
    ['rifle_caseiro', 'Rifle Caseiro', 'arma', 3.5],
    ['escopeta_caseira', 'Escopeta Caseira', 'arma', 3.5],
    ['revolver_caseiro', 'Revólver Caseiro', 'arma', 1.1],
    ['submetralhadora_caseira', 'Submetralhadora Caseira', 'arma', 3],
    ['fuzil_assalto_caseiro', 'Fuzil de Assalto Caseiro', 'arma', 4],
    ['metralhadora_caseira', 'Metralhadora Caseira', 'arma', 9],
    ['lanca_chamas', 'Lança-Chamas', 'arma', 15],
    ['lanca_foguetes_caseiro', 'Lança-Foguetes Caseiro', 'arma', 8],
    ['perfurador', 'Perfurador de Armadura', 'arma', 12],
    ['pps43', 'Submetralhadora PPS-43', 'arma', 3.4],
    ['ppsh41', 'Submetralhadora PPSh-41', 'arma', 3.6],
    ['makarov', 'Pistola Makarov (PM)', 'arma', 0.73],
    ['izh18', 'Espingarda IZh-18', 'arma', 2.9],
    ['nagant', 'Revólver Nagant', 'arma', 0.8],
    ['aks74u', 'Fuzil AKS-74U', 'arma', 2.7],
    ['dp27', 'Metralhadora DP-27', 'arma', 9.1],
    ['berdan', 'Fuzil Berdan', 'arma', 4.2],
    ['tt33', 'Pistola TT-33', 'arma', 0.85],
    ['mt', 'Metralhadora MT', 'arma', 10],
    ['toz34', 'Escopeta TOZ-34', 'arma', 3.2],
    ['mosin', 'Fuzil Mosin-Nagant', 'arma', 4],
    ['mosin_quebrado', 'Mosin Quebrado', 'arma', 4],
    ['pb', 'Pistola com Silenciador (PB)', 'arma', 0.97],
    ['ak74', 'Fuzil AK-74', 'arma', 3.3],
    ['toz87', 'Escopeta TOZ-87', 'arma', 3.2],
    ['mosin_sniper', 'Mosin de Sniper', 'arma', 4.5],
    ['aps', 'Pistola APS', 'arma', 1.2],
    ['akms', 'Fuzil AKMS', 'arma', 3.1],
    ['rp46', 'Metralhadora RP-46', 'arma', 13],
    ['mts255', 'Escopeta MTs-255', 'arma', 3.6],
    ['svt40', 'Fuzil SVT-40', 'arma', 3.9],
    ['akm', 'Fuzil AKM', 'arma', 3.1],
    ['rpk74', 'Metralhadora RPK-74', 'arma', 4.7],
    ['saiga12', 'Escopeta Saiga-12', 'arma', 3.6],
    ['svd', 'Fuzil Sniper SVD (Dragunov)', 'arma', 4.3],
    ['rpg7', 'Lança-Foguetes RPG-7', 'arma', 6.3],
    ['skorpion', 'Pistola Skorpion', 'arma', 1.3],
    ['an94', 'Fuzil AN-94', 'arma', 3.9],
    ['pkm', 'Metralhadora PKM', 'arma', 7.5],
    ['pepperbox', 'Pistola Pepperbox', 'arma', 1],
    ['ots33', 'Pistola OTs-33', 'arma', 1.15],

    // ---------------------------------------------------------------- explosivo
    ['molotov', 'Coquetel Molotov', 'explosivo', 0.6],
    ['granada_polvora', 'Granada de Pólvora', 'explosivo', 0.5],
    ['explosivo_plastico', 'Explosivo Plástico', 'explosivo', 0.5],

    // ---------------------------------------------------------------- munição
    ['virote', 'Virote de Besta', 'municao', 0.05],
    ['cartucho_caseiro', 'Cartucho Caseiro', 'municao', 0.04],
    ['municao_pistola', 'Munição de Pistola', 'municao', 0.01],
    ['municao_fuzil_assalto', 'Munição de Fuzil de Assalto', 'municao', 0.011],
    ['cartucho_escopeta', 'Cartucho de Escopeta', 'municao', 0.04],
    ['municao_rifle', 'Munição de Rifle', 'municao', 0.022],
    ['pg7', 'Munição PG-7', 'municao', 2.6],

    // ---------------------------------------------------------------- roupa e armadura
    ['roupas_caseiras', 'Roupas Caseiras', 'roupa', 1.5],
    ['colete_caseiro', 'Colete à Prova de Balas Caseiro', 'roupa', 6],
    ['uniforme_reforcado', 'Uniforme Reforçado', 'roupa', 3],
    ['armadura_estrada', 'Armadura de Estrada', 'roupa', 9],
    ['uniforme_blindado', 'Uniforme Blindado', 'roupa', 6],
    ['armadura_couro', 'Armadura de Couro', 'roupa', 7],
    ['armadura_quitina', 'Armadura de Quitina', 'roupa', 9],
    ['armadura_ferro', 'Armadura de Ferro', 'roupa', 14],
    ['armadura_aco', 'Armadura de Aço', 'roupa', 16],
    ['armadura_titanio', 'Armadura de Liga de Titânio', 'roupa', 11],
    ['traje_protecao', 'Traje de Proteção Ambiental', 'roupa', 12],

    // ---------------------------------------------------------------- máscara de gás
    ['respirador_caseiro', 'Respirador Caseiro', 'mascara', 0.2],
    ['gp4', 'Máscara de Gás GP-4', 'mascara', 0.9],
    ['mm1', 'Máscara de Gás MM-1', 'mascara', 0.9],
    ['gp5', 'Máscara de Gás GP-5', 'mascara', 0.9],
    ['gp7', 'Máscara de Gás GP-7', 'mascara', 0.95],
    ['pmg', 'Máscara de Gás PMG', 'mascara', 1],
    ['mascara_ferro', 'Máscara de Gás de Ferro', 'mascara', 1.8],
    ['mascara_confortavel', 'Máscara de Gás Confortável', 'mascara', 0.8],
    ['mascara_elite', 'Máscara de Gás de Elite', 'mascara', 0.9],

    // ---------------------------------------------------------------- mochila
    ['saco', 'Saco', 'mochila', 0.5],
    ['mochila_simples', 'Mochila Simples', 'mochila', 1.2],
    ['mochila_turista', 'Mochila de Turista', 'mochila', 2],
    ['mochila_expedicao', 'Mochila de Expedição', 'mochila', 3],

    // ---------------------------------------------------------------- remédio
    ['carvao_ativado', 'Carvão Ativado', 'remedio', 0.05],
    ['bandagem_esteril', 'Bandagem Estéril', 'remedio', 0.05],
    ['pomada_curativa', 'Pomada Curativa', 'remedio', 0.1],
    ['pocao_desintoxicante', 'Poção Desintoxicante', 'remedio', 0.3],
    ['pocao_energizante', 'Poção Energizante', 'remedio', 0.3],
    ['analgesico', 'Analgésico Sintético', 'remedio', 0.05],
    ['antibioticos', 'Antibióticos', 'remedio', 0.05],
    ['estimulante', 'Estimulante Sintético', 'remedio', 0.05],
    ['balsamo', 'Bálsamo Regenerador', 'remedio', 0.1],
    ['farmacos', 'Fármacos Avançados', 'remedio', 0.05],

    // ---------------------------------------------------------------- ingrediente (cru)
    ['carne_crua', 'Carne Crua', 'ingrediente', 0.5],
    ['carne_gordurosa', 'Carne Gordurosa', 'ingrediente', 0.5],
    ['carne_picada', 'Carne Picada', 'ingrediente', 0.25],
    ['carne_rato', 'Carne de Rato', 'ingrediente', 0.15],
    ['carne_cobra', 'Carne de Cobra', 'ingrediente', 0.2],
    ['carne_mutante', 'Carne de Mutante', 'ingrediente', 0.5],
    ['peixe_fresco', 'Peixe Fresco', 'ingrediente', 0.5],
    ['ovo', 'Ovo', 'ingrediente', 0.06],
    ['leite', 'Leite', 'ingrediente', 0.5],
    ['leite_condensado', 'Leite Condensado', 'ingrediente', 0.4],
    ['queijo', 'Queijo', 'ingrediente', 0.3],
    ['mel', 'Mel', 'ingrediente', 0.5],
    ['farinha', 'Farinha', 'ingrediente', 0.5],
    ['arroz', 'Arroz', 'ingrediente', 0.5],
    ['macarrao', 'Macarrão', 'ingrediente', 0.5],
    ['torradas', 'Torradas', 'ingrediente', 0.2],
    ['acucar', 'Açúcar', 'ingrediente', 0.25],
    ['sal', 'Sal', 'ingrediente', 0.1],
    ['temperos', 'Temperos', 'ingrediente', 0.05],
    ['fermento', 'Fermento', 'ingrediente', 0.05],
    ['batata', 'Batata', 'ingrediente', 0.2],
    ['trigo', 'Trigo', 'ingrediente', 0.5],
    ['milho', 'Milho', 'ingrediente', 0.3],
    ['maca', 'Maçã', 'ingrediente', 0.2, 'un', 'Fruta'],
    ['morango', 'Morango', 'ingrediente', 0.02, 'un', 'Fruta'],
    ['oxicoco', 'Oxicoco', 'ingrediente', 0.01, 'un', 'Fruta'],
    ['legumes', 'Legumes', 'ingrediente', 0.4],
    ['repolho', 'Repolho', 'ingrediente', 0.5],
    ['cogumelo', 'Cogumelo', 'ingrediente', 0.05],
    ['fungos_medicinais', 'Fungos Medicinais', 'ingrediente', 0.05],
    ['dente_leao', 'Dente-de-Leão', 'ingrediente', 0.02],
    ['tanchagem', 'Tanchagem', 'ingrediente', 0.02],
    ['urtiga', 'Urtiga', 'ingrediente', 0.03],
    ['musgo', 'Musgo', 'ingrediente', 0.03],
    ['ervas', 'Ervas', 'ingrediente', 0.03],
    ['ervas_raras', 'Ervas Raras', 'ingrediente', 0.03],
    ['tabaco', 'Tabaco', 'ingrediente', 0.05],
    ['mosto', 'Mosto', 'ingrediente', 0.5],

    // ---------------------------------------------------------------- comida
    ['carne_enlatada', 'Carne Enlatada', 'comida', 0.35],
    ['carne_assada', 'Carne Assada', 'comida', 0.4],
    ['peixe_assado', 'Peixe Assado', 'comida', 0.4],
    ['carne_salgada', 'Carne Salgada', 'comida', 0.4],
    ['peixe_salgado', 'Peixe Salgado', 'comida', 0.4],
    ['maca_caramelizada', 'Maçã Caramelizada', 'comida', 0.2],
    ['pao_chato', 'Pão Chato', 'comida', 0.3],
    ['macarrao_carne', 'Macarrão com Carne Moída', 'comida', 0.5],
    ['almondega_rato', 'Almôndega de Rato', 'comida', 0.3],
    ['macarrao_cogumelos', 'Macarrão com Cogumelos', 'comida', 0.5],
    ['petisco_cobra', 'Petisco de Cobra', 'comida', 0.3],
    ['banha', 'Banha', 'comida', 0.25],
    ['toucinho', 'Toucinho', 'comida', 0.25],
    ['linguica', 'Linguiça Caseira', 'comida', 0.4],
    ['bolinho_carne', 'Bolinho de Carne', 'comida', 0.4],
    ['pilaf', 'Pilaf', 'comida', 0.6],
    ['carne_ensopada', 'Carne Ensopada', 'comida', 0.5],
    ['ukha', 'Ukha (Sopa de Peixe)', 'comida', 0.6],
    ['pelmeni', 'Pelmeni', 'comida', 0.5],
    ['shawarma', 'Shawarma', 'comida', 0.5],
    ['torta', 'Torta', 'comida', 0.5],
    ['frango_kiev', 'Frango à Kiev', 'comida', 0.5],
    ['torta_peixe', 'Torta de Peixe', 'comida', 0.5],
    ['pao', 'Pão', 'comida', 0.5],
    ['geleia', 'Geleia', 'comida', 0.4],
    ['shchi', 'Shchi (Sopa de Repolho)', 'comida', 0.6],
    ['pure_batatas', 'Purê de Batatas', 'comida', 0.5],
    ['panquecas_batata', 'Panquecas de Batata', 'comida', 0.4],
    ['espaguete_mutante', 'Espaguete com Carne de Mutante', 'comida', 0.6],
    ['bolo_morango', 'Bolo de Morango', 'comida', 0.6],
    ['legumes_conserva', 'Legumes em Conserva', 'comida', 0.8],
    ['sopa_cogumelos', 'Sopa de Cogumelos', 'comida', 0.5],
    ['charuto_repolho', 'Charuto de Repolho', 'comida', 0.5],
    ['rolo_carne', 'Rolo de Carne', 'comida', 0.6],
    ['shashlik', 'Shashlik', 'comida', 0.5],
    ['bolinho_arroz', 'Bolinho de Arroz', 'comida', 0.3],
    ['blini', 'Blini', 'comida', 0.4],
    ['sushi', 'Sushi', 'comida', 0.4],
    ['bolo_napoleao', 'Bolo Napoleão', 'comida', 0.6],
    ['pizza', 'Pizza', 'comida', 0.7],

    // ---------------------------------------------------------------- bebida
    ['agua_suja', 'Água Suja', 'bebida', 0.3],
    ['agua_limpa', 'Água Limpa', 'bebida', 0.3],
    ['agua_destilada', 'Água Destilada', 'bebida', 0.3],
    ['cha_dente_leao', 'Chá de Dente-de-Leão', 'bebida', 0.2],
    ['kompot', 'Kompot', 'bebida', 0.3],
    ['kvass', 'Kvass', 'bebida', 0.3],
    ['licor_maca', 'Licor de Maçã', 'bebida', 0.3],
    ['aguardente', 'Aguardente', 'bebida', 0.3],
    ['vinho', 'Vinho Caseiro', 'bebida', 0.4],
    ['uisque', 'Uísque', 'bebida', 0.4],
    ['aqua_vitae', 'Aqua Vitae', 'bebida', 0.3],

    // ---------------------------------------------------------------- leitura e cofres (Mesa de Leitura e Arrombamento)
    ['livro', 'Livro', 'leitura', 0.2],
    ['revista', 'Revista', 'leitura', 0.2],
    ['cofre_pequeno', 'Cofre Pequeno', 'cofre', 15],
    ['cofre_medio', 'Cofre Médio', 'cofre', 40],
    ['cofre_grande', 'Cofre Grande', 'cofre', 90]
  ];

  const ITENS = {};
  for (const [id, nome, cat, peso, un, grupo] of LISTA) {
    ITENS[id] = { nome, cat, peso, un: un || 'un' };
    if (grupo) ITENS[id].grupo = grupo;
  }

  // Nome genérico na receita -> qualquer item do grupo serve.
  const ITENS_GRUPOS = {};
  for (const id in ITENS) if (ITENS[id].grupo) (ITENS_GRUPOS[ITENS[id].grupo] = ITENS_GRUPOS[ITENS[id].grupo] || []).push(id);
  ITENS_GRUPOS['Ferramentas'] = ITENS_GRUPOS['Kit de Ferramentas'];

  // Como o nome aparece escrito nas receitas -> id do item.
  const ITENS_APELIDOS = {
    'Tábuas': 'tabua', 'Troncos': 'tronco', 'Gravetos': 'graveto', 'Pregos': 'prego', 'Parafusos': 'parafuso',
    'Molas': 'mola', 'Latas': 'lata', 'Pneus': 'pneu', 'Batatas': 'batata', 'Maçãs': 'maca', 'Morangos': 'morango',
    'Ovos': 'ovo', 'Cordas': 'corda', 'Canos de Ferro': 'cano_ferro', 'Cano': 'cano_ferro',
    'Chapas de Metal': 'chapa_metal', 'Chapa': 'chapa_metal', 'Chapas': 'chapa_metal',
    'Baterias de Carro': 'bateria_carro', 'Bateria': 'bateria_carro', 'Bateria Quebrada': 'bateria_carro_quebrada',
    'Velas de Ignição': 'vela_ignicao', 'Tijolos': 'tijolo', 'Tijolos Refratários': 'tijolo_refratario',
    'Sucata': 'sucata_metal', 'Fita': 'fita_isolante', 'Borracha': 'pecas_borracha', 'Peixe': 'peixe_fresco',
    'Carne': 'carne_crua', 'Pele': 'pele_crua', 'Linfa': 'linfa_mutante', 'Capacitor': 'capacitor',
    'Ácido': 'acido_sulfurico', 'Cápsulas': 'capsula_quimica', 'Vinho': 'vinho', 'Carvão Vegetal': 'carvao',
    // pedaços de "A/B" em que o B só tem sentido com o começo do A
    'Picada': 'carne_picada', 'Grosso': 'couro_grosso', 'Aviação': 'pecas_aviacao',
    // nomes usados na desmontagem de veículos
    'Peças de Bicicleta': 'pecas_bicicleta', 'Vela de Ignição': 'vela_ignicao',
    'Pilhas': 'pilha', 'Gazuas': 'gazua'
  };
  ITENS_GRUPOS['Frutas'] = ITENS_GRUPOS['Fruta'];

  // Nomes das receitas e custos que não são item.
  const NAO_ITENS = {
    'Fogo': 'recurso', 'Eletricidade': 'recurso',
    'Gerador': 'estacao', 'Estufa': 'estacao',
    'Dormir': 'acao', 'Arrombar Cofre': 'acao', 'Ler Livros e Revistas': 'acao'
    // veículos montados e veículos quebrados/carcaças: dados/veiculos.js
  };

  // Receitas que produzem mais de um item, ou um item de outro nome.
  const RECEITA_PRODUZ = {
    'Ferramentas de Ferro': ['kit_ferro', 'machado_ferro', 'faca_ferro', 'pe_cabra_ferro', 'pa_ferro', 'prego', 'lata', 'cano_ferro'],
    'Ferramentas de Aço': ['machado_aco', 'faca_aco', 'pe_cabra_aco', 'pa_aco', 'kit_aco'],
    'Fios, Canos e Bigorna de Ferro': ['arame', 'cano_ferro', 'bigorna'],
    'Espingarda de Chumbinho / Mosquete': ['espingarda_chumbinho', 'mosquete'],
    'Escopeta Caseira / Revólver Caseiro': ['escopeta_caseira', 'revolver_caseiro'],
    'Pistola Pepperbox / OTs-33': ['pepperbox', 'ots33'],
    'Espoleta / Cápsula': ['espoleta', 'capsula'],
    'Cápsulas Químicas / Espoletas': ['capsula_quimica', 'espoleta'],
    'Banha / Toucinho': ['banha', 'toucinho'],
    'Carne Assada / Peixe Assado': ['carne_assada', 'peixe_assado'],
    'Cinzas e Carvão': ['cinzas', 'carvao'],
    'Pele Crua Limpa / Tiras de Couro': ['pele_crua_limpa', 'tiras_couro'],
    'Couro Grosso e Quitina Tratada': ['couro_grosso', 'quitina_tratada'],
    'Água Destilada e Mosto': ['agua_destilada', 'mosto'],
    'Maçã e Morango': ['maca', 'morango'],
    'Legumes / Repolho': ['legumes', 'repolho'],
    'Carvão Vegetal': ['carvao'],
    'Sucata Fundida': ['sucata_metal'],
    'Purificação Química de Água': ['agua_limpa'],
    'Álcool em Lote': ['alcool'],
    'Eletricidade (gasolina)': [], 'Eletricidade (diesel)': []   // recurso do acampamento
  };

  Object.assign(globalThis, { ITENS, CATEGORIAS_ITENS, ITENS_GRUPOS, ITENS_APELIDOS, NAO_ITENS, RECEITA_PRODUZ });
})();
