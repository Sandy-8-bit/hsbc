-- Allow NEFT on scenario transactions and their published records.
alter table public.transactions drop constraint transactions_method_check;
alter table public.transactions add constraint transactions_method_check check (method in ('UPI','Card','Net banking','NEFT'));
create or replace function public.validate_scenario() returns trigger language plpgsql set search_path='' as $$
declare e jsonb;
begin
 if jsonb_typeof(new.draft->'transactions') is distinct from 'array' or length(trim(new.name)) not between 1 and 80
 or jsonb_array_length(new.draft->'transactions')>5000 or coalesce(new.draft->>'opening','') !~ '^[0-9]{1,11}$'
 then raise exception 'Invalid scenario data';end if;
 for e in select value from jsonb_array_elements(new.draft->'transactions') loop
 if not (e ?& array['reference','date','amount','method','store','status','type'])
 or coalesce(e->>'reference','') !~ '^DEMO-[A-Z0-9-]+$' or coalesce(e->>'amount','') !~ '^[1-9][0-9]{0,10}$'
 or (e->>'amount')::bigint>10000000000 or length(trim(e->>'store')) not between 1 and 80
 or e->>'method' not in ('UPI','Card','Net banking','NEFT') or e->>'type' not in ('Payment','Refund','Settlement')
 or e->>'status' not in ('Successful','Pending','Failed','Processed') then raise exception 'Invalid transaction';end if;
 perform (e->>'date')::timestamptz;
 end loop;
 if exists(select 1 from jsonb_array_elements(new.draft->'transactions') t group by t->>'reference' having count(*)>1) then raise exception 'Duplicate references';end if;
 return new;
end $$;
