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
    ['graveto', 'Graveto', 'material', 0.065],
    ['graveto_longo', 'Graveto Longo', 'material', 0.13],
    ['tronco', 'Tronco', 'material', 1.3],
    ['lenha', 'Lenha', 'material', 0.325],
    ['tabua', 'Tábua', 'material', 0.325],
    ['silex', 'Sílex', 'material', 0.065],
    ['pedra', 'Pedra', 'material', 0.13],
    ['terra', 'Terra', 'material', 0.13],
    ['tijolo', 'Tijolo', 'material', 0.325],
    ['tijolo_refratario', 'Tijolo Refratário', 'material', 0.455],
    ['cimento', 'Cimento', 'material', 3.25],
    ['carvao', 'Carvão', 'material', 0.065],
    ['cinzas', 'Cinzas', 'material', 0.13],
    ['fosforos', 'Fósforos', 'material', 0.013],
    ['papel', 'Papel', 'material', 0.0065],
    // ---------------------------------------------------------------- material: pano e linha
    ['trapos', 'Trapos', 'material', 0.065],
    ['trapos_limpos', 'Trapos Limpos', 'material', 0.065],
    ['tecido', 'Tecido', 'material', 0.065],
    ['linha', 'Linha', 'material', 0.0065],
    ['fibras', 'Fibras', 'material', 0.0325],
    ['corda', 'Corda', 'material', 0.13],
    ['lona', 'Lona', 'material', 0.325],
    ['elastico', 'Elástico', 'material', 0.013],
    ['roupa_militar', 'Roupa Militar', 'material', 0.325],
    ['tapete', 'Tapete', 'material', 0.65],
    // ---------------------------------------------------------------- material: animal
    ['pele_crua', 'Pele Crua', 'material', 0.325],
    ['pele_grossa', 'Pele Grossa', 'material', 0.65],
    ['pele_crua_limpa', 'Pele Crua Limpa', 'material', 0.325],
    ['tiras_couro', 'Tiras de Couro', 'material', 0.13],
    ['couro_fervido', 'Couro Fervido', 'material', 0.195],
    ['couro_curtido', 'Couro Curtido', 'material', 0.195],
    ['couro_grosso', 'Couro Grosso', 'material', 0.325],
    ['couro_qualidade', 'Couro de Qualidade', 'material', 0.195],
    ['ossos', 'Ossos', 'material', 0.065],
    ['quitina', 'Quitina', 'material', 0.065],
    ['quitina_tratada', 'Quitina Tratada', 'material', 0.065],
    ['gordura', 'Gordura', 'material', 0.1625],
    ['linfa_mutante', 'Linfa de Mutante', 'material', 0.065],
    ['sangue_mutante', 'Sangue de Mutante', 'material', 0.065],
    // ---------------------------------------------------------------- material: metal
    ['sucata_metal', 'Sucata de Metal', 'material', 0.065],
    ['sucata_aluminio', 'Sucata de Alumínio', 'material', 0.065],
    ['sucata_chumbo', 'Sucata de Chumbo', 'material', 0.195],
    ['sucata_cobre', 'Sucata de Cobre', 'material', 0.065],
    ['moedas_antigas', 'Moedas Antigas', 'material', 0.0065],
    ['minerio_titanio', 'Minério de Titânio', 'material', 0.195],
    ['chumbo', 'Chumbo', 'material', 0.00065, 'g'],
    ['ferro', 'Ferro', 'material', 0.195],
    ['cobre', 'Cobre', 'material', 0.13],
    ['latao', 'Latão', 'material', 0.13],
    ['aluminio', 'Alumínio', 'material', 0.13],
    ['aco', 'Aço', 'material', 0.195],
    ['liga_titanio', 'Liga de Titânio', 'material', 0.195],
    ['chapa_metal', 'Chapa de Metal', 'material', 0.65],
    ['cano_ferro', 'Cano de Ferro', 'material', 0.325],
    ['arame', 'Arame', 'material', 0.065],
    ['prego', 'Prego', 'material', 0.00325],
    ['parafuso', 'Parafuso', 'material', 0.0065],
    ['mola', 'Mola', 'material', 0.0325],
    ['lata', 'Lata', 'material', 0.0325],
    ['garrafa', 'Garrafa', 'material', 0.065],
    ['barril', 'Barril', 'material', 9.75],
    ['vidro', 'Vidro', 'material', 0.13],
    ['plastico', 'Plástico', 'material', 0.13],
    ['polimero', 'Polímero', 'material', 0.13],
    ['lixa', 'Lixa', 'material', 0.013],
    ['fita_isolante', 'Fita Isolante', 'material', 0.0325],
    ['cola', 'Cola', 'material', 0.065],
    ['cola_osso', 'Cola de Osso', 'material', 0.065],
    // ---------------------------------------------------------------- material: munição (componentes)
    ['espoleta', 'Espoleta', 'material', 0.0013],
    ['capsula', 'Cápsula', 'material', 0.00325],
    ['capsula_fuzil', 'Cápsula de Fuzil', 'material', 0.00455],
    ['capsula_rifle', 'Cápsula de Rifle', 'material', 0.0065],
    ['estojo_escopeta', 'Estojo de Escopeta', 'material', 0.0065],
    ['capsula_quimica', 'Cápsula Química', 'material', 0.0013],

    // ---------------------------------------------------------------- peças
    ['pecas_basicas', 'Peças Básicas', 'peca', 0.195],
    ['pecas_complexas', 'Peças Complexas', 'peca', 0.26],
    ['pecas_avancadas', 'Peças Avançadas', 'peca', 0.26],
    ['pecas_arma', 'Peças de Arma', 'peca', 0.13],
    ['pecas_bicicleta', 'Peças de Bicicleta', 'peca', 0.195],
    ['pecas_moto', 'Peças de Moto', 'peca', 0.325],
    ['pecas_automotivas', 'Peças Automotivas', 'peca', 0.52],
    ['pecas_aviacao', 'Peças de Aviação', 'peca', 0.52],
    ['pecas_borracha', 'Peças de Borracha', 'peca', 0.13],
    ['cabos_eletricos', 'Cabos Elétricos', 'peca', 0.065],
    ['vela_ignicao', 'Vela de Ignição', 'peca', 0.0325],
    ['pneu', 'Pneu', 'peca', 5.85],
    ['pilha', 'Pilha', 'peca', 0.0325],
    ['bateria_carro', 'Bateria de Carro', 'peca', 9.75],
    ['bateria_carro_quebrada', 'Bateria de Carro Quebrada', 'peca', 9.1],
    ['bateria_nuclear', 'Bateria Nuclear', 'peca', 13],
    ['capacitor', 'Capacitor de Alto Desempenho', 'peca', 0.325],
    ['motor_eletrico', 'Motor Elétrico', 'peca', 5.2],
    ['motor_eletrico_grande', 'Motor Elétrico Grande', 'peca', 19.5],
    ['motor_motosserra', 'Motor de Motosserra', 'peca', 2.6],
    ['motor_gasolina', 'Motor a Gasolina', 'peca', 58.5],
    ['motor_gasolina_quebrado', 'Motor a Gasolina Quebrado', 'peca', 58.5],
    ['motor_diesel', 'Motor a Diesel', 'peca', 162.5],
    ['motor_diesel_quebrado', 'Motor a Diesel Quebrado', 'peca', 162.5],
    ['turbina', 'Turbina', 'peca', 97.5],
    ['tanque_moto', 'Tanque de Moto', 'peca', 2.6],
    ['mangueira', 'Mangueira', 'peca', 0.13],
    ['filtro_avancado', 'Filtro Avançado', 'peca', 0.195],
    ['luneta', 'Luneta', 'peca', 0.325],
    ['carrinho_construcao', 'Carrinho de Construção', 'peca', 9.75],

    // ---------------------------------------------------------------- combustível (ml)
    ['gasolina', 'Gasolina', 'combustivel', 0.0004875, 'ml'],
    ['diesel', 'Diesel', 'combustivel', 0.0005525, 'ml'],
    ['oleo_maquina', 'Óleo de Máquina', 'combustivel', 0.000585, 'ml'],

    // ---------------------------------------------------------------- químico
    ['alcool', 'Álcool', 'quimico', 0.00052, 'ml'],
    ['enxofre', 'Enxofre', 'quimico', 0.065],
    ['salitre', 'Salitre', 'quimico', 0.065],
    ['polvora', 'Pólvora', 'quimico', 0.0065],
    ['acido_sulfurico', 'Ácido Sulfúrico', 'quimico', 0.13],
    ['sabao', 'Sabão', 'quimico', 0.065],
    ['mistura_curtimento', 'Mistura de Curtimento', 'quimico', 0.13],
    ['solucao_eletrolitica', 'Solução Eletrolítica', 'quimico', 0.13],
    ['herbicida', 'Herbicida', 'quimico', 0.13],

    // ---------------------------------------------------------------- ferramenta (grupo = nome genérico que a receita pede)
    ['faca_silex', 'Faca de Sílex', 'ferramenta', 0.13, 'un', 'Faca'],
    ['faca_metal', 'Faca Caseira de Metal', 'ferramenta', 0.195, 'un', 'Faca'],
    ['faca_ferro', 'Faca de Ferro', 'ferramenta', 0.195, 'un', 'Faca'],
    ['faca_aco', 'Faca de Aço', 'ferramenta', 0.195, 'un', 'Faca'],
    ['machado_silex', 'Machado de Sílex', 'ferramenta', 0.52, 'un', 'Machado'],
    ['machado_metal', 'Machado Caseiro de Metal', 'ferramenta', 0.52, 'un', 'Machado'],
    ['machado_ferro', 'Machado de Ferro', 'ferramenta', 0.52, 'un', 'Machado'],
    ['machado_aco', 'Machado de Aço', 'ferramenta', 0.52, 'un', 'Machado'],
    ['pa_caseira', 'Pá Caseira', 'ferramenta', 0.52, 'un', 'Pá'],
    ['pa_sapador', 'Pá de Sapador', 'ferramenta', 0.52, 'un', 'Pá'],
    ['pa_ferro', 'Pá de Ferro', 'ferramenta', 0.52, 'un', 'Pá'],
    ['pa_aco', 'Pá de Aço', 'ferramenta', 0.52, 'un', 'Pá'],
    ['pe_cabra_ferro', 'Pé de Cabra de Ferro', 'ferramenta', 0.65, 'un', 'Pé de Cabra'],
    ['pe_cabra_aco', 'Pé de Cabra de Aço', 'ferramenta', 0.65, 'un', 'Pé de Cabra'],
    ['ferramentas_caseiras', 'Ferramentas Caseiras', 'ferramenta', 0.975, 'un', 'Kit de Ferramentas'],
    ['kit_ferro', 'Kit de Ferramentas de Ferro', 'ferramenta', 1.3, 'un', 'Kit de Ferramentas'],
    ['kit_aco', 'Kit de Ferramentas de Aço', 'ferramenta', 1.3, 'un', 'Kit de Ferramentas'],
    ['serra_metal', 'Serra de Metal', 'ferramenta', 0.325, 'un', 'Serra'],
    ['gazua', 'Gazua', 'ferramenta', 0.0325],
    ['agulha', 'Agulha', 'ferramenta', 0.00325],
    ['soldador', 'Soldador', 'ferramenta', 7.8],
    ['bigorna', 'Bigorna', 'ferramenta', 26],
    ['fole', 'Fole', 'ferramenta', 0.975],
    ['panela', 'Panela', 'ferramenta', 0.325],
    ['vara_pesca', 'Vara de Pesca Caseira', 'ferramenta', 0.325],
    ['filtro_agua', 'Filtro de Água', 'ferramenta', 0.26],

    // ---------------------------------------------------------------- iluminação
    ['tocha', 'Tocha', 'iluminacao', 0.39],
    ['vela_lata', 'Vela de Lata', 'iluminacao', 0.13],
    ['lanterna_dinamo', 'Lanterna a Dínamo', 'iluminacao', 0.195],
    ['lanterna_pilha', 'Lanterna a Pilha', 'iluminacao', 0.2275],
    ['lanterna_bateria', 'Lanterna de Bateria Pesada', 'iluminacao', 0.78],
    ['refletor', 'Refletor', 'iluminacao', 0.975],
    ['holofote', 'Holofote', 'iluminacao', 1.3],

    // ---------------------------------------------------------------- arma
    ['lanca_silex', 'Lança de Sílex', 'arma', 0.975],
    ['clava_madeira', 'Clava de Madeira', 'arma', 0.78],
    ['clava_pregos', 'Clava com Pregos', 'arma', 0.91],
    ['lanca_metal', 'Lança Artesanal de Metal', 'arma', 1.3],
    ['lanca_ferro', 'Lança de Ferro', 'arma', 1.625],
    ['lanca_aco', 'Lança de Aço', 'arma', 1.56],
    ['sabre', 'Sabre (Shashka)', 'arma', 0.715],
    ['clava_choque', 'Clava de Choque', 'arma', 0.975],
    ['besta_simples', 'Besta Simples', 'arma', 1.625],
    ['besta_melhorada', 'Besta Melhorada', 'arma', 1.95],
    ['besta_pesada', 'Besta Pesada', 'arma', 2.6],
    ['garrucha', 'Garrucha', 'arma', 0.65],
    ['espingarda_chumbinho', 'Espingarda de Chumbinho', 'arma', 1.95],
    ['mosquete', 'Mosquete', 'arma', 2.925],
    ['pistola_caseira', 'Pistola Caseira Aprimorada', 'arma', 0.65],
    ['rifle_caseiro', 'Rifle Caseiro', 'arma', 2.275],
    ['escopeta_caseira', 'Escopeta Caseira', 'arma', 2.275],
    ['revolver_caseiro', 'Revólver Caseiro', 'arma', 0.715],
    ['submetralhadora_caseira', 'Submetralhadora Caseira', 'arma', 1.95],
    ['fuzil_assalto_caseiro', 'Fuzil de Assalto Caseiro', 'arma', 2.6],
    ['metralhadora_caseira', 'Metralhadora Caseira', 'arma', 5.85],
    ['lanca_chamas', 'Lança-Chamas', 'arma', 9.75],
    ['lanca_foguetes_caseiro', 'Lança-Foguetes Caseiro', 'arma', 5.2],
    ['perfurador', 'Perfurador de Armadura', 'arma', 7.8],
    ['pps43', 'Submetralhadora PPS-43', 'arma', 2.21],
    ['ppsh41', 'Submetralhadora PPSh-41', 'arma', 2.34],
    ['makarov', 'Pistola Makarov (PM)', 'arma', 0.4745],
    ['izh18', 'Espingarda IZh-18', 'arma', 1.885],
    ['nagant', 'Revólver Nagant', 'arma', 0.52],
    ['aks74u', 'Fuzil AKS-74U', 'arma', 1.755],
    ['dp27', 'Metralhadora DP-27', 'arma', 5.915],
    ['berdan', 'Fuzil Berdan', 'arma', 2.73],
    ['tt33', 'Pistola TT-33', 'arma', 0.5525],
    ['mt', 'Metralhadora MT', 'arma', 6.5],
    ['toz34', 'Escopeta TOZ-34', 'arma', 2.08],
    ['mosin', 'Fuzil Mosin-Nagant', 'arma', 2.6],
    ['mosin_quebrado', 'Mosin Quebrado', 'arma', 2.6],
    ['pb', 'Pistola com Silenciador (PB)', 'arma', 0.6305],
    ['ak74', 'Fuzil AK-74', 'arma', 2.145],
    ['toz87', 'Escopeta TOZ-87', 'arma', 2.08],
    ['mosin_sniper', 'Mosin de Sniper', 'arma', 2.925],
    ['aps', 'Pistola APS', 'arma', 0.78],
    ['akms', 'Fuzil AKMS', 'arma', 2.015],
    ['rp46', 'Metralhadora RP-46', 'arma', 8.45],
    ['mts255', 'Escopeta MTs-255', 'arma', 2.34],
    ['svt40', 'Fuzil SVT-40', 'arma', 2.535],
    ['akm', 'Fuzil AKM', 'arma', 2.015],
    ['rpk74', 'Metralhadora RPK-74', 'arma', 3.055],
    ['saiga12', 'Escopeta Saiga-12', 'arma', 2.34],
    ['svd', 'Fuzil Sniper SVD (Dragunov)', 'arma', 2.795],
    ['rpg7', 'Lança-Foguetes RPG-7', 'arma', 4.095],
    ['skorpion', 'Pistola Skorpion', 'arma', 0.845],
    ['an94', 'Fuzil AN-94', 'arma', 2.535],
    ['pkm', 'Metralhadora PKM', 'arma', 4.875],
    ['pepperbox', 'Pistola Pepperbox', 'arma', 0.65],
    ['ots33', 'Pistola OTs-33', 'arma', 0.7475],

    // ---------------------------------------------------------------- explosivo
    ['molotov', 'Coquetel Molotov', 'explosivo', 0.39],
    ['granada_polvora', 'Granada de Pólvora', 'explosivo', 0.325],
    ['explosivo_plastico', 'Explosivo Plástico', 'explosivo', 0.325],

    // ---------------------------------------------------------------- munição
    ['virote', 'Virote de Besta', 'municao', 0.0325],
    ['cartucho_caseiro', 'Cartucho Caseiro', 'municao', 0.026],
    ['municao_pistola', 'Munição de Pistola', 'municao', 0.0065],
    ['municao_fuzil_assalto', 'Munição de Fuzil de Assalto', 'municao', 0.00715],
    ['cartucho_escopeta', 'Cartucho de Escopeta', 'municao', 0.026],
    ['municao_rifle', 'Munição de Rifle', 'municao', 0.0143],
    ['pg7', 'Munição PG-7', 'municao', 1.69],

    // ---------------------------------------------------------------- roupa e armadura
    ['roupas_caseiras', 'Roupas Caseiras', 'roupa', 0.975],
    ['colete_caseiro', 'Colete à Prova de Balas Caseiro', 'roupa', 3.9],
    ['uniforme_reforcado', 'Uniforme Reforçado', 'roupa', 1.95],
    ['armadura_estrada', 'Armadura de Estrada', 'roupa', 5.85],
    ['uniforme_blindado', 'Uniforme Blindado', 'roupa', 3.9],
    ['armadura_couro', 'Armadura de Couro', 'roupa', 4.55],
    ['armadura_quitina', 'Armadura de Quitina', 'roupa', 5.85],
    ['armadura_ferro', 'Armadura de Ferro', 'roupa', 9.1],
    ['armadura_aco', 'Armadura de Aço', 'roupa', 10.4],
    ['armadura_titanio', 'Armadura de Liga de Titânio', 'roupa', 7.15],
    ['traje_protecao', 'Traje de Proteção Ambiental', 'roupa', 7.8],

    // ---------------------------------------------------------------- máscara de gás
    ['respirador_caseiro', 'Respirador Caseiro', 'mascara', 0.13],
    ['gp4', 'Máscara de Gás GP-4', 'mascara', 0.585],
    ['mm1', 'Máscara de Gás MM-1', 'mascara', 0.585],
    ['gp5', 'Máscara de Gás GP-5', 'mascara', 0.585],
    ['gp7', 'Máscara de Gás GP-7', 'mascara', 0.6175],
    ['pmg', 'Máscara de Gás PMG', 'mascara', 0.65],
    ['mascara_ferro', 'Máscara de Gás de Ferro', 'mascara', 1.17],
    ['mascara_confortavel', 'Máscara de Gás Confortável', 'mascara', 0.52],
    ['mascara_elite', 'Máscara de Gás de Elite', 'mascara', 0.585],

    // ---------------------------------------------------------------- mochila
    ['saco', 'Saco', 'mochila', 0.325],
    ['mochila_simples', 'Mochila Simples', 'mochila', 0.78],
    ['mochila_turista', 'Mochila de Turista', 'mochila', 1.3],
    ['mochila_expedicao', 'Mochila de Expedição', 'mochila', 1.95],

    // ---------------------------------------------------------------- remédio
    ['carvao_ativado', 'Carvão Ativado', 'remedio', 0.0325],
    ['bandagem_esteril', 'Bandagem Estéril', 'remedio', 0.0325],
    ['pomada_curativa', 'Pomada Curativa', 'remedio', 0.065],
    ['pocao_desintoxicante', 'Poção Desintoxicante', 'remedio', 0.195],
    ['pocao_energizante', 'Poção Energizante', 'remedio', 0.195],
    ['analgesico', 'Analgésico Sintético', 'remedio', 0.0325],
    ['antibioticos', 'Antibióticos', 'remedio', 0.0325],
    ['estimulante', 'Estimulante Sintético', 'remedio', 0.0325],
    ['balsamo', 'Bálsamo Regenerador', 'remedio', 0.065],
    ['farmacos', 'Fármacos Avançados', 'remedio', 0.0325],

    // ---------------------------------------------------------------- ingrediente (cru)
    ['carne_crua', 'Carne Crua', 'ingrediente', 0.325],
    ['carne_gordurosa', 'Carne Gordurosa', 'ingrediente', 0.325],
    ['carne_picada', 'Carne Picada', 'ingrediente', 0.1625],
    ['carne_rato', 'Carne de Rato', 'ingrediente', 0.0975],
    ['carne_cobra', 'Carne de Cobra', 'ingrediente', 0.13],
    ['carne_mutante', 'Carne de Mutante', 'ingrediente', 0.325],
    ['peixe_fresco', 'Peixe Fresco', 'ingrediente', 0.325],
    ['ovo', 'Ovo', 'ingrediente', 0.039],
    ['leite', 'Leite', 'ingrediente', 0.325],
    ['leite_condensado', 'Leite Condensado', 'ingrediente', 0.26],
    ['queijo', 'Queijo', 'ingrediente', 0.195],
    ['mel', 'Mel', 'ingrediente', 0.325],
    ['farinha', 'Farinha', 'ingrediente', 0.325],
    ['arroz', 'Arroz', 'ingrediente', 0.325],
    ['macarrao', 'Macarrão', 'ingrediente', 0.325],
    ['torradas', 'Torradas', 'ingrediente', 0.13],
    ['acucar', 'Açúcar', 'ingrediente', 0.1625],
    ['sal', 'Sal', 'ingrediente', 0.065],
    ['temperos', 'Temperos', 'ingrediente', 0.0325],
    ['fermento', 'Fermento', 'ingrediente', 0.0325],
    ['batata', 'Batata', 'ingrediente', 0.13],
    ['trigo', 'Trigo', 'ingrediente', 0.325],
    ['milho', 'Milho', 'ingrediente', 0.195],
    ['maca', 'Maçã', 'ingrediente', 0.13, 'un', 'Fruta'],
    ['morango', 'Morango', 'ingrediente', 0.013, 'un', 'Fruta'],
    ['oxicoco', 'Oxicoco', 'ingrediente', 0.0065, 'un', 'Fruta'],
    ['legumes', 'Legumes', 'ingrediente', 0.26],
    ['repolho', 'Repolho', 'ingrediente', 0.325],
    ['cogumelo', 'Cogumelo', 'ingrediente', 0.0325],
    ['fungos_medicinais', 'Fungos Medicinais', 'ingrediente', 0.0325],
    ['dente_leao', 'Dente-de-Leão', 'ingrediente', 0.013],
    ['tanchagem', 'Tanchagem', 'ingrediente', 0.013],
    ['urtiga', 'Urtiga', 'ingrediente', 0.0195],
    ['musgo', 'Musgo', 'ingrediente', 0.0195],
    ['ervas', 'Ervas', 'ingrediente', 0.0195],
    ['ervas_raras', 'Ervas Raras', 'ingrediente', 0.0195],
    ['tabaco', 'Tabaco', 'ingrediente', 0.0325],
    ['mosto', 'Mosto', 'ingrediente', 0.325],

    // ---------------------------------------------------------------- comida
    ['carne_enlatada', 'Carne Enlatada', 'comida', 0.2275],
    ['carne_assada', 'Carne Assada', 'comida', 0.26],
    ['peixe_assado', 'Peixe Assado', 'comida', 0.26],
    ['carne_salgada', 'Carne Salgada', 'comida', 0.26],
    ['peixe_salgado', 'Peixe Salgado', 'comida', 0.26],
    ['maca_caramelizada', 'Maçã Caramelizada', 'comida', 0.13],
    ['pao_chato', 'Pão Chato', 'comida', 0.195],
    ['macarrao_carne', 'Macarrão com Carne Moída', 'comida', 0.325],
    ['almondega_rato', 'Almôndega de Rato', 'comida', 0.195],
    ['macarrao_cogumelos', 'Macarrão com Cogumelos', 'comida', 0.325],
    ['petisco_cobra', 'Petisco de Cobra', 'comida', 0.195],
    ['banha', 'Banha', 'comida', 0.1625],
    ['toucinho', 'Toucinho', 'comida', 0.1625],
    ['linguica', 'Linguiça Caseira', 'comida', 0.26],
    ['bolinho_carne', 'Bolinho de Carne', 'comida', 0.26],
    ['pilaf', 'Pilaf', 'comida', 0.39],
    ['carne_ensopada', 'Carne Ensopada', 'comida', 0.325],
    ['ukha', 'Ukha (Sopa de Peixe)', 'comida', 0.39],
    ['pelmeni', 'Pelmeni', 'comida', 0.325],
    ['shawarma', 'Shawarma', 'comida', 0.325],
    ['torta', 'Torta', 'comida', 0.325],
    ['frango_kiev', 'Frango à Kiev', 'comida', 0.325],
    ['torta_peixe', 'Torta de Peixe', 'comida', 0.325],
    ['pao', 'Pão', 'comida', 0.325],
    ['geleia', 'Geleia', 'comida', 0.26],
    ['shchi', 'Shchi (Sopa de Repolho)', 'comida', 0.39],
    ['pure_batatas', 'Purê de Batatas', 'comida', 0.325],
    ['panquecas_batata', 'Panquecas de Batata', 'comida', 0.26],
    ['espaguete_mutante', 'Espaguete com Carne de Mutante', 'comida', 0.39],
    ['bolo_morango', 'Bolo de Morango', 'comida', 0.39],
    ['legumes_conserva', 'Legumes em Conserva', 'comida', 0.52],
    ['sopa_cogumelos', 'Sopa de Cogumelos', 'comida', 0.325],
    ['charuto_repolho', 'Charuto de Repolho', 'comida', 0.325],
    ['rolo_carne', 'Rolo de Carne', 'comida', 0.39],
    ['shashlik', 'Shashlik', 'comida', 0.325],
    ['bolinho_arroz', 'Bolinho de Arroz', 'comida', 0.195],
    ['blini', 'Blini', 'comida', 0.26],
    ['sushi', 'Sushi', 'comida', 0.26],
    ['bolo_napoleao', 'Bolo Napoleão', 'comida', 0.39],
    ['pizza', 'Pizza', 'comida', 0.455],

    // ---------------------------------------------------------------- bebida
    ['agua_suja', 'Água Suja', 'bebida', 0.195],
    ['agua_limpa', 'Água Limpa', 'bebida', 0.195],
    ['agua_destilada', 'Água Destilada', 'bebida', 0.195],
    ['cha_dente_leao', 'Chá de Dente-de-Leão', 'bebida', 0.13],
    ['kompot', 'Kompot', 'bebida', 0.195],
    ['kvass', 'Kvass', 'bebida', 0.195],
    ['licor_maca', 'Licor de Maçã', 'bebida', 0.195],
    ['aguardente', 'Aguardente', 'bebida', 0.195],
    ['vinho', 'Vinho Caseiro', 'bebida', 0.26],
    ['uisque', 'Uísque', 'bebida', 0.26],
    ['aqua_vitae', 'Aqua Vitae', 'bebida', 0.195],

    // ---------------------------------------------------------------- leitura e cofres (Mesa de Leitura e Arrombamento)
    ['livro', 'Livro', 'leitura', 0.13],
    ['revista', 'Revista', 'leitura', 0.13],
    ['cofre_pequeno', 'Cofre Pequeno', 'cofre', 9.75],
    ['cofre_medio', 'Cofre Médio', 'cofre', 26],
    ['cofre_grande', 'Cofre Grande', 'cofre', 58.5]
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
