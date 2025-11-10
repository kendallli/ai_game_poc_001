#!/bin/bash
# Restart game server with verbose logging

echo "========================================"
echo "Restarting Game Server"
echo "========================================"
echo ""

# Kill any existing node processes running the server
echo "Stopping existing server processes..."
pkill -f "node dist/cli/server.js" 2>/dev/null
sleep 1

echo ""
echo "Starting fresh server on port 9001..."
echo "Press Ctrl+C to stop the server"
echo "========================================"
echo ""

# Start the server with verbose output
node dist/cli/server.js

echo ""
echo "Server stopped."
