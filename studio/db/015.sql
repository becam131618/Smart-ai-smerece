-- Identifiers and password hashes stay on accounts. Legacy role/office are not tenant authority.
set local search_path=pg_catalog,studio;
alter table studio.accounts add column enabled boolean not null default true;
alter table studio.offices add column revision integer not null default 0;
create table studio.office_memberships(
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references studio.accounts,
 office_id uuid not null references studio.offices,
 role text not null check(role in ('workspace_owner','manager','member','viewer')),
 status text not null default 'active' check(status in ('active','disabled','revoked')),
 permissions text[] not null default '{}',
 invited_by uuid references studio.accounts,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(account_id,office_id),
 check(array_ndims(permissions) is null or array_ndims(permissions)=1),
 check(permissions <@ case when role='manager' then
 array['finance.summary','finance.read','finance.write','finance.void','finance.debt','tools.use']
 else array['finance.summary','finance.read'] end),
 check(not permissions && array['finance.write','finance.void','finance.debt'] or 'finance.read'=any(permissions))
);
create index membership_lookup on studio.office_memberships(office_id,status,role);
alter table studio.office_memberships enable row level security;
insert into studio.office_memberships(account_id,office_id,role)
 select id,office_id,role from studio.accounts where office_id is not null;
alter table studio.sessions add column active_office uuid;
update studio.sessions s set active_office=a.office_id from studio.accounts a where s.account_id=a.id;
alter table studio.sessions add foreign key(account_id,active_office) references studio.office_memberships(account_id,office_id);
create index sessions_office on studio.sessions(active_office,account_id);

alter table studio.tasks add unique(id,office_id), add column assignee uuid,
 add foreign key(assignee,office_id) references studio.office_memberships(account_id,office_id),
 add constraint dossier_shapes check(jsonb_typeof(dossier)='object' and jsonb_typeof(history)='array'
 and jsonb_typeof(library)='array' and jsonb_typeof(other_leads)='array'
 and jsonb_typeof(quotes)='array' and jsonb_typeof(contacts)='array' and jsonb_typeof(plans)='object'
 and (discovery is null or jsonb_typeof(discovery->'items') is not distinct from 'array'));
alter table studio.ledger add unique(id,task_id,office_id),
 add foreign key(task_id,office_id) references studio.tasks(id,office_id),
 add foreign key(parent,task_id,office_id) references studio.ledger(id,task_id,office_id),
 add foreign key(actor,office_id) references studio.office_memberships(account_id,office_id),
 add foreign key(void_actor,office_id) references studio.office_memberships(account_id,office_id);

do $$
begin
 if exists(select from studio.audit e join studio.accounts a on e.actor=a.id
   where a.role<>'owner' and not exists(select from studio.office_memberships m
   where m.account_id=e.actor and m.office_id=e.office_id)) then raise exception 'audit tenant mismatch'; end if;
 if exists(select from studio.tasks t cross join lateral jsonb_array_elements(t.history) h
   where jsonb_typeof(h)<>'object' or (h ? 'actor' and not exists(select from studio.office_memberships m
    where m.account_id::text=h->>'actor' and m.office_id=t.office_id))) then raise exception 'history actor mismatch'; end if;
end $$;

create function studio.check_actor() returns trigger language plpgsql set search_path=pg_catalog,studio as $$
begin
 if not exists(select from accounts where id=new.actor and role='owner')
 and not exists(select from office_memberships where account_id=new.actor and office_id=new.office_id)
 then raise foreign_key_violation; end if;
 return new;
end $$;
create trigger validate_actor before insert or update on studio.audit for each row execute function studio.check_actor();
revoke execute on function studio.check_actor(),studio.guard_pending_quotes() from public;

create or replace function studio.me() returns table(id uuid,email text,office_id uuid,role text)
language sql stable security definer set search_path=pg_catalog,studio as $$
 select a.id,a.email,s.active_office,case when a.role='owner' then 'owner' else m.role end
 from sessions s join accounts a on a.id=s.account_id
 left join office_memberships m on (m.account_id,m.office_id)=(s.account_id,s.active_office)
 left join offices o on o.id=s.active_office
 where s.digest=sha256(convert_to(current_setting('studio.token',true),'UTF8')) and s.expires>now() and a.enabled
 and ((a.role='owner' and s.active_office is null) or (a.role<>'owner' and m.status='active' and o.enabled))
$$;

create or replace function studio.authenticate(mail text, pass text, workspace text default null)
returns text language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid; tenant uuid; token text; secret text; platform boolean;
begin
 if pass is null or length(pass) not between 10 and 128 or mail is null or length(mail) not between 3 and 254 then return null; end if;
 mail:=lower(trim(mail));
 secret:=encode(sha256(convert_to(pass,'UTF8')),'hex');
 if workspace is not null then
   insert into offices(name) values(trim(workspace)) returning id into tenant;
   insert into accounts(email,password_hash,office_id)
     values(mail,public.crypt(secret,public.gen_salt('bf',12)),tenant) returning id into uid;
   insert into office_memberships(account_id,office_id,role) values(uid,tenant,'workspace_owner');
 else
   select id,role='owner' into uid,platform from accounts where enabled and email=mail and password_hash=public.crypt(secret,password_hash) for share;
   if uid is null then return null; end if;
   if not platform then
     select m.office_id into tenant from office_memberships m join offices o on o.id=m.office_id
       where m.account_id=uid and m.status='active' and o.enabled order by m.created_at,m.id limit 1 for share of m,o;
     if tenant is null then return null; end if;
   end if;
 end if;
 token:=encode(public.gen_random_bytes(32),'hex');
 delete from sessions where account_id=uid and expires<=now();
 insert into sessions(digest,account_id,active_office) values(sha256(convert_to(token,'UTF8')),uid,tenant);
 return token;
end $$;

create function studio.can(cap text) returns boolean language sql stable security definer set search_path=pg_catalog,studio as $$
 select exists(select from me() u join office_memberships m on (u.id,u.office_id)=(m.account_id,m.office_id)
 where cap=any(array['finance.summary','finance.read','finance.write','finance.void','finance.debt','tools.use'])
 and (u.role='workspace_owner' or cap=any(m.permissions) or (cap='finance.summary' and 'finance.read'=any(m.permissions))))
$$;
create function studio.my_offices() returns table(id uuid,name text,role text)
language sql stable security definer set search_path=pg_catalog,studio as $$
 select o.id,o.name,m.role from me() u join office_memberships m on u.id=m.account_id
 join offices o on m.office_id=o.id where u.role<>'owner' and m.status='active' and o.enabled order by o.name,o.id
$$;
create function studio.switch_office(previous uuid,target uuid) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid;
begin
 select id into uid from me() where office_id=previous;
 perform 1 from office_memberships m join offices o on m.office_id=o.id where m.account_id=uid and m.office_id=target
  and m.status='active' and o.enabled for share of o,m;
 if not found then raise insufficient_privilege; end if;
 update sessions set active_office=target where account_id=uid and active_office=previous
 and digest=sha256(convert_to(current_setting('studio.token',true),'UTF8'));
 if not found then raise insufficient_privilege; end if;
end $$;
-- Serialize a request against a change of active office on the same session.
create function studio.pin_session() returns void language sql security definer set search_path=pg_catalog,studio as $$
 select 1 from sessions where digest=sha256(convert_to(current_setting('studio.token',true),'UTF8')) for update
$$;
create policy read_members on studio.office_memberships for select using(
 office_id=(select office_id from studio.me()) and (account_id=(select id from studio.me()) or (select role from studio.me())='workspace_owner'));
grant select on studio.office_memberships to studio_app;
alter policy read_ledger on studio.ledger using(office_id=(select office_id from studio.me()) and (select studio.can('finance.read')));
alter policy read_tasks on studio.tasks using(office_id=(select office_id from studio.me()) and (select studio.can('finance.read'))
 and ((select role from studio.me())<>'member' or assignee=(select id from studio.me())));
-- Do not expose raw JSON containing the financial worksheet to restricted users.
create function studio.visible_tasks() returns setof studio.tasks language plpgsql stable security definer set search_path=pg_catalog,studio as $$
declare r tasks; u record; detail boolean:=can('finance.read');
begin
 select * into u from me();
 for r in select * from tasks where office_id=u.office_id and (u.role<>'member' or assignee=u.id) loop
  if not detail then
   r.dossier:=(r.dossier-'finance') #- '{strategy,ads}';
   r.quotes:='[]';
   select coalesce(jsonb_agg(v-'quotes' order by n),'[]') into r.other_leads
     from jsonb_array_elements(r.other_leads) with ordinality a(v,n);
   select coalesce(jsonb_agg(v-'metrics' order by n),'[]') into r.library
     from jsonb_array_elements(r.library) with ordinality a(v,n);
   r.plans:='{}';
  end if;
  return next r;
 end loop;
end $$;
create function studio.month_totals() returns table(revenue numeric,profit numeric)
language sql stable security definer set search_path=pg_catalog,studio as $$
 with amounts as (
 select sum(amount) filter(where kind in ('income','receivable')) r,
 sum(amount) filter(where kind in ('expense','payable')) c from ledger
 where office_id=(select office_id from me()) and can('finance.summary') and void_at is null
 and day between date_trunc('month',now() at time zone 'Asia/Ho_Chi_Minh')::date and (now() at time zone 'Asia/Ho_Chi_Minh')::date)
 select r,r-c from amounts where can('finance.summary')
$$;
revoke all on function studio.can(text),studio.my_offices(),studio.switch_office(uuid,uuid),studio.pin_session(),studio.visible_tasks(),studio.month_totals() from public;
grant execute on function studio.can(text),studio.my_offices(),studio.switch_office(uuid,uuid),studio.pin_session(),studio.visible_tasks(),studio.month_totals() to studio_app;

-- Keep the audited workflow bodies, replace only their single authorization predicate.
do $$
declare f record; body text; guard text; n int:=0;
begin
 for f in select oid,proname from pg_proc where pronamespace='studio'::regnamespace and proname=any(
 array['task_action','save_sheet','record_scan','record_tiki_check','save_plan','reject_product','edit_content','plan_post','save_metrics','switch_lead','log_contact','review_quote','post_ledger','assign_room']) loop
  body:=pg_get_functiondef(f.oid);
  if strpos(body,'from me() where role=''manager'';')=0 then raise exception 'unexpected function %',f.proname; end if;
  guard:='from me() where role in (''manager'',''workspace_owner'')';
  if f.proname='post_ledger' then
    guard:=guard||' and can(case when action=''void'' then ''finance.void'' when action in (''payment'',''payable'',''receivable'') then ''finance.debt'' else ''finance.write'' end)';
  elsif f.proname='save_sheet' then guard:=guard||' and (room<>''finance'' or can(''finance.write''))';
  elsif f.proname='assign_room' then guard:=guard||' and (destination<>''finance'' or can(''finance.write''))';
  elsif f.proname in ('record_scan','record_tiki_check') then guard:=guard||' and can(''tools.use'')';
  elsif f.proname in ('save_plan','save_metrics','review_quote') then guard:=guard||' and can(''finance.write'')';
  end if;
  execute replace(body,'from me() where role=''manager'';',guard||';');
  n:=n+1;
 end loop;
 if n<>14 then raise exception 'workflow count'; end if;
end $$;

drop function studio.configure(uuid,boolean,int);
create function studio.configure(target uuid,active boolean,quota int,expected int) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid;
begin
 select id into uid from me() where role='owner';
 if uid is null then raise insufficient_privilege; end if;
 update offices set enabled=active,task_limit=quota,revision=revision+1 where id=target and revision=expected;
 if not found then raise no_data_found; end if;
 if not active then delete from sessions where active_office=target; end if;
 insert into audit(actor,office_id,event) values(uid,target,
  (case when active then 'Mở quyền' else 'Khóa quyền' end)||' · Hạn mức '||coalesce(quota::text,'chưa đặt'));
end $$;

create function studio.manage_member(tenant uuid, target uuid, new_role text, state text, caps text[]) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid;
begin
 select id into uid from me() where office_id=tenant and role='workspace_owner';
 if uid is null or uid=target or new_role not in ('manager','member','viewer')
  or not exists(select from accounts where id=target and role<>'owner' and enabled)
 then raise insufficient_privilege; end if;
 insert into office_memberships(account_id,office_id,role,status,permissions,invited_by)
 values(target,tenant,new_role,state,caps,uid)
 on conflict(account_id,office_id) do update set role=excluded.role,status=excluded.status,
 permissions=excluded.permissions,updated_at=clock_timestamp() where office_memberships.role<>'workspace_owner';
 if not found then raise insufficient_privilege; end if;
 if state<>'active' then delete from sessions where account_id=target and active_office=tenant; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,concat('Thành viên ',target,' · ',new_role,' · ',state,' · ',array_to_string(caps,',')));
end $$;

-- First owner only, executed by a trusted operator after external verification.
create function studio.confirm_first_owner(tenant uuid,target uuid,operator_id uuid) returns void
language plpgsql set search_path=pg_catalog,studio as $$
begin
 perform 1 from offices where id=tenant for update;
 if not found or not exists(select from accounts where id=operator_id and role='owner' and enabled)
 or exists(select from office_memberships where office_id=tenant and role='workspace_owner')
 then raise insufficient_privilege; end if;
 update office_memberships set role='workspace_owner',permissions='{}',updated_at=clock_timestamp()
 where office_id=tenant and account_id=target and status='active' and role='manager'
 and exists(select from accounts where id=target and role<>'owner' and enabled);
 if not found then raise insufficient_privilege; end if;
 insert into audit(actor,office_id,event) values(operator_id,tenant,'Xác nhận chủ văn phòng · '||target);
end $$;
revoke all on function studio.confirm_first_owner(uuid,uuid,uuid) from public;

create function studio.set_account(target uuid,active boolean) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid;
begin
 select id into uid from me() where role='owner';
 if uid is null then raise insufficient_privilege; end if;
 update accounts set enabled=active where id=target and role<>'owner';
 if not found then raise insufficient_privilege; end if;
 if not active then delete from sessions where account_id=target; end if;
 insert into audit(actor,office_id,event) select uid,office_id,concat('Trạng thái tài khoản ',target,' · ',active)
 from office_memberships where account_id=target;
end $$;

create function studio.member_task(target uuid,expected int,recipient uuid,result text) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare u record;
begin
 select * into u from me();
 if recipient is not null and u.role in ('workspace_owner','manager') and exists(
 select from office_memberships where office_id=u.office_id and account_id=recipient and status='active' and role='member') then
  update tasks set assignee=recipient,version=version+1,history=history||jsonb_build_array(jsonb_build_object(
  'action','delegate','actor',u.id,'at',now(),'note','Giao thành viên '||recipient))
  where office_id=u.office_id and id=target and version=expected and stage<4 and not paused;
 elsif u.role='member' and length(trim(result)) between 1 and 500 then
  update tasks set version=version+1,history=history||jsonb_build_array(jsonb_build_object(
  'action','submit','actor',u.id,'at',now(),'note',trim(result)))
  where office_id=u.office_id and assignee=u.id and id=target and version=expected and stage<4 and not paused;
 else raise insufficient_privilege; end if;
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(u.id,u.office_id,case when recipient is null then 'Gửi kết quả chờ duyệt' else 'Giao thành viên' end);
end $$;

create policy workspace_log on studio.audit for select using(
 office_id=(select office_id from studio.me()) and (select role from studio.me())='workspace_owner');
revoke all on function studio.configure(uuid,boolean,int,int),studio.manage_member(uuid,uuid,text,text,text[]),studio.set_account(uuid,boolean),studio.member_task(uuid,int,uuid,text) from public;
grant execute on function studio.configure(uuid,boolean,int,int),studio.manage_member(uuid,uuid,text,text,text[]),studio.set_account(uuid,boolean),studio.member_task(uuid,int,uuid,text) to studio_app;
grant select(enabled) on studio.accounts to studio_app;

-- Keep a hidden budget intact when a manager edits the non-financial strategy fields.
create function studio.guard_budget() returns trigger language plpgsql set search_path=pg_catalog,studio as $$
begin
 if old.dossier#>'{strategy,ads}' is distinct from new.dossier#>'{strategy,ads}'
 and not can('finance.write') then
   if new.dossier#>'{strategy,ads}' is not null then raise insufficient_privilege; end if;
   new.dossier:=jsonb_set(new.dossier,'{strategy,ads}',old.dossier#>'{strategy,ads}');
 end if;
 return new;
end $$;
revoke all on function studio.guard_budget() from public;
create trigger preserve_budget before update of dossier on studio.tasks
 for each row execute function studio.guard_budget();

-- Explicitly place the temporary schema after trusted objects for every definer.
do $$
declare f regprocedure;
begin
 for f in select oid::regprocedure from pg_proc where pronamespace='studio'::regnamespace and prosecdef loop
  execute format('alter function %s set search_path=pg_catalog,studio,pg_temp',f);
 end loop;
end $$;
