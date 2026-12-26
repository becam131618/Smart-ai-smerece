create extension if not exists pgcrypto with schema public;
create schema studio;
revoke all on schema studio from public;
grant usage on schema studio to studio_app;
set local search_path=studio,pg_catalog;

create table offices(
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 90),
 enabled boolean not null default true, task_limit int check(task_limit between 0 and 100000),
 created_at timestamptz not null default now()
);
create table accounts(
 id uuid primary key default gen_random_uuid(), email text unique not null,
 password_hash text not null, office_id uuid references offices,
 role text not null default 'manager' check(role in ('owner','manager','viewer')),
 check((role='owner')=(office_id is null))
);
create table sessions(
 digest bytea primary key, account_id uuid not null references accounts on delete cascade,
 expires timestamptz not null default now()+interval '12 hours'
);
create table tasks(
 id uuid primary key default gen_random_uuid(), office_id uuid not null references offices,
 title text not null check(length(trim(title)) between 1 and 500),
 stage int not null default 0 check(stage between 0 and 4),
 paused boolean not null default false, version int not null default 0,
 history jsonb not null default '[]', created_at timestamptz not null default now()
);
create table audit(
 id bigint generated always as identity primary key,
 actor uuid not null references accounts, office_id uuid not null references offices,
 event text not null, created_at timestamptz not null default now()
);
alter table offices enable row level security;
alter table accounts enable row level security;
alter table sessions enable row level security;
alter table tasks enable row level security;
alter table audit enable row level security;

-- Only the migration role owns these functions. No caller-supplied role or office ID.
create function authenticate(mail text, pass text, workspace text default null)
returns text language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid; tenant uuid; token text; secret text;
begin
 if pass is null or length(pass) not between 10 and 128 or mail is null or length(mail) not between 3 and 254 then return null; end if;
 mail:=lower(trim(mail));
 secret:=encode(sha256(convert_to(pass,'UTF8')),'hex');
 if workspace is not null then
   insert into offices(name) values(trim(workspace)) returning id into tenant;
   insert into accounts(email,password_hash,office_id)
     values(mail,public.crypt(secret,public.gen_salt('bf',12)),tenant) returning id into uid;
 else
   select id into uid from accounts where email=mail and password_hash=public.crypt(secret,password_hash);
 end if;
 if uid is null then return null; end if;
 token:=encode(public.gen_random_bytes(32),'hex');
 delete from sessions where account_id=uid and expires<=now();
 insert into sessions(digest,account_id) values(sha256(convert_to(token,'UTF8')),uid);
 return token;
end $$;
create function me() returns table(id uuid,email text,office_id uuid,role text)
language sql stable security definer set search_path=pg_catalog,studio as $$
 select a.id,a.email,a.office_id,a.role from sessions s join accounts a on a.id=s.account_id
 left join offices o on o.id=a.office_id
 where s.digest=sha256(convert_to(current_setting('studio.token',true),'UTF8')) and s.expires>now()
 and (a.role='owner' or o.enabled)
$$;
create function logout() returns void language sql security definer set search_path=pg_catalog,studio as $$
 delete from sessions where digest=sha256(convert_to(current_setting('studio.token',true),'UTF8'))
$$;

create policy read_office on offices for select using(id=(select office_id from me()) or (select role from me())='owner');
create policy read_accounts on accounts for select using(id=(select id from me()) or (select role from me())='owner');
create policy read_tasks on tasks for select using(office_id=(select office_id from me()));
create policy read_audit on audit for select using((select role from me())='owner');
grant select on offices,tasks,audit to studio_app;
grant select(id,email,office_id,role) on accounts to studio_app;

create function configure(target uuid, active boolean, quota int) returns void
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare uid uuid;
begin
 select id into uid from me() where role='owner';
 if uid is null then raise insufficient_privilege; end if;
 update offices set enabled=active,task_limit=quota where id=target;
 if not found then raise no_data_found; end if;
 if not active then delete from sessions where account_id in(select id from accounts where office_id=target); end if;
 insert into audit(actor,office_id,event) values(uid,target,
  (case when active then 'Mở quyền' else 'Khóa quyền' end)||' · Hạn mức '||coalesce(quota::text,'chưa đặt'));
end $$;
create function task_action(action text, target uuid, expected int, note text) returns uuid
language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; quota int; row_data tasks; entry jsonb;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 select task_limit into quota from offices where id=tenant and enabled for update;
 if not found then raise insufficient_privilege; end if;
 if note is null or length(note)>500 then raise invalid_parameter_value; end if;
 entry:=jsonb_build_array(jsonb_build_object('at',now(),'action',action,'note',note));
 if action='create' then
  if quota is not null and (select count(*) from tasks where office_id=tenant and stage<4)>=quota then raise exception 'quota'; end if;
  insert into tasks(office_id,title,history) values(tenant,trim(note),entry) returning id into target;
 else
  select * into row_data from tasks where id=target and office_id=tenant and version=expected and stage<4 for update;
  if not found then raise no_data_found; end if;
  if action='approve' and not row_data.paused and length(trim(note))>0 then row_data.stage:=row_data.stage+1;
  elsif action='pause' and not row_data.paused then row_data.paused:=true;
  elsif action='resume' and row_data.paused then row_data.paused:=false;
  else raise invalid_parameter_value; end if;
  update tasks set stage=row_data.stage,paused=row_data.paused,version=version+1,history=history||entry where id=target;
 end if;
 insert into audit(actor,office_id,event) values(uid,tenant,'Nhiệm vụ · '||action);
 return target;
end $$;
revoke all on all functions in schema studio from public;
grant execute on all functions in schema studio to studio_app;
