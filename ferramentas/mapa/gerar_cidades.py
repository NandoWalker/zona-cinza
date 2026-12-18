"""Gera jogo/dados/cidades.js: a planta de cada cidade, vila e vilarejo do jogo
(ruas e prédios reais, dentro do raio em que o Procurar reconhece o local).

Para cada assentamento de jogo/dados/locais.js:
  * prédios: contornos reais (Overture buildings) a até RAIO_PREDIO do centro,
    escolhidos pelo tamanho e pela proximidade do centro (os maiores e mais
    centrais primeiro), até MAX_PREDIOS; se os dados tiverem menos prédios que
    isso, completa com casas retangulares ao longo das ruas;
  * ruas: segmentos de rua reais (Overture transportation) cortados no raio.

Coordenadas em metros em relação ao centro do local (x = leste, y = norte).
Formato:
    CIDADES[id] = { p: [[cx, cy, x1, y1, x2, y2, ...], ...],   # prédios: ponto interno + contorno
                    r: [[k, x1, y1, x2, y2, ...], ...] }       # ruas: k = 0 principal, 1 comum, 2 secundária

Uso:
    python gerar_cidades.py --entrada <pasta parquet x4> --locais ../../jogo/dados/locais.js \
        --saida ../../jogo/dados/cidades.js
"""
import argparse
import json
import math

import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon
from scipy.spatial import cKDTree

TIPOS_ASSENTAMENTO = {"cidade", "cidade_fantasma", "vila", "vilarejo", "aldeia_abandonada"}
RAIO_PREDIO = 440.0     # m (o Procurar reconhece o local a até 480 m)
RAIO_RUA = 520.0        # m
MAX_PREDIOS = 16
AREA_MIN = 35.0         # m²
M_GRAU = 111195.0

CLASSE_RUA = {
    "motorway": 0, "trunk": 0, "primary": 0, "secondary": 0,
    "tertiary": 1, "residential": 1, "unclassified": 1, "living_street": 1,
    "service": 2, "track": 2, "pedestrian": 2, "unknown": 2,
}


def ler_locais(caminho):
    locais = []
    for linha in open(caminho, encoding="utf-8"):
        linha = linha.strip().rstrip(",")
        if linha.startswith("{"):
            l = json.loads(linha)
            if l["tipo"] in TIPOS_ASSENTAMENTO:
                locais.append(l)
    return locais


def para_metros(geom, lat0, lon0):
    kx = M_GRAU * math.cos(math.radians(lat0))
    return shapely.transform(geom, lambda c: np.column_stack(((c[:, 0] - lon0) * kx, (c[:, 1] - lat0) * M_GRAU)))


def contorno(poly):
    for tol in (0.8, 1.5, 3.0, 6.0):
        p = poly.simplify(tol, preserve_topology=True)
        if p.is_empty or p.geom_type != "Polygon":
            continue
        cs = list(p.exterior.coords)[:-1]
        if len(cs) <= 16:
            return cs
    r = poly.minimum_rotated_rectangle
    return list(r.exterior.coords)[:-1]


def casas_ao_longo_das_ruas(ruas_m, ocupado, faltam):
    """Casas retangulares (12 x 9 m) dos dois lados das ruas, começando perto do centro."""
    cand = []
    for k, ln in ruas_m:
        if ln.length < 20:
            continue
        d = 10.0
        while d < ln.length - 10:
            a, b = ln.interpolate(d - 1), ln.interpolate(d + 1)
            ang = math.atan2(b.y - a.y, b.x - a.x)
            p = ln.interpolate(d)
            for lado in (1, -1):
                off = 16.0 if k < 2 else 13.0
                cx = p.x - math.sin(ang) * off * lado
                cy = p.y + math.cos(ang) * off * lado
                cand.append((math.hypot(cx, cy), cx, cy, ang))
            d += 34.0
    if not cand:  # sem ruas: anel em volta do centro
        for i in range(40):
            r = 30.0 + 9.0 * i
            ang = i * 2.399963
            cand.append((r, r * math.cos(ang), r * math.sin(ang), ang))
    cand.sort()
    novas = []
    for dist, cx, cy, ang in cand:
        if len(novas) >= faltam:
            break
        if dist > RAIO_PREDIO - 15:
            continue
        casa = affinity.rotate(Polygon([(-6, -4.5), (6, -4.5), (6, 4.5), (-6, 4.5)]), ang, use_radians=True)
        casa = affinity.translate(casa, cx, cy)
        if any(casa.buffer(4).intersects(o) for o in ocupado):
            continue
        ocupado.append(casa)
        novas.append(casa)
    return novas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entrada", required=True)
    ap.add_argument("--locais", required=True)
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()

    locais = ler_locais(a.locais)
    lat_m = np.mean([l["lat"] for l in locais])
    kx_g = M_GRAU * math.cos(math.radians(lat_m))

    # prédios: índice pelos centros das caixas
    tb = pq.read_table(f"{a.entrada}/buildings_building.parquet", columns=["geometry", "bbox"])
    bb = tb.column("bbox").combine_chunks()
    bx = (np.asarray(bb.field("xmin")) + np.asarray(bb.field("xmax"))) / 2
    by = (np.asarray(bb.field("ymin")) + np.asarray(bb.field("ymax"))) / 2
    geo_b = tb.column("geometry")
    arvore_b = cKDTree(np.column_stack((bx * kx_g, by * M_GRAU)))

    # ruas
    ts = pq.read_table(f"{a.entrada}/transportation_segment.parquet", columns=["geometry", "subtype", "class"])
    sub = ts.column("subtype").to_pylist()
    cls = ts.column("class").to_pylist()
    idx_rua = [i for i in range(len(sub)) if sub[i] == "road" and (cls[i] or "unknown") in CLASSE_RUA]
    geo_r = shapely.from_wkb([ts.column("geometry")[i].as_py() for i in idx_rua])
    k_r = [CLASSE_RUA[cls[i] or "unknown"] for i in idx_rua]
    arvore_r = shapely.STRtree(geo_r)

    saida, total_p, total_sint = {}, 0, 0
    for l in locais:
        lat0, lon0 = l["lat"], l["lon"]
        circ_p = Point(0, 0).buffer(RAIO_PREDIO, 48)
        circ_r = Point(0, 0).buffer(RAIO_RUA, 48)

        # ruas do local
        dlon = RAIO_RUA / (M_GRAU * math.cos(math.radians(lat0)))
        dlat = RAIO_RUA / M_GRAU
        caixa = shapely.box(lon0 - dlon, lat0 - dlat, lon0 + dlon, lat0 + dlat)
        ruas_m = []
        for j in arvore_r.query(caixa):
            g = para_metros(geo_r[j], lat0, lon0).intersection(circ_r)
            if g.is_empty:
                continue
            partes = list(g.geoms) if hasattr(g, "geoms") else [g]
            for pt in partes:
                if pt.geom_type == "LineString" and pt.length >= 8:
                    ruas_m.append((k_r[j], pt.simplify(2.0)))

        # prédios reais
        cand = arvore_b.query_ball_point((lon0 * kx_g, lat0 * M_GRAU), RAIO_PREDIO + 60)
        predios = []
        for i in cand:
            g = shapely.from_wkb(geo_b[i].as_py())
            if g.geom_type == "MultiPolygon":
                g = max(g.geoms, key=lambda q: q.area)
            if g.geom_type != "Polygon":
                continue
            g = para_metros(g, lat0, lon0)
            if g.area < AREA_MIN or not circ_p.contains(g):
                continue
            rp = g.representative_point()
            d = math.hypot(rp.x, rp.y)
            nota = g.area ** 0.7 / (1 + (d / 200.0) ** 2)
            predios.append((nota, g))
        predios.sort(key=lambda t: -t[0])
        escolhidos = [g for _, g in predios[:MAX_PREDIOS]]
        if len(escolhidos) < MAX_PREDIOS:
            ocupado = list(escolhidos) + [ln.buffer(5) for _, ln in ruas_m]
            sint = casas_ao_longo_das_ruas(ruas_m, ocupado, MAX_PREDIOS - len(escolhidos))
            total_sint += len(sint)
            escolhidos += sint
        escolhidos.sort(key=lambda g: -g.area)   # maiores primeiro

        p_out = []
        for g in escolhidos:
            rp = g.representative_point()
            v = [round(rp.x), round(rp.y)]
            for x, y in contorno(g):
                v += [round(x), round(y)]
            p_out.append(v)
        r_out = []
        for k, ln in ruas_m:
            v = [k]
            for x, y in ln.coords:
                v += [round(x), round(y)]
            r_out.append(v)
        total_p += len(p_out)
        saida[l["id"]] = {"p": p_out, "r": r_out}

    with open(a.saida, "w", encoding="utf-8") as f:
        f.write("// Gerado por ferramentas/mapa/gerar_cidades.py. Não editar à mão: rode o script de novo.\n")
        f.write("// Planta das cidades, vilas e vilarejos: prédios (p) e ruas (r) em metros a partir do centro do local.\n")
        f.write("// p: [cx, cy, x1, y1, ...] (ponto dentro do prédio + contorno) | r: [k, x1, y1, ...] (k: 0 principal, 1 comum, 2 secundária)\n")
        f.write("globalThis.CIDADES = {\n")
        itens = [json.dumps(k) + ":" + json.dumps(v, separators=(",", ":")) for k, v in saida.items()]
        f.write(",\n".join(itens))
        f.write("\n};\n")
    print(f"{len(saida)} locais, {total_p} prédios ({total_sint} completados ao longo das ruas)")


if __name__ == "__main__":
    main()
