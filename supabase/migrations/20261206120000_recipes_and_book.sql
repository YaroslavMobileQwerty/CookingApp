-- Plan 2.1: the recipe as tracks and steps (docs/02-architecture.md, «Модель даних»), the
-- products catalogue, translations, the notebook snapshot, notes, collections and saved recipes,
-- plus storage for covers, step photos and avatars. Row level security on every table.
--
-- Who reads what until the community arrives (phase 4):
--   * base recipes (author_id is null) and the catalogue: every account, the anonymous one too;
--   * a user's own recipes, notes, collections and saved list: only that user.
-- Base recipes and the catalogue are written by the recipe-base pipeline with the service role,
-- which bypasses RLS; no client policy lets anyone write them.
--
-- Sync (plan 2.2): every table the app writes has `updated_at`; rows the app deletes while
-- offline get `deleted_at` instead of disappearing, so another device learns about the delete.

-- Products catalogue -----------------------------------------------------------------------------

-- One product, many names: the shopping list merges by `id`, never by text.
create table public.products (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9_-]*$'),
  -- Shop department for G1 grouping («Овочі», «Молочне»): the code, the words live in i18n.
  department text not null,
  updated_at timestamptz not null default now()
);

create table public.product_names (
  product_id text not null references public.products (id) on delete cascade,
  locale text not null check (locale in ('uk', 'en', 'de', 'pt')),
  name text not null check (char_length(name) between 1 and 120),
  -- Other words people type for the same product, for matching while typing (E3).
  aliases text[] not null default '{}',
  primary key (product_id, locale)
);

-- Recipes ----------------------------------------------------------------------------------------

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  -- Null for a recipe of the base.
  author_id uuid references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  -- { file, author?, license?, sourceUrl? }: a cover has its own author and licence.
  cover_photo jsonb,
  servings smallint not null check (servings between 1 and 100),
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  cuisine text,
  tags text[] not null default '{}',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  locale text not null check (locale in ('uk', 'en', 'de', 'pt')),
  -- { type, url?, parentRecipeId?, provider?, license?, attribution?, modified? }
  source jsonb not null check (
    source ? 'type'
    and source ->> 'type' in ('manual', 'ai', 'import', 'api', 'fork')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index recipes_author_id_idx on public.recipes (author_id);

create table public.recipe_tracks (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  id text not null,
  position smallint not null,
  kind text not null check (
    kind in ('pot', 'pan', 'oven', 'board', 'bowl', 'kettle', 'grill', 'multicooker', 'other')
  ),
  label text not null,
  updated_at timestamptz not null default now(),
  primary key (recipe_id, id)
);

create table public.recipe_ingredients (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  id text not null,
  position smallint not null,
  product_id text references public.products (id) on delete set null,
  name text not null,
  -- Null for «за смаком».
  amount numeric check (amount is null or amount >= 0),
  unit text not null,
  -- «для соусу», «для тіста».
  "group" text,
  optional boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (recipe_id, id)
);

create index recipe_ingredients_product_id_idx on public.recipe_ingredients (product_id);

create table public.recipe_steps (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  -- Unique across all recipes: a cooking session addresses a step by this id alone.
  id text not null,
  position smallint not null,
  track_id text not null,
  title text not null,
  text text not null,
  -- { file, author?, license?, sourceUrl? }
  photo jsonb,
  timer_label text,
  ring_label text,
  action_label text,
  process text not null check (
    process in ('boil', 'simmer', 'fry', 'bake', 'chop', 'mix', 'rest', 'chill', 'kettle', 'other')
  ),
  duration_sec integer check (duration_sec is null or duration_sec > 0),
  attention text not null check (attention in ('active', 'passive')),
  -- 'low' | 'medium' | 'high' | { tempC }
  heat jsonb,
  depends_on text[] not null default '{}',
  -- [{ everySec, text }]
  reminders jsonb,
  ingredient_ids text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (recipe_id, id),
  -- A step with a timer names it in the timers block.
  check (duration_sec is null or timer_label is not null),
  foreign key (recipe_id, track_id) references public.recipe_tracks (recipe_id, id)
    on delete cascade deferrable initially deferred
);

-- Only the words of a recipe in another release language, keyed by the original's ids
-- (`RecipeTranslation`, domain/recipe/translation.ts; question 34).
create table public.recipe_translations (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  locale text not null check (locale in ('uk', 'en', 'de', 'pt')),
  content jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (recipe_id, locale)
);

-- The notebook (2.5): the original as it was when the user made their copy, so the copy keeps
-- working when the author changes or deletes theirs.
create table public.recipe_snapshots (
  recipe_id uuid primary key references public.recipes (id) on delete cascade,
  original jsonb not null,
  created_at timestamptz not null default now()
);

-- The book ---------------------------------------------------------------------------------------

create table public.saved_recipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  saved_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, recipe_id)
);

create index saved_recipes_recipe_id_idx on public.saved_recipes (recipe_id);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  target_kind text not null check (target_kind in ('recipe', 'ingredient', 'step')),
  -- The ingredient or step id; null for a note on the whole recipe.
  target_id text,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((target_kind = 'recipe') = (target_id is null))
);

create index notes_user_id_idx on public.notes (user_id);
create index notes_recipe_id_idx on public.notes (recipe_id);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index collections_user_id_idx on public.collections (user_id);

create table public.collection_recipes (
  collection_id uuid not null references public.collections (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (collection_id, recipe_id)
);

create index collection_recipes_recipe_id_idx on public.collection_recipes (recipe_id);

-- updated_at -------------------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'products', 'recipes', 'recipe_tracks', 'recipe_ingredients', 'recipe_steps',
    'recipe_translations', 'saved_recipes', 'notes', 'collections', 'collection_recipes'
  ] loop
    execute format(
      'create trigger %1$s_set_updated_at before update on public.%1$s '
      'for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

-- Row level security -----------------------------------------------------------------------------

alter table public.products enable row level security;
alter table public.product_names enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_tracks enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.recipe_translations enable row level security;
alter table public.recipe_snapshots enable row level security;
alter table public.saved_recipes enable row level security;
alter table public.notes enable row level security;
alter table public.collections enable row level security;
alter table public.collection_recipes enable row level security;

create policy "products: everyone reads"
  on public.products for select to authenticated using (true);

create policy "product_names: everyone reads"
  on public.product_names for select to authenticated using (true);

-- A recipe is readable by its author, and every base recipe by everyone.
create policy "recipes: base and own are readable"
  on public.recipes for select to authenticated
  using (author_id is null or (select auth.uid()) = author_id);

create policy "recipes: author creates"
  on public.recipes for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "recipes: author updates"
  on public.recipes for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "recipes: author deletes"
  on public.recipes for delete to authenticated
  using ((select auth.uid()) = author_id);

-- The parts of a recipe follow the recipe. The read check goes through `recipes`, whose own
-- policy decides; the write check asks for the author.
create or replace function public.is_recipe_author(target uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = target and r.author_id = (select auth.uid())
  );
$$;

create or replace function public.can_read_recipe(target uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (select 1 from public.recipes r where r.id = target);
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'recipe_tracks', 'recipe_ingredients', 'recipe_steps', 'recipe_translations',
    'recipe_snapshots'
  ] loop
    execute format(
      'create policy "%1$s: readable with the recipe" on public.%1$s for select '
      'to authenticated using (public.can_read_recipe(recipe_id))',
      table_name
    );
    execute format(
      'create policy "%1$s: author inserts" on public.%1$s for insert '
      'to authenticated with check (public.is_recipe_author(recipe_id))',
      table_name
    );
    execute format(
      'create policy "%1$s: author updates" on public.%1$s for update '
      'to authenticated using (public.is_recipe_author(recipe_id)) '
      'with check (public.is_recipe_author(recipe_id))',
      table_name
    );
    execute format(
      'create policy "%1$s: author deletes" on public.%1$s for delete '
      'to authenticated using (public.is_recipe_author(recipe_id))',
      table_name
    );
  end loop;
end;
$$;

-- Saved recipes, notes and collections belong to one user.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['saved_recipes', 'notes', 'collections'] loop
    execute format(
      'create policy "%1$s: owner reads" on public.%1$s for select '
      'to authenticated using ((select auth.uid()) = user_id)',
      table_name
    );
    execute format(
      'create policy "%1$s: owner inserts" on public.%1$s for insert '
      'to authenticated with check ((select auth.uid()) = user_id)',
      table_name
    );
    execute format(
      'create policy "%1$s: owner updates" on public.%1$s for update '
      'to authenticated using ((select auth.uid()) = user_id) '
      'with check ((select auth.uid()) = user_id)',
      table_name
    );
    execute format(
      'create policy "%1$s: owner deletes" on public.%1$s for delete '
      'to authenticated using ((select auth.uid()) = user_id)',
      table_name
    );
  end loop;
end;
$$;

-- A saved recipe or a note must point at a recipe the user can read.
create policy "saved_recipes: only readable recipes"
  on public.saved_recipes as restrictive for insert to authenticated
  with check (public.can_read_recipe(recipe_id));

create policy "notes: only readable recipes"
  on public.notes as restrictive for insert to authenticated
  with check (public.can_read_recipe(recipe_id));

create or replace function public.owns_collection(target uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.collections c
    where c.id = target and c.user_id = (select auth.uid())
  );
$$;

create policy "collection_recipes: owner reads"
  on public.collection_recipes for select to authenticated
  using (public.owns_collection(collection_id));

create policy "collection_recipes: owner inserts"
  on public.collection_recipes for insert to authenticated
  with check (public.owns_collection(collection_id) and public.can_read_recipe(recipe_id));

create policy "collection_recipes: owner updates"
  on public.collection_recipes for update to authenticated
  using (public.owns_collection(collection_id))
  with check (public.owns_collection(collection_id));

create policy "collection_recipes: owner deletes"
  on public.collection_recipes for delete to authenticated
  using (public.owns_collection(collection_id));

-- Storage ----------------------------------------------------------------------------------------
-- recipe-media: `base/<recipeId>/…` for the base (written by the pipeline only), and
-- `<userId>/<recipeId>/…` for a user's covers and step photos. avatars: `<userId>/…`.
-- Both buckets are private; the app reads through signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('recipe-media', 'recipe-media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "recipe-media: base and own are readable"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'recipe-media'
    and (
      (storage.foldername(name))[1] = 'base'
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "recipe-media: owner uploads"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recipe-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "recipe-media: owner replaces"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'recipe-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'recipe-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "recipe-media: owner deletes"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'recipe-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars: owner reads"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: owner uploads"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars: owner replaces"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars: owner deletes"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
