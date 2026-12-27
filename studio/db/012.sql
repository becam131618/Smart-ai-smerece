alter table studio.tasks add column quotes jsonb not null default '[]';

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
  if jsonb_array_length(item.quotes)>0 then
    current_pair:=current_pair || jsonb_build_object('quotes',item.quotes);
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
  update tasks set dossier=(dossier-'customers'-'sales') || (selected-'contacts'-'quotes'),
    quotes=coalesce(selected->'quotes','[]'::jsonb),
    contacts=coalesce(selected->'contacts','[]'::jsonb),
    other_leads=item.other_leads,version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,'Chuyển hồ sơ tư vấn');
end $$;
revoke all on function studio.switch_lead(uuid,int,int) from public;
grant execute on function studio.switch_lead(uuid,int,int) to studio_app;

create function studio.review_quote(target uuid, expected int, lead int, decision text, inputs jsonb, reason text)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; customer jsonb; proposals jsonb; latest jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and stage=3 and not paused for update;
  if lead is null or lead < -1 or lead >= jsonb_array_length(item.other_leads) then
    raise invalid_parameter_value;
  end if;
  if lead=-1 then
    customer:=item.dossier->'customers';
    proposals:=item.quotes;
  else
    customer:=item.other_leads->lead->'customers';
    proposals:=item.other_leads->lead->'quotes';
  end if;
  latest:=proposals->-1;
  if decision='pending' then
    if lead<>-1 or customer->>'alias' is null or customer->>'status'='Ngừng liên hệ'
      or item.dossier->'source'->>'name' is null or latest->>'status'='pending'
      or inputs is null or jsonb_typeof(inputs)<>'object'
      or not (inputs ?& array['affiliate','price','cost','other','ads','orders','rate'])
      or jsonb_typeof(inputs->'affiliate')<>'boolean'
      or exists(select from jsonb_each(inputs) where key<>'affiliate'
        and (jsonb_typeof(value)<>'string' or key not in ('price','cost','other','ads','orders','rate')
          or (key<>'rate' and value#>>'{}' !~ '^[0-9]{1,12}$')))
      or inputs->>'price' !~ '^[1-9][0-9]{0,11}$' or inputs->>'orders' !~ '^[1-9][0-9]{0,5}$'
      or inputs->>'rate' !~ '^[0-9]{1,3}([.,][0-9]{1,2})?$'
      or replace(inputs->>'rate',',','.')::numeric>100 then raise invalid_parameter_value; end if;
    proposals:=proposals || jsonb_build_array(jsonb_build_object('status','pending','inputs',inputs,
      'alias',customer->>'alias','product',item.dossier->'source'->>'name','at',now(),'author',uid));
  elsif decision in ('approved','returned') and latest->>'status'='pending' then
    if reason is null or reason !~ '[^[:space:]]' or length(reason)>500
      or (decision='approved' and (customer->>'status'='Ngừng liên hệ'
        or customer->>'alias' is distinct from latest->>'alias')) then raise invalid_parameter_value; end if;
    proposals:=jsonb_set(proposals,'{-1}',latest || jsonb_build_object('status',decision,
      'reason',trim(reason),'reviewed',now(),'reviewer',uid));
  else raise invalid_parameter_value;
  end if;
  if lead=-1 then item.quotes:=proposals;
  else item.other_leads:=jsonb_set(item.other_leads,array[lead::text,'quotes'],proposals);
  end if;
  update tasks set quotes=item.quotes, other_leads=item.other_leads, version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,case decision when 'pending' then 'Trình đơn dự kiến'
    when 'approved' then 'Duyệt đơn dự kiến' else 'Trả lại đơn dự kiến' end);
end $$;
revoke all on function studio.review_quote(uuid,int,int,text,jsonb,text) from public;
grant execute on function studio.review_quote(uuid,int,int,text,jsonb,text) to studio_app;

create function studio.guard_pending_quotes() returns trigger language plpgsql set search_path=pg_catalog,studio as $$
begin
  if old.stage=3 and new.stage=4 and (old.quotes->-1->>'status'='pending'
    or exists(select from jsonb_array_elements(old.other_leads) p where p->'quotes'->-1->>'status'='pending'))
    then raise invalid_parameter_value; end if;
  return new;
end $$;
create trigger guard_pending_quotes before update of stage on studio.tasks
  for each row execute function studio.guard_pending_quotes();
