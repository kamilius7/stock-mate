# StockMate security audit

Audit date: 2026-12-23 · Scope: full repository (`src/`, configuration, dependencies) · Result: **no app-code vulnerabilities found; release hardening applied.**

## 1. Data at rest

| Area | Finding | Assessment |
| --- | --- | --- |
| Storage | One versioned JSON snapshot in AsyncStorage (`stockmate.database.v1`). | Acceptable: shop data (products, sales, shop details) is business data, not credentials. No tokens, passwords or personal identifiers are ever stored. |
| Integrity | `validateSnapshot` re-validates the whole snapshot on every load and before every write; corrupt data throws and is **never silently overwritten** (covered by tests). | Pass. |
| Writes | Repository transactions are serialized and only published after the complete write succeeds; failed writes keep the previous snapshot (tested). | Pass. |
| Plaintext | AsyncStorage is unencrypted. A rooted device or physical attacker with an unlocked phone could read the shop file. | Mitigation documented: the app stores no secrets; recommend a device lock. Future hardening path: `expo-sqlite` with SQLCipher or `expo-secure-store` for a PIN/biometric gate (not required for this threat model). |

## 2. Network surface

- **Runtime network calls: zero.** The only remote dependency (the Sora heading font, fetched at runtime) is now bundled locally via `@expo-google-fonts/sora`; the app makes no HTTP requests and imports no networking library.
- Android release asks only for what the hardware features use: `CAMERA` (barcode scanning, product photos — requested in context), `POST_NOTIFICATIONS` (opt-in low-stock reminder), `VIBRATE` (auto-granted haptics), and gallery read access on old Android via the photo picker. `blockedPermissions` still strips `INTERNET` and `SYSTEM_ALERT_WINDOW` (React Native's debug-only dev overlay) from the final merged manifest via `tools:node="remove"` — verified with `expo prebuild`. The release app cannot open a socket. `usesCleartextTraffic` is explicitly `false` via `expo-build-properties`. Caveat: development-client builds need `INTERNET` for Metro — see README §Permissions.
- **On-device accounts**: passwords are stored as salted SHA-256 hashes (expo-crypto), never in plaintext, never transmitted. Sessions are memory-only; the login gate re-locks on every cold start. **Recovery**: each login gets a one-time recovery code (random, unambiguous alphabet, shown once, stored hashed like the password) that resets a forgotten password from the login gate without touching shop data; logged-in users can also reset each other's passwords. The last-resort locked-out path remains an explicit, confirmed full reset. The last login cannot be removed while the lock is on.
- The only external URL in the codebase is a static marketing link in an unused dev component (`src/components/made-with-dyad.tsx`); it is not referenced by any app screen.

## 3. Input and business-logic safety

- All user input flows through centralized validators: `safeAmount` (safe-integer, non-negative/positive checks), product validation (duplicate names, empty fields), stock changes (expected-quantity concurrency check, sign rules per reason, no negative stock) and sale review re-verification before commit.
- Money is safe-integer minor units (XAF whole francs); totals are recomputed and validated against line sums on load.
- No `eval`, no dynamic code execution, no WebViews, no deep-link parameter handling beyond Expo Router's static routes, no third-party keyboard input handling.

## 4. Dependency audit (`pnpm audit`, 2026-12-23)

103 advisories (1 critical, 63 high, 34 moderate, 5 low), **all in build-time tooling** (`@expo/cli`, Metro, glob/tar/cross-spawn/js-yaml/postcss chains). None of these packages are imported by the app source or included in the production bundle — they run on the build machine only.

- `nanoid` ships in the runtime bundle via `@react-navigation/routers` (screen keys). The advisories affect custom/non-secure generators with attacker-controlled alphabets, which React Navigation does not expose. Risk: negligible.
- Action: no forced overrides (they destabilize the pinned Expo SDK tree for no device-side gain). Re-run `pnpm audit` and `pnpm doctor` (Expo Doctor) on every dependency bump; upgrade the Expo SDK when SDK 54 patches land.

## 5. Release hardening (applied)

- `enableProguardInReleaseBuilds` + `enableShrinkResourcesInReleaseBuilds` (R8 code shrinking/obfuscation) via `expo-build-properties`.
- New Architecture enabled (Hermes); bytecode-only JS in release bundles.
- Signing secrets (`*.keystore`, `*.jks`, Play service-account JSON) are git-ignored; EAS-managed signing keeps keystores out of the repository.

## 6. Play Console "Data safety" mapping

StockMate collects, shares and transmits **no data**: no personal info, no financial info, no location, no files, no app activity, no device identifiers. It displays no ads and uses no analytics or crash-reporting SDK. Declare "No data collected" / "No data shared" in the data safety form; see `PRIVACY.md` for the matching privacy policy.

## 7. Remaining recommendations

1. Keep the device locked — the shop file is only as safe as the phone.
2. If multi-user access becomes a requirement, add a biometric/PIN app lock (`expo-local-authentication`) rather than a cloud account, to preserve the offline-first model.
3. Never commit signing material; use EAS credentials or a secrets manager.
4. Re-audit after every SDK or dependency upgrade.
