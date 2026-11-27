-- Tighten CRM RLS query plans and move authenticated RPCs to invoker security.
-- Keeps the public Turnstile-verified submit_inquiry SECURITY DEFINER RPC unchanged.

-- Remove duplicate legacy admin policies; the staff policies already include admins.
drop policy if exists "Admins can read customers" on public.customers;
drop policy if exists "Admins can update customers" on public.customers;
drop policy if exists "Admins can read inquiries" on public.inquiries;
drop policy if exists "Admins can update inquiries" on public.inquiries;
drop policy if exists "Admins can read profiles" on public.profiles;

-- Replace duplicate task UPDATE policies with one role-aware policy.
drop policy if exists "CRM managers update tasks" on public.crm_tasks;
drop policy if exists "CRM workers update assigned tasks" on public.crm_tasks;
create policy "CRM staff update tasks" on public.crm_tasks for update to authenticated
using (private.is_crm_manager() or (private.has_crm_access() and assigned_to=(select auth.uid())))
with check (private.is_crm_manager() or (private.has_crm_access() and assigned_to=(select auth.uid())));

-- Cache auth.uid() once per statement in policies to avoid per-row re-evaluation.
drop policy if exists "CRM staff read tasks" on public.crm_tasks;
create policy "CRM staff read tasks" on public.crm_tasks for select to authenticated
using (private.is_crm_manager() or (private.has_crm_access() and assigned_to=(select auth.uid())) or created_by=(select auth.uid()));

drop policy if exists "CRM staff read inquiries" on public.inquiries;
create policy "CRM staff read inquiries" on public.inquiries for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.crm_tasks t where t.inquiry_id=inquiries.id and t.assigned_to=(select auth.uid())
));
drop policy if exists "CRM staff read customers" on public.customers;
create policy "CRM staff read customers" on public.customers for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.inquiries i join public.crm_tasks t on t.inquiry_id=i.id
  where i.customer_id=customers.id and t.assigned_to=(select auth.uid())
));
drop policy if exists "CRM staff read profiles" on public.profiles;
create policy "CRM staff read profiles" on public.profiles for select to authenticated
using (private.is_crm_manager() or id=(select auth.uid()));

drop policy if exists "CRM staff read communication" on public.communication_logs;
create policy "CRM staff read communication" on public.communication_logs for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.crm_tasks t where t.inquiry_id=communication_logs.inquiry_id and t.assigned_to=(select auth.uid())
));
drop policy if exists "CRM staff add communication" on public.communication_logs;
create policy "CRM staff add communication" on public.communication_logs for insert to authenticated
with check (created_by=(select auth.uid()) and (
  private.is_crm_manager() or exists (
    select 1 from public.crm_tasks t where t.inquiry_id=communication_logs.inquiry_id and t.assigned_to=(select auth.uid())
  )
));

drop policy if exists "CRM managers insert quotes" on public.crm_quotes;
create policy "CRM managers insert quotes" on public.crm_quotes for insert to authenticated
with check (private.is_crm_manager() and created_by=(select auth.uid()));
drop policy if exists "CRM managers add attachments" on public.crm_attachments;
create policy "CRM managers add attachments" on public.crm_attachments for insert to authenticated
with check (private.is_crm_manager() and uploaded_by=(select auth.uid()));

-- Authenticated RPCs now run with caller privileges; RLS enforces their permissions.
create or replace function public.set_crm_user_role(p_user_id uuid,p_role text)
returns void language plpgsql security invoker set search_path = ''
as $crm$
begin
  if not private.is_admin() then raise exception 'Pouze administrátor může měnit role.'; end if;
  if p_role not in ('admin','manager','worker','user') then raise exception 'Neplatná role.'; end if;
  if exists(select 1 from public.profiles where id=p_user_id and role='admin')
     and p_role<>'admin'
     and (select count(*) from public.profiles where role='admin')<=1 then
    raise exception 'Nelze odebrat poslednímu administrátorovi administrátorskou roli.';
  end if;
  update public.profiles set role=p_role where id=p_user_id;
  if not found then raise exception 'Uživatel nebyl nalezen.'; end if;
end;
$crm$;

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
    insert into public.customers(full_name,company,email,phone)
    values(trim(r->>'full_name'),nullif(trim(r->>'company'),''),lower(trim(r->>'email')),nullif(trim(r->>'phone'),''))
    on conflict (lower(email)) do update set
      full_name=excluded.full_name,company=coalesce(excluded.company,customers.company),
      phone=coalesce(excluded.phone,customers.phone),updated_at=now()
    returning id into v_customer_id;
    insert into public.inquiries(customer_id,service_type,description,source)
    values(v_customer_id,trim(r->>'service_type'),trim(r->>'description'),coalesce(nullif(trim(r->>'source'),''),'import'));
    v_count := v_count+1;
  end loop;
  return v_count;
end;
$crm$;

-- Invoker RPCs need explicit grants; RLS remains the authorization boundary.
grant insert on public.customers,public.inquiries to authenticated;
grant update on public.profiles to authenticated;

drop policy if exists "CRM admins update profiles" on public.profiles;
create policy "CRM admins update profiles" on public.profiles for update to authenticated
using (private.is_admin()) with check (private.is_admin());

-- Cover every foreign key to keep joins, cascades and lookups efficient.
create index if not exists communication_logs_created_by_idx on public.communication_logs(created_by);
create index if not exists communication_logs_customer_id_idx on public.communication_logs(customer_id);
create index if not exists crm_attachments_quote_id_idx on public.crm_attachments(quote_id);
create index if not exists crm_attachments_uploaded_by_idx on public.crm_attachments(uploaded_by);
create index if not exists crm_quotes_created_by_idx on public.crm_quotes(created_by);
create index if not exists crm_tasks_assigned_to_idx on public.crm_tasks(assigned_to);
create index if not exists crm_tasks_created_by_idx on public.crm_tasks(created_by);
create index if not exists crm_tasks_customer_id_idx on public.crm_tasks(customer_id);
