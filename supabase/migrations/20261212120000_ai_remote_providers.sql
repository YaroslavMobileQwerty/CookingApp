-- Real model providers (docs/05-open-questions.md, question 36; owner-questions ПЛ5): besides
-- `none` and `mock`, `ai_settings.provider` may name a vendor and a model, `openai:<model>` or
-- `gemini:<model>`. The key is a function secret (OPENAI_API_KEY, GEMINI_API_KEY); without it the
-- `ai` and `moderation` functions answer `unavailable`. The check only widens: every value allowed
-- before stays allowed.
alter table public.ai_settings drop constraint ai_settings_provider_check;
alter table public.ai_settings
  add constraint ai_settings_provider_check check (
    provider in ('none', 'mock') or provider ~ '^(openai|gemini):[A-Za-z0-9._-]{1,80}$'
  );
