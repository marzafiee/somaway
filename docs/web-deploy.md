# Put the web version online

The web version is how iPhone testers use SomaWay (see [iphone-setup.md](iphone-setup.md)).
It's hosted on [Expo Hosting](https://docs.expo.dev/eas/hosting/get-started/), which is part of the Expo account that already owns this project.
The free plan is enough for testing.

## Once: set up your computer

1. Install EAS CLI:

   ```sh
   npm install --global eas-cli
   ```

   (Or type `npx eas-cli@latest` everywhere this page says `eas`.)

2. Log in with the Expo account that owns the project:

   ```sh
   eas login
   ```

3. Check it worked. This prints your Expo username:

   ```sh
   eas whoami
   ```

## Every time: publish a new version

Run these from the project folder, on an up to date `main`:

1. Get the latest code and packages:

   ```sh
   git pull
   npm ci
   ```

2. Build the web version:

   ```sh
   npm run web:export
   ```

   This runs `npx expo export --platform web` and then adds the Home Screen name and icon. The build goes into `dist/`, which git ignores.

3. Make a test deployment:

   ```sh
   eas deploy
   ```

   The first time, it asks you to pick a name, for example `somaway`. When it finishes, it prints a test link that looks like
   `https://somaway--abc123.expo.app`. Open it on your phone and check that SomaWay loads.

4. Publish it for testers:

   ```sh
   eas deploy --prod
   ```

   This updates the link testers use: `https://<the name you picked>.expo.app`, for example `https://somaway.expo.app`.
   The link stays the same every time you publish, so testers never need a new one.

You can always find the links again on [expo.dev](https://expo.dev): open the SomaWay project, then **Hosting**.

## Send testers the link

Send the `https://<name>.expo.app` link together with [iphone-setup.md](iphone-setup.md).

## Optional: publish from GitHub with one click

Only do this if you want a **Run workflow** button on GitHub instead of running the commands yourself.

1. On expo.dev, go to **Account settings**, then **Access tokens**, and create a token.
2. On GitHub, go to the repo's **Settings**, then **Secrets and variables**, then **Actions**. Add a secret named `EXPO_TOKEN` with the token.
3. Add this file as `.github/workflows/deploy-web.yml`. It only runs when you press **Run workflow** on the Actions tab.

   ```yaml
   name: Deploy web

   on:
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
           with:
             persist-credentials: false
         - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
           with:
             node-version-file: .nvmrc
             cache: npm
         - run: npm ci
         - run: npm run web:export
         - run: npx eas-cli@latest deploy --prod --non-interactive
           env:
             EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}
   ```
