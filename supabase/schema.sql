-- ============================================================
-- Itinerary China 2027 — skema Supabase
-- Jalankan seluruh file ini sekali di Supabase → SQL Editor → Run.
-- ============================================================

-- 1. Dokumen trip (satu baris = satu itinerary) + daftar anggota
create table if not exists public.trips (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.trip_members (
  email text primary key,
  trip_id text not null
);

-- 2. Daftarkan email kalian berdua (GANTI dengan email asli akun Supabase)
insert into public.trip_members (email, trip_id)
values ('kamu@contoh.com', 'china-2027'),
       ('pasangan@contoh.com', 'china-2027')
on conflict (email) do update set trip_id = excluded.trip_id;

-- 3. Aktifkan RLS: hanya anggota terdaftar yang bisa baca/tulis
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;

drop policy if exists "read own membership" on public.trip_members;
create policy "read own membership" on public.trip_members
for select to authenticated
using (email = lower(auth.jwt() ->> 'email'));

drop policy if exists "member read trip" on public.trips;
create policy "member read trip" on public.trips
for select to authenticated
using (exists (
  select 1 from public.trip_members m
  where m.email = lower(auth.jwt() ->> 'email') and m.trip_id = trips.id
));

drop policy if exists "member insert trip" on public.trips;
create policy "member insert trip" on public.trips
for insert to authenticated
with check (exists (
  select 1 from public.trip_members m
  where m.email = lower(auth.jwt() ->> 'email') and m.trip_id = trips.id
));

drop policy if exists "member update trip" on public.trips;
create policy "member update trip" on public.trips
for update to authenticated
using (exists (
  select 1 from public.trip_members m
  where m.email = lower(auth.jwt() ->> 'email') and m.trip_id = trips.id
))
with check (exists (
  select 1 from public.trip_members m
  where m.email = lower(auth.jwt() ->> 'email') and m.trip_id = trips.id
));

-- 4. (Opsional) isi dokumen awal supaya baris china-2027 sudah ada.
--    Kalau dilewati, aplikasi akan membuat barisnya sendiri saat pertama login.
-- insert into public.trips (id, data, version)
-- values ('china-2027', '{}'::jsonb, 1)
-- on conflict (id) do nothing;