-- Preserve all CRM deal metadata when importing a previously exported CSV.
create or replace function public.import_crm_inquiries(p_rows jsonb)
returns integer language plpgsql security invoker set search_path = ''
as $crm$
declare r jsonb; v_customer_id uuid; v_count integer := 0;
begin
  if not private.is_crm_manager() then raise exception 'Nemáte oprávnění importovat data.'; end if;
  if coalesce(jsonb_typeof(p_rows),'') <> 'array' then raise exception 'Import musí být seznam řádků.'; end if;
  if jsonb_array_length(p_rows)>500 then raise exception 'Import musí obsahovat nejvýše 500 řádků.'; end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    if length(trim(coalesce(r->>'full_name',''))) < 2 or length(trim(coalesce(r->>'email',''))) < 5
      or position('@' in (r->>'email')) < 2
      or length(trim(coalesce(r->>'service_type',''))) < 2
      or length(trim(coalesce(r->>'description',''))) < 10
      or length(trim(coalesce(r->>'full_name',''))) > 120
      or length(trim(coalesce(r->>'email',''))) > 254
      or length(trim(coalesce(r->>'service_type',''))) > 100
      or length(trim(coalesce(r->>'description',''))) > 5000
      or length(coalesce(r->>'company','')) > 160
      or length(coalesce(r->>'phone','')) > 40 then
      raise exception 'Import obsahuje neplatný řádek (jméno, e-mail, služba nebo popis).';
    end if;
    if coalesce(nullif(trim(r->>'status'),''),'new') not in ('new','contacted','offer_sent','accepted','completed','rejected') then
      raise exception 'Import obsahuje neplatný stav poptávky.';
    end if;
    if coalesce(nullif(trim(r->>'currency'),''),'CZK') not in ('CZK','EUR','USD','GBP') then
      raise exception 'Import obsahuje nepodporovanou měnu.';
    end if;
    insert into public.customers(full_name,company,email,phone)
    values(trim(r->>'full_name'),nullif(trim(r->>'company'),''),lower(trim(r->>'email')),nullif(trim(r->>'phone'),''))
    on conflict (lower(email)) do update set
      full_name=excluded.full_name,company=coalesce(excluded.company,customers.company),
      phone=coalesce(excluded.phone,customers.phone),updated_at=now()
    returning id into v_customer_id;
    insert into public.inquiries(
      customer_id,service_type,description,status,estimated_value,currency,expected_close_date,
      next_follow_up_at,source,tags,lost_reason
    )
    values(
      v_customer_id,trim(r->>'service_type'),trim(r->>'description'),
      coalesce(nullif(trim(r->>'status'),''),'new')::public.inquiry_status,
      nullif(trim(r->>'estimated_value'),'')::numeric,
      coalesce(nullif(trim(r->>'currency'),''),'CZK'),
      nullif(trim(r->>'expected_close_date'),'')::date,
      nullif(trim(r->>'next_follow_up_at'),'')::timestamptz,
      coalesce(nullif(trim(r->>'source'),''),'import'),
      case when nullif(trim(r->>'tags'),'') is null then '{}'::text[]
        else regexp_split_to_array(r->>'tags','\s*,\s*') end,
      nullif(trim(r->>'lost_reason'),'')
    );
    v_count := v_count+1;
  end loop;
  return v_count;
end;
$crm$;
