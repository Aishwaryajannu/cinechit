# Cinechit

To change the name or logo, edit `src/brand.jsx`.

A private movie suggestion list.

- **Members** see only what they sent or received, and the people in their own circle.
- **Admin** (you) sees every member, every guest list and every suggestion, in the Admin tab.
- **Guests** open a shared link, see their movies and tick them off without an account.
- **Watch order** (optional): the suggester numbers movies, 1 first.
- Sign-up needs only a username and password.

## Database setup
In Supabase SQL Editor, run these once each, in order: `schema.sql`, `share-links.sql`, `admin-privacy.sql`, `priority.sql`. Before running `admin-privacy.sql`, put your sign-in email on its final line.

Built with React, Tailwind CSS, Motion, Supabase (sign-in and database) and TMDB (movie search).

## Step 1. Run it on your computer
Install Node.js 22 or newer, open a terminal in this folder, then run:

    npm install
    npm run dev

Open the address it prints. Without keys it runs in preview mode: sample movies, a "Preview as" menu to switch person, and lists saved only in your browser.

## Step 2. Get a TMDB token (movie search)
1. Some Indian internet providers block themoviedb.org. If it does not open, turn on secure DNS in Chrome (Settings, Privacy and security, Security) and choose Cloudflare 1.1.1.1, or use a VPN.
2. Create a free account at themoviedb.org, go to Settings, then API, and request a key for personal use.
3. Copy the "API Read Access Token" into `TMDB_TOKEN`. Do not add `VITE_` to its name.

The app fetches movie data through its own server (`api/tmdb.js`), so members do not need to change any settings.

## Step 3. Set up Supabase (the shared database)
1. Create a free project at supabase.com.
2. Add your own user first (step 4), then run the SQL files listed under Database setup.
3. Go to Authentication, then the sign-in settings, and turn OFF "Allow new users to sign up". This keeps the app private.
4. Under Authentication, then Users, add yourself with your email and a password, with auto-confirm on.
5. In the project settings, copy the Project URL, the publishable (or anon) key and the secret (or service_role) key.

The secret key gives full access to the database. Put it only in `SUPABASE_SECRET_KEY`, never in a variable that starts with `VITE_`, and never in GitHub.

If you ran an earlier version of `schema.sql`, first run:

    drop trigger if exists on_auth_user_created on auth.users;
    drop function if exists public.handle_new_user;
    drop table if exists public.suggestions, public.profiles;

## Step 4. Add the keys
Copy `.env.example` to `.env`, fill it in, run `npm run dev` and sign in with your email and password. Share links work for other people only after you deploy.

## Step 5. Deploy free on Vercel
1. Create a GitHub repository and push this folder to it (`.env` is excluded automatically).
2. At vercel.com, sign in with GitHub, choose Add New, then Project, and pick the repository. Vercel detects Vite.
3. Under Environment Variables, add the five values from your `.env` file.
4. Press Deploy and share the address with your watchers.

## Good to know
- A free Supabase project is paused after about a week of very low activity. Restore it from the Supabase dashboard.
- Streaming buttons open the service's search page for the title, not the exact movie page. To change an address, edit `src/lib/providers.js`.
- Some internet providers in India block TMDB. The deployed app fetches movie data and posters through its own server, so members do not need a VPN. On your own computer, movie data uses TMDB's second address, api.tmdb.org.
- TMDB and Vercel's free plan are for non-commercial use.
- TMDB asks you to show its logo with the credit line in the footer. Download it from their attribution page if you share the site more widely.
