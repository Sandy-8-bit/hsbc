alter table public.scenarios add column published_version_id uuid references public.scenario_versions;
alter table public.scenario_versions add column opening_balance_paise bigint generated always as ((payload->>'opening')::bigint) stored;
alter table public.stores add column demo_reference text;
alter table public.stores add unique(version_id,demo_reference);
alter table public.transactions add column description text not null default 'Synthetic activity';
create table public.settlements(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null,scheduled_at timestamptz not null,completed_at timestamptz,status text not null check(status in ('Pending','Completed','Failed')),gross_paise bigint not null,fee_paise bigint not null,tax_paise bigint not null,unique(version_id,id),unique(version_id,demo_reference));
create table public.settlement_items(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,settlement_id uuid not null,transaction_id uuid not null,foreign key(version_id,settlement_id) references public.settlements(version_id,id),foreign key(version_id,transaction_id) references public.transactions(version_id,id),unique(version_id,transaction_id));
alter table public.settlements enable row level security;
alter table public.settlement_items enable row level security;
create table public.terminals(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),store_id uuid not null,foreign key(version_id,store_id) references public.stores(version_id,id));
alter table public.terminals enable row level security;
create table public.notifications(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),title text not null,message text not null,severity text not null);
alter table public.notifications enable row level security;
create table public.support_cases(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),subject text not null);
alter table public.support_cases enable row level security;
create table public.demo_team(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),display_name text not null,role text not null);
alter table public.demo_team enable row level security;
create table public.demo_cards(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),alias text not null,limit_paise bigint not null check(limit_paise>=0));
alter table public.demo_cards enable row level security;
create table public.demo_accounts(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),alias text not null,holds_paise bigint not null check(holds_paise>=0));
alter table public.demo_accounts enable row level security;
create table public.disputes(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),transaction_id uuid not null,reason text not null,foreign key(version_id,transaction_id) references public.transactions(version_id,id));
alter table public.disputes enable row level security;
create table public.refunds(id uuid primary key default gen_random_uuid(),version_id uuid not null references public.scenario_versions,demo_reference text not null check(demo_reference like 'DEMO-%'),status text not null,created_at timestamptz not null,unique(version_id,demo_reference),transaction_id uuid not null,refund_transaction_id uuid not null,amount_paise bigint not null check(amount_paise>0),unique(version_id,refund_transaction_id),foreign key(version_id,transaction_id) references public.transactions(version_id,id),foreign key(version_id,refund_transaction_id) references public.transactions(version_id,id));
alter table public.refunds enable row level security;
create function public.project_content() returns trigger language plpgsql set search_path='' as $$
declare c jsonb:=new.payload->'content'; r jsonb; b uuid; gross bigint; fee bigint; m uuid;
begin
 update public.scenarios set published_version_id=new.id where id=new.scenario_id;
 select id into strict m from public.merchants where version_id=new.id;
 for r in select value from jsonb_array_elements(c->'stores') loop
 insert into public.stores(version_id,merchant_id,name,location_label,demo_reference) values(new.id,m,r->>'label',r->>'detail',r->>'reference') on conflict(version_id,name) do update set demo_reference=excluded.demo_reference,location_label=excluded.location_label;
 end loop;
 for r in select value from jsonb_array_elements(new.payload->'batches') loop
 select coalesce(sum(amount_paise),0) into gross from public.transactions where version_id=new.id and demo_reference in(select jsonb_array_elements_text(r->'items'));
 fee=round(gross::numeric/100);
 insert into public.settlements(version_id,demo_reference,scheduled_at,completed_at,status,gross_paise,fee_paise,tax_paise) values(new.id,r->>'reference',(r->>'date')::timestamptz,case when r->>'status'='Completed' then (r->>'date')::timestamptz end,r->>'status',gross,fee,round(fee*.18)) returning id into b;
 insert into public.settlement_items(version_id,settlement_id,transaction_id) select new.id,b,(select id from public.transactions where version_id=new.id and demo_reference=item and type='Payment' and status='Successful') from jsonb_array_elements_text(r->'items') item;
 end loop;
for r in select value from jsonb_array_elements(c->'terminals') loop insert into public.terminals(version_id,demo_reference,status,created_at,store_id) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,(select id from public.stores where version_id=new.id and demo_reference=r->>'link'));end loop;
for r in select value from jsonb_array_elements(c->'notifications') loop insert into public.notifications(version_id,demo_reference,status,created_at,title,message,severity) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label',r->>'detail',r->>'status');end loop;
for r in select value from jsonb_array_elements(c->'support_cases') loop insert into public.support_cases(version_id,demo_reference,status,created_at,subject) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label');end loop;
for r in select value from jsonb_array_elements(c->'demo_team') loop insert into public.demo_team(version_id,demo_reference,status,created_at,display_name,role) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label',r->>'detail');end loop;
for r in select value from jsonb_array_elements(c->'demo_accounts') loop insert into public.demo_accounts(version_id,demo_reference,status,created_at,alias,holds_paise) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label',(r->>'amount')::bigint);end loop;
for r in select value from jsonb_array_elements(c->'demo_cards') loop insert into public.demo_cards(version_id,demo_reference,status,created_at,alias,limit_paise) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label',(r->>'amount')::bigint);end loop;
for r in select value from jsonb_array_elements(c->'disputes') loop insert into public.disputes(version_id,demo_reference,status,created_at,reason,transaction_id) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,r->>'label',(select id from public.transactions where version_id=new.id and demo_reference=r->>'link' and type='Payment'));end loop;
for r in select value from jsonb_array_elements(c->'refunds') loop insert into public.refunds(version_id,demo_reference,status,created_at,transaction_id,refund_transaction_id,amount_paise) values(new.id,r->>'reference',r->>'status',(r->>'date')::timestamptz,(select id from public.transactions where version_id=new.id and demo_reference=r->>'link' and type='Payment'),(select id from public.transactions where version_id=new.id and demo_reference=r->>'label' and type='Refund'),(select amount_paise from public.transactions where version_id=new.id and demo_reference=r->>'label'));end loop;
return new;end $$;
create trigger populate_content after insert on public.scenario_versions for each row execute function public.project_content();
drop policy editor_read on public.scenarios;
create policy editor_read on public.scenarios for select to authenticated using((created_by is null or created_by=auth.uid()) and exists(select 1 from public.admin_profiles where user_id=auth.uid() and active));
drop policy editor_history on public.audit_events;
create policy editor_history on public.audit_events for select to authenticated using(exists(select 1 from public.scenarios where id=scenario_id));
grant usage on schema public to authenticated,anon;
grant select on public.admin_profiles,public.scenarios,public.audit_events to authenticated;
create or replace function public.edit_scenario(target uuid,expected integer,operation text,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare old_row public.scenarios;
begin
 if not exists(select 1 from public.admin_profiles where user_id=auth.uid() and active) then raise exception 'Editor access denied'; end if;
 if operation='create' then insert into public.scenarios(name,draft,created_by) values(payload->>'name',payload,auth.uid()) returning id into target;
 else select * into old_row from public.scenarios where id=target for update;
 if old_row.created_by is not null and old_row.created_by<>auth.uid() then raise exception 'Scenario access denied';end if;
 if old_row.id is null or old_row.revision<>expected then raise exception 'Scenario changed. Reload before editing.';end if;
 if operation not in ('save','reset','publish') then raise exception 'Invalid operation';end if;
 if operation='reset' then select v.payload into strict payload from public.scenario_versions v join public.scenarios s on s.id=v.scenario_id where s.created_by is null order by v.created_at,v.version_number limit 1;end if;
 update public.scenarios set draft=payload,name=payload->>'name',revision=revision+1 where id=target;
 if operation='publish' then insert into public.scenario_versions(scenario_id,version_number,payload) values(target,expected+1,payload);end if;end if;
 insert into public.audit_events(actor_id,scenario_id,action,before_json,after_json) values(auth.uid(),target,operation,old_row.draft,payload);return target;
end $$;

create policy version_metadata on public.scenario_versions for select to authenticated using(exists(select 1 from public.scenarios where id=scenario_id));
grant select(id,version_number,scenario_id) on public.scenario_versions to authenticated;
create function public.validate_links() returns trigger language plpgsql set search_path='' as $$
declare p jsonb:=new.draft; r jsonb; k text;
begin
 if jsonb_typeof(p->'content') is distinct from 'object' or jsonb_typeof(p->'batches') is distinct from 'array' then raise exception 'Missing scenario collections';end if;
 foreach k in array array['stores','terminals','notifications','support_cases','demo_team','demo_cards','demo_accounts','disputes','refunds'] loop
 if jsonb_typeof(p->'content'->k) is distinct from 'array' then raise exception 'Invalid collection';end if;
 for r in select value from jsonb_array_elements(p->'content'->k) loop
 if coalesce(r->>'reference','') !~ '^DEMO-[A-Z0-9-]+$' or coalesce(length(trim(r->>'label')),0) not between 1 and 160 or not(r ?& array['date','detail','status','link','amount']) then raise exception 'Invalid content record';end if;perform (r->>'date')::timestamptz;end loop;
 if exists(select 1 from jsonb_array_elements(p->'content'->k) e group by e->>'reference' having count(*)>1) then raise exception 'Duplicate content reference';end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(p->'transactions') t where not exists(select from jsonb_array_elements(p->'content'->'stores') s where s->>'label'=t->>'store')) then raise exception 'Unknown store';end if;
 if exists(select 1 from jsonb_array_elements(p->'content'->'terminals') t where not exists(select from jsonb_array_elements(p->'content'->'stores') s where s->>'reference'=t->>'link')) then raise exception 'Unknown terminal store';end if;
 if exists(select 1 from jsonb_array_elements(p->'batches') b where jsonb_array_length(b->'items')=0 or b->>'status' not in ('Completed','Pending','Failed')) then raise exception 'Invalid batch';end if;
 if exists(select 1 from jsonb_array_elements(p->'batches') b cross join lateral jsonb_array_elements_text(b->'items') item where not exists(select from jsonb_array_elements(p->'transactions') t where t->>'reference'=item and t->>'type'='Payment' and t->>'status'='Successful')) or exists(select 1 from jsonb_array_elements(p->'batches') b cross join lateral jsonb_array_elements_text(b->'items') item group by item having count(*)>1) then raise exception 'Invalid settlement link';end if;
 if exists(select 1 from jsonb_array_elements(p->'content'->'refunds') r1 where not exists(select from jsonb_array_elements(p->'transactions') t,jsonb_array_elements(p->'transactions') pay where t->>'reference'=r1->>'label' and t->>'type'='Refund' and pay->>'reference'=r1->>'link' and pay->>'type'='Payment' and pay->>'status'='Successful' and (pay->>'date')::timestamptz<=(t->>'date')::timestamptz)) then raise exception 'Invalid refund link';end if;
 return new;
end $$;
create trigger validate_links before insert or update of draft on public.scenarios for each row execute function public.validate_links();

-- Publications and event history are append-only, including for direct table updates.
create function public.reject_history_change() returns trigger language plpgsql as $$
begin raise exception 'Published versions and audit history are immutable';end $$;
create trigger immutable_publication before update or delete on public.scenario_versions for each row execute function public.reject_history_change();
create trigger immutable_audit before update or delete on public.audit_events for each row execute function public.reject_history_change();

create function public.check_refund_totals() returns trigger language plpgsql set search_path='' as $$
declare data jsonb:=new.draft;
begin
 if new.name ~* '\mHSBC\M' then raise exception 'Use a fictional merchant name';end if;
 if exists(
 with tx as(select e->>'reference' ref,e->>'type' kind,(e->>'amount')::bigint amount from jsonb_array_elements(data->'transactions') e),
 links as(select e->>'link' payment,e->>'label' refund from jsonb_array_elements(data->'content'->'refunds') e)
 select 1 from tx t where t.kind='Refund' and (select count(*) from links where refund=t.ref)<>1
 union all select 1 from links l join tx r on r.ref=l.refund join tx p on p.ref=l.payment group by p.ref,p.amount having sum(r.amount)>p.amount
 ) then raise exception 'Each refund must link once and fit its payment amount';end if;
 if exists(select from jsonb_array_elements(data->'content'->'disputes') d where not exists(select from jsonb_array_elements(data->'transactions') t where t->>'type'='Payment' and t->>'status'='Successful' and t->>'reference'=d->>'link')) then raise exception 'Invalid dispute payment';end if;
 return new;
end $$;
create trigger check_refunds before insert or update of draft on public.scenarios for each row execute function public.check_refund_totals();
