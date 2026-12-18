# Garage Tracker

A private web app for one auto mechanic (the developer's dad) to track clients,
their cars, and the jobs ("tickets") done on each. Used on a phone in the garage
and a computer at a desk.

Read before building: `docs/PRD.md` (requirements) and `plan.md` (phased checklist, in order).

## Stack
- TypeScript, React 19, Vite, Tailwind CSS v4
- Supabase (Postgres + email/password auth), accessed from the browser with the
  public anon key. Hosting target: Cloudflare Pages (not set up yet).
- No state library, no UI library. Routing uses `react-router-dom`, which is added in
  Phase 0 of `plan.md` (not installed yet). Ask before adding any other dependency.

## Commands
- `npm install`, `npm run dev`, `npm run build` (runs `tsc --noEmit` then Vite build)
- `.env` is needed to run: copy `.env.example` and fill in the Supabase URL and public key.
- No test suite yet. Run `npm run build` to type-check before every commit.

## Layout (what exists now)
- `schema.sql`: full database schema, grants and RLS policies. Run in the Supabase SQL Editor.
- `src/lib/supabase.ts` client. `src/lib/types.ts` row types (must match `schema.sql`).
- `src/auth/AuthProvider.tsx` session context.
- `src/App.tsx` login gate: shows `Login` when signed out, `Home` when signed in.
- `src/pages/Login.tsx`, `src/pages/Home.tsx` (Home is only a temporary database connection check).
- `src/main.tsx` shows a setup message if the `.env` values are missing.

Planned in Phase 0 (do not assume these exist yet): `src/components/Layout.tsx`,
`src/lib/format.ts`, `src/lib/ui.ts`, `src/lib/search.ts`, client and car pages,
`public/_redirects` (SPA fallback for Cloudflare Pages).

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
- Deleting a client, car, ticket or part needs a confirmation naming it. The database blocks deleting
  a client that has cars, or a car that has tickets; show that as a clear message.
- Public sign-up stays disabled in Supabase. There is one user.
- If a save fails, show the error and keep what the user typed.
- Keep dependencies few. Prefer plain React state and Supabase queries over libraries.
- When `schema.sql` changes, update `src/lib/types.ts` and `docs/PRD.md` too.

## How to work
- Start each phase in plan mode: read the docs, propose an approach, wait for approval.
- One small piece at a time, one commit per working step, with a clear message.
- Run `npm run build` and fix errors before saying anything is done.
- Anything not run by hand on a phone-sized screen is untested. Say so.
- Update the Status and Next steps below when a phase finishes.

## Status
Done and checked by hand: Supabase project, schema (tables, grants, RLS), login, session
handling, home page with a temporary database check.
Not built: client and car screens (removed, rebuilt in Phase 0), tickets, export, PWA, deploy.
Phase 0 has not started.

## Next steps
Follow `plan.md` in order. Current phase: **Phase 0** (verify the skeleton, then build clients and cars).
1. Phase 0: clients and cars.
2. Phase 1: tickets with parts, and the car's job history.
3. Phase 2: polish.
4. Phase 3: CSV backup export and a tested restore (required before real data).
5. Phase 4: installable on a phone (PWA).
6. Phase 5: deploy to Cloudflare Pages (set the two `VITE_` variables there; confirm its terms allow this use).
7. Phase 6: launch with Dad.

## Out of scope for version 1
Offline use, photos, invoices/PDFs/accounting, reminders, multiple users, income reports
(wanted later), upcoming-jobs view, paid/unpaid tick box, mileage, plate number, labour hours.
