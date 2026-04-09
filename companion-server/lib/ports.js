const { execFile } = require("child_process");
const { getProcessInfo } = require("./process-info");

const COMPANION_PORT = 9384;

const DEV_COMMANDS = new Set([
  "node",
  "next-server",
  "python",
  "python3",
  "ruby",
  "java",
  "go",
  "deno",
  "bun",
  "php",
  "nginx",
  "caddy",
  "webpack",
  "vite",
  "esbuild",
  "uvicorn",
  "gunicorn",
  "flask",
  "rails",
  "cargo",
  "dotnet",
]);

function execPromise(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 1024 * 1024 * 5 }, (err, stdout) => {
      if (err && !stdout) return reject(err);
      resolve(stdout || "");
    });
  });
}

function parseLsofOutput(stdout) {
  const lines = stdout.trim().split("\n").slice(1); // skip header
  const seen = new Map();

  for (const line of lines) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 9) continue;

    const command = parts[0];
    const pid = parseInt(parts[1], 10);
    const user = parts[2];
    // NAME is second-to-last; last column is "(LISTEN)"
    const name = parts[parts.length - 2];

    // Extract port from NAME like *:3000 or 127.0.0.1:8080
    const portMatch = name.match(/:(\d+)$/);
    if (!portMatch) continue;

    const port = parseInt(portMatch[1], 10);

    // Skip companion server itself
    if (port === COMPANION_PORT) continue;

    // Skip root-owned system processes
    if (user === "root") continue;

    // Skip known non-dev-server tools
    const cmdLower = command.toLowerCase();
    const IGNORED_COMMANDS = new Set([
      "browserst", "postman", "figma_age", "code\\x20h", "code helper",
      "electron", "stable", "antigravi", "language_", "gopls", "git",
    ]);
    if (IGNORED_COMMANDS.has(cmdLower)) continue;

    // For ephemeral ports (49152+), only show known dev commands
    if (port >= 49152 && !DEV_COMMANDS.has(cmdLower)) continue;

    const key = `${pid}:${port}`;
    if (!seen.has(key)) {
      seen.set(key, { pid, port, command, user });
    }
  }

  return Array.from(seen.values());
}

async function listPorts() {
  let stdout;
  try {
    stdout = await execPromise("lsof", [
      "-iTCP",
      "-sTCP:LISTEN",
      "-P",
      "-n",
    ]);
  } catch {
    return [];
  }

  const entries = parseLsofOutput(stdout);

  const enriched = await Promise.all(
    entries.map(async (entry) => {
      try {
        const info = await getProcessInfo(entry.pid);
        return {
          pid: entry.pid,
          port: entry.port,
          command: entry.command,
          projectName: info.projectName,
          cwd: info.cwd,
          startedAt: info.startedAt,
          uptimeSeconds: info.startedAt
            ? Math.floor((Date.now() - new Date(info.startedAt).getTime()) / 1000)
            : null,
        };
      } catch {
        return {
          pid: entry.pid,
          port: entry.port,
          command: entry.command,
          projectName: "Unknown",
          cwd: null,
          startedAt: null,
          uptimeSeconds: null,
        };
      }
    })
  );

  // Sort: common dev ports first, then by port number
  const commonPorts = new Set([3000, 3001, 4200, 5173, 5174, 8000, 8080, 8081, 8888]);
  enriched.sort((a, b) => {
    const aCommon = commonPorts.has(a.port) ? 0 : 1;
    const bCommon = commonPorts.has(b.port) ? 0 : 1;
    if (aCommon !== bCommon) return aCommon - bCommon;
    return a.port - b.port;
  });

  return enriched;
}

module.exports = { listPorts };
