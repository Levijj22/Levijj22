#!/bin/bash
# Double-click to download your own copy of Zero Hour's data files from Steam.
# You must own "Command & Conquer Generals Zero Hour" on the Steam account you use.
source "$(dirname "$0")/env.sh" || { read -n 1 -s -r -p "Press any key to close."; exit 1; }

clear
echo "=============================================================="
echo "  Steam sign-in for Generals Zero Hour"
echo ""
echo "  1. When it says  password:  type your Steam password."
echo "     (Nothing appears as you type - that's normal.) Press Return."
echo "  2. Approve the sign-in in the Steam app on your phone."
echo "  3. Leave this window open until it says Done. It's about 2.8 GB."
echo "=============================================================="
echo ""
cd "$GX_DIR" && ./scripts/get-assets.sh "$STEAM_USER"
echo ""
echo "Done. You can close this window now."
