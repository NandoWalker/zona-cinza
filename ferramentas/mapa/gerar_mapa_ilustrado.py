"""Gera o mapa ilustrado do jogo (estilo pintado, escuro), centrado em Chornobyl.

Usa a geografia real (Overture Maps) só como guia: cobertura do solo, água,
estradas, ferrovia e construções viram texturas e manchas. O limite da Zona
de Exclusão (lido de mapa/dados.js) e o da reserva bielorrussa (dos próprios
dados de uso do solo) são desenhados em tracejado vermelho, e o que fica fora
deles sai um pouco mais apagado; a fronteira entre
países, em pontilhado.

Uso:
    python extrair_overture.py --saida <pasta> --bbox 28.6,50.63,31.85,51.92 \
        --tipos base/land_cover base/water base/land_use transportation/segment \
                buildings/building divisions/division_boundary
    python gerar_mapa_ilustrado.py --entrada <pasta> --dados-mapa ../../mapa/dados.js \
        --saida ../../jogo/mapa

Saídas (em --saida): tiles/<z>/<x>/<y>.jpg (blocos de 512 px; z=4 é a
resolução cheia) e mapa_previa.jpg (2400 px de largura).
"""
import argparse, json, math, os, time
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely import wkb
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

Image.MAX_IMAGE_PIXELS = None
T0 = time.time()
def log(*a):
    print(f"[{time.time()-T0:6.1f}s]", *a, flush=True)

ap = argparse.ArgumentParser()
ap.add_argument("--entrada", required=True)
ap.add_argument("--dados-mapa", required=True)
ap.add_argument("--saida", required=True)
ap.add_argument("--bbox", default="28.69,50.69,31.75,51.85", help="lon0,lat0,lon1,lat1")
ap.add_argument("--largura", type=int, default=8192)
ap.add_argument("--tile", type=int, default=512)
ARGS = ap.parse_args()
ENT, SAIDA = ARGS.entrada, ARGS.saida

LON0, LAT0, LON1, LAT1 = map(float, ARGS.bbox.split(","))
W = ARGS.largura
COSL = math.cos(math.radians((LAT0 + LAT1) / 2))
PX_GRAU_X = W / (LON1 - LON0)
PX_GRAU_Y = PX_GRAU_X / COSL
H = int(round((LAT1 - LAT0) * PX_GRAU_Y))
log("imagem", W, "x", H, "metros/px ≈ %.0f" % (111320 * COSL / PX_GRAU_X))
FUNDO = (13, 13, 11)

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
    if t in (6, 7):
        return [p for p in shapely.get_parts(g) if shapely.get_type_id(p) == 3]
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
    if t in (5, 7):
        return [p for p in shapely.get_parts(g) if shapely.get_type_id(p) == 1]
    return []

def tracejado(draw, pts, traco, vazio, cor, largura):
    acum, liga = 0.0, True
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        seg = math.hypot(x2 - x1, y2 - y1); t = 0.0
        while t < seg:
            passo = min(seg - t, (traco if liga else vazio) - acum)
            if liga:
                ax, ay = x1 + (x2 - x1) * t / seg, y1 + (y2 - y1) * t / seg
                bx, by = x1 + (x2 - x1) * (t + passo) / seg, y1 + (y2 - y1) * (t + passo) / seg
                draw.line([(ax, ay), (bx, by)], fill=cor, width=largura)
            t += passo; acum += passo
            if acum >= (traco if liga else vazio) - 1e-6:
                acum, liga = 0.0, not liga

# ---------------------------------------------------------------- limites
with open(ARGS.dados_mapa, encoding="utf-8") as f:
    txt = f.read()
txt = txt[txt.index("window.DADOS_MAPA = ") + len("window.DADOS_MAPA = "):].rstrip().rstrip(";")
ZONA = shapely.from_geojson(json.dumps(json.loads(txt)["zona"]["geometry"]))
uso = pq.read_table(f"{ENT}/base_land_use.parquet", columns=["names", "geometry"]).to_pylist()
RESERVA_BY = next(wkb.loads(r["geometry"]) for r in uso
                  if (r.get("names") or {}).get("primary") == "Палескі радыяцыйна-экалагічны запаведнік")
del uso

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
lc = pq.read_table(f"{ENT}/base_land_cover.parquet").to_pylist()
lc = [r for r in lc if ((r.get("cartography") or {}).get("min_zoom") or 0) >= 8]
geoms = [(wkb.loads(r["geometry"]), r["subtype"]) for r in lc]
del lc
geoms.sort(key=lambda gs: -gs[0].area)
for g, sub in geoms:
    idx = CLASSES.index(sub) if sub in CLASSES else 3
    desenha_poligono(dcls, g, idx)
cls = np.asarray(cls_img)
log("cobertura rasterizada", len(geoms))
del geoms, cls_img, dcls

# Bordas orgânicas: deforma o mapa de classes com ruído.
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
dx = ruido(40, 2, 11) * 9 + ruido(8, 1, 12) * 2.5
dy = ruido(40, 2, 13) * 9 + ruido(8, 1, 14) * 2.5
cls_w = ndi.map_coordinates(cls, [yy + dy, xx + dx], order=0, mode="nearest").astype(np.uint8)
del cls
log("bordas deformadas")

cor = PALETA[cls_w]
grande = ruido(260, 3, 21)
cor *= (1 + 0.07 * grande)[..., None]
cor[..., 1] *= (1 + 0.04 * ruido(180, 2, 22))
del grande
fino = ruido(3, 2, 31)
medio = ruido(14, 3, 32)
floresta = cls_w == 1
copa = np.clip(ruido(5, 2, 33) * 1.6, -1, 1)
fator = 1 + 0.10 * medio + 0.05 * fino
fator[floresta] = (1 + 0.20 * copa + 0.10 * medio)[floresta]
alag = cls_w == 5
fator[alag] = (1 + 0.12 * ruido(6, 2, 34) + 0.08 * medio)[alag]
cor *= fator[..., None]
del fino, copa, fator, floresta, alag, cls_w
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
n_b = 0
for lote in pq.ParquetFile(f"{ENT}/buildings_building.parquet").iter_batches(columns=["geometry"], batch_size=50000):
    for gb in lote.column(0).to_pylist():
        desenha_poligono(db, wkb.loads(gb), 255, buracos=False); n_b += 1
b = np.asarray(b_img, np.float32) / 255
del b_img, db
dens = np.clip(ndi.gaussian_filter(b, 3.5) * 3.0, 0, 1)
cidade = np.array((84, 80, 74), np.float32)
cor = cor * (1 - 0.55 * dens[..., None]) + cidade * (0.55 * dens[..., None])
cor *= (1 - 0.35 * np.clip(ndi.gaussian_filter(b, 0.7), 0, 1))[..., None]
del b, dens
log("construções", n_b)

# ---------------------------------------------------------------- água
K = 2  # supersampling das linhas
agua_img = Image.new("L", (W, H), 0)
da = ImageDraw.Draw(agua_img)
linhas_img = Image.new("L", (W * K, H * K), 0)
dl = ImageDraw.Draw(linhas_img)
drenos_img = Image.new("L", (W * K, H * K), 0)
dd = ImageDraw.Draw(drenos_img)
agua = pq.read_table(f"{ENT}/base_water.parquet", columns=["geometry", "subtype", "class"]).to_pylist()
ag = [(wkb.loads(r["geometry"]), r["subtype"], r["class"]) for r in agua]
del agua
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
del ag
agua_m = np.asarray(agua_img, np.float32) / 255
agua_m = np.maximum(agua_m, np.asarray(linhas_img.resize((W, H), Image.LANCZOS), np.float32) / 255)
drenos = np.asarray(drenos_img.resize((W, H), Image.LANCZOS), np.float32) / 255 * 0.55
del agua_img, linhas_img, drenos_img, da, dl, dd
agua_m = ndi.map_coordinates(agua_m, [yy + dy * 0.25, xx + dx * 0.25], order=1, mode="nearest")
del dx, dy
agua_m = np.clip(ndi.gaussian_filter(agua_m, 0.7), 0, 1)
prof = np.clip(ndi.distance_transform_edt(agua_m > 0.5) / 14, 0, 1).astype(np.float32)
raso = np.array((58, 72, 72), np.float32)
fundo = np.array((27, 38, 44), np.float32)
cor_agua = raso * (1 - prof[..., None]) + fundo * prof[..., None]
cor_agua *= (1 + 0.06 * medio)[..., None]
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
for lote in pq.ParquetFile(f"{ENT}/transportation_segment.parquet").iter_batches(
        columns=["geometry", "subtype", "class"], batch_size=50000):
    for r in lote.to_pylist():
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
del maior_img, menor_img, trilha_img, trilho_img, dm, dn, dt, dr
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

# ---------------------------------------------------------------- fora das zonas (só um pouco mais apagado)
z_img = Image.new("L", (W, H), 0); dz = ImageDraw.Draw(z_img)
for area in (ZONA, RESERVA_BY):
    desenha_poligono(dz, area, 255)
z = ndi.gaussian_filter(np.asarray(z_img, np.float32) / 255, 14)
del z_img, dz
lum = (cor @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
fora = (1 - z)[..., None]
cor = cor * (1 - 0.30 * fora) + lum * (0.30 * fora)
cor *= (1 - 0.16 * fora)
del lum, fora, z
log("fora das zonas")

# ---------------------------------------------------------------- acabamento
manchas = ruido(320, 3, 51)
cor *= (1.03 + 0.07 * manchas)[..., None]
del manchas
cor += (rng.standard_normal((H, W), dtype=np.float32) * 3.2)[..., None]
lum = (cor @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
cor = lum + (cor - lum) * 0.82
del lum
cor[..., 0] *= 1.03; cor[..., 2] *= 0.94
cx, cy = (W - 1) / 2, (H - 1) / 2
rr = np.sqrt(((xx - cx) / cx) ** 2 + ((yy - cy) / cy) ** 2)
vin = np.clip((rr - 0.62) / 0.70, 0, 1)
cor *= (1 - 0.50 * vin ** 1.6)[..., None]
del rr, vin, xx, yy
img = Image.fromarray(np.clip(cor, 0, 255).astype(np.uint8), "RGB")
del cor
log("acabamento")

# Arranhões leves
arr = Image.new("L", (W, H), 0); da2 = ImageDraw.Draw(arr)
for _ in range(int(140 * W * H / (4096 * 2484))):
    x0, y0 = rng.uniform(0, W), rng.uniform(0, H)
    ang = rng.uniform(0, math.pi); L = rng.uniform(40, 260)
    da2.line([(x0, y0), (x0 + L * math.cos(ang), y0 + L * math.sin(ang))], fill=int(rng.uniform(20, 60)), width=1)
img = Image.composite(Image.new("RGB", (W, H), (190, 180, 150)), img, arr.filter(ImageFilter.GaussianBlur(0.6)))
del arr, da2

# ---------------------------------------------------------------- limites (fronteira, Zona, reserva)
sob = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0)); ds_ = ImageDraw.Draw(sob)
for r in pq.read_table(f"{ENT}/divisions_division_boundary.parquet").to_pylist():
    if r["subtype"] != "country":
        continue
    for ln in linhas(wkb.loads(r["geometry"])):
        tracejado(ds_, proj(ln.coords, K), 3 * K, 7 * K, (28, 26, 22, 200), int(2.4 * K))
for area in (ZONA, RESERVA_BY):
    for p in poligonos(area):
        tracejado(ds_, proj(p.exterior.coords, K), 18 * K, 10 * K, (158, 48, 36, 225), int(3.0 * K))
img = Image.alpha_composite(img.convert("RGBA"), sob.resize((W, H), Image.LANCZOS)).convert("RGB")
del sob, ds_
log("limites")

# ---------------------------------------------------------------- saída em blocos
os.makedirs(SAIDA, exist_ok=True)
img.resize((2400, int(2400 * H / W)), Image.LANCZOS).save(f"{SAIDA}/mapa_previa.jpg", quality=88)
T = ARGS.tile
niveis = 0
while (W >> niveis) > T:
    niveis += 1
for nivel in range(niveis, -1, -1):          # nivel = niveis -> resolução cheia
    esc = 2 ** (nivel - niveis)
    w, h = math.ceil(W * esc), math.ceil(H * esc)
    im = img if esc == 1 else img.resize((w, h), Image.LANCZOS)
    nx, ny = math.ceil(w / T), math.ceil(h / T)
    tela = Image.new("RGB", (nx * T, ny * T), FUNDO); tela.paste(im, (0, 0))
    for x in range(nx):
        os.makedirs(f"{SAIDA}/tiles/{nivel}/{x}", exist_ok=True)
        for y in range(ny):
            tela.crop((x * T, y * T, (x + 1) * T, (y + 1) * T)).save(
                f"{SAIDA}/tiles/{nivel}/{x}/{y}.jpg", quality=82, optimize=True)
    log("nível", nivel, f"{w}x{h}", nx * ny, "blocos")
json.dump({"W": W, "H": H, "LON0": LON0, "LON1": LON1, "LAT0": LAT0, "LAT1": LAT1,
           "PX_GRAU_X": PX_GRAU_X, "PX_GRAU_Y": PX_GRAU_Y, "TILE": T, "NIVEIS": niveis},
          open(f"{SAIDA}/projecao.json", "w"), indent=1)
log("salvo")
