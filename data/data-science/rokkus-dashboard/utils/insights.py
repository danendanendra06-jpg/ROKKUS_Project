"""Insight otomatis -- semua kalimat dihitung dari data yang sedang dibaca (tanpa Streamlit)."""
from __future__ import annotations

import pandas as pd

from .data import status_counts, totals


def _fmt(n) -> str:
    return f"{int(n):,}".replace(",", ".")


def overview_insights(master: pd.DataFrame, trans_named: pd.DataFrame) -> list[str]:
    out: list[str] = []
    n = len(master)
    sc = status_counts(master)
    out.append(
        f"Dari {n} produk, {sc['Safe']} berstatus Safe, {sc['Low']} Low, dan {sc['Empty']} Empty. "
        f"Total {sc['Low'] + sc['Empty']} produk ({(sc['Low'] + sc['Empty']) / n:.0%}) perlu perhatian."
    )

    t = totals(master)
    selisih = t["total_masuk"] - t["total_keluar"]
    arah = "lebih banyak keluar daripada masuk" if selisih < 0 else "lebih banyak masuk daripada keluar"
    out.append(
        f"Total stok masuk {_fmt(t['total_masuk'])} unit dan keluar {_fmt(t['total_keluar'])} unit: {arah} "
        f"(selisih {_fmt(abs(selisih))} unit). Stok total berubah dari {_fmt(t['stok_awal'])} menjadi {_fmt(t['stok_akhir'])} unit."
    )

    low = master.sort_values(["stok_akhir", "product_name"]).iloc[0]
    zero = master[master["stok_akhir"] == low["stok_akhir"]]
    if len(zero) > 1:
        out.append(f"Stok akhir terendah adalah {_fmt(low['stok_akhir'])} unit, dialami {len(zero)} produk: "
                   + ", ".join(zero["product_name"].head(6)) + (" dan lainnya." if len(zero) > 6 else "."))
    else:
        out.append(f"Produk dengan stok akhir terendah: {low['product_name']} ({_fmt(low['stok_akhir'])} unit).")

    top_out = master.sort_values("total_keluar", ascending=False).iloc[0]
    out.append(f"Produk dengan total keluar terbesar: {top_out['product_name']} ({_fmt(top_out['total_keluar'])} unit).")

    cat = master.groupby("category")["stok_akhir"].sum().sort_values(ascending=False)
    out.append(f"Kategori dengan stok akhir terbesar: {cat.index[0]} ({_fmt(cat.iloc[0])} unit dari {_fmt(cat.sum())} unit).")

    if len(trans_named):
        keluar = trans_named[trans_named["jenis_transaksi"] == "KELUAR"]
        if len(keluar):
            freq = keluar["product_name"].value_counts()
            out.append(f"Produk dengan transaksi KELUAR paling sering: {freq.index[0]} ({freq.iloc[0]} transaksi).")
    out.append("Semua angka di atas berasal dari data sintetis (simulasi), bukan kondisi stok aktual UMKM.")
    return out


def transaction_insights(df: pd.DataFrame) -> list[str]:
    """Insight untuk data transaksi yang sudah difilter."""
    out: list[str] = []
    if df.empty:
        return out
    masuk = int(df.loc[df["jenis_transaksi"] == "MASUK", "jumlah"].sum())
    keluar = int(df.loc[df["jenis_transaksi"] == "KELUAR", "jumlah"].sum())
    out.append(f"Pada data terfilter, kuantitas masuk {_fmt(masuk)} unit dan keluar {_fmt(keluar)} unit.")
    day = df.assign(hari=df["tanggal"].dt.normalize()).groupby("hari")["jumlah"].sum()
    out.append(f"Hari dengan total kuantitas transaksi tertinggi: {day.idxmax():%d %b %Y} ({_fmt(day.max())} unit).")
    k = df[df["jenis_transaksi"] == "KELUAR"]
    if len(k):
        q = k.groupby("product_name")["jumlah"].sum().sort_values(ascending=False)
        out.append(f"Kuantitas keluar tertinggi: {q.index[0]} ({_fmt(q.iloc[0])} unit).")
    return out
