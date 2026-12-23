# Putting it online
The build is a folder of static files, about 19 MB plus roughly 350 MB of audio. An iPhone needs it on an `https` address to install it.

## GitHub Pages (recommended, free)
1. Create a repository and push this folder to `main`. Then run `sh tools/push-audio.sh`, which puts the audio on a separate branch called `audio`. Without it the app works but speaks with the device's voice. After pushing audio again later, publish again: **Actions → Publish to GitHub Pages → Run workflow**.
2. Repository **Settings → Pages → Source: GitHub Actions**.
3. The included workflow builds, tests and publishes. The address appears under **Actions**.

Pages sites on a free account are public: anyone with the address can open the app. Your study data isn't in it, because that stays on your device.

Other hosts work too, with limits to know about: Cloudflare Pages takes at most 20,000 files on its free plan, fewer than the audio has. Vercel's free command-line upload is limited to about 100 MB, so leave `public/audio` out there; speech then uses the device's voice.

## Sync between iPhone and iPad (optional, free tier)
1. Create a project at supabase.com. In **SQL Editor**, run `supabase/migrations/001_records.sql`.
2. In the app: **Settings → Sync**, paste the project URL and the *anon* key, and create an account with email and password. Do the same on the second device and sign in.
3. Never paste the *service_role* key into the app.

To have the fields filled in for you, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` before building (on GitHub: **Settings → Variables**). Free Supabase projects pause after a period without use; open the dashboard to wake one. Your devices keep working meanwhile.

## AI tutor (optional, costs money per message)
Without it, the Tutor page helps you copy a ready-made prompt into any chat app you already use.
1. Deploy this repository to Vercel, or any host that runs `api/tutor.ts` as a web function.
2. Set two secrets there: `ANTHROPIC_API_KEY` and a `TUTOR_PASSCODE` you make up. If the site itself is on GitHub Pages, also set `TUTOR_ORIGIN` to its address, and build the site with `VITE_TUTOR_URL` pointing at the function.
3. Enter the passcode once on the Tutor page.

**What it costs:** $4 per million tokens in, $20 per million out at the prices listed in December 2026. A turn is usually well under two cents. Set a monthly limit in the Anthropic Console before you start. **What it keeps:** the model it uses requires Anthropic to retain requests for 30 days. If the main model declines a message, the request falls back to another Claude model automatically.

To run the function on your own machine:
```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```
The function itself only starts when `ANTHROPIC_API_KEY` and `TUTOR_PASSCODE` are both set.

## Updating
Push to `main`. Installed copies notice the new version, and show an **Update** button. Study data isn't touched. Make a backup first anyway if you changed `src/lib/db.ts`.
