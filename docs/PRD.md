# PRD: Garage Client and Job Tracker

Copy of the product requirements. If this and `CLAUDE.md` disagree, ask the developer.

## Overview
A private web app that lets one auto mechanic record his clients, their cars and the
work done on each, on his phone and his computer. He currently keeps all of this in his head.

Goal: log a job in under a minute, and pull up any car's history in a few seconds.
Success measure (to confirm with Dad): after one month of use, nearly every job is logged
and he looks up history before starting repeat work.

## Users
One daily user: Dad, a mechanic who stops using the app when he stops taking clients, so it
must stay useful for as long as he works.
- Where: phone in the garage to log jobs, computer at a desk to look things up.
- Habit: this replaces memory, not an existing system, so entry has to be faster than not bothering.
- Maintainer: the developer, who handles accounts, backups and fixes.
- Clients have no access.

## Scope
In scope (version 1):
- Add, edit and delete clients, cars and tickets
- Parts on each ticket, with cost and supplier
- Search by client name, phone or VIN
- A car's full job history, newest first
- One login, no public sign-up
- Export all data to CSV
- Works on phone and computer, installable to the home screen

Out of scope for now:
- Offline use
- Photos and file attachments
- Invoices, PDFs, taxes and accounting
- Service reminders and messaging clients
- Multiple users or client logins
- Income reports by week or month (wanted later)
- A view of upcoming scheduled jobs
- A paid or unpaid tick box

## Data model
Four linked tables: a client has cars, a car has tickets, and a ticket has parts. SQL is in `schema.sql`.

| Table | Fields | Notes |
| --- | --- | --- |
| Client | first name, last name, phone | Phone optional. |
| Car | year, make, model, VIN, client | One client can have many cars. VIN optional. |
| Ticket | job name, status, total charged, notes, job date, car | Status is Quote, Scheduled, In progress or Complete (default Complete). Date defaults to today and is the booking date for scheduled jobs. Total charged is what the client paid. |
| Part | name, cost, supplier name, ticket | Many per ticket. Cost is what Dad paid for the part. |

Dad types the total charged himself, and the app does no profit or labour calculation.

## Screens and flows
Log a job (phone, main flow):
1. Tap New ticket.
2. Search and pick the client, or add a new one inline.
3. Pick one of the client's cars, or add a new one inline.
4. Type the job name, check the status (defaults to Complete) and enter the total charged.
5. Add parts (name, cost, supplier) if any, and notes.
6. Save. The date is filled in automatically.

Look up a car:
1. Type a name, phone number or VIN in the search box.
2. Open the client, then the car.
3. Read its tickets, newest first.

Back up:
1. Open Settings (⋮ menu on Home), tap Export backup.
2. A CSV file per table downloads, and the app shows the date of the last backup.

Screens: Home with search, Client, Car with history, Ticket form, Settings.

## Functional requirements
| ID | Requirement |
| --- | --- |
| FR1 | The user can create, edit and delete clients with first name, last name and optional phone. |
| FR2 | The user can add, edit and delete cars on a client with year, make, model and optional VIN. |
| FR3 | The user can create a ticket for a car with job name, status, total charged, notes and date (default today). |
| FR4 | A ticket can have any number of parts, each with name, cost and supplier name. |
| FR5 | The user can search clients by name or phone, and cars by VIN. |
| FR6 | A car's page lists its tickets newest first, with status, parts and amounts. The user can filter tickets by status. |
| FR7 | Deleting a client or car asks for confirmation. A client with cars or a car with tickets can't be deleted until those are deleted. |
| FR8 | Deleting a ticket or part asks for confirmation. |
| FR9 | The user can export every table to CSV, and the app shows the last export date. |
| FR10 | Only the logged-in user can see or change data. Public sign-up is disabled. |
| FR11 | If a save fails, the app says so and keeps what was typed. |
| FR12 | The app can be added to a phone home screen and works on any screen size. |

## Non-functional requirements
- Security: Row Level Security is on for every table, and a logged-out visitor can read nothing. No secret or service role key is ever in the app or in the code repository. Dad uses a phone screen lock and a strong password with two-factor authentication.
- Backups: the free database plan has no automatic backups, so Dad exports weekly and keeps dated copies in two places. A restore is tested before real use.
- Portability: all data can be opened in a spreadsheet through CSV export, even if the app goes away.
- Availability: needs an internet connection. A paused free database blocks the app until resumed from the dashboard.
- Speed: a ticket screen opens in under 2 seconds on a normal mobile connection.
- Privacy: store only the fields in the data model, and check local privacy rules for client details.
- Longevity: keep dependencies few, and keep a README covering setup, accounts, backup and restore.

## Tech stack and cost
Target cost is $0 on free plans: TypeScript, React with Vite, Tailwind, a progressive web app,
Supabase (Postgres) free plan, Cloudflare Pages free plan.
- Supabase pauses Free projects with low activity over 7 days; a paused project is restored from the dashboard (plan on a 90-day restore window).
- The Free plan has no automatic backups. Pro is $25/month with 7-day daily backups.
- Vercel's free plan is non-commercial only, so it is not used.
- Confirm Cloudflare's current terms allow this use before Dad relies on it.
- Upgrade trigger: if pausing or skipped backups become a problem, move to Supabase Pro.

## Risks
| Risk | Impact | Mitigation |
| --- | --- | --- |
| Dad doesn't build the habit | App goes unused | Keep the ticket form tiny, test on his phone early, ask why if he skips jobs |
| Data lost with no backup | Records gone | Confirm every delete, block deletes while records depend on it, weekly CSV export, test a restore |
| Free database paused | App stops working | Use it regularly, watch the warning email, resume from the dashboard, or move to Pro |
| Client data exposed | Privacy harm | Row Level Security, no public sign-up, keys kept out of the code |
| Account ownership unclear | Locked out later | The developer owns the accounts; set up recovery |
| Free-plan terms change | Cost or loss of hosting | Re-check terms before launch and yearly |
| Support burden on the developer | Neglected app | Keep the README current |

## Decisions
- Total charged is typed in, with no calculation.
- Money is shown in Canadian dollars (CAD).
- Phone and VIN are optional.
- No mileage, plate number or labour hours.
- No tax or accounting features.
- Income by week or month is wanted later, not in version 1.
- No paid or unpaid tick box.
- The Quote status stays for now.
- Archiving dropped in favour of confirmed delete (Dec 2026). The `archived` columns stay in the schema, unused.
- Backups hold the data exactly as stored, with no spreadsheet formula guard, so a restore is lossless (Dec 2026). The restore was tested in a throwaway project.
- A view of upcoming scheduled jobs is out of scope.
- The developer owns the Supabase, Cloudflare and code accounts.
- The app is mainly for Dad's personal use, and the developer can support it heavily after launch.

Still open: skim the Cloudflare Pages terms once before launch.

## Milestones
1. Create the project, put a blank page online, and set up Supabase. (partly done)
2. Run the schema, create Dad's account, disable sign-up, and test the security rules.
3. Build login, client and car screens.
4. Build the ticket form with parts, and the car history page.
5. Add search and CSV export, and test a restore.
6. Test on his phone with made-up data.
7. Add real data on his next jobs, then review after two weeks.
