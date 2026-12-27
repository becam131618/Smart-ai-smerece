create table studio.ledger(
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references studio.tasks,
  office_id uuid not null references studio.offices,
  actor uuid not null references studio.accounts,
  created_at timestamptz not null default now(),
  kind text not null check(kind in ('income','expense','receivable','payable','payment')),
  amount bigint not null check(amount between 1 and 999999999999),
  day date not null, due date, parent uuid references studio.ledger,
  note text not null, void_reason text, void_actor uuid references studio.accounts, void_at timestamptz
);
create index ledger_task on studio.ledger(task_id,day);
create index ledger_parent on studio.ledger(parent);
alter table studio.ledger enable row level security;
create policy read_ledger on studio.ledger for select using(office_id=(select office_id from studio.me()));
grant select on studio.ledger to studio_app;

create function studio.post_ledger(target uuid, expected int, action text, value_vnd bigint,
  posted date, deadline date, reference_id uuid, detail text)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; original ledger; paid numeric;
begin
  select office_id,id into tenant,uid from me() where role='manager';
  if tenant is null then raise insufficient_privilege; end if;
  perform 1 from tasks where id=target and office_id=tenant and stage between 2 and 4
    and not paused and version=expected for update;
  if not found then raise no_data_found; end if;
  if detail is null or length(detail)>300 or detail !~ '[^[:space:]]'
    or action is null or action not in ('income','expense','receivable','payable','payment','void')
    or (action in ('payment','void')) <> (reference_id is not null) then raise invalid_parameter_value; end if;
  if reference_id is not null then
    select * into strict original from ledger where task_id=target and office_id=tenant
      and id=reference_id and void_at is null;
    select coalesce(sum(amount),0) into paid from ledger where parent=reference_id and void_at is null;
  end if;
  if action='void' then
    if paid>0 then raise invalid_parameter_value; end if;
    update ledger set void_reason=trim(detail),void_actor=uid,void_at=now() where id=reference_id;
  else
    if value_vnd is null or value_vnd not between 1 and 999999999999
      or posted is null or posted not between date '0001-01-01' and (now() at time zone 'Asia/Ho_Chi_Minh')::date
      or (action in ('receivable','payable')) <> (deadline is not null)
      or deadline < posted or deadline > date '9999-12-31' then raise invalid_parameter_value; end if;
    if action='payment' and (original.kind not in ('receivable','payable')
      or posted < original.day or paid+value_vnd>original.amount) then raise invalid_parameter_value; end if;
    insert into ledger(task_id,office_id,actor,kind,amount,day,due,parent,note)
      values(target,tenant,uid,action,value_vnd,posted,deadline,reference_id,trim(detail));
  end if;
  update tasks set version=version+1 where id=target;
  insert into audit(actor,office_id,event) values(uid,tenant,case when action='void'
    then 'Hủy mục trong sổ tài chính' else 'Ghi sổ tài chính' end);
end $$;
revoke all on function studio.post_ledger(uuid,int,text,bigint,date,date,uuid,text) from public;
grant execute on function studio.post_ledger(uuid,int,text,bigint,date,date,uuid,text) to studio_app;
