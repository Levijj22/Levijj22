# Generals: Zero Hour on your iPhone — build guide

How I got Command & Conquer Generals: Zero Hour running natively on my iPhone, written up so you can do it yourself.

This repo contains **no game and no game files**. It is a walkthrough, a couple of helper scripts, and notes on the problems I hit. The actual port is someone else's work:

- Port used: [ammaarreshi/Generals-Mac-iOS-iPad](https://github.com/ammaarreshi/Generals-Mac-iOS-iPad), a fork of [fbraz3/GeneralsX](https://github.com/fbraz3/GeneralsX) that adds iOS/iPadOS.
- Both build on the engine source EA released under GPL v3. EA released the code, not the game data, so you need your own copy of the game.

Not affiliated with or endorsed by EA. Command & Conquer is a trademark of Electronic Arts.

## What you need

| Thing | Notes |
|---|---|
| A Mac with Apple silicon | I used a MacBook Air M2 |
| Xcode (full app, not just Command Line Tools) | I used 27.2 |
| An Apple ID | A free one works; the app then has to be reinstalled every 7 days |
| An iPhone and a cable | Developer Mode turned on |
| Zero Hour on Steam | App 2732960. You must own it on the account you sign in with |
| Disk space | Roughly 15 GB for tools, source, build and game data |
| Time | 1–2 hours, mostly waiting on downloads and the compile |

## 1. Install the tools

```bash
brew install cmake ninja meson pkgconf xcodegen
brew install --cask steamcmd

# steamcmd is Intel-only, so Rosetta is required
sudo softwareupdate --install-rosetta --agree-to-license

git clone https://github.com/microsoft/vcpkg ~/vcpkg
~/vcpkg/bootstrap-vcpkg.sh -disableMetrics
```

Install the [Vulkan SDK for macOS](https://vulkan.lunarg.com/sdk/home) into `~/VulkanSDK/<version>`. I used 1.4.363.1.

In Xcode, go to **Settings → Accounts** and add your Apple ID. On the phone, turn on **Settings → Privacy & Security → Developer Mode**.

## 2. Get the source

```bash
git clone https://github.com/ammaarreshi/Generals-Mac-iOS-iPad.git ~/GeneralsX
cd ~/GeneralsX
git submodule update --init --recursive references/fbraz3-dxvk
```

`--recursive` matters. Without it the build stops about 10% in, missing Vulkan and SPIR-V headers.

## 3. Set up this repo

```bash
git clone https://github.com/{{ YOUR_GITHUB_USER }}/{{ THIS_REPO }}.git ~/generals-ios-guide
cd ~/generals-ios-guide
cp config.example.sh config.sh
```

Fill in `config.sh`:

| Setting | Where to find it |
|---|---|
| `GX_TEAM_ID` | Xcode → Settings → Accounts → your team. 10 characters |
| `GX_BUNDLE_ID` | Make one up, e.g. `com.yourname.generalszh` |
| `PHONE_ID` | Plug the phone in, run `xcrun devicectl list devices`, copy the Identifier |
| `STEAM_USER` | Your Steam login name |

`config.sh` is gitignored. Keep it that way.

## 4. Build

```bash
source ~/generals-ios-guide/scripts/env.sh
cd ~/GeneralsX
./scripts/build/ios/fetch-moltenvk.sh
./scripts/build/ios/stage-fonts.sh
cmake --preset ios-vulkan
cmake --build build/ios-vulkan --target z_generals
```

About 1,450 compile steps. On an M2 Air, go make a coffee.

`env.sh` has to be sourced in every new terminal before building. It points at full Xcode and puts the Vulkan SDK's `glslangValidator` on the path.

## 5. Get the game data

Double-click `scripts/get-game-data.command` (right-click → Open the first time). It signs in to Steam, downloads Zero Hour's data (about 2.8 GB) and puts it in `~/GeneralsX/GeneralsZH/`.

## 6. Register the phone (first time only)

With the phone plugged in and unlocked:

```bash
source ~/generals-ios-guide/scripts/env.sh
cd ~/GeneralsX/ios
xcodebuild -project GeneralsXZH.xcodeproj -scheme GeneralsXZH -configuration Release \
  -destination "id=$PHONE_ID" -derivedDataPath build \
  DEVELOPMENT_TEAM="$GX_TEAM_ID" PRODUCT_BUNDLE_IDENTIFIER="$GX_BUNDLE_ID" \
  -allowProvisioningUpdates build
```

This registers the device with your Apple account and creates the provisioning profile.

## 7. Install

Double-click `scripts/install.command`. It packages the app with the game data, signs it, and copies it to the phone. About 4 minutes.

On the phone, the first launch says "Untrusted Developer". Go to **Settings → General → VPN & Device Management** and trust your Apple ID.

## Every 7 days

Free Apple signing expires after a week and the app stops opening. Plug the phone in and run `scripts/install.command` again. No recompile, no Steam download, and saved games stay on the phone.

A paid Apple Developer account stretches that to a year.

## Problems I hit

| Problem | Fix |
|---|---|
| Build stops early, missing Vulkan / SPIR-V headers | Use `--recursive` on the submodule (step 2) |
| `glslangValidator` not found | Source `scripts/env.sh` first |
| Compile error in `dxvk_pipemanager.cpp` mentioning `try_key_extraction.h` (Xcode 27.2) | In `references/fbraz3-dxvk/src/dxvk/dxvk_pipemanager.cpp`, near line 446, change `std::tuple(),` to `std::tuple(key),` |
| steamcmd won't start | Install Rosetta |
| Steam says "No subscription" for app 2732960 | That account doesn't own Zero Hour |
| Steam Guard times out | Have the Steam app open on your phone before you start, approve quickly |
| The port's `package-ios-zh.sh --install` can't find the phone on Xcode 27 | Install with `devicectl` directly, which is what `scripts/install.command` does |
| Install script says it can't see the phone | Unlock it, tap Trust, check the cable |
| Packaging fails with "No Accounts" or "No profiles for ..." | Xcode lost your Apple ID. Add it again in Xcode → Settings → Accounts |
| `renameat: No such file or directory` during packaging | Two installs ran at once. Run one at a time |

## Known rough edges

- Some briefing videos play glitchy on the phone. Not solved.
- Occasional short freezes mid-match. Cause not pinned down.
- The Extras options screen doesn't open.
- iOS can close the game if you switch apps during a long session. Save often.

## Touch controls and foldable fixes

My phone is a dual-screen foldable, and out of the box the picture was small, in a corner, and taps landed in the wrong place. I also added two-finger pan, pinch zoom, double-tap as right-click, an on-screen thumbstick, a building placement panel and a skip button for videos.

Those are source changes to the port and are not in this repo yet. See [patches/README.md](patches/README.md).

## License

The scripts and text in this repo are mine to share. Any patches against the port are derived from GPL v3 code and are GPL v3.
