alter table studio.tasks add column library jsonb not null default '[]',
  add column library_version int not null default 0;

create function studio.edit_content(target uuid, expected int, revision int, production date,
  decision text, draft jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; campaign jsonb; idx int; entry jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and library_version=revision and stage=2 and not paused for update;
  campaign:=item.dossier->'campaign';
  if (production >= (campaign->>'start')::date and production < (campaign->>'end')::date
      and item.dossier->'source'->>'name' is not null) is not true then
    raise invalid_parameter_value;
  end if;
  select n-1,value into idx,entry from jsonb_array_elements(item.library) with ordinality as r(value,n)
    where value->'campaign'=campaign and (value->>'date')::date=production order by n desc limit 1;
  if decision='pending' then
    if draft is null or jsonb_typeof(draft)<>'object' or octet_length(draft::text)>24000
      or not (draft ?& array['headline','body','script','cta'])
      or exists(select from jsonb_each(draft) where jsonb_typeof(value)<>'string'
        or key not in ('headline','body','script','cta') or value#>>'{}' !~ '[^[:space:]]') then
      raise invalid_parameter_value;
    end if;
    item.library:=item.library || jsonb_build_array(jsonb_build_object(
      'campaign',campaign,'date',production,'draft',draft,'status',decision,
      'number',coalesce((entry->>'number')::int,0)+1,'at',now(),'author',uid));
  elsif decision in ('approved','revise') and entry->>'status'='pending' then
    item.library:=jsonb_set(item.library,array[idx::text],
      entry || jsonb_build_object('status',decision,'reviewer',uid,'reviewed',now()));
  else raise invalid_parameter_value;
  end if;
  update tasks set library=item.library,library_version=revision+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,case decision
    when 'pending' then 'Lưu phiên bản nội dung' when 'approved' then 'Duyệt nội dung'
    else 'Yêu cầu chỉnh sửa nội dung' end);
end $$;
revoke all on function studio.edit_content(uuid,int,int,date,text,jsonb) from public;
grant execute on function studio.edit_content(uuid,int,int,date,text,jsonb) to studio_app;
