alter table studio.sessions add column public_id uuid unique not null default gen_random_uuid(),
 add column signed_in timestamptz, add column seen timestamptz;
alter table studio.sessions alter column signed_in set default now();
create index sessions_by_account on studio.sessions(account_id,expires);
create or replace function studio.pin_session() returns void language sql security definer
set search_path=pg_catalog,studio,pg_temp as $$
 update sessions set seen=now() where digest=sha256(convert_to(current_setting('studio.token',true),'UTF8')) and expires>now()
$$;
create function studio.my_sessions() returns table(sid uuid, started timestamptz, last_seen timestamptz, until_time timestamptz, current_one boolean, external_auth boolean)
language sql stable security definer set search_path=pg_catalog,studio,pg_temp as $$
 select s.public_id,s.signed_in,s.seen,s.expires,s.digest=sha256(convert_to(current_setting('studio.token',true),'UTF8')),s.subject is not null
 from sessions s join me() u on u.id=s.account_id where s.expires>now() order by 5 desc,2 desc
$$;
create function studio.end_sessions(target uuid, everywhere boolean) returns int
language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare uid uuid; n int;
begin
 select id into strict uid from me();
 delete from sessions where account_id=uid and (everywhere or public_id=target);
 get diagnostics n=row_count;
 return n;
end $$;

create table studio.link_events(
 id bigint generated always as identity primary key, at_time timestamptz not null default now(),
 operator_name name not null, account_id uuid not null, subject uuid not null, event text not null);
alter table studio.link_events enable row level security;
create function studio.log_link() returns trigger language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
begin
 if tg_op='UPDATE' and (new.subject,new.account_id) is distinct from (old.subject,old.account_id)
 then raise exception 'Rebinding requires fresh approval'; end if;
 insert into link_events(operator_name,account_id,subject,event)
 values(session_user,coalesce(new.account_id,old.account_id),coalesce(new.subject,old.subject),
 case when tg_op='DELETE' then 'removed' when new.revoked_at is not null then 'revoked'
 when tg_op='INSERT' then 'linked' else 'relinked' end);
 return null;
end $$;
create trigger link_audit after insert or update or delete on studio.auth_links for each row execute function studio.log_link();

create index auth_limit_cleanup on studio.auth_limits(started);
create function studio.auth_gate(mail text, op text) returns boolean language plpgsql security definer
set search_path=pg_catalog,studio,pg_temp as $$
declare n int; k text;
begin
 if op is null or op not in ('login','register','resend','recover','reset','confirm','change') or mail is null or length(mail) not between 3 and 254 then return false; end if;
 delete from auth_limits where started<now()-interval '15 minutes';
 foreach k in array array['total','flow:'||op,'user:'||op||':'||lower(trim(mail))] loop
   insert into auth_limits values(sha256(convert_to(k,'UTF8')),now(),1)
   on conflict(bucket) do update set attempts=least(auth_limits.attempts+1,1001) returning attempts into n;
   if n>(case when k='total' then 1000 when k like 'flow:%' then 500 when op='login' then 10 else 5 end) then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function studio.my_sessions(),studio.end_sessions(uuid,boolean),studio.log_link(),studio.auth_gate(text,text) from public;
grant execute on function studio.my_sessions(),studio.end_sessions(uuid,boolean),studio.auth_gate(text,text) to studio_app;
