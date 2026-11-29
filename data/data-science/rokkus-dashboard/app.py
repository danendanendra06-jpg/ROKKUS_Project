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
from utils.ui import load_css  # noqa: E402

load_css()

pages = [
    st.Page("views/overview.py", title="Overview", icon=":material/space_dashboard:", default=True),
    st.Page("views/product_inventory.py", title="Product Inventory", icon=":material/inventory_2:"),
    st.Page("views/transaction_analysis.py", title="Transaction Analysis", icon=":material/swap_vert:"),
    st.Page("views/raw_material.py", title="Raw Material Monitoring", icon=":material/grain:"),
    st.Page("views/data_explorer.py", title="Data Explorer", icon=":material/table_view:"),
]
nav = st.navigation(pages)

ov = overrides()
if ov:
    names = ", ".join(D.DATASETS[k]["file"] for k in ov)
    src = f'<span class="up">Memakai data unggahan:</span> {names}'
else:
    src = "Memakai file CSV asli di folder <b>data/</b>"
st.sidebar.markdown(
    f'<div class="side-note"><b>Data sintetis (dummy)</b><br>Seluruh angka adalah simulasi untuk pengembangan dan '
    f"pengujian, bukan kondisi stok aktual UMKM.<br><br>{src}<br><br>"
    f"Asah 2026 · Data Science<br>Tim A26-CS159</div>",
    unsafe_allow_html=True,
)

nav.run()
