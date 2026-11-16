# Sourced by the other scripts. Loads config.sh and sets up the build environment.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [ ! -f "$HERE/config.sh" ]; then
    echo "Missing config.sh. Copy config.example.sh to config.sh and fill it in."
    return 1 2>/dev/null || exit 1
fi
source "$HERE/config.sh"
for v in GX_TEAM_ID GX_BUNDLE_ID PHONE_ID STEAM_USER; do
    case "${!v}" in ""|*"{{"*) echo "Set $v in config.sh first."; return 1 2>/dev/null || exit 1;; esac
done
export GX_TEAM_ID GX_BUNDLE_ID
# Use full Xcode even if xcode-select points at the Command Line Tools (no sudo needed)
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
export VCPKG_ROOT="$HOME/vcpkg"
# Puts glslangValidator and the Vulkan headers on the path
source "$HOME/VulkanSDK/$VULKAN_SDK_VERSION/setup-env.sh" >/dev/null 2>&1
