"""Gera jogo/dados/locais.js: todos os locais do mapa do jogo.

De onde vem cada local:
  * cidades, vilas e vilarejos: localidades reais (Overture, divisions);
  * aldeias abandonadas da Zona: posição pelos cemitérios com o nome da aldeia
    (as aldeias evacuadas não existem como localidade nos dados);
  * pontos da lore (usina, Duga, postos de controle, depósitos...): lista fixa
    abaixo, com coordenadas tiradas dos próprios dados;
  * fazendas, estações, fábricas, torres, pedreiras etc.: instalações reais
    (uso do solo e infraestrutura) fora das cidades;
  * riachos, rios, lagos e pântanos: água e cobertura do solo reais;
  * inventados (campo "inventado": 1): cabanas de caçador, acampamentos de
    saqueadores, abrigos e postos de gasolina extras, sorteados com semente fixa
    em terreno coerente (floresta, beira de estrada...).

Uso:
    python gerar_locais.py --entrada <pasta parquet> --dados-mapa ../../mapa/dados.js \
        --projecao ../../jogo/mapa/projecao.json --saida ../../jogo/dados/locais.js
"""
import argparse, collections, json, math, re
import numpy as np
import pyarrow.dataset as ds
import pyarrow.parquet as pq
import shapely
from shapely import wkb
from scipy.spatial import cKDTree

ap = argparse.ArgumentParser()
ap.add_argument("--entrada", required=True)
ap.add_argument("--dados-mapa", required=True)
ap.add_argument("--projecao", required=True)
ap.add_argument("--saida", required=True)
A = ap.parse_args()
ENT = A.entrada
P = json.load(open(A.projecao))
LON0, LON1, LAT0, LAT1 = P["LON0"], P["LON1"], P["LAT0"], P["LAT1"]
KX = 111.32 * math.cos(math.radians((LAT0 + LAT1) / 2))
KY = 110.57
rng = np.random.default_rng(1986)

# ---------------------------------------------------------------- utilidades
TL = {'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e', 'є': 'ie', 'ж': 'zh', 'з': 'z',
      'и': 'y', 'і': 'i', 'ї': 'i', 'й': 'i', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p',
      'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh',
      'щ': 'shch', 'ь': '', 'ю': 'iu', 'я': 'ia', 'ы': 'y', 'э': 'e', 'ё': 'io', 'ъ': '', 'ў': 'u'}
TL_INICIO = {'є': 'ye', 'ї': 'yi', 'й': 'y', 'ю': 'yu', 'я': 'ya', 'ё': 'yo'}
APOS = "'’ʼ`"

def translit(s):
    """Transliteração oficial do ucraniano (2010); para bielorrusso/russo, aproximada."""
    if not s:
        return s
    out = []
    for i, c in enumerate(s):
        lo = c.lower()
        if c in APOS:
            continue
        if lo not in TL:
            out.append(c); continue
        j = i - 1
        while j >= 0 and s[j] in APOS:
            j -= 1
        inicio = j < 0 or not s[j].isalpha()
        t = (TL_INICIO.get(lo) if inicio else None) or TL[lo]
        if lo == 'г' and j >= 0 and s[j].lower() == 'з':
            t = 'gh'
        if c != lo and t:
            t = t[0].upper() + t[1:]
        out.append(t)
    return "".join(out)

def nome_de(r, pais=None):
    n = r.get("names") or {}
    prim = n.get("primary")
    if pais == "BY":
        en = dict(n.get("common") or []).get("en")
        if en:
            return en
    return translit(prim) if prim else None

def km(lon, lat):
    return np.asarray(lon) * KX, np.asarray(lat) * KY

def area_km2(g):
    return shapely.transform(g, lambda c: c * [KX, KY]).area

def dentro_mapa(lon, lat, margem_km=0.8):
    return (LON0 + margem_km / KX <= lon <= LON1 - margem_km / KX and
            LAT0 + margem_km / KY <= lat <= LAT1 - margem_km / KY)

def ler(nome, colunas=None, filtro=None):
    d = ds.dataset(f"{ENT}/{nome}.parquet", format="parquet")
    return d.to_table(columns=colunas, filter=filtro).to_pylist()

txt = open(A.dados_mapa, encoding="utf-8").read()
txt = txt[txt.index("window.DADOS_MAPA = ") + len("window.DADOS_MAPA = "):].rstrip().rstrip(";")
ZONA = shapely.from_geojson(json.dumps(json.loads(txt)["zona"]["geometry"]))
USO = ler("base_land_use", ["names", "subtype", "class", "geometry"])
RESERVA = next(wkb.loads(r["geometry"]) for r in USO
               if (r.get("names") or {}).get("primary") == "Палескі радыяцыйна-экалагічны запаведнік")
shapely.prepare(ZONA); shapely.prepare(RESERVA)

def na_zona(lon, lat):
    return bool(shapely.contains_xy(ZONA, lon, lat) or shapely.contains_xy(RESERVA, lon, lat))

# ---------------------------------------------------------------- registro dos locais
class Registro:
    CEL = 3.0  # km

    def __init__(self):
        self.locais = []
        self.grade = collections.defaultdict(list)
        self.assent = []            # (x, y, raio_exclusao, nome)
        self.cont_tipo = collections.Counter()
        self.nomes = collections.Counter()

    def _celula(self, x, y):
        return int(x // self.CEL), int(y // self.CEL)

    def vizinhos(self, x, y, r):
        cx, cy = self._celula(x, y); n = int(math.ceil(r / self.CEL))
        for i in range(cx - n, cx + n + 1):
            for j in range(cy - n, cy + n + 1):
                for k in self.grade.get((i, j), ()):
                    l = self.locais[k]
                    if math.hypot(l["_x"] - x, l["_y"] - y) < r:
                        yield l

    def livre(self, lon, lat, tipo, r_mesmo, r_qualquer=1.0):
        x, y = km(lon, lat)
        for l in self.vizinhos(x, y, max(r_mesmo, r_qualquer, 7.0)):
            d = math.hypot(l["_x"] - x, l["_y"] - y)
            if d < r_qualquer or (l["tipo"] == tipo and d < r_mesmo):
                return False
            if l.get("_raio") and d < l["_raio"]:
                return False
        return True

    def add(self, nome, tipo, lon, lat, nivel=None, original=None, desc=None, raio=None,
            inventado=False, id_=None):
        x, y = km(lon, lat)
        self.cont_tipo[tipo] += 1
        id_ = id_ or ID_FIXO.get((tipo, original))
        loc = {"id": id_ or f"{tipo}-{self.cont_tipo[tipo]:04d}", "nome": nome, "tipo": tipo,
               "lat": round(float(lat), 5), "lon": round(float(lon), 5)}
        if nivel:
            loc["nivel"] = nivel
        if original:
            loc["original"] = original
        if desc:
            loc["desc"] = desc
        if na_zona(lon, lat):
            loc["zona"] = 1
        if inventado:
            loc["inventado"] = 1
        loc["_x"], loc["_y"], loc["_raio"] = float(x), float(y), raio
        self.grade[self._celula(x, y)].append(len(self.locais))
        self.locais.append(loc)
        self.nomes[nome] += 1
        return loc

    def perto(self, lon, lat):
        """Nome do assentamento mais próximo (para batizar os locais genéricos)."""
        if not hasattr(self, "_kd"):
            pts = [(l["_x"], l["_y"]) for l in self.locais if l["tipo"] in ASSENT]
            self._kd_nomes = [l["nome"] for l in self.locais if l["tipo"] in ASSENT]
            self._kd = cKDTree(pts)
        x, y = km(lon, lat)
        return self._kd_nomes[self._kd.query([x, y])[1]]

    def nome_generico(self, curto, lon, lat):
        base = f"{curto} de {self.perto(lon, lat)}"
        n = self.nomes[base] + 1
        return base if n == 1 else f"{base} {['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][min(n, 10)]}"

ASSENT = {"cidade", "cidade_fantasma", "vila", "vilarejo", "aldeia_abandonada"}
R = Registro()

# ---------------------------------------------------------------- 1. pontos da lore (coordenadas dos dados)
# Lugares únicos que vêm dos dados (não da lista abaixo): id fixo, usado em jogo/dados/unicos.js.
ID_FIXO = {
    ("cidade_fantasma", "Поліське"): "poliske",
    ("cidade", "Славутич"): "slavutych",
    ("cidade", "Чернігів"): "chernihiv",
    ("aldeia_abandonada", "Залісся"): "zalissia",
    ("aldeia_abandonada", "Паришів"): "paryshiv",
}

ESPECIAIS = [
    ("usina", "Usina de Chornobyl", "usina", 51.38960, 30.10422, 1, "Чорнобильська АЕС",
     "Usina nuclear onde o reator 4 explodiu em 26 de abril de 1986."),
    ("prypiat", "Prypiat", "cidade_fantasma", 51.40597, 30.05740, 1, "Прип’ять",
     "Cidade dos trabalhadores da usina, evacuada em 27 de abril de 1986."),
    ("chornobyl", "Chornobyl", "cidade", 51.27055, 30.21956, 1, "Чорнобиль",
     "Cidade que dá nome à usina."),
    ("duga", "Duga-1", "radar", 51.30464, 30.06561, 1, "Дуга",
     "Radar soviético gigante, com a cidade militar Chornobyl-2 ao lado."),
    ("floresta-vermelha", "Floresta Vermelha", "floresta_vermelha", 51.38329, 30.06299, 2, "Рудий ліс",
     "Pinheiros que ficaram vermelhos e morreram com a radiação de 1986."),
    ("lago-resfriamento", "Lago de resfriamento", "lago", 51.36664, 30.15747, 2, "Став-охолоджувач ЧАЕС",
     "Reservatório que resfriava os reatores da usina."),
    ("kopachi", "Kopachi", "aldeia_abandonada", 51.34856, 30.13167, 2, "Копачі",
     "Aldeia demolida e enterrada depois do acidente. Só o jardim de infância ficou de pé."),
    ("deposito-buriakivka", "Depósito Buriakivka", "deposito_radioativo", 51.33205, 29.91420, 2, "ПЗРВ «Буряківка»", None),
    ("complexo-vektor", "Complexo Vektor", "deposito_radioativo", 51.33908, 29.94554, 2, "Вектор", None),
    ("deposito-pidlisnyi", "Depósito Pidlisnyi", "deposito_radioativo", 51.40384, 30.09410, 2, "ПЗРВ «Підлісний»", None),
    ("cemiterio-rozsokha", "Cemitério de veículos de Rozsokha", "cemiterio_veiculos", 51.15465, 29.98207, 2,
     "Цвинтар техніки", "Veículos usados na limpeza de 1986, deixados para trás."),
    ("maquinas-agricolas", "Máquinas agrícolas abandonadas", "cemiterio_veiculos", 51.42026, 30.16503, 3,
     "Залишки сільгосптехніки", None),
    ("garagem-chornobyl", "Antiga garagem de transportes", "cemiterio_veiculos", 51.25960, 30.18206, 3,
     "Колишнє автотранспортне підприємство", None),
    ("estacao-yaniv", "Estação Yaniv", "estacao_trem", 51.39436, 30.05769, 2, "Станція «Янів»", None),
    ("posto-leliv", "Posto Leliv", "posto_controle", 51.29798, 30.18794, 2, "КПП Лелів", None),
    ("posto-dytiatky", "Posto Dytiatky", "posto_controle", 51.11797, 30.12197, 2, "КПП Дитятки",
     "Entrada principal da Zona, na estrada que vem de Kyiv."),
    ("posto-zelenyi-mys", "Posto Zelenyi Mys", "posto_controle", 51.08867, 30.38979, 2, "КПП «Зелений мис»", None),
    ("posto-stari-sokoly", "Posto Stari Sokoly", "posto_controle", 51.13242, 29.91794, 2, "КПП «Старі Соколи»", None),
    ("posto-poliske", "Posto Poliske-1", "posto_controle", 51.22635, 29.41737, 2, "КПП «Поліське-1»", None),
    ("posto-nyvky", "Posto Nyvky", "posto_controle", 51.34130, 29.12612, 2, "КПП «Нивки»", None),
    ("posto-radyn", "Posto Radyn", "posto_controle", 51.68028, 30.03459, 2, "КПП «Радин»", "Posto abandonado."),
    ("posto-maidan", "Posto Maidan", "posto_controle", 51.72335, 29.94483, 2, "КПП Майдан", None),
    ("posto-ostrohliady", "Posto Ostrohliady", "posto_controle", 51.77235, 30.12805, 2, "КПП Острогляды", None),
    ("posto-fronteira-narowlya", "Posto da zona de fronteira", "posto_controle", 51.71271, 29.51465, 2,
     "КПП прымежнай зоны", None),
    ("posto-aliaksandrauka", "Posto de fronteira Aliaksandrauka", "posto_controle", 51.43684, 29.49012, 2,
     "Пункт пропуску Аляксандраўка", None),
    ("posto-kamaryn", "Posto de fronteira Kamaryn", "posto_controle", 51.38099, 30.60535, 2,
     "Пункт пропуску Камарын", None),
    ("fronteira-khamenki", "Posto de fronteira Khamenki", "base_militar", 51.68610, 29.15310, 2,
     "Памежныя заставы «Роза Люксембург», «Хаменкі»", None),
    ("estacao-babchin", "Estação Babchin", "bombeiros", 51.78650, 30.00140, 2, "ПХС Бабчин", None),
    ("aerodromo-shestovytsia", "Aeródromo Shestovytsia", "aerodromo", 51.40548, 31.15106, 2,
     "Аеропорт «Шестовиця»", None),
]
for id_, nome, tipo, lat, lon, nivel, orig, desc in ESPECIAIS:
    raio = {"cidade_fantasma": 2.5, "cidade": 2.0, "usina": 1.5}.get(tipo)
    R.add(nome, tipo, lon, lat, nivel, orig, desc, raio=raio, id_=id_)
NOMES_ESPECIAIS = {e[6] for e in ESPECIAIS}

# ---------------------------------------------------------------- 2. localidades reais
cont = collections.Counter()
for r in ler("divisions_division", ["names", "subtype", "class", "country", "population", "geometry"]):
    if r["subtype"] != "locality" or r["class"] not in ("city", "town", "village", "hamlet"):
        continue
    g = wkb.loads(r["geometry"])
    if not dentro_mapa(g.x, g.y):
        continue
    prim = (r.get("names") or {}).get("primary")
    if prim in ("Чорнобиль", "Прип’ять"):
        continue
    cls, pop = r["class"], r.get("population") or 0
    nome = nome_de(r, r["country"]) or prim
    if na_zona(g.x, g.y):
        tipo, nivel, raio = "aldeia_abandonada", None, 1.2
    elif cls == "city":
        tipo, nivel, raio = "cidade", 1, 6.0
    elif cls == "town" and pop >= 5000:
        tipo, nivel, raio = "cidade", 1, 3.0
    elif cls == "town":
        tipo, nivel, raio = "vila", 1, 2.0
    elif cls == "village":
        tipo, nivel, raio = "vila", None, 1.2
    else:
        tipo, nivel, raio = "vilarejo", None, 0.8
    R.add(nome, tipo, g.x, g.y, nivel, prim, raio=raio)
    cont[tipo] += 1
print("localidades:", dict(cont))

# ---------------------------------------------------------------- 3. aldeias abandonadas da Zona (pelos cemitérios)
CEMITERIOS = {
    'Володимирівське кладовище': 'Володимирівка', 'Становищенське кладовище': 'Становище',
    'Денисовицьке кладовище': 'Денисовичі', 'Рудьківське кладовище': 'Рудьки',
    'Товстоліське кладовище': 'Товстий Ліс', 'Річицьке кладовище': 'Річиця',
    'Буряківське кладовище': 'Буряківка', 'Бенівське кладовище': 'Бенівка',
    'Старошепелицьке кладовище': 'Старі Шепеличі', 'Новошепелицьке кладовище': 'Нові Шепеличі',
    'Цвинтар села Підлісне': 'Підлісне', 'Машівське кладовище': 'Машеве',
    'Краснянське кладовище': 'Красне', 'Цвинтар села Нагірці': 'Нагірці',
    'Зимовищенське кладовище': 'Зимовище', 'Кривогірське кладовище': 'Крива Гора',
    'Старосільське кладовище': 'Старосілля', 'Лелівське кладовище': 'Лелів',
    'Запільське кладовище': 'Запілля', 'Копачівське кладовище': 'Копачі',
    'Чистогалівське кладовище': 'Чистогалівка', 'Корогодське кладовище': 'Корогод',
    'Новосілківське кладовище': 'Новосілки', 'Іловницьке кладовище': 'Іловниця',
    'Андріївське кладовище': 'Андріївка', 'Черевацьке кладовище': 'Черевач',
    'Ямпільське кладовище': 'Ямпіль', 'Заліське кладовище': 'Залісся',
    'Терехівське кладовище': 'Терехи', 'Розсохівське кладовище': 'Розсоха',
    'Бичківське кладовище': 'Бички', 'Замошнянське кладовище': 'Замошня',
    'Глинківське кладовище': 'Глинка', 'Стечанське (Вербівське) кладовище': 'Стечанка',
    "Роз'їждженське кладовище": "Роз'їждже", 'Іллінецьке кладовище': 'Іллінці',
    'Рудня-Іллінецьке кладовище': 'Рудня-Іллінецька', 'Бовищенське кладовище': 'Бовище',
    "Луб'янське кладовище": "Луб'янка", 'Дібровське кладовище': 'Діброва',
    'Варовицьке кладовище': 'Варовичі', 'Мартиновицьке кладовище': 'Мартиновичі',
    'Веснянське кладовище': 'Весняне', 'Кливинське кладовище': 'Кливини',
    'Будо-Варовицьке кладовище': 'Буда-Варовичі', 'Ковшилівське кладовище': 'Ковшилівка',
    'Рудня-Грезлянське кладовище': 'Рудня-Грезлянська', 'Грезлянське кладовище': 'Грезля',
    'Олексіївське кладовище': 'Олексіївка', 'Поліське кладовище': 'Поліське',
    'Жовтневе кладовище': 'Жовтневе', 'Шевченківське кладовище': 'Шевченкове',
    'Ясенське кладовище': 'Ясень', 'Ново Марківське кладовище': 'Новомарківка',
    'Боберське кладовище': 'Бобер', 'Купуватське кладовище': 'Купувате',
    'Опачицьке кладовище': 'Опачичі', 'Плютовищенське кладовище': 'Плютовище',
    'Паришівське кладовище': 'Паришів',
}
f_zona = ((ds.field("bbox", "xmin") >= 29.2) & (ds.field("bbox", "xmax") <= 30.8) &
          (ds.field("bbox", "ymin") >= 50.9) & (ds.field("bbox", "ymax") <= 51.7))
bb = ds.dataset(f"{ENT}/buildings_building.parquet", format="parquet").to_table(columns=["bbox"], filter=f_zona)
bb = bb.column("bbox").combine_chunks()
blon = (np.asarray(bb.field("xmin")) + np.asarray(bb.field("xmax"))) / 2
blat = (np.asarray(bb.field("ymin")) + np.asarray(bb.field("ymax"))) / 2
kd_pred = cKDTree(np.column_stack(km(blon, blat)))
feitos = {"Копачі"}
n_ald = 0
for r in USO:
    nome_c = (r.get("names") or {}).get("primary")
    vila = CEMITERIOS.get(nome_c)
    if not vila or vila in feitos:
        continue
    p = wkb.loads(r["geometry"]).representative_point()
    if not na_zona(p.x, p.y):
        continue
    perto_ = kd_pred.query_ball_point(np.column_stack(km(p.x, p.y))[0], 1.0)
    lon, lat = (float(blon[perto_].mean()), float(blat[perto_].mean())) if len(perto_) >= 5 else (p.x, p.y)
    feitos.add(vila)
    if vila == "Поліське":
        R.add("Poliske", "cidade_fantasma", lon, lat, 1, vila, "Cidade evacuada por causa da radiação.", raio=2.0)
    else:
        R.add(translit(vila), "aldeia_abandonada", lon, lat, None, vila, raio=1.2)
    n_ald += 1
print("aldeias abandonadas pelos cemitérios:", n_ald)

# ---------------------------------------------------------------- 4. instalações reais
CURTO = {"fazenda": "Fazenda", "fabrica": "Fábrica", "subestacao": "Subestação", "torre_radio": "Torre de rádio",
         "torre_vigia": "Torre de vigia", "lixao": "Lixão", "pedreira": "Pedreira", "madeireira": "Madeireira",
         "colonia_ferias": "Colônia de férias", "hospital": "Hospital", "base_militar": "Base militar",
         "posto_gasolina": "Posto de gasolina", "porto": "Porto", "aerodromo": "Aeródromo",
         "riacho": "Riacho", "rio": "Rio", "lago": "Lago", "pantano": "Pântano", "cabana_cacador": "Cabana de caçador",
         "acampamento_saqueadores": "Saqueadores", "bunker": "Abrigo", "posto_controle": "Posto de controle",
         "estacao_trem": "Estação"}

def candidatos(lista, tipo, r_mesmo, nivel=None, nome_fn=None, r_qualquer=1.0, inventado=False, limite=None):
    """lista: [(lon, lat, original)]; aceita na ordem dada, respeitando as distâncias."""
    n = 0
    for lon, lat, orig in lista:
        if limite and n >= limite:
            break
        if not dentro_mapa(lon, lat) or not R.livre(lon, lat, tipo, r_mesmo, r_qualquer):
            continue
        nome = (nome_fn(lon, lat, orig) if nome_fn else None) or R.nome_generico(CURTO[tipo], lon, lat)
        R.add(nome, tipo, lon, lat, nivel, orig, inventado=inventado)
        n += 1
    return n

def embaralha(lista):
    idx = rng.permutation(len(lista))
    return [lista[i] for i in idx]

def ponto_uso(sub=None, cls=None, area_min=0.0, area_max=1e9, excluir=None):
    out = []
    for r in USO:
        if (sub and r["subtype"] not in sub) or (cls and r["class"] not in cls):
            continue
        nome = (r.get("names") or {}).get("primary")
        if excluir and nome and re.search(excluir, nome):
            continue
        g = wkb.loads(r["geometry"])
        if shapely.get_type_id(g) not in (3, 6):
            continue
        a = area_km2(g)
        if a < area_min or a > area_max:
            continue
        p = g.representative_point()
        out.append((p.x, p.y, nome))
    return embaralha(out)

INF = ler("base_infrastructure", ["names", "subtype", "class", "geometry"])
def ponto_inf(sub, cls):
    out = []
    for r in INF:
        if r["subtype"] == sub and r["class"] in cls:
            p = wkb.loads(r["geometry"]).representative_point()
            out.append((p.x, p.y, (r.get("names") or {}).get("primary")))
    return embaralha(out)

def limpa_estacao(lon, lat, orig):
    if not orig:
        return None
    n = re.sub(r"(?i)(залізнична\s+)?(станція|ст\.|платформа|зупинний пункт|з\.п\.|о\.п\.)", "", orig)
    n = n.strip(" «»\"'.,-")
    if not n or re.search(r"\d", n) or len(n) > 22:
        return None
    return "Estação " + translit(n)

stats = collections.OrderedDict()
stats["posto_controle"] = candidatos(ponto_inf("barrier", ("border_control",)), "posto_controle", 4.0)
stats["estacao_trem"] = candidatos(ponto_inf("transit", ("railway_station",)), "estacao_trem", 3.0, None, limpa_estacao)
stats["estacao_trem"] += candidatos(ponto_inf("transit", ("railway_halt",)), "estacao_trem", 3.0, 4, limpa_estacao)
stats["base_militar"] = candidatos(ponto_uso(("military",), area_max=50), "base_militar", 4.0)
stats["aerodromo"] = candidatos(ponto_inf("airport", ("airport",)), "aerodromo", 6.0)
stats["porto"] = candidatos([p for p in ponto_inf("transit", ("ferry_terminal",)) if p[2]], "porto", 5.0)
stats["torre_vigia"] = candidatos(ponto_inf("tower", ("observation",)), "torre_vigia", 4.0)
stats["torre_radio"] = candidatos(ponto_inf("communication", ("communication_tower",)), "torre_radio", 6.0)
stats["subestacao"] = candidatos(ponto_inf("power", ("substation",)), "subestacao", 6.0)
stats["lixao"] = candidatos(ponto_uso(("landfill",), excluir=r"ПТЛРВ|ПЗРВ|техніки|радіоакт"), "lixao", 5.0)
stats["pedreira"] = candidatos(ponto_uso(("resource_extraction",), ("quarry",)), "pedreira", 4.0)
stats["madeireira"] = candidatos(ponto_uso(("resource_extraction",), ("logging",)), "madeireira", 4.0)
stats["colonia_ferias"] = candidatos(ponto_uso(("recreation", "campground"), ("resort", "camp_site")), "colonia_ferias", 4.0)
stats["hospital"] = candidatos(ponto_uso(("medical",), ("hospital",)), "hospital", 5.0)
stats["fabrica"] = candidatos(ponto_uso(("developed",), ("industrial", "works"), area_min=0.02), "fabrica", 3.0)
stats["fazenda"] = candidatos(ponto_uso(("agriculture",), ("farmyard",)), "fazenda", 2.5)
PL = ler("places_place", ["basic_category", "geometry"])
postos = embaralha([(wkb.loads(r["geometry"]).x, wkb.loads(r["geometry"]).y, None) for r in PL
                    if r.get("basic_category") in ("gas_station", "fuel_station", "petrol_station")])
stats["posto_gasolina"] = candidatos(postos, "posto_gasolina", 5.0)

# ---------------------------------------------------------------- 5. água e pântano
AG = ler("base_water", ["names", "subtype", "class", "geometry"])
lagos, rios, riachos = [], [], []
for r in AG:
    g = wkb.loads(r["geometry"]); nome = (r.get("names") or {}).get("primary")
    t = shapely.get_type_id(g)
    if t in (3, 6) and r["subtype"] in ("lake", "pond", "reservoir"):
        a = area_km2(g)
        if a >= 0.05:
            p = g.representative_point(); lagos.append((p.x, p.y, nome, a))
    elif t in (1, 5) and r["class"] in ("river", "stream"):
        gk = shapely.transform(g, lambda c: c * [KX, KY])
        passo = 4.0 if r["class"] == "river" else 1.5
        comp = gk.length
        if comp < (0.5 if r["class"] == "river" else 2.0):
            continue
        for d in np.arange(rng.uniform(0, passo), comp, passo):
            p = gk.interpolate(d)
            (rios if r["class"] == "river" else riachos).append((p.x / KX, p.y / KY, nome))
lagos.sort(key=lambda l: -l[3])
def nome_lago(lon, lat, orig):
    return translit(orig) if orig else None
stats["lago"] = candidatos([(x, y, n) for x, y, n, a in lagos if n and a >= 1.0], "lago", 3.0, 3, nome_lago)
stats["lago"] += candidatos([(x, y, n) for x, y, n, a in lagos], "lago", 3.0, None, nome_lago)
stats["rio"] = candidatos(embaralha(rios), "rio", 12.0, None, lambda lo, la, o: ("Rio " + translit(o)) if o else None)
stats["riacho"] = candidatos(embaralha(riachos), "riacho", 5.0, None,
                             lambda lo, la, o: ("Riacho " + translit(o)) if o and len(o) < 20 else None)
LC = ler("base_land_cover", ["subtype", "geometry", "cartography"])
LC = [r for r in LC if ((r.get("cartography") or {}).get("min_zoom") or 0) >= 8]
pantanos = []
florestas = []
for r in LC:
    if r["subtype"] == "wetland":
        g = wkb.loads(r["geometry"])
        if area_km2(g) >= 0.5:
            p = g.representative_point(); pantanos.append((p.x, p.y, None))
    elif r["subtype"] == "forest":
        florestas.append(wkb.loads(r["geometry"]))
stats["pantano"] = candidatos(embaralha(pantanos), "pantano", 7.0)

# ---------------------------------------------------------------- 6. inventados
arvore_fl = shapely.STRtree(florestas)
def na_floresta(lon, lat):
    pts = shapely.points(lon, lat)
    res = arvore_fl.query(pts, predicate="within")
    ok = np.zeros(len(lon), bool); ok[np.unique(res[0])] = True
    return ok

vias_maiores, vias_todas = [], []
for lote in pq.ParquetFile(f"{ENT}/transportation_segment.parquet").iter_batches(
        columns=["geometry", "subtype", "class"], batch_size=50000):
    for r in lote.to_pylist():
        if r["subtype"] != "road":
            continue
        c = r["class"]
        if c not in ("motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential"):
            continue
        g = wkb.loads(r["geometry"])
        gk = shapely.transform(g, lambda cc: cc * [KX, KY])
        xy = shapely.get_coordinates(shapely.line_interpolate_point(gk, np.arange(0, gk.length + 0.2, 0.2)))
        vias_todas.extend(map(tuple, xy))
        if c in ("trunk", "primary", "secondary"):
            vias_maiores.extend(map(tuple, xy))
kd_vias = cKDTree(np.array(vias_todas))
kd_maiores = cKDTree(np.array(vias_maiores))
assent_xy = np.array([(l["_x"], l["_y"]) for l in R.locais if l["tipo"] in ASSENT])
kd_assent = cKDTree(assent_xy)
USINA = km(30.10422, 51.38960)

N = 60000
clon = rng.uniform(LON0, LON1, N); clat = rng.uniform(LAT0, LAT1, N)
cx, cy = km(clon, clat); cxy = np.column_stack([cx, cy])
fl = na_floresta(clon, clat)
d_via = kd_vias.query(cxy)[0]
d_maior = kd_maiores.query(cxy)[0]
d_ass = kd_assent.query(cxy)[0]
d_usina = np.hypot(cx - USINA[0], cy - USINA[1])

def escolhe(mascara):
    idx = np.nonzero(mascara)[0]
    return [(float(clon[i]), float(clat[i]), None) for i in idx]

stats["cabana_cacador"] = candidatos(escolhe(fl & (d_via > 1.2) & (d_ass > 2.5)), "cabana_cacador", 11.0, inventado=True)
saq = fl & (d_maior > 0.3) & (d_maior < 1.5) & (d_ass > 2.5) & ((d_usina < 40) | (rng.random(N) < 0.5))
stats["acampamento_saqueadores"] = candidatos(escolhe(saq), "acampamento_saqueadores", 13.0, inventado=True)
stats["bunker"] = candidatos(escolhe(fl & (d_usina < 35) & (d_ass > 2.0)), "bunker", 9.0, inventado=True, limite=12)
gas = np.column_stack([np.array(vias_maiores)[:, 0] / KX, np.array(vias_maiores)[:, 1] / KY])
gas = gas[rng.permutation(len(gas))[:20000]]
gx, gy = km(gas[:, 0], gas[:, 1])
dg = kd_assent.query(np.column_stack([gx, gy]))[0]
gas = [(float(a), float(b), None) for (a, b), d in zip(gas, dg) if 0.8 < d < 4.0]
stats["posto_gasolina"] += candidatos(gas, "posto_gasolina", 12.0, inventado=True)

print("pontos por tipo:", dict(stats))

# ---------------------------------------------------------------- saída
locais = []
for l in R.locais:
    l = {k: v for k, v in l.items() if not k.startswith("_")}
    locais.append(l)
cont = collections.Counter(l["tipo"] for l in locais)
print("total:", len(locais), "| inventados:", sum(1 for l in locais if l.get("inventado")))
print(sorted(cont.items(), key=lambda kv: -kv[1]))
with open(A.saida, "w", encoding="utf-8") as f:
    f.write("// Gerado por ferramentas/mapa/gerar_locais.py. Não editar à mão: rode o script de novo.\n")
    f.write("// nivel ausente = nível padrão do tipo (tipos.js). zona: 1 = dentro da Zona de Exclusão\n")
    f.write("// ou da reserva bielorrussa. inventado: 1 = local criado para o jogo (não existe nos dados).\n")
    f.write("globalThis.LOCAIS = [\n")
    f.write(",\n".join(json.dumps(l, ensure_ascii=False, separators=(",", ":")) for l in locais))
    f.write("\n];\n")
