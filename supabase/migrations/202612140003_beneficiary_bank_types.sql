alter table public.demo_beneficiaries drop constraint if exists demo_beneficiaries_bank_name_check;
alter table public.demo_beneficiaries add constraint demo_beneficiaries_bank_name_check
  check (bank_name in ('SBI', 'ICICI', 'HDFC', 'Axis', 'HSBC', 'Other Bank'));
