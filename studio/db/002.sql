alter table studio.tasks add column dossier jsonb not null default '{}';

create function studio.save_sheet(target uuid, expected int, room text, fields jsonb)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; allowed int; event_name text;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 allowed:=case
 when room in ('market','source') then 0
 when room='analysis' then 1
 when room in ('strategy','campaign','content','calendar','finance','website') then 2
 when room in ('customers','sales') then 3 end;
 if allowed is null or fields is null or jsonb_typeof(fields)<>'object' or octet_length(fields::text)>24000
 or exists(select from jsonb_each(fields) where jsonb_typeof(value)<>'string') then raise invalid_parameter_value; end if;
 event_name:='Lưu hồ sơ';
 update tasks set dossier=jsonb_set(dossier,array[room],fields),version=version+1,
 history=history||jsonb_build_array(jsonb_build_object('at',now(),'action','save','note',room))
 where office_id=tenant and id=target and version=expected and not paused and stage=allowed;
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,event_name);
end $$;
revoke all on function studio.save_sheet(uuid,int,text,jsonb) from public;
grant execute on function studio.save_sheet(uuid,int,text,jsonb) to studio_app;
