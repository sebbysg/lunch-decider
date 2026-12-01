# Project memory

## Product intent & audience

- Mobile-first web app for lunch groups to coordinate daily dining decisions
- Core features: group coordination, preferences, dietary filters, travel limits, group invites
- Starter dataset focused on NTU@one-north lunch venues (~98 researched places)

## Brand personality & voice

- Helpful and practical; facilitates group consensus without friction
- Explanations are direct, highlight what changed and any gotchas users should know

## Visual design & UX direction

- Mobile-first layout; production-quality, non-cookie-cutter aesthetic
- Tailwind CSS for styling; Lucide React for all icons
- Components organized under `src/components` (e.g., `PlacesView`)
- Tab-based navigation (Places tab exists; likely Home/Groups tabs too)
- Place selection uses a "wheel" UI (spinner-style random picker)

## Decisions, constraints & rationale

- **Data model**: Places belong to a Group — no global place pool; starter places are imported per-group via an "Add starter places" button
- **Starter import**: CSV file is parsed at build time (not runtime fetch) to guarantee all rows load exactly as researched with zero transcription errors
- **CSV schema**: name, zone, travel minutes, vegetarian level, halal notes, source links, opening notes, address, cuisine notes
- **No groups exist at seed time** — import is triggered on first group creation/usage, scoped to groups whose starting point is NTU@one-north
- **Vegetarian filter (relaxed)**: Changed from strict "vegetarian friendly" (only confirmed veg places, ~10 of 98) to permissive "vegetarian options" — excludes only places explicitly marked as having no vegetarian food; unknown/un documented places remain eligible (~96 of 98). On-screen description reads "Only excludes places with no vegetarian food"
- **Tech constraints**: No extra UI/icon packages beyond Tailwind + Lucide React; use `@/` path alias for all imports
- Build and typecheck must pass after changes

## Open questions & assumptions

- Database implementation details (SQLite? IndexedDB? backend?) not yet confirmed
- Whether groups support multiple starting points beyond NTU@one-north
- How dietary filters and travel limits map onto place fields at runtime
- Whether the starter CSV is the canonical dataset or will expand to other zones
- Whether other dietary filters (e.g., halal) should follow the same permissive pattern as vegetarian