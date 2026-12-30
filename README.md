# Lunch Decider

A mobile-first web app that settles "where shall we eat?" for a lunch group around NTU@one-north, Singapore. Set a few filters, spin the wheel, and go.

## Features

- **Three wheels**: **Lunch** spins every cooked-food place; **Coffee** spins only cafes and bakeries; **I'm rich** spins only restaurants, ignores the budget filter, and switches the page to a gold-and-diamond theme.
- **Filters** (set by one person for the group):
  - Halal options: halal-certified places, food courts with certified stalls, and all hawker centres
  - Vegetarian options (only places recorded as having vegetarian food; unchecked places are left out)
  - Budget-friendly (hawker and food-court prices)
  - Distance: walk ≤ 10 min, ride ≤ 20 min, or anywhere
- **NEA cleaning closures**: hawker centres closed for NEA cleaning are left off the wheel on those days, using the official schedule from data.gov.sg. The result card shows a hawker centre's next cleaning date if there is one. The wheel waits until the schedule has loaded, and the page warns if the schedule hasn't been refreshed in 14 days.
- **Closed days**: places known to be closed on today's weekday are left off, and the page says how many. If nobody has checked a place's opening days, it stays in and the result card says so.
- **Wheel or scratch card**: pick by spinning the wheel or scratching a card (silver, or gold in I'm rich mode). Both pick fairly from the same filtered list; the card's place is chosen when it's dealt and revealed by scratching about half the panel or pressing Reveal. Changing a filter, mode or closure data deals a fresh card. The phone remembers the last choice.
- **Tap the wheel to spin**: the wheel itself is the button ("Tap to spin" in the middle), so nobody has to scroll to find one. Once it stops, the pick shows in the middle of the wheel with a "Spin again?" button below. A confetti burst marks every pick, from the wheel or the scratch card.
- **Price calculator** (calculator button in the header): type a menu price to see the 10% service charge, 9% GST (charged on price plus service charge, as in IRAS's worked example) and the total. Unticking service charge also unticks GST, because places without service charge must already include any GST in their menu prices; either box can still be changed by hand. Accepts a comma as the decimal point (`18,90`) for phones set to such locales.
- **Result card** with cuisine, price band, dietary tags, address, walking time, opening notes and a Google Maps link.
- **Accessibility**: results are announced to screen readers; the wheel's places can be listed in full below the wheel (wedge labels are hidden above 24 places, where they'd overlap); dialogs use the native `<dialog>` for proper keyboard focus; filter hints are read with their switches; dates read as "8 Dec 2026"; 44px touch targets; light and dark themes; reduced motion respected (no confetti, no pulsing).
- **Access tags**: "Register at entrance" for places that need visitor registration, "Check public access" where public walk-in isn't confirmed.
- **No accounts and nothing saved.** The only stored data is the public NEA schedule.

## Tech stack

| Layer | Tool |
| --- | --- |
| Front end | React 18, TypeScript, Vite 7 |
| Styling and icons | Tailwind CSS 3, lucide-react |
| Back end | Supabase (Postgres + one Deno edge function) |
| Data source | `data.gov.sg` dataset "Dates of Hawker Centres Closure" |

## Getting started

Requirements: Node.js 20 or later, and npm.

```bash
npm install
```

Create a `.env` file in the project root (it is git-ignored):

```bash
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

A project still on the old keys can set `VITE_SUPABASE_ANON_KEY` instead. The app still runs without these values. The closure lookup fails and the app shows a notice that the cleaning schedule is unavailable.

```bash
npm run dev
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check of `src/` |
| `npm run lint` | ESLint over the project |
| `npm test` | Unit tests (Vitest) for filters, closure matching and the sync merge step |

GitHub runs the tests, type check, lint and build on every pull request and on `main` (`.github/workflows/checks.yml`). A red cross on a pull request means one of them failed, so fix it before merging.

## Project structure

```
src/
  App.tsx                 Page layout, mode toggle, About dialog, theme toggle
  components/
    Wheel.tsx             SVG spinning wheel and spin logic
    CriteriaSheet.tsx     Filter switches and distance selector
    ResultCard.tsx        The picked place, with tags and next NEA cleaning date
    BillCalculator.tsx    Service charge and GST price calculator
    ScratchCard.tsx       Scratch card alternative to the wheel (canvas coating, Reveal button)
    PlacesList.tsx        Collapsible list of the places in play
  lib/
    seedPlaces.ts         Parses the place list CSV at build time
    filters.ts            Filter rules (halal, vegetarian, budget, distance)
    neaClosures.ts        Loads closures from Supabase and matches them to places
    openDays.ts           Reads opening days and leaves out places closed today
    bill.ts               Price calculator maths (whole cents)
    pick.ts               Shared fair random pick; remembers wheel or card on the phone
    *.test.ts             Unit tests
    lunch-decider-seed-places_vI_20261230.csv   The researched place list
supabase/
  functions/nea-sync/     Edge function that refreshes the closure table (schedule.ts, merge.ts and keys.ts hold the testable parts)
  migrations/             Database schema and permission changes
public/
  favicon.svg, icons/     Browser and home-screen icons
  manifest.webmanifest    App manifest (name, colours, icons) for "Add to Home Screen"
.bolt/                    Bolt's project notes and instructions; keep memory.md in step with the app
```

All imports inside `src/` use the `@/` alias (`@/lib/filters`), as Bolt's project instructions ask.

## Place data

All places come from `src/lib/lunch-decider-seed-places_vI_20261230.csv` (108 places). The CSV is bundled at build time with Vite's `?raw` import, so every row loads exactly as researched.

Columns: `id, name, zone, kind, address, cuisine, price_band, access, vegetarian, halal_note, halal, walk_min, mrt_min, bus_min, drive_min, open_days, status_note, nea_serial_no, source_url, review_url`.

| Column | Allowed values |
| --- | --- |
| `kind` | `hawker_centre`, `food_court`, `restaurant`, `cafe`, `mall`, `canteen` |
| `price_band` | `1` (budget), `2`, `3` |
| `access` | `public`, `visitor_registration`, `unknown` |
| `vegetarian` | `vegetarian_only`, `has_vegetarian`, `unknown`, `none` |
| `halal` | `certified`, `some_stalls_certified`, `some_stalls_unverified`, `no`, `unknown` |
| `open_days` | `Daily`, or a range such as `Mon-Sat`. Ranges can run past the weekend, so closed on Tuesdays is `Wed-Mon`. Blank means nobody has checked |
| `nea_serial_no` | NEA's `serial_no` from the data.gov.sg closure dataset. Required for every `hawker_centre` row (a unit test checks this); blank for other kinds |
| `review_url` | An `https://` link to a food blog's review, shown on the result card as "Read the review on ...". Blank if there is none |

Places found through food blogs are added only after a person approves them. Store facts and the link, in your own words: never the blog's text, photos or ratings.

The **Vegetarian options** filter includes only `vegetarian_only` and `has_vegetarian`. To add a place to it, confirm the place has vegetarian food and change `unknown` in the next CSV version.

The **Halal options** filter includes `certified`, `some_stalls_certified`, and every `hawker_centre` whatever its `halal` value, because all hawker centres have halal options. `halal_note` is kept as the free-text research note; the app reads only `halal`.

To update the list, add a new file that follows the versioning pattern (next letter and the date, e.g. `..._vJ_YYYYMMDD.csv`) and change the import in `src/lib/seedPlaces.ts`.

## NEA cleaning closures

1. The `nea-sync` edge function downloads the data.gov.sg CSV, turns each quarterly cleaning window and "other works" window into a row, upserts the rows into `public.nea_closures`, and deletes rows that are no longer published. If the file has missing columns, mostly unreadable dates, or under half the centres already stored, the sync stops with an error and keeps the old schedule. After 14 days without a good sync, the page warns people.
2. The browser reads `nea_closures` through the Supabase REST API using the publishable key (or the old anon key), which has read-only access.
3. On the client, hawker centres are matched to NEA entries by `nea_serial_no`, never by name, so neighbouring blocks such as Redhill Lane Blk 79 and Blk 85 can't be confused.
4. If a centre's quarterly cleaning and "other works" closure start on the same day, the sync merges them into one row so the upsert doesn't fail.

The function only runs for a caller that presents a secret key:

```bash
curl -X POST "https://<your-project-ref>.supabase.co/functions/v1/nea-sync" \
  -H "apikey: <secret-key>"
```

Deploy it with the Supabase CLI:

```bash
supabase functions deploy nea-sync
```

### Scheduling

Migration `20261202090000_schedule_nea_sync.sql` schedules `nea-sync` daily at 02:17 Singapore time using pg_cron and pg_net, and `20261230090000_nea_sync_new_secret_key.sql` lets it use a new secret key. The job reads the project URL and key from Supabase Vault. Create these once in the SQL editor:

```sql
select vault.create_secret('https://<your-project-ref>.supabase.co', 'project_url');
select vault.create_secret('<secret-key>', 'nea_sync_secret_key');
```

If you already set up a dashboard job for `nea-sync`, delete it so the sync doesn't run twice.

### Moving from the old Supabase keys

Supabase is [deprecating the `anon` and `service_role` keys in early 2027](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys). The app, the sync function and the daily job accept both kinds, so nothing breaks while you switch. Do the steps in this order:

1. In the Supabase dashboard, open **Settings > API Keys** and create a publishable key and a secret key if there are none.
2. Where the app is built, set `VITE_SUPABASE_PUBLISHABLE_KEY` to the publishable key and publish the app again.
3. Deploy the function: `supabase functions deploy nea-sync`.
4. In the SQL editor, run `20261230090000_nea_sync_new_secret_key.sql`, then `select vault.create_secret('<secret-key>', 'nea_sync_secret_key');`.
5. Call the function with the `curl` command above. A reply with `"ok":true` means the secret key works. The next morning, `select max(synced_at) from public.nea_closures;` should show a time just after 02:17 Singapore time.
6. Check that the live app shows no "Cleaning-schedule unavailable" notice, then deactivate the old keys in **Settings > API Keys**. You can turn them back on if something was missed.

Never put the secret key in a `VITE_` variable, because those are visible to anyone who opens the app.

## Database

The migrations create `nea_closures` with row-level security and a public read-only policy. They also revoke browser access to tables and functions left over from an earlier groups-based design.

Those legacy objects are not created by any migration in this repository. Each statement that touches them first checks the object exists, so the migrations apply cleanly to a fresh database as well as to the existing project. `20261202090000_schedule_nea_sync.sql` and `20261230090000_nea_sync_new_secret_key.sql` need Supabase's `pg_cron`, `pg_net` and Vault.

## Known limitations

- Halal status of restaurants, cafes and canteens is from desk research. Check before you go.
- If NEA adds or renumbers a hawker centre, `nea_serial_no` in the CSV must be updated by hand.
- Closed days work by weekday only: public holidays and opening times within a day aren't covered.
- Opening hours and details change. Check before you go.

## Privacy

No sign-in, no accounts, no analytics. The browser stores only two settings: the light or dark theme (only once someone taps the theme button; until then the app follows the phone's own setting) and whether to pick by wheel or scratch card.
