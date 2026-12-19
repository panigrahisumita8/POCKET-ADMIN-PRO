
const $ = id => document.getElementById(id);

let port = null;
let reader = null;
let writer = null;
let connected = false;
let buffer = "";
let files = [];
let receiving = false;

// ===============================
// ACTIVITY LOG
// ===============================

function log(message) {
    const box = $("logs");
    if (!box) return;

    if (box.querySelector(".empty")) {
        box.innerHTML = "";
    }

    const row = document.createElement("div");
    row.className = "log";

    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();

    row.append(time, document.createTextNode(message));
    box.prepend(row);
}

// ===============================
// CONNECTION STATUS
// ===============================

function updateText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function state(value) {
    connected = value;

    updateText("status",
        value ? "● CONNECTED" : "● DISCONNECTED");

    $("status").className =
        "status " + (value ? "on" : "off");

    updateText("connect",
        value ? "Disconnect" : "↯ Connect HC-05");

    updateText("linkValue", value ? "Online" : "Offline");

    updateText("linkInfo",
        value ? "Serial connection active" : "Waiting for connection");

    updateText("controllerValue", value ? "Connected" : "Unknown");

    updateText("sideBluetooth",
        value ? "● Bluetooth Online" : "● Bluetooth Offline");

    updateText("btDeviceStatus",
        value ? "CONNECTED" : "OFFLINE");

    updateText("sideArduino",
        value ? "● Arduino Connected" : "● Arduino Unknown");
}

// ===============================
// BLUETOOTH CONNECT
// ===============================

async function connect() {

    if (connected) {
        await disconnect();
        return;
    }

    if (!("serial" in navigator)) {
        alert(
            "Web Serial is unavailable. " +
            "Android Chrome generally cannot directly access HC-05 Bluetooth Classic SPP."
        );
        log("Web Serial unsupported");
        return;
    }

    try {
        port = await navigator.serial.requestPort();

        await port.open({
            baudRate: 9600
        });

        writer = port.writable.getWriter();
        reader = port.readable.getReader();

        state(true);
        log("HC-05 serial connection established");

        readLoop();

        await send("PING");
        await send("STATUS");

    } catch (error) {
        log("Connection error: " + error.message);
        alert(error.message);
    }
}

// ===============================
// DISCONNECT
// ===============================

async function disconnect() {

    connected = false;

    try {
        if (reader) await reader.cancel();
        if (writer) writer.releaseLock();
        if (reader) reader.releaseLock();
        if (port) await port.close();
    } catch (error) {
        log("Disconnect: " + error.message);
    }

    reader = null;
    writer = null;
    port = null;
    buffer = "";

    state(false);
    log("Bluetooth disconnected");
}

// ===============================
// SEND COMMAND
// ===============================

async function send(command) {

    if (!connected || !writer) {
        alert("Connect HC-05 first");
        return;
    }

    try {
        await writer.write(
            new TextEncoder().encode(command + "\n")
        );

        log("COMMAND > " + command);

    } catch (error) {
        log("Send error: " + error.message);
    }
}

// ===============================
// RECEIVE DATA
// ===============================

async function readLoop() {

    const decoder = new TextDecoder();

    try {

        while (connected && reader) {

            const result = await reader.read();

            if (result.done) break;

            if (result.value) {

                buffer += decoder.decode(
                    result.value,
                    { stream: true }
                );

                let position;

                while ((position = buffer.indexOf("\n")) !== -1) {

                    const line = buffer.slice(0, position).trim();

                    buffer = buffer.slice(position + 1);

                    if (line) {
                        handleLine(line);
                    }
                }
            }
        }

    } catch (error) {

        if (connected) {
            log("Receive error: " + error.message);
            state(false);
        }
    }
}

// ===============================
// PROCESS ARDUINO RESPONSES
// ===============================

function handleLine(line) {

    log("DEVICE > " + line);

    if (line === "PONG") {
        updateText("linkInfo", "Arduino responded");
    }

    if (line === "SD_OK") {
        updateText("sdValue", "Available");
        updateText("sdStatus", "READY");
        updateText("storageConnection", "SD card detected");
    }

    if (line === "SD_ERROR") {
        updateText("sdValue", "Unavailable");
        updateText("sdStatus", "ERROR");
        updateText("storageConnection", "SD card unavailable");
    }

    if (line.startsWith("STATUS|")) {

        updateText("controllerValue", "Online");
        updateText("arduinoStatus", "ONLINE");

        if (line.includes("SD=OK")) {
            updateText("sdValue", "Available");
            updateText("sdStatus", "READY");
        } else {
            updateText("sdValue", "Unavailable");
            updateText("sdStatus", "ERROR");
        }
    }

    if (line.startsWith("FILE|")) {

        const parts = line.split("|");

        const file = {
            name: parts[1] || "Unknown",
            type: parts[2] || "FILE"
        };

        files.push(file);
        displayFile(file);
    }

    if (line === "LIST_DONE") {
        log("SD-card listing completed: " + files.length + " entries");
    }

    if (line === "LIST_ERROR") {
        log("Unable to read SD card");
    }

    if (line === "UPLOAD_COMPLETE") {
        log("SD upload completed");
    }

    if (line === "FILE_END") {
        log("SD download completed");
    }
}

// ===============================
// SD FILE DISPLAY
// ===============================

function displayFile(file) {

    const box = $("files");

    if (box.querySelector(".empty")) {
        box.innerHTML = "";
    }

    const row = document.createElement("div");
    row.className = "file";

    const icon = document.createElement("div");
    icon.className = "file-icon";
    icon.textContent =
        file.type === "DIR" ? "▰" : "▤";

    const name = document.createElement("b");
    name.textContent = file.name;

    row.append(icon, name);

    if (file.type !== "DIR") {

        const button = document.createElement("button");

        button.className = "secondary";
        button.textContent = "Download";

        button.onclick = () => downloadFile(file.name);

        row.append(button);
    }

    box.append(row);
}

// ===============================
// REFRESH SD CARD
// ===============================

function refresh() {

    if (!connected) {
        alert("Connect Arduino first");
        return;
    }

    files = [];

    $("files").innerHTML = "";

    log("Refreshing SD card");

    send("LIST");
}

// ===============================
// FILE DOWNLOAD REQUEST
// ===============================

function downloadFile(filename) {

    if (!connected) {
        alert("Connect Arduino first");
        return;
    }

    log("Download requested: " + filename);

    send("GET|" + filename);

    alert(
        "The current Arduino firmware does not yet implement " +
        "binary file downloading."
    );
}

// ===============================
// FILE UPLOAD SELECTION
// ===============================

function chooseUpload() {

    if (!connected) {
        alert("Connect Arduino first");
        return;
    }

    let picker = $("uploadPicker");

    if (!picker) {

        picker = document.createElement("input");

        picker.type = "file";
        picker.id = "uploadPicker";
        picker.hidden = true;

        document.body.appendChild(picker);

        picker.addEventListener("change", () => {

            if (picker.files.length > 0) {
                uploadFile(picker.files[0]);
            }

        });
    }

    picker.value = "";
    picker.click();
}

function uploadFile(file) {

    if (!connected) return;

    log("Upload selected: " + file.name);

    alert(
        "File selected. Actual SD-card upload requires " +
        "the matching Arduino transfer firmware."
    );
}

// ===============================
// PAGE NAVIGATION
// ===============================

function page(name) {

    document.querySelectorAll(".page").forEach(element => {
        element.classList.add("hidden");
    });

    const selected = $(name);

    if (selected) {
        selected.classList.remove("hidden");
    }

    document.querySelectorAll(".nav").forEach(element => {

        element.classList.toggle(
            "active",
            element.dataset.page === name
        );

    });

    const headings = {
        dashboard: "Dashboard",
        storage: "SD Card Explorer",
        laptop: "Laptop Manager",
        activity: "Activity Terminal"
    };

    updateText("heading", headings[name] || "Dashboard");

    if (name === "storage" && connected) {
        refresh();
    }
}

// ===============================
// STARTUP
// ===============================

window.addEventListener("load", () => {

    state(false);

    log("PocketAdmin Pro initialized");
    log("Waiting for HC-05 connection");

});
