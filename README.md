# Family

Private family app for the Qazi & Ghufran family — world clocks and weather for every family city, birthdays, plans, photos, a family wall, ideas, local news, currency and prayer times. Installs to the phone Home Screen.

- **App + API:** Cloudflare Worker `qazi-family` (static assets in `dist/`, API in `worker/index.js`)
- **Photos:** Cloudflare R2 bucket `qazi-family-photos`
- **Sign-in + live data:** Firebase project `qazi-family` (Auth + Firestore, free Spark plan). Rules in `firestore.rules`
- **Notifications:** Web Push from the Worker (keys generated and kept in R2)
- **Daily digest:** Worker cron, 07:00 UK

## Build & deploy (Cloudflare Workers Builds)
- Build command: `npm ci && npm run build`
- Deploy command: `npx wrangler deploy`

## Local test with a stand-in for Firebase
`npx vite build -c vite.mock.config.js` then serve `dist-mock/`.
