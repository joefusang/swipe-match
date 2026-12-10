-- recipes and recipe_ingredients: the recipe library.
--
-- Tests: supabase/tests/database/recipes.test.sql (written first, before this file).
-- The vocabularies in the check constraints below mirror src/lib/vocab.ts, and
-- tests/unit/vocab-sync.test.ts fails if the two ever disagree.

-- ---------------------------------------------------------------------------------------------
-- 1. A reusable trigger function that stamps updated_at on every edit
-- ---------------------------------------------------------------------------------------------
-- Not security definer: it only changes the row being written, with the writer's own rights.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Only triggers should run this.
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 1b. A helper for the method's check constraint below
-- ---------------------------------------------------------------------------------------------
-- A check constraint can't contain a sub-query, so "every step is 1 to 2,000 characters" needs a
-- function. immutable: the same steps always give the same answer, which Postgres assumes of
-- anything used in a check. A null step counts as invalid (`step is not null`), and an empty list
-- is valid (bool_and over no rows is null, hence the coalesce).
--
-- A check runs with the rights of whoever is writing, so signed-in users need to be able to run
-- it. Signed-out visitors can't write recipes, so they don't.
create function public.steps_within_limits(steps text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(step is not null and char_length(btrim(step)) between 1 and 2000), true)
  from unnest(steps) as step;
$$;

revoke execute on function public.steps_within_limits(text[]) from public, anon;
grant execute on function public.steps_within_limits(text[]) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. recipes
-- ---------------------------------------------------------------------------------------------
create table public.recipes (
  id uuid primary key default gen_random_uuid(),

  -- Null means a seed recipe. The default fills in whoever is signed in, so the app never
  -- sends an owner (and is not allowed to: see the grants below).
  owner_id uuid default auth.uid() references public.profiles (id) on delete cascade,

  -- public: every signed-in user can read it (seed recipes). private: only the owner, and from
  -- Phase 2 anyone who shares a group with them.
  visibility text not null default 'private',

  title text not null,
  description text,
  image_url text,
  source_url text,
  source_name text,
  servings int not null,
  prep_minutes int,
  cook_minutes int,
  total_minutes int,
  cuisine text,
  main_protein text,
  diet_tags text[] not null default '{}',
  -- Ordered steps. Postgres arrays keep their order.
  instructions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint recipes_visibility_check check (visibility in ('public', 'private')),

  -- Seed recipes (no owner) are public; everyone else's are private. So users cannot publish to
  -- everyone. Allowing that later means relaxing this one line.
  constraint recipes_owner_visibility_check check ((owner_id is null) = (visibility = 'public')),

  constraint recipes_title_length check (
    title = btrim(title) and char_length(title) between 1 and 200
  ),
  constraint recipes_servings_range check (servings between 1 and 100),
  -- A check passes when it evaluates to null, so a missing time (null) is allowed.
  constraint recipes_minutes_range check (
    prep_minutes between 0 and 1440
    and cook_minutes between 0 and 1440
    and total_minutes between 0 and 1440
  ),
  constraint recipes_source_url_format check (source_url ~ '^https?://'),
  constraint recipes_image_url_format check (image_url ~ '^https?://'),

  -- Size limits, the same as the app's (src/lib/recipes/schemas.ts). The app's checks can be
  -- skipped by calling the database API directly, so these are the ones that count. With a null
  -- column the comparison is null, which passes, so empty optional fields are fine.
  constraint recipes_text_lengths check (
    char_length(description) <= 2000
    and char_length(source_name) <= 200
    and char_length(source_url) <= 2000
    and char_length(image_url) <= 2000
  ),
  constraint recipes_instructions_limits check (
    cardinality(instructions) <= 100 and public.steps_within_limits(instructions)
  ),

  -- Vocabularies (src/lib/vocab.ts). `in (...)` with a null cuisine is null, so "not set" passes.
  constraint recipes_cuisine_check check (cuisine in (
    'british', 'italian', 'french', 'spanish', 'greek', 'middle_eastern', 'north_african',
    'indian', 'thai', 'chinese', 'japanese', 'korean', 'vietnamese', 'mexican', 'caribbean',
    'american', 'other'
  )),
  constraint recipes_main_protein_check check (main_protein in (
    'chicken', 'beef', 'pork', 'lamb', 'fish', 'seafood', 'tofu', 'tempeh', 'seitan',
    'beans_legumes', 'eggs', 'cheese', 'mixed', 'none'
  )),
  -- <@ means "is contained by": every tag must be one of these.
  constraint recipes_diet_tags_check check (diet_tags <@ array[
    'vegetarian', 'vegan', 'pescatarian', 'gluten_free', 'dairy_free'
  ]::text[]),

  -- Importing the same page twice finds the existing recipe instead. Nulls never clash, so seed
  -- recipes (no owner) and hand-typed recipes (no URL) are unaffected.
  constraint recipes_owner_source_url_unique unique (owner_id, source_url)
);

-- Foreign keys are not indexed automatically. This one is used by every "my recipes" filter
-- and by the RLS policies below.
create index recipes_owner_id_idx on public.recipes (owner_id);

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- 3. recipe_ingredients
-- ---------------------------------------------------------------------------------------------
create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position int not null,

  -- The line exactly as written. Always kept, so a parsing mistake never loses information.
  raw_text text not null,

  -- What the parser understood. quantity_max is for ranges such as "2 to 3".
  quantity numeric,
  quantity_max numeric,
  unit text,
  name text not null,
  note text,

  aisle text not null default 'other',
  is_pantry_staple boolean not null default false,

  -- Also an index on (recipe_id, position), which covers "ingredients of this recipe" lookups.
  constraint recipe_ingredients_position_unique unique (recipe_id, position),
  -- Positions are unique per recipe, so stopping them at 100 also caps a recipe at 100
  -- ingredients: a limit across rows that a check on one row couldn't otherwise express.
  constraint recipe_ingredients_position_check check (position between 1 and 100),
  constraint recipe_ingredients_raw_text_length check (char_length(btrim(raw_text)) between 1 and 500),
  constraint recipe_ingredients_name_length check (char_length(btrim(name)) between 1 and 200),
  constraint recipe_ingredients_note_length check (char_length(note) <= 500),
  constraint recipe_ingredients_quantity_check check (quantity >= 0),
  constraint recipe_ingredients_quantity_max_check check (
    quantity_max is null or (quantity is not null and quantity_max >= quantity)
  ),
  constraint recipe_ingredients_unit_check check (unit in (
    'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'clove', 'tin', 'pinch', 'bunch', 'piece'
  )),
  constraint recipe_ingredients_aisle_check check (aisle in (
    'fruit_veg', 'meat_fish', 'dairy_eggs', 'chilled', 'bakery', 'tins_jars', 'dry_goods',
    'herbs_spices', 'oils_sauces', 'frozen', 'drinks', 'other'
  ))
);

-- ---------------------------------------------------------------------------------------------
-- 4. Permissions, layer one: grants (which commands and columns a role may use at all)
-- ---------------------------------------------------------------------------------------------
revoke all on public.recipes, public.recipe_ingredients from anon, authenticated;

-- Column lists leave out id, owner_id, visibility and the timestamps. Those come from defaults
-- and the trigger, so a user cannot put a recipe in someone else's name, make it public, or
-- change who owns it.
grant select, delete on public.recipes to authenticated;
grant insert (
  title, description, image_url, source_url, source_name, servings, prep_minutes, cook_minutes,
  total_minutes, cuisine, main_protein, diet_tags, instructions
) on public.recipes to authenticated;
grant update (
  title, description, image_url, source_url, source_name, servings, prep_minutes, cook_minutes,
  total_minutes, cuisine, main_protein, diet_tags, instructions
) on public.recipes to authenticated;

-- Ingredients are never edited in place: save_recipe deletes and re-inserts them.
grant select, delete on public.recipe_ingredients to authenticated;
grant insert (
  recipe_id, position, raw_text, quantity, quantity_max, unit, name, note, aisle,
  is_pantry_staple
) on public.recipe_ingredients to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. Permissions, layer two: Row Level Security (which rows)
-- ---------------------------------------------------------------------------------------------
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;

-- Phase 2 widens this with `or public.shares_group_with(owner_id)`.
create policy "Recipes are readable if public or yours"
  on public.recipes
  for select
  to authenticated
  using (visibility = 'public' or owner_id = (select auth.uid()));

-- The grants already stop users setting owner_id or visibility. This policy says the same thing
-- again, so the rule still holds if a grant is ever loosened by mistake.
create policy "Users can add their own private recipes"
  on public.recipes
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()) and visibility = 'private');

create policy "Users can update their own recipes"
  on public.recipes
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Users can delete their own recipes"
  on public.recipes
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- The sub-select on recipes is itself filtered by the recipes policies above, so an ingredient is
-- readable exactly when its recipe is. Phase 2's wider recipe rule then applies here for free.
create policy "Ingredients are readable if their recipe is"
  on public.recipe_ingredients
  for select
  to authenticated
  using (exists (select 1 from public.recipes r where r.id = recipe_id));

create policy "Users can add ingredients to their own recipes"
  on public.recipe_ingredients
  for insert
  to authenticated
  with check (exists (
    select 1 from public.recipes r where r.id = recipe_id and r.owner_id = (select auth.uid())
  ));

create policy "Users can delete ingredients from their own recipes"
  on public.recipe_ingredients
  for delete
  to authenticated
  using (exists (
    select 1 from public.recipes r where r.id = recipe_id and r.owner_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------------------------------
-- 6. save_recipe: write a recipe and its ingredients in one go
-- ---------------------------------------------------------------------------------------------
-- The app saves through this function rather than two separate inserts. A function call is a
-- single statement, so if any part fails (say, an ingredient breaks a check constraint) the whole
-- save is undone: no recipe is ever left half-saved or without its ingredients.
--
-- Not security definer: it runs with the caller's rights, so every grant and RLS policy above
-- still applies. It adds convenience, not permissions.
--
-- p_recipe:      {"title": ..., "servings": ..., "diet_tags": [...], "instructions": [...], ...}
-- p_ingredients: [{"raw_text": ..., "quantity": ..., "unit": ..., "name": ..., ...}, ...]
--                Positions come from the array order (1, 2, 3, ...).
-- p_recipe_id:   null to add a new recipe; an id to replace one of your own.
create function public.save_recipe(
  p_recipe jsonb,
  p_ingredients jsonb,
  p_recipe_id uuid default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  -- jsonb_populate_record turns the JSON object into a typed recipes row: each key fills the
  -- column of the same name, JSON arrays become Postgres arrays, and missing keys become null.
  v_recipe public.recipes := jsonb_populate_record(null::public.recipes, p_recipe);
  v_id uuid;
begin
  if p_recipe_id is null then
    insert into public.recipes (
      title, description, image_url, source_url, source_name, servings, prep_minutes,
      cook_minutes, total_minutes, cuisine, main_protein, diet_tags, instructions
    )
    values (
      v_recipe.title, v_recipe.description, v_recipe.image_url, v_recipe.source_url,
      v_recipe.source_name, v_recipe.servings, v_recipe.prep_minutes, v_recipe.cook_minutes,
      v_recipe.total_minutes, v_recipe.cuisine, v_recipe.main_protein,
      coalesce(v_recipe.diet_tags, '{}'), coalesce(v_recipe.instructions, '{}')
    )
    returning id into v_id;
  else
    update public.recipes
    set
      title = v_recipe.title,
      description = v_recipe.description,
      image_url = v_recipe.image_url,
      source_url = v_recipe.source_url,
      source_name = v_recipe.source_name,
      servings = v_recipe.servings,
      prep_minutes = v_recipe.prep_minutes,
      cook_minutes = v_recipe.cook_minutes,
      total_minutes = v_recipe.total_minutes,
      cuisine = v_recipe.cuisine,
      main_protein = v_recipe.main_protein,
      diet_tags = coalesce(v_recipe.diet_tags, '{}'),
      instructions = coalesce(v_recipe.instructions, '{}')
    where id = p_recipe_id
    returning id into v_id;

    -- RLS hides recipes you may not edit, so the update matched nothing. Say so, rather than
    -- quietly saving nothing.
    if v_id is null then
      raise exception 'Recipe % does not exist or is not yours', p_recipe_id
        using errcode = 'P0002'; -- no_data_found
    end if;

    delete from public.recipe_ingredients where recipe_id = v_id;
  end if;

  -- with ordinality numbers the array elements 1, 2, 3, ... which become the positions.
  insert into public.recipe_ingredients (
    recipe_id, position, raw_text, quantity, quantity_max, unit, name, note, aisle,
    is_pantry_staple
  )
  select
    v_id,
    item.position,
    item.value ->> 'raw_text',
    (item.value ->> 'quantity')::numeric,
    (item.value ->> 'quantity_max')::numeric,
    item.value ->> 'unit',
    item.value ->> 'name',
    item.value ->> 'note',
    coalesce(item.value ->> 'aisle', 'other'),
    coalesce((item.value ->> 'is_pantry_staple')::boolean, false)
  from jsonb_array_elements(p_ingredients) with ordinality as item(value, position);

  return v_id;
end;
$$;

-- Postgres lets everyone run new functions by default. Signed-in users only.
revoke execute on function public.save_recipe(jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_recipe(jsonb, jsonb, uuid) to authenticated;
