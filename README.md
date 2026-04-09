#Video Recording for the assignment
https://www.loom.com/share/f2c443212ffe458f9a458523ffd86126

# Localhost Port Dashboard

A Chrome extension + companion server that shows all running dev servers on your machine. See which port, which project, how long it's been up — and open or kill any of them in one click.

## Quick Start

### 1. Start the companion server

```bash
cd companion-server
npm start
```

You should see: `Port Dashboard server running at http://127.0.0.1:9384`

### 2. Load the Chrome extension

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder

Click the extension icon in your toolbar — you should see your running ports.

## Auto-start on login (macOS)

```bash
cd companion-server
chmod +x install.sh
./install.sh
```

This installs a launchd agent that starts the server automatically on login.

## How it works

- The **companion server** (Node.js, zero dependencies) runs on `127.0.0.1:9384` and uses `lsof` to discover listening TCP ports on your machine. It enriches each entry with the project name (from `package.json`) and process uptime.
- The **Chrome extension** popup calls the companion server's REST API and displays the results in a clean dashboard. Never touches the network — everything stays on localhost.

## API

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | GET | Health check |
| `/api/ports` | GET | List all listening dev server ports |
| `/api/kill/:pid` | POST | Kill a process by PID (with ownership check) |

## Security

- Server binds to `127.0.0.1` only — not accessible from the network
- Kill endpoint verifies process ownership — refuses to kill processes owned by other users
- No data leaves your machine
- Zero npm dependencies — fully auditable
