
const $ = id => document.getElementById(id);

let port = null;
let reader = null;
let writer = null;
let connected = false;
let reading = false;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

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

function updateStatus(state) {
  connected = state;

  if ($("connectionText"))
    $("connectionText").textContent = state ? "ONLINE" : "OFFLINE";

  if ($("sideStatus"))
    $("sideStatus").textContent = state ? "Device Connected" : "Not connected";

  if ($("btValue"))
    $("btValue").textContent = state ? "ONLINE" : "OFFLINE";

  if ($("commValue"))
    $("commValue").textContent = state ? "CONNECTED" : "IDLE";

  if ($("connectBtn"))
    $("connectBtn").textContent = state
      ? "DISCONNECT DEVICE"
      : "CONNECT DEVICE";
}

// BLUETOOTH CONNECTION

async function connectBluetooth() {
  if (!("serial" in navigator)) {
    toast("Web Serial is not supported in this browser.");
    log("Web Serial API unavailable.");
    return;
  }

  try {
    log("Opening device selector...");
    toast("Select your HC-05 device.");

    port = await navigator.serial.requestPort();

    await port.open({ baudRate: 9600 });

    writer = port.writable.getWriter();

    updateStatus(true);
    log("Serial connection opened.");
    toast("Device connected.");

    readLoop();

  } catch (error) {
    console.error(error);

    log("Connection failed: " + error.message);
    toast("Connection failed: " + error.message);

    updateStatus(false);

    if (writer) {
      try { writer.releaseLock(); } catch {}
      writer = null;
    }

    if (port) {
      try { await port.close(); } catch {}
      port = null;
    }
  }
}

async function readLoop() {
  if (!port || !port.readable || reading) return;

  reading = true;

  try {
    reader = port.readable.getReader();

    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      if (value) {
        const message = decoder.decode(value);
        message.split(/\r?\n/).forEach(line => {
          if (line.trim()) log("Arduino: " + line.trim());
        });
      }
    }

  } catch (error) {
    log("Read error: " + error.message);

  } finally {
    if (reader) {
      try { reader.releaseLock(); } catch {}
      reader = null;
    }

    reading = false;

    if (connected) {
      updateStatus(false);
      log("Connection ended.");
    }
  }
}

async function disconnectBluetooth() {
  try {
    if (reader) await reader.cancel();

    if (writer) {
      writer.releaseLock();
      writer = null;
    }

    if (port) {
      await port.close();
      port = null;
    }

  } catch (error) {
    log("Disconnect: " + error.message);
  }

  updateStatus(false);
  log("Device disconnected.");
  toast("Device disconnected.");
}

// COMMAND SENDER

async function sendCommand(command) {
  if (!connected || !writer) {
    toast("Connect your HC-05 first.");
    log("Command not sent: Bluetooth offline.");
    return;
  }

  try {
    await writer.write(encoder.encode(command + "\n"));
    log("Sent: " + command);

  } catch (error) {
    log("Send failed: " + error.message);
    toast("Command failed.");
    updateStatus(false);
  }
}

// PREDEFINED BUTTON COMMANDS

const commandMap = {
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

  LEFTCLICK: "CLICK",
  RIGHTCLICK: "RIGHT_CLICK",
  DOUBLECLICK: "DOUBLE_CLICK",
  SCROLLUP: "SCROLL_UP",
  SCROLLDOWN: "SCROLL_DOWN",

  COPY: "COPY",
  PASTE: "PASTE",
  UNDO: "UNDO",
  SELECT_ALL: "SELECT_ALL",

  PREVIOUS: "PREVIOUS",
  PLAYPAUSE: "PLAYPAUSE",
  NEXT: "NEXT",
  VOLDOWN: "VOLDOWN",
  MUTE: "MUTE",
  VOLUP: "VOLUP"
};

// NAVIGATION

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    document.querySelectorAll(".nav").forEach(item =>
      item.classList.remove("active")
    );

    document.querySelectorAll(".page").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");

    const target = $(page);
    if (target) target.classList.add("active");

    const title = button.textContent.trim()
      .replace(/[▦⌨↖♫▣⌘]/g, "")
      .trim();

    if ($("pageTitle")) $("pageTitle").textContent = title;
    if ($("currentPage")) $("currentPage").textContent = page.toUpperCase();
  });
});

// CONNECT BUTTON

$("connectBtn")?.addEventListener("click", async () => {
  if (connected) {
    await disconnectBluetooth();
  } else {
    await connectBluetooth();
  }
});

// ALL PREDEFINED BUTTONS

document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("click", () => {
    const original = button.dataset.command;
    sendCommand(commandMap[original] || original);
  });
});

// KEYBOARD TEXT INPUT

$("typeBtn")?.addEventListener("click", () => {
  const text = $("typingText")?.value || "";

  if (!text.trim()) {
    toast("Enter text first.");
    return;
  }

  sendCommand("TYPE_" + text);
});

// MOUSE SPEED DISPLAY

$("mouseSpeed")?.addEventListener("input", event => {
  if ($("speedValue")) {
    $("speedValue").textContent = event.target.value;
  }
});

// TERMINAL COMMAND PROCESSOR

function terminalSend() {
  const input = $("terminalInput");
  if (!input) return;

  let command = input.value.trim();

  if (!command) return;

  const lower = command.toLowerCase();

  // CLEAR TERMINAL
  if (lower === "clear") {
    if ($("terminalOutput")) {
      $("terminalOutput").textContent = "";
    }

    input.value = "";
    return;
  }

  // HELP
  if (lower === "help") {
    log("POCKETADMIN COMMANDS:");
    log("TYPE_Your text = Type text");
    log("TYPE_hello#world = Type uppercase text");
    log("SEARCH_anything = Google search");
    log("CMD = Open Command Prompt");
    log("LOCK = Lock laptop");
    log("TASKMGR = Task Manager");
    log("EXPLORER = File Explorer");
    log("RUN = Run dialog");
    log("DESKTOP = Show desktop");
    log("SCREENSHOT = Screenshot tool");
    log("COPY / PASTE / UNDO / SELECT_ALL");
    log("CLICK / RIGHT_CLICK / SCROLL_UP / SCROLL_DOWN");

    input.value = "";
    return;
  }

  // CUSTOM TYPE COMMAND
  if (/^type_/i.test(command)) {
    command = "TYPE_" + command.substring(5);
  }

  // CUSTOM GOOGLE SEARCH
  else if (/^search_/i.test(command)) {
    command = "SEARCH_" + command.substring(7);
  }

  // CASE-INSENSITIVE CMD
  else if (lower === "cmd") {
    command = "CMD";
  }

  // NORMAL PREDEFINED COMMANDS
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

// CLEAR LOGS

$("clearLogs")?.addEventListener("click", () => {
  if ($("terminalOutput")) $("terminalOutput").textContent = "";
  if ($("recentLogs")) $("recentLogs").textContent = "";

  toast("Terminal cleared.");
});

// BROWSER DEVICE DISCONNECTION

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

// INITIAL STATE

updateStatus(false);
log("PocketAdmin Pro X initialized.");
log("Terminal command processor ready.");
