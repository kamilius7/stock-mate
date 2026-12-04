# StockMate native app

- Expo SDK 54, React Native, TypeScript; Expo Go compatible. Metro handles native and web preview. Do not restore Vite or HTML UI.
- Expo Router routes live in src/app/ (an (auth) group with login/sign-up gating four tabs and pushed stack screens via Stack.Protected). Native screen components live in src/screens/; shared UI in src/components/stockmate/.
- Compose React Native Paper and React Native primitives. No shadcn, Radix, Tailwind CSS or DOM components in native code.
- Central tokens and Paper theming: src/theme/stockmateTheme.ts. Preserve readable scaling text, safe areas, 48dp touch targets and explicit status words.
- Local AsyncStorage single-snapshot repositories: src/services/storage.ts (shop) and src/services/authStorage.ts (accounts). Pure inventory/sale/auth transactions validated and serialized before persistence. No backend, cloud sign-in or payment processor.
- Device-local email accounts gate the app: salted, iterated SHA-256 password hashes (src/utils/sha256.ts), never plain text; log out lives in More. Auth screens follow the coral-header template in src/components/stockmate/AuthTemplate.tsx; the Google button explains that cloud sign-in is unavailable on-device.
- XAF exponent is zero; monetary amounts are safe integers in francs. Prevent case-insensitive duplicate product names and negative inventory; preserve historical sale price/cost/shop snapshots.
- Demo fixtures live outside screens and are explicitly labeled. Tax and discount rules are not configured; do not show controls.
- build runs pure workflow checks followed by Expo export for all three platforms (bundles, not native app-store binaries).
