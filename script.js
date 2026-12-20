
const $ = id => document.getElementById(id);

let port = null;
let reader = null;
let writer = null;
let connected = false;
let reading = false;
let disconnecting = false;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let writeQueue = Promise.resolve();

// ==========================================
// LOGGING
// ==========================================

function log(message) {
  const time = new Date().toLocaleTimeString();

  const line = document.createElement("div");
  line.textContent = `[${time}] ${message}`;

  const logs = $("recentLogs");
  if (logs) logs.prepend(line);

  const terminal = $("terminalOutput");

  if (terminal) {
    const output = document.createElement("div");
    output.textContent = `[${time}] ${message}`;
    terminal.appendChild(output);
    terminal.scrollTop = terminal.scrollHeight;
  }
}

function toast(message) {
  const element = $("toast");
  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  setTimeout(() => element.classList.remove("show"), 2500);
}

// ==========================================
// CONNECTION STATUS
// ==========================================

function updateStatus(state) {
  connected = state;

  if ($("connectionText"))
    $("connectionText").textContent =
      state ? "ONLINE" : "OFFLINE";

  if ($("sideStatus"))
    $("sideStatus").textContent =
      state ? "Device Connected" : "Not connected";

  if ($("btValue"))
    $("btValue").textContent =
      state ? "ONLINE" : "OFFLINE";

  if ($("commValue"))
    $("commValue").textContent =
      state ? "CONNECTED" : "IDLE";

  if ($("connectBtn"))
    $("connectBtn").textContent =
      state ? "DISCONNECT DEVICE" : "CONNECT DEVICE";
}

// ==========================================
// BLUETOOTH CONNECTION
// ==========================================

async function connectBluetooth() {

  if (!("serial" in navigator)) {
    toast("Web Serial is unavailable.");
    log("Web Serial API unavailable.");
    return;
  }

  try {
    log("Opening Bluetooth device selector...");
    toast("Select your HC-05.");

    port = await navigator.serial.requestPort();

    await port.open({
      baudRate: 9600
    });

    if (!port.writable || !port.readable) {
      throw new Error("Serial streams unavailable.");
    }

    writer = port.writable.getWriter();

    updateStatus(true);

    log("HC-05 serial connection opened.");
    toast("Device connected.");

    readLoop();

  } catch (error) {
    console.error(error);

    log("Connection failed: " + error.message);
    toast("Connection failed: " + error.message);

    updateStatus(false);

    try {
      if (writer) writer.releaseLock();
    } catch {}

    writer = null;

    try {
      if (port) await port.close();
    } catch {}

    port = null;
  }
}

// ==========================================
// BLUETOOTH RECEIVER
// ==========================================

async function readLoop() {

  if (!port || !port.readable || reading) return;

  reading = true;

  let buffer = "";

  try {
    reader = port.readable.getReader();

    while (true) {

      const { value, done } = await reader.read();

      if (done) break;

      if (value) {

        buffer += decoder.decode(value, {
          stream: true
        });

        const lines = buffer.split(/\r?\n/);

        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.trim()) {
            log("Arduino: " + line.trim());
          }
        }
      }
    }

  } catch (error) {

    if (!disconnecting) {
      log("Bluetooth read error: " + error.message);
    }

  } finally {

    if (reader) {
      try {
        reader.releaseLock();
      } catch {}
      reader = null;
    }

    reading = false;

    if (connected && !disconnecting) {
      updateStatus(false);
      log("Bluetooth connection ended.");
    }
  }
}

// ==========================================
// DISCONNECT
// ==========================================

async function disconnectBluetooth() {

  disconnecting = true;

  try {

    if (reader) {
      await reader.cancel();
    }

    await writeQueue.catch(() => {});

    if (writer) {
      writer.releaseLock();
      writer = null;
    }

    if (port) {
      await port.close();
      port = null;
    }

  } catch (error) {
    log("Disconnect error: " + error.message);
  }

  updateStatus(false);

  disconnecting = false;

  log("Device disconnected.");
  toast("Device disconnected.");
}

// ==========================================
// COMMAND SENDER
// ==========================================

function sendCommand(command) {

  if (!connected || !writer) {
    toast("Connect your HC-05 first.");
    log("Command not sent: Bluetooth offline.");
    return Promise.resolve(false);
  }

  const currentWriter = writer;

  writeQueue = writeQueue.then(async () => {

    if (!connected || writer !== currentWriter) {
      throw new Error("Bluetooth connection unavailable.");
    }

    await currentWriter.write(
      encoder.encode(command + "\n")
    );

    log("Sent: " + command);

  }).catch(error => {

    log("Send failed: " + error.message);
    toast("Command failed.");

    if (connected) updateStatus(false);

    return false;
  });

  return writeQueue;
}

// ==========================================
// ALL DASHBOARD COMMANDS
// ==========================================

const commandMap = {

  // Windows
  LOCK: "LOCK",
  TASK: "TASKMGR",
  TASKMGR: "TASKMGR",
  SCREENSHOT: "SCREENSHOT",
  SWITCH: "ALT_TAB",
  ALT_TAB: "ALT_TAB",
  RUN: "RUN",
  CMD: "CMD",
  EXPLORER: "EXPLORER",
  DESKTOP: "DESKTOP",
  SETTINGS: "SETTINGS",

  // Mouse
  LEFTCLICK: "CLICK",
  CLICK: "CLICK",
  RIGHTCLICK: "RIGHT_CLICK",
  RIGHT_CLICK: "RIGHT_CLICK",
  DOUBLECLICK: "DOUBLE_CLICK",
  DOUBLE_CLICK: "DOUBLE_CLICK",
  SCROLLUP: "SCROLL_UP",
  SCROLLDOWN: "SCROLL_DOWN",

  // Editing
  COPY: "COPY",
  PASTE: "PASTE",
  UNDO: "UNDO",
  SELECT_ALL: "SELECT_ALL",

  // Media
  PREVIOUS: "PREVIOUS",
  PLAYPAUSE: "PLAYPAUSE",
  NEXT: "NEXT",

  // Volume
  VOLDOWN: "VOLDOWN",
  MUTE: "MUTE",
  VOLUP: "VOLUP"
};

// ==========================================
// PAGE NAVIGATION
// ==========================================

document.querySelectorAll(".nav").forEach(button => {

  button.addEventListener("click", () => {

    const page = button.dataset.page;

    document.querySelectorAll(".nav").forEach(item => {
      item.classList.remove("active");
    });

    document.querySelectorAll(".page").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    const target = $(page);

    if (target) target.classList.add("active");

    const title = button.textContent.trim()
      .replace(/[▦⌨↖♫▣⌘]/g, "")
      .trim();

    if ($("pageTitle")) {
      $("pageTitle").textContent = title;
    }

    if ($("currentPage")) {
      $("currentPage").textContent = page.toUpperCase();
    }
  });
});

// ==========================================
// CONNECT BUTTON
// ==========================================

$("connectBtn")?.addEventListener("click", async () => {

  if (connected) {
    await disconnectBluetooth();
  } else {
    await connectBluetooth();
  }
});

// ==========================================
// ALL PREDEFINED BUTTONS
// ==========================================

document.querySelectorAll("[data-command]").forEach(button => {

  button.addEventListener("click", () => {

    const original = button.dataset.command;
    const key = original.trim().toUpperCase();

    const command = commandMap[key] || key;

    sendCommand(command);
  });
});

// ==========================================
// TEXT TYPING
// ==========================================

$("typeBtn")?.addEventListener("click", () => {

  const text = $("typingText")?.value || "";

  if (!text.trim()) {
    toast("Enter text first.");
    return;
  }

  sendCommand("TYPE_" + text);
});

// ==========================================
// MOUSE SPEED
// ==========================================

$("mouseSpeed")?.addEventListener("input", event => {

  if ($("speedValue")) {
    $("speedValue").textContent = event.target.value;
  }
});

// ==========================================
// TOUCHPAD MOUSE MOVEMENT
// ==========================================

const touchArea = document.querySelector(".touch-area");

let pointerActive = false;
let previousX = 0;
let previousY = 0;

let pendingX = 0;
let pendingY = 0;

let movementTimer = null;

function getMouseSensitivity() {

  const slider = $("mouseSpeed");

  if (!slider) return 1;

  const value = Number(slider.value);

  return Math.max(0.2, value / 5);
}

function flushMouseMovement() {

  if (!connected) {
    pendingX = 0;
    pendingY = 0;
    return;
  }

  while (pendingX !== 0 || pendingY !== 0) {

    const x = Math.max(-127, Math.min(127, pendingX));
    const y = Math.max(-127, Math.min(127, pendingY));

    pendingX -= x;
    pendingY -= y;

    sendCommand(`MOVE:${x},${y}`);
  }
}

function scheduleMouseMovement() {

  if (movementTimer) return;

  movementTimer = setTimeout(() => {

    movementTimer = null;

    flushMouseMovement();

  }, 25);
}

if (touchArea) {

  touchArea.style.touchAction = "none";

  touchArea.addEventListener("pointerdown", event => {

    event.preventDefault();

    pointerActive = true;

    previousX = event.clientX;
    previousY = event.clientY;

    try {
      touchArea.setPointerCapture(event.pointerId);
    } catch {}

  });

  touchArea.addEventListener("pointermove", event => {

    if (!pointerActive) return;

    event.preventDefault();

    const deltaX = event.clientX - previousX;
    const deltaY = event.clientY - previousY;

    previousX = event.clientX;
    previousY = event.clientY;

    const sensitivity = getMouseSensitivity();

    pendingX += Math.round(deltaX * sensitivity);
    pendingY += Math.round(deltaY * sensitivity);

    scheduleMouseMovement();

  });

  function stopPointer() {
    pointerActive = false;
  }

  touchArea.addEventListener("pointerup", stopPointer);
  touchArea.addEventListener("pointercancel", stopPointer);
  touchArea.addEventListener("lostpointercapture", stopPointer);
}

// ==========================================
// TERMINAL COMMAND PROCESSOR
// ==========================================

function terminalSend() {

  const input = $("terminalInput");

  if (!input) return;

  let command = input.value.trim();

  if (!command) return;

  const lower = command.toLowerCase();

  // CLEAR
  if (lower === "clear") {

    if ($("terminalOutput")) {
      $("terminalOutput").textContent = "";
    }

    input.value = "";
    return;
  }

  // HELP
  if (lower === "help") {

    const commands = [
      "POCKETADMIN COMMANDS",
      "TYPE_Your text = Type text",
      "TYPE_hello#world = Type uppercase text",
      "SEARCH_anything = Google search",
      "CMD = Command Prompt",
      "RUN = Windows Run",
      "LOCK = Lock laptop",
      "TASKMGR = Task Manager",
      "EXPLORER = File Explorer",
      "SETTINGS = Windows Settings",
      "DESKTOP = Show desktop",
      "ALT_TAB = Switch windows",
      "SCREENSHOT = Screenshot tool",
      "COPY / PASTE / UNDO / SELECT_ALL",
      "CLICK / RIGHT_CLICK / DOUBLE_CLICK",
      "SCROLL_UP / SCROLL_DOWN",
      "MOVE:x,y = Move mouse",
      "VOLUP / VOLDOWN / MUTE",
      "PLAYPAUSE / PREVIOUS / NEXT",
      "CLEAR = Clear terminal"
    ];

    commands.forEach(item => log(item));

    input.value = "";
    return;
  }

  // TYPE_
  if (/^TYPE_/i.test(command)) {

    command = "TYPE_" + command.substring(5);
  }

  // SEARCH_
  else if (/^SEARCH_/i.test(command)) {

    command = "SEARCH_" + command.substring(7);
  }

  // MOVE:
  else if (/^MOVE:/i.test(command)) {

    command = "MOVE:" + command.substring(5);
  }

  // NORMAL COMMAND
  else {

    const key = command.toUpperCase();

    command = commandMap[key] || key;
  }

  sendCommand(command);

  input.value = "";
}

$("terminalSend")?.addEventListener("click", terminalSend);

$("terminalInput")?.addEventListener("keydown", event => {

  if (event.key === "Enter") {
    event.preventDefault();
    terminalSend();
  }
});

// ==========================================
// CLEAR LOGS
// ==========================================

$("clearLogs")?.addEventListener("click", () => {

  if ($("terminalOutput")) {
    $("terminalOutput").textContent = "";
  }

  if ($("recentLogs")) {
    $("recentLogs").textContent = "";
  }

  toast("Terminal cleared.");
});

// ==========================================
// DEVICE DISCONNECTION
// ==========================================

if ("serial" in navigator) {

  navigator.serial.addEventListener("disconnect", event => {

    if (event.target === port) {

      port = null;
      writer = null;

      updateStatus(false);

      log("Bluetooth device disconnected.");
    }
  });
}

// ==========================================
// INITIALIZATION
// ==========================================

updateStatus(false);

log("PocketAdmin Pro X initialized.");
log("Bluetooth command system ready.");
log("Terminal command processor ready.");
log("Mousepad movement system ready.");
