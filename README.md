# Garage Tracker

A private web app for tracking clients, their cars and the jobs done on them.
Built with React, Vite, TypeScript, Tailwind and Supabase.

## Run it locally

1. Install Node.js 20.19 or newer.
2. `npm install`
3. Copy `.env.example` to `.env` and fill in the Supabase Project URL and the
   **public** (anon/publishable) key. Never use the service role or secret key.
4. `npm run dev`, then open the address it prints.
5. Sign in with the user you created in Supabase (Authentication > Users).

## Database

Run `schema.sql` once in the Supabase SQL Editor. It creates the tables, the
permissions and the Row Level Security rules. Public sign-ups must stay disabled.

## Accounts

- Code: GitHub (private repo)
- Database and login: Supabase
- Hosting: Cloudflare Pages (to be set up)

## Backups

The free Supabase plan has no automatic backups. Export the data regularly
(an export feature is planned) and keep dated copies in two places.
