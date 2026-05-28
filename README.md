# Attendance Tracker

A lightweight attendance app built with React Native + Expo. It supports one-tap Time-In / Time-Out with a location label (RLIC / 121 / WFH / custom). All data is stored locally on the device.

## Features
- One-tap check-in/out: tap TIME IN / TIME OUT to save the current time
- Date & weekday header: shows today's date and a live clock
- Location label: attach a location for Time-In/Time-Out
- Local history: no server required; data persists on device

## Prerequisites
- Install Node.js (LTS recommended) and make sure these work: `node -v`, `npm -v`
- Install Expo Go on your phone
  - Android: search "Expo Go" in your app store
  - iOS: search "Expo Go" in the App Store

If `node` / `npm` / `npx` are not recognized, Node.js is not installed or not added to PATH. Install it and restart your terminal.

## Start locally (Android / iOS)
From the project directory:

1) Install dependencies
```bash
npm install
```

2) Start the dev server
```bash
npx expo start
```

After startup, the terminal will show a QR code and a LAN URL.

## Same Wi‑Fi requirement (important)
- "Computer and phone on the same Wi‑Fi" only applies during development: Expo Go loads JavaScript from your dev server, so the phone must reach your computer.
- In production builds, the app runs fully on the phone. No computer is needed and it works offline.

## Test on Android phone (recommended)
1) Connect your computer and Android phone to the same Wi‑Fi
2) Open Expo Go
3) Scan the QR code (or enter the dev server URL)
4) Use TIME IN / TIME OUT to test

If you need to debug without the same Wi‑Fi, you can use Expo tunnel mode (slower, requires internet):
```bash
npx expo start --tunnel
```

## Test on Android emulator (optional)
Create and start an emulator in Android Studio, then choose Android from the Expo CLI menu.

## Data notes
- All records are stored locally (AsyncStorage). No cloud sync by default.
- Each record includes timestamps and location labels.

## Build for installation (Android / iOS)
To install the app on a device for standalone usage, build it with Expo EAS Build.

## PWA for iPhone without Apple Developer account

If you do not want to use a paid Apple Developer account, you can deploy the web/PWA version and install it from Safari with Add to Home Screen.

### What you are building

This project does not "build npm". The usual flow is:

1. Use `npm install` to install project dependencies.
2. Use `npm run pwa:build` to build the Web/PWA static files.
3. Upload the generated `dist/` folder to an HTTPS static hosting service.
4. Send the public HTTPS URL to the iPhone user.

The other person does not need to be on the same Wi-Fi. Same Wi-Fi is only needed when testing a local development server from your own computer.

### Step 1: install dependencies

From the project directory:

```bash
npm install
```

This installs all packages listed in `package.json`, including the Web/PWA dependencies `react-dom` and `react-native-web`.

If npm times out, try again after the network is stable. In China or on slow networks, you can temporarily use a faster registry:

```bash
npm config set registry https://registry.npmmirror.com
npm install
```

To switch back to the official npm registry later:

```bash
npm config set registry https://registry.npmjs.org
```

### Step 2: build the PWA

After dependencies are installed, run:

```bash
npm run pwa:build
```

If it succeeds, Expo will generate a `dist/` folder. This folder is the static PWA build that should be deployed.

Troubleshooting:

- 2026-05-21: `web.output` was changed from `static` to `single` in `app.json`. This project does not use `expo-router`, and Expo requires `expo-router` for `static` / server rendering output. Use `single` for this non-router PWA build.

### Step 3: deploy to a public HTTPS URL

Upload the generated `dist/` folder to a static hosting provider. Good options include:

- Cloudflare Pages
- Vercel
- Netlify
- GitHub Pages
- Any HTTPS server you control

The final URL should look like:

```text
https://your-attendance-app.example.com
```

Do not send the other person a local address like `http://192.168.x.x:8081`; that only works on the same local network.

### Step 4: test on someone else's iPhone

Send the HTTPS URL to the iPhone user, then ask them to:

1. Open the URL in Safari.
2. Test Time-In, Time-Out, edit, delete, and restore.
3. Tap Safari Share.
4. Choose Add to Home Screen.
5. Open Attendance from the Home Screen.

### Optional: temporary remote development test

For a quick remote preview before deploying, you can try Expo tunnel:

```bash
npx expo start --web --tunnel
```

This is only for temporary testing. Your computer must stay on, the terminal must keep running, and tunnel speed may be slow. For real testing by someone in another location, deploy the `dist/` folder to HTTPS.

Notes:

- Local records are stored on that iPhone. They are not synced back to your computer.
- iPhone PWA background notifications are limited; reminders work best while the app is open.
- GPS requires HTTPS and user permission. If GPS fails, Time-In / Time-Out still works.
- See `PWA_iPhone_安装说明.md` for the step-by-step guide.

## Android (APK / AAB via EAS Build)

### 1) Install EAS CLI
```bash
npm i -g eas-cli
```

### 2) Login to your Expo account (first time)
```bash
eas login
```

### 3) Configure EAS (generates eas.json)
```bash
eas build:configure
```

### 4) Build an APK for internal testing
```bash
eas build -p android --profile preview
```

### 5) Build an AAB for Play Store
```bash
eas build -p android --profile production
```

## iOS (IPA / TestFlight / App Store via EAS Build)

### Requirements
- An Apple Developer account
- For the first iOS build, EAS will guide you through signing/certificates (automatic management is fine).

### Build steps
```bash
npm i -g eas-cli
eas login
eas build:configure
eas build -p ios --profile preview
```

To submit to App Store Connect:
```bash
eas submit -p ios --profile production
```

## Notes
- Expo Go is great for development. For full validation of notifications/location, use a dev build or an EAS build.
- For production builds, consider setting bundle identifiers in `app.json`:
  - iOS: `expo.ios.bundleIdentifier`
  - Android: `expo.android.package`

## Dependencies
- expo
- react-native
- @react-native-async-storage/async-storage
- date-fns
