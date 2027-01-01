# Deploy Little Days

## Netlify build settings

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Base directory | Repository root |
| Node.js | 22.12 or later |
| Build command | `npm run build` |
| Publish directory | `dist` |

Netlify installs dependencies using the npm lockfile. Planner routes use URL fragments such as `/#notes`, so the server only needs to serve the root page and static assets. A SPA rewrite is unnecessary for these routes. [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

## Supabase and Google sign-in

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Netlify's build environment. These are public browser settings. For local development use `.env.local` with the same variable names.
2. Enable Google in Supabase Auth. In Google Cloud, add the exact authorized callback URI displayed by Supabase. Keep the Google client secret in Supabase and keep Supabase service-role credentials out of the frontend. [Google provider setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
3. Set Supabase's Site URL to the final HTTPS site URL and allow the application's Account callback, formed as the site origin plus `/#account`. Keep the local callback in the allow list if you use local sign-in. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Review and apply the SQL in `supabase/migrations` to enable the account-owned tables and shared Happiness Index. Leave the project's credentials and existing policies in place.
5. After deployment, test Google sign-in and sign-out from the final HTTPS URL. Planner records continue to use browser storage.

## Music

The Sounds collection ships with the catalog and browser upload controls. Local development recordings under `local-audio/` are excluded from Git and the production build.

## Plan My Day

Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` in the server environment. For local development, use `.env.local` and restart Vite. The Vite development server serves `/api/ai/plan-day`; the `api/ai/plan-day.ts` function serves that route on Vercel. Keep the key out of `VITE_*` variables.

Plan My Day uses sample data. Task Breakdown sends the selected task title and any available description, due date, or duration to `/api/ai/breakdown`. Neither endpoint has account checks. Enable the key only in a controlled development or preview environment until the endpoint has access and usage controls for public use.
