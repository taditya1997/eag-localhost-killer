const http = require("http");
const { listPorts } = require("./lib/ports");
const { killProcess } = require("./lib/killer");

const PORT = 9384;
const HOST = "127.0.0.1";

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, statusCode, data) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const path = url.pathname;

  try {
    if (req.method === "GET" && path === "/") {
      sendJson(res, 200, {
        name: "Localhost Port Dashboard",
        status: "running",
        endpoints: ["/api/health", "/api/ports", "/api/kill/:pid"],
      });
      return;
    }

    if (req.method === "GET" && path === "/api/health") {
      sendJson(res, 200, { status: "ok" });
      return;
    }

    if (req.method === "GET" && path === "/api/ports") {
      const ports = await listPorts();
      sendJson(res, 200, ports);
      return;
    }

    const killMatch = path.match(/^\/api\/kill\/(\d+)$/);
    if (req.method === "POST" && killMatch) {
      const pid = parseInt(killMatch[1], 10);
      const result = await killProcess(pid);
      sendJson(res, 200, result);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Port Dashboard server running at http://${HOST}:${PORT}`);
});
