# Garage Tracker

A private web app for one auto mechanic (the developer's dad) to track clients,
their cars, and the jobs ("tickets") done on each. Used on a phone in the garage
and a computer at a desk. Full requirements: `docs/PRD.md`. Read it before building.

## Stack
- TypeScript, React 19, Vite, Tailwind CSS v4
- Supabase (Postgres + email/password auth), accessed from the browser with the
  public anon key. Hosting target: Cloudflare Pages (not set up yet).
- No state library, no UI library. `react-router-dom` for routes.

## Commands
- `npm install`, `npm run dev`, `npm run build` (runs `tsc --noEmit` then Vite build)
- No test suite yet. Run `npm run build` to type-check before committing.

## Layout
- `schema.sql`: the full database schema, grants and RLS policies. Run in the Supabase SQL Editor.
- `src/lib/supabase.ts` client, `src/lib/types.ts` row types (must match `schema.sql`),
  `src/lib/format.ts` helpers, `src/lib/ui.ts` shared Tailwind classes.
- `src/auth/AuthProvider.tsx` session context. `src/App.tsx` routes (login gate).
- `src/pages/` one file per screen. `src/components/` shared pieces.
- `public/_redirects` is the SPA fallback for Cloudflare Pages.

## Data model (see schema.sql)
clients -> cars -> tickets -> parts. Ticket has `status`
(`quote` | `scheduled` | `in_progress` | `complete`, default `complete`),
`total_charged` (typed by the user, never calculated), `job_date` (default today).
Part has `name`, `cost` (what the mechanic paid), `supplier_name`.
Every table has `user_id uuid default auth.uid()` and an RLS policy `user_id = auth.uid()`.

## Rules that must not be broken
- Never commit `.env` or any key. Only the public anon key is used in the app.
  The service role / secret key must never appear in code, docs or chat.
- Never use real client data in development. Use made-up records.
- Keep RLS on for every table. A schema change needs matching RLS policy and
  `grant ... to authenticated` lines. Logged-out visitors must get nothing.
- Archive, don't delete, clients and cars. Deleting a ticket or part needs a confirmation.
- Public sign-up stays disabled in Supabase. There is one user.
- If a save fails, show the error and keep what the user typed.
- Phone-first UI: big tap targets, few required fields, fast entry.
- Keep dependencies few. Prefer plain React state and Supabase queries over libraries.
- When `schema.sql` changes, update `src/lib/types.ts` and `docs/PRD.md` too.

## Status
Done: Supabase project and schema, login, client list with search, client form,
client page, car form, car page (placeholder for history).
The client/car screens were written without being run: expect to fix type or runtime errors first.

## Next steps (in order)
1. Run `npm run build` and fix errors, then test clients and cars by hand.
2. Ticket form with parts (new ticket flow from PRD: pick client, pick car, job name,
   status, total charged, parts, notes). Show tickets on the car page, newest first, filter by status.
3. CSV export of all tables, with the last export date shown. Test a restore.
4. Make it installable (PWA manifest and icons).
5. Deploy to Cloudflare Pages (set the two `VITE_` env vars there). Confirm Cloudflare's terms allow this use.

## Out of scope for version 1
Offline use, photos, invoices/PDFs/accounting, reminders, multiple users, income reports
(wanted later), upcoming-jobs view, paid/unpaid tick box, mileage, plate number, labour hours.
