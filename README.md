# BhashaShield (CyberGuard AI)

Privacy-conscious cyber safety guidance for Indian citizens. The web app is built with React, TypeScript, Vite, Tailwind CSS, and Capacitor.

## Project layout

- `frontend/` contains the browser app, assets, Vite configuration, and frontend tests.
- `backend/` contains the serverless API handlers and their shared HTTP helpers.
- Root `api/` files are Vercel entrypoints that forward requests to the backend handlers.
- `package.json` at the repository root provides shared install, development, test, and build commands.

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Quality checks:

```sh
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Deploy to Vercel

Sign in to Vercel and link this repository once, then deploy with:

```sh
vercel --prod
```

The Vercel configuration serves `frontend/dist` and exposes the backend functions under `/api/`. No application API keys or `.env` values are required.

## Tools

- **URL scanner** (`/url-scanner`): local URL heuristics for IDNs, likely brand look-alikes, risky TLDs, raw IP hosts, URL credentials, suspicious paths, and other patterns. The optional DNS check sends only the hostname to Google Public DNS to check for an A record. It does not open the page, follow redirects, or check a malware reputation feed.
- **Password audit** (`/password-audit`): strength-pattern and entropy calculations run in the browser. The optional Have I Been Pwned range request sends only the first five hexadecimal characters of the password's SHA-1 hash; the password and complete hash stay on the device.
- **Message inspector** (`/message-inspector`): local checks for pressure, authority claims, credential requests, sender/display-name mismatches, and suspicious links. Pasted message text is not stored. The corresponding API endpoint is available for integrations, but callers should understand that its request body is processed by the hosting provider.
- **Call triage** (`/call-triage`): locally scores selected warning signs and optional transcript text. It does not record or analyze audio.
- **App permissions** (`/app-permissions`): evaluates permission combinations selected by the user; it does not inspect installed apps or access Android device permissions.
- **Emergency guidance** (`/emergency-1930`): direct `tel:1930` and `cybercrime.gov.in` links, a browser-local recovery checklist, and an incident report builder that copies only when requested.
- **Scenario lab** (`/scenario-lab`): six India-focused awareness exercises. Completion summaries and the emergency checklist may be stored locally in the browser and exported from the overview. Appearance follows the device's system setting and is not saved. Pasted messages, password input, and report-builder fields are not saved.
- **Learn** (`/learn`): practical field notes and safer next steps.

The language selector covers English and the 22 Eighth Schedule languages. Core interface prompts are translated; some detailed guidance and learning content remains in English. Speech readout uses voices installed by the user's device/OS and reports when the selected voice is unavailable.

The interface automatically follows the device's light/dark appearance preference; there is no manual theme toggle.

## API routes

- `POST /api/scan-url` — built-in URL pattern analysis; accepts `{ "url": "https://..." }`.
- `POST /api/analyze-message` — built-in message analysis; accepts `{ "message": "..." }`.
- `GET /api/health` — basic service status.

These are deterministic heuristic tools, not security verdicts or substitutes for official incident response. A low score does not establish safety. The DNS and breach lookups disclose limited query data to their respective public services; their privacy and availability are governed by those services.

## Android build

Install Android Studio and the Android SDK, then:

```sh
npm install
npm run build
npx cap sync android
npx cap open android
```

The app ID is currently `com.cyberguardai.app`; change it before publishing if you do not own that identifier. Complete signing, store listing, privacy/data-safety disclosures, and device testing before release.
