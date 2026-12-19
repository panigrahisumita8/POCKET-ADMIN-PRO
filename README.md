# PocketAdmin Pro Dashboard

A polished Streamlit dashboard UI for the PocketAdmin project.

## Included
- Dark cyberdeck-inspired dashboard with sidebar navigation
- System metric cards (placeholders until agent pairing)
- Quick-control section
- MicroSD explorer panel with clearly labelled demo entries
- Device connection status
- Separate pages for system status, file manager, app launcher, reports and settings

## Run locally
```bash
pip install -r requirements.txt
streamlit run app.py
```

## Deploy on Streamlit Community Cloud
1. Create a GitHub repository named `PocketAdmin`.
2. Upload `app.py`, `requirements.txt`, and `README.md`.
3. Go to https://share.streamlit.io/ and sign in with GitHub.
4. Create an app using your repository, `main` branch and `app.py`.
5. Deploy.

## Important
This is a hosted UI prototype. Metric values and SD-card file entries are placeholders,
not live data. Streamlit Cloud cannot directly access your laptop's USB serial port,
physical MicroSD card or local files. Live control requires a separately running,
authenticated laptop agent and a secure communication channel.

Do not expose an unauthenticated remote-control server to the public internet.
Do not store passwords, tokens or private keys in GitHub. The dashboard does not
execute files from removable storage; future file-opening support should be limited
to approved document and media types.
