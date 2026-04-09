const { execFile } = require("child_process");

function execPromise(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 5000 }, (err, stdout) => {
      if (err && !stdout) return reject(err);
      resolve(stdout || "");
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function killProcess(pid) {
  if (!Number.isInteger(pid) || pid <= 0) {
    throw new Error("Invalid PID");
  }

  // Safety: verify the process belongs to the current user
  const owner = (await execPromise("ps", ["-p", String(pid), "-o", "user="])).trim();
  if (!owner) {
    throw new Error(`Process ${pid} not found`);
  }
  if (owner !== process.env.USER) {
    throw new Error(`Process ${pid} is owned by '${owner}', not '${process.env.USER}'. Refusing to kill.`);
  }

  // Try graceful SIGTERM first
  try {
    process.kill(pid, "SIGTERM");
  } catch (err) {
    if (err.code === "ESRCH") {
      return { success: true, pid, message: "Process already exited" };
    }
    throw err;
  }

  // Wait 2 seconds, then check if still alive
  await sleep(2000);

  try {
    process.kill(pid, 0); // check if alive
    // Still alive — force kill
    process.kill(pid, "SIGKILL");
    return { success: true, pid, message: "Force killed (SIGKILL)" };
  } catch {
    // Process is gone — SIGTERM worked
    return { success: true, pid, message: "Gracefully terminated" };
  }
}

module.exports = { killProcess };
