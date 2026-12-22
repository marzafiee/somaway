-- SomaWay friends, part 1: accounts and username search.
-- Run it once in the Supabase SQL editor (docs/supabase-setup.md, part D).
-- The server keeps only what friends features need: your username, the name friends see, a friend code,
-- and who asked who to be friends. Never sleep, energy, check-ins, plans, words or tags.

-- One profile per account. id is the Supabase Auth user id.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{1,24}$'),   -- same rule as validUname() in the app
  display_name text not null default '' check (char_length(display_name) <= 60),
  friend_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz not null default now()
);

-- requester asked addressee. pending until the addressee accepts.
create table public.friendships (
  requester uuid not null,
  addressee uuid not null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  -- named, because the app reads both people through these names
  constraint friendships_requester_fkey foreign key (requester) references public.profiles (id) on delete cascade,
  constraint friendships_addressee_fkey foreign key (addressee) references public.profiles (id) on delete cascade,
  constraint friendships_not_self check (requester <> addressee)
);
-- One friendship per pair, whoever asked first
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee_idx on public.friendships (addressee);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;

-- Supabase lets anon and authenticated use every new table. Start from nothing, then grant only what the app uses.
-- Signed out (anon) gets nothing at all.
revoke all on public.profiles, public.friendships from anon, authenticated;

-- Profiles: anyone signed in can look up the public fields. You can only add and change your own.
grant select (id, username, display_name, friend_code) on public.profiles to authenticated;
grant insert (id, username, display_name) on public.profiles to authenticated;
grant update (username, display_name) on public.profiles to authenticated;
create policy "Signed-in people can look up profiles" on public.profiles
  for select to authenticated using (true);
create policy "You add your own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "You change your own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Friendships: only the two people in one can see it. You can only ask as yourself.
-- Only the person asked can accept. Either of you can remove it (decline or cancel).
grant select, delete on public.friendships to authenticated;
grant insert (requester, addressee) on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
create policy "The two people see their friendship" on public.friendships
  for select to authenticated using ((select auth.uid()) in (requester, addressee));
create policy "You ask as yourself" on public.friendships
  for insert to authenticated with check (requester = (select auth.uid()) and status = 'pending');
create policy "Only the person asked accepts" on public.friendships
  for update to authenticated using (addressee = (select auth.uid())) with check (addressee = (select auth.uid()) and status = 'accepted');
create policy "Either of you removes it" on public.friendships
  for delete to authenticated using ((select auth.uid()) in (requester, addressee));
