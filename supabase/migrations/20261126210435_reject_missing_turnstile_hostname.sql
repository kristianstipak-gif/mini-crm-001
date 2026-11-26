-- Reject Turnstile verification responses that omit the hostname.
-- A NULL hostname must not make the SQL IF condition evaluate to NULL/false.
create or replace function public.submit_inquiry(
  p_full_name text,
  p_company text,
  p_email text,
  p_phone text,
  p_service_type text,
  p_description text,
  p_turnstile_token text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_customer_id uuid;
  v_inquiry_id uuid;
  v_turnstile_secret text;
  v_http extensions.http_response;
  v_verification jsonb;
  v_email_hash text;
  v_attempt_count integer;
  v_hostname text;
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
  if p_turnstile_token is null or char_length(p_turnstile_token) < 1 or char_length(p_turnstile_token) > 2048 then
    raise exception 'Ověření proti spamu chybí nebo vypršelo. Zkuste ověření znovu.';
  end if;

  select ds.decrypted_secret into v_turnstile_secret
  from vault.decrypted_secrets ds
  where ds.name = 'mini_crm_turnstile_secret'
  limit 1;

  if v_turnstile_secret is null then
    raise exception 'Ochrana formuláře není nakonfigurována.';
  end if;

  select * into v_http
  from extensions.http_post(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    pg_catalog.jsonb_build_object(
      'secret', v_turnstile_secret,
      'response', p_turnstile_token
    )::text,
    'application/json'
  );

  if v_http.status <> 200 or v_http.content is null then
    raise exception 'Ověření proti spamu se nepodařilo. Zkuste to znovu.';
  end if;

  v_verification := v_http.content::jsonb;
  v_hostname := v_verification ->> 'hostname';

  if coalesce(v_verification ->> 'success', 'false') <> 'true'
     or coalesce(v_hostname, '') not in ('mini-crm-001.vercel.app', 'mini-crm-001-kristianstipak-6469.vercel.app', 'mini-crm-001-git-main-kristianstipak-6469.vercel.app') then
    raise exception 'Ověření proti spamu nebylo úspěšné. Zkuste ověření znovu.';
  end if;

  v_email_hash := pg_catalog.encode(extensions.digest(pg_catalog.lower(pg_catalog.btrim(p_email)), 'sha256'), 'hex');

  insert into private.inquiry_rate_limits(email_hash, window_started_at, attempt_count, updated_at)
  values (v_email_hash, now(), 1, now())
  on conflict (email_hash) do update
  set window_started_at = case
        when private.inquiry_rate_limits.window_started_at < now() - interval '15 minutes' then now()
        else private.inquiry_rate_limits.window_started_at
      end,
      attempt_count = case
        when private.inquiry_rate_limits.window_started_at < now() - interval '15 minutes' then 1
        else private.inquiry_rate_limits.attempt_count + 1
      end,
      updated_at = now()
  returning attempt_count into v_attempt_count;

  if v_attempt_count > 3 then
    return null;
  end if;

  insert into public.customers(full_name, company, email, phone)
  values (trim(p_full_name), nullif(trim(p_company), ''), pg_catalog.lower(pg_catalog.btrim(p_email)), nullif(trim(p_phone), ''))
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
