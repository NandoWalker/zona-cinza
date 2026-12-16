"""Gera jogo/dados/terreno.js: grade de terreno do mapa, usada para calcular rotas a pé.

Cada célula da grade vale um código:
    0 = água (rio, lago, represa...): bloqueia a pé
    1 = estrada (as mesmas estradas pintadas no mapa; pontes contam como estrada)
    2 = campo aberto (campo, lavoura, arbusto, solo exposto, área construída)
    3 = floresta
    4 = pântano

Regras da água:
  * área de água (polígono) bloqueia a célula se cobrir pelo menos metade dela;
  * linha de rio (classe "river") bloqueia toda célula por onde passa;
  * riachos, canais, drenos e valas não bloqueiam;
  * estrada comum passa por área de água (aterros na várzea, beira de lago), mas
    não cruza a linha de um rio: isso só pela parte marcada como ponte
    (a ponte é esticada 3 células em cada ponta para encostar na terra firme).

Uso:
    python gerar_terreno.py --entrada <pasta parquet> --projecao ../../jogo/mapa/projecao.json \
        --saida ../../jogo/dados/terreno.js [--celula 8]
"""
import argparse, base64, json, math, zlib

import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely import wkb
from shapely.ops import substring
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("--entrada", required=True)
ap.add_argument("--projecao", required=True)
ap.add_argument("--saida", required=True)
ap.add_argument("--celula", type=int, default=8, help="tamanho da célula em pixels do mapa")
ap.add_argument("--previa", help="opcional: salva uma imagem PNG da grade para conferir")
A = ap.parse_args()

P = json.load(open(A.projecao, encoding="utf-8"))
W, H, LON0, LAT1 = P["W"], P["H"], P["LON0"], P["LAT1"]
PX_X, PX_Y = P["PX_GRAU_X"], P["PX_GRAU_Y"]
C = A.celula
GW, GH = math.ceil(W / C), math.ceil(H / C)
ENT = A.entrada

AGUA, ESTRADA, CAMPO, FLORESTA, PANTANO = 0, 1, 2, 3, 4
ESTRADAS = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "track"}


def proj(coords, escala):
    """lon/lat -> pixel da imagem com 'escala' pixels por pixel do mapa."""
    return [((x - LON0) * PX_X * escala, (LAT1 - y) * PX_Y * escala) for x, y, *_ in coords]


def poligonos(g):
    t = shapely.get_type_id(g)
    if t == 3:
        yield g
    elif t in (6, 7):
        for p in g.geoms:
            yield from poligonos(p)


def linhas(g):
    t = shapely.get_type_id(g)
    if t == 1:
        yield g
    elif t in (5, 7):
        for p in g.geoms:
            yield from linhas(p)


def desenha_poligono(d, g, valor, escala):
    for p in poligonos(g):
        ext = proj(p.exterior.coords, escala)
        if len(ext) >= 3:
            d.polygon(ext, fill=valor)
        for furo in p.interiors:
            pts = proj(furo.coords, escala)
            if len(pts) >= 3:
                d.polygon(pts, fill=None if valor is None else 0)


# ---------------------------------------------------------------- cobertura do solo (na escala da grade)
CLASSE = {"forest": FLORESTA, "wetland": PANTANO}
img = Image.new("L", (GW, GH), CAMPO)
d = ImageDraw.Draw(img)
lc = pq.read_table(f"{ENT}/base_land_cover.parquet", columns=["subtype", "cartography", "geometry"]).to_pylist()
lc = [r for r in lc if ((r.get("cartography") or {}).get("min_zoom") or 0) >= 8]
geoms = sorted(((wkb.loads(r["geometry"]), r["subtype"]) for r in lc), key=lambda gs: -gs[0].area)
del lc
for g, sub in geoms:
    v = CLASSE.get(sub, CAMPO)
    for p in poligonos(g):
        ext = proj(p.exterior.coords, 1 / C)
        if len(ext) >= 3:
            d.polygon(ext, fill=v)
del geoms
grade = np.array(img, dtype=np.uint8)
print("cobertura:", {k: int((grade == v).sum()) for k, v in (("campo", CAMPO), ("floresta", FLORESTA), ("pantano", PANTANO))})

# ---------------------------------------------------------------- água
agua_img = Image.new("L", (W, H), 0)          # áreas de água, na escala do mapa
da = ImageDraw.Draw(agua_img)
rio_img = Image.new("L", (GW, GH), 0)         # linhas de rio, na escala da grade
dr = ImageDraw.Draw(rio_img)
SEM = {"swimming_pool", "spring", "hot_spring", "waterfall", "cape"}
for r in pq.read_table(f"{ENT}/base_water.parquet", columns=["subtype", "class", "geometry"]).to_pylist():
    if r["class"] in SEM:
        continue
    g = wkb.loads(r["geometry"])
    if shapely.get_type_id(g) in (3, 6):
        desenha_poligono(da, g, 255, 1)
    elif r["class"] == "river":
        for ln in linhas(g):
            pts = proj(ln.coords, 1 / C)
            if len(pts) >= 2:
                dr.line(pts, fill=255, width=1)
a = np.asarray(agua_img, dtype=np.uint8)
del agua_img, da
pad = np.zeros((GH * C, GW * C), dtype=np.uint8)
pad[:H, :W] = a
del a
fracao = pad.reshape(GH, C, GW, C).mean(axis=(1, 3)) / 255
del pad
rio = np.asarray(rio_img) > 0
agua = (fracao >= 0.5) | rio
grade[agua] = AGUA
print("células de água:", int(agua.sum()))


# ---------------------------------------------------------------- estradas e pontes
def linha4(pts):
    """Células por onde a linha passa, ligadas pelos lados (sem saltos na diagonal)."""
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        cx, cy = int(math.floor(x0)), int(math.floor(y0))
        ex, ey = int(math.floor(x1)), int(math.floor(y1))
        dx, dy = x1 - x0, y1 - y0
        sx, sy = (1 if dx > 0 else -1), (1 if dy > 0 else -1)
        tx = ((cx + (sx > 0)) - x0) / dx if dx else math.inf
        ty = ((cy + (sy > 0)) - y0) / dy if dy else math.inf
        ddx = abs(1 / dx) if dx else math.inf
        ddy = abs(1 / dy) if dy else math.inf
        out.append((cx, cy))
        n = abs(ex - cx) + abs(ey - cy)
        for _ in range(n):
            if tx < ty:
                cx += sx; tx += ddx
            else:
                cy += sy; ty += ddy
            out.append((cx, cy))
    return out


est_img = Image.new("L", (GW, GH), 0)
de = ImageDraw.Draw(est_img)
pontes = []
n_pontes = 0
for lote in pq.ParquetFile(f"{ENT}/transportation_segment.parquet").iter_batches(
        columns=["subtype", "class", "road_flags", "geometry"], batch_size=50000):
    for r in lote.to_pylist():
        if r["subtype"] != "road" or r["class"] not in ESTRADAS:
            continue
        g = wkb.loads(r["geometry"])
        for ln in linhas(g):
            pts = proj(ln.coords, 1 / C)
            if len(pts) >= 2:
                de.line(pts, fill=255, width=1)
        for f in r.get("road_flags") or []:
            if "is_bridge" not in (f.get("values") or []):
                continue
            entre = f.get("between")
            for ln in linhas(g):
                parte = substring(ln, entre[0], entre[1], normalized=True) if entre else ln
                if shapely.get_type_id(parte) == 1 and len(parte.coords) >= 2:
                    pontes.append(proj(parte.coords, 1 / C))
                    n_pontes += 1
est = np.asarray(est_img) > 0
grade[est & ~rio] = ESTRADA   # estrada passa por área alagada (aterro), mas não pela linha do rio


def prolonga(pts, n):
    """Estica a linha n células em cada ponta, na direção da própria ponte (para encostar na terra)."""
    def ponta(p, q):
        dx, dy = p[0] - q[0], p[1] - q[1]
        d = math.hypot(dx, dy) or 1
        return (p[0] + dx / d * n, p[1] + dy / d * n)
    return [ponta(pts[0], pts[1])] + pts + [ponta(pts[-1], pts[-2])]


EXTRA_PONTE = 3  # células
for pts in pontes:
    for x, y in linha4(prolonga(pts, EXTRA_PONTE)):
        if 0 <= x < GW and 0 <= y < GH:
            grade[y, x] = ESTRADA
print("pontes:", n_pontes)

cont = {nome: int((grade == v).sum()) for nome, v in
        (("agua", AGUA), ("estrada", ESTRADA), ("campo", CAMPO), ("floresta", FLORESTA), ("pantano", PANTANO))}
print("grade", GW, "x", GH, cont)

# ---------------------------------------------------------------- saída
dados = base64.b64encode(zlib.compress(grade.tobytes(), 9)).decode("ascii")
js = (
    "// Gerado por ferramentas/mapa/gerar_terreno.py. Não editar à mão.\n"
    "// Grade de terreno do mapa: 0 água, 1 estrada, 2 campo, 3 floresta, 4 pântano.\n"
    "// 'dados' = bytes da grade (linha por linha, de cima para baixo), comprimidos com zlib, em base64.\n"
    "globalThis.TERRENO_DADOS = " + json.dumps({
        "larg": GW, "alt": GH, "celula": C,
        "lon0": LON0, "lat1": LAT1, "pxGrauX": PX_X, "pxGrauY": PX_Y,
        "dados": dados,
    }, ensure_ascii=False) + ";\n"
)
open(A.saida, "w", encoding="utf-8").write(js)
print("salvo", A.saida, len(js) // 1024, "KB")
if A.previa:
    cores = np.array([[40, 70, 110], [235, 225, 200], [160, 170, 120], [60, 100, 50], [90, 130, 130]], dtype=np.uint8)
    Image.fromarray(cores[grade]).save(A.previa)
