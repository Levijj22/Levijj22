# Copy this file to config.sh and fill in your own values.
# config.sh is gitignored - don't commit it.

# Where you cloned the port
GX_DIR="$HOME/GeneralsX"

# Your Apple team ID (10 characters). Xcode > Settings > Accounts > your team,
# or: security find-identity -v -p codesigning
GX_TEAM_ID="{{ APPLE_TEAM_ID }}"

# Any unique reverse-DNS name, e.g. com.yourname.generalszh
GX_BUNDLE_ID="{{ BUNDLE_ID }}"

# Your iPhone's identifier. Plug it in, then: xcrun devicectl list devices
PHONE_ID="{{ DEVICE_UDID }}"

# Your Steam account name (the login name, not the display name)
STEAM_USER="{{ STEAM_USERNAME }}"

# Vulkan SDK version you installed under ~/VulkanSDK
VULKAN_SDK_VERSION="1.4.363.1"
