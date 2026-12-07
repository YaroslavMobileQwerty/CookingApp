-- People, the rest (plan 4.3).
--
-- C1 «Друзі»: `search_recipes` takes `filters.friendsOnly`; the signature stays. The body is as in
-- 20261208121000_search_without.sql plus that condition.
-- I5 «Заблоковані»: `list_blocked()` — a blocked person's profile is hidden from the blocker by
-- RLS ("profiles: named are readable"), so the list comes from a security definer function.

create or replace function public.search_recipes(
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
        as without_products,
      coalesce(array(select jsonb_array_elements_text(filters -> 'withoutTags')), '{}')
        as without_tags,
      coalesce(
        array(select lower(btrim(w)) from jsonb_array_elements_text(filters -> 'withoutWords') w
              where btrim(w) <> ''),
        '{}'
      ) as without_words,
      coalesce((filters ->> 'noOven')::boolean, false) as no_oven,
      coalesce((filters ->> 'friendsOnly')::boolean, false) as friends_only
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
      and (
        not p.friends_only
        or exists (
          select 1 from public.friend_requests fr
          where fr.status = 'accepted'
            and (
              (fr.from_id = (select auth.uid()) and fr.to_id = r.author_id)
              or (fr.to_id = (select auth.uid()) and fr.from_id = r.author_id)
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

create function public.list_blocked()
returns table (id uuid, display_name text, avatar_path text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id, p.display_name, p.avatar_path, b.created_at
  from public.blocks b
  left join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

revoke execute on function public.list_blocked() from public, anon;
grant execute on function public.list_blocked() to authenticated;
