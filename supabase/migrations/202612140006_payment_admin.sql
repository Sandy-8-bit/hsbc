create policy demo_payments_editor_update on public.demo_payments for update to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid() and active))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid() and active));
grant update on public.demo_payments to authenticated;
