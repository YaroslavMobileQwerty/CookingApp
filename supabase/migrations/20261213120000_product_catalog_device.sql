-- The products catalogue on the device (plan 2.4, 3.1, 3.2 leftovers; docs/02-architecture.md,
-- «Довідник продуктів на пристрої»): what a product is made of for the C2/C3 filters, a version
-- the device can check cheaply, the E3 queue of names the catalogue does not know, and linking an
-- ingredient to a product without its author once the product exists.

-- What a product is made of (`meat`, `dairy`, `gluten`… — `PRODUCT_TAGS` in
-- src/domain/products/catalog.ts). The recipe-base pipeline does not write it yet: until it does,
-- the column stays empty and is filled by hand.
alter table public.products add column tags text[] not null default '{}';

-- The device keeps the catalogue and refetches it when `count(products)` or `max(updated_at)`
-- changes. A change of a name or a synonym alone touches its product, so the version moves too.
create or replace function public.touch_products_of_names()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.products p
  set updated_at = now()
  where p.id in (select distinct c.product_id from changed_names c);
  return null;
end;
$$;

-- E3 «немає в довіднику»: once a product with this name (or synonym) is added, every unlinked
-- ingredient of a recipe in that language links to it, without its author.
create or replace function public.link_ingredients_to_names()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.products p
  set updated_at = now()
  where p.id in (select distinct c.product_id from changed_names c);

  with words as (
    select c.product_id, c.locale, lower(btrim(w.word)) as word
    from changed_names c
    cross join lateral unnest(array[c.name] || c.aliases) as w(word)
    where btrim(w.word) <> ''
  )
  update public.recipe_ingredients i
  set product_id = words.product_id
  from public.recipes r, words
  where r.id = i.recipe_id
    and i.product_id is null
    and r.locale = words.locale
    and lower(btrim(i.name)) = words.word;
  return null;
end;
$$;

create trigger product_names_link_inserted
after insert on public.product_names
referencing new table as changed_names
for each statement execute function public.link_ingredients_to_names();

create trigger product_names_link_updated
after update on public.product_names
referencing new table as changed_names
for each statement execute function public.link_ingredients_to_names();

create trigger product_names_touch_deleted
after delete on public.product_names
referencing old table as changed_names
for each statement execute function public.touch_products_of_names();

create index product_names_locale_name_idx on public.product_names (locale, lower(btrim(name)));

-- An ingredient saved without a product (written offline, or before the product existed) links
-- to one whose name or synonym in the recipe's language is exactly its name.
create or replace function public.link_new_ingredient()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipe_locale text;
  word text := lower(btrim(new.name));
begin
  if new.product_id is not null or word = '' then
    return new;
  end if;
  select r.locale into recipe_locale from public.recipes r where r.id = new.recipe_id;
  select n.product_id into new.product_id
  from public.product_names n
  where n.locale = recipe_locale
    and (
      lower(btrim(n.name)) = word
      or exists (select 1 from unnest(n.aliases) as a(alias) where lower(btrim(a.alias)) = word)
    )
  order by n.product_id
  limit 1;
  return new;
end;
$$;

create trigger recipe_ingredients_link_product
before insert on public.recipe_ingredients
for each row execute function public.link_new_ingredient();

-- The queue a person works through when adding products (E3 «немає в довіднику»): every name
-- recipes use without a product, by language, the most used first. Service role only, like
-- `moderation_queue`; the pipeline's own queue is `scripts/recipe-base/work/products-queue.json`.
create view public.product_queue
with (security_invoker = true)
as
select
  r.locale,
  lower(btrim(i.name)) as name,
  count(distinct i.recipe_id) as recipes_count,
  max(i.updated_at) as last_used_at
from public.recipe_ingredients i
join public.recipes r on r.id = i.recipe_id
where i.product_id is null
  and r.deleted_at is null
  and btrim(i.name) <> ''
group by r.locale, lower(btrim(i.name))
order by recipes_count desc, last_used_at desc;

revoke all on public.product_queue from public, anon, authenticated;
grant select on public.product_queue to service_role;

revoke execute on function public.touch_products_of_names() from public, anon, authenticated;
revoke execute on function public.link_ingredients_to_names() from public, anon, authenticated;
revoke execute on function public.link_new_ingredient() from public, anon, authenticated;
