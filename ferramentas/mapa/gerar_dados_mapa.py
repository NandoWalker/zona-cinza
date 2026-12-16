"""Gera mapa/dados.js a partir dos Parquet baixados por extrair_overture.py.

Mantém só o que está dentro do limite da Zona de Exclusão (o polígono
"Зона відчуження Чорнобильської АЕС" dos próprios dados): linhas e polígonos
são recortados no limite; pontos e construções entram se estiverem dentro.

Uso:
    python gerar_dados_mapa.py --entrada <pasta dos parquet> --saida ../../mapa/dados.js
"""
import argparse
import collections
import datetime
import json
import math
import os

import pyarrow.parquet as pq
import shapely
from shapely import wkb

NOME_ZONA = "Зона відчуження Чорнобильської АЕС"
PRECISAO = 1e-5  # ~1 m
LAT_REF = math.radians(51.3)
R_TERRA = 6371.0088


def km_por_grau():
    return R_TERRA * math.pi / 180


def area_km2(g):
    k = km_por_grau()
    return shapely.transform(g, lambda c: c * [k * math.cos(LAT_REF), k]).area


def comprimento_km(g):
    k = km_por_grau()
    return shapely.transform(g, lambda c: c * [k * math.cos(LAT_REF), k]).length


def ler(pasta, nome):
    return pq.read_table(os.path.join(pasta, f"{nome}.parquet")).to_pylist()


def nomes(r):
    n = r.get("names") or {}
    out = {}
    for lang, val in n.get("common") or []:
        out[lang] = val
    alt = [x["value"] for x in (n.get("rules") or []) if x.get("value")]
    return n.get("primary"), out, sorted(set(alt))


def fontes(r, cont):
    fs = []
    for s in r.get("sources") or []:
        d = s.get("dataset")
        if d and d not in fs:
            fs.append(d)
        if d:
            cont[(d, s.get("license"))] += 1
    return fs


def limpa_geom(g, tipo_base):
    """Mantém só as partes do tipo esperado (pontos, linhas ou polígonos)."""
    if g.is_empty:
        return None
    partes = shapely.get_parts(g)
    ok = [p for p in partes if shapely.get_type_id(p) in tipo_base]
    if not ok:
        return None
    if len(ok) == 1:
        return ok[0]
    tid = shapely.get_type_id(ok[0])
    if tid in (1, 5):
        return shapely.multilinestrings(ok)
    if tid in (3, 6):
        return shapely.multipolygons(
            [q for p in ok for q in (shapely.get_parts(p) if shapely.get_type_id(p) == 6 else [p])]
        )
    return shapely.multipoints(ok)


def ponto_ref(g):
    t = shapely.get_type_id(g)
    if t == 0:
        p = g
    elif t in (1, 5):
        p = shapely.line_interpolate_point(shapely.line_merge(g) if t == 5 else g, 0.5, normalized=True)
        if p.is_empty:
            p = shapely.point_on_surface(g)
    else:
        p = shapely.point_on_surface(g)
    return [round(p.y, 5), round(p.x, 5)]


def recorta(Z, g, simplificar=0.0):
    t = shapely.get_type_id(g)
    if t in (0, 4):
        return g if Z.contains(g) else None
    if not Z.intersects(g):
        return None
    if Z.contains(g):
        c = g
    else:
        c = shapely.intersection(Z, g)
    base = (1, 5) if t in (1, 5) else (3, 6)
    c = limpa_geom(c, base)
    if c is None:
        return None
    if simplificar:
        c = shapely.simplify(c, simplificar, preserve_topology=True)
    c = shapely.set_precision(c, PRECISAO)
    return limpa_geom(c, base)


def feature(g, props):
    return {"type": "Feature", "geometry": json.loads(shapely.to_geojson(g)), "properties": props}


def props_base(r, cont_fontes, com_tags=True):
    primario, comuns, alt = nomes(r)
    p = {"id": r["id"]}
    if r.get("subtype") is not None:
        p["sub"] = r["subtype"]
    if r.get("class") is not None:
        p["cls"] = r["class"]
    if primario:
        p["nome"] = primario
    if comuns:
        p["nomes"] = comuns
    if alt:
        p["alt"] = alt
    if r.get("wikidata"):
        p["wikidata"] = r["wikidata"]
    if com_tags and r.get("source_tags"):
        tags = r["source_tags"]
        p["tags"] = dict(tags) if not isinstance(tags, dict) else tags
    p["fonte"] = fontes(r, cont_fontes)
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entrada", required=True)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--release", default="2026-11-18.0")
    a = ap.parse_args()

    cont_fontes = collections.Counter()
    uso = ler(a.entrada, "base_land_use")
    zona_r = next(r for r in uso if (r.get("names") or {}).get("primary") == NOME_ZONA)
    Z = wkb.loads(zona_r["geometry"])
    shapely.prepare(Z)
    zona_p = props_base(zona_r, cont_fontes)
    zona_p["area_km2"] = round(area_km2(Z), 1)
    zona_feat = feature(shapely.set_precision(Z, PRECISAO), zona_p)

    camadas = collections.OrderedDict()
    resumo = {}

    def add(chave, f):
        camadas.setdefault(chave, []).append(f)

    # Cobertura do solo (ESA WorldCover). Usa só a versão detalhada
    # (min_zoom >= 8); a versão generalizada para zoom baixo é descartada.
    for r in ler(a.entrada, "base_land_cover"):
        if ((r.get("cartography") or {}).get("min_zoom") or 0) < 8:
            continue
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=2e-5)
        if g is None:
            continue
        p = props_base(r, cont_fontes, com_tags=False)
        p["pt"] = ponto_ref(g)
        add("cobertura", feature(g, p))

    # Vegetação e feições naturais (OpenStreetMap)
    for r in ler(a.entrada, "base_land"):
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=5e-6)
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        if r.get("elevation"):
            p["altitude_m"] = r["elevation"]
        p["pt"] = ponto_ref(g)
        add("natural", feature(g, p))

    # Localidades e bairros (pontos)
    for r in ler(a.entrada, "divisions_division"):
        g = recorta(Z, wkb.loads(r["geometry"]))
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        if r.get("population"):
            p["populacao"] = r["population"]
        p["pt"] = ponto_ref(g)
        add("localidades", feature(g, p))

    # Áreas administrativas (contornos)
    for r in ler(a.entrada, "divisions_division_area"):
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=1e-5)
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        p["pt"] = ponto_ref(g)
        add("divisoes", feature(g, p))

    # Uso do solo
    for r in uso:
        if r["id"] == zona_r["id"]:
            continue
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=5e-6)
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        p["pt"] = ponto_ref(g)
        add("uso_solo", feature(g, p))

    # Água
    for r in ler(a.entrada, "base_water"):
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=5e-6)
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        if r.get("is_intermittent"):
            p["intermitente"] = True
        p["pt"] = ponto_ref(g)
        add("agua", feature(g, p))

    # Estradas e ferrovias
    km = collections.Counter()
    for r in ler(a.entrada, "transportation_segment"):
        g = recorta(Z, wkb.loads(r["geometry"]))
        if g is None:
            continue
        p = props_base(r, cont_fontes, com_tags=False)
        if r.get("subclass"):
            p["subcls"] = r["subclass"]
        sup = r.get("road_surface") or []
        if sup:
            p["superficie"] = sorted({x.get("value") for x in sup if x.get("value")})
        p["pt"] = ponto_ref(g)
        chave = "ferrovias" if r["subtype"] == "rail" else ("hidrovias" if r["subtype"] == "water" else "estradas")
        km[chave] += comprimento_km(g)
        add(chave, feature(g, p))

    # Infraestrutura
    for r in ler(a.entrada, "base_infrastructure"):
        g = recorta(Z, wkb.loads(r["geometry"]), simplificar=5e-6)
        if g is None:
            continue
        p = props_base(r, cont_fontes)
        if r.get("height"):
            p["altura_m"] = r["height"]
        p["pt"] = ponto_ref(g)
        add("infraestrutura", feature(g, p))

    # Estabelecimentos (Overture Places)
    for r in ler(a.entrada, "places_place"):
        g = recorta(Z, wkb.loads(r["geometry"]))
        if g is None:
            continue
        p = props_base(r, cont_fontes, com_tags=False)
        if r.get("basic_category"):
            p["cls"] = r["basic_category"]
        if r.get("confidence") is not None:
            p["confianca"] = round(r["confidence"], 2)
        for campo in ("websites", "socials"):
            if r.get(campo):
                p[campo] = r[campo]
        p["pt"] = ponto_ref(g)
        add("estabelecimentos", feature(g, p))

    # Construções: entram se o centro estiver dentro da Zona
    for r in ler(a.entrada, "buildings_building"):
        b = r["bbox"]
        cx, cy = (b["xmin"] + b["xmax"]) / 2, (b["ymin"] + b["ymax"]) / 2
        if not shapely.contains_xy(Z, cx, cy):
            continue
        g = shapely.set_precision(wkb.loads(r["geometry"]), PRECISAO)
        g = limpa_geom(g, (3, 6))
        if g is None:
            continue
        p = {"id": r["id"], "fonte": fontes(r, cont_fontes)}
        if r.get("subtype"):
            p["sub"] = r["subtype"]
        if r.get("class"):
            p["cls"] = r["class"]
        primario, comuns, _ = nomes(r)
        if primario:
            p["nome"] = primario
        if comuns:
            p["nomes"] = comuns
        for campo, chave in (("height", "altura_m"), ("num_floors", "andares")):
            if r.get(campo):
                p[chave] = r[campo]
        add("construcoes", feature(g, p))

    for k, v in camadas.items():
        resumo[k] = len(v)
    meta = {
        "fonte": "Overture Maps Foundation",
        "release": a.release,
        "gerado_em": datetime.date.today().isoformat(),
        "area_zona_km2": zona_p["area_km2"],
        "contagem": resumo,
        "km": {k: round(v, 1) for k, v in km.items()},
        "fontes": sorted(
            [{"dataset": d, "licenca": l, "feicoes": n} for (d, l), n in cont_fontes.items()],
            key=lambda x: -x["feicoes"],
        ),
    }
    dados = {"meta": meta, "zona": zona_feat, "camadas": camadas}
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
    with open(a.saida, "w", encoding="utf-8") as f:
        f.write("// Gerado por ferramentas/mapa/gerar_dados_mapa.py. Não edite à mão.\n")
        f.write("window.DADOS_MAPA = ")
        json.dump(dados, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(json.dumps(meta, ensure_ascii=False, indent=1))
    print("tamanho: %.1f MB" % (os.path.getsize(a.saida) / 1e6))


if __name__ == "__main__":
    main()
