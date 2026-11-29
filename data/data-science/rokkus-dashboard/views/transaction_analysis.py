import html

import plotly.express as px
import streamlit as st

from utils import insights as I
from utils import ui
from utils.state import get_core


def _top_chart(df, by_count: bool):
    k = df[df["jenis_transaksi"] == "KELUAR"]
    if k.empty:
        ui.notice("Tidak ada transaksi KELUAR pada filter saat ini.", "warn")
        return
    if by_count:
        g = k.groupby("product_name").size().rename("Transaksi").reset_index()
        val, label = "Transaksi", "Jumlah transaksi KELUAR"
    else:
        g = k.groupby("product_name")["jumlah"].sum().rename("Kuantitas").reset_index()
        val, label = "Kuantitas", "Kuantitas KELUAR (unit)"
    g = g.sort_values([val, "product_name"], ascending=[False, True]).head(10).sort_values(val)
    fig = px.bar(g, x=val, y="product_name", orientation="h", text=val, labels={"product_name": "", val: label})
    fig.update_traces(marker_color=ui.GOLD, textposition="outside", cliponaxis=False)
    ui.show_chart(ui.style_fig(fig, 380, legend=False))


def render():
    _, _, trans = get_core()
    ui.page_header("Transaction Analysis", "Analisis pergerakan stok dari transaksi MASUK dan KELUAR.",
                   tag=f"{len(trans)} transaksi")
    ui.notice("Data transaksi bersifat sintetis (dummy). Nama produk diambil dari dataset stok melalui product_id.")

    dmin, dmax = trans["tanggal"].min().date(), trans["tanggal"].max().date()
    with st.container(border=True):
        c1, c2, c3 = st.columns([1.1, 1.6, 1])
        rng = c1.date_input("Rentang tanggal", value=(dmin, dmax), min_value=dmin, max_value=dmax, key="tx_date")
        prods = c2.multiselect("Produk", sorted(trans["product_name"].unique()), key="tx_prod", placeholder="Semua produk")
        kinds = c3.multiselect("Jenis transaksi", ["MASUK", "KELUAR"], default=["MASUK", "KELUAR"], key="tx_kind")

    if not isinstance(rng, (tuple, list)) or len(rng) != 2:
        ui.notice("Pilih tanggal akhir pada filter rentang tanggal untuk melanjutkan.", "warn")
        return

    df = trans[(trans["tanggal"].dt.date >= rng[0]) & (trans["tanggal"].dt.date <= rng[1])]
    if prods:
        df = df[df["product_name"].isin(prods)]
    df = df[df["jenis_transaksi"].isin(kinds)]

    m, k = df[df["jenis_transaksi"] == "MASUK"], df[df["jenis_transaksi"] == "KELUAR"]
    ui.kpi_row([
        ui.kpi("Transaksi MASUK", ui.fmt(len(m)), "jumlah transaksi", "in"),
        ui.kpi("Transaksi KELUAR", ui.fmt(len(k)), "jumlah transaksi", "out", "gold"),
        ui.kpi("Kuantitas Masuk", ui.fmt(m["jumlah"].sum()), "unit", "in"),
        ui.kpi("Kuantitas Keluar", ui.fmt(k["jumlah"].sum()), "unit", "out", "gold"),
    ])
    st.caption(f"Menampilkan {len(df)} dari {len(trans)} transaksi.")

    if df.empty:
        ui.notice("Tidak ada transaksi yang cocok dengan filter. Perluas rentang tanggal atau pilihan produk.", "warn")
        return

    with st.container(border=True):
        ui.section("Tren Harian", "total kuantitas per tanggal")
        daily = (df.assign(Tanggal=df["tanggal"].dt.normalize())
                   .groupby(["Tanggal", "jenis_transaksi"], as_index=False)["jumlah"].sum()
                   .rename(columns={"jenis_transaksi": "Jenis", "jumlah": "Kuantitas"}))
        fig = px.line(daily, x="Tanggal", y="Kuantitas", color="Jenis", markers=True, color_discrete_map=ui.FLOW_COLORS)
        ui.show_chart(ui.style_fig(fig, 340))

    a, b = st.columns([1, 1])
    with a:
        with st.container(border=True):
            ui.section("Masuk vs Keluar", "total kuantitas")
            cmp = df.groupby("jenis_transaksi").agg(Kuantitas=("jumlah", "sum"), Transaksi=("jumlah", "size")).reset_index()
            fig = px.bar(cmp, x="jenis_transaksi", y="Kuantitas", color="jenis_transaksi", text="Kuantitas",
                         color_discrete_map=ui.FLOW_COLORS, hover_data={"Transaksi": True}, labels={"jenis_transaksi": ""})
            fig.update_traces(textposition="outside", cliponaxis=False)
            ui.show_chart(ui.style_fig(fig, 380, legend=False))
    with b:
        with st.container(border=True):
            ui.section("Top 10 Produk: Transaksi KELUAR Terbanyak", "berdasarkan jumlah transaksi")
            _top_chart(df, by_count=True)

    with st.container(border=True):
        ui.section("Top 10 Produk: Kuantitas KELUAR Tertinggi", "berdasarkan total unit")
        _top_chart(df, by_count=False)

    ins = I.transaction_insights(df)
    if ins:
        with st.container(border=True):
            ui.section("Insight Transaksi", "berdasarkan filter saat ini")
            for line in ins:
                st.markdown(f'<div class="insight"><span class="dot"></span><span>{html.escape(line)}</span></div>', unsafe_allow_html=True)

    ui.section("Data Transaksi", "hasil filter")
    view = df[["transaction_id", "tanggal", "product_id", "product_name", "category", "jenis_transaksi", "jumlah"]].sort_values("tanggal")
    st.dataframe(view, use_container_width=True, hide_index=True, height=360,
                 column_config={"tanggal": st.column_config.DatetimeColumn("tanggal", format="YYYY-MM-DD HH:mm")})
    st.download_button("Unduh transaksi terfilter (CSV)", view.to_csv(index=False).encode("utf-8"), "transaksi_terfilter_rokkus.csv", "text/csv")


render()
