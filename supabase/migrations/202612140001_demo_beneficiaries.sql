-- Shared, fictional demo data. This table is not suitable for real bank details.
create table if not exists public.demo_beneficiaries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  nickname text not null check (length(trim(nickname)) between 1 and 50),
  bank_name text not null check (bank_name in ('SBI', 'ICICI', 'HDFC', 'Axis')),
  account_number text not null check (account_number ~ '^[0-9]{4,18}$'),
  created_at timestamptz not null default now()
);
alter table public.demo_beneficiaries enable row level security;
create policy demo_beneficiaries_read on public.demo_beneficiaries for select to anon, authenticated using (true);
create policy demo_beneficiaries_add on public.demo_beneficiaries for insert to anon, authenticated with check (true);
grant select, insert on public.demo_beneficiaries to anon, authenticated;

insert into public.demo_beneficiaries (name, nickname, bank_name, account_number, created_at) values
('Aarav Sharma','Aarav','SBI','100000004521',now()-interval '1 day'),
('Priya Mehta','Priya','ICICI','100000007834',now()-interval '2 days'),
('Rohan Kapoor','Rohan','HDFC','100000002096',now()-interval '3 days'),
('Ananya Rao','Ananya','Axis','100000006173',now()-interval '4 days'),
('Arjun Patel','Arjun','SBI','100000008245',now()-interval '5 days'),
('Isha Nair','Isha','ICICI','100000001582',now()-interval '6 days'),
('Vikram Singh','Vikram','HDFC','100000009031',now()-interval '7 days'),
('Kavya Reddy','Kavya','Axis','100000003718',now()-interval '8 days'),
('Aditya Verma','Aditya','SBI','100000004662',now()-interval '9 days'),
('Neha Gupta','Neha','ICICI','100000005294',now()-interval '10 days'),
('Rahul Joshi','Rahul','HDFC','100000007316',now()-interval '11 days'),
('Meera Iyer','Meera','Axis','100000008107',now()-interval '12 days'),
('Karan Shah','Karan','SBI','100000002839',now()-interval '13 days'),
('Divya Menon','Divya','ICICI','100000006405',now()-interval '14 days'),
('Sanjay Kumar','Sanjay','HDFC','100000009572',now()-interval '15 days');
