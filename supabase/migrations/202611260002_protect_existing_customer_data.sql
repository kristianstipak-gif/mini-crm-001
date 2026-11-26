-- Harden public inquiry submission:
-- - anonymous clients may submit inquiries only through this RPC
-- - existing customer contact details are not overwritten by a public submission

create or replace function public.submit_inquiry(
  p_full_name text,
  p_company text,
  p_email text,
  p_phone text,
  p_service_type text,
  p_description text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_customer_id uuid;
  v_inquiry_id uuid;
begin
  if p_full_name is null or char_length(trim(p_full_name)) < 2 or char_length(trim(p_full_name)) > 120 then
    raise exception 'Zadejte platné jméno a příjmení.';
  end if;
  if p_email is null or char_length(trim(p_email)) > 254 or trim(p_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Zadejte platnou e-mailovou adresu.';
  end if;
  if p_service_type is null or char_length(trim(p_service_type)) < 2 or char_length(trim(p_service_type)) > 100 then
    raise exception 'Vyberte požadovanou službu.';
  end if;
  if p_description is null or char_length(trim(p_description)) < 10 or char_length(trim(p_description)) > 5000 then
    raise exception 'Popis musí obsahovat 10 až 5000 znaků.';
  end if;
  if p_company is not null and char_length(p_company) > 160 then
    raise exception 'Název společnosti je příliš dlouhý.';
  end if;
  if p_phone is not null and char_length(p_phone) > 40 then
    raise exception 'Telefon je příliš dlouhý.';
  end if;

  insert into public.customers(full_name, company, email, phone)
  values (trim(p_full_name), nullif(trim(p_company), ''), lower(trim(p_email)), nullif(trim(p_phone), ''))
  on conflict (lower(email)) do nothing
  returning id into v_customer_id;

  if v_customer_id is null then
    select id into v_customer_id
    from public.customers
    where lower(email) = lower(trim(p_email));
  end if;

  insert into public.inquiries(customer_id, service_type, description)
  values (v_customer_id, trim(p_service_type), trim(p_description))
  returning id into v_inquiry_id;

  return v_inquiry_id;
end;
$function$;

revoke all on function public.submit_inquiry(text, text, text, text, text, text) from public, authenticated;
grant execute on function public.submit_inquiry(text, text, text, text, text, text) to anon;
