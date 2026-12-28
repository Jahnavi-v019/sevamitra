-- ============================================================================
-- Seva Mitra — Master Upgrade Migration (Safe, Additive & Idempotent)
-- ============================================================================
-- BEFORE RUNNING THIS MIGRATION:
-- 1. In Supabase Dashboard -> Database -> Backups, create/verify a backup, OR
--    export copies of existing tables via SQL Editor / pg_dump:
--      select * from public.users;
--      select * from public.categories;
--      select * from public.vendors;
--      select * from public.services;
-- 2. This migration NEVER drops tables or deletes existing user/vendor data.
--    All new columns use IF NOT EXISTS and preserve existing foreign keys.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend public.categories for dynamic subcategories, icons, and search
-- ----------------------------------------------------------------------------
alter table public.categories
  add column if not exists icon_name text not null default 'wrench',
  add column if not exists subcategories jsonb not null default '[]'::jsonb,
  add column if not exists search_keywords text[] not null default '{}';

-- ----------------------------------------------------------------------------
-- 2. Extend public.vendors for My Shop, multi-photos, Maps location,
--    expanded availability, and safe administrative soft-delete
-- ----------------------------------------------------------------------------
alter table public.vendors
  add column if not exists shop_photos text[] not null default '{}',
  add column if not exists google_maps_url text not null default '',
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.users(id) on delete set null;

-- Expand availability_status check constraint cleanly (keep legacy values valid)
alter table public.vendors
  drop constraint if exists vendors_availability_status_check;

alter table public.vendors
  add constraint vendors_availability_status_check
  check (
    availability_status in (
      'available',
      'busy',
      'offline',
      'unavailable',
      'home_visits',
      'shop_only'
    )
  );

create index if not exists idx_vendors_active_approved
  on public.vendors (verification_status, is_deleted, category_id, locality);

-- ----------------------------------------------------------------------------
-- 3. Multi-category mapping for vendors (one vendor can offer many categories)
-- ----------------------------------------------------------------------------
create table if not exists public.vendor_categories (
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (vendor_id, category_id)
);

-- Backfill existing vendors' primary category_id into vendor_categories
insert into public.vendor_categories (vendor_id, category_id)
select v.id, v.category_id
from public.vendors v
where v.category_id is not null
on conflict (vendor_id, category_id) do nothing;

alter table public.vendor_categories enable row level security;

drop policy if exists "Public views categories of approved active vendors" on public.vendor_categories;
create policy "Public views categories of approved active vendors"
  on public.vendor_categories for select
  using (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id
        and v.verification_status = 'approved'
        and v.is_deleted = false
    )
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendors manage own vendor_categories" on public.vendor_categories;
create policy "Vendors manage own vendor_categories"
  on public.vendor_categories for all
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

-- ----------------------------------------------------------------------------
-- 4. Extend public.services with service photo, category & home-visit flag
-- ----------------------------------------------------------------------------
alter table public.services
  add column if not exists category_id uuid references public.categories(id) on delete set null,
  add column if not exists photo_path text,
  add column if not exists home_visit_available boolean not null default false;

-- ----------------------------------------------------------------------------
-- 5. Create public.products (Physical Product Catalog per vendor)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title_en text not null check (char_length(trim(title_en)) >= 2),
  title_kn text not null default '',
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  photo_path text,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_vendor_active
  on public.products (vendor_id, is_available, sort_order);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

drop policy if exists "Public views available products of approved vendors" on public.products;
create policy "Public views available products of approved vendors"
  on public.products for select
  using (
    (
      is_available = true
      and exists (
        select 1 from public.vendors v
        where v.id = vendor_id
          and v.verification_status = 'approved'
          and v.is_deleted = false
      )
    )
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Vendors insert own products" on public.products;
create policy "Vendors insert own products"
  on public.products for insert
  with check (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
  );

drop policy if exists "Vendors update own products" on public.products;
create policy "Vendors update own products"
  on public.products for update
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

drop policy if exists "Vendors delete own products" on public.products;
create policy "Vendors delete own products"
  on public.products for delete
  using (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.user_id = auth.uid()
    )
    or public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 6. Admin Audit Log (preserves administrative record on vendor delete/actions)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_vendor_audit (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid,
  user_id uuid,
  action text not null check (action in ('approved', 'rejected', 'deleted')),
  business_name text not null default '',
  owner_name text not null default '',
  note text not null default '',
  snapshot jsonb not null default '{}'::jsonb,
  acted_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.admin_vendor_audit enable row level security;

drop policy if exists "Only admins access audit logs" on public.admin_vendor_audit;
create policy "Only admins access audit logs"
  on public.admin_vendor_audit for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Update vendor guard trigger & public_vendors view safely
-- ----------------------------------------------------------------------------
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
       or new.verified_at is distinct from old.verified_at
       or new.is_deleted is distinct from old.is_deleted
       or new.deleted_at is distinct from old.deleted_at
       or new.deleted_by is distinct from old.deleted_by then
      raise exception 'Only administrators can update vendor verification or deletion status.';
    end if;
  end if;

  return new;
end;
$$;

-- Tighten vendors public RLS so soft-deleted vendors never leak publicly
drop policy if exists "Public views approved vendors; owners and admins view theirs" on public.vendors;
create policy "Public views approved vendors; owners and admins view theirs"
  on public.vendors for select
  using (
    (verification_status = 'approved' and is_deleted = false)
    or auth.uid() = user_id
    or public.is_admin()
  );

-- Refresh public_vendors view (append new safe columns at end to keep existing positions valid)
drop view if exists public.public_vendors;
create view public.public_vendors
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
  v.created_at,
  v.shop_photos,
  v.google_maps_url,
  v.latitude,
  v.longitude
from public.vendors v
where v.verification_status = 'approved'
  and v.is_deleted = false;

-- ----------------------------------------------------------------------------
-- 8. Seed / Upgrade all 14 Main Service Categories (preserving existing slugs!)
-- ----------------------------------------------------------------------------
-- Existing slugs:
--   plumber -> Plumbing and Water Services
--   electrician -> Electrical Services
--   cobbler -> Footwear and Bag Repair
--   tailor -> Clothing and Tailoring
--   carpenter -> Furniture and Carpentry
--   bicycle-repair -> Vehicle Services and Repairs
--   other -> Other Everyday Repairs
-- New slugs:
--   home-appliance-repair, cleaning-services, home-decor-handicrafts,
--   laundry-ironing, mobile-electronics, printing-stationery, gardening-plant-care

insert into public.categories (
  slug, name_en, name_kn, description_en, description_kn,
  icon_name, subcategories, search_keywords, sort_order, is_active
)
values
  (
    'home-appliance-repair',
    'Home Appliance Repair',
    'ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣ ದುರಸ್ತಿ',
    'Mixer, washing machine, fridge, TV, microwave, stove, iron box, purifier, fan, and water heater repair',
    'ಮಿಕ್ಸರ್, ವಾಷಿಂಗ್ ಮೆಷಿನ್, ಫ್ರಿಡ್ಜ್, ಟಿವಿ, ಮೈಕ್ರೋವೇವ್, ಗ್ಯಾಸ್ ಸ್ಟೌವ್, ಐರನ್ ಬಾಕ್ಸ್, ಪ್ಯೂರಿಫೈಯರ್ ಮತ್ತು ಫ್ಯಾನ್ ದುರಸ್ತಿ',
    'tv',
    '["Mixer and grinder repair","Washing machine repair","Refrigerator repair","Television repair","Microwave repair","Induction stove repair","Gas stove repair","Iron box repair","Water purifier repair","Fan repair","Water heater repair"]'::jsonb,
    array['mixer','mixi','grinder','washing machine','fridge','refrigerator','tv','television','microwave','induction','gas stove','iron box','water purifier','ro','fan','geyser','water heater','appliance'],
    1,
    true
  ),
  (
    'plumber',
    'Plumbing and Water Services',
    'ಪ್ಲಂಬಿಂಗ್ ಮತ್ತು ನೀರಿನ ಸೇವೆಗಳು',
    'Tap repair, pipe installation, water leakage, bathroom fittings, sink blockage, tank cleaning, and water motor repair',
    'ನಲ್ಲಿ ದುರಸ್ತಿ, ಪೈಪ್ ಅಳವಡಿಕೆ, ನೀರು ಸೋರಿಕೆ, ಬಾತ್‌ರೂಮ್ ಫಿಟ್ಟಿಂಗ್, ಸಿಂಕ್ ಬ್ಲಾಕ್, ಟ್ಯಾಂಕ್ ಸ್ವಚ್ಛತೆ ಮತ್ತು ಮೋಟಾರ್ ದುರಸ್ತಿ',
    'droplets',
    '["Tap repair","Pipe repair","Water leakage repair","Bathroom fittings","Sink blockage removal","Water tank cleaning","Water motor repair"]'::jsonb,
    array['plumber','plumbing','tap','pipe','leak','leakage','bathroom','sink','blockage','drain','water tank','water motor','pump'],
    2,
    true
  ),
  (
    'electrician',
    'Electrical Services',
    'ವಿದ್ಯುತ್ ಸೇವೆಗಳು',
    'Switch & socket repair, wiring, fan & light installation, inverter repair, and appliance connections',
    'ಸ್ವಿಚ್ ಮತ್ತು ಸಾಕೆಟ್ ದುರಸ್ತಿ, ವೈರಿಂಗ್, ಫ್ಯಾನ್ ಮತ್ತು ಲೈಟ್ ಅಳವಡಿಕೆ, ಇನ್ವರ್ಟರ್ ದುರಸ್ತಿ ಮತ್ತು ವಿದ್ಯುತ್ ಸಂಪರ್ಕ',
    'zap',
    '["Switch and socket repair","Wiring repair","Fan installation","Light installation","Inverter repair","Electrical appliance connections"]'::jsonb,
    array['electrician','electrical','switch','socket','wiring','wire','fan installation','light','bulb','tube','inverter','mcb','short circuit','fuse'],
    3,
    true
  ),
  (
    'cobbler',
    'Footwear and Bag Repair',
    'ಪಾದರಕ್ಷೆ ಮತ್ತು ಬ್ಯಾಗ್ ದುರಸ್ತಿ',
    'Slipper repair, sandal & shoe stitching, sole replacement, bag zip repair, school bag repair, and belt repair',
    'ಚಪ್ಪಲಿ ದುರಸ್ತಿ, ಶೂ ಹೊಲಿಗೆ, ಸೋಲ್ ಬದಲಾವಣೆ, ಬ್ಯಾಗ್ ಜಿಪ್ ದುರಸ್ತಿ, ಶಾಲಾ ಬ್ಯಾಗ್ ಮತ್ತು ಬೆಲ್ಟ್ ದುರಸ್ತಿ',
    'footprints',
    '["Slipper repair","Sandal repair","Shoe stitching","Shoe sole replacement","Bag zip repair","School bag repair","Belt repair"]'::jsonb,
    array['cobbler','slipper','sandal','shoe','shoes','footwear','chappal','stitching','sole','bag','zip','school bag','belt','polish','leather'],
    4,
    true
  ),
  (
    'tailor',
    'Clothing and Tailoring',
    'ಬಟ್ಟೆ ಮತ್ತು ದರ್ಜಿ ಸೇವೆಗಳು',
    'Dress & blouse stitching, pant alterations, zip replacement, saree fall & pico, uniform stitching, and clothes repair',
    'ಉಡುಪು ಮತ್ತು ಬ್ಲೌಸ್ ಹೊಲಿಗೆ, ಪ್ಯಾಂಟ್ ತಿದ್ದುಪಡಿ, ಜಿಪ್ ಬದಲಾವಣೆ, ಸೀರೆ ಫಾಲ್ ಮತ್ತು ಪಿಕೋ, ಸಮವಸ್ತ್ರ ಹೊಲಿಗೆ',
    'scissors',
    '["Dress stitching","Blouse stitching","Pant alterations","Zip replacement","Saree fall and pico","Uniform stitching","Clothes repair"]'::jsonb,
    array['tailor','tailoring','dress','blouse','pant','alteration','zip','saree','fall','pico','uniform','stitch','stitching','clothes'],
    5,
    true
  ),
  (
    'carpenter',
    'Furniture and Carpentry',
    'ಪೀಠೋಪಕರಣ ಮತ್ತು ಬಡಗಿ ಕೆಲಸ',
    'Chair, table, door, cupboard & bed repair, furniture polishing, and lock & handle replacement',
    'ಕುರ್ಚಿ, ಟೇಬಲ್, ಬಾಗಿಲು, ಕಬೋರ್ಡ್ ಮತ್ತು ಮಂಚ ದುರಸ್ತಿ, ಪೀಠೋಪಕರಣ ಪಾಲಿಶ್, ಬೀಗ ಮತ್ತು ಹ್ಯಾಂಡಲ್ ಬದಲಾವಣೆ',
    'hammer',
    '["Chair repair","Table repair","Door repair","Cupboard repair","Bed repair","Furniture polishing","Lock and handle replacement"]'::jsonb,
    array['carpenter','carpentry','wood','furniture','chair','table','door','cupboard','wardrobe','bed','polish','hinge','handle','lock'],
    6,
    true
  ),
  (
    'cleaning-services',
    'Cleaning Services',
    'ಸ್ವಚ್ಛತಾ ಸೇವೆಗಳು',
    'House, bathroom, kitchen, sofa, mattress, and water tank cleaning, plus pest control',
    'ಮನೆ, ಬಾತ್‌ರೂಮ್, ಅಡುಗೆಮನೆ, ಸೋಫಾ, ಹಾಸಿಗೆ ಮತ್ತು ನೀರಿನ ಟ್ಯಾಂಕ್ ಸ್ವಚ್ಛತೆ ಹಾಗೂ ಕೀಟ ನಿಯಂತ್ರಣ',
    'sparkles',
    '["House cleaning","Bathroom cleaning","Kitchen cleaning","Sofa cleaning","Mattress cleaning","Water tank cleaning","Pest control"]'::jsonb,
    array['cleaning','house cleaning','bathroom cleaning','kitchen cleaning','sofa','mattress','tank cleaning','pest control','deep clean','sanitize'],
    7,
    true
  ),
  (
    'home-decor-handicrafts',
    'Home Decor and Handicrafts',
    'ಗೃಹ ಅಲಂಕಾರ ಮತ್ತು ಕರಕುಶಲ ವಸ್ತುಗಳು',
    'Handmade decorations, pottery, bamboo products, wall decor, handmade lamps, flower & festival decorations',
    'ಕೈಯಿಂದ ಮಾಡಿದ ಅಲಂಕಾರಗಳು, ಕುಂಬಾರಿಕೆ, ಬಿದಿರಿನ ಉತ್ಪನ್ನಗಳು, ಗೋಡೆ ಅಲಂಕಾರ, ದೀಪಗಳು ಮತ್ತು ಹೂವಿನ ಅಲಂಕಾರ',
    'palette',
    '["Handmade decorations","Pottery","Bamboo products","Wall decorations","Handmade lamps","Flower decorations","Festival decorations"]'::jsonb,
    array['decor','handicraft','pottery','clay','bamboo','wall decor','lamp','flower','garland','festival','rangoli','handmade'],
    8,
    true
  ),
  (
    'bicycle-repair',
    'Vehicle Services and Repairs',
    'ವಾಹನ ಸೇವೆಗಳು ಮತ್ತು ದುರಸ್ತಿ',
    'Bike, car & bicycle puncture repair, servicing, car/bike washing, tyre replacement, air filling, battery & vehicle electricals',
    'ಬೈಕ್, ಕಾರ್ ಮತ್ತು ಸೈಕಲ್ ಪಂಕ್ಚರ್, ಸರ್ವಿಸಿಂಗ್, ಕಾರ್/ಬೈಕ್ ವಾಷಿಂಗ್, ಟೈರ್ ಬದಲಾವಣೆ, ಗಾಳಿ, ಬ್ಯಾಟರಿ ಮತ್ತು ವಾಹನ ದುರಸ್ತಿ',
    'car',
    '["Bike puncture repair","Car puncture repair","Bicycle puncture repair","Bike servicing","Car servicing","Car washing","Bike washing","Tyre replacement","Air filling","Battery services","Vehicle electrical repairs","Bicycle repairs","Vehicle accessories"]'::jsonb,
    array['vehicle','puncture','puncher','pancher','bike','car','bicycle','cycle','servicing','car wash','bike wash','tyre','tire','air','battery','auto','scooter'],
    9,
    true
  ),
  (
    'other',
    'Other Everyday Repairs',
    'ಇತರೆ ದೈನಂದಿನ ದುರಸ್ತಿ ಸೇವೆಗಳು',
    'Key duplication, lock repair, watch repair, bicycle & mobile repair, spectacle repair, umbrella repair, and toy repair',
    'ಕೀಲಿ ಪ್ರತಿ ಮಾಡುವುದು, ಬೀಗ ದುರಸ್ತಿ, ವಾಚ್, ಸೈಕಲ್, ಕನ್ನಡಕ, ಛತ್ರಿ ಮತ್ತು ಆಟಿಕೆ ದುರಸ್ತಿ',
    'key',
    '["Key duplication","Lock repair","Watch repair","Bicycle repair","Mobile phone repair","Spectacle repair","Umbrella repair","Toy repair"]'::jsonb,
    array['key','duplicate key','key maker','lock','watch','clock','spectacle','glasses','umbrella','toy','knife','sharpening','repair'],
    10,
    true
  ),
  (
    'laundry-ironing',
    'Laundry and Ironing',
    'ಲಾಂಡ್ರಿ ಮತ್ತು ಇಸ್ತ್ರಿ ಸೇವೆಗಳು',
    'Clothes washing, steam & coal ironing, and dry cleaning services',
    'ಬಟ್ಟೆ ತೊಳೆಯುವುದು, ಇಸ್ತ್ರಿ ಮಾಡುವುದು ಮತ್ತು ಡ್ರೈ ಕ್ಲೀನಿಂಗ್ ಸೇವೆಗಳು',
    'shirt',
    '["Clothes washing","Ironing","Dry cleaning"]'::jsonb,
    array['laundry','iron','ironing','pressing','wash','clothes washing','dry clean','dry cleaning','dhobi','istree'],
    11,
    true
  ),
  (
    'mobile-electronics',
    'Mobile and Electronics',
    'ಮೊಬೈಲ್ ಮತ್ತು ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ದುರಸ್ತಿ',
    'Mobile phone repair, display screen replacement, charging port, and small electronics repair',
    'ಮೊಬೈಲ್ ಫೋನ್ ದುರಸ್ತಿ, ಸ್ಕ್ರೀನ್ ಬದಲಾವಣೆ, ಚಾರ್ಜಿಂಗ್ ಪೋರ್ಟ್ ಮತ್ತು ಸಣ್ಣ ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ದುರಸ್ತಿ',
    'smartphone',
    '["Mobile repair","Screen replacement","Small electronics repair"]'::jsonb,
    array['mobile','phone','smartphone','screen','display','tempered glass','charging','speaker','electronics','laptop','charger','earphone'],
    12,
    true
  ),
  (
    'printing-stationery',
    'Printing and Stationery',
    'ಮುದ್ರಣ ಮತ್ತು ಸ್ಟೇಷನರಿ ಸೇವೆಗಳು',
    'Photocopying (Xerox), colour/B&W printing, lamination, binding, and everyday document services',
    'ಜೆರಾಕ್ಸ್ (ಫೋಟೋಕಾಪಿ), ಪ್ರಿಂಟಿಂಗ್, ಲ್ಯಾಮಿನೇಷನ್, ಬೈಂಡಿಂಗ್ ಮತ್ತು ದಾಖಲೆ ಸೇವೆಗಳು',
    'printer',
    '["Photocopying","Printing","Lamination","Document services"]'::jsonb,
    array['print','printing','photocopy','xerox','lamination','scan','scanning','document','binding','stationery'],
    13,
    true
  ),
  (
    'gardening-plant-care',
    'Gardening and Plant Care',
    'ತೋಟಗಾರಿಕೆ ಮತ್ತು ಸಸ್ಯ ಆರೈಕೆ',
    'Plant maintenance, home gardening, repotting, soil care, and garden cleaning',
    'ಸಸ್ಯ ನಿರ್ವಹಣೆ, ಮನೆ ತೋಟಗಾರಿಕೆ, ಕುಂಡ ಬದಲಾವಣೆ ಮತ್ತು ತೋಟ ಸ್ವಚ್ಛತೆ',
    'sprout',
    '["Plant maintenance","Gardening","Potting","Garden cleaning"]'::jsonb,
    array['garden','gardening','plant','plants','pot','potting','nursery','soil','trimming','lawn','mali'],
    14,
    true
  )
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_kn = excluded.name_kn,
  description_en = excluded.description_en,
  description_kn = excluded.description_kn,
  icon_name = excluded.icon_name,
  subcategories = excluded.subcategories,
  search_keywords = excluded.search_keywords,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
