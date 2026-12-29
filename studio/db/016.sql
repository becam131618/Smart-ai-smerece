-- One isolated issuer per test database. Only the operator can bind verified UUIDs.
create table studio.auth_links(
 subject uuid primary key,
 account_id uuid unique not null references studio.accounts,
 linked_at timestamptz not null default now(),
 revoked_at timestamptz,
 unique(subject,account_id)
);
alter table studio.auth_links enable row level security;
alter table studio.sessions add column subject uuid,
 add foreign key(subject,account_id) references studio.auth_links(subject,account_id);
create function studio.unlink_sessions() returns trigger language plpgsql security definer
set search_path=pg_catalog,studio,pg_temp as $$
begin
 delete from sessions where subject=old.subject;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function studio.unlink_sessions() from public,studio_app;
create trigger unlink before update or delete on studio.auth_links for each row execute function studio.unlink_sessions();

-- No execute grant in the default installation, including for studio_app.
create function studio.exchange_identity(sub uuid) returns text language plpgsql security definer
set search_path=pg_catalog,studio,pg_temp as $$
declare uid uuid; tenant uuid; token text;
begin
 select a.id into uid from auth_links l join accounts a on a.id=l.account_id
 where l.subject=sub and l.revoked_at is null and a.enabled and a.role<>'owner' for share of l,a;
 if not found then return null; end if;
 select m.office_id into tenant from office_memberships m join offices o on o.id=m.office_id
 where m.account_id=uid and m.status='active' and o.enabled order by m.created_at,m.id limit 1 for share of m,o;
 if not found then return null; end if;
 token:=encode(public.gen_random_bytes(32),'hex');
 insert into sessions(digest,account_id,active_office,subject,expires)
 values(sha256(convert_to(token,'UTF8')),uid,tenant,sub,now()+interval '10 minutes');
 return token;
end $$;
revoke all on function studio.exchange_identity(uuid) from public,studio_app;

create function studio.session_matches(sub uuid) returns boolean language sql security definer
set search_path=pg_catalog,studio,pg_temp as $$
 select exists(select from sessions s where digest=sha256(convert_to(current_setting('studio.token',true),'UTF8'))
 and s.subject is not distinct from sub and s.expires>now())
$$;
create table studio.auth_limits(bucket bytea primary key, started timestamptz not null, attempts int not null);
alter table studio.auth_limits enable row level security;
create function studio.allow_auth(mail text) returns boolean language plpgsql security definer
set search_path=pg_catalog,studio,pg_temp as $$
declare n int;
begin
 if mail is null or length(mail) not between 3 and 254 then return false; end if;
 delete from auth_limits where started<now()-interval '15 minutes';
 insert into auth_limits values(sha256(convert_to(lower(trim(mail)),'UTF8')),now(),1)
 on conflict(bucket) do update set attempts=least(auth_limits.attempts+1,11) returning attempts into n;
 return n<=10;
end $$;
revoke all on function studio.session_matches(uuid),studio.allow_auth(text) from public;
grant execute on function studio.session_matches(uuid),studio.allow_auth(text) to studio_app;
