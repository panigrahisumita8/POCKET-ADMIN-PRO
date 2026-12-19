import streamlit as st
from datetime import datetime
from pathlib import Path

st.set_page_config(
    page_title="PocketAdmin | Control Center",
    page_icon="💻",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ------------------------------------------------------------
# PocketAdmin Pro dashboard UI
# This hosted version is a polished interface prototype.
# Live laptop/Arduino/SD data requires a separately secured agent.
# ------------------------------------------------------------

st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

:root {
  --bg: #07111f;
  --panel: #0d1b2d;
  --panel2: #10243a;
  --line: #1a4c73;
  --cyan: #19bfff;
  --blue: #268cff;
  --muted: #91a9c2;
  --text: #edf6ff;
}
html, body, [class*="css"] { font-family: Inter, sans-serif; }
.stApp {
  background:
    radial-gradient(circle at 78% 0%, rgba(0,145,255,.11), transparent 27%),
    linear-gradient(135deg, #07111f 0%, #081421 55%, #07101d 100%);
  color: var(--text);
}
.block-container { padding-top: 1.35rem; padding-bottom: 2rem; max-width: 1600px; }
[data-testid="stSidebar"] {
  background: linear-gradient(180deg,#0b1b2e,#081523);
  border-right: 1px solid #153b5a;
}
[data-testid="stSidebar"] * { color: #e4f2ff; }
[data-testid="stSidebar"] .stRadio label { padding: 8px 4px; }
h1,h2,h3,h4,p,span,label { color: var(--text); }
small, .muted { color: var(--muted); }
.hero {
  position: relative;
  border: 1px solid #17689d;
  border-radius: 18px;
  padding: 22px 26px;
  margin: 0 0 18px 0;
  background: linear-gradient(105deg,rgba(10,37,63,.98),rgba(8,20,36,.98) 70%);
  box-shadow: 0 0 26px rgba(0,153,255,.08), inset 0 0 30px rgba(0,136,255,.04);
}
.hero-title { font-size: 2.15rem; font-weight: 800; letter-spacing: -.8px; margin: 0; }
.hero-title span { color: #25c4ff; }
.hero-sub { color: #9db9d3; font-size: .98rem; margin-top: 2px; }
.hero-right { text-align: right; padding-top: 8px; }
.online-dot { color: #ffb84d; font-weight: 700; }
.panel {
  background: linear-gradient(145deg,rgba(15,33,53,.98),rgba(9,22,38,.98));
  border: 1px solid #1b4c72;
  border-radius: 16px;
  padding: 17px 18px;
  box-shadow: 0 8px 24px rgba(0,0,0,.14);
}
.metric {
  min-height: 132px;
  background: linear-gradient(145deg,#10243a,#0a192a);
  border: 1px solid #20547b;
  border-radius: 15px;
  padding: 16px 17px 12px;
  box-shadow: inset 0 0 24px rgba(0,155,255,.035);
}
.metric-k { color: #9cb6cf; font-size: .87rem; font-weight: 600; }
.metric-v { font-size: 1.85rem; font-weight: 800; color: #f0f8ff; margin-top: 8px; }
.metric-note { color: #7f9ab5; font-size: .76rem; margin-top: 4px; }
.section-title { font-size: 1.12rem; font-weight: 750; margin: 0 0 13px 0; }
.pill {
  display:inline-block; border-radius:999px; padding:5px 11px;
  background:#18334a; border:1px solid #285b7b; color:#b9d9ef;
  font-size:.75rem; font-weight:700;
}
.pill-warn { background:#3a2b16; border-color:#775323; color:#ffd18b; }
.pill-ok { background:#073b34; border-color:#087d69; color:#63f2ca; }
.file-row {
  display:flex; align-items:center; gap:10px; padding:10px 8px;
  border-bottom:1px solid rgba(83,126,160,.16);
}
.file-icon { width:34px; height:34px; display:flex; align-items:center; justify-content:center;
  border-radius:9px; background:#123452; font-size:1.05rem; }
.file-name { font-size:.87rem; font-weight:650; color:#e8f4ff; }
.file-meta { color:#8da9c2; font-size:.72rem; margin-top:2px; }
.activity-row { padding:9px 0; border-bottom:1px solid rgba(83,126,160,.16); color:#d7e8f7; font-size:.84rem; }
.activity-time { float:right; color:#86a4bf; font-size:.75rem; }
.device-row { padding:9px 0; border-bottom:1px solid rgba(83,126,160,.16); font-size:.86rem; }
div.stButton > button {
  width:100%; min-height:43px; border-radius:10px;
  background:linear-gradient(135deg,#103b65,#102b4a);
  border:1px solid #167cba; color:#eff8ff; font-weight:650;
}
div.stButton > button:hover { border-color:#2bc7ff; background:#164b78; color:white; }
div.stButton > button:disabled { opacity:.55; color:#9bb1c4; }
div[data-testid="stMetric"] {
  background:#10243a; border:1px solid #20547b; padding:14px; border-radius:13px;
}
hr { border-color:#183b58; }
footer { visibility:hidden; }
</style>
""", unsafe_allow_html=True)

if "page" not in st.session_state:
    st.session_state.page = "Dashboard"
if "selected_file" not in st.session_state:
    st.session_state.selected_file = None
if "activity" not in st.session_state:
    st.session_state.activity = [
        ("Dashboard opened", "Just now"),
        ("Hosted interface loaded", "Just now"),
        ("Waiting for laptop agent", "Pending"),
    ]

# Sidebar navigation
with st.sidebar:
    st.markdown("## 🛡️ PocketAdmin")
    st.caption("PERSONAL COMPUTER CONTROL PANEL")
    st.markdown("---")
    nav_items = [
        "Dashboard", "System Status", "SD Card Explorer", "File Manager",
        "App Launcher", "System Reports", "Settings", "About"
    ]
    page = st.radio("NAVIGATION", nav_items, index=nav_items.index(st.session_state.page), label_visibility="collapsed")
    st.session_state.page = page
    st.markdown("---")
    st.markdown("**DEVICE CONNECTIONS**")
    st.markdown('<span class="pill pill-warn">● Laptop agent offline</span>', unsafe_allow_html=True)
    st.markdown("<br>", unsafe_allow_html=True)
    st.markdown('<span class="pill pill-warn">● Arduino not paired</span>', unsafe_allow_html=True)
    st.markdown("<br>", unsafe_allow_html=True)
    st.markdown('<span class="pill pill-warn">● SD card not detected</span>', unsafe_allow_html=True)
    st.markdown("---")
    st.caption("PocketAdmin UI · v1.0")

# Header
h1, h2 = st.columns([3.4, 1])
with h1:
    st.markdown("""
    <div class="hero">
      <div class="hero-title">💻 Pocket<span>Admin</span></div>
      <div class="hero-sub">Personal Computer Control Panel · Smart device workspace</div>
    </div>
    """, unsafe_allow_html=True)
with h2:
    st.markdown("""
    <div class="hero hero-right">
      <div class="online-dot">● WEB PANEL ONLINE</div>
      <div class="hero-sub">Cloud dashboard ready</div>
    </div>
    """, unsafe_allow_html=True)

if page == "Dashboard":
    st.markdown("### Dashboard overview")
    st.caption("Your devices at a glance. Live readings appear after the laptop agent is securely paired.")

    cols = st.columns(4)
    metrics = [
        ("▣", "CPU USAGE", "—", "Awaiting laptop agent"),
        ("▤", "RAM USAGE", "—", "Awaiting laptop agent"),
        ("▰", "STORAGE FREE", "—", "Awaiting laptop agent"),
        ("◉", "TEMPERATURE", "—", "Not reported by agent"),
    ]
    for c, (ico, label, value, note) in zip(cols, metrics):
        with c:
            st.markdown(f"""
            <div class="metric">
              <div class="metric-k">{ico} &nbsp; {label}</div>
              <div class="metric-v">{value}</div>
              <div class="metric-note">{note}</div>
            </div>
            """, unsafe_allow_html=True)

    st.write("")
    left, right = st.columns([1.02, 1.48], gap="medium")
    with left:
        st.markdown('<div class="panel">', unsafe_allow_html=True)
        st.markdown('<div class="section-title">💻 &nbsp; Laptop Status</div>', unsafe_allow_html=True)
        st.markdown('<div style="text-align:center;padding:14px 0 5px;font-size:3rem;color:#ffbd61">◉</div>', unsafe_allow_html=True)
        st.markdown('<div style="text-align:center;font-size:1.12rem;font-weight:700">Waiting for laptop agent</div>', unsafe_allow_html=True)
        st.markdown('<div style="text-align:center;color:#8faac2;font-size:.8rem;margin-top:6px">The cloud dashboard is online. Your laptop is not connected yet.</div>', unsafe_allow_html=True)
        st.markdown("<br>", unsafe_allow_html=True)
        st.markdown('<span class="pill pill-warn">AGENT OFFLINE</span>', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

        st.write("")
        st.markdown('<div class="panel">', unsafe_allow_html=True)
        st.markdown('<div class="section-title">🕘 &nbsp; Recent Activity</div>', unsafe_allow_html=True)
        for item, when in st.session_state.activity[:5]:
            st.markdown(f'<div class="activity-row">● &nbsp; {item}<span class="activity-time">{when}</span></div>', unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

    with right:
        st.markdown('<div class="panel">', unsafe_allow_html=True)
        st.markdown('<div class="section-title">⚡ &nbsp; Quick Controls</div>', unsafe_allow_html=True)
        q1, q2, q3 = st.columns(3)
        controls = [
            (q1, "📊", "System Status", "System Status"),
            (q2, "📁", "File Manager", "File Manager"),
            (q3, "💾", "MicroSD Explorer", "SD Card Explorer"),
            (q1, "▦", "App Launcher", "App Launcher"),
            (q2, "🔒", "Lock Laptop", "Lock Laptop"),
            (q3, "📋", "System Reports", "System Reports"),
        ]
        for col, icon, label, target in controls:
            with col:
                if st.button(f"{icon}\n{label}", key=f"quick_{label}", disabled=(target == "Lock Laptop")):
                    if target != "Lock Laptop":
                        st.session_state.page = target
                        st.rerun()
        st.caption("Controls become active after secure laptop-agent pairing. Lock Laptop is intentionally disabled in this hosted preview.")
        st.markdown('</div>', unsafe_allow_html=True)

        st.write("")
        st.markdown('<div class="panel">', unsafe_allow_html=True)
        st.markdown('<div class="section-title">💾 &nbsp; MicroSD File Explorer</div>', unsafe_allow_html=True)
        st.markdown('<span class="pill pill-warn">DEMO FILES · NOT LIVE CARD DATA</span>', unsafe_allow_html=True)
        st.write("")
        files = [
            ("📄", "Project_Report.pdf", "PDF document", "2.4 MB"),
            ("🧩", "Arduino_Code.ino", "Arduino sketch", "8 KB"),
            ("📊", "Presentation.pptx", "Presentation", "5.1 MB"),
            ("🖼️", "Project_Photo.jpg", "Image", "1.8 MB"),
        ]
        for icon, name, kind, size in files:
            a, b, c = st.columns([.12, .62, .26])
            with a: st.write(icon)
            with b:
                st.markdown(f'<div class="file-name">{name}</div><div class="file-meta">{kind}</div>', unsafe_allow_html=True)
            with c:
                st.caption(size)
                if st.button("Select", key=f"file_{name}"):
                    st.session_state.selected_file = name
        if st.session_state.selected_file:
            st.success(f"Selected: {st.session_state.selected_file}")
            st.caption("Opening on PC will be available after authenticated laptop-agent pairing. This preview does not execute files.")
        st.markdown('</div>', unsafe_allow_html=True)

    st.write("")
    st.markdown('<div class="panel">', unsafe_allow_html=True)
    st.markdown('<div class="section-title">🔗 &nbsp; Connection & Devices</div>', unsafe_allow_html=True)
    d1, d2, d3 = st.columns(3)
    with d1: st.markdown("**💻 Laptop Python Agent**<br><span class='pill pill-warn'>Not connected</span>", unsafe_allow_html=True)
    with d2: st.markdown("**🔵 HC-05 Bluetooth**<br><span class='pill pill-warn'>Not paired</span>", unsafe_allow_html=True)
    with d3: st.markdown("**▣ Arduino UNO R4**<br><span class='pill pill-warn'>Not connected</span>", unsafe_allow_html=True)
    st.markdown('</div>', unsafe_allow_html=True)

elif page == "System Status":
    st.markdown("## 📊 System Status")
    st.info("Live CPU, memory and disk metrics will be displayed here after the laptop agent is paired.")
    st.metric("CPU usage", "—", help="No live laptop telemetry yet.")
    st.metric("Memory usage", "—")
    st.metric("Disk free space", "—")

elif page == "SD Card Explorer":
    st.markdown("## 💾 MicroSD Card Explorer")
    st.markdown('<span class="pill pill-warn">DEMO MODE · EXAMPLE FILENAMES ONLY</span>', unsafe_allow_html=True)
    st.write("")
    search = st.text_input("Search files", placeholder="Search by filename...")
    demo_files = [
        ("📄", "Project_Report.pdf", "PDF document", "2.4 MB"),
        ("🧩", "Arduino_Code.ino", "Arduino sketch", "8 KB"),
        ("📊", "Presentation.pptx", "Presentation", "5.1 MB"),
        ("🖼️", "Project_Photo.jpg", "Image", "1.8 MB"),
        ("🗜️", "System_Backup.zip", "Archive", "12 MB"),
    ]
    for icon, name, kind, size in demo_files:
        if search.lower() in name.lower():
            with st.container(border=True):
                a, b, c = st.columns([.12, .65, .23])
                with a: st.write(icon)
                with b:
                    st.markdown(f"**{name}**")
                    st.caption(f"{kind} · {size}")
                with c:
                    if st.button("Select", key=f"explore_{name}"):
                        st.session_state.selected_file = name
    if st.session_state.selected_file:
        st.success(f"Selected: {st.session_state.selected_file}")
    st.warning("This cloud preview cannot access the physical SD card yet. File opening and transfer will require a secured laptop agent. Executable and script files will not be auto-run.")

elif page == "File Manager":
    st.markdown("## 📁 File Manager")
    st.info("A permission-controlled file browser for selected laptop folders will be added after secure agent pairing.")
elif page == "App Launcher":
    st.markdown("## 🚀 App Launcher")
    st.info("Approved application shortcuts will be configured in a later version.")
elif page == "System Reports":
    st.markdown("## 📋 System Reports")
    st.info("Reports generated by the laptop agent will appear here after pairing.")
elif page == "Settings":
    st.markdown("## ⚙️ Settings")
    st.markdown("**Dashboard version:** 1.0 Pro UI")
    st.markdown("**Hosting:** Streamlit Community Cloud")
    st.markdown("**Device link:** Not configured")
    st.warning("Keep credentials in Streamlit Secrets or another secure secret store. Never commit tokens or passwords to GitHub.")
elif page == "About":
    st.markdown("## ℹ️ About PocketAdmin")
    st.write("PocketAdmin is a personal computer administration dashboard designed to work with a Windows laptop, Arduino UNO R4 Minima, HC-05 Bluetooth module and MicroSD card.")
    st.caption("This release is the hosted dashboard UI prototype. Hardware integration is a separate next step.")

st.divider()
st.caption("PocketAdmin · Smart Control Workspace · v1.0 · Hosted UI preview")
