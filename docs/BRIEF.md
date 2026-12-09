# Mutual: build brief for Claude Code

> **Working title.** "Mutual" is a placeholder. Confirm the name with Joe before creating anything that bakes it in (repo name, PWA manifest, domain). Keep the name out of database identifiers and code symbols so a rename stays cheap.

---

## 0. Read this first: how to work on this project

You are helping Joe build a proof of concept app. Joe is an analytics engineer: strong in SQL (BigQuery, Snowflake), Dataform, GA4 data and Power BI, and newer to TypeScript and React app development. The app will be used by Joe, his girlfriend and a few friends, all on iPhones. It will also live on Joe's public GitHub as a portfolio project he will discuss in job interviews.

That second goal matters as much as the first: **Joe must be able to explain every decision and every line.** So:

1. **Start in plan mode.** Read this whole brief, ask Joe the questions in section 16, then propose a plan for **Phase 0 only**. Do not write code until Joe approves the plan.
2. **One phase at a time.** Each phase in section 15 has acceptance criteria. At the end of a phase, stop, summarise what changed, list anything you were unsure about, and wait for Joe.
3. **Small, reviewable changes.** Use a feature branch and a pull request per meaningful chunk of work (use `gh` if it is available). Use conventional commit messages (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`). After Phase 0, no giant "implement everything" commits.
4. **Explain as you go.** PR descriptions explain the why, not just the what. For anything non-obvious (RLS policies, the deck ordering query, the match trigger, realtime subscriptions) add a short code comment and a plain-English note in the PR that Joe can learn from.
5. **Joe writes some of the SQL.** SQL is Joe's core skill and he wants to write or co-write the database functions, RLS policies and (later) the dbt models himself. When you reach one of these, describe the approach and the tests first, then ask whether Joe wants to write it or wants your draft to review.
6. **Record decisions.** Keep short ADRs in `docs/decisions/` (`0001-pwa-not-native.md` and so on), 10 to 20 lines each: context, decision, consequences.
7. **Create and maintain `CLAUDE.md`** at the repo root during Phase 0: stack, commands (dev, test, lint, typecheck, db reset, type generation), conventions, and a pointer to this brief.
8. **Do not expand scope.** If something outside the current phase seems necessary, say so and ask. Ask before adding any dependency not named in section 5.
9. **No secrets in git.** Use `.env.local` (gitignored) and keep `.env.example` current.
10. **House style for docs and UI copy:** British English, plain and direct, and **never use em dashes**.
11. **Check current docs.** Next.js, Supabase (auth helpers and API key naming in particular), Tailwind and Motion change often. Look up current APIs rather than relying on memory, and use current stable versions.

---

## 1. The product in one paragraph

A "Tinder for recipes" for couples and small groups. Everyone in a group swipes through the same deck of recipes. When enough members like the same recipe, it is a match. The group locks in a match, the app produces a shopping list that members tick off together in the shop (live synced between phones, tolerant of poor signal), and at home the recipe is one tap away. Recipes come from a seed set, from importing a URL (parsing the structured data most recipe sites embed), or from manual entry. The matching engine should eventually work for other group decisions (restaurants, films, holidays), but **only recipes are in scope now**.

---

## 2. Core concepts

| Concept | Meaning |
|---|---|
| User | A person with an account (email one-time-code sign in) and a display name. |
| Group | A persistent set of users, for example "Joe and partner" or "The flat". Joined with an invite code or link. |
| Session | One decision round inside a group, for example "Dinner, Thu 12 Dec". Has filters, a match threshold and a status. Groups are permanent; sessions are short-lived. |
| Deck | The ordered list of candidate recipes one user sees in one session. |
| Swipe | One user's decision on one recipe in one session: `like` or `pass`. |
| Match | A recipe in a session that has reached the session's like threshold. |
| Lock in | Choosing one match as the session's outcome. Creates a shopping list. |
| Shopping list | Items derived from the locked-in recipe, scaled to servings, grouped by shop section, shared and ticked off by the group. |

Product rule: **no peeking.** While a session is active, members cannot see each other's individual swipes, only matches.

---

## 3. Scope

### In scope for the MVP (Phases 0 to 3)

- Email one-time-code sign in, display name
- Groups: create, invite by code or link, join, list members, leave
- Recipe library: seed data, browse, filter, detail view, manual add and edit, import from URL with a review step
- Sessions: create with filters (max total time, cuisine, main protein, diet) and a match threshold; swipe deck; realtime match notification; matches tray; deck exhaustion handling; lock in
- Shopping list: generated on lock in, scaled by servings, grouped by shop section, pantry staples separated, realtime ticking across members
- Cooking view of a recipe
- Installable PWA that feels at home on an iPhone
- Event logging (section 10) from Phase 2 onwards

### Out of scope until Joe says otherwise

- Native iOS app, App Store, TestFlight, push notifications
- LLM features (auto tagging, ingredient normalisation)
- Automated crawling, bulk scraping or "agent" recipe discovery
- Nutrition and macros
- Weekly plan mode (several recipes, merged list)
- Personalised recommendations beyond the deck rule in section 7
- Restaurants, films or any other item type
- dbt models and dashboards (but the events they will need are logged from Phase 2)

---

## 4. Platform decision (already made)

A mobile-first **Progressive Web App**, installed to the iPhone home screen from Safari.

Why: it costs nothing, needs no Apple Developer Program membership or TestFlight, works for friends on Android too, gives the README a live demo URL, and deploys instantly. A native app (most likely Expo / React Native against the same Supabase backend) may come later, so keep business logic out of React components where practical: plain TypeScript modules in `src/lib/` that a future app could reuse.

Write this up as ADR 0001.

---

## 5. Tech stack

- **Language:** TypeScript with `strict: true`
- **Framework:** Next.js (App Router), deployed on Vercel
- **Styling and UI:** Tailwind CSS and shadcn/ui
- **Gestures and animation:** Motion (`motion/react`) for the swipe card
- **Backend:** Supabase: Postgres, Auth (email OTP), Realtime (postgres changes and Presence), Row Level Security. Supabase CLI with migrations in `supabase/migrations/` and generated TypeScript types.
- **Validation:** Zod, with shared schemas for forms, API input and import mapping
- **Import parsing:** a small, well-maintained HTML parser (cheerio is fine) to extract JSON-LD
- **Ingredient parsing:** evaluate the `parse-ingredient` npm package; if it does not fit, write a small parser with thorough tests
- **Testing:** Vitest (unit), Playwright (end to end, including a two-user test), pgTAP via `supabase test db` (RLS and database functions)
- **Tooling:** pnpm, ESLint, Prettier, GitHub Actions CI (lint, typecheck and unit tests on every PR; database tests too if practical)

Do **not** add: a separate backend server, an ORM (use the Supabase client and SQL functions), Redux or other global state libraries, or CSS-in-JS. TanStack Query is acceptable if it clearly simplifies optimistic updates; ask first.

Keys: the browser uses Supabase's public key (called the publishable key on newer projects, anon key on older ones). The secret key (service role on older projects) is only ever used in server code, guarded with the `server-only` package.

---

## 6. Data model

Write as Supabase migrations. Treat names as a starting point and propose improvements before Phase 2 if you see problems. Every table has RLS enabled. Use `uuid` primary keys (`gen_random_uuid()`) and `timestamptz` columns defaulting to `now()`.

### Controlled vocabularies

Keep these in one TypeScript module (`src/lib/vocab.ts`) and mirror them as `check` constraints on `text` columns (easier to extend than Postgres enums).

- **cuisine:** british, italian, french, spanish, greek, middle_eastern, north_african, indian, thai, chinese, japanese, korean, vietnamese, mexican, caribbean, american, other
- **main_protein:** chicken, beef, pork, lamb, fish, seafood, tofu, tempeh, seitan, beans_legumes, eggs, cheese, mixed, none
- **diet_tags:** vegetarian, vegan, pescatarian, gluten_free, dairy_free
- **aisle (shop section):** fruit_veg, meat_fish, dairy_eggs, chilled, bakery, tins_jars, dry_goods, herbs_spices, oils_sauces, frozen, drinks, other

### Tables

**profiles**
- `id uuid primary key references auth.users on delete cascade`
- `display_name text not null`
- `created_at`

**groups**
- `id`, `name text not null`
- `invite_code text unique not null` (8 characters from an unambiguous alphabet: no 0, O, 1, I, L)
- `created_by uuid references profiles`, `created_at`

**group_members**
- `group_id`, `user_id`, `role text check (role in ('owner','member'))`, `joined_at`
- primary key `(group_id, user_id)`

**recipes**
- `id`
- `owner_id uuid null` (null means a seed recipe)
- `visibility text check (visibility in ('public','private'))`. Public: visible to every signed-in user (seed recipes). Private: visible to the owner and to anyone who shares a group with the owner. Imported and manual recipes default to private.
- `title text not null`, `description text null`, `image_url text null`
- `source_url text null`, `source_name text null`, unique `(owner_id, source_url)`
- `servings int not null`
- `prep_minutes int null`, `cook_minutes int null`, `total_minutes int null`
- `cuisine text null`, `main_protein text null`, `diet_tags text[] not null default '{}'`
- `instructions text[] not null` (ordered steps)
- `created_at`, `updated_at`

**recipe_ingredients**
- `id`, `recipe_id references recipes on delete cascade`, `position int not null`
- `raw_text text not null` (exactly as written, always kept)
- `quantity numeric null`, `quantity_max numeric null` (for ranges such as "2 to 3")
- `unit text null` (normalised: g, kg, ml, l, tsp, tbsp, cup, clove, tin, pinch, bunch, piece, or null)
- `name text not null` (for example "red onion"), `note text null` (for example "finely chopped")
- `aisle text not null default 'other'`, `is_pantry_staple boolean not null default false`

**sessions**
- `id`, `group_id`, `created_by`, `title text not null`
- `status text check (status in ('active','locked','cancelled')) default 'active'`
- `match_threshold int not null check (match_threshold >= 1)` (default: group member count at creation)
- `seed text not null` (random; drives the deterministic deck order)
- Filters, all nullable (null means "any"): `max_total_minutes int`, `cuisines text[]`, `proteins text[]`, `diets text[]` (a recipe must carry **all** listed diet tags)
- `locked_recipe_id uuid null`, `servings int null`
- `created_at`, `locked_at`

**swipes**
- `session_id`, `user_id`, `recipe_id`, `decision text check (decision in ('like','pass'))`, `created_at`
- primary key `(session_id, user_id, recipe_id)`. Immutable in the MVP (undo comes later).

**matches**
- `id`, `session_id`, `recipe_id`, `matched_at`, unique `(session_id, recipe_id)`

**shopping_lists**
- `id`, `group_id`, `session_id null`, `title`, `created_by`, `created_at`, `completed_at null`

**shopping_list_items**
- `id`, `list_id references shopping_lists on delete cascade`, `recipe_id null`, `position int`
- `name text`, `display_text text` (what the user sees, for example "2 red onions")
- `quantity numeric null`, `unit text null`, `aisle text`, `is_pantry_staple boolean`
- `checked boolean default false`, `checked_by uuid null`, `checked_at timestamptz null`

**events** (section 10)
- `id bigint generated always as identity primary key`
- `user_id uuid not null default auth.uid()`, `group_id uuid null`, `session_id uuid null`
- `name text not null`, `props jsonb not null default '{}'`
- `client_ts timestamptz null`, `created_at`

### Row Level Security (pgTAP test for each rule: member, non-member, anonymous)

Create `security definer` helpers with `set search_path = ''`: `is_group_member(group_id uuid)` and `shares_group_with(other_user uuid)`. Use them in policies to avoid recursive RLS on `group_members`.

- **profiles:** read if self or shares a group; update self only.
- **groups:** read if member; create via `create_group(name)`; update and delete by owner only.
- **group_members:** read if member of that group; rows inserted only by `create_group` and `join_group(code)`; a user may delete their own row (leave); an owner may remove others.
- **recipes:** read if `visibility = 'public'`, or `owner_id = auth.uid()`, or `shares_group_with(owner_id)`. Insert only with `owner_id = auth.uid()`. Update and delete own only. Seed recipes are read-only.
- **recipe_ingredients:** follow the parent recipe.
- **sessions:** read, create and update (lock, cancel) if member of the group.
- **swipes:** insert only own rows, only for active sessions in the user's groups. Read own rows only (no peeking). Cross-user logic lives in `security definer` functions that check membership explicitly.
- **matches:** read if member of the session's group. No client inserts (trigger only).
- **shopping_lists and items:** read and update if member of the group; rows created by `lock_session`. Members may also insert extra items.
- **events:** insert own rows only; no client reads.

Add `matches`, `shopping_list_items` and `sessions` to the `supabase_realtime` publication.

### Database functions

Joe may want to write these himself (see section 0, point 5).

- `create_group(p_name text) returns groups`: creates the group with an invite code and the owner membership.
- `join_group(p_code text) returns uuid`: joins by code, returns the group id.
- `get_deck(p_session_id uuid, p_limit int default 20)`: returns the next cards for `auth.uid()` (section 7). Must check membership itself because it is `security definer`.
- Trigger `after insert on swipes`: match detection (section 7).
- `get_near_misses(p_session_id uuid, p_limit int default 5)`: recipes with the most likes that fell short of the threshold, with like counts but not who liked them.
- `lock_session(p_session_id uuid, p_recipe_id uuid, p_servings int) returns uuid`: in one transaction, sets the session to locked, creates the shopping list and its scaled items, and returns the list id.

---

## 7. Matching and deck logic (the heart of the app)

### Candidate pool

Recipes visible to the session (public, or owned by any member of the group) that pass every filter that is set:

- `total_minutes <= max_total_minutes` (a recipe with unknown time fails a time filter)
- `cuisine = any(cuisines)`
- `main_protein = any(proteins)`
- `diet_tags @> diets`

### Deck order for one user

Exclude recipes this user has already swiped in this session, then order:

1. **Boosted:** recipes liked by at least one other member in this session, most likes first, then earliest like first.
2. **Everything else** in a deterministic shuffle: `order by md5(session.seed || recipe.id::text)`.

Include a `boosted boolean` column in the result so the client can log it.

Why (put this reasoning in ADR 0003 and the README; it is a good interview talking point): if each person independently likes about 1 in 4 recipes, a shared random order produces a joint like about once every 16 cards. Showing a partner's likes first means the second person mostly judges cards someone already liked, so a match can come roughly every 4 cards. The deterministic shuffle means everyone shares the same base order, and decks are reproducible for testing and debugging. Boosting does hint that a card was liked by someone; that is acceptable for the PoC, and the ordering strategy is a natural experiment for later (section 10).

Client behaviour: fetch 20 cards at a time, fetch the next page when 5 remain, and preload the next two images.

### Match rule

On insert of a `like`: count likes for `(session_id, recipe_id)`. If the count reaches `sessions.match_threshold`, insert into `matches` with `on conflict do nothing`.

**Race condition to handle:** if two members like the same card at the same instant, each transaction can count only its own uncommitted row and both miss the match. Before counting, take a transaction-level advisory lock keyed on the pair, for example `pg_advisory_xact_lock(hashtextextended(new.session_id::text || new.recipe_id::text, 0))`. Document why in a comment. Add an integration test that fires two likes concurrently from two clients if feasible; at minimum, explain the reasoning in ADR 0003.

### Thresholds

- Two members: default threshold 2 (both must like it).
- Three or more: default is everyone, but the session creator can lower it (for example 3 of 4). Unanimity gets rare fast: four people who each like 1 in 4 cards agree on roughly 1 card in 256, while "3 of 4" happens roughly once in 20.
- Show "needs N of M likes" in the session header.

### After a match

- Every member with the session open sees an "It's a match" overlay via a realtime subscription to inserts on `matches` filtered by `session_id`.
- Two actions: **Lock it in** (pick servings, defaulting to the recipe's servings, then call `lock_session`) or **Keep swiping** (collect more matches).
- The session screen has a "Matches (n)" tray. Any member can lock in from it.
- When a session locks, every member with it open is taken to the shopping list.

### Deck exhaustion

When no cards remain, show "You've seen everything that fits these filters" with three options: view matches so far, view **near misses** (recipes with the most likes that fell short of the threshold) and lock one in, or start a new session with looser filters.

### Presence

Show which members currently have the session open (Supabase Realtime Presence), as small avatars in the header.

---

## 8. Recipes: seed data, import, manual entry

### Seed data

`supabase/seed.sql` with about 20 recipes **written from scratch by you** (common home dishes, original wording, nothing copied from websites). Spread them across cuisines, proteins (include tofu, seitan, beans, chicken, beef and fish), and total times from 15 to 90 minutes. Give each realistic quantities, aisles, pantry flags and 4 to 8 steps. Leave `image_url` null; the UI renders a tasteful placeholder (emoji plus a gradient by cuisine), which also sidesteps image rights.

### Import from URL (Phase 1)

Route handler `POST /api/recipes/import` with body `{ url }`, authenticated:

1. **Validate and guard against SSRF.** Allow http and https only. Resolve the hostname and reject private, loopback, link-local and cloud metadata addresses, including after redirects. 10 second timeout, 5 MB maximum body, a descriptive User-Agent. Rate limit per user (for example 30 imports an hour; a simple count of the user's recent recipes is enough).
2. **Extract JSON-LD.** Find every `<script type="application/ld+json">`, parse leniently, and locate the node whose `@type` is or includes `Recipe`. It may sit at the top level, inside an array, or inside `@graph`.
3. **Map schema.org Recipe to our shape.** Handle the common variants: `image` as a string, object or array; `recipeYield` as a number, string ("Serves 4", "4 to 6") or array; `prepTime`, `cookTime`, `totalTime` as ISO 8601 durations (`PT1H15M`); `recipeInstructions` as a string, an array of strings, `HowToStep` objects, or `HowToSection` objects with `itemListElement`; plus `recipeCuisine`, `recipeCategory`, `keywords`, `suitableForDiet`. Decode HTML entities and strip tags.
4. **Parse ingredients** into quantity, unit, name and note. Handle unicode fractions (½ ¼ ¾ ⅓), ranges, "1 x 400g tin", metric and US units. Always keep `raw_text`.
5. **Guess** `aisle` and `is_pantry_staple` from a keyword map (`src/lib/recipes/aisles.ts`, unit tested; pantry staples include salt, black pepper, cooking oils, sugar, plain flour). Guess cuisine, protein and diet tags from schema fields and keywords where possible.
6. **Return a draft; do not save yet.** The client shows an editable review form where the user confirms tags and fixes anything odd, then saves.
7. **If no Recipe JSON-LD is found,** return a clear error and offer manual entry with the URL prefilled.

Always store `source_url` and `source_name`, and show a "View original" link on imported recipes. One URL at a time; never bulk import.

Test fixtures: write 5 or 6 **minimal, hand-written** JSON-LD samples in `tests/fixtures/` that represent the common shapes (top-level Recipe, `@graph`, `HowToSection` instructions, plain-string instructions, missing times, yield as an array). Do not commit copies of third-party pages.

Third-party images: use a plain `<img loading="lazy">` with an `onError` fallback to the placeholder, since image domains are not known in advance.

### Manual entry

Title, servings, times, cuisine, protein, diet tags, ingredients (one per line, parsed live with a preview of how each line was understood), steps (one per line), optional image URL and source URL.

---

## 9. Shopping list and cooking view

### Generation (inside `lock_session`)

- One item per recipe ingredient, with the numeric quantity scaled by `servings / recipe.servings` and stored unrounded.
- Formatting and rounding happen in TypeScript at display time (`src/lib/recipes/format.ts`, unit tested): friendly fractions (1⅓ rather than 1.333); grams and millilitres above 50 rounded to the nearest 5; whole items such as onions or tins rounded **up**, because you cannot buy half an onion.
- Unparsed lines (no quantity) and extra items typed by users show `display_text`, which defaults to the ingredient's `raw_text`.

### List screen

- Grouped by aisle in a sensible walking order (fruit and veg first, frozen last). Pantry staples sit in a collapsed "Check you have" section at the bottom.
- Big tap targets for one-handed use. Tap to tick; ticked items move to the bottom of their section with a strike-through; tap again to untick.
- Realtime sync via a subscription to `shopping_list_items` for the list, with optimistic updates. Show a small initial for who ticked each item, so two people can split up in the shop.
- "Add item" for extras (milk, bin bags).
- **Poor signal:** at minimum, optimistic UI, a visible "Offline, will sync" state and a retry queue kept in memory and mirrored to `localStorage`. Full offline support with a service worker comes later.
- "View recipe" link; when everything is ticked, mark the list completed and offer "Start cooking".

### Cooking view

Ingredients with checkboxes, numbered steps in large text, servings shown, and the screen kept awake with the Screen Wake Lock API where supported (feature-detect it).

---

## 10. Analytics events

Joe is an analytics engineer and the data layer is a major part of this project's story. From Phase 2, log events through a small `track(name, props)` helper (`src/lib/analytics/`) that inserts into `events`. Fire and forget; batching is welcome but optional. Names are `object_action` in snake_case.

| Event | When | Key props |
|---|---|---|
| `app_opened` | app load | `standalone` (installed PWA or browser) |
| `group_created`, `group_joined` | | `group_id`, `method` (code or link) |
| `recipe_imported` | import saved | `source_domain`, `fields_missing` |
| `recipe_import_failed` | | `source_domain`, `reason` |
| `session_created` | | filters, `match_threshold`, `member_count` |
| `card_viewed` | card reaches the top of the deck | `recipe_id`, `deck_position`, `boosted`, `deck_strategy` |
| `card_swiped` | | `recipe_id`, `decision`, `deck_position`, `boosted`, `deck_strategy`, `ms_on_card`, `input` (gesture or button) |
| `match_seen` | user sees the match overlay | `recipe_id`, `cards_swiped_in_session` |
| `session_locked` | | `recipe_id`, `servings`, `matches_count`, `minutes_since_created` |
| `list_item_checked` | | `item_id`, `aisle`, `checked` |
| `list_completed` | | `minutes_since_created` |
| `recipe_opened` | | `recipe_id`, `from` (library, match, list) |

`swipes` holds state; `events` holds behaviour (timing, position, context). Set `deck_strategy` to `boosted_v1` for now so a deck ordering experiment can be added later without changing the schema.

**Later (Joe-led, not now):** an `analytics/` dbt project (dbt-postgres against Supabase) with staging, intermediate and mart layers, for example `fct_swipes`, `fct_sessions` (cards and minutes to first match, outcome), `dim_recipes`, `dim_users`; metrics such as match rate, cards per match, session lock rate, list completion rate and like rate by cuisine or protein; a simulation of deck strategies with synthetic users; and an experiment assigning sessions to deck strategies.

---

## 11. Screens and routes

Design for 390 x 844 (current iPhones) first, check at 375 wide (iPhone SE), support system dark mode, and use `dvh` units rather than `vh`.

- `/` signed out: short landing and sign in. Signed in: home with groups, active sessions, recent lists, and an "Enter invite code" field.
- `/sign-in`: email, then a 6-digit code (see section 12).
- `/onboarding`: display name, then "Add to Home Screen" instructions if not running standalone.
- `/groups/new`, `/groups/[id]` (members, invite code with a share button using the Web Share API, sessions, lists), `/join/[code]`
- `/groups/[id]/sessions/new`: title, filter chips, threshold
- `/sessions/[id]`: the swipe deck. Header: title, filter summary, "needs N of M", presence avatars, matches tray.
- `/sessions/[id]/matches`: matches and near misses
- `/recipes` (search by title, filter chips), `/recipes/new` (tabs: import from URL, manual), `/recipes/[id]`, `/recipes/[id]/edit`, `/recipes/[id]/cook`
- `/lists/[id]`

### The swipe card

- Image or placeholder, title, total time, cuisine, protein, diet badges, ingredient count. Tap to expand an ingredients preview.
- Drag right to like, left to pass, with rotation and a colour hint. Commit when dragged past about 30% of the width or flicked fast enough; animate the card away and scale up the next one.
- Visible like and pass buttons under the card (accessibility and one-handed use), and arrow keys on desktop.
- `touch-action` set so the browser does not scroll or zoom while swiping. Respect `prefers-reduced-motion`.

---

## 12. iPhone PWA specifics (important)

- Web app manifest via Next.js `app/manifest.ts`: name, short name, `display: standalone`, theme and background colours, 192 and 512 icons (including maskable), plus a 180 x 180 `apple-touch-icon`. A simple generated placeholder icon is fine for now.
- `viewport-fit=cover` with `env(safe-area-inset-*)` padding so nothing hides under the notch or the home indicator.
- **Use email one-time codes, not magic links.** A home-screen web app on iOS keeps its storage separate from Safari, and a magic link opens in Safari, so the user would end up signed in in the wrong place. A 6-digit code typed into the installed app avoids this. Configure the Supabase email template to include the token and verify it with `verifyOtp`.
- Supabase's built-in email sender is heavily rate limited and meant for development. That is fine for a handful of users; document in the README how to add custom SMTP later.
- Invite links open in Safari for the same reason, so always support typing the invite code inside the installed app.
- Detect standalone mode (`matchMedia('(display-mode: standalone)')` or `navigator.standalone`) to decide whether to show install instructions.
- iOS Safari has no vibration API; do not rely on haptics.

---

## 13. Security checklist

- RLS on every table, each rule covered by pgTAP tests.
- Secret Supabase key only in server code, guarded with `server-only`.
- SSRF protection and per-user rate limiting on import (section 8).
- Invite codes random, unambiguous and unique; join attempts rate limited.
- Zod validation on every API boundary and form.
- `security definer` functions set `search_path = ''` and check membership explicitly.

---

## 14. Repository layout

```
/
  CLAUDE.md
  README.md
  .env.example
  docs/
    BRIEF.md              this file
    architecture.md       mermaid diagrams: system, ERD, swipe to match sequence
    decisions/            ADRs
    feedback.md           notes from real use
  src/
    app/                  Next.js routes
    components/
    lib/
      supabase/           browser and server clients
      recipes/            jsonld extraction, mapping, ingredient parsing, aisles, scaling
      deck/               client deck state and prefetching
      analytics/          track helper
      vocab.ts            cuisines, proteins, diets, aisles
    types/database.ts     generated by the Supabase CLI
  supabase/
    migrations/
    tests/                pgTAP
    seed.sql
  tests/
    unit/
    e2e/
    fixtures/
  .github/workflows/ci.yml
```

Later additions: `analytics/` (dbt) and possibly `apps/` if a native app arrives.

---

## 15. Phases and acceptance criteria

### Phase 0: foundations

- Next.js, TypeScript, Tailwind and shadcn/ui scaffolded with pnpm; ESLint, Prettier, Vitest and Playwright configured
- Supabase project linked; CLI migrations working; local stack via `supabase start` if Docker is available, otherwise a hosted dev project (ask Joe)
- Email OTP sign in and sign out; onboarding with display name; `profiles` table, signup trigger, RLS and pgTAP test
- PWA manifest, icons and safe-area handling; installable on iPhone
- Deployed to Vercel with environment variables; CI running on PRs
- `CLAUDE.md`, README skeleton, ADR 0001 (PWA over native), ADR 0002 (Supabase)

**Done when:** Joe can open the Vercel URL on his iPhone, add it to his home screen, sign in with a code, set his name, and CI is green.

### Phase 1: recipes

- Migrations for `recipes` and `recipe_ingredients` with vocabulary constraints, RLS and tests
- About 20 original seed recipes
- Library with search and filter chips; recipe detail page
- Manual add and edit with live ingredient parsing preview
- Import from URL with the review step; extractor, mapper, ingredient parser and aisle mapping unit tested against the fixtures

**Done when:** Joe can paste a recipe URL from a mainstream recipe site on his phone, correct the tags, save it, and find it in the library; unit tests cover the extractor and parser edge cases.

### Phase 2: groups, sessions, swiping and matches

- `groups`, `group_members`, helper functions, `create_group`, `join_group`, invite code and link flow, RLS and tests
- `sessions` with filters and threshold; `get_deck`; the swipe card; the swipe trigger with the advisory lock; realtime match overlay; matches tray; deck exhaustion with near misses; presence
- `events` table, `track()` helper, and the section 10 events for everything built so far (including recipe import)
- ADR 0003 (deck ordering and match rule)
- Playwright test with two browser contexts: both users swipe and both see the match

**Done when:** Joe and his partner, on two iPhones in the same group, can start a session, swipe, and both see the match within a couple of seconds.

### Phase 3: lock in, shopping list and cooking view (MVP complete)

- `lock_session` with scaling, aisle grouping and pantry staples
- List screen with realtime ticking, who ticked what, extra items, offline indicator and retry queue
- Cooking view with wake lock
- README: one-paragraph pitch, screenshots or a GIF, architecture diagram, "how matching works", local setup, roadmap

**Done when:** they have used it for a week of real dinners and the feedback is written up in `docs/feedback.md`.

### Later phases (do not build yet, but do not block them)

- **Phase 4, quality of life:** "not tonight" versus "never" (a persistent veto across sessions), undo last swipe, weekly plan mode (match several recipes, one merged list with unit-aware merging), full offline shopping list via a service worker (Serwist or the current recommended option), per-user dietary needs applied automatically to group sessions, "we cooked this" history and ratings.
- **Phase 5, data:** the dbt project, metrics, deck strategy simulation and experiment, a simple in-app stats page.
- **Phase 6, smarter recipes:** LLM-assisted tagging and ingredient normalisation behind a provider interface that accepts any OpenAI-compatible base URL (Joe runs a local llama.cpp server; a hosted model is the alternative); nutrition and macros from a food composition dataset; an optional discovery job that suggests recipe URLs for a person to review and import.
- **Phase 7, beyond recipes:** an item-type abstraction for restaurants and films or TV, and possibly an Expo app.

To keep these cheap: keep session, swipe, deck and match logic independent of recipe fields (it should only need an item id and a candidate query); keep `decision` as `text` with a check constraint so new values are a one-line migration; keep vocabularies in one module.

---

## 16. Questions to ask Joe before starting

1. Final app name, or keep the working title for now?
2. Are the GitHub repo, Supabase project and Vercel account created? Public repo from day one? (Suggested: yes, with "work in progress" in the README.)
3. Is Docker available for a local Supabase stack, or should we develop against a hosted dev project?
4. Which parts does Joe want to write himself? (Suggested: RLS policies, `get_deck`, the match trigger, `lock_session`, and later all dbt models.)
5. Any dietary requirements in the group that should shape the seed recipes?
