/* Mapa de referência da Zona de Exclusão — Sinal de Vostok.
 * Lê window.DADOS_MAPA (dados.js, gerado por ferramentas/mapa/gerar_dados_mapa.py).
 */
(function () {
  'use strict';

  const D = window.DADOS_MAPA;
  if (!D) {
    document.body.textContent = 'Erro: o arquivo dados.js não foi carregado.';
    return;
  }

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
    { chave: 'divisoes', nome: 'Divisões administrativas', cor: '#b08cd8', visivel: false },
    { chave: 'uso_solo', nome: 'Uso do solo', cor: '#b0875a', visivel: true },
    { chave: 'agua', nome: 'Água', cor: '#3d8fd1', visivel: true },
    { chave: 'construcoes', nome: 'Construções', cor: '#c8bfae', visivel: true },
    { chave: 'estradas', nome: 'Estradas e caminhos', cor: '#f0c674', visivel: true },
    { chave: 'ferrovias', nome: 'Ferrovias', cor: '#e8e8e8', visivel: true },
    { chave: 'infraestrutura', nome: 'Infraestrutura', cor: '#ff9f43', visivel: true },
    { chave: 'localidades', nome: 'Localidades e bairros', cor: '#ffffff', visivel: true },
    { chave: 'estabelecimentos', nome: 'Estabelecimentos (Overture Places)', cor: '#4ecdc4', visivel: true }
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
  const COR_USO = {
    cemetery: '#9b8fb5', developed: '#b0875a', education: '#d8b23a', medical: '#e06666',
    military: '#d0453a', landfill: '#9fbf3a', protected: '#3f9e5a', agriculture: '#7d9a45',
    horticulture: '#7d9a45', recreation: '#4fae7a', park: '#4fae7a', residential: '#a08f7c',
    pedestrian: '#8a8a8a', managed: '#6f8f5f', resource_extraction: '#a67c52',
    construction: '#c49a6c', transportation: '#9a9a9a', religious: '#c39bd3',
    entertainment: '#e67e22', aquaculture: '#3d8fd1', campground: '#4fae7a'
  };
  const ESTRADA = {
    primary: ['#f0c674', 3.2], secondary: ['#e6b35c', 2.6], tertiary: ['#d9c08c', 2.2],
    unclassified: ['#bdb7a8', 1.6], residential: ['#bdb7a8', 1.4], living_street: ['#bdb7a8', 1.2],
    service: ['#9e998c', 1.1], track: ['#a08a62', 1.1, '4 3'], path: ['#8d8d8d', 0.9, '2 3'],
    footway: ['#8d8d8d', 0.8, '2 3'], pedestrian: ['#8d8d8d', 1], steps: ['#8d8d8d', 1, '1 2'],
    bridleway: ['#8d8d8d', 0.8, '2 3'], unknown: ['#9e998c', 1]
  };
  const COR_INFRA = {
    power: '#ffb347', barrier: '#a8a8a8', utility: '#e07b39', bridge: '#e8e8e8', transit: '#4ecdc4',
    transportation: '#cfcfcf', communication: '#ff6b9d', pedestrian: '#bdbdbd', airport: '#7fb3ff',
    tower: '#ff6b9d', water: '#5aa9e6', pier: '#cfcfcf', waste_management: '#9fbf3a', manhole: '#9e9e9e'
  };

  function estilo(cam, f) {
    const p = f.properties;
    const linha = /LineString/.test(f.geometry.type);
    switch (cam) {
      case 'divisoes':
        return { color: '#b08cd8', weight: 1.4, dashArray: '6 4', opacity: 0.9, fill: false };
      case 'uso_solo': {
        const cor = COR_USO[p.sub] || '#7a7a7a';
        if (linha) return { color: cor, weight: 1.6, dashArray: '8 5', opacity: 0.9 };
        return { color: cor, weight: 0.8, opacity: 0.8, fillColor: cor, fillOpacity: 0.28 };
      }
      case 'agua':
        if (linha) {
          const w = p.sub === 'river' ? 2.2 : p.sub === 'stream' ? 1.2 : 0.8;
          return { color: '#3d8fd1', weight: w, opacity: 0.9 };
        }
        return { color: '#3d8fd1', weight: 0.6, opacity: 0.8, fillColor: '#2a6f9f', fillOpacity: 0.65 };
      case 'construcoes':
        return { color: '#e5dccb', weight: 0.5, opacity: 0.9, fillColor: '#c8bfae', fillOpacity: 0.55 };
      case 'estradas': {
        const e = ESTRADA[p.cls] || ESTRADA.unknown;
        return { color: e[0], weight: e[1], dashArray: e[2] || null, opacity: 0.95 };
      }
      case 'ferrovias':
        return { color: '#e8e8e8', weight: 2.2, dashArray: '7 4', opacity: 0.95 };
      case 'infraestrutura': {
        const cor = COR_INFRA[p.sub] || '#ff9f43';
        if (linha) {
          return { color: cor, weight: p.sub === 'power' ? 1 : 0.9, opacity: 0.75,
            dashArray: p.cls === 'cutline' ? '3 4' : null };
        }
        return { color: cor, weight: 0.8, opacity: 0.9, fillColor: cor, fillOpacity: 0.35 };
      }
      default:
        return { color: '#ffffff', weight: 1 };
    }
  }

  function estiloPonto(cam, f) {
    const p = f.properties;
    switch (cam) {
      case 'localidades':
        return { radius: p.sub === 'locality' ? 6 : 4, color: '#000', weight: 1, fillColor: '#ffffff', fillOpacity: 1 };
      case 'estabelecimentos':
        return { radius: 5, color: '#0d3b38', weight: 1, fillColor: '#4ecdc4', fillOpacity: 0.95 };
      case 'infraestrutura': {
        const cor = COR_INFRA[p.sub] || '#ff9f43';
        return { radius: p.cls === 'power_tower' || p.cls === 'power_pole' ? 1.8 : 3, color: cor,
          weight: 0.6, fillColor: cor, fillOpacity: 0.95 };
      }
      default:
        return { radius: 3, color: '#fff', weight: 0.6, fillColor: '#fff', fillOpacity: 0.9 };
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

  const zonaLayer = L.geoJSON(D.zona, {
    renderer,
    interactive: false,
    style: { color: '#e0b040', weight: 2.6, dashArray: '10 6', fill: false, opacity: 1 }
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
    TomTom: 'TomTom'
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

  CAMADAS.forEach((c) => {
    const feats = prepararFeicoes(c.chave, D.camadas[c.chave] || []);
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
    CAMADAS.forEach((c) => mapa.removeLayer(grupos[c.chave]));
    mapa.removeLayer(zonaLayer);
    CAMADAS.forEach((c) => { if (c.visivel) grupos[c.chave].addTo(mapa); });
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
      ctx.strokeStyle = 'rgba(230, 225, 205, 0.10)';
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
    ctx.strokeStyle = 'rgba(240, 235, 215, 0.38)';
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
  labZona.innerHTML = '<span class="cor" style="background:none;border:2px dashed #e0b040"></span><span>Limite da Zona de Exclusão</span>';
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
  info += '<p>As vilas abandonadas não aparecem como localidades nesta fonte; aparecem apenas pelos cemitérios com o nome da vila.</p>';
  info += '<p>A camada "Estabelecimentos" vem do Overture Places sem filtro e inclui itens irrelevantes.</p>';
  info += '<p>Transliterações seguem o padrão oficial ucraniano de 2010; para nomes em russo ou bielorrusso são aproximadas.</p>';
  document.getElementById('info-conteudo').innerHTML = info;

  desenharGrade();
  atualizarRotulos();
})();
