-- Table privileges for the Data API. This project does not grant read or write on new tables to
-- the client roles by default, so every table the app uses is granted here explicitly; row level
-- security then decides which rows. The app always runs signed in (anonymously at least), so
-- `anon` gets nothing. TRUNCATE skips row level security and is never granted to a client role.

revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- Rows of the first two are created by the sign-up trigger, never by the client.
grant select, update on public.profiles, public.user_preferences to authenticated;

grant select on public.products, public.product_names to authenticated;

grant select, insert, update, delete on
  public.recipes,
  public.recipe_tracks,
  public.recipe_ingredients,
  public.recipe_steps,
  public.recipe_translations,
  public.recipe_snapshots,
  public.saved_recipes,
  public.notes,
  public.collections,
  public.collection_recipes
to authenticated;

-- The recipe-base pipeline and server functions write the base and the catalogue.
grant select, insert, update, delete on all tables in schema public to service_role;
