#!/bin/bash
# Install the companion server as a macOS launchd user agent
# This makes it start automatically on login

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
NODE_PATH="$(which node)"
PLIST_NAME="com.localhost-port-dashboard.plist"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME"

echo "Installing Localhost Port Dashboard companion server..."
echo "  Server path: $SCRIPT_DIR/server.js"
echo "  Node path:   $NODE_PATH"
echo "  Plist:       $PLIST_PATH"
echo ""

cat > "$PLIST_PATH" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$PLIST_NAME</string>
    <key>ProgramArguments</key>
    <array>
        <string>$NODE_PATH</string>
        <string>$SCRIPT_DIR/server.js</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/tmp/localhost-port-dashboard.log</string>
    <key>StandardErrorPath</key>
    <string>/tmp/localhost-port-dashboard.err</string>
</dict>
</plist>
EOF

# Load the agent
launchctl unload "$PLIST_PATH" 2>/dev/null || true
launchctl load "$PLIST_PATH"

echo "Done! The companion server is now running and will start on login."
echo "  Logs: /tmp/localhost-port-dashboard.log"
echo ""
echo "To uninstall:"
echo "  launchctl unload $PLIST_PATH"
echo "  rm $PLIST_PATH"
