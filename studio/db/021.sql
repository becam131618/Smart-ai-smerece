-- Extend only unapproved plans. No rewrite of legacy task data.
alter table studio.objectives drop constraint objectives_steps_check,
 add constraint objective_length check(jsonb_typeof(steps)='array' and jsonb_array_length(steps) between 1 and 8 and position<jsonb_array_length(steps));

-- Preserve all guards in 020 and make completion depend on the selected plan.
do $migration$
declare body text:=pg_get_functiondef('studio.advance_objective(uuid,uuid,int,text,text)'::regprocedure);
begin
 if strpos(body,'if idx=7 then')=0 or strpos(body,'if op not in (''pause'',''cancel'')')=0 then raise exception 'unexpected 020'; end if;
 body:=replace(body,'if idx=7 then','if idx=jsonb_array_length(g.steps)-1 then');
 body:=replace(body,'if op not in (''pause'',''cancel'')', $guard$
 if g.plan_version>1 and op='approve' and not can('tools.use') then raise insufficient_privilege; end if;
 if op not in ('pause','cancel')$guard$);
 body:=replace(body,'op=''approve'' or ''tools.use''','(op=''approve'' and g.plan_version=1) or ''tools.use''');
 execute body;
end $migration$;

create table studio.planning_runs(
 id uuid primary key, office_id uuid not null, goal uuid not null references studio.objectives,
 actor uuid not null, expected int not null, model text not null,
 provider text not null default 'ollama' check(provider='ollama'),
 started timestamptz not null default clock_timestamp(), finished timestamptz,
 status text not null default 'running' check(status in ('running','proposed','failed','cancelled','applied','expired')),
 error_code text, result jsonb, usage jsonb,
 foreign key(goal,office_id) references studio.tasks(id,office_id),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id)
);
create index runs_goal on studio.planning_runs(goal,started desc);
create index runs_office on studio.planning_runs(office_id,started);
create unique index runs_slot on studio.planning_runs((true)) where status='running';
alter table studio.planning_runs enable row level security;
create policy own_proposals on studio.planning_runs for select using(
 exists(select from studio.me() u where u.id=actor and u.office_id=planning_runs.office_id
 and u.role in ('manager','workspace_owner') and studio.can('tools.use'))
 and exists(select from studio.objectives o where o.id=goal and o.office_id=planning_runs.office_id));
revoke all on studio.planning_runs from public,studio_app;
grant select on studio.planning_runs to studio_app;

-- Every operation is a short transaction. No session lock spans a fetch.
create function studio.planning(tenant uuid,target uuid,ver int,ticket uuid,op text,data jsonb)
returns void language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare u record; g objectives; r planning_runs; prev uuid; last_idx int:=-1; idx int; s jsonb; item jsonb; plan jsonb:='[]'; quota int;
begin
 perform pin_session();
 select task_limit into quota from offices where id=tenant and enabled for update;
 if not found then raise insufficient_privilege; end if;
 select * into u from me() where office_id=tenant and role in ('manager','workspace_owner') and can('tools.use');
 if not found then raise insufficient_privilege; end if;
 select * into g from objectives where office_id=tenant and id=target and creator=u.id
  and (budget is null or u.role='workspace_owner') for update;
 if not found then raise insufficient_privilege; end if;
 perform from office_memberships m join accounts a on a.id=m.account_id where a.id=u.id and a.enabled
  and m.office_id=tenant and m.status='active' and (m.role='workspace_owner' or (m.role='manager' and 'tools.use'=any(m.permissions) and g.budget is null))
  for share of a,m;
 if not found then raise insufficient_privilege; end if;
 update planning_runs set status='expired',error_code='timeout',finished=clock_timestamp()
  where status='running' and started<clock_timestamp()-interval '60 seconds';
 if op='cancel' then
  update planning_runs set status='cancelled',finished=clock_timestamp(),error_code='cancelled'
   where goal=target and id=ticket and actor=u.id and status='running';
  if not found then raise no_data_found; end if;
  return;
 end if;
 if g.state<>'plan' or g.plan_version<>1 or g.version is distinct from ver or
  (quota is not null and (select count(*) from tasks where office_id=tenant and stage<4)>quota) then raise exception 'stale'; end if;
 if op='begin' then
  if data->>'model' !~ '^[a-zA-Z0-9._:/-]{1,100}$' or data->>'model' ~* 'cloud' or
   (select count(*) from planning_runs where goal=target)>=3 or
   (select count(*) from planning_runs where office_id=tenant and started>clock_timestamp()-interval '1 hour')>=12 then raise exception 'quota'; end if;
  insert into planning_runs(id,office_id,goal,actor,expected,model) values(ticket,tenant,target,u.id,ver,data->>'model');
  return;
 end if;
 select * into r from planning_runs where goal=target and actor=u.id and id=ticket and expected=ver for update;
 if not found then raise no_data_found; end if;
 if op='fail' and r.status='running' and data->>'error' in ('invalid','timeout','offline','absent','denied','cancelled','unsupported') then
  update planning_runs set status='failed',error_code=data->>'error',finished=clock_timestamp() where id=ticket;
  return;
 end if;
 if op='save' and r.status='running' then
  if data->>'provider' is distinct from 'ollama' or data#>>'{usage,model}' is distinct from r.model or octet_length(data::text)>16000 then raise invalid_parameter_value; end if;
  r.result:=data->'plan';
 elsif op='apply' and r.status='proposed' then
  if exists(select from planning_runs where goal=target and started>r.started) then raise exception 'stale'; end if;
 else raise invalid_parameter_value; end if;
 if r.result->>'room' is distinct from g.department or jsonb_typeof(r.result->'steps') is distinct from 'array'
  or jsonb_array_length(r.result->'steps') not between 1 and 8 then raise invalid_parameter_value; end if;
 for item in select value from jsonb_array_elements(r.result->'steps') loop
  select ordinality-1,value into idx,s from jsonb_array_elements(g.steps) with ordinality where value->>'kind'=item->>'kind';
  if not found or idx<=last_idx or item->'staff' is distinct from s->'staff' or item->>'tool' is distinct from 'internal'
   or item->'approval' is distinct from 'true'::jsonb or item->>'previous' is distinct from plan->-1->>'kind' then raise invalid_parameter_value; end if;
  plan:=plan||jsonb_build_object('id',s->'id','kind',s->'kind','staff',s->'staff','depends',prev,'tool','internal',
    'attempts',0,'state','waiting','version',ver+1,'input',case when prev is null then jsonb_build_object('goal',target) end);
  prev:=(s->>'id')::uuid;last_idx:=idx;
 end loop;
 if op='save' then
  update planning_runs set status='proposed',result=r.result,usage=data->'usage',finished=clock_timestamp() where id=ticket;
 else
  update objectives set steps=plan,version=ver+1,plan_version=2,updated_at=clock_timestamp(),
    journal=journal||jsonb_build_object('at',now(),'action','adopt','version',ver+1,'actor',u.id,'run',ticket,'previousSteps',g.steps)
    where id=target;
  update tasks set version=ver+1 where id=target and version=ver;
  if not found then raise exception 'stale'; end if;
  update planning_runs set status='applied' where id=ticket;
  insert into audit(actor,office_id,event) values(u.id,tenant,concat('Chọn bản nháp AI ',target,' · ',ticket));
 end if;
end $$;
revoke all on function studio.planning(uuid,uuid,int,uuid,text,jsonb) from public;
grant execute on function studio.planning(uuid,uuid,int,uuid,text,jsonb) to studio_app;

-- Discard in-flight work when its authorization or target version changes.
create function studio.invalidate_planning() returns trigger language plpgsql security definer
set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_table_name='office_memberships' then
  update planning_runs set status='cancelled',finished=clock_timestamp(),error_code='denied'
    where actor=new.account_id and office_id=new.office_id and status in ('running','proposed');
 elsif tg_table_name='objectives' then
  update planning_runs set status='cancelled',finished=clock_timestamp(),error_code='cancelled'
    where goal=new.id and status='running';
 end if;
 return new;
end $$;
revoke all on function studio.invalidate_planning() from public;
create trigger invalidate_planning after update of permissions,role,status on studio.office_memberships
 for each row when ((old.permissions,old.role,old.status) is distinct from (new.permissions,new.role,new.status)) execute function studio.invalidate_planning();
create trigger invalidate_planning after update of version on studio.objectives
 for each row when (old.version<>new.version) execute function studio.invalidate_planning();
