-- =====================================================================
--  GBDS update 4: editable homepage headline and "Meet the team" cards
--  Run once in Supabase → SQL Editor → New query → Run.
--  Safe to run on a database that already has data.
-- =====================================================================
begin;

-- One row of homepage text that portal admins can edit.
create table if not exists public.homepage_text (
  singleton     boolean primary key default true check (singleton),
  hero_title    text not null default 'When someone needs blood, GIFT gives.'
                check (char_length(btrim(hero_title)) between 5 and 90),
  hero_highlight text check (hero_highlight is null or char_length(hero_highlight) <= 40),
  hero_subtitle text not null default 'Request blood for a patient, register as a donor, or track a request with the GIFT Blood Donors Society.'
                check (char_length(hero_subtitle) <= 260),
  team_heading  text not null default 'Meet the team'
                check (char_length(btrim(team_heading)) between 2 and 60),
  team_intro    text check (team_intro is null or char_length(team_intro) <= 220),
  updated_at    timestamptz not null default now()
);
insert into public.homepage_text (singleton, hero_highlight, team_intro)
values (true, 'GIFT gives.', 'The students and faculty who verify every request and organise every camp.')
on conflict (singleton) do nothing;

-- Team cards shown on the homepage. Photos are small WebP images stored inline,
-- the same way as the homepage photo, so no separate storage setup is needed.
create table if not exists public.team_cards (
  card_id        bigint generated always as identity primary key,
  full_name      text not null check (char_length(btrim(full_name)) between 2 and 80),
  post           text not null check (char_length(btrim(post)) between 2 and 80),
  department     text check (department is null or char_length(department) <= 80),
  blood_group    blood_group,
  photo_base64   text check (photo_base64 is null or char_length(photo_base64) <= 400000),
  photo_revision uuid,
  sort_order     int not null default 0,
  is_visible     boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists team_cards_order on public.team_cards (sort_order, card_id);

drop trigger if exists team_cards_updated_at on public.team_cards;
create trigger team_cards_updated_at before update on public.team_cards
  for each row execute function public.set_updated_at();
drop trigger if exists homepage_text_updated_at on public.homepage_text;
create trigger homepage_text_updated_at before update on public.homepage_text
  for each row execute function public.set_updated_at();

alter table public.homepage_text enable row level security;
alter table public.team_cards    enable row level security;

revoke all on public.homepage_text, public.team_cards from public, anon, authenticated;
grant select on public.homepage_text, public.team_cards to anon, authenticated;
grant insert, update, delete on public.homepage_text, public.team_cards to authenticated;

drop policy if exists "Public homepage text" on public.homepage_text;
drop policy if exists "Admins manage homepage text" on public.homepage_text;
create policy "Public homepage text" on public.homepage_text for select to anon, authenticated using (true);
create policy "Admins manage homepage text" on public.homepage_text for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Public sees visible team cards" on public.team_cards;
drop policy if exists "Admins see all team cards" on public.team_cards;
drop policy if exists "Admins manage team cards" on public.team_cards;
create policy "Public sees visible team cards" on public.team_cards for select to anon, authenticated using (is_visible);
create policy "Admins see all team cards" on public.team_cards for select to authenticated using ((select public.is_admin()));
create policy "Admins manage team cards" on public.team_cards for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

commit;
