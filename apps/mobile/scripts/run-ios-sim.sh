#!/usr/bin/env bash
#
# Builds, installs and launches PennyMoments on the iOS Simulator.
#
# `expo run:ios` mis-detects the booted simulator as a physical device on
# Xcode 27 (via `devicectl`) and fails with "No code signing certificates".
# This script builds with xcodebuild directly, which has no such issue.
#
# Usage: pnpm --filter @pennymoments/mobile ios
# (run `pnpm mobile` in another terminal for the Metro dev server)

set -euo pipefail
cd "$(dirname "$0")/../ios"

BUNDLE_ID="com.sam-manza.pennymoments"

# 1. Pick the booted simulator, or boot one.
UDID=$(xcrun simctl list devices booted | awk -F"[()]" '/Booted/{print $2; exit}')
if [ -z "${UDID:-}" ]; then
  echo "> Booting iPhone 18 Pro..."
  xcrun simctl boot "iPhone 18 Pro" 2>/dev/null || true
  UDID=$(xcrun simctl list devices booted | awk -F"[()]" '/Booted/{print $2; exit}')
fi
echo "> Building for simulator ${UDID}..."

# 2. Build.
xcodebuild \
  -workspace PennyMoments.xcworkspace \
  -scheme PennyMoments \
  -configuration Debug \
  -destination "platform=iOS Simulator,id=${UDID}" \
  build -quiet

# 3. Install + (re)launch.
APP=$(ls -td "$HOME"/Library/Developer/Xcode/DerivedData/PennyMoments-*/Build/Products/Debug-iphonesimulator/PennyMoments.app | head -1)
xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
xcrun simctl launch "$UDID" "$BUNDLE_ID"

# 4. Warn if Metro is not running (the app needs it for the dev bundle).
if ! lsof -nP -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then
  echo
  echo "WARNING: Metro is not running - start it with: pnpm mobile"
fi

echo "OK - PennyMoments installed and launched on ${UDID}"
