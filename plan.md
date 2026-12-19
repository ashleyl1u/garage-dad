# Implementation plan

Companion to `CLAUDE.md` (rules, stack) and `docs/PRD.md` (requirements).
Work top to bottom. Tick boxes as you go. Commit after each working step.

## Working agreements
- Run `npm run build` before every commit. It must pass.
- Small commits with clear messages ("Add ticket form", not "changes").
- Ask before adding a dependency. Prefer none.
- Never touch `.env`. Never paste keys anywhere. Made-up data only.
- If `schema.sql` changes: update `src/lib/types.ts`, `docs/PRD.md`, and re-check RLS and grants.
- A step is done only when it builds, works by hand on a phone-sized screen, and shows errors instead of failing silently.

## Assumptions to confirm with the developer
- Money is shown in CAD (`Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })`). Confirmed (Dec 2026).
- `job_date` is a plain date. Default it to today in the LOCAL time zone
  (`new Date().toLocaleDateString('en-CA')`). Do not use `toISOString()`, which is UTC and gives
  tomorrow's date in the evening in Toronto.
- Supabase returns at most 1000 rows per query by default. Fine for now, but exports must paginate
  (see Phase 3) and Home should be revisited if clients approach ~500.

---

## Phase 0: Verify the skeleton, then build clients and cars
Current state: the login skeleton only (login, a home page with a temporary database check, row types,
`schema.sql`). The client and car screens were removed and are rebuilt here, with the same file names that
later phases refer to. Nothing in this phase has been run yet, so test as you go.

### 0a. Verify the skeleton
- [x] `npm install`, then `npm run build`. It must pass before any new code.
- [x] Fill in `.env` (copy `.env.example`; public key only). `npm run dev`, sign in with the test user.
- [x] Home shows "Database connected. Clients: 0". (That check has since been replaced by the client list.)
- [x] A wrong password shows an error. Sign out returns to the login page.
- [x] `git status`: `.env` must not appear. Check the untracked `.claude/` folder before committing it:
      share project skills if you want, but never commit local settings (e.g. `settings.local.json`).

### 0b. Plan first (plan mode)
- [x] Start in plan mode. Read `CLAUDE.md`, `docs/PRD.md` and this file. Propose the files, routes and
      search approach below, and wait for approval. Reject anything that adds a dependency other than
      `react-router-dom`, or changes `schema.sql`.

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `src/pages/Home.tsx` | Client list, one search box, `+ Client` button |
| `/clients/new`, `/clients/:id/edit` | `src/pages/ClientForm.tsx` | Create and edit a client |
| `/clients/:id` | `src/pages/ClientDetail.tsx` | Name, tap-to-call phone, edit, delete, the client's cars, `+ Car` |
| `/clients/:clientId/cars/new`, `/cars/:id/edit` | `src/pages/CarForm.tsx` | Create and edit a car |
| `/cars/:id` | `src/pages/CarDetail.tsx` | Car details, edit, delete, and a "Job history" placeholder for Phase 1 |

### 0c. Build (one commit per bullet group)
- [x] **Plumbing:** add `react-router-dom`; add `public/_redirects` containing `/* /index.html 200`
      (needed for deep links on Cloudflare Pages); add `src/components/Layout.tsx` (title linking home,
      sign-out button, page outlet); set up the routes in `src/App.tsx` behind the existing login gate;
      replace the temporary database check on Home.
- [x] **Shared helpers:**
  - `src/lib/format.ts`: `clientName()` and `carLabel()` (year make model, skipping empty parts).
  - `src/lib/ui.ts`: shared Tailwind class names for inputs, buttons and cards (tap targets at least 44px).
  - `src/lib/search.ts`: a pure function that filters clients by every typed word across first name,
    last name, phone (also digits only, so "416555" matches "(416) 555-1234"), and each car's VIN,
    make and model.
- [x] **Clients:** list with search, create/edit form, detail page, delete.
- [x] **Cars:** create/edit form, detail page, delete. A car belongs to exactly one client.

Rules for this phase:
- Never send `user_id`. The database fills it from the logged-in user.
- Trim all text. Store an empty phone or VIN as `null`. Uppercase the VIN. Year is 1900 to 2100 or empty.
- Deleting a client or car asks for confirmation naming it. The database refuses to delete a client with cars or a
  car with tickets (`on delete restrict`, error code `23503`): show a plain message saying what to delete first.
  Never send the unused `archived` column.
- Every Supabase call handles `error`, shows it, and keeps what the user typed (FR11).
- Every screen has loading and empty states.
- Home loads all clients with their cars in one query and filters in the browser. That is fine while
  clients stay under about 500 (the API returns at most 1000 rows per request).
- Follow the UI rules in `CLAUDE.md`: phone first, plain and fast. If the `frontend-design` plugin is
  installed, tell it the garage-tool constraints so it does not over-style.

### 0d. Verify (manual, made-up data only)
- [x] Add a client with and without a phone. Add a car with and without year and VIN. Edit both.
- [x] Delete a car, then its client. Try deleting a client that still has cars: it is blocked with a clear message.
      Cancel a delete confirmation: nothing changes.
- [x] Search by first name, last name, partial phone digits, VIN, make, model, and two words together.
- [x] A deep URL such as `/cars/<id>` loads after a browser reload.
- [x] Turn Wi-Fi off and press Save: the error shows and the typed values stay.
- [x] Check it at about 375px wide, and once on a real phone.
- [x] Security check: with one client in the table, run the logged-out `curl` against
      `/rest/v1/clients?select=*` using only the anon key. Expect a permission error or `[]`, never data.
- [x] `npm run build` passes.
- [x] Update `CLAUDE.md` (Layout, Status, Next steps) so it matches the code, then commit.

Done when: you can add, find, edit and delete a client and their cars on a phone-sized screen, all
of the checks above pass, and `CLAUDE.md` describes what actually exists.

---

## Phase 1: Tickets with parts (core of the app)
Goal: log a job in under a minute on a phone (PRD main flow).

Status (Dec 2026): done and checked by hand, except the optional "last job" on ClientDetail (deferred to Phase 2).
Differences from the text below: the UI says "job" for a ticket; edits upsert new and changed parts in one
statement (part ids are made in the browser) instead of separate insert and update calls.

### Routes to add
| Route | Screen |
| --- | --- |
| `/tickets/new` | Pick client, then pick car (search, or add new inline) |
| `/cars/:carId/tickets/new` | Ticket form for that car |
| `/tickets/:id` | Ticket detail (read view) |
| `/tickets/:id/edit` | Ticket form, editing |

### Tasks
- [x] Add `+ Ticket` button on Home (primary action, thumb-reachable) linking to `/tickets/new`.
- [x] `/tickets/new`: client search box (reuse `searchClients` from `src/lib/search.ts`),
      tap a client, then list their cars, tap one to continue. Include "+ New client"
      and "+ New car" shortcuts that return to this flow afterwards.
- [x] `src/lib/money.ts`: `formatMoney(n)`, and `parseMoney(s)` that returns `number | null`
      and rejects negatives and more than 2 decimals.
- [x] `src/components/StatusBadge.tsx` using `STATUS_LABELS`, with distinct colours AND text.
- [x] `src/pages/TicketForm.tsx` (create and edit):
  - Fields: job name (required), status (default `complete`), total charged (optional,
    `inputMode="decimal"`), job date (default today, local), notes (textarea), parts list.
  - Parts repeater: rows of name, cost, supplier name; "Add part" button; remove row button.
    Ignore completely empty rows on save. A row with a cost or supplier needs a name.
  - Supplier name: offer previously used suppliers via `<datalist>` (query distinct
    `supplier_name` from `parts`).
  - Disable Save while saving. Keep all typed values on any error (FR11).
- [x] Saving, create: insert ticket (`.select('id').single()`), then insert parts. If the parts
      insert fails, delete the just-created ticket and show the error so nothing is half saved.
- [x] Saving, edit: update ticket; insert new parts first, then update changed parts, then delete
      removed parts, so a failure never loses existing parts. Surface any error.
      (Alternative if this gets messy: a `security invoker` Postgres function that saves a ticket
      and its parts in one transaction. If you do that, put it in `schema.sql` and update the docs.)
- [x] `src/pages/TicketDetail.tsx`: job name, status badge, date, total charged, parts table
      (name, cost, supplier), notes, owner client and car links, Edit button, Delete button.
- [x] Delete ticket asks for confirmation naming the job (FR8), then returns to the car page.
      Parts delete with it (`on delete cascade` already in schema).
- [x] Update `src/pages/CarDetail.tsx`: replace the placeholder with the job history
      (FR6): tickets newest first (`job_date` desc, then `created_at` desc), each row showing job name,
      date, status badge, total charged and part count, linking to the ticket. Status filter chips
      (All, Quote, Scheduled, In progress, Complete). "+ Ticket" button for this car.
- [x] (Done in Phase 2) Update `src/pages/ClientDetail.tsx` only if useful: show a "last job" date per car.
- [x] Manual test: log a job with 0, 1 and 3 parts; edit it; change status; delete it; try empty and
      weird input (very long notes, cost "12.345", name with quotes).
- [x] Time a job entry on a phone-sized viewport. Target under a minute. Cut fields from the
      default view if it is slower.
- [x] Commit: one commit per working step instead (see CLAUDE.md).

---

## Phase 2: Polish the daily flow
Status (Dec 2026): done and checked by hand on a computer and a phone. PR #4.
Also done in this phase: a design pass (white look, header with Back and the page name, ⋮ menu for Edit and
Delete, slide-up delete question instead of `window.confirm`, bottom add buttons, Jobs today and this week on
Home), last job date per car, phone numbers shown as (XXX) XXX-XXXX, and changing a job's status and date
in place on the job page.

- [x] Loading and empty states on every screen. No blank pages.
- [x] Every Supabase call handles `error` and shows it.
- [x] Tap targets at least 44px. Test on a ~375px wide viewport.
- [x] `tel:` links work on phone. Notes support line breaks (`whitespace-pre-wrap`).
- [x] Home shows a short "Recent tickets" list below search (latest 5) if it keeps entry fast. Optional.
      Dropped: Home shows Jobs today and Jobs this week counts instead.
- [x] Back navigation works with the phone back button on every screen.
- [x] Commit: one commit per working step instead (see CLAUDE.md).

---

## Phase 3: Backup export (required before real data)
FR9. The free Supabase plan has no automatic backups.

Status (Dec 2026): done, checked by hand, and the restore tested in a throwaway Supabase project (Table Editor
CSV import, Method A in README). Differences from the text below: **no formula guard** (decided: it would change
data such as a phone "+1 416…" or a note "- oil changed", so the backup holds the data exactly and the README
says never to re-save a backup from a spreadsheet); Settings is opened from a ⋮ menu on Home, which replaced the
Sign out button; the Home warning has an Ignore button that hides it for 7 days on that device; Vitest added with
tests for `csv.ts`, `fetchAll.ts` and `lastExport.ts`; `docs/test-data.sql` holds made-up seed data.

- [x] `src/pages/Settings.tsx` at `/settings`, linked from the header.
- [x] `src/lib/csv.ts`: `toCsv(rows)` with correct quoting (commas, quotes, newlines). Neutralise
      spreadsheet formulas: if a text cell starts with `=`, `+`, `-` or `@`, prefix a single quote.
- [x] `fetchAll(table)` helper that pages with `.range(from, to)` in chunks of 1000 until empty,
      ordered by a stable column, so exports are never silently truncated.
- [x] "Export backup" button: download `clients.csv`, `cars.csv`, `tickets.csv`, `parts.csv`
      (dated names, e.g. `garage-2026-12-16-clients.csv`). Include all columns including ids.
- [x] Show the last export date. Store in `localStorage` (note: per device and browser). Show a
      warning banner on Home if there has been no export for 7+ days.
- [x] Write a short restore procedure into `README.md` and test it once in a throwaway Supabase
      project: create tables with `schema.sql`, import the CSVs in order (clients, cars, tickets, parts),
      and set `user_id` to the new user's id. Record the exact steps that worked.
- [x] Optional: unit tests for `csv.ts` and `money.ts` (needs Vitest; ask before adding). Done for `csv.ts`, paging and the reminder; `money.ts` not yet.
- [x] Commit: one commit per working step instead (see CLAUDE.md).

---

## Phase 4: Installable on a phone (FR12)
No offline support, so no service worker is needed.

- [ ] `public/manifest.webmanifest` (name, short_name, `display: standalone`, theme and background colours,
      icons 192 and 512 plus a maskable icon).
- [ ] Icons in `public/` and `<link rel="manifest">`, `apple-touch-icon` and
      `apple-mobile-web-app-capable` tags in `index.html`.
- [ ] Verify on a real iPhone (Safari, Share, Add to Home Screen) and Android (Chrome, Install).
- [ ] Commit: "Make installable".

---

## Phase 5: Deploy
- [ ] Skim Cloudflare's current terms for the free plan and confirm this use is allowed (open item in the PRD).
- [ ] Connect the private GitHub repo to Cloudflare Pages. Build command `npm run build`, output
      directory `dist`. Follow Cloudflare's current docs, since the dashboard changes.
- [ ] Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Cloudflare's environment settings.
- [ ] In Supabase, Authentication URL settings: set the Site URL to the deployed address, so
      emailed links (password reset) work.
- [ ] Open the deployed address on a phone. Deep links such as `/cars/<id>` must load (`public/_redirects` handles this).
- [ ] Repeat the logged-out security test against the production project.
- [ ] Confirm public sign-ups are still disabled.
- [ ] Commit: "Deploy notes in README".

---

## Phase 6: Launch with Dad
- [ ] Create Dad's real account with his email. Delete all made-up test data first (it belongs to the test user).
- [ ] Sit with him for his next three jobs. Watch, don't help. Note every hesitation.
- [ ] Set up the weekly backup habit with him: a recurring reminder, two storage locations, keep dated copies.
- [ ] Agree where Supabase warning emails go (the developer's inbox) so a paused project is noticed.
- [ ] Review after two weeks: are jobs being logged? What does he skip? Fix the form, not the user.
- [ ] Then consider (in this order): income by week or month, supplier lookup improvements,
      Supabase Pro for automatic backups.

---

## Open decisions
- **Two-factor authentication.** The PRD says Dad should use it, but the app has no MFA screens.
  Options: (a) build Supabase TOTP enrolment in Settings, (b) drop the requirement and rely on a strong
  unique password and a phone screen lock. The developer's own GitHub, Supabase and Cloudflare accounts should
  have 2FA either way.
- **Atomic ticket saves.** Client-side sequence with rollback (planned) versus a Postgres function.
- **Last-export date** lives in the browser only. Acceptable for version 1. A phone that never exports shows the
  warning; Ignore hides it for 7 days. Storing the date in the database (a schema change) is the fix if that annoys.

## Files this plan will add or change
New: `src/lib/money.ts`, `src/lib/csv.ts`, `src/components/StatusBadge.tsx`,
`src/pages/NewTicket.tsx`, `src/pages/TicketForm.tsx`, `src/pages/TicketDetail.tsx`,
`src/pages/Settings.tsx`, `public/manifest.webmanifest`, icons.
Changed: `src/App.tsx`, `src/pages/Home.tsx`, `src/pages/CarDetail.tsx`, `src/components/Layout.tsx` (created in Phase 0),
`index.html`, `README.md`, `CLAUDE.md` (update Status and Next steps as phases finish).
