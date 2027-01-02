-- A collection ticket binds actor, office and method across the external read.
create table studio.market_batches(
 id uuid primary key default gen_random_uuid(), office_id uuid not null, actor uuid not null,
 source text not null check(source in ('open-prices','user')),
 started timestamptz not null default clock_timestamp(), finished timestamptz,
 outcome text check(outcome in ('ok','empty','offline','limited','invalid')),
 unique(id,office_id,source),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id)
);
create index market_time on studio.market_batches(office_id,started desc);
create index market_source on studio.market_batches(source,started desc);
create table studio.market_profiles(
 id uuid primary key default gen_random_uuid(),office_id uuid not null references studio.offices,
 identity_key jsonb not null check(octet_length(identity_key::text)<=1600),
 unique(office_id,identity_key),unique(id,office_id)
);
create table studio.market_observations(
 id uuid primary key default gen_random_uuid(),office_id uuid not null,profile uuid not null,
 batch uuid not null,source text not null,version int not null check(version>0),
 collected timestamptz not null default clock_timestamp(),record jsonb not null,
 unique(profile,version),unique(id,office_id),unique(batch,profile),
 foreign key(profile,office_id) references studio.market_profiles(id,office_id),
 foreign key(batch,office_id,source) references studio.market_batches(id,office_id,source),
 check(octet_length(record::text)<=4096 and jsonb_typeof(record)='object'
 and record ?& array['source','product','price','currency','name','supplier','pack','observed','url','checksum','method','ref','proof','missing','verifiedAt']
 and record->'verifiedAt'='null' and record->>'source'=source
 and jsonb_typeof(record->'price')='number' and (record->>'price')::numeric between 0.01 and 999999999999
 and record->>'currency' in ('EUR','USD','VND','GBP','CAD','CHF','AUD')
 and record->>'checksum' ~ '^[a-f0-9]{64}$'
 and (source='user' and record->>'method'='declared' and record->>'url' ~ '^https://[^?#@]+$'
 or source='open-prices' and record->>'method'='published' and record->>'ref' ~ '^[0-9]+$'
 and record->>'url'='https://prices.openfoodfacts.org/api/v1/prices/'||(record->>'ref')))
);
create index market_recent on studio.market_observations(office_id,collected desc);
alter table studio.execution_runs add column observation uuid;
alter table studio.execution_runs add foreign key(observation,office_id) references studio.market_observations(id,office_id);
create index market_run on studio.execution_runs(observation) where observation is not null;

create function studio.market_access(tenant uuid) returns boolean language sql stable security definer
 set search_path=pg_catalog,studio,pg_temp as $$
 select exists(select from me() where office_id=tenant and role in ('workspace_owner','manager'))
 and can('tools.use') and can('finance.read')
$$;
alter table studio.market_batches enable row level security;
alter table studio.market_profiles enable row level security;
alter table studio.market_observations enable row level security;
revoke all on studio.market_batches,studio.market_profiles,studio.market_observations from public,studio_app,studio_worker;
create policy market_batch_read on studio.market_batches for select using(studio.market_access(office_id));
create policy market_profile_read on studio.market_profiles for select using(studio.market_access(office_id));
create policy market_read on studio.market_observations for select using(studio.market_access(office_id));
grant select on studio.market_batches,studio.market_profiles,studio.market_observations to studio_app;

create function studio.market_actor(tenant uuid) returns uuid language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid;
begin
 perform pin_session();
 perform from offices where id=tenant and enabled for update;
 if not found then raise insufficient_privilege;end if;
 select m.account_id into person from office_memberships m join accounts a on a.id=m.account_id
 where m.office_id=tenant and m.account_id=(select id from me()) and a.enabled and m.status='active' for share of m,a;
 if not found or not market_access(tenant) then raise insufficient_privilege;end if;
 return person;
end $$;
revoke all on function studio.market_actor(uuid) from public;

create function studio.begin_market(tenant uuid,src text) returns uuid language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid:=market_actor(tenant); ticket uuid;
begin
 if (select count(*) from market_batches where office_id=tenant and started>now()-interval '1 hour')>=24 then raise exception 'quota';end if;
 if src='open-prices' then
  perform pg_advisory_xact_lock(260301);
  if exists(select from market_batches where source=src and (started>clock_timestamp()-interval '3 seconds'
    or (finished is null and started>clock_timestamp()-interval '20 seconds')
    or (outcome='limited' and finished>clock_timestamp()-interval '1 day'))) then raise exception 'quota';end if;
 end if;
 insert into market_batches(office_id,actor,source) values(tenant,person,src) returning id into ticket;
 return ticket;
end $$;

create function studio.finish_market(tenant uuid,ticket uuid,items jsonb,outcome_code text) returns int language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid:=market_actor(tenant); src text; d jsonb; ident jsonb; pid uuid; n int:=0;
begin
 select source into src from market_batches where id=ticket and actor=person and office_id=tenant
  and finished is null and started>clock_timestamp()-interval '20 seconds' for update;
 if not found or items is null or jsonb_typeof(items)<>'array' or jsonb_array_length(items)>(case when src='user' then 1 else 20 end)
 or outcome_code is null or (outcome_code='ok')<>(jsonb_array_length(items)>0) then raise exception 'stale';end if;
 for d in select value from jsonb_array_elements(items) loop
  if exists(select from unnest(array['product','name','supplier','pack','observed','url','checksum','ref','proof','currency','method','source']) k
    where jsonb_typeof(d->k) is distinct from 'string' or btrim(d->>k)='')
    or (d->>'observed')::date>(now() at time zone 'UTC')::date then raise invalid_parameter_value;end if;
  ident:=jsonb_build_array(src,d->'product',d->'store',d->'variant',d->'pack',d->'unit',d->'currency',
   case when src='user' then d->>'url' end,case when src='user' then d->>'supplier' end);
  insert into market_profiles(office_id,identity_key) values(tenant,ident) on conflict do nothing;
  select id into strict pid from market_profiles where office_id=tenant and identity_key=ident;
  if exists(select from market_observations where batch=ticket and profile=pid) then continue;end if;
  insert into market_observations(office_id,profile,batch,source,version,record)
   select tenant,pid,ticket,src,coalesce(max(version),0)+1,d from market_observations where profile=pid;
  n:=n+1;
 end loop;
 update market_batches set finished=clock_timestamp(),outcome=outcome_code where id=ticket;
 insert into audit(actor,office_id,event) values(person,tenant,concat('Khảo sát · ',src,' · ',outcome_code,' · ',n));
 return n;
end $$;

-- Existing quota, dependency and review machinery. Only a reference travels with the goal.
create function studio.submit_market(tenant uuid,target uuid,ver int,obs uuid) returns void language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid:=market_actor(tenant); r market_observations; ticket uuid:=gen_random_uuid();
begin
 select * into r from market_observations where office_id=tenant and id=obs;
 if not found or exists(select from market_observations where profile=r.profile and version>r.version)
 or not exists(select from objectives where id=target and office_id=tenant and department='business'
   and position=0 and steps->0->>'kind'='market' and steps->0->>'staff'='1' and steps->1->>'kind'='source'
   and state='ready' and version=ver and mode in ('Affiliate','Bán hàng')) then raise exception 'stale';end if;
 perform execute_step(tenant,target,ver,ticket,'run',jsonb_build_object('origin','user','input',jsonb_build_object('marketObservation',obs)));
 update execution_runs set tool='market.review',observation=obs where id=ticket;
 perform execute_step(tenant,target,ver+1,ticket,'finish',jsonb_build_object('result',jsonb_build_object(
   'kind','market','quality','passed','text',concat(r.record->>'name',' · ',r.record->>'price',' ',r.record->>'currency',
   ' · ',r.record->>'pack',' · ',r.record->>'observed',' · ',r.source,' · v',r.version,' · chưa xác minh độc lập'))));
end $$;
-- A public observation is not a complete commercial dossier. Do not feed it to draft tools.
create function studio.guard_market_parent() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_table_name='auto_queue' then
  if new.enabled and new.payload ? 'marketObservation' then raise exception 'missing';end if;
 elsif exists(select from execution_runs where id=new.parent and observation is not null) then raise exception 'missing';
 end if;
 return new;
end $$;
revoke all on function studio.guard_market_parent() from public;
create trigger market_queue before insert or update on studio.auto_queue for each row execute function studio.guard_market_parent();
create trigger marketing_input before insert on studio.execution_runs for each row execute function studio.guard_market_parent();
revoke all on function studio.market_access(uuid),studio.begin_market(uuid,text),studio.finish_market(uuid,uuid,jsonb,text),studio.submit_market(uuid,uuid,int,uuid) from public;
grant execute on function studio.market_access(uuid),studio.begin_market(uuid,text),studio.finish_market(uuid,uuid,jsonb,text),studio.submit_market(uuid,uuid,int,uuid) to studio_app;
