-- Reports on a person use the same name as the app and its analytics (`report_opened`,
-- `report_submitted`: target_kind `user`), not `profile`.
alter table public.reports drop constraint reports_target_kind_check;
alter table public.reports
  add constraint reports_target_kind_check
    check (target_kind in ('recipe', 'comment', 'photo', 'user'));
