-- Tests for public.profiles: the table, the signup trigger and who may read or change what.
--
-- Run with `pnpm db:test` (needs `pnpm db:start`). The whole file runs inside one transaction
-- that is rolled back at the end, so it leaves no data behind.
--
-- Written before the migration exists, so they fail first. The spec is in
-- supabase/migrations/20261209191016_profiles.sql.
--
-- How "acting as a user" works: PostgREST (Supabase's API) runs every request as the database
-- role `anon` or `authenticated`, and puts the user's verified token in the setting
-- request.jwt.claims. auth.uid() reads the user id ("sub") from there. The tests do the same
-- by hand with `set local role` and set_config.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(34);

-- ---------------------------------------------------------------------------------------------
-- Fixtures. Inserting into auth.users is what Supabase Auth does at sign-up, so this fires the
-- signup trigger. The tests run as `postgres`, which bypasses RLS, so setup is unrestricted.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com'),
  ('33333333-3333-3333-3333-333333333333',
   'a-very-long-email-address-that-goes-on-and-on-and-on@example.com');

-- ---------------------------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------------------------
select has_table('public', 'profiles', 'profiles table exists');
select col_is_pk('public', 'profiles', 'id', 'id is the primary key');
select fk_ok('public', 'profiles', 'id', 'auth', 'users', 'id', 'id references auth.users');
select col_type_is('public', 'profiles', 'display_name', 'text', 'display_name is text');
select col_not_null('public', 'profiles', 'display_name', 'display_name is required');
select col_type_is('public', 'profiles', 'onboarded_at', 'timestamp with time zone',
  'onboarded_at is a timestamptz');
select col_is_null('public', 'profiles', 'onboarded_at', 'onboarded_at may be null');
select col_not_null('public', 'profiles', 'created_at', 'created_at is required');
select col_default_is('public', 'profiles', 'created_at', 'now()', 'created_at defaults to now()');
select ok(
  coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.profiles')), false),
  'row level security is enabled'
);

-- ---------------------------------------------------------------------------------------------
-- Signup trigger
-- ---------------------------------------------------------------------------------------------
select has_trigger('auth', 'users', 'on_auth_user_created', 'auth.users has the signup trigger');
select ok(
  coalesce((select prosecdef from pg_proc
            where oid = to_regprocedure('public.handle_new_user()')), false),
  'handle_new_user is security definer'
);
select is(
  (select proconfig from pg_proc where oid = to_regprocedure('public.handle_new_user()')),
  array['search_path=""'],
  'handle_new_user pins search_path to empty'
);
select results_eq(
  $$select id from public.profiles
    where id in ('11111111-1111-1111-1111-111111111111',
                 '22222222-2222-2222-2222-222222222222',
                 '33333333-3333-3333-3333-333333333333')
    order by id$$,
  array['11111111-1111-1111-1111-111111111111',
        '22222222-2222-2222-2222-222222222222',
        '33333333-3333-3333-3333-333333333333']::uuid[],
  'signing up creates one profile per user'
);
select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'alice',
  'the placeholder name is the part of the email before the @'
);
select is(
  (select char_length(display_name) from public.profiles
   where id = '33333333-3333-3333-3333-333333333333'),
  40,
  'a long placeholder name is cut to 40 characters'
);
select ok(
  (select onboarded_at is null from public.profiles
   where id = '11111111-1111-1111-1111-111111111111'),
  'a new profile is not onboarded yet'
);

-- ---------------------------------------------------------------------------------------------
-- Signed out (role anon): no access at all. 42501 is Postgres's "insufficient privilege".
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok('select * from public.profiles', '42501', null,
  'signed-out visitors cannot read profiles');
select throws_ok($$update public.profiles set display_name = 'x'$$, '42501', null,
  'signed-out visitors cannot change profiles');

reset role;

-- ---------------------------------------------------------------------------------------------
-- Signed in as Alice
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select results_eq(
  'select id from public.profiles',
  array['11111111-1111-1111-1111-111111111111']::uuid[],
  'a user sees only their own profile'
);
select lives_ok(
  $$update public.profiles set display_name = 'Alice'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  'a user can rename themselves'
);
select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice',
  'the new name is saved'
);
select lives_ok(
  $$update public.profiles set onboarded_at = now()
    where id = '11111111-1111-1111-1111-111111111111'$$,
  'a user can mark themselves as onboarded'
);
-- RLS hides Bob's row from Alice, so this update quietly matches nothing rather than erroring.
select is_empty(
  $$update public.profiles set display_name = 'Hacked'
    where id = '22222222-2222-2222-2222-222222222222' returning id$$,
  'a user cannot rename someone else'
);
select throws_ok(
  $$update public.profiles set id = '44444444-4444-4444-4444-444444444444'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null,
  'a user cannot change their own id'
);
select throws_ok(
  $$update public.profiles set created_at = now()
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null,
  'a user cannot change created_at'
);
select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('44444444-4444-4444-4444-444444444444', 'Mallory')$$,
  '42501', null,
  'a user cannot create a profile directly (only the signup trigger can)'
);
select throws_ok(
  $$delete from public.profiles where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null,
  'a user cannot delete a profile'
);

-- 23514 is Postgres's "check constraint violated".
select throws_ok(
  $$update public.profiles set display_name = ''
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null,
  'an empty name is rejected'
);
select throws_ok(
  $$update public.profiles set display_name = '   '
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null,
  'a name of only spaces is rejected'
);
select throws_ok(
  $$update public.profiles set display_name = repeat('x', 41)
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null,
  'a name over 40 characters is rejected'
);
select lives_ok(
  $$update public.profiles set display_name = repeat('x', 40)
    where id = '11111111-1111-1111-1111-111111111111'$$,
  'a 40-character name is accepted'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- Back as postgres: check what Alice could not see
-- ---------------------------------------------------------------------------------------------
select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'bob',
  'Bob''s name was not changed by Alice'
);

delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
select is_empty(
  $$select 1 from public.profiles where id = '22222222-2222-2222-2222-222222222222'$$,
  'deleting a user also deletes their profile'
);

select * from finish();
rollback;
