# Project memory

## Product intent & audience

- GHOST TN: mobile app (Expo) for streaming Arabic-dubbed/subtitled movies & series, targeting a French/Arabic-speaking audience (UI is French).
- Core features: home catalogue wall, featured title, detail pages with version picker (dubbed/subtitled/original), search, categories, in-app video player with browser fallback.
- Catalogue data lives in Supabase (`media` table), read live via REST.

## Brand personality & voice

- Dark cinema theme, French UI; "GHOST TN" branding.

## Visual design & UX direction

- Mobile-first Expo app; dark cinematic aesthetic.
- Titles with empty `poster_url` render a styled placeholder poster (intentional graceful fallback).

## Decisions, constraints & rationale

- App code lives in `expo/` subfolder with a bun lockfile; root originally had an empty npm lockfile and no package.json, which broke Bolt's root-level tooling.
- Non-destructive fix: minimal root package.json forwards commands to `expo/`. Do not delete or replace it — preview tooling depends on it.
- Preview expects build output in a root-level `dist`; root build command now redirects Expo's export output there. Don't revert.
- Strict preservation policy from user: keep all existing features, design, Supabase connection, DB tables, and video player logic; never delete/replace existing work.
- Root `test` script runs the app's 8 catalogue logic tests via bun (tests may need reinstall after fresh clone).
- Root install auto-installs `expo/` dependencies so preview can recover after an environment refresh.
- Verified healthy: type check and lint pass with 0 errors; static build, dev server boot, test suite (8/8), and preview build all succeed.
- `media.type`: app treats anything not parsed as a series as a movie ("movie" values render under Films).
- Supabase auth/connection must be preserved; keep any credentials only in secure storage, never in memory.
- User's roadmap mentions a planned admin page; none exists and none should be added unprompted.

## Open questions & assumptions

- `poster_url` column is empty across the table — assume user will fill it later to show real posters.
- No admin/CRUD flow yet; how the user will add or edit media entries is unresolved.
- Whether the preview reliably picks up the root-forwarding package.json and root `dist` output across reloads; if it fails again, ask user for the exact Terminal tab error output.