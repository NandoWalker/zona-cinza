"""Gera o mapa ilustrado da Zona de Exclusão (estilo pintado, escuro).

Usa a geografia real (Overture Maps) só como guia: cobertura do solo, água,
estradas, ferrovia e construções viram texturas e manchas. O limite da Zona
é lido de mapa/dados.js.

Uso:
    python extrair_overture.py --saida <pasta> --bbox 29.05,50.95,30.85,51.72 \
        --tipos base/land_cover base/water transportation/segment buildings/building
    python gerar_mapa_ilustrado.py --entrada <pasta> --dados-mapa ../../mapa/dados.js \
        --saida ../../arte/mapa-ilustrado

Saídas: zona_base.jpg (sem ícones), zona_com_icones.jpg (5 ícones de teste)
e zona_previa.jpg (2400 px de largura).
"""
import argparse, json, math, os, time
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely import wkb
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi

T0 = time.time()
def log(*a):
    print(f"[{time.time()-T0:5.1f}s]", *a, flush=True)

ap = argparse.ArgumentParser()
ap.add_argument("--entrada", required=True)
ap.add_argument("--dados-mapa", required=True)
ap.add_argument("--saida", required=True)
ARGS = ap.parse_args()
AMPLO, SAIDA = ARGS.entrada, ARGS.saida

LON0, LON1, LAT0, LAT1 = 29.15, 30.68, 51.02, 51.60
W = 4096
COSL = math.cos(math.radians((LAT0 + LAT1) / 2))
PX_GRAU_X = W / (LON1 - LON0)
PX_GRAU_Y = PX_GRAU_X / COSL
H = int(round((LAT1 - LAT0) * PX_GRAU_Y))
log("imagem", W, "x", H, "metros/px ≈ %.0f" % (111320 * COSL / PX_GRAU_X))

rng = np.random.default_rng(1986)

def proj(coords, k=1.0):
    c = np.asarray(coords)
    x = (c[:, 0] - LON0) * PX_GRAU_X * k
    y = (LAT1 - c[:, 1]) * PX_GRAU_Y * k
    return list(zip(x.tolist(), y.tolist()))

def ruido(escala, oitavas=1, seed=None):
    """Ruído suave (valor) em [−1, 1], somando oitavas."""
    r = np.random.default_rng(seed)
    total = np.zeros((H, W), np.float32); amp = 1.0; soma = 0.0; e = escala
    for _ in range(oitavas):
        h, w = max(2, int(H / e) + 2), max(2, int(W / e) + 2)
        base = r.random((h, w), dtype=np.float32)
        im = Image.fromarray((base * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        total += (np.asarray(im, np.float32) / 127.5 - 1) * amp
        soma += amp; amp *= 0.5; e = max(1.0, e / 2)
    return total / soma

def poligonos(g):
    t = shapely.get_type_id(g)
    if t == 3:
        return [g]
    if t == 6:
        return list(shapely.get_parts(g))
    return []

def desenha_poligono(draw, g, valor, k=1.0, buracos=True):
    for p in poligonos(g):
        ext = proj(p.exterior.coords, k)
        if len(ext) >= 3:
            draw.polygon(ext, fill=valor)
        if buracos:
            for anel in p.interiors:
                inn = proj(anel.coords, k)
                if len(inn) >= 3:
                    draw.polygon(inn, fill=0)

def linhas(g):
    t = shapely.get_type_id(g)
    if t == 1:
        return [g]
    if t == 5:
        return list(shapely.get_parts(g))
    return []

# ---------------------------------------------------------------- dados
with open(ARGS.dados_mapa, encoding="utf-8") as f:
    txt = f.read()
txt = txt[txt.index("window.DADOS_MAPA = ") + len("window.DADOS_MAPA = "):].rstrip().rstrip(";")
ZONA = shapely.from_geojson(json.dumps(json.loads(txt)["zona"]["geometry"]))

# ---------------------------------------------------------------- cobertura
CLASSES = ["_", "forest", "shrub", "grass", "crop", "wetland", "barren", "urban"]
PALETA = np.array([
    (104, 101, 70),   # sem dado -> campo
    (54, 66, 40),     # floresta
    (84, 86, 57),     # arbustos
    (112, 108, 72),   # campo
    (134, 120, 82),   # lavoura
    (66, 79, 68),     # área alagada
    (127, 115, 89),   # solo exposto
    (90, 86, 78),     # área construída
], np.float32)
cls_img = Image.new("L", (W, H), 0)
dcls = ImageDraw.Draw(cls_img)
lc = pq.read_table(f"{AMPLO}/base_land_cover.parquet").to_pylist()
lc = [r for r in lc if ((r.get("cartography") or {}).get("min_zoom") or 0) >= 8]
geoms = [(wkb.loads(r["geometry"]), r["subtype"]) for r in lc]
geoms.sort(key=lambda gs: -gs[0].area)
for g, sub in geoms:
    idx = CLASSES.index(sub) if sub in CLASSES else 3
    desenha_poligono(dcls, g, idx)
cls = np.asarray(cls_img)
log("cobertura rasterizada", len(geoms))

# Bordas orgânicas: deforma o mapa de classes com ruído.
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
dx = ruido(40, 2, 11) * 9 + ruido(8, 1, 12) * 2.5
dy = ruido(40, 2, 13) * 9 + ruido(8, 1, 14) * 2.5
cls_w = ndi.map_coordinates(cls, [yy + dy, xx + dx], order=0, mode="nearest").astype(np.uint8)
del cls
log("bordas deformadas")

cor = PALETA[cls_w]
# Variação de tom em grande escala (manchas mais secas / mais verdes)
grande = ruido(260, 3, 21)
cor *= (1 + 0.07 * grande)[..., None]
cor[..., 1] *= (1 + 0.04 * ruido(180, 2, 22))
# Textura por classe
fino = ruido(3, 2, 31)
medio = ruido(14, 3, 32)
floresta = cls_w == 1
copa = np.clip(ruido(5, 2, 33) * 1.6, -1, 1)
fator = 1 + 0.10 * medio + 0.05 * fino
fator[floresta] = (1 + 0.20 * copa + 0.10 * medio)[floresta]
alag = cls_w == 5
fator[alag] = (1 + 0.12 * ruido(6, 2, 34) + 0.08 * medio)[alag]
cor *= fator[..., None]
del fino, copa, fator
# Mistura pintada das transições
for c in range(3):
    cor[..., c] = ndi.gaussian_filter(cor[..., c], 1.6)
log("textura do terreno")

# Relevo simulado (a Polésia é plana; só dá volume à pintura)
alt = ruido(150, 4, 41) * 6
gy, gx = np.gradient(alt)
sombra = np.clip(1 + 0.9 * (-gx + gy), 0.78, 1.18)
cor *= sombra[..., None]
del alt, gx, gy, sombra

# ---------------------------------------------------------------- construções (manchas de cidade)
b_img = Image.new("L", (W, H), 0)
db = ImageDraw.Draw(b_img)
for r in pq.read_table(f"{AMPLO}/buildings_building.parquet", columns=["geometry"]).to_pylist():
    desenha_poligono(db, wkb.loads(r["geometry"]), 255, buracos=False)
b = np.asarray(b_img, np.float32) / 255
dens = np.clip(ndi.gaussian_filter(b, 3.5) * 3.0, 0, 1)
cidade = np.array((84, 80, 74), np.float32)
cor = cor * (1 - 0.55 * dens[..., None]) + cidade * (0.55 * dens[..., None])
cor *= (1 - 0.35 * np.clip(ndi.gaussian_filter(b, 0.7), 0, 1))[..., None]
del b, dens
log("construções")

# ---------------------------------------------------------------- água
K = 2  # supersampling das linhas
agua_img = Image.new("L", (W, H), 0)
da = ImageDraw.Draw(agua_img)
linhas_img = Image.new("L", (W * K, H * K), 0)
dl = ImageDraw.Draw(linhas_img)
drenos_img = Image.new("L", (W * K, H * K), 0)
dd = ImageDraw.Draw(drenos_img)
agua = pq.read_table(f"{AMPLO}/base_water.parquet").to_pylist()
ag = [(wkb.loads(r["geometry"]), r["subtype"], r["class"]) for r in agua]
ag.sort(key=lambda x: -x[0].area)
LARG = {"river": 5.0, "stream": 2.2, "canal": 2.0, "drain": 1.2, "ditch": 1.0}
for g, sub, c in ag:
    if shapely.get_type_id(g) in (3, 6):
        desenha_poligono(da, g, 255)
    for ln in linhas(g):
        pts = proj(ln.coords, K)
        if len(pts) < 2:
            continue
        w = LARG.get(c, LARG.get(sub, 1.5))
        alvo = dd if c in ("drain", "ditch") else dl
        alvo.line(pts, fill=255, width=max(1, int(round(w * K))), joint="curve")
agua_m = np.asarray(agua_img, np.float32) / 255
agua_m = np.maximum(agua_m, np.asarray(linhas_img.resize((W, H), Image.LANCZOS), np.float32) / 255)
drenos = np.asarray(drenos_img.resize((W, H), Image.LANCZOS), np.float32) / 255 * 0.55
agua_m = ndi.map_coordinates(agua_m, [yy + dy * 0.25, xx + dx * 0.25], order=1, mode="nearest")
agua_m = np.clip(ndi.gaussian_filter(agua_m, 0.7), 0, 1)
prof = np.clip(ndi.distance_transform_edt(agua_m > 0.5) / 14, 0, 1)
raso = np.array((58, 72, 72), np.float32)
fundo = np.array((27, 38, 44), np.float32)
cor_agua = raso * (1 - prof[..., None]) + fundo * prof[..., None]
cor_agua *= (1 + 0.06 * medio)[..., None]
# Margem clara
margem = np.clip(ndi.gaussian_filter(agua_m, 3.0) * 1.6 - agua_m, 0, 1)
cor = cor * (1 - 0.30 * margem[..., None]) + np.array((150, 142, 116), np.float32) * (0.30 * margem[..., None])
cor = cor * (1 - agua_m[..., None]) + cor_agua * agua_m[..., None]
cor = cor * (1 - drenos[..., None]) + np.array((52, 66, 66), np.float32) * drenos[..., None]
del agua_m, prof, cor_agua, margem, drenos, medio
log("água")

# ---------------------------------------------------------------- estradas e ferrovia
maior_img = Image.new("L", (W * K, H * K), 0); dm = ImageDraw.Draw(maior_img)
menor_img = Image.new("L", (W * K, H * K), 0); dn = ImageDraw.Draw(menor_img)
trilha_img = Image.new("L", (W * K, H * K), 0); dt = ImageDraw.Draw(trilha_img)
trilho_img = Image.new("L", (W * K, H * K), 0); dr = ImageDraw.Draw(trilho_img)
for r in pq.read_table(f"{AMPLO}/transportation_segment.parquet").to_pylist():
    g = wkb.loads(r["geometry"]); c = r["class"]
    for ln in linhas(g):
        pts = proj(ln.coords, K)
        if len(pts) < 2:
            continue
        if r["subtype"] == "rail":
            dr.line(pts, fill=255, width=int(1.7 * K), joint="curve")
        elif c in ("motorway", "trunk", "primary", "secondary", "tertiary"):
            dm.line(pts, fill=255, width=int(2.6 * K), joint="curve")
        elif c in ("unclassified", "residential"):
            dn.line(pts, fill=255, width=int(1.4 * K), joint="curve")
        elif c in ("track",):
            dt.line(pts, fill=255, width=int(1.0 * K), joint="curve")
def reduz(im):
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
maior, menor, trilha, trilho = map(reduz, (maior_img, menor_img, trilha_img, trilho_img))
borda = np.clip(ndi.gaussian_filter(maior, 1.2) * 1.5, 0, 1)
def pinta(mascara, rgb, alfa):
    global cor
    a = (mascara * alfa)[..., None]
    cor = cor * (1 - a) + np.array(rgb, np.float32) * a
pinta(trilha, (112, 98, 74), 0.35)
pinta(menor, (138, 122, 92), 0.50)
pinta(borda, (44, 40, 32), 0.45)
pinta(maior, (156, 138, 102), 0.80)
pinta(trilho, (34, 32, 29), 0.85)
del maior, menor, trilha, trilho, borda
log("estradas e ferrovia")

# ---------------------------------------------------------------- fora da Zona
z_img = Image.new("L", (W, H), 0)
desenha_poligono(ImageDraw.Draw(z_img), ZONA, 255)
z = ndi.gaussian_filter(np.asarray(z_img, np.float32) / 255, 12)
lum = (cor @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
fora = (1 - z)[..., None]
cor = cor * (1 - 0.6 * fora) + lum * (0.6 * fora)
cor *= (1 - 0.42 * fora)
del lum, fora, z
log("fora da Zona")

# ---------------------------------------------------------------- acabamento
manchas = ruido(320, 3, 51)
cor *= (1.03 + 0.07 * manchas)[..., None]
cor += (rng.standard_normal((H, W), dtype=np.float32) * 3.2)[..., None]
lum = (cor @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
cor = lum + (cor - lum) * 0.82
cor[..., 0] *= 1.03; cor[..., 2] *= 0.94
cx, cy = (W - 1) / 2, (H - 1) / 2
rr = np.sqrt(((xx - cx) / cx) ** 2 + ((yy - cy) / cy) ** 2)
vin = np.clip((rr - 0.55) / 0.75, 0, 1)
cor *= (1 - 0.50 * vin ** 1.6)[..., None]
img = Image.fromarray(np.clip(cor, 0, 255).astype(np.uint8), "RGB")
del cor, manchas, lum, rr, vin, xx, yy
log("acabamento")

# Arranhões leves
arr = Image.new("L", (W, H), 0); da2 = ImageDraw.Draw(arr)
for _ in range(140):
    x0, y0 = rng.uniform(0, W), rng.uniform(0, H)
    ang = rng.uniform(0, math.pi); L = rng.uniform(40, 260)
    da2.line([(x0, y0), (x0 + L * math.cos(ang), y0 + L * math.sin(ang))], fill=int(rng.uniform(20, 60)), width=1)
img = Image.composite(Image.new("RGB", (W, H), (190, 180, 150)), img, arr.filter(ImageFilter.GaussianBlur(0.6)))

# ---------------------------------------------------------------- limite da Zona (tracejado)
sob = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0)); ds_ = ImageDraw.Draw(sob)
for p in poligonos(ZONA):
    pts = proj(p.exterior.coords, K)
    acum, liga = 0.0, True
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        seg = math.hypot(x2 - x1, y2 - y1); t = 0.0
        while t < seg:
            passo = min(seg - t, (18 if liga else 10) * K - acum)
            if liga:
                ax, ay = x1 + (x2 - x1) * t / seg, y1 + (y2 - y1) * t / seg
                bx, by = x1 + (x2 - x1) * (t + passo) / seg, y1 + (y2 - y1) * (t + passo) / seg
                ds_.line([(ax, ay), (bx, by)], fill=(150, 46, 36, 210), width=int(2.2 * K))
            t += passo; acum += passo
            if acum >= (18 if liga else 10) * K - 1e-6:
                acum, liga = 0.0, not liga
img = Image.alpha_composite(img.convert("RGBA"), sob.resize((W, H), Image.LANCZOS))

os.makedirs(SAIDA, exist_ok=True)
img.convert("RGB").save(f"{SAIDA}/zona_base.jpg", quality=92)

# ---------------------------------------------------------------- pontos de interesse (teste)
FONTE = ImageFont.truetype("/usr/share/fonts/truetype/freefont/FreeMonoBold.ttf", 25)
POIS = [
    ("Prypiat", 51.40597, 30.0574, "cidade"),
    ("Chornobyl", 51.27055, 30.21956, "cidade"),
    ("Usina de Chornobyl", 51.3896, 30.10422, "usina"),
    ("Duga-1", 51.30464, 30.06561, "radar"),
    ("Posto Leliv", 51.29798, 30.18794, "posto"),
]
ov = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0)); do = ImageDraw.Draw(ov)
CLARO = (214, 200, 156, 255); ESCURO = (26, 25, 22, 235)
for nome, lat, lon, tipo in POIS:
    (x, y), = proj([(lon, lat)], K)
    R = 15 * K
    do.ellipse([x - R - 3 * K, y - R - 3 * K, x + R + 3 * K, y + R + 3 * K], fill=(0, 0, 0, 90))
    do.ellipse([x - R, y - R, x + R, y + R], fill=ESCURO, outline=CLARO, width=int(2.5 * K))
    s = 6 * K
    if tipo == "cidade":
        for ox, oy, w_, h_ in ((-7, -2, 5, 8), (-1, -6, 5, 12), (5, 0, 4, 6)):
            do.rectangle([x + ox * K, y + oy * K, x + (ox + w_) * K, y + (oy + h_) * K], fill=CLARO)
    elif tipo == "usina":
        for a in (90, 210, 330):
            do.pieslice([x - 11 * K, y - 11 * K, x + 11 * K, y + 11 * K], a - 30, a + 30, fill=CLARO)
        do.ellipse([x - 3 * K, y - 3 * K, x + 3 * K, y + 3 * K], fill=ESCURO)
        do.ellipse([x - 2 * K, y - 2 * K, x + 2 * K, y + 2 * K], fill=CLARO)
    elif tipo == "radar":
        do.line([(x, y - 9 * K), (x, y + 9 * K)], fill=CLARO, width=int(2 * K))
        for k in (-6, -1, 4):
            do.line([(x - 7 * K, y + k * K), (x + 7 * K, y + k * K)], fill=CLARO, width=int(1.6 * K))
    elif tipo == "posto":
        do.rectangle([x - 9 * K, y - 3 * K, x + 9 * K, y + 3 * K], fill=CLARO)
        for k in (-5, 1):
            do.rectangle([x + k * K, y - 3 * K, x + (k + 3) * K, y + 3 * K], fill=(150, 46, 36, 255))
ov = ov.resize((W, H), Image.LANCZOS)
img = Image.alpha_composite(img, ov)
dtxt = ImageDraw.Draw(img)
for nome, lat, lon, tipo in POIS:
    (x, y), = proj([(lon, lat)])
    tw = dtxt.textlength(nome, font=FONTE)
    dtxt.text((x - tw / 2, y + 20), nome, font=FONTE, fill=(222, 210, 170, 255),
              stroke_width=4, stroke_fill=(18, 17, 15, 230))

img = img.convert("RGB")
img.save(f"{SAIDA}/zona_com_icones.jpg", quality=92)
img.resize((2400, int(2400 * H / W)), Image.LANCZOS).save(f"{SAIDA}/zona_previa.jpg", quality=90)
log("salvo")
