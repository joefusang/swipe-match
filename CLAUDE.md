# Swipe Match

A "Tinder for recipes" PWA for couples and small groups. The full brief is [docs/BRIEF.md](docs/BRIEF.md): read it before starting a phase. Work one phase at a time (brief section 15) and stop at the end of each phase for Joe.

**Current phase: none in progress.** Phases 0 (foundations) and 1 (recipes) are done. Phase 2 (groups and swiping) starts in plan mode when Joe says so.

@AGENTS.md

## Who this is for

Joe is an analytics engineer (strong SQL, newer to TypeScript and React). The repo is a public portfolio piece, so Joe must be able to explain every decision and line. Explain non-obvious code with short comments and plain-English notes in PR descriptions.

## Stack

- Next.js 16 (App Router, `src/` directory, Turbopack, Cache Components **off**), React 19, TypeScript `strict`
- Tailwind CSS v4 (`@tailwindcss/turbopack`), shadcn/ui (Radix base, Nova preset), `cn` helper from the `cn` package
- Supabase: Postgres, Auth (email one-time codes), Realtime, RLS. Client libraries `@supabase/supabase-js` and `@supabase/ssr`
- Zod for validation at every boundary
- Vitest (unit), Playwright with WebKit at iPhone widths (end to end), pgTAP via `supabase test db`
- pnpm 12, Node 26 (pinned in `.node-version`, managed by `fnm`), ESLint 10 plus Prettier

Not allowed: a separate backend server, an ORM, Redux or other global state libraries, CSS-in-JS. Ask Joe before adding any dependency not named in brief section 5.

## Commands

| Task                      | Command                                                           |
| ------------------------- | ----------------------------------------------------------------- |
| Dev server                | `pnpm dev`                                                        |
| Lint / format / typecheck | `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm typecheck` |
| Unit tests                | `pnpm test` (watch: `pnpm test:watch`)                            |
| End-to-end tests          | `pnpm test:e2e` (starts `pnpm dev` itself; needs the local stack) |
| Production build          | `pnpm build`                                                      |
| Local Supabase            | `pnpm db:start`, `pnpm db:stop`, `pnpm db:status`                 |
| Rebuild local database    | `pnpm db:reset` (re-runs every migration and the seed)            |
| Database tests (pgTAP)    | `pnpm db:test` (files in `supabase/tests/database/`)              |
| New migration             | `pnpm db:migration <name>`                                        |
| Regenerate DB types       | `pnpm db:types` (after every migration; CI fails if out of date)  |
| Push to hosted database   | `supabase db push --remote` (only with Joe's OK; see below)       |

Local Supabase runs in Docker (OrbStack). Config is `supabase/config.jsonc` (CLI 3.x uses JSONC, not TOML). Studio: http://127.0.0.1:54323. Emails, including sign-in codes, land in Mailpit: http://127.0.0.1:54324.

## Auth

- Email one-time codes only (`signInWithOtp` then `verifyOtp` with `type: "email"`), never magic links: an installed iOS web app has storage separate from Safari.
- `src/proxy.ts` refreshes the session on every request and redirects signed-out visitors. Routes are private unless listed in `src/lib/auth/paths.ts`.
- On the server, check the user with `supabase.auth.getClaims()`, never `getSession()`.
- Every private page starts with `requireOnboardedUser()` from `src/lib/auth/require-user.ts`: it redirects signed-out users to `/sign-in` and users without a name to `/onboarding`, and returns the Supabase client for that user. (`/` is public, so it does the same checks inline.)

## PWA

- Manifest: `src/app/manifest.ts`. Icons are generated in code with `next/og` (`src/app/icon.tsx`, `src/app/apple-icon.tsx`, art in `src/components/app-icon-art.tsx`). The proxy matcher must keep skipping `manifest.webmanifest`, `icon` and `apple-icon`.
- `viewport-fit=cover` plus the `safe-area` utility (globals.css) on `<body>`. Use `dvh`, never `vh`.
- Status bar style is `default`: `black-translucent` always draws white status bar text, which vanishes on a light page.
- No service worker yet (offline support is a later phase). iOS installs without one.

Environment note for agents: Node is managed by `fnm`, which only hooks into interactive shells. In a non-interactive shell, run `export PATH="$HOME/.local/share/fnm/aliases/default/bin:$PATH"` first. Also, `supabase migration new <name>` reads SQL from stdin when it is not in a terminal, so run it as `supabase migration new <name> </dev/null` or it waits forever.

## Conventions

- Feature branch and pull request per meaningful chunk; conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`). PR descriptions explain the why.
- Business logic lives in plain TypeScript under `src/lib/` (reusable by a future native app), not in components.
- Controlled vocabularies live in `src/lib/vocab.ts`, mirrored as `check` constraints on `text` columns.
- Keep the app name out of database identifiers and code symbols so a rename stays cheap.
- Secrets only in `.env.local` (gitignored). Keep `.env.example` current. The Supabase secret key may only be imported from server code guarded by `server-only`.
- Record decisions as short ADRs in `docs/decisions/`.
- **House style for docs and UI copy: British English, plain and direct, never em dashes.**

## SQL workflow with Joe

- **Claude drafts, Joe reviews** all SQL (RLS policies, `get_deck`, the match trigger, `lock_session`). Describe the approach and write the pgTAP tests before the SQL. Joe originally planned to write the Phase 0 `profiles` SQL himself, then handed it to Claude (tests first, same as everything else).
- `security definer` functions always `set search_path = ''` and check membership explicitly.

### Migration routine

Vercel deploys `main` as soon as a PR merges, and preview deployments share the production database. For a PR with a migration: CI green, Joe approves, then (with Joe's OK) `supabase db push --remote` (plus `--include-seed` if `supabase/seed.sql` changed), then merge. Migrations must only add things, so the code already live keeps working in between.

## Product constraints

- Someone in the group has a **peanut allergy**. Seed recipes must contain no peanuts, peanut butter, groundnut oil or satay.
- No peeking: during an active session members see matches, never each other's individual swipes.

## Decisions

- [0001: PWA, not native](docs/decisions/0001-pwa-not-native.md)
- [0002: Supabase, with Gmail SMTP for auth emails](docs/decisions/0002-supabase.md)
- [0003: Importing recipes from a link](docs/decisions/0003-recipe-import.md)
- Cache Components are off: almost every page is per-user and reads auth cookies, so caching rules add complexity with no benefit yet.
- Supabase project and Vercel functions both in London.
