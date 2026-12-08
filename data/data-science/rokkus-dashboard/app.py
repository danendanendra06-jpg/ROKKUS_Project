"""ROKKUS Stock Intelligence -- dashboard Data Science (Streamlit).

Jalankan:  streamlit run app.py
"""
import streamlit as st

st.set_page_config(
    page_title="ROKKUS Stock Intelligence",
    page_icon=":material/inventory_2:",
    layout="wide",
    initial_sidebar_state="expanded",
)

from utils import data as D  # noqa: E402
from utils.state import overrides  # noqa: E402
from utils.embed import apply as apply_embed  # noqa: E402
from utils.ui import load_css  # noqa: E402

load_css()
apply_embed(st)  # sembunyikan sidebar bila dibuka di iframe website (?embed=true)

pages = {
    "Analisis Utama": [
        st.Page("views/overview.py", title="Overview", icon=":material/space_dashboard:", default=True),
        st.Page("views/stock_condition.py", title="Visualisasi Kondisi Stok", icon=":material/monitoring:", url_path="kondisi-stok"),
        st.Page("views/best_sellers.py", title="Analisis Produk Terlaris", icon=":material/trophy:", url_path="produk-terlaris"),
        st.Page("views/daily_sales.py", title="Analisis Penjualan Harian", icon=":material/calendar_month:", url_path="penjualan-harian"),
        st.Page("views/stock_turnover.py", title="Analisis Perputaran Stok", icon=":material/autorenew:", url_path="perputaran-stok"),
        st.Page("views/material_price.py", title="Analisis Harga Bahan Baku", icon=":material/payments:", url_path="harga-bahan-baku"),
        st.Page("views/data_explorer.py", title="Data Explorer", icon=":material/table_view:"),
        st.Page("views/material_reference.py", title="Referensi Bahan Baku Publik", icon=":material/label:"),
    ],
    "Detail Data": [
        st.Page("views/product_inventory.py", title="Product Inventory", icon=":material/inventory_2:"),
        st.Page("views/transaction_analysis.py", title="Transaction Analysis", icon=":material/swap_vert:"),
        st.Page("views/raw_material.py", title="Raw Material Monitoring", icon=":material/grain:"),
    ],
}
nav = st.navigation(pages)

ov = overrides()
if ov:
    names = ", ".join(D.DATASETS[k]["file"] for k in ov)
    src = f'<span class="up">Memakai data unggahan:</span> {names}'
else:
    src = "Memakai file CSV asli di folder <b>data/</b>"
st.sidebar.markdown(
    f'<div class="side-note"><b>Data stok/transaksi</b><br>Angka stok dan transaksi dashboard menggunakan data simulasi untuk pengembangan/pengujian, bukan stok aktual UMKM.<br><br>'
    f'<b>Referensi bahan baku</b><br>Katalog kandidat produk publik tersedia pada halaman Referensi Bahan Baku Publik; bukan bukti produk yang digunakan UMKM.<br><br>{src}<br><br>'
    f"Asah 2026 · Data Science<br>Tim A26-CS159</div>",
    unsafe_allow_html=True,
)

nav.run()
