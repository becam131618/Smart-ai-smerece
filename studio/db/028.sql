-- A watch stores pointers only. Snapshot contents are read through the original RLS policies.
create table studio.market_watch(
 office_id uuid primary key references studio.offices,
 actor uuid not null, enabled boolean not null, epoch text not null,
 refreshed timestamptz, refs uuid[] not null default '{}' check(cardinality(refs)<=90),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id)
);
create table studio.market_picks(
 office_id uuid not null, actor uuid not null, candidate text not null check(length(candidate)<=40),
 state text not null check(state in ('saved','ignored','selected')),
 goal uuid references studio.objectives(id), updated timestamptz not null default now(),
 primary key(office_id,candidate),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id),
 foreign key(goal,office_id) references studio.tasks(id,office_id),
 check((state='selected')=(goal is not null))
);
alter table studio.market_watch enable row level security;
alter table studio.market_picks enable row level security;
revoke all on studio.market_watch,studio.market_picks from public,studio_app,studio_worker;
grant select(office_id,enabled,refreshed,refs) on studio.market_watch to studio_app;
grant select on studio.market_picks to studio_app;
create policy watch_read on studio.market_watch using(studio.market_access(office_id));
create policy picks_read on studio.market_picks using(studio.market_access(office_id));

create function studio.market_choice(tenant uuid,op text,item text default null,target uuid default null) returns void
language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare who uuid:=market_actor(tenant); today date:=(now() at time zone 'UTC')::date;
begin
 if op in ('on','off') then
  insert into market_watch(office_id,actor,enabled,epoch) values(tenant,who,op='on',runtime_epoch())
  on conflict(office_id) do update set actor=who,enabled=excluded.enabled,epoch=excluded.epoch;
 elsif op in ('saved','ignored','selected') then
  if item is null or item !~ '^[0-9a-f-]{36}(\.[0-9]{1,2})?$' then raise invalid_parameter_value;end if;
  if position('.' in item)>0 then
   perform from execution_runs where office_id=tenant and id=split_part(item,'.',1)::uuid
    and tool='market.report' and status='approved' and started >= (today-89)::timestamp at time zone 'UTC'
    and payload->'research'->'series'->(split_part(item,'.',2)::int) is not null;
  else
   perform from market_observations o where office_id=tenant and id=item::uuid and source='user'
    and record->>'region'='VN' and record->>'currency'='VND' and (record->>'observed')::date between today-89 and today
    and not exists(select from market_observations n where n.profile=o.profile and n.version>o.version);
  end if;
  if not found then raise exception 'stale';end if;
  if op='selected' and not exists(select from execution_runs where office_id=tenant and goal=target and actor=who
   and tool='market.report' and status='approved' and payload#>>'{research,series,0,ref}'=split_part(item,'.',1))
  then raise exception 'stale';end if;
  insert into market_picks(office_id,actor,candidate,state,goal) values(tenant,who,item,op,target)
   on conflict(office_id,candidate) do update set actor=who,state=op,goal=target,updated=now()
    where market_picks.state<>'selected';
  if not found then raise exception 'stale';end if;
 else raise invalid_parameter_value;
 end if;
 insert into audit(actor,office_id,event) values(who,tenant,'Thị trường · '||op);
end $$;
revoke all on function studio.market_choice(uuid,text,text,uuid) from public;
grant execute on function studio.market_choice(uuid,text,text,uuid) to studio_app;

-- Worker may refresh at most one due workspace per call, never receive its data.
create function studio.refresh_market(wid uuid) returns boolean language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare w market_watch; today date:=(now() at time zone 'UTC')::date;
begin
 if not dispatch_ready() or not exists(select from worker_pulse where worker=wid and cluster=queue_cluster() and beat>clock_timestamp()-interval '15 seconds') then return false;end if;
 select * into w from market_watch where enabled and epoch=runtime_epoch()
  and (refreshed is null or refreshed<=now()-interval '24 hours')
  order by refreshed nulls first,office_id limit 1 for update skip locked;
 if not found then return false;end if;
 if not exists(select from offices o join office_memberships m on m.office_id=o.id join accounts a on a.id=m.account_id
   where o.id=w.office_id and o.enabled and a.enabled and a.id=w.actor and m.status='active'
   and (m.role='workspace_owner' or (m.role='manager' and 'tools.use'=any(m.permissions) and 'finance.read'=any(m.permissions)))
   for share of o,m,a) then
   update market_watch set enabled=false where office_id=w.office_id;
   return false;
 end if;
 update market_watch set refreshed=now(),refs=array(
   (select id from execution_runs where office_id=w.office_id and status='approved' and tool='market.report'
   and started>=(today-89)::timestamp at time zone 'UTC' and not ((payload#>'{research,series,0}') ? 'ref')
   order by started desc limit 40)
   union all
   (select id from market_observations where office_id=w.office_id and source='user' and record->>'region'='VN'
    and record->>'currency'='VND' and (record->>'observed')::date between today-89 and today
    order by collected desc limit 50)
 ) where office_id=w.office_id;
 insert into audit(actor,office_id,event) values(w.actor,w.office_id,'Rà soát thị trường nội bộ');
 return true;
end $$;
revoke all on function studio.refresh_market(uuid) from public,studio_app;
grant execute on function studio.refresh_market(uuid) to studio_worker;

-- Delegation stops immediately, including after later regrant or unlock.
create function studio.stop_watch() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_table_name='accounts' then update market_watch set enabled=false where actor=old.id;
 elsif tg_table_name='offices' then update market_watch set enabled=false where office_id=old.id;
 else update market_watch set enabled=false where actor=old.account_id and office_id=old.office_id;
 end if;
 return new;
end $$;
revoke all on function studio.stop_watch() from public;
create trigger watch_member after update on studio.office_memberships for each row
 when ((old.role,old.status,old.permissions) is distinct from (new.role,new.status,new.permissions)) execute function studio.stop_watch();
create trigger watch_account after update of enabled on studio.accounts for each row when (old.enabled and not new.enabled) execute function studio.stop_watch();
create trigger watch_office after update of enabled on studio.offices for each row when (old.enabled and not new.enabled) execute function studio.stop_watch();
