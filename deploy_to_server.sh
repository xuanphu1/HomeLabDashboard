#!/usr/bin/env bash
set -e

# Ensure Node 20 is always used even if script is run with sudo
TARGET_USER="${SUDO_USER:-$USER}"
TARGET_HOME=$(getent passwd "$TARGET_USER" | cut -d: -f6)

if [ -d "$TARGET_HOME/.nvm/versions/node/v20.20.2/bin" ]; then
    export PATH="$TARGET_HOME/.nvm/versions/node/v20.20.2/bin:$PATH"
fi

echo "==================================================="
echo "  LAB-DASH AUTO DEPLOYMENT SCRIPT TO SERVER"
echo "==================================================="
echo "Using Node: $(node -v) (target user: ${TARGET_USER})"
echo ""

SERVER_IP="100.124.89.115"
SERVER_USER="phuserver"
SERVER_PATH="/home/phuserver/Documents/lab-dash-main"

echo "Target: ${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}"
echo ""

echo "[1/3] Building & validating code locally..."
npm run build

echo ""
echo "[2/3] Packaging update archive..."
tar -czf update.tar.gz backend/src backend/index.ts backend/package.json frontend/src frontend/vite.config.ts simulate_device.py docker-compose.yml

echo ""
echo "[3/3] Uploading update archive to Server via SCP..."
if [ -n "$SUDO_USER" ]; then
    # Run scp as the actual user to preserve ssh keys
    su - "$SUDO_USER" -c "scp \"$(pwd)/update.tar.gz\" \"${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}/\""
else
    scp update.tar.gz "${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}/"
fi

echo ""
echo "==================================================="
echo "  UPLOAD COMPLETE!"
echo ""
echo "  Next on your Ubuntu server terminal, run:"
echo "    cd ${SERVER_PATH}"
echo "    tar -xzf update.tar.gz"
echo "    sudo docker-compose up -d --build"
echo ""
echo "  Dashboard URL: http://${SERVER_IP}:2022"
echo "==================================================="
