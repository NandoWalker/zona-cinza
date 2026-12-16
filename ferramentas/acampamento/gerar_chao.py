"""Gera o chão pintado da tela do acampamento (jogo/acampamento/chao.jpg).

Clareira de terra batida no meio de um campo, com a mata fechando nas bordas.
A tela do acampamento é um palco de 1920x1080 unidades; a imagem cobre de
(-480, -270) a (2400, 1350) para sobrar fundo em telas mais largas ou mais altas.

    python gerar_chao.py --saida ../../jogo/acampamento/chao.jpg [--semente 7]
"""
import argparse
import math

import numpy as np
from PIL import Image, ImageFilter

PALCO_X0, PALCO_Y0, PALCO_W, PALCO_H = -480, -270, 2880, 1620
LARG, ALT = 2560, 1440
ESC = LARG / PALCO_W  # px da imagem por unidade do palco


def px(x, y):
    return (x - PALCO_X0) * ESC, (y - PALCO_Y0) * ESC


def ruido(rng, escalas, pesos):
    """Ruído fractal: soma de grades aleatórias ampliadas (bicúbico)."""
    tot = np.zeros((ALT, LARG), np.float32)
    for e, p in zip(escalas, pesos):
        w, h = max(2, LARG // e), max(2, ALT // e)
        g = Image.fromarray((rng.random((h, w)) * 255).astype(np.uint8))
        g = g.resize((LARG, ALT), Image.BICUBIC)
        tot += np.asarray(g, np.float32) / 255 * p
    tot /= sum(pesos)
    return tot


def mistura(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + b * t


def cor(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def bola(img, alt, cx, cy, r, base, luz, sombra, rng, achatar=1.0, textura=None, forca=1.0):
    """Esfera sombreada (copa de árvore, pedra) com z-buffer em `alt`."""
    x0, x1 = int(max(0, cx - r - 1)), int(min(LARG, cx + r + 2))
    y0, y1 = int(max(0, cy - r * achatar - 1)), int(min(ALT, cy + r * achatar + 2))
    if x0 >= x1 or y0 >= y1:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dx = (xx - cx) / r
    dy = (yy - cy) / (r * achatar)
    d2 = dx * dx + dy * dy
    dentro = d2 < 1
    nz = np.sqrt(np.clip(1 - d2, 0, 1))
    h = nz * r * forca + (alt_base := 0)
    luzdir = np.array([-0.55, -0.65, 0.52])
    luzdir /= np.linalg.norm(luzdir)
    sh = np.clip(dx * luzdir[0] + dy * luzdir[1] + nz * luzdir[2], 0, 1)
    if textura is not None:
        sh = np.clip(sh + (textura[y0:y1, x0:x1] - 0.5) * 0.55, 0, 1)
    c = np.where(sh[..., None] < 0.5,
                 mistura(sombra, base, sh * 2),
                 mistura(base, luz, (sh - 0.5) * 2))
    zona = alt[y0:y1, x0:x1]
    m = dentro & (h + cy * 0.001 >= zona - 1e9)  # desenha por cima (ordem de chamada)
    # borda suave
    a = np.clip((1 - np.sqrt(d2)) * r / 1.5, 0, 1) * m
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a[..., None]) + c * a[..., None]


def sombra_suave(img, mascara, raio, forca):
    m = Image.fromarray((np.clip(mascara, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(raio))
    m = np.asarray(m, np.float32) / 255 * forca
    img *= (1 - m[..., None])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--saida', required=True)
    ap.add_argument('--semente', type=int, default=7)
    args = ap.parse_args()
    rng = np.random.default_rng(args.semente)

    yy, xx = np.mgrid[0:ALT, 0:LARG].astype(np.float32)
    sx = xx / ESC + PALCO_X0
    sy = yy / ESC + PALCO_Y0

    # ------------------------------------------------------------ campo (capim)
    n1 = ruido(rng, [400, 160, 60], [1, .6, .35])
    n2 = ruido(rng, [220, 90, 30], [1, .7, .4])
    fino = ruido(rng, [6, 3, 2], [1, .8, .6])
    capim_esc, capim_med, capim_sec = cor('#2f3a22'), cor('#46522f'), cor('#6b6a3c')
    img = mistura(capim_esc, capim_med, n1 * 1.4 - 0.2)
    img = mistura(img, capim_sec, (n2 - 0.58) * 3.2)
    img *= (0.86 + fino[..., None] * 0.28)

    # ------------------------------------------------------------ clareira de terra
    cx, cy, rx, ry = 960, 650, 1010, 540
    d = np.sqrt(((sx - cx) / rx) ** 2 + ((sy - cy) / ry) ** 2)
    borda = ruido(rng, [180, 70, 25], [1, .6, .3])
    dterra = d + (borda - 0.5) * 0.42
    t_terra = np.clip((1.0 - dterra) / 0.09, 0, 1)
    nt = ruido(rng, [260, 90, 30, 10], [1, .7, .45, .3])
    terra_esc, terra_med, terra_cla = cor('#4a3c2a'), cor('#6e5a3f'), cor('#8a7552')
    terra = mistura(terra_esc, terra_med, nt * 1.6 - 0.25)
    terra = mistura(terra, terra_cla, (nt - 0.62) * 3)
    graos = ruido(rng, [3, 2], [1, 1])
    terra *= (0.84 + graos[..., None] * 0.32)
    # capim ralo invadindo a terra perto da borda
    ralo = np.clip((dterra - 0.55) / 0.4, 0, 1) * np.clip((n2 - 0.3) * 2.2, 0, 1)
    terra = mistura(terra, capim_med * (0.8 + fino[..., None] * 0.4), ralo * 0.75)
    img = mistura(img, terra, t_terra)

    # trilhas pisadas (mais escuras) do centro (fogueira) para as estações (posições de jogo/acampamento.js)
    fogo = (960, 710)
    alvos = [(255, 420), (655, 420), (1055, 420), (1410, 420), (1758, 420), (430, 715), (1545, 725),
             (545, 1020), (960, 1020), (1375, 1020)]
    trilha = np.zeros((ALT, LARG), np.float32)
    for (tx, ty) in alvos:
        vx, vy = tx - fogo[0], ty - fogo[1]
        L2 = vx * vx + vy * vy
        t = np.clip(((sx - fogo[0]) * vx + (sy - fogo[1]) * vy) / L2, 0, 1)
        dist = np.hypot(sx - (fogo[0] + t * vx), sy - (fogo[1] + t * vy))
        trilha = np.maximum(trilha, np.clip(1 - dist / 46, 0, 1) * (0.55 + 0.45 * t))
    trilha *= np.clip((borda - 0.2) * 2, 0, 1) * t_terra
    img *= (1 - trilha[..., None] * 0.2)

    # ------------------------------------------------------------ pedrinhas, gravetos, folhas no chão
    sombras = np.zeros((ALT, LARG), np.float32)
    alt = np.zeros((ALT, LARG), np.float32)
    tex = ruido(rng, [4, 2], [1, 1])
    pedras = []
    for _ in range(260):
        x, y = rng.uniform(-300, 2220), rng.uniform(-150, 1250)
        dd = math.hypot((x - cx) / rx, (y - cy) / ry)
        if dd > 1.05:
            continue
        r = rng.uniform(3, 9) if rng.random() < 0.85 else rng.uniform(10, 20)
        pedras.append((x, y, r))
    for (x, y, r) in pedras:
        X, Y = px(x, y)
        R = r * ESC
        yy0, xx0 = int(Y), int(X)
        sombras[max(0, yy0 - int(R * .2)):min(ALT, yy0 + int(R * .9)), max(0, xx0 - int(R * .6)):min(LARG, xx0 + int(R * 1.6))] += 0.5
    sombra_suave(img, sombras, 4, 0.35)
    for (x, y, r) in pedras:
        X, Y = px(x, y)
        g = rng.uniform(0.8, 1.15)
        bola(img, alt, X, Y, r * ESC, cor('#7d776a') * g, cor('#b3ab98') * g, cor('#3a362f'), rng,
             achatar=0.7, textura=tex)

    # gravetos e folhas secas
    folhas = Image.new('RGBA', (LARG, ALT), (0, 0, 0, 0))
    from PIL import ImageDraw
    dr = ImageDraw.Draw(folhas)
    for _ in range(420):
        x, y = rng.uniform(-200, 2120), rng.uniform(-100, 1200)
        dd = math.hypot((x - cx) / rx, (y - cy) / ry)
        if dd > 1.0:
            continue
        X, Y = px(x, y)
        if rng.random() < 0.35:
            ang = rng.uniform(0, math.pi)
            L = rng.uniform(10, 34) * ESC
            c = tuple(int(v) for v in cor('#3d2f1e') * rng.uniform(0.8, 1.3)) + (220,)
            dr.line([(X, Y), (X + math.cos(ang) * L, Y + math.sin(ang) * L * 0.6)], fill=c, width=int(rng.integers(2, 4)))
        else:
            r = rng.uniform(2.5, 5) * ESC
            base = cor(['#7a5a2a', '#8a6a33', '#5e4a2a', '#6e5e30'][int(rng.integers(0, 4))]) * rng.uniform(.8, 1.15)
            c = tuple(int(min(255, v)) for v in base) + (200,)
            dr.ellipse([X - r, Y - r * 0.55, X + r, Y + r * 0.55], fill=c)
    fa = np.asarray(folhas, np.float32)
    al = fa[..., 3:4] / 255
    img = img * (1 - al) + fa[..., :3] * al

    # tufos de capim na borda da clareira e no campo
    tufos = Image.new('RGBA', (LARG, ALT), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tufos)
    for _ in range(5200):
        x, y = rng.uniform(-480, 2400), rng.uniform(-270, 1350)
        dd = math.hypot((x - cx) / rx, (y - cy) / ry) + (rng.random() - 0.5) * 0.12
        if dd < 0.86:
            continue
        X, Y = px(x, y)
        n = int(rng.integers(3, 7))
        base = cor(['#55633a', '#6a7444', '#3f4a2a', '#7c7a46'][int(rng.integers(0, 4))]) * rng.uniform(.85, 1.15)
        for _k in range(n):
            ang = -math.pi / 2 + rng.uniform(-0.7, 0.7)
            L = rng.uniform(8, 18) * ESC
            c = tuple(int(min(255, v * rng.uniform(.85, 1.2))) for v in base) + (235,)
            dt.line([(X + rng.uniform(-3, 3), Y), (X + math.cos(ang) * L, Y + math.sin(ang) * L)], fill=c, width=2)
    ta = np.asarray(tufos, np.float32)
    al = ta[..., 3:4] / 255
    img = img * (1 - al) + ta[..., :3] * al

    # ------------------------------------------------------------ mata nas bordas
    arvores = []
    for _ in range(1500):
        x, y = rng.uniform(-560, 2480), rng.uniform(-340, 1420)
        dd = math.hypot((x - cx) / (rx * 1.08), (y - cy) / (ry * 1.12))
        lim = 1.0 + (rng.random() - 0.5) * 0.18
        if dd < lim:
            continue
        arvores.append((x, y, rng.uniform(60, 120)))
    # algumas moitas soltas já dentro da borda
    for _ in range(46):
        ang = rng.uniform(0, 2 * math.pi)
        dd = rng.uniform(0.93, 1.02)
        x, y = cx + math.cos(ang) * rx * dd, cy + math.sin(ang) * ry * dd
        arvores.append((x, y, rng.uniform(22, 40)))
    arvores.sort(key=lambda t: t[1])  # de trás para frente

    sombra_arv = np.zeros((ALT, LARG), np.float32)
    for (x, y, r) in arvores:
        X, Y = px(x + r * 0.35, y + r * 0.45)
        R = r * ESC
        x0, x1 = int(max(0, X - R)), int(min(LARG, X + R))
        y0, y1 = int(max(0, Y - R * .8)), int(min(ALT, Y + R * .8))
        if x0 < x1 and y0 < y1:
            sub_y, sub_x = np.mgrid[y0:y1, x0:x1]
            m = ((sub_x - X) / R) ** 2 + ((sub_y - Y) / (R * .8)) ** 2 < 1
            sombra_arv[y0:y1, x0:x1] = np.maximum(sombra_arv[y0:y1, x0:x1], m)
    sombra_suave(img, sombra_arv, 18, 0.55)

    folhagem = ruido(rng, [5, 3, 2], [1, .8, .6])
    tons = [('#2e4224', '#6f8a42', '#121a0e'), ('#35482a', '#7d9450', '#141e11'),
            ('#2a3c28', '#62804f', '#101a10'), ('#3e4828', '#8a8f45', '#181c0e'),
            ('#28402e', '#5a7e5a', '#0e1a12')]
    luzdir = np.array([-0.55, -0.65, 0.52]); luzdir /= np.linalg.norm(luzdir)
    for (x, y, r) in arvores:
        base, luz, som = (cor(c) for c in tons[int(rng.integers(0, len(tons)))])
        g = rng.uniform(.88, 1.12)
        X, Y = px(x, y)
        R = r * ESC
        # copa = muitas bolinhas de folhas; a luz vem da forma da copa inteira
        n = int(18 + R * 0.5)
        folhas = []
        for _k in range(n):
            ang = rng.uniform(0, 2 * math.pi)
            dist = math.sqrt(rng.random()) * R * 0.82
            bx, by = X + math.cos(ang) * dist, Y + math.sin(ang) * dist * 0.85
            folhas.append((bx, by, R * rng.uniform(0.16, 0.3)))
        folhas.sort(key=lambda f: ((f[0] - X) * luzdir[0] + (f[1] - Y) * luzdir[1]) * -1)
        for (bx, by, br) in folhas:
            x0, x1 = int(max(0, bx - br - 1)), int(min(LARG, bx + br + 2))
            y0, y1 = int(max(0, by - br - 1)), int(min(ALT, by + br + 2))
            if x0 >= x1 or y0 >= y1:
                continue
            yy2, xx2 = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            dx, dy = (xx2 - bx) / br, (yy2 - by) / br
            d2 = dx * dx + dy * dy
            nz = np.sqrt(np.clip(1 - d2, 0, 1))
            loc = np.clip(dx * luzdir[0] + dy * luzdir[1] + nz * luzdir[2], 0, 1)
            gx, gy = (xx2 - X) / R, (yy2 - Y) / R
            gn = np.sqrt(np.clip(1 - gx * gx - gy * gy, 0, 1))
            glob = np.clip(gx * luzdir[0] + gy * luzdir[1] + gn * luzdir[2], 0, 1)
            sh = np.clip(glob * 0.75 + loc * 0.45 - 0.12 + (folhagem[y0:y1, x0:x1] - 0.5) * 0.35, 0, 1)
            c = np.where(sh[..., None] < 0.5, mistura(som, base * g, sh * 2), mistura(base * g, luz * g, (sh - 0.5) * 2))
            a = np.clip((1 - np.sqrt(d2)) * br / 1.2, 0, 1)
            img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a[..., None]) + c * a[..., None]

    # ------------------------------------------------------------ luz: brilho quente no centro, vinheta
    dfogo = np.hypot((sx - 960) / 760, (sy - 700) / 520)
    quente = np.clip(1 - dfogo, 0, 1) ** 1.6
    img = img * (0.9 + 0.2 * quente[..., None]) + cor('#3a2410') * (quente[..., None] * 0.16)
    dv = np.hypot((sx - 960) / 1250, (sy - 560) / 760)
    vinheta = np.clip((dv - 0.55) / 0.75, 0, 1)
    img *= (1 - vinheta[..., None] * 0.6)
    # leve desaturação para combinar com o mapa
    cinza = img.mean(axis=2, keepdims=True)
    img = img * 0.86 + cinza * 0.14

    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    out.save(args.saida, quality=84, optimize=True, progressive=True)
    print(args.saida, out.size)


if __name__ == '__main__':
    main()
