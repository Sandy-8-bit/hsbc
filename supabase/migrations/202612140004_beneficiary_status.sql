alter table public.demo_beneficiaries
  add column status text not null default 'done' check (status in ('pending', 'done'));
alter table public.demo_beneficiaries alter column status set default 'pending';
