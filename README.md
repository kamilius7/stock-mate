# StockMate

A native iOS and Android application built with **Expo SDK 54, React Native 0.81, TypeScript, Expo Router and React Native Paper**. Metro also renders the same native components through React Native Web for Dyad's browser preview. No Vite, HTML screens, web dashboard, shadcn or Radix is used by the app.

StockMate is **offline-first and account-free**: it declares no Android permissions (not even `INTERNET`), bundles its fonts, makes no network requests at runtime, and keeps every record in on-device storage. See `SECURITY.md` for the audit and `PLAYSTORE.md` for the release guide.

## Preview and run

Open the exported project in an Expo-capable development environment with Node 20.19+ and install its package dependencies using that environment's package manager UI. Launch the **start** package script to open Expo's development server and QR code. On a phone, use an **Expo Go version supporting SDK 54** and scan the QR code (iOS Camera / Android Expo Go). Phone and development computer need reachable network access. SDK-specific Android and simulator versions are available from expo.dev/go; a physical iPhone may need a development build if the App Store Expo Go no longer supports SDK 54.

The **dev** script starts Metro's web preview on port 8080 for Dyad. The **android** and **ios** scripts open connected emulators/simulators; the **web** script opens the same app in a browser. A browser preview alone is not proof of an Expo Go device test.

The **typecheck**, **lint**, **test** and **doctor** package scripts provide their respective checks. **build** runs the workflow tests and exports production JavaScript/assets for Android, iOS and web into `dist`. Export does not create an APK, IPA or App Store submission; signing and native release builds are separate deployment steps described in `PLAYSTORE.md`.

## First launch, accounts and returning users

There is no sign-in and no server. **The shop created on the device is the account.**

- **First-time users** (no snapshot in storage) see a one-time onboarding flow: welcome → shop details (name required; contact/address optional; currency fixed to XAF) → optional login lock → start mode: an **empty shop** or **labeled demo data** personalized with their shop name. Before the shop is created, they must tick a privacy acknowledgment ("My data stays on this device — no internet, no cloud backup"); the action button stays disabled until they do. Completing setup writes one complete snapshot and opens the app.
- **Returning users** go straight to their shop — or to the login gate when the shop has logins. Sessions are memory-only: the shop locks again on every cold start.
- **On-device accounts**: usernames + passwords stored as salted SHA-256 hashes in the snapshot (never plaintext, never transmitted). Manage them under More → Users & login (add/remove logins, change password, lock now). The last login cannot be removed. **Password reset** works three ways: change it while logged in (needs the current password), any logged-in user can reset another login's password, and every login gets a **recovery code** (shown once, written down) that resets a forgotten password from the login screen without touching shop data. Without a password or code, a confirmed full reset is the only way back.
- **Reset**: More → Shop data → *Reset shop data* erases all local records (with a confirmation dialog) and returns to first-launch setup. There is no cloud copy, so reset is final.
- **Backup and restore**: More → Shop data → *Back up* writes the whole shop to a JSON file via the system share sheet; *Restore* validates a backup file and replaces the current shop (invalid files change nothing). Manual sync between devices, no internet needed.
- Demo records stay labeled as demo across the tabs; a shop started empty shows no demo labeling.

## Included workflows

- Four tabs (Home, Stock, Sales, More) in a floating notched navigation bar with a centre **Sell** button;  details/forms/review/receipts are stack routes under `src/app`. Pull down on any tab to re-read the saved shop snapshot with a rubber-line refresh indicator.
- Add/edit/delete products; case-insensitive duplicate-name prevention; name/SKU search and All/Low/Out filters preserved while navigating. Products on past receipts cannot be deleted (receipts must stay complete). Optional product photos (camera or library) stored in app-private storage.
- Barcode scanning with the camera: scan into the product form's SKU/barcode field, or scan during a sale to add items straight to the ticket. Physical USB/Bluetooth scanners work everywhere as keyboards.
- Receive deliveries; damage/expiry, resellable returns and counted-total corrections. Live previews, review, large-change warnings and negative-stock prevention.
- Product movement history with every stock change and links to sale receipts.
- Sale cart, quantity controls, review and recorded payment method. Confirmation stores the receipt and inventory movements as one complete local snapshot. Stale reviewed stock/prices are checked again.
- Unique sequential receipt numbers, snapshot product prices/costs/shop details, native iOS/Android text sharing via the system share sheet, and printing via the system print dialog (thermal-printer-friendly 80mm layout; save-as-PDF works from the same dialog).
- Reports screen: Today / 7 days / 30 days / All time revenue, estimated gross profit, average sale, top sellers, stock position (units, value at cost, low/out counts) and a shareable text summary.
- Low-stock alerts: opt-in daily local reminder (7:30) while any product is at or below its threshold. Local notifications only — no internet involved.
- Editable shop name/contact/address. Currency: XAF (exponent zero, safe integer whole francs).

## Permissions

The app asks only for what its hardware features use — each request happens in context, when you tap the feature:

- **`CAMERA`** — barcode scanning and product photos. Asked when you open the scanner or take a photo.
- **`POST_NOTIFICATIONS`** (Android 13+) — the opt-in low-stock daily reminder. Asked when you enable alerts in More.
- **`VIBRATE`** — normal, install-time, auto-granted haptics.
- **`READ/WRITE_EXTERNAL_STORAGE`** (older Android only, via the photo picker plugin) — choosing product photos from the gallery on Android ≤ 12.
- **Still removed via `blockedPermissions`** (`tools:node="remove"` in the merged manifest): `INTERNET` (the app is fully offline — backup is a manual file share, sync-free) and `SYSTEM_ALERT_WINDOW` (React Native's debug-only dev overlay).
- iOS: camera and photo-library usage descriptions are declared; photos never leave the device.
- No location, contacts, microphone or Bluetooth access anywhere in the app. Receipt printing uses the system print dialog (print services handle the printer), and backup uses the system share sheet — neither needs a permission.

Caveat for development: the blocked permissions apply to the generated manifest, so **development-client builds** (which need Metro over the network and the dev overlay) must re-enable them — use Expo Go or release/preview builds instead, or temporarily trim `blockedPermissions` while developing a dev client.

## Local data and calculations

AsyncStorage persists one versioned typed shop snapshot. Repository transactions are serialized and published only after the complete write succeeds. An invalid saved snapshot is not silently overwritten with demo data — corrupt data blocks the app with a retry screen instead. This is on-device storage, not an encrypted backup or multi-device database. Deleting the app or clearing storage can remove it permanently.

Demo products, sales and movements are created once, only when the owner chooses demo data during first-launch setup, outside screen components. All records in that demo shop remain demo-labeled. No authentication, notifications, tax/discount configuration, printer integration, barcode scanning, exports, cloud sync, multiple stores, refunds or payment processing are claimed. Returns adjust physical stock only. Undo is not offered; a further explicit count correction can record a mistake transparently.

Money is stored as safe integer currency minor units; for XAF one minor unit is one franc. Line totals are unit price × quantity and subtotal equals total because no tax/discount rules are configured. Gross profit uses the last recorded unit cost captured on each sale line, not FIFO/batch valuation or net profit. Missing cost on any included line makes the period's profit **Incomplete**. Later cost edits never fill historical unknowns.

## Accessibility and design

Central theme tokens, Inter headings/body and bundled Sora SemiBold headings with system fallback, 18-point body and 15–16-point supporting text. Native font scaling is enabled; stock states use words and icons; primary controls are at least 48dp. Safe-area-aware tabs, keyboard-aware forms, scrollable confirmation dialogs, wrapping rows and a centered maximum-width tablet layout. Motion (staggered reveals, springy presses, tab/Sell button animation) is skipped when the device's Reduce Motion setting is on. Icons are [Lucide](https://lucide.dev) (`lucide-react-native`), including those Paper renders internally. Light and dark themes live in `src/theme` (`ThemeProvider`, `lightColors`/`darkColors`); the choice (Light / Dark / System) is saved on the device and can be changed from More → Appearance or the moon/sun button on each tab. Empty states use Lucide glyphs; the brand mark is an original vector composition (also rendered into `assets/` and `store-assets/` by `scripts/generate-assets.py`).

## Verification

`src/tests/workflows.ts` exercises add → receive → adjust → sell → receipt, invalid inputs, duplicate names, overselling, missing costs, immutable sale snapshots, all movement balances, integer formatting, search/empty results, first-launch onboarding (empty/demo), reset, transaction serialization, failed writes, reload and corrupt-data protection. It runs as part of the production export.

Current status: typecheck, lint and workflow tests pass; the Android production export (`expo export --platform android`) succeeds with all fonts and assets bundled. Manual device checks still required before/after launch: Expo Go and release-build launch on iOS/Android, VoiceOver/TalkBack reading order, large accessibility font sizes, 360dp phones, rotation/tablets, keyboard reachability, hardware back navigation, system receipt sharing and the first-launch onboarding on a fresh install.

## Release

See `PLAYSTORE.md` (build, signing, submit, listing checklist) and `PRIVACY.md` (policy text required by Play Console). Splash screen and icons: replace the files under `assets/` with the final template — `app.json` already references those paths, so no configuration change is needed.
