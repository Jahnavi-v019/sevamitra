-- ============================================================================
-- Seva Mitra — Initial PostgreSQL Schema, Triggers, RLS Policies & Storage
-- Compatible with Supabase Free Plan (₹0)
--
-- PRIVACY NOTICE:
-- Do NOT collect or store real Aadhaar numbers, PAN numbers, bank account
-- details, or sensitive government identity documents in this database or
-- storage buckets.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Shared updated_at trigger function
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Core Tables
-- ----------------------------------------------------------------------------

-- 2.1 Users (1-to-1 with auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text check (phone is null or phone ~ '^[0-9]{10}$'),
  role text not null default 'vendor' check (role in ('vendor', 'admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'kn')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- 2.2 Categories (bilingual EN + KN)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_en text not null check (char_length(trim(name_en)) >= 2),
  name_kn text not null check (char_length(trim(name_kn)) >= 1),
  description_en text not null default '',
  description_kn text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 2.3 Vendors (business profile, locality, contact & SevaMitra verification)
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  business_name text not null check (char_length(trim(business_name)) >= 2),
  owner_name text not null check (char_length(trim(owner_name)) >= 2),
  bio_en text not null default '',
  bio_kn text not null default '',
  locality text not null check (char_length(trim(locality)) >= 2),
  address text not null default '',
  city text not null default 'Bengaluru',
  phone text not null check (phone ~ '^[0-9]{10}$'),
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{10}$'),
  working_hours text not null default '',
  availability_status text not null default 'available' check (availability_status in ('available', 'busy', 'offline')),
  photo_path text,
  -- Non-sensitive stall/work verification photo path only (NEVER Aadhaar/govt IDs)
  verification_proof_path text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  admin_note text not null default '',
  verified_by uuid references public.users(id) on delete set null,
  verified_at timestamptz,
  qr_slug text not null unique check (qr_slug ~ '^[a-z0-9-]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vendors_public_search
  on public.vendors (verification_status, category_id, locality);

create index if not exists idx_vendors_qr_slug
  on public.vendors (qr_slug);

drop trigger if exists trg_vendors_updated_at on public.vendors;
create trigger trg_vendors_updated_at
  before update on public.vendors
  for each row execute function public.set_updated_at();

-- 2.4 Services (vendor service catalogue & transparent rate card)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  title_en text not null check (char_length(trim(title_en)) >= 2),
  title_kn text not null default '',
  description text not null default '',
  price_min numeric(10, 2) not null check (price_min >= 0),
  price_max numeric(10, 2) check (price_max is null or price_max >= price_min),
  price_unit text not null default 'starting_from' check (price_unit in ('fixed', 'starting_from', 'per_hour', 'per_visit')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_services_vendor_active
  on public.services (vendor_id, is_active, sort_order);

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- 2.5 Learning Resources (English & Kannada PDFs + explainer videos)
create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('pdf', 'video')),
  topic text not null check (topic in ('registration_guide', 'document_checklist', 'portal_usage', 'government_schemes')),
  language text not null check (language in ('en', 'kn', 'both')),
  title_en text not null check (char_length(trim(title_en)) >= 2),
  title_kn text not null check (char_length(trim(title_kn)) >= 1),
  description_en text not null default '',
  description_kn text not null default '',
  resource_url text not null check (char_length(trim(resource_url)) >= 5),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_learning_resources_active
  on public.learning_resources (is_active, resource_type, sort_order);

drop trigger if exists trg_learning_resources_updated_at on public.learning_resources;
create trigger trg_learning_resources_updated_at
  before update on public.learning_resources
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Public-Safe Vendor View (excludes private verification & admin columns)
-- ----------------------------------------------------------------------------
create or replace view public.public_vendors
with (security_invoker = true)
as
select
  v.id,
  v.category_id,
  v.business_name,
  v.owner_name,
  v.bio_en,
  v.bio_kn,
  v.locality,
  v.address,
  v.city,
  v.phone,
  v.whatsapp_number,
  v.working_hours,
  v.availability_status,
  v.photo_path,
  v.verification_status,
  v.qr_slug,
  v.created_at
from public.vendors v
where v.verification_status = 'approved';

-- ----------------------------------------------------------------------------
-- 4. Security Helper Functions & Privilege Guards
-- ----------------------------------------------------------------------------

-- Safe admin check (avoids RLS recursion on public.users)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role = 'admin'
      and u.is_active = true
  );
$$;

-- Automatically create a public.users record (and pending public.vendors profile
-- if onboarding metadata is present) on Supabase Auth signup.
-- Always enforces role = 'vendor' and verification_status = 'pending';
-- admin privileges can NEVER be assigned publicly.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_name text;
  safe_lang text;
  safe_phone text;
  raw_category_id text;
  parsed_category_id uuid;
  safe_business_name text;
  safe_locality text;
  safe_bio text;
  base_slug text;
  final_slug text;
begin
  safe_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Vendor User');
  if char_length(safe_name) < 2 then
    safe_name := 'Vendor User';
  end if;

  safe_lang := case
    when (new.raw_user_meta_data ->> 'preferred_language') = 'kn' then 'kn'
    else 'en'
  end;

  safe_phone := nullif(regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '[^0-9]', '', 'g'), '');
  if safe_phone is not null and safe_phone !~ '^[0-9]{10}$' then
    safe_phone := null;
  end if;

  insert into public.users (id, email, full_name, phone, role, preferred_language)
  values (new.id, coalesce(new.email, ''), safe_name, safe_phone, 'vendor', safe_lang)
  on conflict (id) do nothing;

  -- If vendor registration fields were included during signup, create pending vendor profile
  raw_category_id := nullif(trim(coalesce(new.raw_user_meta_data ->> 'category_id', '')), '');
  safe_locality := nullif(trim(coalesce(new.raw_user_meta_data ->> 'locality', '')), '');

  if raw_category_id is not null and safe_phone is not null and safe_locality is not null and char_length(safe_locality) >= 2 then
    begin
      parsed_category_id := raw_category_id::uuid;
    exception when others then
      parsed_category_id := null;
    end;

    if parsed_category_id is not null and exists (select 1 from public.categories c where c.id = parsed_category_id and c.is_active = true) then
      safe_business_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'business_name'), ''), safe_name);
      if char_length(safe_business_name) < 2 then
        safe_business_name := safe_name;
      end if;

      safe_bio := trim(coalesce(new.raw_user_meta_data ->> 'service_description', ''));

      base_slug := trim(both '-' from regexp_replace(lower(safe_business_name), '[^a-z0-9]+', '-', 'g'));
      if char_length(base_slug) < 2 then
        base_slug := 'vendor';
      end if;
      final_slug := left(base_slug, 36) || '-' || substr(replace(new.id::text, '-', ''), 1, 8);

      insert into public.vendors (
        user_id,
        category_id,
        business_name,
        owner_name,
        bio_en,
        bio_kn,
        locality,
        phone,
        verification_status,
        qr_slug
      )
      values (
        new.id,
        parsed_category_id,
        safe_business_name,
        safe_name,
        case when safe_lang = 'en' then safe_bio else '' end,
        case when safe_lang = 'kn' then safe_bio else '' end,
        safe_locality,
        safe_phone,
        'pending',
        final_slug
      )
      on conflict (user_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent changing user.role from client sessions; only SQL admin / service_role can promote.
create or replace function public.guard_user_privilege_changes()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and auth.uid() is not null then
    raise exception 'Role changes are not permitted from client requests.';
  end if;

  if new.is_active is distinct from old.is_active
     and not public.is_admin()
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and auth.uid() is not null then
    raise exception 'Only administrators can change account active status.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_user_privileges on public.users;
create trigger trg_guard_user_privileges
  before update on public.users
  for each row execute function public.guard_user_privilege_changes();

-- Prevent vendors from self-approving or editing verification fields
create or replace function public.guard_vendor_verification_changes()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Vendor ownership cannot be reassigned.';
  end if;

  if not public.is_admin()
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and auth.uid() is not null then
    if new.verification_status is distinct from old.verification_status
       or new.rejection_reason is distinct from old.rejection_reason
       or new.admin_note is distinct from old.admin_note
       or new.verified_by is distinct from old.verified_by
       or new.verified_at is distinct from old.verified_at then
      raise exception 'Only administrators can update vendor verification status.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_vendor_verification on public.vendors;
create trigger trg_guard_vendor_verification
  before update on public.vendors
  for each row execute function public.guard_vendor_verification_changes();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.vendors enable row level security;
alter table public.services enable row level security;
alter table public.learning_resources enable row level security;

-- 5.1 USERS RLS
drop policy if exists "Users can view own profile or admins view all" on public.users;
create policy "Users can view own profile or admins view all"
  on public.users for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own vendor profile only" on public.users;
create policy "Users can insert own vendor profile only"
  on public.users for insert
  with check (auth.uid() = id and role = 'vendor');

drop policy if exists "Users can update own profile or admins update" on public.users;
create policy "Users can update own profile or admins update"
  on public.users for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- 5.2 CATEGORIES RLS
drop policy if exists "Public can view active categories" on public.categories;
create policy "Public can view active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

drop policy if exists "Only admins can insert categories" on public.categories;
create policy "Only admins can insert categories"
  on public.categories for insert
  with check (public.is_admin());

drop policy if exists "Only admins can update categories" on public.categories;
create policy "Only admins can update categories"
  on public.categories for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete categories" on public.categories;
create policy "Only admins can delete categories"
  on public.categories for delete
  using (public.is_admin());

-- 5.3 VENDORS RLS
drop policy if exists "Public views approved vendors; owners and admins view theirs" on public.vendors;
create policy "Public views approved vendors; owners and admins view theirs"
  on public.vendors for select
  using (
    verification_status = 'approved'
    or auth.uid() = user_id
    or public.is_admin()
  );

drop policy if exists "Vendors can create own pending profile" on public.vendors;
create policy "Vendors can create own pending profile"
  on public.vendors for insert
  with check (
    auth.uid() = user_id
    and verification_status = 'pending'
    and verified_by is null
    and verified_at is null
  );

drop policy if exists "Vendors update own profile; admins update all" on public.vendors;
create policy "Vendors update own profile; admins update all"
  on public.vendors for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Vendors or admins can delete vendor profile" on public.vendors;
create policy "Vendors or admins can delete vendor profile"
  on public.vendors for delete
  using (auth.uid() = user_id or public.is_admin());

-- 5.4 SERVICES RLS
drop policy if exists "Public views active services of approved vendors" on public.services;
create policy "Public views active services of approved vendors"
  on public.services for select
  using (
    (
      is_active = true
      and exists (
        select 1 from public.vendors v
        where v.id = vendor_id and v.verification_status = 'approved'
      )
    )
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendors can insert own services" on public.services;
create policy "Vendors can insert own services"
  on public.services for insert
  with check (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
  );

drop policy if exists "Vendors can update own services" on public.services;
create policy "Vendors can update own services"
  on public.services for update
  using (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  )
  with check (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendors can delete own services" on public.services;
create policy "Vendors can delete own services"
  on public.services for delete
  using (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

-- 5.5 LEARNING RESOURCES RLS
drop policy if exists "Public views active learning resources" on public.learning_resources;
create policy "Public views active learning resources"
  on public.learning_resources for select
  using (is_active = true or public.is_admin());

drop policy if exists "Only admins manage learning resources" on public.learning_resources;
create policy "Only admins manage learning resources"
  on public.learning_resources for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Supabase Storage Buckets & Policies (within 1 GB Free quota)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('vendor-photos', 'vendor-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('learning-pdfs', 'learning-pdfs', true, 10485760, array['application/pdf']),
  ('vendor-verification', 'vendor-verification', false, 3145728, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- vendor-photos: public read, vendor writes inside their own {uid}/ folder
drop policy if exists "Public can view vendor photos" on storage.objects;
create policy "Public can view vendor photos"
  on storage.objects for select
  using (bucket_id = 'vendor-photos');

drop policy if exists "Vendors manage own vendor photos" on storage.objects;
create policy "Vendors manage own vendor photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'vendor-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Vendors update own vendor photos" on storage.objects;
create policy "Vendors update own vendor photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'vendor-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Vendors delete own vendor photos" on storage.objects;
create policy "Vendors delete own vendor photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'vendor-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- learning-pdfs: public read, admins manage
drop policy if exists "Public can view learning PDFs" on storage.objects;
create policy "Public can view learning PDFs"
  on storage.objects for select
  using (bucket_id = 'learning-pdfs');

drop policy if exists "Admins manage learning PDFs" on storage.objects;
create policy "Admins manage learning PDFs"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'learning-pdfs' and public.is_admin())
  with check (bucket_id = 'learning-pdfs' and public.is_admin());

-- vendor-verification (private): owner + admin read only; owner writes in {uid}/
drop policy if exists "Vendors and admins view verification files" on storage.objects;
create policy "Vendors and admins view verification files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'vendor-verification'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "Vendors upload own verification files" on storage.objects;
create policy "Vendors upload own verification files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'vendor-verification'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Vendors delete own verification files" on storage.objects;
create policy "Vendors delete own verification files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'vendor-verification'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
