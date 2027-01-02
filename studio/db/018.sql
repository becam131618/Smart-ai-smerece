-- Only platform operations appear in the platform audit view.
alter policy read_audit on studio.audit using ((select role from studio.me())='owner'
 and (event ~ '^(Mở quyền|Khóa quyền) · Hạn mức ([0-9]+|chưa đặt)$'
 or event ~ '^Xác nhận chủ văn phòng · [0-9a-f-]{36}$'
 or event ~ '^Trạng thái tài khoản [0-9a-f-]{36} · (t|f|true|false)$'));

create function studio.public_fields(doc jsonb, depth int default 0)
returns jsonb language plpgsql immutable strict set search_path=pg_catalog,studio,pg_temp as $$
begin
 if depth>=24 then return 'null'::jsonb; end if;
 case jsonb_typeof(doc)
 when 'object' then
   return coalesce((select jsonb_object_agg(k,public_fields(v,depth+1))
    from jsonb_each(doc) x(k,v) where lower(k) not in
    ('finance','ads','quotes','metrics','plans','ledger','financial','revenue','profit','debt')), '{}');
 when 'array' then
   return coalesce((select jsonb_agg(public_fields(v,depth+1) order by n)
    from jsonb_array_elements(doc) with ordinality x(v,n)), '[]');
 else return doc;
 end case;
end $$;
revoke all on function studio.public_fields(jsonb,int) from public,studio_app;
create or replace function studio.visible_tasks() returns setof studio.tasks language plpgsql stable security definer set search_path=pg_catalog,studio,pg_temp as $$
declare r tasks; u record; detail boolean:=can('finance.read');
begin
 select * into u from me();
 for r in select * from tasks where office_id=u.office_id and (u.role<>'member' or assignee=u.id) loop
  if not detail then
   r.dossier:=public_fields(r.dossier);
   r.quotes:='[]';
   r.other_leads:=public_fields(r.other_leads);
   r.library:=public_fields(r.library);
   r.history:=public_fields(r.history);
   r.discovery:=public_fields(r.discovery);
   r.contacts:=public_fields(r.contacts);
   r.plans:='{}';
  end if;
  return next r;
 end loop;
end $$;
