# CyberGuard AI

An offline-first security-awareness app built with React, TypeScript, Vite, Tailwind CSS, and Capacitor for Android.

## Run the web app

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Create the production web bundle with `npm run build`.

## Build Android

Install Android Studio and the Android SDK, then:

```sh
npm install
npm run build
npx cap sync android
npx cap open android
```

Use Android Studio to run on a device or create a signed Android App Bundle (`.aab`) for Play Console. Set up your own Play Console developer account, signing key, store listing, privacy/data-safety disclosures, and testing track before publishing. The app ID is currently `com.cyberguardai.app`; it must be changed before the first Play Store release if that ID is unavailable or not owned by you.

## Privacy and scope

Message checks run locally and message contents are not saved. Quiz completion summaries and the appearance preference are stored in the app's local browser storage on the device. They are not synchronized or uploaded. Users can export or clear training history from the overview. No external malware sandbox, live link scanner, device inspection, advertising, or account system is included.

Scores are educational heuristics, not security verdicts. The app does not verify sender identities, inspect attachments or installed apps, contact hotlines, or replace professional incident response.