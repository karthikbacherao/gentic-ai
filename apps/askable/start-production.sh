#!/bin/sh
# Production startup script - runs Next.js and WebSocket server separately
# This improves cold boot performance by allowing Next.js to start independently

set -e

# Set default ports
NEXT_PORT=${PORT:-8080}
WS_PORT=${WS_PORT:-8081}

# Export ports for child processes
export PORT=$NEXT_PORT
export WS_PORT=$WS_PORT

echo "🚀 Starting production servers..."
echo "Next.js will run on port: $NEXT_PORT"
echo "WebSocket server will run on port: $WS_PORT"

# Start Next.js server in background
echo "📦 Starting Next.js server..."
NODE_ENV=production node_modules/.bin/next start -p $NEXT_PORT &
NEXT_PID=$!

# Wait a moment for Next.js to initialize
sleep 2

# Start WebSocket server in background
echo "🔌 Starting WebSocket server..."
NODE_ENV=production node ws-server.js &
WS_PID=$!

# Function to cleanup on exit
cleanup() {
  echo "🛑 Shutting down servers..."
  kill $NEXT_PID 2>/dev/null || true
  kill $WS_PID 2>/dev/null || true
  wait
  exit 0
}

# Trap signals
trap cleanup SIGTERM SIGINT

# Wait for both processes
wait $NEXT_PID $WS_PID

