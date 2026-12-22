# Friends server setup (Supabase)

Finding friends by username goes through a small online server on [Supabase](https://supabase.com).
Without it, the app works as before: the Friends tab stays on the phone and the demo friends stay in the demo.

The server only keeps what friends features need: your email (from Google, to sign you in), your username,
the name friends see, a friend code and your friend requests. Sleep, energy, check-ins, plans, words and tags never go there.

About 25 minutes. Each step is one action. You need the Google client IDs from [google-setup.md](google-setup.md).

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

## E. Turn on Google sign-in (5 minutes)

24. In the left menu, tap **Authentication**.
25. Tap **Sign In / Providers** (some dashboards just say **Providers**).
26. Tap **Google**.
27. Turn on **Enable Sign in with Google**.
28. In **Client IDs**, paste your web client ID first, then a comma, then your iOS client ID, then a comma and each Android client ID:
    `WEB_ID.apps.googleusercontent.com,IOS_ID.apps.googleusercontent.com,ANDROID_ID.apps.googleusercontent.com`
29. In **Client Secret**, paste the secret of your web client. It's on that client's page in Google Cloud, under **Google Auth platform > Clients**.
30. Turn on **Skip nonce checks**. Google's iOS sign-in adds a check value the app can't pass on, so iPhones need this.
31. Tap **Save**.

## F. Try it (10 minutes)

32. Build the app: `eas build -p android --profile preview`.
33. Install it and open **Friends**.
34. Tap **Search by username** (or **Add friends**).
35. Tap **Find friends on SomaWay** and pick your Google account.
36. You should see "Signed in. Friends can find you by your username now."
37. In Supabase, open **Table Editor > profiles**. Your username should be there.
38. On a second phone (or a second Google test user), do the same, then search for the first username.

## Good to know

- **Free projects pause after 1 week with no activity.** While paused, search says it can't reach the server, and the rest of the app keeps working. To wake it, open the project on supabase.com and tap **Restore project**.
- **Log out** and **Delete all my data** sign you out of the server on that phone. Your profile stays on the server for now. To remove someone, delete them in **Authentication > Users**; their profile and requests go with them.
- Anyone signed in can look up usernames and display names. Only the two people in a friendship can see it.

## Troubleshooting

- **No "Find friends on SomaWay" row**: the build has no Supabase URL or key, Google isn't set up for this build, you're in Expo Go, or you're in the demo week.
- **"Something went wrong on SomaWay's server"** right after picking your Google account: check step 28 (every client ID, web first) and step 30.
- **"That username is taken"**: someone already has it. Pick another username in Profile and try again.
