create or replace function studio.public_fields(doc jsonb, depth int default 0)
returns jsonb language plpgsql immutable strict set search_path=pg_catalog,studio,pg_temp as $$
begin
 if depth>=24 then return 'null'::jsonb; end if;
 case jsonb_typeof(doc)
 when 'object' then
   return coalesce((select jsonb_object_agg(k,public_fields(v,depth+1))
    from jsonb_each(doc) x(k,v) where k=any(string_to_array(
      'at action note actor room due urgent code stock price detail source analysis demand quality fit risk audience strengths weaknesses approach ' ||
      'name link image supplier market keyword ceiling items sold rating customers sales contacts alias need status channel next outcome question answer objection reply ' ||
      'campaign start end goal date draft headline body script cta number author reviewer reviewed publication day time updated',
      ' '))), '{}');
 when 'array' then
   return coalesce((select jsonb_agg(public_fields(v,depth+1) order by n)
    from jsonb_array_elements(doc) with ordinality x(v,n)), '[]');
 else return doc;
 end case;
end $$;
-- Nonfinancial sheets are flat strings (rooms.ts and hunt.ts).
-- Do not forward new, unreviewed keys or nested objects to summary-only callers.
create function studio.shared_sheets(doc jsonb) returns jsonb
language sql immutable strict set search_path=pg_catalog,studio,pg_temp as $$
 with fields(room,allowed) as (values
 ('market','segment signal reference date'),
 ('source','name link image price supplier code'),
 ('analysis','demand quality fit risk audience strengths weaknesses approach'),
 ('strategy','audience promise goal approach channel'),
 ('campaign','name channel start end goal'),
 ('content','headline body cta'),
 ('calendar','day time channel'),
 ('website','title copy button'),
 ('customers','alias need status channel next'),
 ('sales','question answer objection reply'))
 select coalesce(jsonb_object_agg(room,sheet),'{}') from (
   select room,jsonb_object_agg(k,doc->room->k) sheet
   from fields cross join lateral unnest(string_to_array(allowed,' ')) x(k)
   where jsonb_typeof(doc->room->k)='string' group by room
 ) sheets
$$;
revoke all on function studio.shared_sheets(jsonb) from public,studio_app;
create or replace function studio.visible_tasks() returns setof studio.tasks language plpgsql stable security definer set search_path=pg_catalog,studio,pg_temp as $$
declare r tasks; u record; detail boolean:=can('finance.read');
begin
 select * into u from me();
 for r in select * from tasks where office_id=u.office_id and (u.role<>'member' or assignee=u.id) loop
  if not detail then
   r.dossier:=shared_sheets(r.dossier);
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
