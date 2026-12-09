-- Seed recipes: 20 original home-cooking recipes that every signed-in user can browse.
--
-- Loaded by `pnpm db:reset` locally, and on the hosted database with
-- `supabase db push --remote --include-seed`. Safe to run again: every recipe has a fixed id, and
-- running the file updates rows in place rather than adding copies. Anything that points at a
-- seed recipe or ingredient (a swipe, a shopping list) keeps working.
--
-- Rules for these recipes:
-- - No peanuts in any form: someone in the group is allergic. tests/unit/seed.test.ts runs every
--   line through the same check the app uses for its warning (src/lib/recipes/allergens.ts).
-- - Diet tags name the most specific diet: a vegan dish is tagged vegan, not also vegetarian or
--   dairy-free. The library's filters count vegan as vegetarian, and so on.
-- - Gluten-free is only claimed when no ingredient usually contains gluten. Stock, soy sauce,
--   pasta, couscous, bread and breadcrumbs all rule it out.
-- - Owners and visibility: seed recipes have no owner, which the schema requires to be public.
--
-- The ingredient columns (quantity, unit, name, note, aisle, pantry staple) are what the app's own
-- parser makes of each line (src/lib/recipes/ingredients.ts and aisles.ts), checked by hand.

-- 1. Recipes. On a re-run, existing rows are updated (matched on id).
insert into public.recipes (
  id, owner_id, visibility,
  title,
  description,
  servings, prep_minutes, cook_minutes, total_minutes, cuisine, main_protein, diet_tags,
  instructions
)
values
  (
    '5eed0000-0000-4000-8000-000000000001', null, 'public',
    'Cottage pie with cheddar mash',
    'Slow-simmered beef and vegetables under a buttery mash with a crisp cheese top.',
    4, 20, 55, 75, 'british', 'beef', '{}',
    array[
      'Heat the oil in a large pan over a high heat and brown the mince in two batches, breaking it up with a spoon. Tip it onto a plate.',
      'Turn the heat down to medium, add the onion, carrots and celery, and cook for 10 minutes until soft.',
      'Stir in the tomato purée and thyme, then return the mince with the stock and Worcestershire sauce. Simmer for 25 minutes until thick, and season.',
      'Meanwhile, boil the potatoes in salted water for 15 to 20 minutes until tender. Drain, mash with the butter and milk, then stir in half the cheddar.',
      'Heat the oven to 200°C (180°C fan). Spoon the mince into an ovenproof dish, top with the mash and scatter over the rest of the cheese.',
      'Bake for 25 minutes until golden and bubbling at the edges.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000002', null, 'public',
    'Lemon, pea and courgette risotto',
    'A bright, creamy spring risotto finished with lemon and fresh mint.',
    4, 10, 30, 40, 'italian', 'none', '{vegetarian}',
    array[
      'Heat the oil and half the butter in a wide pan. Cook the onion gently for 8 minutes until soft, then add the garlic for 1 minute.',
      'Stir in the rice and cook for 2 minutes until the edges turn translucent. Pour in the wine and let it bubble away.',
      'Add the stock a ladle at a time, stirring often and waiting until each ladleful is absorbed before adding the next. This takes about 20 minutes.',
      'After 10 minutes, stir in the courgettes. Add the peas for the last 3 minutes.',
      'When the rice is tender with a little bite, take the pan off the heat. Beat in the rest of the butter, the cheese and the lemon zest and juice, then season.',
      'Cover and rest for 2 minutes, then scatter over the mint and serve.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000003', null, 'public',
    'Chicken with leeks, mustard and crème fraîche',
    'Crisp-skinned chicken thighs braised in a creamy mustard and white wine sauce.',
    4, 10, 40, 50, 'french', 'chicken', '{}',
    array[
      'Season the chicken. Heat the oil in a large, deep frying pan and fry the thighs skin side down over a medium heat for 10 minutes until the skin is crisp and golden. Turn, cook for 2 minutes more, then lift onto a plate.',
      'Pour off all but 1 tbsp of the fat. Add the leeks with a pinch of salt and cook for 8 minutes until soft, adding the garlic for the last minute.',
      'Pour in the wine and let it reduce by half, then add the stock and mustard.',
      'Return the chicken, skin side up, and simmer uncovered for 20 minutes until cooked through.',
      'Stir the crème fraîche into the sauce around the chicken and bubble for 2 minutes. Scatter with parsley and serve with potatoes or crusty bread.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000004', null, 'public',
    'Chorizo and butter bean stew',
    'A smoky one-pot stew of chorizo, peppers and creamy butter beans.',
    4, 10, 25, 35, 'spanish', 'pork', '{dairy_free}',
    array[
      'Heat the oil in a large pan and fry the chorizo for 3 minutes until it releases its red oil.',
      'Add the onion and pepper and cook for 8 minutes until soft. Stir in the garlic and paprika for 1 minute.',
      'Tip in the beans, tomatoes and stock. Simmer for 15 minutes, stirring now and then, until thickened.',
      'Stir through the spinach until it wilts, then season. Serve in bowls with bread for mopping up.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000005', null, 'public',
    'Greek lamb and orzo bake',
    'Tender lamb baked with tomato, cinnamon and orzo, topped with salty feta.',
    4, 15, 75, 90, 'greek', 'lamb', '{}',
    array[
      'Heat the oven to 180°C (160°C fan). Heat the oil in a flameproof casserole and brown the lamb in batches. Set aside.',
      'Cook the onion in the same pan for 8 minutes, then add the garlic, oregano and cinnamon for 1 minute.',
      'Return the lamb with the tomatoes, tomato purée and 250ml of the stock. Cover and bake for 45 minutes until the lamb is nearly tender.',
      'Stir in the orzo and the rest of the stock. Bake uncovered for 25 minutes more, stirring once, until the orzo is cooked and has soaked up most of the liquid.',
      'Season, scatter over the feta and serve.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000006', null, 'public',
    'Shakshuka',
    'Eggs gently poached in a spiced tomato and pepper sauce.',
    2, 10, 20, 30, 'middle_eastern', 'eggs', '{vegetarian,gluten_free}',
    array[
      'Heat the oil in a frying pan with a lid. Cook the onion and peppers over a medium heat for 10 minutes until soft and sweet.',
      'Add the garlic and spices and cook for 1 minute, then tip in the tomatoes. Simmer for 5 minutes until thick, and season.',
      'Make four hollows in the sauce and crack an egg into each. Cover and cook gently for 6 to 8 minutes, until the whites are set but the yolks are still runny.',
      'Scatter over the feta and coriander. Serve straight from the pan, with warm bread if you like.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000007', null, 'public',
    'Chickpea and sweet potato tagine',
    'A warmly spiced stew with apricots and lemon, served over fluffy couscous.',
    4, 15, 40, 55, 'north_african', 'beans_legumes', '{vegan}',
    array[
      'Heat the oil in a large pan and cook the onion for 8 minutes until soft. Add the garlic, ginger and spices and stir for 1 minute.',
      'Add the sweet potato, chickpeas, tomatoes, stock and apricots. Bring to a simmer, cover and cook for 25 minutes until the sweet potato is tender.',
      'Uncover and simmer for 5 minutes more to thicken. Stir in the lemon juice and season.',
      'Meanwhile, put the couscous in a bowl, pour over 300ml boiling water, cover and leave for 5 minutes. Fluff up with a fork.',
      'Serve the tagine over the couscous, scattered with coriander.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000008', null, 'public',
    'Red lentil dal with spinach',
    'Soft, comforting lentils finished with a sizzling spiced tomato topping.',
    4, 10, 30, 40, 'indian', 'beans_legumes', '{vegan,gluten_free}',
    array[
      'Put the lentils, water and turmeric in a pan. Bring to the boil, skim off any froth, then simmer for 20 to 25 minutes, stirring now and then, until soft and broken down.',
      'Meanwhile, heat the oil in a frying pan. Fry the cumin seeds for 30 seconds until fragrant, then add the onion and cook for 10 minutes until golden.',
      'Add the garlic, ginger and chilli for 2 minutes, then the garam masala and tomatoes. Cook for 5 minutes until jammy.',
      'Stir the tomato mixture into the lentils with the spinach and cook until the spinach wilts. Add the lime juice, season with salt and serve with rice.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000009', null, 'public',
    'Paneer and pea curry',
    'Golden cubes of paneer and sweet peas in a rich, gently spiced tomato sauce.',
    4, 10, 30, 40, 'indian', 'cheese', '{vegetarian,gluten_free}',
    array[
      'Heat 1 tbsp of the oil in a large frying pan and fry the paneer for 5 minutes, turning, until golden on most sides. Set aside.',
      'Add the rest of the oil and the onion and cook for 10 minutes until golden. Stir in the garlic and ginger for 1 minute, then the ground spices for 30 seconds.',
      'Tip in the tomatoes with 150ml water and simmer for 10 minutes until thick.',
      'Add the peas, paneer and garam masala and simmer for 5 minutes. Stir in the cream, season and scatter with coriander. Serve with rice or naan.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000010', null, 'public',
    'Thai green prawn curry',
    'A fragrant coconut curry with king prawns and crunchy green beans.',
    4, 10, 20, 30, 'thai', 'seafood', '{pescatarian,dairy_free}',
    array[
      'Cook the rice following the packet instructions.',
      'Heat the oil in a wok or large pan and fry the curry paste for 1 minute until fragrant.',
      'Pour in the coconut milk and 150ml water, then add the fish sauce and sugar. Simmer for 5 minutes.',
      'Add the green beans and pepper and simmer for 4 minutes, until just tender.',
      'Stir in the prawns and cook for 2 to 3 minutes, until pink all the way through. Add the lime juice, then taste and add more fish sauce if needed.',
      'Scatter with coriander and serve with the rice.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000011', null, 'public',
    'Sticky ginger and garlic tofu with pak choi',
    'Crisp tofu tossed in a glossy soy and ginger glaze, with steamed greens.',
    2, 10, 15, 25, 'chinese', 'tofu', '{vegan}',
    array[
      'Cook the rice following the packet instructions. Pat the tofu dry with kitchen paper, then toss with the cornflour and a pinch of salt.',
      'Heat the oil in a non-stick frying pan and fry the tofu for 8 to 10 minutes, turning, until crisp all over. Push it to one side.',
      'Add the garlic and ginger for 1 minute, then pour in the soy sauce, maple syrup and vinegar. Bubble for 1 minute until sticky, and toss the tofu through.',
      'Meanwhile, steam or boil the pak choi for 3 minutes.',
      'Serve the tofu and pak choi on the rice, topped with the spring onions and sesame seeds.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000012', null, 'public',
    'Teriyaki salmon with sesame greens',
    'Salmon glazed in a quick homemade teriyaki sauce, with sesame broccoli.',
    2, 5, 15, 20, 'japanese', 'fish', '{pescatarian,dairy_free}',
    array[
      'Cook the rice following the packet instructions. Mix the soy sauce, mirin, honey and ginger in a small bowl.',
      'Heat a non-stick frying pan over a medium heat and cook the salmon skin side down for 4 minutes. Turn and cook for 2 minutes more.',
      'Pour the sauce around the salmon and let it bubble for 2 to 3 minutes, spooning it over the fish until glossy.',
      'Meanwhile, boil the broccoli for 3 minutes, drain and toss with the sesame oil and seeds.',
      'Serve the salmon on the rice with the broccoli, and spoon over any sauce left in the pan.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000013', null, 'public',
    'Gochujang pork rice bowls',
    'Sticky, spicy pork with quick-pickled cucumber and a fried egg on rice.',
    4, 15, 15, 30, 'korean', 'pork', '{dairy_free}',
    array[
      'Cook the rice following the packet instructions. Mix the gochujang, soy sauce, honey and garlic in a small bowl.',
      'Slice the cucumber thinly and toss with the vinegar and a pinch of salt. Leave to pickle while you cook.',
      'Heat the oil in a large frying pan and fry the pork over a high heat for 8 minutes, breaking it up, until browned and a little crisp.',
      'Pour in the sauce and cook for 2 minutes until sticky. In another pan, fry the eggs to your liking.',
      'Divide the rice between bowls and top with the pork, cucumber, carrots, eggs, spring onions and sesame seeds.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000014', null, 'public',
    'Lemongrass chicken noodle salad',
    'Charred lemongrass chicken over cool rice noodles, herbs and a zingy lime dressing.',
    4, 20, 15, 35, 'vietnamese', 'chicken', '{dairy_free}',
    array[
      'Mix the lemongrass, garlic, 1 tbsp of the fish sauce and half the sugar. Toss with the chicken and leave for 10 minutes, or overnight in the fridge.',
      'Cook the noodles following the packet instructions, then rinse under cold water and drain well.',
      'For the dressing, stir the lime juice with the rest of the fish sauce and sugar until the sugar dissolves, then add the chilli.',
      'Heat the oil in a frying pan or griddle and cook the chicken for 5 to 6 minutes each side until charred and cooked through. Rest for 2 minutes, then slice.',
      'Toss the noodles, carrots, cucumber and herbs with most of the dressing. Top with the chicken, the rest of the dressing and the sesame seeds.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000015', null, 'public',
    'Black bean and sweet potato tacos',
    'Roasted spiced sweet potato, black beans and smashed avocado in warm tortillas.',
    4, 15, 25, 40, 'mexican', 'beans_legumes', '{vegan}',
    array[
      'Heat the oven to 220°C (200°C fan). Toss the sweet potato with the oil, cumin, paprika and some salt. Spread out on a baking tray and roast for 25 minutes until tender and caught at the edges.',
      'Meanwhile, mix half the red onion with the juice of 1 lime and a pinch of salt and leave to soften.',
      'Mash the avocados with the rest of the onion and lime juice, and season.',
      'Warm the beans in a small pan with a splash of water, and warm the tortillas in a dry frying pan.',
      'Fill the tortillas with avocado, sweet potato and beans, then top with the pickled onion, coriander and hot sauce.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000016', null, 'public',
    'Jerk chicken with rice and peas',
    'Fiery roast jerk chicken with coconut rice and kidney beans.',
    4, 15, 45, 60, 'caribbean', 'chicken', '{dairy_free}',
    array[
      'Rub the chicken all over with the jerk paste, lime juice and oil. Leave for at least 15 minutes, or overnight in the fridge.',
      'Heat the oven to 200°C (180°C fan). Roast the chicken skin side up on a baking tray for 40 to 45 minutes until charred and cooked through.',
      'Meanwhile, rinse the rice and put it in a pan with the beans, coconut milk, 300ml water, spring onions, garlic, thyme and allspice. Add the chilli whole: it flavours the rice without too much heat.',
      'Bring to the boil, then cover and cook on the lowest heat for 20 minutes until the rice is tender and the liquid absorbed.',
      'Lift out the chilli and thyme, fluff up the rice with a fork, season and serve with the chicken.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000017', null, 'public',
    'Smoky seitan and mushroom chilli',
    'A rich, meaty-tasting chilli with seitan, mushrooms and kidney beans.',
    4, 15, 35, 50, 'american', 'seitan', '{vegan}',
    array[
      'Heat the oil in a large pan and cook the onion for 8 minutes until soft. Add the garlic and mushrooms and cook for 8 minutes more, until the mushrooms have released their liquid and it has evaporated.',
      'Stir in the seitan and cook for 3 minutes until it starts to colour, then add the spices, oregano and tomato purée for 1 minute.',
      'Add the tomatoes, beans, stock and cocoa. Simmer for 20 minutes, stirring now and then, until thick. Season to taste.',
      'Meanwhile, cook the rice following the packet instructions, and serve the chilli on top.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000018', null, 'public',
    'Ginger tempeh and greens stir-fry',
    'A fast, punchy stir-fry of golden tempeh, crisp greens and rice.',
    2, 5, 10, 15, 'other', 'tempeh', '{vegan}',
    array[
      'Heat the oil in a wok over a high heat and fry the tempeh for 4 minutes, turning, until golden. Lift out.',
      'Add the ginger, garlic and chilli and stir-fry for 30 seconds. Add the broccoli and sugar snaps with a splash of water and stir-fry for 3 minutes.',
      'Return the tempeh with the soy sauce, maple syrup and rice, and toss for 2 minutes until everything is hot.',
      'Squeeze over the lime juice and serve.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000019', null, 'public',
    'Smoked haddock and leek fish pie',
    'Smoked haddock, salmon and prawns in a creamy leek sauce under cheesy mash.',
    4, 20, 55, 75, 'british', 'fish', '{pescatarian}',
    array[
      'Boil the potatoes for 15 to 20 minutes until tender. Drain and mash with 25g of the butter and a splash of the milk, then season.',
      'Meanwhile, melt the rest of the butter in a pan and cook the leeks for 8 minutes until soft. Stir in the flour for 1 minute, then gradually whisk in the rest of the milk. Simmer for 3 minutes, stirring, until thick.',
      'Take the sauce off the heat and stir in the mustard, parsley and lemon zest. Season.',
      'Heat the oven to 200°C (180°C fan). Put the fish and prawns in an ovenproof dish, pour over the sauce and gently mix.',
      'Spoon the mash on top, rough up the surface with a fork and scatter over the cheese.',
      'Bake for 30 to 35 minutes until golden and bubbling.'
    ]
  ),
  (
    '5eed0000-0000-4000-8000-000000000020', null, 'public',
    'Beef meatballs in tomato sauce with spaghetti',
    'Tender parmesan meatballs simmered in a simple garlic and basil tomato sauce.',
    4, 20, 30, 50, 'italian', 'beef', '{}',
    array[
      'Mix the mince, breadcrumbs, egg, parmesan and oregano with plenty of seasoning. Roll into about 20 balls.',
      'Heat the oil in a large frying pan and brown the meatballs all over for 8 minutes. Lift onto a plate.',
      'Add the garlic to the pan for 1 minute, then the tomatoes and sugar. Simmer for 10 minutes.',
      'Return the meatballs and simmer for 15 minutes until cooked through and the sauce has thickened. Stir in most of the basil.',
      'Meanwhile, cook the spaghetti in a large pan of salted water following the packet instructions. Drain, keeping a mugful of the cooking water.',
      'Toss the spaghetti with a little sauce and cooking water, then serve topped with the meatballs, the rest of the sauce and basil, and extra parmesan.'
    ]
  )
on conflict (id) do update set
  owner_id = excluded.owner_id,
  visibility = excluded.visibility,
  title = excluded.title,
  description = excluded.description,
  servings = excluded.servings,
  prep_minutes = excluded.prep_minutes,
  cook_minutes = excluded.cook_minutes,
  total_minutes = excluded.total_minutes,
  cuisine = excluded.cuisine,
  main_protein = excluded.main_protein,
  diet_tags = excluded.diet_tags,
  instructions = excluded.instructions;

-- 2. Ingredients, matched on (recipe, position) so their ids stay the same on a re-run.
--
-- One statement in three parts:
--   seed     the lines, as written below
--   removed  deletes lines a seed recipe no longer has (for when a list gets shorter)
--   insert   adds new lines and updates existing ones
-- The delete and the insert touch different rows, so they can safely run in one statement.
with
seed (recipe_id, position, raw_text, quantity, quantity_max, unit, name, note, aisle, is_pantry_staple) as (
  values
    -- Cottage pie with cheddar mash
    ('5eed0000-0000-4000-8000-000000000001', 1, '1 tbsp olive oil', 1, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000001', 2, '500g beef mince', 500, null, 'g', 'beef mince', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000001', 3, '1 onion, finely chopped', 1, null, null, 'onion', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000001', 4, '2 carrots, diced', 2, null, null, 'carrots', 'diced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000001', 5, '2 celery sticks, diced', 2, null, null, 'celery sticks', 'diced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000001', 6, '1 tbsp tomato purée', 1, null, 'tbsp', 'tomato purée', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000001', 7, '1 tsp dried thyme', 1, null, 'tsp', 'dried thyme', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000001', 8, '400ml beef stock', 400, null, 'ml', 'beef stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000001', 9, '1 tbsp Worcestershire sauce', 1, null, 'tbsp', 'Worcestershire sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000001', 10, '1kg floury potatoes, peeled and cut into chunks', 1, null, 'kg', 'floury potatoes', 'peeled and cut into chunks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000001', 11, '50g butter', 50, null, 'g', 'butter', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000001', 12, '100ml milk', 100, null, 'ml', 'milk', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000001', 13, '100g mature cheddar, grated', 100, null, 'g', 'mature cheddar', 'grated', 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000001', 14, 'salt and black pepper', null, null, null, 'salt and black pepper', null, 'herbs_spices', true),

    -- Lemon, pea and courgette risotto
    ('5eed0000-0000-4000-8000-000000000002', 1, '1 tbsp olive oil', 1, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000002', 2, '25g butter', 25, null, 'g', 'butter', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000002', 3, '1 onion, finely chopped', 1, null, null, 'onion', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000002', 4, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000002', 5, '300g risotto rice', 300, null, 'g', 'risotto rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000002', 6, '150ml dry white wine', 150, null, 'ml', 'dry white wine', null, 'drinks', false),
    ('5eed0000-0000-4000-8000-000000000002', 7, '1.2 litres hot vegetable stock', 1.2, null, 'l', 'hot vegetable stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000002', 8, '2 courgettes, diced', 2, null, null, 'courgettes', 'diced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000002', 9, '150g frozen peas', 150, null, 'g', 'frozen peas', null, 'frozen', false),
    ('5eed0000-0000-4000-8000-000000000002', 10, '1 lemon, zested and juiced', 1, null, null, 'lemon', 'zested and juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000002', 11, '50g vegetarian hard cheese, finely grated', 50, null, 'g', 'vegetarian hard cheese', 'finely grated', 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000002', 12, '1 bunch mint, leaves chopped', 1, null, 'bunch', 'mint', 'leaves chopped', 'fruit_veg', false),

    -- Chicken with leeks, mustard and crème fraîche
    ('5eed0000-0000-4000-8000-000000000003', 1, '8 chicken thighs, skin on and boneless', 8, null, null, 'chicken thighs', 'skin on and boneless', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000003', 2, '1 tbsp olive oil', 1, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000003', 3, '2 leeks, trimmed and sliced', 2, null, null, 'leeks', 'trimmed and sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000003', 4, '2 garlic cloves, sliced', 2, null, 'clove', 'garlic', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000003', 5, '150ml dry white wine', 150, null, 'ml', 'dry white wine', null, 'drinks', false),
    ('5eed0000-0000-4000-8000-000000000003', 6, '200ml chicken stock', 200, null, 'ml', 'chicken stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000003', 7, '1 tbsp wholegrain mustard', 1, null, 'tbsp', 'wholegrain mustard', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000003', 8, '150ml crème fraîche', 150, null, 'ml', 'crème fraîche', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000003', 9, '1 bunch flat-leaf parsley, chopped', 1, null, 'bunch', 'flat-leaf parsley', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000003', 10, 'salt and black pepper', null, null, null, 'salt and black pepper', null, 'herbs_spices', true),

    -- Chorizo and butter bean stew
    ('5eed0000-0000-4000-8000-000000000004', 1, '1 tbsp olive oil', 1, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000004', 2, '150g chorizo, sliced', 150, null, 'g', 'chorizo', 'sliced', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000004', 3, '1 red onion, sliced', 1, null, null, 'red onion', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000004', 4, '1 red pepper, sliced', 1, null, null, 'red pepper', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000004', 5, '3 garlic cloves, sliced', 3, null, 'clove', 'garlic', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000004', 6, '1 tsp smoked paprika', 1, null, 'tsp', 'smoked paprika', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000004', 7, '2 x 400g tins butter beans, drained', 2, null, 'tin', 'butter beans', '400g, drained', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000004', 8, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000004', 9, '200ml chicken stock', 200, null, 'ml', 'chicken stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000004', 10, '100g baby spinach', 100, null, 'g', 'baby spinach', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000004', 11, 'crusty bread, to serve', null, null, null, 'crusty bread', 'to serve', 'bakery', false),

    -- Greek lamb and orzo bake
    ('5eed0000-0000-4000-8000-000000000005', 1, '600g lamb shoulder, diced', 600, null, 'g', 'lamb shoulder', 'diced', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000005', 2, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000005', 3, '1 onion, chopped', 1, null, null, 'onion', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000005', 4, '3 garlic cloves, crushed', 3, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000005', 5, '1 tsp dried oregano', 1, null, 'tsp', 'dried oregano', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000005', 6, '1 tsp ground cinnamon', 1, null, 'tsp', 'ground cinnamon', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000005', 7, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000005', 8, '1 tbsp tomato purée', 1, null, 'tbsp', 'tomato purée', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000005', 9, '750ml hot chicken stock', 750, null, 'ml', 'hot chicken stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000005', 10, '300g orzo', 300, null, 'g', 'orzo', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000005', 11, '100g feta, crumbled', 100, null, 'g', 'feta', 'crumbled', 'dairy_eggs', false),

    -- Shakshuka
    ('5eed0000-0000-4000-8000-000000000006', 1, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000006', 2, '1 onion, sliced', 1, null, null, 'onion', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000006', 3, '2 red peppers, sliced', 2, null, null, 'red peppers', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000006', 4, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000006', 5, '1 tsp ground cumin', 1, null, 'tsp', 'ground cumin', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000006', 6, '1 tsp smoked paprika', 1, null, 'tsp', 'smoked paprika', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000006', 7, '½ tsp chilli flakes', 0.5, null, 'tsp', 'chilli flakes', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000006', 8, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000006', 9, '4 eggs', 4, null, null, 'eggs', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000006', 10, '50g feta, crumbled', 50, null, 'g', 'feta', 'crumbled', 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000006', 11, '1 bunch coriander, chopped', 1, null, 'bunch', 'coriander', 'chopped', 'fruit_veg', false),

    -- Chickpea and sweet potato tagine
    ('5eed0000-0000-4000-8000-000000000007', 1, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000007', 2, '1 onion, chopped', 1, null, null, 'onion', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000007', 3, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000007', 4, '20g ginger, grated', 20, null, 'g', 'ginger', 'grated', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000007', 5, '2 tsp ground cumin', 2, null, 'tsp', 'ground cumin', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000007', 6, '1 tsp ground cinnamon', 1, null, 'tsp', 'ground cinnamon', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000007', 7, '1 tsp ground turmeric', 1, null, 'tsp', 'ground turmeric', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000007', 8, '2 sweet potatoes, peeled and cut into chunks', 2, null, null, 'sweet potatoes', 'peeled and cut into chunks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000007', 9, '2 x 400g tins chickpeas, drained', 2, null, 'tin', 'chickpeas', '400g, drained', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000007', 10, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000007', 11, '400ml vegetable stock', 400, null, 'ml', 'vegetable stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000007', 12, '75g dried apricots, halved', 75, null, 'g', 'dried apricots', 'halved', 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000007', 13, '1 lemon, juiced', 1, null, null, 'lemon', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000007', 14, '250g couscous', 250, null, 'g', 'couscous', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000007', 15, '1 bunch coriander, chopped', 1, null, 'bunch', 'coriander', 'chopped', 'fruit_veg', false),

    -- Red lentil dal with spinach
    ('5eed0000-0000-4000-8000-000000000008', 1, '250g red lentils, rinsed', 250, null, 'g', 'red lentils', 'rinsed', 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000008', 2, '1 litre water', 1, null, 'l', 'water', null, 'other', true),
    ('5eed0000-0000-4000-8000-000000000008', 3, '1 tsp ground turmeric', 1, null, 'tsp', 'ground turmeric', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000008', 4, '2 tbsp vegetable oil', 2, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000008', 5, '1 tsp cumin seeds', 1, null, 'tsp', 'cumin seeds', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000008', 6, '1 onion, finely chopped', 1, null, null, 'onion', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 7, '3 garlic cloves, crushed', 3, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 8, '20g ginger, grated', 20, null, 'g', 'ginger', 'grated', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 9, '1 green chilli, finely chopped', 1, null, null, 'green chilli', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 10, '1 tsp garam masala', 1, null, 'tsp', 'garam masala', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000008', 11, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000008', 12, '200g baby spinach', 200, null, 'g', 'baby spinach', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 13, '1 lime, juiced', 1, null, null, 'lime', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000008', 14, 'salt', null, null, null, 'salt', null, 'herbs_spices', true),

    -- Paneer and pea curry
    ('5eed0000-0000-4000-8000-000000000009', 1, '2 tbsp vegetable oil', 2, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000009', 2, '225g paneer, cut into cubes', 225, null, 'g', 'paneer', 'cut into cubes', 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000009', 3, '1 onion, finely chopped', 1, null, null, 'onion', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000009', 4, '3 garlic cloves, crushed', 3, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000009', 5, '20g ginger, grated', 20, null, 'g', 'ginger', 'grated', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000009', 6, '1 tsp ground cumin', 1, null, 'tsp', 'ground cumin', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000009', 7, '1 tsp ground coriander', 1, null, 'tsp', 'ground coriander', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000009', 8, '1 tsp ground turmeric', 1, null, 'tsp', 'ground turmeric', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000009', 9, '½ tsp chilli powder', 0.5, null, 'tsp', 'chilli powder', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000009', 10, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000009', 11, '200g frozen peas', 200, null, 'g', 'frozen peas', null, 'frozen', false),
    ('5eed0000-0000-4000-8000-000000000009', 12, '1 tsp garam masala', 1, null, 'tsp', 'garam masala', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000009', 13, '100ml double cream', 100, null, 'ml', 'double cream', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000009', 14, '1 bunch coriander, chopped', 1, null, 'bunch', 'coriander', 'chopped', 'fruit_veg', false),

    -- Thai green prawn curry
    ('5eed0000-0000-4000-8000-000000000010', 1, '300g jasmine rice', 300, null, 'g', 'jasmine rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000010', 2, '1 tbsp vegetable oil', 1, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000010', 3, '3 tbsp Thai green curry paste', 3, null, 'tbsp', 'Thai green curry paste', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000010', 4, '1 x 400ml tin coconut milk', 1, null, 'tin', 'coconut milk', '400ml', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000010', 5, '1 tbsp fish sauce', 1, null, 'tbsp', 'fish sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000010', 6, '1 tsp soft brown sugar', 1, null, 'tsp', 'soft brown sugar', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000010', 7, '200g green beans, trimmed and halved', 200, null, 'g', 'green beans', 'trimmed and halved', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000010', 8, '1 red pepper, sliced', 1, null, null, 'red pepper', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000010', 9, '300g raw king prawns', 300, null, 'g', 'raw king prawns', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000010', 10, '1 lime, juiced', 1, null, null, 'lime', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000010', 11, '1 bunch coriander, chopped', 1, null, 'bunch', 'coriander', 'chopped', 'fruit_veg', false),

    -- Sticky ginger and garlic tofu with pak choi
    ('5eed0000-0000-4000-8000-000000000011', 1, '150g jasmine rice', 150, null, 'g', 'jasmine rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000011', 2, '400g extra-firm tofu, cut into cubes', 400, null, 'g', 'extra-firm tofu', 'cut into cubes', 'chilled', false),
    ('5eed0000-0000-4000-8000-000000000011', 3, '2 tbsp cornflour', 2, null, 'tbsp', 'cornflour', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000011', 4, '2 tbsp vegetable oil', 2, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000011', 5, '3 garlic cloves, finely chopped', 3, null, 'clove', 'garlic', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000011', 6, '20g ginger, finely chopped', 20, null, 'g', 'ginger', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000011', 7, '3 tbsp soy sauce', 3, null, 'tbsp', 'soy sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000011', 8, '2 tbsp maple syrup', 2, null, 'tbsp', 'maple syrup', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000011', 9, '1 tbsp rice vinegar', 1, null, 'tbsp', 'rice vinegar', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000011', 10, '2 pak choi, quartered', 2, null, null, 'pak choi', 'quartered', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000011', 11, '2 spring onions, sliced', 2, null, null, 'spring onions', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000011', 12, '1 tsp sesame seeds', 1, null, 'tsp', 'sesame seeds', null, 'dry_goods', false),

    -- Teriyaki salmon with sesame greens
    ('5eed0000-0000-4000-8000-000000000012', 1, '150g jasmine rice', 150, null, 'g', 'jasmine rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000012', 2, '2 salmon fillets', 2, null, null, 'salmon fillets', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000012', 3, '3 tbsp soy sauce', 3, null, 'tbsp', 'soy sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000012', 4, '2 tbsp mirin', 2, null, 'tbsp', 'mirin', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000012', 5, '1 tbsp honey', 1, null, 'tbsp', 'honey', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000012', 6, '10g ginger, grated', 10, null, 'g', 'ginger', 'grated', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000012', 7, '200g tenderstem broccoli', 200, null, 'g', 'tenderstem broccoli', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000012', 8, '1 tsp sesame oil', 1, null, 'tsp', 'sesame oil', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000012', 9, '1 tsp sesame seeds', 1, null, 'tsp', 'sesame seeds', null, 'dry_goods', false),

    -- Gochujang pork rice bowls
    ('5eed0000-0000-4000-8000-000000000013', 1, '300g sushi rice', 300, null, 'g', 'sushi rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000013', 2, '2 tbsp gochujang', 2, null, 'tbsp', 'gochujang', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000013', 3, '2 tbsp soy sauce', 2, null, 'tbsp', 'soy sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000013', 4, '1 tbsp honey', 1, null, 'tbsp', 'honey', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000013', 5, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000013', 6, '1 cucumber', 1, null, null, 'cucumber', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000013', 7, '1 tbsp rice vinegar', 1, null, 'tbsp', 'rice vinegar', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000013', 8, '1 tbsp vegetable oil', 1, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000013', 9, '500g pork mince', 500, null, 'g', 'pork mince', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000013', 10, '4 eggs', 4, null, null, 'eggs', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000013', 11, '2 carrots, cut into matchsticks', 2, null, null, 'carrots', 'cut into matchsticks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000013', 12, '4 spring onions, sliced', 4, null, null, 'spring onions', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000013', 13, '1 tsp sesame seeds', 1, null, 'tsp', 'sesame seeds', null, 'dry_goods', false),

    -- Lemongrass chicken noodle salad
    ('5eed0000-0000-4000-8000-000000000014', 1, '4 chicken thighs, boneless and skinless', 4, null, null, 'chicken thighs', 'boneless and skinless', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000014', 2, '2 lemongrass stalks, finely chopped', 2, null, null, 'lemongrass stalks', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 3, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 4, '3 tbsp fish sauce', 3, null, 'tbsp', 'fish sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000014', 5, '2 tbsp soft brown sugar', 2, null, 'tbsp', 'soft brown sugar', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000014', 6, '1 tbsp vegetable oil', 1, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000014', 7, '200g rice noodles', 200, null, 'g', 'rice noodles', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000014', 8, '2 limes, juiced', 2, null, null, 'limes', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 9, '1 red chilli, finely sliced', 1, null, null, 'red chilli', 'finely sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 10, '2 carrots, cut into matchsticks', 2, null, null, 'carrots', 'cut into matchsticks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 11, '1 cucumber, cut into matchsticks', 1, null, null, 'cucumber', 'cut into matchsticks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 12, '1 bunch mint, leaves picked', 1, null, 'bunch', 'mint', 'leaves picked', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 13, '1 bunch coriander, leaves picked', 1, null, 'bunch', 'coriander', 'leaves picked', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000014', 14, '2 tbsp toasted sesame seeds', 2, null, 'tbsp', 'toasted sesame seeds', null, 'dry_goods', false),

    -- Black bean and sweet potato tacos
    ('5eed0000-0000-4000-8000-000000000015', 1, '2 sweet potatoes, cut into small cubes', 2, null, null, 'sweet potatoes', 'cut into small cubes', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000015', 2, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000015', 3, '1 tsp ground cumin', 1, null, 'tsp', 'ground cumin', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000015', 4, '1 tsp smoked paprika', 1, null, 'tsp', 'smoked paprika', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000015', 5, '1 x 400g tin black beans, drained', 1, null, 'tin', 'black beans', '400g, drained', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000015', 6, '1 red onion, finely chopped', 1, null, null, 'red onion', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000015', 7, '2 limes, juiced', 2, null, null, 'limes', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000015', 8, '2 avocados', 2, null, null, 'avocados', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000015', 9, '8 small corn tortillas', 8, null, null, 'small corn tortillas', null, 'bakery', false),
    ('5eed0000-0000-4000-8000-000000000015', 10, '1 bunch coriander, chopped', 1, null, 'bunch', 'coriander', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000015', 11, 'hot sauce, to serve', null, null, null, 'hot sauce', 'to serve', 'oils_sauces', false),

    -- Jerk chicken with rice and peas
    ('5eed0000-0000-4000-8000-000000000016', 1, '8 chicken thighs, bone in and skin on', 8, null, null, 'chicken thighs', 'bone in and skin on', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000016', 2, '3 tbsp jerk paste', 3, null, 'tbsp', 'jerk paste', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000016', 3, '1 lime, juiced', 1, null, null, 'lime', 'juiced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000016', 4, '1 tbsp vegetable oil', 1, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000016', 5, '300g long-grain rice', 300, null, 'g', 'long-grain rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000016', 6, '1 x 400g tin kidney beans, drained', 1, null, 'tin', 'kidney beans', '400g, drained', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000016', 7, '1 x 400ml tin coconut milk', 1, null, 'tin', 'coconut milk', '400ml', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000016', 8, '4 spring onions, sliced', 4, null, null, 'spring onions', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000016', 9, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000016', 10, '3 sprigs thyme', 3, null, null, 'sprigs thyme', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000016', 11, '1 tsp ground allspice', 1, null, 'tsp', 'ground allspice', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000016', 12, '1 Scotch bonnet chilli', 1, null, null, 'Scotch bonnet chilli', null, 'fruit_veg', false),

    -- Smoky seitan and mushroom chilli
    ('5eed0000-0000-4000-8000-000000000017', 1, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000017', 2, '1 onion, chopped', 1, null, null, 'onion', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000017', 3, '2 garlic cloves, crushed', 2, null, 'clove', 'garlic', 'crushed', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000017', 4, '250g mushrooms, finely chopped', 250, null, 'g', 'mushrooms', 'finely chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000017', 5, '300g seitan, chopped', 300, null, 'g', 'seitan', 'chopped', 'chilled', false),
    ('5eed0000-0000-4000-8000-000000000017', 6, '2 tsp ground cumin', 2, null, 'tsp', 'ground cumin', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000017', 7, '2 tsp smoked paprika', 2, null, 'tsp', 'smoked paprika', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000017', 8, '1 tsp chilli powder', 1, null, 'tsp', 'chilli powder', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000017', 9, '1 tsp dried oregano', 1, null, 'tsp', 'dried oregano', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000017', 10, '1 tbsp tomato purée', 1, null, 'tbsp', 'tomato purée', null, 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000017', 11, '1 x 400g tin chopped tomatoes', 1, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000017', 12, '1 x 400g tin kidney beans, drained', 1, null, 'tin', 'kidney beans', '400g, drained', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000017', 13, '200ml vegetable stock', 200, null, 'ml', 'vegetable stock', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000017', 14, '1 tsp cocoa powder', 1, null, 'tsp', 'cocoa powder', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000017', 15, '300g long-grain rice', 300, null, 'g', 'long-grain rice', null, 'dry_goods', false),

    -- Ginger tempeh and greens stir-fry
    ('5eed0000-0000-4000-8000-000000000018', 1, '1 tbsp vegetable oil', 1, null, 'tbsp', 'vegetable oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000018', 2, '200g tempeh, thinly sliced', 200, null, 'g', 'tempeh', 'thinly sliced', 'chilled', false),
    ('5eed0000-0000-4000-8000-000000000018', 3, '15g ginger, cut into matchsticks', 15, null, 'g', 'ginger', 'cut into matchsticks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000018', 4, '2 garlic cloves, sliced', 2, null, 'clove', 'garlic', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000018', 5, '1 red chilli, sliced', 1, null, null, 'red chilli', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000018', 6, '150g tenderstem broccoli', 150, null, 'g', 'tenderstem broccoli', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000018', 7, '100g sugar snap peas', 100, null, 'g', 'sugar snap peas', null, 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000018', 8, '2 tbsp soy sauce', 2, null, 'tbsp', 'soy sauce', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000018', 9, '1 tbsp maple syrup', 1, null, 'tbsp', 'maple syrup', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000018', 10, '500g cooked rice', 500, null, 'g', 'cooked rice', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000018', 11, '1 lime, juiced', 1, null, null, 'lime', 'juiced', 'fruit_veg', false),

    -- Smoked haddock and leek fish pie
    ('5eed0000-0000-4000-8000-000000000019', 1, '1kg floury potatoes, peeled and cut into chunks', 1, null, 'kg', 'floury potatoes', 'peeled and cut into chunks', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000019', 2, '75g butter', 75, null, 'g', 'butter', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000019', 3, '600ml milk', 600, null, 'ml', 'milk', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000019', 4, '2 leeks, sliced', 2, null, null, 'leeks', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000019', 5, '40g plain flour', 40, null, 'g', 'plain flour', null, 'dry_goods', true),
    ('5eed0000-0000-4000-8000-000000000019', 6, '1 tsp Dijon mustard', 1, null, 'tsp', 'Dijon mustard', null, 'oils_sauces', false),
    ('5eed0000-0000-4000-8000-000000000019', 7, '1 bunch flat-leaf parsley, chopped', 1, null, 'bunch', 'flat-leaf parsley', 'chopped', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000019', 8, '1 lemon, zested', 1, null, null, 'lemon', 'zested', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000019', 9, '400g smoked haddock, skinned and cut into chunks', 400, null, 'g', 'smoked haddock', 'skinned and cut into chunks', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000019', 10, '200g salmon fillet, skinned and cut into chunks', 200, null, 'g', 'salmon fillet', 'skinned and cut into chunks', 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000019', 11, '150g raw king prawns', 150, null, 'g', 'raw king prawns', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000019', 12, '50g cheddar, grated', 50, null, 'g', 'cheddar', 'grated', 'dairy_eggs', false),

    -- Beef meatballs in tomato sauce with spaghetti
    ('5eed0000-0000-4000-8000-000000000020', 1, '500g beef mince', 500, null, 'g', 'beef mince', null, 'meat_fish', false),
    ('5eed0000-0000-4000-8000-000000000020', 2, '50g fresh breadcrumbs', 50, null, 'g', 'fresh breadcrumbs', null, 'dry_goods', false),
    ('5eed0000-0000-4000-8000-000000000020', 3, '1 egg', 1, null, null, 'egg', null, 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000020', 4, '30g parmesan, finely grated, plus extra to serve', 30, null, 'g', 'parmesan', 'finely grated, plus extra to serve', 'dairy_eggs', false),
    ('5eed0000-0000-4000-8000-000000000020', 5, '1 tsp dried oregano', 1, null, 'tsp', 'dried oregano', null, 'herbs_spices', false),
    ('5eed0000-0000-4000-8000-000000000020', 6, '2 tbsp olive oil', 2, null, 'tbsp', 'olive oil', null, 'oils_sauces', true),
    ('5eed0000-0000-4000-8000-000000000020', 7, '3 garlic cloves, sliced', 3, null, 'clove', 'garlic', 'sliced', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000020', 8, '2 x 400g tins chopped tomatoes', 2, null, 'tin', 'chopped tomatoes', '400g', 'tins_jars', false),
    ('5eed0000-0000-4000-8000-000000000020', 9, '1 tsp sugar', 1, null, 'tsp', 'sugar', null, 'dry_goods', true),
    ('5eed0000-0000-4000-8000-000000000020', 10, '1 bunch basil, leaves torn', 1, null, 'bunch', 'basil', 'leaves torn', 'fruit_veg', false),
    ('5eed0000-0000-4000-8000-000000000020', 11, '400g spaghetti', 400, null, 'g', 'spaghetti', null, 'dry_goods', false)
),
typed as (
  -- The values above are untyped literals: give the id and amounts their column types.
  select
    recipe_id::uuid as recipe_id, position, raw_text, quantity::numeric as quantity,
    quantity_max::numeric as quantity_max, unit, name, note, aisle, is_pantry_staple
  from seed
),
removed as (
  delete from public.recipe_ingredients ri
  where ri.recipe_id in (select recipe_id from typed)
    and (ri.recipe_id, ri.position) not in (select recipe_id, position from typed)
)
insert into public.recipe_ingredients (
  recipe_id, position, raw_text, quantity, quantity_max, unit, name, note, aisle, is_pantry_staple
)
select
  recipe_id, position, raw_text, quantity, quantity_max, unit, name, note, aisle, is_pantry_staple
from typed
on conflict (recipe_id, position) do update set
  raw_text = excluded.raw_text,
  quantity = excluded.quantity,
  quantity_max = excluded.quantity_max,
  unit = excluded.unit,
  name = excluded.name,
  note = excluded.note,
  aisle = excluded.aisle,
  is_pantry_staple = excluded.is_pantry_staple;
