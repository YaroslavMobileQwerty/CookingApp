-- Plan 3.1: the shopping list syncs from the device like the book (docs/02-architecture.md,
-- «Синхронізація «спершу на пристрої»»). Additive only.
--
-- One row per product and unit. The id is made on the device, so a row added offline keeps its
-- key. `checked` is a field that stays true whichever device is newer; the app enforces that when
-- it merges (`shopping_items: { sticky: ['checked'] }` in the sync engine).

create table public.shopping_items (
  id uuid primary key,
  -- Filled by the server: a guest's offline change lands in the account that finally sends it.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  -- Null when nothing says how much.
  amount numeric check (amount is null or amount >= 0),
  unit text not null,
  -- Shop department code for G1; the words live in i18n.
  department text not null default 'other',
  note text check (note is null or char_length(note) <= 80),
  checked boolean not null default false,
  -- The recipes the amount came from: [{ recipeId, title, amount, unit }].
  sources jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  field_clock jsonb not null default '{}'
);

create index shopping_items_user_id_idx on public.shopping_items (user_id);
-- Receiving other devices' rows reads by `updated_at` (the sync cursor).
create index shopping_items_user_updated_idx on public.shopping_items (user_id, updated_at);

create trigger shopping_items_set_updated_at before update on public.shopping_items
  for each row execute function public.set_updated_at();

alter table public.shopping_items enable row level security;

create policy "shopping_items: owner reads" on public.shopping_items for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "shopping_items: owner inserts" on public.shopping_items for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "shopping_items: owner updates" on public.shopping_items for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "shopping_items: owner deletes" on public.shopping_items for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.shopping_items to authenticated;
grant select, insert, update, delete on public.shopping_items to service_role;
