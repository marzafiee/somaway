-- SomaWay friends: see if a username is free while you type it in Profile.
-- Run it once in the Supabase SQL editor, after 0002 (docs/supabase-setup.md, part H).
-- 1. It answers one question about one exact username: free or taken. Never who has it, and never a list.
-- 2. It works signed out too, because you pick your username before you sign in.
-- 3. It keeps nothing about who asked: no account, no IP address and no username. Only when each check happened,
--    and whether the person was signed in, to count the limits. Every check first removes the rows over an hour old.
-- 4. Everyone shares two limits: 1,000 checks an hour signed out, and 1,000 an hour signed in.
--    Past a limit there's no answer, and the app goes back to its usual hint until the hour moves on.

-- One row per check. Row Level Security is on with no policies, and anon and authenticated
-- have no privileges, so only username_free() below can read or change it.
create table public.username_check_log (
  checked_at timestamptz not null default now(),
  signed_in boolean not null
);
create index username_check_log_idx on public.username_check_log (signed_in, checked_at);
create index username_check_log_at_idx on public.username_check_log (checked_at);
alter table public.username_check_log enable row level security;
revoke all on public.username_check_log from anon, authenticated;

-- Is this username free? true: free, or it's already yours. false: someone else has it.
-- null: no answer, when it isn't 3 to 24 username characters (the same as search) or this hour's checks are used up.
-- The app stays quiet on null. Saving still says when a username is taken.
create function public.username_free(u text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  signed boolean := me is not null;
  v text := ltrim(lower(btrim(coalesce(u, ''))), '@');
begin
  -- First, rows over an hour old go, whatever this check answers
  delete from public.username_check_log where checked_at < now() - interval '1 hour';
  if v !~ '^[a-z0-9._]{3,24}$' then return null; end if;
  -- Past the limit: no answer, without waiting for the lock below
  if (select count(*) from public.username_check_log l
      where l.signed_in = signed and l.checked_at > now() - interval '1 hour') >= 1000 then
    return null;
  end if;
  -- One check at a time in each group (signed in, signed out), then count again,
  -- so checks sent all at once can't slip past the limit together
  perform pg_advisory_xact_lock(hashtextextended('username_free:' || signed::text, 0));
  if (select count(*) from public.username_check_log l
      where l.signed_in = signed and l.checked_at > now() - interval '1 hour') >= 1000 then
    return null;
  end if;
  insert into public.username_check_log (signed_in) values (signed);
  return not exists (select 1 from public.profiles p where p.username = v and p.id is distinct from me);
end;
$$;

-- Everyone (public) can run a new function. Take that away, then let the app run it signed out (anon) and signed in.
revoke execute on function public.username_free(text) from public;
grant execute on function public.username_free(text) to anon, authenticated;
