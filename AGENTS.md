# AGENTS.md

Project: daily-shingon (Expo + Expo Router)

## Quickstart

- Install deps: `npm ci`
- Run app: `npx expo start` (or `npm run start`)

## Scripts

- Lint: `npm run lint`
- Tests: `npm test`

## Runtime notes

- CI uses Node from `.nvmrc`; align local Node when possible.
- Expo Router app root is `src/app` (configured in `app.json`).

## Directory map

- `src/app/`: Screens / routes (Expo Router)
- `src/components/`: Reusable UI components
- `src/lib/`: Domain logic (storage, notifications, date math)
- `src/content/`: Content loaders and typed data
- `src/types/`: TypeScript types
- `content/`: Raw curriculum JSON (source of truth)

## Docs

- Product and UX docs live in `docs/` (see `docs/architecture/README.md`).
- Update `docs/dev/src_map.md` whenever new files are added under `src/`.

## UI/UX conventions

- Theme tokens live in `src/ui/theme.tsx`. Prefer these for colors, spacing, radius, and fonts.
- Screen backgrounds should use `theme.colors.background`; cards use `theme.colors.surface`.
- Wrap screens in `SafeAreaView` from `react-native-safe-area-context` to respect notches.
- Root layout uses `SafeAreaProvider` (`src/app/_layout.tsx`).
- `(tabs)` group uses a plain Stack (no visible tab bar); navigation is handled via in-screen buttons and the home flow cards.
