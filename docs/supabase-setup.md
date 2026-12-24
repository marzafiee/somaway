# Friends server setup (Supabase)

Finding friends by username goes through a small online server on [Supabase](https://supabase.com).
Adding and accepting friends only happens there too. Without it, nobody can add friends in the app.
Invites, My code and the demo still work.

The server only keeps what friends features need: your email (from Google, to sign you in), your username,
the name friends see, a friend code and your friend requests. Sleep, energy, check-ins, plans, words and tags never go there.

About 45 minutes. Each step is one action. You need the Google client IDs from [google-setup.md](google-setup.md).

## A. Make the project (5 minutes)

1. Open [supabase.com](https://supabase.com) and tap **Start your project**.
2. Sign up. The free plan is enough.
3. Tap **New project**.
4. Name it `somaway`.
5. Tap **Generate a password**, and save it in your password manager. The app never needs it.
6. Pick the region closest to most of your users.
7. Tap **Create new project**.
8. Wait until the project page says it's ready (about 2 minutes).

## B. Copy two values (2 minutes)

9. At the top of the project page, tap **Connect**.
10. Copy the **Project URL**. It looks like `https://abcdefgh.supabase.co`.
11. Copy the **Publishable key**. It starts with `sb_publishable_`.
    No publishable key? Make one in **Project Settings > API Keys**. An older `anon` key (starts with `eyJ`) works too.

The publishable key is safe inside the app, because Row Level Security guards the data.
Never put the **secret** key (`sb_secret_...`) or the database password in the app or in git.

## C. Give them to the app (5 minutes)

12. In the SomaWay folder, copy `.env.example` to `.env.local` (skip this if you already have `.env.local`).
13. In `.env.local`, paste the URL after `EXPO_PUBLIC_SUPABASE_URL=`.
14. Paste the publishable key after `EXPO_PUBLIC_SUPABASE_ANON_KEY=`.
15. Save the file. Git ignores `.env.local`, so it stays on your computer.
16. For EAS builds, add the URL (use your own URL):

    ```sh
    eas env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://abcdefgh.supabase.co --environment preview --environment production --visibility plaintext
    ```

17. Then add the key (use your own key):

    ```sh
    eas env:set --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value sb_publishable_xxx --environment preview --environment production --visibility plaintext
    ```

    An older EAS CLI calls this `eas env:create`, with the same flags.

## D. Make the tables (3 minutes)

18. In Supabase's left menu, tap **SQL Editor**.
19. Tap **New query**.
20. In this repo, open `supabase/migrations/0001_profiles_friends.sql` and copy all of it.
21. Paste it into the editor.
22. Tap **Run**. You should see "Success. No rows returned".
23. Check: open **Table Editor**. You should see `profiles` and `friendships`, and neither should say "RLS disabled".
24. Do steps 19 to 22 again with `supabase/migrations/0002_privacy_limits.sql`. If you ran 0001 before this file existed, this is the only step you need.

## E. Turn on Google sign-in (5 minutes)

25. In the left menu, tap **Authentication**.
26. Tap **Sign In / Providers** (some dashboards just say **Providers**).
27. Tap **Google**.
28. Turn on **Enable Sign in with Google**.
29. In **Client IDs**, paste your web client ID first, then a comma, then your iOS client ID, then a comma and each Android client ID:
    `WEB_ID.apps.googleusercontent.com,IOS_ID.apps.googleusercontent.com,ANDROID_ID.apps.googleusercontent.com`
30. In **Client Secret**, paste the secret of your web client. It's on that client's page in Google Cloud, under **Google Auth platform > Clients**.
31. Turn on **Skip nonce checks**. Google's iOS sign-in adds a check value the app can't pass on, so iPhones need this.
32. Tap **Save**.

## F. Try it (10 minutes)

33. Build the app: `eas build -p android --profile preview`.
34. Install it and open **Friends**.
35. Tap **Search by username** (or **Add friends**).
36. Tap **Find friends on SomaWay** and pick your Google account.
37. You should see "Signed in. Friends can find you by your username now."
38. In Supabase, open **Table Editor > profiles**. Your username should be there.
39. On a second phone (or a second Google test user), do the same, then search for the first username.

## G. Check the privacy rules (15 minutes)

You need the two test users from step 39. Open **SQL Editor > New query** for each check, paste it, then tap **Run**.

40. As **postgres** (the default), run this. Every column should say `true`.

    ```sql
    select
      not has_any_column_privilege('authenticated', 'public.friendships', 'insert') as asking_only_through_ask_friend,
      not has_function_privilege('anon', 'public.search_profiles(text)', 'execute')
        and not has_function_privilege('anon', 'public.ask_friend(text)', 'execute')
        and not has_function_privilege('anon', 'public.delete_my_account()', 'execute') as signed_out_runs_nothing,
      (select bool_and(prosecdef and array_to_string(proconfig, ',') like 'search_path=%')
         from pg_proc where proname in ('search_profiles', 'ask_friend', 'delete_my_account')) as functions_locked_down,
      (select relrowsecurity from pg_class where oid = 'public.friend_request_log'::regclass)
        and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'friend_request_log')
        and not has_table_privilege('anon', 'public.friend_request_log', 'select,insert,update,delete,truncate,references,trigger')
        and not has_table_privilege('authenticated', 'public.friend_request_log', 'select,insert,update,delete,truncate,references,trigger') as request_log_locked;
    ```

41. Next to **Run**, open the role menu (it says **postgres**). Pick **authenticated**, then pick your first test user.
42. Run `select username from public.profiles;`. You should only see yourself, your friends and anyone who asked you.
43. Run `select * from public.search_profiles('ab');`. You should get no rows, because search needs 3 characters.
44. Run `select * from public.search_profiles('abc');`, with `abc` swapped for the first 3 letters of the second user's username. You should get that user, with only `username` and `display_name`.
45. Run `insert into public.friendships (requester, addressee) values (auth.uid(), auth.uid());`. You should get "permission denied for table friendships".
46. Run `select * from public.friend_request_log;`. You should get "permission denied for table friend_request_log".
47. Switch the role back to **postgres**. Run this with both users' emails. It clears any requests between them, then pretends the first user sent 30 requests today:

    ```sql
    with two as (select id from auth.users where email in ('first.tester@gmail.com', 'second.tester@gmail.com'))
    delete from public.friendships where requester in (select id from two) and addressee in (select id from two);
    insert into public.friend_request_log (requester)
    select id from auth.users, generate_series(1, 30) where email = 'first.tester@gmail.com';
    ```

48. Switch to the first test user. Run `select public.ask_friend('their_username');` with the second user's username. You should get "30 friend requests in the last 24 hours".
49. Switch to the second test user. Run `select public.ask_friend('first_username');` with the first user's username. You should get `"status": "pending"`.
50. Switch to the first test user and run step 48 again. This time you should get `"status": "accepted"`. Saying yes works even at the limit.
51. Switch to **postgres**. Run this with the first user's email. You should still see `30`, because saying yes adds nothing to the count:
    `select count(*) from public.friend_request_log where requester = (select id from auth.users where email = 'first.tester@gmail.com');`
52. Still as **postgres**, clean up, with the first user's email:
    `delete from public.friend_request_log where requester = (select id from auth.users where email = 'first.tester@gmail.com');`
53. Switch to the second test user. Run `select public.delete_my_account();`.
54. Switch to **postgres**. Run `select count(*) from auth.users where email = 'second.tester@gmail.com';` with their email. You should see `0`. Their profile, friendships and requests are gone too. They can sign in again in the app to start over.

## Good to know

- **Free projects pause after 1 week with no activity.** While paused, search says it can't reach the server, and the rest of the app keeps working. To wake it, open the project on supabase.com and tap **Restore project**.
- **Delete all my data** in the app also deletes the account on the server: profile, friendships, requests and sign-in. If the server can't be reached, the app keeps everything on the phone and offers **Try again** or **Delete from this phone only**. **Log out** signs out of the server on that phone. To remove someone yourself, delete them in **Authentication > Users**.
- Nobody can browse usernames. Search needs 3 characters, matches the start of a username and shows at most 10 people. A profile is only visible to its owner, their friends and the people they asked.
- Each person can have 20 friend requests waiting for an answer, and send 30 new ones in 24 hours. Saying yes never counts, so **Accept** works even at a limit.

## Troubleshooting

- **No "Find friends on SomaWay" row**: the build has no Supabase URL or key, Google isn't set up for this build, you're in Expo Go or a web browser, or you're in the demo week. Outside the demo, **Add friends** then says "Finding friends isn't available in this version."
- **"Something went wrong on SomaWay's server"** right after picking your Google account: check step 29 (every client ID, web first) and step 31.
- **"That username is taken"**: someone already has it. Pick another username in Profile and try again.
