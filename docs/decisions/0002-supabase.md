# 0002: Supabase for database, auth and realtime

- Status: accepted
- Date: 2026-12-09

## Context

The app needs Postgres, email sign-in, row-level permissions between group members, and live updates (matches, shopping list ticks) across phones. There is no budget for a separate backend server, and the data work (SQL, RLS, later dbt) is the part Joe most wants to show.

## Decision

Use Supabase: Postgres with Row Level Security, Auth with email one-time codes, and Realtime. Business rules that span users (matching, deck order, locking a session) live in SQL functions, not in an API server. Schema changes are CLI migrations in `supabase/migrations/`, tested with pgTAP. Development runs against the local stack (`supabase start` on OrbStack); production is a free hosted project in London.

Auth emails go through custom SMTP (a Gmail account with an app password). New free projects cannot edit email templates on Supabase's built-in mailer, which also only delivers to the project's own team and allows 2 emails an hour. We need the template to show `{{ .Token }}` so people get a code, not a link.

## Consequences

- The security model is RLS policies plus `security definer` functions, all of which need tests.
- Browser code uses only the publishable key. The secret key, when needed, stays in server code behind `server-only`.
- Gmail allows roughly 500 emails a day, which is plenty here. To move to a domain sender later: buy a domain, verify it with a provider such as Resend, and replace the SMTP settings in the Supabase dashboard. No code changes.
- Free projects pause after about a week of inactivity; unpausing is one click in the dashboard.
