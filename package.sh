#!/bin/bash
# Build out/PowerDeck_desktop_<version>_EX.tar.gz: the app for Linux x86_64 and its installer.
# Runs on Linux or macOS with Node.js 20 or newer. ../PowerDeck must be there,
# since the app is built from the plugin's own interface.
set -euo pipefail
cd "$(dirname "$0")"
[ -d ../PowerDeck/src ] || { echo "ERROR: ../PowerDeck/src not found" >&2; exit 1; }

npm install --no-audit --no-fund
# The Electron download is an install script, which newer npm does not run.
node node_modules/electron/install.js
npm test
npm run typecheck

rm -rf build out
version="$(node -p 'require("electron/package.json").version')"
npx electron-packager dist powerdeck-desktop --platform=linux --arch=x64 \
    --electron-version="$version" --out=build --asar --overwrite

mkdir -p out build/PowerDeckDesktop
NAME="PowerDeck_desktop_$(node -p 'require("./package.json").version')_EX.tar.gz"
mv build/powerdeck-desktop-linux-x64 build/PowerDeckDesktop/app
cp install.sh ../PowerDeck/LICENSE build/PowerDeckDesktop/
COPYFILE_DISABLE=1 tar --no-xattrs -czf "out/$NAME" -C build PowerDeckDesktop
echo "OK: out/$NAME"
