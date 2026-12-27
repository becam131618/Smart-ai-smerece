-- Append assignments to the task history. Existing saves and stage decisions close them.
create function studio.assign_room(target uuid, expected int, destination text,
  instruction text, deadline date, urgent boolean)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; allowed int;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  allowed:=case
    when destination in ('market','source') then 0
    when destination='analysis' then 1
    when destination in ('strategy','campaign','content','calendar','finance','website') then 2
    when destination in ('customers','sales') then 3 end;
  if allowed is null or instruction is null or instruction !~ '[^[:space:]]'
    or length(instruction)>500 or urgent is null or deadline is null
    or deadline not between (now() at time zone 'Asia/Ho_Chi_Minh')::date and date '9999-12-31'
    then raise invalid_parameter_value; end if;
  update tasks set version=version+1, history=history || jsonb_build_array(jsonb_build_object(
    'action','assign','room',destination,'note',trim(instruction),'due',deadline,
    'urgent',urgent,'actor',uid,'at',now()))
    where id=target and office_id=tenant and version=expected and stage=allowed and not paused;
  if not found then raise no_data_found; end if;
  insert into audit(actor,office_id,event) values(uid,tenant,'Phân công phòng ban');
end $$;
revoke all on function studio.assign_room(uuid,int,text,text,date,boolean) from public;
grant execute on function studio.assign_room(uuid,int,text,text,date,boolean) to studio_app;
