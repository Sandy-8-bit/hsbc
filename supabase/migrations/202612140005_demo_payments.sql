-- Fictional shared payment records; these do not initiate bank transfers.
create table public.demo_payments (
  id uuid primary key default gen_random_uuid(),
  beneficiary_id uuid references public.demo_beneficiaries(id) on delete set null,
  beneficiary_name text not null,
  bank_name text not null,
  account_last_four text not null check (account_last_four ~ '^[0-9]{4}$'),
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000000),
  method text not null check (method in ('IMPS', 'NEFT', 'RTGS')),
  remarks text not null default '' check (length(remarks) <= 200),
  status text not null default 'Pending' check (status = 'Pending'),
  created_at timestamptz not null default now(),
  check (method <> 'IMPS' or amount_paise <= 50000000)
);
alter table public.demo_payments enable row level security;
create policy demo_payments_read on public.demo_payments for select to anon, authenticated using (true);
create policy demo_payments_add on public.demo_payments for insert to anon, authenticated with check (true);
grant select, insert on public.demo_payments to anon, authenticated;
