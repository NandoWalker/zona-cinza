"""Baixa do Overture Maps (bucket público na Amazon S3) as feições da região da
Zona de Exclusão de Chornobyl e grava um Parquet por tipo de dado.

Uso:
    python extrair_overture.py --saida <pasta> [--release 2026-11-18.0]
        [--bbox xmin,ymin,xmax,ymax] [--tipos tema/tipo ...]

Só os grupos de linhas (row groups) cujo bbox cruza a área são lidos.
"""
import argparse
import os
import time

import pyarrow.dataset as ds
import pyarrow.fs as pafs
import pyarrow.parquet as pq

BUCKET = "overturemaps-us-west-2/release"
# Retângulo que envolve a Zona de Exclusão (lon/lat, graus).
XMIN, XMAX, YMIN, YMAX = 29.3, 30.75, 50.85, 51.65
TIPOS = [
    "places/place",
    "divisions/division",
    "divisions/division_area",
    "transportation/segment",
    "base/water",
    "base/land_use",
    "base/infrastructure",
    "base/land_cover",
    "base/land",
    "buildings/building",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--saida", required=True)
    ap.add_argument("--release", default="2026-11-18.0")
    ap.add_argument("--bbox", default=f"{XMIN},{YMIN},{XMAX},{YMAX}")
    ap.add_argument("--tipos", nargs="+", default=TIPOS)
    a = ap.parse_args()
    xmin, ymin, xmax, ymax = map(float, a.bbox.split(","))
    os.makedirs(a.saida, exist_ok=True)
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    fs = pafs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=proxy)
    filtro = (
        (ds.field("bbox", "xmin") <= xmax)
        & (ds.field("bbox", "xmax") >= xmin)
        & (ds.field("bbox", "ymin") <= ymax)
        & (ds.field("bbox", "ymax") >= ymin)
    )
    for tt in a.tipos:
        tema, tipo = tt.split("/")
        t0 = time.time()
        d = ds.dataset(
            f"{BUCKET}/{a.release}/theme={tema}/type={tipo}/",
            filesystem=fs,
            format="parquet",
        )
        tabela = d.to_table(filter=filtro)
        pq.write_table(tabela, os.path.join(a.saida, f"{tema}_{tipo}.parquet"))
        print(f"{tt}: {tabela.num_rows} feições ({time.time() - t0:.0f}s)", flush=True)


if __name__ == "__main__":
    main()
