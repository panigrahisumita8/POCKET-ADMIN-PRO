
const $ = id => document.getElementById(id);

let port = null;
let reader = null;
let writer = null;
let connected = false;
let buffer = "";
let files = [];
let pendingDownload = null;

function log(message) {
    const box = $("logs");

    if (!box) return;

    if (box.querySelector(".empty")) box.innerHTML = "";

    const row = document.createElement("div");
    row.className = "log";

    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();

    row.append(time, document.createTextNode(message));
    box.prepend(row);
}

function state(value) {
    connected = value;

    $("status").textContent = value
        ? "● CONNECTED"
        : "● DISCONNECTED";

    $("status").className = "status " + (value ? "on" : "off");

    $("connect").textContent = value
        ? "Disconnect"
        : "Connect HC-05";

    $("linkValue").textContent = value ? "Online" : "Offline";
    $("linkInfo").textContent = value
        ? "Serial connection active"
        : "No serial connection";

    $("controllerValue").textContent = value ? "Arduino" : "Unknown";
}

async function connect() {
    if (connected) {
        try {
            if (reader) await reader.cancel();
            if (writer) writer.releaseLock();
            if (reader) reader.releaseLock();
            if (port) await port.close();
        } catch (e) {
            log("Disconnect warning: " + e.message);
        }

        port = reader = writer = null;
        state(false);
        log("Disconnected");
        return;
    }

    if (!("serial" in navigator)) {
        alert("Web Serial is unavailable in this browser.");
        log("Web Serial unsupported");
        return;
    }

    try {
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 9600 });

        writer = port.writable.getWriter();
        reader = port.readable.getReader();

        state(true);
        log("Bluetooth serial connection opened");

        readLoop();
        await send("PING");

    } catch (e) {
        log("Connection failed: " + e.message);
        alert(e.message);
    }
}

async function send(command) {
    if (!writer) {
        alert("Connect first");
        return;
    }

    try {
        await writer.write(
            new TextEncoder().encode(command + "\n")
        );

        log("Sent: " + command);

    } catch (e) {
        log("Send failed: " + e.message);
    }
}

async function readLoop() {
    const decoder = new TextDecoder();

    try {
        while (connected && reader) {
            const { value, done } = await reader.read();

            if (done) break;

            if (value) {
                buffer += decoder.decode(value, { stream: true });

                let position;

                while ((position = buffer.indexOf("\n")) >= 0) {
                    const line = buffer.slice(0, position).trim();
                    buffer = buffer.slice(position + 1);

                    if (line) handleLine(line);
                }
            }
        }
    } catch (e) {
        if (connected) log("Read error: " + e.message);
    }
}

function handleLine(line) {
    log("Device: " + line);

    if (line === "PONG") {
        $("linkInfo").textContent = "Arduino responded";
    }

    if (line.startsWith("STATUS|")) {
        $("controllerValue").textContent = "Online";
        $("sdValue").textContent =
            line.includes("SD=OK") ? "Available" : "Unavailable";
    }

    if (line === "SD_OK") {
        $("sdValue").textContent = "Available";
    }

    if (line === "SD_ERROR") {
        $("sdValue").textContent = "Unavailable";
    }

    if (line.startsWith("FILE|")) {
        const parts = line.split("|");

        const file = {
            name: parts[1],
            type: parts[2]
        };

        files.push(file);
        displayFile(file);
    }

    if (line === "LIST_DONE") {
        log("SD-card listing complete");
    }

    if (line.startsWith("FILE_SIZE|")) {
        log("File size received: " + line.split("|")[1] + " bytes");
    }

    if (line === "FILE_END") {
        log("File transfer finished");
    }
}

function displayFile(file) {
    const box = $("files");

    if (box.querySelector(".empty")) {
        box.innerHTML = "";
    }

    const row = document.createElement("div");
    row.className = "file";

    const icon = document.createElement("div");
    icon.className = "file-icon";
    icon.textContent = file.type === "DIR" ? "▰" : "▤";

    const name = document.createElement("b");
    name.textContent = file.name;

    row.append(icon, name);

    if (file.type !== "DIR") {
        const download = document.createElement("button");
        download.className = "secondary";
        download.textContent = "Download";

        download.onclick = () => {
            downloadFile(file.name);
        };

        row.append(download);
    }

    box.append(row);
}

function refresh() {
    if (!connected) {
        alert("Connect the Arduino first");
        return;
    }

    files = [];
    $("files").innerHTML = "";
    send("LIST");
}

function downloadFile(filename) {
    if (!connected) {
        alert("Connect the Arduino first");
        return;
    }

    log("Requested download: " + filename);
    send("GET|" + filename);

    alert("Download protocol is not yet implemented on the Arduino.");
}

function uploadFile(file) {
    if (!connected) {
        alert("Connect the Arduino first");
        return;
    }

    log("Selected upload: " + file.name);

    alert("Upload protocol is not yet implemented on the Arduino.");
}

function chooseUpload() {
    let picker = $("uploadPicker");

    if (!picker) {
        picker = document.createElement("input");
        picker.type = "file";
        picker.id = "uploadPicker";
        picker.hidden = true;

        document.body.appendChild(picker);

        picker.addEventListener("change", () => {
            if (picker.files.length) {
                uploadFile(picker.files[0]);
            }
        });
    }

    picker.click();
}

function page(name) {
    document.querySelectorAll(".page").forEach(element => {
        element.classList.add("hidden");
    });

    $(name).classList.remove("hidden");

    document.querySelectorAll(".nav").forEach(element => {
        element.classList.toggle(
            "active",
            element.dataset.page === name
        );
    });

    $("heading").textContent =
        name === "storage" ? "SD Card Explorer" :
        name === "activity" ? "Activity Log" :
        "Dashboard";

    if (name === "storage" && connected) {
        refresh();
    }
}
