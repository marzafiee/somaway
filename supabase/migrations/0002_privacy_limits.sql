-- SomaWay friends: close the privacy gaps before testers sign in.
-- Run it once in the Supabase SQL editor, after 0001 (docs/supabase-setup.md, part D).
-- 1. Delete all my data also deletes your account on the server: profile, friendships, requests and sign-in.
-- 2. Nobody can browse usernames. Search needs 3 characters and shows at most 10 people.
-- 3. Friend requests have limits: 20 waiting for an answer, and 30 new ones in 24 hours. Saying yes never counts.

-- Profiles: you see your own, your friends', and the people who asked you (so you know who is asking).
-- Everyone else is only reachable through search_profiles() below.
drop policy "Signed-in people can look up profiles" on public.profiles;
create policy "You see yourself, your friends and who asked you" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or exists (
      select 1 from public.friendships f
      where (f.requester = profiles.id and f.addressee = (select auth.uid()))
         or (f.status = 'accepted' and f.requester = (select auth.uid()) and f.addressee = profiles.id)
    )
  );

-- Asking goes through ask_friend() only, so the limits can't be skipped
drop policy "You ask as yourself" on public.friendships;
revoke insert on public.friendships from authenticated;

-- Every request sent in the last 24 hours, to count the daily limit. Row Level Security is on with no policies,
-- and anon and authenticated have no privileges, so only the security definer functions below can read or change it.
create table public.friend_request_log (
  requester uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index friend_request_log_idx on public.friend_request_log (requester, sent_at);
create index friend_request_log_sent_idx on public.friend_request_log (sent_at);
alter table public.friend_request_log enable row level security;
revoke all on public.friend_request_log from anon, authenticated;

-- Search: usernames that start with q (3 or more username characters), at most 10, never you.
-- Returns only the username and the name friends see. Profiles have no photo on the server.
create function public.search_profiles(q text)
returns table (username text, display_name text)
language sql stable security definer set search_path = ''
as $$
  with t as (select ltrim(lower(btrim(coalesce(q, ''))), '@') as v)
  select p.username, p.display_name
  from public.profiles p, t
  where (select auth.uid()) is not null
    and t.v ~ '^[a-z0-9._]{3,24}$'
    and starts_with(p.username, t.v)
    and p.id <> (select auth.uid())
  order by p.username
  limit 10;
$$;

-- Ask someone to be friends, by username. If they already asked you, this says yes instead.
-- Saying yes is never a new request, so it works at the limits and adds nothing to the log.
-- Returns {"id": their account id, "status": "accepted" or "pending"}.
-- Errors the app turns into calm messages: SW001 (20 waiting), SW002 (30 in 24 hours), SW003 (no such username).
create function public.ask_friend(target text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  them uuid;
  st text;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select p.id into them from public.profiles p where p.username = lower(btrim(target));
  if them is null or them = me then raise exception 'No one has that username' using errcode = 'SW003'; end if;
  -- One request at a time per person, so two quick taps can't both slip under a limit.
  -- And one at a time per pair, so two people asking each other at once end up friends.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(least(me, them)::text || greatest(me, them)::text, 0));
  -- They already asked you: say yes
  update public.friendships set status = 'accepted'
    where requester = them and addressee = me and status = 'pending';
  if found then return jsonb_build_object('id', them, 'status', 'accepted'); end if;
  -- You already asked them, or you're friends: nothing new
  select f.status into st from public.friendships f
    where (f.requester = me and f.addressee = them) or (f.requester = them and f.addressee = me);
  if st is not null then return jsonb_build_object('id', them, 'status', st); end if;
  -- A new request: check the limits
  if (select count(*) from public.friendships where requester = me and status = 'pending') >= 20 then
    raise exception '20 friend requests are waiting for an answer' using errcode = 'SW001';
  end if;
  if (select count(*) from public.friend_request_log where requester = me and sent_at > now() - interval '24 hours') >= 30 then
    raise exception '30 friend requests in the last 24 hours' using errcode = 'SW002';
  end if;
  insert into public.friendships (requester, addressee) values (me, them);
  -- Everyone's rows older than 24 hours go each time one is added, so the table never holds more than a day
  delete from public.friend_request_log where sent_at < now() - interval '24 hours';
  insert into public.friend_request_log (requester) values (me);
  return jsonb_build_object('id', them, 'status', 'pending');
end;
$$;

-- Delete all my data: your friendships and requests, your profile and your sign-in. Only ever your own.
create function public.delete_my_account()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  delete from public.friendships where requester = me or addressee = me;
  delete from public.friend_request_log where requester = me;
  delete from public.profiles where id = me;
  delete from auth.users where id = me;
end;
$$;

-- Supabase lets everyone run new functions. Only signed-in people can run these.
revoke execute on function public.search_profiles(text), public.ask_friend(text), public.delete_my_account() from public, anon;
grant execute on function public.search_profiles(text), public.ask_friend(text), public.delete_my_account() to authenticated;
