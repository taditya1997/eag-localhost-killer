const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

const cache = new Map();
const CACHE_TTL = 5000;

function execPromise(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 5000 }, (err, stdout) => {
      if (err && !stdout) return reject(err);
      resolve(stdout || "");
    });
  });
}

async function getCwd(pid) {
  try {
    const stdout = await execPromise("lsof", ["-p", String(pid), "-Fn"]);
    const lines = stdout.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (lines[i] === "fcwd" && lines[i + 1] && lines[i + 1].startsWith("n")) {
        return lines[i + 1].slice(1);
      }
    }
  } catch {}
  return null;
}

function getProjectName(cwd) {
  if (!cwd) return "Unknown";
  try {
    const pkgPath = path.join(cwd, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    if (pkg.name) return pkg.name;
  } catch {}
  return path.basename(cwd);
}

async function getStartTime(pid) {
  try {
    const stdout = await execPromise("ps", ["-p", String(pid), "-o", "lstart="]);
    const trimmed = stdout.trim();
    if (trimmed) {
      const date = new Date(trimmed);
      if (!isNaN(date.getTime())) return date.toISOString();
    }
  } catch {}
  return null;
}

async function getProcessInfo(pid) {
  const now = Date.now();
  const cached = cache.get(pid);
  if (cached && now - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const [cwd, startedAt] = await Promise.all([getCwd(pid), getStartTime(pid)]);
  const projectName = getProjectName(cwd);

  const data = { cwd, projectName, startedAt };
  cache.set(pid, { data, timestamp: now });

  return data;
}

module.exports = { getProcessInfo };
