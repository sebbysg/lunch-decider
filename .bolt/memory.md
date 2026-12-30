# Project memory

## Product intent & audience

- Mobile-first, single-page web app that picks where a lunch group eats around NTU@one-north, Singapore
- No sign-in, no accounts, no groups, nothing saved about users (only two local settings: theme and wheel/card). One person sets the filters and picks for the group
- 98 researched places from a versioned CSV; NEA hawker-centre cleaning closures from data.gov.sg

## Brand personality & voice

- Helpful and practical; short, direct copy that says what changed and any gotchas
- Singapore conventions: -ise spellings, S$, 24-hour time, dates written "8 Dec 2026"

## Visual design & UX direction

- Single screen: header (About, price calculator, theme toggle), mode buttons, wheel, result card, filters
- Three wheel modes: Lunch (everything except cafes), Coffee (cafes only), I'm rich (restaurants only, gold-and-diamond theme, budget filter off)
- Two ways to pick: spin the wheel or scratch a card (canvas coating, Reveal button as the accessible alternative). Both use `pickIndex` from `src/lib/pick.ts`; the last choice is remembered in localStorage (`pickMethod`)
- Tailwind CSS for styling; Lucide React for all icons; brand green #277a54
- Accessibility is a requirement: 44px touch targets, native `<dialog>` for dialogs, results announced via an always-present live region, wheel options listable below the wheel, reduced motion respected, colour never the only signal

## Decisions, constraints & rationale

- **Place data**: `src/lib/lunch-decider-seed-places_vI_20261230.csv`, bundled at build time with `?raw` so rows load exactly as researched. New versions get the next letter and date (vJ_YYYYMMDD); never edit rows by retyping them into code
- **Halal filter**: includes `halal` = certified or some_stalls_certified, plus every hawker centre (owner's rule: all hawker centres have halal options). Tags distinguish "Halal-certified", "Some halal-certified stalls" and "Has halal stalls"
- **Vegetarian filter**: includes only `vegetarian_only` and `has_vegetarian`; `unknown` places are left out until checked
- **Closed days**: `open_days` in the CSV (`Daily` or a range like `Mon-Sat`; blank = not checked). Places closed on today's weekday are left out; unchecked places stay in and the result card says so
- **Food blog picks**: checked and approved by the owner, then added to the CSV with a `review_url`. No feeds: the blogs cover about one nearby place a month. Facts and links only, never the blogs' text, photos or ratings
- **Budget filter**: price band 1 (hawker centres, food courts, canteens, some restaurants and cafes); ignored in I'm rich mode
- **NEA closures**: matched to hawker centres by `nea_serial_no`, never by name. Synced daily by the `nea-sync` edge function (pg_cron, secrets in Supabase Vault). Spin waits until closures load
- **Price calculator**: 10% service charge, then 9% GST on price plus service charge (IRAS). Unticking service charge also unticks GST, because menu prices then already include any GST
- **Database**: only `nea_closures` is used (read-only for anon). Legacy group tables/functions remain but are closed to browser roles; do not reintroduce them
- **Supabase keys**: the code accepts the new publishable/secret keys and the old anon/service-role keys. New keys go in the `apikey` header only. Never put a secret key in a `VITE_` variable
- **Imports**: use the `@/` alias for all src imports
- **Checks**: `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` must pass after changes

## Open questions & assumptions

- Air-conditioned filter: proposed, on hold
- Expanding beyond one-north (location picker, all hawker centres islandwide, OpenStreetMap places): proposed, not started
