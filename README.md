# BhashaShield (CyberGuard AI)

Privacy-first cyber-safety guidance for Indian citizens, built with React, TypeScript, Vite, and Capacitor.

## Project layout

- `frontend/` contains the browser app, assets, Vite configuration, and tests.
- `api/health.ts` is the only serverless endpoint. All URL, message, password, call, and permission analysis runs in the browser.

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Quality checks:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Deploy to Vercel

Link the repository to Vercel, then deploy with:

```sh
vercel --prod
```

The Vercel configuration serves `frontend/dist` and exposes `GET /api/health`. No application API keys or `.env` values are required.

## Features and privacy

- **URL scanner** (`/url-scanner`): local heuristics check URL structure, internationalized and mixed-script hostnames, possible brand look-alikes, risky suffixes, and suspicious paths. The optional AI website review summarizes those findings and suggests a safer next action on this device. It does not open the URL, follow redirects, query DNS, call an AI API, or consult a reputation service.
- **Password audit** (`/password-audit`): password strength and pattern estimates run locally. Passwords are not transmitted or saved. Estimates are educational and cannot guarantee resistance to attacks.
- **Message inspector** (`/message-inspector`): local checks for pressure tactics, authority claims, credential requests, sender/display-name mismatches, and suspicious links. Pasted message text is not saved or sent.
- **Call triage** (`/call-triage`): locally scores selected warning signs and optional transcript text; it does not record or analyze audio.
- **App permissions** (`/app-permissions`): evaluates permission combinations selected by the user; it does not inspect installed apps or access device permissions.
- **Emergency guidance** (`/emergency-1930`): provides a `tel:1930` link, an official cybercrime portal link, and an incident report builder. Checklist and report contents remain in memory only.
- **Scenario lab** (`/scenario-lab`): awareness exercises. Only anonymized completion summaries (timestamp, correct count, total count) may be stored locally and exported from the overview. No pasted message, password, URL, call transcript, or report content is persisted.
- **Learn** (`/learn`): practical field notes and safer next steps.

The optional **AI Analyze** actions summarize each tool's existing local findings on-device; they do not call an AI service or transmit the inspected content. The language selector supports English and 22 scheduled Indian languages. Navigation, key headings, and selected privacy descriptions are translated; some detailed guidance and learning content remains in English. Speech readout uses voices installed by the user's device/OS and reports when the selected voice is unavailable. The interface follows the system light/dark appearance preference.

Analysis results are deterministic heuristics, not security verdicts. A low score does not establish safety. Network access is not needed for analysis; the emergency portal link opens only when the user chooses it.

## Android build

Install Android Studio and the Android SDK, then:

```sh
npm install
npm run build
npx cap sync android
npx cap open android
```

The app ID is currently `com.cyberguardai.app`; change it before publishing if you do not own that identifier. Complete signing, store listing, privacy/data-safety disclosures, and device testing before release.
