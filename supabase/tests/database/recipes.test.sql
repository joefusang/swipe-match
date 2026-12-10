-- Tests for public.recipes and public.recipe_ingredients: the tables, who may read or change
-- what, and the save_recipe function.
--
-- Run with `pnpm db:test`. Everything runs inside one transaction that is rolled back.
-- Acting as a user works as in profiles.test.sql: `set local role` plus request.jwt.claims.
--
-- The tests only ever look at their own fixture rows (by id or title), never at row counts, so
-- they pass whether or not supabase/seed.sql has been loaded.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(74);

-- ---------------------------------------------------------------------------------------------
-- Fixtures (as postgres, which bypasses RLS). The signup trigger creates Alice's and Bob's
-- profiles. Recipe ids: a1... is a seed-style public recipe, a2... is Alice's, a3... is Bob's.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com');

insert into public.recipes (id, owner_id, visibility, title, servings, cuisine, instructions) values
  ('a1111111-1111-1111-1111-111111111111', null, 'public', 'Test seed soup', 2, 'british',
   '{"Heat the stock.","Serve."}'),
  ('a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'private',
   'Alice''s pie', 4, null, '{"Bake."}'),
  ('a3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'private',
   'Bob''s stew', 4, 'french', '{"Stew."}');

insert into public.recipe_ingredients (recipe_id, position, raw_text, quantity, unit, name, aisle)
values
  ('a1111111-1111-1111-1111-111111111111', 1, '500ml stock', 500, 'ml', 'stock', 'tins_jars'),
  ('a2222222-2222-2222-2222-222222222222', 1, '2 apples', 2, null, 'apples', 'fruit_veg'),
  ('a3333333-3333-3333-3333-333333333333', 1, '1kg beef', 1, 'kg', 'beef', 'meat_fish');

-- ---------------------------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------------------------
select has_table('public', 'recipes', 'recipes table exists');
select has_table('public', 'recipe_ingredients', 'recipe_ingredients table exists');
select ok(
  coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.recipes')), false),
  'row level security is enabled on recipes'
);
select ok(
  coalesce((select relrowsecurity from pg_class
            where oid = to_regclass('public.recipe_ingredients')), false),
  'row level security is enabled on recipe_ingredients'
);
select fk_ok('public', 'recipes', 'owner_id', 'public', 'profiles', 'id',
  'a recipe''s owner is a profile');
select fk_ok('public', 'recipe_ingredients', 'recipe_id', 'public', 'recipes', 'id',
  'an ingredient belongs to a recipe');
select has_trigger('public', 'recipes', 'recipes_set_updated_at', 'recipes stamp updated_at');
select has_function('public', 'save_recipe', array['jsonb', 'jsonb', 'uuid'],
  'save_recipe(jsonb, jsonb, uuid) exists');
select ok(
  not coalesce((select prosecdef from pg_proc
                where oid = to_regprocedure('public.save_recipe(jsonb, jsonb, uuid)')), true),
  'save_recipe runs as the caller (not security definer), so RLS still applies'
);
select is(
  (select proconfig from pg_proc where oid = to_regprocedure('public.save_recipe(jsonb, jsonb, uuid)')),
  array['search_path=""'],
  'save_recipe pins search_path to empty'
);

-- ---------------------------------------------------------------------------------------------
-- Check constraints (as postgres, so only the constraints can say no). 23514 = check violated.
-- ---------------------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, cuisine) values ('public', 'X', 1, 'martian')$$,
  '23514', null, 'an unknown cuisine is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, main_protein) values ('public', 'X', 1, 'unicorn')$$,
  '23514', null, 'an unknown protein is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, diet_tags) values ('public', 'X', 1, '{vegan,carnivore}')$$,
  '23514', null, 'an unknown diet tag is refused');
select lives_ok(
  $$insert into public.recipes (visibility, title, servings, cuisine, main_protein, diet_tags)
    values ('public', 'Untagged', 1, null, null, '{}')$$,
  'cuisine and protein may be left empty');
select throws_ok(
  $$insert into public.recipes (owner_id, visibility, title, servings)
    values ('11111111-1111-1111-1111-111111111111', 'public', 'X', 1)$$,
  '23514', null, 'a recipe with an owner cannot be public');
select throws_ok(
  $$insert into public.recipes (owner_id, visibility, title, servings) values (null, 'private', 'X', 1)$$,
  '23514', null, 'a recipe without an owner cannot be private');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings) values ('public', '   ', 1)$$,
  '23514', null, 'a blank title is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings) values ('public', 'X', 0)$$,
  '23514', null, 'zero servings is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, total_minutes) values ('public', 'X', 1, -5)$$,
  '23514', null, 'negative minutes are refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, source_url) values ('public', 'X', 1, 'javascript:alert(1)')$$,
  '23514', null, 'a source URL must be http or https');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, unit, name)
    values ('a1111111-1111-1111-1111-111111111111', 9, '1 bucket water', 'bucket', 'water')$$,
  '23514', null, 'an unknown unit is refused');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name, aisle)
    values ('a1111111-1111-1111-1111-111111111111', 9, 'water', 'water', 'garage')$$,
  '23514', null, 'an unknown aisle is refused');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, quantity, quantity_max, name)
    values ('a1111111-1111-1111-1111-111111111111', 9, '3-2 eggs', 3, 2, 'eggs')$$,
  '23514', null, 'a range must not run backwards');
-- 23505 = unique violation.
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name)
    values ('a1111111-1111-1111-1111-111111111111', 1, 'salt', 'salt')$$,
  '23505', null, 'two ingredients cannot share a position');

-- Size limits. The app checks these too, but a signed-in user can call the database API directly
-- with their own token and skip the app, so the database is where the limits have to hold.
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, description)
    values ('public', 'X', 1, repeat('a', 2001))$$,
  '23514', null, 'a description over 2,000 characters is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, source_name)
    values ('public', 'X', 1, repeat('a', 201))$$,
  '23514', null, 'a source name over 200 characters is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, source_url)
    values ('public', 'X', 1, 'https://example.com/' || repeat('a', 2000))$$,
  '23514', null, 'a source link over 2,000 characters is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, image_url)
    values ('public', 'X', 1, 'https://example.com/' || repeat('a', 2000))$$,
  '23514', null, 'an image link over 2,000 characters is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, instructions)
    values ('public', 'X', 1, array_fill('Stir.'::text, array[101]))$$,
  '23514', null, 'more than 100 steps is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, instructions)
    values ('public', 'X', 1, array[repeat('a', 2001)])$$,
  '23514', null, 'a step over 2,000 characters is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, instructions)
    values ('public', 'X', 1, array['Stir.', '   '])$$,
  '23514', null, 'a blank step is refused');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings, instructions)
    values ('public', 'X', 1, array['Stir.', null])$$,
  '23514', null, 'a missing (null) step is refused');
select lives_ok(
  $$insert into public.recipes (id, visibility, title, servings, description, source_name, instructions)
    values ('a4444444-4444-4444-4444-444444444444', 'public', 'At the limits', 1, repeat('a', 2000),
            repeat('a', 200), array_fill(repeat('a', 2000), array[100]))$$,
  'text right at every limit is accepted');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name)
    values ('a4444444-4444-4444-4444-444444444444', 101, 'salt', 'salt')$$,
  '23514', null, 'a 101st ingredient is refused (positions stop at 100)');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name, note)
    values ('a4444444-4444-4444-4444-444444444444', 1, 'salt', 'salt', repeat('a', 501))$$,
  '23514', null, 'an ingredient note over 500 characters is refused');
select lives_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name, note)
    values ('a4444444-4444-4444-4444-444444444444', 100, 'salt', 'salt', repeat('a', 500))$$,
  'a 100th ingredient with a 500-character note is accepted');
select ok(
  not has_function_privilege('anon', 'public.steps_within_limits(text[])', 'execute')
    and has_function_privilege('authenticated', 'public.steps_within_limits(text[])', 'execute'),
  'only signed-in users can run the steps check (writers need it; visitors can''t write)');

-- ---------------------------------------------------------------------------------------------
-- Signed out (anon): nothing. 42501 = insufficient privilege.
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok('select * from public.recipes', '42501', null,
  'signed-out visitors cannot read recipes');
select throws_ok('select * from public.recipe_ingredients', '42501', null,
  'signed-out visitors cannot read ingredients');
select throws_ok(
  $$select public.save_recipe('{"title": "X", "servings": 1}', '[]')$$,
  '42501', null, 'signed-out visitors cannot call save_recipe');

reset role;

-- ---------------------------------------------------------------------------------------------
-- Signed in as Alice: reading
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select results_eq(
  $$select id from public.recipes
    where id in ('a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222',
                 'a3333333-3333-3333-3333-333333333333')
    order by id$$,
  array['a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222']::uuid[],
  'a user sees public recipes and their own, not someone else''s private ones'
);
select results_eq(
  $$select distinct recipe_id from public.recipe_ingredients
    where recipe_id in ('a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222',
                        'a3333333-3333-3333-3333-333333333333')
    order by recipe_id$$,
  array['a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222']::uuid[],
  'ingredients are visible exactly when their recipe is'
);

-- ---------------------------------------------------------------------------------------------
-- Signed in as Alice: writing her own recipes
-- ---------------------------------------------------------------------------------------------
select lives_ok(
  $$insert into public.recipes (title, servings) values ('Alice''s new recipe', 2)$$,
  'a user can add a recipe');
select is(
  (select owner_id from public.recipes where title = 'Alice''s new recipe'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'a new recipe belongs to whoever added it');
select is(
  (select visibility from public.recipes where title = 'Alice''s new recipe'),
  'private',
  'a new recipe is private');
select lives_ok(
  $$update public.recipes set title = 'Alice''s apple pie'
    where id = 'a2222222-2222-2222-2222-222222222222'$$,
  'a user can edit their own recipe');
select lives_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name)
    values ('a2222222-2222-2222-2222-222222222222', 2, 'pastry', 'pastry')$$,
  'a user can add ingredients to their own recipe');

-- Column grants: these columns are not the user's to set.
select throws_ok(
  $$insert into public.recipes (owner_id, title, servings)
    values ('22222222-2222-2222-2222-222222222222', 'Framed', 1)$$,
  '42501', null, 'a user cannot add a recipe in someone else''s name');
select throws_ok(
  $$insert into public.recipes (visibility, title, servings) values ('public', 'For everyone', 1)$$,
  '42501', null, 'a user cannot add a public recipe');
select throws_ok(
  $$update public.recipes set owner_id = '22222222-2222-2222-2222-222222222222'
    where id = 'a2222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'a user cannot give their recipe away');
select throws_ok(
  $$update public.recipes set visibility = 'public'
    where id = 'a2222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'a user cannot make their recipe public');

-- ---------------------------------------------------------------------------------------------
-- Signed in as Alice: other people's recipes and the seed recipes
-- ---------------------------------------------------------------------------------------------
-- RLS hides rows Alice may not change, so these match nothing rather than erroring.
select is_empty(
  $$update public.recipes set title = 'Hacked'
    where id = 'a3333333-3333-3333-3333-333333333333' returning id$$,
  'a user cannot edit someone else''s recipe');
select is_empty(
  $$update public.recipes set title = 'Hacked'
    where id = 'a1111111-1111-1111-1111-111111111111' returning id$$,
  'a user cannot edit a seed recipe');
select is_empty(
  $$delete from public.recipes where id = 'a3333333-3333-3333-3333-333333333333' returning id$$,
  'a user cannot delete someone else''s recipe');
select is_empty(
  $$delete from public.recipes where id = 'a1111111-1111-1111-1111-111111111111' returning id$$,
  'a user cannot delete a seed recipe');
select is_empty(
  $$delete from public.recipe_ingredients
    where recipe_id = 'a1111111-1111-1111-1111-111111111111' returning id$$,
  'a user cannot delete a seed recipe''s ingredients');
-- An insert that RLS refuses is an error, also 42501.
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name)
    values ('a3333333-3333-3333-3333-333333333333', 2, 'poison', 'poison')$$,
  '42501', null, 'a user cannot add ingredients to someone else''s recipe');
select throws_ok(
  $$insert into public.recipe_ingredients (recipe_id, position, raw_text, name)
    values ('a1111111-1111-1111-1111-111111111111', 2, 'poison', 'poison')$$,
  '42501', null, 'a user cannot add ingredients to a seed recipe');

-- ---------------------------------------------------------------------------------------------
-- Signed in as Alice: save_recipe
-- ---------------------------------------------------------------------------------------------
select ok(
  public.save_recipe(
    '{"title": "Saved by function", "servings": 2, "cuisine": "british",
      "diet_tags": ["vegetarian"], "instructions": ["Chop.", "Cook."]}',
    '[{"raw_text": "1 onion", "quantity": 1, "name": "onion", "aisle": "fruit_veg"},
      {"raw_text": "2 cloves garlic", "quantity": 2, "unit": "clove", "name": "garlic",
       "aisle": "fruit_veg"}]'
  ) is not null,
  'save_recipe creates a recipe and returns its id');
select results_eq(
  $$select ri.position, ri.name from public.recipe_ingredients ri
    join public.recipes r on r.id = ri.recipe_id
    where r.title = 'Saved by function' order by ri.position$$,
  $$values (1, 'onion'::text), (2, 'garlic'::text)$$,
  'save_recipe stores the ingredients in the order given');
select is(
  (select owner_id from public.recipes where title = 'Saved by function'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'a recipe saved by save_recipe belongs to the caller');
select is(
  (select diet_tags from public.recipes where title = 'Saved by function'),
  array['vegetarian'],
  'save_recipe stores arrays such as diet tags');
select lives_ok(
  $$select public.save_recipe(
      '{"title": "Saved and edited", "servings": 3, "instructions": ["Simmer."]}',
      '[{"raw_text": "1 leek", "quantity": 1, "name": "leek", "aisle": "fruit_veg"}]',
      (select id from public.recipes where title = 'Saved by function'))$$,
  'save_recipe edits the caller''s own recipe');
select results_eq(
  $$select ri.position, ri.name from public.recipe_ingredients ri
    join public.recipes r on r.id = ri.recipe_id
    where r.title = 'Saved and edited' order by ri.position$$,
  $$values (1, 'leek'::text)$$,
  'editing replaces the old ingredients');
select throws_ok(
  $$select public.save_recipe(
      '{"title": "Half saved", "servings": 3}',
      '[{"raw_text": "1 bucket water", "quantity": 1, "unit": "bucket", "name": "water"}]',
      (select id from public.recipes where title = 'Saved and edited'))$$,
  '23514', null, 'a bad ingredient makes the whole save fail');
select results_eq(
  $$select r.title, ri.name from public.recipes r
    join public.recipe_ingredients ri on ri.recipe_id = r.id
    where r.title in ('Saved and edited', 'Half saved')$$,
  $$values ('Saved and edited'::text, 'leek'::text)$$,
  'after a failed save the recipe and its ingredients are unchanged');
-- P0002 = "no data found": the function's own error for a recipe you cannot edit.
select throws_ok(
  $$select public.save_recipe('{"title": "Hijacked", "servings": 1}', '[]',
      'a3333333-3333-3333-3333-333333333333')$$,
  'P0002', null, 'save_recipe refuses to edit someone else''s recipe');
select throws_ok(
  $$select public.save_recipe('{"title": "Hijacked", "servings": 1}', '[]',
      'a1111111-1111-1111-1111-111111111111')$$,
  'P0002', null, 'save_recipe refuses to edit a seed recipe');

select results_eq(
  $$delete from public.recipes where id = 'a2222222-2222-2222-2222-222222222222' returning id$$,
  array['a2222222-2222-2222-2222-222222222222']::uuid[],
  'a user can delete their own recipe');

reset role;

-- ---------------------------------------------------------------------------------------------
-- Back as postgres: check what Alice could not see
-- ---------------------------------------------------------------------------------------------
select is_empty(
  $$select 1 from public.recipe_ingredients where recipe_id = 'a2222222-2222-2222-2222-222222222222'$$,
  'deleting a recipe deletes its ingredients');
select results_eq(
  $$select r.title, ri.name from public.recipes r
    join public.recipe_ingredients ri on ri.recipe_id = r.id
    where r.id = 'a3333333-3333-3333-3333-333333333333'$$,
  $$values ('Bob''s stew'::text, 'beef'::text)$$,
  'Bob''s recipe and ingredients are untouched');
select results_eq(
  $$select r.title, count(ri.id)::int from public.recipes r
    join public.recipe_ingredients ri on ri.recipe_id = r.id
    where r.id = 'a1111111-1111-1111-1111-111111111111' group by r.title$$,
  $$values ('Test seed soup'::text, 1)$$,
  'the seed recipe and its ingredients are untouched');

-- updated_at: now() is fixed for the whole transaction, so backdate it first, then edit.
update public.recipes set updated_at = '2000-01-01' where id = 'a3333333-3333-3333-3333-333333333333';
update public.recipes set title = 'Bob''s beef stew' where id = 'a3333333-3333-3333-3333-333333333333';
select isnt(
  (select updated_at from public.recipes where id = 'a3333333-3333-3333-3333-333333333333'),
  '2000-01-01'::timestamptz,
  'editing a recipe moves updated_at');

select throws_ok(
  $$insert into public.recipes (owner_id, visibility, title, servings, source_url) values
    ('22222222-2222-2222-2222-222222222222', 'private', 'Copy 1', 1, 'https://example.com/r'),
    ('22222222-2222-2222-2222-222222222222', 'private', 'Copy 2', 1, 'https://example.com/r')$$,
  '23505', null, 'one person cannot save the same source URL twice');

select * from finish();
rollback;
