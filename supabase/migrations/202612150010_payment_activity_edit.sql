alter table public.demo_payments add column if not exists name text not null default '' check (length(name) <= 120);
create policy demo_payments_editor_delete on public.demo_payments for delete to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid() and active));
grant delete on public.demo_payments to authenticated;
