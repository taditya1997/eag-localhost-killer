const API_BASE = "http://127.0.0.1:9384/api";

const statusDot = document.getElementById("status-dot");
const refreshBtn = document.getElementById("refresh-btn");
const errorBanner = document.getElementById("error-banner");
const portList = document.getElementById("port-list");
const emptyState = document.getElementById("empty-state");
const portCount = document.getElementById("port-count");

let killArmedPid = null;
let killArmedTimeout = null;
let refreshInterval = null;

// --- API calls ---

async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
    const data = await res.json();
    return data.status === "ok";
  } catch {
    return false;
  }
}

async function fetchPorts() {
  const res = await fetch(`${API_BASE}/ports`, { signal: AbortSignal.timeout(10000) });
  return res.json();
}

async function killPort(pid) {
  const res = await fetch(`${API_BASE}/kill/${pid}`, {
    method: "POST",
    signal: AbortSignal.timeout(10000),
  });
  return res.json();
}

// --- Rendering ---

function formatUptime(seconds) {
  if (seconds == null) return "";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function getCommandClass(command) {
  const cmd = command.toLowerCase();
  if (cmd.includes("node") || cmd.includes("next")) return "cmd-node";
  if (cmd.includes("python")) return "cmd-python";
  if (cmd.includes("ruby") || cmd.includes("rails")) return "cmd-ruby";
  if (cmd.includes("go")) return "cmd-go";
  if (cmd.includes("java")) return "cmd-java";
  if (cmd.includes("deno")) return "cmd-deno";
  if (cmd.includes("bun")) return "cmd-bun";
  return "";
}

function renderPortCard(port) {
  const card = document.createElement("div");
  card.className = `port-card ${getCommandClass(port.command)}`;
  card.dataset.pid = port.pid;

  const uptimeStr = formatUptime(port.uptimeSeconds);

  card.innerHTML = `
    <div class="port-info">
      <div class="port-number">:${port.port}</div>
      <div class="project-name" title="${port.projectName}">${port.projectName}</div>
      <div class="port-meta">
        <span class="command-badge">${port.command}</span>
        ${uptimeStr ? `<span class="uptime">⏱ ${uptimeStr}</span>` : ""}
      </div>
    </div>
    <div class="port-actions">
      <button class="btn btn-open" data-port="${port.port}" title="Open in browser">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
          <polyline points="15 3 21 3 21 9"/>
          <line x1="10" y1="14" x2="21" y2="3"/>
        </svg>
        Open
      </button>
      <button class="btn btn-kill" data-pid="${port.pid}" title="Kill process">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
        Kill
      </button>
    </div>
  `;

  // Open button handler
  card.querySelector(".btn-open").addEventListener("click", () => {
    chrome.tabs.create({ url: `http://localhost:${port.port}` });
  });

  // Kill button handler with 2-phase confirm
  const killBtn = card.querySelector(".btn-kill");
  killBtn.addEventListener("click", async () => {
    if (killArmedPid === port.pid) {
      // Second click — actually kill
      clearTimeout(killArmedTimeout);
      killArmedPid = null;
      killBtn.textContent = "...";
      killBtn.disabled = true;

      try {
        await killPort(port.pid);
        card.classList.add("fade-out");
        setTimeout(() => loadPorts(), 1000);
      } catch (err) {
        killBtn.textContent = "Error";
        killBtn.classList.remove("armed");
        setTimeout(() => {
          killBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            Kill`;
        }, 2000);
      }
    } else {
      // First click — arm
      if (killArmedTimeout) clearTimeout(killArmedTimeout);
      killArmedPid = port.pid;
      killBtn.classList.add("armed");
      killBtn.textContent = "Sure?";

      killArmedTimeout = setTimeout(() => {
        killArmedPid = null;
        killBtn.classList.remove("armed");
        killBtn.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          Kill`;
      }, 3000);
    }
  });

  return card;
}

// --- Main logic ---

async function loadPorts() {
  try {
    const ports = await fetchPorts();

    portList.innerHTML = "";

    if (ports.length === 0) {
      emptyState.classList.remove("hidden");
      portList.classList.add("hidden");
    } else {
      emptyState.classList.add("hidden");
      portList.classList.remove("hidden");
      ports.forEach((port) => {
        portList.appendChild(renderPortCard(port));
      });
    }

    portCount.textContent = `${ports.length} port${ports.length !== 1 ? "s" : ""}`;
  } catch {
    // Server went away
    setDisconnected();
  }
}

function setConnected() {
  statusDot.className = "status-dot connected";
  statusDot.title = "Server connected";
  errorBanner.classList.add("hidden");
}

function setDisconnected() {
  statusDot.className = "status-dot disconnected";
  statusDot.title = "Server disconnected";
  errorBanner.classList.remove("hidden");
  portList.innerHTML = "";
  portList.classList.add("hidden");
  emptyState.classList.add("hidden");
  portCount.textContent = "0 ports";
}

async function init() {
  const healthy = await checkHealth();

  if (healthy) {
    setConnected();
    await loadPorts();
  } else {
    setDisconnected();
  }

  // Auto-refresh every 5 seconds
  refreshInterval = setInterval(async () => {
    const ok = await checkHealth();
    if (ok) {
      setConnected();
      await loadPorts();
    } else {
      setDisconnected();
    }
  }, 5000);
}

// Refresh button
refreshBtn.addEventListener("click", async () => {
  refreshBtn.classList.add("spinning");
  const ok = await checkHealth();
  if (ok) {
    setConnected();
    await loadPorts();
  } else {
    setDisconnected();
  }
  setTimeout(() => refreshBtn.classList.remove("spinning"), 600);
});

// Start
document.addEventListener("DOMContentLoaded", init);
