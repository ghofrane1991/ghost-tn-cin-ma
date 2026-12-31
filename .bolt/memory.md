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

- App code lives in `expo/` subfolder with a bun lockfile; project root originally had an empty npm lockfile and no package.json, which broke Bolt's root-level tooling ("could not read package.json").
- Non-destructive fix: minimal root package.json that forwards commands to `expo/`. Do not delete or replace it — preview tooling depends on it.
- Dependencies were installed in this environment; they may need reinstalling after a fresh clone.
- Strict preservation policy from user: keep all existing features, design, Supabase connection, DB tables, and video player logic; never delete/replace existing work.
- Verified healthy: type check and lint pass with 0 errors; preview bundle builds; Supabase `media` table returns real rows (e.g. "Inception" with playable video link).
- `media.type`: app treats anything not parsed as a series as a movie ("movie" values render under Films).
- Supabase auth/connection must be preserved; keep any credentials only in secure storage, never in memory.
- User's roadmap mentions a planned admin page; none exists in the project and none should be added unprompted.

## Open questions & assumptions

- `poster_url` column is empty across the table — assume user will fill it later to show real posters.
- No admin/CRUD flow yet; how the user will add or edit media entries is unresolved.
- Whether Bolt preview reliably picks up the root-forwarding package.json after reload (worked after reload; watch for regressions).