alter table studio.tasks add column discovery jsonb;
create function studio.record_scan(target uuid, expected int, report jsonb)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 if report is null or jsonb_typeof(report->'items') is distinct from 'array'
 or jsonb_array_length(report->'items')>10 or octet_length(report::text)>75000
 then raise invalid_parameter_value; end if;
 update tasks set version=version+1,discovery=report,
 history=history||jsonb_build_array(jsonb_build_object('at',now(),'action','scan','note',jsonb_array_length(report->'items')||' đề xuất'))
 where office_id=tenant and id=target and version=expected and not paused and stage=0;
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,'Tìm nguồn hàng');
end $$;
revoke all on function studio.record_scan(uuid,int,jsonb) from public;
grant execute on function studio.record_scan(uuid,int,jsonb) to studio_app;
