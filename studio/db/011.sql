alter table studio.tasks add column contacts jsonb not null default '[]';

create or replace function studio.switch_lead(target uuid, expected int, position_index int)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; selected jsonb:='{}'; current_pair jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and stage=3 and not paused for update;
  current_pair:=jsonb_strip_nulls(jsonb_build_object(
    'customers',item.dossier->'customers','sales',item.dossier->'sales'));
  if jsonb_array_length(item.contacts)>0 then
    current_pair:=current_pair || jsonb_build_object('contacts',item.contacts);
  end if;
  if position_index is null or position_index < -1 or position_index >= jsonb_array_length(item.other_leads)
     or (position_index=-1 and current_pair='{}') then raise invalid_parameter_value; end if;
  if position_index>=0 then
    selected:=item.other_leads->position_index;
    item.other_leads:=item.other_leads-position_index;
  end if;
  if current_pair<>'{}' then
    item.other_leads:=item.other_leads || jsonb_build_array(current_pair);
  end if;
  update tasks set dossier=(dossier-'customers'-'sales') || (selected-'contacts'),
    contacts=coalesce(selected->'contacts','[]'::jsonb),
    other_leads=item.other_leads,version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,'Chuyển hồ sơ tư vấn');
end $$;
revoke all on function studio.switch_lead(uuid,int,int) from public;
grant execute on function studio.switch_lead(uuid,int,int) to studio_app;

create function studio.log_contact(target uuid, expected int, outcome text, detail text, appointment date)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; customer jsonb; entry jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and stage=3 and not paused for update;
  customer:=item.dossier->'customers';
  if customer is null or customer->>'status'='Ngừng liên hệ'
    or outcome is null or outcome not in ('Quan tâm','Đang tư vấn','Hẹn lại','Ngừng liên hệ')
    or detail is null or length(detail)>800 or detail !~ '[^[:space:]]'
    or (appointment is not null and (outcome='Ngừng liên hệ'
      or appointment < (now() at time zone 'Asia/Ho_Chi_Minh')::date
      or appointment > date '9999-12-31')) then raise invalid_parameter_value; end if;
  customer:=customer || jsonb_build_object('status',outcome);
  if outcome='Ngừng liên hệ' then
    customer:=customer-'next';
  elsif appointment is not null then
    customer:=customer || jsonb_build_object('next',appointment);
  end if;
  entry:=jsonb_build_object('at',now(),'actor',uid,'outcome',outcome,'detail',trim(detail),
    'next',customer->>'next');
  update tasks set contacts=contacts || jsonb_build_array(entry),
    dossier=jsonb_set(dossier,'{customers}',customer),version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,'Ghi nhận kết quả tư vấn');
end $$;
revoke all on function studio.log_contact(uuid,int,text,text,date) from public;
grant execute on function studio.log_contact(uuid,int,text,text,date) to studio_app;
