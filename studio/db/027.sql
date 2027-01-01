-- Store the bounded source snapshot under execution_read. Only a protected reference enters the handoff.
create function studio.submit_research(tenant uuid,target uuid,ver int,doc jsonb,summary text,price_id uuid default null)
returns uuid language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare person uuid:=market_actor(tenant); ticket uuid:=gen_random_uuid(); sales_mode text;
begin
 select mode into sales_mode from objectives where office_id=tenant and id=target and version=ver
 and position=0 and department='business' and state='ready' and steps->0->>'kind'='market'
 and steps->0->>'staff'='1' and steps->1->>'kind'='source' and mode in ('Affiliate','Bán hàng')
 and request !~* '\m(web|website|landing page)\M' for update;
 if not found then raise exception 'stale';end if;
 if doc->>'country' is distinct from 'VN' or doc->>'asOf' is distinct from to_char(now() at time zone 'UTC','YYYY-MM-DD')
 or jsonb_typeof(doc->'series') is distinct from 'array' or jsonb_array_length(doc->'series') not between 1 and 12
 or coalesce(length(doc->>'category'),0) not between 2 and 100 or doc - array['category','country','days','published','series','asOf'] <> '{}'
 or coalesce(length(btrim(summary)),0) not between 1 and 2000 then raise invalid_parameter_value;end if;
 if price_id is not null and not exists(
   select from market_observations o where o.id=price_id and o.office_id=tenant and o.source='open-prices'
    and upper(o.record->>'region')='VN' and o.record->>'currency'='VND' and o.record->>'unit' is not null
    and not exists(select from market_observations n where n.profile=o.profile and n.version>o.version)
 ) then raise exception 'stale';end if;
 perform execute_step(tenant,target,ver,ticket,'run',jsonb_build_object('origin','user','input',
  jsonb_build_object('mode',sales_mode,'research',doc)));
 update execution_runs set tool='market.report',observation=price_id where id=ticket and office_id=tenant;
 perform execute_step(tenant,target,ver+1,ticket,'finish',jsonb_build_object('result',jsonb_build_object(
  'kind','market','quality','passed','text',summary)));
 return ticket;
end $$;
revoke all on function studio.submit_research(uuid,uuid,int,jsonb,text,uuid) from public;
grant execute on function studio.submit_research(uuid,uuid,int,jsonb,text,uuid) to studio_app;

-- A research lead must not be passed to the product draft or an automatic tool.
create or replace function studio.guard_market_parent() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_table_name='auto_queue' then
  if new.enabled and new.payload ?| array['marketObservation','research'] then raise exception 'missing';end if;
 elsif exists(select from execution_runs where id=new.parent and (observation is not null or tool='market.report')) then raise exception 'missing';
 end if;
 return new;
end $$;
