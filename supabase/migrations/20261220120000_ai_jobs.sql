-- E1 «З PDF-файлу» in the background (docs/06-interactions/E-create.md; owner decision
-- 11.12.2026). The `ai` function answers the app with a job id at once and goes on reading the
-- file and laying recipes out after the reply; the end is written here and sent as a push. The app
-- reads its own rows while it is open and deletes each once it has taken the result.

create table public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'pdf' check (kind in ('pdf')),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  -- done: `PdfJobResult` (domain/ai/pdfJob.ts); failed: an `AiErrorCode`.
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ai_jobs_user_idx on public.ai_jobs (user_id, created_at desc);

alter table public.ai_jobs enable row level security;
revoke all on public.ai_jobs from anon, authenticated;
grant select, delete on public.ai_jobs to authenticated;
grant select, insert, update, delete on public.ai_jobs to service_role;

create policy "ai_jobs: the owner reads" on public.ai_jobs
  for select to authenticated using (user_id = (select auth.uid()));

create policy "ai_jobs: the owner deletes" on public.ai_jobs
  for delete to authenticated using (user_id = (select auth.uid()));

-- The recipes' text is the person's own: rows nobody picked up go after three days.
select cron.schedule(
  'cleanup-ai-jobs',
  '37 3 * * *',
  $$delete from public.ai_jobs where created_at < now() - interval '3 days'$$
);
