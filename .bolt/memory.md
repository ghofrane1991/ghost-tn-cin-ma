# Project memory

## Product intent & audience

- GHOST TN: mobile app (Expo) for streaming Arabic-dubbed/subtitled movies & series, targeting a French/Arabic-speaking audience (UI is French).
- Core features: home catalogue wall, featured title, detail pages with version picker (dubbed/subtitled/original), search, categories, in-app video player with browser fallback.
- Catalogue data lives in Supabase (`media` table), read live via REST.
- Language categorisation: each title can have Arabic dubbed (مدبلج) and/or translated/subtitled (مترجم) versions.

## Brand personality & voice

- Dark cinema theme, French UI with Arabic labels for language terms; "GHOST TN" branding.

## Visual design & UX direction

- Mobile-first Expo app; dark cinematic aesthetic, Netflix-style catalogue wall.
- Home has two stacked filter rows: Films/Séries type tabs, plus a language tab row (Toutes / مدبلج / مترجم) that combines with search and categories.
- Cards show small Arabic badges (مدبلج, مترجم) over the poster indicating which versions exist; titles with neither get no badge.
- Section heading reflects the selected language filter.
- Titles with empty `poster_url` render a styled placeholder poster (intentional graceful fallback).

## Decisions, constraints & rationale

- App code lives in `expo/` subfolder with a bun lockfile; root originally had an empty npm lockfile and no package.json, which broke Bolt's root-level tooling.
- Non-destructive fix: minimal root package.json forwards commands to `expo/`. Do not delete or replace it — preview tooling depends on it.
- Preview expects build output in a root-level `dist`; root build command redirects Expo's export output there. Don't revert.
- Strict preservation policy from user: keep all existing features, design, Supabase connection, DB tables, and video player logic; never delete/replace existing work.
- Language filter built on existing `video_url_dubbed` / `video_url_subtitled` columns — no schema changes; a title appears under a language tab only if that column has a playable link.
- Root `test` script runs catalogue logic tests via bun (tests may need reinstall after fresh clone); suite now 10 tests (2 cover language filtering).
- Root install auto-installs `expo/` dependencies; this recovered successfully after an environment refresh, validating the safeguard.
- Verified healthy: type check and lint pass with 0 errors; static build, dev server, test suite (10/10), and preview build all succeed.
- `media.type`: app treats anything not parsed as a series as a movie ("movie" values render under Films).
- Supabase auth/connection must be preserved; keep any credentials only in secure storage, never in memory.
- User's roadmap mentions a planned admin page; none exists and none should be added unprompted.

## Open questions & assumptions

- `poster_url` column is empty across the table — assume user will fill it later to show real posters.
- No admin/CRUD flow yet; how the user will add or edit media entries is unresolved.
- Only "Inception" currently has a plain video link (no dubbed/subtitled URLs), so language tabs show mostly empty until data is filled.
- Whether the preview reliably picks up the root-forwarding package.json and root `dist` output across reloads; if it fails again, ask user for the exact Terminal tab error output.