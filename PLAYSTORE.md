# StockMate → Google Play release guide

Everything below assumes the code in this repository. The app is production-ready: tests, lint, typecheck and the Android production export all pass, and the icon/adaptive-icon/splash assets exist under `assets/`.

> **Timeline warning — start today.** If your Play Console account is a **personal account created after November 2023**, Google requires a **closed test with at least 12 testers who keep the app installed for 14 days** before you can publish to production. Register the account and create the closed track first; do the rest while the 14 days run. Organization accounts skip this.

## 1. One-time setup

1. Create an [Expo account](https://expo.dev) and a [Google Play Console account](https://play.google.com/console) ($25 one-time).
2. Install the CLI and log in: `npm i -g eas-cli && eas login`.
3. Link this project: `eas init` — it writes `extra.eas.projectId` into `app.json` (the only missing piece of config).
4. In Play Console: **Create app** → name `StockMate`, default language, app (not game), free. Google creates the `com.groupthree.Stockmate` listing shell (the package name in `app.json` already matches).

## 2. Signing (recommended: EAS-managed)

`eas build --platform android --profile production` will offer to generate and store an upload key on first run. Accept. Google Play App Signing (required for new apps) holds the real app-signing key; your upload key can be reset by Google if lost. Never commit keystores — they are git-ignored.

## 3. Build and submit

```bash
pnpm install
pnpm build                                   # tests + lint + production export (sanity gate)
eas build --platform android --profile production   # → .aab (Play requires AAB, not APK)
eas submit --platform android --profile production  # → uploads to the INTERNAL testing track
```

- `eas.json` production profile builds an **App Bundle** and auto-increments `versionCode` on every build (`autoIncrement: true`, with `appVersionSource: local`).
- For a device test without Play: `eas build --platform android --profile preview` produces an installable APK.
- First submit needs a Play Console **service account**: Play Console → Setup → API access → link a Google Cloud project → create service account with "Release manager" → download JSON key → save as `play-store-service-account.json` (git-ignored) and reference it with `eas submit --service-account-key-path ./play-store-service-account.json`, or just upload the AAB manually in the console.

## 4. Play Console listing checklist

| Item | Value / source |
| --- | --- |
| App name | StockMate |
| Short description | Stock, sales and receipts for your shop — kept on your phone. |
| Full description | See §5 below. |
| App icon (512×512) | `store-assets/play-icon-512.png` |
| Feature graphic (1024×500) | `store-assets/feature-graphic-1024x500.png` |
| Phone screenshots | 2–8 required. Take on a device/emulator: Home, Stock list, New sale review, Receipt. 1080×2400 or 1080×1920 PNG. |
| Category | Business (or Shopping). Tags: inventory, point of sale, receipts. |
| Privacy policy URL | Host `PRIVACY.md` (GitHub Pages on this repo works: Settings → Pages). Required even though no data is collected. |
| Data safety form | "No data collected", "No data shared", "Data is not encrypted in transit — the app does not transmit data", no ads, no analytics. Matches `SECURITY.md` §6. First launch includes a required privacy acknowledgment (data stays on device, no cloud backup) — screenshot it for your records if reviewers ask about consent. |
| Ads declaration | No ads. |
| App access | "All functionality is available without special access." Logins are optional and created by the shop owner on-device — a fresh install (what reviewers get) starts with onboarding, never a lock screen. |
| Permissions | `CAMERA` (barcode scanning/photos, asked in context), `POST_NOTIFICATIONS` (opt-in low-stock alerts), `VIBRATE` (auto-granted). `INTERNET` and overlay permissions are stripped from the merged manifest. No location/contacts/microphone. |
| Content rating | Fill the questionnaire — all answers "No" → expected rating: Everyone. |
| Target audience | 18+ (business tool) to stay clear of the Families policy. |
| News apps / COVID / government | All "No". |

## 5. Store copy (ready to paste)

> **StockMate — your shop, on your phone.**
>
> StockMate keeps your products, stock levels, sales and receipts in one simple app that works completely offline. No accounts, no passwords, no internet needed — your shop data never leaves your device.
>
> • Add products and receive deliveries; get low-stock and out-of-stock alerts.
> • Sell in a few taps with a cart, review step and shareable receipts with sequential numbers.
> • See today's revenue, the last 7 days and all-time totals with an estimated gross profit.
> • Record damaged or expired stock, customer returns and count corrections — every change is kept in a per-product history.
> • Prices in XAF (whole francs); light and dark themes; large, readable text.
>
> Built for small shops that want honest numbers without a till system. Free, ad-free, and private by design: everything is stored only on your phone.

## 6. Releasing updates

1. Bump `version` in `app.json` (semver, user-facing) — `versionCode` auto-increments per build.
2. `eas build --platform android --profile production && eas submit --platform android --profile production`.
3. Promote the release in Play Console: Internal → Closed → Open → **Production**.

## 7. After launch

- Watch Play Console pre-launch report (runs on real devices against the internal track AAB).
- Keep the demo/empty first-launch flow verified on a fresh install before each release (`pnpm test` covers the repository side).
