# Garage Tracker

A private web app for one auto mechanic (the developer's dad) to track clients,
their cars, and the jobs ("tickets") done on each. Used on a phone in the garage
and a computer at a desk.

Read before building: `docs/PRD.md` (requirements) and `plan.md` (phased checklist, in order).

## Stack
- TypeScript, React 19, Vite, Tailwind CSS v4
- Supabase (Postgres + email/password auth), accessed from the browser with the
  public anon key. Hosting target: Cloudflare Pages (not set up yet).
- No state library, no UI library. Routing uses `react-router-dom`.
  Vitest is the only extra dev dependency (unit tests). Ask before adding any other dependency.

## Commands
- `npm install`, `npm run dev`, `npm run build` (runs `tsc --noEmit` then Vite build)
- `.env` is needed to run: copy `.env.example` and fill in the Supabase URL and public key.
- `npm test` runs the Vitest unit tests (`src/lib/*.test.ts`: CSV, paging, backup reminder).
  Run `npm run build` and `npm test` before every commit.

## Layout (what exists now)
- `schema.sql`: full database schema, grants and RLS policies. Run in the Supabase SQL Editor.
- `src/lib/supabase.ts` client. `src/lib/types.ts` row types (must match `schema.sql`), plus the
  derived `ClientWithCars` (a client with its cars).
- `src/auth/AuthProvider.tsx` session context.
- `src/main.tsx` shows a setup message if the `.env` values are missing.
- `src/App.tsx` login gate: shows `Login` when signed out; when signed in, renders the routes
  (`react-router-dom`) inside `src/components/Layout.tsx`: a header with a round Back button and the page's name
  (a route-to-name list in Layout), except on Home, which shows the app name and a ⋮ menu (Settings, Sign out) itself.
- `src/lib/format.ts`: `clientName()`, `carLabel()`, `cleanText()` (trim, empty becomes null),
  `todayLocal()` (YYYY-MM-DD in local time, never UTC), `thisWeekLocal()` (Monday to Sunday), `formatDate()`,
  `errorText()` (message from anything thrown), `formatPhone()` (display only: (XXX) XXX-XXXX).
- `src/lib/nav.ts`: `useGoBack(fallback)`: back one page if reached in the app, else replace with `fallback`.
  Used for Cancel, after saving an edit and after a delete, so history never holds a page twice.
- `src/components/LoadError.tsx`: failed-load message with a Try again button, used on every screen.
- `src/components/Icons.tsx` (inline stroke SVG icons, no library), `src/components/SearchBox.tsx` (client search),
  `BottomAction.tsx` (a page's main add button, fixed to the bottom).
- `src/components/ActionsMenu.tsx`: the ⋮ menu (Edit, Delete; a blocked item is greyed with the reason), placed in the
  header through `HeaderActions.tsx` (a slot Layout provides). `ConfirmSheet.tsx`: the delete question, sliding up from
  the bottom. Never use `window.confirm`: browsers can block it silently, and then nothing happens.
- `src/lib/money.ts`: `formatMoney()` (CAD), `parseMoney()` (`number | null | 'invalid'`; rejects negatives,
  more than 2 decimals and values over `numeric(10,2)`), `moneyInput()`.
- `src/components/StatusBadge.tsx`: ticket status as colour plus text.
- `src/lib/ui.ts`: shared Tailwind class names (`ui.input`, `ui.btnPrimary`, `ui.card`, `ui.listRow`, `ui.errorBox`, ...)
  and `statusBadge` colours. Look: mostly white, grey-filled fields with labels, black pill buttons, rounded corners.
  In Tailwind v4 two classes for the same property don't override by order: never append one that clashes
  with a shared class (e.g. `text-lg` onto `ui.input`); add a new shared class instead.
- `src/lib/search.ts`: `searchClients(clients, query)`. Every word must match name, phone (also by digits),
  or a car's VIN, make or model. Pure function, filters in the browser.
- `public/_redirects`: SPA fallback for Cloudflare Pages, so deep links load.
- Backup export: `src/lib/csv.ts` (`toCsv`, `csvFile` with a UTF-8 byte-order mark; no formula guard, so a restore
  is lossless), `src/lib/fetchAll.ts` (`fetchAllPages`: pages of 1000 ordered by id, fails if the rows don't match
  the exact count), `src/lib/backup.ts` (`BACKUP_TABLES` column lists copied from `schema.sql`: update them when the
  schema changes; `buildBackup` loads everything before `downloadFiles` saves anything), `src/lib/lastExport.ts`
  (last export date and the 7-day Ignore on the Home warning, both in localStorage, so per device and browser).
- `docs/test-data.sql`: made-up seed data (about 3,900 rows) with a cleanup block. The restore steps are in `README.md`.

Routes and pages (`src/pages/`):

| Route | Page |
| --- | --- |
| `/` | `Home.tsx`: ⋮ menu (Settings, Sign out), backup warning (no export on this device for 7 days; Back up now, Ignore for 7 days), search, round `+` (new client), Jobs today and Jobs this week counts, client list, `New job` fixed at the bottom |
| `/clients/new`, `/clients/:id/edit` | `ClientForm.tsx` (`?next=ticket`: after create, go on to pick a car) |
| `/clients/:id` | `ClientDetail.tsx`: phone row with a round call button (`tel:`), ⋮ menu (edit, delete: blocked while it has cars), cars with last job date (ignoring future dates), `New car` fixed at the bottom |
| `/clients/:clientId/cars/new`, `/cars/:id/edit` | `CarForm.tsx` (a car's client never changes; `?next=ticket`: after create, open the ticket form) |
| `/cars/:id` | `CarDetail.tsx`: Owner and VIN rows (plain text), ⋮ menu (edit, delete: blocked while it has jobs), job history timeline newest first with status filter, `New job for this car` fixed at the bottom |
| `/tickets/new` | `NewTicket.tsx`: pick a client, then (`?client=<id>`) one of their cars; `New client` / `New car` fixed at the bottom |
| `/cars/:carId/tickets/new`, `/tickets/:id/edit` | `TicketForm.tsx`: job, status, total, date, parts (removing a saved part asks inside its row, not a browser pop-up), notes; Save and Cancel fixed at the bottom. After creating from the new-job flow the car page is put behind the new job, so Back goes to the car |
| `/tickets/:id` | `TicketDetail.tsx`: car and client as plain text; status, date and total as rows. The status (a dropdown, `StatusSelect.tsx`) and the date (grey field) save in place, one save at a time; the date only once it is a whole date; a failed save puts the last saved value back; parts, notes, ⋮ menu (edit, confirmed delete) |
| `/settings` | `Settings.tsx`: last backup date and row counts on this device, Export backup (one CSV per table, nothing downloads if any table fails) |
| `*` | Inline "Page not found" in `App.tsx` |

`src/pages/Login.tsx` is shown outside the router when signed out.

Saving a ticket (`TicketForm.tsx`, `save()`): part ids are made in the browser, so a retried save upserts
instead of duplicating. Create inserts the ticket, then all parts in one statement; if the parts fail, the
ticket is deleted again, and if that delete fails the next Save updates that ticket. Edit updates the ticket,
upserts new and changed parts, then deletes removed parts, so a failure never loses an existing part.
The UI says "job" for a ticket.

## Data model (see schema.sql)
clients -> cars -> tickets -> parts. Ticket has `status`
(`quote` | `scheduled` | `in_progress` | `complete`, default `complete`),
`total_charged` (typed by the user, never calculated), `job_date` (default today, local time).
Part has `name`, `cost` (what the mechanic paid), `supplier_name`.
The `archived` columns on clients and cars exist in the schema but are unused (archiving was dropped).
The app never sends them.
Every table has `user_id uuid default auth.uid()` and an RLS policy `user_id = auth.uid()`.
The app never sends `user_id`; the database fills it in.

## UI and design
- Phone first. Plain, fast and high contrast beats decorative. Tap targets at least 44px.
- Few required fields, quick entry, clear errors, loading and empty states on every screen.
- Tailwind only. Shared class names live in `src/lib/ui.ts` (created in Phase 0). No component
  library, no custom fonts, no heavy animation.
- The developer has the `frontend-design` plugin installed (user-level, not in this repo). It leans
  toward bold, distinctive styling. For this app, keep the result utilitarian: a garage tool,
  not a marketing page.

## Rules that must not be broken
- Never commit `.env` or any key. Only the public anon key is used in the app.
  The service role / secret key must never appear in code, docs or chat.
- Never commit `.claude/settings.local.json` (local-only permissions).
- Never use real client data in development. Use made-up records.
- Keep RLS on for every table. A schema change needs matching RLS policy and
  `grant ... to authenticated` lines. Logged-out visitors must get nothing.
- Deleting a client, car, ticket or part needs a confirmation naming it (`ConfirmSheet`, or in the part's row; never `window.confirm`). The database blocks deleting
  a client that has cars, or a car that has tickets; show that as a clear message.
- Public sign-up stays disabled in Supabase. There is one user.
- If a save fails, show the error and keep what the user typed.
- Keep dependencies few. Prefer plain React state and Supabase queries over libraries.
- When `schema.sql` changes, update `src/lib/types.ts` and `docs/PRD.md` too.

## How to work
- Start each phase in plan mode: read the docs, propose an approach, wait for approval.
- One small piece at a time, one commit per working step, with a clear message.
- Run `npm run build` and `npm test` and fix errors before saying anything is done.
- Anything not run by hand on a phone-sized screen is untested. Say so.
- Update the Status and Next steps below when a phase finishes.

## Status
Done and checked by hand: Supabase project, schema (tables, grants, RLS), login, session
handling. Phase 0 (Dec 2026): routing, client and car screens (list, search, create, edit,
confirmed delete), checked by hand including on a phone-sized screen and the logged-out security test.
Archiving was dropped in favour of confirmed delete.
Phase 1 (Dec 2026): tickets with parts, job history, new-job flow, checked by hand including on a phone-sized
screen, the save failure paths and the logged-out security test on tickets and parts.
Phase 2 (Dec 2026): polish and design pass (error handling everywhere, Back navigation, white look, ⋮ menu,
slide-up delete question, status and date changed in place on the job page), checked by hand on a computer
and a phone. PR #4.
Phase 3 (Dec 2026): CSV backup export from Settings (⋮ on Home), Home backup warning with Ignore, restore
procedure in README, unit tests; checked by hand, and a full restore into a throwaway Supabase project worked
(Table Editor CSV import).
Not built: PWA, deploy.

## Next steps
Follow `plan.md` in order. Current phase: **Phase 4** (installable on a phone).
1. Phase 0: clients and cars. Done.
2. Phase 1: tickets with parts, and the car's job history. Done.
3. Phase 2: polish. Done.
4. Phase 3: CSV backup export and a tested restore. Done.
5. Phase 4: installable on a phone (PWA).
6. Phase 5: deploy to Cloudflare Pages (set the two `VITE_` variables there; confirm its terms allow this use).
7. Phase 6: launch with Dad.

## Out of scope for version 1
Offline use, photos, invoices/PDFs/accounting, reminders, multiple users, income reports
(wanted later), upcoming-jobs view, paid/unpaid tick box, mileage, plate number, labour hours.
