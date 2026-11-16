#!/bin/bash
# Package, sign and install the built game on your iPhone.
# Run this after the first build, after any rebuild, and every 7 days when
# free Apple signing expires. No recompile and no Steam download; saves are kept.
# Don't run two copies at once - they trip over each other while copying game data.
source "$(dirname "$0")/env.sh" || { read -n 1 -s -r -p "Press any key to close."; exit 1; }

APP="$GX_DIR/build/ios-package/GeneralsXZH.app"
LOG="$GX_DIR/install.log"

clear
echo "=============================================="
echo "  Installing Generals: Zero Hour on iPhone"
echo "=============================================="
echo
echo "Keep your iPhone plugged in and unlocked."
echo

# A plugged-in phone shows as "connected" or, on newer Xcode, "available (paired)".
if ! xcrun devicectl list devices 2>/dev/null | grep "$PHONE_ID" | grep -qE "connected|available"; then
    echo "Can't see your iPhone. Plug it in with the cable, unlock it,"
    echo "tap Trust if it asks, then run this again."
    echo
    read -n 1 -s -r -p "Press any key to close."
    exit 1
fi

echo "1 of 2: Packaging and signing (about 2 minutes)..."
cd "$GX_DIR" || exit 1
if ! ./scripts/build/ios/package-ios-zh.sh > "$LOG" 2>&1; then
    echo
    echo "That didn't work. Usually Xcode has been signed out of your Apple ID:"
    echo "open Xcode > Settings > Accounts, sign back in, then try again."
    echo "Details are in $LOG"
    echo
    read -n 1 -s -r -p "Press any key to close."
    exit 1
fi

echo "2 of 2: Copying the game to your iPhone (about 2 minutes)..."
if ! xcrun devicectl device install app --device "$PHONE_ID" --timeout 900 "$APP" >> "$LOG" 2>&1; then
    echo
    echo "Couldn't copy it to the phone. Unlock the phone and try again."
    echo "Details are in $LOG"
    echo
    read -n 1 -s -r -p "Press any key to close."
    exit 1
fi

echo
echo "Done. Good for another 7 days on a free Apple account."
echo
read -n 1 -s -r -p "Press any key to close."
