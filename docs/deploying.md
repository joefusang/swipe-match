# Deploying

Production is one hosted Supabase project (London) and one Vercel project (functions in London, set by `vercel.json`). Both are on free plans. Vercel preview deployments share the same Supabase project for now.

Steps marked **(you)** involve an account, a password or a dashboard, so only the owner can do them.

## 1. Supabase project (you)

1. Sign up at [supabase.com](https://supabase.com) with GitHub.
2. Create a project: name `swipe-match`, region **West EU (London)**, Free plan. Generate a database password and save it in your password manager; you need it once, in step 3.
3. Note the **project ref**: the part of the dashboard URL after `/project/`.

## 2. Email: Gmail SMTP and the code template (you)

New free projects cannot edit email templates on Supabase's built-in mailer, and it only emails members of your Supabase team. A custom SMTP sender fixes both ([ADR 0002](decisions/0002-supabase.md)).

1. Choose the sending Gmail account (your own, or a new one just for the app).
2. Turn on 2-Step Verification for it: Google Account, Security.
3. Create an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), named "Swipe Match Supabase". Google shows a 16-character password once.
4. In Supabase: **Authentication, Emails, SMTP Settings**. Turn on custom SMTP:
   - Host `smtp.gmail.com`, port `587`
   - Username and sender email: the Gmail address
   - Password: the app password (never commit it anywhere)
   - Sender name: `Swipe Match`
5. In **Authentication, Emails, Templates**, edit both **Confirm signup** and **Magic Link**:
   - Subject: `Your Swipe Match sign-in code`
   - Body: paste the contents of [`supabase/templates/otp-code.html`](../supabase/templates/otp-code.html)

   Both matter: Supabase sends "Confirm signup" to new people and "Magic Link" to returning ones.

6. In **Authentication, Sign In / Providers, Email**: set **Email OTP Length** to `6` (new projects may default to 8) and expiry to `3600` seconds.

## 3. Database migrations

Do this before step 4, so the signup trigger exists before anyone can sign in. Run it from an up-to-date `main` (`git switch main && git pull`).

```bash
supabase login                                   # (you) opens the browser once
supabase link --project-ref <your-ref>           # replace <your-ref> with the ref from step 1
supabase db push --remote --dry-run              # lists what would change, changes nothing
supabase db push --remote                        # applies new migrations, after you confirm
```

`--remote` matters: without it, Supabase CLI 3.x pushes to your local database instead.

When a PR adds a migration, push it after the PR is approved and before it is merged (see "Migration routine" in `CLAUDE.md`). When a PR changes `supabase/seed.sql`, add `--include-seed`. The seed file is written to be safe to run more than once.

## 4. Vercel (you)

1. Sign up at [vercel.com](https://vercel.com) with GitHub (Hobby plan).
2. **Add New, Project**, import `joefusang/swipe-match`. Vercel detects Next.js.
3. Before the first deploy, add environment variables for **Production** and **Preview**:
   - `NEXT_PUBLIC_SUPABASE_URL`: `https://<your-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase, **Project Settings, API Keys**, the key starting `sb_publishable_`
   - `ENABLE_EXPERIMENTAL_COREPACK`: `1`. This makes Vercel install the exact pnpm version pinned in `package.json` (`packageManager`). Without it Vercel guesses from the lockfile, picks an older pnpm, and the install can fail.

   Never add the `sb_secret_` key here.

4. Deploy. Vercel builds every PR as a preview and `main` as production from now on.

## 5. Point Supabase at the live URL (you)

First find the production URL: in Vercel, open the project and look under **Settings, Domains**. It has the form `https://<name>.vercel.app`. Copy it from there rather than guessing from the project name: if that name was already taken on Vercel, the address that matches it belongs to someone else's app.

In Supabase, **Authentication, URL Configuration**, set **Site URL** to that production URL. Codes don't use redirect links, but Supabase uses the Site URL in emails and as its default redirect.

## 6. Check it on an iPhone (you)

1. Open the production URL in Safari.
2. Follow the on-screen "Add to Home Screen" steps.
3. Open Swipe Match from the Home Screen, sign in with the emailed code.

## Later: moving to a domain sender

Buy a domain, verify it with a provider such as Resend, and replace the SMTP settings in step 2. No code changes. The same domain can become the app's URL in Vercel.
