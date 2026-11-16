# Patches

Source changes on top of [ammaarreshi/Generals-Mac-iOS-iPad](https://github.com/ammaarreshi/Generals-Mac-iOS-iPad). All GPL v3, same as the code they modify.

**Status: not added yet.** The patch files still need exporting from the machine the build was done on.

## What they cover

| Change | Files touched | Who needs it |
|---|---|---|
| libc++ compile fix for Xcode 27.2 | `references/fbraz3-dxvk/src/dxvk/dxvk_pipemanager.cpp` | Anyone on Xcode 27.2 (one line, also described in the main README) |
| Full-screen picture on a foldable | SDL's `SDL_uikitvideo.m` (lives in `build/ios-vulkan/_deps/sdl3-src/`, so it is lost if `build/` is wiped) | Foldables |
| Landscape size fallback | `W3DDisplay.cpp`, `SDL3GameEngine.cpp` | Foldables |
| Taps landing in the wrong place on a 3x screen | `dx8wrapper.cpp` (`Pillarbox_Setup`) | Foldables, possibly others |
| No black side bars | `Resolution = 852 600` in `ios/config/Options.ini` | Depends on your screen shape |
| Two-finger pan, pinch zoom, double-tap as right-click | `SDL3GameEngine.cpp` | Everyone |
| On-screen thumbstick | New `iOSThumbstick.h` / `iOSThumbstick.mm`, `GameEngineDevice/CMakeLists.txt` | Everyone |
| Building placement panel (rotate, cancel, confirm) | `SDL3GameEngine.cpp`, `iOSThumbstick.mm` | Everyone |
| No edge-scroll or right-drag scroll on touch | `LookAtXlat.cpp` | Everyone |
| Clock and FPS moved off the rounded corner | `InGameUI.cpp` | Rounded-corner screens |
| Crash guard on the Extras menu | `Shell.cpp` | Everyone |
| Missing "Custom Mission" label | `GameText.cpp` | Everyone |
| Skip button on videos | `GameClient.cpp`, `SDL3GameEngine.cpp` | Everyone |

## Applying

```bash
cd ~/GeneralsX
git apply ~/generals-ios-guide/patches/generalsx.patch
git -C references/fbraz3-dxvk apply ~/generals-ios-guide/patches/dxvk.patch
```

Then rebuild (step 4 in the main README) and run `scripts/install.command`.
