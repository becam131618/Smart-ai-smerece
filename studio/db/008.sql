-- Library entries are append-only. The revision check protects the array index.
create function studio.plan_post(target uuid, expected int, revision int, idx int,
  command text, post_day date, post_time text) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; item tasks; entry jsonb; plan jsonb;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  select * into strict item from tasks where id=target and office_id=tenant
    and version=expected and library_version=revision and stage=2 and not paused for update;
  entry:=item.library->idx;
  if (idx>=0 and entry->>'status'='approved') is not true then raise invalid_parameter_value; end if;
  plan:=entry->'publication';
  if command='scheduled' and (plan is null or plan->>'status' in ('scheduled','cancelled')) then
    if (post_day between (entry->'campaign'->>'start')::date and (entry->'campaign'->>'end')::date
      and post_day >= (entry->>'date')::date
      and post_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') is not true then
      raise invalid_parameter_value;
    end if;
    plan:=jsonb_build_object('day',post_day,'time',post_time);
  elsif command in ('done','cancelled') and plan->>'status'='scheduled' then
    null;
  else raise invalid_parameter_value;
  end if;
  plan:=plan || jsonb_build_object('status',command,'actor',uid,'updated',now());
  update tasks set library=jsonb_set(library,array[idx::text,'publication'],plan),
    library_version=revision+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,case command
    when 'scheduled' then 'Lưu lịch đăng bài' when 'done' then 'Đánh dấu đã đăng'
    else 'Hủy lịch đăng bài' end);
end $$;
revoke all on function studio.plan_post(uuid,int,int,int,text,date,text) from public;
grant execute on function studio.plan_post(uuid,int,int,int,text,date,text) to studio_app;
