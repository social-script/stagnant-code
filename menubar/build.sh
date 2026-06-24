#!/usr/bin/env bash
# Build StagnantBar.app — a native macOS menu-bar app that shows your live
# Stagnation Score. Bakes in the absolute paths to node and the stagnant CLI
# so it works before the npm package is published / on PATH.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
PROJECT="$(cd "$HERE/.." && pwd)"
ENTRY="$PROJECT/src/index.js"

NODE="${NODE:-$(command -v node || true)}"
if [[ -z "$NODE" ]]; then
  echo "✗ node not found on PATH. Install Node 18+ or set NODE=/path/to/node." >&2
  exit 1
fi

APP="$HERE/StagnantBar.app"
MACOS="$APP/Contents/MacOS"
BIN="$MACOS/StagnantBar"

echo "→ node:    $NODE"
echo "→ entry:   $ENTRY"
echo "→ bundle:  $APP"

rm -rf "$APP"
mkdir -p "$MACOS"

# Bake paths into a temp source, then compile.
TMP="$(mktemp -t StagnantBar.XXXXXX).swift"
trap 'rm -f "$TMP"' EXIT
sed -e "s|__NODE__|$NODE|g" -e "s|__ENTRY__|$ENTRY|g" "$HERE/StagnantBar.swift" > "$TMP"

swiftc -O -o "$BIN" "$TMP"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>StagnantBar</string>
  <key>CFBundleDisplayName</key><string>Stagnant Code</string>
  <key>CFBundleIdentifier</key><string>in.socialscript.stagnantbar</string>
  <key>CFBundleVersion</key><string>0.1.0</string>
  <key>CFBundleShortVersionString</key><string>0.1.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleExecutable</key><string>StagnantBar</string>
  <key>LSUIElement</key><true/>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
</dict>
</plist>
PLIST

echo "✓ Built $APP"
echo "  Launch:  open '$APP'"
echo "  (look for '▌ <score>' in your menu bar)"
