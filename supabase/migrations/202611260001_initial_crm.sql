create extension if not exists pgcrypto;

create type public.inquiry_status as enum ('new','contacted','offer_sent','accepted','completed','rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now()
);
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  company text,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index customers_email_lower_idx on public.customers (lower(email));
create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  service_type text not null check (char_length(trim(service_type)) between 2 and 100),
  description text not null check (char_length(trim(description)) between 10 and 5000),
  status public.inquiry_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index inquiries_status_created_idx on public.inquiries(status, created_at desc);
create index inquiries_customer_id_idx on public.inquiries(customer_id);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id,email,role)
  values(new.id,lower(new.email),case when lower(new.email)='kristianstipak@gmail.com' then 'admin' else 'user' end)
  on conflict(id) do update set email=excluded.email;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.submit_inquiry(
  p_full_name text,p_company text,p_email text,p_phone text,p_service_type text,p_description text
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_customer_id uuid; v_inquiry_id uuid;
begin
  if p_full_name is null or char_length(trim(p_full_name))<2 or char_length(trim(p_full_name))>120 then raise exception 'Zadejte platné jméno a příjmení.'; end if;
  if p_email is null or char_length(trim(p_email))>254 or trim(p_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Zadejte platnou e-mailovou adresu.'; end if;
  if p_service_type is null or char_length(trim(p_service_type))<2 or char_length(trim(p_service_type))>100 then raise exception 'Vyberte požadovanou službu.'; end if;
  if p_description is null or char_length(trim(p_description))<10 or char_length(trim(p_description))>5000 then raise exception 'Popis musí obsahovat 10 až 5000 znaků.'; end if;
  if p_company is not null and char_length(p_company)>160 then raise exception 'Název společnosti je příliš dlouhý.'; end if;
  if p_phone is not null and char_length(p_phone)>40 then raise exception 'Telefon je příliš dlouhý.'; end if;
  insert into public.customers(full_name,company,email,phone)
  values(trim(p_full_name),nullif(trim(p_company),''),lower(trim(p_email)),nullif(trim(p_phone),''))
  on conflict (lower(email)) do update set full_name=excluded.full_name,company=excluded.company,phone=excluded.phone,updated_at=now()
  returning id into v_customer_id;
  insert into public.inquiries(customer_id,service_type,description) values(v_customer_id,trim(p_service_type),trim(p_description)) returning id into v_inquiry_id;
  return v_inquiry_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.inquiries enable row level security;
create policy "Admins can read profiles" on public.profiles for select to authenticated using (public.is_admin());
create policy "Admins can read customers" on public.customers for select to authenticated using (public.is_admin());
create policy "Admins can update customers" on public.customers for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete customers" on public.customers for delete to authenticated using (public.is_admin());
create policy "Admins can read inquiries" on public.inquiries for select to authenticated using (public.is_admin());
create policy "Admins can update inquiries" on public.inquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete inquiries" on public.inquiries for delete to authenticated using (public.is_admin());
revoke all on function public.submit_inquiry(text,text,text,text,text,text) from public;
grant execute on function public.submit_inquiry(text,text,text,text,text,text) to anon,authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
