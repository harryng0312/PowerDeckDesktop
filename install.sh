#!/bin/bash
# Install PowerDeck for Desktop Mode for the current user. No sudo needed.
#   bash install.sh              install or update
#   bash install.sh --uninstall  remove
set -euo pipefail

[ "$(id -u)" -ne 0 ] || { echo "ERROR: run this as your own user, without sudo" >&2; exit 1; }

here="$(cd "$(dirname "$0")" && pwd)"
data="${XDG_DATA_HOME:-$HOME/.local/share}"
dest="$data/powerdeck-desktop"
menu="$data/applications/powerdeck-desktop.desktop"
desktop="$(xdg-user-dir DESKTOP 2>/dev/null || true)"
shortcut="${desktop:-$HOME/Desktop}/powerdeck-desktop.desktop"

if [ "${1:-}" = "--uninstall" ]; then
    rm -rf "$dest"
    rm -f "$menu" "$shortcut"
    echo "PowerDeck EX Desktop removed."
    exit 0
fi

[ -x "$here/app/powerdeck-desktop" ] || { echo "ERROR: run install.sh from the unpacked folder" >&2; exit 1; }

rm -rf "$dest"
mkdir -p "$dest" "$(dirname "$menu")" "$(dirname "$shortcut")"
cp -R "$here/app/." "$dest/"

cat > "$menu" <<EOF
[Desktop Entry]
Type=Application
Name=PowerDeck EX
Comment=TDP, CPU, GPU and fan control
Exec="$dest/powerdeck-desktop"
Icon=preferences-system-power
Terminal=false
Categories=System;Settings;
StartupWMClass=PowerDeck
EOF
cp "$menu" "$shortcut"
# Desktops only launch a shortcut file that is marked as a program.
chmod +x "$shortcut"

echo "Installed. Open PowerDeck EX from the desktop icon or the application menu."
[ -S /run/powerdeck-desktop.sock ] ||
    echo "Note: the PowerDeck EX plugin is not answering yet. Install the new plugin zip in Decky first."
