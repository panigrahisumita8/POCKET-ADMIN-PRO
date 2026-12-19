# PocketAdmin Pro — GitHub Pages starter

## Upload and publish
1. Extract this ZIP.
2. Create a GitHub repository (for example `PocketAdmin`).
3. Upload `index.html`, `style.css`, `script.js`, `README.md`, and the `arduino` folder.
4. Open repository **Settings → Pages**.
5. Select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
6. Open the GitHub Pages URL shown there.

## Hardware sketch
Upload `arduino/PocketAdmin.ino` to the Arduino UNO R4.

Suggested wiring for the sketch:
- HC-05 TXD → Arduino D0 / RX1
- HC-05 RXD ← Arduino D1 / TX1 through a suitable 5V-to-3.3V level divider
- HC-05 GND → GND; VCC according to the breakout board specification
- microSD CS → D4
- microSD SCK → D13; MOSI → D11; MISO → D12
- SD VCC must match the module's voltage requirements

The Arduino sketch uses Serial1 at 9600 baud for HC-05 and USB Serial at 115200 for diagnostics.

## Bluetooth compatibility — please read
GitHub Pages can host the HTML dashboard, but it cannot make a browser support Bluetooth. HC-05 normally uses Bluetooth Classic SPP. The Web Serial API is supported mainly in desktop Chromium browsers and is generally not available in standard Android Chrome. Pairing HC-05 to the phone does not mean this page can connect to it. Test on your actual phone/browser before relying on the Bluetooth button. A native Android serial app or a different BLE-capable hardware module would be needed for direct phone-browser connectivity if Web Serial is unavailable.

## Current prototype functions
- Connect/disconnect using Web Serial where supported
- PING connection test
- STATUS request
- List root-directory SD filenames

Not yet implemented: file transfer, PC monitoring, PC file management, remote laptop control, cloud relay, and authentication. GitHub Pages is static hosting and cannot run a Python laptop agent or directly inspect/control your PC.
