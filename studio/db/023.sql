-- Keep payloads out of objectives/journal: finance.read may disappear between steps.
create table studio.execution_runs(
 id uuid primary key, office_id uuid not null, goal uuid not null references studio.objectives,
 step uuid not null, kind text not null, staff int not null, actor uuid not null,
 tool text not null, tool_version int not null default 1, provider text not null check(provider in ('rules','ai')),
 model text, input_version int not null, task_version int not null, parent uuid,
 origin text not null check(origin in ('user','fixture')), verified boolean not null default false check(not verified),
 started timestamptz not null default clock_timestamp(), finished timestamptz,
 status text not null check(status in ('running','review','failed','timeout','cancelled','stale','approved','rejected')),
 payload jsonb not null check(octet_length(payload::text)<=8192), result jsonb check(octet_length(result::text)<=12288),
 error_code text, tokens_in int check(tokens_in>=0), tokens_out int check(tokens_out between 0 and 240),
 actual_cost numeric, estimated_cost numeric,
 unique(goal,task_version), unique(id,goal,office_id),
 foreign key(parent,goal,office_id) references studio.execution_runs(id,goal,office_id),
 foreign key(goal,office_id) references studio.tasks(id,office_id),
 foreign key(actor,office_id) references studio.office_memberships(account_id,office_id)
);
create index execution_office on studio.execution_runs(office_id,started);
create unique index execution_slot on studio.execution_runs(office_id) where status='running';
create unique index execution_ai on studio.execution_runs((true)) where status='running' and provider='ai';
alter table studio.execution_runs enable row level security;
revoke all on studio.execution_runs from public,studio_app;
grant select on studio.execution_runs to studio_app;
create policy execution_read on studio.execution_runs for select using (
 exists(select from studio.objectives g where g.id=execution_runs.goal and g.office_id=execution_runs.office_id
 and studio.can('tools.use') and (g.department='web' or studio.can('finance.read'))));

-- Reuse 020 transitions including pause, cancellation, rejection and explicit acceptance.
create function studio.execution_transition() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
declare r execution_runs; op text; idx int; draft jsonb;
begin
 if tg_table_name='office_memberships' then
  update execution_runs set status='stale',finished=clock_timestamp(),error_code='denied'
   where actor=new.account_id and office_id=new.office_id and status='running';
  update execution_runs set error_code='denied'
   where actor=new.account_id and office_id=new.office_id and status='review';
  return new;
 end if;
 idx:=old.position;
 select * into r from execution_runs where goal=old.id and step=(old.steps->idx->>'id')::uuid
 and status in ('running','review') order by task_version desc limit 1 for update;
 if not found then return new; end if;
 op:=new.journal->-1->>'action';
 if r.status='running' then
  if op not in ('cancel','pause','fail') then raise exception 'occupied'; end if;
  update execution_runs set status='cancelled',finished=clock_timestamp() where id=r.id;
 elsif op='submit' then
  draft:=new.steps->idx;
  draft:=jsonb_set(draft,'{output,provider}',to_jsonb(r.provider));
  draft:=jsonb_set(draft,'{output,sample}',to_jsonb(r.origin='fixture'));
  draft:=jsonb_set(draft,'{usage,provider}',to_jsonb(r.provider));
  new.steps:=jsonb_set(new.steps,array[idx::text],draft);
  new.journal:=jsonb_set(new.journal,'{-1,step}',draft);
 elsif op in ('accept','reject','cancel') then
  if op='accept' and (r.error_code is not null or not can('tools.use') or (old.department='business' and not can('finance.read'))
    or not exists(select from office_memberships m join accounts a on m.account_id=a.id
      where m.office_id=r.office_id and m.account_id=r.actor and m.status='active' and a.enabled and
       (m.role='workspace_owner' or (m.role='manager' and 'tools.use'=any(m.permissions) and
        (old.department='web' or 'finance.read'=any(m.permissions)))))) then raise insufficient_privilege; end if;
  update execution_runs set status=case op when 'accept' then 'approved' when 'reject' then 'rejected' else 'cancelled' end where id=r.id;
 end if;
 return new;
end $$;
revoke all on function studio.execution_transition() from public;
create trigger track_execution before update of version on studio.objectives for each row
 execute function studio.execution_transition();
create trigger revoke_execution after update of permissions,role,status on studio.office_memberships
 for each row when ((old.permissions,old.role,old.status) is distinct from (new.permissions,new.role,new.status))
 execute function studio.execution_transition();

create function studio.execute_step(tenant uuid,target uuid,ver int,ticket uuid,op text,data jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare g objectives; u record; s jsonb; k text; prev execution_runs; r execution_runs;
 ai boolean; doc jsonb; err text; lim int; src text;
begin
 perform pin_session();
 perform from offices where id=tenant and enabled for update;
 if not found then raise insufficient_privilege; end if;
 select * into u from me() where office_id=tenant and role in ('workspace_owner','manager') and can('tools.use');
 if not found then raise insufficient_privilege; end if;
 perform from office_memberships m join accounts a on a.id=m.account_id where a.id=u.id and a.enabled
  and m.office_id=tenant and m.status='active' for share of a,m;
 if not found or not can('tools.use') then raise insufficient_privilege; end if;
 select * into g from objectives where office_id=tenant and id=target and
 (u.role='workspace_owner' or (creator=u.id and budget is null)) and
 (department='web' or can('finance.read')) for update;
 if not found then raise insufficient_privilege; end if;
 if ver is distinct from g.version or data is null or jsonb_typeof(data)<>'object' then raise exception 'stale'; end if;
 s:=g.steps->g.position;k:=s->>'kind';
 if op in ('run','generate') then
  ai:=op='generate';
  if g.state<>'ready' or k not in ('market','source','analysis','strategy','content','calendar','sales','report','intake','spec','design','code','test')
    or (ai and (k<>'content' or data->>'model' is distinct from 'qwen2.5:1.5b')) then raise invalid_parameter_value; end if;
  lim:=least(24,greatest(1,coalesce(nullif(current_setting('studio.execution_hour',true),'')::int,24)));
  update execution_runs set status='timeout',error_code='timeout',finished=clock_timestamp()
   where status='running' and started<clock_timestamp()-interval '60 seconds';
  if (select count(*) from execution_runs where office_id=tenant and started>now()-interval '1 hour')>=lim then raise exception 'quota';end if;
  if g.position>0 then
   select * into prev from execution_runs where goal=target and office_id=tenant and step=(s->>'depends')::uuid
    and status='approved' and task_version+1=(s#>>'{input,approvedVersion}')::int;
   if not found then raise exception 'missing';end if;
   doc:=prev.payload;src:=prev.origin;
  else
   doc:=data->'input';src:=data->>'origin';
  end if;
  if jsonb_typeof(doc) is distinct from 'object' then raise invalid_parameter_value;end if;
  perform advance_objective(tenant,target,ver,'start',null);
  insert into execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,model,input_version,task_version,parent,origin,status,payload)
   values(ticket,tenant,target,(s->>'id')::uuid,k,(s->>'staff')::int,u.id,
   case when ai then 'ai.content' else 'draft.'||k end,case when ai then 'ai' else 'rules' end,
   case when ai then data->>'model' end,coalesce((s#>>'{input,approvedVersion}')::int,ver),ver+1,prev.id,src,'running',doc);
  return jsonb_build_object('kind',k,'staff',s->'staff','input',doc,'previous',prev.result,'origin',src,'mode',g.mode);
 end if;
 select * into r from execution_runs where id=ticket and goal=target and office_id=tenant and actor=u.id
  and step=(s->>'id')::uuid and task_version=ver and status='running' for update;
 if not found or g.state<>'running' then raise exception 'stale'; end if;
 if op='finish' and jsonb_typeof(data->'result')='object' and data#>>'{result,kind}'=k
  and jsonb_typeof(data#>'{result,text}')='string' and length(btrim(data#>>'{result,text}')) between 1 and 2000
  and data#>>'{result,quality}'='passed'
  and ((data->'result')-array['kind','text','quality','message','article'])='{}'
  and (k<>'strategy' or length(btrim(data#>>'{result,message}')) between 8 and 2000)
  and (k not in ('content','calendar','sales') or length(btrim(data#>>'{result,article}')) between 8 and 2000) then err:=null;
 elsif op='fail' and data->>'error' in ('invalid','timeout','offline','quality','missing') then err:=data->>'error';
 else raise invalid_parameter_value;end if;
 if r.started<clock_timestamp()-interval '60 seconds' then err:='timeout';data:='{}';end if;
 update execution_runs set status=case when err is null then 'review' when err='timeout' then 'timeout' else 'failed' end,
  finished=clock_timestamp(),error_code=err,result=data->'result',tokens_in=(data->>'tokensIn')::int,tokens_out=(data->>'tokensOut')::int where id=ticket;
 -- No price, source, raw model output or personal information in the shared task.
 perform advance_objective(tenant,target,ver,case when err is null then 'submit' else 'fail' end,
 case when err is null then 'Bản nháp nội bộ · '||r.tool||' · xem lượt thực thi theo quyền' else 'Công cụ dừng · '||err end);
 return to_jsonb(coalesce(err,'review'));
end $$;
revoke all on function studio.execute_step(uuid,uuid,int,uuid,text,jsonb) from public;
grant execute on function studio.execute_step(uuid,uuid,int,uuid,text,jsonb) to studio_app;
