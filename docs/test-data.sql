-- Made-up test data for checking the backup export (Phase 3). NEVER run this on Dad's real project.
-- Supabase: SQL Editor > New query > paste the SEED block > Run.
--
-- Makes 25 clients, 30 cars, 1,100 jobs and about 2,750 parts, with awkward values on purpose:
-- Chinese names, commas, quotes, line breaks, text starting with = + - @, empty values, one archived client.
-- Every row belongs to the project's only user (it stops with an error if there is more than one user).
-- Seed cars have VINs starting SEEDTEST; the CLEANUP block at the bottom removes only seed rows.

-- ===== SEED =====
begin;

insert into clients (user_id, first_name, last_name, phone, archived)
select (select id from auth.users), v.first_name, v.last_name, v.phone, v.archived
from (values
  ('小明', '王', '416-555-0101', false),
  ('美玲', '陳', '+1 416 555 0102', false),
  ('Wei', '張', null, false),
  ('Smith, Jr.', 'John', '(647) 555-0104', false),
  ('Pat', 'O''Neil', '905 555 0105', false),
  ('Sam "Sammy"', 'Lee', '4165550106', false),
  ('José', 'Núñez', '416-555-0107 ext. 2', false),
  ('=SUM(1)', 'Formula', '-555-0108', false),
  ('@Alex', '+Plus', null, false),
  ('Old', 'Archived', '416-555-0110', true),
  ('Anna', 'Kowalski', '416-555-0111', false),
  ('Raj', 'Patel', '416-555-0112', false),
  ('Maria', 'Rossi', '416-555-0113', false),
  ('Ahmed', 'Hassan', '416-555-0114', false),
  ('Linh', 'Nguyen', '416-555-0115', false),
  ('Kenji', '佐藤', '416-555-0116', false),
  ('Olga', 'Ivanova', '416-555-0117', false),
  ('Chris', 'Brown', null, false),
  ('Fatima', 'Ali', '416-555-0119', false),
  ('Tom', 'Wilson', '416-555-0120', false),
  ('Grace', 'Kim', '416-555-0121', false),
  ('Diego', 'Garcia', '416-555-0122', false),
  ('Emma', 'Tremblay', '416-555-0123', false),
  ('Noah', 'Roy', '416-555-0124', false),
  ('志強', '李', '416-555-0125', false)
) as v(first_name, last_name, phone, archived);

-- One car per seed client, and a second car for the first 5. (now() is the same for the whole
-- transaction, so created_at = now() picks out the rows made by this script.)
insert into cars (user_id, client_id, year, make, model, vin)
select c.user_id, c.id,
       case when c.n % 6 = 0 then null else 2004 + (c.n * 3 + s) % 20 end,
       (array['Honda', 'Toyota', 'Ford', 'Mazda', 'Hyundai'])[1 + (c.n + s) % 5],
       (array['Civic', 'Corolla', 'F-150', 'CX-5', 'Elantra, GL'])[1 + (c.n + s) % 5],
       'SEEDTEST' || lpad((c.n * 10 + s)::text, 9, '0')
from (select id, user_id, (row_number() over (order by id))::int as n from clients where created_at = now()) c
cross join lateral generate_series(1, case when c.n <= 5 then 2 else 1 end) s;

-- 1,100 jobs spread over the seed cars.
insert into tickets (user_id, car_id, job_name, status, total_charged, notes, job_date)
select car.user_id, car.id,
       (array['Oil change', 'Brake pads, front', 'Tire swap', 'Battery', '換剎車片', 'Check "engine" light', 'Alignment'])[1 + g % 7],
       (array['quote', 'scheduled', 'in_progress', 'complete'])[1 + g % 4],
       case when g % 9 = 0 then null else round((40 + (g * 37) % 900)::numeric + (g % 100) / 100.0, 2) end,
       case g % 10
         when 0 then E'Line one\nline two, with a comma'
         when 1 then '=SUM(A1:A2)'
         when 2 then '- oil changed'
         when 3 then '@supplier note'
         when 4 then 'Said "rattle" at 60 km/h'
         when 5 then '換機油，檢查剎車'
         when 6 then '+ extra charge'
         else null
       end,
       current_date - (g % 700)
from generate_series(1, 1100) g
join (select id, user_id, (row_number() over (order by id))::int - 1 as k, (count(*) over ())::int as cnt
      from cars where vin like 'SEEDTEST%') car
  on car.k = g % car.cnt;

-- 1 to 4 parts on each seed job.
insert into parts (user_id, ticket_id, name, cost, supplier_name)
select t.user_id, t.id,
       (array['Oil filter', 'Brake pads', 'Battery, 12V', '火花塞', 'Wiper "blades"', 'Tire'])[1 + (t.k + p) % 6],
       case when (t.k + p) % 6 = 0 then null else round(((t.k * 13 + p * 7) % 200 + 5)::numeric + ((t.k + p) % 4) * 0.25, 2) end,
       (array['NAPA', 'Lordco', 'Canadian Tire', null, '新 Parts, Inc.'])[1 + (t.k + p) % 5]
from (select id, user_id, (row_number() over (order by id))::int as k
      from tickets where car_id in (select id from cars where vin like 'SEEDTEST%')) t
cross join lateral generate_series(1, 1 + t.k % 4) p;

commit;

-- Row counts (compare with the counts Settings shows after an export).
select 'clients' as table_name, count(*) from clients
union all select 'cars', count(*) from cars
union all select 'tickets', count(*) from tickets
union all select 'parts', count(*) from parts;


-- ===== CLEANUP =====  (run on its own to remove the seed rows; parts go with their jobs)
-- begin;
-- create temp table seed_clients as select distinct client_id as id from cars where vin like 'SEEDTEST%';
-- delete from tickets where car_id in (select id from cars where vin like 'SEEDTEST%');
-- delete from cars where vin like 'SEEDTEST%';
-- delete from clients where id in (select id from seed_clients)
--   and not exists (select 1 from cars where cars.client_id = clients.id);
-- drop table seed_clients;
-- commit;
