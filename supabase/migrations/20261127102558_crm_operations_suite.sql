-- CRM operations suite: tasks, communication, quotes, pipeline metadata, roles and audit.
-- Additive migration: preserves all existing customer and inquiry records.

alter table public.inquiries
  add column if not exists estimated_value numeric(14,2) check (estimated_value is null or estimated_value >= 0),
  add column if not exists currency char(3) not null default 'CZK',
  add column if not exists expected_close_date date,
  add column if not exists next_follow_up_at timestamptz,
  add column if not exists source text not null default 'web',
  add column if not exists tags text[] not null default '{}',
  add column if not exists lost_reason text;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin','manager','worker','user'));

create table if not exists public.crm_tasks (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 180),
  description text,
  due_at timestamptz,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (inquiry_id is not null or customer_id is not null)
);
create index if not exists crm_tasks_due_idx on public.crm_tasks(status,due_at);
create index if not exists crm_tasks_inquiry_idx on public.crm_tasks(inquiry_id);

create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  channel text not null default 'note' check (channel in ('note','call','email','meeting','sms','other')),
  direction text not null default 'internal' check (direction in ('internal','inbound','outbound')),
  subject text,
  body text not null check (char_length(trim(body)) between 1 and 10000),
  occurred_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (inquiry_id is not null or customer_id is not null)
);
create index if not exists communication_logs_inquiry_idx on public.communication_logs(inquiry_id,occurred_at desc);

create table if not exists public.crm_quotes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  quote_number text not null unique,
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'CZK',
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','expired')),
  valid_until date,
  notes text,
  sent_at timestamptz,
  decided_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists crm_quotes_inquiry_idx on public.crm_quotes(inquiry_id,created_at desc);

-- Role helpers must exist before policies reference them.
create or replace function private.has_crm_access()
returns boolean language sql stable security definer set search_path = ''
as $crm$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager','worker'));
$crm$;
create or replace function private.is_crm_manager()
returns boolean language sql stable security definer set search_path = ''
as $crm$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager'));
$crm$;

-- Private file storage for quotes and inquiry documents.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'crm-attachments','crm-attachments',false,10485760,
  array['application/pdf','image/jpeg','image/png','image/webp','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update set public=false,file_size_limit=10485760,
allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.crm_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  quote_id uuid references public.crm_quotes(id) on delete set null,
  file_name text not null check (char_length(file_name) between 1 and 255),
  storage_path text not null unique,
  mime_type text,
  file_size bigint not null check (file_size between 1 and 10485760),
  uploaded_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists crm_attachments_inquiry_idx on public.crm_attachments(inquiry_id,created_at desc);
alter table public.crm_attachments enable row level security;
drop policy if exists "CRM managers read attachments" on public.crm_attachments;
create policy "CRM managers read attachments" on public.crm_attachments for select to authenticated using (private.is_crm_manager());
drop policy if exists "CRM managers add attachments" on public.crm_attachments;
create policy "CRM managers add attachments" on public.crm_attachments for insert to authenticated with check (private.is_crm_manager() and uploaded_by=auth.uid());
drop policy if exists "CRM managers delete attachments" on public.crm_attachments;
create policy "CRM managers delete attachments" on public.crm_attachments for delete to authenticated using (private.is_crm_manager());

drop policy if exists "CRM managers read attachment objects" on storage.objects;
create policy "CRM managers read attachment objects" on storage.objects for select to authenticated using (bucket_id='crm-attachments' and private.is_crm_manager());
drop policy if exists "CRM managers upload attachment objects" on storage.objects;
create policy "CRM managers upload attachment objects" on storage.objects for insert to authenticated with check (bucket_id='crm-attachments' and private.is_crm_manager());
drop policy if exists "CRM managers update attachment objects" on storage.objects;
create policy "CRM managers update attachment objects" on storage.objects for update to authenticated using (bucket_id='crm-attachments' and private.is_crm_manager()) with check (bucket_id='crm-attachments' and private.is_crm_manager());
drop policy if exists "CRM managers delete attachment objects" on storage.objects;
create policy "CRM managers delete attachment objects" on storage.objects for delete to authenticated using (bucket_id='crm-attachments' and private.is_crm_manager());

create table if not exists public.crm_audit_logs (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id text,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  occurred_at timestamptz not null default now()
);
create index if not exists crm_audit_entity_idx on public.crm_audit_logs(entity_type,entity_id,occurred_at desc);
create index if not exists crm_audit_date_idx on public.crm_audit_logs(occurred_at desc);

create or replace function private.has_crm_access()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager','worker'));
$$;
create or replace function private.is_crm_manager()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager'));
$$;

alter table public.crm_tasks enable row level security;
alter table public.communication_logs enable row level security;
alter table public.crm_quotes enable row level security;
alter table public.crm_audit_logs enable row level security;

drop policy if exists "CRM staff read tasks" on public.crm_tasks;
create policy "CRM staff read tasks" on public.crm_tasks for select to authenticated
using (private.is_crm_manager() or (private.has_crm_access() and assigned_to=auth.uid()) or created_by=auth.uid());
drop policy if exists "CRM managers insert tasks" on public.crm_tasks;
create policy "CRM managers insert tasks" on public.crm_tasks for insert to authenticated
with check (private.is_crm_manager());
drop policy if exists "CRM workers update assigned tasks" on public.crm_tasks;
create policy "CRM workers update assigned tasks" on public.crm_tasks for update to authenticated
using (private.has_crm_access() and assigned_to=auth.uid())
with check (private.has_crm_access() and assigned_to=auth.uid());
drop policy if exists "CRM managers update tasks" on public.crm_tasks;
create policy "CRM managers update tasks" on public.crm_tasks for update to authenticated
using (private.is_crm_manager()) with check (private.is_crm_manager());
drop policy if exists "CRM managers delete tasks" on public.crm_tasks;
create policy "CRM managers delete tasks" on public.crm_tasks for delete to authenticated
using (private.is_crm_manager());

drop policy if exists "CRM staff read communication" on public.communication_logs;
create policy "CRM staff read communication" on public.communication_logs for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.crm_tasks t where t.inquiry_id=communication_logs.inquiry_id and t.assigned_to=auth.uid()
));
drop policy if exists "CRM staff add communication" on public.communication_logs;
create policy "CRM staff add communication" on public.communication_logs for insert to authenticated
with check (created_by=auth.uid() and (
  private.is_crm_manager() or exists (
    select 1 from public.crm_tasks t where t.inquiry_id=communication_logs.inquiry_id and t.assigned_to=auth.uid()
  )
));
drop policy if exists "CRM managers update communication" on public.communication_logs;
create policy "CRM managers update communication" on public.communication_logs for update to authenticated
using (private.is_crm_manager()) with check (private.is_crm_manager());
drop policy if exists "CRM managers delete communication" on public.communication_logs;
create policy "CRM managers delete communication" on public.communication_logs for delete to authenticated
using (private.is_crm_manager());

drop policy if exists "CRM staff read quotes" on public.crm_quotes;
create policy "CRM staff read quotes" on public.crm_quotes for select to authenticated
using (private.has_crm_access());
drop policy if exists "CRM managers insert quotes" on public.crm_quotes;
create policy "CRM managers insert quotes" on public.crm_quotes for insert to authenticated
with check (private.is_crm_manager() and created_by=auth.uid());
drop policy if exists "CRM managers update quotes" on public.crm_quotes;
create policy "CRM managers update quotes" on public.crm_quotes for update to authenticated
using (private.is_crm_manager()) with check (private.is_crm_manager());
drop policy if exists "CRM managers delete quotes" on public.crm_quotes;
create policy "CRM managers delete quotes" on public.crm_quotes for delete to authenticated
using (private.is_crm_manager());

drop policy if exists "CRM admins read audit logs" on public.crm_audit_logs;
create policy "CRM admins read audit logs" on public.crm_audit_logs for select to authenticated
using (private.is_crm_manager());

-- Managers can maintain inquiry/customer data. Workers retain read access only.
-- Staff visibility is scoped to the records they are assigned to.
drop policy if exists "CRM staff read inquiries" on public.inquiries;
create policy "CRM staff read inquiries" on public.inquiries for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.crm_tasks t where t.inquiry_id=inquiries.id and t.assigned_to=auth.uid()
));
drop policy if exists "CRM staff read customers" on public.customers;
create policy "CRM staff read customers" on public.customers for select to authenticated
using (private.is_crm_manager() or exists (
  select 1 from public.inquiries i join public.crm_tasks t on t.inquiry_id=i.id
  where i.customer_id=customers.id and t.assigned_to=auth.uid()
));
drop policy if exists "CRM staff read profiles" on public.profiles;
create policy "CRM staff read profiles" on public.profiles for select to authenticated
using (private.is_crm_manager() or id=auth.uid());

drop policy if exists "CRM managers insert inquiries" on public.inquiries;
create policy "CRM managers insert inquiries" on public.inquiries for insert to authenticated
with check (private.is_crm_manager());
drop policy if exists "CRM managers insert customers" on public.customers;
create policy "CRM managers insert customers" on public.customers for insert to authenticated
with check (private.is_crm_manager());
drop policy if exists "CRM managers update inquiries" on public.inquiries;
create policy "CRM managers update inquiries" on public.inquiries for update to authenticated
using (private.is_crm_manager()) with check (private.is_crm_manager());
drop policy if exists "CRM managers update customers" on public.customers;
create policy "CRM managers update customers" on public.customers for update to authenticated
using (private.is_crm_manager()) with check (private.is_crm_manager());

create or replace function public.set_crm_user_role(p_user_id uuid,p_role text)
returns void language plpgsql security definer set search_path = ''
as $$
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
$$;
revoke all on function public.set_crm_user_role(uuid,text) from public,anon;
grant execute on function public.set_crm_user_role(uuid,text) to authenticated;

create or replace function public.import_crm_inquiries(p_rows jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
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
$$;
revoke all on function public.import_crm_inquiries(jsonb) from public,anon;
grant execute on function public.import_crm_inquiries(jsonb) to authenticated;

create or replace function private.log_crm_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare old_row jsonb; new_row jsonb; entity_key text;
begin
  if tg_op <> 'INSERT' then old_row := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then new_row := to_jsonb(new); end if;
  entity_key := coalesce(new_row->>'id',old_row->>'id');
  insert into public.crm_audit_logs(entity_type,entity_id,action,actor_id,old_data,new_data)
  values(tg_table_name,entity_key,tg_op,auth.uid(),old_row,new_row);
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;
drop trigger if exists crm_audit_inquiries on public.inquiries;
create trigger crm_audit_inquiries after insert or update or delete on public.inquiries for each row execute function private.log_crm_change();
drop trigger if exists crm_audit_customers on public.customers;
create trigger crm_audit_customers after insert or update or delete on public.customers for each row execute function private.log_crm_change();
drop trigger if exists crm_audit_tasks on public.crm_tasks;
create trigger crm_audit_tasks after insert or update or delete on public.crm_tasks for each row execute function private.log_crm_change();
drop trigger if exists crm_audit_communication on public.communication_logs;
create trigger crm_audit_communication after insert or update or delete on public.communication_logs for each row execute function private.log_crm_change();
drop trigger if exists crm_audit_quotes on public.crm_quotes;
create trigger crm_audit_quotes after insert or update or delete on public.crm_quotes for each row execute function private.log_crm_change();
drop trigger if exists crm_audit_attachments on public.crm_attachments;
create trigger crm_audit_attachments after insert or update or delete on public.crm_attachments for each row execute function private.log_crm_change();

grant usage on schema public to authenticated;
grant select,insert,update,delete on public.crm_tasks,public.communication_logs,public.crm_quotes,public.crm_attachments to authenticated;
grant select on public.crm_audit_logs to authenticated;
grant usage,select on sequence public.crm_audit_logs_id_seq to authenticated;
