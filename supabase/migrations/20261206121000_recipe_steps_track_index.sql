-- Covers the step → track foreign key (Supabase performance advisor, unindexed_foreign_keys).
create index recipe_steps_track_idx on public.recipe_steps (recipe_id, track_id);
