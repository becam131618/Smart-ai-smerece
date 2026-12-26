-- Append to the task's existing history, including checks that could not confirm stock.
create function studio.record_tiki_check(target uuid, expected int, sku text, stock text, detail text)
returns void language plpgsql security definer set search_path=pg_catalog,studio as $$
declare tenant uuid; uid uuid; product jsonb;
begin
 select office_id,id into tenant,uid from me() where role='manager';
 if tenant is null then raise insufficient_privilege; end if;
 if stock is null or stock not in ('available','sold','unknown')
    or sku is null or sku !~ '^TK-[0-9]{1,19}(-[0-9]{1,19})?$'
    or detail is null or length(detail) not between 1 and 500 then
   raise invalid_parameter_value;
 end if;
 select item into product from tasks t, lateral jsonb_array_elements(t.discovery->'items') item
 where t.id=target and t.office_id=tenant and t.version=expected and t.stage=0
   and not t.paused and t.discovery->>'market'='Tiki' and item->>'code'=sku
 for update of t;
 if not found then raise no_data_found; end if;
 update tasks set version=version+1, history=history||jsonb_build_array(jsonb_build_object(
   'at',clock_timestamp(),'action','tiki','code',sku,'stock',stock,
   'price',product->>'price','detail',detail,
   'note',sku||' · Giá đã lưu '||(product->>'price')||' ₫ · '||detail))
 where id=target and office_id=tenant and version=expected;
 if not found then raise no_data_found; end if;
 insert into audit(actor,office_id,event) values(uid,tenant,'Kiểm tra Tiki');
end $$;
revoke all on function studio.record_tiki_check(uuid,int,text,text,text) from public;
grant execute on function studio.record_tiki_check(uuid,int,text,text,text) to studio_app;

-- Guard both nomination and direct approval of an existing source draft.
create function studio.guard_tiki_stock() returns trigger
language plpgsql set search_path=pg_catalog,studio as $$
declare source jsonb:=old.dossier->'source'; sku text:=source->>'code';
        link text:=source->>'link'; pid text; spid text; last_stock text;
begin
 if link ~* '^https://(www\.)?tiki\.vn(:443)?/' then
   pid:=substring(split_part(split_part(link,'?',1),'#',1) from '-p([0-9]+)\.html$');
   spid:=substring(split_part(link,'#',1) from '[?&]spid=([0-9]+)(&|$)');
   if pid is not null then sku:='TK-'||pid||coalesce('-'||spid,''); end if;
 end if;
 if sku like 'TK-%' then
   select h->>'stock' into last_stock
   from jsonb_array_elements(old.history) with ordinality as entries(h,n)
   where h->>'action'='tiki' and h->>'code'=sku and h->>'stock' in ('sold','available')
   order by n desc limit 1;
   if last_stock='sold' then raise exception 'soldOut'; end if;
 end if;
 return new;
end $$;
revoke all on function studio.guard_tiki_stock() from public;
create trigger guard_tiki_stock before update of stage on studio.tasks
for each row when (old.stage=0 and new.stage=1) execute function studio.guard_tiki_stock();
