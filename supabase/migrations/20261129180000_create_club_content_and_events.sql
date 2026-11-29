create table if not exists public.club_posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article', 'student_voice', 'announcement')),
  title text not null,
  excerpt text,
  body text not null default '',
  language text not null default 'both' check (language in ('en', 'fa', 'both')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.club_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  location_label text,
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint club_events_valid_time check (
    ends_at is null or starts_at is null or ends_at >= starts_at
  )
);

create index if not exists club_posts_publication_idx on public.club_posts (status, published_at desc);
create index if not exists club_posts_kind_idx on public.club_posts (kind, status);
create index if not exists club_events_publication_idx on public.club_events (status, starts_at);

alter table public.club_posts enable row level security;
alter table public.club_events enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.club_posts, public.club_events to anon, authenticated;
grant insert, update, delete on public.club_posts, public.club_events to authenticated;

drop policy if exists "Published posts are public" on public.club_posts;
create policy "Published posts are public" on public.club_posts for select to anon using (status = 'published');
drop policy if exists "Club admins manage posts" on public.club_posts;
create policy "Club admins manage posts" on public.club_posts for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Published events are public" on public.club_events;
create policy "Published events are public" on public.club_events for select to anon using (status = 'published');
drop policy if exists "Club admins manage events" on public.club_events;
create policy "Club admins manage events" on public.club_events for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
