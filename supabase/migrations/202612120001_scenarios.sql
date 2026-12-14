create table public.admin_profiles(user_id uuid primary key references auth.users, active boolean not null default false, role text not null default 'editor' check(role='editor'));
create table public.scenarios(id uuid primary key default gen_random_uuid(),name text not null,draft jsonb not null,revision integer not null default 1,created_by uuid references auth.users,created_at timestamptz default now());
create table public.scenario_versions(id uuid primary key default gen_random_uuid(),scenario_id uuid not null references scenarios,version_number integer not null,payload jsonb not null,created_at timestamptz not null default now(),unique(scenario_id,version_number));
create table public.audit_events(id uuid primary key default gen_random_uuid(),actor_id uuid references auth.users,scenario_id uuid references scenarios,action text not null,before_json jsonb,after_json jsonb,created_at timestamptz default now());
alter table admin_profiles enable row level security;
alter table scenarios enable row level security;
alter table scenario_versions enable row level security;
alter table audit_events enable row level security;
create policy own_profile on admin_profiles for select to authenticated using(user_id=auth.uid());
create policy editor_read on scenarios for select to authenticated using(exists(select 1 from admin_profiles where user_id=auth.uid() and active));
create policy editor_history on audit_events for select to authenticated using(exists(select 1 from admin_profiles where user_id=auth.uid() and active));
create function public.published_preview() returns jsonb language sql stable security definer set search_path='' as $$select jsonb_build_object('version',version_number,'draft',payload) from public.scenario_versions order by created_at desc limit 1$$;
create function public.edit_scenario(target uuid,expected integer,operation text,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare old_row public.scenarios;
begin
 if not exists(select 1 from public.admin_profiles where user_id=auth.uid() and active) then raise exception 'Editor access denied'; end if;
 if operation='create' then insert into public.scenarios(name,draft,created_by) values(payload->>'name',payload,auth.uid()) returning id into target;
 else select * into old_row from public.scenarios where id=target for update;
 if old_row.id is null or old_row.revision<>expected then raise exception 'Scenario changed. Reload before editing.';end if;
 if operation not in ('save','reset','publish') then raise exception 'Invalid operation';end if;
 update public.scenarios set draft=payload,name=payload->>'name',revision=revision+1 where id=target;
 if operation='publish' then insert into public.scenario_versions(scenario_id,version_number,payload) values(target,expected+1,payload);end if;end if;
 insert into public.audit_events(actor_id,scenario_id,action,before_json,after_json) values(auth.uid(),target,operation,old_row.draft,payload);return target;
end $$;
revoke all on function public.edit_scenario(uuid,integer,text,jsonb) from public,anon;
grant execute on function public.edit_scenario(uuid,integer,text,jsonb) to authenticated;