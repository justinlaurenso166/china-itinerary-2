-- ============================================================
-- Jalan China 2027 — sinkronisasi berbasis PIN bersama
-- Jalankan sekali di Supabase SQL Editor.
-- Ganti PIN contoh dengan PIN acak panjang (disarankan 10-12 digit).
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.trips (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.trip_access (
  trip_id text primary key,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

-- GANTI nilai PIN_CONTOH_UBAH_INI dengan PIN rahasia milik kalian.
-- Hanya hash PIN yang disimpan di database.
insert into public.trip_access (trip_id, pin_hash)
values ('china-2027', extensions.crypt('PIN_CONTOH_UBAH_INI', extensions.gen_salt('bf')))
on conflict (trip_id) do update
set pin_hash = excluded.pin_hash, updated_at = now();

-- Tabel tidak boleh dibaca/ditulis langsung oleh role anon/authenticated.
alter table public.trips enable row level security;
alter table public.trip_access enable row level security;
revoke all on public.trips from anon, authenticated;
revoke all on public.trip_access from anon, authenticated;

-- Baca itinerary hanya jika PIN cocok.
create or replace function public.get_trip_by_pin(p_trip_id text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_row public.trips;
begin
  select pin_hash into v_hash from public.trip_access where trip_id = p_trip_id;
  if v_hash is null or extensions.crypt(coalesce(p_pin, ''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'code', 'bad_pin');
  end if;
  select * into v_row from public.trips where id = p_trip_id;
  if not found then
    return jsonb_build_object('ok', true, 'row', null);
  end if;
  return jsonb_build_object('ok', true, 'row', to_jsonb(v_row));
end;
$$;

-- Simpan dengan optimistic lock agar perubahan dua perangkat tidak saling menimpa diam-diam.
create or replace function public.save_trip_by_pin(
  p_trip_id text,
  p_pin text,
  p_data jsonb,
  p_expected_version bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_row public.trips;
begin
  select pin_hash into v_hash from public.trip_access where trip_id = p_trip_id;
  if v_hash is null or extensions.crypt(coalesce(p_pin, ''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'code', 'bad_pin');
  end if;

  if coalesce(p_expected_version, 0) = 0 then
    insert into public.trips (id, data, version, updated_at, updated_by)
    values (p_trip_id, coalesce(p_data, '{}'::jsonb), 1, now(), 'PIN')
    on conflict (id) do nothing
    returning * into v_row;
    if not found then
      return jsonb_build_object('ok', false, 'code', 'conflict');
    end if;
  else
    update public.trips
       set data = coalesce(p_data, '{}'::jsonb),
           version = version + 1,
           updated_at = now(),
           updated_by = 'PIN'
     where id = p_trip_id and version = p_expected_version
     returning * into v_row;
    if not found then
      return jsonb_build_object('ok', false, 'code', 'conflict');
    end if;
  end if;

  return jsonb_build_object('ok', true, 'row', to_jsonb(v_row));
end;
$$;

revoke all on function public.get_trip_by_pin(text, text) from public;
revoke all on function public.save_trip_by_pin(text, text, jsonb, bigint) from public;
grant execute on function public.get_trip_by_pin(text, text) to anon, authenticated;
grant execute on function public.save_trip_by_pin(text, text, jsonb, bigint) to anon, authenticated;

-- Baris itinerary akan dibuat otomatis saat perangkat pertama kali tersambung.
