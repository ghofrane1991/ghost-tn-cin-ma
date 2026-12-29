# GHOST TN

- The product is the Expo phone app in `expo/`; there is no web app. Why: the owner asked for an Android and iPhone app.
- Catalogue data comes read-only from the owner's existing Supabase project, table `media` (id, created_at, title, description, poster_url, type, plus the optional `video_url` the play button opens; the request selects `*` so it works with or without that column), through the REST call in `expo/lib/media.ts`; address and publishable key live in `expo/lib/supabase-config.ts`. Why: the owner's data must be used as is; never add writes, tables or migrations.
- Category and search rules are pure functions in `expo/lib/media-logic.ts`, tested with `bun test` from `expo/`. Why: the `type` column is free text.
- The app is dark in both appearances (`userInterfaceStyle: "dark"`, one palette in `global.css` and `lib/theme.ts`).
