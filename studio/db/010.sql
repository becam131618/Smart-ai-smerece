-- The active pair stays in the existing dossier for compatibility with save_sheet.
alter table studio.tasks add column other_leads jsonb not null default '[]';

create function studio.switch_lead(target uuid, expected int, position_index int)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; selected jsonb:='{}'; current_pair jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and stage=3 and not paused for update;
  current_pair:=jsonb_strip_nulls(jsonb_build_object(
    'customers',item.dossier->'customers','sales',item.dossier->'sales'));
  if position_index is null or position_index < -1 or position_index >= jsonb_array_length(item.other_leads)
     or (position_index=-1 and current_pair='{}') then raise invalid_parameter_value; end if;
  if position_index>=0 then
    selected:=item.other_leads->position_index;
    item.other_leads:=item.other_leads-position_index;
  end if;
  if current_pair<>'{}' then
    item.other_leads:=item.other_leads || jsonb_build_array(current_pair);
  end if;
  update tasks set dossier=(dossier-'customers'-'sales') || selected,
    other_leads=item.other_leads,version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,'Chuyển hồ sơ tư vấn');
end $$;
revoke all on function studio.switch_lead(uuid,int,int) from public;
grant execute on function studio.switch_lead(uuid,int,int) to studio_app;
