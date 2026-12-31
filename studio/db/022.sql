-- Keep the 021 locking, creator, quota, membership and version checks in one place.
do $migration$
declare body text:=pg_get_functiondef('studio.planning(uuid,uuid,int,uuid,text,jsonb)'::regprocedure);
begin
 if strpos(body,'if op=''begin'' then')=0 or strpos(body,'if op=''fail''')=0
    or strpos(body,'if op=''save'' then')=0 then raise exception 'unexpected 021'; end if;
 body:=replace(body,'if op=''begin'' then',$edit$
 if op='clarify' then
  if jsonb_typeof(data->'request') is distinct from 'string' or
     length(btrim(data->>'request')) not between 1 and 800 or btrim(data->>'request')=g.request then
    raise invalid_parameter_value;
  end if;
  update objectives set request=btrim(data->>'request'),version=ver+1,updated_at=clock_timestamp(),
    journal=journal||jsonb_build_object('at',now(),'action','clarify','actor',u.id,'version',ver+1,'previousRequest',g.request)
    where id=target;
  update tasks set version=ver+1 where id=target and version=ver;
  if not found then raise exception 'stale'; end if;
  update planning_runs set status='cancelled',error_code='cancelled' where goal=target and status='proposed';
  insert into audit(actor,office_id,event) values(u.id,tenant,concat('Làm rõ mục tiêu ',target,' v',ver+1));
  return;
 end if;
 if op='begin' then$edit$);
 body:=replace(body,'''cancelled'',''unsupported''','''cancelled'',''unsupported'',''incomplete''');
 body:=replace(body,'set status=''failed'',error_code=', $usage$set status='failed',
 usage=case when data#>>'{usage,model}'=r.model and octet_length(data::text)<2048
  and (data#>>'{usage,tokensIn}' is null or data#>>'{usage,tokensIn}' ~ '^[0-9]{1,9}$')
  and (data#>>'{usage,tokensOut}' is null or data#>>'{usage,tokensOut}' ~ '^[0-9]{1,9}$')
 then jsonb_build_object('model',r.model,'tokensIn',data#>'{usage,tokensIn}','tokensOut',data#>'{usage,tokensOut}') end,
 error_code=$usage$);
 body:=replace(body,'if op=''save'' then',$guard$
 if g.department='web' and exists(select from jsonb_array_elements(plan) p where p->>'kind' in ('handoff','intake','deploy'))
   and not (plan @> '[{"kind":"code"},{"kind":"test"}]') then raise invalid_parameter_value; end if;
 if op='save' then$guard$);
 execute body;

 body:=pg_get_functiondef('studio.advance_objective(uuid,uuid,int,text,text)'::regprocedure);
 if strpos(body,'output:=jsonb_build_object(''source''')=0 then raise exception 'unexpected output'; end if;
 body:=replace(body,'output:=jsonb_build_object(''source''',$contract$output:=jsonb_build_object(
    'schema',1,'goal',target,'staff',s->'staff','restriction','draft',
    'missing',jsonb_build_array('Kiểm chứng độc lập'),'source'$contract$);
 execute body;
end $migration$;
