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

## Back up

The free Supabase plan has no automatic backups. Back up every week:

1. Open the app on the computer, tap ⋮ (top right of Home) > Settings > **Export backup**.
2. Four files download: `garage-YYYY-MM-DD-clients.csv`, `-cars.csv`, `-tickets.csv`, `-parts.csv`.
   Settings then shows the date and the number of rows in each file.
3. Keep the dated files in two places (the computer and a USB stick or cloud drive). Keep old ones.

Notes:
- The export loads every table in full before anything downloads. If any part fails, it shows the
  reason and downloads nothing; press Export backup again.
- The files hold the data exactly as stored, including ids, `user_id` and `created_at`. They start with
  a UTF-8 byte-order mark so Excel and Numbers show Chinese names correctly.
- There is no spreadsheet "formula guard", so a restore gets back exactly what was saved. A note that
  starts with `=` may show as a formula in Excel. Open the files only to look; **never save over a backup
  file** from Excel or Numbers (they change dates, phone numbers and long numbers).
- The last backup date is remembered per device and browser. The Home page warns after 7 days without a
  backup on that device, even if one was made somewhere else. **Ignore** on the warning hides it on
  that device for 7 days (useful on a phone when backups are made on the computer).
- Phones may save only some of the four files. Back up on the computer.

## Restore

Restores a backup into an empty Supabase project. Test it in a throwaway project first, never in the
live one. Made-up data for testing: `docs/test-data.sql` (it has its own cleanup block).
Tested Dec 2026: a full restore into a throwaway Supabase project worked with Method A (Table Editor
import), and the counts matched. Also rehearsed locally with Postgres 16 and `\copy` (Method B): the restored
rows matched the originals field for field.

1. **New project.** Create a Supabase project. SQL Editor > New query: paste `schema.sql` > Run.
2. **The user.** Authentication > Users > Add user (for a test, a made-up email). Keep sign-ups disabled.
   The project must have exactly one user: every restored row is given to that user.
3. **Staging tables.** SQL Editor, run this. Every column is text, so nothing is guessed while importing:

   ```sql
   create table restore_clients (id text, user_id text, first_name text, last_name text, phone text, archived text, created_at text);
   create table restore_cars (id text, user_id text, client_id text, year text, make text, model text, vin text, archived text, created_at text);
   create table restore_tickets (id text, user_id text, car_id text, job_name text, status text, total_charged text, notes text, job_date text, created_at text);
   create table restore_parts (id text, user_id text, ticket_id text, name text, cost text, supplier_name text, created_at text);
   -- RLS on with no policies: the app's API can't read these, only the dashboard can.
   alter table restore_clients enable row level security;
   alter table restore_cars enable row level security;
   alter table restore_tickets enable row level security;
   alter table restore_parts enable row level security;
   ```

4. **Load the files**, one per staging table (`clients.csv` into `restore_clients`, and so on).
   - Method A, in the dashboard: Table Editor > `restore_clients` > Insert > Import data from CSV.
     Check the preview: the first column must be called `id` and multi-line notes must stay in one row.
   - Method B, if A gets the columns or line breaks wrong: `psql` on your computer, with the connection
     string from the dashboard's Connect button (type the database password yourself; never paste it
     into a chat or a file in this repo):

     ```
     \copy restore_clients from 'garage-2026-12-19-clients.csv' with (format csv, header true)
     \copy restore_cars from 'garage-2026-12-19-cars.csv' with (format csv, header true)
     \copy restore_tickets from 'garage-2026-12-19-tickets.csv' with (format csv, header true)
     \copy restore_parts from 'garage-2026-12-19-parts.csv' with (format csv, header true)
     ```

5. **Copy into the real tables**, in this order: clients, cars, tickets, parts. Parents go in first so
   every foreign key (a car's `client_id`, a job's `car_id`, a part's `ticket_id`) finds its row; the
   original ids are kept, so the links stay intact. The `user_id` in the files is the old account's id,
   which doesn't exist in the new project, so it is ignored and replaced by the new user's id (Row Level
   Security shows each row only to its owner). Empty cells become null; text is cast to numbers, dates,
   booleans and timestamps. It is one transaction: if any line fails, nothing is kept.

   ```sql
   begin;

   insert into clients (id, user_id, first_name, last_name, phone, archived, created_at)
   select id::uuid, (select id from auth.users), first_name, last_name,
          nullif(phone, ''), archived::boolean, created_at::timestamptz
   from restore_clients;

   insert into cars (id, user_id, client_id, year, make, model, vin, archived, created_at)
   select id::uuid, (select id from auth.users), client_id::uuid, nullif(year, '')::int, make, model,
          nullif(vin, ''), archived::boolean, created_at::timestamptz
   from restore_cars;

   insert into tickets (id, user_id, car_id, job_name, status, total_charged, notes, job_date, created_at)
   select id::uuid, (select id from auth.users), car_id::uuid, job_name, status,
          nullif(total_charged, '')::numeric, nullif(notes, ''), job_date::date, created_at::timestamptz
   from restore_tickets;

   insert into parts (id, user_id, ticket_id, name, cost, supplier_name, created_at)
   select id::uuid, (select id from auth.users), ticket_id::uuid, name,
          nullif(cost, '')::numeric, nullif(supplier_name, ''), created_at::timestamptz
   from restore_parts;

   commit;
   ```

6. **Check.** Each `in_csv` must equal `restored`, and both must equal the counts Settings showed for
   that backup. The sums must match too:

   ```sql
   select 'clients' as table_name, (select count(*) from restore_clients) as in_csv, (select count(*) from clients) as restored
   union all select 'cars', (select count(*) from restore_cars), (select count(*) from cars)
   union all select 'tickets', (select count(*) from restore_tickets), (select count(*) from tickets)
   union all select 'parts', (select count(*) from restore_parts), (select count(*) from parts)
   union all select 'sum of totals', (select sum(nullif(total_charged, '')::numeric) from restore_tickets), (select sum(total_charged) from tickets)
   union all select 'sum of part costs', (select sum(nullif(cost, '')::numeric) from restore_parts), (select sum(cost) from parts);
   ```

   Spot-check a Chinese name and a note with line breaks in the Table Editor.
7. **Use it.** Point a local `.env` at the new project (its URL and public key), sign in as that user,
   and open a few clients, cars and jobs.
8. **Tidy up:** `drop table restore_clients, restore_cars, restore_tickets, restore_parts;`

If the database schema changes, update the column lists in `src/lib/backup.ts` and in the steps above.
