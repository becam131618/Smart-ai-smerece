-- No login or password is provisioned by a schema migration.
do $$ begin
 if not exists(select from pg_roles where rolname='studio_worker') then
  create role studio_worker nologin nosuperuser nobypassrls;
 elsif exists(select from pg_roles where rolname='studio_worker' and (rolsuper or rolbypassrls or rolcanlogin)) then
  raise exception 'unsafe worker role';
 end if;
end $$;
grant usage on schema studio to studio_worker;
create function studio.queue_cluster() returns text language sql stable security definer
 set search_path=pg_catalog as $$
 select system_identifier::text||'/'||(select oid::text from pg_database where datname=current_database()) from pg_control_system()
$$;
revoke all on function studio.queue_cluster() from public;

-- One durable scheduling cursor per goal. Each claim has its own execution_runs row.
create table studio.auto_queue(
 goal uuid primary key references studio.objectives, office_id uuid not null, actor uuid not null,
 cluster text not null, enabled boolean not null, payload jsonb not null check(octet_length(payload::text)<=8192),
 origin text not null check(origin in ('user','fixture')),
 due timestamptz not null default now(), claimed timestamptz, lease timestamptz, worker uuid,
 ticket uuid unique references studio.execution_runs, problem text,
 foreign key(goal,office_id) references studio.tasks(id,office_id),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id),
 check((ticket is null)=(lease is null) and (worker is null)=(ticket is null))
);
create index queue_due on studio.auto_queue(due,office_id) where enabled;
create index queue_last on studio.auto_queue(office_id,claimed desc);
alter table studio.auto_queue enable row level security;
revoke all on studio.auto_queue from public,studio_app,studio_worker;
grant select(goal,office_id,enabled,due,lease,problem) on studio.auto_queue to studio_app;
create policy queue_view on studio.auto_queue for select using(exists(
 select from studio.objectives g where g.id=auto_queue.goal and g.office_id=auto_queue.office_id
 and studio.can('tools.use') and (g.department='web' or studio.can('finance.read'))));
alter table studio.execution_runs add column worker_id uuid;
create table studio.worker_pulse(slot int primary key check(slot in (1,2)), worker uuid not null, beat timestamptz not null,cluster text not null);
alter table studio.worker_pulse enable row level security;
revoke all on studio.worker_pulse from public,studio_app,studio_worker;
create function studio.worker_health() returns timestamptz language sql stable security definer
 set search_path=pg_catalog,studio,pg_temp as $$
 select max(beat) from worker_pulse where cluster=queue_cluster() and can('tools.use')
$$;
revoke all on function studio.worker_health() from public;
grant execute on function studio.worker_health() to studio_app;

-- Global AI reservations across planning and execution. Bound history, never prune audit.
create function studio.capacity_guard() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_table_name='execution_runs' then
  if (select count(*) from execution_runs where office_id=new.office_id)>=2000 then raise exception 'quota';end if;
  if new.provider<>'ai' then return new; end if;
 end if;
 perform pg_advisory_xact_lock(24001);
 if exists(select from execution_runs where provider='ai' and status='running' and started>clock_timestamp()-interval '60 seconds')
 or exists(select from planning_runs where status='running' and started>clock_timestamp()-interval '60 seconds')
 then raise exception 'quota';end if;
 return new;
end $$;
revoke all on function studio.capacity_guard() from public;
create trigger ai_capacity before insert on studio.planning_runs for each row execute function studio.capacity_guard();
create trigger execution_capacity before insert on studio.execution_runs for each row execute function studio.capacity_guard();

-- Share the exact version, journal, handoff, task and audit writes of 020–022.
-- This private entry only moves internal drafts. It never creates a user session.
do $migration$
declare body text;
begin
 select prosrc into body from pg_proc where oid='studio.advance_objective(uuid,uuid,int,text,text)'::regprocedure;
 if strpos(body,'idx:=g.position; s:=g.steps->idx;')=0 or strpos(body,'''schema'',1')=0 then raise exception 'unexpected advance';end if;
 body:=split_part(body,'begin',1)||$guard$
 begin
 if op is null or op not in ('start','submit','fail','retry') then raise insufficient_privilege; end if;
 select delegate as id into u;
 select * into strict g from objectives where id=target and office_id=tenant and version=expected for update;
 $guard$||substr(body,strpos(body,'idx:=g.position; s:=g.steps->idx;'));
 execute format('create function studio.auto_move(tenant uuid,target uuid,expected int,op text,note text,delegate uuid)
 returns void language plpgsql set search_path=pg_catalog,studio,pg_temp as %L',body);
end $migration$;
revoke all on function studio.auto_move(uuid,uuid,int,text,text,uuid) from public;

create function studio.authorized_goal(g studio.objectives,who uuid) returns boolean language sql
 set search_path=pg_catalog,studio,pg_temp as $$
 select g.approved_by is not null and exists(select from offices where id=g.office_id and enabled)
 and not exists(select from unnest(array[who,g.creator]) person where not exists(
  select from accounts a join office_memberships m on m.account_id=a.id
  where a.id=person and a.enabled and m.office_id=g.office_id and m.status='active'
   and (m.role='workspace_owner' or (m.role='manager' and g.creator=person and g.budget is null
     and 'tools.use'=any(m.permissions) and (g.department='web' or 'finance.read'=any(m.permissions)))) for share of a,m))
$$;
revoke all on function studio.authorized_goal(studio.objectives,uuid) from public;

create function studio.set_auto(tenant uuid,target uuid,ver int,onoff boolean,doc jsonb,src text)
returns void language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare g objectives; u record; q auto_queue; p execution_runs;
begin
 perform pin_session();
 perform from offices where id=tenant and enabled for update;
 select * into u from me() where office_id=tenant and role in ('workspace_owner','manager');
 if not found then raise insufficient_privilege;end if;
 select * into g from objectives where id=target and office_id=tenant and version=ver
  and (u.role='workspace_owner' or (creator=u.id and budget is null)) for update;
 if not found or onoff is null then raise exception 'stale';end if;
 select * into q from auto_queue where goal=target for update;
 if onoff then
  if g.state<>'ready' or not authorized_goal(g,u.id) or coalesce(q.enabled,false)
    or g.steps->g.position->>'kind' in ('deploy','handoff','maintain') then raise insufficient_privilege;end if;
  if g.position=0 and g.steps->0->>'kind' in ('strategy','content','calendar','sales') then raise exception 'missing';end if;
  if g.position>0 then
   select * into strict p from execution_runs where goal=target and office_id=tenant and status='approved'
    and step=(g.steps->g.position->>'depends')::uuid and task_version+1=(g.steps->g.position#>>'{input,approvedVersion}')::int;
   doc:=p.payload;src:=p.origin;
  end if;
  if jsonb_typeof(doc) is distinct from 'object' or doc='{}' or (g.mode is not null and doc->>'mode' is distinct from g.mode)
   then raise invalid_parameter_value;end if;
  if (select count(*) from auto_queue where office_id=tenant and enabled)>=10 then raise exception 'quota';end if;
  insert into auto_queue(goal,office_id,actor,cluster,enabled,payload,origin) values(target,tenant,u.id,queue_cluster(),true,doc,src)
  on conflict(goal) do update set enabled=true,actor=u.id,cluster=queue_cluster(),payload=doc,origin=src,due=now(),problem=null;
 else
  if not coalesce(q.enabled,false) then raise exception 'stale';end if;
  update auto_queue set enabled=false,problem='off',lease=null,ticket=null,worker=null where goal=target;
  if q.ticket is not null and g.state='running' then perform auto_move(tenant,target,ver,'fail','Tắt tự động',q.actor);end if;
 end if;
 insert into audit(actor,office_id,event) values(u.id,tenant,concat(case when onoff then 'Bật' else 'Tắt' end,' tự động ',target,' v',ver));
end $$;
revoke all on function studio.set_auto(uuid,uuid,int,boolean,jsonb,text) from public;
grant execute on function studio.set_auto(uuid,uuid,int,boolean,jsonb,text) to studio_app;

-- The interactive paths cannot claim or complete delegated work, even with a known ticket.
do $migration$
declare body text;
begin
 body:=pg_get_functiondef('studio.advance_objective(uuid,uuid,int,text,text)'::regprocedure);
 if strpos(body,'idx:=g.position;')=0 then raise exception 'unexpected 022';end if;
 execute replace(body,'idx:=g.position;', $edit$
 if op in ('start','submit','fixture','fail','retry') and exists(select from auto_queue where goal=target and enabled)
 then raise exception 'occupied';end if;
 idx:=g.position;$edit$);
 body:=pg_get_functiondef('studio.execute_step(uuid,uuid,int,uuid,text,jsonb)'::regprocedure);
 if strpos(body,'s:=g.steps->g.position;')=0 then raise exception 'unexpected 023';end if;
 execute replace(body,'s:=g.steps->g.position;', $edit$
 if exists(select from auto_queue where goal=target and enabled) then raise exception 'occupied'; end if;
 s:=g.steps->g.position;$edit$);
end $migration$;

create function studio.sync_queue() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare q auto_queue; action text:=new.journal->-1->>'action';
begin
 select * into q from auto_queue where goal=new.id and enabled for update;
 if not found then return new;end if;
 if action='pause' and q.ticket is not null then
  new.prior:='failed';
  update auto_queue set lease=null,ticket=null,worker=null,problem='interrupted' where goal=new.id;
 elsif action in ('cancel','reject') or new.state='done' or
    (action='accept' and new.steps->new.position->>'kind' in ('deploy','handoff','maintain')) then
  update auto_queue set enabled=false,lease=null,ticket=null,worker=null,problem=case
   when new.state='ready' then 'manual' else action end where goal=new.id;
 elsif new.state='ready' then
  update auto_queue set due=clock_timestamp(),problem=null where goal=new.id;
 end if;
 return new;
end $$;
revoke all on function studio.sync_queue() from public;
create trigger auto_sync before update of version on studio.objectives for each row execute function studio.sync_queue();

-- Invalidation survives unlock or regrant. Never restart automatically after revocation.
create function studio.disable_queue() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid; tenant uuid; q auto_queue; g objectives;
begin
 if tg_table_name='office_memberships' then person:=new.account_id;tenant:=new.office_id;
 elsif tg_table_name='accounts' then person:=new.id;
 else tenant:=new.id;end if;
 for g in select o.* from objectives o join auto_queue a on a.goal=o.id
  where a.enabled and (tenant is null or a.office_id=tenant) and
  (person is null or person in (a.actor,o.creator)) for update of o
 loop
  update auto_queue set enabled=false,problem='denied' where goal=g.id returning * into q;
  update auto_queue set lease=null,ticket=null,worker=null where goal=g.id;
  if q.ticket is not null and g.state='running' then perform auto_move(g.office_id,g.id,g.version,'fail','Quyền thay đổi',q.actor);end if;
  update execution_runs set error_code='denied' where goal=g.id and status='review';
  insert into audit(actor,office_id,event) values(q.actor,g.office_id,concat('Dừng tự động do thay đổi quyền ',g.id));
 end loop;
 return new;
end $$;
revoke all on function studio.disable_queue() from public;
create trigger auto_member after update of role,status,permissions on studio.office_memberships for each row
 when ((old.role,old.status,old.permissions) is distinct from (new.role,new.status,new.permissions)) execute function studio.disable_queue();
create trigger auto_account after update of enabled on studio.accounts for each row when (old.enabled and not new.enabled) execute function studio.disable_queue();
create trigger auto_office after update of enabled on studio.offices for each row when (old.enabled and not new.enabled) execute function studio.disable_queue();

-- Only the worker role can call this API. Tickets are fresh UUIDs, never recycled.
create function studio.work(w uuid,op text,t uuid default null,data jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare g objectives; q auto_queue; r execution_runs; p execution_runs; s jsonb; k text;
 place int; now_at timestamptz:=clock_timestamp(); err text; cap int; target uuid;
begin
 if w is null or op is null or op not in ('claim','renew','finish','fail','stop') then raise invalid_parameter_value;end if;
 if op='stop' then delete from worker_pulse where worker=w;return null;end if;
 if op='claim' then
  perform pg_advisory_xact_lock(24002);
  select i into place from generate_series(1,2) i left join worker_pulse h on h.slot=i
   where h.worker=w or h.cluster is distinct from queue_cluster() or h.beat<now_at-interval '15 seconds'
   order by (h.worker=w) desc nulls last,i limit 1;
  if place is null then return null;end if;
  insert into worker_pulse values(place,w,now_at,queue_cluster()) on conflict(slot)
   do update set worker=w,beat=now_at,cluster=queue_cluster();
  if exists(select from auto_queue where worker=w and lease>now_at) then return null;end if;
  select a.goal into target from auto_queue a join objectives o on o.id=a.goal join offices f on f.id=a.office_id
   where a.enabled and f.enabled and a.cluster=queue_cluster() and a.due<=now_at
   and ((a.ticket is not null and a.lease<=now_at) or
    (a.ticket is null and (o.state='ready' or (o.state='failed' and a.problem='interrupted'))
    and not exists(select from execution_runs x where x.office_id=f.id and status='running' and started>now_at-interval '60 seconds')))
   order by (a.ticket is not null) desc,(select max(b.claimed) from auto_queue b where b.office_id=a.office_id) nulls first,
    case o.priority when 'high' then 0 else 1 end,a.due,a.goal
   limit 1 for update of f,o,a skip locked;
 else
  select a.goal into target from auto_queue a join objectives o on o.id=a.goal join offices f on f.id=a.office_id
   where a.enabled and a.cluster=queue_cluster() and a.worker=w and a.ticket=t and f.enabled for update of f,o,a;
 end if;
 if target is null then return null;end if;
 select * into strict g from objectives where id=target;
 select * into strict q from auto_queue where goal=target;
 if not authorized_goal(g,q.actor) then return null;end if;
 s:=g.steps->g.position;k:=s->>'kind';
 if q.ticket is not null then
  select * into strict r from execution_runs where id=q.ticket and goal=g.id and office_id=g.office_id
    and task_version=g.version and step=(s->>'id')::uuid and worker_id=q.worker for update;
  now_at:=clock_timestamp();
  if g.state<>'running' then return null;end if;
  if op='claim' then
   if q.lease>now_at then return null;end if;
   err:='timeout';
  elsif q.lease<=now_at or r.status<>'running' then return null;
  elsif op='renew' then
   update worker_pulse set beat=now_at where worker=w;
   update auto_queue set lease=least(now_at+interval '15 seconds',r.started+interval '60 seconds') where goal=target;
   return 'true';
  elsif op='fail' and data->>'error' in ('timeout','invalid','missing','quality','offline') then err:=data->>'error';
  elsif op='finish' and data->>'kind'=k and data->>'quality'='passed'
    and (data-array['kind','text','quality','message','article'])='{}'
    and jsonb_typeof(data->'text')='string' and length(btrim(data->>'text')) between 8 and 2000
    and (k<>'strategy' or length(btrim(data->>'message')) between 8 and 2000)
    and (k not in ('content','calendar','sales') or length(btrim(data->>'article')) between 8 and 2000)
    and octet_length(data::text)<=12288 then err:=null;
  else err:='quality';end if;
  update execution_runs set finished=now_at,status=case when err is null then 'review' when err='timeout' then 'timeout' else 'failed' end,
   error_code=err,result=case when err is null then data end where id=r.id;
  update auto_queue set lease=null,ticket=null,worker=null,problem=err where goal=g.id;
  if err is null then
   perform auto_move(g.office_id,g.id,g.version,'submit','Bản nháp nội bộ · '||r.tool||' · xem lượt thực thi theo quyền',q.actor);
   return '"review"';
  end if;
  perform auto_move(g.office_id,g.id,g.version,'fail','Công cụ dừng · '||err,q.actor);
  if err in ('offline','timeout') and (s->>'attempts')::int<3 then
   perform auto_move(g.office_id,g.id,g.version+1,'retry',null,q.actor);
   update auto_queue set problem=err,due=now_at+make_interval(secs=>5*(s->>'attempts')::int) where goal=g.id;
  else update auto_queue set enabled=false where goal=g.id;end if;
  return to_jsonb(err);
 end if;
 if op<>'claim' then return null;end if;
 if (s->>'attempts')::int>=3 or k not in ('market','source','analysis','strategy','content','calendar','sales','report','intake','spec','design','code','test') then
  update auto_queue set enabled=false,problem='manual' where goal=g.id;return null;
 end if;
 if g.state='failed' then
  perform auto_move(g.office_id,g.id,g.version,'retry',null,q.actor);
  g.version:=g.version+1;
 end if;
 cap:=least(24,greatest(1,coalesce(nullif(current_setting('studio.execution_hour',true),'')::int,24)));
 if (select count(*) from execution_runs where office_id=g.office_id and started>now_at-interval '1 hour')>=cap
    or (select count(*) from execution_runs where office_id=g.office_id)>=2000 then
  update auto_queue set problem='quota',due=now_at+interval '1 minute' where goal=g.id;return null;end if;
 if g.position>0 then
  select * into p from execution_runs where goal=g.id and office_id=g.office_id and step=(s->>'depends')::uuid
   and status='approved' and task_version+1=(s#>>'{input,approvedVersion}')::int;
  if not found or p.origin<>q.origin or p.payload<>q.payload
     or (k='strategy' and p.kind<>'analysis')
     or (k='content' and (p.kind<>'strategy' or p.result->>'message' is null))
     or (k in ('sales','calendar') and p.result->>'article' is null) then
   update auto_queue set enabled=false,problem='missing' where goal=g.id;return null;end if;
 end if;
 update execution_runs set status='timeout',error_code='timeout',finished=now_at where office_id=g.office_id and status='running' and started<=now_at-interval '60 seconds';
 perform auto_move(g.office_id,g.id,g.version,'start',null,q.actor);
 t:=gen_random_uuid();
 insert into execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,input_version,task_version,parent,origin,status,payload,worker_id)
 values(t,g.office_id,g.id,(s->>'id')::uuid,k,(s->>'staff')::int,q.actor,'draft.'||k,'rules',
 coalesce((s#>>'{input,approvedVersion}')::int,g.version),g.version+1,p.id,q.origin,'running',q.payload,w);
 update auto_queue set ticket=t,worker=w,claimed=now_at,lease=now_at+interval '15 seconds',problem=null where goal=g.id;
 return jsonb_build_object('ticket',t,'goal',g.id,'office',g.office_id,'step',s,'kind',k,'staff',s->'staff',
  'input',q.payload,'previous',p.result,'origin',q.origin,'mode',g.mode);
end $$;
revoke all on function studio.work(uuid,text,uuid,jsonb) from public,studio_app;
grant execute on function studio.work(uuid,text,uuid,jsonb) to studio_worker;
