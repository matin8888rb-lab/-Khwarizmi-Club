drop policy if exists "Club admins manage posts" on public.club_posts;
drop policy if exists "Club admins manage events" on public.club_events;

drop policy if exists "Published posts are public" on public.club_posts;
create policy "Published posts are public" on public.club_posts
  for select to anon using (status = 'published');
create policy "Published posts and admin access" on public.club_posts
  for select to authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins insert posts" on public.club_posts
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins update posts" on public.club_posts
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins delete posts" on public.club_posts
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Published events are public" on public.club_events;
create policy "Published events are public" on public.club_events
  for select to anon using (status = 'published');
create policy "Published events and admin access" on public.club_events
  for select to authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins insert events" on public.club_events
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins update events" on public.club_events
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
create policy "Club admins delete events" on public.club_events
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
