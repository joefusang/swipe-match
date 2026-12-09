-- profiles: one row per person, holding what other group members are allowed to see.
--
-- Tests: supabase/tests/database/profiles.test.sql (written first, before this file).
-- Loop: `pnpm db:reset && pnpm db:test`. db:reset rebuilds the local database from every
-- migration, so this file re-runs each time.

-- ---------------------------------------------------------------------------------------------
-- 1. The table
-- ---------------------------------------------------------------------------------------------
create table public.profiles (
  -- Same id as the sign-in account. Deleting the account deletes the profile with it.
  id uuid primary key references auth.users (id) on delete cascade,

  display_name text not null,

  -- Null until the person finishes onboarding. The app sends them to /onboarding while it is
  -- null, and the gap from created_at gives a free "time to onboard" figure later.
  onboarded_at timestamptz,

  created_at timestamptz not null default now(),

  -- Names are stored already trimmed (the app trims before saving) and are 1 to 40
  -- characters. So '', '   ', ' Joe' and 41 characters are all refused.
  constraint profiles_display_name_length check (
    display_name = btrim(display_name)
    and char_length(display_name) between 1 and 40
  )
);

-- ---------------------------------------------------------------------------------------------
-- 2. Create a profile whenever someone signs up
-- ---------------------------------------------------------------------------------------------
-- Supabase Auth inserts into auth.users the first time an email address signs in. This trigger
-- adds the matching profile in the same transaction, so a user never exists without one.
--
-- security definer: the function runs with its owner's rights, not the caller's. The caller is
-- Supabase Auth's own database role, which has no rights on public.profiles.
--
-- set search_path = '': with definer rights, an unqualified name could be resolved to a
-- look-alike table someone planted in another schema. An empty search path means every name
-- must say its schema (public.profiles), so there is nothing to hijack.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    -- Placeholder until onboarding: the part of the email before the @, cut to 40 characters
    -- so it always passes the check above. If there is ever no email (phone or anonymous
    -- sign-in, both off today), use a fixed placeholder rather than failing the sign-up.
    coalesce(nullif(left(split_part(new.email, '@', 1), 40), ''), 'New member')
  );
  return new;
end;
$$;

-- Only the trigger should run this. Postgres lets everyone execute new functions by default.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------------------------
-- 3. Permissions, layer one: grants (which commands a role may run at all)
-- ---------------------------------------------------------------------------------------------
-- Supabase grants every new table in public to anon (signed out) and authenticated (signed in).
-- Start from nothing, then add back only what the app needs.
revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;

-- The column list is what stops anyone changing id or created_at. There is no insert grant
-- (only the trigger creates profiles) and no delete grant (deleting the account cascades).
grant update (display_name, onboarded_at) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Permissions, layer two: Row Level Security (which rows those commands can touch)
-- ---------------------------------------------------------------------------------------------
alter table public.profiles enable row level security;

-- (select auth.uid()) rather than auth.uid(): wrapped in a sub-select, Postgres works out the
-- signed-in user's id once per query instead of once per row.

-- Your own row only. Phase 2 widens this to people who share a group with you.
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- using: which existing rows you may target. with check: what the row may look like after.
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
