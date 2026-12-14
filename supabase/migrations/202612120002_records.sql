-- Each published snapshot has its own merchant and store identifiers.
create table public.merchants (
 id uuid primary key default gen_random_uuid(), version_id uuid not null references public.scenario_versions,
 display_name text not null, demo_reference text not null check(demo_reference like 'DEMO-%'),
 status text not null, category text not null, unique(version_id,id)
);
create table public.stores (
 id uuid primary key default gen_random_uuid(), version_id uuid not null references public.scenario_versions,
 merchant_id uuid not null, name text not null, location_label text not null,
 foreign key(version_id,merchant_id) references public.merchants(version_id,id),
 unique(version_id,id), unique(version_id,name)
);
create table public.transactions (
 id uuid primary key default gen_random_uuid(), version_id uuid not null references public.scenario_versions,
 merchant_id uuid not null, store_id uuid not null, demo_reference text not null check(demo_reference ~ '^DEMO-[A-Z0-9-]+$'),
 occurred_at timestamptz not null, amount_paise bigint not null check(amount_paise between 1 and 10000000000),
 type text not null check(type in ('Payment','Refund','Settlement')),
 method text not null check(method in ('UPI','Card','Net banking')),
 status text not null check(status in ('Successful','Processed','Pending','Failed')),
 foreign key(version_id,merchant_id) references public.merchants(version_id,id),
 foreign key(version_id,store_id) references public.stores(version_id,id), unique(version_id,demo_reference), unique(version_id,id)
);
create index transactions_by_time on public.transactions(version_id,occurred_at desc);
alter table public.merchants enable row level security;
alter table public.stores enable row level security;
alter table public.transactions enable row level security;
create function public.materialize_version() returns trigger language plpgsql set search_path='' as $$
declare merchant uuid;
begin
 insert into public.merchants(version_id,display_name,demo_reference,status,category)
 values(new.id,new.payload->>'name','DEMO-MER-001','Active','Retail') returning id into merchant;
 insert into public.stores(version_id,merchant_id,name,location_label)
 select distinct new.id,merchant,entry->>'store',entry->>'store' from jsonb_array_elements(new.payload->'transactions') entry;
 insert into public.transactions(version_id,merchant_id,store_id,demo_reference,occurred_at,amount_paise,type,method,status)
 select new.id,merchant,s.id,t->>'reference',(t->>'date')::timestamptz,(t->>'amount')::bigint,t->>'type',t->>'method',t->>'status'
 from jsonb_array_elements(new.payload->'transactions') t
 join public.stores s on s.version_id=new.id and s.name=t->>'store';
 return new;
end $$;
create trigger materialize_version after insert on public.scenario_versions for each row execute function public.materialize_version();
create function public.validate_scenario() returns trigger language plpgsql set search_path='' as $$
declare e jsonb;
begin
 if jsonb_typeof(new.draft->'transactions') is distinct from 'array' or length(trim(new.name)) not between 1 and 80
 or jsonb_array_length(new.draft->'transactions')>5000 or coalesce(new.draft->>'opening','') !~ '^[0-9]{1,11}$'
 then raise exception 'Invalid scenario data';end if;
 for e in select value from jsonb_array_elements(new.draft->'transactions') loop
 if not (e ?& array['reference','date','amount','method','store','status','type'])
 or coalesce(e->>'reference','') !~ '^DEMO-[A-Z0-9-]+$' or coalesce(e->>'amount','') !~ '^[1-9][0-9]{0,10}$'
 or (e->>'amount')::bigint>10000000000 or length(trim(e->>'store')) not between 1 and 80
 or e->>'method' not in ('UPI','Card','Net banking') or e->>'type' not in ('Payment','Refund','Settlement')
 or e->>'status' not in ('Successful','Pending','Failed','Processed') then raise exception 'Invalid transaction';end if;
 perform (e->>'date')::timestamptz;
 end loop;
 if exists(select 1 from jsonb_array_elements(new.draft->'transactions') t group by t->>'reference' having count(*)>1) then raise exception 'Duplicate references';end if;
 return new;
end $$;
create trigger validate_scenario before insert or update on public.scenarios for each row execute function public.validate_scenario();
