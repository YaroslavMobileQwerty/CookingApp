-- Products catalogue on the device (migration 20261213120000_product_catalog_device.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It always ends
-- with an exception, so everything rolls back. Read the result in the error.
--
-- Expected (13.12.2026): before=null queue=2 after=test-zz-weed second=test-zz-weed
-- other_locale=null touched=t queue_for_authenticated=denied.
do $$
declare
  rid uuid;
  before_link text;
  after_link text;
  second_link text;
  other_locale text;
  queue_count int;
  v1 timestamptz;
  v2 timestamptz;
  queue_access text := 'allowed';
begin
  insert into public.recipes (title, servings, locale, source)
  values ('Тест', 2, 'uk', '{"type":"manual"}') returning id into rid;
  insert into public.recipe_ingredients (recipe_id, id, position, name, unit)
  values (rid, 'i1', 0, 'Тестозілля', 'pcs'), (rid, 'i3', 2, 'Щось дивне', 'g');
  select product_id into before_link from public.recipe_ingredients where recipe_id = rid and id = 'i1';
  -- E3 «немає в довіднику»: both names wait in the queue.
  select count(*) into queue_count from public.product_queue where name in ('тестозілля', 'щось дивне');

  insert into public.products (id, department, updated_at)
  values ('test-zz-weed', 'produce', now() - interval '1 day');
  select updated_at into v1 from public.products where id = 'test-zz-weed';
  -- The product arrives with the name as a synonym: the waiting ingredient links to it.
  insert into public.product_names (product_id, locale, name, aliases)
  values ('test-zz-weed', 'uk', 'Тестотрава', array['тестозілля']), ('test-zz-weed', 'en', 'Testweed', '{}');
  select updated_at into v2 from public.products where id = 'test-zz-weed';
  select product_id into after_link from public.recipe_ingredients where recipe_id = rid and id = 'i1';

  -- A new ingredient with the product's name links on insert; another language's name does not.
  insert into public.recipe_ingredients (recipe_id, id, position, name, unit)
  values (rid, 'i2', 1, ' тестотрава ', 'pcs'), (rid, 'i4', 3, 'Testweed', 'pcs');
  select product_id into second_link from public.recipe_ingredients where recipe_id = rid and id = 'i2';
  select product_id into other_locale from public.recipe_ingredients where recipe_id = rid and id = 'i4';

  begin
    set local role authenticated;
    perform 1 from public.product_queue limit 1;
  exception when insufficient_privilege then
    queue_access := 'denied';
  end;
  reset role;

  raise exception 'RESULT before=% queue=% after=% second=% other_locale=% touched=% queue_for_authenticated=%',
    coalesce(before_link, 'null'), queue_count, after_link, second_link,
    coalesce(other_locale, 'null'), v2 > v1, queue_access;
end $$;
