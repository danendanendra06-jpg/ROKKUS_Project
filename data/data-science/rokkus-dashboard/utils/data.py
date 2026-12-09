"""Logika data ROKKUS (tanpa Streamlit) -- membaca, memvalidasi, dan menggabungkan dataset.

Semua angka dashboard dihitung dari CSV; tidak ada angka yang di-hardcode.
Angka acuan (608/620/896/332) hanya dipakai sebagai pembanding informasi.
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[2] / "data"

STATUS_ORDER = ["Safe", "Low", "Empty"]  # skema utama status stok produk jadi
LOW_MAX = 5  # Low = stok akhir 1..5, Empty = 0, Safe = > 5

# Angka acuan dari ringkasan Data Science (hanya pembanding, bukan hasil paksaan).
REFERENCE_TOTALS = {
    "stok_awal": 608,
    "total_masuk": 620,
    "total_keluar": 896,
    "stok_akhir": 332,
}

DATASETS = {
    "produk_jadi": {
        "label": "Produk Jadi (detail & min_stock)",
        "file": "dataset_produk_jadi_final.csv",
        "id": "product_id",
        "required": [
            "product_id", "product_name", "category", "price", "tanggal_stok",
            "stok_awal", "total_masuk", "total_keluar", "stok_akhir",
            "min_stock", "stock_status",
        ],
        "numeric": ["price", "stok_awal", "total_masuk", "total_keluar", "stok_akhir", "min_stock"],
        "allowed": {"stock_status": {"Aman", "Menipis", "Habis"}},
    },
    "stok": {
        "label": "Stok ROKKUS (status Safe/Low/Empty)",
        "file": "dataset_stok_rokkus_final.csv",
        "id": "product_id",
        "required": [
            "product_id", "product_name", "category", "price", "tanggal_stok",
            "stok_awal", "total_masuk", "total_keluar", "stok_akhir", "status_stok",
        ],
        "numeric": ["price", "stok_awal", "total_masuk", "total_keluar", "stok_akhir"],
        "allowed": {"status_stok": set(STATUS_ORDER)},
    },
    "transaksi": {
        "label": "Transaksi Stok",
        "file": "transaksi_stok.csv",
        "id": "transaction_id",
        "required": ["transaction_id", "product_id", "tanggal", "jenis_transaksi", "jumlah"],
        "numeric": ["jumlah"],
        "allowed": {"jenis_transaksi": {"MASUK", "KELUAR"}},
    },
    "bahan_baku": {
        "label": "Bahan Baku (estimasi sintetis)",
        "file": "dataset_bahan_baku_final.csv",
        "id": "material_id",
        "required": [
            "material_id", "material_name", "category", "unit", "stok_awal",
            "total_masuk", "total_keluar", "stok_akhir", "min_stock",
            "stock_status", "periode_mulai", "periode_selesai", "data_basis",
        ],
        "numeric": ["stok_awal", "total_masuk", "total_keluar", "stok_akhir", "min_stock"],
        "allowed": {"stock_status": {"Aman", "Menipis", "Habis"}},
    },
}

DATE_COLUMNS = {
    "produk_jadi": ["tanggal_stok"],
    "stok": ["tanggal_stok"],
    "transaksi": ["tanggal"],
    "bahan_baku": ["periode_mulai", "periode_selesai"],
}


# --------------------------------------------------------------------------- baca & tipe data
def read_original(key: str) -> pd.DataFrame:
    """Membaca CSV asli dari folder data/raw atau data/processed."""
    folder = "raw" if key == "transaksi" else "processed"
    file_path = DATA_DIR / folder / DATASETS[key]["file"]

    return pd.read_csv(file_path)


def prepare(key: str, df: pd.DataFrame) -> pd.DataFrame:
    """Mengubah tipe data kolom angka dan tanggal. Mengembalikan salinan."""
    out = df.copy()
    for col in DATASETS[key]["numeric"]:
        out[col] = pd.to_numeric(out[col], errors="coerce")
    for col in DATE_COLUMNS[key]:
        out[col] = pd.to_datetime(out[col], errors="coerce")
    return out


def status_for_stock(stok_akhir: pd.Series) -> pd.Series:
    """Aturan Safe/Low/Empty: 0 = Empty, 1-5 = Low, >5 = Safe."""
    return pd.Series(
        ["Empty" if v == 0 else ("Low" if v <= LOW_MAX else "Safe") for v in stok_akhir],
        index=stok_akhir.index,
    )


# --------------------------------------------------------------------------- validasi upload
def validate_upload(key: str, raw: pd.DataFrame):
    """Validasi file CSV yang diunggah.

    Returns (errors, warnings, typed_df). typed_df = None bila ada error.
    """
    spec = DATASETS[key]
    errors: list[str] = []
    warnings: list[str] = []

    if raw.empty:
        return ["File kosong (tidak ada baris data)."], warnings, None

    missing = [c for c in spec["required"] if c not in raw.columns]
    if missing:
        errors.append(
            "Kolom wajib tidak ditemukan: " + ", ".join(missing)
            + ". Kolom yang terbaca di file: " + ", ".join(map(str, raw.columns)) + "."
        )
        return errors, warnings, None

    df = raw[spec["required"]].copy()  # kolom ekstra diabaikan

    null_cols = {c: int(n) for c, n in df.isna().sum().items() if n > 0}
    if null_cols:
        errors.append("Ada nilai kosong pada kolom: " + ", ".join(f"{c} ({n} baris)" for c, n in null_cols.items()) + ".")

    typed = prepare(key, df)
    for col in spec["numeric"]:
        bad = int(typed[col].isna().sum() - df[col].isna().sum())
        if bad > 0:
            errors.append(f"Kolom '{col}' harus berisi angka, tetapi {bad} baris tidak bisa dibaca sebagai angka.")
    for col in DATE_COLUMNS[key]:
        bad = int(typed[col].isna().sum() - df[col].isna().sum())
        if bad > 0:
            errors.append(f"Kolom '{col}' harus berisi tanggal yang valid, tetapi {bad} baris tidak bisa dibaca sebagai tanggal.")

    id_col = spec["id"]
    dup = int(df[id_col].duplicated().sum())
    if dup:
        errors.append(f"Ditemukan {dup} nilai duplikat pada kolom ID '{id_col}'.")

    for col, allowed in spec["allowed"].items():
        invalid = sorted(set(df[col].dropna().astype(str)) - allowed)
        if invalid:
            errors.append(f"Kolom '{col}' berisi nilai tidak dikenal: {', '.join(invalid)}. Nilai yang diizinkan: {', '.join(sorted(allowed))}.")

    num_ok = [c for c in spec["numeric"] if c in typed and typed[c].notna().all()]
    for col in num_ok:
        if col != "price" and (typed[col] < 0).any():
            errors.append(f"Kolom '{col}' tidak boleh bernilai negatif.")
    if key == "transaksi" and "jumlah" in num_ok and (typed["jumlah"] <= 0).any():
        errors.append("Kolom 'jumlah' pada transaksi harus lebih dari 0.")

    if errors:
        return errors, warnings, None

    # Peringatan (tidak memblokir upload)
    if key in ("produk_jadi", "stok", "bahan_baku"):
        calc = typed["stok_awal"] + typed["total_masuk"] - typed["total_keluar"]
        n = int((calc != typed["stok_akhir"]).sum())
        if n:
            warnings.append(f"{n} baris memiliki stok_akhir yang tidak sesuai rumus stok_awal + total_masuk - total_keluar.")
    if key == "stok":
        expected = status_for_stock(typed["stok_akhir"])
        n = int((expected != typed["status_stok"]).sum())
        if n:
            warnings.append(f"{n} baris memiliki status_stok yang tidak sesuai aturan (Empty=0, Low=1-5, Safe>5).")
    return errors, warnings, typed


# --------------------------------------------------------------------------- gabungan data
def build_master(stok: pd.DataFrame, produk: pd.DataFrame) -> pd.DataFrame:
    """Dataset stok (status Safe/Low/Empty) + min_stock dari dataset produk jadi.

    Hanya min_stock yang diambil. Kolom stock_status (Aman/Menipis/Habis) sengaja
    TIDAK digabung agar kedua skema status tidak tercampur.
    """
    return stok.merge(produk[["product_id", "min_stock"]], on="product_id", how="left", validate="one_to_one")


def product_name_map(stok: pd.DataFrame) -> dict:
    return dict(zip(stok["product_id"], stok["product_name"]))


def trans_with_names(trans: pd.DataFrame, stok: pd.DataFrame) -> pd.DataFrame:
    """Menambah nama produk & kategori ke transaksi lewat product_id (many-to-one, tanpa duplikasi baris)."""
    ref = stok[["product_id", "product_name", "category"]]
    out = trans.merge(ref, on="product_id", how="left", validate="many_to_one")
    assert len(out) == len(trans), "Join mengubah jumlah baris transaksi"
    out["product_name"] = out["product_name"].fillna("(tidak ada di master)")
    out["category"] = out["category"].fillna("-")
    return out


def status_counts(df: pd.DataFrame, col: str = "status_stok") -> dict:
    vc = df[col].value_counts()
    return {s: int(vc.get(s, 0)) for s in STATUS_ORDER}


def totals(df: pd.DataFrame) -> dict:
    return {c: int(df[c].sum()) for c in ["stok_awal", "total_masuk", "total_keluar", "stok_akhir"]}


# --------------------------------------------------------------------------- pemeriksaan menyeluruh
def run_checks(data: dict) -> list[dict]:
    """Pemeriksaan lintas-dataset. Status: PASS / FAIL / INFO."""
    checks: list[dict] = []

    def add(group, name, ok, detail, info=False):
        checks.append({"Kelompok": group, "Pemeriksaan": name,
                       "Status": "INFO" if info else ("PASS" if ok else "FAIL"), "Detail": detail})

    for key, spec in DATASETS.items():
        df = data[key]
        g = spec["label"]
        add(g, "Jumlah baris & kolom", True, f"{len(df)} baris, {df.shape[1]} kolom", info=True)
        miss = int(df.isna().sum().sum())
        add(g, "Tidak ada nilai kosong", miss == 0, f"{miss} sel kosong")
        dup = int(df[spec["id"]].duplicated().sum())
        add(g, f"Tidak ada duplikasi {spec['id']}", dup == 0, f"{dup} duplikat")
        if key in ("produk_jadi", "stok", "bahan_baku"):
            calc = df["stok_awal"] + df["total_masuk"] - df["total_keluar"]
            bad = int((calc != df["stok_akhir"]).sum())
            add(g, "stok_akhir = stok_awal + total_masuk - total_keluar", bad == 0, f"{bad} baris tidak sesuai dari {len(df)}")
            add(g, "Tidak ada stok akhir negatif", int((df["stok_akhir"] < 0).sum()) == 0,
                f"{int((df['stok_akhir'] < 0).sum())} baris negatif")

    stok, prod, trans = data["stok"], data["produk_jadi"], data["transaksi"]

    exp = status_for_stock(stok["stok_akhir"])
    bad = int((exp != stok["status_stok"]).sum())
    add("Konsistensi antar-dataset", "status_stok sesuai aturan Empty=0 / Low=1-5 / Safe>5", bad == 0, f"{bad} baris tidak sesuai")

    same_ids = set(stok["product_id"]) == set(prod["product_id"])
    add("Konsistensi antar-dataset", "product_id dataset stok = dataset produk jadi", same_ids,
        f"stok: {stok['product_id'].nunique()} ID, produk jadi: {prod['product_id'].nunique()} ID")

    if same_ids:
        j = stok.merge(prod, on="product_id", suffixes=("_s", "_p"))
        diff = sum(int((j[f"{c}_s"] != j[f"{c}_p"]).sum()) for c in ["stok_awal", "total_masuk", "total_keluar", "stok_akhir"])
        add("Konsistensi antar-dataset", "Angka stok di dataset stok = dataset produk jadi", diff == 0, f"{diff} sel berbeda")

    unknown = sorted(set(trans["product_id"]) - set(stok["product_id"]))
    add("Konsistensi antar-dataset", "Semua product_id transaksi ada di dataset stok", not unknown,
        "semua cocok" if not unknown else "tidak cocok: " + ", ".join(unknown[:10]))

    agg = trans.pivot_table(index="product_id", columns="jenis_transaksi", values="jumlah", aggfunc="sum", fill_value=0)
    for c in ("MASUK", "KELUAR"):
        if c not in agg:
            agg[c] = 0
    cmp = stok.set_index("product_id")[["total_masuk", "total_keluar"]].join(agg, how="left").fillna(0)
    d_in = int((cmp["total_masuk"] != cmp["MASUK"]).sum())
    d_out = int((cmp["total_keluar"] != cmp["KELUAR"]).sum())
    add("Konsistensi antar-dataset", "Total MASUK/KELUAR transaksi per produk = total_masuk/total_keluar di dataset stok",
        d_in == 0 and d_out == 0, f"{d_in} produk beda di masuk, {d_out} produk beda di keluar")

    add("Transaksi", "Periode transaksi", True,
        f"{trans['tanggal'].min():%d %b %Y} s.d. {trans['tanggal'].max():%d %b %Y}", info=True)

    t = totals(stok)
    same = all(t[k] == v for k, v in REFERENCE_TOTALS.items())
    add("Pembanding", "Total stok dibanding angka acuan Data Science (608 / 620 / 896 / 332)", same,
        f"hasil: {t['stok_awal']} / {t['total_masuk']} / {t['total_keluar']} / {t['stok_akhir']}" + ("" if same else " (berbeda dari angka acuan)"),
        info=not same)
    return checks
