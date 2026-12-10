# Swipe Match

> **Work in progress.** Phases 0 (foundations) and 1 (recipes) are live; Phase 2 (groups and swiping) is next. See the [roadmap](#roadmap).

Swipe Match is a "Tinder for recipes" for couples and small groups. Everyone in a group swipes through the same deck of recipes. When enough of you like the same one, it's a match. Lock it in and the app builds a shopping list you tick off together in the shop, live across everyone's phones. At home, the recipe is one tap away.

It's a Progressive Web App, installed to the iPhone home screen from Safari, built with Next.js and Supabase.

## Roadmap

- [x] **Phase 0, foundations:** scaffold, email code sign-in, profiles, installable PWA, CI, deploy
- [x] **Phase 1, recipes:** seed recipes, library, manual entry, import from a recipe URL
- [ ] **Phase 2, groups and swiping:** groups and invites, sessions, the swipe deck, realtime matches, event logging
- [ ] **Phase 3, shopping and cooking:** lock in, shared shopping list, cooking view
- Later: quality-of-life features, a dbt analytics project on the event data, smarter recipe tagging

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Supabase (Postgres, Auth, Realtime, Row Level Security), Zod, Vitest, Playwright, pgTAP, GitHub Actions, Vercel.

## Running it locally

Prerequisites: Node 26 (see `.node-version`), pnpm 12, the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and a Docker runtime (OrbStack on macOS).

```bash
pnpm install
pnpm db:start              # local Postgres, Auth, Realtime and Studio in Docker
cp .env.example .env.local # then paste the publishable key from `pnpm db:status`
pnpm dev
```

Then open http://localhost:3000. Sign-in codes are not really emailed locally: they arrive in the local inbox at http://127.0.0.1:54324.

| Task                                      | Command                                            |
| ----------------------------------------- | -------------------------------------------------- |
| Lint, format check, typecheck             | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` |
| Unit tests                                | `pnpm test`                                        |
| End-to-end tests (WebKit at iPhone sizes) | `pnpm test:e2e`                                    |
| Rebuild the local database                | `pnpm db:reset`                                    |
| Database tests (pgTAP)                    | `pnpm db:test`                                     |
| Regenerate TypeScript types from the DB   | `pnpm db:types`                                    |

## Project docs

- [Product and build brief](docs/BRIEF.md)
- [Deploying (Supabase, Gmail SMTP, Vercel)](docs/deploying.md)
- [Architecture decision records](docs/decisions/)
