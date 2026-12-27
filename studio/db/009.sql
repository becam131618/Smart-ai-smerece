create function studio.save_metrics(target uuid, expected int, revision int, idx int, metrics jsonb)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; entry jsonb;
  required_keys text[]:=array['views','clicks','orders','ads','other','revenue','adRevenue'];
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and library_version=revision and stage=2 and not paused for update;
  entry:=item.library->idx;
  if (idx>=0 and entry->>'status'='approved' and entry->'publication'->>'status'='done')
    is not true then raise invalid_parameter_value; end if;
  if metrics is null or jsonb_typeof(metrics)<>'object' or not (metrics ?& required_keys)
    or exists(select from jsonb_each(metrics) where not (key=any(required_keys))
      or jsonb_typeof(value)<>'string' or value#>>'{}' !~ '^[0-9]{1,12}$') then
    raise invalid_parameter_value;
  end if;
  if (metrics->>'adRevenue')::bigint > (metrics->>'revenue')::bigint then
    raise invalid_parameter_value;
  end if;
  update tasks set library=jsonb_set(library,array[idx::text,'metrics'],metrics),
    library_version=revision+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,'Cập nhật số liệu bài đã đăng');
end $$;
revoke all on function studio.save_metrics(uuid,int,int,int,jsonb) from public;
grant execute on function studio.save_metrics(uuid,int,int,int,jsonb) to studio_app;
