-- Plan 2.6: the book syncs from the device (docs/02-architecture.md, «Синхронізація «спершу на
-- пристрої»»). Additive only.

-- The owner of a row is whoever writes it: the device does not have to know its account id when
-- it queues a change (a guest saves before signing in). RLS still checks `user_id = auth.uid()`.
alter table public.recipes alter column author_id set default auth.uid();
alter table public.saved_recipes alter column user_id set default auth.uid();
alter table public.notes alter column user_id set default auth.uid();
alter table public.collections alter column user_id set default auth.uid();

-- H2 «Змінити обкладинку»: `{ "recipeId": … }` or `{ "file": … }`; null means the first recipe.
alter table public.collections add column cover jsonb;

-- H2 «Змінити порядок».
alter table public.collection_recipes add column position smallint not null default 0;

-- The original of a rewritten recipe syncs like the copy itself: written once, replaced when the
-- recipe is rewritten again, removed with the copy.
alter table public.recipe_snapshots
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz,
  add column field_clock jsonb not null default '{}';

create trigger recipe_snapshots_set_updated_at before update on public.recipe_snapshots
  for each row execute function public.set_updated_at();
