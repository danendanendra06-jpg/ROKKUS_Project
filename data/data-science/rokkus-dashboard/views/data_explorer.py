import pandas as pd
import streamlit as st

from utils import data as D
from utils import ui
from utils.state import clear_override, get_data, overrides, set_override


def _read_upload(up):
    """Baca CSV unggahan. Mengembalikan (DataFrame | None, pesan_error | None)."""
    try:
        try:
            return pd.read_csv(up), None
        except UnicodeDecodeError:
            up.seek(0)
            return pd.read_csv(up, encoding="latin-1"), None
    except pd.errors.EmptyDataError:
        return None, "File kosong atau tidak berisi header kolom."
    except pd.errors.ParserError as e:
        return None, f"File bukan CSV yang valid: {e}"
    except Exception as e:  # noqa: BLE001
        return None, f"File tidak dapat dibaca sebagai CSV: {e}"


def _upload_block(key: str):
    spec = D.DATASETS[key]
    ov = overrides()
    with st.container(border=True):
        ui.section("Perbarui Data (Upload CSV)", "file asli di folder data/ tidak diubah")
        if key in ov:
            ui.notice(f"Dataset ini sedang memakai file unggahan: {ov[key]['filename']}. Halaman lain ikut memakai data ini.", "warn")
            if st.button("Kembalikan ke data asli", key=f"reset_{key}", type="secondary"):
                clear_override(key)
                st.rerun()
        st.caption("Kolom wajib: " + ", ".join(spec["required"]))
        up = st.file_uploader("Pilih file CSV", type=["csv"], key=f"upl_{key}")
        if up is None:
            return
        raw, err = _read_upload(up)
        if err:
            st.error(err)
            return
        errors, warnings, typed = D.validate_upload(key, raw)
        if errors:
            st.error("File ditolak karena struktur atau isinya tidak sesuai:")
            for e in errors:
                st.markdown(f"- {e}")
            return
        st.success(f"File valid: {len(typed)} baris, {typed.shape[1]} kolom.")
        for w in warnings:
            st.warning(w)
        st.dataframe(typed.head(10), use_container_width=True, hide_index=True)
        if st.button("Gunakan data ini di dashboard", key=f"apply_{key}"):
            set_override(key, typed, up.name)
            st.rerun()


def render():
    data = get_data()
    ui.page_header("Data Explorer", "Telusuri dataset yang dipakai dashboard, periksa kualitas data, dan perbarui data lewat upload CSV.")
    ui.notice("Seluruh dataset bawaan adalah data sintetis (dummy). Data unggahan hanya disimpan selama sesi browser dan tidak menimpa file asli.")

    key = st.selectbox("Pilih dataset", list(D.DATASETS), format_func=lambda k: f"{D.DATASETS[k]['label']}  ·  {D.DATASETS[k]['file']}", key="dx_ds")
    df = data[key]
    src = overrides()[key]["filename"] + " (unggahan)" if key in overrides() else D.DATASETS[key]["file"] + " (asli)"

    ui.kpi_row([
        ui.kpi("Jumlah Baris", ui.fmt(len(df)), src, "list"),
        ui.kpi("Jumlah Kolom", str(df.shape[1]), "kolom", "layers"),
        ui.kpi("Sel Kosong", str(int(df.isna().sum().sum())), "total missing values", "warn", "gold"),
    ])

    t1, t2, t3, t4, t5 = st.tabs(["Tabel Data", "Tipe Data", "Missing Values", "Ringkasan Statistik", "Validasi Seluruh Dataset"])
    with t1:
        st.dataframe(df, use_container_width=True, hide_index=True, height=420)
        st.download_button("Unduh dataset ini (CSV)", df.to_csv(index=False).encode("utf-8"), D.DATASETS[key]["file"], "text/csv")
    with t2:
        types = pd.DataFrame({"Kolom": df.columns, "Tipe Data": [str(t) for t in df.dtypes], "Nilai Unik": [int(df[c].nunique()) for c in df.columns],
                              "Contoh": [str(df[c].iloc[0]) if len(df) else "" for c in df.columns]})
        st.dataframe(types, use_container_width=True, hide_index=True)
    with t3:
        miss = pd.DataFrame({"Kolom": df.columns, "Missing": [int(df[c].isna().sum()) for c in df.columns]})
        miss["Persen"] = (miss["Missing"] / max(len(df), 1) * 100).round(1)
        st.dataframe(miss, use_container_width=True, hide_index=True)
        if miss["Missing"].sum() == 0:
            ui.notice("Tidak ada nilai kosong pada dataset ini.", "ok")
    with t4:
        num = df.select_dtypes("number")
        if num.empty:
            st.info("Dataset ini tidak memiliki kolom angka.")
        else:
            st.markdown("**Kolom angka**")
            st.dataframe(num.describe().T.round(2), use_container_width=True)
        cat = df.select_dtypes(exclude="number")
        if not cat.empty:
            st.markdown("**Kolom non-angka**")
            st.dataframe(cat.describe().T.astype(str), use_container_width=True)
    with t5:
        checks = pd.DataFrame(D.run_checks(data))
        npass, nfail = int((checks["Status"] == "PASS").sum()), int((checks["Status"] == "FAIL").sum())
        ui.notice(f"{npass} pemeriksaan PASS, {nfail} FAIL. Baris INFO hanya informasi.", "ok" if nfail == 0 else "warn")

        def color(v):
            return {"PASS": "background-color:#E3EFE5;color:#2E5A3F;font-weight:600",
                    "FAIL": "background-color:#F3DAD3;color:#8A2F1B;font-weight:600",
                    "INFO": "background-color:#F4F1E4;color:#5C5320;font-weight:600"}.get(v, "")

        st.dataframe(checks.style.map(color, subset=["Status"]), use_container_width=True, hide_index=True, height=min(900, 38 * (len(checks) + 1) + 3))

    _upload_block(key)


render()
