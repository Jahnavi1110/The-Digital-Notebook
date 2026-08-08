# The Digital Notebook

The Digital Notebook is a Vercel-ready study platform that keeps the prototype's soft-blue graph-paper style and adds real accounts, a Postgres database, custom study planning, and stored progress.

## What it includes

- Nine subject shelves and 32 concise, exam-focused study packs
- Study content stored in Supabase Postgres after the one-time seed
- Email/password login with Supabase Auth
- Private per-user completion status, bookmarks, and custom study tasks
- A collapsible desktop sidebar, a visible dashboard home button, and gentle motion graphics
- Quizzes, flashcards, exam prompts, focus timer, and responsive mobile layout
- Guest mode if the database is not connected yet

## Connect the database and login

1. Create a new [Supabase project](https://supabase.com/dashboard).
2. Open **SQL Editor** in Supabase, paste all of [`supabase/schema.sql`](supabase/schema.sql), and run it.
3. In Supabase **Connect**, copy the Project URL and the **publishable** key. Put them in [`config.js`](config.js):

   ```js
   window.DIGITAL_NOTEBOOK_CONFIG = {
     supabaseUrl: 'https://your-project.supabase.co',
     supabasePublishableKey: 'sb_publishable_...'
   };
   ```

4. Copy `.env.example` to a local `.env` file, add the same URL plus the **secret** key, and run the seeder with Node 18+:

   ```bash
   SUPABASE_URL=https://your-project.supabase.co SUPABASE_SECRET_KEY=sb_secret_... node scripts/seed-supabase.mjs
   ```

   On PowerShell, set the two variables using `$env:SUPABASE_URL = '...'` and `$env:SUPABASE_SECRET_KEY = '...'` before running `node scripts/seed-supabase.mjs`.

5. In Supabase **Authentication → URL Configuration**, add your final `https://your-project.vercel.app` address as the Site URL and an allowed redirect URL. Email confirmation is enabled by default; users may need to confirm their email after signing up.

The public publishable key is safe in `config.js`: the supplied Row Level Security policies limit progress and planner data to its owner. Never put the secret key in `config.js`, commit it, or upload it to Vercel.

## Publish on Vercel

1. Create a GitHub repository and upload the contents of this folder, including `config.js` after you have inserted the public Supabase values.
2. In [Vercel](https://vercel.com/new), choose **Add New → Project** and import the repository.
3. Leave **Framework Preset** as **Other** and leave build/output settings empty.
4. Click **Deploy**. The generated `.vercel.app` address is the link you give to learners.
5. Add that address to Supabase Auth URL Configuration as described above.

## Managing topic content

Topic content starts in the `subjects` list in `app.js`, which is also the source used by `scripts/seed-supabase.mjs`. After changing a topic, run the seeder again to upsert the revised content into the database. The website prefers database content whenever Supabase is connected, and uses the bundled content only as a safe fallback.

## Security notes

- Content is public to read, so anyone with the site link can browse study packs.
- Planner tasks, bookmarks, and progress are protected by Row Level Security and are visible only to the signed-in owner.
- This project deliberately does not include an in-browser AI secret. Add any future AI capability through a protected Vercel serverless endpoint.
