-- Jalankan seluruh SQL ini di Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.wedding_settings (
  id uuid primary key default gen_random_uuid(),
  groom_name text not null default 'Robert',
  bride_name text not null default 'Elena',
  groom_parents text not null default '',
  bride_parents text not null default '',
  wedding_date date not null default '2027-07-14',
  akad_time text not null default '08.00 WIB',
  reception_time text not null default '11.00–14.00 WIB',
  venue_name text not null default '',
  venue_address text not null default '',
  map_url text not null default 'https://maps.google.com',
  opening_text text not null default '',
  dress_code_text text not null default '',
  gift_text text not null default '',
  bank_name text not null default '',
  bank_account text not null default '',
  bank_holder text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  family_label text,
  phone text,
  token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.guests(id) on delete cascade,
  attendance text not null check (attendance in ('Hadir','Tidak hadir','Belum pasti')),
  guest_count integer not null default 0 check (guest_count between 0 and 5),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null,
  message text not null check (char_length(message) between 2 and 500),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.wedding_settings enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;
alter table public.wishes enable row level security;
alter table public.gallery_items enable row level security;

-- Public read only for published content.
drop policy if exists "Public can read published wedding settings" on public.wedding_settings;
create policy "Public can read published wedding settings" on public.wedding_settings for select using (published = true);
drop policy if exists "Public can read published gallery" on public.gallery_items;
create policy "Public can read published gallery" on public.gallery_items for select using (published = true);

-- Explicit allow-list of admin accounts. Add the admin user's auth UUID here
-- after creating the user in Supabase Authentication.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_wedding_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
grant execute on function public.is_wedding_admin() to authenticated;

drop policy if exists "Admin manages wedding settings" on public.wedding_settings;
create policy "Admin manages wedding settings" on public.wedding_settings for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admin manages guests" on public.guests;
create policy "Admin manages guests" on public.guests for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admin manages rsvps" on public.rsvps;
create policy "Admin manages rsvps" on public.rsvps for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admin manages wishes" on public.wishes;
create policy "Admin manages wishes" on public.wishes for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admin manages gallery" on public.gallery_items;
create policy "Admin manages gallery" on public.gallery_items for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Public reads approved wishes" on public.wishes;
create policy "Public reads approved wishes" on public.wishes for select using (approved = true);

-- Resolve only one invitation token. Guests table is never directly exposed to anon.
create or replace function public.resolve_invitation(p_token text)
returns table(guest_id uuid, guest_name text, family_label text)
language sql security definer set search_path = public
as $$
  select g.id, g.name, g.family_label
  from public.guests g
  where g.token = p_token
  limit 1;
$$;
grant execute on function public.resolve_invitation(text) to anon, authenticated;

-- Guests can submit only for their own resolved guest ID; only one RSVP per guest.
create or replace function public.submit_rsvp(p_guest_id uuid, p_attendance text, p_guest_count integer, p_note text default null)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if p_attendance not in ('Hadir','Tidak hadir','Belum pasti') then raise exception 'Status tidak valid'; end if;
  if p_guest_count < 0 or p_guest_count > 5 then raise exception 'Jumlah tamu tidak valid'; end if;
  if not exists (select 1 from public.guests where id = p_guest_id) then raise exception 'Tamu tidak ditemukan'; end if;
  insert into public.rsvps(guest_id, attendance, guest_count, note)
  values (p_guest_id, p_attendance, case when p_attendance = 'Hadir' then p_guest_count else 0 end, left(p_note,500))
  on conflict (guest_id) do update set attendance=excluded.attendance, guest_count=excluded.guest_count, note=excluded.note, created_at=now();
end;
$$;
grant execute on function public.submit_rsvp(uuid,text,integer,text) to anon, authenticated;

create or replace function public.submit_wish(p_guest_name text, p_message text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if length(trim(p_guest_name)) < 2 or length(trim(p_message)) < 2 or length(p_message) > 500 then
    raise exception 'Nama atau ucapan tidak valid';
  end if;
  insert into public.wishes(guest_name,message,approved) values(left(trim(p_guest_name),100),left(trim(p_message),500),false);
end;
$$;
grant execute on function public.submit_wish(text,text) to anon, authenticated;

-- Seed one placeholder wedding record. Replace it from Admin > Konten Undangan.
insert into public.wedding_settings (groom_name, bride_name, groom_parents, bride_parents, wedding_date, venue_name, venue_address, opening_text, dress_code_text, gift_text, published)
select 'Robert','Elena','Putra dari Bapak & Ibu [Nama Keluarga]','Putri dari Bapak & Ibu [Nama Keluarga]','2027-07-14','Nama Gedung Pernikahan','Alamat lokasi pernikahan','Dengan penuh rasa syukur, kami mengundang Anda untuk hadir dan menjadi bagian dari hari istimewa kami.','Kami akan senang melihat Anda hadir dalam nuansa champagne, dusty blue, atau navy.','Doa dan kehadiran Anda merupakan hadiah terindah bagi kami.',true
where not exists (select 1 from public.wedding_settings);
