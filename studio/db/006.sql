create function studio.reject_product(target uuid, expected int, reason text)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 if reason is null or reason !~ '[^[:space:]]' or length(reason)>500 then
   raise invalid_parameter_value;
 end if;
 update tasks set stage=0,version=version+1,
   history=history||jsonb_build_array(jsonb_build_object(
     'action','reject','at',clock_timestamp(),'note',trim(reason),'actor',uid,
     'source',dossier->'source','analysis',dossier->'analysis')),
   dossier=dossier-'source'-'analysis'
 where office_id=tenant and id=target and version=expected and stage=1 and not paused;
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,'Từ chối sản phẩm, yêu cầu tìm nguồn thay thế');
end $$;
revoke all on function studio.reject_product(uuid,int,text) from public;
grant execute on function studio.reject_product(uuid,int,text) to studio_app;

create function studio.guard_replacement() returns trigger
language plpgsql set search_path=pg_catalog,studio as $$
declare candidate jsonb:=old.dossier->'source';
begin
 if exists (
   select from jsonb_array_elements(old.history) h where h->>'action'='reject'
   and (candidate->>'link' is null or h#>>'{source,code}'=candidate->>'code'
        or h#>>'{source,link}'=candidate->>'link')
 ) then raise exception 'replacement'; end if;
 return new;
end $$;
revoke all on function studio.guard_replacement() from public;
create trigger guard_replacement before update of stage on studio.tasks
for each row when (old.stage=0 and new.stage=1) execute function studio.guard_replacement();
