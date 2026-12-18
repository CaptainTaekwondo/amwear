#!/bin/bash
set -e
cd /downloads
profile=$(mktemp -d)
node /downloads/amwear-v2store/v2-server.js >/tmp/v2-http.log 2>&1 & hp=$!
google-chrome --headless=new --no-sandbox --disable-gpu --remote-debugging-port=9534 --user-data-dir="$profile" about:blank >/tmp/v2-chrome.log 2>&1 & cp=$!
cleanup() { kill "$hp" "$cp" 2>/dev/null; wait "$hp" "$cp" 2>/dev/null; }
trap cleanup EXIT
sleep 3
timeout 100 node /downloads/amwear-v2store/v2-shots.js
