/* Mapa de referência da Zona de Exclusão — Sinal de Vostok.
 * Lê window.DADOS_MAPA (dados.js, gerado por ferramentas/mapa/gerar_dados_mapa.py).
 */
(function () {
  'use strict';

  const D = window.DADOS_MAPA;
  const aviso = document.getElementById('carregando');
  if (!D) {
    if (aviso) aviso.textContent = 'Erro: os dados do mapa não foram carregados.';
    return;
  }
  if (aviso) aviso.remove();

  // ------------------------------------------------------------------
  // Transliteração do ucraniano (sistema oficial de 2010). Para nomes em
  // russo ou bielorrusso o resultado é aproximado.
  // ------------------------------------------------------------------
  const TL = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e', 'є': 'ie',
    'ж': 'zh', 'з': 'z', 'и': 'y', 'і': 'i', 'ї': 'i', 'й': 'i', 'к': 'k', 'л': 'l',
    'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ь': '',
    'ю': 'iu', 'я': 'ia', 'ы': 'y', 'э': 'e', 'ё': 'e', 'ъ': '', 'ў': 'u'
  };
  const TL_INICIO = { 'є': 'ye', 'ї': 'yi', 'й': 'y', 'ю': 'yu', 'я': 'ya' };
  const APOSTROFO = /['’ʼ`]/;
  const LETRA = /\p{L}/u;

  function translit(s) {
    if (!s || !/[Ѐ-ӿ]/.test(s)) return null;
    const ch = [...s];
    let out = '';
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      const lo = c.toLowerCase();
      if (APOSTROFO.test(c)) continue;
      if (!(lo in TL)) { out += c; continue; }
      let j = i - 1;
      while (j >= 0 && APOSTROFO.test(ch[j])) j--;
      const inicio = j < 0 || !LETRA.test(ch[j]);
      let t = (inicio && TL_INICIO[lo]) || TL[lo];
      if (lo === 'г' && j >= 0 && ch[j].toLowerCase() === 'з') t = 'gh';
      if (c !== lo && t) t = t[0].toUpperCase() + t.slice(1);
      out += t;
    }
    return out;
  }

  function normalizar(s) {
    return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ------------------------------------------------------------------
  // Tradução das categorias dos dados (classes do Overture) para português.
  // ------------------------------------------------------------------
  const TRAD = {
    cobertura: {},
    natural: {
      wood: 'Bosque / mata', forest: 'Floresta', wetland: 'Área alagada / pântano', grassland: 'Campo',
      scrub: 'Mato / arbustos', tree_row: 'Fileira de árvores', tree: 'Árvore', heath: 'Charneca',
      islet: 'Ilhota', land: 'Terra', sand: 'Areia', island: 'Ilha', beach: 'Praia', peak: 'Elevação (pico)',
      cave_entrance: 'Entrada de caverna'
    },
    localidades: { town: 'Cidade', village: 'Vila', hamlet: 'Povoado' },
    divisoes: { land: 'terrestre', maritime: 'marítima' },
    uso_solo: {
      cemetery: 'Cemitério', grave_yard: 'Cemitério (adro)', pedestrian: 'Área de pedestres',
      industrial: 'Área industrial', grass: 'Gramado', kindergarten: 'Creche / jardim de infância',
      pitch: 'Campo esportivo', playground: 'Parquinho', park: 'Parque', school: 'Escola',
      landfill: 'Depósito / aterro', allotments: 'Hortas', farmyard: 'Pátio de fazenda',
      logging: 'Área de corte de madeira', danger_area: 'Área de perigo', farmland: 'Terra agrícola',
      meadow: 'Prado', natural_monument: 'Monumento natural', residential: 'Área residencial',
      plaza: 'Praça', quarry: 'Pedreira', hospital: 'Hospital',
      species_management_area: 'Reserva de manejo de espécies', construction: 'Obra / construção',
      military: 'Área militar', garages: 'Garagens', railway: 'Área ferroviária',
      commercial: 'Área comercial', retail: 'Comércio', track: 'Pista', resort: 'Base de lazer',
      range: 'Estande de tiro', religious: 'Área religiosa', university: 'Universidade',
      theme_park: 'Parque temático', stadium: 'Estádio', garden: 'Jardim',
      aquaculture: 'Aquicultura', works: 'Instalação industrial', orchard: 'Pomar',
      brownfield: 'Área industrial abandonada', camp_site: 'Acampamento',
      wilderness_area: 'Área natural protegida', college: 'Escola técnica / faculdade',
      nature_reserve: 'Reserva natural', protected_landscape_seascape: 'Paisagem protegida'
    },
    agua: {
      water: 'Água', drain: 'Vala de drenagem', stream: 'Córrego', ditch: 'Valeta',
      canal: 'Canal', pond: 'Lagoa', river: 'Rio', lake: 'Lago', reservoir: 'Reservatório',
      wastewater: 'Água residual', oxbow: 'Lago de meandro', waterfall: 'Queda d’água',
      basin: 'Bacia'
    },
    estradas: {
      track: 'Estrada de terra', residential: 'Rua residencial', service: 'Via de serviço',
      unclassified: 'Estrada vicinal', path: 'Caminho', footway: 'Trilha de pedestres',
      tertiary: 'Estrada terciária', primary: 'Estrada principal', living_street: 'Rua compartilhada',
      secondary: 'Estrada secundária', steps: 'Escadaria', unknown: 'Via (tipo não informado)',
      pedestrian: 'Via de pedestres', bridleway: 'Trilha equestre'
    },
    ferrovias: { standard_gauge: 'Ferrovia', unknown: 'Ferrovia (tipo não informado)' },
    infraestrutura: {
      power_tower: 'Torre de transmissão', cutline: 'Aceiro (corte na floresta)', fence: 'Cerca',
      bridge: 'Ponte', pipeline: 'Tubulação', storage_tank: 'Tanque', wall: 'Muro',
      substation: 'Subestação', street_lamp: 'Poste de iluminação', power_line: 'Linha de transmissão',
      parking: 'Estacionamento', crossing: 'Travessia', power_pole: 'Poste de energia',
      artwork: 'Obra de arte', communication_tower: 'Torre de comunicação', gate: 'Portão',
      portal: 'Pórtico de energia', water_tower: 'Caixa-d’água (torre)', lift_gate: 'Cancela',
      barrier: 'Barreira', bus_stop: 'Ponto de ônibus', border_control: 'Posto de controle',
      generator: 'Gerador / unidade geradora', bench: 'Banco', block: 'Bloco de barreira',
      information: 'Informação', toilets: 'Banheiros', helipad: 'Heliponto', pier: 'Píer',
      bridge_support: 'Pilar de ponte', railway_halt: 'Parada ferroviária',
      taxiway: 'Pista de taxiamento', railway_station: 'Estação ferroviária',
      reservoir_covered: 'Reservatório coberto', silo: 'Silo', dam: 'Barragem',
      mobile_phone_tower: 'Torre de telefonia', retaining_wall: 'Muro de arrimo',
      observation: 'Torre de observação', traffic_signals: 'Semáforo', lighting: 'Torre de iluminação',
      weir: 'Vertedouro', watchtower: 'Torre de vigia', bus_station: 'Rodoviária',
      plant: 'Usina', minor_line: 'Linha de energia secundária', atm: 'Caixa eletrônico',
      hedge: 'Cerca viva', stop: 'Parada', fountain: 'Fonte', ditch: 'Vala',
      ferry_terminal: 'Terminal de balsa', waste_disposal: 'Descarte de lixo', kerb: 'Meio-fio',
      platform: 'Plataforma', parking_space: 'Vaga de estacionamento', swing_gate: 'Portão giratório',
      transformer: 'Transformador', radar: 'Radar', viewpoint: 'Mirante',
      cooling: 'Torre de resfriamento', guard_rail: 'Guarda-corpo', manhole: 'Bueiro',
      waste_basket: 'Lixeira', give_way: 'Placa de preferência', utility_pole: 'Poste',
      gasometer: 'Gasômetro', post_box: 'Caixa de correio', heliport: 'Heliporto',
      recycling: 'Reciclagem'
    },
    estabelecimentos: {
      historic_site: 'Sítio histórico', amusement_park: 'Parque de diversões', river: 'Rio',
      community_and_government: 'Comunidade e governo', travel_service: 'Serviço de viagem / turismo',
      event_or_party_service: 'Serviço de eventos', monument: 'Monumento', cafe: 'Café',
      hotel: 'Hotel', real_estate_service: 'Imobiliária', corporate_or_business_office: 'Escritório',
      cultural_center: 'Centro cultural', professional_service: 'Serviço profissional',
      park: 'Parque', museum: 'Museu', christian_place_of_worship: 'Templo cristão',
      arts_and_entertainment: 'Arte e entretenimento', pier: 'Píer', hospital: 'Hospital',
      media_service: 'Mídia', swimming_pool: 'Piscina', restaurant: 'Restaurante',
      movie_theater: 'Cinema', middle_school: 'Escola', religious_organization: 'Organização religiosa',
      sport_field: 'Campo esportivo', stadium_arena: 'Estádio',
      public_transit_facility_or_service: 'Transporte público', bar: 'Bar',
      art_gallery: 'Galeria de arte', fashion_and_apparel_store: 'Loja de roupas',
      social_or_community_service: 'Serviço social'
    },
    construcoes: {
      apartments: 'Prédio de apartamentos', house: 'Casa', industrial: 'Edifício industrial',
      roof: 'Cobertura', garages: 'Garagens', kindergarten: 'Creche', school: 'Escola',
      shed: 'Galpão', residential: 'Edifício residencial', warehouse: 'Armazém',
      service: 'Edifício de serviço', dormitory: 'Alojamento / dormitório', shelter: 'Abrigo',
      farm_auxiliary: 'Anexo rural', hospital: 'Hospital', government: 'Edifício público (governo)',
      garage: 'Garagem', commercial: 'Edifício comercial', detached: 'Casa isolada',
      greenhouse: 'Estufa', hotel: 'Hotel', church: 'Igreja', retail: 'Loja', public: 'Edifício público',
      college: 'Escola técnica / faculdade', train_station: 'Estação ferroviária', library: 'Biblioteca',
      post_office: 'Correios', farm: 'Casa de fazenda', barn: 'Celeiro', hut: 'Cabana',
      office: 'Escritório', boathouse: 'Garagem de barcos', grandstand: 'Arquibancada'
    }
  };
  const TRAD_SUB = {
    cobertura: {
      forest: 'Floresta', shrub: 'Arbustos', grass: 'Campo / gramíneas', crop: 'Lavoura',
      wetland: 'Área alagada / pântano', barren: 'Solo exposto', urban: 'Área construída',
      moss: 'Musgo / líquen', snow: 'Neve / gelo', mangrove: 'Mangue'
    },
    natural: {
      forest: 'Floresta', wetland: 'Área alagada', grass: 'Campo', shrub: 'Arbustos', tree: 'Árvores',
      land: 'Terra', sand: 'Areia', physical: 'Feição física', rock: 'Rocha'
    },
    localidades: { locality: 'Localidade', neighborhood: 'Bairro', macrohood: 'Setor da cidade', microhood: 'Microbairro' },
    divisoes: {
      country: 'País', region: 'Região (oblast)', county: 'Distrito (raion)', locality: 'Localidade',
      neighborhood: 'Bairro', macrohood: 'Setor da cidade', microhood: 'Microbairro'
    },
    uso_solo: {
      developed: 'Área urbanizada', managed: 'Área manejada', education: 'Educação', recreation: 'Recreação',
      horticulture: 'Horticultura', agriculture: 'Agricultura', resource_extraction: 'Extração',
      protected: 'Área protegida', medical: 'Saúde', military: 'Militar', transportation: 'Transporte',
      entertainment: 'Entretenimento', campground: 'Camping', landfill: 'Depósito / aterro',
      cemetery: 'Cemitério', pedestrian: 'Pedestres', construction: 'Construção',
      residential: 'Residencial', park: 'Parque', religious: 'Religioso', aquaculture: 'Aquicultura'
    },
    agua: { water: 'Água', canal: 'Canal', stream: 'Córrego', pond: 'Lagoa', river: 'Rio', lake: 'Lago', reservoir: 'Reservatório', physical: 'Feição física' },
    infraestrutura: {
      power: 'Energia', barrier: 'Barreira', bridge: 'Ponte', utility: 'Utilidades', transportation: 'Trânsito',
      transit: 'Transporte', pedestrian: 'Pedestres', communication: 'Comunicação', airport: 'Aviação',
      pier: 'Píer', water: 'Água', tower: 'Torre', waste_management: 'Resíduos', manhole: 'Bueiro'
    },
    construcoes: {
      residential: 'Residencial', outbuilding: 'Anexo', industrial: 'Industrial', education: 'Educação',
      commercial: 'Comercial', service: 'Serviço', civic: 'Cívico', agricultural: 'Agrícola',
      medical: 'Saúde', entertainment: 'Entretenimento', religious: 'Religioso', transportation: 'Transporte'
    }
  };

  // Camadas na ordem de desenho (de baixo para cima).
  const CAMADAS = [
    { chave: 'cobertura', nome: 'Cobertura do solo (satélite)', cor: '#9cc38a', visivel: true },
    { chave: 'natural', nome: 'Vegetação e feições naturais', cor: '#7fae6c', visivel: true },
    { chave: 'divisoes', nome: 'Divisões administrativas', cor: '#7a4fa3', visivel: false },
    { chave: 'uso_solo', nome: 'Uso do solo', cor: '#c9a27a', visivel: true },
    { chave: 'agua', nome: 'Água', cor: '#8dbde3', visivel: true },
    { chave: 'construcoes', nome: 'Construções', cor: '#c4b4a0', visivel: true },
    { chave: 'estradas', nome: 'Estradas e caminhos', cor: '#f6c75a', visivel: true },
    { chave: 'ferrovias', nome: 'Ferrovias', cor: '#555555', visivel: true },
    { chave: 'infraestrutura', nome: 'Infraestrutura', cor: '#c0642a', visivel: true },
    { chave: 'localidades', nome: 'Localidades e bairros', cor: '#ffffff', visivel: true },
    { chave: 'estabelecimentos', nome: 'Estabelecimentos (Overture Places)', cor: '#14928a', visivel: true }
  ];
  const NOME_CAMADA = Object.fromEntries(CAMADAS.map((c) => [c.chave, c.nome]));

  function rotulo(cam, p) {
    const t = TRAD[cam] || {};
    const s = TRAD_SUB[cam] || {};
    if (cam === 'divisoes') {
      const base = s[p.sub] || p.sub || 'Divisão';
      return p.cls ? `${base} (${t[p.cls] || p.cls})` : base;
    }
    if (p.cls && t[p.cls]) return t[p.cls];
    if (p.sub && s[p.sub]) return p.cls ? `${s[p.sub]} (${p.cls})` : s[p.sub];
    if (cam === 'construcoes' && !p.cls && !p.sub) return 'Construção (sem classificação)';
    return p.cls || p.sub || NOME_CAMADA[cam];
  }

  // ------------------------------------------------------------------
  // Estilos
  // ------------------------------------------------------------------
  const FUNDO_ZONA = '#efeadf';
  const COR_COBERTURA = {
    forest: '#9cc38a', shrub: '#c3d69e', grass: '#d6e5b4', crop: '#f1e4b6', wetland: '#b3d3c4',
    barren: '#e4dccb', urban: '#d8cfc6', moss: '#cfdac0', snow: '#ffffff', mangrove: '#8fb89a'
  };
  const COR_NATURAL = {
    wood: '#86b674', forest: '#86b674', wetland: '#9fc8b7', grassland: '#cde0a8', scrub: '#b4cd8f',
    heath: '#c4cf9a', tree_row: '#6a9e58', tree: '#5f9450', sand: '#efdfae', beach: '#efdfae',
    islet: FUNDO_ZONA, island: FUNDO_ZONA, land: FUNDO_ZONA, peak: '#8a6a4a', cave_entrance: '#6b5a4a'
  };
  const COR_USO = {
    cemetery: '#a99bc4', developed: '#c9a27a', education: '#e0c060', medical: '#e48a8a',
    military: '#d0645a', landfill: '#b7c46a', protected: '#5fa86f', agriculture: '#d8c98a',
    horticulture: '#b9cf8a', recreation: '#8fcf9a', park: '#8fcf9a', residential: '#d4c3b4',
    pedestrian: '#cfc8bd', managed: '#b8d49c', resource_extraction: '#c9a47e',
    construction: '#d6b896', transportation: '#c8c0b4', religious: '#c9a8d8',
    entertainment: '#efae6a', aquaculture: '#8dbde3', campground: '#8fcf9a'
  };
  // [cor, largura, tracejado, contorno?]
  const ESTRADA = {
    primary: ['#f6c75a', 4.2, null, true], secondary: ['#f8dc8a', 3.6, null, true],
    tertiary: ['#ffffff', 3.2, null, true], unclassified: ['#ffffff', 2.6, null, true],
    residential: ['#ffffff', 2.4, null, true], living_street: ['#ffffff', 2.2, null, true],
    service: ['#ffffff', 1.8, null, true], unknown: ['#ffffff', 1.8, null, true],
    pedestrian: ['#f2efe9', 1.8, null, true],
    track: ['#9b7a4c', 1.3, '5 3'], path: ['#8a6c4c', 1, '2 3'], footway: ['#8a6c4c', 1, '2 3'],
    steps: ['#8a6c4c', 1.2, '1 2'], bridleway: ['#7a8a4c', 1, '2 3']
  };
  const COR_INFRA = {
    power: '#b5651d', barrier: '#7d7d7d', utility: '#c0642a', bridge: '#6b6b6b', transit: '#14928a',
    transportation: '#6b6b6b', communication: '#c2185b', pedestrian: '#7d7d7d', airport: '#3f6fb5',
    tower: '#c2185b', water: '#3d7fb8', pier: '#6b6b6b', waste_management: '#7d8f2a', manhole: '#7d7d7d'
  };

  function estilo(cam, f) {
    const p = f.properties;
    const linha = /LineString/.test(f.geometry.type);
    switch (cam) {
      case 'cobertura': {
        const cor = COR_COBERTURA[p.sub] || '#d9d9d9';
        return { stroke: false, fillColor: cor, fillOpacity: 1 };
      }
      case 'natural': {
        const cor = COR_NATURAL[p.cls] || '#9cc38a';
        if (linha) return { color: cor, weight: 2.5, opacity: 0.9 };
        return { color: cor, weight: 0.6, opacity: 0.9, fillColor: cor, fillOpacity: 0.85 };
      }
      case 'divisoes':
        return { color: '#7a4fa3', weight: 1.4, dashArray: '6 4', opacity: 0.9, fill: false };
      case 'uso_solo': {
        const cor = COR_USO[p.sub] || '#bdbdbd';
        if (linha) return { color: cor, weight: 1.8, dashArray: '8 5', opacity: 1 };
        return { color: cor, weight: 0.8, opacity: 1, fillColor: cor, fillOpacity: 0.55 };
      }
      case 'agua':
        if (linha) {
          const w = p.sub === 'river' ? 2.4 : p.sub === 'stream' ? 1.4 : 1;
          return { color: '#6fa6d1', weight: w, opacity: 1 };
        }
        return { color: '#6fa6d1', weight: 0.6, opacity: 1, fillColor: '#9ec7e6', fillOpacity: 1 };
      case 'construcoes':
        return { color: '#8f7d66', weight: 0.6, opacity: 1, fillColor: '#b8a690', fillOpacity: 1 };
      case 'estradas': {
        const e = ESTRADA[p.cls] || ESTRADA.unknown;
        const k = fatorVia(p.cls);
        return { color: e[0], weight: e[1] * k, dashArray: e[2] || null, opacity: 1, lineCap: 'round' };
      }
      case 'ferrovias':
        return { color: '#ffffff', weight: 1.6 * fatorVia(), dashArray: '8 8', opacity: 1, lineCap: 'butt' };
      case 'infraestrutura': {
        const cor = COR_INFRA[p.sub] || '#c0642a';
        if (linha) {
          const z = mapa.getZoom();
          return { color: cor, weight: z <= 12 ? 0.6 : p.sub === 'power' ? 1 : 0.9, opacity: z <= 12 ? 0.45 : 0.8,
            dashArray: p.cls === 'cutline' ? '3 4' : null };
        }
        return { color: cor, weight: 0.8, opacity: 1, fillColor: cor, fillOpacity: 0.35 };
      }
      default:
        return { color: '#333', weight: 1 };
    }
  }

  // Contorno escuro desenhado por baixo das vias (efeito de "borda" de mapa).
  function estiloContorno(cam, f) {
    const p = f.properties;
    if (cam === 'estradas') {
      const e = ESTRADA[p.cls] || ESTRADA.unknown;
      if (!e[3]) return null;
      const k = fatorVia(p.cls);
      return { color: '#8c7f6e', weight: (e[1] + 1.8) * k, opacity: 1, lineCap: 'round' };
    }
    if (cam === 'ferrovias') return { color: '#555555', weight: 3.6 * fatorVia(), opacity: 1, lineCap: 'butt' };
    return null;
  }

  // Largura das vias conforme o zoom: finas na visão geral, cheias de perto.
  const VIAS_MENORES = new Set(['service', 'living_street', 'pedestrian', 'track', 'path', 'footway', 'steps', 'bridleway']);
  function fatorVia(cls) {
    const z = mapa.getZoom(); // só é chamado depois de o mapa existir
    const k = z <= 10 ? 0.4 : z <= 11 ? 0.5 : z <= 12 ? 0.65 : z <= 13 ? 0.8 : z <= 14 ? 1 : 1.25;
    return VIAS_MENORES.has(cls) && z <= 12 ? k * 0.7 : k;
  }

  function estiloPonto(cam, f) {
    const p = f.properties;
    switch (cam) {
      case 'localidades':
        return { radius: p.sub === 'locality' ? 6 : 4, color: '#222', weight: 1.5, fillColor: '#ffffff', fillOpacity: 1 };
      case 'estabelecimentos':
        return { radius: 5, color: '#ffffff', weight: 1.2, fillColor: '#14928a', fillOpacity: 1 };
      case 'natural': {
        const cor = COR_NATURAL[p.cls] || '#5f9450';
        return { radius: p.cls === 'tree' ? 2.5 : 4, color: '#3e5f33', weight: 0.6, fillColor: cor, fillOpacity: 1 };
      }
      case 'infraestrutura': {
        const cor = COR_INFRA[p.sub] || '#c0642a';
        const z = mapa.getZoom();
        const poste = p.cls === 'power_tower' || p.cls === 'power_pole' || p.cls === 'street_lamp';
        const r = poste ? (z <= 12 ? 0.6 : z <= 14 ? 1.3 : 2) : (z <= 12 ? 2 : 3);
        return { radius: r, color: cor, weight: poste && z <= 12 ? 0 : 0.6, fillColor: cor,
          fillOpacity: poste && z <= 12 ? 0.5 : 1 };
      }
      default:
        return { radius: 3, color: '#333', weight: 0.6, fillColor: '#fff', fillOpacity: 1 };
    }
  }

  // ------------------------------------------------------------------
  // Mapa
  // ------------------------------------------------------------------
  const renderer = L.canvas({ padding: 0.4, tolerance: 4 });
  const mapa = L.map('mapa', {
    zoomControl: false,
    preferCanvas: true,
    renderer,
    minZoom: 8,
    maxZoom: 19,
    zoomSnap: 0.5,
    attributionControl: true
  });
  L.control.zoom({ position: 'topright' }).addTo(mapa);
  L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 160 }).addTo(mapa);

  // Fundo da Zona (cor de papel) e limite tracejado por cima de tudo.
  const zonaFundo = L.geoJSON(D.zona, {
    renderer,
    interactive: false,
    style: { stroke: false, fillColor: FUNDO_ZONA, fillOpacity: 1 }
  });
  const zonaLayer = L.geoJSON(D.zona, {
    renderer,
    interactive: false,
    style: { color: '#b03a2e', weight: 2.8, dashArray: '12 6', fill: false, opacity: 1 }
  });
  const limites = zonaLayer.getBounds();
  mapa.fitBounds(limites, { padding: [20, 20] });
  mapa.setMaxBounds(limites.pad(0.25));

  // Atribuição a partir das fontes realmente presentes nos dados.
  const NOME_FONTE = {
    OpenStreetMap: '© OpenStreetMap contributors',
    'Microsoft ML Buildings': 'Microsoft ML Buildings',
    meta: 'Meta',
    Overture: 'Overture Maps Foundation',
    'Esri Community Maps': 'Esri Community Maps',
    TomTom: 'TomTom',
    'ESA WorldCover': '© ESA WorldCover project'
  };
  const licencasPorFonte = {};
  D.meta.fontes.forEach((x) => {
    const n = NOME_FONTE[x.dataset] || x.dataset;
    (licencasPorFonte[n] = licencasPorFonte[n] || new Set()).add(x.licenca);
  });
  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  mapa.attributionControl.addAttribution(
    `Dados: Overture Maps Foundation (release ${esc(D.meta.release)}) · ` +
    Object.entries(licencasPorFonte).map(([n, l]) => `${esc(n)} (${esc([...l].join(', '))})`).join(' · ')
  );

  // Polígonos muito grandes (reservas, divisões) viram só contorno, para não
  // capturarem todos os cliques de dentro deles.
  function bboxGeom(g) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    (function andar(c) {
      if (typeof c[0] === 'number') {
        if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0];
        if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1];
      } else c.forEach(andar);
    })(g.coordinates);
    return [x0, y0, x1, y1];
  }
  function paraContorno(g) {
    if (g.type === 'Polygon') return { type: 'MultiLineString', coordinates: g.coordinates };
    if (g.type === 'MultiPolygon') return { type: 'MultiLineString', coordinates: g.coordinates.flat() };
    return g;
  }

  const grupos = {};
  const indice = [];           // locais com nome (busca e lista)
  const porId = new Map();     // id -> { cam, f, layer }
  let popupAberto = null;

  function prepararFeicoes(cam, feats) {
    const lista = feats.map((f) => {
      const b = bboxGeom(f.geometry);
      return { f, area: (b[2] - b[0]) * (b[3] - b[1]), span: Math.max(b[2] - b[0], b[3] - b[1]) };
    });
    lista.sort((a, b) => b.area - a.area); // maiores embaixo
    return lista.map(({ f, span }) => {
      const contorno = /Polygon/.test(f.geometry.type) && (cam === 'divisoes' || (cam === 'uso_solo' && span > 0.08));
      return contorno ? { type: 'Feature', properties: f.properties, geometry: paraContorno(f.geometry), _orig: f } : f;
    });
  }

  const contornos = {};
  CAMADAS.forEach((c) => {
    const feats = prepararFeicoes(c.chave, D.camadas[c.chave] || []);
    const comContorno = feats.filter((f) => estiloContorno(c.chave, f));
    if (comContorno.length) {
      contornos[c.chave] = L.geoJSON(comContorno, {
        renderer,
        interactive: false,
        style: (f) => estiloContorno(c.chave, f)
      });
    }
    grupos[c.chave] = L.geoJSON(feats, {
      renderer,
      style: (f) => estilo(c.chave, f),
      pointToLayer: (f, ll) => L.circleMarker(ll, Object.assign({ renderer }, estiloPonto(c.chave, f))),
      onEachFeature: (f, layer) => {
        const p = f.properties;
        layer.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          abrirPopup(c.chave, f, e.latlng);
        });
        const tl = translit(p.nome);
        if (p.nome) {
          layer.bindTooltip(esc(p.nome) + (tl ? ` <span style="color:#e0b040">(${esc(tl)})</span>` : ''), { sticky: true, direction: 'top', offset: [0, -6] });
        }
        const reg = { cam: c.chave, f, layer };
        porId.set(p.id, reg);
        if (p.nome) {
          const outros = Object.values(p.nomes || {}).concat(p.alt || []);
          const rot = rotulo(c.chave, p);
          indice.push({
            ...reg,
            nome: p.nome,
            tl,
            rot,
            busca: normalizar([p.nome, tl, rot, ...outros, ...outros.map(translit)].filter(Boolean).join(' | '))
          });
        }
      }
    });
  });

  function aplicarCamadas() {
    // Um só renderizador em canvas: a ordem de desenho é a ordem de inclusão.
    CAMADAS.forEach((c) => {
      mapa.removeLayer(grupos[c.chave]);
      if (contornos[c.chave]) mapa.removeLayer(contornos[c.chave]);
    });
    mapa.removeLayer(zonaLayer);
    mapa.removeLayer(zonaFundo);
    zonaFundo.addTo(mapa);
    CAMADAS.forEach((c) => {
      if (!c.visivel) return;
      if (contornos[c.chave]) contornos[c.chave].addTo(mapa);
      grupos[c.chave].addTo(mapa);
    });
    zonaLayer.addTo(mapa);
  }
  aplicarCamadas();

  // ------------------------------------------------------------------
  // Rótulos das localidades
  // ------------------------------------------------------------------
  const rotulos = L.layerGroup();
  const rotulosBairro = [];
  mapa.createPane('rotulos').style.zIndex = 640;
  (D.camadas.localidades || []).forEach((f) => {
    const p = f.properties;
    if (!p.nome) return;
    const cidade = p.sub === 'locality';
    const tl = translit(p.nome);
    const m = L.marker([p.pt[0], p.pt[1]], {
      pane: 'rotulos',
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: 'rotulo ' + (cidade ? 'cidade' : 'bairro'),
        html: esc(p.nome) + (tl ? `<span class="tl">${esc(tl)}</span>` : ''),
        iconSize: null,
        iconAnchor: [-8, 8]
      })
    });
    m.addTo(rotulos);
    if (!cidade) rotulosBairro.push(m);
  });
  function atualizarRotulos() {
    const ativo = document.getElementById('rotulos-ativos').checked;
    const camLoc = CAMADAS.find((c) => c.chave === 'localidades').visivel;
    if (ativo && camLoc) rotulos.addTo(mapa); else mapa.removeLayer(rotulos);
    const z = mapa.getZoom();
    rotulosBairro.forEach((m) => { const el = m.getElement(); if (el) el.style.display = z >= 14 ? '' : 'none'; });
  }
  mapa.on('zoomend', atualizarRotulos);
  mapa.on('zoomend', () => {
    ['estradas', 'ferrovias', 'infraestrutura'].forEach((k) => {
      grupos[k].setStyle((f) => (f.geometry.type === 'Point' ? estiloPonto(k, f) : estilo(k, f)));
      if (contornos[k]) contornos[k].setStyle((f) => estiloContorno(k, f));
    });
  });

  // ------------------------------------------------------------------
  // Grade de latitude/longitude
  // ------------------------------------------------------------------
  const grade = document.createElement('canvas');
  grade.className = 'grade';
  mapa.getContainer().appendChild(grade);
  const PASSOS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001];
  let passoAtual = null;

  function casasDecimais(passo) {
    let d = 0;
    while (Math.abs(Math.round(passo * 10 ** d) - passo * 10 ** d) > 1e-9 && d < 8) d++;
    return d;
  }

  function desenharGrade() {
    const ativo = document.getElementById('grade-ativa').checked;
    const tam = mapa.getSize();
    const dpr = window.devicePixelRatio || 1;
    grade.width = tam.x * dpr;
    grade.height = tam.y * dpr;
    grade.style.width = tam.x + 'px';
    grade.style.height = tam.y + 'px';
    const ctx = grade.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, tam.x, tam.y);
    if (!ativo) { passoAtual = null; atualizarLeitura(); return; }

    const b = mapa.getBounds();
    const grauPorPx = (b.getEast() - b.getWest()) / tam.x;
    let passo = PASSOS[0];
    for (const s of PASSOS) { if (s / grauPorPx >= 90) passo = s; }
    passoAtual = passo;
    const lider = Math.round(passo / 10 ** Math.floor(Math.log10(passo) + 1e-9));
    const menor = passo / (lider === 2 ? 4 : 5);
    const dec = casasDecimais(passo);
    const cLat = b.getCenter().lat, cLon = b.getCenter().lng;
    const xDe = (lon) => mapa.latLngToContainerPoint([cLat, lon]).x;
    const yDe = (lat) => mapa.latLngToContainerPoint([lat, cLon]).y;

    // Linhas secundárias
    if (menor / grauPorPx >= 14) {
      ctx.strokeStyle = 'rgba(60, 55, 45, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = Math.floor(b.getWest() / menor); i * menor <= b.getEast(); i++) {
        const x = Math.round(xDe(i * menor)) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, tam.y);
      }
      for (let i = Math.floor(b.getSouth() / menor); i * menor <= b.getNorth(); i++) {
        const y = Math.round(yDe(i * menor)) + 0.5; ctx.moveTo(0, y); ctx.lineTo(tam.x, y);
      }
      ctx.stroke();
    }

    // Linhas principais
    ctx.strokeStyle = 'rgba(45, 40, 30, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const lons = [], lats = [];
    for (let i = Math.floor(b.getWest() / passo); i * passo <= b.getEast(); i++) {
      const lon = i * passo; const x = Math.round(xDe(lon)) + 0.5;
      lons.push([lon, x]); ctx.moveTo(x, 0); ctx.lineTo(x, tam.y);
    }
    for (let i = Math.floor(b.getSouth() / passo); i * passo <= b.getNorth(); i++) {
      const lat = i * passo; const y = Math.round(yDe(lat)) + 0.5;
      lats.push([lat, y]); ctx.moveTo(0, y); ctx.lineTo(tam.x, y);
    }
    ctx.stroke();

    // Rótulos nas bordas
    ctx.font = '11px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const caixa = (txt, x, y, alinhar) => {
      const w = ctx.measureText(txt).width + 8;
      const x0 = alinhar === 'centro' ? x - w / 2 : x;
      ctx.fillStyle = 'rgba(20, 23, 20, 0.85)';
      ctx.fillRect(x0, y - 8, w, 16);
      ctx.fillStyle = '#f0e6c8';
      ctx.fillText(txt, x0 + 4, y);
    };
    lons.forEach(([lon, x]) => { if (x > 30 && x < tam.x - 30) caixa(`${lon.toFixed(dec)}° E`, x, 10, 'centro'); });
    lats.forEach(([lat, y]) => { if (y > 24 && y < tam.y - 12) caixa(`${lat.toFixed(dec)}° N`, 2, y, 'esq'); });
    atualizarLeitura();
  }
  mapa.on('move resize', desenharGrade);
  mapa.on('zoomstart', () => { grade.style.visibility = 'hidden'; });
  mapa.on('zoomend', () => { grade.style.visibility = ''; desenharGrade(); });

  // ------------------------------------------------------------------
  // Leitura de coordenadas do cursor
  // ------------------------------------------------------------------
  const Leitura = L.Control.extend({
    options: { position: 'bottomleft' },
    onAdd() {
      const div = L.DomUtil.create('div', 'leitura');
      L.DomEvent.disableClickPropagation(div);
      return div;
    }
  });
  const leitura = new Leitura().addTo(mapa);
  let ultimoCursor = null;
  function fmt(ll) { return `${ll.lat.toFixed(5)}° N, ${ll.lng.toFixed(5)}° E`; }
  function atualizarLeitura() {
    const partes = [];
    partes.push(ultimoCursor ? `Cursor: ${fmt(ultimoCursor)}` : 'Cursor: —');
    partes.push(`zoom ${mapa.getZoom()}`);
    if (passoAtual) partes.push(`grade ${passoAtual}°`);
    leitura.getContainer().textContent = partes.join('  ·  ');
  }
  mapa.on('mousemove', (e) => { ultimoCursor = e.latlng; atualizarLeitura(); });
  mapa.on('mouseout', () => { ultimoCursor = null; atualizarLeitura(); });

  // ------------------------------------------------------------------
  // Popups
  // ------------------------------------------------------------------
  function copiar(txt, botao) {
    const ok = () => { const t = botao.textContent; botao.textContent = 'copiado'; setTimeout(() => { botao.textContent = t; }, 1200); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(ok, () => copiarAntigo(txt) && ok());
    } else if (copiarAntigo(txt)) ok();
  }
  function copiarAntigo(txt) {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let r = false; try { r = document.execCommand('copy'); } catch (e) { r = false; }
    ta.remove(); return r;
  }
  function linhaCoord(rotuloTxt, lat, lon) {
    const txt = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    return `<tr><td>${rotuloTxt}</td><td><code>${txt}</code><button data-copiar="${txt}">copiar</button></td></tr>`;
  }

  function abrirPopup(cam, f, clique) {
    const p = f.properties;
    const tl = translit(p.nome);
    let h = '<div class="pop">';
    h += `<h3>${p.nome ? esc(p.nome) : esc(rotulo(cam, p))}</h3>`;
    if (tl) h += `<div class="tl">${esc(tl)} <span style="color:#9a9d94">(transliteração)</span></div>`;
    h += `<div class="cat">${esc(rotulo(cam, p))} · ${esc(NOME_CAMADA[cam])}</div>`;
    h += '<table>';
    if (p.pt) h += linhaCoord('Ponto da feição', p.pt[0], p.pt[1]);
    else if (cam === 'construcoes') {
      const c = porId.get(p.id).layer.getBounds().getCenter();
      h += linhaCoord('Centro', c.lat, c.lng);
    }
    if (clique) h += linhaCoord('Clique', clique.lat, clique.lng);
    const outros = Object.entries(p.nomes || {}).filter(([, v]) => v !== p.nome);
    if (outros.length) h += `<tr><td>Outros nomes</td><td>${outros.map(([l, v]) => `${esc(v)} <span style="color:#9a9d94">[${esc(l)}]</span>`).join('<br>')}</td></tr>`;
    if (p.alt && p.alt.length) h += `<tr><td>Variantes</td><td>${p.alt.map(esc).join('<br>')}</td></tr>`;
    if (p.populacao) h += `<tr><td>População</td><td>${esc(p.populacao)}</td></tr>`;
    if (p.altura_m) h += `<tr><td>Altura</td><td>${esc(p.altura_m)} m</td></tr>`;
    if (p.andares) h += `<tr><td>Andares</td><td>${esc(p.andares)}</td></tr>`;
    if (p.superficie) h += `<tr><td>Superfície</td><td>${p.superficie.map(esc).join(', ')}</td></tr>`;
    if (p.intermitente) h += '<tr><td>Regime</td><td>intermitente</td></tr>';
    if (p.confianca !== undefined) h += `<tr><td>Confiança</td><td>${esc(p.confianca)}</td></tr>`;
    if (p.area_km2) h += `<tr><td>Área</td><td>≈ ${esc(p.area_km2)} km²</td></tr>`;
    h += `<tr><td>Classe original</td><td><code>${esc([p.sub, p.cls, p.subcls].filter(Boolean).join(' / ') || '—')}</code></td></tr>`;
    h += `<tr><td>Fonte</td><td>${esc((p.fonte || []).join(', ') || '—')}</td></tr>`;
    if (p.wikidata) h += `<tr><td>Wikidata</td><td><a href="https://www.wikidata.org/wiki/${esc(p.wikidata)}" target="_blank" rel="noopener">${esc(p.wikidata)}</a></td></tr>`;
    const links = [].concat(p.websites || [], p.socials || []);
    if (links.length) h += `<tr><td>Links</td><td>${links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join('<br>')}</td></tr>`;
    h += '</table>';
    if (p.tags && Object.keys(p.tags).length) {
      h += '<details><summary>Etiquetas originais (OpenStreetMap)</summary><table>';
      Object.entries(p.tags).forEach(([k, v]) => { h += `<tr><td><code>${esc(k)}</code></td><td><code>${esc(v)}</code></td></tr>`; });
      h += '</table></details>';
    }
    h += `<details><summary>Identificador</summary><code>${esc(p.id)}</code></details>`;
    h += '</div>';
    const pos = clique || (p.pt ? L.latLng(p.pt[0], p.pt[1]) : porId.get(p.id).layer.getBounds().getCenter());
    popupAberto = L.popup({ maxWidth: 420, autoPanPaddingTopLeft: [60, 30] }).setLatLng(pos).setContent(h).openOn(mapa);
  }

  mapa.on('click', (e) => {
    const h = `<div class="pop"><h3>Coordenadas</h3><table>${linhaCoord('Clique', e.latlng.lat, e.latlng.lng)}</table></div>`;
    popupAberto = L.popup().setLatLng(e.latlng).setContent(h).openOn(mapa);
  });
  mapa.on('popupopen', (e) => {
    e.popup.getElement().querySelectorAll('button[data-copiar]').forEach((b) => {
      b.addEventListener('click', (ev) => { ev.stopPropagation(); copiar(b.dataset.copiar, b); });
    });
  });

  // ------------------------------------------------------------------
  // Navegação até uma feição
  // ------------------------------------------------------------------
  function irPara(reg) {
    const c = CAMADAS.find((x) => x.chave === reg.cam);
    if (!c.visivel) {
      c.visivel = true;
      document.querySelector(`input[data-camada="${c.chave}"]`).checked = true;
      aplicarCamadas();
      atualizarRotulos();
    }
    const layer = reg.layer;
    mapa.once('moveend', () => abrirPopup(reg.cam, reg.f, null));
    if (layer.getLatLng) {
      mapa.setView(layer.getLatLng(), Math.max(mapa.getZoom(), 16));
    } else {
      mapa.fitBounds(layer.getBounds(), { maxZoom: 17, padding: [60, 60] });
    }
  }

  // ------------------------------------------------------------------
  // Painel: camadas
  // ------------------------------------------------------------------
  const divCamadas = document.getElementById('camadas');
  CAMADAS.forEach((c) => {
    const n = (D.camadas[c.chave] || []).length;
    const lab = document.createElement('label');
    lab.className = 'camada';
    lab.innerHTML = `<input type="checkbox" data-camada="${c.chave}" ${c.visivel ? 'checked' : ''}>` +
      `<span class="cor" style="background:${c.cor}"></span><span>${esc(c.nome)}</span>` +
      `<span class="qtd">${n.toLocaleString('pt-BR')}</span>`;
    lab.querySelector('input').addEventListener('change', (e) => {
      c.visivel = e.target.checked;
      aplicarCamadas();
      atualizarRotulos();
    });
    divCamadas.appendChild(lab);
  });
  const labZona = document.createElement('div');
  labZona.className = 'camada';
  labZona.innerHTML = '<span class="cor" style="background:none;border:2px dashed #b03a2e"></span><span>Limite da Zona de Exclusão</span>';
  divCamadas.prepend(labZona);
  document.getElementById('grade-ativa').addEventListener('change', desenharGrade);
  document.getElementById('rotulos-ativos').addEventListener('change', atualizarRotulos);

  // ------------------------------------------------------------------
  // Painel: busca
  // ------------------------------------------------------------------
  const ordenarNome = (a, b) => (a.tl || a.nome).localeCompare(b.tl || b.nome, 'pt-BR');
  function itemLista(reg, mostrarCamada) {
    const li = document.createElement('li');
    const sec = [reg.tl, reg.rot, mostrarCamada ? NOME_CAMADA[reg.cam] : null].filter(Boolean).join(' · ');
    li.innerHTML = `<span class="item-nome">${esc(reg.nome)}</span><span class="item-sec">${esc(sec)}</span>`;
    li.addEventListener('click', () => irPara(reg));
    return li;
  }
  const busca = document.getElementById('busca');
  const ulRes = document.getElementById('resultados');
  busca.addEventListener('input', () => {
    const q = normalizar(busca.value.trim());
    ulRes.innerHTML = '';
    if (q.length < 2) return;
    const termos = q.split(/\s+/);
    const achados = indice.filter((r) => termos.every((t) => r.busca.includes(t)));
    achados.sort((a, b) => {
      const pa = normalizar(a.nome).startsWith(q) || normalizar(a.tl).startsWith(q) ? 0 : 1;
      const pb = normalizar(b.nome).startsWith(q) || normalizar(b.tl).startsWith(q) ? 0 : 1;
      return pa - pb || ordenarNome(a, b);
    });
    if (!achados.length) {
      ulRes.innerHTML = '<li class="vazio">Nada encontrado.</li>';
      return;
    }
    achados.slice(0, 80).forEach((r) => ulRes.appendChild(itemLista(r, true)));
    if (achados.length > 80) {
      const li = document.createElement('li');
      li.className = 'vazio';
      li.textContent = `+${achados.length - 80} resultados. Refine a busca.`;
      ulRes.appendChild(li);
    }
  });

  // ------------------------------------------------------------------
  // Painel: índice de locais com nome, por camada
  // ------------------------------------------------------------------
  const divIndice = document.getElementById('indice');
  CAMADAS.forEach((c) => {
    const itens = indice.filter((r) => r.cam === c.chave).sort(ordenarNome);
    if (!itens.length) return;
    const det = document.createElement('details');
    det.innerHTML = `<summary>${esc(c.nome)} <span class="qtd">(${itens.length})</span></summary>`;
    const ul = document.createElement('ul');
    ul.className = 'lista';
    det.appendChild(ul);
    det.addEventListener('toggle', () => {
      if (det.open && !ul.childElementCount) itens.forEach((r) => ul.appendChild(itemLista(r, false)));
    });
    divIndice.appendChild(det);
  });

  // ------------------------------------------------------------------
  // Painel: informações dos dados
  // ------------------------------------------------------------------
  const m = D.meta;
  let info = '<table>';
  info += `<tr><td>Área da Zona</td><td>≈ ${m.area_zona_km2.toLocaleString('pt-BR')} km²</td></tr>`;
  if (m.km.estradas) info += `<tr><td>Estradas e caminhos</td><td>≈ ${Math.round(m.km.estradas).toLocaleString('pt-BR')} km</td></tr>`;
  if (m.km.ferrovias) info += `<tr><td>Ferrovias</td><td>≈ ${Math.round(m.km.ferrovias).toLocaleString('pt-BR')} km</td></tr>`;
  info += `<tr><td>Locais com nome</td><td>${indice.length.toLocaleString('pt-BR')}</td></tr>`;
  info += '</table>';
  info += `<p>Fonte: Overture Maps Foundation, release ${esc(m.release)}. Dados gerados em ${esc(m.gerado_em)}.</p>`;
  info += '<table>' + m.fontes.map((x) => `<tr><td>${esc(NOME_FONTE[x.dataset] || x.dataset)} <span>(${esc(x.licenca)})</span></td><td>${x.feicoes.toLocaleString('pt-BR')}</td></tr>`).join('') + '</table>';
  info += '<p>Só entram feições dentro do limite oficial da Zona; linhas e áreas foram recortadas nesse limite.</p>';
  info += '<p>A cobertura do solo (floresta, arbustos, lavoura, áreas alagadas etc.) vem do ESA WorldCover, classificação de imagens de satélite recentes; não representa a vegetação de 1986.</p>';
  info += '<p>As vilas abandonadas não aparecem como localidades nesta fonte; aparecem apenas pelos cemitérios com o nome da vila.</p>';
  info += '<p>A camada "Estabelecimentos" vem do Overture Places sem filtro e inclui itens irrelevantes.</p>';
  info += '<p>Transliterações seguem o padrão oficial ucraniano de 2010; para nomes em russo ou bielorrusso são aproximadas.</p>';
  document.getElementById('info-conteudo').innerHTML = info;

  desenharGrade();
  atualizarRotulos();
})();
