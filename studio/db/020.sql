-- One quota-bearing task, one linear plan. No model-supplied SQL, tools or edges.
alter table studio.tasks add column directed boolean not null default false;
create table studio.objectives(
 id uuid primary key, office_id uuid not null, creator uuid not null, request_key uuid not null,
 foreign key(id,office_id) references studio.tasks(id,office_id),
 foreign key(creator,office_id) references studio.office_memberships(account_id,office_id),
 unique(office_id,creator,request_key),
 request text not null check(length(request) between 1 and 2000),
 title text generated always as (left(request,90)) stored,
 department text not null check(department in ('business','web')),
 mode text, priority text check(priority in ('normal','high')), deadline date,
 success text check(length(success)<=500), limits text check(length(limits)<=500),
 budget numeric(15,0) check(budget>=0),
 version int not null default 0, plan_version int not null default 1,
 approved_by uuid references studio.accounts, approved_at timestamptz,
 state text not null default 'plan' check(state in ('plan','ready','running','review','failed','paused','done','cancelled')),
 prior text, position int not null default 0 check(position between 0 and 7),
 steps jsonb not null check(jsonb_array_length(steps)=8), journal jsonb not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index objective_open on studio.objectives(office_id,creator,department,md5(lower(request)))
 where state not in ('done','cancelled');
alter table studio.objectives enable row level security;
create policy objective_read on studio.objectives for select using(
 exists(select from studio.me() u where u.office_id=objectives.office_id and
 (u.role='workspace_owner' or (u.role='manager' and creator=u.id and budget is null))));
revoke all on studio.objectives from public,studio_app;
grant select on studio.objectives to studio_app;

-- Old task routes must never advance, assign or attach sales data to a directed task.
create function studio.protect_objective() returns trigger language plpgsql security definer
 set search_path=pg_catalog,studio,pg_temp as $$
begin
 if old.directed and (not new.directed or new.version<>old.version+1 or not exists(
  select from objectives where id=old.id and version=new.version)) then raise insufficient_privilege; end if;
 return new;
end $$;
revoke all on function studio.protect_objective() from public;
create trigger protect_objective before update on studio.tasks for each row execute function studio.protect_objective();

create function studio.create_objective(tenant uuid,nonce uuid,description text,room text,opts jsonb)
returns uuid language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare u record; target uuid; kinds text[]; people int[]; plan jsonb:='[]'; previous uuid; child uuid;
begin
 perform pin_session();
 perform from offices where id=tenant and enabled for update;
 perform from office_memberships m join accounts a on a.id=m.account_id
 where m.office_id=tenant and a.id=(select id from me()) for share of m,a;
 select * into u from me() where office_id=tenant and role in ('manager','workspace_owner');
 if not found or (opts->>'budget' is not null and u.role<>'workspace_owner') then raise insufficient_privilege; end if;
 if description is null or description !~ '[^[:space:]]' or room not in ('business','web')
  or jsonb_typeof(opts)<>'object' or (opts - array['mode','budget','priority','deadline','success','limits'])<>'{}'
  or opts->>'mode' not in ('Affiliate','Bán hàng') or (room='web' and opts->>'mode' is not null)
  or opts->>'budget' !~ '^[0-9]{1,15}$' then raise invalid_parameter_value; end if;
 select id into target from objectives where office_id=tenant and creator=u.id and request_key=nonce;
 if found then
  if not exists(select from objectives where id=target and request=btrim(description) and department=room) then
    raise exception 'stale';
  end if;
  return target;
 end if;
 if room='business' then
  kinds:='{market,source,analysis,strategy,content,calendar,sales,report}'; people:='{1,2,2,4,3,4,5,6}';
 else
  kinds:='{intake,spec,design,code,test,deploy,handoff,maintain}'; people:='{0,6,3,2,6,0,5,2}';
 end if;
 target:=task_action('create',null,null,'Kế hoạch Giám đốc');
 update tasks set directed=true where id=target;
 for i in 1..8 loop
  child:=gen_random_uuid();
  plan:=plan||jsonb_build_object('id',child,'kind',kinds[i],'staff',people[i],
   'depends',previous,'tool','internal','attempts',0,'state', 'waiting','version',0,
   'input',case when i=1 then jsonb_build_object('goal',target) end);
  previous:=child;
 end loop;
 insert into objectives(id,office_id,creator,request_key,request,department,mode,budget,priority,deadline,success,limits,steps,journal)
 values(target,tenant,u.id,nonce,btrim(description),room,opts->>'mode',(opts->>'budget')::numeric,opts->>'priority',
 (opts->>'deadline')::date,opts->>'success',opts->>'limits',plan,
 jsonb_build_array(jsonb_build_object('action','create','actor',u.id,'at',now(),'version',0,'provider','rules')));
 return target;
end $$;

create function studio.advance_objective(tenant uuid,target uuid,expected int,op text,note text)
returns void language plpgsql security definer set search_path=pg_catalog,studio,pg_temp as $$
declare u record; g objectives; s jsonb; idx int; attempt int; output jsonb; event_data jsonb; stamp timestamptz;
begin
 perform pin_session();
 perform from offices where id=tenant and enabled for update;
 perform from office_memberships m join accounts a on a.id=m.account_id
 where m.office_id=tenant and a.id=(select id from me()) for share of m,a;
 select * into u from me() where office_id=tenant and role in ('workspace_owner','manager');
 if not found then raise insufficient_privilege; end if;
 select * into g from objectives where id=target and office_id=tenant
  and (u.role='workspace_owner' or (creator=u.id and budget is null)) for update;
 if not found then raise insufficient_privilege; end if;
 if expected is distinct from g.version or g.state in ('cancelled','done') then raise exception 'stale'; end if;
 if op not in ('pause','cancel') and not exists(
  select from office_memberships m join accounts a on a.id=m.account_id
  where m.office_id=tenant and m.account_id=g.creator and a.enabled and m.status='active'
  and (m.role='workspace_owner' or (m.role='manager' and g.budget is null and
    (op='approve' or 'tools.use'=any(m.permissions)))) for share of a,m)
 then raise insufficient_privilege; end if;
 if op not in ('approve','pause','cancel') and not can('tools.use') then raise insufficient_privilege; end if;
 idx:=g.position; s:=g.steps->idx; attempt:=(s->>'attempts')::int;
 g.version:=g.version+1; stamp:=clock_timestamp();
 if op='cancel' then g.state:='cancelled';
 elsif op='pause' and g.state<>'paused' then g.prior:=g.state; g.state:='paused';
 elsif op='resume' and g.state='paused' then g.state:=g.prior; g.prior:=null;
 elsif op='approve' and g.state='plan' then
  g.approved_by:=u.id; g.approved_at:=stamp; g.state:='ready';
 elsif op='start' and g.state='ready' and attempt<3 and g.approved_by is not null then
  if idx>0 and (g.steps->(idx-1)->>'state' is distinct from 'done' or
   s->>'depends' is distinct from g.steps->(idx-1)->>'id' or
   s->'input' is distinct from g.steps->(idx-1)->'output') then raise invalid_parameter_value; end if;
  g.state:='running';
  s:=(s-'error'-'output'-'end')||jsonb_build_object('run',gen_random_uuid(),'runner',u.id,'start',stamp,'attempts',attempt+1,
   'usage',jsonb_build_object('provider','manual','model',null,'tokensIn',null,'tokensOut',null,
    'estimatedCost',null,'actualCost',null,'measurement','unrecorded'));
 elsif op in ('submit','fixture','fail') and g.state='running' and (s->>'runner')::uuid=u.id then
  if op<>'fixture' and (note is null or note !~ '[^[:space:]]' or length(note)>2000) then raise invalid_parameter_value; end if;
  s:=s||jsonb_build_object('end',stamp,'elapsedMs',floor(1000*extract(epoch from stamp-(s->>'start')::timestamptz)));
  if op='fixture' then s:=jsonb_set(s,'{usage,provider}','"fixture"'); end if;
  if op='fail' then g.state:='failed'; s:=s||jsonb_build_object('error',note);
  else
   g.state:='review';
   output:=jsonb_build_object('source',s->'id','office',tenant,'kind',s->'kind','version',g.version,
    'provider',case when op='fixture' then 'fixture' else 'manual' end,
    'sample',op='fixture' or coalesce((s->'input'->>'sample')::boolean,false),
    'at',stamp,'verified',false,'text',case when op='fixture' then concat('Mẫu thử · ',case s->>'kind'
      when 'market' then 'Giả định nhu cầu sắp xếp bàn làm việc'
      when 'source' then 'Nguồn giả định A cung cấp giá đỡ'
      when 'analysis' then 'Đề xuất giá đỡ mẫu A, chưa có số liệu thị trường'
      when 'strategy' then 'Giới thiệu cách sắp xếp góc làm việc'
      when 'content' then 'Bản nháp giới thiệu giá đỡ mẫu A'
      when 'calendar' then 'Lịch dự kiến ngày đầu tiên, chưa đăng'
      when 'sales' then 'Kịch bản tư vấn giá đỡ, chưa gửi'
      when 'report' then 'Chưa có giao dịch xác minh'
      when 'intake' then 'Doanh nghiệp mẫu cần trang giới thiệu dịch vụ'
      when 'spec' then 'Trang dịch vụ và thông tin liên hệ'
      when 'design' then 'Bố cục tiêu đề, dịch vụ, liên hệ'
      when 'code' then 'Dự kiến dựng trang tĩnh'
      when 'test' then 'Kiểm tra liên kết và hiển thị di động'
      when 'deploy' then 'Đề xuất môi trường thử, chưa triển khai'
      when 'handoff' then 'Danh sách bàn giao mã và hướng dẫn'
      when 'maintain' then 'Đề xuất rà soát nội dung định kỳ' end) else note end);
   s:=s||jsonb_build_object('output',output);
  end if;
 elsif op='accept' and g.state='review' and s->'output'->>'text' is not null then
  output:=s->'output'||jsonb_build_object('approvedBy',u.id,'approvedAt',stamp,'approvedVersion',s->'output'->'version');
  s:=s||jsonb_build_object('output',output);
  if idx=7 then g.state:='done';
  else
   g.position:=idx+1; g.state:='ready';
   g.steps:=jsonb_set(g.steps,array[g.position::text],g.steps->g.position||jsonb_build_object('input',output,'state','ready','version',g.version));
  end if;
 elsif op='reject' and g.state='review' then
  g.state:='failed'; s:=s||jsonb_build_object('error','Kết quả bị từ chối');
 elsif op='retry' and g.state='failed' and attempt<3 then g.state:='ready';
 else raise invalid_parameter_value; end if;
 s:=s||jsonb_build_object('state',case when op='accept' then 'done' else g.state end,'version',g.version);
 event_data:=jsonb_build_object('at',stamp,'actor',u.id,'version',g.version,'plan',g.plan_version,'action',op,'step',s);
 update objectives set steps=jsonb_set(g.steps,array[idx::text],s),position=g.position,version=g.version,
  approved_by=g.approved_by,approved_at=g.approved_at,state=g.state,prior=g.prior,updated_at=stamp,
  journal=g.journal||event_data where id=target;
 update tasks set version=g.version,paused=g.state='paused',stage=case when g.state in ('done','cancelled') then 4 else 0 end
  where id=target and office_id=tenant and version=expected;
 if not found then raise exception 'stale'; end if;
 insert into audit(actor,office_id,event) values(u.id,tenant,concat('Điều phối ',target,' · ',op,' v',g.version));
end $$;
revoke all on function studio.create_objective(uuid,uuid,text,text,jsonb),studio.advance_objective(uuid,uuid,int,text,text) from public;
grant execute on function studio.create_objective(uuid,uuid,text,text,jsonb),studio.advance_objective(uuid,uuid,int,text,text) to studio_app;
