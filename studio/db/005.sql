alter table studio.tasks add column plans jsonb not null default '{}';

create function studio.save_plan(target uuid, expected int, sku text, scenario jsonb)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 if sku is null or length(sku) not between 1 and 80
    or jsonb_typeof(scenario) is distinct from 'object'
    or octet_length(scenario::text)>512
    or jsonb_typeof(scenario->'affiliate') is distinct from 'boolean'
    or not (scenario ?& array['price','rate','other','orders','ads','cost'])
    or exists(select from jsonb_each(scenario-'affiliate') where jsonb_typeof(value)<>'string')
 then raise invalid_parameter_value; end if;
 update tasks t set
   plans=jsonb_set(plans,array[(discovery->>'market')||':'||sku],scenario),
   version=version+1,
   history=history||jsonb_build_array(jsonb_build_object('at',now(),'action','plan','note',sku))
 where id=target and office_id=tenant and version=expected and stage=0 and not paused
   and discovery->>'market' in ('Tiki','Lazada','Shopee','Shopee công khai')
   and exists(select from jsonb_array_elements(t.discovery->'items') item where item->>'code'=sku);
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,'Lưu phương án lợi nhuận');
end $$;
revoke all on function studio.save_plan(uuid,int,text,jsonb) from public;
grant execute on function studio.save_plan(uuid,int,text,jsonb) to studio_app;
