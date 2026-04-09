# Chrome Web Store Listing

## Name
Localhost Port Dashboard

## Short Description (132 char max)
Monitor all your running dev servers at a glance. See ports, project names, uptime — open or kill any process in one click.

## Category
Developer Tools

## Detailed Description
Stop switching between terminals to figure out what's running where.

Localhost Port Dashboard gives you a single popup that shows every dev server running on your machine — the port number, project name, how long it's been up, and what command started it.

FEATURES:
• See all listening ports in one clean dashboard
• Project names auto-detected from package.json
• Color-coded by language (Node, Python, Go, Java, Ruby, and more)
• One-click to open any port in a new tab
• One-click to kill any process (with confirmation)
• Auto-refreshes every 5 seconds
• Dark theme that matches your dev tools

HOW IT WORKS:
This extension works with a lightweight companion server that runs locally on your machine. The companion server uses zero npm dependencies — just Node.js built-ins. It discovers ports using native OS tools and never sends any data over the network.

Your code and data never leave your machine. Everything runs on localhost.

REQUIREMENTS:
• Node.js 18 or later
• The companion server running locally (included, one command to start)
• macOS or Linux

SETUP:
1. Install the extension
2. Download the companion server from the GitHub repo
3. Run "npm start" in the companion-server folder
4. Click the extension icon — done!

PRIVACY:
• Zero external network calls
• No analytics, no tracking, no telemetry
• All communication stays on 127.0.0.1
• Companion server binds to loopback only
• Open source and fully auditable
