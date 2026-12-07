-- B1 · «Що приготувати сьогодні» (owner decision 07.12.2026, Т81): the recipes the app picks the
-- three cards from (`src/domain/discover/today.ts`). `search_recipes` gives twenty rows a page,
-- newest first, without the cuisine and the tags the picking rule reads, so it cannot hold the
-- pool. Base recipes only (public, approved, no author), the title in the reader's language.
--
-- `filters` takes the A3 restrictions under the keys `search_recipes` uses and keeps them out the
-- same way: { withoutProducts?: text[], withoutTags?: text[], withoutWords?: text[],
-- noOven?: boolean }. Other keys are ignored. Up to 300 recipes, newest first.
create function public.today_suggestion_pool(
  reader_locale text,
  filters jsonb default '{}'
)
returns table (
  id uuid,
  title text,
  cover_photo jsonb,
  total_sec integer,
  parallel_timers smallint,
  main_process text,
  cuisine text,
  tags text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      coalesce(array(select jsonb_array_elements_text(filters -> 'withoutProducts')), '{}')
        as without_products,
      coalesce(array(select jsonb_array_elements_text(filters -> 'withoutTags')), '{}')
        as without_tags,
      coalesce(
        array(select lower(btrim(w)) from jsonb_array_elements_text(filters -> 'withoutWords') w
              where btrim(w) <> ''),
        '{}'
      ) as without_words,
      coalesce((filters ->> 'noOven')::boolean, false) as no_oven
  )
  select
    r.id,
    coalesce(t.content ->> 'title', r.title),
    r.cover_photo,
    r.total_sec,
    r.parallel_timers,
    r.main_process,
    r.cuisine,
    r.tags
  from public.recipes r
  cross join params p
  left join public.recipe_translations t
    on t.recipe_id = r.id and t.locale = reader_locale and r.locale <> reader_locale
  where r.visibility = 'public'
    and r.moderation = 'approved'
    and r.deleted_at is null
    and r.author_id is null
    and (
      cardinality(p.without_products) = 0
      or not exists (
        select 1 from public.recipe_ingredients i
        where i.recipe_id = r.id and not i.optional
          and i.product_id = any (p.without_products)
      )
    )
    and not (r.tags && p.without_tags)
    and (
      cardinality(p.without_words) = 0
      or not exists (
        select 1 from public.recipe_ingredients i, unnest(p.without_words) w
        where i.recipe_id = r.id and strpos(lower(i.name), w) > 0
      )
    )
    and (
      not p.no_oven
      or (
        not exists (
          select 1 from public.recipe_tracks k where k.recipe_id = r.id and k.kind = 'oven'
        )
        and not exists (
          select 1 from public.recipe_steps s where s.recipe_id = r.id and s.process = 'bake'
        )
      )
    )
  order by r.created_at desc, r.id
  limit 300;
$$;

revoke execute on function public.today_suggestion_pool(text, jsonb) from public, anon;
grant execute on function public.today_suggestion_pool(text, jsonb) to authenticated;
