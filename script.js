
const pages = {
  dashboard: "Dashboard",
  keyboard: "Keyboard Control",
  mouse: "Mouse Control",
  media: "Media Control",
  windows: "Windows Control",
  terminal: "Command Terminal"
};

const terminalOutput = document.getElementById("terminalOutput");
const recentLogs = document.getElementById("recentLogs");
const toast = document.getElementById("toast");

let toastTimer;
let port = null;
let writer = null;
let reader = null;
let readLoopRunning = false;

// LOGGING

function log(message, type = "") {
  const time = new Date().toLocaleTimeString();

  const line = document.createElement("div");
  line.textContent = `[${time}] ${message}`;
  if (type) line.className = type;

  terminalOutput.appendChild(line);
  terminalOutput.scrollTop = terminalOutput.scrollHeight;

  const recent = document.createElement("div");
  recent.textContent = message;
  if (type) recent.className = type;

  recentLogs.prepend(recent);

  while (recentLogs.children.length > 5) {
    recentLogs.lastElementChild.remove();
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// CONNECTION STATUS

function updateConnectionStatus(connected) {
  const button = document.getElementById("connectBtn");

  if (button) {
    button.textContent = connected ? "Disconnect" : "Connect Bluetooth";
  }

  const status = document.getElementById("connectionStatus");

  if (status) {
    status.textContent = connected ? "CONNECTED" : "DISCONNECTED";
  }
}

// PAGE NAVIGATION

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.page;

    document.querySelectorAll(".nav").forEach(nav =>
      nav.classList.remove("active")
    );

    document.querySelectorAll(".page").forEach(page =>
      page.classList.remove("active")
    );

    button.classList.add("active");
    document.getElementById(target).classList.add("active");

    document.getElementById("pageTitle").textContent = pages[target];
    document.getElementById("currentPage").textContent =
      pages[target].toUpperCase();

    log(`Opened ${pages[target]} page.`);
  });
});

// BLUETOOTH CLASSIC RFCOMM CONNECTION

async function connectBluetooth() {
  if (!("serial" in navigator)) {
    showToast("Web Serial is not supported in this browser.");
    log("Web Serial API unavailable.", "terminal-warning");
    return;
  }

  try {
    log("Opening Bluetooth device selection...");

    port = await navigator.serial.requestPort();

    await port.open({ baudRate: 9600 });

    if (!port.writable) {
      throw new Error("Bluetooth serial output unavailable.");
    }

    writer = port.writable.getWriter();

    updateConnectionStatus(true);

    log("Bluetooth serial connection established.", "terminal-success");
    showToast("HC-05 connected successfully!");

    startReadLoop();

  } catch (error) {
    log(`Connection error: ${error.message}`, "terminal-warning");
    showToast(`Connection failed: ${error.message}`);
    updateConnectionStatus(false);
  }
}

// RECEIVE ARDUINO RESPONSES

async function startReadLoop() {
  if (!port || !port.readable || readLoopRunning) return;

  readLoopRunning = true;

  try {
    reader = port.readable.getReader();

    const decoder = new TextDecoder();

    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      if (value) {
        log("Arduino: " + decoder.decode(value));
      }
    }
  } catch (error) {
    log("Read error: " + error.message, "terminal-warning");
  } finally {
    if (reader) {
      reader.releaseLock();
      reader = null;
    }

    readLoopRunning = false;
  }
}

// DISCONNECT

async function disconnectBluetooth() {
  try {
    if (writer) {
      writer.releaseLock();
      writer = null;
    }

    if (reader) {
      await reader.cancel();
    }

    if (port) {
      await port.close();
      port = null;
    }

    updateConnectionStatus(false);

    log("Bluetooth disconnected.");
    showToast("Bluetooth disconnected.");

  } catch (error) {
    log("Disconnect error: " + error.message, "terminal-warning");
  }
}

document.getElementById("connectBtn").addEventListener("click", () => {
  if (port && port.readable) {
    disconnectBluetooth();
  } else {
    connectBluetooth();
  }
});

// SEND COMMANDS

async function sendCommand(command) {
  if (!writer) {
    showToast("Connect HC-05 first.");
    log(`Not sent: ${command}. Bluetooth disconnected.`, "terminal-warning");
    return;
  }

  try {
    await writer.write(
      new TextEncoder().encode(command + "\n")
    );

    log(`Sent: ${command}`, "terminal-success");

  } catch (error) {
    log(`Send failed: ${error.message}`, "terminal-warning");
    showToast("Command transmission failed.");
  }
}

// DASHBOARD BUTTONS

document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("click", () => {
    sendCommand(button.dataset.command);
  });
});

// TEXT INPUT

document.getElementById("typeBtn").addEventListener("click", () => {
  const text = document.getElementById("typingText").value;

  if (!text.trim()) {
    showToast("Enter some text first.");
    return;
  }

  sendCommand("TYPE:" + text);
});

// MOUSE SPEED

document.getElementById("mouseSpeed").addEventListener("input", event => {
  document.getElementById("speedValue").textContent = event.target.value;
});

// TERMINAL

function terminalCommand() {
  const input = document.getElementById("terminalInput");
  const command = input.value.trim();

  if (!command) return;

  input.value = "";

  if (command.toLowerCase() === "help") {
    log("Commands: help, status, clear");
  } else if (command.toLowerCase() === "status") {
    log(port ? "Bluetooth connection active." : "Bluetooth disconnected.");
  } else if (command.toLowerCase() === "clear") {
    terminalOutput.innerHTML = "";
  } else {
    sendCommand(command);
  }
}

document.getElementById("terminalSend").addEventListener(
  "click",
  terminalCommand
);

document.getElementById("terminalInput").addEventListener(
  "keydown",
  event => {
    if (event.key === "Enter") terminalCommand();
  }
);

document.getElementById("clearLogs").addEventListener("click", () => {
  terminalOutput.innerHTML = "";
  log("Terminal cleared.");
});

// INITIALIZATION

updateConnectionStatus(false);
log("PocketAdmin Pro X interface loaded.");
log("Arduino UNO R4 Minima profile selected.");
log("Bluetooth Classic RFCOMM connection interface ready.");
