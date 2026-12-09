-- J1 · the win-back discount (owner decision 08.12.2026; docs/06-interactions/J-system.md). Additive
-- only.
--
-- One row per discount taken. The app adds a row after a purchase with the win-back offer and
-- reads the count: an account gets the win-back discount at most twice. A row only ever takes
-- the discount away from its owner, so the owner may add rows; nobody may change or delete them.

create table public.subscription_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('winback')),
  plan text not null check (char_length(plan) between 1 and 40),
  used_at timestamptz not null default now()
);

create index subscription_offers_user_idx on public.subscription_offers (user_id, kind);

alter table public.subscription_offers enable row level security;

create policy "subscription_offers: owner reads" on public.subscription_offers for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "subscription_offers: owner inserts" on public.subscription_offers for insert
  to authenticated with check ((select auth.uid()) = user_id);

grant select, insert on public.subscription_offers to authenticated;
grant select, insert, update, delete on public.subscription_offers to service_role;
