# Sunleaf Isle

A cozy 3D farming and island-life web game built with **Vite**, **TypeScript**, and **Three.js**. Packaged for **Windows** (Electron) and **Android** (Capacitor).

- **Play online:** https://razinraziq13.github.io/sunleaf-isle/
- **Downloads (`.exe` / `.apk`):** https://github.com/razinraziq13/sunleaf-isle/releases/latest

## Play in the Browser

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Mobile touch controls appear automatically on touch devices (or enable **Force touch controls** in **Settings**).

## Build Windows `.exe` Locally

```bash
npm run electron:dev   # Run desktop window against local Vite server
npm run build:win      # Outputs portable & installer .exe files in release/
```

Press **F11** in the desktop window to toggle fullscreen.

## Build Android `.apk` Locally

Requires Java 21 and the Android SDK (or Android Studio):

```bash
npm run sync:android   # Builds dist/ and syncs into android/
cd android
./gradlew assembleDebug
```

The APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Automated GitHub Releases

Push a version tag (or run **Release Builds** manually from the **Actions** tab):

```bash
git tag v0.1.0
git push origin v0.1.0
```

GitHub Actions builds both:
- `Sunleaf-Isle-Windows-Portable.exe` & `Sunleaf-Isle-Windows-Setup.exe`
- `Sunleaf-Isle-android.apk`

and attaches them directly to the GitHub Release.
