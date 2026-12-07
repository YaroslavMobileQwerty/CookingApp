-- The unit a product is usually measured in (Т80, decided 07.12.2026; docs/02-architecture.md,
-- «Довідник продуктів на пристрої»): a tap on a product suggestion in E3 puts it in. Written by
-- the recipe-base pipeline (`load-catalog`, `scripts/recipe-base/catalog/products.json`).
-- Nullable: a product without it leaves the ingredient's unit as it is.
-- The values must match `UNITS` in src/domain/units/types.ts.
alter table public.products
  add column default_unit text
  constraint products_default_unit_known check (
    default_unit in ('g', 'kg', 'ml', 'l', 'pcs', 'tsp', 'tbsp', 'cup', 'pinch', 'toTaste')
  );
