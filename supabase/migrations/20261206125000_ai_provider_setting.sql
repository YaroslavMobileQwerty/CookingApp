-- Which model provider the `ai` edge function calls (plan 2.3). A row, not a deploy setting, so
-- the provider changes in one place without a redeploy. `none` answers every call with
-- `unavailable`; `mock` is the stand-in used on the development project until the provider test
-- (docs/05-open-questions.md, question 36) picks a real one.
alter table public.ai_settings
  add column provider text not null default 'none' check (provider in ('none', 'mock'));
