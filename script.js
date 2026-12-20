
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

// PAGE NAVIGATION

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.page;

    document.querySelectorAll(".nav").forEach(nav => {
      nav.classList.remove("active");
    });

    document.querySelectorAll(".page").forEach(page => {
      page.classList.remove("active");
    });

    button.classList.add("active");
    document.getElementById(target).classList.add("active");

    document.getElementById("pageTitle").textContent = pages[target];
    document.getElementById("currentPage").textContent =
      pages[target].toUpperCase();

    log(`Opened ${pages[target]} page.`);
  });
});

// CONNECTION

document.getElementById("connectBtn").addEventListener("click", () => {
  showToast(
    "HC-05 uses Bluetooth Classic SPP, which this Android browser cannot access directly."
  );

  log(
    "Connection unavailable: HC-05 Bluetooth Classic is not accessible through this browser.",
    "terminal-warning"
  );
});

// COMMAND INTERFACE

function sendCommand(command) {
  log(`Command requested: ${command}`, "terminal-warning");

  showToast(
    "Command not sent. A compatible Bluetooth connection is required."
  );
}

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

  log("Text input prepared. No laptop connection available.");
  showToast("Text is not sent because Bluetooth is unavailable.");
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

  log(`Local interface input: ${command}`);
  input.value = "";

  const supported = ["help", "status", "clear"];

  if (command.toLowerCase() === "help") {
    log("Available interface commands: help, status, clear");
  } else if (command.toLowerCase() === "status") {
    log("Dashboard: ONLINE | HC-05 bridge: UNAVAILABLE");
  } else if (command.toLowerCase() === "clear") {
    terminalOutput.innerHTML = "";
  } else {
    log("Unknown local interface command.", "terminal-warning");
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

log("PocketAdmin Pro X interface loaded.");
log("Arduino UNO R4 Minima profile selected.");
log("HC-05 browser bridge: unavailable.", "terminal-warning");
