-- Publishing and search (plan 4.2, docs/06-interactions/C-search.md, C1 and C2). Other people's
-- recipes become readable once the AI check approved them (4.1), and C1 searches them in the
-- reader's language.

-- What a recipe card shows and C2 filters by, worked out by the app's planner when the recipe is
-- saved (`recipeToRows`): the server cannot plan a recipe. Null for a row written before 4.2,
-- until its next save; such a recipe drops out of a search filtered by time.
alter table public.recipes
  add column total_sec integer check (total_sec is null or total_sec >= 0),
  add column parallel_timers smallint check (parallel_timers is null or parallel_timers >= 0),
  add column main_process text
    check (main_process is null or main_process in ('pot', 'pan', 'oven', 'kettle', 'other'));

-- Someone else's recipe is readable when it is public, approved, not deleted, and neither person
-- blocked the other. Base recipes and one's own stay readable through the policy from plan 2.1;
-- policies add up. The parts, translations and snapshots follow through `can_read_recipe`.
create policy "recipes: approved public are readable"
  on public.recipes for select to authenticated
  using (
    author_id is not null
    and visibility = 'public'
    and moderation = 'approved'
    and deleted_at is null
    and not private.is_blocked_between(author_id)
  );

-- Covers and step photos of a readable recipe: `<authorId>/<recipeId>/…`.
create policy "recipe-media: readable with the recipe"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'recipe-media'
    and exists (
      select 1 from public.recipes r
      where r.id::text = (storage.foldername(name))[2]
        and r.author_id::text = (storage.foldername(name))[1]
    )
  );

-- The author's name on a card (C1, README «Картка рецепта»): a profile is readable when one of
-- its recipes is. I1 and I2 widen this with friends (4.3).
create policy "profiles: authors of readable recipes"
  on public.profiles for select to authenticated
  using (exists (select 1 from public.recipes r where r.author_id = profiles.id));

-- C1 · «Пошук» in the scope «Усі»: public approved recipes and the base, matched by the title in
-- the original or in the reader's language, by an ingredient, or by a product name in the reader's
-- language; then the C2 filters. Runs as the caller, so the read policies above decide what is
-- found. Twenty to a page; `total_count` is the whole result, for «Показати N рецептів».
--
-- filters: { maxSec?: int, difficulty?: text, servings?: int, cuisines?: text[],
--            dishTypes?: text[] (any), diets?: text[] (all), equipment?: text[] (any track kind),
--            withoutProducts?: text[] (no required ingredient of these products) }
create function public.search_recipes(
  search_query text,
  reader_locale text,
  filters jsonb default '{}',
  page_index integer default 0
)
returns table (
  id uuid,
  title text,
  cover_photo jsonb,
  total_sec integer,
  parallel_timers smallint,
  main_process text,
  author_id uuid,
  author_name text,
  locale text,
  is_translated boolean,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with
  params as (
    select
      lower(btrim(coalesce(search_query, ''))) as q,
      (filters ->> 'maxSec')::integer as max_sec,
      filters ->> 'difficulty' as difficulty,
      (filters ->> 'servings')::smallint as servings,
      coalesce(array(select jsonb_array_elements_text(filters -> 'cuisines')), '{}') as cuisines,
      coalesce(array(select jsonb_array_elements_text(filters -> 'dishTypes')), '{}') as dish_types,
      coalesce(array(select jsonb_array_elements_text(filters -> 'diets')), '{}') as diets,
      coalesce(array(select jsonb_array_elements_text(filters -> 'equipment')), '{}') as equipment,
      coalesce(array(select jsonb_array_elements_text(filters -> 'withoutProducts')), '{}')
        as without_products
  ),
  found as (
    select
      r.*,
      t.content ->> 'title' as translated_title,
      case
        when p.q = '' then 0
        when strpos(lower(r.title), p.q) > 0
          or strpos(lower(coalesce(t.content ->> 'title', '')), p.q) > 0 then 0
        else 1
      end as rank
    from public.recipes r
    cross join params p
    left join public.recipe_translations t
      on t.recipe_id = r.id and t.locale = reader_locale and r.locale <> reader_locale
    where r.visibility = 'public'
      and r.moderation = 'approved'
      and r.deleted_at is null
      and (
        p.q = ''
        or strpos(lower(r.title), p.q) > 0
        or strpos(lower(coalesce(t.content ->> 'title', '')), p.q) > 0
        or exists (
          select 1 from public.recipe_ingredients i
          left join public.product_names n
            on n.product_id = i.product_id and n.locale = reader_locale
          where i.recipe_id = r.id
            and (
              strpos(lower(i.name), p.q) > 0
              or strpos(lower(coalesce(n.name, '')), p.q) > 0
              or exists (select 1 from unnest(n.aliases) a where strpos(lower(a), p.q) > 0)
            )
        )
      )
      and (p.max_sec is null or r.total_sec <= p.max_sec)
      and (p.difficulty is null or r.difficulty = p.difficulty)
      and (p.servings is null or r.servings = p.servings)
      and (cardinality(p.cuisines) = 0 or r.cuisine = any (p.cuisines))
      and (cardinality(p.dish_types) = 0 or r.tags && p.dish_types)
      and (cardinality(p.diets) = 0 or r.tags @> p.diets)
      and (
        cardinality(p.equipment) = 0
        or exists (
          select 1 from public.recipe_tracks k
          where k.recipe_id = r.id and k.kind = any (p.equipment)
        )
      )
      and (
        cardinality(p.without_products) = 0
        or not exists (
          select 1 from public.recipe_ingredients i
          where i.recipe_id = r.id and not i.optional
            and i.product_id = any (p.without_products)
        )
      )
  )
  select
    f.id,
    coalesce(f.translated_title, f.title),
    f.cover_photo,
    f.total_sec,
    f.parallel_timers,
    f.main_process,
    f.author_id,
    pr.display_name,
    f.locale,
    f.translated_title is not null,
    count(*) over ()
  from found f
  left join public.profiles pr on pr.id = f.author_id
  order by f.rank, f.created_at desc, f.id
  limit 20
  offset greatest(page_index, 0) * 20;
$$;

revoke execute on function public.search_recipes(text, text, jsonb, integer) from public, anon;
grant execute on function public.search_recipes(text, text, jsonb, integer) to authenticated;

-- C1 · «Введення»: up to five recipe titles that start with, or contain, what is typed, in the
-- reader's language when the recipe has it. Product names come from the catalogue on the device.
create function public.suggest_recipe_titles(typed text, reader_locale text)
returns table (title text)
language sql
stable
security invoker
set search_path = ''
as $$
  with candidates as (
    select distinct coalesce(t.content ->> 'title', r.title) as title
    from public.recipes r
    left join public.recipe_translations t
      on t.recipe_id = r.id and t.locale = reader_locale and r.locale <> reader_locale
    where r.visibility = 'public'
      and r.moderation = 'approved'
      and r.deleted_at is null
      and strpos(lower(coalesce(t.content ->> 'title', r.title)), lower(btrim(typed))) > 0
      and char_length(btrim(typed)) >= 2
  )
  select c.title
  from candidates c
  order by strpos(lower(c.title), lower(btrim(typed))), char_length(c.title), c.title
  limit 5;
$$;

revoke execute on function public.suggest_recipe_titles(text, text) from public, anon;
grant execute on function public.suggest_recipe_titles(text, text) to authenticated;
