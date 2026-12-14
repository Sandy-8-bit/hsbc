-- This is shared fictional demo data, not a private banking account.
create policy demo_beneficiaries_update on public.demo_beneficiaries for update to anon, authenticated using (true) with check (true);
create policy demo_beneficiaries_delete on public.demo_beneficiaries for delete to anon, authenticated using (true);
grant update, delete on public.demo_beneficiaries to anon, authenticated;
