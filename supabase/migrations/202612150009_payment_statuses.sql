alter table public.demo_payments drop constraint if exists demo_payments_status_check;
alter table public.demo_payments add constraint demo_payments_status_check check (status in ('Pending', 'Processed', 'Successful', 'Failed'));
