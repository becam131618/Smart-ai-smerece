-- The postmaster start instant is supplied by the running server, never by a dump,
-- a worker or a caller-controlled GUC. The relation file also changes on logical restore.
create table studio.dispatch_gate (
 singleton boolean primary key default true check(singleton),
 epoch text not null, confirmed_at timestamptz not null default clock_timestamp(),
 confirmed_by name not null default session_user
);
alter table studio.dispatch_gate enable row level security;
revoke all on studio.dispatch_gate from public,studio_app,studio_worker;

create function studio.runtime_epoch() returns text language sql stable security definer
set search_path=pg_catalog,studio,pg_temp as $$
 select queue_cluster() || '/' || extract(epoch from pg_postmaster_start_time())::text
        || '/' || pg_relation_filenode('studio.dispatch_gate'::regclass)::text
$$;
create function studio.dispatch_ready() returns boolean language sql stable security definer
set search_path=pg_catalog,studio,pg_temp as $$
 select exists(select from dispatch_gate where epoch=runtime_epoch()) and not pg_is_in_recovery()
$$;
revoke all on function studio.runtime_epoch(),studio.dispatch_ready() from public,studio_app,studio_worker;
grant execute on function studio.dispatch_ready() to studio_app;

-- Old sessions stay invalid, including after operator confirmation. Do not backfill.
alter table studio.sessions add column issued_epoch text;
alter table studio.sessions alter column issued_epoch set default studio.runtime_epoch();
do $change$
declare f regprocedure; body text;
begin
 foreach f in array array['studio.me()'::regprocedure,'studio.session_matches(uuid)'::regprocedure] loop
  body:=pg_get_functiondef(f);
  if strpos(body,'s.expires>now()')=0 then raise exception 'unexpected session guard';end if;
  execute replace(body,'s.expires>now()','s.expires>now() and s.issued_epoch=studio.runtime_epoch()');
 end loop;
end $change$;

-- Operator only. Must be called with services fenced, after reconciliation.
-- Never reactivate a delegation or turn a previous result into an approval.
create function studio.activate_dispatch(expected text) returns void language plpgsql
 set search_path=pg_catalog,studio,pg_temp as $$
declare q auto_queue; g objectives;
begin
 lock table dispatch_gate in exclusive mode;
 if expected is distinct from runtime_epoch() or expected is null or pg_is_in_recovery()
    or dispatch_ready() then raise exception 'invalid environment confirmation'; end if;
 lock table auto_queue in exclusive mode;
 for q in select * from auto_queue where enabled or ticket is not null for update loop
  select * into strict g from objectives where id=q.goal and office_id=q.office_id for update;
  update auto_queue set enabled=false,lease=null,ticket=null,worker=null,problem='restart' where goal=q.goal;
  if q.ticket is not null and g.state='running' then
   perform auto_move(g.office_id,g.id,g.version,'fail','Dừng lượt sau khi đổi môi trường',q.actor);
  end if;
  insert into audit(actor,office_id,event)
   values(q.actor,q.office_id,concat('Dừng ủy quyền sau khởi động ',q.goal,' · ',session_user));
 end loop;
 delete from worker_pulse;
 insert into dispatch_gate(epoch) values(expected)
 on conflict(singleton) do update set epoch=excluded.epoch,confirmed_at=excluded.confirmed_at,confirmed_by=excluded.confirmed_by;
end $$;
revoke all on function studio.activate_dispatch(text) from public,studio_worker,studio_app;

-- Keep the 024 checks intact, including ticket fencing. No pulse or mutation when closed.
do $change$
declare body text;
begin
 body:=pg_get_functiondef('studio.work(uuid,text,uuid,jsonb)'::regprocedure);
 if strpos(body,'if w is null')=0 then raise exception 'unexpected work';end if;
 execute replace(body,'if w is null','if not dispatch_ready() then return null;end if; if w is null');
 body:=pg_get_functiondef('studio.set_auto(uuid,uuid,int,boolean,jsonb,text)'::regprocedure);
 if strpos(body,'if onoff then')=0 then raise exception 'unexpected set_auto';end if;
 execute replace(body,'if onoff then',$guard$if onoff then
   if not dispatch_ready() then raise exception 'maintenance';end if;$guard$);
end $change$;

create or replace function studio.worker_health() returns timestamptz language sql stable security definer
set search_path=pg_catalog,studio,pg_temp as $$
 select max(beat) from worker_pulse where dispatch_ready() and cluster=queue_cluster() and can('tools.use')
$$;
