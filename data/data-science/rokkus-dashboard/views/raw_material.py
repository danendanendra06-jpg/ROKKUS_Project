import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from utils import ui
from utils.state import get_data

STATUS_ORDER = ["Aman", "Menipis", "Habis"]  # skema status bahan baku (terpisah dari Safe/Low/Empty)


def render():
    bb = get_data()["bahan_baku"].copy()
    ui.page_header("Raw Material Monitoring", "Pemantauan stok bahan baku berdasarkan dataset estimasi sintetis.", tag=f"{len(bb)} bahan baku")

    basis = " ".join(sorted(set(bb["data_basis"].astype(str))))
    ui.notice("Data bahan baku adalah estimasi sintetis berdasarkan asumsi stok awal/masuk dan pemetaan kebutuhan bahan (BOM sintetis) "
              "yang belum dikonfirmasi pemilik UMKM. Bukan stok aktual.", "warn")
    with st.expander("Dasar data (kolom data_basis)"):
        st.write(basis)

    counts = bb["stock_status"].value_counts()
    ui.kpi_row([
        ui.kpi("Jumlah Bahan Baku", str(len(bb)), f"{bb['category'].nunique()} kategori", "box"),
        ui.kpi("Aman", str(int(counts.get("Aman", 0))), "stok ≥ batas minimum", "ok"),
        ui.kpi("Menipis", str(int(counts.get("Menipis", 0))), "stok di bawah batas minimum", "warn", "gold"),
        ui.kpi("Habis", str(int(counts.get("Habis", 0))), "stok 0", "x", "clay"),
    ])
    st.caption("Stok tidak dijumlahkan antar-bahan karena satuannya berbeda (gram, pcs, slice).")

    with st.container(border=True):
        c1, c2, c3 = st.columns([1.3, 1.2, 1.2])
        q = c1.text_input("Cari bahan baku", placeholder="mis. Selai atau BB013", key="rm_q")
        cats = c2.multiselect("Kategori", sorted(bb["category"].unique()), key="rm_cat", placeholder="Semua kategori")
        stats = c3.multiselect("Status", STATUS_ORDER, key="rm_status", placeholder="Semua status")

    df = bb
    if q.strip():
        k = q.strip().lower()
        df = df[df["material_name"].str.lower().str.contains(k, regex=False) | df["material_id"].str.lower().str.contains(k, regex=False)]
    if cats:
        df = df[df["category"].isin(cats)]
    if stats:
        df = df[df["stock_status"].isin(stats)]
    st.caption(f"Menampilkan {len(df)} dari {len(bb)} bahan baku.")

    if df.empty:
        ui.notice("Tidak ada bahan baku yang cocok dengan filter.", "warn")
        return

    left, right = st.columns([1, 1.5])
    with left:
        with st.container(border=True):
            ui.section("Distribusi Status", "Aman / Menipis / Habis")
            vc = df["stock_status"].value_counts()
            labels = [s for s in STATUS_ORDER if vc.get(s, 0) > 0]
            fig = go.Figure(go.Pie(labels=labels, values=[int(vc[s]) for s in labels], hole=0.64, sort=False,
                                   marker=dict(colors=[ui.STATUS_COLORS[s] for s in labels], line=dict(color="white", width=3)),
                                   textinfo="value", hovertemplate="%{label}: %{value} bahan<extra></extra>"))
            fig.add_annotation(text=f"<b>{len(df)}</b><br><span style='font-size:12px;color:#6B7A6F'>bahan</span>",
                               showarrow=False, font=dict(size=26, color=ui.FOREST))
            ui.show_chart(ui.style_fig(fig, 360))
    with right:
        with st.container(border=True):
            ui.section("Rasio Stok Akhir terhadap Min Stock", "garis 1,0 = tepat di batas minimum")
            r = df[df["min_stock"] > 0].copy()
            r["Rasio"] = (r["stok_akhir"] / r["min_stock"]).round(2)
            r = r.sort_values("Rasio")
            fig = px.bar(r, x="Rasio", y="material_name", orientation="h", color="stock_status",
                         color_discrete_map=ui.STATUS_COLORS, category_orders={"stock_status": STATUS_ORDER},
                         hover_data={"stok_akhir": True, "min_stock": True, "unit": True, "stock_status": False},
                         labels={"material_name": "", "stock_status": "Status"})
            fig.add_vline(x=1, line_dash="dash", line_color=ui.FOREST)
            ui.show_chart(ui.style_fig(fig, 360))

    ui.section("Tabel Bahan Baku", "estimasi sintetis")
    show_cols = ["material_id", "material_name", "category", "unit", "stok_awal", "total_masuk", "total_keluar", "stok_akhir", "min_stock", "stock_status"]
    names = ["ID", "Bahan", "Kategori", "Satuan", "Stok Awal", "Masuk", "Keluar", "Stok Akhir", "Min Stock", "Status"]
    view = df[show_cols].copy()
    view.columns = names
    st.dataframe(ui.style_status(view, "Status"), use_container_width=True, hide_index=True, height=min(740, 38 * (len(view) + 1) + 3))
    st.download_button("Unduh bahan baku terfilter (CSV)", df.to_csv(index=False).encode("utf-8"), "bahan_baku_terfilter_rokkus.csv", "text/csv")


render()
